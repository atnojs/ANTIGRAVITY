#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Volcado del menú de modelos de Flow + comprobación del modelo que queda puesto.

No genera: abre un proyecto, abre el desplegable de modelo y lista los textos
reales (para detectar renombrados), luego prueba a seleccionar cada modelo y lee
el chip. Guarda capturas.
"""
import asyncio
import json
import sys
from pathlib import Path

from flow_provider import startup, shutdown, create_project, get_page
import flow_provider.configure as cfg

OUT = Path(__file__).parent / "outputs" / "probe_modelo"


async def volcar_menu(page):
    await cfg._open_tune(page)
    trig = page.locator(cfg.SEL_MODEL_TRIGGER).first
    await trig.click(force=True)
    try:
        await page.locator('[role="menuitem"]').first.wait_for(state="visible", timeout=6000)
    except Exception:
        await trig.click(force=True)
        await page.locator('[role="menuitem"]').first.wait_for(state="visible", timeout=6000)
    texto = await page.evaluate(
        """() => Array.from(document.querySelectorAll('[role="menuitem"]'))
                 .filter(e => e.getBoundingClientRect().height > 0)
                 .map(e => (e.innerText || '').replace(/\\s+/g, ' ').trim())"""
    )
    await page.screenshot(path=str(OUT / "menu-modelos.png"))
    await page.keyboard.press("Escape")
    return texto


async def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    modelos = ["Nano Banana 3", "Nano Banana 2 Lite", "Nano Banana 2", "Nano Banana Pro", "Nano Banana 3"]
    fallos = []
    await startup()
    try:
        page = await get_page()
        await create_project()
        menu = await volcar_menu(page)
        print("=== menú de modelos de Flow ===")
        for m in menu:
            print("   ", m)
        print("json:", json.dumps(menu, ensure_ascii=False))

        print("\n=== selección ===")
        for modelo in modelos:
            try:
                await cfg.select_image_mode(aspect_ratio="3:4", count=1, model=modelo, force=True)
                aplicado = await cfg._modelo_aplicado(page)
                ok = modelo in aplicado or any(a in aplicado for a in cfg.MODEL_ALIASES.get(modelo, []))
                print(f"{'OK   ' if ok else 'FALLO'} pedido={modelo!r:22} chip={aplicado!r}")
                if not ok:
                    fallos.append((modelo, aplicado))
                await page.screenshot(path=str(OUT / f"chip-{modelo.replace(' ', '-')}.png"))
            except Exception as e:
                print(f"FALLO pedido={modelo!r} excepcion: {type(e).__name__}: {e}")
                fallos.append((modelo, str(e)))
    finally:
        await shutdown()
    print("\nRESULTADO:", "TODO OK" if not fallos else f"FALLOS: {fallos}")
    return 0 if not fallos else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
