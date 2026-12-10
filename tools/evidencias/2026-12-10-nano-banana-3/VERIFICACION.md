# NANO BANANA 3 en Flow Studio · Hoola

- **Encargo:** añadir el modelo `Nano Banana 3` a `apps/flow_studio_hoola` (motor Google Flow, gratis, cola en el PC).
- **Versión verificada:** commit `2efbfea5` (`main` = `origin/main`), 2026-12-10.
- **Commits:** `cf7b1199` (alta del modelo + repintado del aviso), `1402b32e` (caída al modelo por defecto), `2efbfea5` (entrada de versión separada).
- **Veredicto del gate `autocalidad-90`:** **PASS 93,4** (verificador independiente, 3 rondas).

## Qué cambia

| Archivo | Cambio |
|---|---|
| `apps/flow_studio_hoola/index.html` | Chip `data-model="flow-nano-banana-3"` primero en la fila FLOW · GOOGLE; `app.20261205.js?v=3` |
| `apps/flow_studio_hoola/app.20261205.js` | Entrada en `MODELS` (`provider: 'flow'`); el aviso `#modelNote` se repinta al cambiar de modelo de Flow; `modelById` cae al modelo por defecto en vez de al primero del catálogo |
| `apps/flow_studio_hoola/flow_queue.php` | Alias `flow-nano-banana-3 → "Nano Banana 3"` y `"Nano Banana 3"` en la lista blanca de imagen |
| `apps/flow_studio_hoola/version.txt` | Entradas `20261210a` y `20261210b` |
| `E:\herramientas\google-flow\flow_provider\configure.py` (fuera del repo) | `"Nano Banana 3"` en `IMAGE_MODELS` |

## Cadena verificada del modelo

1. **Catálogo** — `flow-nano-banana-3`, `provider: 'flow'`, `display: 'Flow · Nano Banana 3'`. 16 modelos, sin duplicados; `DEFAULT_MODEL` sigue siendo `flow-nano-banana-2-lite`.
2. **Chip** — primero de la fila FLOW · GOOGLE; al pulsarlo queda `is-active` + `aria-pressed="true"` y el aviso pasa a «Flow · Nano Banana 3: en tu PC, sin clave ni coste por imagen.».
3. **Compuerta** — `model-gate.pw.20261128.js` libera cualquier id `flow-*`; `ModelGate.isLocked('flow-nano-banana-3') === false`.
4. **Cola** — el POST de GENERAR lleva `{"action":"request","model":"flow-nano-banana-3","count":1,"ratio":"1:1"}` a `flow_queue.php`; el alias lo convierte en `Nano Banana 3` y la lista blanca lo acepta (el fallback sigue siendo `Nano Banana 2`).
5. **Worker** — `flow_studio_worker.py` no remapea el nombre (`MODEL_ALIASES` solo tiene `Omni Flash`); `configure.py` pide el literal al menú de Flow y, si no está, lanza `ValueError` → el trabajo falla con «Flow no reconoce el modelo…; no se usa otro» en vez de generar con otro modelo.

## Evidencias reproducibles

Servidor local: `\Principal\e\herramientas\php-8.3.37\php.exe -S 127.0.0.1:8099 -t "\\Principal\e\ANTIGRAVITY"`.
Chrome con depuración: `--remote-debugging-port=9333` (interacción por CDP, sin Playwright).

| Comprobación | Comando | Resultado |
|---|---|---|
| Sintaxis JS | `node --check app.20261205.js` | 0 |
| Sintaxis PHP | `php.exe -l flow_queue.php` | «No syntax errors detected» |
| Sintaxis Python | `ast.parse(configure.py)` | OK |
| Catálogo y chips | `_verif_nb3.js` | 16 modelos, chip NB3 presente, default y chip activo = Lite |
| Alias y lista blanca | `_verif_cola_nb3.php` (lee el `flow_queue.php` real) | `flow-nano-banana-3 → 'Nano Banana 3'`; lista blanca con NB3 y los 3 anteriores; fallback `Nano Banana 2` |
| Clic + payload real | `_verif_interaccion_nb3.js` | chip activo, aviso NB3, `model: "flow-nano-banana-3"`, 0 errores JS |
| Fallback de ids desconocidos | `_verif_fallback_nb3.js` | los 3 chips sin entrada caen a «Flow · Nano Banana 2 Lite» |
| Sin scroll horizontal | `_verif_anchos_nb3.js` | 1440: 1425==1425 · 768: 753==753 · 390: 390==390 |
| Producción | `https://atnojs.es/apps/flow_studio_hoola/?cb=<guid>` | 200, chip NB3, `?v=3`, `x-hcdn-cache-status: DYNAMIC`, índice y JS byte-idénticos al repo |

Capturas: `captura-escritorio.png`, `captura-tablet.png`, `captura-movil.png`, `selector-modelos.png`, `selector-modelos-movil.png`, `nb3-antes-despues.png`. Se quedan solo en la copia local del encargo porque `.gitignore` excluye `*.png`; los scripts de arriba las reproducen.

## Rondas del gate

| Ronda | Versión | Total | Veredicto | Defectos |
|---|---|---|---|---|
| 1 | `cf7b1199` | 92,5 | PASS | 3 menores (fallback de `MODELS[0]`, comentario descolocado, ecosistema sin el nombre) |
| 2 | `1402b32e` | 92,7 | PASS | 2 menores (residuo de los 6 chips, etiqueta de versión duplicada) |
| 3 | `2efbfea5` | **93,4** | **PASS** | 1 menor abierto, preexistente y declarado |

## Residuo declarado (fuera de este encargo)

`index.html` ofrece 6 chips del contrato canónico que no están en `MODELS` (`openai-image-2-6-sunburst`, `openai-image-2-6-flare`, `mai-flash`, `mai-pro`, `flux-fast`, `flux-quality`). Al pulsarlos, el aviso muestra el modelo por defecto y la cola degrada la petición a `Nano Banana 2`: el aviso y lo que se genera no coinciden. Es preexistente (el HTML usa ids que `MODELS` no conoce), requiere contraseña y no toca el camino de NB3. El arreglo sostenible no es parchear la lista a mano sino derivar `MODELS` de `lib/canonical-image-model.php`; merece ticket propio.

## Limitaciones no verificables desde este equipo

1. **Nombre literal `Nano Banana 3` en el menú de Google Flow.** El worker y la sesión de Chrome viven en el PC de trabajo y no hay acceso interactivo. Mitigado: si Flow lo hubiera renombrado, el trabajo falla con aviso y nunca se genera con otro modelo.
2. **POST real a la cola de producción.** Exige sesión y encolaría un trabajo real en Flow; el alias servidor→worker se verificó sobre el código y con el harness, no con una generación real.
3. **`503 api.php?action=state` en el arranque local documentado** (`pdo_sqlite` comentado en el `php.ini` de `php-8.3.37`). Preexistente, ajeno a este cambio; con `-d extension=pdo_sqlite` o en producción la consola queda a 0 errores.
