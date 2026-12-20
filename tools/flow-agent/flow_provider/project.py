"""
Creación y navegación de proyectos en Google Flow.
"""
from .browser import get_page

FLOW_BASE_URL = "https://labs.google/fx/es-419/tools/flow"
HOME_URL = "https://flow.google.com/"


import re
from urllib.parse import urlsplit


def new_project_button(page):
    return page.get_by_role("button", name=re.compile(
        r"Nuevo proyecto|Proyecto nuevo|New project", re.I
    )).first


def projects_tab(page):
    return page.get_by_role("tab", name=re.compile(r"Proyectos|Projects", re.I)).first


async def login_required(page):
    url = urlsplit(page.url)
    if url.hostname == "accounts.google.com":
        return True
    login = page.locator('a[href^="https://accounts.google.com/ServiceLogin"], a[aria-label="Iniciar sesión"], a[aria-label="Sign in"]')
    return url.hostname == "flow.google.com" and url.path.rstrip("/") == "/about" and await login.count() > 0


async def wait_for_home(page):
    skip = page.locator(".walkthrough-dialog").get_by_role("button", name=re.compile(r"^(Skip|Omitir|Saltar)$", re.I))
    await page.add_locator_handler(skip, lambda button: button.click())
    opened = False
    for _ in range(30):
        if await new_project_button(page).is_visible():
            return
        if not opened and await projects_tab(page).is_visible():
            await projects_tab(page).click(timeout=5000)
            opened = True
        if await login_required(page):
            raise RuntimeError("Google Flow necesita iniciar sesión en el PC. Abre Renovar-Flow.bat en tools/flow-agent y vuelve a intentarlo.")
        await page.wait_for_timeout(1000)
    raise RuntimeError("Google Flow no mostró Nuevo proyecto en 30 segundos. Comprueba la página de Flow y los avisos pendientes en el PC.")

async def _dismiss_fullscreen_viewer(page) -> None:
    """Presiona Escape para cerrar cualquier visor/lightbox que se haya abierto accidentalmente."""
    try:
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(1000)
    except Exception:
        pass


async def ensure_all_media_tab(page) -> None:
    """Asegura que el panel lateral izquierdo esté en 'Todo el contenido multimedia'.
    
    Debe llamarse antes de cualquier operación que necesite encontrar
    imágenes o videos en el canvas principal del proyecto.
    """
    try:
        # El botón tiene un ícono google-symbols "dashboard" y el texto accesible oculto
        all_media_btn = page.locator('button:has(i:text-is("dashboard"))')
        
        if await all_media_btn.count() > 0 and await all_media_btn.first.is_visible():
            await all_media_btn.first.click()
            await page.wait_for_timeout(1500)
    except Exception:
        pass


async def create_project() -> tuple[str, str]:
    """Crea un proyecto nuevo en Flow. Retorna (project_uuid, project_url).
    Debe llamarse mientras se sostiene get_lock().
    """
    page = await get_page()
    await page.goto(FLOW_BASE_URL, wait_until="domcontentloaded")
    await page.wait_for_load_state("domcontentloaded")
    await page.wait_for_timeout(4000)

    # UI nueva (sept 2026): Google puede meter directo en un proyecto.
    # Volver a la home para crear uno nuevo limpio.
    if "/project/" in page.url:
        await page.goto(HOME_URL, wait_until="domcontentloaded")
        await page.wait_for_load_state("domcontentloaded")
        await page.wait_for_timeout(4000)

    # Cerrar modal de novedades si aparece
    try:
        modal_btn = page.locator('button[aria-current="true"]')
        if await modal_btn.count() > 0:
            await modal_btn.first.click()
            await page.wait_for_timeout(1000)
    except Exception:
        pass

    await wait_for_home(page)
    await new_project_button(page).click(timeout=15000)

    # Esperar URL de proyecto
    await page.wait_for_url("**/project/**", timeout=15000)
    project_url = page.url
    project_uuid = project_url.rstrip("/").split("/")[-1]

    # Esperar SPA render — CRÍTICO sin esto pantalla negra
    await page.wait_for_load_state("domcontentloaded")
    await page.wait_for_timeout(5000)
    await page.wait_for_selector('button:has-text("Agente"), button:has-text("Crear"), button:has-text("Banana"), button:has-text("Veo"), button:has-text("Agent"), button:has-text("Create")', timeout=15000)

    await _dismiss_fullscreen_viewer(page)
    await ensure_all_media_tab(page)
    return project_uuid, project_url


async def navigate_to_project(project_uuid: str) -> None:
    """Navega a un proyecto existente. Debe llamarse con lock."""
    page = await get_page()
    target_url = f"{FLOW_BASE_URL}/project/{project_uuid}"
    if page.url != target_url:
        await page.goto(target_url, wait_until="domcontentloaded")
        await page.wait_for_load_state("domcontentloaded")
        await page.wait_for_timeout(5000)
        await page.wait_for_selector('button:has-text("Agente"), button:has-text("Crear"), button:has-text("Banana"), button:has-text("Veo"), button:has-text("Agent"), button:has-text("Create")', timeout=15000)

    # Siempre al entrar al proyecto: cerrar visores accidentales y asegurar pestaña correcta
    await _dismiss_fullscreen_viewer(page)
    await ensure_all_media_tab(page)


