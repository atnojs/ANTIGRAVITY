const { useState, useRef, useEffect } = React;

// === CONFIGURACIÓN DE GENERACIÓN DE IMÁGENES ===
// La app redecora la foto mediante los modelos autorizados de OpenAI y Gemini.
const PROXY_BASE = "https://atnojs.es/apps/decorar_habitacion/proxy.php";

const STORAGE_KEY = 'decorar_habitacion_history';

// Resoluciones disponibles (lado largo, en px). Las salidas que no lleguen al
// tamaño solicitado se escalan en el cliente con canvas.
const RES_OPTIONS = [512, 1024, 2048, 4096];
const DEFAULT_RES = 1024;
const MAX_PIXELS = 4194304; // 4 MP para mantener un tamaño nativo compatible.

// Objetos de decoración típicos por estancia (para los enlaces de compra).
// Si el análisis visual no devuelve objetos, se usa esta lista por estancia.
const ROOM_SHOPPING = {
  salon: ["Sofá", "Mesa de centro", "Lámpara de pie", "Alfombra", "Estantería", "Cuadro decorativo", "Cortinas", "Cojines decorativos"],
  cocina: ["Isla de cocina", "Taburetes altos", "Grifo de diseño", "Campana extractora", "Menaje", "Estantería abierta", "Iluminación LED", "Vajilla"],
  bano: ["Lavabo", "Espejo con luz", "Toallero", "Mampara de ducha", "Grifería", "Mueble de baño", "Plantas de interior", "Alfombrilla"],
  patio: ["Mesa de exterior", "Sillas de jardín", "Sombrilla", "Macetas", "Iluminación exterior", "Sofá chill-out", "Suelo de madera", "Plantas"]
};

// Base pública de la app (para las imágenes guardadas en el servidor).
// La búsqueda de compra es POR IMAGEN (Google Lens), que necesita una URL pública.
const APP_PUBLIC_BASE = PROXY_BASE.replace(/proxy\.php.*$/i, ''); // https://atnojs.es/apps/decorar_habitacion/

// Sanitiza el id igual que history.php (preg_replace /[^a-zA-Z0-9_-]/).
function sanitizeId(id) { return String(id).replace(/[^a-zA-Z0-9_-]/g, ''); }

// Extensión de archivo desde un data URL o una ruta (jpeg->jpg, como history.php).
function extFromUri(uri) {
  const m = String(uri || '').match(/^data:image\/([a-z0-9]+)/i);
  if (m) return m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  const m2 = String(uri || '').match(/\.([a-z0-9]+)(?:\?|#|$)/i);
  return m2 ? m2[1].toLowerCase() : 'jpg';
}

// Convierte una ruta relativa del servidor a URL pública absoluta (data URL -> '').
function toAbsUrl(u) {
  if (!u) return '';
  if (/^https?:/i.test(u)) return u;
  if (/^data:/i.test(u)) return '';
  return APP_PUBLIC_BASE + String(u).replace(/^\.?\/*/, '');
}

// URL pública de la imagen guardada, a partir del id + extensión.
function publicUrlFor(id, uri) {
  if (!id) return '';
  return APP_PUBLIC_BASE + 'history_data/' + sanitizeId(id) + '.' + extFromUri(uri);
}

// Genera el id del historial (ya sanitizado para que coincida con el archivo del servidor).
function makeHistoryId(style) {
  return sanitizeId('dh_' + style + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4));
}

// Fecha a milisegundos. El servidor devuelve createdAt en ISO ("2026-12-05T21:34:12Z")
// y las imágenes nuevas usan Date.now(). Sin normalizar, restar dos ISO da NaN y el
// historial pierde el orden por lo último generado.
function toTs(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return 0;
}

// Fecha del item más reciente de un estilo: con ella se pone arriba lo último generado.
function latestTs(items) {
  return (items || []).reduce((max, item) => Math.max(max, toTs(item && item.ts)), 0);
}

/* ==================== CONFIGURACIÓN DE ESTANCIAS Y ESTILOS ==================== */
const ROOM_CONFIG = {
  salon: {
    name: "Salón",
    styles: [
      "Moderno", "Nórdico", "Clásico", "Infantil", "Minimalista", "Bohemio",
      "Industrial", "Rústico", "Mediterráneo", "Japonés", "Art Decó", "Colonial",
      "Contemporáneo", "Vintage", "Glamour", "Ecológico"
    ]
  },
  cocina: {
    name: "Cocina",
    styles: [
      "Moderna", "Clásica", "Industrial", "Minimalista", "Mediterránea", "Campo",
      "Étnica", "Nórdica", "Americana", "Rural", "Urbana", "Lujo",
      "Vintage", "Ecológica", "Contemporánea", "Retro"
    ]
  },
  bano: {
    name: "Baño",
    styles: [
      "Spa", "Minimalista", "Clásico", "Industrial", "Nórdico", "Mediterráneo",
      "Moderno", "Vintage", "Ecológico", "Contemporáneo", "Lujoso", "Rústico",
      "Japonés", "Art Decó", "Colonial", "Urbano"
    ]
  },
  patio: {
    name: "Patio",
    styles: [
      "Mediterráneo", "Tropical", "Japonés", "Minimalista", "Rural", "Urbano",
      "Ecológico", "Moderno", "Clásico", "Contemporáneo", "Boho-Chic", "Industrial",
      "Zen", "Exótico", "Colonial", "Californiano"
    ]
  }
};

/* ==================== PROMPTS ESPECÍFICOS POR ESTANCIA ==================== */
const ROOM_PROMPTS = {
  salon: {
    Mediterráneo: "Crea una atmósfera costera mediterránea auténtica con paredes encaladas, azulejos azules, vigas de madera vista, muebles de mimbre y ratán, terracota, y elementos náuticos sutiles. Inclina la decoración hacia espacios abiertos, luminosos y frescos con plantas como olivos, buganvillas y lavanda.",
    Japonés: "Diseña un espacio minimalista zen con tatamis, shojis (pantallas deslizantes), muebles bajos y ligeros, elementos de bambú, una disposición ordenada y armónica. Incorpora la filosofía wabi-sabi con imperfecciones controladas, elementos naturales como piedras y agua, y una paleta de colores neutros y tierra.",
    "Art Decó": "Crea un ambiente lujoso y sofisticado con formas geométricas audaces, líneas simétricas, materiales como ébano, marfil, cromo y latón. Incluye muebles elegantes con curvas dramáticas, espejos con marcos ornamentados, alfombras con patrones geométricos y una iluminación dramática con lámparas de cristal.",
    Colonial: "Diseña un espacio que evoque la elegancia colonial con muebles de madera oscura y robusta, detalles tallados a mano, textiles con patrones étnicos, elementos de caña y mimbre. Incorpora objetos de viaje, mapas antiguos, plantas exóticas y una paleta de colores tierra con acentos dorados.",
    Contemporáneo: "Crea un espacio actual pero acogedor con líneas limpias pero suaves, mezcla de materiales tradicionales y modernos, colores neutros con acentos audaces. Incluye tecnología integrada discretamente, arte abstracto, muebles funcionales con diseño ergonómico y una iluminación estratificada.",
    Vintage: "Diseña un espacio nostálgico con elementos característicos de las décadas de 1950-1970, muebles icónicos como sillas Eames, colores vibrantes como turquesa, naranja y amarillo mostaza. Incluye patrones geométricos, cromados, formica, teléfonos rotativos y aparatos de radio vintage.",
    Glamour: "Crea un ambiente de lujo hollywoodense con muebles tapizados en terciopelo y seda, espejos con marcos dorados, cristales, metales dorados y plateados. Incluye elementos dramáticos como lámparas de araña, mesas con patas curvadas, textiles lujosos y una iluminación cálida y ambiental.",
    Ecológico: "Diseña un espacio sostenible con materiales reciclados y orgánicos, madera recuperada, bambú, corcho, textiles de fibras naturales. Incluye plantas abundantes, sistema de iluminación LED eficiente, compostaje integrado, mobiliario modular y una paleta de colores tierra y verdes naturales."
  },
  cocina: {
    Moderna: "Crea una cocina minimalista y funcional con electrodomésticos integrados, superficies de cuarzo o acero inoxidable, líneas limpias. Incuye isla central, almacenamiento inteligente, iluminación LED y paleta monocromática con acentos metálicos.",
    Clásica: "Diseña una cocina elegante y atemporal con muebles de madera noble, encimeras de mármol, azulejos con detalles decorativos. Incluye campana decorativa, tiradores vintage y paleta de blancos, cremas y maderas oscuras.",
    Industrial: "Crea una cocina urbana con ladrillo visto, tuberías expuestas, electrodomésticos profesionales, acero inoxidable. Incluye isla metálica, iluminación tipo fábrica y paleta de grises, negros y metálicos.",
    Mediterránea: "Diseña una cocina luminosa con azulejos azules, terracota, madera clara, arcos. Incuye detalles en hierro forjado, plantas aromáticas y paleta de blancos, azules y terracotas.",
    Americana: "Crea una cocina rústica americana con gabinetes de madera, encimeras de granito, isla grande. Incluye desayunador, dispensas vintage y paleta cálida de marrones y rojos.",
    Lujo: "Diseña una cocina exclusiva con materiales premium: mármol, maderas exóticas, electrodomésticos de alta gama. Incluye iluminación dramática, isla con taburetes de diseño y acabados dorados o plateados."
  },
  bano: {
    Spa: "Crea un baño de estilo spa con piedra natural, madera tratada, iluminación tenue, plantas tropicales. Incluye bañera de hidromasaje, ducha tipo lluvia, toalleros calefactados y paleta de blancos, grises y madera.",
    Lujoso: "Diseña un baño de lujo con mármol pulido, grifería dorada, espejos con marcos ornamentados, iluminación cálida. Incluye doble lavabo, bañera empotrada y detalles en cristal.",
    Clásico: "Crea un baño clásico con azulejos subway, sanitarios de líneas tradicionales, grifería cromada. Incluye espejo redondo, iluminación simétrica y paleta de blancos y grises claros.",
    Industrial: "Diseña un baño urbano con cemento pulido, tuberías expuestas, sanitarios suspendidos. Incluye divisiones de vidrio negro, grifería negra mate y paleta oscura.",
    Japonés: "Crea un baño zen con madera de hinoki, bañera ofuro, divisiones de papel. Incluye elementos naturales, iluminación suave y paleta neutra.",
    Minimalista: "Diseña un baño minimalista con líneas puras, muebles flotantes, sanitarios integrados. Incluye almacenamiento oculto, iluminación indirecta y paleta monocromática."
  },
  patio: {
    Mediterráneo: "Crea un patio mediterráneo con fuente central, tiestos de terracota, jazmines, piedra natural. Incluye zona de comedor exterior, pergola de madera y paleta de blancos terracotas y azules.",
    Tropical: "Diseña un patio tropical con palmeras, plantas de hojas grandes, madera de teca. Incluye hamaca, iluminación ambiental y paleta de verdes vibrantes y madera oscura.",
    Japonés: "Crea un patio zen con piedras decorativas, bambú, musgo, agua. Incluye camino de piedra, bancos de madera y paleta de grises, verdes y madera natural.",
    Urbano: "Diseña un patio urbano con acero corten, cemento pulido, mobiliario industrial. Incluye vegetación en macetas metálicas, iluminación moderna y paleta gris-negra.",
    Boho: "Crea un patio bohemio con textiles étnicos, cojines, plantas colgantes, luces de hadas. Incluye zona chill-out, macramé y paleta de colores tierra con acentos vibrantes.",
    Californiano: "Diseña un patio california con madera claras, cactus, agaves, piedra desértica. Incluye zona de fuego, mobiliario minimalista y paleta de arena, blanco y verde suave."
  }
};

/* ------------------------- Red de generación ------------------------- */
// Calcula las dimensiones respetando el AR de la foto, con el lado largo = res.
// Devuelve { target:{w,h} pedidas, native:{width,height} limitado a 4MP, upscale:bool }.
// Si la resolución pedida supera 4MP, el cliente escala el resultado.
function computeTargetDims(natW, natH, res) {
  if (!natW || !natH) return null;
  const ar = natW / natH;
  const long = res || DEFAULT_RES;
  let tw, th;
  if (ar >= 1) { tw = long; th = Math.round(long / ar); }
  else { th = long; tw = Math.round(long * ar); }

  const round32 = (v) => Math.max(32, Math.round(v / 32) * 32);
  const targetW = round32(tw);
  const targetH = round32(th);

  // Dimensiones nativas compatibles (límite de 4MP).
  let fw = targetW, fh = targetH;
  let upscale = false;
  if (fw * fh > MAX_PIXELS) {
    const scale = Math.sqrt(MAX_PIXELS / (fw * fh));
    fw = round32(fw * scale);
    fh = round32(fh * scale);
    upscale = true;
  }
  return {
    target: { w: targetW, h: targetH },
    native: { width: fw, height: fh },
    upscale
  };
}

// Escala un data URI a wxh con canvas (imageSmoothingQuality alto). Para 4096 (>4MP).
function upscaleDataUrl(uri, w, h) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.95));
      } catch (e) { resolve(uri); }
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });
}

// Lee las dimensiones nativas de una imagen (data URI o base64 con mime).
function imageDims(uri) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}

// Llamada al proxy con espera activa. Para qwen-pro (más lento que el
// timeout de nginx, ~55s) el proxy guarda el resultado en caché y responde
// 'processing' mientras el worker termina de generarlo.
async function callProxyWithWait(body, maxAttempts = 36) {
  const slowModel = body && body.model === "qwen-pro";
  let lastError = "Sin respuesta del modelo.";
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(PROXY_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json && json.image) return json;
      if (json && json.status === "processing") {
        lastError = "Generando...";
      } else if (json && json.error) {
        lastError = String((json.error && json.error.message) || json.error);
        if (!slowModel || res.status < 500) throw new Error(lastError);
      } else {
        lastError = `Error ${res.status}`;
      }
    } catch (e) {
      if (!slowModel) throw e;
      lastError = (e && e.message) || lastError;
    }
    if (!slowModel) throw new Error(lastError);
    if (attempt < maxAttempts - 1) await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(lastError);
}

// Llama al proxy de generación (editar imagen->imagen). Devuelve un data URI JPEG/PNG.
// b64img: base64 PURO (sin prefijo data:).
// dimsInfo: resultado de computeTargetDims -> { native:{width,height}, target:{w,h}, upscale }.
async function callImageModel(b64img, prompt, dimsInfo, model) {
  const body = {
    image: b64img,
    mimeType: "image/jpeg",
    prompt: prompt,
    model: model || "openai-image-2-low",
  };
  if (dimsInfo && dimsInfo.native && dimsInfo.native.width && dimsInfo.native.height) {
    body.width = dimsInfo.native.width;
    body.height = dimsInfo.native.height;
  }

  const json = await callProxyWithWait(body);
  if (!json.image) throw new Error("El proveedor no devolvió imagen.");
  const mime = json.mimeType || "image/jpeg";
  let uri = `data:${mime};base64,${json.image}`;

  // Si la resolución pedida supera el límite nativo, escalar en cliente.
  if (dimsInfo && dimsInfo.upscale && dimsInfo.target) {
    uri = await upscaleDataUrl(uri, dimsInfo.target.w, dimsInfo.target.h);
  }
  return uri;
}

// Llama al proxy en modo visión->texto (Gemini 2.5-flash).
// action: "analyze" (descripción) | "detect" (lista de objetos).
// b64img: base64 PURO (sin prefijo data:).
async function callGeminiVision(b64img, action, mime = "image/jpeg") {
  const res = await fetch(PROXY_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, image: b64img, mimeType: mime }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    const msg = (json && json.error && json.error.message) || `Error ${res.status}`;
    throw new Error(msg);
  }
  if (json.error) throw new Error(json.error.message || "Error de Gemini");
  return json; // { text } o { objects, text }
}

/* ------------------------- Prompts ------------------------- */
function buildUniversalPrompt(style, variationNote, roomType) {
  const roomSpecifics = ROOM_PROMPTS[roomType] || {};
  const styleSpecifics = roomSpecifics[style] ||
    "Crea una decoración coherente y realista manteniendo la funcionalidad del espacio.";

  const roomContext = {
    salon: "salón o sala de estar",
    cocina: "cocina",
    bano: "baño",
    patio: "patio o jardín"
  };

  const core = `
ORDEN EJECUTIVA: REDECORACIÓN POR SOBRESCRITURA TOTAL.

Analiza la imagen de entrada. Tu tarea es generar una nueva imagen donde ${roomContext[roomType]} original ha sido completamente redecorada en el estilo ${style}, IGNORANDO POR COMPLETO el mobiliario y la decoración existentes.

EJECUTA LOS SIGUIENTES PASOS EN ORDEN:

1.  **IDENTIFICAR Y BORRAR MENTALMENTE**: Identifica todas las superficies ocupadas por mobiliario, electrodomésticos, sanitarios o elementos decorativos. Considera esas áreas como "lienzo en blanco".

2.  **PRESERVAR ESTRUCTURA**: MANTÉN inalterados los elementos arquitectónicos fijos: forma de las paredes, posición y tamaño de ventanas y puertas, tipo de suelo, y la estructura del techo (para exteriores, conserva elementos fijos como muros, suelo y estructuras permanentes).

3.  **SOBRESCRIBIR Y REEMPLAZAR**: Sobre las áreas "borradas", inserta mobiliario y decoración completamente nuevos y coherentes con el estilo ${style}. Los nuevos objetos deben ocupar el espacio de forma realista y funcional.

CARACTERÍSTICAS ESPECÍFICAS DEL ESTILO ${style}: ${styleSpecifics}

RESTRICCIONES ABSOLUTAS (CRÍTICO):
- **NO COPIES** el diseño, forma, color o posición de ningún mueble u objeto de la imagen original.
- **NO TE INSPIRES** en la distribución original. Crea una composición nueva, funcional y estética.
- El resultado final debe parecer un ${roomContext[roomType]} completamente distinto, no una "versión mejorada" de la original.
- Debe ser fotorrealista, con iluminación, sombras y materiales coherentes con el estilo y el espacio.
- Calidad: Imagen JPEG de alta resolución (lado largo ≈1536 px). Solo imagen, sin texto.
`.trim();

  const variability = `
Variación aleatoria para esta generación:
 ${variationNote}
`.trim();

  return `${core}\n\n${variability}`;
}

function buildRecompositionPrompt(style, objects, roomType) {
  const roomContext = {
    salon: "del salón",
    cocina: "de la cocina",
    bano: "del baño",
    patio: "del patio"
  };

  const objLine = Array.isArray(objects) && objects.length
    ? objects.map(o => `- ${o}`).join("\n")
    : "- Usa exactamente los mismos objetos que aparecen en la imagen.";

  return `
ORDEN DIRECTA: REUBICACIÓN RADICAL Y COMPOSICIÓN TOTALMENTE NUEVA PARA ${roomContext[roomType]}.

Mantén el estilo ${style} y los MISMOS OBJETOS. Tu ÚNICA tarea es crear una DISTRIBUCIÓN ESPACIAL completamente diferente y notablemente distinta a la imagen original.

INSTRUCCIONES CRÍTICAS (OBLIGATORIO):
- CAMBIA DRASTICAMENTE la posición de al menos 4-5 piezas principales del espacio.
- La composición final debe ser ESPACIALMENTE DIFERENTE. No es válido mover un objeto 10 cm.
- INTERCAMBIA las funciones de las zonas: por ejemplo, en salón convierte zona de TV en lectura; en cocina cambia zona de cocción por preparación.
- ROTA elementos grandes entre 30° y 90° para forzar una nueva perspectiva.
- NO te limites a reorganizar. Crea un FLUJO y un TRÁNSITO nuevos en el espacio.
- Ignora la composición original. Piensa en "¿dónde más podría colocar estos elementos para que el espacio se sienta completamente distinto?".

Restricciones:
- Mantén los mismos tipos de objetos, materiales y la paleta de color general del estilo ${style}.
- Respeta la perspectiva, el punto de vista y la iluminación coherentes.
- Calidad: Imagen JPEG de alta resolución (lado largo ≈1536 px), nítido. Solo imagen, sin texto.

Objetos que deben conservarse (mismos tipos y aspecto general):
 ${objLine}
`.trim();
}

function buildEditPrompt(style, objects, userInstruction, roomType) {
  const roomContext = {
    salon: "salón",
    cocina: "cocina",
    bano: "baño",
    patio: "patio"
  };

  return `
EDITOR DE DISEÑO: MODIFICACIÓN ESPECÍFICA SOLICITADA PARA ${roomContext[roomType]}.

IMAGEN ACTUAL:
- Estilo: ${style}
- Objetos presentes: ${Array.isArray(objects) ? objects.join(', ') : 'varios objetos de decoración'}

INSTRUCCIÓN DEL USUARIO:
"${userInstruction}"

REQUISITOS DE EJECUCIÓN:
1. Analiza la imagen actual y comprende exactamente lo que el usuario quiere modificar
2. Aplica SOLO los cambios específicos solicitados en la instrucción
3. Mantén todo lo demás IDÉNTICO a la imagen original (estilo, objetos no mencionados, composición general, iluminación, perspectiva)
4. Los cambios deben integrarse de forma natural y coherente con el estilo existente
5. Si se solicita añadir un objeto, debe ser coherente con el estilo ${style} y el espacio (${roomContext[roomType]})
6. Si se solicita eliminar un objeto, elimínalo completamente sin dejar rastros
7. Si se solicita mover un objeto, mantén su apariencia pero cambia solo su posición
8. Respeta la perspectiva, iluminación y calidad de la imagen original

RESULTADO ESPERADO:
El mismo ${roomContext[roomType]} con los cambios específicos aplicados, manteniendo máxima fidelidad al original.

Formato: JPEG de alta calidad, sin texto.
`.trim();
}

function buildRemoveObjectsPrompt(roomType) {
  const roomContext = {
    salon: "la habitación",
    cocina: "la cocina",
    bano: "el baño",
    patio: "el patio"
  };

  return `
ORDEN ESPECÍFICA: ELIMINACIÓN COMPLETA DE OBJETOS Y MOBILIARIO.

Analiza la imagen de entrada. Tu tarea es generar una versión exacta del mismo espacio pero COMPLETAMENTE VACÍA, sin ningún objeto ni mobiliario.

INSTRUCCIONES PRECISAS:
1. ELIMINA TODOS los objetos: muebles, electrodomésticos, sanitarios, decoraciones, alfombras, lámparas, plantas, estanterías, cables, enchufes, etc.

2. MANTÉN ÚNICAMENTE:
   - Paredes, suelo y techo con sus texturas originales
   - Ventanas y marcos de puertas
   - Elementos arquitectónicos fijos (columnas, molduras, etc.)

3. REPARA las áreas donde estaban los objetos con materiales coherentes.

4. CALIDAD REQUERIDA:
   - Imagen fotorrealista y nítida
   - Sin texto ni marcas de agua
   - Imagen JPEG de alta resolución (lado largo ≈1536 px)
   - ${roomContext[roomType]} debe verse completamente vacío pero natural

El resultado debe ser ${roomContext[roomType]} idéntic${roomType === 'cocina' ? 'a' : 'o'} a la original pero sin absolutamente nada dentro, solo la estructura arquitectónica.
`.trim();
}

function buildCustomPrompt(customInstruction, roomType) {
  const roomContext = {
    salon: "habitación",
    cocina: "cocina",
    bano: "baño",
    patio: "patio"
  };

  return `
INSTRUCCIÓN PERSONALIZADA DEL USUARIO PARA ${roomContext[roomType]}:

"${customInstruction}"

Analiza la imagen de entrada y aplica exactamente lo que el usuario solicita en su instrucción personalizada.

REQUISITOS DE EJECUCIÓN:
1. Comprende y aplica la instrucción del usuario de manera precisa
2. Mantén la perspectiva, iluminación y calidad de la imagen original
3. Respeta los elementos arquitectónicos fijos (paredes, ventanas, puertas, suelo, techo)
4. Genera una imagen fotorrealista de alta calidad
5. Formato: Imagen JPEG de alta resolución (lado largo ≈1536 px), sin texto

La imagen resultante debe reflejar exactamente lo solicitado por el usuario en su instrucción personalizada para ${roomContext[roomType]}.
`.trim();
}

/* ------------------------- Variabilidad ------------------------- */
function randomChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function makeVariationNote(style, roomType) {
  const variations = {
    salon: {
      lighting: [
        "Iluminación matinal suave con sombras largas y difusas",
        "Iluminación de tarde cálida con contraste medio",
        "Iluminación homogénea tipo cielo nublado con reflejos suaves",
        "Iluminación lateral marcada que resalta texturas",
        "Iluminación ambiental cálida con puntos de acento discretos"
      ],
      comp: [
        "Distribución distinta con pieza icónica como foco visual",
        "Composición centrada en equilibrio y tránsito fluido",
        "Composición asimétrica con énfasis en zonas de lectura",
        "Jerarquía clara: ancla visual + acompañamientos discretos",
        "Zona de estar redefinida con diálogo entre piezas principales"
      ]
    },
    cocina: {
      lighting: [
        "Iluminación cenital para trabajo en encimeras",
        "Iluminación tipo spotlight sobre isla central",
        "Iluminación natural uniforme con ventanas amplias",
        "Iluminación LED integrada en muebles",
        "Iluminación cálida para ambiente acogedor"
      ],
      comp: [
        "Triángulo de trabajo optimizado para cocina funcional",
        "Isla central como protagonista con espacios de preparación",
        "Distribución en L con zona de comedor integrada",
        "Cocina de galera con almacenamiento vertical máximo",
        "Zona de agua y fuego separadas por área de preparación"
      ]
    },
    bano: {
      lighting: [
        "Iluminación suave tipo spa con luces indirectas",
        "Iluminación espejo para tareas de aseo",
        "Iluminación natural difusa para relajación",
        "Iluminación focal en bañera o ducha",
        "Iluminación ambiental cálida"
      ],
      comp: [
        "Distribución con bañera como elemento central",
        "Zonificación en área húmeda y área seca",
        "Distribución simétrica con doble lavabo",
        "Espacio abierto con solo ducha y sanitarios suspendidos",
        "Jardinera interior con plantas para ambiente tropical"
      ]
    },
    patio: {
      lighting: [
        "Iluminación de jardín con focos direccionales",
        "Iluminación tenue para veladas",
        "Iluminación solar en postes",
        "Luces de hadas en vegetación",
        "Iluminación de acento en elementos arquitectónicos"
      ],
      comp: [
        "Zonas de estar y comedor claramente diferenciadas",
        "Camino de piedra con áreas de descanso laterales",
        "Espacio centrado en elemento focal (fuente, chimenea)",
        "Distribución orgánica con vegetación natural",
        "Terrazas en diferentes niveles"
      ]
    }
  };

  const roomVars = variations[roomType] || variations.salon;

  const materials = [
    "materiales con grano sutil y matices realistas",
    "textiles con tejido visible y caída natural",
    "acabados mate combinados con puntuales brillos especulares",
    "superficies con microtextura y bordes limpios",
    "mezcla controlada de superficies lisas y texturadas"
  ];

  const color = [
    "paleta dominante neutra con acento cromático puntual",
    "armonía monocromática con ligera variación tonal",
    "complementarios desaturados en pequeñas dosis",
    "paleta baja saturación con un acento profundo",
    "degradados sutiles en textiles y pequeños objetos"
  ];

  const camera = [
    "mantén la altura de cámara y el ángulo de fuga coherentes",
    "respeta el punto de vista original y el horizonte percibido",
    "conserva la distancia focal aparente de la toma base",
    "mantén el paralelismo y la convergencia de líneas existente",
    "evita cambios de perspectiva; respeta la geometría original"
  ];

  return `- ${randomChoice(roomVars.lighting)}.
- ${randomChoice(roomVars.comp)}.
- Usa ${randomChoice(materials)}.
- ${randomChoice(color)}.
- ${randomChoice(camera)}.
- Directriz: decoración funcional y estética coherente con el espacio.`;
}

/* ------------------------- Conversores ------------------------- */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(",")[1]);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

function dataUriToBase64(uri) { return String(uri).split(",")[1] || ""; }

/* ------------------------- Móvil 'capture' ------------------------- */
function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isTouch =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
      (window.matchMedia && window.matchMedia("(pointer:coarse)").matches);
    setMobile(!!isTouch);
  }, []);
  return mobile;
}

/* ------------------------- App ------------------------- */
function App() {
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [src, setSrc] = useState(null);
  const [srcB64, setSrcB64] = useState(null);
  const [srcDims, setSrcDims] = useState(null); // {w,h} nativos de la foto subida
  const [busy, setBusy] = useState(false);
  // Overlay universal (SKILL_MAESTRA): bloquear scroll mientras la IA trabaja
  useEffect(() => {
    document.body.style.overflow = busy ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [busy]);
  const [selectedModel, setSelectedModel] = useState('flow-nano-banana-2-lite');
  const [selectedRes, setSelectedRes] = useState(DEFAULT_RES); // 512 | 1024 | 2048 | 4096
  const [customInstruction, setCustomInstruction] = useState("");
  const [editingUserImage, setEditingUserImage] = useState(false);

  const [results, setResults] = useState({});

  const [viewer, setViewer] = useState({ open: false, uri: null });
  const [editingItem, setEditingItem] = useState(null);
  const [editInstruction, setEditInstruction] = useState("");

  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const isMobile = useIsMobile();

  // --- PERSISTENCIA (HistoryManager — mismo patrón que dibujo_lineas) ---
  useEffect(() => {
    if (typeof HistoryManager === 'undefined') return;
    HistoryManager.configure({ dbName: 'decorar_habitacion_db' });
    HistoryManager.init()
      .then(() => HistoryManager.loadAll())
      .then(items => {
        if (items && items.length > 0) {
          const rebuilt = {};
          // Del más reciente al más antiguo: lo último generado queda primero en cada estilo.
          items
            .slice()
            .sort((a, b) => toTs(b.createdAt) - toTs(a.createdAt))
            .forEach(item => {
              const style = (item.style && item.style.name) || 'Personalizado';
              if (!rebuilt[style]) rebuilt[style] = [];
              // URL pública de la imagen (para búsqueda por imagen con Google Lens).
              const pub = toAbsUrl(item.imageUrl) || (item.id ? publicUrlFor(item.id, item.url || item.imageUrl) : '');
              rebuilt[style].push({
                id: item.id || '',
                uri: item.url,
                pubUrl: pub,
                ts: toTs(item.createdAt),
                objects: item.objects || [],
                style: style
              });
            });
          setResults(rebuilt);
        }
      })
      .catch(e => console.warn('Error cargando historial:', e));
  }, []);

  // Guarda un item. El id se pasa YA generado (makeHistoryId) para poder
  // conocer la URL pública de la imagen (history_data/<id>.<ext>) sin adivinar.
  const saveItemToHistory = (style, item) => {
    if (typeof HistoryManager === 'undefined') return;
    HistoryManager.saveItem({
      id: item.id || makeHistoryId(style),
      url: item.uri || '',
      prompt: style,
      style: { name: style },
      objects: item.objects || [],
      createdAt: item.ts || Date.now()
    });
  };

  const clearHistory = () => {
    if (confirm("¿Estás seguro de que quieres borrar todo el historial?")) {
      setResults({});
      if (typeof HistoryManager !== 'undefined') HistoryManager.clearAll();
      location.reload();
    }
  };

  useEffect(() => {
    if (selectedRoom) {
      setResults(prev => {
        // Si ya tenemos resultados para este estilo (cargados de localStorage), no sobreescribimos
        const initialResults = { ...prev };
        ROOM_CONFIG[selectedRoom].styles.forEach(style => {
          if (!initialResults[style]) initialResults[style] = [];
        });
        if (!initialResults["Personalizado"]) initialResults["Personalizado"] = [];
        return initialResults;
      });
    }
  }, [selectedRoom]);

  /* REMOVED handleClickOutside for upload menu
  useEffect(() => {
    function handleClickOutside(event) {
      if (showUploadMenu && !event.target.closest('.upload-menu-container')) {
        setShowUploadMenu(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showUploadMenu]);
  */

  async function handleUpload(file) {
    if (!file) return;
    setBusy(true);
    try {
      const b64 = await fileToBase64(file);
      const uri = `data:${file.type || 'image/jpeg'};base64,${b64}`;
      setSrcB64(b64);
      setSrc(uri);
      const dims = await imageDims(uri);
      setSrcDims(dims ? { w: dims.w, h: dims.h } : null);
    } catch (e) {
      console.error(e);
      alert(`Error al preparar la imagen. Inténtalo de nuevo: ${e.message}`);
    } finally { setBusy(false); }
  }

  function openFilePicker(mode) {
    let inputElement;
    if (mode === 'camera') {
      inputElement = cameraRef.current;
    } else {
      inputElement = fileRef.current;
    }
    if (!inputElement) return;
    try { inputElement.value = ""; } catch { }
    inputElement.click();
    // setShowUploadMenu(false); // REMOVED
  }

  async function onInputChange(e) {
    const f = e.target.files?.[0];
    if (f) await handleUpload(f);
  }

  // Detección de objetos con Gemini 2.5-flash, CON bounding box para recortar.
  // Devuelve array de { label, box_2d? } donde box_2d = [ymin,xmin,ymax,xmax] (0-1000).
  // Si falla, cae a la lista típica de la estancia (sin box → búsqueda por texto).
  async function detectObjectsFromImageUri(uri) {
    try {
      const b64 = dataUriToBase64(uri);
      const res = await callGeminiVision(b64, "detect", "image/jpeg");
      const objs = Array.isArray(res.objects) ? res.objects : [];
      const norm = objs
        .map(o => (typeof o === 'string')
          ? { label: o }
          : { label: (o && (o.label || o.name)) || '', box_2d: o && o.box_2d })
        .filter(o => o.label);
      if (norm.length) return norm.slice(0, 15);
    } catch (e) {
      console.warn("No se pudieron detectar objetos:", e.message);
    }
    return (ROOM_SHOPPING[selectedRoom] || []).map(label => ({ label }));
  }

  async function removeObjectsFromImage() {
    if (!srcB64 || !selectedRoom) return;
    setBusy(true);
    try {
      const prompt = buildRemoveObjectsPrompt(selectedRoom);
      const dims = srcDims ? computeTargetDims(srcDims.w, srcDims.h, selectedRes) : null;

      const uri = await callImageModel(srcB64, prompt, dims, selectedModel);

      setSrc(uri);
      setSrcB64(dataUriToBase64(uri));
      const nd = await imageDims(uri);
      if (nd) setSrcDims({ w: nd.w, h: nd.h });

    } catch (e) {
      alert(`No se pudieron eliminar los objetos: ${e.message}`);
    } finally { setBusy(false); }
  }

  async function generateCustom() {
    if (!srcB64 || !customInstruction.trim() || !selectedRoom) return;
    setBusy(true);
    try {
      const prompt = buildCustomPrompt(customInstruction, selectedRoom);
      const dims = srcDims ? computeTargetDims(srcDims.w, srcDims.h, selectedRes) : null;

      const uri = await callImageModel(srcB64, prompt, dims, selectedModel);

      const objects = await detectObjectsFromImageUri(uri);
      const id = makeHistoryId("Personalizado");
      const newItem = {
        id,
        uri,
        pubUrl: publicUrlFor(id, uri),
        ts: Date.now(),
        objects,
        style: "Personalizado",
        instruction: customInstruction
      };

      setResults((prev) => ({
        ...prev,
        Personalizado: [newItem, ...prev.Personalizado]
      }));
      saveItemToHistory("Personalizado", newItem);

    } catch (e) {
      alert(`No se pudo generar con instrucción personalizada: ${e.message}`);
    } finally { setBusy(false); }
  }

  async function generateOne(style) {
    if (!srcB64 || !selectedRoom) return;
    setBusy(true);
    try {
      const variation = makeVariationNote(style, selectedRoom);
      const prompt = buildUniversalPrompt(style, variation, selectedRoom);
      const dims = srcDims ? computeTargetDims(srcDims.w, srcDims.h, selectedRes) : null;

      const uri = await callImageModel(srcB64, prompt, dims, selectedModel);

      const objects = await detectObjectsFromImageUri(uri);
      const id = makeHistoryId(style);
      const newItem = { id, uri, pubUrl: publicUrlFor(id, uri), ts: Date.now(), objects, style };

      setResults((prev) => ({ ...prev, [style]: [newItem, ...prev[style]] }));
      saveItemToHistory(style, newItem);
    } catch (e) {
      alert(`No se pudo generar (${style}): ${e.message}`);
    } finally { setBusy(false); }
  }

  async function regenerateItem(style, index) {
    const item = results[style]?.[index];
    if (!item || !selectedRoom) return;
    setBusy(true);
    try {
      const b64img = dataUriToBase64(item.uri);
      const prompt = buildRecompositionPrompt(style, item.objects, selectedRoom);
      const nd = await imageDims(item.uri);
      const dims = nd ? computeTargetDims(nd.w, nd.h, selectedRes) : null;

      const uri = await callImageModel(b64img, prompt, dims, selectedModel);

      const objects = await detectObjectsFromImageUri(uri);
      const id = makeHistoryId(style);
      const newItem = { id, uri, pubUrl: publicUrlFor(id, uri), ts: Date.now(), objects, style };

      setResults((prev) => {
        const copy = { ...prev };
        copy[style] = [newItem, ...copy[style]];
        return copy;
      });
      saveItemToHistory(style, newItem);
    } catch (e) {
      alert(`No se pudo regenerar (${style}): ${e.message}`);
    } finally { setBusy(false); }
  }

  async function editItem(style, index) {
    const item = results[style]?.[index];
    if (!item || !editInstruction.trim() || !selectedRoom) return;

    setBusy(true);
    try {
      const b64img = dataUriToBase64(item.uri);
      const prompt = buildEditPrompt(style, item.objects, editInstruction, selectedRoom);
      const nd = await imageDims(item.uri);
      const dims = nd ? computeTargetDims(nd.w, nd.h, selectedRes) : null;

      const uri = await callImageModel(b64img, prompt, dims, selectedModel);

      const objects = await detectObjectsFromImageUri(uri);

      const id = makeHistoryId(style);
      const newItem = {
        id,
        uri,
        pubUrl: publicUrlFor(id, uri),
        ts: Date.now(),
        objects,
        style
      };

      setResults((prev) => {
        const copy = { ...prev };
        copy[style] = [newItem, ...copy[style]];
        return copy;
      });
      saveItemToHistory(style, newItem);

      setEditInstruction("");
      setEditingItem(null);

    } catch (e) {
      alert(`No se pudo editar (${style}): ${e.message}`);
    } finally { setBusy(false); }
  }

  function deleteItem(style, index) {
    setResults((prev) => {
      const copy = { ...prev };
      copy[style] = copy[style].filter((_, i) => i !== index);
      return copy;
    });
  }

  function cancelEdit() {
    setEditInstruction("");
    setEditingItem(null);
  }

  const openLightbox = (uri) => setViewer({ open: true, uri });
  const closeLightbox = () => setViewer({ open: false, uri: null });

  useEffect(() => {
    const handleEsc = (e) => { if (e.key === 'Escape') closeLightbox(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  function resetAll() {
    setSelectedRoom(null);
    setSrc(null);
    setSrcB64(null);
    setSrcDims(null);
    setCustomInstruction("");
    setResults({});
    setEditInstruction("");
    setEditingItem(null);
    setEditingUserImage(false);
    if (fileRef.current) { try { fileRef.current.value = ""; } catch { } }
    if (cameraRef.current) { try { cameraRef.current.value = ""; } catch { } }
  }

  const canGenerate = !!srcB64 && !busy && !!selectedRoom;

  // Búsqueda POR IMAGEN: Google Lens sobre la imagen generada (URL pública real).
  // Lens analiza la foto entera y muestra productos visualmente similares a lo que
  // aparece de verdad en la imagen. Fallback a búsqueda por texto si no hay URL pública.
  // Recorta el objeto (obj.box_2d) de la imagen del item con canvas.
  // box_2d = [ymin,xmin,ymax,xmax] normalizado 0-1000 (formato Gemini 2.5).
  // Devuelve un data URL JPEG del recorte, o null si no hay box válido.
  function cropObjectDataUrl(uri, box) {
    return new Promise((resolve) => {
      if (!Array.isArray(box) || box.length !== 4) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const W = img.naturalWidth, H = img.naturalHeight;
          let [ymin, xmin, ymax, xmax] = box.map(Number);
          // Normalizar 0-1000 -> px
          let x = Math.round((xmin / 1000) * W);
          let y = Math.round((ymin / 1000) * H);
          let w = Math.round(((xmax - xmin) / 1000) * W);
          let h = Math.round(((ymax - ymin) / 1000) * H);
          // Margen del 8% alrededor para que el objeto no salga pegado al borde
          const mx = Math.round(w * 0.08), my = Math.round(h * 0.08);
          x = Math.max(0, x - mx); y = Math.max(0, y - my);
          w = Math.min(W - x, w + mx * 2); h = Math.min(H - y, h + my * 2);
          if (w < 8 || h < 8) { resolve(null); return; }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, x, y, w, h, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.92));
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = uri;
    });
  }

  // Sube un recorte (data URL) al proxy (rama crop) y devuelve su URL pública.
  async function uploadCrop(dataUrl) {
    const res = await fetch(PROXY_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "crop", image: dataUrl }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || !json.url) {
      throw new Error((json && json.error && json.error.message) || `Error ${res.status}`);
    }
    return json.url;
  }

  // Al clicar un objeto: recorta SOLO ese objeto de la imagen generada,
  // lo sube y abre Google Lens con el recorte (búsqueda por imagen del objeto).
  async function searchObjectByImage(item, obj) {
    // Abrir la pestaña YA (evita el bloqueador de popups); se rellena tras el await.
    const win = window.open('about:blank', '_blank');
    const fallbackText = () => {
      const q = `${obj.label} ${item.style || ''} ${selectedRoom || 'decoracion'}`.trim();
      return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
    };
    try {
      const dataUrl = await cropObjectDataUrl(item.uri, obj.box_2d);
      if (dataUrl) {
        const cropUrl = await uploadCrop(dataUrl);
        const lens = `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(cropUrl)}`;
        if (win) win.location = lens; else window.open(lens, '_blank');
        return;
      }
      // Sin box: búsqueda por texto del objeto
      if (win) win.location = fallbackText(); else window.open(fallbackText(), '_blank');
    } catch (e) {
      console.warn("Búsqueda por imagen falló, uso texto:", e.message);
      if (win) win.location = fallbackText(); else window.open(fallbackText(), '_blank');
    }
  }

  const availableStyles = selectedRoom ? ROOM_CONFIG[selectedRoom].styles : [];

  const allStyleKeys = [...availableStyles, "Personalizado"];

  const stylesWithResults = selectedRoom ?
    allStyleKeys
      .filter(style => results[style]?.length > 0)
      // Orden por lo último generado: arriba el estilo con la imagen más reciente.
      .sort((a, b) => latestTs(results[b]) - latestTs(results[a]))
    : [];

  if (!selectedRoom) {
    return (
      <div className="min-h-screen relative">
        {busy && (
          <div className="loading-overlay" role="status" aria-live="polite" aria-busy="true">
            <div className="spinner-triple">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
            </div>
            <p className="loading-text">IA generando lo solicitado...</p>
            <div className="progress-panel">
              <div className="progress-bar-track">
                <div className="progress-bar-fill" role="progressbar" aria-valuemin="0" aria-valuemax="100"></div>
              </div>
              <p className="secondary-status">Diseñando tu espacio...</p>
            </div>
          </div>
        )}

        <main className="max-w-6xl mx-auto px-4 py-8 text-center">
          <h1 className="app-title">DECORADOR DE ESPACIOS</h1>
          <h2 className="app-hero-title">Elige el espacio que quieres decorar</h2>
          <p className="app-hero-subtitle">Selecciona el tipo de estancia para ver los estilos disponibles</p>

          <div className="room-selector-container">
            <button className="room-button btn-3d" onClick={() => setSelectedRoom('salon')}>
              <span className="room-button-icon">🛋️</span>
              Salón
            </button>
            <button className="room-button btn-3d" onClick={() => setSelectedRoom('cocina')}>
              <span className="room-button-icon">🍳</span>
              Cocina
            </button>
            <button className="room-button btn-3d" onClick={() => setSelectedRoom('bano')}>
              <span className="room-button-icon">🛁</span>
              Baño
            </button>
            <button className="room-button btn-3d" onClick={() => setSelectedRoom('patio')}>
              <span className="room-button-icon">🌿</span>
              Patio
            </button>
          </div>

          <div className="flex justify-center mt-8">
            <button
              className="px-6 py-2 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/40 transition-all font-semibold"
              onClick={clearHistory}
            >
              🗑️ Limpiar Todo el Historial
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      {busy && (
        <div className="loading-overlay" role="status" aria-live="polite" aria-busy="true">
          <div className="spinner-triple">
            <div className="ring ring-1"></div>
            <div className="ring ring-2"></div>
            <div className="ring ring-3"></div>
          </div>
          <p className="loading-text">IA generando lo solicitado...</p>
          <div className="progress-panel">
            <div className="progress-bar-track">
              <div className="progress-bar-fill" role="progressbar" aria-valuemin="0" aria-valuemax="100"></div>
            </div>
            <p className="secondary-status">Transformando tu estancia...</p>
          </div>
        </div>
      )}

      {viewer.open && (
        <div className="lightbox" onClick={closeLightbox}>
          <div className="lightbox-controls">
            <button className="lightbox-close" onClick={closeLightbox}>&times;</button>
          </div>
          <img
            id="lightbox-img"
            src={viewer.uri}
            alt="Vista ampliada"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <header className="sticky top-0 z-10 py-3">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between relative">
          <button className="px-4 py-2 rounded-lg bg-gray-900 text-white disabled:opacity-50 btn-3d text-sm" onClick={resetAll} disabled={busy} type="button">
            ← Cambiar estancia
          </button>
          <h1 className="app-title room-header-title">DECORADOR DE {ROOM_CONFIG[selectedRoom].name.toUpperCase()}</h1>
          <div style={{ width: '140px' }}></div>

          <input
            ref={fileRef}
            id="input-subir-imagen-gallery"
            type="file"
            accept="image/*"
            onChange={onInputChange}
            style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", opacity: 0, zIndex: -1 }}
            aria-hidden="true"
            tabIndex={-1}
          />
          <input
            ref={cameraRef}
            id="input-subir-imagen-camera"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onInputChange}
            style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", opacity: 0, zIndex: -1 }}
            aria-hidden="true"
            tabIndex={-1}
          />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="md:col-span-1">
          <div className="bg-white rounded-xl shadow p-3">
            <h2 className="text-lg font-semibold mb-3">Imagen a Decorar</h2>
            {src ? (
              <div className="relative">
                <img
                  src={src}
                  alt={`${ROOM_CONFIG[selectedRoom].name} original`}
                  className="w-full rounded-lg object-contain bg-white cursor-zoom-in"
                  style={{ imageRendering: "auto" }}
                  onClick={() => setViewer({ open: true, uri: src })}
                />
                <div className="absolute top-2 right-2 flex gap-1">
                  <button
                    className="p-1.5 rounded bg-white/90 border text-sm edit-user-image-btn"
                    onClick={() => setEditingUserImage(true)}
                    type="button"
                    title={`Editar imagen del ${ROOM_CONFIG[selectedRoom].name}`}
                    aria-label="Editar imagen"
                    disabled={busy}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                  </button>
                  <button
                    className="p-1.5 rounded bg-white/90 border text-sm clear-objects-btn"
                    onClick={removeObjectsFromImage}
                    type="button"
                    title={`Eliminar todos los objetos del ${ROOM_CONFIG[selectedRoom].name}`}
                    aria-label="Eliminar objetos"
                    disabled={busy}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="border-2 border-dashed rounded-lg p-8 text-center text-gray-500 cursor-pointer hover:border-acc hover:shadow-lg transition-all"
                onClick={() => {
                  openFilePicker('gallery');
                }}
              >
                <div className="icon mb-4 text-4xl">📸</div>
                <h3 className="text-lg mb-2">Sube una imagen del {ROOM_CONFIG[selectedRoom].name}</h3>
                <p className="text-sm">Haz clic aquí para cargar una imagen</p>

                {/* Mobile menu REMOVED */}
              </div>
            )}
          </div>

          {editingUserImage && src && (
            <div className="bg-white rounded-xl shadow p-3 mt-4 animate-in">
              <h3 className="font-semibold mb-2">Instrucciones Personalizadas</h3>
              <textarea
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                placeholder={`Escribe aquí tus instrucciones para modificar el ${ROOM_CONFIG[selectedRoom].name}...`}
                className="w-full p-2 border border-gray-300 rounded text-sm text-gray-900"
                rows="3"
                autoFocus
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={generateCustom}
                  disabled={!customInstruction.trim() || !srcB64 || busy}
                  className="px-3 py-2 bg-blue-600 text-white rounded text-sm disabled:opacity-50"
                >
                  Aplicar Instrucción
                </button>
                <button
                  onClick={() => {
                    setEditingUserImage(false);
                    setCustomInstruction("");
                  }}
                  disabled={busy}
                  className="px-3 py-2 bg-gray-500 text-white rounded text-sm disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
              <p className="text-xs text-gray-600 mt-2">
                <strong>Ejemplos:</strong> "Pinta las paredes de azul", "Añade una lámpara moderna",
                "Cambia el suelo por madera", "Elimina todos los cuadros"
              </p>
            </div>
          )}

          <div className="bg-white rounded-xl shadow p-3 mt-4 quality-selector">
            <h3 className="font-semibold mb-2">Modelo IA · <span className="text-gray-400 text-xs">Calidad / Precio</span></h3>
            <div className="model-provider-layout" role="group" aria-label="Seleccionar modelo">
              {[
                { provider: 'OPENAI', models: [{ id: 'openai-image-2-low', label: 'IMAGE 2 LOW' }, { id: 'openai-image-2-6-sunburst', label: 'SUNBURST' }, { id: 'openai-image-2-6-flare', label: 'FLARE' }] },
                { provider: 'MICROSOFT', models: [{ id: 'mai-flash', label: 'FLASH' }, { id: 'mai-pro', label: 'PRO' }] },
                { provider: 'FLUX', models: [{ id: 'flux-fast', label: 'FAST' }, { id: 'flux-quality', label: 'QUALITY' }] },
                { provider: 'FLOW', models: [{ id: 'flow-nano-banana-3', label: 'NANO BANANA 3' }, { id: 'flow-nano-banana-2', label: 'NANO BANANA 2' }, { id: 'flow-nano-banana-pro', label: 'NANO BANANA PRO' }, { id: 'flow-nano-banana-2-lite', label: 'NANO BANANA 2 LITE' }] },
              ].map((group) => (
                <div className="model-provider-column" key={group.provider}>
                  <span className="model-provider-title block text-center mb-1">{group.provider}</span>

                  <div className="model-toggle-group">
                    {group.models.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`model-toggle ${selectedModel === m.id ? 'active' : ''}`}
                        onClick={() => setSelectedModel(m.id)}
                        data-model={m.id}
                        disabled={busy}
                        aria-pressed={selectedModel === m.id}
                        aria-describedby="model-tooltip"
                        data-tooltip={window.MODEL_TOOLTIP_TEXTS[m.id] || ''}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              La decoración conserva el formato y la perspectiva de tu foto.
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 mt-4 res-selector">
            <h3 className="font-semibold mb-2">Resolución de la imagen</h3>
            <div className="res-toggle">
              {RES_OPTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`res-btn ${selectedRes === r ? 'active' : ''}`}
                  onClick={() => setSelectedRes(r)}
                  disabled={busy}
                  aria-pressed={selectedRes === r}
                >
                  {r}px
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Lado largo de la imagen (se mantiene el formato de tu foto). 4096px se genera al máximo y se reescala en tu equipo.
            </p>
          </div>
        </section>

        <section className="md:col-span-2">
          <div className="bg-white rounded-xl shadow p-3 mb-4" style={{ width: 'fit-content', marginLeft: 'auto', marginRight: 'auto' }}>
            <h2 className="text-lg font-semibold mb-3 text-center gradient-text app-section-title">Estilos Disponibles para {ROOM_CONFIG[selectedRoom].name}</h2>
            <div className="style-buttons-container">
              {availableStyles.map((style) => (
                <button key={style} className="style-btn" onClick={() => generateOne(style)} disabled={!canGenerate} type="button">
                  {style}
                </button>
              ))}
            </div>
          </div>

          {stylesWithResults.map((style) => (
            <div key={style} className="bg-white rounded-xl shadow p-3 mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">{style}</h3>
                {style === "Personalizado" && results.Personalizado.length > 0 && (
                  <span className="text-xs text-gray-500 italic truncate max-w-xs">
                    {results.Personalizado[0].instruction}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {results[style]?.map((r, idx) => (
                  <figure key={r.ts} className="relative">
                    <img
                      src={r.uri}
                      alt={`${style} generado`}
                      className="w-full rounded-lg object-contain bg-white cursor-zoom-in"
                      style={{ imageRendering: "auto" }}
                      onClick={() => setViewer({ open: true, uri: r.uri })}
                    />

                    <div className="absolute top-2 right-2 flex gap-1">
                      <a
                        href={r.uri}
                        // CAMBIO: Extensión .jpg para evitar error en IrfanView
                        download={`decor-${ROOM_CONFIG[selectedRoom].name}-${style}-${r.ts}.jpg`}
                        className="p-1.5 rounded bg-white/90 border text-sm download-btn"
                        title="Descargar imagen"
                        aria-label="Descargar imagen"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                      </a>
                      <button
                        className="p-1.5 rounded bg-white/90 border text-sm regenerate-btn"
                        onClick={() => regenerateItem(style, idx)}
                        type="button"
                        title="Recolocar mismos objetos con cambios notorios"
                        aria-label="Regenerar imagen"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                      </button>
                      <button
                        className="p-1.5 rounded bg-white/90 border text-sm edit-btn"
                        onClick={() => setEditingItem({ style, index: idx })}
                        type="button"
                        title="Editar imagen con instrucciones específicas"
                        aria-label="Editar imagen"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </button>
                      <button
                        className="p-1.5 rounded bg-white/90 border text-sm delete-btn"
                        onClick={() => deleteItem(style, idx)}
                        type="button"
                        title="Eliminar imagen"
                        aria-label="Eliminar imagen"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </div>

                    {editingItem && editingItem.style === style && editingItem.index === idx && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Instrucciones de edición:
                        </label>
                        <textarea
                          value={editInstruction}
                          onChange={(e) => setEditInstruction(e.target.value)}
                          placeholder={`Ej: Añade una planta, cambia el color del suelo...`}
                          className="w-full p-2 border border-gray-300 rounded text-sm text-gray-900"
                          rows="3"
                        />
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => editItem(style, idx)}
                            disabled={!editInstruction.trim() || busy}
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm disabled:opacity-50"
                          >
                            Aplicar cambios
                          </button>
                          <button
                            onClick={cancelEdit}
                            disabled={busy}
                            className="px-3 py-1 bg-gray-500 text-white rounded text-sm disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        </div>
                        <p className="text-xs text-gray-600 mt-2">
                          <strong>Ejemplos:</strong> "Añade una planta", "Cambia los muebles de color",
                          "Elimina elementos", "Mueve la iluminación"
                        </p>
                      </div>
                    )}

                    <ul className="mt-2 text-xs text-gray-700 list-disc list-inside space-y-0.5 shop-object-list">
                      {(Array.isArray(r.objects) && r.objects.length > 0
                        ? r.objects
                        : (ROOM_SHOPPING[selectedRoom] || []).map((label) => ({ label }))
                      ).map((obj, i2) => (
                        <li key={i2}>
                          <button
                            type="button"
                            className="shop-object-link"
                            onClick={() => searchObjectByImage(r, obj)}
                            title={`Buscar "${obj.label}" por imagen (recorta el objeto de la foto)`}
                          >
                            {obj.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </figure>
                ))}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

// Textos de popup por modelo (kit canónico dibujo_lineas_copia)
window.MODEL_TOOLTIP_TEXTS = {
    'openai-image-2-6-sunburst': 'gpt-image-2.6-sunburst · máxima calidad',
    'openai-image-2-6-flare': 'gpt-image-2.6-flare · casi Sunburst',
    'mai-flash': 'mai-image-2.7-flash · mejor valor',
    'mai-pro': 'mai-image-2.7 · máxima edición',
    'flux-fast': 'flux-3.1-fast · rápido',
    'flux-quality': 'flux-3.1-quality · detalle fino',
    'flow-nano-banana-3': 'Flow · Nano Banana 3 (la generación más nueva, gratis)',
    'flow-nano-banana-2': 'Flow · Nano Banana 2 (gratis)',
    'flow-nano-banana-pro': 'Flow · Nano Banana Pro (gratis)',
    'flow-nano-banana-2-lite': 'Flow · Nano Banana 2 Lite (gratis)',
    'openai-medium': 'Fondo transparente, Muy rápido',
    'openai-high': 'Fondo transparente',
    'openai-xhigh': 'Precisión en edición, Consistencia (Rostros y Cara).',
    'openai-max-flare': 'Más barato que Sunburst',
    'openai-max-sunburst': 'Precisión en edición, Consistencia (Rostros y Cara).',
    'gemini-2': 'Gemini 2 · el más ligero y económico del grupo',
    'gemini-flash': 'Texto en imágenes, Rápido.',
    'gemini-pro': 'Máxima calidad, Perfecto para texto',
    'qwen-pro': 'Texto nítido 10px y 12 idiomas, Layouts densos, El más barato, Seed reproducible',
    'openai-image-2-low': 'OpenAI image 2 (gpt-image-2) en calidad baja. La opción más rápida y económica; menos detalle.',
    'openai-image-2': 'OpenAI image 2 (gpt-image-2) en calidad media. La más rápida de su gama.',
    'openai-image-2-high': 'OpenAI image 2 (gpt-image-2) en calidad alta. Más detalle y coste superior a MEDIUM.'
};

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);

// Tooltip de modelos (popup hover) — delegación global (funciona con re-renders de React)
(function initModelTooltip() {
    const tooltip = document.getElementById('model-tooltip');
    if (!tooltip) return;
    const TOOLTIP_GAP = 10;
    const hide = () => {
        tooltip.classList.remove('visible', 'tip-above', 'tip-below');
        tooltip.setAttribute('aria-hidden', 'true');
        tooltip.textContent = '';
    };
    const show = (btn) => {
        const text = (btn.getAttribute('data-tooltip') || '').trim();
        if (!text) { hide(); return; }
        tooltip.textContent = text;
        tooltip.classList.remove('tip-above', 'tip-below');
        tooltip.classList.add('visible');
        tooltip.setAttribute('aria-hidden', 'false');
        const rect = btn.getBoundingClientRect();
        const tw = tooltip.offsetWidth;
        const th = tooltip.offsetHeight;
        let left = rect.left + rect.width / 2 - tw / 2;
        left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
        let top = rect.top - th - TOOLTIP_GAP;
        if (top < 8) { top = rect.bottom + TOOLTIP_GAP; tooltip.classList.add('tip-below'); }
        else { tooltip.classList.add('tip-above'); }
        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
    };
    document.addEventListener('mouseover', (e) => { const b = e.target.closest('.model-toggle'); if (b) show(b); });
    document.addEventListener('mouseout', (e) => { const b = e.target.closest('.model-toggle'); if (b) hide(); });
    document.addEventListener('focusin', (e) => { const b = e.target.closest('.model-toggle'); if (b) show(b); });
    document.addEventListener('focusout', (e) => { const b = e.target.closest('.model-toggle'); if (b) hide(); });
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
})();



