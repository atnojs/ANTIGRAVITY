## 2026-12-27 (2) — El fixture local de Descargas devolvía 400 al subir un fichero

- **Síntoma:** al pulsar «Traer a la web», el worker de la copia aislada recibía `HTTP 400` en `upload_chunk` y no terminaba la subida; la descarga por API daba 404 y el historial no se actualizaba.
- **Causa:** el servidor PHP embebido de pruebas arrancaba con los valores por defecto de `upload_max_filesize` (2 MB) y `post_max_size` (8 MB), pero el worker enviaba un trozo de 16 MiB. En producción el límite es 2048 MB. La API respondía 400 porque PHP descartaba el fichero antes de llegar al handler.
- **Solución:** reiniciar el servidor local de la copia con `-d upload_max_filesize=64M -d post_max_size=80M` (o valores equivalentes superiores al trozo). No cambiar el chunk del worker para pruebas de producción. Tras reiniciar, la subida, la descarga por API y el SHA-256 coincidente pasaron.
- **Regla:** en copias aisladas de Descargas, comprobar `api.php?action=health` y el límite de subida antes de probar transferencias grandes; no interpretar un 400 del servidor de pruebas como fallo de la app.
- **Verificación:** `tools/evidencias/2026-12-27-descargas-facebook/resultados-candidato.json` (23/23) y `EVIDENCIA.md`.

## 2026-12-27 (1) — La prueba de audio falló al escribir `.info.json` por una ruta larga

- **Síntoma:** un reel de Facebook con un título largo descargaba el audio, pero el worker fallaba antes de convertir con `ERROR: Cannot write video metadata to JSON file ...`.
- **Causa:** el fixture de pruebas está en una ruta profunda de Windows y la plantilla de yt-dlp añadía un título largo + `.info.json`, superando `MAX_PATH`. No era un fallo del código ni de Facebook; la carpeta real de producción (`D:\Descargas Y, I y T`) es corta.
- **Solución:** para la prueba aislada de audio se usó el vídeo público de título corto; el MP3 se generó y decodificó correctamente. No se cambió el nombre de la carpeta real.
- **Regla:** los fixtures de Descargas con títulos largos deben usar una carpeta corta o un enlace de título corto; no confundir el límite de ruta del banco con un fallo de yt-dlp.

## 2026-12-19 (1) — Favoritos de TrickVault no se podía ordenar arrastrando

- **Síntoma:** en modo edición, arrastrar una tarjeta dentro de «Favoritos» no cambiaba el orden; en las demás carpetas sí. En Favoritos tampoco aparecía la pista de arrastre.
- **Causa:** `reorderTricks` filtraba siempre por `t.category === categoryId`; «Favoritos» es una carpeta virtual (`isFavorite`) y ninguna tarjeta tiene `category === 'favorites'`, así que la lista quedaba vacía y la función salía sin cambios. Además el orden de Favoritos se ordenaba con el `sortOrder` de la carpeta original.
- **Solución:** `sortFavoriteTricks()` ordena la vista por la lista de ids `trickvault_favorite_order` (localStorage); `reorderTricks('favorites', ...)` reordena solo esa lista y no toca `sortOrder`, y la pista se muestra también en Favoritos. Un favorito nuevo queda al final.
- **Regla:** una carpeta virtual necesita su propio criterio de orden; no reutilices el `sortOrder` de las carpetas reales para reordenarla.
- **Verificación:** `tools/evidencias/2026-12-19-trickvault-orden-favoritos/` (local + producción; gate independiente PASS 95,5; producción sirve el commit `960fffab`).

## 2026-12-13 (14) — Generación de Flow colgada 30 min y la app girando para siempre

- **Síntoma:** el usuario espera 5 minutos, la app sigue «Generando» y al pulsar F5 sigue igual. El trabajo
  `775181beda0e0041` (Nano Banana 3, 1:1, «la luna fotorrealista») estaba en la cola y el worker seguía vivo.
- **Causa:** `flow.py` envió el prompt a las 21:32:24 y Flow nunca devolvió imagen. `wait_for_image` espera
  **30 min por intento** (hasta 2 reintentos) y `flow_studio_worker.generate` lanzaba `subprocess.run` **sin
  timeout**. El trabajo se quedaba en `running` y la UI poleaba sin fin; F5 restauraba el mismo estado.
- **Solución inmediata:** `taskkill /PID <flow.py> /T /F`; el worker marcó `FAIL`, la cola quedó `pending: 0`
  y arrancó un worker nuevo. `action=status` devolvió `status: error` con el motivo.
- **Solución duradera:** en `E:\herramientas\google-flow\flow_studio_worker.py`, `IMAGE_TIMEOUT_SEC=300`
  (env `FLOW_IMAGE_TIMEOUT`) y helper `_run_flow` con `Popen` + `communicate(timeout)` + `taskkill /T`; las
  imágenes fallan a los 5 min, el vídeo sigue sin límite. Probado con un proceso sintético de 30 s: falla en
  2,2 s y no deja hijos.
- **Regla:** ninguna generación de imagen de `flow.py` puede lanzarse sin timeout; un cuelgue de Flow debe
  terminar en FAIL con mensaje, no en una espera de 30 min.
- **Pendiente:** el timeout no arregla la causa de Google. Si se repite, revisar sesión/UI de Flow
  (`flow.py status`, re-login) y el estado de la cuenta.

## 2026-12-13 (13) — La rejilla del historial se aplastó a filas de 70 px al darle altura propia

- **Síntoma:** al meter el historial de `apps/conversor_multimedia` en un panel con scroll y altura definida, las
  miniaturas (215 px de alto por `aspect-ratio`) se solapaban: las filas de la rejilla medían **70 px** y los
  tiles se salían de su fila. `align-content:start` no lo arreglaba.
- **Causa:** la rejilla era el elemento flex con altura definida. Sus ítems **no tienen contenido en flujo** (la
  imagen va dentro de un botón `position:absolute`), así que el tamaño automático de fila parte de 0 y el
  `align-content` normal estira las filas para llenar el contenedor; la `aspect-ratio` del tile no participa en
  el cálculo de la fila.
- **Solución:** envolver la rejilla en un contenedor con scroll (`.history-scroll`, `.results-scroll`,
  `.uploaded-scroll`) y dejar la **rejilla con altura automática** (`max-height:none!important`). Los
  envoltorios son `display:contents` fuera de la pantalla de dos columnas, así que móvil y modos no cambian.
- **Verificación:** filas `215,172px`, tiles `286,9×215,2`, panel `461/1331` con scroll propio.
- **Regla:** una rejilla cuyas celdas dependen de `aspect-ratio` (o de contenido absoluto) no se usa como
  contenedor con scroll; el scroll va en un envoltorio.
- **Commits:** `9fbc948b`, `f28d801f`.

## 2026-12-13 (12) — `index.html` sobrescrito con otro archivo por una ruta relativa de .NET

- **Síntoma:** tras un script de limpieza, `apps/flow_studio_hoola_v2/index.html` pasó a ser un HTML de
  «Directorio de Herramientas IA» de 3 KB; la app se quedó sin su marcado.
- **Causa:** `[IO.File]::ReadAllText('index.html')` resuelve la ruta contra el **CWD del proceso .NET**,
  no contra la ubicación de PowerShell (`cd`). Leyó otro fichero del directorio de trabajo del host y lo
  escribió en la app; no se comprobó el tamaño antes de escribir.
- **Solución:** recuperar el DOM vivo de la pestaña que seguía abierta
  (`document.documentElement.cloneNode`), limpiar tarjetas y estado, enviarlo a un endpoint PHP temporal
  que escribió `index.recovered.html`, copiarlo a `index.html` y borrar el endpoint. Verificado con
  `Length` (40.326 B) y recarga sin errores.
- **Verificación:** 8 tarjetas, consola limpia, 1440/390 sin scroll horizontal, Lighthouse
  100/100/100/100.
- **Regla:** en scripts, rutas **absolutas**; comprobar tamaño o hash antes de escribir; y no usar el DOM
  de producción como fuente salvo emergencia.
- **Commit:** `5a21d97a`.

## 2026-12-13 (11) — Visor con `lightbox-zoom`: al cambiar de imagen con el teclado se queda el zoom anterior

- **Síntoma:** en el visor ampliado de `apps/conversor_multimedia`, tras ampliar con la rueda, pulsar
  `→` cambiaba de imagen pero la nueva aparecía con el zoom y el desplazamiento de la anterior. Con los
  botones ‹ › no pasaba.
- **Causa:** `apps/_shared/lightbox-zoom.js` detecta el cambio de imagen comparando `img.src` con el que
  cachea, pero **solo lo comprueba dentro de sus propios eventos** (rueda, puntero, clic, mutación). Las
  flechas del teclado no generan ninguno: el `src` cambiaba y el `transform` viejo seguía aplicado.
- **Solución:** en la función que cambia de imagen (`showLightboxItem`), después de asignar el `src`,
  llamar a `window.AntigravityLightboxZoom.reset()`. El módulo expone ese reset y recalcula la base; su
  listener de `load` la vuelve a recalcular con las dimensiones nuevas.
- **Verificación:** en producción, rueda `0 -500` → `scale 2,2255`; `ArrowRight` → contador 2/15 y
  `scale 1`, `transform ""`; `ArrowLeft` → 1/15. Los botones ‹ › siguen reseteando.
- **Regla:** si una app cambia la imagen de un visor que usa `lightbox-zoom` por una vía que no sea un
  clic (teclado, temporizador, API), hay que llamar a `AntigravityLightboxZoom.reset()`.
- **Commit:** `9624f841`.

## 2026-12-13 (10) — Se entregó una app rota por no abrir la URL de producción

- **Síntoma:** tras publicar un rediseño de `apps/centro-mando/`, el usuario abrió
  `https://atnojs.es/apps/centro-mando/#espacios` y vio la topbar y un adorno orbital, **sin titular,
  sin carpetas y sin enlaces**. «Te has cargado todo lo que había.»
- **Causa:** el revelado de contenido usaba `IntersectionObserver` con `threshold: 0.12`. Un panel
  abierto (APPs, 53 enlaces) mide 6.827 px; el 12 % son 819 px de intersección y en una ventana de
  844 px **nunca se alcanza**, así que el panel no recibía `.is-visible` y se quedaba con
  `opacity: 0; filter: blur(14px)`. En el navegador de pruebas se vio bien porque se probó con
  paneles cortos; en producción falló.
- **Agravante:** el rediseño mantuvo el mismo `?v=` de los recursos, así que al revertir el HTML y el
  JS volvieron atrás pero el CSS siguió servido desde caché: despliegue mixto.
- **Solución:** `threshold: 0` + `rootMargin` negativo, revelado inmediato de lo que ya está en el
  viewport, red de seguridad a 1,2 s y `opacity: 0` solo bajo una clase que añade el JS
  (`html.js .reveal`), de modo que sin JS todo se ve. Los paneles abiertos dejan de ser `.reveal`.
  Además: subir `?v=` de los tres recursos (`20261213b`) para romper la caché.
- **Regla (obligatoria desde ahora):** **nunca decir que algo está terminado sin haberlo comprobado
  en la URL de producción con un navegador real**, al menos al ancho del usuario (1764×924) y en
  1280, 768 y 390, con capturas. Verificar en local, o comprobar «el HTML servido», **no vale**: el
  fallo apareció justo en la diferencia entre local y producción.

## 2026-12-13 (9) — La caja de una capa de texto nacía con el 80 % del lienzo

- **Síntoma:** al añadir un texto corto («vaya mierda», 64 px) el recuadro de selección medía
  **819 × 78 px** para un texto de ~367 px: casi todo el lienzo seleccionado por una palabra.
- **Causa:** quien creaba la capa pasaba `width: Math.round(state.doc.width * 0.8)`
  (`addTextFromPanel` y la herramienta de texto) y `makeTextLayer` lo aceptaba tal cual. La altura sí
  era la del texto, pero el ancho era «el 80 % del documento».
- **Solución:** `measureTextLayer()` + `fitTextLayer()` en `render.js` miden el texto con la misma
  tipografía con la que se pinta y ajustan `w`/`h`; el punto de anclaje de la alineación se conserva
  (el texto no se mueve al ceñir). Se aplica al crear, al editar en el panel y al abrir un documento
  (`fitAllTextLayers()`), así los proyectos antiguos se corrigen solos. Medido: 819 → **369 × 78**.
- **Regla:** ninguna caja de texto debe dimensionarse con un porcentaje del lienzo; se mide el texto.
  Y si la caja es un dato derivado, se recalcula al cargar, no se guarda como si fuera diseño.
- **Corrección (verificación independiente):** el ceñido movía `x` pero **no `y`**, y el texto se pinta
  centrado en la caja: al pasar de dos líneas a una el contenido saltaba 39 px hacia arriba (111 px al
  abrir cajas viejas altas). Ahora se conserva el centro del **bloque de texto tal y como se pinta**:
  `y + max(0,(h − altoTexto)/2) + altoTexto/2`, usando la tipografía anterior cuando el texto acaba de
  cambiar. Ojo: en cajas **más bajas** que el texto, `paintText` lo pega arriba (`startY = 0`), así que
  conservar el centro de la caja movía el texto 19 px; por eso el ancla es el bloque, no la caja.
  Medido: Δcentro 0,0 en los tres casos (2 líneas→1, 900×300, 900×40).

## 2026-12-13 (8) — Los tiradores de esquina deformaban el objeto

- **Síntoma:** arrastrar una esquina de una imagen cambiaba ancho y alto por separado: 584×1024
  (proporción 0,570) → 395×835 (0,473). La imagen se aplastaba.
- **Causa:** `applyResize()` solo respetaba la proporción si se pulsaba **Shift**; por defecto cada eje
  se movía con su delta, también en las esquinas.
- **Solución:** las **esquinas escalan siempre en proporción** (se calcula una escala única, mandando
  el eje que más se ha movido); los **bordes** siguen cambiando solo ancho o alto, y con Shift+ borde
  también escalan en proporción. En capas de texto la esquina escala la **tipografía** y la caja se
  vuelve a ceñir. Comprobado: esquina 395×835 → 264×558 con la proporción intacta (0,473 → 0,473) y la
  esquina contraria fija.
- **Regla:** en un editor, esquina = escalar (uniforme) y borde = estirar (un eje). Si el gesto por
  defecto deforma, el usuario rompe la imagen sin darse cuenta.

## 2026-12-13 (7) — El zoom flotante tapaba los tiradores de la esquina inferior del lienzo

- **Síntoma:** el tirador de la esquina inferior derecha de una imagen que ocupa todo el alto no se
  podía agarrar: el clic movía el lienzo (pan) en vez de redimensionar.
- **Causa:** `renderer.fit()` dejaba 32 px de margen por lado, así que la esquina del lienzo caía justo
  debajo del widget de zoom (posición absoluta abajo a la derecha), que se comía el `pointerdown`.
- **Solución:** `fit()` reserva siempre una banda inferior (72 px; 104 px con la barra de recorte) y
  centra el lienzo en el espacio útil. Medido: la esquina pasa de estar tapada a ser agarrable.
- **Regla:** si hay barras flotantes sobre el lienzo, el «ajustar al espacio» debe reservarles sitio;
  no basta con que la imagen quepa, tienen que quedar visibles y agarrables sus tiradores.

## 2026-12-13 (8) — El relleno de la máscara se aplicaba fuera de lo pintado

- **Síntoma:** se pintaba una zona con el pincel, se pedía «Rellenar la máscara» y el cambio aparecía
  en cualquier sitio (capa nueva centrada y escalada), no dentro de lo pintado.
- **Causa (tres capas del mismo fallo):**
  1. El servidor **nunca enviaba la máscara** al proveedor: `canonical-image-model.php` la recibía y la
     descartaba, así que el modelo rehacía la imagen entera.
  2. El cliente añadía la imagen devuelta como **capa nueva centrada** (`acceptResult` → `fitInside`).
  3. Con un modelo de Flow se cambiaba en silencio a `openai-image-2-low` «porque Flow no acepta
     máscaras», sin decirlo en la interfaz.
- **Solución:** el resultado se compone con la máscara en alfa (`destination-in`) y entra como **capa
  propia** del tamaño del documento; la máscara que se manda al proveedor es la **alfa** (transparente
  = zona a editar) y el PHP la pasa a `/v1/images/edits` como `mask`. Con Flow (Nano Banana 3) se
  recorta la caja de la máscara, se edita ese recorte en la cola del PC y el parche se compone al
  terminar. Probado: dentro `[255,0,255,255]`, borde `[255,0,255,134]`, fuera `[0,0,0,0]`.
- **Regla:** lo que se le pide al proveedor y lo que se pinta en el lienzo tienen que recortarse con la
  MISMA máscara; si el proveedor no admite máscara, el recorte en el cliente no es opcional.
- **Corrección (verificación independiente):** con la máscara **invertida** el recorte para Flow se
  calculaba solo con la caja de los trazos, así que el relleno aparecía únicamente dentro de esa caja.
  Ahora, si `mask.inverted`, la caja es el documento entero (la máscara alfa ya recortaba bien).
  Comprobado: trazo horizontal invertido → relleno en todo el documento salvo el trazo. Y el parche se
  dibuja con escala «cover» (recorta el origen) para no deformarlo si la proporción no coincide.

## 2026-12-13 (7) — Los deslizadores se quedaban siempre al 50 %

- **Síntoma:** los deslizadores (opacidad de capa, pincel, dureza) mostraban la pista rellena a la
  mitad aunque la etiqueta y el pomo sí cambiaran al arrastrar.
- **Causa:** el CSS pinta la parte recorrida con `background: linear-gradient(…, var(--fill, 50%))` y
  **ningún script fijaba `--fill`**: el valor por defecto del CSS (50 %) era el que se veía siempre.
- **Solución:** `pintarRellenoRango()` fija `--fill` según `value/min/max`; se aplica al arrancar
  (`sincronizarRangos()`), en cada `input` de un `range` (listener global en captura) y desde
  `renderLayerProps()`. Medido: de 100 % a 29 % con la pista y la etiqueta siguiendo al ratón.
- **Regla:** si una pista se pinta con una variable CSS, el script que cambia el valor tiene que
  actualizar la variable en el mismo evento; el `value` del input solo mueve el pomo.

## 2026-12-13 (6) — Un estado de herramienta sobrevive al cambiar de documento (`state.doc = …`)

- **Síntoma:** con el marco de recorte activo en un documento de 1024×1024, abrir otro proyecto de
  700×600 dejaba el marco viejo visible y la herramienta activa: al aplicar, el documento nuevo se
  habría recortado a 1024×1024 (pérdida de contenido).
- **Causa:** el marco se apagaba con un oyente de `doc:change`, pero **no todas** las rutas que
  sustituyen `state.doc` emiten ese evento: `openProject()`, la importación de `.uis.json`, la
  duplicación de proyecto y la restauración de una versión asignan el documento directamente.
- **Solución:** llamar a `stopDocumentTool()` en esas rutas (además del oyente `doc:change`, que cubre
  giro, volteo, deshacer y proyecto nuevo). Comprobado en producción: 1024×1024 con recorte activo →
  abrir el proyecto de 700×600 → `crop=null`, barra oculta, herramienta «select».
- **Regla:** cualquier herramienta modal o estado de UI ligado al documento debe apagarse en **todas**
  las rutas que sustituyen `state.doc`, no solo en las que emiten el evento de cambio.

## 2026-12-13 (5) — Redimensionar una capa con los tiradores la movía media anchura

- **Síntoma:** en `unified-image-studio`, agarrar un tirador de la capa y arrastrar «movía la imagen
  hacia los lados»; con dos arrastres seguidos casi se escondía entera. En producción: arrastre de
  +40 px en el tirador este con `X=296, An=584` terminaba en `X=4, An=660`.
- **Causa:** `applyResize()` (`tools.js`) mezclaba dos sistemas de referencia. `centerLocalX` ya era un
  vector **desde el centro antiguo** (ancla + mitad del tamaño nuevo), pero se le sumaba otra vez la
  posición del ancla (`anchorDocX`), así que el centro se desplazaba media anchura en cada arrastre.
  Además el tamaño se calculaba con la **posición absoluta** del puntero: pulsar dentro de la
  tolerancia del tirador ya cambiaba el tamaño.
- **Solución:** el tamaño se calcula con el **desplazamiento** desde el punto de pulsación, llevado al
  sistema local de la capa (vale con rotación), y el centro se obtiene desde el **ancla** (el borde o
  esquina contrarios). Comprobado: clic seco no cambia nada, `An` crece con `X` fijo y con la capa
  rotada 30° el ancla sigue en su sitio (259,366 → 259,366).
- **Regla:** al redimensionar se guardan juntos en el `drag` el estado de partida y el **punto de
  agarre**; nunca se recalcula el tamaño desde el centro sin restar el ancla.

## 2026-12-13 (4) — Una barra flotante sobre el lienzo se comía los clics de los tiradores

- **Síntoma:** el tirador de la esquina inferior derecha del marco de recorte no respondía; el
  `pointerdown` no llegaba al lienzo. Parecía que el recorte «no funcionaba» por ese lado.
- **Causa:** la barra flotante de recorte (`#cropBar`) está sobre el área del lienzo y su caja
  completa capturaba el puntero, incluido el hueco vacío alrededor de los botones.
- **Solución:** `pointer-events: none` en el contenedor y `auto` solo en la fila de controles;
  reservar espacio en `renderer.fit()` (104 px) para que el lienzo suba mientras la herramienta está
  activa; y permitir arrastrar también los **bordes** del marco, para que una esquina tapada no
  bloquee el recorte.
- **Regla:** cualquier barra flotante sobre un lienzo interactivo desactiva `pointer-events` en su
  contenedor y lo activa solo en sus controles.

## 2026-12-13 (3) — Un arreglo en `.htaccess` NO se despliega nunca (deploy-hook lo omite)

- **Síntoma:** se corrigió la CSP de `apps/unified-image-studio/.htaccess` (permitir `blob:`), se
  hizo commit y push (`8cab6839`). El HTML y el JS del mismo push sí aparecieron en producción
  (`Last-Modified` nuevo, `app…?v=20261213`), pero la cabecera CSP siguió siendo la vieja.
- **Causa:** `deploy-hook.php` (el único despliegue vivo: Hostinger ya no clona el repo) tiene
  `.htaccess` en la **lista negra** — `deploy_skip()` y `deploy_allowed()`. Se remató con una sonda:
  `Header set X-UIS-Deploy "20261213a"` en el `.htaccess` de la app, push, y la cabecera **no
  aparece**; la petición sale del origen (`x-hcdn-cache-status: DYNAMIC`, con `?cb=<guid>` nuevo).
- **Solución:** no se arregla desde git. Lo que necesite `.htaccess` (CSP, cabeceras, tipos MIME) se
  sube **a mano** por hPanel > Administrador de archivos, y el código se arregla sin depender de
  esas cabeceras. En este caso: los recursos se pintan con `data:` URL (`data:` ya está permitido)
  en vez de `blob:`.
- **Regla:** antes de diseñar un arreglo que dependa de `.htaccess`, `.user.ini`, `.env*` o
  `deploy-hook.php`, recordar que **no se despliegan**. Y no dar por bueno un cambio mirando el
  `Last-Modified` del HTML: hay que comprobar el artefacto exacto (cabecera, fichero, hash).
- **Corrección (verificación independiente, mismo día):** con el push de `1e798b89` producción **sí**
  servía la CSP ampliada (`img-src 'self' data: blob: https:`, sin la sonda). O sea: el `.htaccess`
  puede llegar al servidor por otra vía (subida manual, otro sincronizador) aunque el hook lo omita.
  No se sabe cuál, así que la regla operativa es la de arriba: **subir a mano y comprobar por
  cabecera con `?cb=<guid>`**, nunca suponer.
- **Evidencia:** `tools/evidencias/2026-12-13-uis-arreglo/` (`20-prod-import.png`, consola de
  Playwright con la violación de CSP antes y sin ella después) y la carpeta `verificador/`.

## 2026-12-13 (2) — `Get-Content`/`Set-Content` en Windows PowerShell 5.1 destrozan el UTF-8

- **Síntoma:** al sustituir unas líneas de `tools/flow-agent/flow_agent.py` con
  `(Get-Content | % { -replace }) | Set-Content -Encoding utf8`, el fichero quedó con los acentos
  **doblemente codificados** («ciÃ©rralos» en vez de «ciérralos»). El `pwsh` de estas sesiones es
  **Windows PowerShell 5.1**, no PowerShell 7.
- **Causa:** en 5.1 `Get-Content` sin `-Encoding` lee como ANSI (Windows-1252); `Set-Content -Encoding
  utf8` vuelve a codificar esos caracteres mal leídos. El resultado es sintácticamente válido (Python
  lo acepta) y pasa desapercibido hasta que se lee el texto.
- **Solución:** no reescribir ficheros con cmdlets de texto en 5.1. Para editar, usar las
  herramientas `edit`/`write` (UTF-8) o `[System.IO.File]::ReadAllText(..., [Text.UTF8Encoding]::new($false))`.
  Si ya se corrompió: `git checkout -- <fichero>` y volver a aplicar los cambios con `edit`.
- **Comprobación:** `python -c "s=open(p,encoding='utf-8').read(); print('ciérralos' in s)"` y
  `node --check` para JS.

## 2026-12-13 (1) — La CSP heredada bloquea los `blob:`: las imágenes se cargan y no se ven

- **Síntoma:** en `unified-image-studio` se importaba una imagen, la capa aparecía en «Capas» con
  sus dimensiones, «Imagen añadida al lienzo», pero el lienzo quedaba vacío. Consola:
  `Loading the image 'blob:https://atnojs.es/…' violates the following Content Security Policy
  directive: "img-src 'self' data: https:". The action has been blocked.`
- **Causa:** el `.htaccess` raíz del sitio envía una CSP que solo permite `img-src 'self' data:
  https:`. La app crea `URL.createObjectURL(blob)` por cada recurso y lo usa como `img.src` (y como
  `background-image` en las miniaturas). Ninguna app puede pintar `blob:` con esa política. En local
  (servidor PHP sin Apache) no se ve el fallo: la CSP solo existe en producción.
- **Solución aplicada (código, desplegable):** `blobToDataUrl()` en `core.20261205.js`;
  `addResource()` sustituye la `blob:` por el `data:` URL en cuanto está listo y repinta
  (`render:request` + `layers:change`). Los usos puntuales que creaban su propio `blob:` (vista
  previa de exportación, lectura de dimensiones, resultado de Flow) usan también `data:`.
- **Alternativa (si se puede tocar el servidor):** añadir `blob:` a `img-src`/`media-src` en la CSP
  (es lo que ya hace `unified-image-studio-hoola` en su `.htaccess`, que se subió a mano).
- **Regla:** nunca dar por buena una app de imágenes verificándola solo en local: la CSP, el CDN y
  el `.htaccess` solo existen en producción. Y ante «la imagen no se ve» con la capa creada, mirar
  la consola del navegador antes que el código.

## 2026-12-11 (4) — El token de la cola de Flow estaba EN CLARO en el repo público

- **Síntoma:** la verificación independiente del arreglo del recorte (2026-12-11) lo marcó como
  defecto **bloqueante**: `git grep del prefijo del token` devolvía dos coincidencias versionadas
  (`apps/flow_studio/flow_queue.php` y `apps/flow_studio_hoola/flow_queue.php`), y el repositorio es
  público (`api.github.com/repos/atnojs/ANTIGRAVITY` → `private=false`).
- **Impacto real:** con ese bearer cualquiera podía llamar a `action=claim` (devuelve el prompt y las
  **referencias en base64**), `complete` y `fail`. Es una fuga de datos de terceros y un consumo
  ajeno de la cuota de Flow. Preexistente (commit `b8a2c94b`), no del cambio del 11/12.
- **Solución:** el repositorio guarda **solo el SHA-256** (`const QUEUE_TOKEN_SHA256` + `token_ok()`
  con `hash_equals(... hash('sha256', $token))`) en los dos `flow_queue.php`. El token en claro vive
  en el PC del worker: `E:\herramientas\google-flow\.private\queue_token.txt` (ignorado por git,
  `.private/` añadido a su `.gitignore`), y el worker lo lee de `FLOW_QUEUE_TOKEN` o de ese fichero
  (si falta, escribe el motivo en `worker.log` y no arranca: nunca un token por defecto).
  Token **rotado** (el antiguo queda inservible).
- **Verificación:** `claim` con el token antiguo → **403 `Token no válido`**; con el nuevo → **200**;
  trabajo real `9d4223209411ef2d` completado (PNG RGBA con alfa) con el token nuevo;
  `git grep del prefijo del token` vacío. Rotación futura: token nuevo en `.private/queue_token.txt`, hash nuevo en
  los dos PHP, push y reiniciar el worker.
- **Regla:** ningún secreto en un fichero versionado, ni «solo lo usa mi worker». Si el repo es
  público, el secreto está publicado: se guarda su hash (que sí puede ser público) y el valor en
  claro solo en el equipo que lo usa. Y al rotar, se tocan **todos** los usuarios de la clave
  (`tools/memoria/credenciales.md`).

## 2026-12-11 (3) — «Fondo blanco en vez de transparente»: lo pedía el prompt. Y el modelo no se verificaba

- **Síntoma:** el usuario copió en la app un prompt que le dio Gemini («Remove the background
  completely, leaving a pure solid white background (#FFFFFF)…») y obtuvo **fondo blanco opaco**;
  esperaba transparencia como en la app de Flow. Preguntó si de verdad se estaba usando NANO BANANA 3.
- **Causa:** el prompt **pide literalmente** un fondo blanco sólido (#FFFFFF). La app lo cumplió
  (`w1hhf`: JPEG 1050×1400, esquinas 255,255,255). La transparencia solo sale si el prompt pide
  **alfa** o no impone color de fondo: con «elimina el fondo y déjalo transparente» / «leaving it
  fully transparent (alpha channel)» el mismo modelo devuelve **PNG RGBA con ~50 % de alfa**
  (probado: `nb3-transparente.png` 52,5 % y `f9b0e43bac4a96a2` 1.939 KB).
- **Hallazgo de paso (importante):** `_select_model` **no verificaba** que Flow hubiera aplicado el
  modelo: si el ítem estaba bloqueado o el clic caía en una copia oculta del menú, se generaba con
  el modelo anterior mientras la app lo etiquetaba con el pedido. Ahora lee el chip
  («🍌 Nano Banana 3 …»), reintenta 3 veces y **falla** si no coincide. Además se descubrió que
  **«Nano Banana Pro» ya no existe en Flow**: el menú tiene solo `Nano Banana 2 Lite`,
  `Nano Banana 2.1` y `Nano Banana 3`. La app sigue ofreciendo NANO BANANA PRO y ahora dará un error
  explícito («no aplicado por Flow… válidos: […]»), no una imagen de otro modelo.
- **Solución:** `flow_provider/configure.py` → `_modelo_aplicado()` (lee el chip, porque cambiar de
  modelo cierra el panel), `_modelo_en_texto()` (prefiere el nombre más largo: «Nano Banana 2» es
  prefijo de «2 Lite»/«2.1»), `_menu_modelos_abierto()` + `_pulsar_modelo()` (menú visible y clic sin
  `force`), `_open_tune()` devuelve bool y `_select_model` verifica con 3 intentos.
  `flow_studio_worker.py` → `log_modelo()` deja en `worker.log` la línea «modelo aplicado/ya
  aplicado» y `check_model_used()` también falla con «no aplicado por Flow». `IMAGE_MODELS` se
  actualiza a los 3 reales.
- **Verificación:** sonda `probe_modelo.py` → menú real (3 modelos) y chip correcto en 3 de 3
  (`Nano Banana 3`, `Nano Banana 2 Lite`, `Nano Banana 2`→2.1); PRO falla a propósito.
  `worker.log` del trabajo `f9b0e43bac4a96a2`: `modelo ya aplicado: 🍌 Nano Banana 3 …`.
  Evidencia: `tools/evidencias/2026-12-11-fondo-flow/`. Copia de referencia:
  `tools/flow/flow_provider-configure.20261211b.py` (SHA-256 `3081391E…B698303E`).
- **Regla:** un prompt que fija el color del fondo **no** produce transparencia, y la transparencia
  depende del modelo (NANO BANANA 3 sí; 2 / 2 Lite devuelven blanco opaco). Y todo parámetro que se
  pide a un modelo (modelo, formato, cantidad) se verifica contra la UI antes de generar.

## 2026-12-11 (2) — «Elimina el fondo» no lo hacía: el estilo por defecto y el JPEG se comían el recorte

- **Síntoma:** en `apps/editar_generar` (Editar Imagen, NANO BANANA 3, 3:4, «elimina el fondo») el
  resultado era el perro **sobre un fondo gris de estudio** (`i4g78r`, 1050×1400), no un recorte. En
  la app de Flow, con la misma foto e instrucción, salía un PNG transparente.
- **Causa 1 (app):** `handleGenerate` solo quitaba el sufijo del estilo por defecto (Fotorrealismo
  Ultra) cuando había **imagen de referencia** (arreglo del 2026-12-10). Editando una sola imagen,
  a Flow le llegaba `elimina el fondo. Hyper-photorealistic image, ultra-detailed skin…, shot on a
  professional full-frame camera… Formato 3:4.`: el sufijo redefine la escena y el modelo rehace una
  foto de estudio en vez de recortar.
- **Causa 2 (worker):** `compress()` de `E:\herramientas\google-flow\flow_studio_worker.py` hacía
  `im.convert('RGB')` y guardaba **JPEG siempre**, así que un PNG con alfa de Flow se aplanaba y el
  recorte se perdía aunque el modelo lo hubiera hecho bien.
- **Solución:** app → el estilo por defecto no se impone en **ninguna** edición (`mode === 'remix' &&
  styleIsDefault`, commit `c7227437`, `?v=20261211a`); el estilo elegido a mano y la era siguen
  aplicándose. Worker → `compress()` conserva **PNG con alfa** si hay transparencia real
  (redimensiona a ≤1400 px y optimiza); si no, JPEG como antes. La cola (`sniff_ext`) y
  `history.php` ya soportaban PNG: no hizo falta tocarlos.
- **Verificación:** el POST real de la app lleva `prompt: "elimina el fondo. Formato 3:4."` (sin
  sufijo). Trabajo `c521162c60b5ae76` con «Nano Banana 3» y ese prompt → **PNG RGBA 1050×1400, 49,2 %
  transparente, 1.703 KB**. La app lo convierte con `FlowClient.imageToDataUrl` a
  `data:image/png;base64,…` y `HistoryManager.save` lo guarda como `history_store/<id>.png` servido
  `image/png`. Evidencia: `tools/evidencias/2026-12-11-fondo-flow/`.
- **Ojo:** NANO BANANA 2 / 2 LITE **no emiten alfa**: con el mismo prompt devuelven un recorte con
  fondo blanco opaco. La transparencia es de NANO BANANA 3 (y de PRO, por confirmar). No es un fallo
  de la app.

## 2026-12-11 — El desplegable de proporción de Flow fallaba: el menú viene pre-renderizado oculto y el clic con `force` no elegía nada

- **Síntoma:** `apps/editar_generar` dejó de generar con los modelos FLOW: la cola devolvía
  `RuntimeError: ValueError: Flow no aplicó la proporción 9:16; no se genera para no devolver una
  imagen con otro formato. Revisa el desplegable «Relación de aspecto» de Flow.` El 11/12 fallaron
  4 de 4 trabajos (3:4, 9:16, 3:4, 9:16) entre las 19:38 y las 19:45; el 10/12 el mismo worker sí
  había generado 9:16 (768×1376).
- **Causa:** Flow cambió el marcado del menú de proporción: ahora existe siempre en el DOM
  (`.mat-mdc-menu-panel.aspect-ratio-menu-panel`) **con caja y `visibility: visible` aunque esté
  cerrado**, distinguible solo por `opacity: 0`. `_set_aspect_ratio` buscaba
  `[role="menuitemradio"]` en todo el documento, así que `is_visible()` (que no mira la opacidad)
  daba por buena la copia oculta, y `click(force=True)` —que no comprueba el elemento en el punto—
  pulsaba una zona tapada: el panel se cerraba sin seleccionar y la verificación fallaba. Además
  la UI nueva añadió resolución 1K/4K y «Nivel de razonamiento», que cambiaron las posiciones.
- **Solución:** en `E:\herramientas\google-flow\flow_provider\configure.py`, `_set_aspect_ratio`
  reescrito: espera a que el panel esté **realmente abierto** (caja + `opacity > 0,5`), resuelve la
  opción **dentro de ese panel** por JS, pulsa **sin `force`** (Playwright verifica el elemento en
  el punto), confirma leyendo el `aria-label` del botón y, si al elegir se cierra el panel, lo
  reabre para leerlo; 3 intentos y `ValueError` si no se aplica (nunca generar con otro formato).
  Copia de referencia versionada: `tools/flow/flow_provider-configure.20261211.py` (SHA-256
  `C72D7468…13B2C3`).
- **Verificación:** sonda directa con las 5 proporciones (`9:16`, `3:4`, `1:1`, `4:3`, `16:9`):
  las 5 se aplican y se leen de vuelta (≈6 s la primera, 0,5 s si ya estaba). End-to-end por la cola
  real con el worker: 9:16 → 768×1376 (0,5581), 3:4 → 896×1200 (0,7467), ambas con tarjeta
  «9:16 | 1024PX | NANO BANANA 2 LITE» y «3:4 …», persistidas tras recarga.
  Evidencia: `tools/evidencias/2026-12-11-flow-ar/`.
- **Regla:** un clic con `force=True` en un elemento que tiene caja pero está oculto por opacidad es
  un falso positivo: no pulsa lo que se cree. Y un locator que busca `[role=…]` en todo el documento
  puede coger copias pre-renderizadas; hay que acotarlo al contenedor que de verdad está abierto y
  comprobar la opacidad, no solo `is_visible()`.

## 2026-12-10 — Flow cambió el control de proporción y las imágenes salían en 16:9 aunque la app pidiera 9:16

- **Síntoma:** en `apps/editar_generar` (y en cualquier app con modelos Flow) se elegía 9:16 y la
  imagen salía apaisada; el historial la etiquetaba con el formato pedido, así que parecía cosa de la
  app. Medido sobre el historial real: del 2026-10-28 al 2026-12-02 el AR se respetaba (10/10);
  desde el 2026-12-04 fallan 7 de 7 (p. ej. pedido 9:16 → 1399×787 = 16:9).
- **Causa:** Google Flow retiró el grupo de proporciones del panel de ajustes. Ahora es un
  desplegable `button[aria-label^="Relación de aspecto"]` con opciones
  `[role="menuitemradio"]` («9:16 Historias», «3:4 Retrato», «1:1 Perfil»…). El worker de Flow
  (`E:\herramientas\google-flow\flow_provider\configure.py`) seguía buscando
  `[role="radio"]:has-text("9:16")`, no lo encontraba y **seguía con el 16:9 por defecto sin
  fallar**: `_click_radio` imprime un aviso y continúa. Además cambiar de modelo **cierra** el panel
  de ajustes, así que el orden importa. La app, por su parte, guardaba `selectedAR` (lo pedido) en
  lugar del formato real del archivo y devolvía el selector a 1:1 tras cada generación.
- **Solución:** worker → proporción por el desplegable, aplicada **al final** y reabriendo el panel
  tras elegir modelo, con verificación (`aria-label` o la miniatura `crop_9_16` del chip) y error
  explícito si no se aplica. App → se guarda el AR y las dimensiones **reales** (`measureImage` +
  `getClosestAspectRatio`), aviso si el modelo devolvió otro formato, el selector conserva lo elegido
  y «Nuevas» pasa el formato de la imagen como override (el `setState` no se aplica en el acto).
  Las etiquetas del historial leen el formato del propio archivo, así que también corrigen lo viejo.
- **Cómo comprobarlo:** `python flow.py image --ratio 9:16 …` debe dar 768×1376 (antes 1376×768).
  En producción: Editar + 2 imágenes + 9:16 → imagen de 768×1376 y tarjeta «9:16».
- **Regla:** un selector de UI que falla en silencio («se mantiene el valor por defecto») convierte
  un cambio de Google en un producto que miente. Todo parámetro pedido al usuario se verifica tras
  aplicarlo y, si no se pudo, se falla: nunca se genera con otro valor y se etiqueta con el pedido.

## 2026-12-06 — `IFileOpenDialog` heredando de `IFileDialog` desalinea la vtable: `GetResults` da E_INVALIDARG

- **Síntoma:** en PASAFOTOS, elegir carpetas y pulsar «Añadir estas carpetas» cerraba el diálogo y
  **no añadía ninguna carpeta**, sin ningún mensaje de error: el usuario lo describía como «no hace nada».
- **Causa:** la interfaz se declaraba como `IFileOpenDialog : IFileDialog` (con `[ComImport]` en las
  dos). `GetResults` acababa en una ranura equivocada de la vtable y devolvía `E_INVALIDARG`
  (`System.ArgumentException: El valor no está dentro del intervalo esperado`). El
  `catch { return new string[0]; }` de la app lo ocultaba.
- **Solución:** declarar `IFileOpenDialog` **plana** (los 24 métodos de `IFileDialog` en orden y
  después `GetResults`/`GetSelectedItems`, sin herencia); leer el resultado con tres caminos
  (`GetResults` → `GetSelectedItems` → `GetResult`) y sacar `FOS_FILEMUSTEXIST` de las opciones.
- **Cómo comprobarlo:** sonda que replica el COM y registra `Show`/`GetResults`. Con herencia:
  `GetResults EX: System.ArgumentException`; con la interfaz plana: devuelve las rutas.
- **Regla:** las interfaces COM derivadas de otra interfaz COM se declaran planas en .NET Framework,
  y un `catch` vacío alrededor de una llamada COM convierte un fallo de interoperabilidad en un botón
  que «no hace nada».
## 2026-12-06 — `Process.Start("explorer.exe", ruta)` puede morir con 0xc0000142 y bloquear la app

- **Síntoma:** al pulsar «Abrir destino» en PASAFOTOS, Windows mostraba `explorer.exe - Error de la
  aplicación (0xc0000142)`; el botón no abría nada y, mientras el aviso estaba en pantalla, la app
  entera dejaba de responder (el usuario lo contó como «clico en seleccionar una carpeta y no hace
  nada»).
- **Causa:** la app lanzaba una instancia **nueva** de `explorer.exe`. En este equipo no siempre
  arranca; el fallo es intermitente y lo pinta `csrss` como aviso modal, que bloquea la ventana que
  lo provocó. Desde PowerShell y desde una app .NET mínima la misma llamada sí funcionaba: el
  disparador es el contexto del proceso, no la ruta (probado con ruta local y con UNC).
- **Solución:** dejar de depender del Explorador. Los botones copian la ruta al portapapeles
  (`Clipboard.SetText` con 3 reintentos, por si otra app lo tiene) y un aviso explica cómo abrirla
  (Explorador → `Ctrl+L` → pegar). Aplica a «Abrir destino», «Abrir informe» y al doble clic de la
  lista de orígenes.
- **Cómo comprobarlo:** tras pulsar el botón, `FindWindow('#32770','explorer.exe - Error de la
  aplicación')` debe dar 0 y `Get-Clipboard` la ruta.
- **Regla:** una acción principal no puede depender de que Windows consiga crear un proceso nuevo; si
  el valor es una ruta, copiarla siempre funciona.

## 2026-12-06 — Medir la pantalla con un PowerShell DPI-unaware inventa un «fuera de pantalla»

- **Síntoma:** mi medidor decía que la ventana de PASAFOTOS (1338x935) no cabía y que su botón COPIAR
  (y=881) quedaba fuera de una pantalla «de 1536x864». El usuario no tenía ese problema: su pantalla
  es 1920x1080 al 125 % y la ventana cabe entera.
- **Causa:** `System.Windows.Forms.SystemInformation.VirtualScreen` devuelve el escritorio
  **virtualizado** (1920/1,25 = 1536x864) si el proceso es DPI-unaware, mientras que UI Automation
  devuelve **píxeles físicos**. Comparar ambos espacios inventa un desbordamiento. Coincidencia
  engañosa: `SystemParameters.WorkArea` de WPF sí viene en DIP, y da el mismo número (1536x816) que
  la pantalla virtualizada, así que la falsa hipótesis se «confirmaba» sola.
- **Solución:** el medidor llama a `SetProcessDpiAwarenessContext(-4)` (PerMonitorV2) **antes** de
  leer ninguna métrica y contrasta la pantalla con `Win32_VideoController`; si no coinciden, avisa.
  Con eso, el exe de `HEAD` y el arreglado dan PASS.
- **Cómo comprobarlo:** `(Get-CimInstance Win32_VideoController).CurrentHorizontalResolution` frente
  a `[System.Windows.Forms.SystemInformation]::VirtualScreen` en el mismo shell: 1920 frente a 1536.
- **Regla:** antes de afirmar que algo «no cabe en pantalla», confirmar la resolución real con WMI y
  no mezclar nunca medidas tomadas con distinta consciencia del DPI.
## 2026-12-05 — Ordenar por una fecha ISO restada da NaN y el historial se queda en el orden de estilo

- **Síntoma:** en `apps/decorar_habitacion` el historial abría con estilos antiguos y dejaba abajo lo
  recién generado; tras generar, el grupo nuevo no subía siempre al primer puesto.
- **Causa:** `history.php` devuelve `createdAt` en ISO (`"2026-12-05T21:34:12.583Z"`); la app lo guardaba
  en `ts` tal cual y ordenaba con `results[b][0].ts - results[a][0].ts`. Restar dos cadenas ISO da
  `NaN`, el comparador no ordena y los grupos se quedan en el orden fijo de `ROOM_CONFIG`. Al mezclar un
  `ts` numérico recién generado con uno ISO cargado del servidor, el comparador también da `NaN`.
- **Solución:** normalizar siempre a milisegundos con `toTs()` (`Date.parse` + `Number.isFinite`) y
  ordenar items y grupos por el **máximo** de fecha (`latestTs()`), no por el primer elemento.
- **Cómo comprobarlo:** `node -e "console.log('2026-12-05T21:34:12.583Z' - '2026-10-03T22:11:36.203Z')"`
  → `NaN`; y en la app, comparar el orden de los `h3` con el orden de `createdAt` de
  `history.php?action=list`.
- **Regla:** cualquier fecha que venga del servidor se normaliza antes de ordenar; no se resta texto.

## 2026-12-05 — Otra sesión revirtió el `index.html` recién editado y borró el JS nuevo del árbol

- **Síntoma:** el commit aislado falló con `fatal: cannot lock ref 'HEAD'`; minutos después
  `index.html` volvía a cargar el JS viejo y `app.20261205b.js` había desaparecido del árbol de trabajo.
- **Causa:** `main` y el `.git/index` son compartidos y otra sesión commiteó mientras trabajábamos
  (`7eb7650c` arrastró el `index.html` con la referencia al fichero aún no versionado y `93234d4a` la
  revirtió); el mismo `checkout`/limpieza se llevó el fichero no rastreado.
- **Solución:** recrear el fichero nuevo y el `index.html` y commitearlos **en el mismo commit**
  (`49f9e42f`) con `commit-aislado.ps1`, reintentando tras el fallo de lock.
- **Regla:** un asset con nombre nuevo y el HTML que lo referencia van juntos en el mismo commit y push.
  Si otro agente commitea en paralelo, re-verificar `git status`, el `index.html` servido y el hash del
  JS antes de dar nada por terminado.

## 2026-12-05 — Un fallback canónico con otra forma de respuesta rompe el frontend

- **Síntoma:** al migrar seis apps con proxy propio, el selector mostraba los 7 modelos y el
  proxy aceptaba `mai-flash`, pero el frontend no pintaba el resultado: el contrato canónico
  responde `{success,dataUrl,image,...}` y esos proxies/frontends esperaban la forma Gemini
  (`candidates[0].content.parts[0].inlineData.data`).
- **Causa:** se sustituyó el selector y se añadió un fallback al contrato canónico sin adaptar la
  **forma de respuesta** que consume cada JS.
- **Solución:** revertir la tanda completa (`0fcc2a93` → `b464e1a7`) antes de dejarla en
  producción; para migrarlas hay que mapear `dataUrl` a la forma exacta de cada frontend y probar
  una generación real, no solo el selector.
- **Lección:** en apps con proxy propio, la migración incluye selector + backend + **contrato de
  respuesta**; si no se puede probar la generación, no se publica.

## 2026-12-05 — El hook Git antiguo de Hostinger revertía los archivos tras el webhook

- **Síntoma:** el push `a5df4591` desplegó 18 archivos por el webhook (`success:true`,
  `deployed:[...]`), pero `https://atnojs.es/apps/color/index.html` seguía sirviendo el HTML
  antiguo; `last-modified` era nuevo y `x-hcdn-cache-status: DYNAMIC`. Una petición directa a las
  IPs live también devolvía el HTML viejo.
- **Causa:** el hook Git antiguo de Hostinger (`601672893`, URL
  `webhooks.hostinger.com/deploy/...`) seguía **activo** y ejecutaba su despliegue/restauración
  después del webhook, sobrescribiendo los archivos con una copia vieja. El webhook hacía su
  trabajo; el segundo proceso lo deshacía.
- **Solución:** desactivar el hook antiguo por API (`PATCH /hooks/601672893 {active:false}`), dejar
  solo `721059812` (`https://atnojs.es/deploy-hook.php`) y re-desplegar con un payload firmado.
  Verificar el **contenido** servido, no solo el 200 del webhook.
- **Lección:** tras un push, comparar el HTML/JS servido con el commit; si el 200 no coincide,
  buscar un segundo mecanismo de deploy (hook viejo, Git integration, CDN) antes de re-subir.

## 2026-12-05 — `git commit --allow-empty -- .` no es un commit vacío: commitea el árbol de trabajo

- **Síntoma:** al re-disparar el despliegue de Hostinger con
  `git commit --allow-empty -m "..." -- .`, el commit `d43e8695` incluyó **8 archivos de
  `apps/movi-transfer`** que otra sesión tenía modificados sin commitear. El commit se publicó y
  arrastró trabajo ajeno.
- **Causa:** el pathspec `.` hace que `git commit` tome el contenido del **árbol de trabajo** de
  todas las rutas bajo `.`, no solo el índice. `--allow-empty` solo permite que no haya cambios en
  esas rutas; no limita el commit a un cambio vacío.
- **Solución:** revertir solo esas rutas en un commit nuevo (`git checkout <padre> -- <rutas>` +
  `git commit -m "revert..." -- <rutas>`), restaurar después las versiones ajenas en el árbol de
  trabajo para que la otra sesión no pierda su trabajo y **no** reescribir `main` con force.
  Para un commit realmente vacío: `git commit --allow-empty -m "..."` **sin pathspec**, tras
  comprobar que `git diff --cached --name-only` está vacío.
- **Verificación:** `git show --stat d43e8695` listaba solo movi-transfer; `b369f616` lo revirtió;
  `git status` volvió a mostrar los 8 archivos como modificados sin commitear; el árbol final no
  contiene cambios de movi-transfer.
- **Lección:** antes de cualquier commit, revisar `git status --porcelain` y `git diff --cached`;
  el índice es compartido entre sesiones. Nunca usar `.` como pathspec para "no commitear nada".

## 2026-11-03 — El Chrome del móvil no abría los servicios del servidor: era el perfil, no la red

- **Síntoma (usuario):** desde el móvil no cargaba ninguno de los tres servicios del servidor
  (Nextcloud `8080`, Jellyfin `8096`, Immich `2283`); se probó «de todo» y nada funcionaba.
- **Causa (dos cosas; `F:\Docker\LEEME.md` § «Acceso desde el móvil (resuelto)»):** (1) en un
  intento la dirección se escribió mal —`192.168.10:8096`, sin el `.18.`— y Chrome la enviaba a
  Google en vez de al servidor; (2) el **perfil de Chrome del móvil estaba corrupto**: el registro
  del firewall mostró **cero conexiones** a la red durante varios intentos, mientras **Samsung
  Internet sí** conectaba a los tres servicios. **No era aislamiento del WiFi doméstico** (las dos
  redes de casa dan acceso).
- **Solución:** **borrar los datos de Chrome** en el móvil (Ajustes → Aplicaciones → Chrome →
  Almacenamiento → Borrar datos). Después se verificó el acceso a 8080, 8096 y 2283 con conexiones
  `ALLOW` en el registro del firewall.
- **Regla (orden de comprobación):** 1) dirección completa, con sus cuatro números, y puerto
  correcto (Immich es **2283**, no 2235); 2) probar otro navegador; 3) si solo falla Chrome, borrar
  sus datos; 4) **solo entonces** mirar la red o el router.
- **Verificación:** `F:\Docker\LEEME.md` § «Acceso desde el móvil (resuelto)» y registro del
  firewall del servidor con `ALLOW` en 8080, 8096 y 2283.
- **Lección:** un navegador puede fallar sin enviar **ni un paquete**; el firewall del servidor
  distingue «no llega» de «no sale». El segundo navegador es la prueba que aísla el problema.

## 2026-11-03 — Servidor ANTONIO con los servicios en timeout (`:2235` no existe)

- **Síntoma:** desde PRINCIPAL, el 2026-11-03 entre las 14:28 y las 14:35,
  `http://192.168.18.10:8080`, `:8096` y `:2283` daban **timeout** (`curl` exit 28, HTTP 000) y
  `:2235` tampoco respondía. En cambio el **ping** a `192.168.18.10` respondía (ARP
  `10-7B-44-47-BC-76`, estado Reachable), SMB y 135/139/445 estaban abiertos y los discos
  C/D/E/F/Users eran accesibles.
- **Evidencia de que los contenedores sí estaban vivos de madrugada:** el log
  `F:\Docker\backup\logs\backup-20261103-033003.log` registra a las **03:30:10** «Volcado Nextcloud
  OK: 546026 bytes» y a las **03:31:00** «Volcado Immich OK: 91292453 bytes». A las 14:30 ya nada
  escuchaba en esos puertos.
- **Causa probable (documentada en el LEEME § «Comportamiento 24/7»; NO confirmada para este
  incidente):** tras un reinicio o corte, **Windows se queda en la pantalla de inicio de sesión y
  Docker Desktop no arranca**, porque su `AutoStart` solo actúa al iniciar sesión; además el
  Resource Saver/`autoPause` dejaría la web sin responder hasta despertar el motor. `:2235` no es
  ningún servicio: el puerto real de Immich es **2283**.
- **Solución (según el LEEME):** **iniciar sesión en ANTONIO y abrir Docker Desktop**; los
  contenedores vuelven solos en ~15 s (política `unless-stopped`) y **Immich tarda ~90 s** (migra y
  comprueba la base de datos; aparece `unhealthy` un par de minutos, es normal).
- **Estado: resuelto el 2026-11-03 a las 14:55.** Desde PRINCIPAL los tres servicios vuelven a
  responder `HTTP 200`: `http://192.168.18.10:8080/status.php`,
  `http://192.168.18.10:8096/health` y `http://192.168.18.10:2283/api/server/ping`; `:2235` sigue
  sin existir y el usuario confirmó que abría las tres apps en los dos PCs. **Causa raíz no
  confirmada:** se cerró sin investigarla más a petición del usuario («lo dejamos»); lo probable
  (documentado en el LEEME) es que Docker Desktop no estuviera arrancado en ANTONIO (sesión sin
  iniciar o motor parado) y volviera al arrancarlo, pero no se verificó.
- **Regla:** ante «no veo el servidor», medir por capas antes de tocar nada — ping/ARP → SMB y
  discos → puertos HTTP. Si SMB responde y los puertos del contenedor no, el problema está en
  Docker/WSL2, no en la red. Usar siempre los puertos reales (8080 / 8096 / **2283**) y, al cerrar,
  dejar en la memoria la verificación real (HTTP 200), no solo un «ya funciona».

## 2026-11-03 — Un guard de concurrencia con retardo rompía el relleno por zonas (UIS·Hoola 3.2.2)

- **Síntoma (usuario):** con 3 zonas de máscara y sus prompts, «Rellenar las 3 zonas» rellenaba solo
  la zona 1 y avisaba «La zona 2 falló: Ya hay una generación en curso. Espera a que termine.».
- **Causa:** `generate()` libera el guard `activeJob` con `setTimeout(…, 800)` después de terminar
  (para que la UI de «generando» no parpadee). El bucle de zonas llamaba a la zona siguiente en
  cuanto terminaba la anterior, así que el guard aún vivo lanzaba el error y el bucle se cortaba.
- **Solución:** `ai.js` exporta `esperarTrabajoLibre()` (espera acotada a que `activeJob` quede libre,
  con error claro si no) y el bucle de zonas la llama antes de cada `generate()`. No se cambió la
  semántica del guard para el resto de la app.
- **Verificación:** banco local de zonas con proveedor simulado (antes 1 llamada; ahora 3 llamadas,
  3 máscaras con centroides distintos y un color por prompt) y producción real con 2 generaciones
  (2 trabajos con sus prompts, ambas zonas aplicadas, lejos 0 %).
- **Lección:** si un guard de concurrencia no se libera de forma síncrona al terminar, cualquier
  flujo secuencial de trabajos (varias zonas, lotes, reintentos) fallará en el segundo. El flujo debe
  esperar explícitamente o el guard debe liberarse al completarse de verdad.

## 2026-11-02 — La máscara estaba pintada en una capa tapada: «me cambió el sujeto de la imagen» (UIS·Hoola)

- **Síntoma (usuario):** «marque las mascaras y al rellenar de negro, las rellenó bien pero me cambió
  el sujeto de la imagen»: en el lienzo veía un dragón; la vista previa le mostraba un árbol con dos
  manchas negras.
- **Causa:** el proyecto tenía 3 capas; los dos trazos grandes de la máscara (size 600 y 300) estaban
  en la capa **intermedia** («WhatsApp Image…», la foto del árbol), que queda **debajo** de la capa
  visible («Resultado IA», el dragón). El relleno se aplicó correctamente a la capa seleccionada,
  pero la vista previa enseñaba **solo esa capa** → el usuario interpretó que había cambiado el
  sujeto. No era un fallo de composición: era un problema de **saber sobre qué capa se pinta** y de
  **qué enseña la vista previa**.
- **Solución (3.0.6/3.0.7):** nota «Capa de la máscara: «nombre»» en el panel; aviso antes de rellenar
  si una capa visible de arriba cubre la zona pintada (con opción de cancelar y seleccionar la capa
  de arriba; no se genera trabajo al cancelar); la vista previa pasa a ser **el lienzo completo con
  el parche aplicado**; el aviso comprueba el **alfa real** de la capa de arriba para no dar falsos
  positivos con capas transparentes.
- **Lección:** en apps con capas, toda herramienta que edite «la capa seleccionada» debe mostrar sin
  ambigüedad cuál es y avisar si lo que se va a editar queda oculto; y la vista previa debe ser el
  documento final, no una capa suelta.
- **Verificación:** `tools/evidencias/2026-11-02-mascara-uis/85-caso-capas.json` y
  `94-produccion-caso-capas.json`; diagnóstico del proyecto real en `diag-usuario/`.

## 2026-11-02 — La vista previa del relleno enseñaba la salida del proveedor, no lo que se aplica (UIS·Hoola)

- **Síntoma (usuario):** «en la imagen 1 te marco donde esta la mascara (dentro de la boca), en la
  imagen 2 ves el resultado… en el prompt puse pinta de color fuxia»: adjuntó un retrato **entero**
  teñido de fucsia y parecía que el relleno se aplicaba a toda la imagen.
- **Causa:** la composición **sí** respetaba la máscara (medido en producción: fuera de la máscara
  0,09 %), pero la **vista previa** mostraba `job.image`, la imagen **completa** que devuelve el
  proveedor, que con el prompt «pinta de color fucsia» recoloreó todo el retrato. El usuario veía la
  salida del proveedor y creía que era el resultado aplicado.
- **Solución (3.0.4):** `runInpaint()` compone **antes** de previsualizar
  (`componerInpaintingSobreCapa`) y guarda el compuesto en `pendingResult`; `showResultPreview()` usa
  `previewUrl`; `acceptResult()` reutiliza ese mismo compuesto (sin recomponer). Rótulo «Vista previa
  de lo que se aplicará». Efecto medido: vista previa = capa aplicada (diferencia media 0; mismo
  SHA-256).
- **Lección:** una vista previa de una operación con máscara debe mostrar **el resultado compuesto**,
  no la salida cruda del proveedor; si no, el usuario juzga (y desconfía) de una imagen que nunca se
  aplicará. Además: no dejar la composición previa como recurso huérfano —se marca `preview`, no se
  guarda ni sube y se libera al descartar— (3.0.5).
- **Verificación:** `34-local-pass.json` (`vistaPreviaVsAplicado.mediaDif:0`), `77-produccion-mascara-color.json`
  (fuera 0,1 %, dentro 46,3 %, vista previa = aplicado), PASS independiente 96,6/100.

## 2026-11-02 — La máscara del inpainting se aplicaba a TODA la imagen (UIS·Hoola)

- **Síntoma (usuario):** «Selecciono con el pincel, clico en rellenar la máscara y le aplica lo
  solicitado a toda la imagen». Pasaba siempre en sus proyectos, aunque las verificaciones del
  agente pasaban una y otra vez.
- **Causa raíz:** `componerInpaintingSobreCapa()` construía la base del compuesto con
  `imageFor(layer.aspectOriginal || layer.resourceId)`. `imageFor()` **devuelve `null` si la imagen
  no está ya cargada** (deja el `<img>` cargando). `aspectOriginal` no se pinta nunca, así que en una
  capa ya editada (inpainting o «quitar fondo» previos, y **siempre** al reabrir un proyecto) el
  compuesto devolvía `null` y `acceptResult()` aplicaba **la imagen entera del proveedor** a la capa.
  La primera máscara de una imagen recién importada sí funcionaba: de ahí que solo fallara en uso real.
- **Solución (v3.0.3):** base = imagen **actual** de la capa, esperando el `onload`
  (`cargarImagenDeRecurso`, con timeout y caché de promesas); si el compuesto falla **no se aplica
  nada** y se avisa; el relleno usa **siempre un modelo OpenAI** (Flow, Gemini y Qwen ignoran la
  máscara en el servidor); la máscara invertida se compone con la misma zona que se envió
  (`mascaraParaComponer`); el resultado recuerda `layerId` (Escape + Aceptar no añade la imagen
  entera como capa nueva); caché de la máscara con firma estructural; módulos con fecha propia para
  la CDN y versiones anteriores conservadas para HTML cacheado.
- **Verificación:** banco local con proveedor simulado que reescribe toda la imagen —código anterior
  `resto 100 %`, corregido `resto 0 %`— (`tools/pruebas/local-mascara-uis-hoola.mjs`); casos
  «Invertir» (antes pintado 100 %/fuera 0,1 % → ahora 0 %/100 %) y vista previa + Escape (capas
  1→2 → 1→1) (`local-mascara-casos-uis-hoola.mjs`); producción 3.0.3 con una generación real: fuera
  **0 %**, dentro 21,9 %; PASS independiente **95,9/100** (3 rondas; D1 Medio abierto en la primera).
- **Commits:** `12170394` (arreglo), `6429287b` (rework D1–D3), `6a64b11d` (avisos) + `e869edb9`
  (módulos de la versión anterior) + re-disparos `c63288cf`/`fce61b7`.
- **Lecciones:** (1) un getter síncrono tipo `imageFor()` que devuelve `null` «mientras carga» no
  sirve dentro de un flujo asíncrono; (2) un fallback silencioso a «aplicar la imagen entera» convierte
  un fallo de composición en un cambio de toda la imagen; (3) verificar solo con imágenes recién
  importadas oculta los fallos que dependen del estado guardado (aquí, `aspectOriginal`).

## 2026-10-29 — Worker de descargas muerto en silencio: la cola se queda «En cola» para siempre

- **Síntoma:** dos URLs encoladas en `apps/descargas` seguían «En cola» 30 min después; `health` daba `queued:2, running:0`.
- **Causa:** el worker del PC no estaba corriendo (último latido 21/10 19:53; `worker.log` se corta sin línea de parada y no había proceso `worker.mjs`). La app no mostraba el estado del worker, así que desde la web era invisible.
- **Por qué pasó inadvertido:** se había lanzado a mano con el `.bat` (ventana de consola); al cerrarse/matarse el proceso no dejó rastro ni se relanzó. El acceso directo de Inicio existía, pero el PC no se había reiniciado desde antes de crearlo.
- **Solución:** la web avisa («PC desconectado…» y etiqueta «Esperando al PC»); el worker registra excepciones y sale con código 1; el VBS apunta arranques/paradas y reintenta el código 2; tarea `DescargasWorkerWatchdog` cada 5 min lo revive; `LEEME.md` con el diagnóstico.
- **Lección:** un proceso de fondo invisible necesita (a) estado visible en la UI y (b) un vigilante que lo reviva. «Arrancarlo a mano» no es un mecanismo de arranque.
- **Commit:** `b1c809f9`.

## 2026-10-28 — La CSP del sitio bloquea `blob:` en `<img>` y rompe la referencia de Flow

- **Síntoma:** al generar con un modelo Flow en `dibujo_lineas_copia`, la tarjeta de error decía «No se pudo leer la imagen para enviarla a Flow» y la consola mostraba `Loading the image 'blob:https://atnojs.es/…' violates CSP directive "img-src 'self' data: https:"`.
- **Causa:** `prepareFlowReference` creaba la referencia con `URL.createObjectURL(file)` y la cargaba en `new Image()`; la CSP del `.htaccess` raíz no permite `blob:` en `img-src`.
- **Solución:** leer el archivo con `FileReader.readAsDataURL` (origen `data:`, sí permitido) y usar ese data URL como `img.src` antes de dibujar en el canvas.
- **Verificación:** generación real en producción tras desplegar `0e843358` (1376×768, historial `flow-nano-banana-2`), sin errores de CSP en consola.
- **Commit:** `0e843358`.

## 2026-10-27 — El mejorador de prompts volcaba JSON crudo cuando el modelo devolvía objetos sin corchetes

- **Síntoma:** en Editar Imagen, al pulsar «Mejorar instrucción», la propuesta 1 aparecía como
  `Iluminación","text":"…` y al aplicarla el campo recibía 945 caracteres de JSON; el resto eran
  textos de respaldo.
- **Causa:** `parsePromptVariants` solo probaba `JSON.parse` del array entre `[ ]` y del texto
  completo. `xiaomi/mimo-v2.6-pro` devolvió legítimamente los 4 objetos sueltos
  `{"type":"Iluminación","text":"…"},{"type":"Fondo",…}` sin corchetes; ambos intentos fallaban y
  el código caía al parser por líneas, que interpretaba el JSON como texto.
- **Solución:** envolver desde el primer `{` hasta el último `}` en `[]` antes de parsear, extraer
  objetos equilibrados como red de seguridad y descartar cualquier texto que empiece por `{`/`[` o
  contenga `"type":` (también en el filtro final de `normalizePromptVariants`).
- **Verificación:** mock local con la respuesta cruda (objetos sin corchetes) → 4 propuestas limpias;
  producción real Editar 4/4 limpias, campo editable y GENERAR EDICIÓN correcto (capturas 30–32 de
  `tools/evidencias/2026-10-27-prompt-fiel/`).
- **Commit:** `812fe360`.
- **Lección:** un parser de salida de IA debe aceptar listas y objetos sueltos, y el fallback línea a
  línea nunca debe ejecutarse sin haber descartado JSON.

## 2026-10-27 — Verificar una app en «modo local» es no verificar nada

- **Qué pasó:** la app `unified-image-studio-hoola` se dio por verificada con 12 pruebas ejecutadas
  sobre un servidor estático con `*.php` → 503 («modo local»). Pasó el gate de calidad.
- **Qué estaba roto en realidad contra el servidor:** la importación no creaba capa visible, el ojo
  de capas no repintaba, el inpainting y «quitar el fondo con IA» devolvían 400 por usar el modelo de
  Flow, el resultado de la máscara se aplicaba centrado como capa nueva, los deslizadores no marcaban
  su valor y el pincel mostraba una cruz. Ninguna de esas cosas era visible en local.
- **Agravante propio:** al subir la versión de caché del frontend solo se cambió `app.js`; los
  módulos internos seguían con `?v=12`. Eso cargó **dos copias** de `core.js` y, con ellas, dos
  estados: la capa entraba en uno y la pantalla leía el otro.
- **Reglas que quedan escritas:** en `skills/SKILL_AUTOCALIDAD_90.md` §8-bis (prohibido verificar en
  modo local; comprobar producción tras desplegar; una sola copia de cada módulo; persistencia real)
  y en `skills/SKILL_VERIFICACION_PLAYWRIGHT.md` (contar módulos, comprobar el efecto del clic).
- **Prueba permanente:** `tools/pruebas/humo-uis-hoola.mjs` comprueba contra producción las cuatro
  cosas que fallaron: versión única de módulos, importación visible, máscara pintada y envío del
  trabajo de inpainting.

---
## 2026-10-27 — Cancelación que mataba cada generación al empezar

- **Síntoma:** los trabajos se quedaban en `running` para siempre, sin Chrome y sin archivo.
- **Causa:** el agente pregunta cada 3 s `agent.cancelled` mandando `{"id": …}` en el cuerpo JSON,
  pero el endpoint leía el id de `$_GET`/`$_POST`; con el id vacío `uis_safe_id('')` falla y
  `uis_flow_cancelled('')` devuelve `true` → el agente mataba la generación recién nacida.
  En paralelo, `api()` no aceptaba el parámetro `extra_query` con el que se enviaba el id en la URL,
  así que esa consulta lanzaba `TypeError` y se tragaba en un `except`.
- **Lección:** cuando un endpoint recibe datos del agente, hay que aceptar **cuerpo JSON y
  formulario**, no solo `$_REQUEST`. Y una pregunta de tipo «¿cancelo?» debe **fallar en cerrado
  del lado seguro**: si el id no es válido, responder «no canceles» es más seguro que «cancela».
- **Corregido:** el endpoint lee el cuerpo JSON (y `$_GET`), el agente manda el id también en la URL
  (funciona con servidor nuevo y antiguo) y `api()` acepta `extra_query`. Verificado con generación
  real en producción y con parada real.

---
## 2026-10-26 — Chrome no puede escribir el bloqueo del perfil de Flow: «Acceso denegado (0x5)»

- **Síntoma:** el agente falla siempre con `RuntimeError: Event loop is closed`; dentro del log,
  el error verdadero es `Failed to create a ProcessSingleton for your profile directory`, con
  `Crashpad\settings.dat: Acceso denegado. (0x5)` y `Lock file can not be created`.
- **Diagnóstico correcto (lo que costó tiempo):** no era una colisión de dos Chrome. El usuario
  podía crear archivos en `E:\herramientas\google-flow\session\flowbot-profile` desde PowerShell,
  no había reglas `Deny` en las ACL y no había ningún Chrome abierto. Aun así, el proceso `chrome.exe`
  no podía crear su lock en esa carpeta, ni a mano ni desde el Programador de tareas.
- **Solución:** copiar el perfil a `E:\ANTIGRAVITY\tools\flow-agent\session\flowbot-profile`
  (ignorada por Git) y apuntar `flow_profile` de `agente.json` a esa ruta. Con la copia dentro del
  espacio de trabajo, Chrome arranca y Flow genera con normalidad. Verificado con 3 generaciones
  reales subidas a producción.
- **Lecciones:**
  1. `RuntimeError: Event loop is closed` de Playwright es **ruido**: tapaba el error real. Por eso
     `summarize_error` filtra el cierre de asyncio y cada trabajo guarda `logs/<id>.log`.
  2. Antes de tocar permisos, reproducir el fallo en una ruta alternativa y comparar.
  3. El agente debe comprobar el perfil **antes de reclamar** trabajo; si se ocupa después, se
     **aplaza** (`agent.release`) en vez de marcar el trabajo como fallido.
- **Efecto colateral corregido:** lanzar PowerShell y `flow.py` desde `pythonw` abría ventanas de
  consola que se cerraban solas. Ahora ambos usan `CREATE_NO_WINDOW` (`NO_WINDOW` en el código).

---
# Errores cometidos y cómo se resolvieron

Catálogo vivo. **Consúltalo antes de repetir un camino** que ya falló. Los errores del
agente se listan igual que los de la máquina: sin causa raíz, se repiten.

---

### [2026-10-25] El despliegue de Hostinger revirtió la app a un commit anterior y los `?v=` no bastaron

- **Síntoma:** tras publicar los botones del historial de `apps/infografia-referencia` (commit
  `85ee9983`) y comprobarlos en producción, minutos después la URL servía otra vez la versión
  anterior: `index.html` citaba `app.css?v=9`/`app.js?v=11`, `app.js` medía 14.557 B sin
  `history-action-btn` y el `Last-Modified` era 16:56:21. Antonio lo vio como «no veo los botones ni
  refrescando ni en incógnito».
- **Causa:** la cola de despliegue de Hostinger aplica webhooks atrasados/fuera de orden y cada
  entrega sincroniza el árbol completo; una entrega de un commit anterior (docs `9fe4b110`) se
  ejecutó después de la del commit nuevo y revirtió los ficheros en el origen. No era caché del
  navegador (el HTML se sirve `x-hcdn-cache-status: DYNAMIC`) ni error de la app: GitHub tenía la
  versión nueva. Además la CDN cachea estáticos **por ruta** e ignora `?v=`, así que aunque el HTML
  se refresque, `app.css`/`app.js` pueden llegar viejos.
- **Solución:** (1) assets con fecha nueva (`app.20261025a.css` y `app.20261025a.js`, copias
  exactas) y `index.html` apuntando a ellos; (2) commit aislado + push (`415132d7`) para re-disparar
  el despliegue. En ~1 min el origen sirvió los assets nuevos (rutas nunca cacheadas).
- **Verificación:** `GET` a la URL **sin parámetros** → cita `app.20261025a.css/js`;
  `app.20261025a.js` 19.169 B (26.491 B el CSS; ojo: 19.123 y 26.457 son longitudes de cadena,
  no bytes, por los acentos UTF-8) con `history-action-btn`; en Chrome limpio sobre la URL normal:
  12 tarjetas con 3 acciones, descarga real (1.474.295 B, PNG 768×1376, SHA-256 = fichero servido) y
  «Referencia cargada». Si un usuario aún viera lo viejo, `Ctrl+F5` (el HTML no está cacheado en CDN,
  pero su navegador puede conservarlo).
- **Lección:** no dar por publicado hasta comprobar el **origen sin query** y varios minutos después
  (`Last-Modified` + contenido), y usar assets renombrados con fecha en cada publicación de app:
  `?v=` no protege de la CDN de Hostinger.

---

### [2026-10-25] El ojo no se podía alcanzar con Tab en un modal que atrapa el foco

- **Síntoma:** el verificador independiente (defecto D1) comprobó en producción que en
  `apps/unified-image-studio/` el ojo no era accesible con el teclado: 20 pulsaciones de Tab
  ciclaban entre los 5 controles del `#loginModal` sin llegar al botón. Ratón y `Alt+Shift+P` sí
  funcionaban.
- **Causa:** el modal usa `backdrop-filter`, que crea bloque contenedor para `position:fixed`; para
  que el ojo quedara en el sitio correcto se montaba en `body`, fuera del modal y, por tanto, fuera
  de su trampa de foco.
- **Solución:** cuando el control se monta en `body`, se inserta junto al campo un botón puente de
  1×1 px (`clip-path`, solo teclado) con el mismo `aria-label`/`aria-pressed`, que sí está dentro
  del modal y entra en la trampa de foco; al enfocarse dibuja el anillo de foco sobre el ojo visible
  y al activarse (Enter/Espacio) alterna la contraseña y devuelve el foco al campo. El control
  visible pasa a ser un `<span aria-hidden>` (solo ratón) para no duplicar semántica.
- **Verificación:** en `unified-image-studio`, `trickvault` y la raíz, Tab desde el campo llega al
  puente, Enter alterna y el foco vuelve al campo; smoke local 165/165 OK. Commit `c4e9a916`.

### [2026-10-25] Los `admin.php` con dos ramas se quedaban sin el visor en la pantalla de login

- **Síntoma:** tras inyectar la etiqueta del visor, `apps/paginas/web_app/admin.php` y su copia de
  `webs/web_app/` seguían mostrando el formulario de contraseña sin ojo.
- **Causa:** el inyector insertaba la etiqueta solo antes del **último** `</body>` del fichero.
  Esos PHP tienen dos `<body>`/`</body>` (login y panel) y la primera rama termina en `exit;` antes
  de llegar al final, así que la etiqueta caía en la rama que no se ejecutaba.
- **Solución:** para ficheros `.php` el inyector inserta la etiqueta antes de **cada** `</body>`;
  para `.html` mantiene solo el último (hay páginas que llevan `</body>` dentro de plantillas JS).
  Aplicado en `tools/inject-password-eye.mjs` y comprobado en las dos ramas.
- **Verificación:** `webs/web_app/admin.php` y `apps/paginas/web_app/admin.php` sirven la etiqueta
  en su login (comprobado en producción con `?cb=`) y el smoke carga ambas páginas OK.

### [2026-10-25] El smoke en local daba falsos fallos por `alert()` y por contar campos que no se ven

- **Síntoma:** 7 páginas marcadas como fallo sin serlo: 2 se quedaban con `timeout CDP
  Runtime.evaluate` y 5 decían «ojos visibles 0 < campos visibles 1».
- **Causa:** (a) páginas legacy abren un `alert()` al cargar porque en el `php -S` local falta un
  JSON de datos; el diálogo bloquea el renderer y la evaluación CDP nunca vuelve; (b) el criterio de
  visibilidad del smoke solo miraba `display`/`visibility`/tamaño: contaba campos con `opacity:0` o
  muy por debajo del viewport como «visibles», y en esas páginas el ojo está (correctamente) oculto.
- **Solución:** el smoke atiende `Page.javascriptDialogOpening` y acepta el diálogo; el criterio de
  visibilidad exige intersección con el viewport y opacidad acumulada de antecesores. En el
  componente se añadió también la opacidad acumulada (una caja `opacity:0` ocupa sitio y tapaba el
  ojo).
- **Verificación:** rerun de las páginas afectadas OK y smoke completo local y producción 165/165 OK.

---

### [2026-10-24] El valor real de una contraseña acabó en un docblock de un fichero versionado

- **Síntoma:** la contraseña de ACCESO del proyecto (la de publicar en TrickVault) aparecía en
  claro en `auth/lib.php`, en `tools/memoria/` y en `tools/rotar-password.ps1`, todos versionados
  en un repositorio **público**. El mismo valor se reutilizaba como `DB_PASS` en `.env` antiguos
  y quedó en logs de agentes, export de Bitwarden y sesiones comprimidas.
- **Causa:** el docblock decía «ejemplo, no versionar» pero llevaba el valor real; la memoria del
  proyecto también lo copió. Un repositorio público no tiene «zona privada»: cualquier valor
  escrito en un fichero versionado es público para siempre mientras exista en el historial.
- **Solución:** retirar el valor de todos los sitios públicos: sustituirlo por placeholders en
  código y memoria, reescribir el historial con `git filter-repo --replace-text`, publicar con
  `force-with-lease` (autorizado) y purgar objetos locales con `reflog expire` + `gc --prune=now`.
  Si el dueño quiere seguir usando la misma contraseña, el servidor debe guardar **solo**
  `PW_ACCESS_SHA256` en el `.htaccess` (el valor en `.private/`, fuera de git). Limpiar también
  copias, backups comprimidos, sesiones de agentes y bases SQLite.
- **Verificación:** `git log -S` sin resultados, escaneo de todos los objetos (2,1 GB, 0
  ocurrencias), contraseña original 200 / temporal 403 en `/auth/validar.php`, y escaneo del
  servidor (8.626 ficheros, 0 ocurrencias).

### [2026-10-22] Ventana de terminal cada 2 minutos: el `pythonw.exe` de un venv era el de consola

- **Síntoma:** cada ~2 min aparecía sola una ventana de Windows Terminal con consola negra y título
  `C:\Users\atnojs\AppData\Local\hermes\hermes-agent\venv\Scripts\pythonw.exe`; Antonio la cerraba y
  volvía a salir («cada dos por tres»).
- **Causa:** la tarea programada `FlowStudioWorker` (trigger cada 2 min, `--minutes 6`) lanzaba ese
  `pythonw.exe`, pero el fichero del venv de Hermes era **idéntico byte a byte a `python.exe`**
  (mismo SHA-256 `45BC142F…`) y con subsistema **CONSOLE (3)** en la cabecera PE, no GUI. Un
  `pythonw` de consola lanzado por el Programador de tareas crea una consola nueva y visible, con la
  ruta completa del exe como título. El venv se generó mal (el `pythonw` es una copia del de consola);
  la tarea estaba bien configurada.
- **Solución:**
  1. Parar y deshabilitar la tarea para poder sustituir el exe:
     `Disable-ScheduledTask FlowStudioWorker; Stop-ScheduledTask FlowStudioWorker`.
  2. Guardar copia: `venv\Scripts\pythonw.exe.console-original` (45.568 B, CONSOLE).
  3. Sustituirlo por el lanzador **GUI** correcto de la misma distribución Python 3.11:
     `C:\Users\atnojs\AppData\Roaming\uv\python\cpython-3.11-windows-x86_64-none\Lib\venv\scripts\nt\pythonw.exe`
     (249.856 B, subsistema GUI) → `venv\Scripts\pythonw.exe`.
  4. Reactivar la tarea (`Enable-ScheduledTask`). No hay que tocar la tarea.
  Playwright ya lanza su driver `node` con `STARTUPINFO` + `SW_HIDE`, así que con `pythonw` GUI no
  aparecen consolas hijas al generar.
- **Verificación:**
  - Cabecera PE del nuevo `pythonw.exe` = **GUI (2)** y su hash ya no coincide con `python.exe`.
  - `pythonw.exe` con redirección: `sys.prefix` = venv de Hermes y `PIL` importa desde
    `venv\Lib\site-packages` (el venv sigue activándose; con `print` sin salida no falla).
  - `Start-ScheduledTask FlowStudioWorker` y enumerar ventanas visibles con `EnumWindows`: **no
    aparece ninguna ventana nueva**; el árbol es `pythonw.exe` (GUI) → `pythonw.exe` base; la tarea
    queda `Running` y `flow_studio_worker.lock` se crea con el PID correcto.
  - Si se recrea el venv de Hermes, repetir la comprobación: el lanzador bueno es el de
    `Lib\venv\scripts\nt\pythonw.exe` de la distribución base (GUI), no una copia de `python.exe`.
- **Commit:** el de esta entrada en `tools/memoria/`.

### [2026-10-22] Flow falla en 2 s: Chrome con el perfil abierto y lock del worker zombi

- **Síntoma:** los trabajos de la cola de Flow Studio pasaban a `error` a los dos segundos y el
  mensaje solo mostraba el final de un traceback de `asyncio` (`RuntimeError: ... base_events.py`),
  sin decir nada útil.
- **Causa real (dos a la vez):**
  1. Había un Chrome abierto a mano con `--user-data-dir=E:\herramientas\google-flow\session\flowbot-profile`
     (para capturar la UI de Flow con REA). Playwright **no puede abrir un perfil persistente que ya
     está en uso**: `flow.py` revienta al arrancar el contexto.
  2. Al matar un worker anterior quedó `flow_studio_worker.lock`, y el lock solo caducaba por
     antigüedad (30 min): todo worker nuevo salía con «otro worker en marcha» sin tocar la cola.
- **Solución:**
  - Cerrar los Chrome que usen `flowbot-profile` antes de generar:
    `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -match 'flowbot-profile' } | % { Stop-Process -Id $_.ProcessId -Force }`.
  - El worker guarda su PID en el lock y comprueba con `OpenProcess`/`GetExitCodeProcess` si sigue
    vivo: un lock huérfano se libera al instante.
  - El worker resume el error real (`^AlgoError:`) en vez de las últimas líneas del traceback.
- **Regla:** no dejar Chrome abierto con el perfil de Flow mientras se genera; y todo lock propio
  debe llevar PID, no solo marca de tiempo.

---

### [2026-10-21] Mover los PCs de habitación: Windows pone la red en Pública y deja de compartir

- **Síntoma:** dos PCs en la misma red doméstica (`PRINCIPAL` 192.168.18.205 y `ANTONIO`
  192.168.18.10). Después de cambiarlos de habitación, `ANTONIO` no ve a `PRINCIPAL` en «Red» y al
  abrir `\\ANTONIO` desde `PRINCIPAL` sale «Windows no puede obtener acceso» / «acceso denegado».
  Internet funcionaba en ambos y los dos se respondían a `ping` (misma subred).
- **Causa:** al mover los equipos cambió la puerta de enlace (antes un TP-Link, ahora el router
  Huawei `EG8147X6` de fibra) y Windows creó un perfil de red nuevo, **«Red 3»**, que clasifica como
  **Pública** (19/10 a las 12:49, 14:33, 14:40 y 15:09; antes era «Red», Privada, hasta el 16/10).
  En Pública Windows apaga descubrimiento y compartición y deja **parado `FDResPub`** (publicación
  de recursos), así que el otro PC no ve a este. Además Windows 11 actual exige **firma SMB** por
  defecto, y la firma es incompatible con el **acceso de invitado** que usa esta red (cuenta
  Invitado activa y carpetas compartidas a «Todos»): de ahí el «acceso denegado» al abrir el otro
  equipo.
- **Solución (PowerShell elevado, en cada PC):**
  `Set-NetConnectionProfile -InterfaceAlias Ethernet -NetworkCategory Private`;
  `Set-Service FDResPub -StartupType Automatic; Start-Service FDResPub; Start-Service upnphost`;
  habilitar las reglas del perfil **Privado** de «Detección de redes» (20) y «Compartir archivos e
  impresoras» (17) con `Enable-NetFirewallRule`;
  `Set-SmbClientConfiguration -EnableInsecureGuestLogons $true -Force`;
  `Set-SmbClientConfiguration -RequireSecuritySignature $false -Force`;
  `Set-SmbServerConfiguration -RequireSecuritySignature $false -Force`.
  En el segundo PC se dejó `D:\arreglo-red\arreglar-antonio.bat` (autoeleva el mismo arreglo).
- **Verificación:** `Get-NetConnectionProfile` → «Red 3 / Private»; `Get-Service FDResPub` →
  Running; `dir \\ANTONIO\Users` lista sin contraseña y `dir \\192.168.18.205\D` responde como
  invitado. En `ANTONIO` solo `Users` está abierto a invitado; C/D/E/F piden usuario y contraseña.
- **Commit:** el de esta entrada en `tools/memoria/` (2026-10-21).

### [2026-10-21] Pegar el bloque de contraseñas con vallas de Markdown rompe el `.htaccess`

- **Síntoma:** `/auth/validar.php` devolvía `configurado:false` aunque el `.htaccess` «ya estaba».
  La captura del editor mostraba las directivas `SetEnv` pegadas todas en una misma línea (con el
  valor de acceso incluido), con backticks (` ``` `) y repetido dos veces.
- **Causa:** al copiar el bloque de código del chat se pegaron las **vallas de Markdown** y se
  perdieron los saltos de línea. Apache no encuentra ninguna directiva `SetEnv` válida; peor aún,
  una línea que empiece por `apache …` puede tumbar el sitio entero (HTTP 500).
- **Solución:** borrar esas líneas y escribir **a mano** las dos directivas, una por línea, sin
  backticks ni prefijos: `SetEnv PW_EDIT "0"` y `SetEnv PW_ACCESS "…"`. Guardar y **recargar el
  archivo** para comprobar que quedaron separadas.
- **Verificación:** `GET https://atnojs.es/auth/validar.php` → `"configurado":{"edicion":true,"acceso":true}`
  y el sitio en HTTP 200.

### [2026-10-21] `git commit -- <carpeta>` falla si la carpeta es nueva y no está en el índice

- **Síntoma:** `git commit -m "…" -- auth apps webs …` abortó con
  `error: pathspec 'auth' did not match any file(s) known to git`, y el commit no se hizo.
- **Causa:** el modo pathspec de `git commit` solo resuelve rutas **conocidas** por git; `auth/`
  era una carpeta nueva sin trackear. Además el índice es compartido entre sesiones, así que no
  conviene un `git add -A` genérico.
- **Solución:** `git add -A -- auth` (solo la ruta nueva) y después
  `git commit -m "…" -- auth apps webs Paginas validar_password.php guardar_cambios.php`; se
  comprueba con `git show --name-only --pretty=format: HEAD`.
- **Verificación:** el commit lista exactamente los 118 ficheros del encargo y
  `git status` sigue sin incluir `skills/SKILL_VIDEOVAULT_VIDEOS.md` (modificado por otra sesión).

### [2026-10-21] `git commit` con el índice compartido se llevó 3 renames de otra sesión

- **Síntoma:** al commitear **solo** `apps/trickvault/index.html` (con `git add` de esa ruta), el
  commit `d856caa` incluyó además tres renames `{apps => tools}/brisa/...` que otra sesión tenía
  **staged** en el mismo repositorio.
- **Causa:** el índice (`.git/index`) es del repositorio, no del proceso. `git add <mi ruta>` no
  aísla lo que otro ya había escenificado: un `git commit -m "..."` sin pathspec commitea **todo**
  lo que está en el índice.
- **Solución:** commitear por **pathspec en el propio commit**:
  `git commit apps/trickvault/index.html -m "..."` (equivale a add+commit solo de esas rutas e
  ignora el resto del índice). Con dos sesiones en el mismo árbol, revisar antes
  `git diff --cached --name-only` si el encargo es pequeño.
- **Verificación:** `git show --name-only --pretty=format: HEAD` debe listar únicamente los
  ficheros del encargo.

### [2026-10-21] Borrar una carpeta a mano en el servidor NO la elimina: el despliegue la repone

- **Síntoma:** Antonio borró `apps/agenda` en el servidor; la ruta seguía sirviendo la app **vieja**
  (title antiguo, `auth.php` con `"version":"1.0.0"`, `api/health` 404) y la versión nueva tardó
  >10 min en aparecer. La `Last-Modified` del `index.html` era posterior al push.
- **Causa:** el webhook iba atrasado y desplegó un commit **anterior** (que aún tenía la agenda
  vieja). Cualquier despliegue posterior restaura las carpetas versionadas, así que borrar a mano
  no sirve de nada. Lo único que sustituye una carpeta es **cambiarla en Git**. Además la cola de
  despliegue de Hostinger aplica los commits **de uno en uno y en orden**: tras un push puede
  seguir sirviendo el árbol de un commit anterior durante 10-30 min (en esta sesión se vio una
  app mezclada: `src/` nuevo con `index.html`/`auth.php` viejos). El estado final se reconoce por
  `auth.php` → `"version":"2.0.0"` y `index.html` citando el asset nuevo.
- **Solución:** no borrar en hPanel; hacer commit+push del cambio y esperar (o reempujar). Para
  comprobar qué versión sirve el origen, `GET /apps/agenda/auth.php` devuelve `"version":"2.0.0"` y
  `GET /apps/agenda/api/health` existe solo en la nueva.
- **Verificación:** `curl`/Node contra `auth.php` y `api/health`; el `index.html` debe citar el
  asset con hash nuevo. Si el usuario sigue viendo la versión vieja con el origen ya correcto, es
  caché de su navegador/CDN: `Ctrl+F5`.

### [2026-10-21] En DSH, `npm install` y `vite build` fallan con `spawn EPERM`

- **Síntoma:** el `preinstall` de una dependencia y `vite build` morían con `spawn EPERM`; en
  cambio, Node sí podía hacer HTTPS (fallaba solo `curl.exe` con `schannel`).
- **Causa:** el sandbox `workspace-write` bloquea lanzar procesos hijos/lifecycle scripts. Basta
  con `danger-full-access` para compilar; instalar sin scripts también evita el `preinstall`.
- **Solución:** `npm install --ignore-scripts --cache <ruta-dentro-del-workspace>` (el cache por
  defecto en `%LOCALAPPDATA%` también da EPERM) y compilar/verificar con permiso ampliado.
- **Verificación:** `npm run build` genera `dist/` y `node scripts/publish.js` copia `index.html` y
  `assets/` a la raíz de la app.

### [2026-10-21] `Set-Content -Encoding UTF8` de PowerShell 5.1 escribe BOM y rompe PHP

- **Síntoma:** al router local de pruebas (`php -S`) le precedía un BOM: `Warning: Cannot modify
  header information… output started at router-local.php:1` y el navegador no cargaba el JS
  (servía `text/html` donde esperaba un módulo).
- **Causa:** PowerShell 5.1 añade BOM con `-Encoding UTF8`; cualquier byte antes de `<?php` se
  emite como salida.
- **Solución:** crear los PHP con el editor del agente (UTF-8 sin BOM) o
  `[IO.File]::WriteAllText(ruta, texto, New-Object Text.UTF8Encoding($false))`.
- **Verificación:** `node -e` o un editor que muestre que los primeros bytes son `<?php`.

### [2026-10-19] Un `<dialog>` cerrado con `display:flex` propio provoca CLS 0,481

- **Síntoma:** Lighthouse de la agenda daba Performance 78 y CLS 0,481; el resto de categorías 100.
- **Causa:** el CSS propio `.confirm-dialog { display:flex }` gana al `dialog:not([open]) { display:none }`
  del navegador. El diálogo cerrado seguía ocupando 147 px al final del `body` y provocaba un layout
  shift al cargar; la auditoría `layout-shifts` lo señalaba como nodo `BODY > DIALOG`.
- **Solución:** `dialog:not([open]) { display: none !important; }` + fuente local con
  `font-display: optional` y `preload`. Resultado: CLS 0 y 100/100/100/100.
- **Cómo comprobarlo:** `[...document.querySelectorAll('dialog')].map(d => getComputedStyle(d).display)`.

### [2026-10-19] El despliegue de Hostinger tardó 13 min y lo destrabó un segundo push

- **Síntoma:** `apps/agenda` seguía 404 trece minutos después del push; los webhooks de GitHub a
  `webhooks.hostinger.com` constaban OK. `apps/brisa` (push posterior) también 404.
- **Causa:** despliegue atascado, como el caso documentado del 2026-10-16; no era CDN ni error de la
  app (la comprobación se hacía contra `index.html`, una ruta nunca pedida antes).
- **Solución:** segundo push (`a3d577a`, 18:54) → 200 a las 18:56 (~2 min). No dar un 404 por
  definitivo antes de ~20 min; si se acerca, reempujar (la receta del commit vacío ya está en
  `recetas.md`).
- **Detalle:** mientras el despliegue está pendiente, la CDN no cachea el 404 de una ruta nueva de
  forma permanente; en cuanto el origen publica, `index.html` pasa a 200.

### [2026-10-17] El explorador de carpetas "pequeño": era el diálogo antiguo

- **Síntoma:** Antonio: «el explorador que se abre es muy pequeño, lo quiero mucho más grande».
- **Causa:** `System.Windows.Forms.FolderBrowserDialog` en PowerShell 5.1 (.NET Framework) es el
  diálogo **antiguo**, de tamaño fijo: **334x383 px**. No se puede agrandar de forma decente.
- **Solución:** usar el `IFileOpenDialog` **moderno** de Windows (Vista+) con `FOS_PICKFOLDERS`, por
  interop COM compilado con `Add-Type` en `tools/descargador/elegir-carpeta.ps1`. Medido:
  **960x540**, con barra de ruta, redimensionable y centrado en pantalla.
- **Detalles que hubo que resolver:** hay que pasar el HANDLE de una ventana propietaria invisible
  (si no, sale detrás o en la esquina); y la ruta elegida hay que escribirla en **UTF-8**
  (`[Console]::OutputEncoding`), o al worker le llega `D:\V¡deos`.
- **Trampa de medición:** leer la salida de PowerShell con `Get-Content` (ANSI) hace parecer que las
  tildes están corruptas cuando no lo están. Leer siempre con `[System.IO.File]::ReadAllText(UTF8)`.

### [2026-10-17] `continue` tras abrir el explorador: se comía el trabajo

- **Síntoma:** un trabajo real (HA-ASH) se quedó en `running` sin título y sin avanzar.
- **Causa:** el sondeo (cada 5 s) puede devolver **a la vez** un trabajo y la petición de abrir el
  explorador. El código abría el diálogo y hacía `continue`, **descartando el trabajo**; como el
  servidor ya lo había marcado `running` al entregarlo, quedaba muerto para siempre.
- **Solución:** abrir el diálogo **sin** `continue` y seguir con el trabajo. Además se añadió
  `cerrarTrabajosColgados()` en la API: los trabajos con más de 15 min en `running` sin progreso se
  cierran con un mensaje claro (worker reiniciado, PC apagado…).
- **Lección:** al matar un worker a mitad de descarga, el trabajo queda `running`; ahora se cierra
  solo, pero conviene no reiniciar el worker con trabajos en curso.

### [2026-10-17] El banco de medidas daba 404 y medía una app muerta

- **Síntoma:** el harness devolvía `.wrap` con ancho 0 y "entra: false" en todas las variantes.
- **Causa:** el `index.html` del banco apuntaba a los assets **con fecha** (`app.20261017g.*`) que
  no se habían copiado → 404 de CSS y JS → la app nunca arrancaba.
- **Solución:** copiar también esos ficheros al banco o reescribir las referencias a `app.css` y
  `app.js` en la copia.
- **Pista:** el navegador lo dice en la consola (`Failed to load resource: 404`). Mirar siempre la
  consola del escenario, no solo la captura.

### [2026-10-17] Medir con iframes y `--virtual-time-budget`: los temporizadores engañan

- **Síntoma:** el harness de iframes se quedaba "midiendo" o medía antes de que la app entrara
  (`#app-main` seguía oculto por el login asíncrono).
- **Causa:** con tiempo virtual los `setTimeout` se disparan todos de golpe antes de que lleguen los
  `fetch`; los bucles de espera se agotan al instante. Y `--dump-dom` vuelca al cargar, no cuando
  termina el trabajo asíncrono.
- **Solución:** esperar al evento `load` del iframe y, para cambios de DOM posteriores, usar un
  `MutationObserver` (reacciona a cambios reales, no a temporizadores). Una medición por ejecución
  de Chrome con `?w=<ancho>` es lo que funciona de forma fiable.
### [2026-10-17] Cuatro workers a la vez (mi forma de reiniciar los multiplicaba)

- **Síntoma:** un trabajo acabó dentro de una carpeta `j_xxx` cuando el código nuevo ya no las
  crea. El log del worker que lo atendió era el de una instancia vieja.
- **Causa:** cada "reinicio" lanzaba `cmd /c start /min iniciar-worker.bat`. El `.bat` corre un
  bucle (`/K`) que relanza node cuando termina; al matar solo el node, el bucle lo volvía a
  arrancar, y además cada `start` añadía un bucle nuevo. Resultado: **4 workers** (uno de la noche
  anterior) compitiendo por la misma cola.
- **Solución:** matar **node Y los `cmd` padres** del bucle, y arrancar **una** sola instancia.
  Comprobar con:
  `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? CommandLine -like '*worker.mjs*'`
  (debe haber exactamente 1).
- **Regla:** para reiniciar el worker, matar el árbol completo (node + cmd del .bat) y volver a
  lanzarlo UNA vez. El acceso de Inicio lanza uno solo al iniciar sesión.

### [2026-10-17] Filtrar procesos por `CommandLine` mata tu propio script

- **Síntoma:** un comando murió a mitad con `[exit code: 4294967295]` justo después de "matando PID X".
- **Causa:** filtraba `powershell.exe` por `CommandLine -like '*FolderBrowserDialog*'`… y **mi propio
  script contenía ese texto en su línea de comandos**. Se mató a sí mismo.
- **Solución:** excluir siempre el proceso actual: `Where-Object { $_.ProcessId -ne $PID }`.
- **Extra:** en PowerShell `$pid` es una **variable reservada** (PID del proceso actual); no se
  puede asignar. Usar `$procId`.

### [2026-10-17] Borrar las carpetas `j_*` de descargas se llevó por delante ficheros

- **Qué pasó:** para limpiar el desorden que vio Antonio (carpeta por descarga con log y
  `.info.json`), borré las 17 carpetas `j_*` de su carpeta de descargas. **Dentro estaban los
  ficheros descargados**: los que se habían quedado solo en el PC se perdieron (uno: un mp3 de
  Chayanne, que volví a descargar). Los demás estaban subidos a la web y no se perdió nada.
- **Regla:** antes de borrar una carpeta de descargas, **listar y mirar el contenido**, y distinguir
  restos (log, `.info.json`) de originales (`.mp3`, `.mp4`). Y si hay que borrar, comprobar
  primero qué fichas de la cola/historial apuntan ahí.
- **Arreglo de fondo:** ahora el fichero se mueve a la carpeta elegida y la carpeta de trabajo
  (oculta, `.descargas-tmp`) se borra sola al terminar, así que no hay nada que limpiar a mano.

### [2026-10-17] `item_done` con `item_id`: el bloque de actualización iba ANTES de ensamblar

- **Síntoma:** "traer a la web" subía los trozos pero `item_done` devolvía **500 con el cuerpo
  vacío**; el elemento quedaba a medias (`local=False, bytes=0`).
- **Causa:** el bloque que actualiza la ficha existente lo inserté antes de `$itemId = ...`, es
  decir **antes** de ensamblar el fichero: `$written` y `$relative` valían `null` → TypeError en
  `marcarHistorialEnWeb(int $bytes)`.
- **Solución:** mover el bloque detrás del ensamblado y la limpieza de trozos, justo antes de crear
  la ficha. **Comprobar el orden con los índices**: `$written = 0` < bloque < `$item = [`.
### [2026-10-17] El móvil se veía fatal: `align-items: flex-start` sobre un flex que pasa a columna

- **Síntoma:** en el móvil, botones enormes que se salían de la pantalla y scroll horizontal.
  Antonio: «en el móvil se ve fatal».
- **Causa:** al pasar `.main-layout` a `flex-direction: column` en el media query de 768 px, la
  regla base seguía aportando `align-items: flex-start`. En columna, eso significa que los hijos
  **no se estiran al ancho disponible**: adoptan su ancho de contenido MÁXIMO. Un título largo
  llevaba la columna a **795 px dentro de una pantalla de 390** → el contenedor entero desbordaba
  y todo lo de dentro (textarea, botones) se dimensionaba contra esos 795 px.
- **Medido, no supuesto:** 417 px de desborde a 390 px; `textarea#url` a 195 % del ancho de la
  pantalla; `button#add-btn` a 195 %; `a.file-chip` a 187 %.
- **Solución:** `align-items: stretch` + `min-width: 0` en la columna. Resultado: **0 px de
  desborde en 12 anchos** (320 a 1920).
- **Cómo comprobarlo:** banco de medidas que carga la app en un iframe del ancho pedido y saca por
  el DOM los elementos que se salen (`getBoundingClientRect().right > innerWidth`) y los controles
  desproporcionados; se lee con `chrome --headless --dump-dom`. Leer el CSS no lo habría visto.

### [2026-10-17] La CDN de Hostinger NO refresca los estáticos: `?v=` no sirve, hay que RENOMBRAR

Ampliación con datos de la entrada del 2026-10-16:

- **Prueba que lo cierra:** tras desplegar un cambio, `app.js?v=4` seguía sirviendo el fichero
  cacheado por RUTA del despliegue anterior (traía una parte del código nuevo y no la otra). La
  query se ignora al indexar: **subir el `?v=` no rompe nada**.
- **Síntoma que ve el usuario:** «la elección de carpetas no funciona». El HTML ya traía el panel
  (la CDN sí refrescó el HTML al cabo de un rato), pero el JS cacheado no tenía la lógica: el panel
  aparecía y no hacía nada. **Parece un botón roto y es una caché.**
- **Solución:** ruta nueva de verdad (`app.20261017b.css`, `...c`, `...d`, `...e`…). Los ficheros
  anteriores se quedan mientras haya HTML cacheado que los pida.
- **Comprobar:** `curl -o NUL -w "%{http_code}"` al fichero nuevo (404 = no desplegado) y buscar la
  referencia en el HTML servido con un parámetro aleatorio... que tampoco rompe su caché: sirve
  para ver qué HTML hay, no para forzar el nuevo.
- **Efecto secundario a limpiar:** se acumulan copias (`app.css`, `app.20261017.css`,
  `...b`, `...c`, `...d`, `...e`). Cuando expire la caché (7 días), dejar solo las vigentes.

### [2026-10-17] El despliegue de Hostinger se congeló 10 minutos: commit vacío y a correr

- **Síntoma:** dos ficheros nuevos daban **404** y el HTML servido seguía siendo el anterior 10
  minutos después del push (otros despliegues de la misma noche tardaron 80-120 s).
- **Solución:** la receta que ya estaba en `recetas.md` y `errores.md`: `git commit --allow-empty` +
  push para re-disparar el webhook. A los 120 s estaba todo servido.
- **Aviso:** mientras el despliegue está congelado, **no** sirve reintentar con `?t=<guid>`: la CDN
  ignora la query y devuelve su copia, así que la comprobación miente.

### [2026-10-17] «¿Estoy en casa?» no se puede decidir por IP: CGNAT

- **Síntoma:** trabajos lanzados desde el propio PC se marcaban como `origen=fuera` (y por tanto se
  subían a la web cuando no hacía falta).
- **Causa:** la IP pública de esta línea **cambia entre peticiones** (visto: `45.14.x.x` y
  `194.116.x.x` en momentos distintos, y dos direcciones distintas del mismo rango con segundos de
  diferencia). Es CGNAT del operador. Comparar la IP del navegador con la del último latido del
  worker no puede ser fiable. Además, el agente (esta herramienta) puede salir por otra ruta, así
  que tampoco sirve para probarlo desde aquí.
- **Solución (dos capas):**
  1. **Sonda directa al worker**: escucha en `127.0.0.1:8125` y la página le pregunta si está en el
     mismo PC. Es determinista… salvo que **Chrome 155 exige permiso** para que una página pública
     hable con 127.0.0.1 (Local Network Access); sin permiso, la sonda falla en silencio.
  2. **Conmutador a un toque** en la barra de estado: «Estás en el PC / Desde fuera», guardado en
     `localStorage` de ESE dispositivo. Con CGNAT es lo único que no engaña.
- **Decisión por defecto:** si no hay ajuste manual y las dos señales automáticas fallan, se asume
  **fuera** (subir). Es preferible a que una descarga pedida desde el móvil se quede en el PC sin
  forma de bajarla.
- **Cómo comprobarlo:** `curl http://127.0.0.1:8125/pc` → `{"pc":true,...}` con el worker corriendo;
  y el `title` del aviso lleva `worker=… cliente=… coinciden=… sonda=… manual=…`.

### [2026-10-17] `mb_strlen` sin proteger: fatal en un PHP sin mbstring

- **Síntoma:** `POST api.php` devolvía **500 con el cuerpo vacío** (`Uncaught Error: Call to
  undefined function mb_strlen()`), y en la web se veía como una respuesta vacía.
- **Causa:** `mbstring` es una extensión **opcional**; el PHP de pruebas de este equipo no la tiene.
  En producción sí está (las subidas funcionaban), pero depender de ella es una bomba de relojería
  en hosting compartido.
- **Solución:** `recortarUtf8()` que usa `mb_substr` si existe y, si no, corta por bytes y quita el
  carácter UTF-8 partido. Y `function_exists('mb_strlen')` para medir.
- **Cómo comprobarlo:** `php -m | Select-String mbstring`. Si no aparece, la app tiene que seguir
  funcionando igual.

### [2026-10-17] El error de PowerShell que YA estaba documentado y he vuelto a cometer

- **Síntoma:** todos los acentos del `index.html` convertidos en `reproducciÃ³n`, `Vídeo` → `VÃ­deo`.
- **Causa:** `(Get-Content -Raw) … | Set-Content -Encoding UTF8` en PowerShell 5.1: lee UTF-8 como
  CP-1252 (si el fichero no lleva BOM) y lo reescribe como UTF-8. Es **exactamente** la entrada
  «yt-dlp … mojibake» de este mismo fichero.
- **Solución:** deshacer es posible: codificar el texto en CP-1252 (recupera los bytes originales) y
  leerlo como UTF-8. Y de ahora en adelante, esos ficheros se tocan con
  `[System.IO.File]::ReadAllText/WriteAllText` con `UTF8Encoding($false)`.
- **Trampa añadida:** `[System.IO.File]` usa el directorio del **proceso**, no el de PowerShell. Con
  `cd` a otra carpeta y una ruta relativa, el fichero se crea donde no toca (pasó: un `api.php` de 0
  bytes en la RAÍZ PÚBLICA del repo, a punto de publicarse).
- **Cómo comprobarlo:** `Select-String -Pattern 'Ã|â€'` sobre el fichero; y comprobar los tres
  primeros bytes (`3C 3F 70` = `<?p`, sin BOM).
### [2026-10-16] El tope de trozo de la API no coincidía con el que manda el worker (HTTP 413)

- **Síntoma:** en producción, una descarga de 55 MB se bajó **entera** y murió al subirla:
  `no se pudo subir el trozo 1/4 …: HTTP 413`.
- **Causa:** dos números que van emparejados y se tocaron por separado. El worker manda trozos de
  `chunk_mb = 16` MB (lo subí al ver que el servidor admite 2 GB por subida) y `api.php` seguía con
  `MAX_CHUNK_BYTES = 12` MB. Todo trozo mayor que el tope se rechaza, así que **la descarga se
  pierde después de haberse bajado completa**: lo caro ya está hecho y se tira.
- **Solución:** `MAX_CHUNK_BYTES = 24 MB` (holgura sobre los 16 del worker) y el error ahora dice el
  peso real, el máximo y qué hay que tocar. Si algún día se cambia `chunk_mb`, hay que cambiar los dos.
- **Cómo comprobarlo:** encolar un audio largo y ver la cola pasar por `subiendo` hasta `done`, y que
  el fichero se descargue con `HTTP 200` y un tamaño coherente. Reproductor: `ffmpeg -i`.

### [2026-10-16] El 403 de YouTube NO era de la app: bloqueo temporal de la IP

- **Síntoma:** un vídeo falla con `ERROR: unable to download video data: HTTP Error 403: Forbidden`
  mientras la extracción (títulos, formatos) funciona sin problema. El usuario sabía que **ese mismo
  vídeo lo había bajado antes con la otra app**.
- **Causa:** nada de la app. La prueba que lo cierra es un **vídeo de control** que había bajado bien
  una hora antes: también devolvía 403, igual que los comandos exactos del `.bat` de siempre y que
  todas las variantes de `player_client` (`tv`, `web_safari`, `web_embedded`, `android_vr`). YouTube
  bloqueaba temporalmente las descargas desde esa conexión, casi seguro por el **volumen de
  peticiones seguidas** de la tarde (pruebas del agente incluidas). Pasó solo: minutos después el
  mismo vídeo se bajó entero.
- **Solución:** ninguna en el código. Antes de tocar nada, **comparar con un vídeo de control** y con
  el comando que el usuario ya usaba: si fallan todos, es el servidor, no la app. Se aprovechó para
  que el worker traduzca los fallos típicos (403, «confirma que no eres un robot», enlace cortado,
  vídeo no disponible, formato inexistente) en vez de mostrar solo el log crudo, y para aceptar un
  `cookies.txt` opcional (`cookies_file` en la config) cuando YouTube pide sesión.
- **Cómo comprobarlo:** `yt-dlp -f 140 <url>` contra un vídeo corto conocido. Si sale 403 en todos
  los clientes, esperar y repetir.
- **Aviso:** `--cookies-from-browser chrome` **no funciona** en este equipo: Chrome 155 usa
  *App-Bound Encryption* y yt-dlp no puede copiar su base de cookies (`Could not copy Chrome cookie
  database`, issue 7271). Hay que exportar un `cookies.txt` a mano.

### [2026-10-16] La CDN de Hostinger NO refresca los estáticos, y `?t=<guid>` no lo rompe

- **Síntoma:** se sube un cambio de `index.html`/`app.css` y 40 minutos después la URL pública sigue
  sirviendo el contenido viejo (`app.css?v=1`), mientras que `api.php` sí está al día
  (`version: 1.0.1` → `1.0.2` se ve enseguida).
- **Causa:** `Server: hcdn` sirve **estáticos cacheados por RUTA**. Añadir un parámetro aleatorio
  (`app.css?t=<guid>`) **no** crea una entrada nueva: la CDN ignora la query al indexar, así que
  devuelve la copia vieja y encima no sirve para comprobar nada. Lo dinámico no se cachea, y de ahí
  la asimetría.
- **Solución:** para los estáticos, **renombrar el fichero con fecha** (`app.css` → `app.20261016.css`)
  y actualizar la referencia; el fichero viejo **no se borra** (hay HTML cacheado que lo pide). Para
  saber si un despliegue llegó, mirar `last-modified` de la respuesta, no el contenido con `?t=`.
- **Cómo comprobarlo:** `curl -I` a la ruta y comparar `last-modified` con la fecha del commit.
  `api.php?action=health` sirve de marcador fiable: lleva `version`, que se sube en cada arreglo.

### [2026-10-16] El Escritorio real es `D:\Escritorio`: en `%USERPROFILE%\Desktop` no se ve nada

- **Síntoma:** se crea un acceso directo en `$env:USERPROFILE\Desktop` y en el Escritorio de
  Antonio **no aparece**.
- **Causa:** la misma redirección que las Descargas (ver la entrada de `D:\Descargas`): su
  **Escritorio es `D:\Escritorio`**. Lo traicionero es que `C:\Users\atnojs\Desktop` **sí
  existe** (con un `Hermes.lnk` viejo dentro), así que `Test-Path` devuelve `True` y la ruta
  parece buena. No lo es.
- **Solución:** no componer la ruta a mano; preguntarla:
  `[Environment]::GetFolderPath('Desktop')` → `D:\Escritorio`.
- **Cómo comprobarlo:** el `.lnk` aparece al listar `D:\Escritorio` y **no** al listar
  `C:\Users\atnojs\Desktop`.

### [2026-10-16] yt-dlp «no me deja bajar de YouTube»: versión vieja **y** falta de motor JS

- **Síntoma:** el descargador de vídeo/audio de Antonio (la ventana «YouTube Downloader», ver
  `entorno.md`) fallaba con YouTube; con otras webs sí iba.
- **Causa:** **dos**, y la segunda no se ve. (1) El `yt-dlp.exe` de `D:\Vídeos\ytdownloader\`
  era del **2026.03.17**, cinco meses viejo. (2) Al actualizarlo salió el aviso de verdad:
  `No supported JavaScript runtime could be found. Only deno is enabled by default` →
  **yt-dlp necesita un runtime JS para YouTube** (resolver los retos `nsig`); sin él faltan
  formatos y la descarga falla. No era la red, ni la web, ni los permisos.
- **Solución:** sustituir el exe por la última release
  (`https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe` → `2026.08.19`) y
  dejar una **config portable** en `D:\Vídeos\ytdownloader\yt-dlp.conf` con
  `--js-runtimes node` + `--remote-components ejs:github`. La lee el propio exe, así que vale
  para el `.bat` **sin tocar el lanzador**. Copia del anterior: `yt-dlp.exe.bak-2026.03.17`.
- **Cómo comprobarlo:** `yt-dlp.exe --verbose --simulate <url>` debe imprimir
  `Portable config "…\yt-dlp.conf"` y `JS runtimes: node-24.14.0` (Node está en
  `C:\Program Files\nodejs\node.exe`) y `JS Challenge Providers: … node …`. Descarga real:
  formato por defecto → `395+251` fusionados por ffmpeg; y `-x --audio-format mp3` → MP3 válido.
  Si algún vídeo sigue fallando por «Sign in to confirm you're not a bot», es cookies, no esto
  (`--cookies-from-browser chrome`).

### [2026-10-16] La capa publicada también manda la CARPETA, y va por id: sacaba 5 tarjetas de «Carteles»

- **Síntoma:** tras regenerar las 10 tarjetas de `xl-carteles` con el zorro, la carpeta
  enseñaba **44** en vez de 49. Faltaban `/banner`, `/crosssection`, `/invitation`,
  `/museumplaque` y `/securitycam`.
- **Causa:** la capa publicada (`catalogo.json`) guarda `category` por **id**, y esos ids
  hoy son otras tarjetas: `ig-dcek-373: { category: 'xl-negocioredes' }` se aplicaba sobre
  `/banner` (de Carteles) y la sacaba de su carpeta. Igual con 376, 540, 570 y 004 (esta
  última apuntaba a una carpeta de otro navegador, `f_mv…`). `applyPublishedCatalogue`
  aplica la capa **encima** del catálogo, así que ganaba la entrada vieja.
- **Solución:** `tools/trickvault/_limpiar_capa_categorias.py`: para cada entrada con
  `category`, compara con la carpeta que el catálogo da hoy a ese id y **quita el campo**
  si no coincide (manda el catálogo). Quitó 9; respetó la única correcta
  (`ig-dcek-561` → `xl-moda`).
- **Regla que se repite:** todo lo que la app guarda **por id** (tarjetas, imágenes de la
  capa, categorías de la capa) envejece mal porque los ids son posicionales. Al tocar
  carpetas o renumerar, revisa `catalogo.json` además del HTML.
- **Cómo comprobarlo:** `tools/trickvault/_banco/_carpetas.html` con el banco: debe dar
  `carteles=49`, `moda=25`, `comida=26` y ninguna categoría huérfana.

### [2026-10-16] El despliegue de Hostinger se congela en silencio y **revierte** al último estado bueno

- **Síntoma:** Antonio borró `apps/temp_extract/` a mano en hPanel y **la carpeta reapareció**. En
  paralelo, `https://atnojs.es/.gitignore` dejó de actualizarse: seguía con el contenido del commit
  `153cc63` aunque ya iba por `980d832`.
- **Causa:** el despliegue se quedó **atascado** en el commit de ~17:32 (16:54:30 GMT de
  `Last-Modified`, clavado durante más de 20 minutos) y, al fallar, **restauró el último estado
  bueno** — que todavía contenía `apps/temp_extract/`. Por eso volvió: no fue un despiste de
  Antonio, fue una reversión. Su borrado del `.bak` sí cuajó, porque ese fichero **no existe** en
  ninguna copia del repo y por tanto no hay nada que restaurar.
- **Diagnóstico (el que sirve):** comparar el **contenido** de un fichero versionado y público
  (`.gitignore` es ideal: cambia a menudo y se sirve en la raíz) contra `git show <commit>:<fichero>`
  para cada commit candidato. El que coincide **exactamente** dice en qué commit está el servidor.
  Si el `Last-Modified` no se mueve en varios minutos, está congelado, no lento.
- **Solución:** **commit vacío + push** (`git commit --allow-empty`) para re-disparar el webhook.
  Funcionó: en ~2 minutos el `.gitignore` del servidor pasó a ser idéntico al de HEAD.
- **Importante:** al revertir, el servidor devuelve ficheros que ya no están en el repo y **pisa
  cambios recientes**. Antes de dar por bueno un arreglo «en producción», comprobar que el
  servidor está de verdad en HEAD — no basta con que el push haya salido.
- **Cómo comprobarlo:** `git show HEAD:.gitignore` == lo que sirve `https://atnojs.es/.gitignore`.

### [2026-10-16] Quitar un fichero del repositorio **NO** lo despublica de Hostinger

- **Síntoma:** saqué `apps/temp_extract/` del repo (un `git mv` a `tools/`), esperé ~11 minutos y
  `https://atnojs.es/apps/temp_extract/` seguía devolviendo **200**, con el `src/App.tsx` y el
  `firebase-applet-config.json` (clave incluida) todavía legibles. Igual pasaba con
  `apps/generar_imagenes/1/app.js.bak`: **200 y no está en git**.
- **Causa:** el despliegue de Hostinger **reescribe** los ficheros del repo, pero **no borra** los
  que han dejado de estar en él. Comprobado comparando `Last-Modified` de dos ficheros tras el
  mismo despliegue:
  - `apps/trickvault/index.html` → `17:41:16` (el despliegue del commit de las 17:39 sí corrió:
    reescribe también ficheros que no cambiaron en ese commit).
  - `apps/temp_extract/index.html` → se quedó en `17:35:54` y sigue sirviéndose.
- **Consecuencia (importante para seguridad):** un fichero con una clave que se saca del repo
  **sigue publicado** en la web. Y como el historial de git conserva el contenido de todos modos,
  **sacar un fichero de git no arregla nada por sí solo: hay que rotar la clave.**
- **Solución:** borrar el fichero o la carpeta **a mano** en el servidor (hPanel → Administrador de
  archivos, o FTP). No basta con `git rm` ni con `git mv`.
- **Cómo comprobarlo:** `Last-Modified` con `Invoke-WebRequest` sobre un fichero que SÍ cambió en
  el último commit; si su fecha es posterior a la del fichero retirado y este sigue dando 200, el
  despliegue corrió y no borró.

### [2026-10-16] `if (git check-ignore -q f)` en PowerShell: comprobación falsa

- **Síntoma:** el `.gitignore` parecía no aplicar a `tools/trickvault/_xl-carteles_jobs.json` y me
  puse a «arreglar» algo que ya estaba bien.
- **Causa:** en PowerShell, `if (<comando nativo>)` evalúa la **salida** del comando, **no** su
  código de salida. `git check-ignore -q` no imprime nada, así que el `if` daba `$false` siempre
  y todo se reportaba como «VISIBLE».
- **Solución:** mirar `$LASTEXITCODE`:
  `git check-ignore -q --no-index $f; if ($LASTEXITCODE -eq 0) { 'ignorado' }`. Para depurar de
  verdad, `git check-ignore -v`, que dice **qué patrón y en qué línea** decide.
- **Cómo comprobarlo:** `git check-ignore -v --no-index <ruta>` imprime el patrón ganador; si
  imprime algo, el fichero está ignorado.

### [2026-10-16] Una negación `!` en `.gitignore` re-incluye **todos** los tipos, no solo el que quieres

- **Síntoma:** tras añadir `!tools/trickvault/_xl-*` para rescatar las specs `.json`, volvieron a
  `git status` 20 PNG de contacto, un `.txt` y dos `*_backup.py` que estaban ignorados.
- **Causa:** en `.gitignore` **gana el último patrón que coincide**, y una negación no distingue
  extensión: `!_xl-*` re-incluía `_xl-carteles_contact.png` (pisando el `*.png` global) y
  `!_reels_*` re-incluía `_reels_verificacion.txt`.
- **Solución:** negar **con extensión** (`!tools/trickvault/_xl-*.json`, `!_reels_*.py`) y dejar
  las exclusiones finales **después** de las negaciones
  (`tools/trickvault/_*_jobs.json`, `tools/trickvault/*_backup*`).
- **Cómo comprobarlo:** `git status --porcelain` debe quedarse en la única entrada esperada, y
  `git check-ignore -v` sobre un PNG de contacto debe seguir devolviendo un patrón.

### [2026-10-16] «La carpeta de descargas» no es `%USERPROFILE%\Downloads`, y el sandbox no deja escribir en `D:\`

- **Síntoma:** `Get-ChildItem "$env:USERPROFILE\Downloads"` no devuelve nada y termina con
  *exit code 1*. Al crear la carpeta del mes, `New-Item` falla con
  `Acceso denegado a la ruta de acceso '2026-09_Septiembre'`.
- **Causa:** son **dos** cosas. (1) En este equipo las descargas están redirigidas a
  **`D:\Descargas`** y `%USERPROFILE%\Downloads` no existe. (2) El sandbox DSH está en modo
  `workspace-write` y `D:\` cae **fuera** de `E:\ANTIGRAVITY`, así que toda escritura allí se
  deniega; no es un problema de permisos NTFS ni un fichero bloqueado.
- **Solución:** averiguar la ruta real en vez de suponerla
  (`(New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path`) y
  reintentar **esa misma operación** con `sandbox_permissions: danger-full-access`, indicando
  en la justificación qué se va a mover y cuánto.
- **Cómo comprobarlo:** `Test-Path -LiteralPath 'D:\Descargas'` → `True`. Tras mover, el
  recuento y el tamaño del destino cuadran con el lote calculado **antes** de mover
  (el 2026-10-16: `705 objetos, 17.044,09 MB`, 0 fallos).

### [2026-10-16] Mover una tarjeta de carpeta en el catálogo NO la mueve si el navegador ya la tenía

- **Síntoma:** se partió «Comida y moda» en «Comida» + «Moda» (25 códigos movidos en
  `CODE_FOLDER`) y en un navegador nuevo salían 24/27 en vez de 25/26; en un navegador con
  datos guardados, `moda=0`.
- **Causa:** dos capas pisaban el catálogo. (1) `normalizeTrickCategory` **respeta la carpeta
  guardada** si sigue existiendo (`if (cat && folderIds.includes(cat)) return item;`), que es
  lo correcto para no pisar al usuario, pero deja la tarjeta en la carpeta vieja para siempre.
  (2) La **capa publicada** (`catalogo.json`) llevaba `ig-dcek-561: { category: 'xl-comidamoda' }`
  y `applyPublishedCatalogue` la aplica **encima**, así que incluso en un navegador limpio
  devolvía esa tarjeta a la carpeta vieja.
- **Solución:** apuntar los códigos movidos en **`CATEGORY_MOVES`** (la tabla que ya existía
  para `/patternfill`): se mueven una vez y solo una. Y corregir la `category` de la entrada
  de la capa publicada.
- **Cómo comprobarlo:** `tools/trickvault/_banco/_migracion.html` con el banco: simula el
  navegador viejo (lista de carpetas sin la nueva, nombre viejo, esquema 5 y las tarjetas en
  la carpeta vieja) y tras recargar debe dar 25/26, 23 carpetas y los nombres nuevos.

### [2026-10-16] Al verificar «en producción» hay que mirar que la página pida la URL de producción

- **Síntoma:** tres pruebas etiquetadas como «producción» daban resultados distintos de las
  locales y me llevaron a buscar un fallo inexistente.
- **Causa:** esas páginas del banco llevaban `/app/index.html` **fijo** y ignoraban el parámetro
  `?base=/prod` (solo lo soportaban algunas). Estaban probando **local** con la etiqueta de
  producción.
- **Solución:** todas las páginas del banco leen `BASE` de la query. Se comprobó que el fallo
  real era otro: el commit aún no estaba desplegado (Hostinger tarda entre 1 y 20 minutos; si
  pasan más de 20, un commit vacío reempuja el webhook).
- **Cómo comprobarlo:** comparar el tamaño en bytes del `index.html` servido con
  `git cat-file -s HEAD:apps/trickvault/index.html` antes de sacar conclusiones.

### [2026-10-15] «Hay tarjetas duplicadas»: no estaban en el catálogo, eran **fantasmas del navegador**

- **Síntoma:** Antonio ve varias tarjetas repetidas en «Comandos de texto». En el catálogo
  (el fichero) no hay ni un duplicado.
- **Causa:** el bloque de texto se ha **renumerado** al crecer el catálogo (`ig-dcek-NNN`
  pasa a `NNN+1`, y antes hubo saltos mayores). `mergeSeedCards` solo comparaba **el id**,
  así que la tarjeta vieja guardada en el navegador **se quedaba** y además entraba la nueva
  con el mismo código: dos tarjetas idénticas. Medido con las funciones reales de la app
  sobre 126 revisiones de git y 4 respaldos: `/story` llegaba a salir **4 veces**
  (ids 593+592+464+363); lo mismo `/brainstorm`, `/ultimate`, `/detailed`, `/pricing`.
  Peor aún: el fantasma que ocupa un id vivo **impide entrar** a la tarjeta legítima de ese id.
- **Solución:** en `mergeSeedCards`, descartar las tarjetas de catálogo cuyo id pertenece hoy
  a **otro** comando, respetando tarjetas personales, ediciones del usuario y
  `RESTORED_VARIANTS`. Se arregla solo en la siguiente recarga.
- **Lo que NO hay que hacer:** `flatMap` + `REMOVED_IMAGE_IDS` (el patrón de las tarjetas
  retiradas). Los ids fantasma son **hoy** ids vivos de otras tarjetas: apagaría entre 39 y
  120 tarjetas buenas (medido).
- **Cómo comprobarlo:** `tools/trickvault/_banco/_fantasmas.html` con el banco
  (`_run_banco.cmd`): fabrica 6 fantasmas en un navegador real y, tras recargar, deben quedar
  0 fantasmas y 0 códigos repetidos.

### [2026-10-15] El almacén de imágenes pisaba al catálogo y sus ficheros iban **desplazados**

- **Síntoma:** 235 tarjetas enseñaban la imagen de **otra** tarjeta (un perro en `/cityscape`,
  un cómic en `/nightcity`, un detective en `/polaroid`, un frasco de perfume en `/minifig`).
- **Causa:** dos problemas sumados. (1) `uploads/visual-ig-dcek-N.jpg` guarda la imagen de la
  tarjeta **N+1** (numeración vieja) y el almacén ganaba al repositorio. (2) La **capa
  publicada** (`catalogo.json`, publicada el 8-oct) va **por id** y también estaba desplazada:
  renombraba 26 tarjetas con el código de la vecina.
- **Solución:** la precedencia es determinista y manda el **repositorio**: tu imagen publicada
  > imagen propia (`ownImage`) > `data:` > `assets/<carpeta>/<codigo>.jpg` > almacén.
  `catalogo.json` se reencajó **por código** (que no cambia nunca) y se le quitaron las
  imágenes del almacén.
- **Cómo comprobarlo:** `tools/trickvault/_banco_generar.py` + `_run_banco.cmd` (navegador
  nuevo y con 1223 tarjetas ya guardadas y ensuciadas a propósito).

### [2026-10-15] Imágenes con texto en **inglés** pese a pedirlo en el prompt

- **Síntoma:** Antonio: «hay varias imágenes con texto en inglés, asegúrate de que todo el
  texto sea en español». La coletilla del prompt ya decía «with no English words».
- **Causa:** el modelo escribe rótulos en inglés por inercia (sobre todo en infografías y
  anuncios: «WORLD WAR II KEY TURNING POINTS», «MADE FRESH», «CHEAT SHEET»). La instrucción
  sola no basta y no había forma de **detectarlo**: a ojo son 1100 imágenes.
- **Solución:** OCR nativo de Windows (`tools/trickvault/_ocr.ps1`) pasado por las **1103**
  imágenes + detector por proporción de palabras función inglesas
  (`tools/trickvault/_detectar_ingles.py`). Salieron 10 de verdad; regeneradas y OCR de nuevo:
  0. La coletilla de los 1104 prompts se refuerza a «…with no English words: every sign,
  label, headline and button must be in Spanish, never in English».
- **Cómo comprobarlo:** `python tools\trickvault\_ocr_todas.py` y luego
  `python tools\trickvault\_detectar_ingles.py` (debe salir ~0).

## Errores de criterio (los que más caro salen)

---

### [2026-10-15] `git commit -am` arrastró trabajo ajeno a un commit ya publicado

- **Síntoma:** quise anotar **una línea** en `tools/memoria/bitacora.md` y el commit
  resultante (`119901a`) salió con **21 ficheros y 1450 inserciones**: `apps/json/` completo
  (`app.js`, `app.css`, `index.html`), `skills/SKILL_VIDEOVAULT_VIDEOS.md` y una docena de
  ficheros de datos de `tools/trickvault/`. Todo eso eran cambios pendientes de otra
  sesión, sin commitear. Al hacer push, **se publicaron** en Hostinger.
- **Causa:** `git commit -am` equivale a `git add -u`: escenifica **todo lo modificado** del
  repositorio, no solo lo mío. Y el push posterior los desplegó.
- **Solución:**
  1. Nunca `-a`. Commit siempre por ruta explícita:
     `git add tools/memoria/bitacora.md && git commit -m "..."` (sin `-a`).
  2. Antes de escribir el mensaje, comprobar `git status --porcelain` y, tras commitear,
     `git show --stat HEAD` — **antes** de hacer push.
  3. Para commits de un solo cambio existe `tools/commit-aislado.ps1`.
  4. **No se revirtió a propósito:** deshacer ese commit habría borrado del disco el trabajo
     pendiente de la otra sesión. Se dejó publicado y se avisó.
- **Lección:** el mensaje del commit es lo de menos; el daño es publicar trabajo que no era
  tuyo ni estaba listo. Un `-a` convierte un cambio de una línea en un despliegue.

---

### [2026-10-15] `Get-NetTCPConnection` devuelve vacío SIN error → conclusión falsa

- **Síntoma:** informé a Antonio de que "nadie escuchaba en el puerto 20128" y que el
  gateway estaba caído, cuando en realidad estaba funcionando.
- **Causa:** `Get-NetTCPConnection` se apoya en CIM/WMI, y el sandbox del agente lo deniega
  **devolviendo una lista vacía en silencio**, sin lanzar error. Un vacío se interpretó
  como "no hay nada escuchando".
- **Solución:** comprobar con herramientas que no pasan por CIM:
  ```powershell
  netstat -ano | Select-String ":20128\s" | Select-String 'LISTENING'
  # o un connect TCP puro
  $t = New-Object System.Net.Sockets.TcpClient; $t.Connect('127.0.0.1',20128); $t.Dispose()
  ```
- **Verificación:** el propio daemon confirmó el estado (`Gateway ya escuchando`).
- **Lección:** un resultado vacío puede ser un fallo de permisos, no una ausencia real.
  Ante una conclusión negativa, confirmarla por una segunda vía.

### [2026-10-15] Se abría una terminal sola en cada arranque (OmniRoute v1)

- **Síntoma:** ventana de Windows Terminal titulada *New Session* con el banner de OmniRoute,
  al iniciar sesión y en algunos reintentos.
- **Causa:** el daemon v1 lanzaba el gateway con
  `subprocess.Popen([r"...\npm\omniroute.cmd", "serve"], creationflags=DETACHED_PROCESS)`.
  Un `.cmd` **no es un ejecutable**: Windows arranca `cmd.exe` para interpretarlo, y con
  `DETACHED_PROCESS` ese `cmd.exe` **crea una consola nueva**. La bandera que evita la
  consola es `CREATE_NO_WINDOW`, no `DETACHED_PROCESS`. Evidencia: la cadena de procesos era
  `cmd.exe /c ...omniroute.cmd serve` → `node bin/omniroute.mjs serve`.
- **Solución:** versión 2 del daemon — `pythonw.exe`, `node.exe` directo sobre
  `bin/omniroute.mjs`, `CREATE_NO_WINDOW | DETACHED_PROCESS`, stdio a `DEVNULL`, candado de
  instancia única. Ficheros en `tools/omniroute/`; guía completa en
  `tools/omniroute/GUIA-OMNIROUTE.md`.
- **Verificación:** `tasklist /v` devuelve `N/D` (sin ventana) para `pythonw` y los `node`;
  ya no aparece ningún `cmd.exe` en la cadena.
- **Commit:** `f65fa58`

### [2026-10-15] Diagnóstico inicial incompleto de esa misma ventana

- **Síntoma:** tras leer el script concluí que "no abre ningún navegador" (cierto) y atribuí
  la pestaña de Chrome a la restauración de sesión. Con eso dejé la ventana de terminal sin
  explicar, dando a entender que no venía de nuestro montaje.
- **Causa:** teorizar sobre el código antes de **mirar la cadena de procesos real**.
- **Solución:** `Get-CimInstance Win32_Process` con el filtro `CommandLine -match 'omniroute'`
  enseñó el `cmd.exe` intermedio y cerró el caso en un comando.
- **Lección:** con procesos, primero la foto real; después la teoría.

### [2026-10-15] El instalador cogía el `pythonw` del venv de Hermes

- **Síntoma:** `instalar-autostart.ps1` eligió
  `C:\Users\atnojs\AppData\Local\hermes\hermes-agent\venv\Scripts\pythonw.exe`.
- **Causa:** `Get-Command python.exe` devuelve lo primero del PATH, y el PATH empieza por el
  venv de Hermes. Ese intérprete no es nuestro y puede desaparecer al recrear el venv.
- **Solución:** buscar en instalaciones estándar (`%LOCALAPPDATA%\Programs\Python\Python3*`,
  `C:\Python3*`, `Program Files\Python3*`) y **descartar cualquier ruta con `\venv\`**;
  parámetro `-Python` para forzarlo.
- **Verificación:** el instalador imprime ahora `pythonw: ...\Programs\Python\Python312\pythonw.exe`.

### [2026-10-15] El fichero de secreto se escribía con BOM

- **Síntoma:** en PowerShell 5.1, `Set-Content -Encoding UTF8` antepone un BOM. El daemon lee
  ese fichero como `CLAVE=valor` y la primera clave habría quedado como `\ufeffOMNIROUTE_DASH_PW`,
  es decir, invisible → "password no configurada" en el otro PC.
- **Causa:** el BOM que mete PS 5.1 con `-Encoding UTF8`.
- **Solución:** escribir esos ficheros con `-Encoding ASCII` (o `UTF8Encoding($false)`).
- **Verificación:** `read` del fichero sin caracteres raros al principio.

### [2026-10-15] `pwsh` no se reconoce

- **Síntoma:** `pwsh : El término 'pwsh' no se reconoce...`
- **Causa:** este equipo tiene **Windows PowerShell 5.1**, no PowerShell 7.
- **Solución:** usar `powershell.exe`. (Ya estaba avisado en un preset de DSH; se confirmó
  por las malas.)

### [2026-10-15] La política de ejecución bloquea los `.ps1`

- **Síntoma:** `no está firmado digitalmente. No se puede ejecutar este script`.
- **Causa:** `ExecutionPolicy` restrictiva.
- **Solución:** `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "ruta\script.ps1"`.

### [2026-10-15] "Windows Job runner exited with exit code 4294967295" — y el comando SÍ se había ejecutado

- **Síntoma:** el instalador devolvía ese error tres veces seguidas. Parecía que no se
  ejecutaba nada.
- **Causa real:** el runner espera a que su **rango de procesos gestionado** quede vacío; si
  el comando lanza procesos que sobreviven (o el árbol no se cierra), aborta con ese código.
  Pero el script **ya había hecho su trabajo**: los ficheros estaban escritos y los
  lanzadores v1 retirados (se veían los `.bak-20261015-2248xx`).
- **Solución:** no repetir a ciegas. Verificar el estado del sistema antes de reintentar
  (ver los `.bak`, los ficheros destino, el log) y ejecutar los pasos de forma directa en
  lugar de anidar `powershell.exe -File`.
- **Extra:** para arrancar un proceso de larga duración **despegado** del job:
  ```powershell
  $cmd = '"C:\...\pythonw.exe" "E:\hermes-data\omniroute_autostart.py" daemon'
  ([wmiclass]'Win32_Process').Create($cmd)   # ReturnValue=0, PID independiente
  ```
- **Lección:** un error del harness no implica que el efecto no ocurriera. Riesgo real:
  duplicar trabajo.

### [2026-10-15] Los globs recursivos agotan el timeout

- **Síntoma:** `glob **/*memoria*` y `**/CLAUDE.md` → `tool call timed out after 30000ms`.
- **Causa:** el árbol tiene `node_modules`, backups y miles de ficheros.
- **Solución:** rutas concretas, `Get-ChildItem -Depth N` o `-Include` acotado. Para buscar
  contenido, `Select-String` sobre directorios concretos, nunca sobre la raíz entera.

## 2026-10-18 — Botón gigante en móvil por `flex: 0 0 220px` en una fila que pasa a columna

- **Síntoma:** el botón DESCARGAR salía con ~220 px de ALTO en el móvil (una pastilla enorme),
  mientras en escritorio se veía bien.
- **Causa:** `.acciones-fila #add-btn { flex: 0 0 220px; }` fija el ancho en fila, pero en el
  `@media (max-width: 560px)` la fila pasa a `flex-direction: column` y ese `220px` se interpreta
  como **alto** (flex-basis del eje principal, que ahora es vertical). La regla del id ganaba a la
  regla de clase del media query.
- **Solución:** en el media query, `.acciones-fila #add-btn { order: -1; flex: 1 1 auto; width: 100%; }`.
- **Regla:** al pasar una fila a columna, revisar siempre los `flex-basis` con valor fijo.
## 2026-10-18 — Al borrar un bloque de JS se llevó los enganches de la cola y el historial

- **Síntoma:** los botones BORRAR de la cola y la X del historial se veían pero no hacían nada.
- **Causa:** al quitar el bloque del buscador de YouTube se borró el rango «desde `function
  pintarResultados(` hasta `async function onQueueClick(`». En `bindUI` los enganches
  `$('queue-list').addEventListener(...)` y `$('history-grid').addEventListener(...)` estaban
  **en la misma línea** que el cierre del bloque `yt-results`, así que se fueron con él.
- **Solución:** reponer los dos `addEventListener` de `#queue-list`; la X desapareció con el
  historial. Comprobar SIEMPRE `grep 'addEventListener'` tras quitar bloques por índices.
## 2026-10-19 — El aviso de Windows seguía saliendo con un VBS que lanzaba el .bat

- **Síntoma:** el aviso «Advertencia de seguridad de Abrir archivo — No se pudo comprobar el editor»
  seguía apareciendo al arrancar, ahora con el diálogo colgado incluso al pulsar «Ejecutar».
- **Causa:** el lanzador del Inicio era un VBS que hacía `WScript.Shell.Run` sobre el **.bat**; Windows
  también aplica el filtro de adjuntos a `.bat` abiertos desde un script, y el diálogo se queda
  huérfano dentro del proceso `wscript.exe`.
- **Solución:** el VBS arranca **Node directamente** (`node.exe worker.mjs`) con `Run(..., 0, True)`,
  sin pasar por el .bat; bucle de relanzado en VBS (10 s), salta si ya hay un worker y no reintenta
  el código 2. Comprobado: sin ventanas de aviso, worker oculto, puerto 8125 y la app lo ve.
- **Para lanzarlo a mano:** doble clic en `tools\descargador\iniciar-worker.vbs` (oculto) o en el
  `.bat` (muestra consola y puede pedir confirmación: es normal).

## 2026-10-25 — El despliegue de Hostinger NO borra los archivos retirados del repo

- **Síntoma:** se eliminó `webs/curso-ia-2026` del repo (commit `658b881b`), se subió a `main`
  y, 25 minutos y 4 push después, `https://atnojs.es/webs/curso-ia-2026/index.html` seguía
  devolviendo 200 con `Last-Modified` 17:13:38 (el del despliegue anterior). El webhook de
  Hostinger recibía todos los push con HTTP 200 (entregas del hook vistas con `gh api`).
- **Causa:** el despliegue de Hostinger **replica/actualiza** el árbol de `main` pero **no
  elimina** los ficheros que ya no están en el repo. Prueba independiente: en el despliegue del
  25-oct 17:32:44 todos los ficheros públicos presentes se reescribieron (mtime 17:32:44) y la
  carpeta borrada conservó el suyo (17:13:38); además, `apps/agenda/index.dev.html`, borrado del
  repo el 2026-10-21, sigue sirviéndose con `Last-Modified` del 21-oct.
- **Solución:** retirar la carpeta a mano en **hPanel → Administrador de archivos →
  `public_html/webs/<app>` → Eliminar** (desde el agente no hay FTP/SSH válidos para
  `atnojs.es`). Después verificar con `?cb=<guid>` nuevo que `index.html`, los assets,
  `proxy.php` y la raíz de la carpeta dan **404**.
- **Cómo comprobarlo:** `Invoke-WebRequest` a la URL con `?cb=` nuevo → 404; y
  `git ls-tree HEAD -- <ruta>` vacío.
- **Lección:** «publicado en `main`» ≠ «retirado de producción». No dar un borrado por
  terminado hasta comprobar la URL real.

## 2026-10-26 — Flow Studio: el vídeo con fotogramas moría con `Page.wait_for_selector: Timeout 8000ms exceeded`

- **Síntoma:** al generar un vídeo en `apps/flow_studio_hoola` la tarjeta quedaba en error con
  `RuntimeError: playwright._impl._errors.TimeoutError: Page.wait_for_selector: Timeout 8000ms exceeded`.
  La captura que dejó el propio fallo (`_debug/upload_frame_error_initial.png`, 26-oct 14:59)
  mostraba la UI real: pestaña Vídeo > Fotogramas con los huecos **«Inicio»/«Fin»**.
- **Causa:** Google cambió la UI de Flow ese mismo día. En modo Fotogramas el compositor **ya no
  tiene el botón «Crear»** que usaba `flow_provider/canvas.py::_upload_and_attach`; su
  `page.wait_for_selector(..., timeout=8_000)` agotaba los 8 s y el worker resumía el traceback
  como `RuntimeError`. En el mismo cambio Flow renombró **«Nano Banana 2» → «Nano Banana 2.1»**,
  así que las imágenes con el modelo por defecto de la app también iban a fallar.
- **Solución (herramienta local `E:\herramientas\google-flow`, 3 ficheros):**
  - `flow_provider/canvas.py`: nuevo `_attach_frame_via_picker` (pulsa el hueco Inicio/Fin, abre
    «Selecciona una imagen de encuadre», sube con «Subir archivo», **espera a que «Añadir a
    petición» se habilite** — durante la subida está deshabilitado — confirma y verifica el chip)
    y `upload_frame` lo usa; la ruta antigua queda solo como último recurso.
  - `flow_provider/configure.py`: `MODEL_ALIASES` (`Nano Banana 2`→`Nano Banana 2.1`,
    `Omni Flash`→`Omni 1.1 Flash`); `_select_model` prueba el nombre exacto y luego los alias.
  - `flow_studio_worker.py`: guarda de intérprete (sin Playwright no reclama trabajos; se vio una
    segunda instancia del worker con otro Python que no podía generar).
- **Verificación:** sondas con Chrome real sobre el perfil persistente + **generación real** de un
  vídeo con fotograma inicial y final: `e2e_fix_20261026.mp4` (2.232.476 B, 8,00 s, 1280×720,
  H.264+AAC) y `verify_fix_result.json` PASS 11/11. Evidencias en
  `tools/evidencias/2026-10-26-flow-studio-video-fotogramas/`. El verificador independiente emitió
  el informe en `…/verificador/INFORME.md`.
- **Cómo comprobarlo:** `python _debug\verify_fix.py` con el Python del venv de Hermes
  (`C:\Users\atnojs\AppData\Local\hermes\hermes-agent\venv\Scripts\python.exe`, `FLOW_HEADLESS=true`,
  cwd `E:\herramientas\google-flow`); no pulsa «Iniciar generación» (no gasta puntos).
- **Lección:** cuando una app que automatiza una web de terceros falla con un timeout de selector,
  la captura del fallo vale más que el traceback: aquí mostró el compositor nuevo. Y un cambio de
  UI de Google puede romper **dos** rutas a la vez (fotogramas y nombre de modelo): probar las dos.
- **Commit:** herramienta local sin publicar (repo aparte con adaptaciones previas sin commitear);
  documentación y memoria en el commit de esta entrada en `ANTIGRAVITY`.
### [2026-10-26] Copia Hoola: CSP heredado bloquea blob de IndexedDB en modo local

- **Síntoma:** en producción, al importar una imagen sin sesión el lienzo no la pintaba y el PNG exportado salía en blanco (24.805 B); consola: `Loading the image 'blob:…' violates … img-src 'self' data: https:`.
- **Causa:** la CSP heredada de la raíz no incluye `blob:` en `img-src`; el estudio usa object URLs de IndexedDB mientras no hay sesión. En local no se reproduce porque el servidor PHP no aplica el `.htaccess`.
- **Solución:** `.htaccess` propio de la app con `Header unset`/`Header always unset Content-Security-Policy` + política con `img-src 'self' data: blob: https:` y `media-src … blob:` (patrón ya usado en `apps/conversor_multimedia`). Commit `33516df0` de la copia.
- **Verificación:** proxy local que inyecta la misma cabecera (`_csp_test_server.py`) y prueba en la URL real: import visible, export PNG 1024×1024 57.077 B, 0 violaciones.
- **Extra:** el webhook de GitHub entregó todos los push con HTTP 200 pero Hostinger no publicó durante ~15 min; se resolvió con commits vacíos de re-disparo y comprobando `version.txt` servido (no basta HTTP 200).
---

### [2026-10-26] El overlay de carga bloqueaba toda el estudio mientras había un trabajo en cola

- **Síntoma:** al encolar una imagen con Flow, Playwright no podía pulsar «Biblioteca»:
  `<div id="loadingOverlay"> intercepts pointer events`. En uso real, el usuario se quedaba hasta
  30 minutos sin poder cambiar de sección, guardar ni exportar.
- **Causa:** reutilicé el overlay a pantalla completa (`showLoading`) para esperar un trabajo que no
  corre en el navegador sino en el PC. Ese overlay está pensado para peticiones de segundos, no para
  una cola asíncrona.
- **Solución:** en las rutas de Flow no se usa el overlay. Se encola, se devuelve el control al
  usuario y un vigilante en segundo plano (sondeo 3,5 s) pinta un aviso compacto
  (`#flowProgress`, `position:fixed`, no modal) que muestra «en cola» o «generando» y desaparece al
  terminar. La interfaz sigue siendo utilizable y el botón de generar se libera enseguida.
- **Verificación:** `e2e.mjs` comprueba `overlayDeCarga: false` y `uiLibreDuranteGeneracion: true`
  mientras hay un trabajo pendiente.
- **Regla que queda:** un overlay modal solo para operaciones que bloquean de verdad el trabajo del
  usuario (segundos). Para colas o agentes externos, aviso no bloqueante.
- **Actualización (2026-10-27):** Antonio pidió recuperar el overlay de 3 aros al pulsar «GENERAR»
  y, tras probar la versión breve, pidió expresamente que se quede **hasta que Flow termine**,
  aceptando el bloqueo. Se mantiene visible durante toda la generación, con un tope de seguridad de
  10 minutos; si se alcanza, se libera la interfaz y el trabajo sigue en Biblioteca. Es una decisión
  del usuario frente a la regla anterior, no una regresión accidental.

### [2026-10-26] Ocultar el rail con `display:none` rompió la rejilla del estudio

- **Síntoma:** al entrar en la sección Vídeo, el panel de herramientas quedaba en ~84 px y el texto
  se partía palabra a palabra («Se genera en tu PC con Google Flow…» en una columna de 8 caracteres).
- **Causa:** `.workspace` es una rejilla de columnas fijas
  (`rail | panel izquierdo | lienzo | panel derecho`). Al sacar el rail del flujo con `display:none`,
  el panel izquierdo pasó a ocupar **la celda del rail** (84 px) y el resto se desplazó.
- **Solución:** el rail nunca se oculta: conserva su columna y se atenúa con
  `.rail.is-inactive` (opacidad 0,42, recuperada al pasar el ratón o al enfocar). Pulsar cualquier
  herramienta del rail devuelve a la sección Imagen.
- **Verificación:** medida real en Chrome a 1440 px: panel de 322 px en las tres secciones, 0 nodos
  de texto estrechos y 0 desbordamiento horizontal.
- **Regla que queda:** en una rejilla con celdas fijas, no quitar hijos del flujo (`display:none`)
  para «esconder» algo: cambiar su contenido, atenuarlo o colapsar su columna con una clase.

### [2026-10-26] Documenté como corregidos tres defectos que seguían en el código

- **Síntoma:** el verificador independiente reabrió D3, D7 y D8 después de que yo escribiera en
  `docs/VERIFICACION.md` que estaban cerrados. El botón «Usar como inicio» seguía pintándose en las
  tarjetas de vídeo (y además sin manejador, así que era un botón muerto), el visor seguía mostrando
  «?×?» y `flow.js` conservaba cuatro exports sin uso.
- **Causa:** las tres correcciones se aplicaron con sustituciones de texto masivas
  (`String.replace` con cadenas literales) que **no coincidían** con el código real, así que no
  cambiaron nada, y el script no comprobaba si había sustituido algo. Después escribí la tabla de
  correcciones leyendo mi intención, no el archivo. Es el fallo más caro de esta sesión: la
  documentación decía una cosa y el artefacto otra.
- **Solución:** (1) corregir los tres puntos con edición quirúrgica del bloque exacto; (2) crear
  `tools/flow-agent/comprobar-entregable.mjs`, que comprueba 26 invariantes del entregable
  (sin `data-flow-frames`, visor con medidas condicionales, lista de símbolos muertos, cero
  elementos de coste, contrato de modelos y ausencia de credenciales en el frontend) y **sale con
  código 1** si alguno falla; (3) reescribir las filas de la tabla con el estado real y bajar la
  autoevaluación de 91,8 a 90,6 (A5 y A6 a 8,6).
- **Verificación:** `node tools/flow-agent/comprobar-entregable.mjs` → 26 OK; en Chrome
  (`d3-d7.mjs`, `visor-video.mjs`): 0 botones `data-flow-frames` a 1440 y 390, y el visor de vídeo
  muestra «Vídeo · 16:9» sin interrogantes.
- **Regla que queda:** una corrección no está hecha hasta que un comando falla si se deshace. Toda
  tabla de correcciones debe citar ese comando, no la intención. Y al sustituir texto en lote,
  comprobar siempre que la sustitución ocurrió antes de dar nada por cerrado.

### [2026-10-27] Pantalla en blanco porque el index desplegado era el de desarrollo

- **Síntoma:** `https://atnojs.es/apps/unified-app/` en blanco. En Chrome: `#root` vacío,
  `body.innerText` vacío y un único `<script src="https://atnojs.es/src/main.jsx">` que da **404**.
- **Causa:** el `index.html` del repo era el de **desarrollo** de Vite (`/src/main.jsx`) y la carpeta
  `src/` no existía (nunca se versionó). El build compilado estaba en `dist/` (ignorado por
  `.gitignore`), así que producción solo recibía el HTML de desarrollo. Un `HTTP 200` en la URL
  ocultaba el fallo: el fichero se servía, la app no existía.
- **Solución:** publicar el build en la raíz de la app con nombre versionado
  (`assets/app.20261027.js|css`), dejar `index.html` como página de producción y mover la entrada de
  Vite a `index.dev.html` (`vite.config.js` → `rollupOptions.input`, `server.open`). Publicar con
  `scripts/publish.mjs` (`npm run publish:app` / `deploy:app`), que además normaliza la ruta del
  proxy a `proxy.php` y reescribe el index.
- **Cómo comprobarlo:** en Chrome `document.getElementById('root').children.length > 0` y
  `document.body.innerText.trim().length > 0`; en red, que los assets del index devuelvan 200 y que
  ningún `<script src>` apunte a `/src/...`.
- **Regla:** un `index.html` con `/src/main.jsx` no puede ser la página publicada. Antes de dar una
  app por desplegada, abrir la URL y comprobar que el DOM tiene contenido, no solo que da 200.

### [2026-10-27] `lightbox.js` genérico tapaba toda la app con un velo negro

- **Síntoma:** la app (React) renderizaba el login pero se veía un overlay oscuro a pantalla completa
  con «Imagen ampliada», botones Descargar/Cerrar y el formulario debajo, sin poder usar nada.
- **Causa:** `dist/index.html` cargaba el `lightbox.js` compartido de Antigravity. Ese script crea el
  overlay con `lightbox.className = 'lightbox hidden'` **y** `lightbox.style.cssText =
  '… display:flex …'`; el `display:flex` en línea gana al `.lightbox.hidden{display:none}` de la hoja,
  así que el visor nace visible y bloquea la UI. La app React ya tiene su propio visor.
- **Solución:** no publicar `lightbox.js` en esta app (quitado del `index.html` y el fichero no se
  copió a la raíz).
- **Cómo comprobarlo:** `document.querySelectorAll('#lightbox-antigravity').length === 0` y captura
  de la pantalla de login sin velo.
- **Regla:** antes de reutilizar un script compartido, comprobar en captura que no pinta overlays
  permanentes; una clase `hidden` no sirve si el estilo va en línea.

### [2026-10-27] Firebase: `auth/api-key-not-valid` — la apiKey del build estaba revocada

- **Síntoma:** el login de `unified-app` fallaba siempre con «Credenciales inválidas o error de red.»;
  en consola `FirebaseError: Error (auth/api-key-not-valid.-please-pass-a-valid-api-key.)` y un 400 de
  `identitytoolkit.googleapis.com`.
- **Causa:** el proyecto `generacion-de-imagenes-6e624` que traía el bundle tiene la **apiKey
  revocada o eliminada**. Comprobado con un POST directo a
  `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=<key>`: responde
  `API_KEY_INVALID` con cualquier `Referer`/`Origin` (no era restricción de dominio ni de APIs).
- **Solución:** usar la configuración del proyecto Firebase **`nanobanana-cbb2d`** (el de las apps
  vivas del catálogo). Con esa clave el mismo POST responde **`INVALID_LOGIN_CREDENTIALS`**, que es lo
  correcto para un usuario inexistente; el login ya devuelve `auth/invalid-credential` en vez de
  `api-key-not-valid`.
- **Cómo distinguirlos:** si el error es `API_KEY_INVALID`/`auth/api-key-not-valid`, el proyecto está
  muerto o la clave revocada (no se arregla desde el frontend); si es
  `INVALID_LOGIN_CREDENTIALS`/`auth/invalid-credential`, la clave es válida y lo que falla son las
  credenciales.
- **Pendiente del dueño:** si quiere conservar el proyecto antiguo, hay que regenerar su apiKey y
  volver a publicar.

### [2026-10-30] La compuerta de modelos sobrevivía al cierre de sesión

- **Síntoma:** tras cerrar sesión (o reabrir la app) los modelos protegidos seguían sin pedir la
  contraseña. Reproducido en producción: con la clave sembrada a mano en `sessionStorage` y sin
  sesión válida, `ModelGate.isUnlocked()` devolvía `true` y había 0 chips bloqueados.
- **Causa:** el desbloqueo vive en `sessionStorage` (`ag_model_gate_v1`) y el navegador lo conserva
  al recargar o restaurar la pestaña. Ninguna app contrastaba ese estado con la sesión real:
  `unified-image-studio-hoola` no llamaba a `ModelGate.lock()` al cerrar sesión y ninguna de las dos
  bloqueaba la compuerta cuando `api.php?action=state` respondía `authenticated:false`.
- **Solución:** (1) al arrancar, si el `state` del servidor no está autenticado (o no responde), se
  llama a `ModelGate.lock()`; (2) al cerrar sesión se bloquea siempre, aunque falle el `logout`.
  Aplicado a `unified-image-studio-hoola` (`assets/js/app.js` `?v=26`) y a `flow_studio_hoola`
  (`app.20261030a.js`; en `app.20261030b.js` la comprobación se adelanta al inicio del arranque
  para bloquear sin esperar al historial).
- **Cómo comprobarlo:** abrir la app sin sesión, sembrar `sessionStorage.ag_model_gate_v1='1'`,
  recargar → `ModelGate.isUnlocked()===false` y los chips vuelven a tener candado; pulsar un modelo
  protegido → aparece «MODELO PROTEGIDO».
- **Regla:** cualquier estado de desbloqueo guardado en el navegador debe revalidarse contra la
  sesión del servidor al arrancar; no basta con borrarlo en el botón de logout.

### [2026-10-31] Un .exe compilado dentro de E:\ANTIGRAVITY no puede escribir en %APPDATA%, %TEMP% ni el Escritorio
- **Síntoma:** una app propia compilada en `tools/` funciona al copiar a `E:\` y a la red, pero `File.WriteAllText` en `%APPDATA%`/`%TEMP%` da `UnauthorizedAccessException: Acceso denegado`. `Directory.CreateDirectory` falla en silencio y un informe acaba en `DirectoryNotFoundException`.
- **Causa:** el banco de pruebas del agente aplica a los procesos cuyo ejecutable está dentro del workspace un token restringido a escritura en el workspace (y red). El mismo binario copiado a `%TEMP%` escribe sin problema: `EnvTest3.exe` dentro de `E:\ANTIGRAVITY` falla en `%APPDATA%` y `%TEMP%`; su copia en `%TEMP%` escribe en todo.
- **Solución:** en la app, si `%APPDATA%` no es escribible usar `data\` junto al .exe (y admitir `PASAFOTOS_DATA` para forzar otra carpeta). En pruebas del agente, usar destinos dentro del workspace o en la red, nunca `%TEMP%`/Escritorio para el destino.
- **Verificación:** `PasaFotos.exe --diagnostico` imprime OK/FALLO por carpeta; con el exe en `tools/pasafotos` da OK en workspace y red y FALLO en AppData/TEMP.

### [2026-10-31] XAML cargado con XamlReader y comentarios XML con `--`; scripts .ps1 sin BOM
- **Síntoma:** `XamlParseException: Un comentario XML no puede contener '--'` al arrancar (línea con `<!-- ---------- Cabecera ---------- -->`). Y un .ps1 con acentos guardado sin BOM da error de parser «falta el terminador» en PowerShell 5.1.
- **Causa:** XML prohíbe `--` dentro de comentarios. PowerShell 5.1 interpreta los `.ps1` sin BOM como ANSI y los bytes UTF-8 de acentos rompen el análisis.
- **Solución:** comentarios sin guiones repetidos en `ui.xaml`; guardar los `.ps1` que llevan acentos en UTF-8 **con BOM** (`New-Object Text.UTF8Encoding($true)`).

### [2026-10-31] csc: `/out:` partido en dos argumentos desde PowerShell
- **Síntoma:** `fatal error CS2005: Falta la especificación de archivo de la opción '/out:'` y `CS2008 no se especificaron archivos de código fuente`.
- **Causa:** en un array de PowerShell, `'/out:' + $ruta` no se evalúa como un solo elemento: la coma del array tiene más precedencia y el resultado acaba siendo `/out:` + ruta por separado.
- **Solución:** calcular cada argumento en una variable antes (`$argOut = '/out:' + $ruta`) o envolver en paréntesis.


### [2026-12-15] En JSON, Flow recreaba escenas con una sola foto
- **Síntoma:** el modo escena podía inventar vestuario o alterar el parecido aunque el paso 1 tuviera una referencia cargada.
- **Causa:** el generador Flow recibía únicamente la foto de identidad (paso 3) y un resumen textual de la escena.
- **Solución:** enviar también la copia optimizada del paso 1 solo en modo escena de Flow y asignar papeles explícitos. El redactor sigue sin recibir imágenes; Solo estilo conserva el flujo existente.
- **Verificación:** Chrome en una copia: la cola recibe los dos adjuntos en orden, Flow devuelve una sola edición con ambas referencias, y Solo estilo no adjunta el paso 1. Esto no garantiza fidelidad facial exacta.

### [2026-12-20] Unified Image Studio · visibilidad y edición
- Síntoma. Al ocultar una capa el ojo cambiaba, pero los píxeles seguían visibles. Al reabrir Flow se podía conservar el texto anterior.
- Causa. Faltaba solicitar el redibujado en doc:change y se copiaba el texto solo si el campo estaba vacío.
- Solución. Actualizar el render y distinguir el último texto transferido de un borrador editado en Flow.
- Verificación. Chrome, ocultar y mostrar una capa cambia el alfa 255 → 0 → 255. Reabrir Flow con una segunda instrucción la actualiza. En producción, + Al lienzo crea otra capa y ocultarla recupera la anterior.
- Commit. dd1605f0

### [2026-12-20] Unified · Flow espera Nuevo proyecto o descarga la referencia
- Síntoma. Timeout de 15 segundos en create_project. La carpeta de perfil por sí sola no acredita una sesión.
- Causa. Google puede pedir acceso o abrir Flujos rápidos con un tutorial. La proporción se elige en un desplegable y la última tarjeta puede ser la referencia.
- Solución. Usar Renovar-Flow.bat si el diagnóstico pide acceso, abrir Proyectos, confirmar proporción y cantidad, descargar la tarjeta que ofrece Reutilizar petición.
- Verificación. flow_agent.py --status comprueba ambas colas y Google. Prueba real de generar y editar con Nano Banana 2 Lite a 4:3, dos JPEG de 1200 × 896, avión naranja y amarillo respectivamente.

### [2026-12-22] Unified · secuencias de edición por zonas
- Síntoma. La segunda zona recibía «Ya hay una generación en curso» tras completarse la primera.
- Causa. ai.js mantenía el trabajo terminado como activo durante 800 ms.
- Solución. Liberar el trabajo en finally antes de permitir la siguiente solicitud. Revisar cada combinación de zona y variante antes de enviar.
- Verificación. Dos zonas y dos variantes producen cuatro solicitudes simuladas. Con dos recortes reales de Flow, la diferencia RGBA fuera de la unión de las máscaras fue cero.

### [2026-12-22] Unified · borrar la zona pintada con transparencia
- Causa. Una imagen generada sobre una capa opaca no crea un hueco.
- Solución. Hacer transparente esta zona usa destination-out en una copia de la composición. Oculta los originales al aceptar y selecciona PNG.
- Verificación. Dos zonas pintadas, borrar la segunda. Alfa 255 y 0 en el PNG, Ctrl+Z devuelve 255 y 255. En una edición mixta solo se envía la instrucción generativa.

### 2026-12-22 · Flow y descarga de resultados
Flow puede ocultar Descargar incluso tras el hover. Activar una sola vez el botón habilitado del resultado con Reutilizar petición y esperar el evento de descarga. Probar también con una referencia delante del resultado.

### 2026-12-22 · Referencias en la espera de Flow
La referencia subida comparte el texto alternativo con los resultados y podía ocultar avisos de cuota. Contar solo tarjetas con Reutilizar petición al enviar, esperar y descargar. Probar referencia sola, resultado previo y cuota.

### 2026-12-22 · Edición de zonas
Preparar edición enviaba todas las máscaras y Flow solo recibía el recorte sin guía. Usar por defecto la activa, marcarla en la entrada y comprobar el alfa del resultado sobre las zonas no elegidas. El lote requiere una acción explícita.
