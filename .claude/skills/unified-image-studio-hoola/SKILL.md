---
name: unified-image-studio-hoola
description: "Manual de uso de la app Unified Image Studio · Hoola: convierte una pregunta de Antonio («¿cómo genero…?», «¿dónde está…?», «no me sale…») en un paso a paso exacto sobre su interfaz real. Actívala con cualquier duda de manejo de esa app (generar, editar, máscara, quitar fondo, recortar, texto, logo, escenario, prenda, vídeo, biblioteca, exportar, guardar/versiones/proyectos, contraseña o compuerta de modelos) y cuando pida «explícame cómo se hace», «dame los pasos» o «¿por qué no me deja?». No sirve para modificar la app: para eso, `crear` + `cirujano-codigo-produccion`."
---

# Unified Image Studio · Hoola — puntero

## Modelos de imagen del proyecto (política vigente 2026-12-10)

**Modelo por defecto: Flow Nano Banana 2 Lite = `flow-nano-banana-2-lite`** (gratis en el PC).
Todas las apps arrancan con ese botón activo; el resto del catálogo queda disponible sin cambiar
el defecto. **Excepción:** `apps/fusion_triple` arranca con **`flux-quality`** por petición expresa
del usuario (2026-12-05).

### 7 modelos de API (proxy)

| Identificador (payload `model`) | Grupo · botón | Modelo real | `quality` | Resolución |
|---|---|---|---|---|
| `openai-image-2-low` | OPENAI · IMAGE 2 LOW | `gpt-image-2` | `low` | 512/1024/2048/4096 |
| `openai-image-2-6-sunburst` | OPENAI · SUNBURST | `gpt-image-2.6-sunburst` | `max` | 512/1024/2048/4096 |
| `openai-image-2-6-flare` | OPENAI · FLARE | `gpt-image-2.6-flare` | `max` | 512/1024/2048/4096 |
| `mai-flash` | MICROSOFT · FLASH | `microsoft/mai-image-2.7-flash` (OpenRouter) | — | 1K fijo |
| `mai-pro` | MICROSOFT · PRO | `microsoft/mai-image-2.7` (OpenRouter) | — | 1K fijo |
| `flux-fast` | FLUX · FAST | `black-forest-labs/flux-3-1-image` (OpenRouter) | `low` | 1K/2K/4K |
| `flux-quality` | FLUX · QUALITY | `black-forest-labs/flux-3-1-image` (OpenRouter) | `high` | 1K/2K/4K |

### 4 modelos Flow gratis (obligatorios en todas las apps con selector)

| Identificador (payload `model`) | Grupo · botón | Nombre en la cola | Coste |
|---|---|---|---|
| `flow-nano-banana-3` | FLOW · NANO BANANA 3 | `Nano Banana 3` | **gratis** (PC) |
| `flow-nano-banana-2` | FLOW · NANO BANANA 2 | `Nano Banana 2` | **gratis** (PC) |
| `flow-nano-banana-pro` | FLOW · NANO BANANA PRO | `Nano Banana Pro` | **gratis** (PC) |
| `flow-nano-banana-2-lite` | FLOW · NANO BANANA 2 LITE | `Nano Banana 2 Lite` | **gratis** (PC) |

- **Selector obligatorio:** 4 grupos (`OPENAI`, `MICROSOFT`, `FLUX`, `FLOW`) y 11 botones.
  Cabecera: `Modelo IA` seguido de **`Calidad / Precio`**. Primera fila: OPENAI (3),
  MICROSOFT (2), FLUX (2). Segunda fila: FLOW (4). Mínimo dos líneas, sin scroll horizontal.
- **Compuerta:** los 6 modelos API de pago llevan candado; `openai-image-2-low` y los 4 Flow
  son libres. Los Flow **no pasan por proxy**: usan la cola del PC y permiten 1-4 imágenes.
- **Todas las apps con selector deben mostrar los 4 Flow.** Si la app no tiene conector Flow
  propio, cargar el puente compartido
  `/apps/_shared/flow-models-bridge.20261210.js` (y su cliente
  `/apps/_shared/flow-client.20261210.js`): inyecta el grupo FLOW, intercepta `proxy.php` y
  devuelve la imagen en las formas `image`/`imageUrl`/`dataUrl`/`candidates`. En apps de chat que
  usan `api.php?action=chat` devuelve `respuesta`/`imagen_url`. No lo cargues en apps que ya
  tienen su propio Flow: el puente lo detecta y no duplica.
- **Orden:** de izquierda a derecha, de menor a mayor capacidad dentro de cada grupo:
  `IMAGE 2 LOW` → `SUNBURST` → `FLARE`; `FLASH` → `PRO`; `FAST` → `QUALITY`;
  `NANO BANANA 3` → `NANO BANANA 2` → `PRO` → `LITE`. El 3 va primero por ser el más nuevo
  (decisión de Antonio, 2026-12-10).
- **Edición:** los OpenAI se editan por `https://api.openai.com/v1/images/edits` (multipart) y
  **sin** `response_format`; MAI/FLUX por la Images API de OpenRouter; Flow por la cola del PC.
- **Aliases de historial:** `openai-image-2`, `openai-image-2-high`, `openai-medium`,
  `openai-high`, `openai-xhigh`, `openai-max-flare`, `openai-max-sunburst`, `gemini-2`,
  `gemini-flash`, `gemini-pro` y `qwen-pro` se resuelven a los modelos nuevos para no romper
  tarjetas antiguas, pero **no se muestran en el selector**.
- Claves solo desde el entorno (`SetEnv` del `.htaccess` raíz): `OPENAI_API_KEY` (u `O`) y `R`.
  El frontend nunca ve la clave.
- Referencias vivas: `apps/fusion_triple/` (11 modelos y Flow) y
  `apps/editar_generar/image-models.php` (catálogo API de 7). El catálogo compartido
  `apps/dibujo_lineas_copia/canonical-image-model.php` debe seguir esta misma tabla.
- **No cambies el modelo por defecto, las etiquetas ni el catálogo sin petición expresa del
  usuario.** El defecto vigente es **`flow-nano-banana-2-lite` en todas las apps**.

### Contenido completo de esta skill

El texto íntegro de esta skill vive en **`skills/SKILL_unified-image-studio-hoola.md`** (relativo a la raíz del proyecto). Léelo y aplícalo tal cual para el resto del procedimiento. Si hay que cambiar algo de esa skill, se cambia SOLO en el árbol canónico `skills/`.
