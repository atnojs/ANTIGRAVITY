"""Inspecciona la cola de una app con la credencial del agente (sin generar).

Reclama UN trabajo, imprime sus datos publicos y lo devuelve a la cola con
agent.release. No abre Chrome ni genera nada.

Uso: python inspeccionar-cola.py <etiqueta o base>
"""
import json
import os
import sys

sys.path.insert(0, 'E:/ANTIGRAVITY/tools/flow-agent')

import flow_agent as fa  # noqa: E402

cfg = fa.load_config()
objetivo = (sys.argv[1] if len(sys.argv) > 1 else 'UIS').lower()
src = None
for item in fa.sources(cfg):
    if objetivo in item['label'].lower() or objetivo in item['base'].lower():
        src = item
        break
if not src:
    raise SystemExit('no encuentro la cola %r' % objetivo)

print('cola: %s' % src['label'])
try:
    datos = fa.api_retry(src, 'agent.claim', {}, attempts=1, timeout=45)
except Exception as exc:  # noqa: BLE001
    raise SystemExit('claim FALLO (%s: %s)' % (type(exc).__name__, str(exc)[:300]))

job = datos.get('job')
if not job:
    print('sin trabajos en cola')
    raise SystemExit(0)

publico = {k: job.get(k) for k in ('id', 'type', 'status', 'model', 'ratio', 'mode', 'createdAt', 'prompt')}
publico['refs'] = len(job.get('refs') or [])
print(json.dumps(publico, ensure_ascii=False, indent=2)[:1200])

salida = fa.api_retry(src, 'agent.release', {'id': job['id'], 'error': 'inspeccion'}, attempts=2)
print('release: %s' % json.dumps({k: salida.get(k) for k in ('ok', 'released', 'attempts')}, ensure_ascii=False))
