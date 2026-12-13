import sys

sys.path.insert(0, r'E:\ANTIGRAVITY\tools\flow-agent')
import flow_agent as fa  # noqa: E402

cfg = {
    'base': 'http://127.0.0.1:8101/apps/unified-image-studio/api.php',
    'token': 'token-local-de-prueba-uis',
}
ping = fa.api_retry(cfg, 'agent.ping', {}, attempts=2, timeout=20)
print('ping:', ping)
hb = fa.api_retry(cfg, 'agent.heartbeat', {'note': 'verificador'}, attempts=2, timeout=20)
print('heartbeat:', hb)
