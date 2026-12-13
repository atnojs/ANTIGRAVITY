import sqlite3

c = sqlite3.connect(r'E:\ANTIGRAVITY\apps\unified-image-studio\storage\studio.sqlite')
print('worker_seen:', c.execute("select value from flow_meta where key='worker_seen'").fetchone())
print('flow_jobs:', c.execute('select count(*) from flow_jobs').fetchone())
c.close()
