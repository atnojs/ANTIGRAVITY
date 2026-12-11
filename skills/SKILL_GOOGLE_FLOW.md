---
name: google-flow
description: "SOLO para videos gratis (Veo) vía Google Flow con la CLI instalada en E:/herramientas/google-flow, y para IMPLANTAR el modelo `flow` en una app (cola del PC, conexión permanente y 1-4 imágenes por generación). Activar cuando Antonio pida videos 'con Flow' o 'con Veo', un guion con escenas de video, o añadir el modelo flow a una app. Para selectores de generación o edición de imágenes, usar la referencia canónica de apps/fusion_triple (11 modelos); todas las apps con selector deben mostrar los 4 Flow."
---

# Google Flow (labs.google) — herramienta instalada

## Imágenes: selector canónico

Esta skill no define un selector de imágenes propio. Cuando una app o web incluya generación o edición de imágenes, copiar el bloque vigente de `apps/fusion_triple` (11 modelos): `OPENAI` (`IMAGE 2 LOW`, `SUNBURST`, `FLARE`), `MICROSOFT` (`FLASH`, `PRO`), `FLUX` (`FAST`, `QUALITY`) y `FLOW` (`NANO BANANA 3` primero, `NANO BANANA 2 LITE` activo, `NANO BANANA 2`, `PRO`, gratis) en una segunda fila. Cabecera `Modelo IA Calidad / Precio`. **Nunca dejar el selector en 7 API**: si la app no tiene conector Flow propio, cargar el puente compartido. Orden: de izquierda a derecha, de menor a mayor capacidad dentro de cada grupo. No reutilizar selectores, proveedores ni ejemplos anteriores.

El modelo `flow` NO va por proxy: usa una cola `flow_queue.php` + worker de PC. La app de
referencia es `apps/flow_studio/` (cola propia, historial, lightbox y descarga) con el worker
`E:/herramientas/google-flow/flow_studio_worker.py`, lanzado por la tarea programada
`FlowStudioWorker` cada 2 minutos. El frontend hace `request` y polea `status`; el worker reclama
con `claim`, genera con Flow y sube con `complete` (o `fail`). Publicada en
`https://atnojs.es/apps/flow_studio/`.

**Puente compartido para apps sin conector Flow:** `apps/_shared/flow-models-bridge.20261210.js`
(y `flow-client.20261210.js`, que apunta a `/apps/flow_studio/flow_queue.php`). Se carga con una
sola etiqueta `<script src="/apps/_shared/flow-models-bridge.20261210.js?v=1"></script>` antes de
`</body>`; inyecta el grupo FLOW (una sola vez, fuera del flex y responsive a 393), envía a Flow
cuando se elige uno de sus modelos e intercepta `proxy.php` (o `api.php?action=chat`) devolviendo
`image`/`imageUrl`/`dataUrl`/`candidates` o `respuesta`/`imagen_url`. No cargarlo en apps con Flow
propio: detecta los botones `flow-*` y no duplica. **Todas las apps API-only lo llevan**; no hay
apps en 7.

## Implantación del modelo Flow en una app (patrón obligatorio)

Patrón ya implantado en `apps/fusion_triple`, `apps/editar_generar` y en
`apps/imagenes_ia/combinar_imagenes` (2026-10-28). Toda app que ofrezca el modelo `flow` debe
cumplirlo:

1. **Conector propio por app**: copiar `flow-client.20261028.js` a la carpeta de la app y cargarlo
   antes del JS principal. La cola vive en `/apps/flow_studio/flow_queue.php`; el conector
   resuelve la ruta buscando `/apps/` en `location.pathname`, así sirve también para apps
   anidadas como `apps/imagenes_ia/<app>/`.
2. **Conexión siempre viva**: latido cada 15 s con la pestaña visible y 45 s en segundo plano;
   si falla, reintento con espera creciente (4 s → 20 s) que no se rinde; reconexión inmediata al
   volver a la pestaña, al evento `online`, al foco y al restaurar desde bfcache. La espera de un
   trabajo sobrevive a un corte de red y la petición se reintenta hasta 3 veces.
3. **Estado visible**: píldora «Flow conectado · N en cola» / «Flow sin conexión · Reintentar» en
   el encabezado; al pulsarla se relanza el ping.
4. **Modelos libres**: `flow-nano-banana-3`, `flow-nano-banana-2`, `flow-nano-banana-pro` y
   `flow-nano-banana-2-lite` no piden contraseña (`model-gate.pw.20261128.js`). En el selector
   viajan los ids; en el cuerpo de la petición, los nombres literales que valida la cola
   (`Nano Banana 3`, `Nano Banana 2`, etc.). Si Flow renombra `Nano Banana 3`, el trabajo falla
   con aviso y **nunca** se genera con otro modelo.
5. **De 1 a 4 imágenes por generación (obligatorio)**: la cola admite `count` de 1 a 4. La app
   debe ofrecer un selector 1-4 y encolar esa cantidad en **una sola** petición; todos los ids se
   sondean con **una** consulta `status` por vuelta y cada resultado se guarda en el historial.
   Con modelos de pago (vía proxy) el selector se desactiva con el aviso «Solo con FLOW: el resto
   de modelos genera 1 imagen por solicitud».
6. **Límites que la UI debe avisar**: 2 referencias como máximo (reducirlas a JPEG de ≤1280 px
   antes de encolar: el tope es 6 MB por referencia), formatos 1:1 / 4:3 / 3:4 / 16:9 / 9:16
   (3:2→4:3, 4:5→3:4, 21:9→16:9), sin resolución propia (~1K) y prompt ≤1200 caracteres.
7. **Verificación obligatoria**: una generación real en producción con el worker encendido;
   comprobar la píldora, el avance por imagen, el resultado, el historial y la consola.

## Instrucciones de ejecución (videos)

1. La herramienta vive en `E:/herramientas/google-flow`. El manual canónico y completo es su `SKILL.md`: leerlo antes de usarla. No duplicar aquí sus instrucciones.
2. Ejecutar siempre desde esa carpeta con `python` (no `python3`): `python flow.py image|video|batch ...`.
3. La sesión de Google ya está guardada en `session/flowbot-profile` (permanente). Comprobar con `python flow.py status`. Si caducara, correr `python flow.py login` y pedir a Antonio que inicie sesión en la ventana de Chrome.
4. Resultados en `outputs/` (batch en `outputs/<proyecto>/`). No borrar resultados sin que Antonio los haya visto.

## Avisos

- La copia local está ADAPTADA a la UI de agente de Flow (2026-07, commit local `20687fc`) y validada con imagen y video reales. No reinstalar desde el repo original (`BRPLia/google-flow-skill-v1`): pisaría la adaptación.
- Si Google vuelve a cambiar la UI y fallan los selectores, diagnosticar con Playwright sobre el perfil persistente y ajustar `flow_provider/` (patrón ya aplicado en ese commit).
- UI 2026-09: botón "New project" en inglés; subida de referencia = "Subir archivo multimedia" y confirmación "Añadir a petición" (no "Cargar medios"/"Agregar a la instrucción"). Ver `flow_provider/canvas.py`.
- UI 2026-10-26 (`flow_provider/canvas.py`, `_attach_frame_via_picker`): en **Vídeo → Fotogramas** el compositor ya no tiene el botón "Crear"; tiene los huecos **"Inicio"/"Fin"** y al pulsarlos se abre el panel **"Selecciona una imagen de encuadre"**. Se sube con "Subir archivo…", y **"Añadir a petición" sigue deshabilitado hasta que Flow termina de procesar la subida**: no pulsarlo antes. El vídeo con fotogramas se genera de verdad (probado 2026-10-26: 2.232.476 B, 8 s, 1280×720, H.264+AAC).
- Modelos de Flow: renombrados el 2026-10-26 (`Nano Banana 2` → `Nano Banana 2.1`; `Omni Flash` → `Omni 1.1 Flash`). `flow_provider/configure.py` tiene `MODEL_ALIASES`: pide el nombre exacto y, si ya no existe, el alias; nunca genera con un modelo distinto del pedido.
- UI 2026-12-11 (proporción): el panel de ajustes ahora trae **1K/4K** y **«Nivel de razonamiento»** (Bajo/Medio/Alto), y el desplegable **«Relación de aspecto»** ofrece **18 formatos en dos columnas** (8:1, 4:1, 21:9, 16:9, 3:2, 4:3, 5:4, 1:8, 1:4, 9:16, 2:3, 3:4, 4:5, 1:1…). El menú **se pre-renderiza oculto con caja** (`.mat-mdc-menu-panel.aspect-ratio-menu-panel`, `opacity: 0`): `is_visible()` lo da por visible y `click(force=True)` pulsa una zona tapada sin elegir nada — así se rompió el AR (4/4 fallos el 11/12). Reglas: acotar el locator a ese panel, exigir `opacity > 0,5`, pulsar **sin `force`** y confirmar leyendo el `aria-label` del botón (o reabriendo el panel; el chip usa iconos genéricos `crop_portrait`/`crop_square`/`crop_landscape` para 3:4/1:1/4:3). Versión corregida de referencia: `tools/flow/flow_provider-configure.20261211.py`. Detalle en `tools/memoria/errores.md` (2026-12-11).
- TOKEN DE LA COLA (2026-12-11): el repo es **público**; el token del worker **nunca** va en claro en un fichero versionado. `flow_queue.php` guarda solo su SHA-256 (`QUEUE_TOKEN_SHA256` + `token_ok()`) y el worker lo lee de `FLOW_QUEUE_TOKEN` o de `E:\herramientas\google-flow\.private\queue_token.txt` (ignorado). Rotar = token nuevo en ese fichero + hash nuevo en los dos `flow_queue.php` (`flow_studio` y `flow_studio_hoola`) + push + reiniciar el worker; el token viejo queda en 403.
- UI 2026-12-11 (modelos): el menú de Flow tiene **tres** modelos de imagen: `Nano Banana 2 Lite`, `Nano Banana 2.1` (la app lo pide como «Nano Banana 2», alias) y `Nano Banana 3`. **«Nano Banana Pro» desapareció**. `_select_model` **verifica** el modelo leído del chip del panel («🍌 Nano Banana 3 …») y falla si no coincide, en vez de generar con otro; `worker.log` deja la línea «modelo aplicado»/«modelo ya aplicado». Al comparar nombres, preferir siempre el más largo: «Nano Banana 2» es prefijo de «2 Lite» y de «2.1». Tras elegir modelo hay que **esperar a que el menú cierre**: su overlay tapa el botón «Relación de aspecto» y el formato se quedaba sin aplicar.
- UI 2026-12-11 (transparencia): **NANO BANANA 3 devuelve PNG con alfa** cuando se le pide un recorte («elimina el fondo»), pero **NANO BANANA 2 / 2 LITE devuelven un recorte con fondo blanco opaco**, y un prompt que fija color (**«leaving a pure solid white background (#FFFFFF)»**) produce blanco opaco aunque el modelo sea 3: la transparencia hay que pedirla («alpha channel», «sin fondo ni color»). El resultado viaja al historial tal cual, así que `compress()` del worker (`E:\herramientas\google-flow\flow_studio_worker.py`) debe **conservar PNG si hay transparencia real** (redimensionar a ≤1400 px y optimizar) y usar JPEG solo cuando no la haya; un `convert('RGB')` a la ligera aplana el recorte y lo convierte en un fondo plano. La cola (`flow_queue.php`, `sniff_ext`) y `history.php` ya aceptan y sirven PNG con su extensión correcta. Además, un sufijo de estilo «fotorrealista» en el prompt (p. ej. «hyper-photorealistic image, shot on a professional full-frame camera») **se come la instrucción de recorte**: el prompt del usuario debe viajar literal.
- IMÁGENES: el menú contextual (clic derecho → Descargar → resolución) mata el navegador (TargetClosedError). Método bueno: hover/clic sobre el tile + captura de URL con `page.on('response')`, fallback al `src` del img. Ver `flow_provider/download.py`.
- Descarga con `page.request.get(url)` (usa las cookies de la sesión). Sin expect_download ni save_as.
- En LOTES de videos correr con `FLOW_HEADLESS=true` (sin ventana): con ventana visible Chrome puede cerrarse a mitad y se pierde todo. Para `login` sí se necesita la ventana visible. Detalles y flujo de video-vault: `SKILL_VIDEOVAULT_VIDEOS.md`.
- Abre Chrome visible en el escritorio mientras trabaja: es normal (salvo lotes, ver punto anterior).
- Esta herramienta es local y no sustituye el bloque canónico de modelos de `apps/dibujo_lineas_copia` en las apps web del proyecto.
- SIN LÍMITE DE TIEMPO (2026-10-22): fuera los topes de 900 s. `flow.py` espera 30 min por imagen
  y 60 por vídeo; el worker y el servidor MCP ya no cortan el subproceso. Desde el 2026-10-29 la
  cola SÍ reencola un `running` atascado: 10 min en imagen y 90 min en vídeo (antes `STALE_RUNNING=0`
  dejaba los trabajos colgados para siempre; pasó con 2 trabajos). Si una generación se cuelga de
  verdad, se cancela a mano.
- ANTES DE GENERAR: ningún Chrome puede estar usando `session/flowbot-profile` (Playwright no abre
  un perfil persistente en uso; `flow.py` muere en 2 s). Cerrar esos procesos primero.
- Locks del worker: `flow_studio_worker.lock` se bloquea con `msvcrt.locking` (Windows), así que
  el sistema lo libera al morir el proceso. **No se decide por PID**: un PID reciclado por otro
  programa (2026-10-28: el lock apuntaba a un `powershell`) dejaba la cola muda hasta 30 min y el
  usuario veía generaciones que no llegaban o resultados de otro encargo.
- Si la cola no avanza: comprobar `flow_queue.php?action=ping` (si `lastSeen` no cambia, el worker
  no está corriendo), que no haya un Chrome usando `session/flowbot-profile`, y el lock. Recordar
  que el worker y la tarea `FlowStudioWorker` viven en el PC de trabajo, no en el portátil: desde
  otro equipo solo se puede mirar la cola, no arrancarlo.
- Para (re)crear la tarea en el PC de trabajo: `tools/flow/instalar-worker-flow.ps1` (o su
  `.cmd`, doble clic). Detecta el Python con Playwright, registra la tarea cada 2 minutos con
  `StartWhenAvailable` e `IgnoreNew`, la arranca y comprueba el ping. Es idempotente y no
  necesita administrador si la tarea es del propio usuario.
- PROMPT: el texto que viaja a Flow es **el del usuario, literal**. `flow.py` ya antepone «Usando
  las imágenes adjuntas como referencia, combina su contenido…»; envolverlo otra vez en la app
  (roles inventados tipo «la primera es el fondo», plantillas del proxy en inglés) cambia la
  intención y el resultado deja de seguir lo pedido. Solo se añade el formato cuando hace falta.
- Referencias: enviarlas a **2048 px / JPEG 0.92** (tope 6 MB por referencia). Bajarlas a 1280
  hacía que textos y caras llegaran ilegibles y el modelo "no siguiera" la imagen.

## Velocidad del worker (medido 2026-10-29)

Antes cada imagen costaba ~62 s y dos imágenes ~82 s. El desglose real (worker.log + `_tiempos.log`):
9-15 s de arranque de Chrome + proyecto de Flow **por imagen**, 6 s de tecleo del prompt
(`keyboard.type(delay=30)`), 6 s de ajustes, 18-20 s de generación real y 5-8 s de descarga y subida.

Cambios aplicados en `E:/herramientas/google-flow` (no en el repo de la app salvo la cola):

1. **Lote**: `flow_studio_worker.py` reclama hasta 4 trabajos (`claim` repetido) y los ejecuta en
   **una sola** llamada `flow.py batch`: un Chrome y un proyecto de Flow para todos. Resultado:
   33 s para una imagen (medido) y 63 s para dos. El vídeo siempre va solo.
2. **Relevo encadenado**: el worker vive 25 min y la tarea dispara cada 2. Al terminar lanza un
   sucesor detached (`relaunch_successor`) y suelta el lock antes, así no queda el hueco de hasta
   2 min sin worker que se midió el 2026-10-29 (107 s de espera con una serie ya encolada).
   `--once` y `--no-chain` desactivan el relevo para pruebas.
3. **`prompt.py`**: `keyboard.type(..., delay=0)`; los 30 ms/carácter costaban ~6 s por prompt.
4. **`configure.py`**: caché de ajustes por proceso; en un lote, el segundo trabajo con el mismo
   modelo/ratio/cantidad no vuelve a abrir el panel (~3 s menos por imagen).
5. **`project.py` / `configure.py`**: los sleeps ciegos (4 s + 5 s + 900 ms...) se sustituyen por
   esperas al elemento real. Más rápido cuando Flow va fino y más seguro cuando va lento.
6. **`download.py`**: sondeo de la URL cada 200 ms (antes 1 s) y presupuesto de hover 1,2 s.
7. **Cola**: sondeo cada 1,5 s (antes 6 s) y reencolado de atascados.

Lo que NO se puede bajar: la generación de Nano Banana en el agente de Flow son ~18-20 s reales, y
cada referencia adjunta se sube a Google (~10 s por referencia). Con personaje en 5 escenas, esos
50 s de subida son el coste dominante: adjuntar solo cuando haga falta.

Para diagnosticar: `outputs/flow_studio/worker.log` (reclamo, lote, compresión, subida) y
`outputs/flow_studio/_tiempos.log` (fases de flow.py con FLOW_TIMING=1).

