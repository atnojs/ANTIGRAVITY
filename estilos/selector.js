import {pintarAurora} from './cielo.js';

const root = document.documentElement;
const app = root.dataset.agApp;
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
function refresh(){
  const {options,choice,current}=config(app);
  if(current==='original') delete root.dataset.agTema;
  else root.dataset.agTema=current;
  if(current==='aurora'&&!sky&&!root.hasAttribute('data-ag-cielo-propio')){
    sky=document.createElement('div');
    sky.className='ag-cielo';
    sky.setAttribute('aria-hidden','true');
    document.body.prepend(sky);
    pintarAurora(sky);
  } else if(current!=='aurora'&&sky){sky.remove();sky=null}
  for(const host of document.querySelectorAll('[data-ag-selector]')){
    const focus=host.contains(document.activeElement);
    const input=select('Estilo de esta aplicación',[
      ['Global · '+(options.find(t=>t.id===config('global').current)||catalog.temas[0]).nombre,'auto'],
      ...options.map(t=>[t.nombre,t.id])
    ],choice,id=>save('theme.'+app,id));
    const link=document.createElement('a');
    link.href='/apps/centro-estilos/';
    link.target='_blank';
    link.rel='noopener';
    link.textContent='Estilos ↗';
    link.setAttribute('aria-label','Abrir el Centro de Estilos en otra pestaña');
    host.replaceChildren(input,link);
    if(temporary)host.append(' Solo en memoria');
    if(focus) input.focus({preventScroll:true});
  }
  window.dispatchEvent(new CustomEvent('ag-estilo',{detail:{current,temporary}}));
}
export const sistema={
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
     !data.apps.some(a=>a.id===app)||!data.apps.every(a=>/^\/(?!\/)[a-z0-9_/-]+$/i.test(a.ruta))||
     ![...data.temas,...data.apps].every(x=>/^[a-z0-9_-]+$/.test(x.id)&&typeof x.nombre==='string')){
    throw Error('Catálogo inválido');
  }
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
