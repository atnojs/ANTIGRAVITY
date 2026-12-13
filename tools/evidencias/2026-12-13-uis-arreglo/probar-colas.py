"""Prueba de las colas declaradas en agente.json (no imprime el token).

Uso: python probar-colas.py
  - lista las colas
  - pide agent.ping y agent.heartbeat a cada una
  - informa de trabajos pendientes
No reclama trabajo ni genera nada.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), 'tools', 'flow-agent'))

import flow_agent as fa  # noqa: E402

cfg = fa.load_config()
cols = fa.sources(cfg)
print('colas declaradas: %d' % len(cols))
fallos = 0
for src in cols:
    etiqueta = src['label'].replace(src['token'], '***')
    try:
        ping = fa.api_retry(src, 'agent.ping', {}, attempts=2, timeout=30)
        hb = fa.api_retry(src, 'agent.heartbeat', {'note': 'prueba-colas'}, attempts=2, timeout=30)
        print('  OK   %s :: ping=%s version=%s pendientes=%s' % (
            etiqueta, ping.get('ok'), ping.get('version'), hb.get('pending', '?')))
    except Exception as exc:  # noqa: BLE001
        fallos += 1
        print('  FALLO %s :: %s: %s' % (etiqueta, type(exc).__name__, str(exc)[:200]))
print('RESULTADO: %s' % ('OK' if fallos == 0 else 'FALLOS=%d' % fallos))
sys.exit(0 if fallos == 0 else 1)
