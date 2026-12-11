# Verificación independiente — gate `autocalidad-90`

**Artefacto:** arreglo del worker de Flow para la proporción (AR) de `apps/editar_generar`
**Verificador:** `verificador-ar-flow` (contexto separado; no autor)
**Fecha:** 2026-12-11, 19:56–20:06 (Atlantic/Canary)
**Veredicto:** **PASS** — **93,7/100** (truncado)

---

## 1. Versión evaluada

| Elemento | Valor |
|---|---|
| Worker corregido | `E:\herramientas\google-flow\flow_provider\configure.py` — SHA-256 `C72D74684ABAA9BC88745A22BEC0AD2A92BA2DCC4ED4004807F24933CE13B2C3` |
| Copia de referencia | `E:\ANTIGRAVITY\tools\flow\flow_provider-configure.20261211.py` — SHA-256 `C72D74684ABAA9BC88745A22BEC0AD2A92BA2DCC4ED4004807F24933CE13B2C3` (idéntica) |
| Repo | `git -C E:\ANTIGRAVITY rev-parse HEAD` = `c4dd019913ef11634d88a40c2e98d96e597a2200` |
| Último commit de la app | `66b70ac5` (`fix(editar_generar): respetar el formato (AR) elegido y etiquetar el real`); no hay commits posteriores que toquen la app |
| App en producción | `app.20261205b.js` servido byte a byte idéntico al blob de `HEAD` (`a5a6cfa77fb379f8550a5a57f6d4e9ba2c24dd2f`); `index.html` idéntico a `1c3bd8f7ab0afed040fe1ceba04f1808ed401760` |
| Cola | `FlowStudioWorker` con `worker:true`, `pending:0` al cierre |

---

## 2. Tabla A1–A10

| ID | Criterio | Peso | Nota | Evidencia (reproducida salvo indicación) |
|---|---|---:|---:|---|
| A1 | Cobertura del contrato/encargo | 18 | 9,5 | El error exacto de la cola queda cubierto; 5 proporciones de la app y rechazo explícito de 21:9; `ValueError` sin generar; limpieza. Código: `configure.py:284-322` (`_set_aspect_ratio`), `:364-405` (`select_image_mode`). |
| A2 | Corrección funcional y técnica en el entorno real | 15 | 9,8 | Sonda: 9:16, 3:4, 1:1, 4:3 y 16:9 OK; 21:9 rechazado por diseño. E2E propio: trabajo `12b5716351c5e1c9` OK 189KB en 34,5 s; entrada `e6r2wu` con `aspectRatio=9:16`, `width=768`, `height=1376`; JPEG medido 768×1376 (0,5581). `worker.log` y `verificador/probe-verificar-ratio.txt`. |
| A3 | Verificación real y evidencia reproducible | 13 | 9,4 | `worker.log` con los 4 FAIL (19:38–19:45) y los 2 OK del autor; sonda reproducida; E2E por la cola real; historial y JPEG medidos; capturas. Menor: las capturas 02/04 del autor no muestran el selector que anuncian y la sonda termina en `FALLOS`/exit 1 por el 21:9 intencional. |
| A4 | Reglas del encargo y del proyecto | 10 | 9,3 | `git status --porcelain -- apps/editar_generar` vacío; `git log -1 -- apps/editar_generar` = `66b70ac5`; JS e `index.html` servidos idénticos a `HEAD`; sin secretos; alcance declarado. Memoria/skill/copia sin commit (observación O1). |
| A5 | Autoevaluación honesta y calibrada | 12 | 9,1 | El informe coincide con el log (ids, horas, 4/4, ratios), reconoce el 21:9 y el hallazgo abierto. No incluye tabla A1–A10 del autor ni cita el estado final `FALLOS` de la sonda; lo cubre este scorecard. |
| A6 | Mejora residual agotada | 10 | 9,2 | El arreglo de imagen está completo; `tools/flow-agent/...` (Unified Image Studio) sigue con el método viejo y declarado; `select_video_mode` sigue con radios viejos (documentado en memoria/pendientes, no en el informe del 11/12). |
| A7 | Calidad del resultado para el usuario | 8 | 9,5 | La app devuelve y etiqueta el 9:16 real; la tarjeta muestra «9:16 \| 1024PX \| NANO BANANA 2 LITE»; el error, si no se aplica, es explícito. |
| A8 | Robustez y seguridad | 6 | 9,2 | Panel exigido con caja + `opacity > 0,5`; opción resuelta **dentro** del panel; clics sin `force` en la ruta de imagen; 3 intentos; `ValueError` si no se aplica; no se genera con otro formato. |
| A9 | Evidencias, documentación y trazabilidad | 5 | 8,8 | Carpeta de evidencias completa y versionable; sonda y capturas. Menor D1; observaciones O1/O2 sobre commit y autoevaluación del autor. |
| A10 | Claridad, mantenibilidad y limpieza | 3 | 9,3 | Helpers bien separados y comentados (`_menu_ratio_abierto`, `_abrir_menu_ratio`, `_pulsar_opcion_ratio`, `_confirmar_ratio`, `_ratio_actual`); `SEL_RATIO_OPTION` queda sin uso (cosmético). |

**Cálculo:** `(9,5×18 + 9,8×15 + 9,4×13 + 9,3×10 + 9,1×12 + 9,2×10 + 9,5×8 + 9,2×6 + 8,8×5 + 9,3×3) / 10 = 93,75` → **93,7** (truncado, nunca redondeado al alza).

**Condiciones D1–D7:** total 93,7 ≥ 90,0; ninguna nota < 7,0; A1–A6 = 9,5 / 9,8 / 9,4 / 9,3 / 9,1 / 9,2 (todas ≥ 9,0); cero defectos Bloqueantes/Mayores/Medios; un solo defecto Menor documental (D1), sin mejora de producto asequible pendiente; todas las afirmaciones críticas tienen evidencia reproducible; scorecard ligado a hash y commit.

---

## 3. Defectos

### D1 — Menor (evidencia/documentación)

- **Qué:** (a) Las capturas `worker/02-formulario-916.png` y `worker/04-formulario-34.png` del autor no muestran el selector de formato que anuncia el informe («9:16 activo + prompt», «3:4»): están desplazadas a la parte superior del formulario. La selección se acredita por `05-resultado-916-y-34.png`, por el `worker.log` y por mi E2E, pero las capturas citadas no lo prueban por sí solas. (b) `worker/verificar-ratio.txt` termina con `RESULTADO: FALLOS: [('21:9', 'excepcion')]` y exit 1: el 21:9 se rechaza a propósito, pero el informe no cita ese estado final y la sonda no puede usarse como test de regresión limpio.
- **Impacto:** presentación de la evidencia, no del producto. El resultado 9:16 está verificado de forma independiente.
- **Esperado:** capturar el selector visible o corregir el pie de foto; marcar el 21:9 como rechazo esperado en la sonda.

---

## 4. Observaciones y limitaciones (no son defectos del arreglo)

- **O1 — Trazabilidad/commit:** al cerrar esta verificación, `skills/SKILL_GOOGLE_FLOW.md`, `tools/memoria/errores.md`, `tools/memoria/bitacora.md` y `tools/memoria/pendientes.md` están modificados y `tools/flow/flow_provider-configure.20261211.py` sin seguimiento; la bitácora dice «**Commits:** este commit» y ese commit no existe todavía. Si el flujo es verificar-antes-de-commit, es esperado; si no, falta el commit aislado de esas rutas. `pendientes.md` añade el pendiente de Unified Image Studio y no se cita en `RESULTADO.md`.
- **O2 — Autoevaluación del autor:** no consta en la carpeta una tabla A1–A10 firmada por el autor; este informe aporta el scorecard del verificador. Si el gate exige también el del autor, debe añadirse.
- **O3 — Ruta de vídeo:** `select_video_mode` sigue usando `_click_radio(..., force=True)` y los radios viejos para la proporción de vídeo del mismo worker. Está fuera del alcance de `editar_generar` (imagen), pero el informe del 11/12 no lo menciona; sí está en `pendientes.md` y en la memoria del 10/12. Es un fallo latente para vídeo.
- **O4 — Causa raíz:** no hay copia del `configure.py` pre-arreglo del 11/12 (solo el `.bak-20261210`, anterior al desplegable). No pude volver a medir `opacity: 0` en el menú cerrado. La hipótesis queda corroborada por `worker/salida.json` (panel `.mat-mdc-menu-panel.aspect-ratio-menu-panel` con caja 280×400 y `menuAbierto: 0`), por `traza2.txt` (clic normal sin force aplica 9:16) y por el comportamiento del arreglo; no la doy por reproducida al 100 %.
- **O5 — 3:4 del autor:** la entrada 3:4 del autor (896×1200) fue borrada; no puedo volver a medirla. La sonda confirma que 3:4 se aplica y el log confirma `OK 129KB`. Mi medición independiente es la 9:16 (la que manda el encargo).

---

## 5. Lo que reproduje yo frente a lo que solo leí

### Reproducido por mí

1. **Hashes:** `Get-FileHash` SHA-256 de los dos `configure.py` = `C72D74684ABAA9BC88745A22BEC0AD2A92BA2DCC4ED4004807F24933CE13B2C3`; son idénticos.
2. **Código:** leídas `_set_aspect_ratio`, `_menu_ratio_abierto`, `_abrir_menu_ratio`, `_pulsar_opcion_ratio`, `_confirmar_ratio`, `_ratio_actual`. (a) `_pulsar_opcion_ratio` acota al panel `.mat-mdc-menu-panel.aspect-ratio-menu-panel`; (b) `_menu_ratio_abierto` exige caja y `opacity > 0,5`; (c) en la ruta de imagen no hay `click(force=True)` (el `force` que queda es de `_click_radio` para toggle/cantidad y de `select_video_mode`); (d) si no se aplica, `select_image_mode` lanza `ValueError` y no se genera.
3. **Fallo original:** `worker.log` del 11/12 con las 4 entradas FAIL: 19:38:43 `8e7d6e82388e35e7` 3:4; 19:39:44 `4aef2604af340bd2` 9:16; 19:44:59 `d48c2e4947fc7e4f` 3:4; 19:45:31 `960582a935256bcc` 9:16; todas con `refs=1`. Coinciden horas, ids, ratios y número (4/4) con `errores.md`. El 10/12 sí había salidas 768×1376 (medidas por mí: `4e29c092ee718aaa.jpg` y `d20c0eb69e49c3b0.jpg`, 19:33 y 19:42).
4. **Sonda de las 5 proporciones:** paré `FlowStudioWorker` y `UisFlowAgent`, maté los `pythonw` de flow, ejecuté `python probe_verificar_ratio.py` y volví a habilitar/arrancar. Resultado: 9:16, 3:4, 1:1, 4:3 y 16:9 OK (6,0–6,1 s la primera vez; 0,5 s al reaplicar); 21:9 rechazado con `ValueError`; salida idéntica a `worker/verificar-ratio.txt`, incluyendo `RESULTADO: FALLOS: [('21:9','excepcion')]` y exit 1.
5. **E2E independiente:** Chrome con `playwright-cli` (sesión nueva, `--browser=chrome`), `Editar Imagen` → base `41316847a4c2175a.jpg` → **9:16** → **NANO BANANA 2 LITE** → prompt → `GENERAR EDICIÓN` a las 20:00:24. Trabajo `12b5716351c5e1c9`: `generado en 34.5s`, `OK 189KB` a las 20:01:03. Entrada nueva `e6r2wu` en `history.php`: `data.aspectRatio="9:16"`, `width=768`, `height=1376`, `createdAt=2026-12-11T20:01:05.198Z`. JPEG servido `history_store/e6r2wu.jpg`: **768×1376, ratio 0,5581** (no 16:9), 185.857 bytes. Persistió tras recarga. Consola: **0 errores**, 2 warnings preexistentes (Tailwind CDN y Babel). Responsive: 768/768 y 393/393, sin scroll horizontal.
6. **Limpieza:** borré `e6r2wu` con el botón `aria-label="Eliminar esta imagen del historial"` y `dialog-accept` de la app. `history.php` vuelve a **108**; `e6r2wu` ausente; `history_store/e6r2wu.jpg?cb=…` = **404**. `lhqu8d` y `76bfpe` ausentes y sus ficheros **404**. Siguen `5ao80t`, `74t9qa`, `7enhaj`. Cerré la sesión: `playwright-cli list` = `(no browsers)`.
7. **App intacta:** `git status --porcelain -- apps/editar_generar` vacío; `git log -1 -- apps/editar_generar` = `66b70ac5`; el JS servido y el `index.html` son **byte a byte** iguales a los blobs de `HEAD` (SHA-256 del JS servido `53FEE8…B4926`, blob `a5a6cfa7…`; índice `D66E0607…` / blob `1c3bd8f7…`).
8. **Alcance:** `tools/flow-agent/flow_provider/configure.py` sigue con `[role="radio"]:has-text("{aspect_ratio}")` (SHA-256 `76B15D3C…5A98`), `git status --porcelain -- tools/flow-agent` vacío y último commit `c693877a`. No se tocó.
9. **Estado operativo restaurado:** tareas `FlowStudioWorker` y `UisFlowAgent` habilitadas y corriendo (el worker se releva cada 6 min; pid 17336 al cierre); cola `worker:true`, `pending:0`; historial 108; `playwright-cli list` sin navegadores.

### Solo leído (no reproducido de forma independiente)

- La causa raíz concreta `opacity: 0` del panel cerrado: no hay copia del código pre-arreglo del 11/12; corroborada por `worker/salida.json` y `traza2.txt`, no re-medida (O4).
- Las dimensiones 896×1200 y la entrada 3:4 del E2E del autor: fueron borradas; solo puedo leer el informe, la captura `05` y el `worker.log` (O5).
- Las capturas `02-formulario-916.png` y `04-formulario-34.png` del autor: las abrí y comprobé que no muestran el selector; no las usé como prueba (D1).
- El contenido de `errores.md`, `bitacora.md`, `SKILL_GOOGLE_FLOW.md` y `pendientes.md`: leído; sus datos numéricos se contrastaron con el log y el historial.
- La afirmación de que Unified Image Studio «genera 16:9 y la app lo etiqueta como 9:16»: no la probé (no gasté generación de Unified Image Studio); solo comprobé que su `configure.py` conserva el método viejo y que no está modificado.

---

## 6. Evidencias de esta verificación

Carpeta: `E:\ANTIGRAVITY\tools\evidencias\2026-12-11-flow-ar\verificador\`

| Fichero | Contenido |
|---|---|
| `probe-verificar-ratio.txt` | Salida completa de mi sonda (5 OK + 21:9 rechazado + segunda pasada) |
| `worker-log-extracto.txt` | 4 FAIL del 11/12 y los OK del autor y de mi E2E |
| `e2e-nuevo-e6r2wu.json` | Entrada de historial de mi generación (9:16, 768×1376) |
| `e6r2wu.jpg` | JPEG descargado y medido (768×1376, 185.857 bytes) |
| `01-formulario-916.png` | Base cargada + prompt |
| `02b-formato-916.png` | Selector con **9:16** activo |
| `02c-modelo-lite.png` | **NANO BANANA 2 LITE** activo + botón GENERAR EDICIÓN |
| `03-generando-916.png` | Estado `PROCESANDO…` / `disabled=true` |
| `04-resultado-916.png` | Tarjeta nueva «9:16 \| 1024PX \| NANO BANANA 2 LITE» |
| `05b-recarga-109.png` | Persistencia tras recarga (109 en ese momento) |
| `06-eliminado.png` | Estado tras borrar: vuelve la primera tarjeta del usuario |
| `07-tablet-768.png`, `08-movil-393.png` | Responsive (scrollWidth = 768 y 393) |
| `verificacion-estatica.txt` | HEAD, blobs, hashes, status y comprobaciones de alcance |
| `estado-final.txt` | 108, ids, 404, cola y navegador |
| `.playwright-cli/` | Snapshots y consola de la sesión de Chrome |

**Declaración:** no he editado el arreglo, la memoria, las evidencias del autor ni la app; no he publicado en git; no he generado más de una imagen y la he borrado. Todo lo anterior se reproduce desde los ficheros y el entorno real.
