async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const capas = () => page.evaluate(() => window.__UIS__.state.doc.layers.map((l) => ({
    t: l.type, x: l.x, y: l.y, w: l.w, h: l.h, fs: l.fontSize || null, text: l.text || null,
    ratio: Math.round((l.w / l.h) * 1000) / 1000,
  })));
  const handleAt = (id, name) => page.evaluate(([layerId, n]) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === layerId);
    const sx = n.includes('e') ? 1 : n.includes('w') ? -1 : 0;
    const sy = n.includes('s') ? 1 : n.includes('n') ? -1 : 0;
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2 + (l.w / 2) * sx, l.y + l.h / 2 + (l.h / 2) * sy);
  }, [id, name]);

  // Texto con la caja grande del comportamiento antiguo.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const conTexto = await capas();
  log.push('capas con texto: ' + JSON.stringify(conTexto));
  await page.screenshot({ path: base + '10-antes-texto-caja-grande.png' });

  // Imagen: arrastre de esquina (deforma) con el comportamiento antiguo.
  const imgId = await page.evaluate(() => {
    const l = window.__UIS__.state.doc.layers.find((x) => x.type === 'image');
    window.__UIS__.state.selection.layerId = l.id;
    window.__UIS__.renderer.requestRender('sel');
    return l.id;
  });
  await page.waitForTimeout(400);
  const antes = (await capas()).find((l) => l.t === 'image');
  const from = await handleAt(imgId, 'se');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) {
    await page.mouse.move(from.x - i * 7.5, from.y - i * 7.5);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const despues = (await capas()).find((l) => l.t === 'image');
  log.push('imagen esquina SE: ' + JSON.stringify(antes) + ' -> ' + JSON.stringify(despues));
  await page.screenshot({ path: base + '12-antes-esquina-deforma.png' });
  return log.join('\n');
}
