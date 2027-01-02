import { enlazarFlow } from './centro.js?v=70';
/**
 * Módulo del clonador de estilos (captura/URL + Design DNA + DeepSeek + editor + exportador + historial).
 * Integrado en apps/centro-estilos/.
 */
import { sistema, esmalte, sanitizeCssText, isValidGoogleFontUrl } from './biblioteca/selector.js?v=64';

const $ = id => document.getElementById(id);
const RESERVED_IDS = new Set(['original', 'aurora', 'orbita', 'bruma', 'nacar', 'global', 'auto', 'default']);
const ID_REGEX = /^[a-z][a-z0-9-]{1,27}$/;

const SVG_ALLOWED_TAGS = new Set([
  'svg', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
]);
const SVG_ALLOWED_ATTRS = new Set([
  'xmlns', 'viewbox', 'width', 'height', 'fill', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity',
  'stroke-opacity', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1',
  'x2', 'y2', 'points', 'transform', 'id', 'offset', 'stop-color',
  'stop-opacity', 'gradientunits', 'gradienttransform', 'preserveaspectratio',
  'aria-hidden', 'focusable',
]);
const ALLOWED_PANEL_PROPS = new Set(['backdrop-filter', '-webkit-backdrop-filter', 'background', 'border-color', 'box-shadow', 'outline']);
const ALLOWED_HOVER_PROPS = new Set(['background', 'border-color', 'box-shadow', 'backdrop-filter', '-webkit-backdrop-filter']);
const ALLOWED_ACTION_PROPS = new Set(['background', 'color', 'border-color', 'box-shadow', 'text-shadow', 'border-radius']);
const ALLOWED_THUMB_PROPS = new Set(['background', 'background-image', 'box-shadow', 'border', 'border-radius', 'transform', 'opacity', 'width', 'height', 'top', 'left', 'right', 'bottom', 'aspect-ratio']);

const TOKEN_DEFAULTS = {
  '--ag-bg': '#0c1324',
  '--ag-panel': '#141f38',
  '--ag-ink': '#f1f5f9',
  '--ag-muted': '#cbd5e1',
  '--ag-accent': '#38bdf8',
  '--ag-action': '#0369a1',
  '--ag-action-ink': '#ffffff',
  '--ag-line': '#2a3c5e',
  '--ag-radio': '16px',
  '--ag-shadow': '0 14px 32px rgba(0, 0, 0, 0.42)',
};

const TOKEN_DEFS = [
  ['--ag-bg', 'Fondo de página', 'color'],
  ['--ag-panel', 'Paneles y tarjetas', 'color'],
  ['--ag-ink', 'Texto principal', 'color'],
  ['--ag-muted', 'Texto secundario', 'color'],
  ['--ag-accent', 'Color acento y foco', 'color'],
  ['--ag-action', 'Fondo botón principal', 'color'],
  ['--ag-action-ink', 'Texto botón principal', 'color'],
  ['--ag-line', 'Borde de líneas', 'color'],
  ['--ag-radio', 'Radio de esquinas', 'text'],
  ['--ag-shadow', 'Sombra / relieve CSS', 'text'],
];

const ROLE_LABELS = {
  background: 'Fondo',
  text: 'Texto',
  accent: 'Acento', detalle: 'Matiz',
  unassigned: 'Muestra',
};

const state = {
  authenticated: false,
  authConfigured: false,
  authModeLabel: 'Desconocido',
  imageDataUrl: '',
  imageFileName: '',
  imageIsJpeg: false,
  canvasMetrics: null,
  urlData: null,
  inspectedRawUrl: '',
  theme: null,
  compiledCss: '',
  snippetsText: '',
  modalPrevFocus: null,
  confirmResolve: null,
  extracting: false,
  inspectingUrl: false,
  savingLive: false,
};

const historyMgr = typeof window.HistoryManager === 'function'
  ? new window.HistoryManager('centro_estilos_extractor', 'history.php')
  : null;

/* ---------------- Matemáticas Design DNA (dna-593e39b: color-math.mjs + measure-colors.mjs) ---------------- */

function srgbToLab([r, g, b]) {
  const f = v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [f(r), f(g), f(b)];
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const t = v => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  [x, y, z] = [t(x), t(y), t(z)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function deltaE(a, b) {
  const [L1, A1, B1] = srgbToLab(a);
  const [L2, A2, B2] = srgbToLab(b);
  return Math.hypot(L1 - L2, A1 - A2, B1 - B2);
}

function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function parseHexColor(s) {
  const m = String(s || '').trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function extractFirstRgb(cssColor) {
  const str = String(cssColor || '').trim();
  const hexMatch = str.match(/#[0-9a-f]{3}(?:[0-9a-f]{3})?/i);
  if (hexMatch) return parseHexColor(hexMatch[0]);
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

function hsv([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  const l = (max + min) / 2;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  return [(h + 360) % 360, s, l];
}

function relativeLuminance([r, g, b]) {
  const f = c => {
    const v = Math.max(0, Math.min(255, c)) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(c1, c2) {
  if (!c1 || !c2) return null;
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function mix32(value) {
  let x = (value + 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
}

function sampleIndex(sample, totalPixels, sampleCount) {
  const start = Math.floor((sample * totalPixels) / sampleCount);
  const end = Math.floor(((sample + 1) * totalPixels) / sampleCount);
  return start + (mix32(sample) % Math.max(1, end - start));
}

function kmeansDesignDna(pixels, k = 8, iters = 24) {
  const sorted = [...pixels].sort((a, b) => (a[0] * 3 + a[1] * 6 + a[2]) - (b[0] * 3 + b[1] * 6 + b[2]));
  const centers = [[...sorted[0]]];
  const nearest = new Array(pixels.length).fill(Infinity);
  while (centers.length < k) {
    const last = centers[centers.length - 1];
    let far = 0, fd = -1;
    for (let p = 0; p < pixels.length; p++) {
      const dx = pixels[p][0] - last[0];
      const dy = pixels[p][1] - last[1];
      const dz = pixels[p][2] - last[2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < nearest[p]) nearest[p] = d;
      if (nearest[p] > fd) { fd = nearest[p]; far = p; }
    }
    if (fd <= 0) break;
    centers.push([...pixels[far]]);
  }
  k = centers.length;
  const assign = new Array(pixels.length).fill(0);
  for (let it = 0; it < iters; it++) {
    let moved = false;
    for (let p = 0; p < pixels.length; p++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) {
        const dx = pixels[p][0] - centers[c][0];
        const dy = pixels[p][1] - centers[c][1];
        const dz = pixels[p][2] - centers[c][2];
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bd) { bd = d; best = c; }
      }
      if (assign[p] !== best) { assign[p] = best; moved = true; }
    }
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let p = 0; p < pixels.length; p++) {
      const s = sums[assign[p]];
      s[0] += pixels[p][0];
      s[1] += pixels[p][1];
      s[2] += pixels[p][2];
      s[3]++;
    }
    for (let c = 0; c < k; c++) {
      if (sums[c][3] > 0) {
        centers[c] = [sums[c][0] / sums[c][3], sums[c][1] / sums[c][3], sums[c][2] / sums[c][3]];
      }
    }
    if (!moved) break;
  }
  const counts = new Array(k).fill(0);
  for (const a of assign) counts[a]++;
  return centers
    .map((center, i) => ({ center, share: counts[i] / pixels.length }))
    .filter(c => c.share > 0)
    .sort((a, b) => b.share - a.share);
}

function mergeSimilarClusters(clusters, maxDE = 2.5) {
  const merged = [];
  for (const c of clusters) {
    const near = merged.find(m => deltaE(m.center, c.center) <= maxDE);
    if (near) {
      const total = near.share + c.share;
      near.center = near.center.map((v, i) => (v * near.share + c.center[i] * c.share) / total);
      near.share = total;
    } else {
      merged.push({ center: [...c.center], share: c.share });
    }
  }
  return merged.sort((a, b) => b.share - a.share);
}

// Segunda pasada: rescata familias pequeñas que k-means agrupa con superficies neutras.
function maticesLocales(pixels) {
  const bins = new Map();
  for (const rgb of pixels) {
    const [h,s,l] = hsv(rgb);
    if (s < .19 || l < .17 || l > .9 || Math.max(...rgb)-Math.min(...rgb)<30) continue;
    const key = Math.floor((h+9)%360/18);
    const bin = bins.get(key) || {sum:[0,0,0], n:0, weight:0};
    const w = (Math.max(...rgb)-Math.min(...rgb))**2 * l;
    bin.n++;
    bin.weight += w;
    rgb.forEach((v,i)=>bin.sum[i]+=v*w);
    bins.set(key,bin);
  }
  const picked=[];
  for(const bin of [...bins.values()].sort((a,b)=>b.weight-a.weight)){
    if(bin.n<Math.max(8,pixels.length*.001))continue;
    const rgb=bin.sum.map(x=>Math.round(x/bin.weight));
    if(picked.every(c=>deltaE(c,rgb)>10))picked.push(rgb);
    if(picked.length===8)break;
  }
  return picked.map(c=>({hex:rgbToHex(c),role:'detalle',coverage:0}));
}
function assignDesignDnaRoles(clusters) {
  const entries = clusters.map(({ center, share }) => {
    const [h, s, l] = hsv(center);
    return { center, share, h, s, l, role: 'unassigned' };
  });
  const taken = new Set();
  entries[0].role = 'background';
  taken.add(0);
  const bgL = entries[0].l;

  let textIdx = -1, bestC = 0;
  entries.forEach((e, i) => {
    if (taken.has(i)) return;
    const c = Math.abs(e.l - bgL);
    if (e.share >= 0.005 && c > bestC) { bestC = c; textIdx = i; }
  });
  if (textIdx >= 0 && bestC > 0.25) {
    entries[textIdx].role = 'text';
    taken.add(textIdx);
  }

  const accents = entries
    .map((e, i) => ({ e, i }))
    .filter(({ e, i }) => !taken.has(i) && e.s >= 0.25 && e.share >= 0.002 && e.l >= 0.08 && e.l <= 0.92)
    .map(({ e, i }) => ({
      e,
      i,
      score: e.s * deltaE(e.center, entries[0].center) * Math.sqrt(Math.min(e.share, 0.02) / 0.02),
    }))
    .sort((a, b) => b.score - a.score);
  if (accents.length > 0) {
    entries[accents[0].i].role = 'accent';
    taken.add(accents[0].i);
  }
  return entries;
}

function deriveSuggestedTokens(rolesPalette) {
  const bgEntry = rolesPalette.find(p => p.role === 'background') || rolesPalette[0];
  const isDark = bgEntry.l < 0.45;
  const bgRgb = bgEntry.center;
  const panelEntry = rolesPalette.find((p, i) => i > 0 && p.role === 'unassigned' && Math.abs(p.l - bgEntry.l) < 0.28);
  const panelRgb = panelEntry
    ? panelEntry.center
    : bgRgb.map(v => Math.max(0, Math.min(255, isDark ? v + 14 : v - 10)));

  const textEntry = rolesPalette.find(p => p.role === 'text');
  let inkRgb = textEntry ? textEntry.center : (isDark ? [241, 245, 249] : [18, 24, 38]);
  if ((contrastRatio(inkRgb, panelRgb) || 0) < 4.5) {
    inkRgb = isDark ? [241, 245, 249] : [15, 23, 42];
  }
  const mutedRgb = inkRgb.map((v, i) => Math.round(v * 0.68 + panelRgb[i] * 0.32));

  const accentEntry = rolesPalette.find(p => p.role === 'accent');
  const accentRgb = accentEntry ? accentEntry.center : (isDark ? [56, 189, 248] : [73, 65, 207]);
  const actionRgb = accentRgb;
  const whiteDist = contrastRatio([255, 255, 255], actionRgb) || 0;
  const darkDist = contrastRatio([12, 20, 34], actionRgb) || 0;
  const actionInkHex = whiteDist >= darkDist ? '#ffffff' : '#0c1422';
  const lineRgb = panelRgb.map((v, i) => Math.round(v * 0.72 + inkRgb[i] * 0.28));

  return {
    scheme: isDark ? 'dark' : 'light',
    tokens: {
      '--ag-bg': rgbToHex(bgRgb),
      '--ag-panel': rgbToHex(panelRgb),
      '--ag-ink': rgbToHex(inkRgb),
      '--ag-muted': rgbToHex(mutedRgb),
      '--ag-accent': rgbToHex(accentRgb),
      '--ag-action': rgbToHex(actionRgb),
      '--ag-action-ink': actionInkHex,
      '--ag-line': rgbToHex(lineRgb),
      '--ag-radio': '16px',
      '--ag-shadow': isDark ? '0 14px 32px rgba(0, 0, 0, 0.45)' : '0 10px 26px rgba(15, 23, 42, 0.12)',
    },
  };
}

function measureImageDesignDna(imgEl, isJpeg = false) {
  const natW = imgEl.naturalWidth || 1;
  const natH = imgEl.naturalHeight || 1;
  const scale = Math.min(1, 1440 / Math.max(natW, natH));
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  // Equivalente exacto a sharp.flatten({ background: '#ffffff' })
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h).data;
  const totalPixels = w * h;
  const sampleCount = Math.min(totalPixels, 160000);
  const pixels = new Array(sampleCount);
  for (let s = 0; s < sampleCount; s++) {
    const idx = sampleIndex(s, totalPixels, sampleCount) * 4;
    pixels[s] = [imgData[idx], imgData[idx + 1], imgData[idx + 2]];
  }

  const maxDE = isJpeg ? 5 : 2.5;
  const clusters = mergeSimilarClusters(kmeansDesignDna(pixels, 8, 24), maxDE);
  const rolesPalette = assignDesignDnaRoles(clusters);
  const derived = deriveSuggestedTokens(rolesPalette);

  return {
    method: 'design-dna-593e39b-canvas',
    k: 8,
    sourceWidth: natW,
    sourceHeight: natH,
    sampledWidth: w,
    sampledHeight: h,
    sampledPixels: sampleCount,
    mergeMaxDeltaE: maxDE,
    scheme: derived.scheme,
    palette: rolesPalette.map(p => ({
      hex: rgbToHex(p.center),
      coverage: Number(p.share.toFixed(4)),
      role: p.role,
    })).concat(maticesLocales(pixels)),
    suggestedTokens: derived.tokens,
  };
}

function computeTokenDeltaE(measuredPalette, tokens) {
  if (!Array.isArray(measuredPalette) || !measuredPalette.length) return null;
  const keys = ['--ag-bg', '--ag-panel', '--ag-ink', '--ag-accent', '--ag-action'];
  const distances = [];
  for (const key of keys) {
    const rgb = extractFirstRgb(tokens?.[key]);
    if (!rgb) continue;
    let best = Infinity;
    for (const p of measuredPalette) {
      const refRgb = parseHexColor(p.hex);
      if (!refRgb) continue;
      const d = deltaE(rgb, refRgb);
      if (d < best) best = d;
    }
    if (Number.isFinite(best)) distances.push(best);
  }
  if (!distances.length) return null;
  const mean = distances.reduce((a, b) => a + b, 0) / distances.length;
  const max = Math.max(...distances);
  return { mean: Number(mean.toFixed(1)), max: Number(max.toFixed(1)) };
}

/* ---------------- Sanitización SVG y compilación CSS en cliente ---------------- */

function sanitizeSvgClient(svgRaw) {
  const svg = String(svgRaw || '').trim();
  if (!svg || svg.length > 16384 || !svg.toLowerCase().includes('<svg')) return '';
  if (svg.includes('\0') || svg.includes('\\')) return '';
  try {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const root = doc.documentElement;
    if (doc.querySelector('parsererror') || !root || root.tagName.toLowerCase() !== 'svg') {
      return '';
    }

    const sanitizeAttrs = (el, isRoot) => {
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim();
        if (!SVG_ALLOWED_ATTRS.has(name)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (isRoot && name === 'xmlns' && val === 'http://www.w3.org/2000/svg') {
          continue;
        }
        const compact = val.replace(/\s+/g, '').toLowerCase();
        if (
          compact.includes('javascript:') ||
          compact.includes('vbscript:') ||
          compact.includes('data:') ||
          compact.includes('http:') ||
          compact.includes('https:') ||
          compact.includes('//') ||
          compact.includes('\\')
        ) {
          el.removeAttribute(attr.name);
          continue;
        }
        const urls = [...compact.matchAll(/url\(([^)]*)\)/gi)];
        let badUrl = false;
        for (const m of urls) {
          const ref = (m[1] || '').replace(/^["']|["']$/g, '');
          if (!/^#[a-z_][a-z0-9_-]*$/i.test(ref)) {
            badUrl = true;
            break;
          }
        }
        if (badUrl) el.removeAttribute(attr.name);
      }
    };

    const walk = node => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 8 || child.nodeType === 7) {
          child.remove();
          continue;
        }
        if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (!SVG_ALLOWED_TAGS.has(tag)) {
            child.remove();
            continue;
          }
          sanitizeAttrs(child, false);
          walk(child);
        }
      }
    };

    sanitizeAttrs(root, true);
    walk(root);
    return new XMLSerializer().serializeToString(root);
  } catch {
    return '';
  }
}

function normalizeThemeId(rawId, fallback = 'tema-clonado') {
  let clean = String(rawId || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  if (!clean || !/^[a-z]/.test(clean)) clean = 't-' + clean;
  clean = clean.slice(0, 28).replace(/-+$/g, '');
  if (!ID_REGEX.test(clean)) clean = fallback;
  if (RESERVED_IDS.has(clean)) clean = (clean + '-clon').slice(0, 28);
  return clean;
}

function sanitizeTokenCssValue(val, fallback = '') {
  const raw = String(val || '').trim();
  const safe = sanitizeCssText(raw);
  if (!safe || /[;{}]/.test(safe) || /data:/i.test(safe)) return fallback;
  return safe;
}

function sanitizeCssDeclarations(raw, allowedProps) {
  const src = String(raw || '').trim();
  if (!src || src.includes('{') || src.includes('}') || src.includes('<') || src.includes('\\')) return '';
  const out = [];
  for (const part of src.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();
    if (!allowedProps.has(prop)) continue;
    const safeVal = sanitizeTokenCssValue(val, '');
    if (safeVal) out.push(`${prop}: ${safeVal}`);
  }
  return out.join('; ');
}

function getSanitizedTheme(rawTheme) {
  const tRaw = rawTheme?.tokens || {};
  const eRaw = rawTheme?.extras || {};
  const tokens = {};
  for (const [key] of TOKEN_DEFS) {
    tokens[key] = sanitizeTokenCssValue(tRaw[key], TOKEN_DEFAULTS[key]);
  }
  const gfont = String(eRaw.googleFontUrl || '').trim();
  return {
    id: normalizeThemeId(rawTheme?.id || rawTheme?.nombre || 'tema-clonado'),
    nombre: String(rawTheme?.nombre || rawTheme?.id || 'Tema clonado').trim().slice(0, 48),
    detalle: String(rawTheme?.detalle || 'Estilo personalizado').trim().slice(0, 64),
    descripcion: String(rawTheme?.descripcion || '').trim().slice(0, 220),
    esquema: rawTheme?.esquema === 'light' ? 'light' : 'dark',
    tokens,
    extras: {
      zonas:Array.isArray(eRaw.zonas)?eRaw.zonas.slice(0,9).map(x=>sanitizeTokenCssValue(x,'')):[],
      baseVisual:['original','aurora','orbita','bruma','nacar'].includes(eRaw.baseVisual)?eRaw.baseVisual:'',
      volumen:[1,2].includes(eRaw.volumen)?eRaw.volumen:0,
      saliente:sanitizeTokenCssValue(eRaw.saliente,'none'),
      hundido:sanitizeTokenCssValue(eRaw.hundido,'none'),
      tipoPar: Number.isInteger(eRaw.tipoPar)&&familias[eRaw.tipoPar]?eRaw.tipoPar:-1,
      pesoTitulo:eRaw.pesoTitulo===600?600:700,
      fontFamily: sanitizeTokenCssValue(eRaw.fontFamily, '"Segoe UI", system-ui, sans-serif'),
      googleFontUrl: isValidGoogleFontUrl(gfont) ? gfont : '',
      panelCss: sanitizeCssDeclarations(eRaw.panelCss, ALLOWED_PANEL_PROPS),
      cardCss: sanitizeCssDeclarations(eRaw.cardCss, ALLOWED_HOVER_PROPS),
      hoverCss: sanitizeCssDeclarations(eRaw.hoverCss, ALLOWED_HOVER_PROPS),
      actionCss: sanitizeCssDeclarations(eRaw.actionCss, ALLOWED_ACTION_PROPS),
      bgDecorSvg: sanitizeSvgClient(eRaw.bgDecorSvg || ''),
      thumbBaseCss: sanitizeCssDeclarations(eRaw.thumbBaseCss, ALLOWED_THUMB_PROPS),
      thumbBeforeCss: sanitizeCssDeclarations(eRaw.thumbBeforeCss, ALLOWED_THUMB_PROPS),
      thumbAfterCss: sanitizeCssDeclarations(eRaw.thumbAfterCss, ALLOWED_THUMB_PROPS),
      notasAdaptacion: String(eRaw.notasAdaptacion || '').trim().slice(0, 600),
    },
    ...(rawTheme?.origen ? { origen: rawTheme.origen } : {}),
    ...(rawTheme?.dnaPalette ? { dnaPalette: rawTheme.dnaPalette } : {}),
    ...(rawTheme?.skillMarkdown ? { skillMarkdown: rawTheme.skillMarkdown } : {}),
  };
}

function compileThemeCssClient(theme) {
  const safeTheme = getSanitizedTheme(theme);
  const id = safeTheme.id;
  const t = safeTheme.tokens;
  const e = safeTheme.extras;
  const sel = e.baseVisual?`[data-ag-relieve="${id}"]`:`[data-ag-tema="${id}"]`;
  const lines = [];

  let bgVal = t['--ag-bg'];
  if (e.bgDecorSvg) {
    bgVal = `url("data:image/svg+xml,${encodeURIComponent(e.bgDecorSvg)}") center / cover no-repeat fixed, ${bgVal}`;
  }

  const vars = [
    `--ag-bg: ${bgVal}`,
    `--ag-panel: ${t['--ag-panel']}`,
    `--ag-ink: ${t['--ag-ink']}`,
    `--ag-muted: ${t['--ag-muted']}`,
    `--ag-accent: ${t['--ag-accent']}`,
    `--ag-action: ${t['--ag-action']}`,
    `--ag-action-ink: ${t['--ag-action-ink']}`,
    `--ag-line: ${t['--ag-line']}`,
    `--ag-radio: ${t['--ag-radio']}`,
    `--ag-shadow: ${t['--ag-shadow']}`,
    `--ag-font: ${e.fontFamily}`,
  ];
  lines.push(`${sel} {\n  ${vars.join(';\n  ')};\n}`);

  const zonas=[".topbar,.panel-head,.ag-cabecera", ".empty,.ag-tarjeta,.card", ".composer-footer,.panel-footer,.composer-actions", "textarea,.control,.mode-switch,.pc", ":where(button:not(.is-active):not(.btn-generate):not(.ag-accion):not([aria-pressed=true]))", ".examples button:nth-child(3n+1)", ".examples button:nth-child(3n+2)", ".examples button:nth-child(3n)", ".studio.panel-canvas:has(.empty)"];
  e.zonas.forEach((value,i)=>{
    if(value)lines.push(sel+' body :is('+zonas[i]+'){--ag-panel:'+value+';}');
  });
  lines.push(reglasTipo(sel,e));
  if(e.baseVisual)lines.splice(0,lines.length,e.volumen?sel+'{--ag-shadow:'+t['--ag-shadow']+';}':sel+'{}');
  if(e.volumen){
    lines.push(sel+'{--ag-saliente:'+e.saliente+';--ag-hundido:'+e.hundido+';}');
    lines.push("html@S@S@S@S body :is(.ag-panel,.ag-tarjeta,.panel,.topbar,.card,.mt-placa){box-shadow:var(--ag-shadow)!important}\nhtml@S@S@S@S body :is(button,.ag-accion,.ag-boton,.mt-accion,.mode-switch,.estilo-trigger,.pc){box-shadow:var(--ag-saliente)!important}\nhtml@S@S@S@S body :is(button,.ag-accion,.ag-boton):hover:not(:disabled){box-shadow:var(--ag-shadow)!important}\nhtml@S@S@S@S body :is(textarea,select,input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=hidden],[type=color]),.ag-campo,.empty,.mode-switch,.mt-orbita),html@S@S@S@S body :is(button,.ag-accion,.ag-boton):is(:active,.is-active,[aria-pressed=true],[aria-selected=true]):not(:disabled){box-shadow:var(--ag-hundido)!important}\nhtml@S@S@S@S body :is(button:disabled,[aria-disabled=true]){box-shadow:none!important}\nhtml@S@S@S@S body :is(button,input,textarea,select):focus-visible{outline:2px solid var(--ag-accent)!important;outline-offset:3px}".replaceAll('@S',sel));
  }
  if(e.volumen===2)lines.push(esmalte(sel));
  if(e.baseVisual)return lines.join('\n');
  if (e.panelCss) lines.push(`${sel} .ag-panel, ${sel} .ag-tarjeta {\n  ${e.panelCss}\n}`);
  if (e.cardCss) lines.push(`${sel} .ag-tarjeta {\n  ${e.cardCss}\n}`);
  if (e.hoverCss) lines.push(`${sel} .ag-tarjeta:hover, ${sel} .ag-panel:has(> .ag-accion):hover {\n  ${e.hoverCss}\n}`);
  if (e.actionCss) lines.push(`${sel} .ag-accion {\n  ${e.actionCss}\n}`);

  const thumbBase = e.thumbBaseCss || `background: linear-gradient(135deg, ${t['--ag-bg']}, ${t['--ag-action']})`;
  lines.push(`.art.${id} {\n  ${thumbBase};\n}`);
  if (e.thumbBeforeCss) lines.push(`.art.${id}:before {\n  ${e.thumbBeforeCss}\n}`);
  if (e.thumbAfterCss) lines.push(`.art.${id}:after {\n  ${e.thumbAfterCss}\n}`);

  return lines.join('\n\n') + '\n';
}

function buildSkillMarkdownClient(theme) {
  const id = normalizeThemeId(theme.id);
  const t = theme.tokens || {};
  const e = theme.extras || {};
  const lines = [
    `# Estilo ${theme.nombre || id} (\`${id}\`)`,
    '',
    `- **Identificador:** \`${id}\``,
    `- **Subtítulo:** ${theme.detalle || ''}`,
    `- **Esquema:** ${theme.esquema === 'light' ? 'Claro' : 'Oscuro'}`,
    `- **Descripción:** ${theme.descripcion || ''}`,
    theme.origen?.url ? `- **Origen URL:** ${theme.origen.url}` : '',
    '',
    '## Tokens `--ag-*`',
    '',
    '| Variable | Valor |',
    '| --- | --- |',
    ...Object.entries(t).map(([k, v]) => `| \`${k}\` | \`${String(v)}\` |`),
    '',
    '## Extras e integración',
    '',
    `- **Tipografía:** \`${e.fontFamily || '"Segoe UI", system-ui, sans-serif'}\``,
    e.googleFontUrl ? `- **Google Fonts:** \`${e.googleFontUrl}\`` : '',
    e.notasAdaptacion ? `- **Notas de adaptación:** ${e.notasAdaptacion}` : '',
    '',
    '```json',
    JSON.stringify({ id, nombre: theme.nombre, detalle: theme.detalle }, null, 2),
    '```',
  ].filter(Boolean);
  return lines.join('\n') + '\n';
}

function buildIntegrationSnippets(theme, cssText) {
  const id = normalizeThemeId(theme.id);
  const entryJson = JSON.stringify({ id, nombre: theme.nombre, detalle: theme.detalle });
  return [
    `/* 1) Añadir en apps/centro-estilos/biblioteca/${id}.css */`,
    cssText.trim(),
    '',
    `/* 2) Importar en apps/centro-estilos/biblioteca/base.css */`,
    `@import "${id}.css";`,
    '',
    `/* 3) Registrar en apps/centro-estilos/biblioteca/estilos.json -> "temas" */`,
    entryJson,
    '',
    `/* 4) Descripción en apps/centro-estilos/centro.js -> baseInfo */`,
    `${id}: ${JSON.stringify(theme.descripcion || theme.detalle || '')},`,
  ].join('\n');
}

/* ---------------- Utilidades UI y Red ---------------- */

function updateBodyModalLock() {
  const anyOpen = ($('ce-loading-overlay') && !$('ce-loading-overlay').hidden)
    || ($('ce-auth-modal') && !$('ce-auth-modal').hidden)
    || ($('ce-lightbox') && !$('ce-lightbox').hidden)
    || (document.getElementById('ce-confirm-modal') && !document.getElementById('ce-confirm-modal').hidden);
  document.body.classList.toggle('ce-modal-open', Boolean(anyOpen));
}

function setLoading(visible, statusText = 'Analizando referencia visual con Design DNA y DeepSeek...') {
  const ov = $('ce-loading-overlay');
  $('ce-loading-sub').textContent = statusText;
  ov.hidden = !visible;
  updateBodyModalLock();
}

function showAlert(el, msg, type = 'error') {
  el.className = `ce-alert ce-alert-${type}`;
  el.textContent = msg;
  el.hidden = !msg;
}

async function fetchJson(url, opts = {}, timeoutMs = 60000) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  let timedOut = false;
  if (controller && timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }
  const timeoutSec = Math.max(1, Math.round((timeoutMs || 60000) / 1000));
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      credentials: 'same-origin',
      ...(controller ? { signal: controller.signal } : {}),
      ...opts,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, json, text, timedOut: false, timeoutSec };
  } catch (err) {
    if (timedOut || err?.name === 'AbortError') {
      return { ok: false, status: 0, json: null, text: '', timedOut: true, timeoutSec };
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function describeHttpFailure(res, defaultMsg) {
  if (res?.json?.error) return res.json.error;
  if (res?.timedOut) {
    return `La solicitud superó el tiempo máximo de espera en el navegador (${res.timeoutSec || 60} s). Inténtalo de nuevo o usa «Usar captura o plantilla local».`;
  }
  const st = Number(res?.status || 0);
  if (st === 403) {
    return 'El firewall/CDN del servidor bloqueó temporalmente la petición (HTTP 403). Recarga la página (F5) y vuelve a intentarlo.';
  }
  if (st === 413) {
    return 'La captura enviada supera el límite del servidor (HTTP 413). Prueba con una imagen más recortada.';
  }
  if (st === 500) {
    return 'Error interno del servidor al procesar la extracción (HTTP 500).';
  }
  if ([502, 503, 504, 524].includes(st)) {
    return `La pasarela del servidor cortó la espera o DeepSeek no respondió a tiempo (HTTP ${st}). Reintenta en unos segundos.`;
  }
  const detail = st > 0 ? `HTTP ${st}${res?.json === null ? ' · respuesta no JSON' : ''}` : 'sin respuesta';
  return `${defaultMsg} (${detail}).`;
}

function renderPaletteSwatches(metrics) {
  const box = $('ce-canvas-palette');
  const wrap = $('ce-swatches');
  wrap.replaceChildren();
  if (!metrics || !Array.isArray(metrics.palette) || !metrics.palette.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  for (const item of metrics.palette) {
    const pill = document.createElement('span');
    pill.className = 'ce-swatch';
    const dot = document.createElement('span');
    dot.className = 'ce-swatch-dot';
    dot.style.backgroundColor = item.hex;
    const hexEl = document.createElement('span');
    hexEl.textContent = item.role==='detalle' ? item.hex : `${item.hex} · ${(item.coverage * 100).toFixed(1).replace('.', ',')}%`;
    const roleEl = document.createElement('span');
    roleEl.className = 'ce-swatch-role';
    roleEl.textContent = ROLE_LABELS[item.role] || 'Muestra';
    pill.append(dot, hexEl, roleEl);
    wrap.append(pill);
  }
}

/* ---------------- Gestión de sesión centralizada y confirmación accesible ---------------- */

async function syncAuthState(restoreFocus = false) {
  const [{ json: authJson }, { json: healthJson }] = await Promise.all([
    fetchJson('auth.php'),
    fetchJson('proxy.php?action=health'),
  ]);

  const badge = $('ce-engine-badge');
  if (healthJson?.success) {
    state.authConfigured = Boolean(healthJson.configured?.auth_edicion);
    if (healthJson.active_backend === 'deepseek_direct') {
      badge.className = 'engine-badge is-ready';
      badge.textContent = `Disponible · DeepSeek (${healthJson.model}) + Design DNA`;
    } else if (healthJson.active_backend === 'openrouter') {
      badge.className = 'engine-badge is-ready';
      badge.textContent = `Disponible · OpenRouter (${healthJson.model}) + Design DNA`;
    } else {
      badge.className = 'engine-badge is-warn';
      badge.textContent = 'Design DNA activo · DeepSeek sin clave en servidor';
    }
  } else {
    badge.className = 'engine-badge is-warn';
    badge.textContent = 'Estado del motor no disponible';
  }

  state.authenticated = Boolean(authJson?.success && authJson?.sesion?.edicion);
  if (authJson?.configurado) {
    state.authConfigured = Boolean(authJson.configurado.edicion);
  }

  const statusPill = $('ce-auth-status');
  const authBtn = $('ce-auth-btn');

  if (state.authenticated) {
    statusPill.textContent = 'Sesión activa';
    statusPill.classList.add('is-ok');
    authBtn.textContent = 'Cerrar sesión';
    if (restoreFocus) restoreModalFocus();
    await loadHistorySafely();
  } else {
    statusPill.textContent = 'Clonador abierto';
    statusPill.classList.remove('is-ok');
    authBtn.textContent = 'Administrar';
    renderHistory([]);
    if (restoreFocus) restoreModalFocus();
  }
}

function openAuthModal(message = '') {
  const modal = $('ce-auth-modal');
  state.modalPrevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  $('ce-auth-password').value = '';
  $('ce-auth-password').type = 'password';
  $('ce-auth-eye').textContent = 'Ver';
  if (!state.authConfigured) {
    showAlert($('ce-auth-error'), 'No hay contraseña de edición (PW_EDIT / PW_EDIT_SHA256) configurada en el servidor.', 'warn');
  } else {
    showAlert($('ce-auth-error'), message, 'error');
  }
  modal.hidden = false;
  updateBodyModalLock();
  $('ce-auth-password').focus();
}

function restoreModalFocus() {
  const prev = state.modalPrevFocus;
  state.modalPrevFocus = null;
  if (prev && prev.isConnected && prev.offsetParent !== null && !prev.closest('[hidden]')) {
    prev.focus();
  } else if (state.authenticated) {
    $('ce-pick-img-btn')?.focus();
  } else {
    $('ce-auth-btn')?.focus();
  }
}

function closeAuthModal(restore = true) {
  const modal = $('ce-auth-modal');
  if (modal.hidden) return;
  modal.hidden = true;
  updateBodyModalLock();
  if (restore) restoreModalFocus();
}

function ensureConfirmModal() {
  let modal = document.getElementById('ce-confirm-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'ce-confirm-modal';
  modal.className = 'ce-modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'ce-confirm-title');
  modal.hidden = true;

  const card = document.createElement('div');
  card.className = 'ce-modal-card ag-panel';
  const head = document.createElement('div');
  head.className = 'ce-modal-head';
  const title = document.createElement('h2');
  title.id = 'ce-confirm-title';
  title.textContent = 'Confirmar acción';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-icono';
  closeBtn.setAttribute('aria-label', 'Cancelar');
  closeBtn.textContent = '✕';
  head.append(title, closeBtn);

  const msg = document.createElement('p');
  msg.id = 'ce-confirm-msg';
  msg.className = 'ce-ayuda';

  const actions = document.createElement('div');
  actions.className = 'ce-modal-actions';
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.id = 'ce-confirm-cancel';
  cancelBtn.className = 'btn-secundario';
  cancelBtn.textContent = 'Cancelar';
  const okBtn = document.createElement('button');
  okBtn.type = 'button';
  okBtn.id = 'ce-confirm-ok';
  okBtn.className = 'btn-peligro';
  okBtn.textContent = 'Confirmar';
  actions.append(cancelBtn, okBtn);

  card.append(head, msg, actions);
  modal.append(card);
  document.body.append(modal);

  const finish = ans => {
    modal.hidden = true;
    updateBodyModalLock();
    const res = state.confirmResolve;
    state.confirmResolve = null;
    state.modalPrevFocus?.focus();
    state.modalPrevFocus = null;
    if (res) res(ans);
  };
  closeBtn.onclick = () => finish(false);
  cancelBtn.onclick = () => finish(false);
  okBtn.onclick = () => finish(true);
  modal.onclick = e => { if (e.target === modal) finish(false); };
  return modal;
}

function askConfirm(titleText, bodyText, okLabel = 'Eliminar') {
  const modal = ensureConfirmModal();
  state.modalPrevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  document.getElementById('ce-confirm-title').textContent = titleText;
  document.getElementById('ce-confirm-msg').textContent = bodyText;
  document.getElementById('ce-confirm-ok').textContent = okLabel;
  modal.hidden = false;
  updateBodyModalLock();
  document.getElementById('ce-confirm-cancel').focus();
  return new Promise(resolve => { state.confirmResolve = resolve; });
}

/* ---------------- Lightbox de captura ---------------- */

function openLightbox(src, altText = 'Captura ampliada') {
  if (!src || src === 'data:,') return;
  const lb = $('ce-lightbox');
  const img = $('ce-lightbox-img');
  state.modalPrevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  img.src = src;
  img.alt = altText;
  lb.hidden = false;
  updateBodyModalLock();
  $('ce-lightbox-close').focus();
}

function closeLightbox() {
  const lb = $('ce-lightbox');
  if (lb.hidden) return;
  lb.hidden = true;
  updateBodyModalLock();
  state.modalPrevFocus?.focus();
  state.modalPrevFocus = null;
}

/* ---------------- Manejo de captura y medición Design DNA ---------------- */

function clearImage() {
  state.imageDataUrl = '';
  state.imageFileName = '';
  state.imageIsJpeg = false;
  state.canvasMetrics = null;
  $('ce-file-input').value = '';
  $('ce-preview-img').src = 'data:,';
  $('ce-drop-preview').hidden = true;
  $('ce-pick-img-btn').hidden = false;
  renderPaletteSwatches(null); muestraNueva();
  if (state.theme) refreshWcagAndPreview();
}

function loadImageFile(file) {
  showAlert($('ce-form-error'), '');
  if (!file || !/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) {
    showAlert($('ce-form-error'), 'Formato no válido. Usa una imagen PNG, JPG, WebP o GIF.');
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    showAlert($('ce-form-error'), 'La imagen supera los 12 MB permitidos.');
    return;
  }
  const isJpeg = /jpeg/i.test(file.type) || /\.(jpe?g)$/i.test(file.name || '');
  const reader = new FileReader();
  reader.onload = () => {
    const rawUrl = String(reader.result || '');
    const img = new Image();
    img.onload = () => {
      // Mide Design DNA exacto sobre la resolución original y envía JPEG compacto compatible con todos los proveedores VLM
      const dna = measureImageDesignDna(img, isJpeg);
      const maxEdge = 1280;
      const sc = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      let sendUrl = rawUrl;
      if (sc < 1 || rawUrl.length > 140_000) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * sc));
        c.height = Math.max(1, Math.round(img.naturalHeight * sc));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const compact = c.toDataURL('image/jpeg', 0.88);
        if (compact && compact.length > 64 && (sc < 1 || compact.length < rawUrl.length)) {
          sendUrl = compact;
        }
      }
      state.imageDataUrl = sendUrl;
      state.imageFileName = file.name || 'captura.png';
      state.imageIsJpeg = isJpeg;
      state.canvasMetrics = dna;

      $('ce-preview-img').src = rawUrl.length <= 4_500_000 ? rawUrl : sendUrl;
      $('ce-img-info').textContent = `${state.imageFileName} · ${dna.sourceWidth}×${dna.sourceHeight} px · Design DNA listo`;
      $('ce-pick-img-btn').hidden = true;
      $('ce-drop-preview').hidden = false;
      renderPaletteSwatches(dna); muestraNueva();
      if (state.theme) refreshWcagAndPreview();
    };
    img.onerror = () => showAlert($('ce-form-error'), 'No se pudo decodificar la imagen seleccionada.');
    img.src = rawUrl;
  };
  reader.readAsDataURL(file);
}

/* ---------------- Editor en vivo, WCAG, ΔE y Exportación ---------------- */

function renderTokenControls() {
  const wrap = $('ce-token-fields');
  wrap.replaceChildren();
  const tokens = state.theme?.tokens || {};

  for (const [varName, humanLabel, kind] of TOKEN_DEFS) {
    const item = document.createElement('div');
    item.className = 'ce-token-item';

    const lbl = document.createElement('div');
    lbl.className = 'ce-token-label';
    const sp = document.createElement('span');
    sp.textContent = humanLabel;
    const code = document.createElement('code');
    code.textContent = varName;
    lbl.append(sp, code);

    const row = document.createElement('div');
    row.className = 'ce-token-row';

    const val = String(tokens[varName] || '');
    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.className = 'ag-campo';
    textInput.dataset.token = varName;
    textInput.value = val;
    textInput.setAttribute('aria-label', `${humanLabel} (${varName})`);

    if (kind === 'color') {
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.className = 'ce-color-picker';
      picker.setAttribute('aria-label', `Selector de color para ${humanLabel}`);
      const firstRgb = extractFirstRgb(val);
      picker.value = firstRgb ? rgbToHex(firstRgb) : '#4941cf';

      picker.oninput = () => {
        textInput.value = picker.value;
        state.theme.tokens[varName] = picker.value;
        delete state.theme.skillMarkdown;
        refreshWcagAndPreview();
      };
      textInput.oninput = () => {
        state.theme.tokens[varName] = textInput.value.trim();
        delete state.theme.skillMarkdown;
        const parsed = extractFirstRgb(textInput.value);
        if (parsed) picker.value = rgbToHex(parsed);
        refreshWcagAndPreview();
      };
      row.append(picker, textInput);
    } else {
      textInput.oninput = () => {
        state.theme.tokens[varName] = textInput.value.trim();
        delete state.theme.skillMarkdown;
        refreshWcagAndPreview();
      };
      row.append(textInput);
    }

    item.append(lbl, row);
    wrap.append(item);
  }
}

function isSavedCustomTheme(id) {
  if (!id || typeof CSS === 'undefined' || typeof CSS.escape !== 'function') return false;
  return Boolean(document.querySelector(`#galeria button.tema[data-id="${CSS.escape(id)}"][data-custom="true"]`));
}

function syncStyleInfoSummary() {
  if (!state.theme) return;
  const cleanId = normalizeThemeId(state.theme.id || 'tema-clonado');
  const titleEl = $('ce-result-title');
  if (titleEl) titleEl.textContent = `Estilo: ${state.theme.nombre || cleanId}`;
  const pill = $('ce-style-info-meta');
  if (pill) {
    const schemeLabel = state.theme.esquema === 'light' ? 'Claro' : 'Oscuro';
    const tokenCount = Object.keys(state.theme.tokens || {}).length;
    pill.textContent = `${cleanId} · ${schemeLabel} · ${tokenCount} tokens`;
  }
}

function syncActionButtons() {
  const disableDraftActions = !state.theme || state.extracting || state.savingLive;
  const saveBtn = $('ce-save-live-btn');
  if (saveBtn) saveBtn.disabled = disableDraftActions;
  $('ce-actualizar').hidden=!isSavedCustomTheme(state.theme?.id);
  $('ce-actualizar').disabled=disableDraftActions;
  const simBtn = $('ce-simular-btn');
  if (simBtn) simBtn.disabled = disableDraftActions;
  const delBtn = $('ce-delete-live-btn');
  if (delBtn) {
    const currentId = state.theme ? normalizeThemeId(state.theme.id || '') : '';
    delBtn.hidden = !(state.theme && isSavedCustomTheme(currentId));
  }
}

function indicarOrigen(texto) {
  const aviso=$('ce-origen');
  aviso.hidden=!texto;
  aviso.textContent=texto;
}
function populateEditor(theme, metaText = '', options = {}) {
  indicarOrigen(options.motor || 'Estilo cargado · Sin nueva extracción');
  $('ce-deshacer').hidden=true; $('ce-consejo').textContent='';
  seleccion3d=null;
  pendiente=false;
  if(!options.matices&&!options.desdeGaleria)marcarVolumen(0);
  superficieInicial=null;
  originalEstilo=structuredClone(theme);
  anteriorEstilo=acabado(originalEstilo);
  if(options.matices)theme=structuredClone(anteriorEstilo);
  $('mt-estado').textContent='Se actualiza el borrador sin guardar.';
  state.theme = JSON.parse(JSON.stringify(theme));
  state.theme.id = normalizeThemeId(state.theme.id || state.theme.nombre || 'estilo-clonado');
  state.theme.tokens = { ...state.theme.tokens };
  state.theme.extras = { ...state.theme.extras };

  $('ce-result-title').textContent = `Estilo: ${state.theme.nombre || state.theme.id}`;
  $('ce-result-meta').textContent = metaText || 'Edita tokens, comprueba el contraste WCAG y la deriva ΔE de Design DNA.';

  $('ce-ed-id').value = state.theme.id;
  $('ce-ed-nombre').value = state.theme.nombre || '';
  $('ce-ed-detalle').value = state.theme.detalle || '';
  $('ce-ed-esquema').value = state.theme.esquema === 'light' ? 'light' : 'dark';
  $('ce-ed-descripcion').value = state.theme.descripcion || '';

  $('ce-ed-font').value = state.theme.extras.fontFamily || '"Segoe UI", system-ui, sans-serif';
  $('ce-ed-gfont').value = state.theme.extras.googleFontUrl || '';
  $('ce-ed-panel-css').value = state.theme.extras.panelCss || '';
  $('ce-ed-hover-css').value = state.theme.extras.hoverCss || '';
  $('ce-ed-svg').value = state.theme.extras.bgDecorSvg || '';

  renderTokenControls();
  showAlert($('ce-save-status'), '');
  const infoDetails = $('ce-style-info-details');
  if (infoDetails) infoDetails.open = Boolean(options.expandInfo);
  $('ce-result-panel').hidden = false;
  refreshWcagAndPreview();
}

function readEditorMetaIntoTheme() {
  if (!state.theme) return;
  state.theme.id = normalizeThemeId($('ce-ed-id').value, 'tema-clonado');
  state.theme.nombre = $('ce-ed-nombre').value.trim() || state.theme.id;
  state.theme.detalle = $('ce-ed-detalle').value.trim() || 'Estilo personalizado';
  state.theme.esquema = $('ce-ed-esquema').value === 'light' ? 'light' : 'dark';
  state.theme.descripcion = $('ce-ed-descripcion').value.trim();

  state.theme.extras.fontFamily = $('ce-ed-font').value.trim() || '"Segoe UI", system-ui, sans-serif';
  state.theme.extras.googleFontUrl = $('ce-ed-gfont').value.trim();
  state.theme.extras.panelCss = $('ce-ed-panel-css').value.trim();
  state.theme.extras.hoverCss = $('ce-ed-hover-css').value.trim();
  state.theme.extras.bgDecorSvg = $('ce-ed-svg').value.trim();
}

function refreshWcagAndPreview() {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const cleanTheme = getSanitizedTheme(state.theme);
  if(!pendiente)miniatura(cleanTheme);
  const t = cleanTheme.tokens;
  const e = cleanTheme.extras;

  const stage = $('ce-live-stage');
  const baseBg = t['--ag-bg'];
  stage.style.setProperty('--ce-p-bg', e.bgDecorSvg ? `url("data:image/svg+xml,${encodeURIComponent(e.bgDecorSvg)}") center/cover no-repeat, ${baseBg}` : baseBg);
  stage.style.setProperty('--ce-p-panel', t['--ag-panel']);
  stage.style.setProperty('--ce-p-ink', t['--ag-ink']);
  stage.style.setProperty('--ce-p-muted', t['--ag-muted']);
  stage.style.setProperty('--ce-p-accent', t['--ag-accent']);
  stage.style.setProperty('--ce-p-action', t['--ag-action']);
  stage.style.setProperty('--ce-p-action-ink', t['--ag-action-ink']);
  stage.style.setProperty('--ce-p-line', t['--ag-line']);
  stage.style.setProperty('--ce-p-radio', t['--ag-radio']);
  stage.style.setProperty('--ce-p-shadow', t['--ag-shadow']);
  stage.style.setProperty('--ce-p-font', e.fontFamily);

  $('ce-lp-name').textContent = cleanTheme.nombre;
  $('ce-lp-desc').textContent = cleanTheme.descripcion || 'Texto principal legible y equilibrado sobre la superficie del panel.';
  syncStyleInfoSummary();
  syncActionButtons();

  // Calcula contraste WCAG 2.1 y deriva Design DNA ΔE en tiempo real
  const panelRgb = extractFirstRgb(t['--ag-panel']) || extractFirstRgb(t['--ag-bg']);
  const inkRgb = extractFirstRgb(t['--ag-ink']);
  const mutedRgb = extractFirstRgb(t['--ag-muted']);
  const actionRgb = extractFirstRgb(t['--ag-action']);
  const actionInkRgb = extractFirstRgb(t['--ag-action-ink']);

  const rText = contrastRatio(inkRgb, panelRgb);
  const rMuted = contrastRatio(mutedRgb, panelRgb);
  const rBtn = contrastRatio(actionInkRgb, actionRgb);
  const dnaDrift = computeTokenDeltaE(state.canvasMetrics?.palette || state.theme.dnaPalette, t);

  const wcagOk = [rText,rMuted,rBtn].every(n=>n!==null && n>=4.5);
  const parts = [];
  if (rText !== null) parts.push(`Texto ${rText.toFixed(1).replace('.', ',')}:1`);
  if (rMuted !== null) parts.push(`Secundario ${rMuted.toFixed(1).replace('.', ',')}:1`);
  if (rBtn !== null) parts.push(`Botón ${rBtn.toFixed(1).replace('.', ',')}:1`);
  if (dnaDrift) parts.push(`ΔE medio ${String(dnaDrift.mean).replace('.', ',')} (máx ${String(dnaDrift.max).replace('.', ',')})`);

  const badge = $('ce-wcag-badge');
  badge.classList.toggle('is-warn', !wcagOk);
  badge.textContent = (wcagOk ? 'Muestras ≥ 4,5:1 · ' : 'Contraste bajo o sin medir · ') + (parts.join(' · ') || 'Tokens listos');

  const existingFont = document.getElementById('ce-preview-gfont');
  if (e.googleFontUrl) {
    const link = existingFont || Object.assign(document.createElement('link'), { id: 'ce-preview-gfont', rel: 'stylesheet' });
    if (!existingFont) document.head.append(link);
    if (link.href !== e.googleFontUrl) link.href = e.googleFontUrl;
  } else if (existingFont) {
    existingFont.remove();
  }

  state.compiledCss = compileThemeCssClient(cleanTheme);
  state.snippetsText = buildIntegrationSnippets(cleanTheme, state.compiledCss);
  $('ce-code-preview').textContent = state.snippetsText;
}

function downloadBlob(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------------- Historial visual en servidor ---------------- */

function buildThumbnailFromTheme(theme) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 180;
  const ctx = c.getContext('2d');
  const bg = extractFirstRgb(theme?.tokens?.['--ag-bg']) || [15, 23, 42];
  const panel = extractFirstRgb(theme?.tokens?.['--ag-panel']) || [30, 41, 59];
  const acc = extractFirstRgb(theme?.tokens?.['--ag-accent']) || [56, 189, 248];
  const act = extractFirstRgb(theme?.tokens?.['--ag-action']) || acc;
  const ink = extractFirstRgb(theme?.tokens?.['--ag-ink']) || [248, 250, 252];

  ctx.fillStyle = rgbToHex(bg);
  ctx.fillRect(0, 0, 360, 180);
  ctx.fillStyle = rgbToHex(panel);
  ctx.fillRect(28, 26, 304, 128);
  ctx.fillStyle = rgbToHex(act);
  ctx.fillRect(224, 108, 86, 26);
  ctx.fillStyle = rgbToHex(acc);
  ctx.fillRect(46, 44, 72, 10);
  ctx.fillStyle = rgbToHex(ink);
  ctx.fillRect(46, 68, 190, 10);
  ctx.fillRect(46, 86, 140, 8);
  return c.toDataURL('image/png');
}

async function loadHistorySafely() {
  if (!historyMgr || !state.authenticated) return;
  try {
    const items = await historyMgr.load();
    renderHistory(items);
  } catch (err) {
    if (String(err.message || '').includes('401')) {
      renderHistory([]);
    } else {
      showAlert($('ce-form-error'), err.message || 'No se pudo cargar el historial del servidor.', 'warn');
    }
  }
}

function renderHistory(items) {
  const grid = $('ce-history-grid');
  const empty = $('ce-history-empty');
  const clearBtn = $('ce-history-clear-btn');
  grid.replaceChildren();

  const list = Array.isArray(items) ? items : [];
  clearBtn.hidden = list.length === 0 || !state.authenticated;
  empty.hidden = list.length > 0;
  if (!list.length) return;

  for (const item of list) {
    const theme = item.data?.theme || item.data;
    const nombre = theme?.nombre || item.data?.nombre || item.id;
    const imgSrc = item.imageUrl || item.dataUrl || item.url || '';

    const card = document.createElement('article');
    card.className = 'ce-hist-card';

    if (imgSrc) {
      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'ce-hist-thumb-btn';
      thumbBtn.setAttribute('aria-label', `Ampliar captura de ${nombre}`);
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = `Referencia visual de ${nombre}`;
      img.draggable = false;
      thumbBtn.append(img);
      thumbBtn.onclick = () => openLightbox(imgSrc, `Referencia de ${nombre}`);
      card.append(thumbBtn);
    }

    const info = document.createElement('div');
    info.className = 'ce-hist-info';
    const title = document.createElement('strong');
    title.textContent = nombre;
    const meta = document.createElement('span');
    meta.className = 'ce-hist-meta';
    const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '';
    meta.textContent = `${theme?.id || ''} · ${item.model || 'deepseek'} · ${dateStr}`;
    info.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'ce-hist-actions';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn-secundario';
    loadBtn.textContent = 'Cargar';
    loadBtn.onclick = () => {
      if (!theme) return;
      state.canvasMetrics = item.data?.canvasMetrics || null;
      renderPaletteSwatches(state.canvasMetrics);
      populateEditor(theme, `Cargado desde historial (${dateStr || 'servidor'}).`);
      $('ce-result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-peligro-sm';
    delBtn.textContent = 'Borrar';
    delBtn.onclick = async () => {
      const ok = await askConfirm('Eliminar del historial', `¿Eliminar «${nombre}» del historial guardado?`);
      if (!ok) return;
      try {
        await historyMgr.delete(item.id);
      } catch (err) {
        showAlert($('ce-form-error'), err.message || 'No se pudo borrar la entrada.');
      }
    };

    actions.append(loadBtn, delBtn);
    card.append(info, actions);
    grid.append(card);
  }
}

if (historyMgr) {
  historyMgr.onChange(renderHistory);
}

/* ---------------- Eventos principales ---------------- */

$('ce-auth-btn').addEventListener('click', async () => {
  if (!state.authenticated) {
    openAuthModal();
    return;
  }
  await fetchJson('auth.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tipo: 'edicion', action: 'logout' }),
  });
  await syncAuthState();
});

$('ce-auth-close').addEventListener('click', closeAuthModal);
$('ce-auth-cancel').addEventListener('click', closeAuthModal);
$('ce-auth-modal').addEventListener('click', e => {
  if (e.target === $('ce-auth-modal')) closeAuthModal();
});

$('ce-auth-eye').addEventListener('click', () => {
  const pw = $('ce-auth-password');
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  $('ce-auth-eye').textContent = show ? 'Ocultar' : 'Ver';
});

$('ce-auth-form').addEventListener('submit', async e => {
  e.preventDefault();
  showAlert($('ce-auth-error'), '');
  const password = $('ce-auth-password').value;
  if (!password) {
    showAlert($('ce-auth-error'), 'Introduce la contraseña de edición.');
    return;
  }
  const btn = $('ce-auth-submit');
  btn.disabled = true;
  try {
    const res = await fetchJson('auth.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo: 'edicion', password }),
    });
    if (!res.ok || !res.json?.success) {
      showAlert($('ce-auth-error'), res.json?.error || 'Contraseña incorrecta o sesión no disponible.');
      return;
    }
    closeAuthModal(false);
    await syncAuthState(true);
  } finally {
    btn.disabled = false;
  }
});

// Dropzone accesible + pegado Ctrl+V + input archivo
$('ce-pick-img-btn').addEventListener('click', () => $('ce-file-input').click());
$('ce-file-input').addEventListener('change', e => {
  if (e.target.files?.[0]) referencias(e.target.files);
});
$('ce-clear-img-btn').addEventListener('click', clearImage);
$('ce-zoom-img-btn').addEventListener('click', () => openLightbox($('ce-preview-img').src, state.imageFileName || 'Captura subida'));

const dz = $('ce-dropzone');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('is-dragover'); });
dz.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
dz.addEventListener('drop', e => {
  e.preventDefault();
  dz.classList.remove('is-dragover');
  if (e.dataTransfer?.files?.[0]) referencias(e.dataTransfer.files);
});

document.addEventListener('paste', e => {
  if ($('ce-auth-modal').hidden === false) return;
  const items = [...(e.clipboardData?.items || [])];
  const imgItem = items.find(it => it.type.startsWith('image/'));
  if (!imgItem) return;
  const file = imgItem.getAsFile();
  if (file) loadImageFile(file);
});

function activeDialogContainer() {
  const cm = document.getElementById('ce-confirm-modal');
  if (cm && !cm.hidden) return cm;
  if (!$('ce-lightbox').hidden) return $('ce-lightbox');
  if (!$('ce-auth-modal').hidden) return $('ce-auth-modal');
  return null;
}

function getFocusableElements(container) {
  return [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null || el.getClientRects().length > 0);
}

$('ce-lightbox-close').addEventListener('click', closeLightbox);
$('ce-lightbox').addEventListener('click', e => {
  if (e.target === $('ce-lightbox')) closeLightbox();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Tab') {
    const dlg = activeDialogContainer();
    if (!dlg) return;
    const focusables = getFocusableElements(dlg);
    if (!focusables.length) { e.preventDefault(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !dlg.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !dlg.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
    return;
  }
  if (e.key !== 'Escape') return;
  if (!$('ce-auth-modal').hidden) closeAuthModal();
  else if (!$('ce-lightbox').hidden) closeLightbox();
  else {
    const cm = document.getElementById('ce-confirm-modal');
    if (cm && !cm.hidden) document.getElementById('ce-confirm-cancel').click();
  }
});

// Limpia urlData obsoleta si el usuario modifica o borra la URL
$('ce-url-input').addEventListener('input', () => {
  const cur = $('ce-url-input').value.trim();
  if (state.urlData && cur !== state.inspectedRawUrl && cur !== (state.urlData.finalUrl || '')) {
    state.urlData = null;
    state.inspectedRawUrl = '';
  }
});

// Inspección de URL pública
$('ce-inspect-url-btn').addEventListener('click', async () => {
  if (state.inspectingUrl || state.extracting) return;
  const url = $('ce-url-input').value.trim();
  showAlert($('ce-form-error'), '');
  if (!url) {
    state.urlData = null;
    state.inspectedRawUrl = '';
    showAlert($('ce-form-error'), 'Escribe una URL pública (http:// o https://) para leer su CSS.');
    return;
  }
  state.inspectingUrl = true;
  const btn = $('ce-inspect-url-btn');
  btn.disabled = true;
  const fb = $('ce-url-feedback');
  fb.textContent = 'Leyendo HTML, variables CSS y tipografías de la URL...';
  try {
    const res = await fetchJson('proxy.php?action=inspect_url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    }, 22000);
    if (!res.ok || !res.json?.success) {
      fb.textContent = describeHttpFailure(res, 'No se pudo inspeccionar esa URL');
      return;
    }
    state.urlData = res.json;
    state.inspectedRawUrl = url;
    if (res.json.blocked || res.json.jsHeavy) {
      fb.textContent = res.json.notice || 'Esta URL limita la lectura automática; combina con una captura de pantalla para fidelidad completa.';
    } else {
      const varsCount = Object.keys(res.json.cssVars || {}).length;
      recomendacion=-1;motivo="";pendiente=true;actualizarMatices(false);
      const fontsCount = (res.json.googleFonts || []).length + (res.json.fontFamilies || []).length;
      const colorsCount = (res.json.topColors || []).length;
      fb.textContent = `Lectura completada (${res.json.title || res.json.finalUrl}): ${varsCount} variables CSS, ${colorsCount} colores y ${fontsCount} señales tipográficas.`;
    }
  } catch {
    fb.textContent = 'Error de conexión al inspeccionar la URL.';
  } finally {
    state.inspectingUrl = false;
    btn.disabled = false;
  }
});

// Plantilla editable directa con Design DNA si hay captura cargada
function plantillaLocal(respaldo=false) {
  showAlert($('ce-form-error'), '');
  recomendacion=-1;motivo="";
  const desired = $('ce-target-name').value.trim();
  const baseName = desired || (state.canvasMetrics ? 'Clon Design DNA' : 'Pizarra Editorial');
  const dna = state.canvasMetrics;
  const tokens = dna?.suggestedTokens || { ...TOKEN_DEFAULTS };

  populateEditor({
    id: normalizeThemeId(baseName, 'pizarra-clon'),
    nombre: baseName,
    detalle: dna ? 'Medición directa Design DNA' : 'Plantilla oscura equilibrada',
    descripcion: dna
      ? `Tema inicial generado con k-means CIE ΔE (${dna.palette.length} clústeres reales).`
      : 'Superficies oscuras definidas con acento cian de alto contraste.',
    esquema: dna?.scheme || 'dark',
    tokens,
    extras: {
      fontFamily: '"Space Grotesk", system-ui, sans-serif',
      googleFontUrl: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&display=swap',
      panelCss: 'backdrop-filter: blur(8px);',
      hoverCss: 'transform: translateY(-2px);',
      bgDecorSvg: '',
    },
    dnaPalette: dna?.palette || null,
  }, dna ? 'Precargado desde tu captura con Design DNA CIE ΔE.' : 'Plantilla editable cargada. Ajusta cualquier token o guarda en vivo.', {matices:true,motor:dna ? (respaldo===true?'Borrador local · Design DNA · Sin respuesta de IA':'Design DNA local · Sin IA'):'Plantilla local · Sin IA'});
}
$('ce-sample-btn').addEventListener('click', plantillaLocal);

function recuperarCaptura(mensaje) {
  if (!state.canvasMetrics?.suggestedTokens) {
    showAlert($('ce-form-error'), mensaje + ' Conservamos los datos para reintentar.');
    return;
  }
  plantillaLocal(true);
  showAlert($('ce-form-error'), mensaje + ' Puedes editar el borrador local o reintentar.', 'warn');
}

// Envío al extractor mixto (Design DNA + DeepSeek Vision API)
$('ce-extract-form').addEventListener('submit', async e => {
  e.preventDefault();
  if (state.extracting) return;
  showAlert($('ce-form-error'), '');
  const rawUrl = $('ce-url-input').value.trim();
  if (!rawUrl) {
    state.urlData = null;
    state.inspectedRawUrl = '';
  }
  if (!state.imageDataUrl && !rawUrl && !state.urlData) {
    showAlert($('ce-form-error'), 'Sube o pega una captura de pantalla, o indica una URL pública primero.');
    return;
  }

  let etapa = 'preparación';
  state.extracting = true;
  const submitBtn = $('ce-extract-btn');
  const sampleBtn = $('ce-sample-btn');
  const saveBtn = $('ce-save-live-btn');
  const simBtn = $('ce-simular-btn');
  submitBtn.disabled = true;
  sampleBtn.disabled = true;
  if (saveBtn) saveBtn.disabled = true;
  if (simBtn) simBtn.disabled = true;
  setLoading(true, 'Midiendo píxeles Design DNA e inspeccionando referencia...');
  try {
    // Si escribió una URL nueva sin pulsar "Leer CSS", la leemos primero automáticamente
    if (rawUrl && (!state.urlData || (state.inspectedRawUrl !== rawUrl && state.urlData.finalUrl !== rawUrl))) {
      const urlRes = await fetchJson('proxy.php?action=inspect_url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      }, 22000);
      if (!urlRes.ok || !urlRes.json?.success) {
        setLoading(false);
        showAlert($('ce-form-error'), describeHttpFailure(urlRes, 'La URL indicada no es válida o no se pudo inspeccionar'));
        return;
      }
      state.urlData = urlRes.json;
      state.inspectedRawUrl = rawUrl;
      if (urlRes.json.blocked && !state.imageDataUrl) {
        $('ce-url-feedback').textContent = urlRes.json.notice;
        setLoading(false);
        showAlert($('ce-form-error'), urlRes.json.notice || 'La web bloqueó la lectura automática; pega una captura de pantalla.', 'warn');
        return;
      }
    }

    setLoading(true, 'Consultando a DeepSeek para sintetizar tokens y estilos CSS...');
    etapa = 'conexión';
    const res = await fetchJson('proxy.php?action=extract_style', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageData: state.imageDataUrl || undefined,
        canvasMetrics: state.canvasMetrics || undefined,
        urlData: state.urlData || undefined,
        targetName: $('ce-target-name').value.trim(),
        hints: directrices(),
      }),
    }, 105000);

    if (!res.ok || !res.json?.success || !res.json?.theme) {
      const mensaje = describeHttpFailure(res, 'No se pudo completar la extracción con DeepSeek');
      if (res.timedOut || res.status >= 500 || res.status === 429 || res.status === 413 || res.ok) recuperarCaptura(mensaje);
      else showAlert($('ce-form-error'), mensaje);
      return;
    }

    etapa = 'editor';
    const theme = res.json.theme;
    const par=res.json.recomendacion;
    recomendacion=Number.isInteger(par?.indice)&&familias[par.indice]?par.indice:-1;
    motivo=recomendacion>=0?String(par.motivo||''):'';
    if (typeof theme !== 'object' || !theme.tokens || typeof theme.tokens !== 'object') {
      recuperarCaptura('El proveedor no devolvió un estilo válido.');
      return;
    }
    if (state.canvasMetrics?.palette) theme.dnaPalette = state.canvasMetrics.palette;
    populateEditor(theme, `Extraído con ${res.json.model || 'DeepSeek'} (${res.json.backend || 'mixto'}).`, {matices:true,motor:'Generado con IA · '+(res.json.model || 'DeepSeek')+(state.canvasMetrics?' + Design DNA':'')});

    // Guarda entrada en el historial persistente del servidor avisando si falla
    if (historyMgr && state.authenticated) {
      try {
        const thumbUrl = state.imageDataUrl || buildThumbnailFromTheme(theme);
        await historyMgr.save({
          id: `ext_${Date.now()}_${theme.id}`,
          type: 'style',
          model: res.json.model || 'deepseek-flash',
          imageData: thumbUrl,
          data: {
            nombre: theme.nombre,
            theme: state.theme,
            canvasMetrics: state.canvasMetrics || null,
          },
        });
      } catch (histErr) {
        showAlert($('ce-form-error'), `El estilo se generó, pero falló el guardado en historial: ${histErr.message || 'error de servidor'}`, 'warn');
      }
    }
  } catch (error) {
    const mensaje = etapa === 'conexión' && error instanceof TypeError
      ? 'No se pudo conectar con el servicio de extracción.'
      : 'No se pudo completar la fase de ' + etapa + '.';
    try { recuperarCaptura(mensaje); }
    catch { showAlert($('ce-form-error'), 'No se pudo preparar el borrador local. Se conserva la captura.'); }
  } finally {
    state.extracting = false;
    submitBtn.disabled = false;
    sampleBtn.disabled = false;
    syncActionButtons();
    setLoading(false);
  }
});

// Enlaces reactivos de edición en vivo
for (const id of ['ce-ed-id', 'ce-ed-nombre', 'ce-ed-detalle', 'ce-ed-esquema', 'ce-ed-descripcion', 'ce-ed-font', 'ce-ed-gfont', 'ce-ed-panel-css', 'ce-ed-hover-css', 'ce-ed-svg']) {
  const onEdit = () => {
    if (state.theme) delete state.theme.skillMarkdown;
    refreshWcagAndPreview();
  };
  $(id).addEventListener('input', onEdit);
  $(id).addEventListener('change', onEdit);
}

$('ce-simular-btn').addEventListener('click', () => {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const cleanTheme = getSanitizedTheme(state.theme);
  const css = compileThemeCssClient(cleanTheme);
  window.__ceSimularBorrador?.(cleanTheme, css);
});

$('ce-save-live-btn').onclick=()=>guardarTema(false);
$('ce-actualizar').onclick=()=>guardarTema(true);
async function guardarTema(actualizar){
  if (!state.authenticated) return openAuthModal('Inicia sesión para guardar en el Centro.');
  if (!state.theme || state.savingLive || state.extracting) return;
  showAlert($('ce-save-status'), '');
  readEditorMetaIntoTheme();
  if (!ID_REGEX.test(state.theme.id) || RESERVED_IDS.has(state.theme.id)) {
    const infoDetails = $('ce-style-info-details');
    if (infoDetails) infoDetails.open = true;
    showAlert($('ce-save-status'), 'El ID debe empezar por letra minúscula (2-28 caracteres) y no coincidir con un ID reservado.', 'error');
    $('ce-ed-id')?.focus();
    return;
  }

  if ($('ce-wcag-badge').classList.contains('is-warn') && !confirm('Hay contrastes bajos o sin medir. ¿Guardar de todos modos?')) return;
  if(actualizar){
    const previo=document.querySelector('#galeria button.tema[data-id="'+state.theme.id+'"] b');
    if(!previo||!confirm('¿Sustituir «'+previo.textContent.trim()+'» en las apps? La versión anterior quedará en el historial.'))return;
  }
  state.savingLive = true;
  syncActionButtons();
  try {
    const cleanTheme = getSanitizedTheme(state.theme);
    const res = await fetchJson('temas.php?action='+(actualizar?'update':'create'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tema: cleanTheme }),
    });
    if (res.status === 401) {
      await syncAuthState();
      openAuthModal('Inicia sesión para guardar estilos en vivo.');
      return;
    }
    if (!res.ok || !res.json?.success) {
      showAlert($('ce-save-status'), describeHttpFailure(res, 'No se pudo guardar el tema en el servidor'), 'error');
      return;
    }
    const saved = res.json.tema || cleanTheme;
    state.theme = { ...cleanTheme, ...saved };
    $('ce-ed-id').value = saved.id;
    $('ce-ed-nombre').value = saved.nombre;
    $('ce-result-title').textContent='Estilo: '+saved.nombre;
    syncStyleInfoSummary();
    await sistema.recargar(true);
    const savedBtn = document.querySelector(`#galeria button.tema[data-id="${saved.id}"]`);
    savedBtn?.click();
    showAlert($('ce-save-status'), `${actualizar?'Actualizado':'Creado'} «${saved.nombre}». Ya está disponible en Aplicaciones.`, 'ok');
  } catch {
    showAlert($('ce-save-status'), 'Error de red al guardar el estilo en el servidor.', 'error');
  } finally {
    state.savingLive = false;
    syncActionButtons();
  }
}

$('ce-delete-live-btn')?.addEventListener('click', () => {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const id = normalizeThemeId(state.theme.id || '');
  if (!id || !isSavedCustomTheme(id)) return;
  window.dispatchEvent(new CustomEvent('ag-eliminar-tema-custom', { detail: { id } }));
});

window.addEventListener('ag-catalogo-actualizado', () => {
  syncActionButtons();
});

// Exportación de archivos reales al disco (siempre sanitizados)
$('ce-dl-css').addEventListener('click', () => {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const clean = getSanitizedTheme(state.theme);
  downloadBlob(`${clean.id}.css`, compileThemeCssClient(clean), 'text/css;charset=utf-8');
});

$('ce-dl-md').addEventListener('click', () => {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const clean = getSanitizedTheme(state.theme);
  const md = state.theme.skillMarkdown || buildSkillMarkdownClient(clean);
  const slug = clean.id.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  downloadBlob(`SKILL_ESTILO_${slug}.md`, md, 'text/markdown;charset=utf-8');
});

$('ce-dl-json').addEventListener('click', () => {
  if (!state.theme) return;
  readEditorMetaIntoTheme();
  const clean = getSanitizedTheme(state.theme);
  const css = compileThemeCssClient(clean);
  const pkg = {
    schemaVersion: 1,
    tema: clean,
    css,
    skillMarkdown: state.theme.skillMarkdown || buildSkillMarkdownClient(clean),
    snippets: buildIntegrationSnippets(clean, css),
    measuredDesignDna: state.canvasMetrics || null,
  };
  downloadBlob(`${clean.id}-paquete-centro-estilos.json`, JSON.stringify(pkg, null, 2), 'application/json;charset=utf-8');
});

$('ce-copy-snippet').addEventListener('click', async () => {
  if (!state.snippetsText) return;
  try {
    await navigator.clipboard.writeText(state.snippetsText);
    showAlert($('ce-save-status'), 'Snippet de integración copiado al portapapeles.', 'ok');
  } catch {
    showAlert($('ce-save-status'), 'No se pudo acceder al portapapeles; puedes copiarlo desde el bloque desplegable inferior.', 'warn');
  }
});

// Acciones de limpiar historial y edición/borrado desde la galería principal del Centro
$('ce-history-clear-btn').addEventListener('click', async () => {
  if (!historyMgr) return;
  const ok = await askConfirm('Limpiar historial', '¿Seguro que deseas borrar todas las extracciones guardadas en el servidor?', 'Limpiar todo');
  if (!ok) return;
  try {
    await historyMgr.clear();
  } catch (err) {
    showAlert($('ce-form-error'), err.message || 'No se pudo limpiar el historial.');
  }
});

window.addEventListener('ag-cargar-tema-extractor', async ev => {
  const theme = ev.detail?.theme;
  if (!theme) return;
  state.canvasMetrics = theme.dnaPalette ? { palette: theme.dnaPalette } : null;
  renderPaletteSwatches(state.canvasMetrics);
  populateEditor(theme, `Editando tema guardado «${theme.nombre || theme.id}».`, { expandInfo: true });
  $('ce-result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

window.addEventListener('ag-eliminar-tema-custom', async ev => {
  const id = ev.detail?.id;
  if (!id) return;
  if (!state.authenticated) {
    openAuthModal('Inicia sesión para eliminar un tema del Centro.');
    return;
  }
  const ok = await askConfirm('Eliminar estilo guardado', `¿Eliminar permanentemente el tema «${id}» del Centro de Estilos y sus apps?`);
  if (!ok) return;
  try {
    const res = await fetchJson('temas.php?action=delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.status === 401) {
      await syncAuthState();
      openAuthModal('Sesión expirada. Inicia sesión para eliminar este tema.');
      return;
    }
    if (!res.ok || !res.json?.success) {
      showAlert($('ce-form-error'), res.json?.error || `No se pudo eliminar el tema «${id}» del servidor.`, 'error');
      $('ce-form-error').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    await sistema.recargar(true);
    syncActionButtons();
    showAlert($('ce-save-status'), `Tema «${id}» eliminado del Centro de Estilos.`, 'ok');
  } catch {
    showAlert($('ce-form-error'), 'Error de conexión al intentar eliminar el tema.', 'error');
    $('ce-form-error').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

// Referencias múltiples sin aumentar el número de solicitudes al motor.
// Cada ajuste parte del mismo original para que subir y bajar una barra sea reversible.
const familias=[["Tech / SaaS","Plus Jakarta Sans","Inter"],["Editorial / Lujo","Playfair Display","DM Sans"],["Geométrico","Space Grotesk","DM Sans"],["Amigable","Nunito","Open Sans"],["Brutalista","Space Mono","IBM Plex Sans"]];
const tituloCss=i=>'"'+familias[i][1]+'", '+(['sans-serif','Georgia, serif','sans-serif','sans-serif','monospace'][i]);
let eleccion=-1, recomendacion=-1, motivo='';
function sugerencia(){
  const url=state.urlData;
  const fonts=[...(url?.fontFamilies||[]),...(url?.googleFonts||[])].join(' ').replaceAll('+',' ').toLowerCase();
  const encontrada=familias.findIndex(par=>par.slice(1).some(f=>fonts.includes(f.toLowerCase())));
  if(encontrada>=0)return encontrada;
  if(/serif(?!-)|georgia|times/.test(fonts.replaceAll('sans-serif','')))return 1;
  if(/mono/.test(fonts))return 4;
  const c=destacado(state.canvasMetrics);
  if(c && c[0]>c[1] && c[1]>c[2]+20 && state.canvasMetrics.scheme==='dark')return 1;
  return 0;
}
function opcionesTipo(){
  const i=recomendacion>=0?recomendacion:sugerencia();
  return [i,...[[2,1],[0,2],[0,4],[0,2],[2,0]][i]];
}
function actualizarFuentes(){
  const opciones=opcionesTipo();
  const i=opciones[0];
  $('mt-razon').textContent=(recomendacion>=0?'Modelo · ':'Sugerencia local · ')+familias[i][0]+(motivo?' — '+motivo:'');
  $('mt-amigable').checked=eleccion===3;
  panel.querySelectorAll('[data-opcion]').forEach((b,j)=>{
    const par=familias[opciones[j]];
    b.textContent=j?par[0]:'Recomendada';
    b.title=par.slice(1).join(' + ');
    b.setAttribute('aria-pressed',String(eleccion!==3 && j===opcion));
  });
}
let opcion=0;
function aplicarFamilias(e,v){
  const i=eleccion===3?3:opcionesTipo()[opcion];
  const [,h,b]=familias[i];
  e.tipoPar=i;
  e.pesoTitulo=v.fuente>=.5?700:600;
  e.fontFamily='"'+b+'", system-ui, sans-serif';
  const fuente=(f,p)=>'family='+f.replaceAll(' ','+')+':wght@'+p;
  e.googleFontUrl='https://fonts.googleapis.com/css2?'+fuente(h,i===4?'400;700':'600;700')+'&'+fuente(b,'400;500;600;700')+'&display=swap';
}
function reglasTipo(sel,e){
  if(!familias[e.tipoPar])return '';
  return "@S body,@S :is(input,textarea,select,p,button,.ag-accion){font-family:var(--ag-font)!important}\n@S :is(p,input,textarea,select){font-size:16px;line-height:1.55}\n@S :is(h1,h2,h3,#emptyTitle,.ag-titulo){font-family:@H!important;font-weight:@W!important;line-height:1.16!important;letter-spacing:-.02em!important}\n@S :is(.subtitle,.overline,.eyebrow,.ag-etiqueta,.kicker,legend){font-family:var(--ag-font)!important;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em}\n@S :is(button,.ag-secundario,.btn-secundario){font-weight:500}\n@S :is(.ag-accion,.btn-primary,.primary,button[type=submit],.generate,.btn-generate){font-size:15px;font-weight:700}\n@S :is(table,code,pre,output,.price,.precio,.counter,.count,button,input[type=number]){font-variant-numeric:tabular-nums}".replaceAll('@S',sel).replaceAll('@H',tituloCss(e.tipoPar)).replaceAll('@W',String(e.pesoTitulo));
}
const gruposAcabado = [
  ['Paleta', [['saturacion','Saturación',70],['tono','Intensidad del acento',88],['contraste','Contraste del texto',80],['gradiente','Degradados',64]]],
  ['Material', [['metal','Acabado metálico',50],['luz','Reflejos',55],['bisel','Relieve',55],['sombra','Profundidad de sombra',60]]],
  ['Detalles', [['borde','Bordes',55],['radio','Redondez',50],['textura','Textura del fondo',25],['decor','Decoración',40]]]
];
const controles=gruposAcabado.flatMap(g=>g[1]);
const modos=['Máxima fidelidad','Aproximada','Libre'];
let pendiente=false;
let modo=0, originalEstilo=null, anteriorEstilo=null, acentoManual=null;
const panel=document.createElement('section');
panel.className='ce-matices';
panel.setAttribute('aria-labelledby','ce-matices-titulo');
panel.innerHTML=`
 <div class="mt-cab"><h3 id="ce-matices-titulo">Fidelidad y elementos de la referencia</h3>
 <button type="button" class="btn-secundario" id="mt-reset">Restablecer</button></div>
 <div class="mt-modos" role="group" aria-label="Interpretación">${modos.map((m,i)=>`<button type="button" data-modo="${i}" aria-pressed="${i===0}">${m}</button>`).join('')}</div>
 <p class="ce-ayuda" id="mt-nota"></p>
 <div class="mt-modos" role="group" aria-label="Volumen de superficies">
  <button type="button" data-volumen="1" aria-pressed="false">3D con mis colores</button>
  <button type="button" data-volumen="2" aria-pressed="false">Porcelana 3D</button>
 </div>
 <div class="mt-cuerpo">
  <div class="mt-lateral">
   <div id="mt-mini" aria-label="Muestra del acabado">
    <div class="mt-placa"><div class="mt-orbita"><i></i></div><small>Colección 01</small><strong>Estudio</strong><p>Tu espacio creativo.</p>
    <div class="mt-linea"></div><span class="mt-accion">Continuar</span><span class="mt-sec">Ver detalles</span></div>
   </div>
   <div class="mt-acento"><label for="mt-color">Color de acento</label><input id="mt-color" type="color" value="#4542ca"></div>
   <div id="mt-paleta" role="group" aria-label="Elegir acento de la captura"></div>
   <button id="mt-auto" type="button" class="btn-secundario">Usar acento automático</button>
   <p class="ce-ayuda" id="mt-estado"></p>
  </div>
  <div class="mt-grupos">${gruposAcabado.map(([nombre,items])=>`
   <fieldset><legend>${nombre}</legend><div class="mt-barras">${items.map(([id,texto,valor])=>`
    <div><label for="mt-${id}">${texto}<output for="mt-${id}" id="v-${id}">${valor}%</output></label>
    <input id="mt-${id}" type="range" min="0" max="100" step="1" value="${valor}"></div>`).join('')}</div></fieldset>`).join('')}
   <h4>Tipografía</h4>
   <div class="mt-modos" role="group" aria-label="Parejas tipográficas">
    <button type="button" data-opcion="0"></button><button type="button" data-opcion="1"></button><button type="button" data-opcion="2"></button>
    <label><input id="mt-amigable" type="checkbox"> Amigable</label></div>
   <p id="mt-razon" aria-live="polite"></p>
   <label class="mt-fuente" for="mt-fuente">Énfasis del título <output for="mt-fuente" id="v-fuente">100%</output></label>
   <input id="mt-fuente" type="range" min="0" max="100" value="100" step="1">
   <small id="mt-familia"></small>
  </div>
 </div>
 <div class="mt-pie"><span>Hasta cuatro capturas en una referencia.</span><button type="button" class="btn-secundario" id="mt-probar">Probar en Flow Studio ↑</button></div>`;
$('ce-extract-form').after(panel);
const lado=document.createElement('div');
lado.className='mt-ajustes';
lado.append(...panel.childNodes);
const vista=document.createElement('div');
vista.className='mt-vista';
vista.innerHTML=`<div class="mt-cab"><h3>Flow Studio</h3><button type="button" class="btn-secundario" id="mt-cambiar">Ver muestra de materiales</button></div>
<div class="mt-marco" title="Zoom con la rueda · Arrastra para mover · Doble clic para restablecer"><iframe id="mt-flow" sandbox="allow-same-origin" tabindex="-1" title="Simulación en directo de Flow Studio"></iframe></div>`;
panel.append(lado,vista);
vista.append($('mt-probar'),$('mt-estado'));
$('mt-probar').textContent='Ampliar en el simulador ↑';
lado.querySelector('.mt-pie').remove();
const barra=document.createElement('div');
barra.className='mt-barra';
barra.innerHTML=`<div id="mt-zoom" role="group" aria-label="Zoom de Flow Studio">
<button type="button" class="btn-secundario" id="mt-menos" aria-label="Alejar">−</button>
<button type="button" class="btn-secundario" id="mt-escala" title="Restablecer zoom">100 %</button>
<button type="button" class="btn-secundario" id="mt-mas" aria-label="Acercar">+</button>
<span>Rueda para acercar · Arrastra para mover</span></div>`;
vista.insertBefore($('mt-mini'),$('mt-probar'));
vista.insertBefore(barra,$('mt-probar'));
barra.append($('mt-probar'));
$('mt-mini').hidden=true;
$('mt-cambiar').onclick=()=>{
  const mini=$('mt-mini');
  mini.hidden=!mini.hidden;
  $('mt-zoom').hidden=!mini.hidden;
  vista.querySelector('.mt-marco').hidden=!mini.hidden;
  vista.querySelector('h3').textContent=mini.hidden?'Flow Studio · En directo':'Materiales · En directo';
  $('mt-cambiar').textContent=mini.hidden?'Ver muestra de materiales':'Ver Flow Studio';
};
vista.querySelector('h3').textContent='Flow Studio · En directo';
lado.querySelector('.mt-grupos').after(lado.querySelector('.mt-lateral'));

function mezcla(a,b,k){return a.map((v,i)=>Math.round(v+(b[i]-v)*k));}
const negro=[0,0,0], blanco=[255,255,255];
function destacado(dna){
  const candidatos=(dna?.palette||[]).map(x=>parseHexColor(x.hex)).filter(Boolean);
  return candidatos.sort((a,b)=>fuerza(b)-fuerza(a))[0];
  function fuerza(c){return (Math.max(...c)-Math.min(...c))*Math.sqrt(Math.max(...c)/255);}
}
function valores(){
  return Object.fromEntries([...controles,['fuente']].map(([key])=>[key,Number($('mt-'+key).value)/100]));
}
function directrices(){
  const v=valores();
  return modos[modo]+'. '+Object.entries(v).map(([k,x])=>k+' '+Math.round(x*100)).join(', ')+
    (acentoManual?' Acento '+acentoManual:'')+'. Mantén la distribución. '+$('ce-hints-input').value.trim();
}
function legible(rgb,bg,minimo){
  const extremo=contrastRatio(blanco,bg)>contrastRatio(negro,bg)?blanco:negro;
  for(let i=0;i<=100;i+=2){
    const c=mezcla(rgb,extremo,i/100);
    if(contrastRatio(c,bg)>=minimo)return c;
  }
  return extremo;
}
let volumen=0, seleccion3d=null, superficieInicial=null;
window.addEventListener('ce-seleccion-3d',ev=>{
  seleccion3d=ev.detail;
  if(volumen){aplicarRelieve(volumen);return;}
  $('mt-estado').textContent='Seleccionado: '+seleccion3d.nombre+'. Elige un relieve para crear una variante.';
});
function aplicarRelieve(n){
  if(seleccion3d){
    const t=structuredClone(seleccion3d);
    if(!t.custom){
      t.extras={baseVisual:t.id};
      t.esquema=['nacar','bruma'].includes(t.id)?'light':'dark';
      t.id=t.id+'-relieve';
      t.nombre+=' · '+(n===2?'Porcelana 3D':'3D con mis colores');
      t.tokens={...TOKEN_DEFAULTS};
    }
    populateEditor(t,'Variante de '+seleccion3d.nombre,{desdeGaleria:true});
  }
  if(!pendiente&&state.theme){
    const base=state.theme.extras.baseVisual;
    if(base&&state.theme.id===base+'-relieve'&&!isSavedCustomTheme(state.theme.id)){
      $('ce-ed-nombre').value=state.theme.nombre.split(' · ')[0]+(n?' · '+(n===2?'Porcelana 3D':'3D con mis colores'):'');
      $('ce-result-title').textContent='Estilo: '+$('ce-ed-nombre').value;
    }
    readEditorMetaIntoTheme();
    if(!superficieInicial)superficieInicial={volumen:state.theme.extras.volumen||0,shadow:state.theme.tokens['--ag-shadow'],saliente:state.theme.extras.saliente,hundido:state.theme.extras.hundido};
  }
  marcarVolumen(n);
  actualizarMatices();
  if(!pendiente&&state.theme){
    const t=state.theme;
    if(n)modelar(t.tokens,t.extras,valores(),t.esquema!=='light',x=>x.toFixed(1)+'px ',(c,a)=>'rgba('+c.join(',')+','+a.toFixed(3)+')');
    else if(superficieInicial){
      t.tokens['--ag-shadow']=superficieInicial.shadow;
      Object.assign(t.extras,{volumen:superficieInicial.volumen,saliente:superficieInicial.saliente,hundido:superficieInicial.hundido});
    }
    renderTokenControls();
    refreshWcagAndPreview();
  }
}
function marcarVolumen(n){
  volumen=n;
  panel.querySelectorAll('[data-volumen]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.volumen)===n)));
}
function modelar(t,e,v,dark,px,rgba){
  e.volumen=volumen;
  e.hundido=e.saliente='none';
  if(!volumen)return;
  // Luz diagonal superior izquierda. El borde de contacto es más nítido que la sombra proyectada.
  const suave=volumen===2;
  const k=v.bisel, p=v.sombra;
  const luz=rgba(blanco,Math.min(1,v.luz*(dark ? .36 : 1.55)));
  const sombra=rgba(negro,Math.min(1,p*(dark?1.32:.67)));
  const filo=rgba(negro,k*.53);
  const capa=(x,y,b,c)=>px(x)+px(y)+px(b)+c;
  function elevar(n){
    const d=n*(k*5+p*3)*(suave?1.18:.82);
    return [capa(-d,-d,d*(suave?1.9:.85),luz),capa(d,d*1.18,d*(suave?2.1:1.05),sombra),
      capa(n*k*2,n*k*3,n*k*(suave?5:1.5),filo),'inset '+capa(1,1,1,luz),'inset '+capa(-1,-1,1,filo)].join(',');
  }
  t['--ag-shadow']=elevar(1.48);
  e.saliente=elevar(.78);
  const d=1+k*(suave?5:3);
  e.hundido=['inset '+capa(d,d,d*1.55,sombra),'inset '+capa(-d,-d,d*1.5,luz),
    'inset '+capa(1,1,2,filo),capa(1,1,1,luz)].join(',');
}
function acabado(base){
  const out=structuredClone(base);
  delete out.skillMarkdown;
  const t=out.tokens={...TOKEN_DEFAULTS,...out.tokens};
  const e=out.extras={...out.extras};
  const v=valores(), dna=base.dnaPalette?{palette:base.dnaPalette}:null;
  const color=(key,fallback)=>extractFirstRgb(t['--ag-'+key])||fallback;

  // Las muestras de detalle solo aportan matices, no superficie adicional.
  const medidas=(dna?.palette||[]).filter(p=>p.coverage>0 && parseHexColor(p.hex));
  const dominante=medidas.find(p=>p.role==='background')||medidas[0];
  const principal=dominante && parseHexColor(dominante.hex);
  const peso=dominante ? Math.min(1,Math.max(0,(dominante.coverage-.32)/.4))*[1,.74,.38][modo] : 0;
  if(peso>.5)out.esquema=contrastRatio(principal,blanco)>contrastRatio(principal,negro)?'dark':'light';
  const dark=out.esquema!=='light';
  const bajo=dark?negro:blanco, alto=dark?blanco:negro;
  const sat=c=>{
    const gris=Math.round(c[0]*.299+c[1]*.587+c[2]*.114);
    return mezcla([gris,gris,gris],c,v.saturacion/.7).map(x=>Math.max(0,Math.min(255,x)));
  };
  const rgba=(c,a)=>'rgba('+c.join(',')+','+a.toFixed(3)+')';
  const hex=rgbToHex;
  const bg=sat(color('bg',bajo));
  let cara=sat(color('panel',mezcla(bg,alto,.09)));
  const visible=destacado(dna);
  const original=color('accent',[85,100,190]);
  const metal=parseHexColor(acentoManual)||((visible&&Math.max(...visible)-Math.min(...visible)>28)?mezcla(original,visible,[.95,.58,.22][modo]):original);
  const acento=mezcla(mezcla(cara,alto,.43),sat(metal),v.tono);
  const detalle=legible(acento,cara,3);
  const brillo=mezcla(acento,blanco,.15+.6*v.luz);
  const line=mezcla(cara,detalle,.09+.91*v.borde);
  const capas=[];
  const fondo=capas;
  const intensidad=x=>x*(.3+.7*x);
  const tex=intensidad(v.textura), d=intensidad(v.decor);
  if(tex)fondo.push('repeating-linear-gradient(124deg,'+rgba(alto,.32*tex)+' 0 1.5px,transparent 1.5px 6px)','repeating-linear-gradient(34deg,'+rgba(bajo,.55*tex)+' 0 2px,transparent 2px 6px)');
  if(d)fondo.push('linear-gradient(145deg,transparent 55%,'+rgba(acento,d*.68)+' 55.2%,'+rgba(brillo,d)+' 58%,transparent 58.2% 63%,'+rgba(detalle,d)+' 63.2%,transparent 64%)','radial-gradient(ellipse at 5% 5%,'+rgba(detalle,d*.85)+',transparent 65%)');
  fondo.push(hex(bg));
  const g=intensidad(v.gradiente);
  const top=mezcla(cara,blanco,g*(dark ? .29 : .92));
  const bottom=mezcla(cara,negro,g*(dark ? .99 : .27));
  const panel=g?'linear-gradient(142deg,'+hex(top)+','+hex(cara)+' 48%,'+hex(bottom)+')':hex(cara);
  const peor=dark?top:bottom;
  const minimo=legible(peor,peor,4.55);
  const texto=mezcla(minimo,alto,v.contraste);
  const apagado=mezcla(minimo,alto,v.contraste*.64);
  const tinta=contrastRatio(negro,acento)>=contrastRatio(blanco,acento)?negro:blanco;
  const stop=c=>hex(legible(c,tinta,4.55));
  const m=v.metal, l=intensidad(v.luz), r=intensidad(v.bisel), s=intensidad(v.sombra);
  const claro=stop(mezcla(acento,blanco,m)), profundo=stop(mezcla(acento,negro,.95*m));
  const accion=m?'linear-gradient(162deg,'+claro+','+stop(acento)+' 17%,'+profundo+' 35%,'+claro+' 44%,'+stop(acento)+' 53%,'+profundo+' 79%,'+claro+')':stop(acento);
  const sombras=[];
  const px=x=>x.toFixed(1)+'px ';
  if(r)sombras.push('inset '+px(3*r)+px(5*r)+px(4*r)+rgba(brillo,r),'inset '+px(-4*r)+px(-8*r)+px(7*r)+rgba(negro,r*.92),'0 '+px(8*r)+'0 '+rgba(bajo,r));
  if(l)sombras.push('inset 0 2px 1px '+rgba(blanco,l),'inset 0 '+px(9*l)+px(18*l)+px(2*l)+rgba(brillo,l*.76),'0 0 '+px(20*l)+rgba(acento,l*.65));
  if(s)sombras.push('0 '+px(3*s)+px(5*s)+rgba(acento,s*.35),'0 '+px(24*s)+px(42*s)+px(8*s)+rgba(negro,s*.98),'0 '+px(9*s)+px(13*s)+rgba(negro,s*.94));
  Object.assign(t,{'--ag-bg':capas.join(','),'--ag-panel':panel,'--ag-ink':hex(texto),'--ag-muted':hex(apagado),'--ag-accent':hex(detalle),'--ag-action':accion,'--ag-action-ink':hex(tinta),'--ag-line':hex(line),'--ag-radio':Math.round(32*v.radio)+'px','--ag-shadow':sombras.join(',')||'none'});
  if(!v.decor)e.bgDecorSvg='';
  for(const key of ['panelCss','actionCss','cardCss','thumbBaseCss','thumbBeforeCss','thumbAfterCss'])e[key]='';
  // Distribuye los acentos entre superficies sin teñir el texto ni sustituir la base.
  if(dna?.palette.some(p=>p.role==='detalle'))e.zonas=[];
  const muestras=(dna?.palette||[]).filter(p=>p.role==='detalle').map(p=>parseHexColor(p.hex)).filter(Boolean);
  if(muestras.length>=2 && v.saturacion && v.tono && !e.baseVisual){
    const fuerza=[1,.72,.44][modo]*v.tono;
    const colores=muestras.map(c=>mezcla(cara,sat(c),fuerza));
    const intenso=c=>{
      const gris=c.reduce((a,b)=>a+b)/3;
      return c.map(x=>Math.max(0,Math.min(255,Math.round(gris+(x-gris)*1.6))));
    };
    const distinto=(ref,lista)=>lista.reduce((a,b)=>deltaE(ref,a)>deltaE(ref,b)?a:b);
    const sol=colores.reduce((a,b)=>Math.max(...a)>Math.max(...b)?a:b);
    const mar=distinto(sol,colores);
    const agua=colores.reduce((a,b)=>hsv(a)[1]*deltaE(a,sol)>hsv(b)[1]*deltaE(b,sol)?a:b);
    const coral=colores.reduce((a,b)=>hsv(a)[1]*deltaE(a,mar)>hsv(b)[1]*deltaE(b,mar)?a:b);
    const flor=colores.reduce((a,b)=>Math.min(deltaE(a,sol),deltaE(a,mar))>Math.min(deltaE(b,sol),deltaE(b,mar))?a:b);
    const tintaBase=dark?blanco:negro;
    const superficie=c=>hex(legible(c,tintaBase,6.8));
    const tinte=(c,n)=>superficie(mezcla(cara,intenso(c),n));
    const mezclaPanel=(a,b)=>v.gradiente?'linear-gradient(125deg,'+tinte(a,v.gradiente)+','+superficie(cara)+' 55%,'+tinte(b,v.gradiente*.86)+')':tinte(a,.36);
    e.zonas=[mezclaPanel(agua,flor),mezclaPanel(flor,sol),mezclaPanel(sol,mar),mezclaPanel(mar,mar),mezclaPanel(flor,mar)];
    const ondas=[];
    // En el lienzo vacío la zona inferior puede mostrar la paleta sin texto encima.
    const superficieBase=mezcla(cara,bg,.95);
    const fondoLienzo='linear-gradient(124deg,'+hex(superficieBase)+' 12%,'+superficie(mezcla(cara,alto,.32*v.gradiente))+' 62%,'+tinte(sol,v.gradiente)+')';
    if(v.decor && v.gradiente && v.tono){
      const nivel=Math.round(3+50*v.decor);
      const secundarios=colores.filter(x=>x!==sol && x!==mar);
      const ocaso=secundarios.find(x=>hsv(x)[2]>.5)||coral;
      const aguaViva=colores.reduce((a,b)=>a[1]-a[0]>b[1]-b[0]?a:b);
      const neutros=dna.palette.filter(p=>p.role==='unassigned').map(p=>parseHexColor(p.hex)).filter(Boolean);
      const medio=neutros.filter(c=>hsv(c)[1]<.28).sort((a,b)=>hsv(b)[2]-hsv(a)[2]);
      const tierra=neutros.find(c=>hsv(c)[1]>.28&&deltaE(c,sol)<42)||coral;
      const oro=parseHexColor(dna.palette.find(p=>p.role==='text')?.hex||'')||sol;
      const armonia=[aguaViva,flor,tierra,ocaso,oro];
      if(medio.length>1){
        ondas.push('radial-gradient(ellipse 75% '+(nivel+19)+'% at 87% 109%,'+hex(sat(medio[1]))+' 40%,'+hex(sat(medio[0]))+' 62%,transparent 62.6%)');
      }
      armonia.forEach((c,i)=>{
        const x=[5,102,22,82,46][i];
        const fin=mezcla(superficieBase,c,Math.min(1,v.gradiente*1.65));
        const ini=mezcla(fin,cara,i<2?.45:.10);
        ondas.push('radial-gradient(ellipse '+(82+i*4)+'% '+(nivel+14+i*6)+'% at '+x+'% 118%,'+hex(ini)+' 60%,'+hex(fin)+' 75%,transparent 75.5%)');
      });
    }
    t['--ag-panel']=mezclaPanel(mar,sol);
    e.zonas.push(mezclaPanel(sol,coral),mezclaPanel(agua,agua),mezclaPanel(flor,coral),[...ondas,fondoLienzo].join(','));
    const minimoZona=dark?[215,215,215]:[35,35,35];
    const textoRef=parseHexColor(dna.palette.find(p=>p.role==='text')?.hex||'')||tintaBase;
    const textoCalido=legible(textoRef,dark?[85,85,85]:[215,215,215],4.7);
    t['--ag-ink']=hex(mezcla(textoCalido,tintaBase,v.contraste**9));
    t['--ag-muted']=hex(mezcla(minimoZona,tintaBase,v.contraste*.55));
    t['--ag-line']=hex(mezcla(cara,flor,v.borde));
    t['--ag-accent']=hex(legible(acentoManual?acento:sol,cara,4.6));
    if(!acentoManual && v.gradiente){
      const inicio=legible(sol,tinta,4.6), fin=legible(flor,tinta,4.6);
      t['--ag-action']='linear-gradient(120deg,'+hex(inicio)+','+stop(mezcla(inicio,alto,v.metal*.45))+' 32%,'+stop(acento)+' 65%,'+hex(fin)+')';
    }
    if(v.decor){
      const luz=(c,pos)=>'radial-gradient(ellipse at '+pos+','+hex(mezcla(bg,c,v.decor*.95))+',transparent 60%)';
      t['--ag-bg']=[...capas.slice(0,tex?2:0),luz(flor,'0 0'),luz(sol,'32% 0'),luz(mar,'94% 80%'),hex(bg)].join(',');
    }
  }
  if(peso && !e.baseVisual){
    const baseReal=sat(principal);
    const secundarios=medidas.filter(p=>p!==dominante).map(p=>({...p,rgb:sat(parseHexColor(p.hex))}));
    const segundo=secundarios.find(p=>contrastRatio(p.rgb,alto)>=5)?.rgb||baseReal;
    const area=dominante.coverage;
    const basePanel=mezcla(cara,baseReal,peso);
    const principalPanel=legible(basePanel,alto,6);
    const suave=legible(mezcla(segundo,baseReal,peso*.4),alto,6);
    const tramo=Math.round(area*100);
    const plano=hex(principalPanel);
    const superficie=(fin,angulo)=>v.gradiente?'linear-gradient('+angulo+'deg,'+plano+' '+tramo+'%,'+hex(mezcla(principalPanel,fin,v.gradiente))+')':plano;
    const neutro=superficie(suave,120);
    const fondoReal=hex(mezcla(bg,baseReal,peso));
    const intensidadDetalle=Math.min(.65,(1-area)*v.decor);
    t['--ag-bg']=[...capas.slice(0,tex?2:0),...(intensidadDetalle?['radial-gradient(ellipse at 93% 0,'+rgba(acento,intensidadDetalle)+',transparent 36%)']:[]),fondoReal].join(',');
    t['--ag-panel']=neutro;
    t['--ag-ink']=hex(mezcla(legible(principalPanel,principalPanel,5.5),alto,v.contraste));
    t['--ag-muted']=hex(mezcla(legible(suave,suave,5),alto,v.contraste*.55));
    const acentoVisible=legible(acento,principalPanel,4.6);
    t['--ag-accent']=hex(acentoVisible);
    t['--ag-line']=hex(mezcla(suave,acentoVisible,v.borde*(1-area)));
    const detalleZona=superficie(legible(mezcla(suave,acento,(1-area)*v.tono),alto,6),140);
    const campo=superficie(suave,310);
    e.zonas=[detalleZona,neutro,campo,campo,neutro,detalleZona,campo,neutro,superficie(suave,155)];
  }
  modelar(t,e,v,dark,px,rgba);
  aplicarFamilias(e,v);
  return out;
}
const fuentesMini=document.createElement('link');
fuentesMini.rel='stylesheet';
document.head.append(fuentesMini);
panel.querySelectorAll('[data-opcion]').forEach((b,j)=>b.onclick=()=>{opcion=j;eleccion=-1;actualizarMatices();});
$('mt-amigable').onchange=e=>{eleccion=e.target.checked?3:-1;actualizarMatices();};
const visor=$('mt-flow');
enlazarFlow();
// Coordenadas relativas al marco para mantener el encuadre al cambiar de tamaño.
function activarZoom(visor){
  const marco=visor.parentElement;
  let zoom=1, x=0, y=0, arrastre=null;
  const limitar=n=>Math.min(0,Math.max(1-zoom,n));
  function dibujar(){
    const ancho=marco.getBoundingClientRect().width;
    if(!ancho)return;
    x=limitar(x); y=limitar(y);
    visor.style.transform='translate('+x*ancho+'px,'+y*ancho*840/1440+'px) scale('+zoom*ancho/1440+')';
    marco.classList.toggle('ampliado',zoom>1);
    $('mt-escala').textContent=Math.round(zoom*100)+' %';
    $('mt-menos').disabled=zoom===1;
    $('mt-mas').disabled=zoom===6;
  }
  function ampliar(n,u=.5,v=.5){
    const nuevo=Math.min(6,Math.max(1,n));
    x=u-(u-x)*nuevo/zoom;
    y=v-(v-y)*nuevo/zoom;
    zoom=nuevo;
    dibujar();
  }
  marco.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!e.deltaY||arrastre)return;
    if(zoom===1&&e.deltaY>0)return;
    e.preventDefault();
    const r=marco.getBoundingClientRect();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?r.height:1);
    ampliar(zoom*Math.exp(-Math.max(-240,Math.min(240,delta))*.002),
      (e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  },{passive:false});
  marco.onpointerdown=e=>{
    if(zoom===1||e.button!==0||!e.isPrimary)return;
    marco.setPointerCapture(e.pointerId);
    arrastre={id:e.pointerId,x:e.clientX,y:e.clientY,ox:x,oy:y};
    marco.classList.add('moviendo');
  };
  marco.onpointermove=e=>{
    if(arrastre?.id!==e.pointerId)return;
    const r=marco.getBoundingClientRect();
    x=arrastre.ox+(e.clientX-arrastre.x)/r.width;
    y=arrastre.oy+(e.clientY-arrastre.y)/r.height;
    dibujar();
  };
  marco.onlostpointercapture=()=>{arrastre=null;marco.classList.remove('moviendo');};
  marco.ondblclick=()=>ampliar(1);
  $('mt-escala').onclick=()=>ampliar(1);
  $('mt-mas').onclick=()=>ampliar(zoom*1.25);
  $('mt-menos').onclick=()=>ampliar(zoom/1.25);
  new ResizeObserver(dibujar).observe(marco);
}
activarZoom(visor);
let inicializando=true;
function pintarFlow(tema){
  if(inicializando)return;
  const copia=getSanitizedTheme({...tema,id:tema.id||'mt-live',nombre:tema.nombre||'Clon Design DNA'});
  window.__ceSimularBorrador?.(copia,compileThemeCssClient(copia),false);
}
function miniatura(tema){
  pintarFlow(tema);
  const t=tema.tokens, mini=$('mt-mini');
  for(const [k,v] of Object.entries(t))mini.style.setProperty(k.replace('--ag-','--mt-'),v);
  mini.querySelector('.mt-accion').style.boxShadow=tema.extras?.volumen?tema.extras.saliente:'';
  mini.querySelector('.mt-orbita').style.boxShadow=tema.extras?.volumen?tema.extras.hundido:'';
  mini.style.fontFamily=tema.extras?.fontFamily||'system-ui';
  actualizarFuentes();
  const i=tema.extras?.tipoPar;
  const h=mini.querySelector('strong');
  h.style.fontFamily=familias[i]?tituloCss(i):'inherit';
  h.style.fontWeight=tema.extras?.pesoTitulo||700;
  h.style.fontSize=(24+12*valores().fuente)+'px';
  $('mt-familia').textContent=familias[i]?familias[i].slice(1).join(' + '):mini.style.fontFamily;
  const url=tema.extras?.googleFontUrl;
  if((state.canvasMetrics||state.theme||state.urlData||eleccion>=0)&&isValidGoogleFontUrl(url)&&fuentesMini.href!==url)fuentesMini.href=url;

}
function fuentePrevia(){
  const dna=state.canvasMetrics;
  return {tokens:dna?.suggestedTokens||TOKEN_DEFAULTS,esquema:dna?.scheme||'dark',dnaPalette:dna?.palette,extras:{}};
}
function muestraNueva(){
  indicarOrigen('Vista previa · Design DNA local · Sin IA');
  seleccion3d=null;
  pendiente=true;
  recomendacion=-1;motivo='';
  acentoManual=null;
  $('mt-paleta').replaceChildren();
  for(const item of state.canvasMetrics?.palette||[]){
    const b=document.createElement('button');
    b.type='button';b.style.background=item.hex;b.title=item.hex;
    b.setAttribute('aria-label','Acento '+item.hex);
    b.onclick=()=>{acentoManual=item.hex;actualizarMatices();};
    $('mt-paleta').append(b);
  }
  actualizarMatices(false);
}
function actualizarMatices(aplicar=true){
  const origen=!pendiente&&originalEstilo&&state.theme?originalEstilo:fuentePrevia();
  const resultado=acabado(origen);
  $('mt-color').value=acentoManual||resultado.tokens['--ag-accent'];
  $('mt-estado').textContent=!pendiente&&state.theme?'Se actualiza el borrador sin guardar.':'Muestra local. Carga la plantilla o extrae el estilo para editarlo.';
  if(pendiente||!aplicar||!state.theme){miniatura(resultado);return;}
  readEditorMetaIntoTheme();
  // No sustituir los campos editados manualmente que no dependen de la barra modificada.
  for(const key of ['tokens','extras'])for(const [k,v] of Object.entries(resultado[key])){
    if(!anteriorEstilo||anteriorEstilo[key]?.[k]!==v)state.theme[key][k]=v;
  }
  if(resultado.esquema!==anteriorEstilo?.esquema){
    state.theme.esquema=resultado.esquema;
    $('ce-ed-esquema').value=resultado.esquema;
  }
  anteriorEstilo=resultado;
  delete state.theme.skillMarkdown;
  $('ce-ed-font').value=state.theme.extras.fontFamily||'system-ui';
  $('ce-ed-gfont').value=state.theme.extras.googleFontUrl||'';
  $('ce-ed-panel-css').value=state.theme.extras.panelCss||'';
  $('ce-ed-svg').value=state.theme.extras.bgDecorSvg||'';
  renderTokenControls();
  refreshWcagAndPreview();
}
function elegirModo(i){
  modo=i;
  panel.querySelectorAll('[data-modo]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  $('mt-nota').textContent=['Prioriza los tonos y el acabado de la imagen.','Equilibra la referencia con el diseño de la aplicación.','Admite variaciones creativas en la interpretación.'][i];
}
function pintarBarras(){
  for(const el of panel.querySelectorAll('input[type=range]')){
    $('v-'+el.id.slice(3)).value=el.value+'%';
    el.setAttribute('aria-valuetext',el.value+'%');
  }
}
panel.querySelectorAll('[data-modo]').forEach((b,i)=>b.onclick=()=>{elegirModo(i);actualizarMatices();});
panel.querySelectorAll('input[type=range]').forEach(el=>el.oninput=()=>{pintarBarras();actualizarMatices();});
panel.querySelectorAll('[data-volumen]').forEach(b=>{
  const modo=Number(b.dataset.volumen);
  b.title='Se aplica al cambiar de estilo. Vuelve a pulsar para quitar el relieve.';
  b.onclick=()=>aplicarRelieve(volumen===modo?0:modo);
});
$('mt-color').oninput=e=>{acentoManual=e.target.value;actualizarMatices();};
$('mt-auto').onclick=()=>{acentoManual=null;actualizarMatices();};
$('mt-reset').onclick=()=>{
  panel.querySelectorAll('input[type=range]').forEach(el=>el.value=el.defaultValue);
  marcarVolumen(0);opcion=0;eleccion=-1;acentoManual=null;elegirModo(0);pintarBarras();actualizarMatices();
};
$('mt-probar').onclick=()=>{
  if(pendiente||!state.theme)plantillaLocal();
  $('ce-simular-btn').click();
};
elegirModo(0);pintarBarras();muestraNueva();inicializando=false;
$('ce-pick-img-btn').title='Seleccionar hasta cuatro capturas';
$('ce-style-info-details').insertAdjacentHTML('beforebegin',`
  <div class="ce-linea"><button type="button" id="ce-duplicar">Duplicar estilo</button>
  <button type="button" id="ce-corregir">Corregir contraste</button><button type="button" id="ce-deshacer" hidden>Deshacer corrección</button></div>
  <p class="ce-ayuda" id="ce-consejo" role="status"></p>`);
let carga=0;
async function referencias(files){
  const n=++carga;
  const items=Array.from(files);
  if(items.length===1)return loadImageFile(items[0]);
  if(items.length>4||!items.length||items.some(f=>!/^image\/(png|jpeg|webp|gif)$/.test(f.type)||f.size>12*1024*1024))
    return showAlert($('ce-form-error'),'Selecciona de una a cuatro imágenes válidas de hasta 12 MB cada una.');
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  canvas.width=1600;canvas.height=items.length===2?800:1600;
  ctx.fillStyle='#eeeeee';ctx.fillRect(0,0,canvas.width,canvas.height);
  try{
    for(const [i,file] of items.entries()){
      const bmp=await createImageBitmap(file);
      const scale=800/Math.max(bmp.width,bmp.height);
      const w=bmp.width*scale,h=bmp.height*scale;
      ctx.drawImage(bmp,(i%2)*800+(800-w)/2,Math.floor(i/2)*800+(800-h)/2,w,h);
      bmp.close();
    }
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(n===carga&&blob)loadImageFile(new File([blob],items.length+' referencias.jpg',{type:blob.type}));
  }catch{showAlert($('ce-form-error'),'No se pudo leer alguna de las capturas.');}
}
let copiaContraste;
$('ce-duplicar').onclick=()=>{
  if(!state.theme)return;
  readEditorMetaIntoTheme();
  const t=structuredClone(state.theme);
  t.id='copia-'+Date.now().toString(36);
  t.nombre=(t.nombre||'Estilo').slice(0,31)+' · Copia';
  populateEditor(t,'Copia independiente sin guardar.',{expandInfo:true});
};
$('ce-corregir').onclick=()=>{
  if(!state.theme)return;
  readEditorMetaIntoTheme();
  const original=structuredClone(state.theme);
  const t=state.theme.tokens;
  let cambios=0;
  for(const [key,fondo] of [['--ag-ink','--ag-panel'],['--ag-muted','--ag-panel'],['--ag-action-ink','--ag-action']]){
    const bg=extractFirstRgb(t[fondo]),fg=extractFirstRgb(t[key]);
    if(!bg||!fg||contrastRatio(fg,bg)>=4.5)continue;
    t[key]=contrastRatio([0,0,0],bg)>contrastRatio([255,255,255],bg)?'#000000':'#ffffff';
    cambios++;
  }
  if(cambios){
    renderTokenControls();refreshWcagAndPreview();copiaContraste=original;$('ce-deshacer').hidden=false;
  }
  $('ce-consejo').textContent=cambios+' colores ajustados. Comprueba los degradados, transparencias e imágenes en el comparador.';
};
$('ce-deshacer').onclick=()=>{if(copiaContraste)populateEditor(copiaContraste,'Corrección deshecha.',{expandInfo:true});};

await syncAuthState();
