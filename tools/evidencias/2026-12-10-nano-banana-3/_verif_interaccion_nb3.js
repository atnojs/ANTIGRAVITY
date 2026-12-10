// Verificación de interacción real en Chrome (sin Playwright) vía CDP.
// Comprueba: chips pintados, selección de NANO BANANA 3 y modelo que viaja a la cola.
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
  const page = list.find((t) => t.type === 'page' && /flow_studio_hoola/.test(t.url)) || list.find((t) => t.type === 'page');
  if (!page) { console.log('No hay pestaña de la app'); process.exit(1); }
  console.log('Pestaña:', page.url);

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
  };

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'excepción en la página');
    return r.result.value;
  };

  // Doble de red: sesión abierta, worker conectado y captura de lo que va a la cola.
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const real = window.fetch;
      const json = (obj) => Promise.resolve(new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      // Sin trabajos pendientes de ejecuciones anteriores del test.
      try { sessionStorage.clear(); localStorage.clear(); } catch (e) {}
      window.__probe = { sent: [], errors: [] };
      window.addEventListener('error', (e) => window.__probe.errors.push(String(e.message)));
      window.fetch = (u, o) => {
        const url = String(u); const opts = o || {};
        if (url.includes('flow_queue.php')) {
          window.__probe.sent.push({ url, method: opts.method || 'GET', body: opts.body || '' });
          if (url.includes('action=request')) return json({ ok: true, ids: ['probe-1'] });
          if (url.includes('action=ping')) return json({ ok: true, lastSeen: Math.floor(Date.now() / 1000) });
          return json({ ok: true, jobs: [], results: [] });
        }
        if (url.includes('api.php')) return json({ ok: true, authenticated: true, configured: true, needsSetup: false });
        return real(u, o);
      };
    })();`,
  });
  await send('Page.reload', { ignoreCache: true });
  await sleep(3500);
  const chips = await evaluate(`Array.from(document.querySelectorAll('#modelChips .chip')).map(c => c.dataset.model + '|' + c.textContent.trim() + '|' + c.classList.contains('is-active'))`);
  console.log('\nCHIPS (' + chips.length + '):');
  chips.forEach((c) => console.log('  ' + c));

  const noteAfter = (id) => evaluate(`(() => {
    document.querySelector('#modelChips .chip[data-model="${id}"]').click();
    return { activo: document.querySelector('#modelChips .chip.is-active')?.dataset.model,
             pressed: document.querySelector('#modelChips .chip[data-model="${id}"]').getAttribute('aria-pressed'),
             nota: document.querySelector('#modelNote')?.textContent.trim() };
  })()`);

  const afterNB2 = await noteAfter('flow-nano-banana-2');
  const afterNB3 = await noteAfter('flow-nano-banana-3');
  const afterMB3 = await noteAfter('flow-nano-banana-3');
  const afterAPI = await noteAfter('mai-flash');
  console.log('\nCLIC EN LOS CHIPS:');
  console.log('  NANO BANANA 2  -> activo:', afterNB2.activo, '| pressed:', afterNB2.pressed, '| nota:', afterNB2.nota);
  console.log('  NANO BANANA 3  -> activo:', afterNB3.activo, '| pressed:', afterNB3.pressed, '| nota:', afterNB3.nota);
  console.log('  MAI FLASH      -> activo:', afterAPI.activo, '| pressed:', afterAPI.pressed, '| nota:', afterAPI.nota);
  console.log('  (la nota es la misma en NB2 y NB3: el aviso de Flow no se repinta al cambiar de modelo de Flow)');

  // Vuelve a NANO BANANA 3 y envía, capturando el cuerpo real de la petición.
  await noteAfter('flow-nano-banana-3');
  await evaluate(`(() => {
    const p = document.querySelector('#prompt');
    p.value = 'prueba de modelo';
    p.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#btnGenerate').click();
    return true;
  })()`);
  await sleep(3000);

  const errorsBefore = await evaluate(`JSON.stringify(window.__probe.errors)`);
  const sent = JSON.parse(await evaluate(`JSON.stringify(window.__probe.sent)`));
  console.log('\nPETICIONES CAPTURADAS:');
  sent.forEach((s) => {
    let body = {};
    try { body = JSON.parse(s.body || '{}'); } catch { /* sin json */ }
    console.log('  ' + s.method + ' ' + String(s.url).split('/apps/').pop() + (Object.keys(body).length ? '  model=' + JSON.stringify(body.model) + ' ratio=' + JSON.stringify(body.ratio) + ' action=' + JSON.stringify(body.action) : ''));
  });

  const req = sent.find((s) => { try { return JSON.parse(s.body || '{}').action === 'request'; } catch { return false; } });
  let modelSent = null;
  if (req) { try { modelSent = JSON.parse(req.body).model; } catch { /* nada */ } }
  const modal = await evaluate(`!document.querySelector('#accessModal').classList.contains('hidden')`);
  console.log('\nmodel enviado a la cola:', JSON.stringify(modelSent), '| modal de contraseña abierto:', modal);
  console.log('Errores JS antes de generar:', errorsBefore);

  const okChip = afterNB3.activo === 'flow-nano-banana-3' && afterNB3.pressed === 'true';
  const okPayload = modelSent === 'flow-nano-banana-3';
  const okErrors = JSON.parse(errorsBefore).length === 0;
  console.log('\nRESULTADO: chip=' + okChip + ' payload=' + okPayload + ' sinErrores=' + okErrors);
  ws.close();
  process.exit(okChip && okPayload && okErrors ? 0 : 1);
})().catch((e) => { console.log('ERROR: ' + e.message); process.exit(1); });
