---
name: crear
description: "Meta-skill que orquesta la creación completa de apps/webs premium Antigravity. Invoca planificación, diseño, código, historial server-side, auditoría y despliegue automáticamente. Activar cuando el usuario pida crear una app, web o herramienta nueva."
---

# CREAR — Orquestador de Apps Premium

Si el encargo afecta a una app o web existente, incluso mediante dependencias compartidas, aplica primero `skills/SKILL_EDICION_EN_COPIA.md`. Trabaja sobre la copia aislada hasta la aprobación expresa de Antonio. El despliegue automático no autoriza cambiar el original.

## Objetivo

Actuar como Director de Producto que coordina las skills especializadas para garantizar un resultado **Premium** en cada app creada.

## ⚠️ Reglas de Oro

1. **Idioma español estricto**: NUNCA generar texto ni audio en otro idioma. Todo prompt a IA debe incluir: *"todo texto o audio generado debe estar obligatoriamente en español."*
2. **No regenerar desde cero**: si hay archivos base, modificarlos quirúrgicamente (ver `cirujano-codigo-produccion`).
3. **Bloque de modelos de imagen**: usar el selector canónico de `apps/fusion_triple` (11 modelos, 4 grupos): `OPENAI` (`IMAGE 2 LOW`, `SUNBURST`, `FLARE`), `MICROSOFT` (`FLASH`, `PRO`), `FLUX` (`FAST`, `QUALITY`) y `FLOW` (`NANO BANANA 2 LITE` activo, `NANO BANANA 3`, `NANO BANANA 2`, `PRO`, gratis) **en todas las apps**. Cabecera
`Modelo IA Calidad / Precio`. Si la app no tiene conector Flow propio, cargar
`/apps/_shared/flow-models-bridge.20261210.js`; no dejes el selector en 7. **Excepción:** `apps/fusion_triple` arranca con `flux-quality` por petición expresa. Mapeo: `openai-image-2-low` → `gpt-image-2`/`low`; `openai-image-2-6-sunburst`/`-flare` → `gpt-image-2.6-*`/`max`; `mai-flash`/`mai-pro` → `microsoft/mai-image-2.7-flash`/`microsoft/mai-image-2.7`; `flux-fast`/`flux-quality` → `black-forest-labs/flux-3-1-image`/`low|high`; los 4 `flow-nano-banana-*` van por la cola del PC, no por proxy. Los 6 API de pago llevan compuerta; `openai-image-2-low` y Flow son libres. Aliases antiguos (`openai-medium`, `gemini-*`, `qwen-pro`, etc.) solo para historial. La edición OpenAI va por `/v1/images/edits` (multipart) y sin `response_format`. No añadir proveedores ni conservar selectores anteriores. Para apps de solo texto o descripción de imágenes, el modelo es `xiaomi/mimo-v2.6-pro` (OpenRouter).
4. **Verificación real en navegador (OBLIGATORIA)**: antes de dar una app o una edición por terminada, recórrela entera en Chrome como lo haría el usuario (clics, navegación, formularios, subida, **descarga y generación de ficheros, los `.json` incluidos**, errores, consola y recarga). Una descarga se comprueba viendo el fichero en disco y validando su contenido. No basta con leer el código, ni con el diff, ni con comprobar el HTML servido: si no lo has probado en el navegador, no está verificado.
5. **Cumplimiento literal de la skill maestra (OBLIGATORIO)**: repasa `skills/SKILL_MAESTRA.md` y esta skill punto por punto (Fases 4 y 5 y checklist de salida incluidas) antes de entregar. Si un paso obligatorio no se ha cumplido, dilo y complétalo; nunca lo maquilles.
6. **Gate `autocalidad-90` (OBLIGATORIO)**: ninguna app/web se entrega sin autoevaluación de todos los roles, verificación independiente y PASS ≥ 90,0; si queda una mejora asequible o algo no verificable, se corrige o se declara BLOCKED. Protocolo completo: `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md`.

## 🧠 Skills integradas

Al activar `crear`, se invocan automáticamente:

| Skill | Para qué |
|-------|----------|
| `planificacion-pro` | Planificar antes de codificar |
| `brainstorming-pro` | Refinar ideas vagas |
| `style-guide-antigravity` | Aplicar diseño Neon Glassmorphism |
| `analista-visual-pro` | Prompts de imágenes si la app lo requiere |
| `arquitecto-backend-php-hostinger` | Configurar proxy.php y las claves del `.htaccess` raíz |
| `history-server` | Historial persistente server-side |
| `capturas-verificacion` | Medir la geometría real en Chrome y entregar capturas del antes/después |
| `auditor-lighthouse-accesibilidad` | Control de calidad final |
| `autocalidad-90` | Puerta de calidad: autoevaluación, verificación independiente y PASS ≥ 90,0 antes de entregar |
| `publicar-git` | Publicar: commit aislado por rutas, push a `main` y verificación del despliegue |

---

## Workflow de Creación (6 pasos)

### Paso 1: Entender y Pulir

Analizar la petición del usuario:
- *Si es vaga* → usar `brainstorming-pro` para ofrecer 3 opciones de enfoque (A, B, C).
- *Si es compleja* → usar `planificacion-pro` para listar fases antes de escribir código.

### Paso 2: Diseño del Sistema

Definir estructura técnica según el estándar **Antigravity**:

```text
apps/<nombre-app>/
├── index.html              ← Frontend principal
├── app.js                  ← Lógica (React/Babel o vanilla JS)
├── app.css                 ← Estilos (Neon Glassmorphism)
├── proxy.php               ← Backend seguro (claves solo del entorno)
├── history.php             ← API de historial server-side
├── history-manager.js      ← Cliente JavaScript para historial
└── history_store/          ← Datos de historial (auto-creado, NO versionado)
```

Las claves NO viven en la app: van con `SetEnv` en el `.htaccess` raíz de Hostinger.

### Paso 3: Ejecución (Scaffolding)

Generar archivos en `e:/ANTIGRAVITY/apps/<nombre-app>/`:

1. **`proxy.php`**: Resolver las claves solo desde el entorno (ver `arquitecto-backend-php-hostinger`). Nunca crear un fichero de claves local.
2. **`history.php` + `history-manager.js`**: Copiar de `history-server/resources/`.
3. **`index.html`**: Con dependencias a CSS del `style-guide-antigravity`.
4. **`app.css`**: Importar `base.css` y `components.css`. Inyectar estilos extra si necesario.
5. **`app.js`**: Implementar la lógica acordada en Paso 1.

### ⚠️ Estándar UX: Estado "PENSANDO" (OBLIGATORIO)

Cada botón que llame a la IA debe implementar:

```jsx
<button disabled={isGenerating} className="...">
    {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
    {isGenerating ? 'PROCESANDO...' : 'GENERAR'}
</button>
```

### ⚠️ Loading Overlay 3-Ring (OBLIGATORIO)

**HTML/CSS puro:**
```html
<div class="loading-overlay hidden" id="loadingOverlay">
    <div class="spinner-triple">
        <div class="ring ring-1"></div>
        <div class="ring ring-2"></div>
        <div class="ring ring-3"></div>
    </div>
    <p class="loading-text">IA Generando Obra Maestra...</p>
</div>
```

**React/JSX:**
```jsx
{isProcessing && (
    <div className="loading-overlay">
        <div className="spinner-triple">
            <div className="ring ring-1"></div>
            <div className="ring ring-2"></div>
            <div className="ring ring-3"></div>
        </div>
        <p className="loading-text">IA Generando Obra Maestra...</p>
    </div>
)}
```

### ⚠️ Historial Persistente Server-Side (OBLIGATORIO)

Toda app que genere contenido debe usar `history-server` con PHP:

```javascript
// Usar HistoryManager con historial PHP en servidor
const hm = new HistoryManager('nombre_app');
await hm.load();

const addToHistory = async (result) => {
    await hm.save({ type: 'image', data: result });
};
```

El sistema `history-server` proporciona:
- Sin límite de 5MB
- Accesible desde cualquier navegador
- Datos en servidor, no en el dispositivo

### ⚠️ Lightbox/Zoom (OBLIGATORIO para apps de imágenes)

```css
.result-card img { cursor: zoom-in; transition: transform 0.3s ease; }
.result-card:hover img { transform: scale(1.02); }

.lightbox {
    position: fixed; inset: 0;
    background: rgba(0, 0, 0, 0.9);
    backdrop-filter: blur(10px);
    z-index: 30000;
    display: flex; align-items: center; justify-content: center;
}
.lightbox.hidden { display: none; }
#lightbox-img { max-width: 90%; max-height: 80vh; object-fit: contain; cursor: zoom-out; }
```

**Zoom con la rueda (OBLIGATORIO, no opcional):** copiar `apps/_shared/lightbox-zoom.js` a la
carpeta de la app y cargarlo antes de `</body>`:

```html
<script src="lightbox-zoom.js?v=20261025" defer></script>
```

Añade zoom continuo con la rueda (1x–8x, anclado al cursor), arrastre para moverse (limitado a los
bordes de la imagen, y con el `<img>` en `draggable="false"` para que el arrastre nativo no se coma
el gesto), clic sin arrastrar para cerrar y volver al historial, pellizco en táctil, y
restablecimiento automático al cerrar. Se engancha solo al lightbox que ya exista: no hay que
reescribir `openLightbox`. Detalle y comprobación en `skills/SKILL_MAESTRA.md` §3c-bis.

### Paso 4: Revisión Visual y Funcional (OBLIGATORIO)

1. Abrir `index.html` en navegador.
2. Verificar Glassmorphism, estado "PROCESANDO...", spinner, lightbox.
3. Verificar que no hay errores rojos en consola.
4. Corregir inmediatamente si algo falla.
5. Medir la geometría real en Chrome (`capturas-verificacion`): anchos de contenedor, número de líneas, desbordes y recortes, en escritorio, tablet y móvil. Anotar la medida **antes** y **después** del cambio.
6. Guardar una **imagen comparativa antes/después** etiquetada en `tools/`, y la captura de la URL desplegada cuando el cambio se publique.
7. Borrar el banco de pruebas y los perfiles temporales al terminar.

### Paso 5: Auditoría Final (OBLIGATORIO)

Ejecutar `auditor-lighthouse-accesibilidad` completo:
- Rendimiento (7 items) → SEO (11 items) → Contraste → Teclado → Imágenes → Formularios → Contenido Dinámico
- Corregir todos los problemas antes de entregar.
- Incluir reporte en la entrega final.

### Paso 6: Sincronización con GitHub (OBLIGATORIO)

Aplica la skill **`publicar-git`** (`skills/SKILL_GIT_PUBLICAR.md`): commit aislado por rutas
explícitas, push a `main` y verificación del despliegue. Nunca `git add .`, `git add -A`,
`git commit -a` ni `-am`: arrastran trabajo ajeno o a medias.

1. `git remote -v`
2. Si existe remoto:
   - `git add -- <rutas del encargo>` (solo rutas nuevas o modificadas del encargo)
   - `git commit -m "feat: creación de <nombre-app>" -- <rutas del encargo>`, o
     `tools/commit-aislado.ps1 -Mensaje "..." -Rutas ...`
   - `git show --name-only --pretty=format: HEAD` → debe listar solo las rutas del encargo
   - `git pull --rebase origin main` solo si el push se rechaza y no hay cambios ajenos
   - `git push origin main`
   - `git log --oneline origin/main..HEAD` vacío y comprobación de la versión servida en producción

---

## Inputs

- "Quiero una web para..."
- "Crea una app que..."
- "Necesito un generador de..."

## Output

- Carpeta del proyecto lista en `apps/<nombre-app>/`.
- `proxy.php` que resuelve las claves solo desde el entorno del servidor.
- `history.php` + `history-manager.js` para historial server-side.
- Confirmación de sincronización con GitHub.
- Capturas adjuntas en la respuesta: la comparativa antes/después en una sola imagen y la captura de la URL desplegada, junto a la tabla de medidas. El resultado visual se **enseña**, no se describe.
- Reporte de auditoría Lighthouse + Accesibilidad.
