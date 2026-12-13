async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const estado = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    return {
      doc: [s.doc.width, s.doc.height],
      layers: s.doc.layers.map((l) => ({ id: l.id, t: l.type, x: l.x, y: l.y, w: l.w, h: l.h, fs: l.fontSize || null, text: l.text || null })),
      sel: s.selection.layerId,
    };
  });
  const medir = (layerId) => page.evaluate((id) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === id);
    if (!l) return null;
    const c = document.createElement('canvas').getContext('2d');
    c.font = `${l.weight || 400} ${l.fontSize}px ${l.fontFamily || 'Inter'}, Inter, system-ui, sans-serif`;
    let ancho = 0;
    for (const line of String(l.text).split('\n')) ancho = Math.max(ancho, c.measureText(line === '' ? ' ' : line).width);
    return { texto: String(l.text).split('\n')[0], anchoMedido: Math.round(ancho), cajaW: l.w, cajaH: l.h, fs: l.fontSize, ratio: Math.round((l.w / l.h) * 100) / 100 };
  }, layerId);

  // 1) Texto corto con la caja grande de antes.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(600);
  let e = await estado();
  const texto = e.layers.find((l) => l.t === 'text');
  log.push('texto añadido: ' + JSON.stringify(texto));
  log.push('medición: ' + JSON.stringify(await medir(texto.id)));

  // 2) Texto largo de dos líneas.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'Una frase bastante más larga para el lienzo\ncon dos líneas';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(600);
  e = await estado();
  const largo = e.layers.filter((l) => l.t === 'text').at(-1);
  log.push('texto largo: ' + JSON.stringify(largo));
  log.push('medición: ' + JSON.stringify(await medir(largo.id)));

  // 3) Editar el texto desde el panel: la caja debe seguirlo.
  await page.evaluate((id) => {
    const s = window.__UIS__.state;
    s.selection.layerId = id;
    document.querySelector('#textContent').value = 'corto';
    document.querySelector('#textContent').dispatchEvent(new Event('input', { bubbles: true }));
  }, largo.id);
  await page.waitForTimeout(500);
  e = await estado();
  const editado = e.layers.find((l) => l.id === largo.id);
  log.push('tras editar a «corto»: ' + JSON.stringify(editado) + ' · ' + JSON.stringify(await medir(largo.id)));

  await page.screenshot({ path: base + '01-texto-caja-ceñida.png' });
  return log.join('\n');
}
