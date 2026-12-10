// Comprobaciones estáticas del contrato NANO BANANA 3 (sin navegador).
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); };

// 1. Puente y cliente compartidos.
const bridge = read('apps/_shared/flow-models-bridge.20261210.js');
ok(/flow-nano-banana-3'\s*:\s*'Nano Banana 3'/.test(bridge), 'puente: falta el mapa NB3');
ok(/NANO BANANA 3/.test(bridge), 'puente: falta la etiqueta NANO BANANA 3');
const client = read('apps/_shared/flow-client.20261210.js');
ok(/flow-nano-banana-3'\s*:\s*'Nano Banana 3'/.test(client), 'cliente compartido: falta el mapa NB3');

// 2. Las 28 apps con puente apuntan a la versión nueva.
const indexFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') indexFiles.push(p);
  }
})(path.join(root, 'apps'));
let bridgeApps = 0;
for (const p of indexFiles) {
  const rel = path.relative(path.join(root, 'apps'), p).replace(/\\/g, '/');
  const html = fs.readFileSync(p, 'utf8');
  if (html.includes('flow-models-bridge.20261210.js')) bridgeApps += 1;
  ok(!html.includes('flow-models-bridge.20261205l.js'), `${rel}: sigue apuntando al puente viejo`);
}
ok(bridgeApps === 28, `apps con puente nuevo: ${bridgeApps} (esperadas 28)`);

// 3. Apps con conector propio: chip y mapeo id -> nombre literal.
const own = [
  ['fusion_triple', 'index.html', 'app.20261205g.js'],
  ['dibujo_lineas_copia', 'index.html', 'app.20261205.js'],
  ['imagenes_ia/combinar_imagenes', 'index.html', 'web.20261205.js'],
  ['unified-image-studio', 'index.html', 'assets/js/ai.js'],
  ['unified-image-studio-hoola', 'index.html', 'assets/js/ai.20261103b.js'],
  ['flow_studio_hoola', 'index.html', 'app.20261205.js'],
];
for (const [app, htmlFile, jsFile] of own) {
  const html = read(`apps/${app}/${htmlFile}`);
  const js = read(`apps/${app}/${jsFile}`);
  ok(/flow-nano-banana-3|data-model="Nano Banana 3"/.test(html), `${app}: el HTML no ofrece NB3`);
  ok(/flow-nano-banana-3|Nano Banana 3/.test(js), `${app}: el JS no conoce NB3`);
  ok(/Nano Banana 3/.test(js), `${app}: falta el nombre literal "Nano Banana 3"`);
}
// flow_studio usa nombres literales, sin id flow-.
const fsHtml = read('apps/flow_studio/index.html');
const fsJs = read('apps/flow_studio/app.20261205.js');
ok(/data-model="Nano Banana 3"/.test(fsHtml), 'flow_studio: falta el chip literal NB3');
ok(/model:\s*state\.model/.test(fsJs), 'flow_studio: la petición no usa state.model');

// 4. Colas y motores.
const q = read('apps/flow_studio/flow_queue.php');
ok(/'Nano Banana 3'/.test(q), 'flow_queue.php: falta NB3 en la lista blanca');
const qh = read('apps/flow_studio_hoola/flow_queue.php');
ok(/flow-nano-banana-3'?\s*=>\s*'Nano Banana 3'/.test(qh), 'flow_queue.php (hoola): falta el alias NB3');
for (const app of ['unified-image-studio', 'unified-image-studio-hoola']) {
  const engine = read(`apps/${app}/lib/flow-engine.php`);
  ok(/flow-nano-banana-3'\s*=>\s*\['label' => 'NANO BANANA 3', 'flow' => 'Nano Banana 3'\]/.test(engine), `${app}: el motor no mapea NB3`);
}

// 5. Un solo módulo core en las dos Unified (evita dos estados distintos).
for (const app of ['unified-image-studio', 'unified-image-studio-hoola']) {
  const dir = path.join(root, 'apps', app, 'assets/js');
  const active = app.includes('hoola')
    ? ['ai.20261103b.js', 'app.20261205b.js', 'ui.20261103b.js', 'flow.20261103b.js', 'render.20261103b.js', 'persist.20261103b.js', 'tools.20261103b.js', 'exporter.20261103b.js']
    : ['ai.js', 'app.20261205b.js', 'ui.js', 'flow.js', 'render.js', 'persist.js', 'tools.js', 'exporter.js'];
  for (const f of active) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8');
    if (/from '\.\/core/.test(src)) {
      ok(/from '\.\/core\.20261205\.js\?v=1'/.test(src), `${app}/${f}: importa otro core distinto`);
    }
    // D1: render y persist deben usar la MISMA versión en toda la app.
    for (const dep of ['render', 'persist']) {
      const re = new RegExp("from '\\.\\/" + dep + "[^']*'", 'g');
      for (const m of src.match(re) || []) {
        ok(m.includes('?v=20261210'), `${app}/${f}: ${dep} con versión distinta (${m})`);
      }
    }
  }
}

if (fails.length) {
  console.log('FALLOS:');
  fails.forEach((f) => console.log(' - ' + f));
  process.exit(1);
}
console.log(`ESTÁTICO OK · apps con puente=${bridgeApps} · apps propias=${own.length + 1}`);
