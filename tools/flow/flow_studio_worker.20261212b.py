#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""flow_studio_worker.py — worker de PC para Flow Studio.

Reclama trabajos de la cola de la app (flow_queue.php), genera con Google Flow
(flow.py) y sube el resultado.

Optimizado el 2026-10-29 tras medir 62 s por imagen (Flow nativo tarda ~10 s):

1. Reclama hasta BATCH_SIZE trabajos de golpe y los ejecuta en **una sola**
   llamada `flow.py batch`: un único Chrome y un único proyecto de Flow para
   todos. Antes se lanzaba un Chrome nuevo y se creaba un proyecto nuevo por
   imagen (~20 s tirados por trabajo).
2. Sondeo de la cola cada 1,5 s (antes 6 s).
3. Log con marcas de tiempo en outputs/flow_studio/worker.log para poder medir
   cada fase (reclamar, generar, comprimir, subir) sin adivinar.
4. Si el lote falla, se reintenta trabajo por trabajo con la ruta de siempre:
   el worker nunca deja un trabajo colgado por un fallo del modo lote.

Uso:
  python flow_studio_worker.py                # ~25 min de servicio
  python flow_studio_worker.py --minutes 5
  set FLOW_STUDIO_BASE=http://127.0.0.1:8099/flow_queue.php   # pruebas locales
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

BASE = os.environ.get('FLOW_STUDIO_BASE', 'https://atnojs.es/apps/flow_studio/flow_queue.php')


def _queue_token() -> str:
    """Token de la cola. NUNCA en el código ni en el repo (que es público).

    Se lee de FLOW_QUEUE_TOKEN o del fichero privado .private/queue_token.txt.
    El servidor solo guarda su SHA-256 (flow_queue.php). Para rotarlo: token
    nuevo en ese fichero, hash nuevo en el PHP y reiniciar el worker.
    """
    tok = (os.environ.get('FLOW_QUEUE_TOKEN') or '').strip()
    if tok:
        return tok
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.private', 'queue_token.txt')
    try:
        with open(ruta, 'r', encoding='utf-8') as fh:
            tok = fh.read().strip()
    except OSError:
        tok = ''
    if not tok:
        msg = ('FALTA EL TOKEN DE LA COLA: define FLOW_QUEUE_TOKEN o crea %s. '
               'Sin token el worker no puede reclamar trabajos.' % ruta)
        try:
            os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'outputs', 'flow_studio'), exist_ok=True)
            with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'outputs',
                                   'flow_studio', 'worker.log'), 'a', encoding='utf-8') as fh:
                fh.write('%s  %s\n' % (time.strftime('%Y-%m-%d %H:%M:%S'), msg))
        except OSError:
            pass
        raise SystemExit(msg)
    return tok


TOKEN = _queue_token()

FLOW_DIR = os.environ.get('FLOW_STUDIO_FLOW_DIR') or r'E:/herramientas/google-flow'
LOCKFILE = os.path.join(FLOW_DIR, 'flow_studio_worker.lock')
LOCK_STALE_SEC = 30 * 60
# Handle del lock de Windows (msvcrt): ver take_lock/drop_lock.
_lock_handle = None
OUT_DIR = os.path.join(FLOW_DIR, 'outputs', 'flow_studio')
LOG_FILE = os.path.join(OUT_DIR, 'worker.log')
MAX_SIDE = 1400
JPEG_QUALITY = 88
MAX_REFS = 14
MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024
MAX_VIDEO_BYTES = 32 * 1024 * 1024  # mismo tope que flow_queue.php
# Cuántos trabajos se reclaman de una vez para meterlos en un solo lote.
BATCH_SIZE = max(1, min(6, int(os.environ.get('FLOW_STUDIO_BATCH', '4') or 4)))
# Sondeo de la cola cuando no hay trabajo (antes 6 s: medio minuto perdido en
# una ráfaga de imágenes).
IDLE_SLEEP = float(os.environ.get('FLOW_STUDIO_IDLE_SLEEP', '1.5') or 1.5)
AFTER_JOB_SLEEP = 0.2
# El menú de Flow llama «Omni 1.1 Flash» a lo que la cola encola como
# «Omni Flash»; flow.py compara el texto del menú y aborta si no coincide.
MODEL_ALIASES = {'Omni Flash': 'Omni 1.1 Flash'}
REF_MIME_EXT = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
}


def log(msg: str) -> None:
    """Escribe una línea con marca de tiempo. Nunca rompe el worker.

    La tarea programada usa pythonw (sin consola): print() no sirve ni se ve.
    """
    try:
        os.makedirs(OUT_DIR, exist_ok=True)
        if os.path.isfile(LOG_FILE) and os.path.getsize(LOG_FILE) > 400_000:
            with open(LOG_FILE, 'r', encoding='utf-8', errors='replace') as fh:
                tail = fh.readlines()[-1200:]
            with open(LOG_FILE, 'w', encoding='utf-8') as fh:
                fh.writelines(tail)
    except OSError:
        pass
    try:
        line = time.strftime('%Y-%m-%d %H:%M:%S') + '  ' + msg + '\n'
        with open(LOG_FILE, 'a', encoding='utf-8') as fh:
            fh.write(line)
    except OSError:
        pass


def post(payload: dict, timeout: int = 60) -> dict:
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(
        BASE, data=data, headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode('utf-8'))


def post_retry(payload: dict, attempts: int = 3, timeout: int = 60) -> dict:
    last = None
    for i in range(attempts):
        try:
            return post(payload, timeout=timeout)
        except (urllib.error.URLError, urllib.error.HTTPError, OSError, ValueError) as exc:
            last = exc
            if i < attempts - 1:
                time.sleep(2 ** i)
    raise last  # type: ignore[misc]


def _target_max_side(resolution: str | None) -> int:
    res = (resolution or '1K').upper()
    if res == '4K':
        return 4096
    if res == '2K':
        return 2048
    return MAX_SIDE


def compress(path: str, resolution: str = '1K', force_png: bool = False) -> tuple[str, int]:
    """Prepara el resultado para subirlo a la cola.

    Conserva PNG cuando hay transparencia real o cuando la app solicita PNG
    explícitamente (`outputFormat='png'`), y respeta el techo de lado de
    resolución (`1K` -> 1400, `2K` -> 2048, `4K` -> 4096). Si un PNG opaco
    supera el límite de subida, cae de forma segura a JPEG de alta calidad.
    """
    from PIL import Image  # local: solo si hay imagen

    max_side = _target_max_side(resolution)
    with Image.open(path) as im:
        con_alfa = im.mode in ('RGBA', 'LA') or (
            im.mode == 'P' and 'transparency' in im.info
        )
        transparente = False
        if con_alfa:
            alfa = im.convert('RGBA').split()[-1]
            bajo, alto = alfa.getextrema()
            transparente = bajo < 250 and alto > 0
        if transparente or force_png:
            target = im.convert('RGBA') if transparente else im.convert('RGB')
            w, h = target.size
            if max(w, h) > max_side:
                scale = max_side / float(max(w, h))
                target = target.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
            buf = io.BytesIO()
            target.save(buf, format='PNG', optimize=True)
            raw = buf.getvalue()
            if len(raw) <= MAX_IMAGE_UPLOAD_BYTES or transparente:
                while len(raw) > MAX_IMAGE_UPLOAD_BYTES and max(target.size) > 1024:
                    w2, h2 = target.size
                    target = target.resize((max(1, int(w2 * 0.8)), max(1, int(h2 * 0.8))), Image.LANCZOS)
                    buf = io.BytesIO()
                    target.save(buf, format='PNG', optimize=True)
                    raw = buf.getvalue()
                return base64.b64encode(raw).decode('ascii'), len(raw) // 1024

        im = im.convert('RGB')
        w, h = im.size
        if max(w, h) > max_side:
            scale = max_side / float(max(w, h))
            im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
        q = 92 if max_side > MAX_SIDE else JPEG_QUALITY
        buf = io.BytesIO()
        im.save(buf, format='JPEG', quality=q, optimize=True)
    raw = buf.getvalue()
    return base64.b64encode(raw).decode('ascii'), len(raw) // 1024


def _pid_alive(pid: int) -> bool:
    """True si el proceso sigue vivo (Windows). Evita locks zombis tras un cierre brusco."""
    if pid <= 0:
        return False
    if os.name != 'nt':
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False
    import ctypes

    PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
    STILL_ACTIVE = 259
    kernel32 = ctypes.windll.kernel32
    handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
    if not handle:
        return False
    try:
        code = ctypes.c_ulong()
        if not kernel32.GetExitCodeProcess(handle, ctypes.byref(code)):
            return False
        return code.value == STILL_ACTIVE
    finally:
        kernel32.CloseHandle(handle)


def take_lock() -> bool:
    """Lock del worker a prueba de PIDs reutilizados.

    En Windows se bloquea un byte del fichero con `msvcrt`: el sistema suelta el
    bloqueo al morir el proceso, así que un PID reciclado por otro programa ya no
    deja la cola muda. Pasó el 2026-10-28: el lock apuntaba a un powershell (PID
    reciclado) y el worker salía con «otro worker en marcha» durante 30 minutos,
    con los trabajos del usuario esperando en cola.
    """
    global _lock_handle
    if os.name == 'nt':
        try:
            fh = open(LOCKFILE, 'a+', encoding='utf-8')
        except OSError:
            return False
        try:
            fh.seek(0)
            import msvcrt
            msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            fh.close()
            return False
        try:
            fh.seek(0)
            fh.truncate()
            fh.write(str(os.getpid()))
            fh.flush()
        except OSError:
            pass
        _lock_handle = fh
        return True

    # Fuera de Windows se conserva el lock por PID con caducidad.
    try:
        if os.path.isfile(LOCKFILE):
            try:
                holder = int((open(LOCKFILE, encoding='utf-8').read() or '0').strip() or 0)
            except (OSError, ValueError):
                holder = 0
            stale = time.time() - os.path.getmtime(LOCKFILE) > LOCK_STALE_SEC
            if stale or not _pid_alive(holder):
                os.remove(LOCKFILE)
            else:
                return False
        fd = os.open(LOCKFILE, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, str(os.getpid()).encode())
        os.close(fd)
        return True
    except FileExistsError:
        return False
    except OSError:
        return False


def drop_lock() -> None:
    global _lock_handle
    if _lock_handle is not None:
        try:
            import msvcrt
            msvcrt.locking(_lock_handle.fileno(), msvcrt.LK_UNLCK, 1)
        except OSError:
            pass
        try:
            _lock_handle.close()
        except OSError:
            pass
        _lock_handle = None
        # El fichero se queda: borrarlo mientras otro worker lo bloquea daría
        # falsos «libre» y dos workers a la vez.
        return
    try:
        if os.name != 'nt':
            os.remove(LOCKFILE)
    except OSError:
        pass


def summarize_error(out: str) -> str:
    """Saca la línea útil de un traceback de flow.py (sin ruido de asyncio)."""
    lines = [line.strip() for line in out.splitlines() if line.strip()]
    for line in reversed(lines):
        if re.match(r'^[A-Za-z_.]*(Error|Exception):', line):
            return line[:280]
    for line in reversed(lines):
        if 'playwright' in line.lower() or 'error' in line.lower():
            return line[:280]
    return (lines[-1] if lines else 'flow.py falló sin salida')[:280]


def flow_model(model: str) -> str:
    """Nombre con el que Flow llama al modelo en su menú."""
    return MODEL_ALIASES.get(model, model)


def check_model_used(out: str, model: str) -> None:
    """Falla si flow.py avisó de que Flow no encontró o no aplicó el modelo."""
    if not model:
        return
    if 'no está en el menú' in out or 'no aplicado por Flow' in out:
        raise RuntimeError("Flow no reconoce o no aplicó el modelo '%s'; no se usa otro" % model)


def log_modelo(out: str) -> None:
    """Deja en worker.log qué modelo confirmó Flow (y los avisos de flow.py).

    La app etiqueta la imagen con el modelo **pedido**; esta línea es la prueba
    de con qué se generó de verdad (2026-12-11).
    """
    for linea in (out or '').splitlines():
        trozo = linea.strip()
        if trozo.startswith(('modelo aplicado', 'modelo ya aplicado', 'aviso:')):
            log(trozo[:180])


def drop_output(out_dir: str, name: str, exts: tuple[str, ...]) -> None:
    """Borra un archivo que se generó con el modelo equivocado."""
    for ext in exts:
        path = os.path.join(out_dir, name + ext)
        if os.path.isfile(path):
            try:
                os.remove(path)
            except OSError:
                pass


def materialize_refs(job: dict) -> list[str]:
    """Vuelca a disco las imágenes de referencia que manda la cola (base64).

    Devuelve las rutas creadas (de 0 a MAX_REFS). Una referencia dañada se
    ignora: mejor generar con las que haya que tirar el trabajo entero.
    """
    paths: list[str] = []
    # Sin esto, con la carpeta limpia los fotogramas no se escriben y el vídeo
    # saldría como texto->vídeo en vez de animar la imagen, sin avisar.
    os.makedirs(OUT_DIR, exist_ok=True)
    for index, ref in enumerate((job.get('refs') or [])[:MAX_REFS], 1):
        if isinstance(ref, dict):
            data = ref.get('data') or ''
            ext = REF_MIME_EXT.get(str(ref.get('mime') or '').lower()) \
                or str(ref.get('ext') or 'jpg').lower()
        else:
            data, ext = ref, 'jpg'
        if not isinstance(data, str) or not data:
            continue
        try:
            raw = base64.b64decode(data)
        except (ValueError, TypeError):
            continue
        if not raw:
            continue
        if ext not in ('png', 'jpg', 'jpeg', 'webp', 'gif'):
            ext = 'jpg'
        path = os.path.join(OUT_DIR, '%s_ref%d.%s' % (job['id'], index, ext))
        try:
            with open(path, 'wb') as fh:
                fh.write(raw)
        except OSError:
            continue
        paths.append(path)
    return paths


def _flow_env() -> dict:
    env = os.environ.copy()
    env['FLOW_HEADLESS'] = 'true'
    # Sin esto, en Windows la salida del hijo puede ir en cp1252 y el aviso
    # "no está en el menú" llega con acentos rotos: la comprobación no vería nada.
    env['PYTHONIOENCODING'] = 'utf-8'
    # Marcas de tiempo por fase en outputs/flow_studio/_tiempos.log.
    env['FLOW_TIMING'] = '1'
    env['FLOW_TIMING_LOG'] = os.path.join(OUT_DIR, '_tiempos.log')
    # Este hijo ES el trabajo del worker: puede usar el perfil de Chrome aunque
    # el lock esté tomado (la guarda de browser.py aborta a las sondas).
    env['FLOW_WORKER_JOB'] = '1'
    return env


def generate(job: dict, refs: list[str] | None = None) -> str:
    """Ejecuta flow.py para UN trabajo (ruta clásica, sin lote)."""
    if (job.get('type') or 'image') == 'video':
        return generate_video(job, refs)

    jid = job['id']
    os.makedirs(OUT_DIR, exist_ok=True)
    cmd = [sys.executable, 'flow.py', 'image',
           '--prompt', job['prompt'],
           '--ratio', job.get('ratio', '1:1'),
           '--model', flow_model(job.get('model', 'Nano Banana 2')),
           '--count', '1',
           '--name', jid,
           '--out', OUT_DIR]
    if job.get('resolution') in ('1K', '2K', '4K'):
        cmd += ['--resolution', str(job['resolution'])]
    if job.get('thinking') in ('Bajo', 'Medio', 'Alto'):
        cmd += ['--thinking', str(job['thinking'])]
    ref_cap = MAX_REFS if 'Nano Banana 3' in flow_model(job.get('model', '')) else 2
    for ref in (refs or [])[:ref_cap]:
        cmd += ['--image', ref]

    # Sin timeout: una generación lenta no se corta (2026-10-22).
    proc = subprocess.run(cmd, cwd=FLOW_DIR, env=_flow_env(), capture_output=True,
                          text=True, encoding='utf-8', errors='replace')
    out = (proc.stdout or '') + (proc.stderr or '')
    if proc.returncode != 0:
        raise RuntimeError(summarize_error(out) or ('flow.py exit %d' % proc.returncode))
    check_model_used(out, job.get('model', 'Nano Banana 2'))
    log_modelo(out)
    for ext in ('.jpg', '.jpeg', '.png', '.webp'):
        candidate = os.path.join(OUT_DIR, jid + ext)
        if os.path.isfile(candidate):
            return candidate
    raise RuntimeError('flow.py no dejó archivo para %s' % jid)


def generate_video(job: dict, refs: list[str] | None = None) -> str:
    """Genera un vídeo con flow.py (Veo) y devuelve la ruta del mp4.

    refs[0] es el fotograma inicial (anima esa imagen) y refs[1] el final
    (interpola entre los dos). Sin fotogramas: texto -> vídeo.
    """
    jid = job['id']
    os.makedirs(OUT_DIR, exist_ok=True)
    cmd = [sys.executable, 'flow.py', 'video',
           '--prompt', job['prompt'],
           '--ratio', job.get('ratio', '16:9'),
           '--model', flow_model(job.get('model', 'Veo 3.1 - Lite')),
           '--count', '1',
           '--name', jid,
           '--out', OUT_DIR]
    frames = [ref for ref in (refs or []) if ref][:2]
    if frames:
        cmd += ['--start', frames[0]]
    if len(frames) > 1:
        cmd += ['--end', frames[1]]

    # Sin timeout: un vídeo de Veo puede tardar muchos minutos (2026-10-22).
    proc = subprocess.run(cmd, cwd=FLOW_DIR, env=_flow_env(), capture_output=True,
                          text=True, encoding='utf-8', errors='replace')
    out = (proc.stdout or '') + (proc.stderr or '')
    if proc.returncode != 0:
        raise RuntimeError(summarize_error(out) or ('flow.py exit %d' % proc.returncode))
    check_model_used(out, job.get('model', 'Veo 3.1 - Lite'))
    for ext in ('.mp4', '.webm', '.mov'):
        candidate = os.path.join(OUT_DIR, jid + ext)
        if os.path.isfile(candidate):
            return candidate
    raise RuntimeError('flow.py no dejó vídeo para %s' % jid)


def generate_batch(jobs: list[dict], refs_by_id: dict[str, list[str]]) -> dict[str, str]:
    """Genera varios trabajos de imagen en UNA sola sesión de Flow.

    Un Chrome y un proyecto para todos: es la diferencia entre ~20 s de
    preparación por imagen y ~20 s en total. Devuelve {id: ruta} de los que
    salieron bien; los que fallen se reintentan uno a uno desde el llamador.
    """
    stamp = time.strftime('%Y%m%d_%H%M%S')
    project = 'lote_%s' % stamp
    plan = {
        'project': project,
        'defaults': {
            'ratio': jobs[0].get('ratio', '1:1'),
            'image_model': flow_model(jobs[0].get('model', 'Nano Banana 2')),
        },
        'jobs': [],
    }
    for job in jobs:
        jmodel = flow_model(job.get('model', 'Nano Banana 2'))
        ref_cap = MAX_REFS if 'Nano Banana 3' in jmodel else 2
        item = {
            'type': 'image',
            'name': job['id'],
            'prompt': job['prompt'],
            'ratio': job.get('ratio', '1:1'),
            'model': jmodel,
            'count': 1,
            'images': refs_by_id.get(job['id'], [])[:ref_cap],
        }
        if job.get('resolution') in ('1K', '2K', '4K'):
            item['resolution'] = str(job['resolution'])
        if job.get('thinking') in ('Bajo', 'Medio', 'Alto'):
            item['thinking'] = str(job['thinking'])
        plan['jobs'].append(item)
    plan_path = os.path.join(OUT_DIR, 'plan_%s.json' % stamp)
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(plan_path, 'w', encoding='utf-8') as fh:
        json.dump(plan, fh, ensure_ascii=False, indent=2)

    log('lote %s: %d trabajos' % (project, len(jobs)))
    proc = subprocess.run([sys.executable, 'flow.py', 'batch', plan_path, '--out', OUT_DIR],
                          cwd=FLOW_DIR, env=_flow_env(), capture_output=True,
                          text=True, encoding='utf-8', errors='replace')
    out = (proc.stdout or '') + (proc.stderr or '')
    log_modelo(out)
    report_path = os.path.join(OUT_DIR, project, 'batch_report.json')
    if not os.path.isfile(report_path):
        log('lote %s sin informe (exit %d): %s' % (project, proc.returncode, summarize_error(out)))
        try:
            os.remove(plan_path)
        except OSError:
            pass
        return {}

    ok: dict[str, str] = {}
    try:
        with open(report_path, 'r', encoding='utf-8') as fh:
            report = json.load(fh)
    except (OSError, ValueError):
        report = []
    for item in report if isinstance(report, list) else []:
        name = str(item.get('name') or '')
        if item.get('ok') and item.get('file') and os.path.isfile(str(item['file'])):
            ok[name] = str(item['file'])
        else:
            log('lote %s: %s falló: %s' % (project, name, str(item.get('error'))[:180]))
    try:
        os.remove(plan_path)
    except OSError:
        pass
    log('lote %s: %d/%d ok' % (project, len(ok), len(jobs)))
    return ok


def complete_image(job_id: str, path: str, job: dict | None = None) -> None:
    t0 = time.time()
    j = job or {}
    res = str(j.get('resolution') or '1K')
    force_png = str(j.get('outputFormat') or '').lower() == 'png'
    b64, kb = compress(path, resolution=res, force_png=force_png)
    t1 = time.time()
    # Más reintentos que un claim: si el resultado no sube, el trabajo se queda
    # «running» y el usuario ve un timeout aunque la imagen exista (TLS alert
    # intermitente del CDN, visto 2026-12-11).
    post_retry({'action': 'complete', 'token': TOKEN, 'id': job_id, 'image': b64}, attempts=6)
    log('%s OK %dKB  comprimir=%.1fs subir=%.1fs' % (job_id, kb, t1 - t0, time.time() - t1))


def complete_video(job_id: str, path: str) -> None:
    size = os.path.getsize(path)
    if size > MAX_VIDEO_BYTES:
        raise RuntimeError('el vídeo pesa %.1f MB y el tope es 32 MB' % (size / 1048576.0))
    t0 = time.time()
    with open(path, 'rb') as fh:
        payload = base64.b64encode(fh.read()).decode('ascii')
    # Subida más lenta que una imagen: margen de 5 minutos.
    post_retry({'action': 'complete', 'token': TOKEN, 'id': job_id, 'video': payload}, attempts=6, timeout=300)
    log('%s OK video %.1fMB  subir=%.1fs' % (job_id, size / 1048576.0, time.time() - t0))


def fail(job_id: str, motivo: str) -> None:
    motivo = ('%s' % motivo)[:280]
    try:
        post_retry({'action': 'fail', 'token': TOKEN, 'id': job_id, 'error': motivo})
    except Exception:
        pass
    log('%s FAIL %s' % (job_id, motivo))


def claim_many(limit: int) -> list[dict]:
    """Reclama hasta `limit` trabajos. Un vídeo se procesa siempre solo."""
    jobs: list[dict] = []
    while len(jobs) < limit:
        try:
            payload = post_retry({'action': 'claim', 'token': TOKEN})
        except Exception as exc:
            if not jobs:
                log('cola no disponible: %s' % type(exc).__name__)
            break
        job = payload.get('job')
        if not job:
            break
        jobs.append(job)
        if (job.get('type') or 'image') == 'video':
            break
    return jobs


def work_once() -> bool:
    """Reclama y procesa trabajo. Devuelve True si había algo."""
    jobs = claim_many(BATCH_SIZE)
    if not jobs:
        return False

    refs_by_id: dict[str, list[str]] = {}
    for job in jobs:
        t0 = time.time()
        refs_by_id[job['id']] = materialize_refs(job)
        if refs_by_id[job['id']]:
            log('%s refs=%d (%.1fs)' % (job['id'], len(refs_by_id[job['id']]), time.time() - t0))

    pendientes = list(jobs)
    try:
        if len(jobs) > 1 and all((j.get('type') or 'image') == 'image' for j in jobs):
            t0 = time.time()
            ok = generate_batch(jobs, refs_by_id)
            log('lote terminado en %.1fs' % (time.time() - t0))
            for job in jobs:
                jid = job['id']
                path = ok.get(jid)
                if not path:
                    continue  # se reintenta abajo, uno a uno
                try:
                    complete_image(jid, path, job)
                    pendientes.remove(job)
                except Exception as exc:
                    log('%s fallo al subir la imagen del lote: %s' % (jid, exc))

        # Sueltos (vídeo, lote fallido o trabajo que no salió en el lote).
        for job in list(pendientes):
            jid = job['id']
            is_video = (job.get('type') or 'image') == 'video'
            t0 = time.time()
            try:
                path = generate(job, refs_by_id.get(jid, []))
                log('%s generado en %.1fs' % (jid, time.time() - t0))
                if is_video:
                    complete_video(jid, path)
                else:
                    complete_image(jid, path, job)
            except Exception as exc:
                motivo = ('%s: %s' % (type(exc).__name__, exc))[:280]
                fail(jid, motivo)
            finally:
                if job in pendientes:
                    pendientes.remove(job)
    finally:
        # Nunca dejar un trabajo reclamado en «running» para siempre.
        for job in pendientes:
            fail(job['id'], 'el worker no pudo terminar el trabajo')
        for job in jobs:
            for ref in refs_by_id.get(job['id'], []):
                try:
                    os.remove(ref)
                except OSError:
                    pass
    return True


def relaunch_successor(minutes: float) -> bool:
    """Lanza el siguiente worker antes de salir: sin hueco entre turnos.

    La tarea programada arranca el worker cada 2 minutos, pero cada instancia
    vive 25. Sin este relevo, al terminar el turno la cola se queda sin worker
    hasta el siguiente disparo de la tarea: medido el 2026-10-29, 107 s de
    espera con una serie ya encolada. El hijo detached toma el lock él solo.
    """
    try:
        flags = 0
        if os.name == 'nt':
            DETACHED_PROCESS = 0x00000008
            CREATE_NEW_PROCESS_GROUP = 0x00000200
            flags = DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP
        subprocess.Popen(
            [sys.executable, os.path.abspath(__file__), '--minutes', str(minutes)],
            cwd=FLOW_DIR,
            creationflags=flags,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            close_fds=True,
        )
        log('relevo lanzado (%.0f min)' % minutes)
        return True
    except Exception as exc:
        log('no se pudo lanzar el relevo: %s' % exc)
        return False


def main() -> int:
    # Un intérprete sin Playwright no puede generar nada: si reclamara un
    # trabajo lo marcaría como fallido sin intentarlo (pasó el 2026-10-26 con
    # una segunda instancia lanzada con otro Python). Mejor salir sin tocar la cola.
    try:
        import playwright  # noqa: F401
    except Exception as exc:  # pragma: no cover - depende del intérprete
        log('worker sin Playwright (%s): no reclamo trabajos' % type(exc).__name__)
        return 3

    ap = argparse.ArgumentParser()
    ap.add_argument('--minutes', type=float, default=25.0)
    ap.add_argument('--once', action='store_true')
    ap.add_argument('--no-chain', action='store_true',
                    help='No lanzar el relevo al terminar (pruebas manuales).')
    args = ap.parse_args()

    if not take_lock():
        log('otro worker en marcha')
        return 0

    log('worker arrancado (pid %s, lote=%d, sondeo=%.1fs)' % (os.getpid(), BATCH_SIZE, IDLE_SLEEP))
    deadline = time.time() + (args.minutes * 60)
    try:
        if args.once:
            work_once()
            return 0
        while time.time() < deadline:
            if work_once():
                time.sleep(AFTER_JOB_SLEEP)
            else:
                time.sleep(IDLE_SLEEP)
        return 0
    finally:
        log('worker parado')
        drop_lock()
        if not args.once and not args.no_chain and args.minutes > 0:
            relaunch_successor(args.minutes)


if __name__ == '__main__':
    sys.exit(main())
