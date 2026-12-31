import {pintarAurora} from './cielo.js';

const root = document.documentElement;
const app = root.dataset.agApp;
if(app!=='flow'){
  const skin=document.createElement('link');
  skin.rel='stylesheet';
  skin.href=new URL('orbita.css?v=43',import.meta.url).href;
  document.head.append(skin);
}
const prefix = 'ag.estilos.v1.';
const memory = new Map();
let temporary = false;
function read(key) {
  if(memory.has(key)) return memory.get(key);
  try {return localStorage.getItem(prefix+key)} catch {temporary=true;return null}
}
function save(key,value) {
  try {localStorage.setItem(prefix+key,value);memory.delete(key)}
  catch {memory.set(key,value);temporary=true}
  refresh();
}
function select(label,values,selected,onchange) {
  const input=document.createElement('select');
  input.setAttribute('aria-label',label);
  for(const [name,id] of values) input.add(new Option(name,id));
  input.value=selected;
  input.onchange=()=>onchange(input.value);
  return input;
}
let catalog, sky;
function config(id) {
  const entry=catalog.apps.find(a=>a.id===id);
  const global=read('global')||entry?.inicial||'original';
  let prior=null;
  if(entry?.legacy)try{prior=localStorage.getItem(entry.legacy)}catch{}
  const disabled=t=>read('off.'+id+'.'+t.id)==='1';
  const options=catalog.temas.filter(t=>t.id==='original'?(id!=='flow'||!disabled(t)):!disabled(t));
  if(!options.length)options.push(catalog.temas[0]);
  const valid=value=>options.some(t=>t.id===value);
  const preference=id==='global'?global:(read('theme.'+id)??prior);
  const choice=valid(preference)?preference:'auto';
  const current=choice==='auto'?(valid(global)?global:options[0].id):choice;
  return {options,current,choice,global};
}
function pintar(current){
  if(current==='original') delete root.dataset.agTema;
  else root.dataset.agTema=current;
  if(current==='aurora'&&!sky&&!root.hasAttribute('data-ag-cielo-propio')){
    sky=document.createElement('div');
    sky.className='ag-cielo';
    sky.setAttribute('aria-hidden','true');
    document.body.prepend(sky);
    pintarAurora(sky);
  } else if(current!=='aurora'&&sky){sky.remove();sky=null}
}
function refresh(){
  cerrarVista?.();
  const {options,choice,current}=config(app);
  pintar(current);
  for(const host of document.querySelectorAll('[data-ag-selector]')){
    const focus=host.contains(document.activeElement);
    const global=options.find(t=>t.id===config('global').current);
    const showGlobal=global&&global.id!=='original';
    const input=select('Estilo de esta aplicación',[
      ...(showGlobal?[['Global · '+global.nombre,'auto']]:[]),
      ...options.map(t=>[t.nombre,t.id])
    ],choice==='auto'&&!showGlobal?current:choice,id=>save('theme.'+app,id));
    const link=document.createElement('a');
    link.href='/apps/centro-estilos/';
    link.target='_blank';
    link.rel='noopener';
    link.textContent='Estilos ↗';
    link.setAttribute('aria-label','Abrir el Centro de Estilos en otra pestaña');
    host.replaceChildren(input,link);
    vistaRapida(input,id=>{
      const actual=config(app);
      const current=id==='auto'?(actual.options.find(t=>t.id===actual.global)||actual.options[0]).id:id||actual.current;
      pintar(current);
      window.dispatchEvent(new CustomEvent('ag-estilo',{detail:{current,temporary,preview:!!id}}));
    });
    if(temporary)host.append(' Solo en memoria');
    if(focus) input.focus({preventScroll:true});
  }
  window.dispatchEvent(new CustomEvent('ag-estilo',{detail:{current,temporary}}));
}
export const sistema={
  previsualizar(id){pintar(id??config(app).current)},
  config,
  get temporal(){return temporary},
  elegir(id,value){
    if(!config(id).options.some(t=>t.id===value)&&!(id!=='global'&&value==='auto'))return;
    save(id==='global'?'global':'theme.'+id,value);
  },
  permitir(id,theme,enabled){
    if((theme==='original'&&id!=='flow')||id==='global')return;
    if(id==='flow'&&!enabled&&config(id).options.length===1){
      save('off.flow.original','0');
      if(theme==='original')return;
    }
    save('off.'+id+'.'+theme,enabled?'0':'1');
  }
};
export const listo=fetch(new URL('estilos.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Catálogo no disponible');
  return r.json();
}).then(data=>{
  if(!Array.isArray(data.temas)||data.temas[0]?.id!=='original'||!Array.isArray(data.apps)||
     !data.apps.every(a=>/^\/(?!\/)[a-z0-9_/-]+$/i.test(a.ruta))||
     ![...data.temas,...data.apps].every(x=>/^[a-z0-9_-]+$/.test(x.id)&&typeof x.nombre==='string')){
    throw Error('Catálogo inválido');
  }
  // Los selectores antiguos pueden seguir leyendo apps aunque desconozcan estas rutas.
  const rutasEspeciales=new Set(['/apps/Flow Studio Antigravity/','/apps/Flow Studio Chatgpt/','/apps/Flow studio Deepseek/','/apps/nueva_pestaña/']);
  // La versión 34 solo reconoce los tres nombres de Flow. Mantener su lista estable.
  const extras=[...(data.appsEspeciales||[]),...(data.appsUnicode||[])];
  if(!Array.isArray(extras)||!extras.every(a=>rutasEspeciales.has(a.ruta)&&/^[a-z0-9_-]+$/.test(a.id)&&typeof a.nombre==='string'))throw Error('Ruta inválida');
  data.apps.push(...extras);
  if(!data.apps.some(a=>a.id===app))throw Error('Aplicación desconocida');
  catalog=data;
  // Antes Original no tenía casilla. Respetar listas ya restringidas al migrar.
  if(data.apps.some(a=>a.id==='flow')&&read('off.flow.original')===null){
    const activas=data.temas.slice(1).filter(t=>read('off.flow.'+t.id)!=='1');
    const restringida=activas.length>0&&activas.length<data.temas.length-1;
    const value=restringida&&read('theme.flow')!=='original'?'1':'0';
    try{localStorage.setItem(prefix+'off.flow.original',value)}catch{memory.set('off.flow.original',value)}
  }
  refresh();
  window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(prefix))refresh()});
  return data;
}).catch(()=>{
  for(const el of document.querySelectorAll('[data-ag-selector],[data-ag-estado]'))el.textContent='Catálogo no disponible. Recarga la página.';
  return null;
});

// El control nativo sigue disponible para teclado y pantallas táctiles.
let cerrarVista;
export function vistaRapida(input,probar){
  input.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse')return;
    cerrarVista?.();
    const menu=document.createElement('div');
    menu.className='ag-lista-rapida';
    menu.style.cssText='position:fixed;z-index:2147483647;display:grid;gap:0;padding:6px;border-radius:14px;background:#172539;box-shadow:0 10px 28px #05112850;max-height:45vh;overflow:auto';
    let timer,activo=false;
    const ancho=innerWidth,alto=innerHeight;
    function redimensionar(){if(innerWidth!==ancho||innerHeight!==alto)cerrar()}
    function cerrar(){
      clearTimeout(timer);
      menu.remove();
      window.removeEventListener('scroll',cerrar);
      window.removeEventListener('resize',redimensionar);
      window.removeEventListener('keydown',tecla);
      input.removeEventListener('pointerleave',salir);
      input.removeEventListener('mousedown',mantener);
      cerrarVista=null;
      if(activo)probar(null);
    }
    function mantener(ev){ev.preventDefault();input.focus({preventScroll:true})}
    function tecla(ev){if(ev.key==='Escape')cerrar()}
    function salir(){timer=setTimeout(cerrar,170)}
    cerrarVista=cerrar;
    for(const o of input.options){
      const b=document.createElement('button');
      b.type='button';b.tabIndex=-1;b.textContent=o.textContent;
      b.style.cssText='font:500 14px system-ui;text-align:left;padding:9px 14px;color:white;background:#253952;border:0;border-radius:9px;cursor:pointer;min-width:155px';
      b.onpointerenter=()=>{b.style.background='#345ac2';activo=true;probar(o.value)};
      b.onpointerleave=()=>{b.style.background='#253952'};
      b.onclick=()=>{
        cerrar();
        input.value=o.value;
        input.dispatchEvent(new Event('change',{bubbles:true}));
      };
      for(const prop of ['transition','transform','animation'])b.style.setProperty(prop,'none','important');
      b.style.setProperty('height','39px','important');
      b.style.setProperty('margin','0','important');
      menu.append(b);
    }
    menu.style.setProperty('transition','none','important');
    menu.style.setProperty('transform','none','important');
    if(menu.showPopover){menu.popover='manual';menu.style.margin='0';menu.style.inset='auto'}
    document.body.append(menu);
    menu.showPopover?.();
    const r=input.getBoundingClientRect();
    menu.style.width=menu.offsetWidth+'px';menu.style.boxSizing='border-box';
    menu.style.left=Math.max(4,Math.min(r.left,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(2,r.bottom+menu.offsetHeight<innerHeight?r.bottom:r.top-menu.offsetHeight)+'px';
    input.addEventListener('pointerleave',salir);
    input.addEventListener('mousedown',mantener);
    menu.onpointerenter=()=>clearTimeout(timer);
    menu.onpointerleave=salir;
    window.addEventListener('scroll',cerrar);
    window.addEventListener('resize',redimensionar);
    window.addEventListener('keydown',tecla);
  });
}
