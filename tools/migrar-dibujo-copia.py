#!/usr/bin/env python3
"""Migra dibujo_lineas_copia al selector de 10 modelos (7 API + 3 Flow)."""
import re
from pathlib import Path

app = Path(r"E:\ANTIGRAVITY\apps\dibujo_lineas_copia")
html_path = app / "index.html"
html = html_path.read_text(encoding="utf-8")

block = '''<div id="model-selector" class="model-selector">
      <span class="model-selector-label">Modelo IA <span class="model-quality-hint">Calidad / Precio</span></span>
      <div class="model-provider-layout" role="group" aria-label="Seleccionar modelo">
        <div class="model-provider-row">
          <div class="model-provider-column">
            <span class="model-provider-title">OPENAI</span>
            <div class="model-toggle-group">
              <button type="button" class="model-toggle" data-model="openai-image-2-low" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="gpt-image-2 · calidad baja, la más rápida y económica">IMAGE 2 LOW</button>
              <button type="button" class="model-toggle" data-model="openai-image-2-6-sunburst" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="gpt-image-2.6-sunburst · máxima calidad de imagen">SUNBURST</button>
              <button type="button" class="model-toggle" data-model="openai-image-2-6-flare" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="gpt-image-2.6-flare · casi Sunburst, más rápido">FLARE</button>
            </div>
          </div>
          <div class="model-provider-column">
            <span class="model-provider-title">MICROSOFT</span>
            <div class="model-toggle-group">
              <button type="button" class="model-toggle" data-model="mai-flash" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="mai-image-2.7-flash · edición 1180 Elo, el mejor valor">FLASH</button>
              <button type="button" class="model-toggle" data-model="mai-pro" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="mai-image-2.7 · nº1 en edición (1218 Elo)">PRO</button>
            </div>
          </div>
          <div class="model-provider-column">
            <span class="model-provider-title">FLUX</span>
            <div class="model-toggle-group">
              <button type="button" class="model-toggle" data-model="flux-fast" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="flux-3.1-fast · rápido y barato">FAST</button>
              <button type="button" class="model-toggle" data-model="flux-quality" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="flux-3.1-quality · tipografía y detalle fino 1K/2K/4K">QUALITY</button>
            </div>
          </div>
        </div>
        <div class="model-provider-row">
          <div class="model-provider-column model-provider-flow">
            <span class="model-provider-title">FLOW</span>
            <span id="flow-status" class="flow-status is-checking" role="status" aria-live="polite" title="Comprobando la conexión con el PC de Flow…">
              <span class="flow-status-dot" aria-hidden="true"></span>
              <span id="flow-status-text">Comprobando…</span>
            </span>
            <div class="model-toggle-group">
              <button type="button" id="model-flow-nb2" class="model-toggle active" data-model="flow-nano-banana-2" aria-pressed="true" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana 2 (gratis en el PC) · usa tu foto como referencia para el dibujo lineal">NANO BANANA 2</button>
              <button type="button" id="model-flow-nbpro" class="model-toggle" data-model="flow-nano-banana-pro" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana Pro · más detalle en el dibujo, algo más lento">NANO BANANA PRO</button>
              <button type="button" id="model-flow-nb2lite" class="model-toggle" data-model="flow-nano-banana-2-lite" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana 2 Lite · el más rápido, gratis en el PC">NANO BANANA 2 LITE</button>
            </div>
          </div>
        </div>
      </div>
    </div>'''

m = re.search(r'<div[^>]*id="model-selector"[^>]*>', html)
start = m.start()
i = m.end()
depth = 1
while i < len(html):
    nxt = re.search(r'<div\b|</div>', html[i:], re.I)
    token = nxt.group(0).lower()
    i += nxt.start()
    if token.startswith('<div'):
        depth += 1
    else:
        depth -= 1
        if depth == 0:
            end = i + len('</div>')
            html = html[:start] + block + html[end:]
            break
    i += len(nxt.group(0))
html_path.write_text(html, encoding="utf-8")

js_path = app / "app.20261028c.js"
js = js_path.read_text(encoding="utf-8")
if "openai-image-2-6-sunburst" not in js:
    js = js.replace(
        "const MODEL_LABELS = {\n",
        "const MODEL_LABELS = {\n"
        "        'openai-image-2-6-sunburst': '2.6 SUNBURST',\n"
        "        'openai-image-2-6-flare': '2.6 FLARE',\n"
        "        'mai-flash': 'MAI FLASH',\n"
        "        'mai-pro': 'MAI PRO',\n"
        "        'flux-fast': 'FLUX FAST',\n"
        "        'flux-quality': 'FLUX QUALITY',\n",
        1,
    )
    js_path.write_text(js, encoding="utf-8")
print("ok")
