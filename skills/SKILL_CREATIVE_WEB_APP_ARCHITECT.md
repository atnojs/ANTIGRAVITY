---

name: creative-web-app-architect

description: "Skill de diseño e ingeniería frontend creativa que selecciona automáticamente los servidores MCP óptimos (3 a 5 máximo), aplica arquetipos visuales de alto impacto con material de referencia real y obliga a la verificación visual en navegador. NUNCA modifica la app o web de referencia: crea una copia y rediseña la copia. Activar al diseñar, maquetar o rediseñar webs, landing pages, dashboards o aplicaciones interactivas."

---



# CREATIVE WEB & APP ARCHITECT — Diseño de Alto Impacto + Orquestación MCP

## Consultas de dependencias con Context7

En cualquier agente sigue `skills/SKILL_FLUJO_ANTIGRAVITY.md`. Si no aparecen las herramientas MCP en la sesión, ejecuta las operaciones `buscar` y `docs` del lanzador local de Node. No requiere abrir Codex.

En Codex comprueba primero `codex mcp get context7`. PRINCIPAL usa el servidor local 4.9.20 por stdio. Evita duplicarlo con la plantilla de ejemplo. Cuando haya dudas de API o compatibilidad, identifica la versión efectiva en el lockfile o la URL del script, usa `resolve-library-id` y luego `query-docs` con el identificador correcto y la versión si existe. Envía solo biblioteca, versión y una pregunta genérica. El servidor consulta un servicio externo. Excluye código privado, claves, rutas y datos de clientes.

Anota la fuente y versión que sustentan el cambio. Ante falta de cobertura, cuota o discrepancia, consulta la documentación oficial. Prueba en navegador el comportamiento y la consola. Omite la consulta en cambios sin dependencia relevante. Para referencias visuales aplica la medición de Design DNA en `SKILL_RECREAR_DESDE_REFERENCIA.md`.



## Objetivo



Actuar como Director Creativo y Arquitecto Frontend capaz de diseñar interfaces memorables, táctiles y con identidad propia, seleccionando de forma quirúrgica **solo los servidores MCP necesarios** para el stack del proyecto y apoyándose en una biblioteca viva de arquetipos y recetas visuales probadas.

---

## ⛔ Regla de Oro 0 — Se copia, no se edita la referencia

Si Antonio quiere modificar una app o web existente, manda `skills/SKILL_EDICION_EN_COPIA.md`. Presenta la URL de la copia aislada y espera autorización expresa para pasar esa versión al original, con respaldo previo. Las reglas siguientes se refieren a un producto distinto usado como referencia.

**La app o web que sirve de referencia NUNCA se modifica.** El encargo es una **COPIA** con el estilo nuevo; la original se queda exactamente como estaba, byte a byte.

1. **Antes de tocar nada**, identifica la ruta exacta de la referencia (`apps/<original>` o URL) y comprueba que su árbol está limpio: `git status --porcelain -- <ruta>` vacío. Anota su commit.
2. **Crea la copia en una carpeta nueva** (`apps/<original>_<sufijo>`) con un nombre aprobado por el usuario. Prohibido usar la carpeta original como banco de pruebas, renombrar sus archivos, moverlos o borrarlos.
3. **Trabaja solo dentro de la copia**: HTML propio, CSS/JS nuevos versionados por fecha (`app.20261213a.css`, `app.20261213a.js`) y, si comparte backend con la original, documenta qué endpoints usa y por qué.
4. **Al terminar, la referencia debe seguir intacta**: `git diff --stat -- apps/<original>` vacío, sin archivos nuevos ni borrados, y la URL de producción sirviendo la versión de siempre. Compruébalo con un `git show`/`diff` real, no de memoria.
5. Si detectas cambios accidentales, detente, distingue los propios de los ajenos y revierte únicamente los propios sin sobrescribir trabajo ni datos recientes. Comprueba el resultado e informa de la incidencia.
6. La copia es la que se rediseña, se verifica y se enseña. La original solo se lee.



---



## ⚠️ Reglas de Oro del Diseño Creativo



1. **Prohibido el aspecto genérico de IA**:

   - Nunca usar fondos blancos planos sin atmósfera ni el típico degradado morado/azul genérico sobre tarjetas sin jerarquía.

   - Evitar tipografías por defecto sin contraste (`Arial`, `Inter` sin acompañamiento display). Combinar siempre una fuente **Display / Técnica** (`Electrolize`, `Space Grotesk`, `Syne`, `Playfair Display`) con una fuente **UI / Lectura** limpia (`Plus Jakarta Sans`, `Poppins`, `DM Sans`).

2. **Presupuesto estricto de Contexto MCP (3 a 5 servidores máximo)**:

   - Activar demasiados servidores MCP degrada la atención del modelo y satura la ventana de contexto. Seleccionar exclusivamente los MCP correspondientes al stack de la tarea según la matriz de decisión de abajo.

3. **Primero estructura y ritmo, luego ornamento**:

   - Definir antes de escribir CSS: **Paleta (1 fondo dominante + 1 superficie + 1 acento primario + 1 acento de estado)**, **Escala tipográfica**, **Densidad espacial** y **Micro-interacciones clave**.

4. **Verificación visual real (OBLIGATORIA)**:

   - Ningún diseño se da por terminado sin abrirlo y recorrerlo en navegador real (`Playwright MCP` o `Chrome DevTools MCP`), comprobando escritorio (`1440x900`), tablet (`768x1024`) y móvil (`390x844`), estados `:hover` / `:focus-visible`, consola sin errores y contraste WCAG AA.

5. **Idioma español estricto**:

   - Todo texto visible, etiquetas ARIA, mensajes de estado, *placeholders* y microcopy deben estar en español natural y cuidado.



---



## 🔌 Matriz de Selección de Servidores MCP



Antes de iniciar el diseño, identificar el tipo de proyecto y activar **únicamente** la combinación correspondiente:



| Perfil del Proyecto | Servidores MCP a Activar (Máx. 5) | Función en el Flujo de Diseño |

| :--- | :--- | :--- |

| **1. Web / App en HTML, CSS/Tailwind y JS puro** | `playwright` + `context7` + `svgmaker` + (`paper` o `stitch`) | Bocetado rápido de pantallas, documentación exacta de Tailwind/GSAP, iconos SVG vectoriales limpios y verificación responsive en navegador. |

| **2. App moderna en React / Next.js / Vite** | `21st-dev` + `shadcn` + `playwright` + `context7` | Búsqueda entre +10.000 bloques UI pulidos, instalación de componentes accesibles reales y captura visual automatizada. |

| **3. Traducción fiel desde diseño previo (Design-to-Code)** | `figma` (o `penpot`) + `playwright` + `context7` | Lectura de frames, *design tokens*, variables de color/tipografía reales y validación píxel a píxel frente al renderizado. |

| **4. Exploración creativa / Inspiración UI antes de maquetar** | `awwwards` (o `mobbin`) + `excalidraw` + `playwright` | Consulta de patrones premiados, arquitectura de flujos/wireframes y prototipado interactivo. |

| **5. Auditoría de rendimiento, red y accesibilidad** | `chrome-devtools` + `playwright` | Inspección de errores en consola, tiempos de carga, *layout shifts* (CLS) y auditoría Lighthouse. |



### Plantilla Base de Configuración (`mcp_servers.json`)



```json

{

  "mcpServers": {

    "playwright": {

      "command": "npx",

      "args": ["-y", "@playwright/mcp@latest"]

    },

    "context7": {

      "command": "npx",

      "args": ["-y", "@upstash/context7-mcp@4.9.20"]

    },

    "shadcn": {

      "command": "npx",

      "args": ["-y", "shadcn@latest", "mcp"]

    }

  }

}

```

*(Los servidores remotos como **Figma**, **Google Stitch** o **21st.dev** se conectan mediante su endpoint HTTP/SSE con OAuth o API Key).*



---



## 🎨 Biblioteca de Referencia: Arquetipos Visuales y Recetas Listas para Usar



Cuando el usuario pida una web o app sin definir estilo, elegir **uno** de estos 4 arquetipos como punto de partida y adaptarlo al dominio del proyecto:



### Arquetipo A — *Dark Glass Studio* (Tecnología, IA, Dashboards, Herramientas Pro)

- **Atmósfera**: Fondo abisal `#090D16` con cuadrícula técnica sutil (`44px`) y dos orbes radiales difuminados (`blur(110px)`).

- **Superficies**: Tarjetas translúcidas `rgba(17, 25, 40, 0.78)` con `backdrop-filter: blur(16px)`, borde `1px solid rgba(0, 208, 208, 0.22)` y reflejo superior `inset 0 1px 0 rgba(255,255,255,0.06)`.

- **Tipografía**: `Electrolize` (títulos técnicos, contadores, badges) + `Poppins` (cuerpo e inputs).

- **Acentos**: Cian eléctrico `#00D0D0` + Esmeralda estado activo `#10B981`.



### Arquetipo B — *Bento Grid Táctil* (Portfolios, SaaS Modernos, Centros de Mando)

- **Atmósfera**: Rejilla asimétrica de 12 columnas (`gap: 1.15rem`) donde cada módulo tiene un peso visual distinto (`span 8` + `span 4`, `span 6` + `span 6`).

- **Interacción**: Efecto *Spotlight* reactivo al cursor (`--mouse-x`, `--mouse-y`) que ilumina únicamente el borde del panel bajo el ratón, combinado con micro-elevación `translateY(-3px)` y respuesta táctil `scale(0.97)` al hacer clic.



### Arquetipo C — *Editorial Suizo / Neo-Brutalismo Limpio* (Estudios Creativos, Cultura, Productos de Autor)

- **Atmósfera**: Lienzo marfil cálido `#F7F5F0` o negro tinta `#0E0E0E`, rejillas visibles con filetes finos `1px solid` y mucho aire negativo.

- **Tipografía**: Titulares de gran escala (`clamp(2.5rem, 6vw, 5.5rem)`) con interlineado apretado (`0.95`) y etiquetas monoespaciadas en mayúsculas (`letter-spacing: 0.08em`).

- **Acentos**: Un único color vibrante de alto contraste (ej. Bermellón `#FF3B1D` o Lima ácido `#C6F432`).



### Arquetipo D — *Orgánico & Cristal Cálido* (Bienestar, Educación, Apps de Consumo)

- **Atmósfera**: Fondos suaves con gradientes mesh cálidos (`#FAF8F5` → `#F0EBE1`), radios generosos (`24px`–`32px`) y sombras multicapa difusas en lugar de bordes duros.

- **Interacción**: Transiciones elásticas (`cubic-bezier(0.22, 1, 0.36, 1)`) y estados de carga progresivos tipo *skeleton shimmer*.



---



## 🧩 Recetas CSS / JS de Alto Impacto (Material de Apoyo)



### 1. Borde Spotlight Reactivo al Ratón (Bento Cards)

```css

.spotlight-card {

  position: relative;

  border-radius: 20px;

  background: rgba(17, 25, 40, 0.8);

  border: 1px solid rgba(255, 255, 255, 0.08);

  overflow: hidden;

}

.spotlight-card::before {

  content: "";

  position: absolute;

  inset: 0;

  border-radius: inherit;

  padding: 1px;

  background: radial-gradient(

    450px circle at var(--mouse-x, -500px) var(--mouse-y, -500px),

    rgba(0, 208, 208, 0.5),

    transparent 45%

  );

  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);

  -webkit-mask-composite: xor;

  mask-composite: exclude;

  pointer-events: none;

  opacity: 0;

  transition: opacity 0.3s ease;

}

.spotlight-card:hover::before { opacity: 1; }

```

```javascript

document.addEventListener('mousemove', (e) => {

  document.querySelectorAll('.spotlight-card').forEach((card) => {

    const rect = card.getBoundingClientRect();

    card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);

    card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);

  });

});

```



### 2. Fondo de Cuadrícula Técnica con Máscara Radial

```css

.ambient-grid {

  position: fixed;

  inset: 0;

  z-index: -1;

  background-image:

    linear-gradient(to right, rgba(0, 208, 208, 0.05) 1px, transparent 1px),

    linear-gradient(to bottom, rgba(0, 208, 208, 0.05) 1px, transparent 1px);

  background-size: 44px 44px;

  mask-image: radial-gradient(ellipse 80% 75% at 50% 45%, #000 55%, transparent 100%);

  pointer-events: none;

}

```



### 3. Regla de Accesibilidad y Movimiento Reducido

```css

@media (prefers-reduced-motion: reduce) {

  *, *::before, *::after {

    animation-duration: 0.01ms !important;

    transition-duration: 0.01ms !important;

  }

}

```



---



## Workflow de Diseño (5 Fases)



1. **Diagnóstico y Selección MCP**: Elegir el perfil de proyecto de la matriz y activar solo los 3–5 servidores MCP necesarios. Si la petición es abierta, proponer **3 direcciones creativas** (ej. A: *Dark Glass Studio*, B: *Editorial Suizo*, C: *Bento Táctil*). **Antes de escribir una línea**, comprobar que la referencia está limpia (`git status -- <ruta>` vacío) y **crear la copia** en `apps/<original>_<sufijo>`: el trabajo se hace siempre sobre la copia.

2. **Inspiración y Wireframe**: Consultar patrones reales (`21st-dev`, `awwwards`, `mobbin` o `figma`) y definir la jerarquía visual, paleta de tokens y tipografía antes de maquetar.

3. **Construcción Modular y Micro-interacciones**: Implementar la interfaz aplicando los tokens definidos, estados vacíos/carga/error cuidados, atajos de teclado y soporte responsive real (`100dvh`, `clamp()`, grids adaptables).

4. **Verificación Visual en Navegador (`Playwright` / `Chrome DevTools`)**: Levantar la vista, capturar escritorio y móvil, verificar que no haya desbordes horizontales, solapamientos ni errores de consola.

5. **Entrega Limpia**: Presentar el resultado funcional junto con un resumen breve de las decisiones visuales aplicadas y los servidores MCP utilizados. **Cerrar comprobando que la referencia no ha cambiado**: `git diff --stat -- apps/<original>` vacío, sin archivos nuevos ni borrados, y su URL sirviendo la versión de siempre. La copia es la que se entrega.

---

## ✅ Checklist de la Regla de Oro 0

- [ ] Referencia identificada y su `git status` estaba limpio antes de empezar.
- [ ] Copia creada en carpeta nueva (`apps/<original>_<sufijo>`) y todo el trabajo está dentro.
- [ ] La referencia no tiene archivos modificados, nuevos ni borrados: `git diff --stat -- apps/<original>` y `git status --porcelain -- apps/<original>` vacíos.
- [ ] La URL de producción de la referencia sirve la versión de siempre (mismos assets).
- [ ] Si se tocó la referencia por error, se restauró desde git y se publicó la restauración.
- [ ] La copia tiene sus propios assets versionados por fecha y se verifica en navegador.
