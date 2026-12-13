async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const textos = () => page.evaluate(() => window.__UIS__.state.doc.layers
    .filter((l) => l.type === 'text')
    .map((l) => ({
      id: l.id, text: String(l.text).split('\n')[0], x: l.x, y: l.y, w: l.w, h: l.h,
      centroX: Math.round((l.x + l.w / 2) * 10) / 10,
      centroY: Math.round((l.y + l.h / 2) * 10) / 10,
    })));

  // 1) Texto de dos líneas → editar a «corto»: el centro no debe moverse.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'Una frase bastante más larga para el lienzo\ncon dos líneas';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const antes = (await textos()).at(-1);
  log.push('2 líneas: ' + JSON.stringify(antes));
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    s.selection.layerId = id;
    const t = document.querySelector('#textContent');
    t.value = 'corto';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  }, antes.id);
  await page.waitForTimeout(600);
  const despues = (await textos()).find((l) => l.id === antes.id);
  log.push('tras editar a «corto»: ' + JSON.stringify(despues));
  const dy = Math.abs(despues.centroY - antes.centroY);
  const dx = Math.abs(despues.centroX - antes.centroX);
  log.push('centro: Δx=' + dx.toFixed(1) + ' Δy=' + dy.toFixed(1) + ' -> ' + (dx <= 3 && dy <= 3 ? 'OK no se mueve' : 'MAL'));

  // 2) Caja antigua alta (h=300): al recargar, el texto conserva su centro.
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    l.h = 300;
    l.w = 900;
    window.__UIS__.renderer.requestRender('old-box');
  }, antes.id);
  await page.waitForTimeout(400);
  const antigua = (await textos()).find((l) => l.id === antes.id);
  log.push('caja antigua simulada: ' + JSON.stringify(antigua));
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1200);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const b = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Seguir en local');
    if (btn) btn.click();
    return Boolean(btn);
  });
  await page.waitForTimeout(1200);
  const recargada = (await textos()).find((l) => l.id === antes.id) || (await textos()).at(-1);
  log.push('tras recargar (modal local=' + b + '): ' + JSON.stringify(recargada));
  const dy2 = recargada ? Math.abs(recargada.centroY - antigua.centroY) : 999;
  const dx2 = recargada ? Math.abs(recargada.centroX - antigua.centroX) : 999;
  log.push('centro tras ceñir: Δx=' + dx2.toFixed(1) + ' Δy=' + dy2.toFixed(1) + ' -> ' + (dx2 <= 3 && dy2 <= 3 ? 'OK' : 'MAL'));
  await page.screenshot({ path: base + '30-texto-centro-conservado.png' });
  return log.join('\n');
}
