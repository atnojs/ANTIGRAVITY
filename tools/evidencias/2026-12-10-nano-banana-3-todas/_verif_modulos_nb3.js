// Comprueba que cada módulo /assets/js/ se carga UNA sola vez (regla §8-bis).
// Requiere Chrome CDP 9333 y servidor 8099.
const http = require('http');
const fs = require('fs');
const path = require('path');
const get = (u) => new Promise((res, rej) => { http.get(u, (r) => { let d=''; r.on('data',c=>d+=c); r.on('end',()=>res(d)); }).on('error', rej); });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const OUT = path.join(__dirname, 'modulos.json');
(async () => {
  const list = JSON.parse(await get('http://127.0.0.1:9333/json/list'));
  const page = list.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const all = [];
  for (const app of ['unified-image-studio', 'unified-image-studio-hoola']) {
    await send('Page.navigate', { url: 'http://127.0.0.1:8099/apps/' + app + '/' });
    await sleep(5000);
    const out = await ev(`(async () => {
      const b = document.querySelector('[data-model="flow-nano-banana-3"]');
      if (b) b.click();
      await new Promise(r => setTimeout(r, 500));
      const urls = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.includes('/assets/js/'));
      const byPath = {};
      for (const u of urls) {
        const p = new URL(u).pathname;
        byPath[p] = (byPath[p] || 0) + 1;
      }
      return { byPath, dup: Object.entries(byPath).filter(([, n]) => n > 1), note: document.querySelector('#modelNote')?.textContent || '', active: [...document.querySelectorAll('#modelSelector .model-toggle[aria-pressed="true"]')].map(x => x.dataset.model) };
    })()`);
    all.push({ app, ...out });
    console.log(app, 'módulos=' + Object.keys(out.byPath).length, 'duplicados=' + JSON.stringify(out.dup), 'note=' + (out.note.includes('Nano Banana 3') ? 'NB3' : out.note.slice(0, 40)), 'activo=' + out.active.join(','));
  }
  fs.writeFileSync(OUT, JSON.stringify(all, null, 2));
  const ko = all.filter(a => a.dup.length).length;
  console.log('Resultado: ' + (ko ? 'REWORK (' + ko + ' apps con módulos duplicados)' : 'OK, cada módulo una sola vez'));
  ws.close();
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('ERROR ' + e.stack); process.exit(1); });
