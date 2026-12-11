"""
Selección de parámetros de generación en el panel de ajustes de Google Flow.

UI actual (validada 2026-09-24 en flow.google.com):
- El activador es el chip inferior izquierdo: button[aria-label="Activador de ajustes"].
- Dentro del panel: toggle Imagen/Vídeo (radios con aria-checked), ratios,
  desplegable de modelo (aria-label "Seleccionar familia de modelos") y cantidad.
- No hay botón Guardar: los cambios se aplican en vivo. Cerrar con Escape.

Optimizado el 2026-10-29: los tiempos fijos (900/700/400/300 ms por clic) se
sustituyen por esperas al elemento real. Más rápido cuando Flow va fino y más
seguro cuando va lento (antes, con la UI lenta, el ratio se quedaba sin aplicar).
"""
import re

from .browser import get_page

SEL_TUNE_BTN = 'button[aria-label="Activador de ajustes"]'
SEL_RADIO_IMAGEN = '[role="radio"]:has-text("Imagen")'
SEL_RADIO_VIDEO = '[role="radio"]:has-text("Vídeo")'
SEL_MODEL_TRIGGER = 'button[aria-label="Seleccionar familia de modelos"]'
# UI 2026-12: la proporción ya no es un grupo de radios del panel, sino un
# desplegable propio («Relación de aspecto: 16:9») con opciones
# [role=menuitemradio] del tipo «9:16 Historias», «3:4 Retrato», «1:1 Perfil».
# UI 2026-12-11: el menú se PRE-RENDERIZA oculto (opacidad 0, pero con caja), así
# que buscar [role=menuitemradio] en todo el documento devolvía una copia
# invisible: el clic con force no seleccionaba nada y el panel se cerraba. Hay
# que exigir el panel realmente desplegado y pulsar sin force (verifica el
# elemento en el punto). De ahí SEL_RATIO_MENU y las esperas de abajo.
SEL_RATIO_BTN = 'button[aria-label^="Relación de aspecto"], button[aria-label^="Aspect ratio"]'
SEL_RATIO_MENU = '.mat-mdc-menu-panel.aspect-ratio-menu-panel'
SEL_RATIO_OPTION = '[role="menuitemradio"]'

VIDEO_RATIO_FALLBACK = {"4:3": "16:9", "1:1": "16:9", "3:4": "9:16"}

IMAGE_MODELS = ["Nano Banana 3", "Nano Banana 2 Lite", "Nano Banana 2"]
# OJO 2026-12-11: «Nano Banana Pro» desapareció del menú de Flow (solo quedan
# Nano Banana 2 Lite, Nano Banana 2.1 y Nano Banana 3). Si una app lo pide, el
# worker falla con «no está en el menú» en vez de generar con otro modelo.
VIDEO_MODELS = ["Veo 3.1 - Lite", "Veo 3.1 - Fast", "Veo 3.1 - Quality", "Omni Flash"]

# Flow renombra modelos sin avisar: el 2026-10-26 «Nano Banana 2» pasó a
# «Nano Banana 2.1» y «Omni Flash» ya se llamaba «Omni 1.1 Flash». Se pide
# primero el nombre exacto y, solo si ya no existe, sus alias conocidos.
MODEL_ALIASES = {
    "Nano Banana 2": ["Nano Banana 2.1"],
    "Omni Flash": ["Omni 1.1 Flash"],
}

# Ajustes ya aplicados en este proceso. En un lote (un solo proyecto de Flow) el
# segundo trabajo con el mismo modelo/ratio/cantidad no necesita volver a abrir
# el panel: ahorra ~3 s por imagen (medido 2026-10-29).
_LAST_IMAGE = None
_LAST_VIDEO = None


async def _open_tune(page) -> bool:
    """Abre el panel de ajustes. Devuelve True si el panel está abierto."""
    # UI 2026-11: el panel se abre con el chip del compositor, pero el banner de
    # cookies («Entendido») puede taparlo y el clic se pierde. Se cierra el banner
    # y, si el panel no aparece, se reintenta con un clic de ratón real.
    try:
        banner = page.locator('button:has-text("Entendido"), button:has-text("Aceptar todo")')
        if await banner.count() and await banner.first.is_visible():
            await banner.first.click()
            await page.wait_for_timeout(300)
    except Exception:
        pass

    btn = page.locator(SEL_TUNE_BTN).first
    await btn.wait_for(state="visible", timeout=15000)

    for intento in range(3):
        # Se mira la VISIBILIDAD del desplegable de modelo: si el panel se abrió
        # antes y se cerró, el nodo sigue en el DOM y un count() daría un falso
        # «ya está abierto» (el ratio se quedaba sin aplicar).
        trigger = page.locator(SEL_MODEL_TRIGGER)
        if await trigger.count() and await trigger.first.is_visible():
            return True  # el panel ya estaba abierto
        try:
            await btn.click(timeout=5000)
        except Exception:
            box = await btn.bounding_box()
            if box:
                await page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        try:
            await page.locator(SEL_MODEL_TRIGGER).first.wait_for(state="visible", timeout=4000)
            return True
        except Exception:
            await page.wait_for_timeout(300)
    # Ultimo intento: dejar que el llamante falle con su mensaje.
    try:
        await page.locator(SEL_MODEL_TRIGGER).first.wait_for(state="visible", timeout=3000)
        return True
    except Exception:
        return False


async def _close_tune(page) -> None:
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(200)


async def _click_radio(page, selector: str, what: str) -> None:
    loc = page.locator(selector)
    try:
        await loc.first.wait_for(state="visible", timeout=6000)
    except Exception:
        print(f"  aviso: no encontré {what} ({selector}); se mantiene el valor por defecto de Flow.")
        return
    radio = loc.first
    if (await radio.get_attribute("aria-checked")) != "true":
        await radio.click(force=True)
        await page.wait_for_timeout(200)


def _normalizar_ratio(texto: str) -> str | None:
    """Saca «9:16» de un aria-label («Relación de aspecto: 9:16») o de un icono
    de Material («crop_9_16»). Devuelve None si no hay proporción reconocible."""
    if not texto:
        return None
    m = re.search(r"(\d{1,2}:\d{1,2})\s*$", texto.strip())
    if m:
        return m.group(1)
    m = re.search(r"crop_(\d{1,2})_(\d{1,2})", texto)
    if m:
        return f"{m.group(1)}:{m.group(2)}"
    return None


async def _ratio_actual(page) -> str | None:
    """Proporción que Flow tiene puesta ahora mismo.

    Se lee del botón del panel y, si el panel está cerrado, del chip de ajustes
    (que pinta el icono `crop_9_16`). Así se puede confirmar aunque el panel se
    haya cerrado al elegir. Se reintenta porque justo después de cerrar el panel
    la interfaz repinta el chip y puede no estar legible en ese instante.
    """
    for intento in range(4):
        try:
            btn = page.locator(SEL_RATIO_BTN).first
            if await btn.count() and await btn.is_visible():
                label = await btn.get_attribute("aria-label")
                ratio = _normalizar_ratio(label or "")
                if ratio:
                    return ratio
        except Exception:
            pass
        try:
            chip = await page.evaluate(
                """() => {
                    const c = document.querySelector('button[aria-label="Activador de ajustes"]');
                    return c ? (c.innerText || '') : '';
                }"""
            )
            ratio = _normalizar_ratio(chip or "")
            if ratio:
                return ratio
        except Exception:
            pass
        if intento < 3:
            await page.wait_for_timeout(200)
    return None


async def _menu_ratio_abierto(page) -> bool:
    """True solo si el menú de proporción está desplegado de verdad.

    El nodo existe siempre (pre-renderizado) con caja; lo que distingue al menú
    abierto es su opacidad y que no esté oculto.
    """
    try:
        return bool(await page.evaluate(
            """(sel) => {
                const p = document.querySelector(sel);
                if (!p) return false;
                const r = p.getBoundingClientRect();
                const st = getComputedStyle(p);
                return r.width > 1 && r.height > 1
                    && st.visibility !== 'hidden' && st.display !== 'none'
                    && Number(st.opacity) > 0.5;
            }""",
            SEL_RATIO_MENU,
        ))
    except Exception:
        return False


async def _esperar_menu_ratio(page, timeout_ms: int = 5000) -> bool:
    restante = timeout_ms
    while restante > 0:
        if await _menu_ratio_abierto(page):
            return True
        await page.wait_for_timeout(150)
        restante -= 150
    return False


async def _abrir_menu_ratio(page) -> bool:
    """Abre el desplegable de proporción. Clic sin force: con force se pulsaba
    un punto tapado y el panel se cerraba sin elegir nada (2026-12-11)."""
    btn = page.locator(SEL_RATIO_BTN).first
    if not await btn.count() or not await btn.is_visible():
        await _open_tune(page)
    try:
        await btn.wait_for(state="visible", timeout=8000)
    except Exception:
        return False
    if await _menu_ratio_abierto(page):
        return True
    # Si quedó otro menú abierto (p. ej. el de modelos cerrando), tapa el botón:
    # se cierra antes de intentar el clic.
    try:
        otros = await page.evaluate(
            """() => Array.from(document.querySelectorAll('[role="menu"]')).filter(e => {
                const r = e.getBoundingClientRect(); const st = getComputedStyle(e);
                return r.width > 1 && r.height > 1 && Number(st.opacity) > 0.5
                    && !e.classList.contains('aspect-ratio-menu-panel');
            }).length"""
        )
        if otros:
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(250)
    except Exception:
        pass
    for _ in range(3):
        try:
            await btn.click()
        except Exception:
            # Último recurso: clic por coordenadas del propio botón.
            try:
                box = await btn.bounding_box()
                if box:
                    await page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            except Exception:
                pass
        if await _esperar_menu_ratio(page, 4000):
            return True
        await page.wait_for_timeout(250)
    return False


async def _pulsar_opcion_ratio(page, ratio: str) -> bool:
    """Pulsa la opción de proporción DENTRO del menú abierto.

    Se resuelve por JS sobre el panel desplegado para no coger una copia oculta,
    y se pulsa sin force: Playwright comprueba que el punto es el elemento.
    """
    patron = r"^\s*" + re.escape(ratio) + r"(?![\d])"
    try:
        handle = await page.evaluate_handle(
            """([sel, patron]) => {
                const re = new RegExp(patron);
                const menu = document.querySelector(sel);
                if (!menu) return null;
                const st = getComputedStyle(menu);
                if (st.visibility === 'hidden' || st.display === 'none'
                    || Number(st.opacity) <= 0.5) return null;
                for (const o of menu.querySelectorAll('[role="menuitemradio"]')) {
                    const t = (o.innerText || '').replace(/\\s+/g, ' ').trim();
                    if (re.test(t)) return o;
                }
                return null;
            }""",
            [SEL_RATIO_MENU, patron],
        )
        opcion = handle.as_element()
    except Exception:
        opcion = None
    if opcion is None:
        return False
    try:
        await opcion.click()
        return True
    except Exception:
        try:
            await opcion.scroll_into_view_if_needed(timeout=1500)
            await opcion.click(timeout=3000)
            return True
        except Exception:
            return False


async def _confirmar_ratio(page, ratio: str, timeout_ms: int = 1200) -> bool:
    """Espera a que Flow tenga puesta la proporción pedida."""
    restante = timeout_ms
    panel_abierto = True
    while restante > 0:
        actual = await _ratio_actual(page)
        if actual == ratio:
            return True
        if actual is None and panel_abierto:
            # Elegir la proporción puede cerrar el panel: se reabre para leerlo.
            await _open_tune(page)
            await page.wait_for_timeout(200)
            if (await _ratio_actual(page)) == ratio:
                return True
            panel_abierto = False
        await page.wait_for_timeout(150)
        restante -= 150
    return False


async def _set_aspect_ratio(page, ratio: str) -> bool:
    """Fija la proporción con el desplegable de la UI 2026-12.

    Devuelve True solo si Flow confirma el cambio. Se intenta hasta 3 veces
    (el panel se repinta al cambiar de modelo o al adjuntar referencias) y se
    confirma leyendo el propio control, no dando por hecho el clic.
    """
    if (await _ratio_actual(page)) == ratio:
        return True

    for intento in range(1, 4):
        if not await _abrir_menu_ratio(page):
            print(f"  aviso: no pude abrir el desplegable de proporción (intento {intento}).")
            await _open_tune(page)
            await page.wait_for_timeout(300)
            continue

        if not await _pulsar_opcion_ratio(page, ratio):
            print(f"  aviso: el desplegable de proporción no ofrece {ratio} (intento {intento}).")
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(200)
            # Sin la opción no hay nada que reintentar: no existe en esta UI.
            return False

        # Confirmación: el aria-label del botón cambia al elegir; si el panel se
        # cierra, se reabre para leer el control de verdad (el icono del chip no
        # identifica todas las proporciones: 3:4 y 4:3 comparten iconos genéricos).
        if await _confirmar_ratio(page, ratio, timeout_ms=1200):
            return True

        # No se confirmó: reabrir el panel y volver a leer antes de reintentar.
        await page.keyboard.press("Escape")
        await _open_tune(page)
        await page.wait_for_timeout(200)
        if (await _ratio_actual(page)) == ratio:
            return True

    print(f"  aviso: Flow no confirmó la proporción {ratio}; se mantiene la del panel.")
    return False



async def _modelo_aplicado(page) -> str:
    """Modelo que Flow tiene seleccionado ahora mismo.

    Se lee del chip de ajustes (siempre visible: «🍌 Nano Banana 3 crop_9_16 x1»)
    y, si el panel está abierto, también del desplegable. Cambiar de modelo
    **cierra** el panel, así que mirar solo el desplegable daba falsos negativos.
    """
    try:
        texto = await page.evaluate(
            """() => {
                const chip = document.querySelector('button[aria-label="Activador de ajustes"]');
                const trig = document.querySelector('button[aria-label="Seleccionar familia de modelos"]');
                const partes = [];
                if (chip) partes.push(chip.innerText || '');
                if (trig && trig.getBoundingClientRect().height > 0) partes.push(trig.innerText || '');
                return partes.join(' | ');
            }"""
        )
    except Exception:
        return ""
    limpio = re.sub(r"\s+", " ", texto or "").strip()
    return limpio.replace("arrow_drop_down", "").strip()


def _modelo_en_texto(texto: str, candidatos: list[str]) -> str | None:
    """Nombre de modelo que aparece en el texto, prefiriendo el MÁS LARGO.

    «Nano Banana 2» es prefijo de «Nano Banana 2 Lite» y de «Nano Banana 2.1»:
    sin ordenar por longitud se daba por puesto el modelo equivocado (2026-12-11).
    """
    limpio = texto or ""
    for nombre in sorted({c for c in candidatos if c}, key=len, reverse=True):
        if nombre in limpio:
            return nombre
    return None


async def _menu_modelos_abierto(page) -> bool:
    """True si el menú de modelos está desplegado de verdad (no una copia oculta)."""
    try:
        return bool(await page.evaluate(
            """() => Array.from(document.querySelectorAll('[role="menuitem"]')).some(e => {
                const r = e.getBoundingClientRect();
                const menu = e.closest('[role="menu"]') || e;
                const st = getComputedStyle(menu);
                return r.width > 1 && r.height > 1 && Number(st.opacity) > 0.5
                    && st.visibility !== 'hidden' && st.display !== 'none';
            })"""
        ))
    except Exception:
        return False


async def _pulsar_modelo(page, nombre: str) -> bool:
    """Pulsa el modelo pedido dentro del menú ABIERTO (no en copias ocultas).

    Sin `force`: Playwright comprueba que el punto que pulsa es el elemento.
    """
    patron = re.escape(nombre) + r"\s*$"
    try:
        handle = await page.evaluate_handle(
            """([patron]) => {
                const re = new RegExp(patron);
                for (const it of Array.from(document.querySelectorAll('[role="menuitem"]'))) {
                    const r = it.getBoundingClientRect();
                    const menu = it.closest('[role="menu"]') || it;
                    const st = getComputedStyle(menu);
                    if (r.width <= 1 || r.height <= 1) continue;
                    if (Number(st.opacity) <= 0.5 || st.visibility === 'hidden' || st.display === 'none') continue;
                    const t = (it.innerText || '').replace(/\\s+/g, ' ').trim();
                    if (re.test(t)) return it;
                }
                return null;
            }""",
            [patron],
        )
        opcion = handle.as_element()
    except Exception:
        opcion = None
    if opcion is None:
        return False
    try:
        await opcion.click()
        return True
    except Exception:
        return False


async def _select_model(page, model: str, valid: list[str]) -> None:
    if not model:
        return
    trig = page.locator(SEL_MODEL_TRIGGER)
    if await trig.count() == 0:
        # Seguir con el modelo que Flow tenga seleccionado gastaría puntos y
        # devolvería otro modelo distinto del pedido: mejor abortar.
        raise ValueError("no encontré el desplegable de modelo de Flow")
    aceptados = [model] + MODEL_ALIASES.get(model, [])
    candidatos = aceptados + list(valid)
    aplicado = await _modelo_aplicado(page)
    if _modelo_en_texto(aplicado, candidatos) in aceptados:
        # Ya está puesto: no se toca el panel (evita cerrarlo y reabrirlo).
        print(f"  modelo ya aplicado: {aplicado}")
        return

    # Hasta 3 intentos: el panel se repinta, el menú puede tardar en abrir y un
    # clic con `force` podía caer en una copia oculta del menú (2026-12-11).
    for intento in range(1, 4):
        if not await _open_tune(page):
            continue
        try:
            await trig.first.click()
        except Exception:
            try:
                await trig.first.click(force=True)
            except Exception:
                continue
        abierto = False
        for _ in range(30):
            if await _menu_modelos_abierto(page):
                abierto = True
                break
            await page.wait_for_timeout(150)
        if not abierto:
            print(f"  aviso: el menú de modelos no se abrió (intento {intento}).")
            await page.keyboard.press("Escape")
            continue

        pulsado = False
        nombre_elegido = model
        # El menú se pinta por partes: se espera al ítem concreto, no solo a que
        # haya algún menuitem visible.
        for _ in range(8):
            for nombre in aceptados:
                if await _pulsar_modelo(page, nombre):
                    pulsado = True
                    nombre_elegido = nombre
                    if nombre != model:
                        print(f"  aviso: Flow ya no llama «{model}» al modelo; uso «{nombre}».")
                    break
            if pulsado:
                break
            await page.wait_for_timeout(150)
        if not pulsado:
            print(f"  aviso: modelo «{model}» fuera del menú (intento {intento}).")
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(200)
            continue

        for _ in range(15):
            aplicado = await _modelo_aplicado(page)
            if _modelo_en_texto(aplicado, candidatos) == nombre_elegido:
                print(f"  modelo aplicado: {aplicado}")
                # El menú de modelos se cierra con animación y su overlay tapa el
                # botón de proporción: si no se espera, el clic del formato cae en
                # el menú y el AR falla (visto 2026-12-11, 1 trabajo perdido).
                for _ in range(20):
                    if not await _menu_modelos_abierto(page):
                        return
                    await page.wait_for_timeout(100)
                await page.keyboard.press("Escape")
                await page.wait_for_timeout(200)
                return
            await page.wait_for_timeout(200)
        print(f"  aviso: Flow no cambió de modelo (se ve «{aplicado or 'sin modelo'}»); reintento {intento}.")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(200)

    aplicado = await _modelo_aplicado(page)
    if _modelo_en_texto(aplicado, candidatos) in aceptados:
        return
    raise ValueError(
        f"modelo '{model}' no aplicado por Flow (se ve «{aplicado or 'sin modelo'}»). "
        f"Válidos en el menú: {valid}. No se genera para no usar otro modelo del pedido."
    )


async def select_image_mode(
    aspect_ratio: str = "9:16",
    count: int = 1,
    model: str = "Nano Banana 2",
    force: bool = False,
) -> None:
    """Configura tipo, ratio, cantidad y modelo de IMAGEN. Debe llamarse con lock.

    ``force`` vuelve a aplicar los ajustes aunque ya coincidan con los últimos:
    la UI nueva cambia el ratio sola al adjuntar una imagen de referencia, así
    que hay que reaplicarlo después de subirla.
    """
    global _LAST_IMAGE, _LAST_VIDEO
    page = await get_page()

    if aspect_ratio not in ("16:9", "4:3", "1:1", "3:4", "9:16"):
        raise ValueError(f"aspect_ratio '{aspect_ratio}' no válido. Opciones: 16:9, 4:3, 1:1, 3:4, 9:16")

    key = (aspect_ratio, count, model)
    if _LAST_IMAGE == key and not force:
        return

    await _open_tune(page)
    await _click_radio(page, SEL_RADIO_IMAGEN, "toggle Imagen")
    if count in (1, 2, 3, 4):
        await _click_radio(page, f'[role="radio"]:has-text("x{count}")', f"cantidad x{count}")
    await _select_model(page, model, IMAGE_MODELS)
    # Cambiar de modelo cierra el panel de ajustes: hay que reabrirlo antes de
    # tocar la proporción, y esta va AL FINAL para que nada la devuelva al
    # valor por defecto.
    await _open_tune(page)
    aplicado = await _set_aspect_ratio(page, aspect_ratio)
    await _close_tune(page)
    if not aplicado:
        # Se generaría con un formato que el usuario no pidió y la app lo
        # guardaría como si fuese el suyo: mejor un error explícito.
        raise ValueError(
            f"Flow no aplicó la proporción {aspect_ratio}; no se genera para no devolver "
            "una imagen con otro formato. Revisa el desplegable «Relación de aspecto» de Flow."
        )
    _LAST_IMAGE = key
    _LAST_VIDEO = None


async def select_video_mode(
    mode: str = "texto",
    model: str = "Veo 3.1 - Lite",
    aspect_ratio: str = "9:16",
    count: int = 1,
) -> None:
    """Configura tipo, ratio, cantidad y modelo de VIDEO. Debe llamarse con lock.

    'mode': 'texto' (default) usa el modo Ingredientes de la UI actual.
    'fotogramas' activa el modo Fotogramas (start/end frames).
    """
    global _LAST_IMAGE, _LAST_VIDEO
    page = await get_page()

    ratio = VIDEO_RATIO_FALLBACK.get(aspect_ratio, aspect_ratio)
    if ratio != aspect_ratio:
        print(f"  aviso: el video solo admite 16:9 o 9:16; uso {ratio} en lugar de {aspect_ratio}.")
    if ratio not in ("16:9", "9:16"):
        raise ValueError(f"aspect_ratio '{aspect_ratio}' no válido para video (16:9 o 9:16).")

    key = (mode, model, ratio, count)
    if _LAST_VIDEO == key:
        return

    await _open_tune(page)
    await _click_radio(page, SEL_RADIO_VIDEO, "toggle Vídeo")
    if mode == "fotogramas":
        await _click_radio(page, '[role="radio"]:has-text("Fotogramas")', "modo Fotogramas")
    else:
        await _click_radio(page, '[role="radio"]:has-text("Ingredientes")', "modo Ingredientes")
    await _click_radio(page, f'[role="radio"]:has-text("{ratio}")', f"ratio {ratio}")
    if count in (1, 2, 3, 4):
        await _click_radio(page, f'[role="radio"]:has-text("x{count}")', f"cantidad x{count}")
    await _select_model(page, model, VIDEO_MODELS)
    await _close_tune(page)
    _LAST_VIDEO = key
    _LAST_IMAGE = None
