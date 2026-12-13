import sqlite3

DB = r'E:\ANTIGRAVITY\apps\unified-image-studio\storage\studio.sqlite'
OUT = r'E:\ANTIGRAVITY\tools\evidencias\2026-12-13-uis-arreglo\verificador\worker-seen-original.txt'
c = sqlite3.connect(DB)
old = c.execute("select value from flow_meta where key='worker_seen'").fetchone()
with open(OUT, 'w', encoding='ascii') as fh:
    fh.write(old[0] if old else '')
c.execute("update flow_meta set value='0' where key='worker_seen'")
c.commit()
print('worker_seen ahora:', c.execute("select value from flow_meta where key='worker_seen'").fetchone())
c.close()
