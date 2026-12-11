# «Elimina el fondo» con NANO BANANA 3 — por qué no lo hacía y qué se cambió (2026-12-11)

## Lo que se vio

En `apps/editar_generar` (Editar Imagen, NANO BANANA 3, formato 3:4, instrucción **«elimina el
fondo»**) el resultado (`i4g78r`, 1050×1400, 20:09) fue el perro **sobre un fondo gris de estudio**:
el fondo no se eliminó. En la app de Flow, con la misma foto y la misma instrucción, salió un
recorte con fondo transparente (`elimina_el_fondo_096fe9e7.png`, 756×1344, PNG RGBA, 49 % de píxeles
transparentes).

## Causas (dos, encadenadas)

1. **La app imponía el estilo por defecto a toda edición.** `handleGenerate` quitaba el sufijo del
   estilo por defecto (Fotorrealismo Ultra) solo cuando había **imagen de referencia** (arreglo del
   2026-12-10). Al editar una sola imagen, el prompt que viajaba a Flow era:
   `elimina el fondo. Hyper-photorealistic image, ultra-detailed skin and material textures, natural
   true-to-life lighting, shot on a professional full-frame camera with razor-sharp focus, no
   artistic filters, no digital artifacts. Formato 3:4.`
   Ese sufijo redefine la escena: el modelo rehace una foto de estudio con fondo gris en vez de
   recortar. (Y el worker antepone «Usando la imagen adjunta como referencia, genera…», que refuerza
   la idea de «recrear» frente a «editar».)
2. **El worker aplastaba la transparencia.** `compress()` hacía `im.convert('RGB')` y guardaba JPEG
   siempre: aunque Flow devolviera un PNG con alfa (lo hace con Nano Banana 3), el recorte se
   perdía y el historial guardaba un JPEG opaco.

## Fondo blanco vs transparente (repregunta del usuario)

El usuario pegó en la app el prompt que le dio Gemini:

> Remove the background completely, **leaving a pure solid white background (#FFFFFF)**. Isolate the
> woman in the foreground while keeping her exact facial features, expression, skin texture, clothing,
> and every fine curl of her hair intact. Clean, sharp edges without halos or background artifacts.

Ese prompt **pide un fondo blanco sólido**: la app lo cumplió. Resultado del usuario (`w1hhf`):
JPEG 1050×1400, esquinas `(255,255,255)` — blanco puro, opaco.

Con el mismo modelo y la misma foto, pidiendo alfa:

| Prompt | Fichero | Medición |
|---|---|---|
| su prompt («pure solid white background») | `history_store/w1hhf.jpg` | JPEG RGB, esquinas **255,255,255** |
| «…leaving it fully transparent (alpha channel, no white or coloured fill)…» | `nb3-transparente.png` | **PNG RGBA 1050×1400, 52,5 % transparente** |
| «elimina el fondo. Formato 3:4.» | `nb3-fondo.png` | **PNG RGBA 1050×1400, 49,2 % transparente** |

Conclusión: no es un fallo de la app ni del modelo. **La transparencia depende del prompt**; un prompt
que fija el color de fondo produce un fondo opaco de ese color.

## ¿Es de verdad Nano Banana 3?

Sí, y ahora queda probado en el log y blindado en el código:

- `probe_modelo.py` (sonda real, sin generar): el menú de Flow tiene **3 modelos** —`🍌 Nano Banana 2
  Lite`, `🍌 Nano Banana 2.1`, `🍌 Nano Banana 3`— y el chip del panel queda en **`🍌 Nano Banana 3`**
  al pedirlo (`chip-Nano-Banana-3.png`). «Nano Banana 2» se resuelve al alias `2.1`.
- `worker.log` del trabajo real `f9b0e43bac4a96a2`: `modelo ya aplicado: 🍌 Nano Banana 3
  crop_portrait x1` (línea nueva de `log_modelo()`), y el resultado es un PNG con alfa — cosa que
  Nano Banana 2 / 2 Lite **no** hacen (devuelven blanco opaco).
- `_select_model` ahora **verifica** el modelo en el chip, reintenta 3 veces y **falla** si no
  coincide: nunca más se generaría con otro modelo y se etiquetaría con el pedido.
- **Hallazgo:** `Nano Banana Pro` ya **no existe** en Flow. La app sigue ofreciendo NANO BANANA PRO;
  ahora falla con un error explícito («no aplicado por Flow… válidos: [3, 2 Lite, 2]») en vez de
  devolver una imagen de otro modelo. Retirarlo del selector requiere permiso del usuario (catálogo
  canónico).

## Cambios

### App — `apps/editar_generar/app.20261205b.js` (commit `c7227437`, `index.html` a `?v=20261211a`)

```js
// antes
const effectiveStyleSuffix = (mode === 'remix' && remixRef && styleIsDefault) ? eraSuffix : styleSuffix;
// ahora
const effectiveStyleSuffix = (mode === 'remix' && styleIsDefault) ? eraSuffix : styleSuffix;
```

El estilo por defecto ya no se impone en **ninguna** edición; si el usuario elige un estilo a mano
(o una era) se sigue aplicando. El resto de la app no se toca.

### Worker — `E:\herramientas\google-flow\flow_studio_worker.py` (fuera del repo)

`compress()` conserva **PNG con alfa** cuando la imagen trae transparencia real (redimensionada a
≤1400 px y optimizada); si no, sigue en JPEG como antes. La cola ya sabía guardar y servir PNG
(`sniff_ext`), y la app ya lo pintaba: no hizo falta tocar `flow_queue.php` ni `history.php`.

## Verificación (ronda 1, cifras de ese momento; la ronda 2 va aparte)

| Qué | Cómo | Resultado |
|---|---|---|
| Prompt que manda la app | captura del POST a `flow_queue.php` con `fetch` instrumentado | **`elimina el fondo. Formato 3:4.`** (sin sufijo), modelo `Nano Banana 2 Lite`, ratio `3:4`, 1 referencia |
| Recorte real con NANO BANANA 3 | trabajo `c521162c60b5ae76` en la cola real, mismo prompt | **PNG RGBA 1050×1400, 49,2 % transparente, 1.703 KB** → `nb3-fondo.png` |
| La cola sirve el PNG | `flow_queue.php?action=img&id=…` | `Content-Type: image/png`, 1.752.808 B |
| La app entiende el PNG | `FlowClient.imageToDataUrl()` + `HistoryManager.save()` en la página real | `data:image/png;base64,iVBORw0KGg…` → guardado como `history_store/pngtest1.png`, servido `image/png`, alfa 49,2 % |
| Despliegue | `index.html` y JS servidos con `?cb` nuevo | `?v=20261211a` (ronda 1); el JS servido tiene `mode === 'remix' && styleIsDefault` y ya no tiene `remixRef && styleIsDefault` |
| Sin regresión en el camino de API | lectura del bloque `finalPrompt` (transform) + plantilla intacta | la instrucción del usuario sigue viajando (`fullStylePrompt` = «elimina el fondo») |
| Limpieza | historial y ficheros | total **109** en ese momento (después 111 por dos altas del usuario), `pngtest1` y `wpmd2` ausentes, sus ficheros **404** |

Capturas: `01-formulario-elimina-fondo.png` (formulario con 3:4 y NANO BANANA 3 activos),
`03-historial-con-png.png` (tarjeta con el PNG transparente), `04-regresion-api.png` (prueba de API
abortada al cerrar el navegador; no llegó a guardar nada), `nb3-fondo.png` (recorte real).

## Ronda 2 — tras la verificación independiente (REWORK 78,0)

El verificador reprodujo el arreglo funcional y encontró un defecto **bloqueante preexistente** y
tres menores. Corregido todo:

### 1. Bloqueante — token de la cola en claro en un repo público

- `apps/flow_studio/flow_queue.php` y `apps/flow_studio_hoola/flow_queue.php` llevaban
  `const QUEUE_TOKEN = '…'` en texto plano. El repositorio es público, así que cualquiera podía
  reclamar trabajos (devuelve prompt y referencias en base64), completarlos o marcarlos fallidos.
- **Arreglo:** el repo guarda solo el **SHA-256** (`const QUEUE_TOKEN_SHA256` + `token_ok()`, que
  compara `hash('sha256', $token)`). El token en claro vive solo en el PC del worker, en
  `E:\herramientas\google-flow\.private\queue_token.txt` (ignorado por git), y el worker lo lee de
  `FLOW_QUEUE_TOKEN` o de ese fichero (si falta, escribe el motivo en `worker.log` y no arranca).
- **Rotación verificada:** token antiguo → **HTTP 403 `Token no válido`**; token nuevo → **HTTP 200**;
  trabajo real `9d4223209411ef2d` completado con el token nuevo (PNG RGBA 1050×1400, 1.235 KB).
  `git grep del prefijo del token` ya **no devuelve nada**.
- Para rotar en el futuro: token nuevo en `.private/queue_token.txt`, nuevo hash en los dos
  `flow_queue.php`, push y reiniciar el worker.

### 2. Medio (D2) — la sonda del modelo era anterior al código final

Re-ejecutada contra el código final y guardada con sello de hashes: `probe_modelo-salida-final.txt`
(`configure.py` `ACE10C07B5D5490CBC13C478EF52E47B26C5A5B7286069D09376116EE1FD09A6`, worker
`0B7F34F6EADEB304EA6258FA8A1B8C433F6F6188F12DD6D4BA4DFD5348EC410C`). Lista los **3** modelos y el
error de PRO cita los 3 válidos: `['Nano Banana 3', 'Nano Banana 2 Lite', 'Nano Banana 2']`.

### 3. Menor (D3) — el historial daba 111, no 109

Al cerrar la verificación había **111** porque el usuario generó dos imágenes legítimas
(`w1hhf` 20:38:04 y `7n029t` 20:50:51, esta última ya en PNG). Los ids de prueba (`pngtest1`,
`wpmd2`, `lhqu8d`, `76bfpe`) siguen ausentes y con 404.

### 4. Menor (D4) — la tarjeta rotulaba «Fotorrealismo Ultra» sin haberse aplicado

La app guarda ahora el estilo **aplicado**: al editar con el estilo por defecto (que no se inyecta)
la tarjeta dice `Original`. `index.html` sube a **`?v=20261211b`**.

### 5. Regresión encontrada de paso y corregida

El trabajo `80b8320368745a82` (21:00:50) falló con el error de proporción: al cambiar de modelo, el
menú de modelos seguía cerrándose con su overlay encima y el clic del formato caía en él. Ahora
`_select_model` espera a que el menú cierre (`_menu_modelos_abierto`) y `_abrir_menu_ratio` cierra
cualquier otro menú antes de pulsar. Secuencia de estabilidad `probe_ratio_secuencia.py` (7
combinaciones modelo+formato, sin generar): **7/7 OK**.

## Límites que se declaran

- **NANO BANANA 3 está protegido por contraseña** en la app (`model-gate`), así que la generación
  con NB3 se hizo **por la cola** con el prompt exacto que construye la app, no desde su formulario.
  El formulario se probó con NANO BANANA 2 LITE (sin contraseña), que **no emite alfa**: devuelve un
  recorte con fondo blanco opaco (`wpmd2`, 896×1200). La transparencia es de NB3.
- Una prueba de API (`IMAGE 2 LOW`) se cortó al cerrar el navegador en el 62 %; no creó entrada en
  el historial (total 109 en ese momento) pero pudo consumir una llamada al proxy.
- El worker vive fuera del repo y contiene el token de la cola: **no se copia al repositorio**. El
  cambio queda documentado en `tools/memoria/errores.md`.
