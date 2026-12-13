import sqlite3

DB = r'E:\ANTIGRAVITY\apps\unified-image-studio\storage\studio.sqlite'
SRC = r'E:\ANTIGRAVITY\tools\evidencias\2026-12-13-uis-arreglo\verificador\worker-seen-original.txt'
with open(SRC, 'r', encoding='ascii') as fh:
    old = fh.read().strip()
if old:
    c = sqlite3.connect(DB)
    c.execute("update flow_meta set value=? where key='worker_seen'", (old,))
    c.commit()
    print('worker_seen restaurado:', c.execute("select value from flow_meta where key='worker_seen'").fetchone())
    c.close()
else:
    print('sin valor original; no se toca')
