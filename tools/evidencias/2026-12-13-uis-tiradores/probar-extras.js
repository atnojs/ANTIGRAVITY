async (page) => {
  const log = [];
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/';
  const st = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers[0];
    return {
      doc: [s.doc.width, s.doc.height],
      layer: l ? { x: l.x, y: l.y, w: l.w, h: l.h, rot: l.rotation || 0 } : null,
      crop: s.ui.crop ? { ...s.ui.crop } : null,
      tool: s.selection.tool,
      undo: s.history.undo.length,
    };
  });
  const screen = (x, y) => page.evaluate(([px, py]) => window.__UIS__.renderer.docToScreen(px, py), [x, y]);

  // 1) Diálogo de números: «Números…» con el rectángulo actual y aplicar.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  await page.click('#cropNumbersBtn');
  await page.waitForTimeout(400);
  log.push('modal abierto: ' + await page.evaluate(() => !document.querySelector('#cropModal').classList.contains('hidden')));
  log.push('campos heredados: ' + await page.evaluate(() => ['cropX', 'cropY', 'cropW', 'cropH'].map((id) => document.getElementById(id).value).join(',')));
  await page.fill('#cropX', '60');
  await page.fill('#cropY', '40');
  await page.fill('#cropW', '500');
  await page.fill('#cropH', '600');
  await page.click('#doCropBtn');
  await page.waitForTimeout(500);
  log.push('tras recortar con números: ' + JSON.stringify(await st()));

  // 2) Escape cancela el recorte sobre el lienzo.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const trasEscape = await st();
  log.push('tras Escape: crop=' + JSON.stringify(trasEscape.crop) + ' tool=' + trasEscape.tool + ' barra oculta=' + await page.evaluate(() => document.querySelector('#cropBar').classList.contains('hidden')));

  // 3) Deshacer devuelve el documento al tamaño anterior.
  const antesUndo = await st();
  await page.keyboard.press('Control+z');
  await page.waitForTimeout(400);
  log.push('deshacer: ' + JSON.stringify((await st()).doc) + ' (antes ' + JSON.stringify(antesUndo.doc) + ')');

  // 4) Redimensionar una capa rotada: el ancla (borde oeste) no se mueve.
  await page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers[0];
    l.rotation = 30;
    s.selection.layerId = l.id;
    window.__UIS__.renderer.requestRender('rot');
  });
  await page.waitForTimeout(300);
  const anchor = () => page.evaluate(() => {
    const l = window.__UIS__.state.doc.layers[0];
    const a = ((l.rotation || 0) * Math.PI) / 180;
    const cx = l.x + l.w / 2; const cy = l.y + l.h / 2;
    return { x: Math.round(cx - (l.w / 2) * Math.cos(a)), y: Math.round(cy - (l.w / 2) * Math.sin(a)), w: l.w, h: l.h };
  });
  const a0 = await anchor();
  const p = await page.evaluate(() => {
    const l = window.__UIS__.state.doc.layers[0];
    const a = ((l.rotation || 0) * Math.PI) / 180;
    const cx = l.x + l.w / 2; const cy = l.y + l.h / 2;
    const dx = (l.w / 2) * Math.cos(a); const dy = (l.w / 2) * Math.sin(a);
    return window.__UIS__.renderer.docToScreen(cx + dx, cy + dy);
  });
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) {
    await page.mouse.move(p.x + i * 5 * Math.cos(Math.PI / 6), p.y + i * 5 * Math.sin(Math.PI / 6));
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  await page.waitForTimeout(300);
  const a1 = await anchor();
  log.push('rotada 30° · ancla antes ' + JSON.stringify(a0) + ' · después ' + JSON.stringify(a1)
    + ' · ' + (Math.abs(a1.x - a0.x) <= 2 && Math.abs(a1.y - a0.y) <= 2 ? 'OK ancla fija' : 'MAL se movió')
    + ' · w ' + a0.w + ' -> ' + a1.w);
  await page.screenshot({ path: base + '22-despues-capa-rotada.png' });
  return log.join('\n');
}
