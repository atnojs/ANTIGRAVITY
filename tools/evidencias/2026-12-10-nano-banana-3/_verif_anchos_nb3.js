// Mide el desbordamiento horizontal a 3 anchos y comprueba si el chip nuevo influye.
const http = require('http');
const get = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let list = [];
  for (let i = 0; i < 60; i++) {
    try { list = JSON.parse(await get('http://127.0.0.1:9333/json/list')); } catch { /* arrancando */ }
    if (list.some((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url))) break;
    await sleep(250);
  }
  const page = list.find((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url));
  if (!page) { console.log('No hay pestaña de la app'); process.exit(1); }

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

  const measure = `(() => {
    const de = document.documentElement;
    const chips = document.querySelector('#modelChips .chips');
    const row = document.querySelector('#modelChips .chips').parentElement;
    return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth,
             chipsScroll: chips ? chips.scrollWidth : 0, chipsClient: chips ? chips.clientWidth : 0,
             overflowOffenders: Array.from(document.querySelectorAll('body *'))
               .filter(el => el.getBoundingClientRect().right > de.clientWidth + 1)
               .slice(0, 6).map(el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ' right=' + Math.round(el.getBoundingClientRect().right)) };
  })()`;

  for (const [w, h, label] of [[1440, 1180, 'escritorio'], [768, 1100, 'tablet'], [390, 1500, 'movil']]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w <= 480 });
    await sleep(600);
    const conChip = await evaluate(measure);
    const sinChip = await evaluate(`(() => {
      const chip = document.querySelector('#modelChips .chip[data-model="flow-nano-banana-3"]');
      const parent = chip.parentElement; const next = chip.nextSibling;
      chip.remove();
      const de = document.documentElement;
      const out = { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth };
      parent.insertBefore(chip, next);
      return out;
    })()`);
    console.log(`\n${label} ${w}x${h}`);
    console.log(`  con chip: scrollWidth=${conChip.scrollWidth} clientWidth=${conChip.clientWidth} => desborde=${Math.max(0, conChip.scrollWidth - conChip.clientWidth)}px`);
    console.log(`  sin chip: scrollWidth=${sinChip.scrollWidth} => desborde=${Math.max(0, sinChip.scrollWidth - sinChip.clientWidth)}px`);
    console.log(`  fila de chips: ${conChip.chipsScroll}px de contenido en ${conChip.chipsClient}px`);
    if (conChip.overflowOffenders.length) console.log('  elementos que se salen:', conChip.overflowOffenders.join(' | '));
  }
  await send('Emulation.clearDeviceMetricsOverride');
  ws.close();
  process.exit(0);
})().catch((e) => { console.log('ERROR: ' + e.message); process.exit(1); });
