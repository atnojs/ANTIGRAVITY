async (page) => {
  // Reproduce el "salto" al pulsar un tirador de la capa seleccionada.
  const log = [];
  const geo = async () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    return { id: l.id, x: l.x, y: l.y, w: l.w, h: l.h, rot: l.rotation || 0, doc: [st.doc.width, st.doc.height] };
  });
  const handleAt = async (name) => page.evaluate((n) => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    const cx = l.x + l.w / 2; const cy = l.y + l.h / 2;
    const sx = n.includes('e') ? 1 : n.includes('w') ? -1 : 0;
    const sy = n.includes('s') ? 1 : n.includes('n') ? -1 : 0;
    let dx = (l.w / 2) * sx; let dy = (l.h / 2) * sy;
    if (n === 'rotate') { dx = 0; dy = -(l.h / 2) - 28; }
    const a = ((l.rotation || 0) * Math.PI) / 180;
    const px = cx + dx * Math.cos(a) - dy * Math.sin(a);
    const py = cy + dx * Math.sin(a) + dy * Math.cos(a);
    return window.__UIS__.renderer.docToScreen(px, py);
  }, name);

  log.push('antes: ' + JSON.stringify(await geo()));

  // 1) clic seco sobre el tirador este (sin mover)
  let p = await handleAt('e');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(250);
  log.push('clic seco en e: ' + JSON.stringify(await geo()));

  // 2) clic con 1 px de movimiento
  p = await handleAt('e');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 1, p.y + 1);
  await page.mouse.up();
  await page.waitForTimeout(250);
  log.push('clic +1px en e: ' + JSON.stringify(await geo()));

  // 3) arrastre real de 40 px hacia fuera
  p = await handleAt('e');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) await page.mouse.move(p.x + i * 5, p.y);
  await page.mouse.up();
  await page.waitForTimeout(250);
  log.push('arrastre +40px en e: ' + JSON.stringify(await geo()));

  // 4) clic con 1 px en la esquina noroeste
  p = await handleAt('nw');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 1, p.y + 1);
  await page.mouse.up();
  await page.waitForTimeout(250);
  log.push('clic +1px en nw: ' + JSON.stringify(await geo()));

  // 5) clic con 1 px en el centro de la capa (mover)
  const centro = await page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId);
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2, l.y + l.h / 2);
  });
  await page.mouse.move(centro.x, centro.y);
  await page.mouse.down();
  await page.mouse.move(centro.x + 1, centro.y);
  await page.mouse.up();
  await page.waitForTimeout(250);
  log.push('clic +1px en el centro: ' + JSON.stringify(await geo()));

  return log.join('\n');
}
