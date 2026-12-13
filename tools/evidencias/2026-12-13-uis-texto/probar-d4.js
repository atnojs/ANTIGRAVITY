async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const textos = () => page.evaluate(() => window.__UIS__.state.doc.layers
    .filter((l) => l.type === 'text')
    .map((l) => ({ id: l.id, text: String(l.text).split('\n')[0], x: l.x, y: l.y, w: l.w, h: l.h })));

  // 1) Caja MÁS BAJA que el texto (900×40): al recargar, el texto no debe saltar.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const recien = (await textos()).at(-1);
  const visualTop = (l) => l.y + Math.max(0, (l.h - 78) / 2); // 78 = una línea a 64 px
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    l.w = 900;
    l.h = 40;
    window.__UIS__.renderer.requestRender('caja-baja');
  }, recien.id);
  await page.waitForTimeout(400);
  const antes = (await textos()).find((l) => l.id === recien.id);
  log.push('caja baja 900×40 antes: ' + JSON.stringify(antes) + ' · top visual=' + visualTop(antes));
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1200);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Seguir en local');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const despues = (await textos()).find((l) => l.id === recien.id);
  log.push('tras recargar: ' + JSON.stringify(despues) + ' · top visual=' + visualTop(despues));
  const dTop = Math.abs(visualTop(despues) - visualTop(antes));
  log.push('D4 · top visual: Δ=' + dTop.toFixed(1) + ' -> ' + (dTop <= 3 ? 'OK el texto no salta' : 'MAL'));

  // 2) Editar 2 líneas → «corto»: el centro del bloque no se mueve.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'Una frase larga\ncon dos líneas';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const dosLineas = (await textos()).at(-1);
  const centro = (l) => Math.round((l.y + l.h / 2) * 10) / 10;
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    s.selection.layerId = id;
    const t = document.querySelector('#textContent');
    t.value = 'corto';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }, dosLineas.id);
  await page.waitForTimeout(600);
  const corto = (await textos()).find((l) => l.id === dosLineas.id);
  const dCentro = Math.abs(centro(corto) - centro(dosLineas));
  log.push('2 líneas ' + JSON.stringify(dosLineas) + ' -> «corto» ' + JSON.stringify(corto) + ' · Δcentro=' + dCentro.toFixed(1) + ' -> ' + (dCentro <= 3 ? 'OK' : 'MAL'));
  await page.screenshot({ path: base + '32-d4-caja-baja-y-edicion.png' });
  return log.join('\n');
}
