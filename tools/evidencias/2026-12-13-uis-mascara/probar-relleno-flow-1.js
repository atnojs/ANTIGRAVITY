async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-mascara/';
  const log = [];
  // El selector de modelo vive en la pestaña «Generar».
  await page.click('[data-tab="generate"]');
  await page.waitForTimeout(400);
  await page.click('[data-model="flow-nano-banana-3"]');
  await page.waitForTimeout(300);
  log.push('modelo: ' + await page.evaluate(() => window.__UIS__.state.ui.model));
  // El botón de rellenar vive en «Editar».
  await page.click('[data-tab="edit"]');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const t = document.querySelector('#inpaintPrompt');
    t.value = 'un gato atigrado tumbado';
    t.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(200);
  const capa = await page.evaluate(() => {
    const s = window.__UIS__.state;
    return {
      id: s.selection.layerId,
      trazos: s.doc.layers.find((l) => l.id === s.selection.layerId)?.mask?.strokes?.length || 0,
      prompt: document.querySelector('#inpaintPrompt').value,
    };
  });
  log.push('capa y prompt: ' + JSON.stringify(capa));
  await page.click('#inpaintBtn');
  await page.waitForTimeout(3000);
  const estado = await page.evaluate(async () => {
    const r = await fetch('api.php?action=flow.list&limit=5', { credentials: 'same-origin', cache: 'no-store' });
    const data = await r.json();
    return (data?.jobs || []).map((j) => ({ id: j.id, type: j.type, status: j.status, model: j.model, ratio: j.ratio, mode: j.mode }));
  });
  log.push('cola de Flow: ' + JSON.stringify(estado));
  await page.screenshot({ path: base + '03-relleno-encolado.png' });
  return log.join('\n');
}
