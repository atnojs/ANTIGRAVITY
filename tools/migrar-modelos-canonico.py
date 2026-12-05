#!/usr/bin/env python3
"""Migra el selector de las apps canónicas de API a los 7 modelos nuevos.

Uso: python tools/migrar-modelos-canonico.py <app> [<app> ...]
No toca apps con Flow ni selectores personalizados; esas van en otra tanda.
"""
import re
import sys
from pathlib import Path

ROOT = Path(r"E:\ANTIGRAVITY")
APPS = [
    "angulos_de_camara",
    "color",
    "creador_memes",
    "generador_ia",
    "generador_ia_flux",
    "infografia-referencia",
    "json",
    "outfit",
    "prompts_predeterminados",
    "vestir_modelo",
    "imagenes_ia/copiar_estilo",
]

BUTTONS = [
    ("openai-image-2-low", "IMAGE 2 LOW", "gpt-image-2 · calidad baja, la más rápida y económica", True),
    ("openai-image-2-6-sunburst", "SUNBURST", "gpt-image-2.6-sunburst · máxima calidad de imagen", False),
    ("openai-image-2-6-flare", "FLARE", "gpt-image-2.6-flare · casi Sunburst, más rápido", False),
    ("mai-flash", "FLASH", "mai-image-2.7-flash · edición 1180 Elo, el mejor valor", False),
    ("mai-pro", "PRO", "mai-image-2.7 · nº1 en edición (1218 Elo)", False),
    ("flux-fast", "FAST", "flux-3.1-fast · rápido y barato", False),
    ("flux-quality", "QUALITY", "flux-3.1-quality · tipografía y detalle fino 1K/2K/4K", False),
]
GROUPS = [
    ("OPENAI", BUTTONS[0:3]),
    ("MICROSOFT", BUTTONS[3:5]),
    ("FLUX", BUTTONS[5:7]),
]


def selector_block() -> str:
    out = [
        '        <div id="model-selector" class="model-selector">',
        '          <span class="model-selector-label">Modelo IA <span class="model-quality-hint">Calidad / Precio</span></span>',
        '          <div class="model-provider-layout" role="group" aria-label="Seleccionar modelo">',
    ]
    for title, buttons in GROUPS:
        out.append('            <div class="model-provider-column">')
        out.append(f'              <span class="model-provider-title">{title}</span>')
        out.append('              <div class="model-toggle-group">')
        for mid, label, tip, active in buttons:
            cls = "model-toggle active" if active else "model-toggle"
            pressed = "true" if active else "false"
            out.append(
                f'                <button type="button" class="{cls}" data-model="{mid}" '
                f'aria-pressed="{pressed}" aria-describedby="model-tooltip" '
                f'data-tooltip="{tip}">{label}</button>'
            )
        out.append('              </div>')
        out.append('            </div>')
    out.append('          </div>')
    out.append('        </div>')
    return "\n".join(out)


def replace_selector(html: str) -> str:
    m = re.search(r'<div[^>]*id="model-selector"[^>]*>', html)
    if not m:
        raise SystemExit("no encuentro #model-selector")
    start = m.start()
    i = m.end()
    depth = 1
    while i < len(html):
        nxt = re.search(r'<div\b|</div>', html[i:], re.I)
        if not nxt:
            raise SystemExit("div sin cerrar")
        token = nxt.group(0).lower()
        i += nxt.start()
        if token.startswith("<div"):
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                end = i + len("</div>")
                return html[:start] + selector_block() + html[end:]
        i += len(nxt.group(0))
    raise SystemExit("no cierro #model-selector")


def add_labels(js: str) -> str:
    if "openai-image-2-6-sunburst" in js:
        return js
    m = re.search(r'((?:const|let|var)\s+MODEL_LABELS\s*=\s*\{)', js)
    if not m:
        return js
    extra = (
        "\n    'openai-image-2-6-sunburst': '2.6 SUNBURST',"
        "\n    'openai-image-2-6-flare': '2.6 FLARE',"
        "\n    'mai-flash': 'MAI FLASH',"
        "\n    'mai-pro': 'MAI PRO',"
        "\n    'flux-fast': 'FLUX FAST',"
        "\n    'flux-quality': 'FLUX QUALITY',"
    )
    return js[:m.end()] + extra + js[m.end():]


def migrate(rel: str) -> None:
    app = ROOT / "apps" / rel
    index = app / "index.html"
    html = index.read_text(encoding="utf-8")
    before = len(re.findall(r'data-model=', html))
    html2 = replace_selector(html)
    after = len(re.findall(r'data-model=', html2))
    index.write_text(html2, encoding="utf-8")
    changed = [index]
    for js in sorted(app.glob("*.js")):
        text = js.read_text(encoding="utf-8", errors="ignore")
        if "MODEL_LABELS" not in text:
            continue
        new = add_labels(text)
        if new != text:
            js.write_text(new, encoding="utf-8")
            changed.append(js)
    print(f"{rel}: botones {before} -> {after}; JS {[p.name for p in changed if p.suffix == '.js']}")


if __name__ == "__main__":
    targets = sys.argv[1:] or APPS
    for rel in targets:
        migrate(rel)
