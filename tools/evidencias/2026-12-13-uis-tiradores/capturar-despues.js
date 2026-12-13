async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/';
  const log = [];
  const geo = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc?.layers.find((x) => x.id === st.selection.layerId) || st.doc?.layers[0];
    return l
      ? { x: l.x, y: l.y, w: l.w, h: l.h, zoom: Math.round(st.ui.zoom * 1000) / 1000 }
      : null;
  });
  const eastHandle = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    return window.__UIS__.renderer.docToScreen(l.x + l.w, l.y + l.h / 2);
  });
  const step = async (label, fn) => { await fn(); await page.waitForTimeout(250); log.push(label + ': ' + JSON.stringify(await geo())); };

  await step('inicio', async () => {});
  await step('clic centro (selecciona)', async () => {
    const c = await page.evaluate(() => {
      const l = window.__UIS__.state.doc.layers[0];
      return window.__UIS__.renderer.docToScreen(l.x + l.w / 2, l.y + l.h / 2);
    });
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.up();
  });
  await step('clic seco en tirador este', async () => {
    const p = await eastHandle();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.up();
  });
  await step('arrastre +40 en tirador este', async () => {
    const p = await eastHandle();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i += 1) {
      await page.mouse.move(p.x + i * 5, p.y);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
  });
  await page.screenshot({ path: base + '12-despues-tirador.png' });

  // Recorte sobre el lienzo en producción.
  const screen = (x, y) => page.evaluate(([px, py]) => window.__UIS__.renderer.docToScreen(px, py), [x, y]);
  const [dw, dh] = await page.evaluate(() => [window.__UIS__.state.doc.width, window.__UIS__.state.doc.height]);
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(300);
  const dragTo = async (from, to) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i += 1) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / 8, from.y + ((to.y - from.y) * i) / 8);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(200);
  };
  await dragTo(await screen(dw, dh), await screen(700, 780));
  await dragTo(await screen(0, 0), await screen(90, 60));
  await page.waitForTimeout(400);
  const crop = await page.evaluate(() => ({ ...window.__UIS__.state.ui.crop }));
  const barra = await page.evaluate(() => document.querySelector('#cropSize').textContent);
  await page.screenshot({ path: base + '23-despues-recorte-produccion.png' });
  await page.click('#cropApplyBtn');
  await page.waitForTimeout(500);
  const trasAplicar = await page.evaluate(() => ({
    doc: [window.__UIS__.state.doc.width, window.__UIS__.state.doc.height],
    layers: window.__UIS__.state.doc.layers.map((l) => [l.x, l.y, l.w, l.h]),
    barraOculta: document.querySelector('#cropBar').classList.contains('hidden'),
  }));
  await page.screenshot({ path: base + '24-despues-recorte-aplicado.png' });
  return log.join('\n') + '\ncrop: ' + JSON.stringify(crop) + ' barra: ' + barra + '\ntras aplicar: ' + JSON.stringify(trasAplicar);
}
