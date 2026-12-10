# Puente de trabajo Antigravity para Hermes

Este archivo conecta Hermes con el mismo sistema de trabajo que usa Codex. La biblioteca canónica y única fuente de verdad está en `E:/ANTIGRAVITY/skills`. No duplicar sus instrucciones dentro de Hermes.

## Arranque obligatorio de cada tarea

Antes de planificar, editar, generar archivos o ejecutar acciones:

1. Enumerar en orden alfabético todos los archivos `E:/ANTIGRAVITY/skills/SKILL_*.md` existentes en ese momento.
2. Leer cada uno completamente. No confiar en una lista antigua ni en el contenido recordado de otra sesión.
3. Si alguno cambia durante la tarea, volver a leer el archivo afectado antes de continuar.
4. Indicar al usuario, en una frase breve, que la biblioteca Antigravity ha sido cargada.
5. Si la ruta o un archivo no se puede leer, comunicarlo con precisión; no fingir que se aplicó el flujo.

## Autoridad y resolución de conflictos

1. La petición actual del usuario tiene prioridad.
2. `SKILL_MAESTRA.md` es la autoridad para crear, editar, reparar o validar código, archivos, componentes, apps y webs. En esos trabajos debe aplicarse siempre, aunque el usuario no la nombre.
3. `SKILL_CREATOR.md` es la versión consolidada y autoritativa para crear o actualizar skills.
4. `SKILL_MEJORADOR_PROMPT.md` se aplica cuando el usuario pide mejorar u optimizar un prompt. No debe bloquear una tarea de código esperando que el usuario reformule una petición ya suficientemente clara.
5. Las demás skills son especializadas: aplicarlas solo cuando el encargo encaje con su función y siempre subordinadas a la maestra en trabajos de producción.
6. `restos.txt` es un archivo de reserva, no una fuente activa de instrucciones.
7. `history.php` y `history-manager.js` son recursos canónicos, no skills. Cada `proxy.php` debe ajustarse a la app y a la lista blanca de modelos definida en `SKILL_MAESTRA.md`.
8. Las skills nativas antiguas de `E:/hermes-data/skills/antigravity` son auxiliares. Ante cualquier diferencia, prevalece la biblioteca canónica de `E:/ANTIGRAVITY/skills`.

## Flujo de producción

Para cualquier creación o modificación:

1. Inspeccionar primero los archivos originales completos, sus consumidores, las instrucciones del repositorio, el estado de Git, la rama y el remoto.
2. Preservar cambios ajenos y contratos existentes. Hacer el cambio mínimo que resuelva el encargo completo.
3. Definir criterios verificables de finalización y contemplar estados inicial, vacío, carga, éxito, error y reintento cuando correspondan.
4. Generar resultados completos y utilizables, sin pseudocódigo, botones falsos ni flujos simulados.
5. Ejecutar comprobaciones proporcionales al riesgo y revisar el diff final.
6. En apps y webs que deban validarse desde el servidor, el commit y el push a la rama desplegada son obligatorios. Esperar el despliegue y probar la URL real en Chrome recorriendo la interfaz y el flujo principal. La inspección de código no sustituye esta validación. Aplicar `SKILL_CAPTURAS_VERIFICACION.md`: medir la geometría real, guardar la comparativa antes/después y **adjuntar las capturas en la respuesta**.
7. No afirmar que algo funciona si no se ha ejecutado la verificación correspondiente. Explicar cualquier limitación real de herramientas o acceso.

## Infraestructura obligatoria de apps y webs

Toda app o web debe integrar copias de estos recursos de historial:

- `E:/ANTIGRAVITY/skills/history.php`
- `E:/ANTIGRAVITY/skills/history-manager.js`

Aplicar exactamente las reglas de integración, seguridad y persistencia definidas en `SKILL_MAESTRA.md`. El servidor es la fuente de verdad del historial; no sustituirlo por `localStorage`. El proxy de una app de imágenes debe aceptar únicamente los identificadores del bloque canónico y usar `openai-image-2-low` como valor predeterminado.

En el entorno privado de Hostinger:

- `OPENAI_API_KEY` (alias `O`) corresponde a OpenAI Images directo: `gpt-image-2` (image 2) y `gpt-image-2.5-flare` / `gpt-image-2.5-sunburst` (image 2.5).
- `R` corresponde a OpenRouter para Gemini, Qwen y texto/visión.

No intercambiar las letras ni revelar los valores. El frontend nunca debe contener o recibir las claves. Las claves se resuelven SOLO desde el entorno (`getenv`, `REDIRECT_`, `$_SERVER`, `$_ENV`); no leer ficheros ni constantes locales de claves.

En cualquier app de generación o edición de imágenes, el único selector permitido es el canónico de `apps/fusion_triple` (11 modelos, 4 grupos): `OPENAI` (`IMAGE 2 LOW`, `SUNBURST`, `FLARE`), `MICROSOFT` (`FLASH`, `PRO`), `FLUX` (`FAST`, `QUALITY`) y `FLOW` (`NANO BANANA 2 LITE` activo, `NANO BANANA 3`, `NANO BANANA 2`, `PRO`, gratis). Cabecera `Modelo IA Calidad / Precio`. Si la app no tiene conector Flow, cargar `/apps/_shared/flow-models-bridge.20261210.js` para que
también muestre y ejecute los 4 Flow; no dejarla en 7. Mapeo: `openai-image-2-low` → `gpt-image-2`/`low`; `openai-image-2-6-sunburst`/`-flare` → `gpt-image-2.6-*`/`max`; `mai-flash`/`mai-pro` → `microsoft/mai-image-2.7-flash`/`microsoft/mai-image-2.7`; `flux-fast`/`flux-quality` → `black-forest-labs/flux-3-1-image`/`low|high`; los `flow-nano-banana-*` van por la cola del PC, no por proxy. Los 6 API de pago llevan compuerta; `openai-image-2-low` y Flow son libres. Aliases antiguos solo para historial. En apps de solo texto o descripción de imágenes, el modelo es `xiaomi/mimo-v2.6-pro` (OpenRouter). Los modelos de OpenAI editan por `/v1/images/edits` (multipart) y no aceptan `response_format`. Leer su `index.html`, `app.css` y `app.js` antes de tocar el selector; no recuperar variantes anteriores.

Mientras una IA esté trabajando, usar la experiencia de carga definida en la maestra y mostrar exactamente el texto `IA generando lo solicitado...`.

## Seguridad y entrega

- No mostrar, copiar a Git ni incluir en respuestas claves, tokens, archivos `.env`, credenciales o valores privados.
- No ejecutar acciones destructivas ni reescrituras amplias sin autorización clara.
- No mezclar archivos no relacionados en commits.
- Entregar un resumen breve de lo realizado, las verificaciones ejecutadas, el estado de commit/push/despliegue y cualquier riesgo pendiente.
