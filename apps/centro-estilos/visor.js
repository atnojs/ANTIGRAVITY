const $=id=>document.getElementById(id);
const rgb=s=>s.match(/[\d.]+/g)?.map(Number);
function luz(v){
  return v.slice(0,3).reduce((sum,c,i)=>{
    const x=c/255;
    return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
}
function ratio(a,b){const x=luz(a),y=luz(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function fondos(el){
  const view=el.ownerDocument.defaultView;
  for(let n=el;n;n=n.parentElement){
    const s=view.getComputedStyle(n);
    if(s.backgroundImage!=='none'){
      const colores=s.backgroundImage.match(/rgba?\([^)]+\)/g)?.map(rgb)||[];
      if(!colores.length||colores.some(c=>c[3]<1)||s.backgroundImage.includes('url('))return [];
      return colores;
    }
    const c=rgb(s.backgroundColor);
    if(c?.[3]===0)continue;
    return c?.length===3?[c]:[];
  }
  return [];
}
function analizar(frame){
  const d=frame.contentDocument,v=frame.contentWindow;
  const issues=[],medidas=[];
  let vistos=0,dudosos=0;
  const query='button,a,label,input,select,textarea,p,h1,h2,h3,h4,b,small,span,strong,legend,[role=button],article,.card,.ag-panel,.space,.tile-card';
  for(const el of d.querySelectorAll(query)){
    if(el.offsetWidth<=1||el.offsetHeight<=1||el.closest('.sr-only,[hidden]'))continue;
    const s=v.getComputedStyle(el);
    if(s.visibility==='hidden'||s.opacity==='0')continue;
    const tag=el.tagName.toLowerCase(),nombre=(el.innerText||el.placeholder||el.getAttribute('aria-label')||tag).trim().slice(0,36);
    medidas.push([tag,el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight]);
    if(!el.matches('input,textarea,select')&&el.scrollWidth>el.clientWidth+3&&el.clientWidth&&['hidden','clip'].includes(s.overflowX)&&s.textOverflow!=='ellipsis')issues.push('Posible recorte · '+nombre);
    if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!el.matches('input,textarea,select'))continue;
    const fg=rgb(el.matches('input:placeholder-shown,textarea:placeholder-shown')?v.getComputedStyle(el,'::placeholder').color:s.color);
    const bg=fondos(el);
    if(!bg.length||!fg||fg[3]<1||s.opacity!=='1'){dudosos++;continue;}
    vistos++;
    const min=Math.min(...bg.map(c=>ratio(fg,c)));
    const size=parseFloat(s.fontSize);
    if(min<((size>=24||size>=18.66&&parseInt(s.fontWeight)>=700)?3:4.5))issues.push(min.toFixed(2)+':1 · '+nombre);
  }
  if(d.documentElement.scrollWidth>frame.clientWidth+2)issues.push('Desbordamiento horizontal de la página');
  return {issues,medidas,vistos,dudosos};
}
export function instalarVisor(get,preview,aviso){
  const principal=$('muestra'),visor=principal.parentElement;
  visor.insertAdjacentHTML('beforeend','<iframe id="antes" title="Referencia" sandbox="allow-same-origin" tabindex="-1"></iframe><div id="division" aria-hidden="true"></div>');
  const vista=visor.closest('.vista');
  vista.insertAdjacentHTML('afterbegin',`
    <div class="ce-linea ce-visor-tools">
      <select id="dispositivo" aria-label="Ancho de simulación"><option value="0">Adaptable</option><option value="1440">Escritorio</option><option value="768">Tableta</option><option value="390">Móvil</option></select>
      <label><input id="comparar" type="checkbox" checked> Comparar</label>
      <select id="tema-base" aria-label="Estilo a la izquierda"></select>
      <select id="tema-actual" aria-label="Estilo a la derecha"></select><button id="ampliar">Ampliar</button><button id="verificar">Verificar</button>
    </div>
    <div id="deslizar"><label>Antes <input type="range" min="0" max="100" value="50" id="corte" aria-label="Separación entre estilos"> Después</label></div>
    <div id="informe" hidden role="status"></div>`);
  const actualizar=()=>window.dispatchEvent(new Event('ce-repintar'));
  function dividir(){
    const n=$('corte').value;
    visor.style.setProperty('--pos',n+'%');
    const rect=principal.getBoundingClientRect();
    $('division').style.left=(rect.left-visor.getBoundingClientRect().left+rect.width*n/100)+'px';
  }
  new ResizeObserver(dividir).observe(principal);$('corte').oninput=dividir;dividir();
  const linea=$('division');
  function mover(e){
    const rect=principal.getBoundingClientRect();
    if(!rect.width)return;
    $('corte').value=100*(e.clientX-rect.left)/rect.width;
    dividir();
  }
  linea.onpointerdown=e=>{
    if(e.button!==0)return;
    linea.setPointerCapture(e.pointerId);
    mover(e);
  };
  linea.onpointermove=e=>{if(linea.hasPointerCapture(e.pointerId))mover(e);};
  new ResizeObserver(dividir).observe(visor);
  principal.addEventListener('ce-listo',dividir);
  $('comparar').onchange=()=>{
    for(const id of ['antes','deslizar','tema-base','division'])$(id).hidden=!$('comparar').checked;
    actualizar();
  };
  $('tema-base').onchange=actualizar;
  $('dispositivo').onchange=()=>{window.dispatchEvent(new Event('ce-ajustar'));actualizar();};
  $('ampliar').onclick=()=>{
    const full=vista.classList.toggle('ce-grande');
    document.body.classList.toggle('ce-sin-scroll',full);
    $('ampliar').textContent=full?'Cerrar':'Ampliar';
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vista.classList.contains('ce-grande'))$('ampliar').click();});
  principal.addEventListener('ce-listo',()=>{
    $('informe').hidden=true;
    const doc=principal.contentDocument;
    doc.addEventListener('scroll',()=>{if($('comparar').checked&&$('antes').contentDocument?.scrollingElement)$('antes').contentDocument.scrollingElement.scrollTop=doc.scrollingElement.scrollTop;});
    doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&vista.classList.contains('ce-grande'))$('ampliar').click();});
  });
  $('verificar').onclick=()=>{
    const panel=$('informe');
    if(!principal.contentDocument?.body)return aviso('Espera a que termine la simulación.');
    const {issues,medidas,vistos,dudosos}=analizar(principal);
    const estados=revisarEstados(principal);
    issues.push(...estados.avisos);
    if($('comparar').checked&&$('antes').contentDocument?.body){
      const base=analizar($('antes')).medidas;
      const diff=medidas.filter((m,i)=>!base[i]||m[0]!==base[i][0]||m.slice(1).some((n,j)=>Math.abs(n-base[i][j+1])>2)).length+Math.max(0,base.length-medidas.length);
      issues.push(diff?diff+' elementos difieren en posición o tamaño.':'Distribución coincidente con la referencia.');
    }
    panel.hidden=false;
    panel.textContent=vistos+' textos · '+estados.pruebas+' muestras de estados · '+estados.omitidas+' hojas no accesibles · '+dudosos+' requieren revisión visual. '+(issues.length?'':'Sin avisos en las muestras.');
    const lista=document.createElement('ul');
    for(const msg of new Set(issues)){const li=document.createElement('li');li.textContent=msg;lista.append(li);}
    panel.append(lista,'Estimación de la vista actual. Comprueba imágenes, transparencias, iconos y estados interactivos en la app real.');
  };
}

// Ejecutar solo en la copia inerte del visor. Las hojas externas inaccesibles
// quedan fuera del diagnóstico, igual que los píxeles de fotografías y vídeos.
function revisarEstados(frame){
  const d=frame.contentDocument, w=frame.contentWindow;
  const avisos=new Set(), hojas=[];
  let omitidas=0;
  function recorrer(rules){
    for(const rule of rules){
      if(rule.selectorText && /:(hover|active|focus-visible)\b/.test(rule.selectorText))hojas.push(rule);
      else if(rule.styleSheet||rule.cssRules){
        try{
          if(rule.media&&!w.matchMedia(rule.media.mediaText||'all').matches)continue;
          recorrer(rule.styleSheet?.cssRules||rule.cssRules);
        }catch{omitidas++;}
      }
    }
  }
  for(const sheet of d.styleSheets){
    try{if(!sheet.disabled)recorrer(sheet.cssRules);}catch{omitidas++;}
  }
  const controls=[...d.querySelectorAll('a,button,input,select,textarea,[role=button],.ag-tarjeta,.tile-card,.space__plaque')].filter(e=>e.offsetWidth&&e.offsetHeight).slice(0,100);
  const css=d.createElement('style');
  const stop=d.createElement('style');stop.textContent='*{transition:none!important}';
  d.head.append(stop,css);
  const original=controls.map(el=>[el.offsetWidth,el.offsetHeight]);
  let pruebas=0;
  try{
    for(const [pseudo,title] of [['hover','Ratón'],['active','Pulsado'],['focus-visible','Teclado']]){
      const reglas=hojas.filter(r=>r.selectorText.includes(':'+pseudo));
      const q=RegExp(':'+pseudo+'(?![-\\w])','g');
      css.textContent=reglas.map(r=>r.selectorText.replace(q,'[data-ce-estado]')+'{'+r.style.cssText+'}').join('\n');
      controls.forEach(el=>el.setAttribute('data-ce-estado',''));
      controls.forEach((el,i)=>{
        const s=w.getComputedStyle(el),bg=fondos(el),fg=rgb(s.color);
        const nombre=(el.innerText||el.getAttribute('aria-label')||el.tagName).trim().slice(0,36);
        if(bg.length&&fg&&fg[3]!==0){
          pruebas++;
          const minimo=Math.min(...bg.map(c=>ratio(fg,c)));
          if(minimo<3)avisos.add(title+' · contraste bajo en '+nombre);
        }
        if(Math.abs(original[i][0]-el.offsetWidth)>2||Math.abs(original[i][1]-el.offsetHeight)>2)avisos.add(title+' · cambia el tamaño de '+nombre);
      });
      controls.forEach(el=>el.removeAttribute('data-ce-estado'));
    }
  }finally{
    controls.forEach(el=>el.removeAttribute('data-ce-estado'));
    css.remove();stop.remove();
  }
  const cajas=controls.filter(el=>el.matches('button,a,input,select,textarea')).map(el=>[el,el.getBoundingClientRect()]);
  for(const [i,[el,a]] of cajas.entries()){
    for(const [otro,b] of cajas.slice(i+1)){
      if(el.contains(otro)||otro.contains(el))continue;
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>6)
        avisos.add('Posible solapamiento · '+(el.innerText||el.tagName).slice(0,24)+' / '+(otro.innerText||otro.tagName).slice(0,24));
    }
  }
  for(const icon of d.querySelectorAll('button svg,a svg,[role=img]')){
    if(!icon.getBoundingClientRect().width)continue;
    const bg=fondos(icon),s=w.getComputedStyle(icon),fg=rgb(s.stroke==='none'?s.color:s.stroke);
    if(fg&&bg.some(c=>ratio(fg,c)<3))avisos.add('Revisar icono · '+(icon.closest('button,a')?.getAttribute('aria-label')||'sin etiqueta'));
  }
  return {pruebas,omitidas,avisos:[...avisos]};
}