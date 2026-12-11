#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pide a la cola de Flow un trabajo REAL con el prompt exacto que manda la app.

Uso: python pedir_cola_fondo.py <modelo> [prompt]
Ejemplo: python pedir_cola_fondo.py "Nano Banana 3" "elimina el fondo. Formato 3:4."

No usa la app (la compuerta de modelos es del navegador): valida la cadena
cola -> worker -> Flow -> resultado, que es donde se pierde la transparencia.
"""
import base64
import io
import json
import sys
import time
import urllib.request

from PIL import Image

QUEUE = "https://atnojs.es/apps/flow_studio/flow_queue.php"
BASE = r"E:\herramientas\google-flow\outputs\flow_studio\41316847a4c2175a.jpg"


def post(payload: dict, timeout: int = 90) -> dict:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(QUEUE, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def data_url(path: str) -> str:
    with Image.open(path) as im:
        im = im.convert("RGB")
        w, h = im.size
        if max(w, h) > 2048:
            scale = 2048 / float(max(w, h))
            im = im.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=92, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    print(f"referencia: {len(buf.getvalue())//1024} KB")
    return "data:image/jpeg;base64," + b64


def main() -> int:
    model = sys.argv[1] if len(sys.argv) > 1 else "Nano Banana 3"
    prompt = sys.argv[2] if len(sys.argv) > 2 else "elimina el fondo. Formato 3:4."
    pedido = post({
        "action": "request",
        "prompt": prompt,
        "ratio": "3:4",
        "model": model,
        "count": 1,
        "refs": [data_url(BASE)],
    })
    print("request ->", json.dumps(pedido, ensure_ascii=False))
    ids = pedido.get("ids") or []
    if not ids:
        return 1
    jid = ids[0]
    estado = {}
    for _ in range(100):
        time.sleep(4)
        estado = post({"action": "status", "ids": [jid]})
        jobs = estado.get("jobs") or estado.get("results") or []
        job = None
        if isinstance(jobs, list):
            for j in jobs:
                if j.get("id") == jid:
                    job = j
        elif isinstance(jobs, dict):
            job = jobs.get(jid)
        if not job:
            continue
        st = job.get("status")
        print("  estado:", st, job.get("error") or "")
        if st in ("done", "error", "failed"):
            print("job ->", json.dumps(job, ensure_ascii=False))
            if st == "done" and job.get("url"):
                url = "https://atnojs.es/apps/flow_studio/" + str(job["url"]).lstrip("/")
                dest = sys.argv[3] if len(sys.argv) > 3 else "resultado_cola"
                with urllib.request.urlopen(url, timeout=120) as r:
                    raw = r.read()
                ext = ".png" if raw.startswith(b"\x89PNG") else ".jpg"
                out = dest + ext
                with open(out, "wb") as fh:
                    fh.write(raw)
                with Image.open(io.BytesIO(raw)) as im:
                    print(f"guardado {out}: {im.format} {im.mode} {im.size} {len(raw)//1024} KB")
            return 0
    print("sin respuesta final:", json.dumps(estado, ensure_ascii=False)[:500])
    return 1


if __name__ == "__main__":
    sys.exit(main())
