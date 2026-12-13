"""Prepara el resultado sintético del trabajo de Flow para probar el relleno.

Uso: python preparar-resultado.py <idTrabajo> [--limpiar]
Escribe un PNG magenta 1280x720 en storage/flow/results y marca el trabajo como
«done» en la SQLite local, como si el agente del PC lo hubiera terminado.
"""
import sqlite3
import sys
from pathlib import Path

from PIL import Image

BASE = Path(r"E:\ANTIGRAVITY\apps\unified-image-studio")
DB = BASE / "storage" / "studio.sqlite"
RESULTS = BASE / "storage" / "flow" / "results"

job = sys.argv[1] if len(sys.argv) > 1 else ""
limpiar = "--limpiar" in sys.argv
if not job:
    raise SystemExit("Falta el id del trabajo")

if limpiar:
    con = sqlite3.connect(DB)
    con.execute("DELETE FROM flow_jobs")
    con.commit()
    for f in RESULTS.glob("*.png"):
        f.unlink()
    print("cola limpiada")
    raise SystemExit(0)

RESULTS.mkdir(parents=True, exist_ok=True)
nombre = f"{job}.png"
im = Image.new("RGB", (1280, 720), (255, 0, 255))
im.save(RESULTS / nombre)

con = sqlite3.connect(DB)
con.execute(
    "UPDATE flow_jobs SET status='done', file=?, mime='image/png', bytes=?, width=?, height=?, "
    "finished_at=strftime('%s','now'), updated_at=strftime('%s','now'), worker_seen=strftime('%s','now') WHERE id=?",
    (nombre, (RESULTS / nombre).stat().st_size, 1280, 720, job),
)
con.commit()
fila = con.execute("SELECT id, status, file, model, ratio FROM flow_jobs WHERE id=?", (job,)).fetchone()
print("trabajo:", fila)
