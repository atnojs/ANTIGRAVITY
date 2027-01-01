import {pintarAurora} from './cielo.js';

const root = document.documentElement;
const app = root.dataset.agApp;
const centroBaseUrl = new URL('../', import.meta.url);

if (app !== 'flow') {
  const skin = document.createElement('link');
  skin.rel = 'stylesheet';
  skin.href = new URL('orbita.css?v=20261231f', import.meta.url).href;
  document.head.append(skin);
}

// Prefijo canónico de preferencias de Centro de Estilos en navegador.
const prefix = 'ag.estilos.v1.';
const memory = new Map();
let temporary = false;

function read(key) {
  if (memory.has(key)) return memory.get(key);
  try { return localStorage.getItem(prefix + key); }
  catch { temporary = true; return null; }
}

let batching = false;
function save(key, value) {
  try { localStorage.setItem(prefix + key, value); memory.delete(key); }
  catch { memory.set(key, value); temporary = true; }
  if (!batching) refresh();
}

function select(label, values, selected, onchange) {
  const input = document.createElement('select');
  input.setAttribute('aria-label', label);
  for (const [name, id] of values) input.add(new Option(name, id));
  input.value = selected;
  input.onchange = () => onchange(input.value);
  return input;
}

let baseCatalog = null;
let catalog = null;
let sky = null;
let dynamicStyleSeq = 0;
let dynamicStyleVersion = `${Date.now()}-${++dynamicStyleSeq}`;
let syncChannel = null;
try {
  if (typeof BroadcastChannel === 'function') {
    syncChannel = new BroadcastChannel('ag-estilos-sync');
  }
} catch {}

export function isValidGoogleFontUrl(url) {
  return /^https:\/\/fonts\.googleapis\.com\/css2\?[A-Za-z0-9_=&+:.,;%@\-]+$/.test(String(url || '').trim());
}

export function sanitizeCssText(rawCss) {
  const raw = String(rawCss || '').trim();
  if (!raw || raw.length > 32768) return '';
  if (raw.includes('\0') || raw.includes('<') || raw.includes('\\')) return '';
  let clean = '';
  let inComment = false;
  for (let i = 0; i < raw.length; i++) {
    if (!inComment && raw[i] === '/' && raw[i + 1] === '*') {
      inComment = true;
      i++;
      continue;
    }
    if (inComment) {
      if (raw[i] === '*' && raw[i + 1] === '/') {
        inComment = false;
        i++;
      }
      continue;
    }
    clean += raw[i];
  }
  if (inComment) return '';
  if ((clean.split("'").length - 1) % 2 !== 0 || (clean.split('"').length - 1) % 2 !== 0) return '';
  const forbidden = /(?:expression\s*\(|@import|@charset|@namespace|javascript:|vbscript:|-moz-binding|behavior\s*:|image-set\s*\(|url\s*\(\s*["']?\s*(?:https?:|\/\/|javascript:|vbscript:)|url\s*\(\s*["']?\s*data:(?!image\/svg\+xml[,;]))/i;
  if (forbidden.test(clean)) return '';
  return clean;
}

function ensureDynamicStylesheet(hasCustom) {
  let link = document.getElementById('ag-temas-dinamicos-css');
  if (!hasCustom) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.id = 'ag-temas-dinamicos-css';
    link.rel = 'stylesheet';
    document.head.append(link);
  }
  link.href = new URL(`temas.php?action=css&v=${dynamicStyleVersion}`, centroBaseUrl).href;
}

function syncThemeFont(currentId) {
  const theme = catalog?.temas?.find(t => t.id === currentId);
  const url = String(theme?.extras?.googleFontUrl || '').trim();
  const valid = isValidGoogleFontUrl(url);
  let link = document.getElementById('ag-tema-font');
  if (!valid) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.id = 'ag-tema-font';
    link.rel = 'stylesheet';
    document.head.append(link);
  }
  if (link.href !== url) link.href = url;
}

function applyDraftCss(cssText) {
  const safe = sanitizeCssText(cssText);
  let styleEl = document.getElementById('ag-tema-borrador-css');
  if (!safe) {
    if (styleEl) styleEl.remove();
    return;
  }
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'ag-tema-borrador-css';
    document.head.append(styleEl);
  }
  styleEl.textContent = safe;
}

function config(id) {
  const entry = catalog.apps.find(a => a.id === id);
  const global = read('global') || entry?.inicial || 'original';
  let prior = null;
  if (entry?.legacy) try { prior = localStorage.getItem(entry.legacy); } catch {}
  const disabled = t => read('off.' + id + '.' + t.id) === '1';
  const options = catalog.temas.filter(t => t.id === 'original' ? (id !== 'flow' || !disabled(t)) : !disabled(t));
  if (!options.length) options.push(catalog.temas[0]);
  const valid = value => options.some(t => t.id === value);
  const preference = id === 'global' ? global : (read('theme.' + id) ?? prior);
  const choice = valid(preference) ? preference : 'auto';
  const current = choice === 'auto' ? (valid(global) ? global : options[0].id) : choice;
  return { options, current, choice, global };
}

function pintar(current) {
  const base=catalog?.temas.find(t=>t.id===current)?.extras?.baseVisual;
  if(base){root.dataset.agRelieve=current;current=base;}
  else delete root.dataset.agRelieve;
  if (current === 'original') {
    delete root.dataset.agTema;
    delete root.dataset.agEsquema;
  } else {
    root.dataset.agTema = current;
    const tObj = catalog?.temas?.find(t => t.id === current);
    const esquema = current === 'aurora' || current === 'orbita'
      ? 'dark'
      : (tObj?.esquema === 'dark' ? 'dark' : 'light');
    root.dataset.agEsquema = esquema;
  }
  syncThemeFont(current);
  if (current === 'aurora' && !sky && !root.hasAttribute('data-ag-cielo-propio')) {
    sky = document.createElement('div');
    sky.className = 'ag-cielo';
    sky.setAttribute('aria-hidden', 'true');
    document.body.prepend(sky);
    pintarAurora(sky);
  } else if (current !== 'aurora' && sky) {
    sky.remove();
    sky = null;
  }
}

function refresh() {
  if (!catalog) return;
  cerrarVista?.();
  const { options, choice, current } = config(app);
  pintar(current);
  for (const host of document.querySelectorAll('[data-ag-selector]')) {
    const focus = host.contains(document.activeElement);
    const global = options.find(t => t.id === config('global').current);
    const showGlobal = global && global.id !== 'original';
    const input = select('Estilo de esta aplicación', [
      ...(showGlobal ? [['Global · ' + global.nombre, 'auto']] : []),
      ...options.map(t => [t.nombre, t.id])
    ], choice === 'auto' && !showGlobal ? current : choice, id => save('theme.' + app, id));
    const link = document.createElement('a');
    link.href = centroBaseUrl.pathname;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Estilos ↗';
    link.setAttribute('aria-label', 'Abrir el Centro de Estilos en otra pestaña');
    host.replaceChildren(input, link);
    vistaRapida(input, id => {
      const actual = config(app);
      const next = id === 'auto' ? (actual.options.find(t => t.id === actual.global) || actual.options[0]).id : id || actual.current;
      pintar(next);
      window.dispatchEvent(new CustomEvent('ag-estilo', { detail: { current: next, temporary, preview: !!id } }));
    });
    if (temporary) host.append(' Solo en memoria');
    if (focus) input.focus({ preventScroll: true });
  }
  window.dispatchEvent(new CustomEvent('ag-estilo', { detail: { current, temporary } }));
}

let lastCustom = [];
async function fetchCustomThemes() {
  try {
    const url = new URL(`temas.php?action=list&_=${Date.now()}`, centroBaseUrl).href;
    const res = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
    if (!res.ok) throw Error('Catálogo no disponible');
    const payload = await res.json();
    if (!payload?.success || !Array.isArray(payload.temas)) throw Error('Catálogo incompleto');
    delete root.dataset.catalogoIncompleto;
    return lastCustom = payload.temas.filter(t =>
      t && typeof t.id === 'string' && /^[a-z][a-z0-9-]{1,27}$/.test(t.id) && typeof t.nombre === 'string'
    );
  } catch {
    root.dataset.catalogoIncompleto = 'true';
    return lastCustom;
  }
}

function mergeCatalog(customThemes) {
  const baseIds = new Set(baseCatalog.temas.map(t => t.id));
  const mergedTemas = [
    ...baseCatalog.temas.map(t => ({ ...t })),
    ...customThemes.filter(t => !baseIds.has(t.id)).map(t => ({ ...t, custom: true })),
  ];
  catalog = {
    ...baseCatalog,
    temas: mergedTemas,
    apps: [...baseCatalog.apps],
  };
  dynamicStyleVersion = `${Date.now()}-${++dynamicStyleSeq}`;
  ensureDynamicStylesheet(mergedTemas.some(t => t.custom));
  return catalog;
}

export const sistema = {
  previsualizar(id, draftCss = '') {
    applyDraftCss(draftCss);
    pintar(id ?? config(app).current);
  },
  config,
  lote(fn) {
    batching = true;
    try { fn(); } finally { batching = false; refresh(); }
  },
  get temporal() { return temporary; },
  get baseUrl() { return centroBaseUrl.href; },
  elegir(id, value) {
    if (!config(id).options.some(t => t.id === value) && !(id !== 'global' && value === 'auto')) return;
    save(id === 'global' ? 'global' : 'theme.' + id, value);
  },
  permitir(id, theme, enabled) {
    if ((theme === 'original' && id !== 'flow') || id === 'global') return;
    if (id === 'flow' && !enabled && config(id).options.length === 1) {
      save('off.flow.original', '0');
      if (theme === 'original') return;
    }
    save('off.' + id + '.' + theme, enabled ? '0' : '1');
  },
  async recargar(broadcast = true) {
    if (!baseCatalog) return null;
    const custom = await fetchCustomThemes();
    mergeCatalog(custom);
    refresh();
    window.dispatchEvent(new CustomEvent('ag-temas-actualizados', { detail: { catalog } }));
    if (broadcast && syncChannel) {
      try { syncChannel.postMessage({ type: 'temas-actualizados', at: Date.now() }); } catch {}
    }
    return catalog;
  },
};

export const listo = fetch(new URL('estilos.json', import.meta.url)).then(r => {
  if (!r.ok) throw Error('Catálogo no disponible');
  return r.json();
}).then(async data => {
  if (!Array.isArray(data.temas) || data.temas[0]?.id !== 'original' || !Array.isArray(data.apps) ||
      !data.apps.every(a => /^\/(?!\/)[a-z0-9_/-]+$/i.test(a.ruta)) ||
      ![...data.temas, ...data.apps].every(x => /^[a-z0-9_-]+$/.test(x.id) && typeof x.nombre === 'string')) {
    throw Error('Catálogo inválido');
  }
  const rutasEspeciales = new Set(['/apps/Flow Studio Antigravity/', '/apps/Flow Studio Chatgpt/', '/apps/Flow studio Deepseek/', '/apps/nueva_pestaña/']);
  const extras = [...(data.appsEspeciales || []), ...(data.appsUnicode || [])];
  if (!Array.isArray(extras) || !extras.every(a => rutasEspeciales.has(a.ruta) && /^[a-z0-9_-]+$/.test(a.id) && typeof a.nombre === 'string')) {
    throw Error('Ruta inválida');
  }
  data.apps.push(...extras);
  if (!data.apps.some(a => a.id === app)) throw Error('Aplicación desconocida');

  baseCatalog = data;
  const custom = await fetchCustomThemes();
  mergeCatalog(custom);

  if (data.apps.some(a => a.id === 'flow') && read('off.flow.original') === null) {
    const activas = data.temas.slice(1).filter(t => read('off.flow.' + t.id) !== '1');
    const restringida = activas.length > 0 && activas.length < data.temas.length - 1;
    const value = restringida && read('theme.flow') !== 'original' ? '1' : '0';
    try { localStorage.setItem(prefix + 'off.flow.original', value); }
    catch { memory.set('off.flow.original', value); }
  }
  refresh();
  window.addEventListener('storage', e => { if (!e.key || e.key.startsWith(prefix)) refresh(); });
  if (syncChannel) {
    syncChannel.addEventListener('message', ev => {
      if (ev.data?.type === 'temas-actualizados') {
        sistema.recargar(false);
      }
    });
  }
  return catalog;
}).catch(() => {
  for (const el of document.querySelectorAll('[data-ag-selector],[data-ag-estado]')) {
    el.textContent = 'Catálogo no disponible. Recarga la página.';
  }
  return null;
});

// El control nativo sigue disponible para teclado y pantallas táctiles.
let cerrarVista;
export function vistaRapida(input, probar) {
  input.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    cerrarVista?.();
    const menu = document.createElement('div');
    menu.className = 'ag-lista-rapida';
    menu.style.cssText = 'position:fixed;z-index:2147483647;display:grid;gap:0;padding:6px;border-radius:14px;background:#172539;box-shadow:0 10px 28px #05112850;max-height:45vh;overflow:auto';
    let timer, activo = false;
    const ancho = innerWidth, alto = innerHeight;
    function redimensionar() { if (innerWidth !== ancho || innerHeight !== alto) cerrar(); }
    function cerrar() {
      clearTimeout(timer);
      menu.remove();
      window.removeEventListener('scroll', cerrar);
      window.removeEventListener('resize', redimensionar);
      window.removeEventListener('keydown', tecla);
      input.removeEventListener('pointerleave', salir);
      input.removeEventListener('mousedown', mantener);
      cerrarVista = null;
      if (activo) probar(null);
    }
    function mantener(ev) { ev.preventDefault(); input.focus({ preventScroll: true }); }
    function tecla(ev) { if (ev.key === 'Escape') cerrar(); }
    function salir() { timer = setTimeout(cerrar, 170); }
    cerrarVista = cerrar;
    for (const o of input.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.textContent = o.textContent;
      b.style.cssText = 'font:500 14px system-ui;text-align:left;padding:9px 14px;color:white;background:#253952;border:0;border-radius:9px;cursor:pointer;min-width:155px';
      b.onpointerenter = () => { b.style.background = '#345ac2'; activo = true; probar(o.value); };
      b.onpointerleave = () => { b.style.background = '#253952'; };
      b.onclick = () => {
        cerrar();
        input.value = o.value;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };
      for (const prop of ['transition', 'transform', 'animation']) b.style.setProperty(prop, 'none', 'important');
      b.style.setProperty('height', '39px', 'important');
      b.style.setProperty('margin', '0', 'important');
      menu.append(b);
    }
    menu.style.setProperty('transition', 'none', 'important');
    menu.style.setProperty('transform', 'none', 'important');
    if (menu.showPopover) { menu.popover = 'manual'; menu.style.margin = '0'; menu.style.inset = 'auto'; }
    document.body.append(menu);
    menu.showPopover?.();
    const r = input.getBoundingClientRect();
    menu.style.width = menu.offsetWidth + 'px';
    menu.style.boxSizing = 'border-box';
    menu.style.left = Math.max(4, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(2, r.bottom + menu.offsetHeight < innerHeight ? r.bottom : r.top - menu.offsetHeight) + 'px';
    input.addEventListener('pointerleave', salir);
    input.addEventListener('mousedown', mantener);
    menu.onpointerenter = () => clearTimeout(timer);
    menu.onpointerleave = salir;
    window.addEventListener('scroll', cerrar);
    window.addEventListener('resize', redimensionar);
    window.addEventListener('keydown', tecla);
  });
}
