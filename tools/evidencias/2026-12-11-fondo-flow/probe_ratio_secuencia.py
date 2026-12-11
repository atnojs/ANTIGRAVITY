#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Estabilidad: secuencia de trabajos como los del worker (modelo + proporción).

Cada paso debe dejar el modelo pedido (chip) y la proporción pedida. No genera.
"""
import asyncio
import sys

from flow_provider import startup, shutdown, create_project, get_page
import flow_provider.configure as cfg

PLAN = [
    ("16:9", "Nano Banana 3"),
    ("3:4", "Nano Banana 2 Lite"),
    ("9:16", "Nano Banana 3"),
    ("1:1", "Nano Banana 3"),
    ("3:4", "Nano Banana 3"),
    ("16:9", "Nano Banana 2 Lite"),
    ("3:4", "Nano Banana 2 Lite"),
]


async def main() -> int:
    fallos = []
    await startup()
    try:
        page = await get_page()
        await create_project()
        for i, (ratio, modelo) in enumerate(PLAN, 1):
            try:
                await cfg.select_image_mode(aspect_ratio=ratio, count=1, model=modelo, force=True)
                # El panel se cierra al aplicar: se reabre para leer la proporción
                # (el chip usa iconos genéricos para 3:4, 1:1 y 4:3).
                await cfg._open_tune(page)
                r = await cfg._ratio_actual(page)
                m = await cfg._modelo_aplicado(page)
                ok_ratio = r == ratio
                ok_modelo = cfg._modelo_en_texto(m, cfg.IMAGE_MODELS + cfg.MODEL_ALIASES.get(modelo, []) + [modelo]) is not None
                print(f"{'OK   ' if ok_ratio and ok_modelo else 'FALLO'} paso {i}: pedido {modelo} {ratio} -> modelo={m!r} ratio={r!r}")
                if not (ok_ratio and ok_modelo):
                    fallos.append((i, modelo, ratio, m, r))
            except Exception as e:
                print(f"FALLO paso {i}: {modelo} {ratio} -> {type(e).__name__}: {e}")
                fallos.append((i, modelo, ratio, "excepcion", str(e)[:120]))
    finally:
        await shutdown()
    print("\nRESULTADO:", "TODO OK" if not fallos else f"FALLOS: {fallos}")
    return 0 if not fallos else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
