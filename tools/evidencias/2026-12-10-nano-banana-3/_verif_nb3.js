// Verificación del catálogo de modelos de flow_studio_hoola tras añadir NANO BANANA 3.
const fs = require('fs');
const path = require('path');

const APP = String.raw`\\Principal\e\ANTIGRAVITY\apps\flow_studio_hoola`;
const js = fs.readFileSync(path.join(APP, 'app.20261205.js'), 'utf8');
const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');

// 1) Extraer el array MODELS real del código, sin ejecutar el IIFE.
const start = js.indexOf('const MODELS = [');
const end = js.indexOf('];', start);
const body = js.slice(start + 'const MODELS = '.length, end + 1);
const MODELS = eval(body); // solo literales del propio archivo

const byId = new Map(MODELS.map((m) => [m.id, m]));
const fail = [];
const ok = (cond, msg) => { if (!cond) fail.push(msg); };

const nb3 = byId.get('flow-nano-banana-3');
ok(!!nb3, 'flow-nano-banana-3 no está en MODELS');
if (nb3) {
  ok(nb3.provider === 'flow', 'flow-nano-banana-3 no es provider flow');
  ok(nb3.group === 'FLOW · GOOGLE', 'grupo incorrecto: ' + nb3.group);
  ok(nb3.label === 'NANO BANANA 3', 'label incorrecto: ' + nb3.label);
  ok(nb3.display === 'Flow · Nano Banana 3', 'display incorrecto: ' + nb3.display);
  ok(typeof nb3.note === 'string' && nb3.note.length > 20, 'note vacío o corto');
}

// 2) Ids duplicados y default intacto.
const ids = MODELS.map((m) => m.id);
ok(new Set(ids).size === ids.length, 'hay ids duplicados en MODELS');
const def = js.match(/const DEFAULT_MODEL = '([^']+)';/)[1];
ok(def === 'flow-nano-banana-2-lite', 'el modelo por defecto cambió: ' + def);
ok(byId.has(def), 'el modelo por defecto no está en el catálogo');

// 3) Chips del HTML: cada data-model debe existir en el catálogo (aviso si no).
const chips = [...html.matchAll(/data-model="([^"]+)"/g)].map((m) => m[1]);
const orphan = chips.filter((id) => !byId.has(id));
const chipNB3 = html.includes('data-model="flow-nano-banana-3"') && html.includes('>NANO BANANA 3<');
ok(chipNB3, 'el chip NANO BANANA 3 no está en index.html');
const activeChips = (html.match(/class="chip is-active"[^>]*data-model="([^"]+)"/) || [])[1];
ok(activeChips === 'flow-nano-banana-2-lite', 'el chip activo por defecto no es Lite: ' + activeChips);

// 4) La compuerta deja libre cualquier id flow-*.
const gate = fs.readFileSync(path.join(APP, '..', '_shared', 'model-gate.pw.20261128.js'), 'utf8');
ok(/indexOf\('flow-'\) === 0/.test(gate), 'la compuerta ya no libera por prefijo flow-');

console.log('MODELOS (' + MODELS.length + '):', ids.join(', '));
console.log('Default:', def, '| Chip activo:', activeChips);
console.log('Chips en HTML:', chips.length, '| Huérfanos (sin entrada en MODELS):', orphan.length ? orphan.join(', ') : 'ninguno');

if (fail.length) { console.log('\nFALLOS:'); fail.forEach((f) => console.log(' - ' + f)); process.exit(1); }
console.log('\nCATÁLOGO OK');
