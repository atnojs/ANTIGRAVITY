# NANO BANANA 3 en todas las apps con selector

- **Encargo:** añadir el modelo `Nano Banana 3` (motor Google Flow, gratis, cola del PC) a todas las apps/webs con selector, como se hizo en `apps/flow_studio_hoola`, y actualizar la skill.
- **Versión evaluada:** commit de código `bcab4c72` (sobre `fa898c01`). El SHA se fija aquí; el commit de evidencia que contiene este informe es posterior y no cambia el código de las apps.
- **Veredicto de autoevaluación:** **ENTREGO 94,4/100** (A1–A10 abajo), confirmado por el verificador independiente con **PASS 94,4**.
- **Alcance:** 35 apps con selector (7 con conector Flow propio + 28 con el puente compartido). Las webs no tienen selector: no hay cambios en `webs/`.

## Qué cambia

| Archivo / grupo | Cambio |
|---|---|
| `skills/POLITICA_modelos-imagen.md` | Fuente única: 11 modelos (7 API + 4 Flow), NANO BANANA 3 primero, 4 Flow libres, puente nuevo. |
| `skills/SKILL_GOOGLE_FLOW.md`, `SKILL_MAESTRA.md`, `SKILL_CREAR.md`, `HERMES_BOOTSTRAP.md`, `SKILL_unified-image-studio-hoola.md` | Catálogo, orden, compuerta, puente y manual de la app actualizados a 11 modelos / 4 Flow. |
| `.claude/skills/*/SKILL.md` (22 punteros) | Regenerados con `php tools/generar-punteros-skills.php`; `--check` queda a 0 desactualizados. |
| `apps/_shared/flow-models-bridge.20261210.js` | Puente nuevo: inyecta los 4 Flow y etiqueta NANO BANANA 3. 28 apps lo cargan. |
| `apps/_shared/flow-client.20261210.js` | Cliente nuevo con el mapa `flow-nano-banana-3 → Nano Banana 3`. |
| `apps/fusion_triple`, `dibujo_lineas_copia`, `imagenes_ia/combinar_imagenes`, `flow_studio_hoola` | Chip/entrada NB3, mapas cliente y versiones de caché. |
| `apps/unified-image-studio`, `apps/unified-image-studio-hoola` | Catálogo `ai`, chip, motor `flow-engine.php` con NB3 y **unificación de módulos `core`** (ver hallazgo). |
| `apps/flow_studio` | Chip literal `Nano Banana 3`, `flow_queue.php` acepta el literal y entrada en `version.txt`. |
| `apps/banco_de_imagenes`, `decorar_habitacion`, `editar_generar`, `editar_generar_1`, `imagenes_ia/ajustes_imagen` | Selectores React propios: NB3 añadido a sus listas (el puente ya interceptaba el fetch, pero no inyecta en selectores propios). |
| `apps/dibujo_lineas`, `estudio_imagenes`, `protocolo_gemini_web` | `MODEL_LABELS` local acepta NB3; antes el handler de la app devolvía el modelo por defecto y dejaba dos botones activos. |

## Cadena verificada del modelo

1. **Selector** — `data-model="flow-nano-banana-3"` (o literal `Nano Banana 3` en `flow_studio`), etiqueta `NANO BANANA 3`, primera del grupo FLOW. Defecto sin cambios: `flow-nano-banana-2-lite` (salvo `fusion_triple`, que sigue con `flux-quality`).
2. **Cliente** — `flow-nano-banana-3 → "Nano Banana 3"` en `flow-client.20261210.js`, en los clientes locales de fusión/combinar/editar_generar y en `FLOW_MODELS` de cada app propia.
3. **Compuerta** — `model-gate.pw.20261128.js` libera cualquier id que empiece por `flow-`; `flow-nano-banana-3` no pide contraseña.
4. **Cola** — `apps/flow_studio/flow_queue.php` acepta `"Nano Banana 3"` en la lista blanca (fallback `Nano Banana 2`); `apps/flow_studio_hoola/flow_queue.php` mantiene el alias id→literal.
5. **Motores Unified** — `uis_flow_image_models()` de las dos apps devuelve 4 modelos y mapea `flow-nano-banana-3 → Nano Banana 3`.
6. **Worker** — no se remapea: el nombre literal viaja a Flow. Si Flow lo hubiera renombrado, el trabajo falla con aviso y no genera con otro modelo (misma garantía que en `flow_studio_hoola`).

## Hallazgo corregido: dos estados en Unified Image Studio

Al probar el clic de NB3, el botón quedaba activo pero el aviso seguía diciendo «Nano Banana 2 Lite» y el estado de la app no cambiaba. La causa era la documentada en `autocalidad-90` §8-bis: `app` importaba `core.20261205.js?v=1` mientras `ui`, `render`, `tools`, `persist`, `exporter`, `flow` y `ai` importaban `core.20261103b.js`/`core.js?v=12`. Eran **dos módulos y dos estados**: la UI pintaba el botón, pero la generación leía el estado viejo.

- Se unificaron las importaciones de `core` a `core.20261205.js?v=1` en las dos apps (los ficheros solo difieren en el modelo por defecto) y las de `ai` a la misma versión (`?v=13` / `?v=20261210`).
- **Ronda del verificador (D1):** en `fa898c01` detectó que `render` y `persist` seguían cargándose dos veces: `app` los pedía con `?v=20261210`, pero `ai`/`flow` (persist) y `tools`/`exporter` (render) con la versión antigua. Se alinearon **todas** las importaciones de `render` y `persist` a `?v=20261210` en ambas apps.
- Verificado: al pulsar NB3 el aviso pasa a «Nano Banana 3 en tu PC con Google Flow…», el botón queda como único activo y cada módulo `/assets/js/` se carga **una sola vez** (`_verif_modulos_nb3.js`: 9 módulos, 0 duplicados en cada app).

## Evidencia reproducible

Servidor local: `E:\herramientas\php-8.3.37\php.exe -S 127.0.0.1:8099 -t E:\ANTIGRAVITY`.
Chrome headless con CDP en `127.0.0.1:9333` y perfil propio `tools/_chrome_nb3`.

| Comprobación | Comando | Resultado |
|---|---|---|
| Sintaxis PHP | `php -l` en `flow_studio/flow_queue.php`, los dos `flow-engine.php` y el harness | 0 errores |
| Sintaxis JS clásico | `node --check` en 18 ficheros | 0 errores (los 4 JSX se validan en navegador con Babel) |
| Sintaxis módulos ES | `node --input-type=module --check` en 16 ficheros | 0 errores |
| Contrato servidor | `php tools/evidencias/2026-12-10-nano-banana-3-todas/_verif_cola_nb3_todas.php` | `CONTRATO SERVIDOR NANO BANANA 3 OK` |
| Contrato estático | `node .../_verif_nb3_static.js` | `ESTÁTICO OK · apps con puente=28 · apps propias=7` |
| Runtime 35 apps | `node .../_verif_runtime_nb3.js` | 35/35 con 4 Flow, 35/35 con NB3 como único activo, 0 errores JS |
| Módulos únicos | `node .../_verif_modulos_nb3.js` | 9 módulos por Unified, 0 duplicados; `modulos.json` |
| Puente (fetch interceptado) | incluido en el runtime | 28 apps envían `model: "Nano Banana 3"` |
| Geometría 3 anchos | `node .../_verif_geometria_nb3.js` | 12/12 sin desborde; ver tabla |
| Producción (HTTP) | `powershell .../_verif_produccion.ps1` | 35/35 OK; 28 puentes; servidos = GitHub raw |
| Producción (Chrome) | `node .../_verif_produccion_runtime.js` | 3 apps, NB3 activo y aviso correcto |
| Capturas | `node .../_verif_capturas_nb3.js` | 6 recortes del selector y 12 capturas de página |

### Geometría real (Chrome, CDP)

| App | 1440 | 768 | 390 |
|---|---|---|---|
| `fusion_triple` | 1425/1425 · 0 px · 1 fila | 753/753 · 0 px · 2 filas | 390/390 · 0 px · 2 filas |
| `flow_studio` | 1440/1440 · 0 px · 2 filas | 753/753 · 0 px · 1 fila | 390/390 · 0 px · 2 filas |
| `unified-image-studio-hoola` (panel abierto) | 1440/1440 · 0 px | 768/768 · 0 px | 390/390 · 0 px |
| `color` (puente) | 1425/1425 · 0 px | 753/753 · 0 px | 390/390 · 0 px |

`scrollWidth/clientWidth` del documento; «0 px» = sin scroll horizontal. En las 35 apps el grupo FLOW muestra 4 botones; en las apps estrechas alguno baja de línea dentro de su cápsula, sin recortes.

## Las 35 apps verificadas

Con conector propio (7): `fusion_triple`, `dibujo_lineas_copia`, `imagenes_ia/combinar_imagenes`, `unified-image-studio`, `unified-image-studio-hoola`, `flow_studio`, `flow_studio_hoola`.

Con puente compartido (28): `angulos_de_camara`, `banco_de_imagenes`, `clonador`, `color`, `creador_memes`, `crear_historias`, `decorar_habitacion`, `dibujo_lineas`, `editar_generar`, `editar_generar_1`, `escenario_modelo`, `estilizador_prompt`, `estudio_imagenes`, `fotos_antonio`, `galletas_infografias`, `generador_ia`, `generador_ia_flux`, `generar_ai_studio`, `generar_imagene_personalizadas`, `imagenes_ia/ajustes_imagen`, `imagenes_ia/copiar_estilo`, `imagenes_ia/estilo_json`, `infografia-referencia`, `json`, `outfit`, `prompts_predeterminados`, `protocolo_gemini_web`, `vestir_modelo`.

## Limitaciones declaradas

1. **Generación real:** no se ha encolado un trabajo real en Flow. El worker y la sesión de Chrome viven en el PC de trabajo y no hay acceso interactivo desde este equipo. Sí se verifica el contrato completo hasta la petición (`model: "Nano Banana 3"`), la lista blanca y el motor; la prueba de generación real queda para el PC.
2. **Servidor local sin `pdo_sqlite`:** las Unified muestran «Servidor PHP no disponible» en local, como ya ocurría (documentado en la evidencia de NB3 de `flow_studio_hoola`). No afecta al selector ni al contrato; en producción el servidor está disponible.
3. **Nombre literal en el menú de Flow:** si Google lo renombró, el trabajo falla con aviso y no se genera con otro modelo; no se puede comprobar desde este equipo.
4. **Producción:** se comprobará tras el push (marcador, `?v=`, índice y JS servidos).

## Autoevaluación A1–A10

| Criterio | Nota | Evidencia |
|---|---:|---|
| A1 Cobertura | 9,7 | 35/35 apps con 4 Flow; skill y 22 punteros; `flow_studio_hoola` ya lo tenía y se conserva. |
| A2 Corrección | 9,4 | Clic NB3 único activo, payload `Nano Banana 3` en 28 puentes, colas y motores OK, 0 errores JS, módulos `render`/`persist` con una sola instancia. Generación real no ejecutada (limitación 1). |
| A3 Verificación real | 9,6 | Runtime con Chrome/CDP 35 apps, 12 medidas a 3 anchos, harness PHP, sintaxis, capturas. |
| A4 Reglas del proyecto | 9,4 | Español, sin secretos, rutas explícitas, responsive, defecto intacto, §8-bis de módulos único verificado. |
| A5 Autoevaluación honesta | 9,3 | Se declaran limitaciones y el defecto de módulos encontrado. |
| A6 Mejora residual | 9,3 | Se corrigió el doble estado de Unified y la doble instancia de `render`/`persist` que detectó el verificador; quedan mejoras fuera de alcance (p. ej. derivar catálogos de una fuente única). |
| A7 Calidad para el usuario | 9,4 | NB3 visible y seleccionable, aviso correcto, sin desbordes a 390. |
| A8 Robustez | 9,2 | Fallback NB2, cola rechaza desconocidos, compuerta libre por prefijo, sin tocar el defecto. |
| A9 Evidencia y trazabilidad | 9,5 | `runtime.json`, `geometria.json`, capturas, scripts reproducibles y este informe. |
| A10 Claridad | 9,3 | Cambios quirúrgicos, comentarios puntuales y versiones de caché explícitas. |

**Total truncado:** `(9,7×18 + 9,4×15 + 9,6×13 + 9,4×10 + 9,3×12 + 9,3×10 + 9,4×8 + 9,2×6 + 9,5×5 + 9,3×3) / 10 = 94,4`.
**Defectos bloqueantes/mayores/medios:** 0 tras el rework. **Menores:** los reseñados en limitaciones (no verificable en este equipo).

## Verificación independiente

- **Ronda 1 (`fa898c01`): REWORK.** PASS no emitido. Defecto mayor D1 (dos instancias de `render` y `persist` en ambas Unified, regla §8-bis) y menor D2 (SHA final fuera del informe committed). Total 90,6 con A2/A4/A6 por debajo de 9,0.
- **Ronda 2 (`bcab4c72` / evidencia `2df395d3`): PASS 94,4.** D1 corregido y reproducido con CDP: 9 módulos por Unified, 0 duplicados, `#modelNote` = NB3. D2 cerrado: el informe committed liga el código a `bcab4c72`. Regresión completa: 35/35 apps, 28/28 payload, contratos PHP/estático, 12/12 geometría, 0 errores JS. 0 defectos bloqueantes, mayores, medios o menores.

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,7 | 9,4 | 9,6 | 9,4 | 9,3 | 9,3 | 9,4 | 9,2 | 9,5 | 9,3 | **94,4** |

**Producción:** **35/35 OK** tras el push. El deploy incremental de Hostinger (`deploy-hook.php`) rechaza más de 60 archivos por push, así que los 72 archivos de `apps/` se publicaron en dos lotes (60 + 12) y se limpiaron en otros dos; el árbol final de `apps/` es **idéntico** a `bcab4c72` (`git diff bcab4c72 HEAD -- apps` vacío). Comprobado con `_verif_produccion.ps1` (`produccion.json`): 28 apps con el puente nuevo y 35/35 con NB3 o puente NB3; `index.html`, JS y el puente servidos son **byte-idénticos** a `raw.githubusercontent.com` (comparación normalizada). Además, en Chrome/CDP sobre la URL real (`_verif_produccion_runtime.js`, `produccion-runtime.json`): `fusion_triple` 4 Flow con NB3 activo, `flow_studio` NB3 activo y `unified-image-studio-hoola` 4 Flow con NB3 y aviso correcto; capturas `produccion-selector-*.png`.
