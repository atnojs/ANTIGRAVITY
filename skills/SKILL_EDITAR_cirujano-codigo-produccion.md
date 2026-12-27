---
name: cirujano-codigo-produccion
description: "Activa este skill para aplicar correcciones de errores, añadir características o refactorizar archivos existentes sin destruir el código previo."
---

# Cirujano de Código y UX de Producción

**Antes de escribir**, aplica `skills/SKILL_EDICION_EN_COPIA.md`. En cualquier app o web existente, `target_file` apunta a la copia aislada durante el desarrollo y las correcciones. Facilita la URL de pruebas. Para modificar el original exige aprobación expresa de Antonio de esa versión y respaldo previo, salvo su instrucción expresa de editar directamente, que mantiene el respaldo.

## Objetivo

Aplicar correcciones, mejoras o refactorizaciones sobre archivos existentes de forma no destructiva, preservando el código funcional y modificando solo los bloques necesarios.

## Gate obligatorio `autocalidad-90`

Esta skill define cómo editar sin romper; `autocalidad-90` define cuándo se puede entregar. Antes de dar por terminado: autoevaluación A1–A10, verificación independiente del diff y PASS ≥ 90,0. Sin PASS no hay entrega; si no se puede verificar, BLOCKED. Protocolo completo: `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md`.

## Inputs esperados

- `target_file`: ruta del archivo físico que se va a modificar.
- `error_log`: mensaje de error del compilador, consola o descripción del bug. Opcional.
- `modification_request`: instrucciones de la mejora o parche a aplicar.

---

## Workflow de Edición Quirúrgica (8 pasos)

### Paso 1: Diagnóstico (Read-only)

Leer los archivos actuales. Identificar el problema.
**No tocar nada todavía.**

### Paso 2: Plan Quirúrgico

Decidir qué líneas exactas cambiar. Localizar los bloques afectados.

### Paso 3: Intervención (Edit)

Aplicar edición quirúrgica reemplazando únicamente el bloque afectado:
1. Leer el archivo completo.
2. Comprender su estructura antes de modificarlo.
3. Localizar las líneas exactas del conflicto o mejora.
4. Aplicar edición reemplazando solo el bloque afectado.
5. Conservar todo lo que ya funciona.

### Paso 4: QA Post-Operatorio (OBLIGATORIO)

**Antes de confirmar el arreglo**, verificar en navegador:
1. Abrir la app modificada.
2. Si se tocó lógica de botones/API, **pulsarlo** para verificar:
   - El botón se deshabilita al cargar.
   - Muestra spinner (`Loader2` con `animate-spin`).
   - El texto cambia a **"PROCESANDO..."**.
3. Revisar consola por errores.
4. Si falla, volver al Paso 2.

### Paso 5: Verificar Historial Persistente

**Diagnóstico rápido:**
1. Verificar la integración de `HistoryManager` en el código.
2. Si la app genera contenido y **NO tiene historial server-side** → añadir sistema `history-server`.

**Patrón a inyectar:**
```javascript
// Incluir history-manager.js
const hm = new HistoryManager('nombre_app');

// Cargar al montar
useEffect(() => {
    hm.load().then(() => setHistory(hm.getAll()));
}, []);

// Guardar resultado
const addToHistory = async (result) => {
    await hm.save({ type: 'image', data: result });
    setHistory(hm.getAll());
};

// Eliminar
const removeFromHistory = async (id) => {
    await hm.delete(id);
    setHistory(hm.getAll());
};

// Limpiar todo
const clearHistory = async () => {
    if (confirm('¿Eliminar todo el historial?')) {
        await hm.clear();
        setHistory([]);
    }
};
```

**UI requerida:**
- Panel lateral o sección con grid de items del historial.
- Botones de descarga y eliminar por item.
- Botón "Limpiar todo" con `confirm()`.
- `cursor: zoom-in` en imágenes del historial.

### Paso 6: Verificar Lightbox/Zoom

Si la app muestra imágenes generadas, añadir o verificar lightbox.

**Comportamiento requerido:**
- `cursor: zoom-in` en imágenes del historial.
- `cursor: zoom-out` en la imagen ampliada.
- Clic en cualquier parte cierra el lightbox (excepto controles de descarga).
- Tecla Escape cierra el lightbox.

**CSS:**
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

**JavaScript:**
```javascript
function openLightbox(src) {
    lightboxImg.src = src;
    lightbox.classList.remove('hidden');
}
function closeLightbox() { lightbox.classList.add('hidden'); }

lightbox.onclick = (e) => {
    if (e.target.closest('.lightbox-controls')) return;
    closeLightbox();
};
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
});
```

**Zoom con la rueda del ratón (OBLIGATORIO).** Toda app o web que muestre imágenes generadas o
editadas en grande debe permitir ampliar más con la rueda. No se reescribe el lightbox de la app:
se copia `apps/_shared/lightbox-zoom.js` junto a la página y se carga antes de `</body>`:

```html
<script src="lightbox-zoom.js?v=20261025" defer></script>
```

El módulo detecta el overlay a pantalla completa (el que ya tenga la app) y añade rueda 1x–8x
anclada al cursor, arrastre limitado a los bordes de la imagen (con el `<img>` en
`draggable="false"`, o el arrastre nativo deja de enviar `pointermove`), clic sin arrastrar para
cerrar y volver al historial, pellizco táctil y restablecimiento al cerrar. Si la app es de
versiones antiguas sin ningún visor grande, no se inventa: se avisa.

Comprobación en navegador **con ratón real**: rueda hacia arriba → la imagen crece; arrastrar →
se desplaza todo el recorrido; soltar sin mover → no cierra; clic → cierra y vuelve al historial.
Los eventos sintéticos no reproducen el arrastre nativo, así que no sirven para probar esto.
Detalle en `skills/SKILL_MAESTRA.md` §3c-bis.

### Paso 7: Auditoría Final

Si la edición afecta estructura HTML, estilos CSS o lógica de interacción, ejecutar skill `auditor-lighthouse-accesibilidad`.

> Para ediciones menores (fix de bug puntual, cambio de texto), esta auditoría es opcional.

### Paso 8: Sincronización con GitHub para una publicación autorizada

Si la copia se prueba en local, presenta su URL y espera la decisión de Antonio. Si se publica una vista previa, limita este paso a la copia aislada. Para actualizar el original aplica primero el control de aprobación y respaldo.

Aplica la skill **`publicar-git`** (`skills/SKILL_GIT_PUBLICAR.md`): commit aislado por rutas
explícitas, push a `main` y verificación del despliegue. Nunca `git add .`, `git add -A`,
`git commit -a` ni `-am`.

1. `git remote -v` (verificar remoto).
2. Si existe:
   - `git add -- <rutas del encargo>` (solo rutas nuevas; las modificadas van sin add)
   - `git commit -m "fix: descripción del cambio" -- <rutas del encargo>`, o
     `tools/commit-aislado.ps1 -Mensaje "..." -Rutas ...`
   - `git show --name-only --pretty=format: HEAD` → solo las rutas del encargo
   - `git pull --rebase origin main` solo si el push se rechaza y no hay cambios ajenos
   - `git push origin main`
   - `git log --oneline origin/main..HEAD` vacío y comprobación de la versión servida

---

## UX de carga para llamadas a IA

Cada vez que el código implique una petición asíncrona hacia una API de IA, el botón de envío debe seguir este patrón:

```jsx
<button 
  disabled={isProcessing} 
  className={isProcessing ? "opacity-20 target-style" : "target-style"}
>
  {isProcessing ? <Loader2 className="animate-spin" /> : <Sparkles />}
  {isProcessing ? "PROCESANDO..." : "GENERAR"}
</button>
```

## Checklist QA Rápido (modo_produccion)

Para revisiones rápidas pre-entrega:

### A) Funciona y se ve
- Abre sin errores en consola.
- Imágenes cargan (sin rutas rotas).
- Tipografías y estilos se aplican correctamente.

### B) Responsive (móvil primero)
- Se ve bien en móvil (no scroll horizontal).
- Botones y textos con tamaños legibles.
- Espaciado coherente entre secciones.

### C) Copy y UX básica
- Titular claro y coherente.
- CTAs consistentes.
- No texto placeholder tipo "lorem ipsum".

### D) Accesibilidad mínima
- Contraste razonable en textos.
- Imágenes con alt.
- Estructura de headings (h1, h2) lógica.

---

## Reglas críticas

- **NUNCA rehagas una app desde cero** si el usuario ya entregó archivos.
- **NUNCA elimines funcionalidades existentes** sin petición expresa.
- No cambies nombres de funciones, IDs, clases o rutas si no es imprescindible.
- Si hay un error concreto, corrige ESE error antes de añadir mejoras.
- Antes de tocar código, revisa el archivo original.
- Cuando el usuario no sabe programar, entrega el archivo completo final listo para pegar si lo solicita.
- Si hay conflicto entre "bonito" y "claro", prioriza claridad.

---

## Modelos de imagen del proyecto

Al editar una app de imágenes, **no cambies el catálogo de modelos ni la selección por defecto**: el modelo por defecto es **OpenAI image 2** (`gpt-image-2`, calidad `low`, identificador `openai-image-2-low`). El catálogo completo, el orden del selector y el mapeo están en `skills/SKILL_MAESTRA.md` y `.claude/skills/crear/SKILL.md`, y la referencia viva es `apps/dibujo_lineas_copia`. Cualquier cambio de modelos exige petición expresa del usuario.
