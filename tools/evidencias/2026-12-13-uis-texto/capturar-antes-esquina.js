async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const capa = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.type === 'image');
    return { x: l.x, y: l.y, w: l.w, h: l.h, ratio: Math.round((l.w / l.h) * 1000) / 1000 };
  });
  // Reduce el zoom para que la esquina inferior derecha no quede bajo el widget.
  await page.evaluate(() => { document.getElementById('zoomOutBtn').click(); document.getElementById('zoomOutBtn').click(); });
  await page.waitForTimeout(500);
  const sel = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.type === 'image');
    s.selection.layerId = l.id;
    return l.id;
  });
  await page.waitForTimeout(400);
  const antes = await capa();
  const from = await page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    return window.__UIS__.renderer.docToScreen(l.x + l.w, l.y + l.h);
  }, sel);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) {
    await page.mouse.move(from.x - i * 8, from.y - i * 8);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const despues = await capa();
  log.push('imagen esquina SE (arrastre -64 px): ' + JSON.stringify(antes) + ' -> ' + JSON.stringify(despues));
  await page.screenshot({ path: base + '12-antes-esquina-deforma.png' });
  return log.join('\n');
}
