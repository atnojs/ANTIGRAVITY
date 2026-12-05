# Catálogo canónico de 10 modelos — progreso (2026-12-05)

## Hecho y verificado

- **Skills:** política de 7 API + 3 Flow gratis, selector `Modelo IA Calidad / Precio`, tabla y
  HTML canónicos, mapa PHP y 22 punteros regenerados. Commit `e986ac1f`.
- **Contrato compartido:** `apps/dibujo_lineas_copia/canonical-image-model.php` con los 7 API y
  aliases de historial. Commit `82d04420`.
- **17 apps en producción** con 7 botones API (o 10 con Flow), 6 candados, Flow libre donde
  aplica, sin desbordes a 1280 y 393:
  - `a5df4591`: color, creador_memes, generador_ia, generador_ia_flux, infografia-referencia,
    json, outfit, prompts_predeterminados, vestir_modelo, copiar_estilo.
  - `ee70fed1`: angulos_de_camara.
  - `f296da85` + `33dd7a55`: dibujo_lineas, escenario_modelo, estilizador_prompt,
    galletas_infografias.
  - `eef904cd`: dibujo_lineas_copia (10, Flow por defecto).
  - `fa7129b7`: imagenes_ia/combinar_imagenes (10).
- **Generación real:** IMAGE 2 LOW en angulos (5 resultados, 896×1184); `mai-flash` en angulos,
  dibujo_lineas, escenario_modelo, estilizador_prompt, galletas_infografias, dibujo_lineas_copia
  y combinar_imagenes (200, PNG, 10-15 s).
- **Deploy:** se desactivó el hook Git antiguo de Hostinger (`601672893`), que revertía los
  archivos después del webhook; solo queda `721059812`. Documentado en `errores.md`.

## Segunda tanda: seis apps con respuesta propia (23 en total)

- `clonador` (`0e802f06`): selector de 7 API, backend MAI/FLUX y respuesta **Gemini**
  (`candidates`). `mai-flash` → 200, 12,1 s, 1 candidato con 1.318.052 caracteres base64.
- `fotos_antonio` + `generar_ai_studio` + `generar_imagene_personalizadas` +
  `protocolo_gemini_web` (`007abea2`): selector de 7, mapas nuevos y fallback Gemini. `mai-flash`
  probado en las cuatro: 200, 9,8-12,7 s, `candidates[0]` con imagen.
- `imagenes_ia/estilo_json` (`95065eab`): selector de 7 y fallback que devuelve **`imageUrl`**
  (el frontend no usa `candidates`). `mai-flash` → 200, 13,0 s, `imageUrl` de 1.498.962 caracteres.
- Producción: 7 botones, 6 candados, sin errores propios; `generar_ai_studio` conserva un
  desbordamiento horizontal de 1536 px que ya tenía la página (no lo introduce el selector).

## Intento revertido (primera pasada)

La primera pasada de esas seis apps (`0fcc2a93`) devolvía `dataUrl` donde el frontend esperaba
`candidates`/`imageUrl`; se revirtió (`b464e1a7`) antes de dejarla. La segunda pasada corrige el
contrato de respuesta y sí está entregada.

## Tercera tanda: 25 apps

- `crear_historias` (`82e17522`): selector fijo de 7, sin Flow, y ruta MAI/FLUX al contrato.
  `mai-flash` → 200, 18,4 s; respuesta `image` (la que consume el bundle React), no `candidates`.
- `estudio_imagenes` (`522e7cd1`): selector de 7 y fallback que devuelve `image` + `cost: 0`.
  `mai-flash` → 200, 14,0 s, imagen de 2.687.422 caracteres.
- Producción: 7 botones, 6 candados, 1280 sin desbordes. `crear_historias` conserva dos 404
  preexistentes (`/index.css`, `/favicon.ico`); `generar_ai_studio` conserva el desbordamiento
  horizontal de 1536 px que ya tenía.

## Cuarta tanda: 27 apps

- `editar_generar_1` (`3fd7caed`): JSX con 7 modelos (OPENAI/MICROSOFT/FLUX), etiqueta
  `Modelo IA · Calidad / Precio`, 6 candados; sin errores de consola. La app abre el selector de
  archivo al cargar, pero tras aportar una imagen el selector queda operativo.
- `decorar_habitacion` (`bee45be4`): JSX con 7 modelos y etiqueta; el selector aparece al elegir
  estancia; 6 candados. `mai-flash` → 200, 14,8 s, imagen de 2.142.704 caracteres.

## Quinta tanda: 28 apps

- `banco_de_imagenes` (`96c44006`): componente `ModelSelector` reescrito con 3 grupos y 7
  modelos, etiqueta `Modelo IA · Calidad / Precio`; el selector aparece al elegir tipo de negocio.
  Producción: 7 botones, 6 candados, 1280 sin desbordes. `mai-flash` → 200, 13,8 s.
- **`editar_imagen` no es una app con selector**: redirige a
  `apps/imagenes_ia/ajustes_imagen/editor_local/` (editor compilado de Firebase). Se revirtió el
  parche sin efecto (`9677a1cf`).
- **Webs:** `grep` de `data-model=`/IDs de modelo en `webs/` no encuentra ningún selector; no hay
  nada que migrar allí.

## Sexta tanda: 30 apps

- `unified-image-studio` y `unified-image-studio-hoola` (`c6b48f6e`): selector de **10** (Flow +
  7 API), etiqueta `Modelo · Calidad / Precio`, 6 candados, Flow activo por diseño, 1280 sin
  desbordes. Se sustituyó también su `lib/canonical-image-model.php` local por la tabla nueva, que
  alimenta el pipeline de trabajos (`uis_catalog()`/`ag_image_generate()`).
- Ambas conservan un **401 preexistente** de la API autenticada al cargar; el catálogo de API no
  se puede leer sin sesión. La parte pública (selector/estático) y el contrato local están
  desplegados.

## Séptima tanda: flow_studio_hoola (31 apps migradas + 2 referencias)

- `flow_studio_hoola` (`0baa6c23`): chips propios reescritos a **10 modelos** (Flow + 7 API),
  leyenda `Modelo · Calidad / Precio`, 6 candados, Flow activo, 1280 sin desbordes, consola 0/0.
  Se sustituyó su `lib/canonical-image-model.php` local por la tabla nueva.
- **Total:** 31 apps migradas en las tandas + las 2 referencias (`editar_generar` y
  `fusion_triple`, ambas con 10) = **33 apps con los 10 modelos**.

### Apps con el catálogo nuevo

`editar_generar` (10), `fusion_triple` (10), `angulos_de_camara`, `color`, `creador_memes`,
`generador_ia`, `generador_ia_flux`, `infografia-referencia`, `json`, `outfit`,
`prompts_predeterminados`, `vestir_modelo`, `imagenes_ia/copiar_estilo`, `dibujo_lineas`,
`escenario_modelo`, `estilizador_prompt`, `galletas_infografias`, `dibujo_lineas_copia`,
`imagenes_ia/combinar_imagenes`, `clonador`, `fotos_antonio`, `generar_ai_studio`,
`generar_imagene_personalizadas`, `protocolo_gemini_web`, `imagenes_ia/estilo_json`,
`crear_historias`, `estudio_imagenes`, `editar_generar_1`, `decorar_habitacion`,
`banco_de_imagenes`, `unified-image-studio`, `unified-image-studio-hoola`, `flow_studio_hoola`.

### Correcciones tras la verificación independiente

- **D1 `flow_studio_hoola`:** el push dio 200 pero producción servía 15; se re-desplegó con payload
  firmado y ahora sirve **10 modelos/6 candados/label** (comprobado en origen y CDN).
- **D2 `estilo_json`:** restaurado `id="modelSelector"` (el JS lo usa); `init` completo, consola
  0/0 y selector cableado.
- **D3 `generar_ai_studio`:** hoja móvil reescrita con 7 modelos y etiqueta; `app.20261205.js`
  versionado para evitar caché; consola 0/0 y sin los 400 de historial (se saltan URLs remotas).
- **D4/D5:** CSS responsive nuevo para `color` y `copiar_estilo`; a 1280/393 sin solapes ni
  scroll horizontal. `copiar_estilo` 393: `393/393`.
- **D6:** añadido alias `qwen-pro` al canónico y sincronizadas las copias locales; aliases de
  `clonador`/`estudio_imagenes` apuntan a los modelos nuevos y a `openrouter_image`.
- **D7:** etiquetas de `crear_historias` normalizadas (`SUNBURST`, `FLARE`, `FLASH`, `PRO`,
  `FAST`, `QUALITY`).

**Residuales menores:** `estudio_imagenes` 393 con 409 px (botón de tema), `vestir_modelo` 418 px
(layout), `prompts_predeterminados` 404 de imágenes, `unified-*` 401 de API autenticada,
`generar_ai_studio` 1280 con overflow 1536 preexistente.

### Segunda pasada de correcciones (encoding y D3/D5/D6)

- `generar_ai_studio/index.html` y `copiar_estilo/index.html` se restauraron desde sus commits
  UTF-8 correctos y se reaplicaron los cambios con el editor, sin BOM ni mojibake
  (`94df9c91`). Producción: `AuraStudio —`, `Define iluminación` y `Sube ambas imágenes` correctos.
- `generar_ai_studio` sirve `app.20261205.js`; hoja móvil **7 modelos**, etiqueta
  `MODELO · CALIDAD / PRECIO`, consola 0/0 y sin los 400 de historial (se saltan URLs remotas).
- `copiar_estilo` a 393: `393/393`, 7 modelos, sin mojibake; queda solo el 404 de `favicon.ico`.
- `estudio_imagenes`: los aliases `gemini-*`/`qwen-pro` usan `provider => openrouter_image`.
- `flow_studio_hoola` re-desplegada: 10/6/label en producción.

### Verificación independiente

**PASS 90,1/100** sobre HEAD `76952e31` (verificador independiente, 2026-12-05). D1–D6 cerrados;
encoding UTF-8 correcto; 33 apps alcanzadas. Residuales menores aceptados: `estudio_imagenes`
409 px, `vestir_modelo` 418 px, badge cosmético de `generar_ai_studio`, y los preexistentes
`prompts_predeterminados` 404, `unified-*` 401, `crear_historias` 404 y `generar_ai_studio` 1536.

## Flow en todas las apps

- **Puente compartido:** `apps/_shared/flow-models-bridge.20261205l.js` + `flow-client.20261205.js`
  (cola central `/apps/flow_studio/flow_queue.php`). Inyecta una sola vez el grupo FLOW en
  selectores API-only (fuera del flex, responsive a 393), intercepta `proxy.php` y devuelve
  `image`/`imageUrl`/`dataUrl`/`candidates`; en `api.php?action=chat` (Fotos) devuelve
  `respuesta`/`imagen_url`.
- **Cobertura:** **27 apps** con el puente (22 estáticas + 4 React + Fotos), más las 6 que ya
  tenían Flow propio = **33 apps con los 3 Flow**; `flow_studio` es solo Flow y no tiene API.
- **React:** `editar_generar`, `editar_generar_1`, `decorar_habitacion` y `banco_de_imagenes`
  llevan el grupo FLOW en su JSX (10/6 tras la interacción necesaria).
- **Generación real:** `estudio_imagenes` (texto, imagen data URL), `clonador` (2 referencias,
  1376×768) y `fotos_antonio` (chat Flow, imagen mostrada) — sin coste de API.
- **Deploy-hook `.claude`:** `76050d66` añade `.claude/` a la omisión; payload con
  `.claude/skills/foo.md` → **200 skipped**; actualizador retirado (`4f39e6ed`, 404).
- **Skills:** `dfeabd78`, Flow obligatorio en todas las apps y puente documentado; webhook **200**
  (antes daba 500 por `.claude`).

### Correcciones de la re-verificación Flow

- **N1 responsive:** `flow-models-bridge.20261205i.js` inyecta **una sola** vez el grupo, fuera del
  flex del selector y con botones que envuelven. A 393: `outfit`, `dibujo_lineas` y `clonador` →
  **393/393**; `estudio_imagenes` vuelve a **409** y `vestir_modelo` a **418** (residuales
  preexistentes, no los 513/625 del intento anterior). No hay overflow nuevo en las 27 apps.
- **N2 caché React:** JS versionado en `editar_generar` (`app.20261205b.js?v=20261205b`),
  `editar_generar_1`, `decorar_habitacion` y `banco_de_imagenes` (`app.20261205.js?v=1`);
  producción sirve 10/6 con caché normal.
- **N3 documentación:** `SKILL_GOOGLE_FLOW` corregida (sin “7 API”, gate
  `model-gate.pw.20261128.js`, puente i); evidencia con **27** apps de puente y **33** con Flow.

### Verificación final Flow

**PASS 90,5/100** sobre `33f9efe6`. N1–N3 cerrados: 27/27 apps del puente con 10/3; 4 React
10/6 con JS versionado; 6 apps con Flow propio; **33 apps con Flow**. A 393:
`outfit`/`dibujo_lineas`/`clonador` en 393, y `estudio`/`vestir` en sus residuales 409/418.
`.claude` entregado con **200** y skills sin contradicciones.

## Default FLOW NANO BANANA 2 LITE

- **Todas las apps** arrancan con `flow-nano-banana-2-lite` activo (2026-12-05), **salvo
  `fusion_triple`**, que arranca con `flux-quality` por petición expresa.
- Apps con puente: `flow-models-bridge.20261205l.js` aplica el default y lo reaplica mientras no
  haya interacción; también marca los dos selectores de `generar_ai_studio`.
- Apps con Flow propio: `fusion_triple` (`app.20261205g.js`), `dibujo_lineas_copia`
  (`app.20261205.js`), `combinar_imagenes` (`web.20261205.js`), `unified-image-studio` y
  `-hoola` (`core.20261205.js` + migración de estado guardado), `flow_studio_hoola` y
  `flow_studio` (`app.20261205.js`).
- React: `editar_generar`, `editar_generar_1`, `decorar_habitacion` y `banco_de_imagenes`
  inicializan `selectedModel` en Flow Lite.
- Comprobado: 10/6 y activo Lite en 27 apps del puente, React, nativas y `flow_studio`; el móvil de
  `generar_ai_studio` muestra **dos** selectores con Lite activo.

## Fix error de `decorar_habitacion`

- **Causa:** el puente solo marcaba Flow cuando el botón estaba dentro de `[data-flow-bridge]`; los
  botones Flow nativos del JSX no activaban `selected`, así que el `proxy.php` recibía
  `flow-nano-banana-2-lite` y respondía «Modelo no soportado».
- **Fix:** el clic en **cualquier** botón Flow nativo activa `selected`; el default Lite se aplica
  también en selectores React. El payload se intercepta antes del proxy.
- **Verificado:** estilo **BOHEMIO**, imagen subida y generación Flow real **1376×768**, sin alerta
  y con Lite activo.

### Verificación final del default Lite

**PASS 91,4/100** sobre `16c25b9c`; **PASS 91,1/100** sobre `2d41046f` para la excepción de `fusion_triple` con `flux-quality`. `flow_studio_hoola` con Lite `is-active` y `aria-pressed="true"`;
las 4 skills alineadas; 27 apps del puente + 4 React + 5 nativas + `flow_studio` con Lite activo;
`generar_ai_studio` con Lite en sus dos selectores; `unified-*` migra el estado guardado.
`decorar_habitacion` con Bohemio: Flow Lite activo, **0 alertas**, 1376×768.

## Fix enlaces de compra de `decorar_habitacion`

- **Síntoma:** las imágenes del historial se veían, pero debajo ponía «Sin objetos» y no había
  enlaces de compra.
- **Causa:** el render solo pintaba `r.objects`; los items guardados sin detección (historial
  antiguo o imágenes generadas antes de detectar) no tenían `objects` y no usaban el fallback
  `ROOM_SHOPPING` que ya existía para ese caso.
- **Fix:** `app.20261205c.js` pinta siempre la lista: usa `r.objects` si existe y, si no, los
  objetos típicos de la estancia. Comprobado con 6 imágenes de salón: **0 → 48 enlaces**; clic en
  «Sofá» abre búsqueda de compra (`google.com/search?...&udm=28`).
- **Versión:** `decorar_habitacion/index.html` → `app.20261205c.js?v=1`.
- **Verificación independiente:** PASS **92,8/100** sobre `f0a02fdf`; antes 0 enlaces, después 48; clic de compra correcto.

## `ajustes_imagen` (editor local)

- `apps/imagenes_ia/ajustes_imagen/` tenía el catálogo antiguo (OPENAI 2.5, GEMINI, QWEN,
  IMAGE 2). Ahora usa el canónico: **10 modelos** en 4 grupos (`OPENAI`, `MICROSOFT`, `FLUX`,
  `FLOW`), 6 candados, activo **Flow Lite**.
- `ai-tools.20261205.js` construye el selector; `index.html` carga el puente
  `flow-models-bridge.20261205l.js` para que Flow funcione por la cola del PC.
- Verificado: 10 IDs canónicos, 4 grupos, activo Lite, 6 candados, 393/393, consola sin errores;
  clic en Flow Pro actualiza `window.selectedAIModel`.
- **Verificación independiente:** PASS **92,1/100** sobre `b0b3bf63`; 10 modelos, 4 grupos, default Lite, 6 candados, 393/393 y clic Flow Pro correcto.
- El redirect `editar_imagen` sigue apuntando a `editor_local/`, un compilado distinto sin selector.

### Excepciones declaradas

- `editar_generar` tiene Flow desde el 2026-12-05 (10 modelos); su JSX y su script están
  versionados.
- `flow_studio` es solo Flow (3 modelos), sin pipeline de API; no se le añaden los 7 API.
- `editar_imagen` redirige a un editor Firebase compilado; no tiene selector propio.
- Las webs no tienen selector de modelos.
- `unified-*` conservan un 401 preexistente de la API autenticada; el selector y el contrato local
  están desplegados.
- `generar_ai_studio` conserva un desbordamiento horizontal preexistente (1536 px).
- `crear_historias` conserva 404 preexistentes (`/index.css`, `/favicon.ico`).
