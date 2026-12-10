// Comprueba el fallback: un chip sin entrada en MODELS debe caer al modelo por
// defecto (Flow · Nano Banana 2 Lite), no al primero del catálogo.
const http = require('http');
const get = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const list = JSON.parse(await get('http://127.0.0.1:9333/json/list'));
  const page = list.find((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (m, p = {}) => new Promise((res) => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method: m, params: p })); });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'excepción');
    return r.result.value;
  };
  await send('Page.enable');
  await send('Page.reload', { ignoreCache: true });
  await sleep(3000);
  const res = await evaluate(`(() => {
    window.__agModelGateBypass = true;  // salta la compuerta para poder pulsar un chip protegido
    const out = {};
    for (const id of ['openai-image-2-6-sunburst', 'mai-flash', 'flux-quality']) {
      document.querySelector('#modelChips .chip[data-model="' + id + '"]').click();
      out[id] = {
        activo: document.querySelector('#modelChips .chip.is-active')?.dataset.model,
        nota: document.querySelector('#modelNote')?.textContent.trim(),
      };
    }
    return out;
  })()`);
  console.log('Chips sin entrada en el catálogo (fallback):');
  Object.entries(res).forEach(([id, v]) => console.log('  ' + id + '\n    activo: ' + v.activo + '\n    nota:   ' + v.nota));
  const ok = Object.values(res).every((v) => /Nano Banana 2 Lite/.test(v.nota));
  console.log('\nRESULTADO: ' + (ok ? 'FALLBACK AL MODELO POR DEFECTO OK' : 'FALLO: muestra otro modelo'));
  ws.close(); process.exit(ok ? 0 : 1);
})().catch((e) => { console.log('ERROR ' + e.message); process.exit(1); });
