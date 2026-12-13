async (page) => {
  const log = [];
  const doc = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    return { doc: [st.doc.width, st.doc.height], layers: st.doc.layers.map((l) => [l.x, l.y, l.w, l.h]), crop: st.ui.crop ? { ...st.ui.crop } : null, tool: st.selection.tool, zoom: Math.round(st.ui.zoom * 100) / 100 };
  });
  const screen = (x, y) => page.evaluate(([px, py]) => window.__UIS__.renderer.docToScreen(px, py), [x, y]);
  const drag = async (from, to, steps = 8) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(150);
  };

  log.push('inicio: ' + JSON.stringify(await doc()));

  // Activa «Redimensionar» desde la barra de recorte.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  await page.click('[data-crop-mode="resize"]');
  await page.waitForTimeout(250);
  log.push('modo: ' + JSON.stringify((await doc()).crop));
  log.push('lectura barra: ' + await page.evaluate(() => document.querySelector('#cropSize').textContent));
  log.push('boton aplicar: ' + await page.evaluate(() => document.querySelector('#cropApplyBtn').textContent));

  // Arrastra la esquina sureste fuera del documento (se amplía).
  const from = await screen(1024, 1024);
  const to = await screen(1200, 1180);
  await drag(from, to);
  log.push('tras arrastrar: ' + JSON.stringify(await doc()));
  log.push('lectura barra: ' + await page.evaluate(() => document.querySelector('#cropSize').textContent));

  await page.click('#cropApplyBtn');
  await page.waitForTimeout(500);
  log.push('tras aplicar: ' + JSON.stringify(await doc()));
  return log.join('\n');
}
