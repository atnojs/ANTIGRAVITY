import { sistema, listo, esRelieve, cssRelieve, vistaRapida, sanitizeCssText, isValidGoogleFontUrl } from './biblioteca/selector.js?v=64';
import { iniciarTaller, actualizarTaller, estadoVisor, restaurarVisor } from './taller.js?v=65';
import { pintarAurora } from './biblioteca/cielo.js';

const $ = id => document.getElementById(id);
const catalog = await listo;

const baseInfo = {
  original: 'Cada aplicación conserva sus colores, su tipografía y sus controles.',
  aurora: 'Cintas de luz turquesa y violeta detrás de paneles de cristal azul.',
  orbita: 'Metal oscuro, reflejos de hielo y controles con luz cian.',
  bruma: 'Superficies azul niebla con sombras suaves y botones en relieve.',
  nacar: 'Cristal gris perla, tarjetas tornasoladas y acentos violetas.',
};

let activeCatalog = catalog;
let preview = 'original';
let draftPreview = null; // { id, nombre, detalle, descripcion, esquema, css, googleFontUrl }
let simCssSeq = Date.now();

function art(id) {
  const box = document.createElement('div');
  box.className = 'art ' + id;
  box.setAttribute('aria-hidden', 'true');
  if (id === 'aurora') pintarAurora(box);
  return box;
}

function renderGallery(temas, mostrarFn) {
  const galeria = $('galeria');
  galeria.replaceChildren();
  let anterior = null;
  for (const t of temas) {
    if(t.automatico)continue;
    const card = document.createElement('div');
    card.className = 'tema-card';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tema';
    btn.dataset.id = t.id;
    if (t.custom) btn.dataset.custom = 'true';
    const name = document.createElement('b');
    const sub = document.createElement('span');
    name.textContent = t.nombre;
    sub.textContent = t.detalle;
    const thumb = art(t.extras?.baseVisual || t.id);
    if (t.extras?.baseVisual && t.extras.volumen) {
      const glazed = t.extras.volumen === 2;
      thumb.style.boxShadow = glazed
        ? 'inset 0 4px 5px white, inset 0 -7px 8px #13223870'
        : 'inset 3px 3px 6px #ffffff90, inset -4px -4px 7px #13223860';
      const badge = document.createElement('small');
      badge.textContent = glazed ? 'Porcelana' : '3D';
      badge.style.cssText = 'position:absolute;bottom:7px;right:7px;z-index:1;background:#152338;color:white;padding:2px 8px;border-radius:12px;font:600 12px/1.5 system-ui';
      thumb.append(badge);
    }
    btn.append(thumb, name, sub);
    btn.onpointerenter = e => {
      if (e.pointerType === 'mouse') {
        anterior ??= preview;
        mostrarFn(t.id);
      }
    };
    btn.onclick = ev => {
      anterior = null;
      draftPreview = null;
      mostrarFn(t.id);
      if(ev.isTrusted)window.dispatchEvent(new CustomEvent('ce-seleccion-3d',{detail:t}));
    };
    card.append(btn);

    if (t.custom) {
      const foot = document.createElement('div');
      foot.className = 'tema-card-foot';
      const tag = document.createElement('span');
      tag.className = 'tema-tag';
      tag.textContent = 'Clonado';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'tema-del-btn btn-peligro-sm';
      delBtn.dataset.delId = t.id;
      delBtn.setAttribute('aria-label', `Eliminar estilo ${t.nombre}`);
      delBtn.textContent = 'Eliminar';
      delBtn.onclick = () => {
        window.dispatchEvent(new CustomEvent('ag-eliminar-tema-custom', { detail: { id: t.id } }));
      };
      const rename = document.createElement('button');
      rename.type = 'button';
      rename.className = 'btn-secundario ce-rename';
      rename.textContent = 'Renombrar';
      rename.setAttribute('aria-label', 'Renombrar estilo ' + t.nombre);
      rename.onclick = () => window.dispatchEvent(new CustomEvent('ce-renombrar', {detail:t}));
      foot.append(tag, rename, delBtn);
      card.append(foot);
    }

    galeria.append(card);
  }
  galeria.onpointerleave = () => {
    if (anterior) {
      mostrarFn(anterior);
      anterior = null;
    }
  };
  window.dispatchEvent(new CustomEvent('ag-catalogo-actualizado'));
}

function renderApps(apps, temas, probarFn) {
  const destino = $('destino');
  const prevDestino = destino.value || 'global';
  destino.replaceChildren(new Option('Todas las aplicaciones', 'global'));
  $('lista').replaceChildren();

  for (const app of apps) {
    const carpeta = app.ruta.replace(/^[/]apps[/]|[/]$/g, '');
    const esApp = app.ruta.startsWith('/apps/');
    destino.add(new Option(esApp ? carpeta + ' · ' + app.nombre : app.nombre, app.id));

    const row = document.createElement('article');
    row.className = 'ag-panel';
    row.dataset.app = app.id;
    const head = document.createElement('div');
    head.className = 'fila';
    const title = document.createElement('strong');
    title.textContent = esApp ? carpeta : app.nombre;
    if (esApp) {
      const sub = document.createElement('small');
      sub.textContent = app.nombre;
      title.append(sub);
    }
    const link = document.createElement('a');
    link.href = app.ruta;
    link.textContent = 'Abrir ↗';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', 'Abrir ' + app.nombre + ' en otra pestaña');

    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Estilo de ' + app.nombre);
    select.onchange = () => sistema.elegir(app.id, select.value);

    const probarApp = id => probarFn(app, row, select, id);
    vistaRapida(select, id => probarApp(
      id === 'auto'
        ? sistema.config(app.id).global
        : id
    ));

    const view = document.createElement('button');
    view.type = 'button';
    view.textContent = 'Ver simulación';
    view.className = 'ver';
    view.setAttribute('aria-label', 'Ver simulación de ' + app.nombre);
    view.onclick = () => {
      destino.value = app.id;
      window.dispatchEvent(new CustomEvent('ag-centro-refresh'));
      document.querySelector('.intro').scrollIntoView();
      destino.focus({ preventScroll: true });
    };

    head.append(title, select, link, view);
    const checks = document.createElement('div');
    checks.className = 'checks';
    let grupoAnterior=null;
    for (const t of temas.slice(app.ruta.startsWith('/webs/') ? 1 : 0)) {
      if(t.automatico&&app.ruta.startsWith('/webs/'))continue;
      if(esRelieve(t)!==grupoAnterior){
        grupoAnterior=esRelieve(t);
        const titulo=document.createElement('b');
        titulo.textContent=grupoAnterior?'Estilos 3D':'Estilos';
        titulo.style.cssText='grid-column:1/-1;font-size:13px;margin:9px 0 4px';
        checks.append(titulo);
      }
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.value = t.id;
      input.setAttribute('aria-label', 'Ofrecer ' + t.nombre + ' en ' + app.nombre);
      input.onchange = () => sistema.permitir(app.id, t.id, input.checked);
      label.onpointerenter = e => { if (e.pointerType === 'mouse') probarApp(t.id); };
      checks.onpointerleave = () => { if (marco.parentElement.classList.contains('flotante')) probarApp(null); };
      label.append(input,t.nombre.replace(' · 3D con mis colores',' · 3D').replace(' · Porcelana 3D',' · Porcelana'));
      label.title=t.nombre;
      checks.append(label);
    }
    row.append(head, checks);
    $('lista').append(row);
  }

  if ([...destino.options].some(o => o.value === prevDestino)) {
    destino.value = prevDestino;
  }
}

function iniciar(initialCatalog) {
  activeCatalog = initialCatalog;
  const destino = $('destino');

  function probar(app, row, select, id) {
    const visor = marco.parentElement;
    if (!id) {
      visor.classList.remove('flotante', 'derecha');
      delete visor.dataset.titulo;
      mostrar(preview);
      return;
    }
    const tObj = activeCatalog.temas.find(t => t.id === id);
    if (!tObj) return;
    visor.classList.add('flotante');
    visor.classList.toggle('derecha', row.getBoundingClientRect().left < innerWidth / 2);
    visor.dataset.titulo = (row.querySelector('strong')?.firstChild?.textContent || app.nombre) + ' · ' + tObj.nombre;
    simular(app.id, id);
  }

  function mostrar(id) {
    preview = id;
    if ($('tema-actual')) {
      const current = $('tema-actual');
      current.querySelector('[data-draft]')?.remove();
      if(draftPreview?.id===id){
        const draft=new Option(draftPreview.nombre+' (borrador)','__draft');
        draft.dataset.draft='1';current.add(draft);current.value='__draft';
      }else current.value=id;
    }
    const target = destino.value;
    const isDraft = draftPreview && draftPreview.id === id;
    const themeObj = isDraft ? draftPreview : activeCatalog.temas.find(t => t.id === id);
    const temas = activeCatalog.temas;
    const { options, choice, current } = sistema.config(target);
    const active = !isDraft && choice === id;
    const available = !isDraft && options.some(t => t.id === id);

    for (const b of $('galeria').querySelectorAll('button.tema')) {
      b.setAttribute('aria-pressed', String(!isDraft && b.dataset.id === id));
    }

    const nombre = k => (isDraft && k === draftPreview.id ? draftPreview.nombre : temas.find(t => t.id === k)?.nombre || k);
    $('nombre').textContent = nombre(id) + (isDraft ? ' (Borrador)' : '');
    simular(target, id, isDraft ? draftPreview : null);
    $('detalle').textContent = isDraft
      ? (draftPreview.descripcion || draftPreview.detalle || 'Vista previa del estilo extraído.')
      : (baseInfo[id] || themeObj?.descripcion || themeObj?.detalle || '');

    if (isDraft) {
      $('aplicar').disabled = true;
      $('aplicar').textContent = 'Guarda en el clonador para aplicar';
      $('estado').textContent = 'Previsualización en vivo de borrador sin guardar.';
    } else {
      $('aplicar').disabled = active || !available;
      $('aplicar').textContent = !available ? 'No disponible' : active ? 'Estilo aplicado' : 'Aplicar ' + nombre(id);
      $('estado').textContent = (!available
        ? 'Actívalo en Aplicaciones. '
        : target === 'global'
          ? 'Las preferencias individuales tienen prioridad. '
          : 'En uso · ' + nombre(current) + (choice === 'auto' && current === sistema.config(target).global ? ' (global)' : ''))
        + (sistema.temporal ? ' Solo en memoria.' : '');
    }

    const customActions = $('tema-custom-actions');
    const isCustomSaved = Boolean(themeObj && themeObj.custom && !isDraft);
    customActions.hidden = !isCustomSaved;
    if (isCustomSaved) {
      customActions.dataset.themeId = id;
    } else {
      delete customActions.dataset.themeId;
    }
  }

  function actualizar() {
    const temas = activeCatalog.temas;
    activeCatalog.apps.forEach((a, i) => {
      const row = $('lista').children[i];
      if (!row) return;
      const select = row.querySelector('select');
      const { options, choice, global, current } = sistema.config(a.id);
      const effective = options.find(t => t.id === global) || temas[0];
      select.replaceChildren(new Option('Global · ' + effective.nombre, 'auto'), ...options.map(t => new Option(t.nombre, t.id)));
      if (effective.id === 'original' || (a.id === 'flow' && (options.length === 1 || !options.some(t => t.id === global)))) {
        select.options[0].remove();
        select.value = current;
      } else {
        select.value = choice;
      }
      for (const check of row.querySelectorAll('.checks input')) {
        check.checked = options.some(t => t.id === check.value);
      }
    });
    actualizarTaller(activeCatalog);
    if (draftPreview) {
      mostrar(draftPreview.id);
    } else {
      mostrar(sistema.config(destino.value).current);
    }
  }

  function reconstruir(nextCatalog) {
    activeCatalog = nextCatalog;
    renderGallery(activeCatalog.temas, mostrar);
    renderApps(activeCatalog.apps, activeCatalog.temas, probar);
    actualizar();
  }

  iniciarTaller(() => activeCatalog, () => preview);
  window.addEventListener('ce-repintar',()=>mostrar(preview));
  $('tema-actual').onchange=()=>{
    if($('tema-actual').value!=='__draft'){
      draftPreview=null;
      mostrar($('tema-actual').value);
      const elegido=activeCatalog.temas.find(t=>t.id===preview);
      if(elegido)window.dispatchEvent(new CustomEvent('ce-seleccion-3d',{detail:elegido}));
    }
  };
  renderGallery(activeCatalog.temas, mostrar);
  renderApps(activeCatalog.apps, activeCatalog.temas, probar);

  if(activeCatalog.apps.some(a=>a.id==='flow'))destino.value='flow';
  destino.onchange = () => {
    draftPreview = null;
    actualizar();
  };
  $('aplicar').onclick = () => sistema.elegir(destino.value, preview);
  $('btn-editar-tema-custom').onclick = () => {
    const id = $('tema-custom-actions').dataset.themeId;
    const tObj = activeCatalog.temas.find(t => t.id === id);
    if (tObj) {
      window.dispatchEvent(new CustomEvent('ag-cargar-tema-extractor', { detail: { theme: tObj } }));
      $('clonador-estilos').scrollIntoView({ behavior: 'smooth' });
    }
  };
  $('btn-borrar-tema-custom').onclick = () => {
    const id = $('tema-custom-actions').dataset.themeId;
    if (id) {
      window.dispatchEvent(new CustomEvent('ag-eliminar-tema-custom', { detail: { id } }));
    }
  };

  window.addEventListener('ag-estilo', actualizar);
  window.addEventListener('ag-centro-refresh', actualizar);
  window.addEventListener('ag-temas-actualizados', ev => {
    if (ev.detail?.catalog) {
      draftPreview = null;
      simCssSeq=Date.now();
      reconstruir(ev.detail.catalog);
    }
  });

  window.__ceSimularBorrador = (themeObj, cssText, desplazar=true) => {
    const mismo=destino.value==='flow' && draftPreview?.id===themeObj.id && preview===themeObj.id
      && draftPreview.nombre===themeObj.nombre && !$('muestra').parentElement.classList.contains('flotante');
    if (activeCatalog.apps.some(a => a.id === 'flow')) destino.value = 'flow';
    draftPreview = {
      id: themeObj.id || 'borrador',
      nombre: themeObj.nombre || 'Borrador',
      detalle: themeObj.detalle || 'Vista previa',
      descripcion: themeObj.descripcion || '',
      esquema: themeObj.esquema === 'dark' ? 'dark' : 'light',
      baseVisual:themeObj.extras?.baseVisual,
      css: cssText,
      googleFontUrl: themeObj?.extras?.googleFontUrl || themeObj?.googleFontUrl || '',
    };
    if(mismo){
      for(const frame of [$('muestra'),$('mt-flow')]) refrescarBorrador(frame);
      requestAnimationFrame(actualizarComposicionFlow);
      $('detalle').textContent=draftPreview.descripcion||draftPreview.detalle||'Vista previa del estilo extraído.';
    }else mostrar(draftPreview.id);
    if(desplazar)document.querySelector('.estudio').scrollIntoView({ behavior: 'smooth' });
  };

  actualizar();
}

// El visor solo utiliza las plantillas locales conocidas, sin ejecutar sus scripts.
const marco = $('muestra');
let peticion = 0;
const plantillas = new Map();

function ajustar() {
  const { clientWidth: w, clientHeight: h } = marco.parentElement;
  const device = Number($('dispositivo')?.value);
  const width = device || Math.max(w, w < 480 ? 530 : marco.dataset.plantilla === 'flow' ? 1440 : 1080);
  const escala = Math.min(1, w / width);
  marco.style.width = width + 'px';
  marco.style.left = (w-width*escala)/2+'px';
  marco.style.height = h / escala + 'px';
  marco.style.transform = 'scale(' + escala + ')';
  const otro=$('antes');
  if(otro)otro.style.cssText=marco.style.cssText;
}
window.addEventListener('ce-ajustar',ajustar);
new ResizeObserver(ajustar).observe(marco.parentElement);

// Ambas vistas de Flow comparten la plantilla y la última versión del borrador.
function refrescarBorrador(frame){
  const doc=frame?.contentDocument;
  const css=doc?.getElementById('ag-tema-borrador-css');
  if(!css||!draftPreview||(doc.documentElement.dataset.agRelieve||doc.documentElement.dataset.agTema)!==draftPreview.id)return;
  css.textContent=sanitizeCssText(draftPreview.css);
  doc.documentElement.dataset.agEsquema=draftPreview.esquema;
  let link=doc.getElementById('ag-tema-font');
  const url=draftPreview.googleFontUrl;
  if(isValidGoogleFontUrl(url)){
    if(!link){
      link=doc.createElement('link');link.id='ag-tema-font';link.rel='stylesheet';doc.head.append(link);
    }
    if(link.href!==url)link.href=url;
  }else link?.remove();
}
// En las simulaciones de Flow, medir la plantilla original al ancho real del iframe.
// No se toca la aplicación ni se sustituyen los campos o sus valores.
// La composición viene de la referencia. Solo se trasladan capas visuales,
// sin copiar campos, contenido de usuario ni estilos de distribución.
function componerFlow(frame){
  const antes=$('antes'), principal=$('muestra');
  if(!$('comparar')?.checked || principal.dataset.plantilla!=='flow' ||
    principal.parentElement.classList.contains('flotante'))return;
  const ref=antes.contentDocument, destino=frame?.contentDocument;
  if(!ref?.querySelector('.orb-ring') || !destino?.querySelector('.orb-ring') ||
    ref.readyState!=='complete'||destino.readyState!=='complete')return;
  const estilo=el=>el.ownerDocument.defaultView.getComputedStyle(el);
  const origen=ref.documentElement, raiz=destino.documentElement;
  const identidad=el=>el.dataset.agRelieve||el.dataset.agTema||'original';
  if(identidad(origen)===identidad(raiz))return;
  const anterior=destino.getElementById('ce-composicion');
  anterior?.remove();
  const hoja=destino.createElement('style');
  hoja.id='ce-composicion';
  const reglas=[];
  const poner=(selector,css)=>reglas.push(selector+'{'+css+'}');
  const copiar=(cs,props)=>props.map(k=>k+':'+cs.getPropertyValue(k)+'!important;').join('');
  const base=estilo(destino.querySelector('.panel-canvas'));
  const referenciaClara=origen.dataset.agEsquema==='light';
  const claro=raiz.dataset.agEsquema==='light';
  const acento=estilo(raiz).getPropertyValue('--ag-accent').trim()||'#45ccdb';
  const tonos=(base.backgroundImage+' '+base.backgroundColor).match(/rgb[a]?\([^)]+\)/g)||[];
  const color=tonos.find(c=>!c.endsWith(', 0)'))|| (claro?'#e4edf3':'#101b25');
  // Conservar la posición y el alfa de cada parada, incluidos los reflejos.
  const matizar=(valor,fondo=false)=>valor.replace(/rgba?\(([^)]+)\)/g,(original,lista)=>{
    const [r,g,b,a=1]=lista.split(',').map(Number);
    if(!a)return original;
    const nivel=(Math.min(r,g,b)+Math.max(r,g,b))/510;
    const luz=referenciaClara?1-nivel:nivel;
    const intensidad=Math.min(.65,luz*1.65);
    const mezcla=fondo?'color-mix(in srgb,'+color+' '+(100-65*intensidad)+'%,'+acento+')':color;
    const tono='color-mix(in srgb,'+mezcla+' '+(100-Math.min(32,62*luz))+'%,'+(claro?'black':'white')+')';
    return 'rgb(from '+tono+' r g b / '+a+')';
  });
  const pintar=(selector,cs,fondo)=>{
    const imagen=cs.backgroundImage;
    const fondoPlano=cs.backgroundColor;
    const fondoCss='background-color:'+matizar(fondoPlano,fondo)+'!important;'+
      'background-image:'+matizar(imagen,fondo)+'!important;';
    poner(selector,fondoCss+copiar(cs,['background-size','background-repeat','background-position','background-blend-mode','backdrop-filter']));
  };
  // El aro conserva el dibujo y sus luces metálicas con el acento nuevo.
  if(origen.dataset.estilo==='orbita'){
    for(const node of ref.querySelectorAll('#orbita-bg stop, .brand-ring stop')){
      const id=node.parentElement.id;
      if(!id)continue;
      const i=Array.from(node.parentElement.children).indexOf(node)+1;
      const colorBase=estilo(node).stopColor;
      const rgb=colorBase.match(/[\d.]+/g)?.slice(0,3).map(Number);
      if(!rgb)continue;
      const luz=(Math.min(...rgb)+Math.max(...rgb))/5.1;
      poner('#'+CSS.escape(id)+' stop:nth-child('+i+')','stop-color:hsl(from '+acento+' h s '+luz+'%)!important');
    }
  }
  const props=['display','position','inset','width','height','opacity','transform','transform-origin','filter',
    'border-radius','overflow','z-index','mix-blend-mode','mask-image','isolation','pointer-events'];
  const capa=['#orbita-bg','#aurora-bg','.smoke-stage','.grain','.ambient-grid','.veil','.vignette'];
  for(const selector of capa){
    const src=ref.querySelector(selector), dst=destino.querySelector(selector);
    if(!src||!dst)continue;
    dst.hidden=src.hidden;
    const cs=estilo(src);
    if(cs.display==='none'||src.hidden){poner(selector,'display:none!important');continue;}
    if(selector==='#aurora-bg'){
      const sky=dst.querySelector('.aurora');
      if(sky&&!sky.querySelector('canvas'))pintarAurora(sky);
    }
    const hijos=[dst,...dst.querySelectorAll('*')];
    [src,...src.querySelectorAll('*')].forEach((el,i)=>{
      const nodo=hijos[i];
      if(!nodo || el.localName!==nodo.localName || el.closest('svg')&&el.localName!=='svg')return;
      const clave=selector.slice(1)+'-'+i;
      nodo.dataset.ceCapa=clave;
      const sel='[data-ce-capa="'+clave+'"]', estiloBase=estilo(el);
      poner(sel,copiar(estiloBase,props));
      pintar(sel,estiloBase,true);
    });
  }
  // Las capas fijas usan el tamaño del visor de destino, también en el clonador.
  poner('#aurora-bg .aurora canvas','inset:-5%!important;width:110%!important;height:110%!important');
  for(const sel of ['#aurora-bg .aurora','#aurora-bg .stars','#orbita-bg']){
    poner(sel,'inset:0!important;width:auto!important;height:auto!important');
  }
  for(const sel of ['.brand-mark>svg','.brand-ring']){
    const el=ref.querySelector(sel);
    if(el)poner(sel,copiar(estilo(el),['display','width','height','position','inset','opacity']));
  }
  for(const sel of ['body','.topbar','.panel-create','.panel-canvas','.empty']){
    const el=ref.querySelector(sel);
    if(!el)continue;
    const cs=estilo(el);
    if(sel==='body'){
      poner(sel,copiar(cs,['isolation','position']));
      for(const pseudo of ['::before','::after']){
        const ps=ref.defaultView.getComputedStyle(el,pseudo);
        if(ps.content==='none'||ps.display==='none')poner(sel+pseudo,'display:none!important');
        else{
          poner(sel+pseudo,'content:""!important;'+copiar(ps,props));
          pintar(sel+pseudo,ps,true);
        }
      }
    }
    pintar(sel,cs,sel==='body');
  }
  hoja.textContent='@layer composicionFlow{'+reglas.join('\n')+'}';
  destino.head.prepend(hoja);
}
function actualizarComposicionFlow(){
  componerFlow($('muestra'));
  componerFlow($('mt-flow'));
}
function fijarPlantillaFlow(frame){
  const doc=frame.contentDocument, raiz=doc?.documentElement;
  if(!raiz?.dataset.agTema || !doc.getElementById('estiloActual'))return;
  const ventana=doc.defaultView;
  const hoja=doc.createElement('style');
  doc.head.prepend(hoja);
  const nodos=[...doc.querySelectorAll('html,body,.skip-link,.page, .page *')].filter(el=>el instanceof ventana.HTMLElement);
  const campos=['position','box-sizing','display','width','height','min-width','min-height','max-width','max-height',
    'padding','margin','border-width','font-size','line-height','letter-spacing','text-transform',
    'flex','gap','align-items','align-self','justify-content',
    'transform','white-space','vertical-align'];
  function medir(){
    if(frame.contentDocument!==doc)return;
    hoja.disabled=true;
    const attrs=['data-estilo','data-ag-tema','data-ag-relieve','data-ag-esquema'];
    const valores=attrs.map(k=>raiz.getAttribute(k));
    const aurora=doc.getElementById('aurora-theme'), media=aurora.media;
    const etiquetas=[doc.getElementById('estiloActual'),doc.getElementById('estiloActualRotulo')];
    const nombres=etiquetas.map(n=>n.textContent);
    const reglas=[], cajas=new Map();
    try{
      attrs.forEach(k=>raiz.removeAttribute(k));
      raiz.dataset.estilo='original';
      aurora.media='not all';
      etiquetas[0].textContent='Original';
      etiquetas[1].textContent='Original / 01';
      nodos.forEach((el,i)=>{
        const cs=ventana.getComputedStyle(el);
        if(!el.getClientRects().length && !el.matches('.estilo-dot,.estilo-trigger-kicker'))return;
        cajas.set(el,el.getBoundingClientRect());
        const tipografia=cs.display==='inline'||el.matches(':has(> i),.skip-link,legend,legend *, .legend-hint,#countHint')?['font-family','font-weight','font-style']:[];
        const css=campos.concat(tipografia).map(k=>{
          const caja=cajas.get(el);
          const dimension=k==='width'||k==='height';
          const v=dimension && cs.boxSizing==='border-box' && cs.transform==='none' && caja[k]
            ? caja[k]+'px' : cs.getPropertyValue(k);
          return v?k+':'+v+'!important;':'';
        }).join('');
        reglas.push('[data-ce-caja="'+i+'"]{'+css+'}');
      });
    }finally{
      nodos.forEach((el,i)=>el.dataset.ceCaja=i);
      attrs.forEach((k,i)=>valores[i]==null?raiz.removeAttribute(k):raiz.setAttribute(k,valores[i]));
      aurora.media=media;
      etiquetas.forEach((n,i)=>n.textContent=nombres[i]);
      hoja.textContent='@layer plantillaFlow{'+reglas.join('\n')+'}'+'#estiloActual,#estiloActualRotulo{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
      hoja.disabled=false;
    }
    // Ajustar el redondeo de líneas y baselines una sola vez por contenedor.
    const ajustes=[], desplazamientos=new Map();
    for(const [el,rect] of cajas){
      const nuevo=el.getBoundingClientRect();
      const dx=rect.x-nuevo.x,dy=rect.y-nuevo.y;
      const padre=desplazamientos.get(el.parentElement)||[0,0];
      desplazamientos.set(el,[dx,dy]);
      const x=dx-padre[0],y=dy-padre[1];
      if(!x&&!y)continue;
      const ajuste=ventana.getComputedStyle(el).display==='inline'
        ? 'position:relative!important;left:'+x+'px!important;top:'+y+'px!important'
        : 'translate:'+x+'px '+y+'px!important';
      ajustes.push('[data-ce-caja="'+el.dataset.ceCaja+'"]{'+ajuste+'}');
    }
    if(ajustes.length)hoja.textContent+='@layer plantillaFlow{'+ajustes.join('')+'}';
  }
  medir();
  ventana.addEventListener('resize',()=>{medir();requestAnimationFrame(actualizarComposicionFlow);});
  doc.fonts.ready.then(medir);
}
export function enlazarFlow(){
  const lado=$('mt-flow'), superior=$('muestra');
  lado.onload=()=>{
    refrescarBorrador(lado);
    fijarPlantillaFlow(lado);
    requestAnimationFrame(actualizarComposicionFlow);
    if(lado.contentDocument?.documentElement.dataset.agTema==='aurora'){
      const canvas=lado.contentDocument.querySelector('#aurora-bg .aurora');
      if(canvas)pintarAurora(canvas);
    }
  };
  if(superior.dataset.plantilla==='flow'&&superior.srcdoc)lado.srcdoc=superior.srcdoc;
}
async function simular(target, id, draft = null, marco = $('muestra')) {
  const principal = marco.id === 'muestra';
  const serie = principal ? ++peticion : peticion;
  if (principal && $('comparar')?.checked && !marco.parentElement.classList.contains('flotante')) {
    simular(target, $('tema-base').value, null, $('antes'));
  }
  const variante=draft||activeCatalog.temas.find(t=>t.id===id);
  const baseVisual=draft?.baseVisual||variante?.extras?.baseVisual;
  const idVariante=id;
  if(baseVisual)id=baseVisual;
  const centro = target === 'centro', flow = target === 'flow';
  marco.dataset.plantilla = target;
  ajustar();
  const app = activeCatalog.apps.find(a => a.id === (target === 'global' ? 'piloto' : target))
    || activeCatalog.apps.find(a => a.id === 'comandos')
    || activeCatalog.apps[0];
  const ruta = target === 'folio' ? app.ruta + 'folio.html' : app.ruta;
  $('rotulo').textContent = 'SIMULACIÓN · ' + app.nombre.toLocaleUpperCase('es');

  let doc;
  if (centro) {
    doc = document.cloneNode(true);
    doc.querySelectorAll('select').forEach((el, i) => {
      const idx = document.querySelectorAll('select')[i]?.selectedIndex ?? -1;
      el.querySelectorAll('option').forEach((o, j) => o.toggleAttribute('selected', idx === j));
    });
    doc.querySelectorAll('input').forEach((el, i) => {
      el.toggleAttribute('checked', Boolean(document.querySelectorAll('input')[i]?.checked));
    });
    doc.querySelectorAll('.ag-lista-rapida,iframe,.estudio .vista,.ag-cielo,script,#clonador-estilos,#ce-loading-overlay,#ce-auth-modal,#ce-lightbox,#ag-temas-dinamicos-css,#ag-tema-font,#ag-tema-borrador-css').forEach(el => el.remove());
    doc.querySelector('.estudio').style.display = 'block';
    doc.querySelector('#galeria').style.gridTemplateColumns = 'repeat(5,1fr)';
    doc.querySelectorAll('canvas').forEach((el, i) => {
      const srcCanvas = document.querySelectorAll('#galeria canvas')[i];
      if (srcCanvas) {
        el.replaceWith(Object.assign(new Image(), { src: srcCanvas.toDataURL(), style: 'position:absolute;width:100%;height:100%' }));
      }
    });
  } else {
    try {
      const plantilla = plantillas.get(ruta) ?? fetch(ruta).then(r => { if (!r.ok) throw Error(); return r.text(); });
      plantillas.set(ruta, plantilla);
      const html = await plantilla;
      if (serie !== peticion) return;
      doc = new DOMParser().parseFromString(html, 'text/html');
      for (const node of doc.querySelectorAll('*')) {
        for (const attr of node.getAttributeNames()) if (attr.startsWith('on')) node.removeAttribute(attr);
      }
      doc.querySelectorAll('base').forEach(el => el.remove());

      if (['ajustes','decorar','ilusion','banco','aura-edit','ficha','publicidad','disena','image-studio'].includes(target)) {
        const mock = doc.getElementById('root');
        const [titulo, acciones] = {
          banco: ['Banco de Imágenes AI Pro', ['Gastronomía', 'Salud y bienestar', 'Tecnología', 'Comercio']],
          'aura-edit': ['Aura Edit', ['Subir imagen', 'Estilos', 'Editar', 'Galería']],
          ficha: ['Ficha de Producto', ['Nombre del producto', 'Precio', 'Descripción', 'Subir imagen']],
          publicidad: ['Publicidad de Producto', ['Subir producto', 'Descripción', 'Formato', 'Campañas']],
          disena: ['Diseña como un Pro', ['Crear', 'Editar', 'Modelo IA', 'Historial']],
          'image-studio': ['Image Studio Pro', ['Crear', 'Editar', 'Estilo', 'Historial']],
          ajustes: ['Editor de Imágenes', ['Subir imagen', 'Eliminar objeto', 'Cambiar fondo', 'Ajuste automático']],
          decorar: ['Decorador de espacios', ['Salón', 'Cocina', 'Baño', 'Patio']],
          ilusion: ['Illusion Diffusion', ['Subir silueta', 'Subir contenido', 'Vista previa', 'Ajustes']],
        }[target];
        mock.innerHTML = '<main style="padding:5%;text-align:center"><h1 class="app-title"></h1><div class="room-selector-container" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:32px auto;padding:16px;max-width:760px"></div></main>';
        mock.querySelector('h1').textContent = titulo;
        for (const accion of acciones) {
          const boton = doc.createElement('button');
          boton.className = ['banco', 'aura-edit', 'ficha', 'publicidad', 'disena', 'image-studio'].includes(target) ? 'glass-panel' : 'room-button';
          boton.style.cssText = 'padding:38px 8px;min-width:0;border-radius:16px;font:600 16px system-ui;overflow-wrap:anywhere';
          boton.textContent = accion;
          mock.querySelector('.room-selector-container').append(boton);
        }
      }
      if (['lumina', 'viaje'].includes(target)) {
        const mock = doc.getElementById('root');
        mock.innerHTML = '<main style="padding:10% 5%;max-width:760px;margin:auto;text-align:center"><h1></h1><p style="margin:22px auto"></p><button class="glass-panel" style="padding:16px 32px;border-radius:20px"></button></main>';
        const viaje = target === 'viaje';
        mock.querySelector('h1').textContent = viaje ? 'Chronos Booth' : 'LuminaDownloader';
        mock.querySelector('p').textContent = viaje ? 'Viaje en el Tiempo' : 'Introduce un enlace de vídeo';
        mock.querySelector('button').textContent = viaje ? 'Iniciar sesión con Google' : 'Analizar';
      }
      if (['galeria-codigos', 'galeria-prompts'].includes(target)) {
        const codigos = target === 'galeria-codigos';
        const mock = doc.createElement('main');
        mock.id = 'compact-app';
        mock.innerHTML = '<header class="compact-header"><h1 class="compact-title">Galería de prompts</h1></header><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:16px;padding:24px"></section>';
        for (const [titulo, tono] of [['Producto', 205], ['Paisaje', 160], ['Ilustración', 260]]) {
          const tarjeta = doc.createElement('article');
          tarjeta.className = codigos ? 'prompt-card' : 'tile-card';
          tarjeta.innerHTML = '<div style="height:130px;border-radius:12px"></div><h3 style="padding:12px;text-align:center"></h3>';
          tarjeta.firstElementChild.style.background = 'linear-gradient(145deg,hsl(' + tono + ' 70% 80%),hsl(' + tono + ' 55% 30%))';
          tarjeta.querySelector('h3').textContent = titulo;
          mock.querySelector('section').append(tarjeta);
        }
        if (codigos) doc.body.append(mock);
        else doc.getElementById('tiles-grid').replaceWith(mock);
      }
      if (['mando', 'mando-hoola'].includes(target)) {
        for (const node of doc.querySelectorAll('.reveal')) {
          node.style.opacity = '1';
          node.style.transform = 'none';
          node.style.filter = 'none';
        }
        const grid = doc.querySelector('.spaces-grid');
        for (const nombre of ['Trabajo', 'Lectura', 'Diseño']) {
          const tarjeta = doc.createElement('article');
          tarjeta.className = 'space__card';
          tarjeta.style.padding = '28px';
          tarjeta.textContent = nombre;
          grid.append(tarjeta);
        }
      }
      if (target === 'galletas') {
        const grid = doc.getElementById('cookies-grid');
        for (const [titulo, color] of [['Felinos veloces', '#e49235'], ['Vida marina', '#1aafd3'], ['Bosques del mundo', '#4abd8c']]) {
          const tarjeta = doc.createElement('article');
          tarjeta.className = 'cookie-card';
          tarjeta.innerHTML = '<div class="cookie-preview" style="display:flex;align-items:end;gap:6%;padding:10%;background:#102336"></div><div class="cookie-info"><h3 class="cookie-title"></h3><p class="cookie-desc">Infografía de ejemplo</p></div>';
          tarjeta.querySelector('h3').textContent = titulo;
          for (const alto of [45, 80, 54, 93, 66]) {
            const barra = doc.createElement('span');
            barra.style.cssText = 'flex:1;border-radius:4px;height:' + alto + '%;background:' + color;
            tarjeta.firstElementChild.append(barra);
          }
          grid.append(tarjeta);
        }
      }
      if (target === 'imagenes-ia') {
        const mock = doc.getElementById('root');
        mock.innerHTML = '<main style="padding:5%;text-align:center"><h1 class="splash-title">Edita como un Pro</h1><p class="app-subtitle">Estilos Visuales de Imágenes</p><div class="grid" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:20px;margin-top:40px"></div></main>';
        for (const titulo of ['Ajustar Imágenes', 'Combinar Imágenes', 'Illusion Diffusion', 'Decorar Habitación', 'Color', 'Dibujo Líneas']) {
          const tarjeta = doc.createElement('button');
          tarjeta.className = 'glass glass-hover';
          tarjeta.style.cssText = 'padding:48px 12px;font-size:18px;border-radius:20px';
          tarjeta.textContent = titulo;
          mock.querySelector('.grid').append(tarjeta);
        }
      }
      if (target === 'pliego' || target === 'pasatiempos') {
        const mock = doc.getElementById('root');
        mock.innerHTML = '<div class="app-shell"><header class="topbar"><div class="topbar-inner"><b>Pliego</b><span>Inicio · Juegos · Mi biblioteca</span></div></header><main class="main-wrap"><div class="home-header"><h1 class="home-title">Pasatiempos listos para jugar o imprimir</h1></div><div class="games-grid"></div></main></div>';
        mock.querySelector('.topbar-inner b').textContent = app.nombre;
        for (const [name, details] of [['Sudoku', 'Niveles fácil, intermedio y experto'], ['Sopa de letras', 'Palabras propias'], ['Unir puntos', 'Editor de dibujos'], ['Tablero matemático', ''], ['Jeroglíficos', ''], ['Laberinto', '']]) {
          const card = doc.createElement('article');
          card.className = 'game-card';
          card.innerHTML = '<h2 class="game-card-title"></h2><p class="game-card-desc"></p><span class="btn btn--primary"></span>';
          card.firstChild.textContent = name;
          card.children[1].textContent = details;
          card.lastChild.textContent = 'Abrir ' + name;
          mock.querySelector('.games-grid').append(card);
        }
      }
      if (['trickvault', 'video-vault'].includes(target)) {
        const mock = doc.getElementById('root');
        mock.innerHTML = '<div class="app-container home-mode"><div class="app-title"></div><div class="category-grid"></div></div>';
        mock.querySelector('.app-title').textContent = app.nombre;
        for (const titulo of ['Favoritos', 'Naturaleza', 'Retratos', 'Viajes']) {
          const tarjeta = doc.createElement('div');
          tarjeta.className = 'category-card';
          tarjeta.textContent = titulo;
          mock.querySelector('.category-grid').append(tarjeta);
        }
      }
      if (target === 'nueva-pestana') {
        doc.getElementById('tiles-grid').innerHTML = '<div class="panel"><div class="panel-header">Herramientas</div></div><div class="tile-card">Biblioteca</div>';
      }
      if (target === 'editor-local') {
        doc.getElementById('root').innerHTML = '<div class="fixed" style="min-height:100vh;display:grid;place-items:center"><div class="glass-modal" style="padding:32px;text-align:center;border-radius:20px"><h2>Bienvenido</h2><p>Inicia sesión para continuar</p><form><input type="email" placeholder="Email" disabled><button type="submit" disabled>Entrar</button></form></div></div>';
      }
      if (target === 'brisa') {
        doc.getElementById('app').innerHTML = '<main class="login-screen"><div class="login-card"><div class="brand">brisa ✳</div><h1>Tu día empieza<br>con un poco de calma.</h1><p>Entra en tu espacio personal.</p><button class="button" disabled>Entrar en mi agenda</button></div></main>';
      }
      if (target === 'generar-imagenes') {
        doc.getElementById('root').innerHTML = '<div style="z-index: 99999;min-height:100vh;display:grid;place-items:center"><div style="padding:32px;border-radius:24px;text-align:center"><h2>Bienvenido de nuevo</h2><p>Accede para continuar creando</p><form><input type="email" placeholder="Tu correo electrónico" disabled><button type="submit" disabled>Iniciar Sesión</button></form></div></div>';
      }
      if (target === 'unified-app') {
        doc.getElementById('root').innerHTML = '<div class="fixed inset-0 flex items-center justify-center p-4"><div class="glass w-full max-w-md p-10 rounded-3xl text-center"><h2 class="text-4xl font-black">BIENVENIDO</h2><p class="mb-8">Identidad creativa requerida</p><form class="space-y-4"><input disabled class="w-full p-4 rounded-2xl" placeholder="Email Corporativo / Personal"><input disabled class="w-full p-4 rounded-2xl" placeholder="Contraseña"><button disabled class="btn-3d w-full p-4 rounded-2xl">Entrar al estudio</button></form></div></div>';
      }
      if (target === 'enlaces-varios') {
        doc.getElementById('folder-list').innerHTML = '<button class="folder active">Paisajes</button><button class="folder">Campo</button>';
        doc.getElementById('platform-chips').innerHTML = '<button class="chip active">Todos</button><button class="chip">Otros</button>';
        for (const titulo of ['Nubes de verano', 'Paseo por el valle']) {
          const tarjeta = doc.createElement('article');
          tarjeta.className = 'card';
          tarjeta.innerHTML = '<div class="thumb" style="aspect-ratio:16/9;background:linear-gradient(145deg,#193954,#105977,#19223f);display:grid;place-items:center;color:white">▷</div><div class="card-body"></div>';
          tarjeta.lastChild.textContent = titulo;
          doc.getElementById('grid').append(tarjeta);
        }
      }
      if (target === 'promptbox' || target === 'prompt') {
        const mock = doc.getElementById('root');
        mock.innerHTML = '<div class="flex h-screen w-screen overflow-hidden"><div class="bg-white h-screen border-r p-6"><strong>PromptBox</strong><p class="mt-8">Todos los prompts</p><p class="mt-4">Favoritos</p><p class="mt-4">Papelera</p></div><main class="flex-1 p-6"><h2 class="text-xl font-bold">Biblioteca de prompts</h2><p class="my-4">Vista de ejemplo</p><div class="grid grid-cols-2 gap-5"></div></main></div>';
        for (const title of ['Fotografía de producto', 'Guion para vídeo', 'Diseño de interiores', 'Redacción creativa']) {
          const item = doc.createElement('article');
          item.className = 'bg-white rounded-xl shadow-sm p-6';
          item.textContent = title;
          mock.querySelector('.grid').append(item);
        }
      }
      if (target === 'codigos') {
        const source = Array.from(doc.scripts).find(s => s.textContent.includes('const pages = '));
        const pages = JSON.parse(source.textContent.split('const pages = ')[1].split(';\nconst families')[0]);
        for (const page of pages.filter(p => p.entries.length).slice(0, 6)) {
          const item = doc.createElement('article');
          item.className = 'code-card';
          for (const [cls, text] of [['source', page.family], ['code-name', page.entries[0].code], ['code-desc', page.entries[0].description]]) {
            const line = doc.createElement('p');
            line.className = cls;
            line.textContent = text;
            item.append(line);
          }
          doc.getElementById('catalog').append(item);
        }
      }

      doc.querySelectorAll('script,link[href^="https"]').forEach(el => el.remove());

      // Alinea la hoja base local para reflejar estilos guardados al instante en las simulaciones.
      for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
        const href = link.getAttribute('href') || '';
        if (href.includes('/apps/centro-estilos/biblioteca/base.css')) {
          link.href = new URL('biblioteca/base.css?v=20261231f', location.href).href;
        }
      }

      if (['descargas', 'conversor', 'mando', 'unified', 'trickvault'].includes(target)) {
        doc.documentElement.dataset.estilo = id === 'aurora' ? 'aurora' : 'original';
        doc.getElementById('aurora-theme').media = id === 'aurora' ? 'all' : 'not all';
        doc.getElementById('aurora-bg').hidden = id !== 'aurora';
        if (target === 'descargas') doc.getElementById('app-main').hidden = false;
        doc.querySelectorAll('[data-ag-selector]').forEach(node => node.textContent = draft ? draft.nombre : (activeCatalog.temas.find(t => t.id === id)?.nombre || id));
      }
      if (flow) {
        doc.documentElement.dataset.estilo = id;
        doc.getElementById('aurora-theme').media = id === 'aurora' ? 'all' : 'not all';
        for (const t of ['aurora', 'orbita']) doc.getElementById(t + '-bg').hidden = id !== t;
        doc.getElementById('cambiar-estilo').hidden = false;
        const label = variante ? variante.nombre : (activeCatalog.temas.find(t => t.id === id)?.nombre || id);
        doc.getElementById('estiloActual').textContent = label;
        doc.getElementById('estiloActualRotulo').textContent = label + ' / 01';
        doc.querySelectorAll('.reveal').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
      } else {
        const selLabel = draft ? draft.nombre : (activeCatalog.temas.find(t => t.id === id)?.nombre || id);
        doc.querySelectorAll('[data-ag-selector]').forEach(node => { node.textContent = selLabel; });
      }
    } catch {
      plantillas.delete(ruta);
      if (serie === peticion) marco.srcdoc = '<p>Simulación no disponible. Vuelve a seleccionar el estilo para reintentar.</p>';
      return;
    }
  }

  doc.head.prepend(Object.assign(document.createElement('base'), { href: location.origin + ruta }));

  // Inyecta temas dinámicos guardados, borrador sanitizado y fuente validada en el iframe
  if (activeCatalog.temas.some(t => t.custom)) {
    doc.head.append(Object.assign(document.createElement('link'), {
      id: 'ag-temas-dinamicos-css',
      rel: 'stylesheet',
      href: new URL(`temas.php?action=css&v=${simCssSeq}`, location.href).href,
    }));
  }
  // El borrador de Flow usa los colores medidos sin modificar su plantilla ni activar sus scripts.
  if (flow && (!baseVisual||activeCatalog.temas.some(t=>t.id===baseVisual&&t.custom)) && (draft || activeCatalog.temas.some(t=>t.id===id && t.custom))) {
    const estilo = doc.createElement('style');
    estilo.textContent = `
      html[data-ag-tema] body{background:var(--ag-bg) fixed!important;color:var(--ag-ink);font-family:var(--ag-font,system-ui)}
      html[data-ag-tema] body :is(.smoke-stage,.ambient-grid),html[data-ag-tema] body::before,html[data-ag-tema] body::after{display:none!important}
      html[data-ag-tema] body :is(.panel,.topbar,.glass,.mode-switch,.estilo-trigger,.composer-actions,.composer-footer,.panel-footer,.panel-head,.pc,.grid,.empty,.control,textarea,input,button,select){
        background:var(--ag-panel)!important;border-color:var(--ag-line)!important;color:var(--ag-ink)!important}
      html[data-ag-tema] body :is(.panel,.topbar){box-shadow:var(--ag-shadow)!important}
      html[data-ag-tema] body .panel{border-radius:var(--ag-radio)!important}
      html[data-ag-tema] body :is(.panel,.topbar,.estilo-picker) :is(h1,h2,h3,p,label,legend,button,span,small,b,i,strong,a,div){
        color:var(--ag-ink)!important;text-shadow:none!important;-webkit-text-fill-color:currentColor}
      html[data-ag-tema] body :is(input,textarea)::placeholder{color:var(--ag-muted)!important;opacity:1}
      html[data-ag-tema] body :is(.panel,.topbar) :is(.btn-generate,.is-active,button[aria-pressed=true]){
        background:var(--ag-action)!important;color:var(--ag-action-ink,white)!important}
      html[data-ag-tema] body :is(.panel,.topbar) :is(.btn-generate,.is-active,button[aria-pressed=true]) *{color:var(--ag-action-ink,white)!important}
    `;
    doc.head.append(estilo);
  }
  if(variante?.automatico||variante?.extras?.volumen===2){
    const volumen=doc.createElement('style');
    volumen.textContent=cssRelieve(variante);
    doc.head.append(volumen);
  }
  const safeDraftCss = sanitizeCssText(draft?.css || '');
  if (safeDraftCss) {
    doc.head.append(Object.assign(document.createElement('style'), {
      id: 'ag-tema-borrador-css',
      textContent: safeDraftCss,
    }));
  }
  const themeFontUrl = draft ? (draft.googleFontUrl || '') : (activeCatalog.temas.find(t => t.id === id)?.extras?.googleFontUrl || '');
  if (isValidGoogleFontUrl(themeFontUrl)) {
    doc.head.append(Object.assign(document.createElement('link'), {
      id: 'ag-tema-font',
      rel: 'stylesheet',
      href: themeFontUrl.trim(),
    }));
  }

  if(baseVisual)doc.documentElement.dataset.agRelieve=idVariante;
  if (id === 'original') {
    delete doc.documentElement.dataset.agTema;
    delete doc.documentElement.dataset.agEsquema;
  } else {
    doc.documentElement.dataset.agTema = id;
    const tObj = draft || activeCatalog.temas.find(t => t.id === id);
    doc.documentElement.dataset.agEsquema = id === 'aurora' || id === 'orbita' || tObj?.esquema === 'dark' ? 'dark' : 'light';
  }

  doc.head.append(Object.assign(document.createElement('style'), {
    textContent: 'html{overflow:auto} body{pointer-events:none} input[data-prueba]{pointer-events:auto} *{animation:none!important}',
  }));

  const saved = principal ? estadoVisor(marco, target) : null;
  marco.onload = () => {
    if(principal && flow && serie===peticion)refrescarBorrador(marco);
    if(flow){fijarPlantillaFlow(marco);requestAnimationFrame(actualizarComposicionFlow);}
    if (principal && serie === peticion) restaurarVisor(marco, target, saved);
    if (serie === peticion && id === 'aurora') {
      if (flow || ['descargas', 'conversor', 'mando', 'unified', 'trickvault'].includes(target)) {
        pintarAurora(marco.contentDocument.querySelector('#aurora-bg .aurora'));
        return;
      }
      const sky = document.createElement('div');
      sky.className = 'ag-cielo';
      marco.contentDocument.body.prepend(sky);
      pintarAurora(sky);
    }
  };
  doc.body.setAttribute('inert', '');
  if (principal && app.id === 'piloto') {
    doc.body.removeAttribute('inert');
    doc.querySelectorAll('input:not([type=password])').forEach(el => {el.dataset.prueba='';el.disabled=false});
    doc.querySelectorAll('a,button,select').forEach(el=>el.inert=true);
  }
  if (id === 'orbita' && !flow) {
    doc.head.append(Object.assign(document.createElement('link'), {
      rel: 'stylesheet',
      href: new URL('biblioteca/orbita.css?v=20261231f', location.href).href,
    }));
  }
  if (serie !== peticion) return;
  marco.srcdoc = '<!doctype html>' + doc.documentElement.outerHTML;
  if(principal && flow && $('mt-flow') && !marco.parentElement.classList.contains('flotante')){
    $('mt-flow').srcdoc=marco.srcdoc;
  }
}

if (catalog) iniciar(catalog);
