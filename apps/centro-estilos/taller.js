import { sistema } from './biblioteca/selector.js?v=64';
import { instalarVisor } from './visor.js?v=52';
const $ = id => document.getElementById(id);
let catalogo, actual;
const seleccion = new Set();
const favoritos = new Set();
const leer = () => {
  try { return JSON.parse(localStorage.getItem('ce.favoritos') || '[]'); } catch { return []; }
};
const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function aviso(texto) {
  $('ce-aviso').textContent=texto;
  $('ce-aviso').hidden=false;
  clearTimeout(aviso.timer);
  aviso.timer=setTimeout(()=>$('ce-aviso').hidden=true,5500);
}
async function api(action, data={}) {
  const r=await fetch('temas.php?action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(r.status===401){$('ce-auth-btn').click(); throw Error('Desbloquea la edición y repite la acción.');}
  const j=await r.json();
  if(!r.ok||!j.success) throw Error(j.error||'No se completó el cambio.');
  return j;
}
function tarea(fn){return async e=>{
  const btn=e.currentTarget;
  btn.disabled=true;
  try {await fn(e);} catch(err){aviso(err.message);} finally{btn.disabled=false;}
};}
function preferencias(){
  if(document.documentElement.dataset.catalogoIncompleto)throw Error('Recupera el catálogo completo antes de guardar.');
  const apps={};
  for(const a of catalogo().apps){
    const c=sistema.config(a.id);
    apps[a.id]={tema:c.choice,off:catalogo().temas.filter(t=>!c.options.some(o=>o.id===t.id)).map(t=>t.id)};
  }
  return {version:1,global:sistema.config('global').current,apps,favoritos:[...favoritos]};
}
function guardarFavoritos(){
  try{localStorage.setItem('ce.favoritos',JSON.stringify([...favoritos]));}catch{aviso('Favoritos solo en memoria.');}
}
function importar(p){
  const {apps,temas}=catalogo();
  const ids=new Set(temas.map(t=>t.id));
  const filas=apps.filter(a=>Object.hasOwn(p?.apps||{},a.id));
  if(p?.version!==1||!ids.has(p.global)||!filas.length||!Array.isArray(p.favoritos))throw Error('Copia incompatible o estilo global ausente.');
  for(const a of filas){
    const v=p.apps[a.id];
    if(!Array.isArray(v?.off)||!v.off.every(x=>typeof x==='string')||
       (v.tema!=='auto'&&(!ids.has(v.tema)||v.off.includes(v.tema)))) throw Error('Revisa el estilo de '+a.nombre+' antes de importar.');
  }
  if(!confirm('¿Restaurar las preferencias de '+filas.length+' aplicaciones en este navegador?'))return;
  favoritos.clear();
  apps.filter(a=>p.favoritos.includes(a.id)).forEach(a=>favoritos.add(a.id));
  guardarFavoritos();
  sistema.lote(()=>{
    sistema.elegir('global',p.global);
    for(const a of filas){
      const v=p.apps[a.id];
      for(const on of [true,false]) for(const t of temas)
        if(on!==v.off.includes(t.id)) sistema.permitir(a.id,t.id,on);
      sistema.elegir(a.id,v.tema);
    }
  });
  aviso('Preferencias restauradas.');
}
function filtrar(){
  const q=normal($('buscar-app').value.trim());
  const filtro=$('filtro-estilo').value;
  const rows=[...$('lista').children];
  const orden=$('orden-app').value;
  if(orden!=='catalogo')rows.sort((a,b)=>a.querySelector('strong').textContent.localeCompare(b.querySelector('strong').textContent,'es'));
  let n=0;
  rows.forEach((row,i)=>{
    const id=row.dataset.app, c=sistema.config(id);
    row.style.order=orden==='catalogo'?'':i;
    row.hidden=!normal(row.querySelector('strong').textContent+' '+id).includes(q)||
      (filtro==='favoritas'?!favoritos.has(id):filtro==='global'?c.choice!=='auto':!!filtro&&c.current!==filtro);
    if(!row.hidden)n++;
    const fav=row.querySelector('.favorita');
    fav.textContent=favoritos.has(id)?'★':'☆';
    fav.setAttribute('aria-pressed',String(favoritos.has(id)));
    row.querySelector('.marcar').checked=seleccion.has(id);
    row.querySelector('.herencia').textContent=c.choice==='auto'?'Sigue al global':'Estilo propio';
    row.querySelector('.herencia').setAttribute('aria-pressed',String(c.choice==='auto'));
  });
  $('total-apps').textContent=n+' de '+rows.length+' · '+seleccion.size+' seleccionadas';
  $('aplicar-grupo').disabled=!seleccion.size;
}
export function actualizarTaller(cat){
  if(!$('buscar-app'))return;
  $('aviso-catalogo').hidden=!document.documentElement.dataset.catalogoIncompleto;
  for(const id of ['filtro-estilo','tema-grupo','tema-base','tema-actual']){
    const el=$(id), value=el.value;
    const primeros=id==='filtro-estilo'?[new Option('Todos los estilos',''),new Option('Favoritas','favoritas'),new Option('Siguen al global','global')]:id==='tema-grupo'?[new Option('Seguir al global','auto')]:[];
    el.replaceChildren(...primeros,...cat.temas.map(t=>new Option(t.nombre,t.id)));
    if([...el.options].some(o=>o.value===value)) el.value=value;
  }
  for(const row of $('lista').children){
    if(row.querySelector('.favorita'))continue;
    const id=row.dataset.app, nombre=row.querySelector('strong').firstChild.textContent;
    const bar=document.createElement('div');
    bar.className='ce-linea';
    bar.innerHTML='<input class="marcar" type="checkbox"><button class="herencia" title="Alternar entre seguir al global y fijar el estilo actual"></button><button class="favorita"></button>';
    const [check,toggle,fav]=bar.children;
    check.setAttribute('aria-label','Seleccionar '+nombre);
    fav.setAttribute('aria-label','Favorita '+nombre);
    check.onchange=()=>{check.checked?seleccion.add(id):seleccion.delete(id);filtrar();};
    fav.onclick=()=>{favoritos.has(id)?favoritos.delete(id):favoritos.add(id);guardarFavoritos();filtrar();};
    toggle.onclick=()=>{const c=sistema.config(id);sistema.elegir(id,c.choice==='auto'?c.current:'auto');};
    row.prepend(bar);
  }
  filtrar();
}
export function iniciarTaller(get,preview){
  catalogo=get;actual=preview;
  const fav=leer();
  if(Array.isArray(fav))fav.forEach(id=>favoritos.add(id));
  document.body.insertAdjacentHTML('beforeend','<div id="ce-aviso" role="status" hidden></div>');
  $('lista').insertAdjacentHTML('beforebegin',`
    <div class="ce-herramientas">
     <div class="ce-linea"><input type="search" id="buscar-app" placeholder="Buscar por nombre o carpeta" aria-label="Buscar aplicaciones">
     <select id="filtro-estilo" aria-label="Filtrar por estilo"></select>
     <select id="orden-app" aria-label="Ordenar"><option value="catalogo">Orden habitual</option><option value="az">Nombre A–Z</option></select>
     <button id="compacta" aria-pressed="false">Vista compacta</button></div>
     <div class="ce-linea"><span id="total-apps" role="status"></span><button id="marcar-todas">Seleccionar visibles</button><button id="limpiar-grupo">Quitar selección</button>
     <select id="tema-grupo" aria-label="Estilo del grupo"></select><button id="aplicar-grupo">Aplicar al grupo</button></div>
     <details><summary>Sincronización y copias de preferencias</summary>
     <p>La copia compartida requiere edición. Guarda en un dispositivo y recupera en otro. Incluye favoritos, estilos y excepciones. No incluye contraseñas ni archivos.</p>
     <div class="ce-linea"><button id="subir">Guardar en servidor</button><button id="bajar">Recuperar del servidor</button>
     <button id="exportar">Exportar JSON</button><button id="importar">Importar JSON</button><input id="fichero" type="file" accept=".json" hidden></div></details>
    </div>`);
  $('buscar-app').oninput=filtrar;
  $('filtro-estilo').onchange=$('orden-app').onchange=filtrar;
  $('compacta').onclick=e=>{const on=$('lista').classList.toggle('compacta');e.target.setAttribute('aria-pressed',on);e.target.textContent=on?'Ver tarjetas':'Vista compacta';};
  $('marcar-todas').onclick=()=>{for(const r of $('lista').children)if(!r.hidden)seleccion.add(r.dataset.app);filtrar();};
  $('limpiar-grupo').onclick=()=>{seleccion.clear();filtrar();};
  $('aplicar-grupo').onclick=()=>{
    const tema=$('tema-grupo').value;
    const ids=[...seleccion].filter(id=>tema==='auto'||sistema.config(id).options.some(t=>t.id===tema));
    if(!ids.length)return aviso('Estilo no habilitado en las seleccionadas.');
    if(!confirm('¿Cambiar '+ids.length+' de '+seleccion.size+' aplicaciones seleccionadas, incluidas las ocultas por filtros?'))return;
    sistema.lote(()=>ids.forEach(id=>sistema.elegir(id,tema)));
    ids.forEach(id=>seleccion.delete(id));filtrar();
    aviso(ids.length+' actualizadas. '+seleccion.size+' sin cambio por estilo deshabilitado.');
  };
  $('exportar').onclick=tarea(()=>{
    const a=document.createElement('a');a.download='preferencias-estilos.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(preferencias(),null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  });
  $('importar').onclick=()=>$('fichero').click();
  $('fichero').onchange=tarea(async()=>{
    const file=$('fichero').files[0];$('fichero').value='';
    if(!file||file.size>200000)throw Error('Elige una copia de menos de 200 KB.');
    importar(JSON.parse(await file.text()));
  });
  $('subir').onclick=tarea(async()=>{
    if(!confirm('¿Reemplazar la copia compartida de preferencias del servidor?'))return;
    await api('push',{prefs:preferencias()});aviso('Copia guardada en el servidor.');
  });
  $('bajar').onclick=tarea(async()=>importar((await api('pull')).prefs));
  $('destino').parentElement.insertAdjacentHTML('afterend','<p id="aviso-catalogo" role="alert" hidden>No se pudieron actualizar los estilos personalizados. <button id="reintentar">Reintentar</button></p>');
  $('reintentar').onclick=()=>sistema.recargar(false);
  $('renombrar').onclick=()=>renombrar(get().temas.find(t=>t.id===$('tema-custom-actions').dataset.themeId));
  window.addEventListener('ce-renombrar',e=>renombrar(e.detail));
  async function renombrar(t){
    if(!t?.custom)return;
    const nombre=prompt('Nuevo nombre del estilo',t.nombre)?.trim();
    if(!nombre||nombre===t.nombre)return;
    if(nombre.length>40)return aviso('El nombre admite hasta 40 caracteres.');
    if(get().temas.some(x=>x.id!==t.id&&normal(x.nombre)===normal(nombre)))return aviso('Ese nombre ya existe.');
    try{
      const data=await api('rename',{id:t.id,nombre,previo:t.nombre});
      if($('ce-ed-id').value===t.id)$('ce-ed-nombre').value=data.nombre;
      await sistema.recargar(true);aviso('Estilo renombrado. Se conservan las preferencias.');
    }catch(err){aviso(err.message);}
  }
  instalarVisor(get,preview,aviso);

  $('estado').insertAdjacentHTML('afterend','<details class="ce-versiones"><summary>Versiones y estilos eliminados</summary><button id="versiones">Consultar versiones</button><div id="archivo"></div></details>');
  $('versiones').onclick=tarea(async()=>{
    const {versions}=await api('versions');
    $('archivo').textContent=versions.length?'':'Todavía no hay versiones anteriores.';
    for(const v of versions){
      const btn=document.createElement('button');
      const fila=document.createElement('div');
      const etiqueta=document.createElement('strong');
      etiqueta.textContent=[v.nombre,['Base','3D con mis colores','Porcelana 3D'][v.volumen]||'Base',new Date(v.fecha).toLocaleString('es')].join(' · ');
      const copia=document.createElement('button');
      copia.textContent='Recuperar como nuevo';
      copia.onclick=tarea(async()=>{
        const {tema}=await api('recover',{key:v.key});
        await sistema.recargar(true);
        aviso('Creado «'+tema.nombre+'». Se conserva el estilo actual.');
      });
      btn.textContent='Restaurar sobre el original';
      btn.onclick=tarea(async()=>{
        if(!confirm('¿Recuperar esta versión de '+v.nombre+'? La actual quedará en el historial.'))return;
        await api('restore',{key:v.key});await sistema.recargar(true);$('archivo').replaceChildren();aviso('Versión restaurada.');
      });
      fila.append(etiqueta,document.createElement('br'),copia,btn);$('archivo').append(fila);
    }
  });
}
const campos=new Map();
export function estadoVisor(frame,target){
  const key=frame.dataset.cargado;
  const d=frame.contentDocument;
  if(key&&d?.body)campos.set(key,{texto:campos.get(key)?.texto,y:d.scrollingElement?.scrollTop||0});
  return campos.get(target);
}
export function restaurarVisor(frame,target,saved){
  frame.dataset.cargado=target;
  const d=frame.contentDocument,field=d.querySelector('[data-prueba]');
  if(field){
    if(saved?.texto!=null)field.value=saved.texto;
    field.oninput=()=>campos.set(target,{texto:field.value,y:d.scrollingElement.scrollTop});
  }
  if(saved)d.scrollingElement.scrollTop=saved.y;
  frame.dispatchEvent(new Event('ce-listo'));
}
