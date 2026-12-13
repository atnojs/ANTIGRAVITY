async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const capas = () => page.evaluate(() => window.__UIS__.state.doc.layers.map((l) => ({
    id: l.id, t: l.type, x: l.x, y: l.y, w: l.w, h: l.h, fs: l.fontSize || null, text: l.text || null,
    ratio: Math.round((l.w / l.h) * 1000) / 1000,
  })));
  const handleAt = (id, name) => page.evaluate(([layerId, n]) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === layerId);
    const sx = n.includes('e') ? 1 : n.includes('w') ? -1 : 0;
    const sy = n.includes('s') ? 1 : n.includes('n') ? -1 : 0;
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2 + (l.w / 2) * sx, l.y + l.h / 2 + (l.h / 2) * sy);
  }, [id, name]);

  // 1) Proyecto recuperado tras el despliegue: la caja de texto debe venir ceñida.
  log.push('capas tras recargar: ' + JSON.stringify(await capas()));

  // 2) Texto nuevo.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  const conTexto = (await capas()).filter((l) => l.t === 'text').at(-1);
  log.push('texto nuevo: ' + JSON.stringify(conTexto));
  await page.screenshot({ path: base + '20-despues-texto-caja-ceñida.png' });

  // 3) Imagen: esquina SE hacia dentro, proporción intacta.
  const imgId = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.type === 'image');
    s.selection.layerId = l.id;
    window.__UIS__.renderer.requestRender('sel');
    return l.id;
  });
  await page.waitForTimeout(400);
  const antes = (await capas()).find((l) => l.t === 'image');
  const from = await handleAt(imgId, 'se');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) {
    await page.mouse.move(from.x - i * 8, from.y - i * 8);
    await page.waitForTimeout(16);
  }
  await page.mouse.up();
  await page.waitForTimeout(400);
  const despues = (await capas()).find((l) => l.t === 'image');
  log.push('imagen esquina SE: ' + JSON.stringify(antes) + ' -> ' + JSON.stringify(despues)
    + ' · ' + (Math.abs(despues.ratio - antes.ratio) < 0.01 ? 'OK proporción' : 'MAL se deformó'));
  await page.screenshot({ path: base + '22-despues-esquina-proporcion.png' });
  return log.join('\n');
}
