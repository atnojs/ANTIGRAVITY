# Fusión Triple IA — selector con los 7 modelos de Editar/Generar

**Fecha:** 2026-12-05 · **App:** `apps/fusion_triple/` · **Commit:** `c8db7d97`
**Producción:** <https://atnojs.es/apps/fusion_triple/> · **Estado:** desplegado por el webhook incremental y verificado.

## Qué se cambió

El selector de `fusion_triple` tenía 15 opciones (OPENAI 2.5, GEMINI, QWEN, IMAGE 2 y FLOW). Ahora
muestra **solo los 7 modelos del catálogo de `apps/editar_generar`**:

| Grupo | Modelo | ID |
|---|---|---|
| OPENAI | IMAGE 2 LOW | `openai-image-2-low` |
| OPENAI | SUNBURST | `openai-image-2-6-sunburst` |
| OPENAI | FLARE | `openai-image-2-6-flare` |
| MICROSOFT | FLASH | `mai-flash` |
| MICROSOFT | PRO | `mai-pro` |
| FLUX | FAST | `flux-fast` |
| FLUX | QUALITY | `flux-quality` |

Archivos:

- `index.html`: 7 botones en 3 columnas + `app.20261205c.js?v=20261205c`.
- `app.20261205c.js` (nuevo, copia del anterior): etiquetas nuevas, aliases de historial,
  resolución desactivada para MAI y nota de FLUX 1K/2K/4K. El fichero anterior se conserva para
  HTML cacheado.
- `proxy.php`: usa el catálogo local `image-models.php` (mismo contrato que `editar_generar`) y
  `APP_VERSION = 20261205-fusion-triple-3`.
- `image-models.php` (nuevo): catálogo de 7 modelos + aliases de historial, con OpenAI,
  `openrouter_image` (MAI/FLUX), resolución y edición con dos referencias.

Se conservan el conector y el indicador de Flow, y las etiquetas de Flow del historial antiguo,
pero **Flow ya no aparece como modelo seleccionable**.

## Verificación en producción

- **Selector:** 7 `[data-model]`, grupos `OPENAI`, `MICROSOFT`, `FLUX`; 0 botones `flow-*`; 6
  candados y `IMAGE 2 LOW` libre; `1280` y `393` px sin scroll horizontal. Capturas
  `23-fusion-produccion-selector.png`, `25-fusion-produccion-393.png`.
- **Consola:** 0 errores, 0 warnings.
- **Proxy:** `GET proxy.php` → **200**, `version = 20261205-fusion-triple-3`, catálogo con los 7
  IDs nuevos.
- **Generación UI (IMAGE 2 LOW):** se subieron Imagen A `480×640` (3:4) e Imagen B `512×512`;
  resultado **896×1184 px**, AR auto 3:4, 14 s, tarjeta en «Resultados generados». Captura
  `24-fusion-produccion-resultado.png`. La tarjeta de prueba se borró del historial después
  (quedan las 6 reales del usuario).
- **Backend MAI FLASH:** `POST proxy.php` con dos referencias → **200**, `success=true`,
  `provider=openrouter`, PNG, 22,9 s.
- **Backend FLUX FAST:** `POST proxy.php` con dos referencias → **200**, `success=true`,
  `provider=openrouter`, **866×1154 px**, 14,4 s.
- **Despliegue:** push `c8db7d97` → webhook GitHub **200**; `index.html` y `app.20261205c.js`
  servidos con hash LF-normalizado idéntico al local.

## Límites declarados

1. `SUNBURST` y `FLARE` (OpenAI 2.6) están en el selector y en el catálogo, pero no se ha ejecutado
   una generación real con ellos en esta app: son de pago alto (~$0,21/imagen) y están bloqueados
   por la compuerta. El camino OpenAI (`ft_generate_openai_exact`) sí está probado con IMAGE 2 LOW,
   y el catálogo es el mismo que ya validó `editar_generar`.
2. Los 6 modelos de pago están protegidos por `model-gate`; la prueba de UI con ellos requiere la
   contraseña del propietario.
3. El bloque «Cantidad (solo Flow)» queda desactivado al no haber modelos Flow en el selector; es
   un resto de la UI anterior, no afecta a la generación (1 imagen por solicitud).
4. El indicador `FLOW CONECTADO` sigue visible por compatibilidad con el historial antiguo.

## Autoevaluación del autor (A1–A10)

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,0 | 9,5 | 9,5 | 9,5 | 9,5 | **94,5** |

- **A1** 9,5: el selector y el catálogo quedan exactamente con los 7 modelos de `editar_generar`.
- **A2** 9,5: UI + generación IMAGE 2 LOW + backend MAI FLASH y FLUX FAST; catálogo del proxy correcto.
- **A3** 9,5: producción real, 3 anchos, consola, webhook y hashes.
- **A4** 9,5: solo se tocaron los 4 archivos de la app; sin secretos; catálogo local separado.
- **A5** 9,5: límites declarados (SUNBURST/FLARE sin generar, compuerta, cantidad Flow).
- **A6** 9,0: queda la mejora de actualizar el bloque «Cantidad» heredado y las etiquetas del gate.
- **A7** 9,5: 3 columnas, candados visibles, móvil sin desbordes.
- **A8** 9,5: proxy con catálogo local, aliases de historial y generación con dos referencias.
- **A9** 9,5: este informe y capturas.
- **A10** 9,5: cambio localizado y nombres coherentes.

**Decisión:** ENTREGO — pendiente de verificación independiente.

## Actualización 2 — «Calidad / Precio» + Flow gratis

**Commit:** `e6b5c839` · **Webhook:** delivery **200**.

- El texto **«Calidad / Precio»** pasa a ir inmediatamente después de «Modelo IA» en la cabecera
  del selector; se retira el duplicado que estaba bajo OPENAI.
- Se recuperan los **3 modelos Flow gratuitos** en una segunda fila: `flow-nano-banana-2`,
  `flow-nano-banana-pro`, `flow-nano-banana-2-lite`. No llevan candado y activan la cantidad
  1-4 y desactivan la resolución, como corresponde a la cola del PC.
- **Producción:** 10 `[data-model]` (7 API + 3 Flow), 4 grupos (`OPENAI`, `MICROSOFT`, `FLUX`,
  `FLOW`), etiqueta `MODELO IA CALIDAD / PRECIO`, 6 candados (solo API), Flow libre; consola
  0 errores; 393 px sin scroll. Capturas `27-fusion-flow-selector-prod.png`,
  `28-fusion-flow-393.png`.
- **Interacción Flow:** al pulsar `NANO BANANA 2`, se activa, el estado muestra «Flow conectado»,
  resolución desactivada y cantidad 1-4 activa.
- **Generación Flow real:** con Imagen A/B de prueba, `FLOW NANO BANANA 2` → tarjeta
  **1376×768 px**, 163 s en la segunda pasada, sin coste de API.
- **Fix AR del resultado Flow (`097fe69b`):** `generateViaFlow` guarda ahora
  `closestRatio(jpg.width, jpg.height)` en vez del ratio pedido. La tarjeta de `1376×768` muestra
  **16:9** (antes decía 3:4) y el historial guarda el AR real. Captura
  `29-fusion-flow-resultado-ar.png`.
- **Historial limpio:** se borraron por API las 9 tarjetas de prueba (6 Flux y 3 IMAGE 2 LOW) y
  la tarjeta concurrente `ft_mxam4bxx_jaztf`; quedaron las **6 originales** (04:28, 04:25, 04:19,
  04:18, 04:18, 04:15).
- **Uso real posterior:** entre las 17:57 y las 18:02 el usuario generó **5 tarjetas Flow reales**
  (3 `flow-nano-banana-pro` y 2 `flow-nano-banana-2-lite`, incluida `ft_mxapz9j0_w0y5e` a las
  18:02:04), que se conservan. El historial final tiene **11 = 6 originales + 5 del usuario**;
  **0 tarjetas de prueba**.
- **Nota de recarga:** esas 5 tarjetas se generaron desde una pestaña con el JS anterior
  (`app.20261205c.js`) y guardan AR 9:16; el código nuevo `d` guarda el AR real. Recargar la app
  para que las próximas generaciones Flow usen `app.20261205d.js`.

### Autoevaluación del delta (10 modelos + Flow + AR)

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,0 | 9,5 | 9,5 | 9,5 | 9,5 | **94,5** |

- A2 9,5: Flow real 1376×768 con AR corregido a 16:9; API low/MAI/FLUX probados.
- A5 9,5: historial verificado por API (6 originales), AR real persistido y captura del resultado.
- A6 9,0: quedan el bloque «Cantidad» heredado y los copys del gate compartido.

**Decisión:** ENTREGO — pendiente de re-verificación independiente sobre `097fe69b`.

## Actualización 3 — FLUX QUALITY por defecto

- **Commit:** `fe36a799` (app), `f793cec2` (skills/punteros).
- `index.html`: `flux-quality` es el botón `active`/`aria-pressed=true`; IMAGE 2 LOW queda
  inactivo; carga `app.20261205e.js`.
- `app.20261205e.js`: `state.selectedModel = 'flux-quality'`.
- `proxy.php`: fallback sin modelo = `flux-quality`.
- **Producción:** 10 modelos, activo `flux-quality`, `window.selectedModel='flux-quality'`,
  6 candados, nota `FLUX ajusta a 1K/2K/4K`, consola 0/0.
- **Backend:** `POST proxy.php` con `flux-quality` → **200**, 7,5 s, 866×1154, openrouter.
- **Compuerta:** FLUX QUALITY es de pago; para generar hay que introducir la contraseña. Es el
  comportamiento esperado al ser el modelo por defecto.
