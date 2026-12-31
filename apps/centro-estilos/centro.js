import {sistema,listo,vistaRapida} from '/apps/centro-estilos/biblioteca/selector.js?v=43';
import {pintarAurora} from '/apps/centro-estilos/biblioteca/cielo.js';
const $=id=>document.getElementById(id);
const catalog=await listo;

function iniciar({apps,temas}){
  const destino=$('destino');
  const info={
    original:'Cada aplicación conserva sus colores, su tipografía y sus controles.',
    aurora:'Cintas de luz turquesa y violeta detrás de paneles de cristal azul.',
    orbita:'Metal oscuro, reflejos de hielo y controles con luz cian.',
    bruma:'Superficies azul niebla con sombras suaves y botones en relieve.',
    nacar:'Cristal gris perla, tarjetas tornasoladas y acentos violetas.'
  };
  let preview;
  function art(id){
    const box=document.createElement('div');
    box.className='art '+id;
    box.setAttribute('aria-hidden','true');
    if(id==='aurora')pintarAurora(box);
    return box;
  }
  let anterior;
  for(const t of temas){
    const btn=document.createElement('button');
    btn.className='tema';
    btn.dataset.id=t.id;
    const name=document.createElement('b'),sub=document.createElement('span');
    name.textContent=t.nombre;sub.textContent=t.detalle;
    btn.append(art(t.id),name,sub);
    btn.onpointerenter=e=>{
      if(e.pointerType==='mouse'){anterior??=preview;mostrar(t.id)}
    };

    btn.onclick=()=>{anterior=null;mostrar(t.id)};
    $('galeria').append(btn);
  }
  $('galeria').onpointerleave=()=>{if(anterior){mostrar(anterior);anterior=null}};
  for(const app of apps){
    const carpeta=app.ruta.replace(/^[/]apps[/]|[/]$/g,'');
    const esApp=app.ruta.startsWith('/apps/');
    destino.add(new Option(esApp?carpeta+' · '+app.nombre:app.nombre,app.id));
    const row=document.createElement('article');
    row.className='ag-panel';
    const head=document.createElement('div');
    head.className='fila';
    const title=document.createElement('strong');
    title.textContent=esApp?carpeta:app.nombre;
    if(esApp){
      const sub=document.createElement('small');
      sub.textContent=app.nombre;
      title.append(sub);
    }
    const link=document.createElement('a');
    link.href=app.ruta;link.textContent='Abrir ↗';link.target='_blank';link.rel='noopener';
    link.setAttribute('aria-label','Abrir '+app.nombre+' en otra pestaña');
    const select=document.createElement('select');
    select.setAttribute('aria-label','Estilo de '+app.nombre);
    select.onchange=()=>sistema.elegir(app.id,select.value);
    function probar(id){
      const visor=marco.parentElement;
      if(!id){
        visor.classList.remove('flotante','derecha');
        delete visor.dataset.titulo;
        simular(destino.value,preview);
        return;
      }
      visor.classList.add('flotante');
      visor.classList.toggle('derecha',row.getBoundingClientRect().left<innerWidth/2);
      visor.dataset.titulo=title.firstChild.textContent+' · '+temas.find(t=>t.id===id).nombre;
      simular(app.id,id);
    }
    vistaRapida(select,id=>probar(id==='auto'?select.options[0].textContent.split(' · ').map(n=>temas.find(t=>t.nombre===n)?.id).pop():id));
    const view=document.createElement('button');
    view.textContent='Ver simulación';
    view.className='ver';
    view.setAttribute('aria-label','Ver simulación de '+app.nombre);
    view.onclick=()=>{
      destino.value=app.id;
      actualizar();
      document.querySelector('.intro').scrollIntoView();
      destino.focus({preventScroll:true});
    };
    head.append(title,select,link,view);
    const checks=document.createElement('div');checks.className='checks';
    for(const t of temas.slice(app.id==='flow'?0:1)){
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='checkbox';input.value=t.id;
      input.setAttribute('aria-label','Ofrecer '+t.nombre+' en '+app.nombre);
      input.onchange=()=>sistema.permitir(app.id,t.id,input.checked);
      label.onpointerenter=e=>{if(e.pointerType==='mouse')probar(t.id)};
      checks.onpointerleave=()=>{if(marco.parentElement.classList.contains('flotante'))probar(null)};
      label.append(input,t.nombre);checks.append(label);
    }
    row.append(head,checks);$('lista').append(row);
  }
  function mostrar(id){
    preview=id;
    const target=destino.value;
    const {options,choice,current}=sistema.config(target);
    const active=choice===id;
    const available=options.some(t=>t.id===id);
    for(const b of $('galeria').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));

    const nombre=k=>temas.find(t=>t.id===k).nombre;
    $('nombre').textContent=nombre(id);
    simular(target,id);
    $('detalle').textContent=info[id]||temas.find(t=>t.id===id).detalle;
    $('aplicar').disabled=active||!available;
    $('aplicar').textContent=!available?'No disponible':active?'Estilo aplicado':'Aplicar '+nombre(id);
    $('estado').textContent=(!available?'Actívalo en Aplicaciones. ':target==='global'?'Las preferencias individuales tienen prioridad. ':'En uso · '+nombre(current)+(choice==='auto'&&current===sistema.config(target).global?' (global)':''))+(sistema.temporal?' Solo en memoria.':'');
  }
  function actualizar(){

    apps.forEach((a,i)=>{
      const row=$('lista').children[i], select=row.querySelector('select');
      const {options,choice,global,current}=sistema.config(a.id);
      const effective=options.find(t=>t.id===global)||temas[0];
      select.replaceChildren(new Option('Global · '+effective.nombre,'auto'),...options.map(t=>new Option(t.nombre,t.id)));
      if(effective.id==='original'||(a.id==='flow'&&(options.length===1||!options.some(t=>t.id===global)))){
        select.options[0].remove();
        select.value=current;
      }else select.value=choice;
      for(const check of row.querySelectorAll('input'))check.checked=options.some(t=>t.id===check.value);
    });
    mostrar(sistema.config(destino.value).current);
  }
  destino.onchange=actualizar;
  $('aplicar').onclick=()=>sistema.elegir(destino.value,preview);
  window.addEventListener('ag-estilo',actualizar);
  actualizar();
}


// El visor solo utiliza las plantillas locales conocidas, sin ejecutar sus scripts.
const marco=$('muestra');
let peticion=0;
const plantillas=new Map();
function ajustar(){
  const {clientWidth:w,clientHeight:h}=marco.parentElement;
  const escala=Math.min(1,w/(w<480?530:marco.dataset.plantilla==='flow'?1440:1080));
  marco.style.width=w/escala+'px';
  marco.style.height=h/escala+'px';
  marco.style.transform='scale('+escala+')';
}
new ResizeObserver(ajustar).observe(marco.parentElement);
async function simular(target,id){
  const serie=++peticion;
  const centro=target==='centro', flow=target==='flow';
  marco.dataset.plantilla=target;
  ajustar();
  const app=catalog.apps.find(a=>a.id===(target==='global'?'comandos':target));
  const ruta=target==='folio'?app.ruta+'folio.html':app.ruta;
  $('rotulo').textContent='SIMULACIÓN · '+app.nombre.toLocaleUpperCase('es');
  let doc;
  if(centro){
    doc=document.cloneNode(true);
    doc.querySelectorAll('.ag-lista-rapida,iframe,.estudio .vista,.ag-cielo,script').forEach(el=>el.remove());
    doc.querySelector('.estudio').style.display='block';
    doc.querySelector('#galeria').style.gridTemplateColumns='repeat(5,1fr)';
    doc.querySelectorAll('canvas').forEach((el,i)=>el.replaceWith(Object.assign(new Image(),{src:document.querySelectorAll('#galeria canvas')[i].toDataURL(),style:'position:absolute;width:100%;height:100%'})));
    doc.querySelectorAll('select').forEach((el,i)=>el.querySelectorAll('option').forEach((o,j)=>o.toggleAttribute('selected',document.querySelectorAll('select')[i].selectedIndex===j)));
    doc.querySelectorAll('input').forEach((el,i)=>el.toggleAttribute('checked',document.querySelectorAll('input')[i].checked));
  }else{
    try{
      const plantilla=plantillas.get(ruta)??fetch(ruta).then(r=>{if(!r.ok)throw Error();return r.text()});
      plantillas.set(ruta,plantilla);
      const html=await plantilla;
      if(serie!==peticion)return;
      doc=new DOMParser().parseFromString(html,'text/html');
      for(const node of doc.querySelectorAll('*')){
        for(const attr of node.getAttributeNames())if(attr.startsWith('on'))node.removeAttribute(attr);
      }
      doc.querySelectorAll('base').forEach(el=>el.remove());
      if(['ajustes','decorar','ilusion','banco','aura-edit','ficha','publicidad','disena','image-studio'].includes(target)){
        const mock=doc.getElementById('root');
        const [titulo,acciones]={
          banco:['Banco de Imágenes AI Pro',['Gastronomía','Salud y bienestar','Tecnología','Comercio']],
          'aura-edit':['Aura Edit',['Subir imagen','Estilos','Editar','Galería']],
          ficha:['Ficha de Producto',['Nombre del producto','Precio','Descripción','Subir imagen']],
          publicidad:['Publicidad de Producto',['Subir producto','Descripción','Formato','Campañas']],
          disena:['Diseña como un Pro',['Crear','Editar','Modelo IA','Historial']],
          'image-studio':['Image Studio Pro',['Crear','Editar','Estilo','Historial']],
          ajustes:['Editor de Imágenes',['Subir imagen','Eliminar objeto','Cambiar fondo','Ajuste automático']],
          decorar:['Decorador de espacios',['Salón','Cocina','Baño','Patio']],
          ilusion:['Illusion Diffusion',['Subir silueta','Subir contenido','Vista previa','Ajustes']]
        }[target];
        mock.innerHTML='<main style="padding:5%;text-align:center"><h1 class="app-title"></h1><div class="room-selector-container" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:32px auto;padding:16px;max-width:760px"></div></main>';
        mock.querySelector('h1').textContent=titulo;
        for(const accion of acciones){
          const boton=doc.createElement('button');
          boton.className=['banco','aura-edit','ficha','publicidad','disena','image-studio'].includes(target)?'glass-panel':'room-button';
          boton.style.cssText='padding:38px 8px;min-width:0;border-radius:16px;font:600 16px system-ui;overflow-wrap:anywhere';
          boton.textContent=accion;
          mock.querySelector('.room-selector-container').append(boton);
        }
      }
      if(['lumina','viaje'].includes(target)){
        const mock=doc.getElementById('root');
        mock.innerHTML='<main style="padding:10% 5%;max-width:760px;margin:auto;text-align:center"><h1></h1><p style="margin:22px auto"></p><button class="glass-panel" style="padding:16px 32px;border-radius:20px"></button></main>';
        const viaje=target==='viaje';
        mock.querySelector('h1').textContent=viaje?'Chronos Booth':'LuminaDownloader';
        mock.querySelector('p').textContent=viaje?'Viaje en el Tiempo':'Introduce un enlace de vídeo';
        mock.querySelector('button').textContent=viaje?'Iniciar sesión con Google':'Analizar';
      }
      if(['galeria-codigos','galeria-prompts'].includes(target)){
        const codigos=target==='galeria-codigos';
        const mock=doc.createElement('main');
        mock.id='compact-app';
        mock.innerHTML='<header class="compact-header"><h1 class="compact-title">Galería de prompts</h1></header><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:16px;padding:24px"></section>';
        for(const [titulo,tono] of [['Producto',205],['Paisaje',160],['Ilustración',260]]){
          const tarjeta=doc.createElement('article');
          tarjeta.className=codigos?'prompt-card':'tile-card';
          tarjeta.innerHTML='<div style="height:130px;border-radius:12px"></div><h3 style="padding:12px;text-align:center"></h3>';
          tarjeta.firstElementChild.style.background='linear-gradient(145deg,hsl('+tono+' 70% 80%),hsl('+tono+' 55% 30%))';
          tarjeta.querySelector('h3').textContent=titulo;
          mock.querySelector('section').append(tarjeta);
        }
        if(codigos)doc.body.append(mock);
        else doc.getElementById('tiles-grid').replaceWith(mock);
      }
      if(['mando','mando-hoola'].includes(target)){
        for(const node of doc.querySelectorAll('.reveal')){
          node.style.opacity='1';
          node.style.transform='none';
          node.style.filter='none';
        }
        const grid=doc.querySelector('.spaces-grid');
        for(const nombre of ['Trabajo','Lectura','Diseño']){
          const tarjeta=doc.createElement('article');
          tarjeta.className='space__card';
          tarjeta.style.padding='28px';
          tarjeta.textContent=nombre;
          grid.append(tarjeta);
        }
      }
      if(target==='galletas'){
        const grid=doc.getElementById('cookies-grid');
        for(const [titulo,color] of [['Felinos veloces','#e49235'],['Vida marina','#1aafd3'],['Bosques del mundo','#4abd8c']]){
          const tarjeta=doc.createElement('article');
          tarjeta.className='cookie-card';
          tarjeta.innerHTML='<div class="cookie-preview" style="display:flex;align-items:end;gap:6%;padding:10%;background:#102336"></div><div class="cookie-info"><h3 class="cookie-title"></h3><p class="cookie-desc">Infografía de ejemplo</p></div>';
          tarjeta.querySelector('h3').textContent=titulo;
          for(const alto of [45,80,54,93,66]){
            const barra=doc.createElement('span');
            barra.style.cssText='flex:1;border-radius:4px;height:'+alto+'%;background:'+color;
            tarjeta.firstElementChild.append(barra);
          }
          grid.append(tarjeta);
        }
      }
      if(target==='imagenes-ia'){
        const mock=doc.getElementById('root');
        mock.innerHTML='<main style="padding:5%;text-align:center"><h1 class="splash-title">Edita como un Pro</h1><p class="app-subtitle">Estilos Visuales de Imágenes</p><div class="grid" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:20px;margin-top:40px"></div></main>';
        for(const titulo of ['Ajustar Imágenes','Combinar Imágenes','Illusion Diffusion','Decorar Habitación','Color','Dibujo Líneas']){
          const tarjeta=doc.createElement('button');
          tarjeta.className='glass glass-hover';
          tarjeta.style.cssText='padding:48px 12px;font-size:18px;border-radius:20px';
          tarjeta.textContent=titulo;
          mock.querySelector('.grid').append(tarjeta);
        }
      }
      if(target==='pliego'||target==='pasatiempos'){
        const mock=doc.getElementById('root');
        mock.innerHTML='<div class="app-shell"><header class="topbar"><div class="topbar-inner"><b>Pliego</b><span>Inicio · Juegos · Mi biblioteca</span></div></header><main class="main-wrap"><div class="home-header"><h1 class="home-title">Pasatiempos listos para jugar o imprimir</h1></div><div class="games-grid"></div></main></div>';
        mock.querySelector('.topbar-inner b').textContent=app.nombre;
        for(const [name,details] of [['Sudoku','Niveles fácil, intermedio y experto'],['Sopa de letras','Palabras propias'],['Unir puntos','Editor de dibujos'],['Tablero matemático',''],['Jeroglíficos',''],['Laberinto','']]){
          const card=doc.createElement('article');
          card.className='game-card';
          card.innerHTML='<h2 class="game-card-title"></h2><p class="game-card-desc"></p><span class="btn btn--primary"></span>';
          card.firstChild.textContent=name;
          card.children[1].textContent=details;
          card.lastChild.textContent='Abrir '+name;
          mock.querySelector('.games-grid').append(card);
        }
      }
      if(['trickvault','video-vault'].includes(target)){
        const mock=doc.getElementById('root');
        mock.innerHTML='<div class="app-container home-mode"><div class="app-title"></div><div class="category-grid"></div></div>';
        mock.querySelector('.app-title').textContent=app.nombre;
        for(const titulo of ['Favoritos','Naturaleza','Retratos','Viajes']){
          const tarjeta=doc.createElement('div');
          tarjeta.className='category-card';
          tarjeta.textContent=titulo;
          mock.querySelector('.category-grid').append(tarjeta);
        }
      }
      if(target==='nueva-pestana'){
        doc.getElementById('tiles-grid').innerHTML='<div class="panel"><div class="panel-header">Herramientas</div></div><div class="tile-card">Biblioteca</div>';
      }
      if(target==='editor-local'){
        doc.getElementById('root').innerHTML='<div class="fixed" style="min-height:100vh;display:grid;place-items:center"><div class="glass-modal" style="padding:32px;text-align:center;border-radius:20px"><h2>Bienvenido</h2><p>Inicia sesión para continuar</p><form><input type="email" placeholder="Email" disabled><button type="submit" disabled>Entrar</button></form></div></div>';
      }
      if(target==='brisa'){
        doc.getElementById('app').innerHTML='<main class="login-screen"><div class="login-card"><div class="brand">brisa ✳</div><h1>Tu día empieza<br>con un poco de calma.</h1><p>Entra en tu espacio personal.</p><button class="button" disabled>Entrar en mi agenda</button></div></main>';
      }
      if(target==='generar-imagenes'){
        doc.getElementById('root').innerHTML='<div style="z-index: 99999;min-height:100vh;display:grid;place-items:center"><div style="padding:32px;border-radius:24px;text-align:center"><h2>Bienvenido de nuevo</h2><p>Accede para continuar creando</p><form><input type="email" placeholder="Tu correo electrónico" disabled><button type="submit" disabled>Iniciar Sesión</button></form></div></div>';
      }
      if(target==='unified-app'){
        doc.getElementById('root').innerHTML='<div class="fixed inset-0 flex items-center justify-center p-4"><div class="glass w-full max-w-md p-10 rounded-3xl text-center"><h2 class="text-4xl font-black">BIENVENIDO</h2><p class="mb-8">Identidad creativa requerida</p><form class="space-y-4"><input disabled class="w-full p-4 rounded-2xl" placeholder="Email Corporativo / Personal"><input disabled class="w-full p-4 rounded-2xl" placeholder="Contraseña"><button disabled class="btn-3d w-full p-4 rounded-2xl">Entrar al estudio</button></form></div></div>';
      }
      if(target==='enlaces-varios'){
        doc.getElementById('folder-list').innerHTML='<button class="folder active">Paisajes</button><button class="folder">Campo</button>';
        doc.getElementById('platform-chips').innerHTML='<button class="chip active">Todos</button><button class="chip">Otros</button>';
        for(const titulo of ['Nubes de verano','Paseo por el valle']){
          const tarjeta=doc.createElement('article');
          tarjeta.className='card';
          tarjeta.innerHTML='<div class="thumb" style="aspect-ratio:16/9;background:linear-gradient(145deg,#193954,#105977,#19223f);display:grid;place-items:center;color:white">▷</div><div class="card-body"></div>';
          tarjeta.lastChild.textContent=titulo;
          doc.getElementById('grid').append(tarjeta);
        }
      }
      if(target==='promptbox'||target==='prompt'){
        // La biblioteca real se crea en React. El visor no accede al almacenamiento personal.
        const mock=doc.getElementById('root');
        mock.innerHTML='<div class="flex h-screen w-screen overflow-hidden"><div class="bg-white h-screen border-r p-6"><strong>PromptBox</strong><p class="mt-8">Todos los prompts</p><p class="mt-4">Favoritos</p><p class="mt-4">Papelera</p></div><main class="flex-1 p-6"><h2 class="text-xl font-bold">Biblioteca de prompts</h2><p class="my-4">Vista de ejemplo</p><div class="grid grid-cols-2 gap-5"></div></main></div>';
        for(const title of ['Fotografía de producto','Guion para vídeo','Diseño de interiores','Redacción creativa']){
          const item=doc.createElement('article');
          item.className='bg-white rounded-xl shadow-sm p-6';
          item.textContent=title;
          mock.querySelector('.grid').append(item);
        }
      }
      if(target==='codigos'){
        const source=Array.from(doc.scripts).find(s=>s.textContent.includes('const pages = '));
        const pages=JSON.parse(source.textContent.split('const pages = ')[1].split(';\nconst families')[0]);
        for(const page of pages.filter(p=>p.entries.length).slice(0,6)){
          const item=doc.createElement('article');
          item.className='code-card';
          for(const [cls,text] of [['source',page.family],['code-name',page.entries[0].code],['code-desc',page.entries[0].description]]){
            const line=doc.createElement('p');line.className=cls;line.textContent=text;item.append(line);
          }
          doc.getElementById('catalog').append(item);
        }
      }
      doc.querySelectorAll('script,link[href^="https"]').forEach(el=>el.remove());
      if(['descargas','conversor','mando','unified','trickvault'].includes(target)){
        doc.documentElement.dataset.estilo=id==='aurora'?'aurora':'original';
        doc.getElementById('aurora-theme').media=id==='aurora'?'all':'not all';
        doc.getElementById('aurora-bg').hidden=id!=='aurora';
        if(target==='descargas')doc.getElementById('app-main').hidden=false;
        doc.querySelectorAll('[data-ag-selector]').forEach(node=>node.textContent=catalog.temas.find(t=>t.id===id).nombre);
      }
      if(flow){
        doc.documentElement.dataset.estilo=id;
        doc.getElementById('aurora-theme').media=id==='aurora'?'all':'not all';
        for(const t of ['aurora','orbita'])doc.getElementById(t+'-bg').hidden=id!==t;
        doc.getElementById('cambiar-estilo').hidden=false;
        doc.getElementById('estiloActual').textContent=catalog.temas.find(t=>t.id===id).nombre;
        doc.getElementById('estiloActualRotulo').textContent=catalog.temas.find(t=>t.id===id).nombre+' / 01';
        doc.querySelectorAll('.reveal').forEach(el=>{el.style.opacity=1;el.style.transform='none'});
      }else doc.querySelector('[data-ag-selector]').textContent=catalog.temas.find(t=>t.id===id).nombre;
    }catch{
      plantillas.delete(ruta);
      if(serie===peticion)marco.srcdoc='<p>Simulación no disponible. Vuelve a seleccionar el estilo para reintentar.</p>';
      return;
    }
  }
  doc.head.prepend(Object.assign(document.createElement('base'),{href:location.origin+ruta}));
  if(id==='original')delete doc.documentElement.dataset.agTema;
  else doc.documentElement.dataset.agTema=id;
  doc.head.append(Object.assign(document.createElement('style'),{textContent:'html{overflow:auto} body{pointer-events:none} *{animation:none!important}'}));
  marco.onload=()=>{
    if(serie===peticion&&id==='aurora'){
      if(flow||['descargas','conversor','mando','unified','trickvault'].includes(target)){pintarAurora(marco.contentDocument.querySelector('#aurora-bg .aurora'));return}
      const sky=document.createElement('div');sky.className='ag-cielo';
      marco.contentDocument.body.prepend(sky);pintarAurora(sky);
    }
  };
  doc.body.setAttribute('inert','');
  if(id==='orbita'&&!flow)doc.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'/apps/centro-estilos/biblioteca/orbita.css?v=43'}));
  marco.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
}
if(catalog) iniciar(catalog);
