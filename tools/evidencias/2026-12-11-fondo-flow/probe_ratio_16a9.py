#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Reproduce el fallo REAL: cambiar de 16:9 a 3:4 después de cambiar de modelo."""
import asyncio
import json
import sys
from pathlib import Path

from flow_provider import startup, shutdown, create_project, get_page
import flow_provider.configure as cfg

OUT = Path(__file__).parent / "outputs" / "probe_ratio"


async def estado(page, titulo):
    d = await page.evaluate(
        """() => {
            const vis = (el) => {
                const r = el.getBoundingClientRect(); const st = getComputedStyle(el);
                return r.width > 1 && r.height > 1 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.5;
            };
            const q = (s) => document.querySelector(s);
            const chip = q('button[aria-label="Activador de ajustes"]');
            const model = q('button[aria-label="Seleccionar familia de modelos"]');
            const ratio = q('button[aria-label^="Relación de aspecto"]');
            const menuRatio = q('.mat-mdc-menu-panel.aspect-ratio-menu-panel');
            return {
                chip: chip ? (chip.innerText||'').replace(/\\s+/g,' ').trim() : null,
                modeloTxt: model ? (model.innerText||'').replace(/\\s+/g,' ').trim() : null,
                ratioLabel: ratio ? ratio.getAttribute('aria-label') : null,
                ratioVisible: ratio ? vis(ratio) : null,
                menuRatio: menuRatio ? {op: getComputedStyle(menuRatio).opacity, vis: vis(menuRatio)} : null,
                menusVisibles: Array.from(document.querySelectorAll('[role="menu"]')).filter(vis).length,
            };
        }"""
    )
    print(f"\n### {titulo}\n{json.dumps(d, ensure_ascii=False, indent=1)}")
    return d


async def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    await startup()
    try:
        page = await get_page()
        await create_project()

        print("== 1) dejar 16:9 con Nano Banana 3 (como el trabajo anterior del worker)")
        await cfg.select_image_mode(aspect_ratio="16:9", count=1, model="Nano Banana 3", force=True)
        await estado(page, "tras 16:9")

        print("\n== 2) ahora 3:4 con Nano Banana 2 Lite, paso a paso")
        print("-- _open_tune ->", await cfg._open_tune(page))
        await cfg._click_radio(page, cfg.SEL_RADIO_IMAGEN, "Imagen")
        await cfg._click_radio(page, '[role="radio"]:has-text("x1")', "x1")
        try:
            await cfg._select_model(page, "Nano Banana 2 Lite", cfg.IMAGE_MODELS)
            print("   modelo OK")
        except Exception as e:
            print("   modelo EXCEPCION:", type(e).__name__, e)
        await estado(page, "tras cambiar de modelo")

        print("-- _open_tune ->", await cfg._open_tune(page))
        print("-- _abrir_menu_ratio ->", await cfg._abrir_menu_ratio(page))
        await estado(page, "menu abierto")
        await page.screenshot(path=str(OUT / "40-menu-ratio-16a9.png"))
        print("-- _pulsar_opcion_ratio('3:4') ->", await cfg._pulsar_opcion_ratio(page, "3:4"))
        await page.wait_for_timeout(1000)
        print("-- _ratio_actual ->", await cfg._ratio_actual(page))
        await estado(page, "tras pulsar 3:4")
        await page.screenshot(path=str(OUT / "41-tras-3-4.png"))
        print("-- _confirmar_ratio ->", await cfg._confirmar_ratio(page, "3:4", timeout_ms=1500))
    finally:
        await shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
