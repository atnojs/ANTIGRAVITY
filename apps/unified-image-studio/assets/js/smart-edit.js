import {state, LIMITS, on, getLayer, mutate, markDirty, addResource, makeImageLayer, selectLayer, imageFor} from './core.20261205.js?v=1';
import {renderer, paintStroke} from './render.js?v=20261225layers';
import {server, scheduleSave} from './persist.js?v=20261220u';
import {modelById, generate} from './ai.js?v=20261226queue1';
import {createFlowImage, statusFlowJobs} from './flow.js?v=20261222nb3';
import {canvasToBlob} from './exporter.js?v=20261225layers';
import {$, showLoading, hideLoading, toast, layerLabel, renderLayers, renderAssets, setEmptyState} from './ui.js?v=20261226queue1';

function surface(w,h) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  return c;
}
function copy(source) {
  const c=surface(source.width,source.height);
  c.getContext('2d').drawImage(source,0,0);
  return c;
}

// La máscara activa conserva mask.strokes para que sigan funcionando los proyectos anteriores.
function zones(layer) {
  const m=layer?.mask || {};
  const list=[...(m.others || [])];
  list.splice(m.active || 0,0,{strokes:m.strokes || [],inverted:!!m.inverted,prompt:m.prompt || '',object:!!m.object});
  return list;
}
function choose(layer,list,index) {
  const [zone]=list.splice(index,1);
  layer.mask={...layer.mask,...zone,object:!!zone.object,active:index,others:list,enabled:!!zone.strokes.length};
}
// Solo órdenes explícitas de vaciado. «Cristal transparente» sigue siendo una edición con IA.
function clearIntent(zone) {
  const text=zone.prompt.toLowerCase().trim().replace(/[.,;:!¡]/g,' ').replace(/\s+/g,' ').trim();
  return /^(?:(?:eliminar?|borrar?|quitar?) (?:lo pintado|la (?:zona|máscara|mascara)(?: pintada)?|la seleccion|la selección|el área pintada|el contenido)(?: y)? )?(?:(?:dejar|hacer|volver|deja|haz)(?:lo|la)? (?:la (?:zona|máscara|mascara)(?: pintada)? |lo pintado |el fondo )?)?(?:totalmente |completamente )?transparente$/.test(text);
}

function erase(canvas,mask) {
  const ctx=canvas.getContext('2d');
  ctx.save();
  ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(mask,0,0);
  ctx.restore();
}

function raster(zone,source) {
  const c=surface(source.width,source.height);
  const ctx=c.getContext('2d');
  if(zone.effective){
    const {x,y,mask}=zone.effective;
    ctx.putImageData(mask,x,y);
    return c;
  }
  for(const stroke of zone.strokes) paintStroke(ctx,stroke);
  if(zone.inverted) {
    ctx.globalCompositeOperation='xor';
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,c.width,c.height);
  }
  return c;
}
function reviewObject(zone,number,source,sendCodex,result=null){
  const guide=raster(zone,source), box=bounds(guide,false);
  if(!box)throw Error('Pinta la máscara '+number+' antes de detectar.');
  const {x,y,w,h}=box;
  if(!result && w*h>4200000)throw Error('Acota la máscara '+number+' alrededor del objeto para detectar con precisión.');
  const dlg=$('objectReview'), view=$('objectCanvas'), ctx=view.getContext('2d');
  const context=surface(source.width,source.height),cc=context.getContext('2d');
  for(const l of state.doc.layers){

    if(!l.visible || l.opacity<=0)continue;
    if(l.type==='image' && !imageFor(l.resourceId))throw Error('Espera a que cargue el contexto.');
    if(l.mask?.clip && l.mask.enabled && l.mask.strokes?.length){
      const part=surface(context.width,context.height),pc=part.getContext('2d');
      renderer.paintLayerOnto(pc,l);
      pc.globalCompositeOperation=l.mask.inverted?'destination-out':'destination-in';
      pc.drawImage(renderer.maskCanvasFor(l),0,0);
      cc.drawImage(part,0,0);
    }else renderer.paintLayerOnto(cc,l);
  }

  if(result) cc.drawImage(result,0,0);
  const alpha=source.getContext('2d').getImageData(x,y,w,h).data;
  const image=context.getContext('2d').getImageData(x,y,w,h);
  const limit=guide.getContext('2d').getImageData(x,y,w,h).data;
  let eligible=0;
  for(let k=3;k<limit.length;k+=4){
    if(!result)limit[k]=Math.round(limit[k]*alpha[k]/255);
    if(limit[k])eligible++;
  }
  if(!eligible)throw Error('La máscara no cubre contenido visible de la capa seleccionada.');
  const selected=new Uint8Array(w*h), overlay=ctx.createImageData(w,h);
  const tint=surface(w,h);
  const accept=$('objectAccept'), info=$('objectInfo'), tool=$('objectTool');
  view.width=w;view.height=h;
  view.style.width='min(100%, '+(42*w/h)+'dvh)';
  $('objectTitle').textContent='Máscara '+number+' · Revisar objeto';
  $('objectPrompt').textContent=zone.prompt || 'Hacer transparente';
  if(result){
    $('objectTitle').textContent='Revisa la capa antes de guardarla';
    tool.options[0].disabled=true;
  }
  let pending=false,worker,timer,drag=null,previous=null;
  function reset(){
    if(result){
      for(let i=0;i<selected.length;i++)selected[i]=limit[4*i+3]?1:0;
      tool.value='remove';
    }else{selected.fill(0);tool.value='pick';}
    draw();
  }
  function failed(){
    clearTimeout(timer);worker?.terminate();worker=null;pending=false;
    draw();
    info.textContent='No se pudo ejecutar MobileSAM. Vuelve a tocar el objeto o cancela. No se ha enviado nada.';
  }
  function detect(px,py){
    pending=true;accept.disabled=true;
    info.textContent='Detectando en este navegador… La primera vez se descargan 56 MB.';
    try{
      worker ||= new Worker(new URL('../sam/segment.mjs',import.meta.url),{type:'module'});
      worker.onerror=failed;
      timer=setTimeout(failed,90000);
      const radius=zone.guided?Math.ceil(Math.min(w,h)*.1):0;
      const left=radius?Math.max(0,px-radius):0,top=radius?Math.max(0,py-radius):0;
      const right=radius?Math.min(w,px+radius):w,bottom=radius?Math.min(h,py+radius):h;
      const side=Math.max(right-left,bottom-top)*2,scale=1024/side;
      const ox=(side-right-left)/2,oy=(side-bottom-top)/2;
      const ix=u=>Math.min(1023,Math.floor((u+ox+.5)*scale));
      const iy=v=>Math.min(1023,Math.floor((v+oy+.5)*scale));
      const tile=surface(1024,1024),tc=tile.getContext('2d');
      tc.drawImage(context,x-ox,y-oy,side,side,0,0,1024,1024);
      const rgba=tc.getImageData(0,0,1024,1024).data;
      worker.onmessage=({data})=>{
        clearTimeout(timer);
        if(data?.length!==1024*1024)return failed();
        pending=false;
        if(data[iy(py)*1024+ix(px)]){
          selected.fill(0);
          for(let row=top;row<bottom;row++)for(let col=left;col<right;col++){
            const i=row*w+col;
            selected[i]=limit[i*4+3] && data[iy(row)*1024+ix(col)]?1:0;
          }
        }
        draw();
        if(!data[iy(py)*1024+ix(px)] && selected.includes(1))info.textContent='No se identificó el nuevo punto. Se conserva la selección en cian.';
        else if(accept.disabled && !selected.includes(1))info.textContent='No se identificó la parte señalada. Toca otro punto o ajusta la máscara.';
      };
      worker.postMessage({rgba,box:[(ox+left)*scale,(oy+top)*scale,(ox+right)*scale,(oy+bottom)*scale],point:[ix(px),iy(py)]},[rgba.buffer]);
    }catch{failed();}
  }


  function draw(){
    let count=0;
    for(let i=0;i<selected.length;i++){
      const k=i*4;
      const allowed=limit[k+3]>0;
      overlay.data[k]=selected[i]?0:allowed?255:8;
      overlay.data[k+1]=selected[i]?227:allowed?196:16;
      overlay.data[k+2]=selected[i]?255:allowed?24:35;
      overlay.data[k+3]=selected[i]?145:result?0:allowed?78:172;
      if(selected[i])count++;
    }
    ctx.putImageData(image,0,0);
    tint.getContext('2d').putImageData(overlay,0,0);
    ctx.drawImage(tint,0,0);
    accept.disabled=!count || (count===source.width*source.height);
    if(zone.guided && count>eligible*.85){
      accept.disabled=true;
      info.textContent='La selección cubre casi toda la capa. Señala otro detalle o pinta una máscara más pequeña.';
      return;
    }
    if(result){
      info.textContent=accept.disabled?'Deja solo el cambio solicitado. Quita el fondo con el pincel.':'En cian se guardarán los píxeles con cambios. Quita lo que no pediste o cancela y usa Detectar objeto.';
      return;
    }
    info.textContent=count?'Solo se editará lo marcado en cian. Revisa el contorno.':
      zone.guided?'Toca el detalle que quieres editar. Para objetos grandes, cancela y pinta una máscara.':'Toca el objeto en amarillo o usa Pintar selección para marcarlo a mano.';
  }
  function point(e){
    const r=view.getBoundingClientRect();
    const px=Math.floor((e.clientX-r.left)*w/r.width),py=Math.floor((e.clientY-r.top)*h/r.height);
    if(px<0||py<0||px>=w||py>=h)return;
    if(tool.value==='pick'){
      const k=4*(py*w+px)+3;
      if(!limit[k]){
        info.textContent=!alpha[k]
          ?'Aquí la capa elegida es transparente. Toca el amarillo o cancela y elige la capa que contiene el objeto.'
          :'Aquí no hay máscara. Toca el amarillo o cancela y pinta también el interior del objeto.';
        return;
      }
      detect(px,py);
      return;
    }
    const radius=Number($('objectBrush').value);
    const [sx,sy]=previous||[px,py];
    const steps=Math.max(1,Math.ceil(Math.hypot(px-sx,py-sy)/radius));
    previous=[px,py];
    for(let step=1;step<=steps;step++){
      const cx=Math.round(sx+(px-sx)*step/steps),cy=Math.round(sy+(py-sy)*step/steps);
      for(let row=Math.max(0,cy-radius);row<=Math.min(h-1,cy+radius);row++)
        for(let col=Math.max(0,cx-radius);col<=Math.min(w-1,cx+radius);col++){
          const i=row*w+col;
          if((row-cy)**2+(col-cx)**2<=radius**2 && limit[i*4+3] && image.data[i*4+3])
            selected[i]=tool.value==='add'?1:0;
        }
    }
    draw();
  }
  view.onpointerdown=e=>{
    if(pending || (!result && tool.value==='remove' && accept.disabled && !selected.includes(1)))return;
    previous=null;drag=e.pointerId;view.setPointerCapture(drag);point(e);
  };
  view.onpointermove=e=>{if(e.pointerId===drag && tool.value!=='pick')point(e);};
  view.onlostpointercapture=()=>{drag=null;};
  $('objectReset').onclick=()=>{if(!pending)reset();};
  accept.toggleAttribute('data-uis-codex',sendCodex);
  accept.textContent=result?'Guardar solo lo marcado':sendCodex?'Confirmar y editar con Codex':'Usar silueta';
  reset();
  dlg.onkeydown=e=>e.stopPropagation();
  dlg.showModal();
  return new Promise(resolve=>{
    let result=null;
    $('objectCancel').onclick=()=>finishReview();
    dlg.oncancel=e=>{e.preventDefault();finishReview();};
    accept.onclick=()=>{
      if(accept.disabled)return;
      for(let i=0;i<selected.length;i++){
        const k=i*4;
        overlay.data[k]=overlay.data[k+1]=overlay.data[k+2]=255;
        overlay.data[k+3]=selected[i]?limit[k+3]:0;
      }
      result={x,y,mask:overlay};
      finishReview();
    };
    function finishReview(){
      clearTimeout(timer);worker?.terminate();
      dlg.close();
      view.onpointerdown=view.onpointermove=view.onlostpointercapture=null;
      tool.options[0].disabled=false;
      accept.onclick=$('objectReset').onclick=dlg.oncancel=null;
      view.width=view.height=1;
      resolve(result);
    };
  });
}


function bounds(canvas,margin) {
  const {width:w,height:h}=canvas;
  const ctx=canvas.getContext('2d');
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0;y<h;y+=128) {
    const data=ctx.getImageData(0,y,w,Math.min(128,h-y)).data;
    for(let i=3;i<data.length;i+=4) if(data[i]) {
      const px=i>>2,x=px%w,row=y+Math.floor(px/w);
      left=Math.min(left,x);top=Math.min(top,row);
      right=Math.max(right,x);bottom=Math.max(bottom,row);
    }
  }
  if(right<0) return null;
  const pad=margin ? Math.max(32,Math.ceil(Math.max(right-left,bottom-top)*.3)) : 0;
  const x=Math.max(0,left-pad),y=Math.max(0,top-pad);
  return {x,y,w:Math.min(w,right+1+pad)-x,h:Math.min(h,bottom+1+pad)-y};
}
function crop(canvas,{x,y,w,h}) {
  const c=surface(w,h);
  c.getContext('2d').drawImage(canvas,-x,-y);
  return c;
}
function drawCover(ctx,image,w,h) {
  const scale=Math.max(w/image.width,h/image.height);
  ctx.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// La cobertura del pincel determina el alfa, incluso con resultados semitransparentes.
function maskedPatch(patch,mask,source,x=0,y=0){
  const ctx=patch.getContext('2d');
  const pixels=ctx.getImageData(0,0,patch.width,patch.height);
  const coverage=mask.getContext('2d').getImageData(x,y,patch.width,patch.height).data;
  const original=source.getContext('2d').getImageData(x,y,patch.width,patch.height).data;
  const p=pixels.data;
  let count=0;
  for(let i=3;i<p.length;i+=4){
    const delta=Math.max(Math.abs(p[i-3]-original[i-3]),Math.abs(p[i-2]-original[i-2]),Math.abs(p[i-1]-original[i-1]));
    p[i]=p[i] && (delta>2 || !original[i]) ? coverage[i] : 0;
    if(p[i])count++;
  }
  if(!count)throw Error('No hay cambios visibles dentro de la selección.');
  ctx.putImageData(pixels,0,0);
}

async function approvePatch(output,source,tasks){
  const pixels=output.getContext('2d').getImageData(0,0,output.width,output.height);
  const zone={effective:{x:0,y:0,mask:pixels},prompt:tasks.map(t=>t.zone.prompt).join(' · ')};
  const reviewed=await reviewObject(zone,1,source,false,output);
  if(!reviewed)throw Error('Edición descartada sin guardar.');
  const {x,y,mask}=reviewed;
  const ctx=output.getContext('2d');
  const part=ctx.getImageData(x,y,mask.width,mask.height);
  for(let i=3;i<part.data.length;i+=4)part.data[i]=mask.data[i];
  ctx.clearRect(0,0,output.width,output.height);
  ctx.putImageData(part,x,y);
}
function zoneMap(mask){
  const c=copy(mask),ctx=c.getContext('2d');
  ctx.globalCompositeOperation='source-in';ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);
  return c.toDataURL();
}
async function request(config,task,source,mask,running) {
  const {box,ratio,prompt}=task;
  const input=crop(source,box);
  if(config.flow && mask && config.ref) {
    // Flow admite imágenes de referencia, pero no un canal de máscara separado.
    const guide=crop(mask,box), ink=guide.getContext('2d');
    ink.globalCompositeOperation='source-in';
    ink.fillStyle='#ff00d4';
    ink.fillRect(0,0,box.w,box.h);
    const ctx=input.getContext('2d');
    ctx.globalAlpha=.72;
    ctx.drawImage(guide,0,0);
  }
  const images=[input.toDataURL()];
  if(mask && (config.flow?!config.ref:modelById(config.model).provider!=='openai'))images.push(zoneMap(crop(mask,box)));
  if(config.ref) images.push(config.ref);
  // El agente teclea en Flow. Un salto de línea puede enviar la petición antes de tiempo.
  const options={model:config.model,prompt:config.flow?prompt.replace(/\s+/g,' ').trim():prompt,images};
  if(config.flow) {
    const [job]=await createFlowImage({...options,ratio,mode:config.maskLayer?'mask-part':'edit',count:1});
    if(!job?.id) throw Error('Flow no confirmó el trabajo.');
    if(!config.maskLayer)bindTarget(job.id,config.target);
    if(!running())return;
    let current=job,failures=0;
    const prefix=$('editProgress').textContent;
    const progress=text=>{if(running())$('loadingSecondary').textContent=prefix+' · '+text;};
    const started=Date.now();
    let deadline=Date.now()+35*60*1000;
    while(current.status!=='done') {
      if(['unknown','failed','cancelled'].includes(current.status)){
        const message=/wait_for_selector|Timeout 15000ms/.test(current.error||'')
          ? 'El agente no pudo abrir el editor de Google Flow. Revisa el agente del PC.'
          : current.error || 'Revisa el estado en Biblioteca.';
        throw Error(prefix+' · '+message+' Se conservan las máscaras.');
      }
      const seconds=Math.floor((Date.now()-started)/1000);
      progress((failures?'Reconectando con la cola':current.status==='queued'?'En cola · esperando al PC':'Procesando en Flow')+' · '+seconds+' s');
      if(Date.now()>deadline){
        if(!running() || !await config.reconnect(job.id,prefix) || !running())return;
        deadline=Date.now()+35*60*1000;
      }
      await pause(3000);
      if(!running()) return;
      try {
        const jobs=await statusFlowJobs([job.id]);
        const found=jobs.find(j=>j.id===job.id);
        if(!found)throw Error('No se encuentra el trabajo en la cola.');
        current=found;
        failures=0;
      } catch(e) {
        if(++failures>=4){
          if(!running())return;
          const again=await config.reconnect(job.id,prefix);
          if(!again || !running())return;
          failures=0;
        }
      }
    }
    while(running()){
      progress('Descargando el resultado');
      try{
        if(!current.url)throw Error('No hay archivo disponible.');
        const response=await fetch(current.url,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(60000)});
        if(!response.ok)throw Error('Descarga interrumpida.');
        return await createImageBitmap(await response.blob());
      }
      catch(e){
        if(!running() || !await config.reconnect(job.id,prefix))return;
      }
    }
    return;
  }
  if(mask && modelById(config.model).provider==='openai') {
    const c=surface(box.w,box.h),ctx=c.getContext('2d');
    ctx.fillRect(0,0,c.width,c.height);
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(mask,-box.x,-box.y);
    options.mask=c.toDataURL();
  }
  const job=await generate({...options,aspect:ratio,resolution:config.resolution,kind:'edit'});
  if(!job?.image) throw Error(job?.error || 'No se recibió la imagen.');
  const img=new Image();
  img.src=job.image.startsWith('data:')?job.image:'data:'+(job.mimeType||'image/png')+';base64,'+job.image;
  await img.decode();
  return img;
}

const targets = new Map();
export function bindTarget(id,target){
  if(!target)return;
  targets.set(id,target);
  try{localStorage.setItem('uis:origin:'+id,JSON.stringify(target));}catch{}
}
export function resultOrigin(id,doc){
  let target=targets.get(id);
  if(!target)try{target=JSON.parse(localStorage.getItem('uis:origin:'+id));}catch{}
  if(!doc || target?.doc!==doc.id)return null;
  const layer=doc.layers.find(l=>l.id===target.layer);
  if(!layer)throw Error('La capa de origen ya no existe.');
  return layer;
}
export function selectedSource(layer){
  if(!layer?.visible || layer.locked || (layer.type==='image' && !imageFor(layer.resourceId)))
    throw Error('Selecciona una capa visible, cargada y desbloqueada.');
  const before=renderer.compositeToCanvas({includeLayers:false,background:'transparent'});

  renderer.paintLayerOnto(before.getContext('2d'),layer);
  if(layer.mask?.clip && layer.mask.enabled && layer.mask.strokes?.length){
    const ctx=before.getContext('2d');ctx.globalCompositeOperation=layer.mask.inverted?'destination-out':'destination-in';
    ctx.drawImage(renderer.maskCanvasFor(layer),0,0);ctx.globalCompositeOperation='source-over';
  }
  return before;
}

export function bindSmartEdit({ratioFor,fitBox,closePanels,refreshLibrary}) {
  const scope=$('editScope'), prompt=$('inpaintPrompt'), dlg=$('editReview');
  const flowChoices=document.createElement('div');
  flowChoices.className='model-provider-column';
  flowChoices.setAttribute('role','group');
  flowChoices.setAttribute('aria-label','Modelos de Flow para editar');
  flowChoices.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:8px 0';
  const selector=$('editModel');
  selector.labels[0].before(flowChoices);
  function syncEditModel(){
    for(const btn of flowChoices.children){
      const on=btn.value===state.ui.model;
      btn.classList.toggle('is-active',on);
      btn.setAttribute('aria-pressed',String(on));
    }
  }
  for(const option of selector.options){
    const m=modelById(option.value);
    if(m.provider!=='flow')continue;
    const btn=document.createElement('button');
    btn.type='button';btn.className='model-toggle';btn.value=m.id;
    btn.textContent=m.label;btn.style.whiteSpace='normal';
    btn.onclick=()=>{selector.value=m.id;selector.dispatchEvent(new Event('change'));ui();};
    flowChoices.append(btn);
  }
  selector.addEventListener('uis-model',()=>queueMicrotask(ui));
  for(const id of ['inpaintBtn','editAllZones','codexAll','codexEdit']){
    Object.assign($(id).style,{whiteSpace:'normal',height:'auto',minHeight:'34px',overflowWrap:'anywhere'});
  }
  const masked=()=>scope.value==='mask';
  const single=()=>scope.value==='layer';
  let pendingTarget=null,pending=null,ref='',busy=false,run=0,preview=null,wholePrompt='',projectId;
  const ui=()=>{
    if(projectId!==state.project?.id) {
      projectId=state.project?.id;
      wholePrompt=$('zoneFallback').value='';

      $('editCount').value='1';
      $('editRefClear').click();
    }
    const layer=getLayer(), list=zones(layer), active=layer?.mask?.active||0;
    const usable=layer?.visible && !layer.locked && layer.opacity>0;
    $('maskControls').hidden=!masked();
    $('objectMode').disabled=!usable || busy;
    $('objectMode').value=list[active].object?'object':'area';
    for(const [id,value] of [['areaChoice','area'],['objectChoice','object']]){
      const btn=$(id),on=$('objectMode').value===value;
      btn.classList.toggle('is-active',on);
      btn.setAttribute('aria-pressed',String(on));
      btn.disabled=!usable || busy;
      btn.onclick=()=>{ $('objectMode').value=value; $('objectMode').onchange(); };
    }
    $('areaNote').hidden=!!list[active].object;
    $('objectTip').hidden=!list[active].object;
    $('maskStatus').textContent=!usable?'Selecciona una capa visible y desbloqueada.':layerLabel(layer)+' · '+(list[active].strokes.length ? (state.ui.showMask ? (list[active].inverted?'Selección invertida en cian.':'En cian se ve la máscara activa.'):'Vista de máscara oculta.'):'Pulsa Pintar y arrastra sobre la imagen.');
    const bar=$('zoneList');
    bar.replaceChildren();
    list.forEach((zone,i)=>{
      const b=document.createElement('button');
      b.className='btn btn-sm btn-ghost';
      b.textContent='Máscara '+(i+1)+(zone.strokes.length && zone.prompt.trim()?' ✓':'');
      b.title=zone.prompt || 'Sin instrucción';
      b.setAttribute('aria-pressed',String(i===active));
      b.disabled=!usable;
      b.onclick=()=>{if(i!==active) changeZones('seleccionar máscara',(_,z)=>i);};
      bar.append(b);
    });
    const current=list[active];
    $('splitStroke').hidden=!usable || current.inverted || current.strokes.at(-1)?.mode==='erase' ||
      current.strokes.filter(stroke=>stroke.mode!=='erase').length<2;
    $('zoneAdd').disabled=!usable;
    $('zoneRemove').disabled=!usable || list.length===1;
    $('zonePromptLabel').textContent=current.strokes.length?'Cambio en la máscara '+(active+1):'Describe el cambio';
    prompt.disabled=masked() && !usable;
    const value=masked()?list[active].prompt:wholePrompt;
    if(prompt.value!==value) prompt.value=value;

    $('cutZone').disabled=busy || !usable || !list[active].strokes.length;
    const count=Number($('editCount').value);
    const clear=false;
    syncEditModel();
    const editProvider=modelById(state.ui.model);
    const action=editProvider.provider==='flow'?'Editar con Flow · '+editProvider.label:'Editar con '+editProvider.label;
    const target=masked()?'máscara '+(active+1):'edición';
    $('inpaintBtn').textContent=(clear?'Revisar transparencia · ':action+' · ')+target;
    $('editCost').textContent=(masked()?'Solo máscara '+(active+1)+' · ':'')+
      (clear?'Sin IA':count+(count===1?' solicitud':' solicitudes'));
    const all=$('editAllZones');
    all.hidden=!masked() || list.length<2;
    all.disabled=busy || !usable;
    if(!all.hidden) all.textContent=action+' · '+list.length+' máscaras · '+count*list.length+' envíos de IA';
    $('inpaintBtn').disabled=busy || (scope.value==='all'?!state.doc?.layers.some(l=>l.visible && l.opacity>0):!usable);
    $('flowEdit').disabled=!state.doc;
    $('codexEdit').disabled=$('inpaintBtn').disabled || Boolean(pending);
    $('codexEdit').textContent=masked()?'Editar con Codex · máscara '+(active+1):'Editar con Codex';
    $('codexAll').hidden=all.hidden;
    $('codexAll').disabled=all.disabled || Boolean(pending);
    $('codexGenerate').disabled=busy || Boolean(pending);
  };
  function changeZones(label,fn) {
    const layer=getLayer();
    if(!layer?.visible || layer.locked) return;
    const list=zones(layer);
    const index=fn(layer.mask?.active||0,list);
    renderer.invalidateMask(layer.id);
    mutate(label,()=>choose(layer,list,index));
    if(!state.ui.showMask) $('toggleMaskBtn').click();
    renderLayers();
    renderer.requestRender('zones');
    ui();
  }
  $('objectMode').onchange=()=>changeZones('alcance de máscara',(i,z)=>{
    z[i].object=$('objectMode').value==='object';
    return i;
  });
  $('splitStroke').onclick=()=>changeZones('separar último trazo',(i,z)=>{
    const current=z[i], last=current.strokes.at(-1);
    z[i]={...current,strokes:current.strokes.slice(0,-1)};
    return z.push({strokes:[last],inverted:false,prompt:''})-1;
  });
  $('zoneAdd').onclick=()=>changeZones('añadir máscara',(_,z)=>z.push({strokes:[],inverted:false,prompt:''})-1);
  $('zoneRemove').onclick=()=>changeZones('eliminar máscara',(i,z)=>{z.splice(i,1);return Math.min(i,z.length-1);});
  prompt.oninput=()=>{
    const l=getLayer();
    if(!masked()) {wholePrompt=prompt.value;return;}
    if(!l) return;
    l.mask ||= {enabled:false,strokes:[]};
    l.mask.prompt=prompt.value;
    markDirty();scheduleSave('zone-prompt');
    ui();
  };
  $('editCount').onchange=ui;
  $('editRefFile').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';
    if(!f) return;
    try {
      if(f.size>20*1024*1024) throw Error('La referencia supera 20 MB.');
      const img=await createImageBitmap(f);
      const scale=Math.min(1,1536/Math.max(img.width,img.height));
      const c=surface(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
      ref=c.toDataURL('image/webp',.93);
      $('editRefPreview').src=ref;$('editRefPreview').hidden=false;
      $('editRefClear').hidden=false;$('editRefRole').hidden=false;
      $('editRefPick').textContent='Cambiar referencia';
    } catch(e) {toast(e.message,'error');}
  };
  $('editRefPick').onclick=()=>$('editRefFile').click();
  $('editRefClear').onclick=()=>{
    ref=''; $('editRefPreview').removeAttribute('src');
    $('editRefPreview').hidden=$('editRefClear').hidden=$('editRefRole').hidden=true;
    $('editRefPick').textContent='+ Imagen de referencia';
  };
  for(const event of ['doc:change','selection:change','layers:change','tool:change','history:change']) on(event,ui);
  ui();

  function review(before,tasks,mode,label,total,withRef) {
    const plan=$('editPlan'),c=$('editCompare'),ctx=c.getContext('2d');
    const scale=Math.min(1,1400/Math.max(before.width,before.height));
    c.width=Math.max(1,Math.round(before.width*scale));
    c.height=Math.max(1,Math.round(before.height*scale));
    ctx.drawImage(before,0,0,c.width,c.height);
    plan.replaceChildren();
    const colors=['#28eaff','#fc88cc','#facc15','#61e8a9','#b79bff'];
    for(const [i,t] of tasks.entries()){
      const color=colors[i%colors.length];
      if(mode==='mask'){
        const overlay=raster(t.zone,before),o=overlay.getContext('2d');
        o.globalCompositeOperation='source-in';o.fillStyle=color;o.fillRect(0,0,overlay.width,overlay.height);
        ctx.globalAlpha=.6;ctx.drawImage(overlay,0,0,c.width,c.height);ctx.globalAlpha=1;
      }
      const line=document.createElement('p');
      line.style.borderLeft='4px solid '+color;
      line.textContent=(mode==='mask' && t.clear?'Máscara '+t.number+' · ':'')+t.prompt;
      plan.append(line);
    }
    $('editHeading').textContent='Revisar edición · '+label;
    $('editProgress').textContent=total+' '+(total===1?'solicitud':'solicitudes')+' en total. '+(withRef?'Se enviará la referencia. ':'')+'Puede consumir cuota. Mantén esta pestaña abierta.';
    if(tasks.some(t=>t.clear)) {
      $('editProgress').textContent=(total ? total+(total===1?' solicitud':' solicitudes')+' de IA. ' : 'Sin IA ni consumo de cuota. ')+'Al aplicar, se ocultará solo la capa seleccionada y se añadirá una copia con transparencia.';
    }
    $('editSend').textContent=total?'Generar':'Ver resultado';
    $('editVariants').replaceChildren();
    $('editApply').hidden=true;$('editSend').hidden=false;
    $('editDismiss').textContent='Volver a editar';
    $('editView').hidden=false;
    dlg.querySelector('.edit-slider').hidden=true;
    dlg.showModal();
    return new Promise(resolve=>{
      const cancel=()=>resolve(false);
      dlg.addEventListener('close',cancel,{once:true});
      $('editSend').onclick=()=>{
        dlg.removeEventListener('close',cancel);
        $('editSend').hidden=true;
        $('editApply').hidden=false;
        $('editHeading').textContent='Edición inteligente';
        plan.replaceChildren();
        dlg.querySelector('.edit-slider').hidden=false;
        resolve(true);
      };
    });
  }
  function compare() {
    if(!preview?.results.length) return;
    const c=$('editCompare'),ctx=c.getContext('2d');
    const x=Math.round(c.width*Number($('editSplit').value)/100);
    ctx.clearRect(0,0,c.width,c.height);
    ctx.drawImage(preview.before,0,0,c.width,c.height);
    ctx.save();ctx.beginPath();ctx.rect(x,0,c.width-x,c.height);ctx.clip();
    ctx.clearRect(0,0,c.width,c.height);
    ctx.drawImage(preview.results[preview.index].after,0,0,c.width,c.height);
    ctx.restore();
    if(x>0 && x<c.width){ctx.fillStyle='#22eaff';ctx.fillRect(x-1,0,2,c.height);}
  }
  $('editSplit').oninput=compare;
  dlg.oncancel=e=>{if(busy)e.preventDefault();};
  dlg.onclose=()=>{preview=null; $('editCompare').width=1;};
  $('editDismiss').onclick=()=>{
    if(busy) {
      run++;busy=false;hideLoading();
      $('editProgress').textContent='Se detuvieron los siguientes envíos. El que ya salió puede terminar y consumir cuota.';
      finish();
    } else dlg.close();
  };
  function finish() {
    busy=false;
    $('editDismiss').textContent='Cerrar';
    $('editApply').disabled=!preview?.results.length;
    ui();
  }
  $('editApply').onclick=async()=>{
    if(!preview || busy) return;
    const {doc,layer,results,index,mode,label,stamp}=preview;
    const same=()=>state.doc===doc && doc.updatedAt===stamp && (!layer || getLayer(layer.id)===layer);
    if(!same()){toast('El proyecto ha cambiado. No se aplicó la edición.','warn');dlg.close();return;}
    $('editApply').disabled=true;
    try {
      const blob=results[index].blob;
      if(!same()) throw Error('Ha cambiado el documento.');
      const name='Edición · '+label+' · '+(index+1);
      const resource=addResource({name:name+'.png',mime:'image/png',blob,width:doc.width,height:doc.height});
      const next=makeImageLayer({name,resourceId:resource.id,x:0,y:0,w:doc.width,h:doc.height});
      state.ui.beforeImage=renderer.snapshotImage();
      mutate('aplicar edición',()=>{
        if(mode!=='all') {
          if(preview.cut) layer.visible=false;
          doc.layers.splice(doc.layers.indexOf(layer)+1,0,next);
        } else doc.layers.push(next);
      });
      if(preview.cut){
        $('exportTransparent').checked=true;
        document.querySelector('#exportFormat [data-format="image/png"]')?.click();
      }
      selectLayer(next.id);renderLayers();renderAssets();setEmptyState(false);
      renderer.requestRender('smart-edit');scheduleSave('smart-edit');
      dlg.close();closePanels();toast('Edición añadida como capa. Ctrl+Z deshace el cambio.','ok');
    }catch(e){$('editProgress').textContent=e.message;$('editApply').disabled=false;}
  };
  $('inpaintBtn').onclick=()=>prepare(false);
  $('cutZone').onclick=()=>prepare(true);
  $('editAllZones').onclick=()=>prepare(false,true);
  
  function codexBatch(button,jobs){
    return new Promise((resolve,reject)=>{
      const images=[];
      function end(error){
        button.removeEventListener('uis-result',receive);
        $('stopCodex').hidden=true;
        $('stopCodex').onclick=null;
        if(error)reject(error);else resolve(images);
      }
      function receive(event){
        const m=JSON.parse(event.detail);
        if(m.error)return end(Error(m.error));
        if(m.index!==images.length)return;
        images.push(m.image);
        if(images.length===jobs.length)end();
        else $('loadingSecondary').textContent='Petición '+(images.length+1)+' de '+jobs.length;
      }
      button.addEventListener('uis-result',receive);
      $('stopCodex').hidden=false;
      $('stopCodex').onclick=()=>{
        document.dispatchEvent(new Event('uis-cancel'));
        end(Error('Cancelado. Se descartará el resultado local.'));
      };
      if(button.dispatchEvent(new CustomEvent('uis-request',{bubbles:true,cancelable:true,detail:JSON.stringify(jobs)})))
        end(Error('Activa la extensión Flow Studio · Codex local 1.2 en Chrome.'));
    });
  }
  async function saveCodex(){
    showLoading('Guardando en Biblioteca…','Espera a que termine el guardado.');
    await server.call('codex.save',pending,{timeout:60000});
    bindTarget(pending.id,pendingTarget);
    pending=null;
    document.querySelector('#libraryFilter [data-filter="all"]:not([aria-pressed="true"])')?.click();
    document.querySelector('.mode-btn[data-mode="library"]').click();
    await refreshLibrary();
    toast('Imagen de Codex guardada en Biblioteca.','ok');
  }
  async function codex(button,source,tasks,mode,reference,target=null){
    if(busy)return;
    busy=true;
    try{
      if(!server.available || !server.writable)throw Error('Inicia sesión para guardar en Biblioteca.');
      const jobs=[];
      const ratio=source?ratioFor(source.width,source.height):$('aspectSelect').value;
      const original=source?.toDataURL();
      const maskLayer=mode==='mask' && !tasks.some(t=>t.clear);
      const after=source && (maskLayer?surface(source.width,source.height):copy(source));
      for(const task of tasks){
        if(task.clear){erase(after,raster(task.zone,source));continue;}
        const images=source?[original]:[];
        if(mode==='mask'){
          if(reference)throw Error('Para usar Codex con máscara, retira la referencia adicional.');
          images.push(zoneMap(raster(task.zone,source)));
        }else if(reference)images.push(reference);
        if(!task.prompt.trim() || task.prompt.length>1200)throw Error('Codex necesita una instrucción de hasta 1200 caracteres por envío.');
        if(images.some(url=>url.length>16000000))throw Error('Reduce el tamaño de la imagen para Codex.');
        jobs.push({prompt:task.prompt,ratio,mode:source?'edit':'generate',images});
      }
      showLoading('Codex · '+(source?'Edición':'Generación'),jobs.length?'Petición 1 de '+jobs.length:'Aplicando transparencia localmente…');
      const results=jobs.length?await codexBatch(button,jobs):[];
      if(source){
        for(const task of tasks){
          if(task.clear)continue;
          const img=new Image();
          img.src=results.shift();
          await img.decode();
          const patch=surface(source.width,source.height), ctx=patch.getContext('2d');
          ctx.drawImage(img,0,0,patch.width,patch.height);
          if(mode==='mask') maskedPatch(patch,raster(task.zone,source),source);
          if(mode==='layer'){
            ctx.globalCompositeOperation='destination-in';
            ctx.drawImage(source,0,0);
          }
          if(mode==='mask'){
            const data=ctx.getImageData(0,0,patch.width,patch.height).data;
            const base=source.getContext('2d').getImageData(0,0,patch.width,patch.height).data;
            let changed=false;
            for(let k=0;k<data.length;k+=4){
              if(data[k+3] && (base[k+3]<255 || Math.abs(data[k]-base[k])>2 ||
                Math.abs(data[k+1]-base[k+1])>2 || Math.abs(data[k+2]-base[k+2])>2)){
                changed=true;break;
              }
            }
            if(!changed)throw Error('Codex no modificó la máscara '+task.number+'. No se guardó una edición parcial.');
          }
          if(mode!=='mask')after.getContext('2d').clearRect(0,0,source.width,source.height);
          after.getContext('2d').drawImage(patch,0,0);
        }
      }
      pendingTarget=target;
      if(maskLayer){
        hideLoading();
        await approvePatch(after,source,tasks);
      }
      pending={id:crypto.randomUUID().replaceAll('-','').slice(0,16),image:source?after.toDataURL():results[0],ratio,
        prompt:tasks.map(t=>mode==='mask'?'Máscara '+t.number+': '+t.zone.prompt:t.prompt).join(' · '),mode:maskLayer?'mask':source?'edit':'generate'};
      await saveCodex();
    }catch(error){toast(error.message,'warn');}
    finally{hideLoading();busy=false;retry.style.display=pending?'inline-flex':'none';ui();}
  }
  const retry=document.createElement('div');
  const again=document.createElement('button'),download=document.createElement('button');
  again.type=download.type='button';
  again.className=download.className='btn btn-primary';
  again.textContent='Reintentar guardado de Codex';
  download.textContent='Descargar PNG y cerrar';
  retry.append(again,download);
  download.onclick=()=>{
    if(!pending || busy)return;
    const link=document.createElement('a');
    link.download=pending.id+'.png';link.href=pending.image;link.click();
    pending=null;retry.style.display='none';ui();
  };
  $('toastStack').before(retry);
  retry.style.cssText='display:none;flex-wrap:wrap;gap:6px;max-width:95vw;position:fixed;bottom:18px;left:12px;z-index:10000';
  again.onclick=async()=>{
    if(!pending || busy)return;
    busy=true;retry.style.display='none';
    try{await saveCodex();}catch(e){toast(e.message,'error');}
    finally{hideLoading();busy=false;retry.style.display=pending?'inline-flex':'none';ui();}
  };
  $('codexEdit').onclick=e=>prepare(false,false,e.currentTarget);
  $('codexAll').onclick=e=>prepare(false,true,e.currentTarget);
  $('codexGenerate').onclick=e=>{
    if(busy)return;
    if(state.ui.refs.length || (state.ui.useCanvasRef && state.doc?.layers.length) || $('seriesLines').value.trim())
      return toast('Generar con Codex admite una imagen a partir de texto, sin referencias ni series.','warn');
    const text=$('promptInput').value.trim();
    if(!text)return toast('Describe la imagen que quieres generar.','warn');
    const prompt=[text,$('genKeep').value && 'Conserva: '+$('genKeep').value,$('genAvoid').value && 'Evita: '+$('genAvoid').value].filter(Boolean).join('\n');
    void codex(e.currentTarget,null,[{prompt}],'generate');
  };
  async function prepare(forceClear,allZones=false,button=null){
    if(busy) return;
    const doc=state.doc,layer=getLayer(),mode=scope.value;
    if(!doc) return;
    if(doc.layers.length>=LIMITS.maxLayers){toast('No queda espacio para otra capa.','warn');return;}
    const active=layer?.mask?.active || 0;
    const selected=masked()?zones(layer):[{prompt:prompt.value}];
    const list=structuredClone(allZones?selected:[selected[masked()?active:0]]);
    if(masked() && !forceClear)for(const z of list)if(!z.prompt.trim())z.prompt=$('zoneFallback').value.trim();
    if(!forceClear && !allZones && !list[0].strokes.length){
      list[0].object=true;
      list[0].inverted=true;
      list[0].guided=true;
    }
    if(!forceClear && list.some(clearIntent))return toast('Para vaciar una selección usa Hacer transparente esta máscara.','warn');
    const isClear=()=>forceClear;
    const cut=list.some(isClear);
    const variants=list.every(isClear)?1:Number($('editCount').value);
    const model=modelById(state.ui.model);
    const config={maskLayer:mode==='mask' && !cut,model:state.ui.model,flow:!button && model.provider==='flow',ref,resolution:Number($('editResolution').value)};

    const id=++run;
    const stamp=doc.updatedAt;
    const running=()=>id===run && state.doc===doc;
    try {
      const scoped=mode!=='all';
      if(scoped && (!layer?.visible || layer.locked))throw Error('Selecciona una capa visible y desbloqueada.');
      const target=scoped?{doc:doc.id,layer:layer.id}:null;
      const relevant=doc.layers.filter(l=>l.visible);
      if(relevant.some(l=>l.type==='image' && !imageFor(l.resourceId))) throw Error('Espera a que se carguen todas las imágenes visibles.');
      config.target=target;
      const selectedPixels=selectedSource(layer);
      const before=forceClear?selectedPixels:renderer.compositeToCanvas({includeLayers:true,background:'transparent'});
      if(mode==='mask'){
        let reviewedPixels=0;
        const lastObject=list.findLastIndex(z=>z.object);
        for(const [i,zone] of list.entries()){
          if(!zone.object)continue;
          const number=(allZones?i:active)+1;
          if(!isClear(zone) && !zone.prompt.trim())throw Error('Escribe la instrucción de la máscara '+number+'.');
          if(!zone.guided && !zone.strokes.length)throw Error('Pinta la máscara '+number+' antes de detectar.');
          const sendCodex=!!button && i===lastObject;
          zone.effective=await reviewObject(zone,number,selectedPixels,sendCodex);
          if(sendCodex)button=$('objectAccept');
          if(!zone.effective || !running())return;
          reviewedPixels+=zone.effective.mask.data.length/4;
          if(reviewedPixels>16000000)throw Error('Hay demasiados píxeles para revisar a la vez. Edita las máscaras por separado.');
          if(getLayer()!==layer || stamp!==doc.updatedAt)throw Error('Ha cambiado la capa. Revisa la máscara de nuevo.');
        }
      }
      const tasks=list.map((zone,i)=>{
        const number=(allZones?i:active)+1;
        if(!isClear(zone) && !zone.prompt.trim()) throw Error(masked()?'Escribe la instrucción de la máscara '+number+'.':'Describe qué quieres cambiar.');
        let box={x:0,y:0,w:doc.width,h:doc.height};
        if(masked() || single()) {
          box=bounds(single()?before:raster(zone,before),masked());
          if(!box) throw Error(single()?'La capa está vacía.':'Pinta la máscara '+number+' antes de continuar.');
        }
        if(isClear(zone)) return {zone,clear:true,number,prompt:'Borrar los píxeles de la máscara y dejar transparencia real.'};
        const ratio=ratioFor(box.w,box.h);
        box=fitBox(box,ratio);
        const instruction=[masked() && 'Máscara '+number+':',zone.prompt.trim(),
          zone.effective && 'Edita únicamente el objeto indicado dentro de la silueta confirmada. Conserva su entorno y los demás objetos.',
          masked() && (button || (config.flow?!ref:model.provider!=='openai')) && 'Imagen 2: mapa de la única máscara editable en blanco sobre negro. Edita solo el blanco en la imagen 1, sin reproducir el mapa.',
          ref && 'Edita la primera imagen. Usa la '+(masked() && !config.flow && model.provider!=='openai'?'tercera':'segunda')+' solo como referencia de '+$('editRefRole').value+'.',
          masked() && config.flow && ref && 'La marca magenta de la primera imagen delimita la única máscara editable. Sustituye la marca por el cambio solicitado. Ajusta el motivo completo dentro de esa silueta, sin dejar magenta ni bordes. Conserva el estilo del entorno.',
          masked() && 'Modifica solo lo pedido. Conserva intactos fondo, entorno y elementos no indicados incluso dentro del blanco. Mantén el encuadre y la posición de los elementos.'].filter(Boolean).join('\n');
        if(instruction.length>(button?1200:config.flow?1500:11800)) throw Error('Acorta las instrucciones de la máscara '+number+'. No se ha enviado nada.');
        return {zone,number,box,ratio,prompt:instruction};
      });
      if(button)return await codex(button,before,tasks,mode,ref,target);
      if(!list.every(isClear) && (!server.available || !server.writable)) throw Error('Inicia sesión con el candado de la barra superior para editar con IA.');
      ui();
      const total=tasks.filter(t=>!t.clear).length*variants;
      const label=total?model.label:'Transparencia';
      const ok=await review(before,tasks,mode,label,total,!!ref);
      if(!ok || !running() || stamp!==doc.updatedAt || layer!==getLayer()){finish();return;}
      busy=true;ui();
      function loading(){
        showLoading($('editProgress').textContent,'Preparando solicitud…');
        const stop=$('stopFlow');
        stop.textContent='Detener siguientes envíos';
        stop.hidden=false;
        stop.onclick=()=>$('editDismiss').click();
      }
      config.reconnect=(jobId,prefix)=>new Promise(resolve=>{
        hideLoading();
        $('editProgress').textContent=prefix+' · No se ha podido confirmar el resultado. Consulta el mismo trabajo sin volver a generarlo. '+jobId;
        const retry=$('editSend');
        retry.textContent='Recuperar resultado';retry.hidden=false;
        const stop=$('editDismiss');
        function finishRetry(again){
          stop.removeEventListener('click',cancel);
          retry.hidden=true;retry.onclick=null;
          if(again){$('editProgress').textContent=prefix;loading();}
          resolve(again);
        }
        function cancel(){finishRetry(false);}
        stop.addEventListener('click',cancel);
        retry.onclick=()=>finishRetry(true);
      });
      preview={before,doc,layer,mode,label,cut,stamp,index:0,results:[]};
      $('editVariants').replaceChildren();$('editApply').disabled=true;
      $('editDismiss').textContent='Detener siguientes envíos';
      $('editApply').textContent=cut?'Aplicar copia con transparencia':'Añadir como capa';
      $('editSplit').value=cut || mode==='mask'?0:50;$('editView').hidden=true;
      let libraryWarning='';
      for(let v=0;v<variants;v++) {
        const after=copy(before), output=surface(doc.width,doc.height);
        for(const [i,task] of tasks.entries()){
          if(!running()) return;
          $('editProgress').textContent=model.label+' · Variante '+(v+1)+' de '+variants+' · '+(mode==='mask'?'Máscara '+task.number:'Procesando imagen');
          const mask=mode==='mask'?raster(task.zone,before):null;
          if(task.clear){erase(after,mask);continue;}
          loading();
          const image=await request(config,task,before,mask,running);
          if(!running()){image?.close?.();return;}
          const {x,y,w,h}=task.box;
          const patch=surface(w,h),ctx=patch.getContext('2d');
          drawCover(ctx,image,w,h);image.close?.();
          if(mask) maskedPatch(patch,mask,before,x,y);
          if(mode==='layer'){
            ctx.globalCompositeOperation='destination-in';
            ctx.drawImage(before,-x,-y);
          }
          output.getContext('2d').drawImage(patch,x,y);
          if(mode==='layer') after.getContext('2d').clearRect(0,0,after.width,after.height);
          after.getContext('2d').drawImage(patch,x,y);
        }
        if(config.maskLayer){
          hideLoading();
          await approvePatch(output,before,tasks);
          after.getContext('2d').clearRect(0,0,after.width,after.height);
          after.getContext('2d').drawImage(before,0,0);
          after.getContext('2d').drawImage(output,0,0);
        }
        if(!cut)showLoading('Preparando capa transparente','Codificando PNG…');
        const blob=await canvasToBlob(cut?after:output,'image/png');
        if(!running()) return;
        if(config.flow && config.maskLayer){
          // Las respuestas del proveedor son recortes. Solo esta unión es una capa.
          $('editProgress').textContent='Guardando la capa transparente en Biblioteca…';
          showLoading('Guardando en Biblioteca…','Capa transparente');
          try{
            const jobId=crypto.randomUUID().replaceAll('-','').slice(0,16);
            bindTarget(jobId,target);
            const payload={
              id:jobId,
              image:output.toDataURL('image/png'),mode:'mask',ratio:ratioFor(doc.width,doc.height),
              prompt:tasks.map(t=>'Máscara '+t.number+': '+t.zone.prompt).join(' · ')
            };
            try{await server.call('flow.mask.save',payload,{timeout:60000});}
            catch(e){
              if(!running())return;
              showLoading('Comprobando el guardado…','Mismo identificador, sin generar de nuevo');
              await server.call('flow.mask.save',payload,{timeout:60000});
            }
          }catch(e){libraryWarning=' No se pudo confirmar el guardado en Biblioteca. Puedes añadir la capa al proyecto.';}
          if(!running())return;
        }
        const thumb=surface($('editCompare').width,$('editCompare').height);
        thumb.getContext('2d').drawImage(after,0,0,thumb.width,thumb.height);
        preview.results.push({blob,after:thumb});
        $('editView').hidden=false;
        const btn=document.createElement('button');btn.className='btn btn-sm btn-ghost';
        btn.textContent='Variante '+(v+1);
        btn.onclick=()=>{
          preview.index=v;
          for(const b of $('editVariants').children)b.setAttribute('aria-pressed',String(b===btn));
          compare();
        };
        $('editVariants').append(btn);btn.click();
      }
      $('editProgress').textContent=cut?'El damero indica transparencia. Exporta en PNG para conservarla.':'Compara y elige qué variante añadir. El original se conserva.'+libraryWarning;
    }catch(e){
      if(id!==run)return;
      if(dlg.open)$('editProgress').textContent=e.message;
      else toast(e.message,'warn');
    }finally{
      if(id===run) {
        if(preview)hideLoading();
        finish();
        if(!list.every(isClear) && config.flow && dlg.open) void refreshLibrary();
      }
    }
  };
  return ui;
}
