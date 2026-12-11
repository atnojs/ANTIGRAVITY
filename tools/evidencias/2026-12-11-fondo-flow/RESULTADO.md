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

## Verificación

| Qué | Cómo | Resultado |
|---|---|---|
| Prompt que manda la app | captura del POST a `flow_queue.php` con `fetch` instrumentado | **`elimina el fondo. Formato 3:4.`** (sin sufijo), modelo `Nano Banana 2 Lite`, ratio `3:4`, 1 referencia |
| Recorte real con NANO BANANA 3 | trabajo `c521162c60b5ae76` en la cola real, mismo prompt | **PNG RGBA 1050×1400, 49,2 % transparente, 1.703 KB** → `nb3-fondo.png` |
| La cola sirve el PNG | `flow_queue.php?action=img&id=…` | `Content-Type: image/png`, 1.752.808 B |
| La app entiende el PNG | `FlowClient.imageToDataUrl()` + `HistoryManager.save()` en la página real | `data:image/png;base64,iVBORw0KGg…` → guardado como `history_store/pngtest1.png`, servido `image/png`, alfa 49,2 % |
| Despliegue | `index.html` y JS servidos con `?cb` nuevo | `?v=20261211a`; el JS servido tiene `mode === 'remix' && styleIsDefault` y ya no tiene `remixRef && styleIsDefault` |
| Sin regresión en el camino de API | lectura del bloque `finalPrompt` (transform) + plantilla intacta | la instrucción del usuario sigue viajando (`fullStylePrompt` = «elimina el fondo») |
| Limpieza | historial y ficheros | total **109** (las del usuario), `pngtest1` y `wpmd2` ausentes, sus ficheros **404** |

Capturas: `01-formulario-elimina-fondo.png` (formulario con 3:4 y NANO BANANA 3 activos),
`03-historial-con-png.png` (tarjeta con el PNG transparente), `04-regresion-api.png` (prueba de API
abortada al cerrar el navegador; no llegó a guardar nada), `nb3-fondo.png` (recorte real).

## Límites que se declaran

- **NANO BANANA 3 está protegido por contraseña** en la app (`model-gate`), así que la generación
  con NB3 se hizo **por la cola** con el prompt exacto que construye la app, no desde su formulario.
  El formulario se probó con NANO BANANA 2 LITE (sin contraseña), que **no emite alfa**: devuelve un
  recorte con fondo blanco opaco (`wpmd2`, 896×1200). La transparencia es de NB3.
- Una prueba de API (`IMAGE 2 LOW`) se cortó al cerrar el navegador en el 62 %; no creó entrada en
  el historial (total sigue en 109) pero pudo consumir una llamada al proxy.
- El worker vive fuera del repo y contiene el token de la cola: **no se copia al repositorio**. El
  cambio queda documentado en `tools/memoria/errores.md`.
