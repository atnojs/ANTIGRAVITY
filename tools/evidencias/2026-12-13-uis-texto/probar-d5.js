async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const textos = () => page.evaluate(() => window.__UIS__.state.doc.layers
    .filter((l) => l.type === 'text')
    .map((l) => ({ id: l.id, text: String(l.text), x: l.x, y: l.y, w: l.w, h: l.h })));

  // Caja con el MISMO ancho y alto que el texto nuevo (early return antiguo):
  // texto de dos líneas pegado arriba en una caja baja, y edición a una línea.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'MMMM';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const base1 = (await textos()).at(-1);
  log.push('texto 1 línea (caja ceñida): ' + JSON.stringify(base1));
  // Convierte la capa en el caso límite: texto de 2 líneas con la caja de 1 línea.
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    l.text = 'MMMM\nMMMM';
    l.name = 'MMMM\nMMMM';
    s.selection.layerId = id;
    window.__UIS__.renderer.requestRender('caso-limite');
    window.__UIS__.renderer.requestRender('caso-limite-2');
  }, base1.id);
  await page.waitForTimeout(400);
  const antes = (await textos()).find((l) => l.id === base1.id);
  // Centro del BLOQUE DE TEXTO tal y como se pinta (no el de la caja).
  const centroTexto = (l) => {
    const lineas = String(l.text).split('\n').length;
    const alto = lineas * 78; // 64 px * 1,22
    return Math.round((l.y + Math.max(0, (l.h - alto) / 2) + alto / 2) * 100) / 100;
  };
  const centroAntes = centroTexto(antes);
  log.push('caso límite (2 líneas en caja de 1): ' + JSON.stringify(antes) + ' · centro del texto=' + centroAntes);

  // Edición a una línea: la caja nueva coincide en w y h, pero el texto cambió.
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    s.selection.layerId = id;
    const t = document.querySelector('#textContent');
    t.value = 'MMMM';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }, base1.id);
  await page.waitForTimeout(600);
  const despues = (await textos()).find((l) => l.id === base1.id);
  const centroDespues = centroTexto(despues);
  log.push('tras editar a 1 línea: ' + JSON.stringify(despues) + ' · centro del texto=' + centroDespues);
  log.push('D5 · Δcentro del texto=' + (centroDespues - centroAntes).toFixed(2) + ' -> '
    + (Math.abs(centroDespues - centroAntes) <= 3 ? 'OK no salta' : 'MAL'));

  // Regresión: caja baja 900×40 al recargar (D4).
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    l.w = 900;
    l.h = 40;
    window.__UIS__.renderer.requestRender('baja');
  }, base1.id);
  await page.waitForTimeout(300);
  const baja = (await textos()).find((l) => l.id === base1.id);
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1200);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Seguir en local');
    if (b) b.click();
  });
  await page.waitForTimeout(1200);
  const tras = (await textos()).find((l) => l.id === base1.id);
  const top = (l) => l.y + Math.max(0, (l.h - 78) / 2);
  log.push('D4 · caja 900×40 → ' + JSON.stringify(tras) + ' · top ' + top(baja) + ' → ' + top(tras)
    + ' -> ' + (Math.abs(top(tras) - top(baja)) <= 3 ? 'OK' : 'MAL'));
  await page.screenshot({ path: base + '33-d5-mismo-tamano.png' });
  return log.join('\n');
}
