// Verificación runtime de NANO BANANA 3 en todas las apps con selector.
// Requiere: Chrome con --remote-debugging-port=9333 y el repo servido en 127.0.0.1:8099.
const http = require('http');
const fs = require('fs');
const path = require('path');

const get = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(d)); }).on('error', rej);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://127.0.0.1:8099/apps/';

const APPS = [
  'fusion_triple', 'dibujo_lineas_copia', 'imagenes_ia/combinar_imagenes',
  'unified-image-studio', 'unified-image-studio-hoola', 'flow_studio', 'flow_studio_hoola',
  'angulos_de_camara', 'banco_de_imagenes', 'clonador', 'color', 'creador_memes',
  'crear_historias', 'decorar_habitacion', 'dibujo_lineas', 'editar_generar',
  'editar_generar_1', 'escenario_modelo', 'estilizador_prompt', 'estudio_imagenes',
  'fotos_antonio', 'galletas_infografias', 'generador_ia', 'generador_ia_flux',
  'generar_ai_studio', 'generar_imagene_personalizadas', 'imagenes_ia/ajustes_imagen',
  'imagenes_ia/copiar_estilo', 'imagenes_ia/estilo_json', 'infografia-referencia',
  'json', 'outfit', 'prompts_predeterminados', 'protocolo_gemini_web', 'vestir_modelo'
];

const PREP = {
  banco_de_imagenes: `(async () => {
    const cat = document.querySelector('.accordion-options') ? null : [...document.querySelectorAll('button')].find(b => /Gastronomía y Hostelería/.test(b.innerText));
    if (cat) cat.click();
    await new Promise(r => setTimeout(r, 350));
    const opt = document.querySelector('.accordion-options button');
    if (opt) opt.click();
    await new Promise(r => setTimeout(r, 700));
  })()`,
  decorar_habitacion: `(async () => {
    const b = [...document.querySelectorAll('button')].find(x => /Salón/.test(x.innerText));
    if (b) b.click();
    await new Promise(r => setTimeout(r, 700));
  })()`,
  editar_generar: `(async () => {
    for (let i = 0; i < 16; i++) {
      const b = [...document.querySelectorAll('button')].find(x => /Generar Imágenes/i.test(x.innerText));
      if (b) {
        b.click();
        await new Promise(r => setTimeout(r, 300));
        if (document.querySelector('[data-model="flow-nano-banana-3"]')) return;
      }
      await new Promise(r => setTimeout(r, 300));
    }
  })()`
};

(async () => {
  let list = [];
  for (let i = 0; i < 40; i++) {
    try { list = JSON.parse(await get('http://127.0.0.1:9333/json/list')); } catch { /* arrancando */ }
    if (list.some((t) => t.type === 'page')) break;
    await sleep(250);
  }
  const page = list.find((t) => t.type === 'page');
  if (!page) { console.log('No hay pestaña CDP'); process.exit(1); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = new Map(); const events = [];
  const send = (method, params = {}) => new Promise((res) => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') events.push({ type: 'exception', text: m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '' });
    else if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') events.push({ type: 'console', text: (m.params.args || []).map((a) => a.value || a.description || '').join(' ') });
  };
  await send('Runtime.enable');
  await send('Page.enable');

  const evaluate = async (expr, awaitPromise = true) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'excepción');
    return r.result.value;
  };

  const auditPage = async (app) => {
    events.length = 0;
    const url = BASE + app + '/';
    await send('Page.navigate', { url });
    await sleep(app.startsWith('unified') ? 4200 : 2800);
    if (PREP[app]) {
      try { await evaluate(PREP[app]); } catch (e) { /* la app sigue */ }
      await sleep(500);
    }
    const isLiteral = app === 'flow_studio';
    const selector = isLiteral ? '#modelChips [data-model]' : '[data-model^="flow-"]';
    const before = await evaluate(`(() => {
      const btns = [...document.querySelectorAll(${JSON.stringify(selector)})];
      return {
        url: location.href,
        title: document.title,
        flow: btns.map((b) => ({ id: b.dataset.model, label: b.textContent.trim() })),
        note: (document.querySelector('#modelNote, #model-note, .model-note') || {}).textContent?.trim() || '',
        hasChips: !!document.querySelector('#modelChips'),
      };
    })()`);
    const nb3sel = isLiteral ? '[data-model="Nano Banana 3"]' : '[data-model="flow-nano-banana-3"]';
    const click = await evaluate(`(() => {
      const b = document.querySelector(${JSON.stringify(nb3sel)});
      if (!b) return { clicked: false };
      b.click();
      return { clicked: true, label: b.textContent.trim(), active: b.classList.contains('is-active') || b.classList.contains('active'), pressed: b.getAttribute('aria-pressed') };
    })()`);
    await sleep(400);
    const after = await evaluate(`(() => {
      const active = [...new Set([...document.querySelectorAll('[data-model].active, [data-model].is-active, [data-model][aria-pressed="true"]')].map((b) => b.dataset.model))];
      return {
        active,
        selectedGlobal: typeof window.selectedModel !== 'undefined' ? window.selectedModel : null,
        note: (document.querySelector('#modelNote, #model-note, .model-note') || {}).textContent?.trim() || '',
        flowBtns: [...document.querySelectorAll(${JSON.stringify(selector)})].length,
      };
    })()`);

    let bridgePayload = null;
    const ownApps = ['fusion_triple','dibujo_lineas_copia','imagenes_ia/combinar_imagenes','unified-image-studio','unified-image-studio-hoola','flow_studio','flow_studio_hoola'];
    if (!ownApps.includes(app)) {
      bridgePayload = await evaluate(`(async () => {
        window.FlowClient = {
          start() {}, MODELS: {},
          request(p) { window.__nb3cap = p; return Promise.resolve({ ids: ['test'] }); },
          waitJob() { return Promise.resolve({ url: 'data:image/png;base64,iVBORw0KGgo=' }); },
          imageToDataUrl() { return Promise.resolve('data:image/png;base64,iVBORw0KGgo='); },
          QUEUE_DIR: ''
        };
        await fetch('proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: 'prueba nb3', aspectRatio: '1:1' }) }).catch(() => {});
        return window.__nb3cap || null;
      })()`);
    }
    return { app, before, click, after, bridgePayload, errors: events.slice(0, 4) };
  };

  const results = [];
  for (const app of APPS) {
    try {
      const r = await auditPage(app);
      results.push(r);
      const ok = r.before.flow.length === 4 && r.click.clicked && r.after.active.length === 1 && r.after.active[0] === (app === 'flow_studio' ? 'Nano Banana 3' : 'flow-nano-banana-3');
      const flowLabels = r.before.flow.map((x) => x.label).join(' | ');
      console.log(`${ok ? 'OK ' : 'REV'} ${app.padEnd(34)} flow=${r.before.flow.length} [${flowLabels}] active=${JSON.stringify(r.after.active)} bridge=${r.bridgePayload ? r.bridgePayload.model : '-'} err=${r.errors.length}`);
    } catch (e) {
      results.push({ app, error: e.message });
      console.log(`ERR ${app}: ${e.message}`);
    }
  }
  const out = path.join(__dirname, 'runtime.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(results, null, 2));
  console.log('\nGuardado: ' + out);
  console.log('Apps verificadas: ' + results.length + ' · con 4 Flow: ' + results.filter((r) => r.before && r.before.flow.length === 4).length + ' · errores JS: ' + results.filter((r) => r.errors && r.errors.length).length);
  ws.close();
})().catch((e) => { console.log('ERROR: ' + e.stack); process.exit(1); });
