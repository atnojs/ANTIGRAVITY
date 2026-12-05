#!/usr/bin/env python3
"""Migra imagenes_ia/combinar_imagenes al selector de 10 modelos."""
import re
from pathlib import Path

app = Path(r"E:\ANTIGRAVITY\apps\imagenes_ia\combinar_imagenes")
html_path = app / "index.html"
html = html_path.read_text(encoding="utf-8")
block = '''<div id="model-selector" class="model-selector">
                        <span class="model-selector-label">Modelo IA <span class="model-quality-hint">Calidad / Precio</span></span>
                        <div class="model-provider-layout" role="group" aria-label="Seleccionar modelo">
                            <div class="model-provider-row">
                                <div class="model-provider-column">
                                    <span class="model-provider-title">OPENAI</span>
                                    <div class="model-toggle-group">
                                        <button type="button" class="model-toggle active" data-model="openai-image-2-low" aria-pressed="true" aria-describedby="model-tooltip" data-tooltip="gpt-image-2 · calidad baja">IMAGE 2 LOW</button>
                                        <button type="button" class="model-toggle" data-model="openai-image-2-6-sunburst" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="gpt-image-2.6-sunburst · máxima calidad">SUNBURST</button>
                                        <button type="button" class="model-toggle" data-model="openai-image-2-6-flare" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="gpt-image-2.6-flare · casi Sunburst">FLARE</button>
                                    </div>
                                </div>
                                <div class="model-provider-column">
                                    <span class="model-provider-title">MICROSOFT</span>
                                    <div class="model-toggle-group">
                                        <button type="button" class="model-toggle" data-model="mai-flash" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="mai-image-2.7-flash · mejor valor">FLASH</button>
                                        <button type="button" class="model-toggle" data-model="mai-pro" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="mai-image-2.7 · máxima edición">PRO</button>
                                    </div>
                                </div>
                                <div class="model-provider-column">
                                    <span class="model-provider-title">FLUX</span>
                                    <div class="model-toggle-group">
                                        <button type="button" class="model-toggle" data-model="flux-fast" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="flux-3.1-fast · rápido">FAST</button>
                                        <button type="button" class="model-toggle" data-model="flux-quality" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="flux-3.1-quality · detalle fino">QUALITY</button>
                                    </div>
                                </div>
                            </div>
                            <div class="model-provider-row">
                                <div class="model-provider-column">
                                    <span class="model-provider-title">FLOW</span>
                                    <div class="model-toggle-group">
                                        <button type="button" class="model-toggle" data-model="flow-nano-banana-2" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana 2 (gratis en el PC)">NANO BANANA 2</button>
                                        <button type="button" class="model-toggle" data-model="flow-nano-banana-pro" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana Pro (gratis en el PC)">NANO BANANA PRO</button>
                                        <button type="button" class="model-toggle" data-model="flow-nano-banana-2-lite" aria-pressed="false" aria-describedby="model-tooltip" data-tooltip="Flow · Nano Banana 2 Lite (gratis en el PC)">NANO BANANA 2 LITE</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>'''

m = re.search(r'<div[^>]*id="model-selector"[^>]*>', html)
start = m.start(); i = m.end(); depth = 1
while i < len(html):
    nxt = re.search(r'<div\b|</div>', html[i:], re.I)
    token = nxt.group(0).lower(); i += nxt.start()
    if token.startswith('<div'):
        depth += 1
    else:
        depth -= 1
        if depth == 0:
            html = html[:start] + block + html[i + len('</div>'):]
            break
    i += len(nxt.group(0))
html_path.write_text(html, encoding="utf-8")

for js in app.glob("*.js"):
    text = js.read_text(encoding="utf-8", errors="ignore")
    if "MODEL_LABELS" not in text or "openai-image-2-6-sunburst" in text:
        continue
    text = text.replace(
        "const MODEL_LABELS = {\n",
        "const MODEL_LABELS = {\n"
        "    'openai-image-2-6-sunburst': '2.6 SUNBURST',\n"
        "    'openai-image-2-6-flare': '2.6 FLARE',\n"
        "    'mai-flash': 'MAI FLASH',\n"
        "    'mai-pro': 'MAI PRO',\n"
        "    'flux-fast': 'FLUX FAST',\n"
        "    'flux-quality': 'FLUX QUALITY',\n",
        1,
    )
    js.write_text(text, encoding="utf-8")
    print("labels", js.name)
print("ok")
