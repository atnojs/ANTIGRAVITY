async (page) => {
  const log = [];
  const doc = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    return { doc: [st.doc.width, st.doc.height], layers: st.doc.layers.map((l) => [l.x, l.y, l.w, l.h]), crop: st.ui.crop ? { ...st.ui.crop } : null, tool: st.selection.tool };
  });
  const screen = (x, y) => page.evaluate(([px, py]) => window.__UIS__.renderer.docToScreen(px, py), [x, y]);
  const drag = async (from, to, steps = 8, shift = false) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    if (shift) await page.keyboard.down('Shift');
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
      await page.waitForTimeout(16);
    }
    if (shift) await page.keyboard.up('Shift');
    await page.mouse.up();
    await page.waitForTimeout(150);
  };

  // 1) Activa la herramienta de recorte desde la barra inferior.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(300);
  log.push('tras activar: ' + JSON.stringify(await doc()));
  log.push('barra visible: ' + await page.evaluate(() => !document.querySelector('#cropBar').classList.contains('hidden')));
  log.push('lectura barra: ' + await page.evaluate(() => document.querySelector('#cropSize').textContent));

  // 2) Arrastra la esquina sureste hasta (700, 800) en coordenadas del documento.
  let from = await screen(1024, 1024);
  let to = await screen(700, 800);
  await drag(from, to);
  log.push('tras arrastrar se: ' + JSON.stringify(await doc()));
  log.push('lectura barra: ' + await page.evaluate(() => document.querySelector('#cropSize').textContent));

  // 3) Arrastra la esquina noroeste hasta (100, 50).
  from = await screen(0, 0);
  to = await screen(100, 50);
  await drag(from, to);
  log.push('tras arrastrar nw: ' + JSON.stringify(await doc()));

  // 4) Aplica el recorte.
  await page.click('#cropApplyBtn');
  await page.waitForTimeout(400);
  log.push('tras aplicar: ' + JSON.stringify(await doc()));
  log.push('barra oculta: ' + await page.evaluate(() => document.querySelector('#cropBar').classList.contains('hidden')));
  return log.join('\n');
}
