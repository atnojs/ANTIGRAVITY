// Geometría real a 3 anchos + capturas del selector con NANO BANANA 3 activo.
const http = require('http');
const fs = require('fs');
const path = require('path');
const get = (u) => new Promise((res, rej) => { http.get(u, (r) => { let d=''; r.on('data',c=>d+=c); r.on('end',()=>res(d)); }).on('error', rej); });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const BASE='http://127.0.0.1:8099/apps/';
const OUT=__dirname;
const APPS=['fusion_triple','flow_studio','unified-image-studio-hoola','color'];
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const list=JSON.parse(await get('http://127.0.0.1:9333/json/list'));
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);
  let id=0;const pending=new Map();
  const send=(m,p={})=>new Promise(res=>{const mid=++id;pending.set(mid,res);ws.send(JSON.stringify({id:mid,method:m,params:p}));});
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  ws.onmessage=(ev)=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);}};
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  await send('Page.enable');
  const results=[];
  for(const app of APPS){
    for(const [w,h,label] of [[1440,1100,'escritorio'],[768,1100,'tablet'],[390,900,'movil']]){
      await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<=480});
      await send('Page.navigate',{url:BASE+app+'/'});
      await sleep(app.startsWith('unified')?4200:2600);
      if(app.startsWith('unified') && w<=768){
        await ev(`document.querySelector('#railToggle')?.click()`);
        await sleep(500);
      }
      const lit=app==='flow_studio';
      const sel=lit?'[data-model="Nano Banana 3"]':'[data-model="flow-nano-banana-3"]';
      const m=await ev(`(() => {
        const b=document.querySelector(${JSON.stringify(sel)});
        if(b) b.click();
        const de=document.documentElement;
        const flow=[...document.querySelectorAll(${JSON.stringify(lit?'#modelChips [data-model]':'[data-model^="flow-"]')})];
        const btn=document.querySelector(${JSON.stringify(sel)});
        const group=btn ? btn.closest('.model-toggle-group') || btn.parentElement : null;
        const rects=flow.map(x=>{const r=x.getBoundingClientRect();return {id:x.dataset.model,l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom)}});
        const rows=new Set(rects.map(r=>r.t)).size;
        const out=rects.filter(r=>r.r>de.clientWidth+1||r.l<-1);
        return {scrollWidth:de.scrollWidth,clientWidth:de.clientWidth,overflow:Math.max(0,de.scrollWidth-de.clientWidth),rows,out,note:(document.querySelector('#modelNote')||{}).textContent?.trim()||'',group:group?{w:Math.round(group.getBoundingClientRect().width),h:Math.round(group.getBoundingClientRect().height)}:null,active:btn?btn.getAttribute('aria-pressed'):null};
      })()`);
      await sleep(400);
      const shot=await send('Page.captureScreenshot',{format:'png'});
      const file=`${app.replace(/[\\/]/g,'_')}-${label}.png`;
      fs.writeFileSync(path.join(OUT,file),Buffer.from(shot.data,'base64'));
      results.push({app,width:w,label,...m,file});
      console.log(`${app} ${label} ${w}: scroll=${m.scrollWidth}/${m.clientWidth} desborde=${m.overflow}px filas=${m.rows} grupo=${m.group?m.group.w+'x'+m.group.h:'-'} fuera=${m.out.length}`);
    }
  }
  await send('Emulation.clearDeviceMetricsOverride');
  fs.writeFileSync(path.join(OUT,'geometria.json'),JSON.stringify(results,null,2));
  ws.close();
})().catch(e=>{console.log('ERROR '+e.stack);process.exit(1);});
