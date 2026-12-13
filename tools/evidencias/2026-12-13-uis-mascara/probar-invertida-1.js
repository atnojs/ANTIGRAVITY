async (page) => {
  const log = [];
  // Pinta un trazo y luego invierte la máscara.
  await page.click('[data-tool="mask"]');
  await page.waitForTimeout(300);
  const p1 = await page.evaluate(() => window.__UIS__.renderer.docToScreen(300, 500));
  const p2 = await page.evaluate(() => window.__UIS__.renderer.docToScreen(700, 500));
  await page.mouse.move(p1.x, p1.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) {
    await page.mouse.move(p1.x + ((p2.x - p1.x) * i) / 10, p1.y + ((p2.y - p1.y) * i) / 10);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.click('#invertMaskBtn');
  await page.waitForTimeout(400);
  const estado = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === s.selection.layerId);
    return { trazos: l?.mask?.strokes?.length, invertida: Boolean(l?.mask?.inverted), doc: [s.doc.width, s.doc.height] };
  });
  log.push('máscara: ' + JSON.stringify(estado));

  await page.click('[data-tab="generate"]');
  await page.waitForTimeout(300);
  await page.click('[data-model="flow-nano-banana-3"]');
  await page.waitForTimeout(200);
  await page.click('[data-tab="edit"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const t = document.querySelector('#inpaintPrompt');
    t.value = 'un cielo naranja al atardecer';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#inpaintBtn');
  await page.waitForTimeout(3000);
  const jobs = await page.evaluate(async () => {
    const r = await fetch('api.php?action=flow.list&limit=5', { credentials: 'same-origin', cache: 'no-store' });
    const data = await r.json();
    return (data?.jobs || []).map((j) => ({ id: j.id, status: j.status, model: j.model, ratio: j.ratio, mode: j.mode }));
  });
  log.push('cola: ' + JSON.stringify(jobs));
  return log.join('\n');
}
