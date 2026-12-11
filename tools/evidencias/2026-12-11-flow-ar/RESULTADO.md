# AR de Flow en `apps/editar_generar` — fallo y arreglo (2026-12-11)

## Síntoma reportado

```
RuntimeError: ValueError: Flow no aplicó la proporción 9:16; no se genera para no devolver
una imagen con otro formato. Revisa el desplegable «Relación de aspecto» de Flow.
```

`worker.log` (E:\herramientas\google-flow\outputs\flow_studio) del 2026-12-11:

| hora | trabajo | refs | resultado |
|---|---|---|---|
| 19:38:43 | `8e7d6e82388e35e7` | 1 | FAIL — proporción 3:4 |
| 19:39:44 | `4aef2604af340bd2` | 1 | FAIL — proporción 9:16 |
| 19:44:59 | `d48c2e4947fc7e4f` | 1 | FAIL — proporción 3:4 |
| 19:45:31 | `960582a935256bcc` | 1 | FAIL — proporción 9:16 |

4 de 4. El 2026-12-10 el mismo worker sí generó 9:16 (768×1376).

## Causa raíz (medida con sonda, no supuesta)

Flow cambió el marcado del menú de proporción. Ahora el panel del menú **existe siempre en el DOM,
con caja y `visibility: visible`, aunque esté cerrado**; lo único que lo distingue es `opacity: 0`.

- `_set_aspect_ratio` buscaba `[role="menuitemradio"]` en **todo el documento**.
- `is_visible()` de Playwright no mira la opacidad → la copia oculta contaba como visible.
- `objetivo.click(force=True)` no comprueba el elemento en el punto → pulsaba una zona tapada y el
  panel de ajustes se cerraba **sin seleccionar nada**.

Los tiempos encajan: el trabajo fallido duraba ~5 s (espera de 5 s al `menuitemradio` "visible",
lista vacía, `Escape`, `ValueError`). Sondas: `worker/traza.txt`, `worker/traza2.txt`,
`worker/salida.json` y capturas `worker/02-panel-ajustes.png`, `worker/20-menu-abierto.png`.

La UI nueva añade además 1K/4K y «Nivel de razonamiento» (Bajo/Medio/Alto), y el desplegable pasa a
**18 proporciones en dos columnas** (incluye 21:9, 4:5, 3:2, 2:3…).

## Arreglo

`E:\herramientas\google-flow\flow_provider\configure.py` (worker del PC; fuera del repo). Se
sustituye `_set_aspect_ratio` por una versión con:

- `_menu_ratio_abierto()` — exige caja **y** `opacity > 0,5` en `.mat-mdc-menu-panel.aspect-ratio-menu-panel`.
- `_abrir_menu_ratio()` — abre el desplegable **sin `force`** (con reintento por coordenadas si el
  clic normal falla).
- `_pulsar_opcion_ratio()` — resuelve la opción **dentro del panel abierto** por JS y pulsa sin
  `force`, para que Playwright verifique el elemento en el punto.
- `_confirmar_ratio()` / `_ratio_actual()` — confirman leyendo el `aria-label`
  («Relación de aspecto: 9:16») y, si el panel se cerró, lo reabren para leerlo.
- 3 intentos y `ValueError` explícito si no se aplica: nunca se genera con otro formato.

Copia de referencia versionada: `tools/flow/flow_provider-configure.20261211.py`
SHA-256 `C72D74684ABAA9BC88745A22BEC0AD2A92BA2DCC4ED4004807F24933CE13B2C3`.

## Verificación

### 1. Worker, las 5 proporciones de la app (`worker/verificar-ratio.txt`)

```
OK     9:16  leido=9:16  chip='🍌 Nano Banana 2.1 crop_9_16 x1'  6.0s
OK      3:4  leido=3:4   chip='🍌 Nano Banana 2.1 crop_portrait x1'  6.0s
OK      1:1  leido=1:1   chip='🍌 Nano Banana 2.1 crop_square x1'  6.0s
OK      4:3  leido=4:3   chip='🍌 Nano Banana 2.1 crop_landscape x1'  6.0s
OK     16:9  leido=16:9  chip='🍌 Nano Banana 2.1 crop_16_9 x1'  6.0s
FALLO   21:9  excepcion: ValueError: aspect_ratio '21:9' no válido...

RESULTADO: FALLOS: [('21:9', 'excepcion')]
```

El script termina con **exit 1** por ese `21:9`: es un **rechazo esperado**, no un fallo (la sonda
incluye 21:9 a propósito para comprobar que el worker sigue admitiendo solo los 5 formatos que la
app puede pedir; `apps/editar_generar` envía 21:9 como 16:9). Como test de regresión limpio hay que
leer las cinco primeras líneas `OK`, no el código de salida.

### 2. End-to-end por la cola real, desde la app en Chrome (producción)

`https://atnojs.es/apps/editar_generar/` → Editar Imagen → base 2720×1530 → modelo NANO BANANA 2 LITE
→ `GENERAR EDICIÓN`. Worker: `FlowStudioWorker` (pid 16264).

| pedido | trabajo | worker | fichero real | guardado en historial | tarjeta |
|---|---|---|---|---|---|
| 9:16 | `8ba9be850e2ede1f` | `OK 215KB` en 27,1 s | **768×1376** (0,5581) | `9:16`, 768×1376 | `9:16 \| 1024PX \| NANO BANANA 2 LITE` |
| 3:4 | `a61b8b27506defaf` | `OK 129KB` en 31,2 s | **896×1200** (0,7467) | `3:4`, 896×1200 | `3:4 \| 1024PX \| NANO BANANA 2 LITE` |

- Capturas (lo que muestra cada una, sin adornos):
  - `02-formulario-916.png`: el formulario **desplazado a la parte inferior** (prompt escrito y
    upscaler), con la tarjeta de prueba 3:4 ya en el historial. **No enseña el selector de formato.**
  - `03-generando-916.png`: botón en `PROCESANDO… | disabled=true` durante la generación 9:16.
  - `05-resultado-916-y-34.png`: las dos tarjetas nuevas con su etiqueta
    (`3:4 … NANO BANANA 2 LITE` a las 19:54:06 y `9:16 … NANO BANANA 2 LITE` a las 19:52:39) y el
    selector de modelo FLOW con NANO BANANA 2 LITE activo.
  - `04-formulario-34.png`: el formulario inferior con el prompt de la prueba 3:4 y las tarjetas en
    el historial; **tampoco enseña el selector de formato**.
  - El estado del selector (`9:16` con `aria-pressed="true"`, `3:4` tras pulsarlo) se comprobó por
    DOM en la misma sesión y está acreditado en las capturas del verificador
    `verificador/02b-formato-916.png` y `verificador/02c-modelo-lite.png`.
- Consola: **0 errores**, 2 warnings preexistentes (Tailwind CDN y Babel en el navegador).
- Recarga: las dos tarjetas siguen con su formato (`06-tablet-768.png` a 768 px y
  `07-movil-393.png` a 393 px; `scrollWidth` = 768 y 393, sin scroll horizontal).
- Limpieza: las dos pruebas se borraron con el botón de la app. `history.php?action=list` vuelve a
  **108** elementos, `lhqu8d` y `76bfpe` ausentes y sus ficheros **HTTP 404** (con `?cb=` nuevo).

## Operación

- Las tareas `FlowStudioWorker` y `UisFlowAgent` se **desactivaron** mientras la sonda usaba el
  perfil de Chrome y se **volvieron a habilitar** al terminar; cola con `worker: true`, `pending: 0`.
- Las sondas quedan en `E:\herramientas\google-flow\` (`probe_ratio_opciones.py`,
  `probe_set_ratio.py`, `probe_menu_ratio.py`, `probe_verificar_ratio.py`) y no gastan puntos: no
  llegan a enviar prompt.

## Hallazgo abierto (no tocado)

`tools/flow-agent/flow_provider/configure.py` (agente de Unified Image Studio en este mismo PC, con el
**mismo perfil de Chrome**) sigue usando `[role="radio"]:has-text("9:16")`. No falla: genera 16:9 y la
app lo etiqueta como 9:16. Se puede portar el mismo arreglo, con su propia verificación. Anotado en
`tools/memoria/pendientes.md`.

En el **mismo worker** de `editar_generar`, `select_video_mode` sigue buscando los radios viejos para
la proporción del vídeo (pendiente ya anotado el 2026-12-10). No afecta a la imagen, que es el
encargo; no se ha tocado.

## Verificación independiente (`verificador/`)

Segundo contexto, sin autoría compartida: `verificador/INFORME.md`.

- **PASS — 93,7/100** (truncado). A1–A6: 9,5 / 9,8 / 9,4 / 9,3 / 9,1 / 9,2.
- Reprodujo hashes, código, los 4 FAIL del log, la sonda de las 5 proporciones (parando y
  restaurando las tareas programadas) y **una generación 9:16 propia** por la cola real: trabajo
  `12b5716351c5e1c9` OK en 34,5 s, entrada `e6r2wu` a 768×1376 (0,5581), borrada después (historial
  108, fichero 404). Confirmó que la app sigue en `66b70ac5` y que el JS y el `index.html` servidos
  son idénticos a `HEAD`.
- Defecto Menor D1 (documental, ya corregido en este informe): los pies de foto de las capturas del
  autor y el `exit 1` de la sonda por el 21:9 intencional.
- No reproducido al 100 % por el verificador: el `opacity: 0` del menú cerrado (no queda copia del
  `configure.py` anterior al arreglo; está corroborado por `worker/salida.json` y `worker/traza2.txt`).
