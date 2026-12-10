// Recortes del selector con NANO BANANA 3 activo (evidencia visual).
const http=require('http');
const fs=require('fs');
const path=require('path');
const get=(u)=>new Promise((res,rej)=>{http.get(u,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(d));}).on('error',rej)});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const OUT=__dirname;
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const list=JSON.parse(await get('http://127.0.0.1:9333/json/list'));
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);
  let id=0;const p=new Map();
  const send=(m,pa={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:pa}))});
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  ws.onmessage=(e)=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m.result);p.delete(m.id)}};
  const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  await send('Page.enable');
  const jobs=[['fusion_triple',1440,'escritorio'],['fusion_triple',390,'movil'],['flow_studio',1440,'escritorio'],['flow_studio',390,'movil'],['unified-image-studio-hoola',1440,'escritorio'],['color',1440,'escritorio']];
  for(const [app,w,label] of jobs){
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:1000,deviceScaleFactor:1,mobile:w<=480});
    await send('Page.navigate',{url:'http://127.0.0.1:8099/apps/'+app+'/'});
    await sleep(app.startsWith('unified')?4200:2600);
    const box=await ev(`(async()=>{
      const b=document.querySelector('[data-model="flow-nano-banana-3"], [data-model="Nano Banana 3"]');
      if(b) b.click();
      await new Promise(r=>setTimeout(r,450));
      const host=document.querySelector('#model-selector, #modelSelector, .model-selector, #modelChips');
      if(!host) return null;
      host.scrollIntoView({block:'center'});
      await new Promise(r=>setTimeout(r,250));
      const r=host.getBoundingClientRect();
      return {x:Math.max(0,r.x+window.scrollX-10),y:Math.max(0,r.y+window.scrollY-10),width:r.width+20,height:r.height+20};
    })()`);
    if(!box){console.log('sin host '+app);continue;}
    const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...box,scale:2}});
    const file=`selector-${app.replace(/[\\/]/g,'_')}-${label}.png`;
    fs.writeFileSync(path.join(OUT,file),Buffer.from(shot.data,'base64'));
    console.log(file, box.width+'x'+box.height);
  }
  await send('Emulation.clearDeviceMetricsOverride');
  ws.close();
})().catch(e=>{console.log('ERROR '+e.stack);process.exit(1)});
