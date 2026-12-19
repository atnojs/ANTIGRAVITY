/* ============================================================
   CENTRO DE MANDO · lógica de producto
   Carga el estado, pinta espacios y accesos, filtro, edición,
   formularios, guardado, copias, reloj y accesibilidad.
   La capa de movimiento vive en orbital.js y no tiene negocio.
   ============================================================ */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const dom = {
    panelsContainer: $('#panels-container'),
    tilesGrid: $('#tiles-grid'),
    panelCount: $('#panel-count'),
    linkCount: $('#link-count'),
    statPanels: $('#stat-panels'),
    statLinks: $('#stat-links'),
    lastSaved: $('#last-saved'),
    filterInput: $('#filter-input'),
    filterClear: $('#filter-clear'),
    filterEmpty: $('#filter-empty'),
    filterStatus: $('#filter-status'),
    directEmpty: $('#direct-empty'),
    loadError: $('#load-error'),
    retryLoad: $('#retry-load'),
    editBtn: $('#edit-mode-btn'),
    editLabel: $('#edit-mode-label'),
    dock: $('#edit-dock'),
    saveStatus: $('#save-status'),
    addPanelBtn: $('#add-panel-btn'),
    addItemBtn: $('#add-item-btn'),
    copiasBtn: $('#copias-btn'),
    editDoneBtn: $('#edit-done-btn'),
    clockTime: $('#clock-time'),
    clockDate: $('#clock-date'),
    a11yStatus: $('#a11y-status'),
    passwordModal: $('#password-modal'),
    passwordForm: $('#password-form'),
    passwordInput: $('#admin-password-input'),
    passwordError: $('#password-error'),
    submitPasswordBtn: $('#submit-password-btn'),
    togglePassword: $('#toggle-password'),
    formModal: $('#form-modal'),
    formLink: $('#form-link'),
    formTitle: $('#form-title'),
    formContext: $('#form-context'),
    editingId: $('#editing-id'),
    editingPanelId: $('#editing-panel-id'),
    formTitleInput: $('#form-title-input'),
    formUrlInput: $('#form-url-input'),
    formDescInput: $('#form-desc-input'),
    formIconInput: $('#form-icon-input'),
    formError: $('#form-error'),
    formSaveBtn: $('#form-save-btn'),
    panelFormModal: $('#panel-form-modal'),
    panelForm: $('#panel-form'),
    panelFormTitle: $('#panel-form-title'),
    editingPanelIdForm: $('#editing-panel-id-form'),
    panelFormTitleInput: $('#panel-form-title-input'),
    panelFormError: $('#panel-form-error'),
    panelFormSaveBtn: $('#panel-form-save-btn'),
    copiasModal: $('#copias-modal'),
    copiasList: $('#copias-list'),
    copiasCloseBtn: $('#copias-close-btn'),
    confirmModal: $('#confirm-modal'),
    confirmTitle: $('#confirm-title'),
    confirmMessage: $('#confirm-message'),
    confirmOk: $('#confirm-ok'),
    confirmCancel: $('#confirm-cancel'),
    toastRegion: $('#toast-region')
  };

  const state = {
    background: '',
    panels: [],
    tools: [],
    lastUpdated: '',
    loadedItemCount: 0,
    loaded: false,
    editing: false,
    password: '',
    filter: '',
    openPanels: new Set(),
    statsAnimated: false
  };

  const ui = {
    modalStack: [],
    confirmResolver: null,
    saveInFlight: null,
    saveQueued: false,
    toastTimers: new WeakMap(),
    filterTimer: 0,
    dragNativo: null,
    dragPuntero: null,
    drop: null,
    dragGhost: null,
    autoScrollRaf: 0,
    ultimoPuntero: { x: 0, y: 0 },
    lastTrigger: null
  };

  /* ===================== UTILIDADES ===================== */

  function svgIcon(name, className = 'icon') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function letraDe(texto) {
    const limpio = String(texto || '').trim();
    if (!limpio) return '·';
    const primero = Array.from(limpio)[0] || '·';
    return /[a-z0-9áéíóúüñ]/i.test(primero) ? primero.toUpperCase() : primero;
  }

  function pad2(numero) {
    return String(numero).padStart(2, '0');
  }

  function idSeguro(valor) {
    return String(valor || 'panel').replace(/[^\w-]/g, '_');
  }

  function urlSegura(raw, { allowRelative = true } = {}) {
    let valor = String(raw || '').trim();
    if (!valor) return '';
    // Chrome acepta espacios interiores en el host al parsear (los convierte
    // en %20), pero producen enlaces muertos: exige una URL limpia.
    if (/\s/.test(valor)) return '';
    if (/^javascript:/i.test(valor) || /^data:/i.test(valor) || /^vbscript:/i.test(valor)) return '';
    if (valor.startsWith('//')) valor = 'https:' + valor;
    else if (/^www\./i.test(valor)) valor = 'https://' + valor;
    if (allowRelative && valor.startsWith('/') && !valor.startsWith('//')) {
      try {
        const absoluta = new URL(valor, window.location.href);
        return /^https?:$/.test(absoluta.protocol) ? absoluta.href : '';
      } catch (_) {
        return '';
      }
    }
    if (!/^[a-z][a-z0-9+.-]*:/i.test(valor)) valor = 'https://' + valor;
    try {
      const absoluta = new URL(valor);
      return /^https?:$/.test(absoluta.protocol) ? absoluta.href : '';
    } catch (_) {
      return '';
    }
  }

  function dominioDe(raw) {
    const url = urlSegura(raw);
    if (!url) return '';
    try {
      return new URL(url).hostname.replace(/^www\./i, '');
    } catch (_) {
      return '';
    }
  }

  function imagenDesde(raw) {
    const valor = String(raw || '').trim();
    if (!valor) return '';

    if (valor.includes('<img')) {
      try {
        const doc = new DOMParser().parseFromString(valor, 'text/html');
        const img = doc.querySelector('img');
        return img ? urlSegura(img.getAttribute('src') || '') : '';
      } catch (_) {
        return '';
      }
    }

    const pareceUrl = /^(https?:\/\/|\/\/|\.\/|\/)/i.test(valor) ||
      /^www\./i.test(valor) ||
      /\.(png|jpe?g|gif|svg|webp|ico|avif)(\?|#|$)/i.test(valor);

    return pareceUrl ? urlSegura(valor) : '';
  }

  function optimizarIcono(src) {
    if (!src) return '';
    try {
      const url = new URL(src, window.location.href);
      // El icono de Antonio se repite en decenas de enlaces: se sirve una
      // miniatura local de 128 px en vez de descargar el PNG original de 1 MB.
      if (url.pathname === '/imagenes/logo_antonio.png') {
        return new URL('assets/logo-antonio-128.png', document.baseURI).href;
      }
    } catch (_) {
      /* Se conserva la URL original si no se puede analizar. */
    }
    return src;
  }

  function sanearSvg(raw) {
    if (!String(raw).includes('<svg')) return null;
    let doc;
    try {
      doc = new DOMParser().parseFromString(String(raw), 'image/svg+xml');
    } catch (_) {
      return null;
    }
    if (doc.querySelector('parsererror')) return null;
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') return null;

    const permitidos = new Set([
      'svg', 'g', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon',
      'ellipse', 'defs', 'lineargradient', 'radialgradient', 'stop', 'title',
      'clippath', 'mask', 'desc'
    ]);

    Array.from(svg.querySelectorAll('*')).forEach((nodo) => {
      if (!permitidos.has(nodo.nodeName.toLowerCase())) {
        nodo.remove();
      }
    });

    [svg, ...Array.from(svg.querySelectorAll('*'))].forEach((nodo) => {
      Array.from(nodo.attributes).forEach((attr) => {
        const nombre = attr.name.toLowerCase();
        if (
          nombre.startsWith('on') ||
          nombre === 'style' ||
          nombre === 'href' ||
          nombre === 'xlink:href' ||
          nombre === 'src' ||
          nombre === 'formaction'
        ) {
          nodo.removeAttribute(attr.name);
        }
      });
    });

    if (!svg.getAttribute('viewBox')) {
      const ancho = svg.getAttribute('width');
      const alto = svg.getAttribute('height');
      if (ancho && alto && Number.parseFloat(ancho) > 0 && Number.parseFloat(alto) > 0) {
        svg.setAttribute('viewBox', `0 0 ${Number.parseFloat(ancho)} ${Number.parseFloat(alto)}`);
      } else {
        svg.setAttribute('viewBox', '0 0 24 24');
      }
    }
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.setAttribute('class', 'icon-custom');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    return document.importNode(svg, true);
  }

  const FA_MAP = {
    'magnifying-glass': 'search',
    search: 'search',
    link: 'link',
    globe: 'external',
    'arrow-right': 'arrow',
    'arrow-up-right-from-square': 'external',
    'up-right-from-square': 'external',
    'right-to-bracket': 'external',
    camera: 'camera',
    video: 'camera',
    image: 'image',
    photo: 'image',
    'file-image': 'image',
    microphone: 'mic',
    lock: 'lock',
    key: 'key',
    folder: 'folder',
    'folder-open': 'folder',
    'folder-plus': 'folder-plus',
    house: 'folder',
    home: 'folder',
    book: 'folder',
    clock: 'history',
    'clock-rotate-left': 'history',
    database: 'layers',
    server: 'layers',
    'layer-group': 'layers',
    code: 'link',
    terminal: 'link',
    bookmark: 'link',
    envelope: 'external',
    'paper-plane': 'external',
    comments: 'external',
    comment: 'external',
    user: 'external',
    users: 'external',
    gear: 'sliders',
    sliders: 'sliders',
    pencil: 'pencil',
    pen: 'pencil',
    'pen-to-square': 'pencil',
    plus: 'plus',
    check: 'check',
    xmark: 'x',
    trash: 'trash',
    download: 'arrow',
    upload: 'arrow',
    play: 'arrow',
    star: 'layers',
    heart: 'layers',
    bolt: 'layers',
    robot: 'layers',
    microchip: 'layers',
    'chart-line': 'layers',
    'cart-shopping': 'external',
    whatsapp: 'external',
    github: 'external',
    youtube: 'external',
    google: 'external',
    figma: 'external',
    discord: 'external'
  };

  const FA_ESTILOS = new Set([
    'solid', 'regular', 'brands', 'light', 'thin', 'duotone', 'sharp',
    'sharp-solid', 'sharp-regular', 'sharp-light', 'fw', 'xs', 'sm', 'lg',
    'xl', '2x', '3x', '4x', '5x', 'spin', 'pulse', 'border', 'inverse'
  ]);

  function iconoFa(raw) {
    const clases = String(raw || '').match(/\bfa-[a-z0-9-]+\b/gi);
    if (!clases) return '';
    for (const clase of clases) {
      const nombre = clase.toLowerCase().slice(3);
      if (FA_ESTILOS.has(nombre)) continue;
      if (FA_MAP[nombre]) return FA_MAP[nombre];
    }
    return '';
  }

  function rellenarIcono(host, iconHtml, nombre) {
    host.replaceChildren();
    const letra = letraDe(nombre);
    const raw = String(iconHtml || '').trim();

    if (raw && raw.includes('<svg')) {
      const svg = sanearSvg(raw);
      if (svg) {
        host.appendChild(svg);
        return;
      }
    }

    const src = optimizarIcono(imagenDesde(raw));
    if (src) {
      const img = document.createElement('img');
      img.alt = '';
      // Las propiedades de carga se fijan ANTES de src para que el navegador
      // no empiece a pedir el avatar con prioridad alta antes de leer lazy.
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 32;
      img.height = 32;
      img.fetchPriority = 'low';
      const fallback = () => {
        host.replaceChildren();
        const span = document.createElement('span');
        span.className = 'icon-letter';
        span.textContent = letra;
        host.appendChild(span);
      };
      img.addEventListener('error', fallback, { once: true });
      host.appendChild(img);
      img.src = src;
      if (img.complete && img.naturalWidth === 0) fallback();
      return;
    }

    const fa = iconoFa(raw);
    if (fa) {
      host.appendChild(svgIcon(fa, 'icon'));
      return;
    }

    if (raw && !raw.includes('<') && Array.from(raw).length <= 3 && !/\s/.test(raw)) {
      const span = document.createElement('span');
      span.className = 'icon-letter';
      span.textContent = raw;
      host.appendChild(span);
      return;
    }

    const span = document.createElement('span');
    span.className = 'icon-letter';
    span.textContent = letra;
    host.appendChild(span);
  }

  function crearAvatar(tool) {
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    rellenarIcono(avatar, tool && tool.iconHtml, tool && tool.name);
    return avatar;
  }

  function fechaServidor(valor) {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(valor || ''));
    if (!coincidencia) return null;
    return new Date(
      Number(coincidencia[1]),
      Number(coincidencia[2]) - 1,
      Number(coincidencia[3]),
      Number(coincidencia[4]),
      Number(coincidencia[5]),
      Number(coincidencia[6])
    );
  }

  function formatoActualizacion(valor) {
    if (valor === 'ahora') return 'Ahora mismo';
    const fecha = fechaServidor(valor);
    if (!fecha || Number.isNaN(fecha.getTime())) return 'Sin guardar';
    const hora = new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(fecha);
    const hoy = new Date();
    const mismoDia =
      fecha.getFullYear() === hoy.getFullYear() &&
      fecha.getMonth() === hoy.getMonth() &&
      fecha.getDate() === hoy.getDate();
    if (mismoDia) return `Hoy · ${hora}`;
    const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
      .format(fecha)
      .replace(/\.$/, '');
    return `${dia} · ${hora}`;
  }

  function formatoFechaCopias(valor) {
    const fecha = fechaServidor(valor);
    if (!fecha || Number.isNaN(fecha.getTime())) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(fecha);
  }

  function totalEnlaces() {
    return state.tools.length + state.panels.reduce((total, panel) => total + panel.tools.length, 0);
  }

  /* ===================== TOASTS ===================== */

  function toast(mensaje, opciones = {}) {
    const { tipo = 'info', accion = '', alAccionar = null, duracion = 4200 } = opciones;
    if (!dom.toastRegion) return;

    const tarjeta = document.createElement('div');
    tarjeta.className = 'toast' + (tipo === 'error' ? ' toast--error' : tipo === 'success' ? ' toast--success' : '');
    tarjeta.setAttribute('role', tipo === 'error' ? 'alert' : 'status');

    const icono = document.createElement('span');
    icono.className = 'toast__icon';
    icono.appendChild(svgIcon(tipo === 'error' ? 'alert' : tipo === 'success' ? 'check' : 'layers'));

    const texto = document.createElement('span');
    texto.className = 'toast__text';
    texto.textContent = mensaje;

    tarjeta.appendChild(icono);
    tarjeta.appendChild(texto);

    let temporizador = 0;
    const cerrar = () => {
      window.clearTimeout(temporizador);
      tarjeta.classList.add('toast--out');
      window.setTimeout(() => tarjeta.remove(), 240);
    };

    if (accion) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'toast__action';
      boton.textContent = accion;
      boton.addEventListener('click', () => {
        cerrar();
        if (typeof alAccionar === 'function') alAccionar();
      });
      tarjeta.appendChild(boton);
    }

    dom.toastRegion.appendChild(tarjeta);
    const tarjetas = $$('.toast', dom.toastRegion);
    if (tarjetas.length > 3) {
      const vieja = tarjetas[0];
      window.clearTimeout(ui.toastTimers.get(vieja));
      vieja.remove();
    }

    temporizador = window.setTimeout(cerrar, accion ? Math.max(duracion, 7000) : duracion);
    ui.toastTimers.set(tarjeta, temporizador);
  }

  /* ===================== MODALES ===================== */

  function fondoInerte(activo) {
    [document.querySelector('.topbar'), $('#contenido'), $('.footer'), dom.dock].forEach((el) => {
      if (!el) return;
      if (activo) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  function focoDelModal(modal) {
    const selector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([type="hidden"]):not([disabled])',
      'textarea:not([disabled])',
      'select:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ].join(',');
    return $$(selector, modal).filter((el) => el.getClientRects().length > 0);
  }

  function abrirModal(modal, opciones = {}) {
    if (!modal) return;
    if (!modal.hidden && modal.classList.contains('is-open')) return;
    const yaAbierto = ui.modalStack.some((entrada) => entrada.modal === modal);

    if (!yaAbierto) {
      ui.modalStack.push({
        modal,
        disparador: opciones.disparador || document.activeElement
      });
    }

    delete modal.dataset.cerrando;
    modal.hidden = false;
    modal.classList.remove('is-open');
    // Fuerza un frame para que la transición de entrada se vea de verdad.
    void modal.offsetWidth;
    modal.classList.add('is-open');
    document.body.classList.add('modal-open');
    fondoInerte(true);

    const inicial = opciones.foco ||
      modal.querySelector('[data-autofocus]') ||
      focoDelModal(modal)[0] ||
      modal.querySelector('.modal__panel');

    window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) return;
      const dentro = modal.contains(document.activeElement);
      if (!dentro && inicial && typeof inicial.focus === 'function') {
        inicial.focus({ preventScroll: true });
      }
    }, 40);
  }

  function cerrarModal(modal) {
    if (!modal) return;
    if (modal.dataset.cerrando === '1') return;
    const indice = ui.modalStack.findIndex((entrada) => entrada.modal === modal);
    if (indice === -1) {
      modal.classList.remove('is-open');
      modal.hidden = true;
      if (modal === dom.confirmModal && ui.confirmResolver) {
        const resolver = ui.confirmResolver;
        ui.confirmResolver = null;
        resolver(false);
      }
      return;
    }

    modal.dataset.cerrando = '1';
    const entrada = ui.modalStack[indice];
    modal.classList.remove('is-open');
    if (modal === dom.confirmModal && ui.confirmResolver) {
      const resolver = ui.confirmResolver;
      ui.confirmResolver = null;
      resolver(false);
    }

    const retirar = () => {
      modal.hidden = true;
      delete modal.dataset.cerrando;
      const posicion = ui.modalStack.findIndex((item) => item.modal === modal);
      if (posicion !== -1) ui.modalStack.splice(posicion, 1);
      if (!ui.modalStack.length) {
        document.body.classList.remove('modal-open');
        fondoInerte(false);
      }
      if (entrada.disparador && typeof entrada.disparador.focus === 'function' &&
        document.contains(entrada.disparador) && entrada.disparador.getClientRects().length) {
        entrada.disparador.focus({ preventScroll: true });
      }
    };

    if (reduceMotion()) retirar();
    else window.setTimeout(retirar, 250);
  }

  function cerrarModalSuperior() {
    const entrada = ui.modalStack[ui.modalStack.length - 1];
    if (entrada) cerrarModal(entrada.modal);
  }

  function confirmar({ titulo, mensaje, etiqueta = 'Continuar', peligro = false }) {
    if (ui.confirmResolver) {
      const anterior = ui.confirmResolver;
      ui.confirmResolver = null;
      anterior(false);
    }

    dom.confirmTitle.textContent = titulo || '¿Seguro?';
    dom.confirmMessage.textContent = mensaje || '';
    dom.confirmOk.textContent = etiqueta;
    dom.confirmOk.classList.toggle('btn--danger', Boolean(peligro));
    dom.confirmOk.classList.toggle('btn--primary', !peligro);

    abrirModal(dom.confirmModal, { foco: dom.confirmCancel });

    return new Promise((resolver) => {
      ui.confirmResolver = resolver;
    });
  }

  function iniciarModales() {
    $$('.modal').forEach((modal) => {
      modal.addEventListener('click', (evento) => {
        if (evento.target.closest('[data-modal-close]')) {
          const id = evento.target.closest('[data-modal-close]').getAttribute('data-modal-close');
          cerrarModal(document.getElementById(id) || modal);
        }
      });
    });

    dom.confirmOk.addEventListener('click', () => {
      const resolver = ui.confirmResolver;
      ui.confirmResolver = null;
      cerrarModal(dom.confirmModal);
      if (resolver) resolver(true);
    });

    dom.confirmModal.addEventListener('click', (evento) => {
      if (evento.target.closest('[data-confirm-cancel]')) {
        const resolver = ui.confirmResolver;
        ui.confirmResolver = null;
        cerrarModal(dom.confirmModal);
        if (resolver) resolver(false);
      }
    });

    document.addEventListener('keydown', (evento) => {
      const abierto = ui.modalStack[ui.modalStack.length - 1];
      if (abierto) {
        const modal = abierto.modal;
        if (evento.key === 'Escape') {
          evento.preventDefault();
          cerrarModal(modal);
          return;
        }
        if (evento.key === 'Tab') {
          const focos = focoDelModal(modal);
          if (!focos.length) return;
          const primero = focos[0];
          const ultimo = focos[focos.length - 1];
          if (evento.shiftKey && (document.activeElement === primero || !modal.contains(document.activeElement))) {
            evento.preventDefault();
            ultimo.focus();
          } else if (!evento.shiftKey && document.activeElement === ultimo) {
            evento.preventDefault();
            primero.focus();
          }
          return;
        }
      }
    });
  }

  /* ===================== RENDER ===================== */

  function coincideTool(tool, consulta) {
    const dominio = dominioDe(tool && tool.websiteUrl);
    return normalizar(`${tool && tool.name || ''} ${tool && tool.briefDescription || ''} ${dominio}`).includes(consulta);
  }

  function panelCoincide(panel, consulta) {
    if (!consulta) return { visible: true, titulo: false, herramientas: panel.tools };
    const titulo = normalizar(panel.title).includes(consulta);
    if (titulo) return { visible: true, titulo: true, herramientas: panel.tools };
    const herramientas = panel.tools.filter((tool) => coincideTool(tool, consulta));
    return { visible: herramientas.length > 0, titulo: false, herramientas };
  }

  function crearTile(tool, sourceArray, panelId, indice, animar) {
    const wrap = document.createElement('div');
    wrap.className = 'tile-wrap' + (animar ? ' reveal' : '');
    wrap.dataset.toolId = String(tool.id || '');
    wrap.dataset.panelId = panelId ? String(panelId) : '';
    if (animar) wrap.style.setProperty('--i', String(Math.min(indice, 6)));

    const enlace = document.createElement('a');
    enlace.className = 'tile-card tilt';
    enlace.dataset.id = tool.id;
    if (state.editing) {
      enlace.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
    }

    const destino = state.editing ? '' : urlSegura(tool.websiteUrl);
    if (destino) {
      enlace.href = destino;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
    } else {
      enlace.href = '#';
      enlace.setAttribute('aria-disabled', 'true');
      if (!state.editing) enlace.title = 'Este enlace no tiene una URL válida.';
      enlace.addEventListener('click', (evento) => evento.preventDefault());
    }
    if (state.editing) {
      enlace.setAttribute('aria-disabled', 'true');
      enlace.addEventListener('click', (evento) => evento.preventDefault());
    }

    const cabeza = document.createElement('div');
    cabeza.className = 'tile__head';

    const icono = document.createElement('span');
    icono.className = 'tile__icon';
    icono.setAttribute('aria-hidden', 'true');
    rellenarIcono(icono, tool.iconHtml, tool.name);

    const bloque = document.createElement('span');
    bloque.className = 'tile__heading';

    const titulo = document.createElement('span');
    titulo.className = 'tile__title';
    titulo.textContent = tool.name || 'Sin título';

    const dominio = document.createElement('span');
    dominio.className = 'tile__domain';
    dominio.textContent = dominioDe(tool.websiteUrl) || 'enlace local';

    bloque.appendChild(titulo);
    cabeza.appendChild(icono);
    cabeza.appendChild(bloque);

    const pieTile = document.createElement('span');
    pieTile.className = 'tile__foot';
    const flecha = document.createElement('span');
    flecha.className = 'tile__go';
    flecha.setAttribute('aria-hidden', 'true');
    flecha.appendChild(svgIcon('external'));
    pieTile.appendChild(dominio);
    pieTile.appendChild(flecha);

    const descripcion = document.createElement('span');
    descripcion.className = 'tile__desc';
    if (tool.briefDescription) {
      descripcion.textContent = tool.briefDescription;
    } else {
      descripcion.hidden = true;
    }

    enlace.appendChild(cabeza);
    if (tool.briefDescription) enlace.appendChild(descripcion);
    enlace.appendChild(pieTile);

    if (state.editing) {
      const acciones = document.createElement('div');
      acciones.className = 'tile__actions';

      const editar = document.createElement('button');
      editar.type = 'button';
      editar.className = 'tile__action';
      editar.setAttribute('aria-label', `Editar enlace ${tool.name || 'sin título'}`);
      editar.title = 'Editar enlace';
      editar.appendChild(svgIcon('pencil'));
      editar.addEventListener('click', (evento) => {
        evento.preventDefault();
        evento.stopPropagation();
        abrirFormularioEnlace({ tool, panelId, sourceArray });
      });

      const borrar = document.createElement('button');
      borrar.type = 'button';
      borrar.className = 'tile__action tile__action--danger';
      borrar.setAttribute('aria-label', `Eliminar enlace ${tool.name || 'sin título'}`);
      borrar.title = 'Eliminar enlace';
      borrar.appendChild(svgIcon('trash'));
      borrar.addEventListener('click', (evento) => {
        evento.preventDefault();
        evento.stopPropagation();
        eliminarEnlace(tool, sourceArray);
      });

      acciones.appendChild(editar);
      acciones.appendChild(borrar);
      wrap.appendChild(enlace);
      wrap.appendChild(acciones);

      const asa = document.createElement('button');
      asa.type = 'button';
      asa.className = 'tile__drag';
      asa.setAttribute('aria-label', `Reordenar ${tool.name || 'enlace'}`);
      asa.title = 'Arrastrar para reordenar';
      asa.setAttribute('draggable', 'false');
      asa.appendChild(svgIcon('grip'));
      asa.addEventListener('pointerdown', (evento) => {
        iniciarArrastrePuntero(evento, tool, sourceArray, panelId, wrap);
      });
      asa.addEventListener('dragstart', (evento) => evento.preventDefault());
      wrap.appendChild(asa);

      if (!state.filter) {
        wrap.draggable = true;
        wrap.addEventListener('dragstart', (evento) => {
          iniciarArrastreNativo(evento, tool, sourceArray, panelId, wrap);
        });
        wrap.addEventListener('dragend', finalizarArrastre);
      }
    } else {
      wrap.appendChild(enlace);
    }

    return wrap;
  }

  function crearEspacio(panel, indice, consulta, coincidencia) {
    const abierto = state.openPanels.has(panel.id) || Boolean(consulta && coincidencia.visible);
    const articulo = document.createElement('article');
    articulo.className = 'space' + (abierto ? ' is-open' : ' reveal');
    articulo.dataset.id = panel.id;
    articulo.style.setProperty('--i', String(Math.min(indice, 5)));

    const tarjeta = document.createElement('div');
    tarjeta.className = 'space__card';

    const placa = document.createElement('button');
    placa.type = 'button';
    placa.className = 'space__plaque' + (abierto ? '' : ' tilt');
    const bodyId = 'space-body-' + idSeguro(panel.id);
    placa.setAttribute('aria-expanded', String(abierto));
    placa.setAttribute('aria-controls', bodyId);
    if (consulta) placa.title = 'Ver el espacio completo';

    const top = document.createElement('span');
    top.className = 'space__top';

    const etiqueta = document.createElement('span');
    etiqueta.className = 'space__index';
    etiqueta.textContent = `Espacio ${pad2(indice + 1)}`;

    const chevron = document.createElement('span');
    chevron.className = 'space__chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.appendChild(svgIcon('chevron'));

    top.appendChild(etiqueta);
    top.appendChild(chevron);

    const fila = document.createElement('span');
    fila.className = 'space__body-row';

    const titulo = document.createElement('span');
    titulo.className = 'space__title';
    titulo.textContent = panel.title || 'Sin título';
    titulo.title = panel.title || 'Sin título';

    const meta = document.createElement('span');
    meta.className = 'space__meta';
    const total = panel.tools.length;
    if (consulta && !coincidencia.titulo && coincidencia.herramientas.length !== total) {
      meta.innerHTML = `<b>${coincidencia.herramientas.length}</b> de ${total} enlaces`;
    } else {
      meta.innerHTML = `<b>${total}</b> ${total === 1 ? 'enlace' : 'enlaces'}`;
    }

    fila.appendChild(titulo);
    fila.appendChild(meta);

    const pie = document.createElement('span');
    pie.className = 'space__foot';

    const avatares = document.createElement('span');
    avatares.className = 'avatars';
    avatares.setAttribute('aria-hidden', 'true');
    const muestra = panel.tools.slice(0, 4);
    muestra.forEach((tool) => avatares.appendChild(crearAvatar(tool)));
    if (panel.tools.length > 4) {
      const mas = document.createElement('span');
      mas.className = 'avatar avatar--more';
      mas.textContent = '+' + (panel.tools.length - 4);
      avatares.appendChild(mas);
    }

    pie.appendChild(avatares);
    const monograma = document.createElement('span');
    monograma.className = 'space__monogram';
    monograma.setAttribute('aria-hidden', 'true');
    monograma.textContent = letraDe(panel.title);

    placa.appendChild(top);
    placa.appendChild(fila);
    placa.appendChild(pie);
    placa.appendChild(monograma);

    placa.addEventListener('click', () => {
      if (consulta) {
        dom.filterInput.value = '';
        aplicarFiltroInmediato();
        state.openPanels.add(panel.id);
        renderizar();
        enfocarPlaca(panel.id);
        return;
      }
      if (state.openPanels.has(panel.id)) state.openPanels.delete(panel.id);
      else state.openPanels.add(panel.id);
      const seAbre = state.openPanels.has(panel.id);
      renderizar();
      enfocarPlaca(panel.id);
      if (seAbre) {
        const nuevo = $(`.space[data-id="${cssSeguro(panel.id)}"]`);
        if (nuevo) {
          requestAnimationFrame(() => {
            nuevo.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
          });
        }
      }
    });

    tarjeta.appendChild(placa);

    if (state.editing) {
      const barra = document.createElement('div');
      barra.className = 'space__toolbar';

      const anadir = document.createElement('button');
      anadir.type = 'button';
      anadir.className = 'space__tool';
      anadir.setAttribute('aria-label', `Añadir enlace al espacio ${panel.title}`);
      anadir.title = 'Añadir enlace';
      anadir.appendChild(svgIcon('plus'));
      const textoAnadir = document.createElement('span');
      textoAnadir.textContent = 'Añadir enlace';
      anadir.appendChild(textoAnadir);
      anadir.addEventListener('click', () => abrirFormularioEnlace({ panelId: panel.id }));

      const editar = document.createElement('button');
      editar.type = 'button';
      editar.className = 'space__tool';
      editar.setAttribute('aria-label', `Editar espacio ${panel.title}`);
      editar.title = 'Editar panel';
      editar.appendChild(svgIcon('pencil'));
      const textoEditar = document.createElement('span');
      textoEditar.textContent = 'Editar';
      editar.appendChild(textoEditar);
      editar.addEventListener('click', () => abrirFormularioPanel(panel));

      const eliminar = document.createElement('button');
      eliminar.type = 'button';
      eliminar.className = 'space__tool space__tool--danger';
      eliminar.setAttribute('aria-label', `Eliminar espacio ${panel.title}`);
      eliminar.title = 'Eliminar panel';
      eliminar.appendChild(svgIcon('trash'));
      const textoEliminar = document.createElement('span');
      textoEliminar.textContent = 'Eliminar';
      eliminar.appendChild(textoEliminar);
      eliminar.addEventListener('click', () => eliminarPanel(panel));

      barra.appendChild(anadir);
      barra.appendChild(editar);
      barra.appendChild(eliminar);
      tarjeta.appendChild(barra);
    }

    if (abierto) {
      const cuerpo = document.createElement('div');
      cuerpo.className = 'space__body';
      cuerpo.id = bodyId;

      const cabecera = document.createElement('div');
      cabecera.className = 'space__body-head';

      const cuenta = document.createElement('span');
      cuenta.className = 'space__body-title';
      const visibles = coincidencia.herramientas.length;
      cuenta.innerHTML = consulta && !coincidencia.titulo
        ? `<b>${visibles}</b> coincidencia${visibles === 1 ? '' : 's'}`
        : `<b>${visibles}</b> acceso${visibles === 1 ? '' : 's'} en este espacio`;

      const cerrar = document.createElement('button');
      cerrar.type = 'button';
      cerrar.className = 'space__body-close';
      cerrar.textContent = 'Cerrar';
      cerrar.addEventListener('click', () => {
        state.openPanels.delete(panel.id);
        renderizar();
        enfocarPlaca(panel.id);
      });

      cabecera.appendChild(cuenta);
      if (!consulta) cabecera.appendChild(cerrar);
      cuerpo.appendChild(cabecera);

      if (!coincidencia.herramientas.length) {
        const vacio = document.createElement('p');
        vacio.className = 'space__empty';
        vacio.textContent = state.editing
          ? 'Este espacio está vacío. Añade su primer enlace con la barra de arriba.'
          : 'Este espacio todavía no tiene enlaces.';
        cuerpo.appendChild(vacio);
      } else {
        const rejilla = document.createElement('div');
        rejilla.className = 'links-grid';
        coincidencia.herramientas.forEach((tool, posicion) => {
          rejilla.appendChild(crearTile(tool, panel.tools, panel.id, posicion, false));
        });
        cuerpo.appendChild(rejilla);
      }

      tarjeta.appendChild(cuerpo);
    } else {
      const cuerpoCerrado = document.createElement('div');
      cuerpoCerrado.className = 'space__body';
      cuerpoCerrado.id = bodyId;
      cuerpoCerrado.hidden = true;
      tarjeta.appendChild(cuerpoCerrado);
    }

    articulo.appendChild(tarjeta);
    return articulo;
  }

  function cssSeguro(valor) {
    return String(valor || '').replace(/["\\]/g, '\\$&');
  }

  function enfocarPlaca(id) {
    const placa = $(`.space[data-id="${cssSeguro(id)}"] .space__plaque`);
    if (placa) placa.focus({ preventScroll: true });
  }

  /* ===================== REORDENACIÓN ===================== */

  function anunciar(texto) {
    if (!dom.a11yStatus) return;
    dom.a11yStatus.textContent = '';
    window.setTimeout(() => {
      dom.a11yStatus.textContent = texto;
    }, 35);
  }

  function panelPorId(panelId) {
    return state.panels.find((panel) => String(panel.id) === String(panelId)) || null;
  }

  function etiquetaPanel(panelId) {
    const panel = panelPorId(panelId);
    return panel ? `«${panel.title}»` : 'Accesos directos';
  }

  function enfocarTile(toolId) {
    const wrap = Array.from(document.querySelectorAll('.tile-wrap'))
      .find((item) => item.dataset.toolId === String(toolId));
    const enlace = wrap && wrap.querySelector('.tile-card');
    if (enlace) enlace.focus({ preventScroll: true });
  }

  function limpiarMarcasArrastre() {
    $$('.tile-wrap.drop-before, .tile-wrap.drop-after').forEach((el) => {
      el.classList.remove('drop-before', 'drop-after');
    });
    $$('.space.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));
    dom.tilesGrid.classList.remove('is-drop-target');
  }

  function pararAutoScroll() {
    if (ui.autoScrollRaf) window.cancelAnimationFrame(ui.autoScrollRaf);
    ui.autoScrollRaf = 0;
  }

  function bucleAutoScroll() {
    const activo = ui.dragNativo || ui.dragPuntero;
    if (!activo) {
      ui.autoScrollRaf = 0;
      return;
    }

    const { x, y } = ui.ultimoPuntero;
    if (y < 92) window.scrollBy(0, -18);
    else if (y > window.innerHeight - 92) window.scrollBy(0, 18);

    const destino = resolverDestino(x, y);
    marcarDestino(destino);
    ui.autoScrollRaf = window.requestAnimationFrame(bucleAutoScroll);
  }

  function iniciarAutoScroll() {
    if (!ui.autoScrollRaf) ui.autoScrollRaf = window.requestAnimationFrame(bucleAutoScroll);
  }

  function crearFantasma(nombre, x, y) {
    quitarFantasma();
    const fantasma = document.createElement('div');
    fantasma.className = 'drag-ghost';
    fantasma.textContent = nombre;
    document.body.appendChild(fantasma);
    ui.dragGhost = fantasma;
    moverFantasma(x, y);
  }

  function moverFantasma(x, y) {
    if (!ui.dragGhost) return;
    ui.dragGhost.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0)`;
  }

  function quitarFantasma() {
    if (ui.dragGhost) ui.dragGhost.remove();
    ui.dragGhost = null;
  }

  function resolverDestino(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;

    const tile = el.closest('.tile-wrap');
    if (tile && (dom.panelsContainer.contains(tile) || dom.tilesGrid.contains(tile))) {
      const rect = tile.getBoundingClientRect();
      const horizontal = window.innerWidth > 720;
      const before = horizontal ? x < rect.left + rect.width / 2 : y < rect.top + rect.height / 2;
      return {
        tipo: 'tile',
        wrap: tile,
        before,
        panelId: tile.dataset.panelId || '',
        toolId: tile.dataset.toolId || ''
      };
    }

    const space = el.closest('.space');
    if (space && dom.panelsContainer.contains(space)) {
      return { tipo: 'panel', space, panelId: space.dataset.id || '' };
    }

    if (el.closest('#tiles-grid')) return { tipo: 'direct' };
    return null;
  }

  function marcarDestino(destino) {
    limpiarMarcasArrastre();
    ui.drop = destino;

    if (!destino) return;
    if (destino.tipo === 'tile') {
      destino.wrap.classList.add(destino.before ? 'drop-before' : 'drop-after');
    } else if (destino.tipo === 'panel') {
      destino.space.classList.add('is-drop-target');
    } else {
      dom.tilesGrid.classList.add('is-drop-target');
    }
  }

  function moverEnArray(sourceArray, toolId, targetArray, indice) {
    const origen = sourceArray.findIndex((tool) => String(tool.id) === String(toolId));
    if (origen === -1) return false;

    let destino = Number.isInteger(indice) ? indice : targetArray.length;
    if (sourceArray === targetArray) {
      if (destino > origen) destino -= 1;
      if (destino === origen) return false;
    }

    const [tool] = sourceArray.splice(origen, 1);
    destino = Math.max(0, Math.min(destino, targetArray.length));
    targetArray.splice(destino, 0, tool);
    return true;
  }

  function moverHerramienta(sourceArray, toolId, targetArray, indice, targetPanelId) {
    const origen = sourceArray.findIndex((tool) => String(tool.id) === String(toolId));
    const nombre = origen === -1 ? 'El enlace' : (sourceArray[origen].name || 'El enlace');
    const movido = moverEnArray(sourceArray, toolId, targetArray, indice);
    if (!movido) {
      anunciar('El enlace no ha cambiado de posición.');
      return false;
    }

    if (targetPanelId) state.openPanels.add(String(targetPanelId));
    renderizar();
    enfocarTile(toolId);
    solicitarGuardado();

    const posicion = targetArray.findIndex((tool) => String(tool.id) === String(toolId)) + 1;
    anunciar(`«${nombre}» movido a ${etiquetaPanel(targetPanelId)}, posición ${posicion}.`);
    return true;
  }

  function moverPorDestino(destino) {
    const arrastre = ui.dragNativo || ui.dragPuntero;
    if (!arrastre || !destino) return false;

    let targetArray = state.tools;
    let targetPanelId = '';
    let indice = state.tools.length;

    if (destino.tipo === 'tile') {
      targetPanelId = destino.panelId || '';
      const panel = targetPanelId ? panelPorId(targetPanelId) : null;
      targetArray = panel ? panel.tools : state.tools;
      const posicion = targetArray.findIndex((tool) => String(tool.id) === String(destino.toolId));
      indice = posicion === -1 ? targetArray.length : posicion + (destino.before ? 0 : 1);
    } else if (destino.tipo === 'panel') {
      const panel = panelPorId(destino.panelId);
      if (!panel) return false;
      targetPanelId = panel.id;
      targetArray = panel.tools;
      indice = targetArray.length;
    }

    return moverHerramienta(arrastre.sourceArray, arrastre.toolId, targetArray, indice, targetPanelId);
  }

  function limpiarArrastre() {
    pararAutoScroll();
    limpiarMarcasArrastre();
    quitarFantasma();

    const nativo = ui.dragNativo;
    if (nativo && nativo.wrap) nativo.wrap.classList.remove('is-dragging');

    const puntero = ui.dragPuntero;
    if (puntero && puntero.wrap) puntero.wrap.classList.remove('is-dragging');
    if (puntero && puntero.handle && puntero.pointerId !== undefined) {
      try {
        puntero.handle.releasePointerCapture(puntero.pointerId);
      } catch (_) {
        /* El puntero ya no está activo. */
      }
    }

    ui.dragNativo = null;
    ui.dragPuntero = null;
    ui.drop = null;
  }

  function cancelarArrastre() {
    const habia = Boolean(ui.dragNativo || ui.dragPuntero);
    limpiarArrastre();
    if (habia) anunciar('Arrastre cancelado.');
  }

  function iniciarArrastreNativo(evento, tool, sourceArray, panelId, wrap) {
    if (!state.editing) {
      evento.preventDefault();
      return;
    }
    if (state.filter) {
      evento.preventDefault();
      anunciar('Limpia el filtro para poder reordenar.');
      return;
    }
    if (evento.target.closest('button')) {
      evento.preventDefault();
      return;
    }

    evento.stopPropagation();
    ui.dragNativo = {
      toolId: String(tool.id),
      sourceArray,
      panelId: panelId ? String(panelId) : '',
      wrap,
      nombre: tool.name || 'Enlace'
    };
    ui.ultimoPuntero = { x: evento.clientX, y: evento.clientY };

    try {
      evento.dataTransfer.setData('text/plain', String(tool.id));
      evento.dataTransfer.effectAllowed = 'move';
    } catch (_) {
      /* Algunos navegadores no exponen dataTransfer en eventos sintéticos. */
    }

    window.requestAnimationFrame(() => wrap.classList.add('is-dragging'));
    iniciarAutoScroll();
    anunciar(`Arrastrando «${tool.name || 'Enlace'}».`);
  }

  function finalizarArrastre() {
    if (!ui.dragNativo && !ui.dragPuntero) return;
    limpiarArrastre();
  }

  function iniciarArrastrePuntero(evento, tool, sourceArray, panelId, wrap) {
    if (!state.editing) return;
    if (state.filter) {
      evento.preventDefault();
      anunciar('Limpia el filtro para poder reordenar.');
      return;
    }
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;

    evento.preventDefault();
    evento.stopPropagation();

    const handle = evento.currentTarget;
    try {
      handle.setPointerCapture(evento.pointerId);
    } catch (_) {
      /* Puntero sintético o ya liberado. */
    }

    ui.dragPuntero = {
      toolId: String(tool.id),
      sourceArray,
      panelId: panelId ? String(panelId) : '',
      wrap,
      handle,
      pointerId: evento.pointerId,
      startX: evento.clientX,
      startY: evento.clientY,
      activo: false,
      nombre: tool.name || 'Enlace'
    };
    ui.ultimoPuntero = { x: evento.clientX, y: evento.clientY };
  }

  function moverArrastrePuntero(evento) {
    const arrastre = ui.dragPuntero;
    if (!arrastre || evento.pointerId !== arrastre.pointerId) return;

    const dx = evento.clientX - arrastre.startX;
    const dy = evento.clientY - arrastre.startY;
    ui.ultimoPuntero = { x: evento.clientX, y: evento.clientY };

    if (!arrastre.activo) {
      if (Math.hypot(dx, dy) < 7) return;
      arrastre.activo = true;
      arrastre.wrap.classList.add('is-dragging');
      crearFantasma(arrastre.nombre, evento.clientX, evento.clientY);
      iniciarAutoScroll();
      anunciar(`Arrastrando «${arrastre.nombre}».`);
    }

    evento.preventDefault();
    moverFantasma(evento.clientX, evento.clientY);
    const destino = resolverDestino(evento.clientX, evento.clientY);
    marcarDestino(destino);
  }

  function soltarArrastrePuntero(evento) {
    const arrastre = ui.dragPuntero;
    if (!arrastre || evento.pointerId !== arrastre.pointerId) return;

    if (arrastre.activo) {
      const destino = ui.drop || resolverDestino(evento.clientX, evento.clientY);
      if (destino) moverPorDestino(destino);
    }
    limpiarArrastre();
  }

  function manejarTecladoReorden(evento) {
    if (!state.editing || !evento.altKey) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(evento.key)) return;

    const enlace = evento.target.closest && evento.target.closest('.tile-card');
    if (!enlace) return;
    evento.preventDefault();

    if (state.filter) {
      anunciar('Limpia el filtro para poder reordenar.');
      return;
    }

    const wrap = enlace.closest('.tile-wrap');
    if (!wrap) return;
    const toolId = wrap.dataset.toolId || '';
    const panelId = wrap.dataset.panelId || '';
    const panel = panelId ? panelPorId(panelId) : null;
    const sourceArray = panel ? panel.tools : state.tools;
    const origen = sourceArray.findIndex((tool) => String(tool.id) === String(toolId));
    if (origen === -1) return;

    if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
      const destino = origen + (evento.key === 'ArrowUp' ? -1 : 1);
      if (destino < 0 || destino >= sourceArray.length) {
        anunciar(evento.key === 'ArrowUp' ? 'Ya está al principio.' : 'Ya está al final.');
        return;
      }
      const [tool] = sourceArray.splice(origen, 1);
      sourceArray.splice(destino, 0, tool);
      renderizar();
      enfocarTile(toolId);
      solicitarGuardado();
      anunciar(`«${tool.name || 'Enlace'}» movido a la posición ${destino + 1} de ${etiquetaPanel(panelId)}.`);
      return;
    }

    const direccion = evento.key === 'ArrowRight' ? 1 : -1;
    let destinoPanel = null;
    if (panel) {
      const indice = state.panels.findIndex((item) => item.id === panel.id);
      destinoPanel = state.panels[indice + direccion] || null;
    } else if (state.panels.length) {
      destinoPanel = direccion > 0 ? state.panels[0] : state.panels[state.panels.length - 1];
    }

    if (!destinoPanel) {
      anunciar(direccion > 0 ? 'No hay ningún espacio a la derecha.' : 'No hay ningún espacio a la izquierda.');
      return;
    }

    moverHerramienta(
      sourceArray,
      toolId,
      destinoPanel.tools,
      destinoPanel.tools.length,
      destinoPanel.id
    );
  }

  function iniciarArrastreGlobal() {
    document.addEventListener('dragover', (evento) => {
      if (!ui.dragNativo) return;
      evento.preventDefault();
      ui.ultimoPuntero = { x: evento.clientX, y: evento.clientY };
      const destino = resolverDestino(evento.clientX, evento.clientY);
      if (destino) marcarDestino(destino);
      else marcarDestino(null);
    });

    document.addEventListener('drop', (evento) => {
      if (!ui.dragNativo) return;
      evento.preventDefault();
      const destino = ui.drop || resolverDestino(evento.clientX, evento.clientY);
      if (destino) moverPorDestino(destino);
      limpiarArrastre();
    });

    document.addEventListener('pointermove', moverArrastrePuntero, { passive: false });
    document.addEventListener('pointerup', soltarArrastrePuntero);
    document.addEventListener('pointercancel', (evento) => {
      if (ui.dragPuntero && evento.pointerId === ui.dragPuntero.pointerId) cancelarArrastre();
    });
    document.addEventListener('keydown', manejarTecladoReorden);

    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && (ui.dragNativo || ui.dragPuntero)) {
        evento.preventDefault();
        cancelarArrastre();
      }
    });
  }

  function renderizarEspacios() {
    const consulta = state.filter;
    dom.panelsContainer.replaceChildren();
    let visibles = 0;
    let enlacesVisibles = 0;

    if (!state.panels.length) {
      if (!state.loaded && !state.filter) return { espacios: 0, enlaces: 0 };
      const vacio = document.createElement('p');
      vacio.className = 'empty';
      vacio.textContent = consulta
        ? 'Ningún espacio coincide con el filtro.'
        : 'Todavía no hay espacios. Crea el primero desde el modo edición.';
      dom.panelsContainer.appendChild(vacio);
    } else {
      state.panels.forEach((panel, indice) => {
        const coincidencia = panelCoincide(panel, consulta);
        if (!coincidencia.visible) return;
        visibles += 1;
        enlacesVisibles += coincidencia.herramientas.length;
        dom.panelsContainer.appendChild(crearEspacio(panel, indice, consulta, coincidencia));
      });
    }

    dom.panelCount.textContent = String(visibles);
    return { espacios: visibles, enlaces: enlacesVisibles };
  }

  function renderizarAccesos() {
    const consulta = state.filter;
    dom.tilesGrid.replaceChildren();
    const visibles = state.tools.filter((tool) => !consulta || coincideTool(tool, consulta));

    visibles.forEach((tool, indice) => {
      dom.tilesGrid.appendChild(crearTile(tool, state.tools, null, indice, true));
    });

    dom.linkCount.textContent = String(visibles.length);

    if (!state.tools.length) {
      dom.directEmpty.hidden = false;
      dom.directEmpty.textContent = 'No hay accesos directos todavía.';
    } else if (consulta && !visibles.length) {
      dom.directEmpty.hidden = false;
      dom.directEmpty.textContent = 'Ningún acceso directo coincide con el filtro.';
    } else {
      dom.directEmpty.hidden = true;
    }

    return visibles.length;
  }

  function actualizarEstadisticas({ animar = false } = {}) {
    const paneles = state.panels.length;
    const enlaces = totalEnlaces();

    if (animar && !state.statsAnimated && window.Orbital && typeof window.Orbital.countTo === 'function') {
      window.Orbital.countTo(dom.statPanels, paneles, { pad: 2 });
      window.Orbital.countTo(dom.statLinks, enlaces, { pad: 3 });
      state.statsAnimated = true;
    } else {
      dom.statPanels.textContent = String(paneles).padStart(2, '0');
      dom.statLinks.textContent = String(enlaces).padStart(3, '0');
    }

    dom.lastSaved.textContent = formatoActualizacion(state.lastUpdated);
    const fecha = fechaServidor(state.lastUpdated);
    if (fecha) {
      dom.lastSaved.title = new Intl.DateTimeFormat('es-ES', {
        dateStyle: 'full',
        timeStyle: 'medium'
      }).format(fecha);
    } else {
      dom.lastSaved.removeAttribute('title');
    }
  }

  function renderizar({ animarStats = false } = {}) {
    const espacios = renderizarEspacios();
    const accesosDirectos = renderizarAccesos();
    const accesosVisibles = espacios.enlaces + accesosDirectos;
    actualizarEstadisticas({ animar: animarStats });

    const hayFiltro = Boolean(state.filter);
    dom.filterClear.hidden = !hayFiltro;

    if (hayFiltro) {
      const sinResultados = espacios.espacios === 0 && accesosVisibles === 0;
      dom.filterEmpty.hidden = espacios.espacios > 0;
      if (espacios.espacios === 0) {
        dom.filterEmpty.textContent = sinResultados
          ? `Sin resultados para «${dom.filterInput.value.trim()}». Prueba con otra palabra.`
          : 'Ningún espacio coincide. Los resultados están en Accesos directos.';
      }
      const textoEspacios = `${espacios.espacios} ${espacios.espacios === 1 ? 'espacio' : 'espacios'}`;
      const textoAccesos = `${accesosVisibles} ${accesosVisibles === 1 ? 'acceso visible' : 'accesos visibles'}`;
      dom.filterStatus.textContent = `${textoEspacios} y ${textoAccesos}.`;
    } else {
      dom.filterEmpty.hidden = true;
      dom.filterStatus.textContent = '';
    }

    document.body.classList.toggle('edit-mode', state.editing);
    dom.editBtn.setAttribute('aria-pressed', String(state.editing));
    dom.editLabel.textContent = state.editing ? 'Finalizar' : 'Editar';
    const use = dom.editBtn.querySelector('use');
    if (use) use.setAttribute('href', state.editing ? '#i-check' : '#i-lock');
    dom.dock.hidden = !state.editing;

    if (window.Orbital && typeof window.Orbital.refresh === 'function') {
      window.Orbital.refresh(document);
    }
  }

  /* ===================== CARGA Y GUARDADO ===================== */

  function mostrarErrorCarga(visible) {
    dom.loadError.hidden = !visible;
    document.body.classList.toggle('load-failed', visible);
  }

  async function cargarEstado() {
    mostrarErrorCarga(false);
    try {
      const respuesta = await fetch('load_state.php?t=' + Date.now(), {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const datos = await respuesta.json();
      if (!datos || !Array.isArray(datos.columns)) throw new Error('El servidor no devolvió un panel válido');

      const items = [];
      datos.columns.forEach((columna) => {
        if (columna && Array.isArray(columna.tools)) items.push(...columna.tools);
      });

      const paneles = [];
      const herramientas = [];
      items.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        if (item.isPanelHeader) {
          paneles.push({
            id: String(item.id || `panel_${paneles.length}`),
            title: String(item.name || 'Sin título'),
            tools: Array.isArray(item.tools) ? item.tools.filter((tool) => tool && typeof tool === 'object') : []
          });
        } else {
          herramientas.push(item);
        }
      });

      state.background = typeof datos.background === 'string' ? datos.background : '';
      state.panels = paneles;
      state.tools = herramientas;
      state.lastUpdated = typeof datos.ultima_actualizacion === 'string' ? datos.ultima_actualizacion : '';
      state.loadedItemCount = items.length;
      state.loaded = true;
      state.openPanels.clear();
      state.filter = '';
      dom.filterInput.value = '';
      renderizar({ animarStats: true });
    } catch (error) {
      state.loaded = false;
      state.panels = [];
      state.tools = [];
      state.lastUpdated = '';
      mostrarErrorCarga(true);
      renderizar();
      toast('No se pudo cargar el estado del panel. Revisa la conexión y reintenta.', {
        tipo: 'error',
        accion: 'Reintentar',
        alAccionar: cargarEstado
      });
    }
  }

  function unificarEstado() {
    const herramientas = [];
    state.panels.forEach((panel) => {
      herramientas.push({
        id: panel.id,
        name: panel.title,
        isPanelHeader: true,
        tools: panel.tools
      });
    });
    herramientas.push(...state.tools);
    return herramientas;
  }

  function setEstadoGuardado(estado, texto) {
    const textos = {
      idle: 'Sin cambios',
      saving: 'Guardando…',
      saved: 'Guardado',
      error: 'Error al guardar'
    };
    dom.saveStatus.dataset.state = estado;
    dom.saveStatus.textContent = texto || textos[estado] || textos.idle;
  }

  async function persistir() {
    if (!state.editing) return false;
    const unificado = unificarEstado();

    if (!unificado.length && state.loadedItemCount > 0) {
      const seguir = await confirmar({
        titulo: 'Guardar un panel vacío',
        mensaje: `El panel se va a guardar completamente vacío y había ${state.loadedItemCount} elementos. ¿Seguro que quieres continuar?`,
        etiqueta: 'Guardar vacío',
        peligro: true
      });
      if (!seguir) {
        setEstadoGuardado('idle');
        return false;
      }
    }

    setEstadoGuardado('saving');

    try {
      const respuesta = await fetch('guardar_cambios.php', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          password: state.password,
          background: state.background || '',
          columns: [{ title: 'Panel', tools: unificado }]
        })
      });

      let resultado = null;
      try {
        resultado = await respuesta.json();
      } catch (_) {
        resultado = null;
      }

      if (!resultado || !resultado.success) {
        const detalle = resultado && resultado.error ? resultado.error : `error HTTP ${respuesta.status}`;
        throw new Error(detalle);
      }

      state.lastUpdated = 'ahora';
      state.loadedItemCount = unificado.length;
      setEstadoGuardado('saved');
      actualizarEstadisticas();
      if (resultado.aviso) {
        toast(resultado.aviso, { tipo: 'info' });
      }
      return true;
    } catch (error) {
      setEstadoGuardado('error');
      toast('No se pudieron guardar los cambios: ' + error.message, {
        tipo: 'error',
        accion: 'Reintentar',
        alAccionar: () => solicitarGuardado()
      });
      return false;
    }
  }

  function solicitarGuardado() {
    if (!state.editing) return Promise.resolve(false);
    if (ui.saveInFlight) {
      ui.saveQueued = true;
      return ui.saveInFlight;
    }

    ui.saveInFlight = (async () => {
      const resultado = await persistir();
      ui.saveInFlight = null;
      if (ui.saveQueued) {
        ui.saveQueued = false;
        if (state.editing) await solicitarGuardado();
      }
      return resultado;
    })();

    return ui.saveInFlight;
  }

  /* ===================== MODO EDICIÓN ===================== */

  function entrarEnEdicion() {
    state.editing = true;
    setEstadoGuardado('idle');
    renderizar();
    dom.editBtn.focus({ preventScroll: true });
    toast('Modo edición activado. Los cambios se guardan solos.', { tipo: 'success' });
  }

  function salirDeEdicion() {
    const huboError = dom.saveStatus.dataset.state === 'error';
    state.editing = false;
    state.password = '';
    setEstadoGuardado('idle');
    renderizar();
    dom.editBtn.focus({ preventScroll: true });
    toast(
      huboError
        ? 'Edición cerrada, pero el último guardado falló. Vuelve a entrar para reintentarlo.'
        : 'Edición cerrada. Todo quedó guardado en el servidor.',
      { tipo: huboError ? 'error' : 'success' }
    );
  }

  function abrirModalPassword() {
    dom.passwordInput.value = '';
    dom.passwordInput.type = 'password';
    dom.passwordError.hidden = true;
    dom.passwordInput.removeAttribute('aria-invalid');
    dom.togglePassword.setAttribute('aria-pressed', 'false');
    dom.togglePassword.setAttribute('aria-label', 'Mostrar contraseña');
    const use = dom.togglePassword.querySelector('use');
    if (use) use.setAttribute('href', '#i-eye');
    abrirModal(dom.passwordModal, { disparador: dom.editBtn, foco: dom.passwordInput });
  }

  async function validarPassword(evento) {
    evento.preventDefault();
    const password = dom.passwordInput.value;
    dom.passwordError.hidden = true;
    dom.passwordInput.removeAttribute('aria-invalid');

    if (!password) {
      dom.passwordError.textContent = 'Escribe la contraseña para continuar.';
      dom.passwordError.hidden = false;
      dom.passwordInput.setAttribute('aria-invalid', 'true');
      dom.passwordInput.focus();
      return;
    }

    const etiqueta = dom.submitPasswordBtn.querySelector('span');
    const textoOriginal = etiqueta ? etiqueta.textContent : '';
    dom.submitPasswordBtn.disabled = true;
    if (etiqueta) etiqueta.textContent = 'Comprobando…';

    try {
      const datos = new FormData();
      datos.append('password', password);
      const respuesta = await fetch('validar_password.php', {
        method: 'POST',
        cache: 'no-store',
        body: datos,
        headers: { Accept: 'application/json' }
      });

      let resultado = null;
      try {
        resultado = await respuesta.json();
      } catch (_) {
        resultado = null;
      }

      if (resultado && resultado.success) {
        state.password = password;
        cerrarModal(dom.passwordModal);
        entrarEnEdicion();
      } else {
        dom.passwordError.textContent = 'Contraseña incorrecta. Inténtalo de nuevo.';
        dom.passwordError.hidden = false;
        dom.passwordInput.setAttribute('aria-invalid', 'true');
        dom.passwordInput.focus();
        dom.passwordInput.select();
        const panel = dom.passwordModal.querySelector('.modal__panel');
        if (panel && !reduceMotion()) {
          panel.classList.remove('is-shaking');
          void panel.offsetWidth;
          panel.classList.add('is-shaking');
        }
      }
    } catch (_) {
      dom.passwordError.textContent = 'No se pudo comprobar la contraseña. Revisa la conexión.';
      dom.passwordError.hidden = false;
    } finally {
      dom.submitPasswordBtn.disabled = false;
      if (etiqueta) etiqueta.textContent = textoOriginal;
    }
  }

  function alternarVerPassword() {
    const visible = dom.passwordInput.type === 'text';
    dom.passwordInput.type = visible ? 'password' : 'text';
    dom.togglePassword.setAttribute('aria-pressed', String(!visible));
    dom.togglePassword.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
    const use = dom.togglePassword.querySelector('use');
    if (use) use.setAttribute('href', visible ? '#i-eye' : '#i-eye-off');
    dom.passwordInput.focus();
  }

  /* ===================== FORMULARIO DE ENLACE ===================== */

  function limpiarErrorFormulario() {
    dom.formError.hidden = true;
    dom.formTitleInput.removeAttribute('aria-invalid');
    dom.formUrlInput.removeAttribute('aria-invalid');
  }

  function abrirFormularioEnlace({ panelId = null, tool = null, sourceArray = null } = {}) {
    limpiarErrorFormulario();
    const panel = panelId ? state.panels.find((item) => item.id === panelId) : null;

    if (tool) {
      dom.formTitle.textContent = 'Editar enlace';
      dom.formContext.textContent = panel
        ? `Se actualizará dentro del espacio «${panel.title}».`
        : 'Se actualizará como acceso directo.';
    } else {
      dom.formTitle.textContent = 'Añadir enlace';
      dom.formContext.textContent = panel
        ? `Se guardará dentro del espacio «${panel.title}».`
        : 'Se guardará como acceso directo.';
    }

    dom.editingId.value = tool ? String(tool.id || '') : '';
    dom.editingPanelId.value = panelId ? String(panelId) : '';
    dom.formTitleInput.value = tool ? String(tool.name || '') : '';
    dom.formUrlInput.value = tool ? String(tool.websiteUrl || '') : '';
    dom.formDescInput.value = tool ? String(tool.briefDescription || '') : '';
    dom.formIconInput.value = tool ? String(tool.iconHtml || '') : '';

    abrirModal(dom.formModal, { foco: dom.formTitleInput });
  }

  function guardarEnlace(evento) {
    evento.preventDefault();
    limpiarErrorFormulario();

    const nombre = dom.formTitleInput.value.trim();
    const url = urlSegura(dom.formUrlInput.value.trim());
    let valido = true;

    if (!nombre) {
      dom.formTitleInput.setAttribute('aria-invalid', 'true');
      valido = false;
    }
    if (!url) {
      dom.formUrlInput.setAttribute('aria-invalid', 'true');
      valido = false;
    }

    if (!valido) {
      dom.formError.textContent = !nombre
        ? 'El título es obligatorio.'
        : 'Escribe una URL válida (por ejemplo https://ejemplo.com).';
      dom.formError.hidden = false;
      (nombre ? dom.formUrlInput : dom.formTitleInput).focus();
      return;
    }

    const panelId = dom.editingPanelId.value || '';
    const edicionId = dom.editingId.value || '';
    let destino = state.tools;

    if (panelId) {
      const panel = state.panels.find((item) => item.id === panelId);
      if (!panel) {
        dom.formError.textContent = 'El espacio de destino ya no existe.';
        dom.formError.hidden = false;
        return;
      }
      destino = panel.tools;
    }

    const existente = edicionId ? destino.find((item) => String(item.id) === edicionId) : null;
    const base = existente || {};
    const nuevo = {
      ...base,
      id: edicionId || `tool_${Date.now()}`,
      name: nombre,
      websiteUrl: url,
      briefDescription: dom.formDescInput.value.trim(),
      iconHtml: dom.formIconInput.value.trim(),
      tags: Array.isArray(base.tags) ? base.tags : [],
      timestampAdded: base.timestampAdded || Date.now()
    };

    if (existente) {
      destino[destino.indexOf(existente)] = nuevo;
    } else {
      destino.push(nuevo);
    }

    if (panelId) state.openPanels.add(panelId);
    cerrarModal(dom.formModal);
    renderizar();
    if (panelId) enfocarPlaca(panelId);
    solicitarGuardado();
  }

  /* ===================== FORMULARIO DE PANEL ===================== */

  function abrirFormularioPanel(panel = null) {
    dom.panelFormError.hidden = true;
    dom.panelFormTitleInput.removeAttribute('aria-invalid');
    dom.panelFormTitle.textContent = panel ? 'Editar panel' : 'Añadir panel';
    dom.editingPanelIdForm.value = panel ? panel.id : '';
    dom.panelFormTitleInput.value = panel ? panel.title : '';
    abrirModal(dom.panelFormModal, { foco: dom.panelFormTitleInput });
  }

  function guardarPanel(evento) {
    evento.preventDefault();
    dom.panelFormError.hidden = true;
    dom.panelFormTitleInput.removeAttribute('aria-invalid');

    const titulo = dom.panelFormTitleInput.value.trim();
    if (!titulo) {
      dom.panelFormError.textContent = 'El título del panel es obligatorio.';
      dom.panelFormError.hidden = false;
      dom.panelFormTitleInput.setAttribute('aria-invalid', 'true');
      dom.panelFormTitleInput.focus();
      return;
    }

    const id = dom.editingPanelIdForm.value;
    let panelFinal = null;

    if (id) {
      const panel = state.panels.find((item) => item.id === id);
      if (panel) {
        panel.title = titulo;
        panelFinal = panel;
      }
    } else {
      panelFinal = {
        id: `panel_${Date.now()}`,
        title: titulo,
        tools: []
      };
      state.panels.push(panelFinal);
      state.openPanels.add(panelFinal.id);
    }

    cerrarModal(dom.panelFormModal);
    renderizar();
    if (panelFinal) {
      enfocarPlaca(panelFinal.id);
      const elemento = $(`.space[data-id="${cssSeguro(panelFinal.id)}"]`);
      if (elemento) {
        requestAnimationFrame(() => {
          elemento.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
        });
      }
    }
    solicitarGuardado();
  }

  /* ===================== ELIMINAR ===================== */

  async function eliminarEnlace(tool, sourceArray) {
    const confirmado = await confirmar({
      titulo: 'Eliminar enlace',
      mensaje: `«${tool.name || 'Sin título'}» se quitará del panel. Esta acción no se puede deshacer desde aquí, pero el servidor guarda una copia.`,
      etiqueta: 'Eliminar',
      peligro: true
    });
    if (!confirmado) return;

    const indice = sourceArray.findIndex((item) => String(item.id) === String(tool.id));
    if (indice === -1) return;
    sourceArray.splice(indice, 1);
    renderizar();
    solicitarGuardado();
    toast('Enlace eliminado.', { tipo: 'success' });
  }

  async function eliminarPanel(panel) {
    const cantidad = panel.tools.length;
    const confirmado = await confirmar({
      titulo: 'Eliminar panel',
      mensaje: `Se eliminará el espacio «${panel.title}».${cantidad ? ` Sus ${cantidad} enlaces se moverán a Accesos directos.` : ''}`,
      etiqueta: 'Eliminar panel',
      peligro: true
    });
    if (!confirmado) return;

    const indice = state.panels.findIndex((item) => item.id === panel.id);
    if (indice === -1) return;
    const [eliminado] = state.panels.splice(indice, 1);
    if (eliminado.tools.length) state.tools.unshift(...eliminado.tools);
    state.openPanels.delete(panel.id);
    renderizar();
    solicitarGuardado();
    toast('Panel eliminado. Sus enlaces siguen disponibles en Accesos directos.', { tipo: 'success' });
  }

  /* ===================== COPIAS ===================== */

  async function abrirCopias() {
    dom.copiasList.innerHTML = '<p class="copias-empty">Cargando copias…</p>';
    abrirModal(dom.copiasModal, { disparador: dom.copiasBtn });

    try {
      const respuesta = await fetch('load_state.php?copias=1&t=' + Date.now(), {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const datos = await respuesta.json();

      if (!datos || !datos.success || !Array.isArray(datos.copias) || !datos.copias.length) {
        dom.copiasList.innerHTML = '<p class="copias-empty">Todavía no hay copias guardadas.</p>';
        return;
      }

      dom.copiasList.replaceChildren();
      datos.copias.forEach((copia) => {
        const item = document.createElement('div');
        item.className = 'copia-item' + (copia.actual ? ' actual' : '');

        const info = document.createElement('div');
        info.className = 'copia-info';

        const fecha = document.createElement('span');
        fecha.className = 'copia-fecha';
        fecha.textContent = formatoFechaCopias(copia.fecha);

        const detalle = document.createElement('span');
        detalle.className = 'copia-detalle';
        const nombres = Array.isArray(copia.nombres) ? copia.nombres.filter(Boolean) : [];
        detalle.textContent = `${copia.paneles} paneles · ${copia.enlaces} enlaces` +
          (nombres.length ? ' — ' + nombres.join(', ') : '');
        if (nombres.length) detalle.title = nombres.join(', ');

        info.appendChild(fecha);
        info.appendChild(detalle);

        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'copia-restaurar';
        boton.textContent = copia.actual ? 'En uso' : 'Restaurar';
        boton.disabled = Boolean(copia.actual);
        boton.addEventListener('click', () => restaurarCopia(copia, boton));

        item.appendChild(info);
        item.appendChild(boton);
        dom.copiasList.appendChild(item);
      });
    } catch (_) {
      dom.copiasList.innerHTML = '<p class="copias-empty">No se pudieron cargar las copias.</p>';
      toast('No se pudo leer el historial de copias.', { tipo: 'error' });
    }
  }

  async function restaurarCopia(copia, boton) {
    const confirmado = await confirmar({
      titulo: 'Restaurar copia',
      mensaje: `El panel volverá al estado del ${formatoFechaCopias(copia.fecha)}. El estado actual también se guarda como copia, así que podrás volver atrás.`,
      etiqueta: 'Restaurar',
      peligro: false
    });
    if (!confirmado) return;

    const textoOriginal = boton.textContent;
    boton.disabled = true;
    boton.textContent = 'Restaurando…';

    try {
      const archivo = String(copia.archivo || '').split('/').pop();
      if (!archivo) throw new Error('La copia no tiene archivo.');

      const respuestaCopia = await fetch(
        'load_state.php?copia=' + encodeURIComponent(archivo) + '&t=' + Date.now(),
        { cache: 'no-store', headers: { Accept: 'application/json' } }
      );
      if (!respuestaCopia.ok) throw new Error(`no se pudo abrir la copia (HTTP ${respuestaCopia.status})`);
      const datos = await respuestaCopia.json();
      if (!datos || !Array.isArray(datos.columns)) throw new Error('la copia no tiene un formato válido');

      const respuesta = await fetch('guardar_cambios.php', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          password: state.password,
          background: typeof datos.background === 'string' ? datos.background : '',
          columns: datos.columns
        })
      });

      let resultado = null;
      try {
        resultado = await respuesta.json();
      } catch (_) {
        resultado = null;
      }
      if (!resultado || !resultado.success) {
        throw new Error(resultado && resultado.error ? resultado.error : `error HTTP ${respuesta.status}`);
      }

      cerrarModal(dom.copiasModal);
      await cargarEstado();
      setEstadoGuardado('saved');
      toast('Copia restaurada correctamente.', { tipo: 'success' });
    } catch (error) {
      boton.disabled = false;
      boton.textContent = textoOriginal;
      toast('No se pudo restaurar la copia: ' + error.message, { tipo: 'error' });
    }
  }

  /* ===================== FILTRO ===================== */

  function aplicarFiltroInmediato() {
    state.filter = normalizar(dom.filterInput.value);
    renderizar();
  }

  function programarFiltro() {
    window.clearTimeout(ui.filterTimer);
    ui.filterTimer = window.setTimeout(aplicarFiltroInmediato, 90);
  }

  /* ===================== RELOJ ===================== */

  function iniciarReloj() {
    const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
    const fecha = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    const actualizar = () => {
      const ahora = new Date();
      dom.clockTime.textContent = hora.format(ahora);
      const texto = fecha.format(ahora);
      dom.clockDate.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
    };

    actualizar();
    window.setInterval(actualizar, 10000);
  }

  /* ===================== BUSCADOR Y VOZ ===================== */

  /* ===================== ATAJOS ===================== */

  function iniciarAtajos() {
    document.addEventListener('keydown', (evento) => {
      if (evento.key === 'Escape' && !ui.modalStack.length) {
        if (document.activeElement === dom.filterInput && dom.filterInput.value) {
          dom.filterInput.value = '';
          aplicarFiltroInmediato();
          dom.filterInput.blur();
          return;
        }
      }

      if (ui.modalStack.length) return;

      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 's' && state.editing) {
        evento.preventDefault();
        solicitarGuardado().then((ok) => {
          if (ok) toast('Cambios guardados.', { tipo: 'success' });
        });
      }
    });
  }

  /* ===================== ARRANQUE ===================== */

  function iniciar() {
    iniciarModales();
    iniciarReloj();
    iniciarAtajos();
    iniciarArrastreGlobal();

    dom.editBtn.addEventListener('click', () => {
      if (state.editing) salirDeEdicion();
      else abrirModalPassword();
    });

    dom.editDoneBtn.addEventListener('click', salirDeEdicion);
    dom.addItemBtn.addEventListener('click', () => abrirFormularioEnlace());
    dom.addPanelBtn.addEventListener('click', () => abrirFormularioPanel());
    dom.copiasBtn.addEventListener('click', abrirCopias);

    dom.passwordForm.addEventListener('submit', validarPassword);
    dom.togglePassword.addEventListener('click', alternarVerPassword);
    dom.formLink.addEventListener('submit', guardarEnlace);
    dom.panelForm.addEventListener('submit', guardarPanel);

    dom.formTitleInput.addEventListener('input', limpiarErrorFormulario);
    dom.formUrlInput.addEventListener('input', limpiarErrorFormulario);

    dom.filterInput.addEventListener('input', programarFiltro);
    dom.filterInput.addEventListener('search', aplicarFiltroInmediato);
    dom.filterClear.addEventListener('click', () => {
      dom.filterInput.value = '';
      aplicarFiltroInmediato();
      dom.filterInput.focus();
    });

    dom.retryLoad.addEventListener('click', cargarEstado);

    cargarEstado();
  }

  function mostrarFalloArranque(error) {
    console.error('[centro-mando] No se pudo iniciar la app:', error);
    if (dom.loadError) dom.loadError.hidden = false;
    const fallback = document.getElementById('app-fallback');
    if (fallback) fallback.textContent = 'No se pudo iniciar el panel. Recarga la página.';
    document.body.classList.add('load-failed');
  }

  function arrancarSeguro() {
    try {
      iniciar();
    } catch (error) {
      mostrarFalloArranque(error);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancarSeguro, { once: true });
  } else {
    arrancarSeguro();
  }
})();
