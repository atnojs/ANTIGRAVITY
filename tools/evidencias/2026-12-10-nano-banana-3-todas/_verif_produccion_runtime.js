// Captura y comprobación del selector NANO BANANA 3 en PRODUCCIÓN.
const http = require('http');
const fs = require('fs');
const path = require('path');
const get = (u) => new Promise((res, rej) => { http.get(u, (r) => { let d=''; r.on('data',c=>d+=c); r.on('end',()=>res(d)); }).on('error', rej); });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const OUT = __dirname;
(async () => {
  const list = JSON.parse(await get('http://127.0.0.1:9333/json/list'));
  const page = list.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const p = new Map();
  const send = (m, pa = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: pa })); });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m.result); p.delete(m.id); } };
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable');
  const apps = ['fusion_triple', 'flow_studio', 'unified-image-studio-hoola'];
  const results = [];
  for (const app of apps) {
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'https://atnojs.es/apps/' + app + '/?cb=' + Date.now() });
    await sleep(5000);
    const data = await ev(`(async () => {
      const b = document.querySelector('[data-model="flow-nano-banana-3"], [data-model="Nano Banana 3"]');
      if (b) b.click();
      await new Promise(r => setTimeout(r, 500));
      const host = document.querySelector('#model-selector, #modelSelector, .model-selector, #modelChips');
      const r = host ? host.getBoundingClientRect() : null;
      return {
        flow: [...document.querySelectorAll('[data-model^="flow-"]')].map(x => x.textContent.trim()),
        active: [...document.querySelectorAll('[data-model].active, [data-model].is-active, [data-model][aria-pressed="true"]')].map(x => x.dataset.model),
        note: document.querySelector('#modelNote')?.textContent || '',
        box: r ? { x: Math.max(0, r.x + scrollX - 10), y: Math.max(0, r.y + scrollY - 10), width: r.width + 20, height: r.height + 20 } : null
      };
    })()`);
    if (data.box) {
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...data.box, scale: 2 } });
      fs.writeFileSync(path.join(OUT, 'produccion-selector-' + app + '.png'), Buffer.from(shot.data, 'base64'));
    }
    results.push({ app, ...data, box: undefined });
    console.log(app, 'flow=' + data.flow.length, 'active=' + data.active.join(','), 'note=' + (data.note.includes('Nano Banana 3') ? 'NB3' : '-'));
  }
  fs.writeFileSync(path.join(OUT, 'produccion-runtime.json'), JSON.stringify(results, null, 2));
  ws.close();
})().catch(e => { console.log('ERROR ' + e.stack); process.exit(1); });
