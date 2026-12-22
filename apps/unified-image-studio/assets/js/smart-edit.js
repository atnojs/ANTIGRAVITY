import {state, LIMITS, on, getLayer, mutate, markDirty, addResource, makeImageLayer, selectLayer, imageFor} from './core.20261205.js?v=1';
import {renderer, paintStroke} from './render.js?v=20261220u';
import {server, scheduleSave} from './persist.js?v=20261220u';
import {modelById, generate} from './ai.js?v=20261222nb3';
import {createFlowImage, statusFlowJobs, fetchFlowBlob} from './flow.js?v=20261222nb3';
import {canvasToBlob} from './exporter.js?v=20261220u';
import {$, toast, renderLayers, renderAssets, setEmptyState} from './ui.js?v=20261222nb3';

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

// La zona activa conserva mask.strokes para que sigan funcionando los proyectos anteriores.
function zones(layer) {
  const m=layer?.mask || {};
  const list=[...(m.others || [])];
  list.splice(m.active || 0,0,{strokes:m.strokes || [],inverted:!!m.inverted,prompt:m.prompt || ''});
  return list;
}
function choose(layer,list,index) {
  const [zone]=list.splice(index,1);
  layer.mask={...layer.mask,...zone,active:index,others:list,enabled:!!zone.strokes.length};
}
// Solo órdenes explícitas de vaciado. «Cristal transparente» sigue siendo una edición con IA.
function clearIntent(zone) {
  const text=zone.prompt.toLowerCase().trim().replace(/[.,;:!¡]/g,' ').replace(/\s+/g,' ').trim();
  return /^(?:(?:eliminar?|borrar?|quitar?) (?:lo pintado|la zona(?: pintada)?|la seleccion|la selección|el área pintada|el contenido)(?: y)? )?(?:(?:dejar|hacer|volver|deja|haz)(?:lo|la)? (?:la zona |lo pintado |la zona pintada |el fondo )?)?(?:totalmente |completamente )?transparente$/.test(text);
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
  for(const stroke of zone.strokes) paintStroke(ctx,stroke);
  if(zone.inverted) {
    ctx.globalCompositeOperation='xor';
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,c.width,c.height);
  }
  return c;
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
async function request(config,task,source,mask,running) {
  const {box,ratio,prompt}=task;
  const input=crop(source,box);
  if(config.flow && mask) {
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
  if(config.ref) images.push(config.ref);
  // El agente teclea en Flow. Un salto de línea puede enviar la petición antes de tiempo.
  const options={model:config.model,prompt:config.flow?prompt.replace(/\s+/g,' ').trim():prompt,images};
  if(config.flow) {
    const [job]=await createFlowImage({...options,ratio,mode:'edit',count:1});
    if(!job?.id) throw Error('Flow no confirmó el trabajo.');
    let current=job,failures=0;
    const deadline=Date.now()+35*60*1000;
    while(current.status!=='done') {
      if(['unknown','failed','cancelled'].includes(current.status)) throw Error(current.error || 'Revisa el estado en Biblioteca.');
      if(Date.now()>deadline) throw Error('Consulta el resultado pendiente en Biblioteca.');
      await pause(3000);
      if(!running()) return;
      try {
        const jobs=await statusFlowJobs([job.id]);
        current=jobs.find(j=>j.id===job.id);
        if(!current) throw Error('No se encuentra el trabajo en la cola.');
        failures=0;
      } catch(e) {
        current=job;
        if(++failures>=4) throw Error('No se pudo consultar Flow. Revisa Biblioteca antes de repetir.');
      }
    }
    return createImageBitmap(await fetchFlowBlob(current));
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

export function bindSmartEdit({ratioFor,fitBox,closePanels,refreshLibrary}) {
  const scope=$('editScope'), prompt=$('inpaintPrompt'), dlg=$('editReview');
  const masked=()=>scope.value==='mask';
  const single=()=>scope.value==='layer';
  let ref='',busy=false,run=0,preview=null,wholePrompt='',projectId;
  const ui=()=>{
    if(projectId!==state.project?.id) {
      projectId=state.project?.id;
      wholePrompt='';
      $('keepPrompt').value=$('avoidPrompt').value='';
      $('editCount').value='1';
      $('editRefClear').click();
    }
    const layer=getLayer(), list=zones(layer), active=layer?.mask?.active||0;
    const usable=layer?.visible && !layer.locked && layer.opacity>0;
    $('maskControls').hidden=!masked();
    $('wholeHint').hidden=masked();
    $('wholeHint').textContent=single() ? (usable ? 'Solo se envía «'+layer.name+'». Se mantiene su transparencia y se oculta el original al aceptar.' : 'Selecciona una capa visible y desbloqueada.') : 'Se envían todas las capas visibles. El resultado se añade encima.';
    $('maskStatus').textContent=!usable?'Selecciona una capa visible y desbloqueada.':layer.name+' · '+(list[active].strokes.length ? (state.ui.showMask ? (list[active].inverted?'Selección invertida en cian.':'En cian se ve la zona activa.'):'Vista de máscara oculta.'):'Pulsa Pintar y arrastra sobre la imagen.');
    const bar=$('zoneList');
    bar.replaceChildren();
    list.forEach((zone,i)=>{
      const b=document.createElement('button');
      b.className='btn btn-sm btn-ghost';
      b.textContent='Zona '+(i+1)+(zone.strokes.length && zone.prompt.trim()?' ✓':'');
      b.title=zone.prompt || 'Sin instrucción';
      b.setAttribute('aria-pressed',String(i===active));
      b.disabled=!usable;
      b.onclick=()=>{if(i!==active) changeZones('seleccionar zona',(_,z)=>i);};
      bar.append(b);
    });
    const current=list[active];
    $('splitStroke').hidden=!usable || current.inverted || current.strokes.at(-1)?.mode==='erase' ||
      current.strokes.filter(stroke=>stroke.mode!=='erase').length<2;
    $('zoneAdd').disabled=!usable;
    $('zoneRemove').disabled=!usable || list.length===1;
    $('zonePromptLabel').textContent=masked()?'2 · Cambio en la zona '+(active+1):'2 · Describe el cambio';
    prompt.disabled=masked() && !usable;
    const value=masked()?list[active].prompt:wholePrompt;
    if(prompt.value!==value) prompt.value=value;

    $('cutZone').disabled=busy || !usable || !list[active].strokes.length;
    const count=Number($('editCount').value);
    const clear=masked() && clearIntent(list[active]);
    const target=masked()?'zona '+(active+1):'edición';
    $('inpaintBtn').textContent=(clear?'Revisar transparencia · ':'3 · Preparar ')+target;
    $('editCost').textContent=(masked()?'Solo zona '+(active+1)+' · ':'')+
      (clear?'Sin IA':count+(count===1?' solicitud':' solicitudes'));
    const all=$('editAllZones');
    all.hidden=!masked() || list.length<2;
    all.disabled=busy || !usable;
    if(!all.hidden) all.textContent='Preparar las '+list.length+' zonas · '+count*list.filter(z=>!clearIntent(z)).length+' envíos de IA';
    $('inpaintBtn').disabled=busy || (scope.value==='all'?!state.doc?.layers.some(l=>l.visible && l.opacity>0):!usable);
    $('flowEdit').disabled=!state.doc;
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
  $('splitStroke').onclick=()=>changeZones('separar último trazo',(i,z)=>{
    const current=z[i], last=current.strokes.at(-1);
    z[i]={...current,strokes:current.strokes.slice(0,-1)};
    return z.push({strokes:[last],inverted:false,prompt:''})-1;
  });
  $('zoneAdd').onclick=()=>changeZones('añadir zona',(_,z)=>z.push({strokes:[],inverted:false,prompt:''})-1);
  $('zoneRemove').onclick=()=>changeZones('eliminar zona',(i,z)=>{z.splice(i,1);return Math.min(i,z.length-1);});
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
      line.textContent=(mode==='mask'?'Zona '+(t.number || i+1)+' · ':'')+t.prompt;
      plan.append(line);
    }
    $('editHeading').textContent='Revisar edición · '+label;
    $('editProgress').textContent=total+' '+(total===1?'solicitud':'solicitudes')+' en total. '+(withRef?'Se enviará la referencia. ':'')+'Puede consumir cuota. Mantén esta pestaña abierta.';
    if(tasks.some(t=>t.clear)) {
      $('editProgress').textContent=(total ? total+(total===1?' solicitud':' solicitudes')+' de IA. ' : 'Sin IA ni consumo de cuota. ')+'Al aplicar, se ocultarán las capas visibles y se añadirá una copia con transparencia. Las originales se conservan.';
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
      run++;busy=false;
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
        if(preview.cut) {
          for(const original of doc.layers) original.visible=false;
          doc.background={type:'transparent',color:'#ffffff'};
          doc.layers.push(next);
        } else if(mode==='layer') {
          layer.visible=false;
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
  async function prepare(forceClear,allZones=false){
    if(busy) return;
    const doc=state.doc,layer=getLayer(),mode=scope.value;
    if(!doc) return;
    if(doc.layers.length>=LIMITS.maxLayers){toast('No queda espacio para otra capa.','warn');return;}
    const active=layer?.mask?.active || 0;
    const selected=masked()?zones(layer):[{prompt:prompt.value}];
    const list=structuredClone(allZones?selected:[selected[masked()?active:0]]);
    const isClear=zone=>masked() && (forceClear || clearIntent(zone));
    const cut=list.some(isClear);
    const variants=list.every(isClear)?1:Number($('editCount').value);
    const model=modelById(state.ui.model);
    const config={model:state.ui.model,flow:model.provider==='flow',ref,resolution:Number($('editResolution').value)};
    const keep=$('keepPrompt').value.trim(),avoid=$('avoidPrompt').value.trim();
    const id=++run;
    const running=()=>id===run && state.doc===doc;
    try {
      const relevant=single()?[layer]:doc.layers.filter(l=>l.visible);
      if(relevant.some(l=>l.type==='image' && !imageFor(l.resourceId))) throw Error('Espera a que se carguen todas las imágenes visibles.');
      const before=renderer.compositeToCanvas({includeLayers:!single(),background:cut && doc.background?.type==='color'?doc.background.color:'transparent'});
      if(single()) {
        renderer.paintLayerOnto(before.getContext('2d'),layer);
        if(layer.mask?.clip && layer.mask.enabled){
          const ctx=before.getContext('2d');ctx.globalCompositeOperation='destination-in';
          ctx.drawImage(renderer.maskCanvasFor(layer),0,0);ctx.globalCompositeOperation='source-over';
        }
      }
      const tasks=list.map((zone,i)=>{
        const number=(allZones?i:active)+1;
        if(!isClear(zone) && !zone.prompt.trim()) throw Error(masked()?'Escribe la instrucción de la zona '+number+'.':'Describe qué quieres cambiar.');
        let box={x:0,y:0,w:doc.width,h:doc.height};
        if(masked() || single()) {
          box=bounds(single()?before:raster(zone,before),masked());
          if(!box) throw Error(single()?'La capa está vacía.':'Pinta la zona '+number+' antes de continuar.');
        }
        if(isClear(zone)) return {zone,clear:true,number,prompt:'Borrar los píxeles de la máscara y dejar transparencia real.'};
        const ratio=ratioFor(box.w,box.h);
        box=fitBox(box,ratio);
        const instruction=[zone.prompt.trim(),keep && 'Conserva: '+keep+'.',avoid && 'Evita: '+avoid+'.',
          ref && 'Edita la primera imagen. Usa la segunda solo como referencia de '+$('editRefRole').value+'.',
          masked() && config.flow && 'La marca magenta de la primera imagen delimita la única zona editable. Sustituye la marca por el cambio solicitado. Ajusta el motivo completo dentro de esa silueta, sin dejar magenta ni bordes. Conserva el estilo del entorno.',
          masked() && 'Mantén el encuadre y la posición de los elementos.'].filter(Boolean).join('\n');
        if(instruction.length>(config.flow?1500:11800)) throw Error('Acorta las instrucciones de la zona '+number+'. No se ha enviado nada.');
        return {zone,number,box,ratio,prompt:instruction};
      });
      if(!list.every(isClear) && (!server.available || !server.writable)) throw Error('Inicia sesión con el candado de la barra superior para editar con IA.');
      ui();
      const total=tasks.filter(t=>!t.clear).length*variants;
      const label=total?model.label:'Transparencia';
      const ok=await review(before,tasks,mode,label,total,!!ref);
      if(!ok || !running()){finish();return;}
      busy=true;ui();
      preview={before,doc,layer,mode,label,cut,stamp:doc.updatedAt,index:0,results:[]};
      $('editVariants').replaceChildren();$('editApply').disabled=true;
      $('editDismiss').textContent='Detener siguientes envíos';
      $('editApply').textContent=cut?'Aplicar copia con transparencia':'Añadir como capa';
      $('editSplit').value=cut || mode==='mask'?0:50;$('editView').hidden=true;
      for(let v=0;v<variants;v++) {
        const after=copy(before), output=surface(doc.width,doc.height);
        for(const [i,task] of tasks.entries()){
          if(!running()) return;
          $('editProgress').textContent=model.label+' · Variante '+(v+1)+' de '+variants+' · '+(mode==='mask'?'Zona '+task.number:'Procesando imagen');
          const mask=mode==='mask'?raster(task.zone,before):null;
          if(task.clear){erase(after,mask);continue;}
          const image=await request(config,task,before,mask,running);
          if(!running()){image?.close?.();return;}
          const {x,y,w,h}=task.box;
          const patch=surface(w,h),ctx=patch.getContext('2d');
          drawCover(ctx,image,w,h);image.close?.();
          if(mask || mode==='layer'){
            ctx.globalCompositeOperation='destination-in';
            ctx.drawImage(mask || before,-x,-y);
          }
          output.getContext('2d').drawImage(patch,x,y);
          if(mode==='layer') after.getContext('2d').clearRect(0,0,after.width,after.height);
          after.getContext('2d').drawImage(patch,x,y);
        }
        const blob=await canvasToBlob(cut?after:output,'image/png');
        if(!running()) return;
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
      $('editProgress').textContent=cut?'El damero indica transparencia. Exporta en PNG para conservarla.':'Compara y elige qué variante añadir. El original se conserva.';
    }catch(e){
      if(id!==run)return;
      if(dlg.open)$('editProgress').textContent=e.message;
      else toast(e.message,'warn');
    }finally{
      if(id===run) {
        finish();
        if(!list.every(isClear) && config.flow && dlg.open) void refreshLibrary();
      }
    }
  };
  return ui;
}
