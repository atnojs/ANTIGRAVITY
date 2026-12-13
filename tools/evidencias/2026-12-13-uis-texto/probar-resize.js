async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/';
  const log = [];
  const capa = (id) => page.evaluate((layerId) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === layerId);
    return l ? { id: l.id, t: l.type, x: l.x, y: l.y, w: l.w, h: l.h, fs: l.fontSize || null, ratio: Math.round((l.w / l.h) * 1000) / 1000 } : null;
  }, id);
  const handleAt = (id, name) => page.evaluate(([layerId, n]) => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === layerId);
    const sx = n.includes('e') ? 1 : n.includes('w') ? -1 : 0;
    const sy = n.includes('s') ? 1 : n.includes('n') ? -1 : 0;
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2 + (l.w / 2) * sx, l.y + l.h / 2 + (l.h / 2) * sy);
  }, [id, name]);
  const drag = async (from, dx, dy, steps = 8) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(from.x + (dx * i) / steps, from.y + (dy * i) / steps);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(250);
  };

  // Selecciona la imagen con un clic en su centro (vía la app).
  const centro = await page.evaluate(() => {
    const l = window.__UIS__.state.doc.layers[0];
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2, l.y + l.h / 2);
  });
  await page.mouse.move(centro.x, centro.y);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(300);
  const imgId = await page.evaluate(() => window.__UIS__.state.selection.layerId);
  const antes = await capa(imgId);
  log.push('selección=' + imgId + ' · imagen: ' + JSON.stringify(antes));

  // 1) Esquina SE hacia dentro: encoge en proporción y la esquina NW no se mueve.
  const nwAntes = { x: antes.x, y: antes.y };
  await drag(await handleAt(imgId, 'se'), -60, -60);
  const trasSe = await capa(imgId);
  const seOk = Math.abs(trasSe.ratio - antes.ratio) < 0.005 && trasSe.w < antes.w && Math.abs(trasSe.x - nwAntes.x) <= 1 && Math.abs(trasSe.y - nwAntes.y) <= 1;
  log.push('esquina SE: ' + JSON.stringify(trasSe) + ' -> ' + (seOk ? 'OK proporción y NW fija' : 'MAL'));

  // 2) Esquina NW hacia dentro: proporción y esquina SE fija.
  const seAntes = { x: trasSe.x + trasSe.w, y: trasSe.y + trasSe.h };
  await drag(await handleAt(imgId, 'nw'), 40, 40);
  const trasNw = await capa(imgId);
  const seDespues = { x: trasNw.x + trasNw.w, y: trasNw.y + trasNw.h };
  const nwOk = Math.abs(trasNw.ratio - antes.ratio) < 0.005 && trasNw.w < trasSe.w
    && Math.abs(seDespues.x - seAntes.x) <= 2 && Math.abs(seDespues.y - seAntes.y) <= 2;
  log.push('esquina NW: ' + JSON.stringify(trasNw) + ' · SE ' + JSON.stringify(seDespues) + ' vs ' + JSON.stringify(seAntes) + ' -> ' + (nwOk ? 'OK' : 'MAL'));

  // 3) Borde este +40: solo ancho (deforma).
  await drag(await handleAt(imgId, 'e'), 40, 0);
  const trasBorde = await capa(imgId);
  const bordeOk = trasBorde.h === trasNw.h && trasBorde.w > trasNw.w;
  log.push('borde E: ' + JSON.stringify(trasBorde) + ' -> ' + (bordeOk ? 'OK solo ancho' : 'MAL'));

  // 4) Shift + borde este: proporcional.
  const antesShift = await capa(imgId);
  const from = await handleAt(imgId, 'e');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  for (let i = 1; i <= 8; i += 1) {
    await page.mouse.move(from.x + i * 5, from.y);
    await page.waitForTimeout(16);
  }
  await page.keyboard.up('Shift');
  await page.mouse.up();
  await page.waitForTimeout(250);
  const trasShift = await capa(imgId);
  const shiftOk = Math.abs(trasShift.ratio - antesShift.ratio) < 0.02 && trasShift.h > antesShift.h;
  log.push('Shift+borde E: ' + JSON.stringify(trasShift) + ' -> ' + (shiftOk ? 'OK proporción' : 'MAL'));

  // 5) Texto: la esquina escala la tipografía y la caja sigue ceñida.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(600);
  const textoId = await page.evaluate(() => window.__UIS__.state.selection.layerId);
  const textoAntes = await capa(textoId);
  await drag(await handleAt(textoId, 'se'), -25, -25);
  const textoDespues = await capa(textoId);
  const textoOk = textoDespues.fs < textoAntes.fs
    && Math.abs(textoDespues.w / textoDespues.h - textoAntes.w / textoAntes.h) < 0.35;
  log.push('texto esquina: ' + JSON.stringify(textoAntes) + ' -> ' + JSON.stringify(textoDespues) + ' -> ' + (textoOk ? 'OK tipografía y caja ceñida' : 'MAL'));
  await page.screenshot({ path: base + '02-resize-proporcional.png' });
  return log.join('\n');
}
