// Capturas con viewport real (CDP) a 3 anchos + recorte del selector de modelos.
const http = require('http');
const fs = require('fs');
const path = require('path');
const get = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const out = 'D:\\Descargas\\_verif';
  let list = [];
  for (let i = 0; i < 60; i++) {
    try { list = JSON.parse(await get('http://127.0.0.1:9333/json/list')); } catch { /* arrancando */ }
    if (list.some((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url))) break;
    await sleep(250);
  }
  const page = list.find((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url));
  if (!page) { console.log('No hay pestaña'); process.exit(1); }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise((res) => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'excepción');
    return r.result.value;
  };
  const shot = async (file, clip) => {
    const params = { format: 'png', captureBeyondViewport: false };
    if (clip) params.clip = { ...clip, scale: 2 };
    const r = await send('Page.captureScreenshot', params);
    fs.writeFileSync(path.join(out, file), Buffer.from(r.data, 'base64'));
    console.log('  ' + file + ' -> ' + fs.statSync(path.join(out, file)).size + ' bytes');
  };

  await send('Page.enable');
  // Selecciona NANO BANANA 3 para que la captura muestre el modelo nuevo activo.
  for (const [w, h, label] of [[1440, 1180, 'escritorio'], [768, 1100, 'tablet'], [390, 844, 'movil']]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w <= 480 });
    await send('Page.reload', { ignoreCache: true });
    await sleep(2600);
    await evaluate(`document.querySelector('#modelChips .chip[data-model="flow-nano-banana-3"]')?.click()`);
    await sleep(600);
    console.log(label + ' ' + w + 'x' + h);
    await shot('captura-' + label + '.png');
  }

  // Recorte del selector (escritorio) con el modelo nuevo activo.
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1180, deviceScaleFactor: 1, mobile: false });
  await send('Page.reload', { ignoreCache: true });
  await sleep(2600);
  const box = await evaluate(`(() => {
    document.querySelector('#modelChips .chip[data-model="flow-nano-banana-3"]').click();
    const r = document.querySelector('#imageModelControl').getBoundingClientRect();
    return { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16 };
  })()`);
  await sleep(500);
  await shot('selector-modelos.png', box);
  await send('Emulation.clearDeviceMetricsOverride');
  ws.close();
  process.exit(0);
})().catch((e) => { console.log('ERROR: ' + e.message); process.exit(1); });
