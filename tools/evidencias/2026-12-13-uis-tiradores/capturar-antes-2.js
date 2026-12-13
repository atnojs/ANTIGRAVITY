async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/';
  const log = [];
  const geo = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc?.layers.find((x) => x.id === st.selection.layerId) || st.doc?.layers[0];
    return l
      ? { x: l.x, y: l.y, w: l.w, h: l.h, sel: st.selection.layerId, zoom: Math.round(st.ui.zoom * 1000) / 1000 }
      : null;
  });
  const eastHandle = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    return window.__UIS__.renderer.docToScreen(l.x + l.w, l.y + l.h / 2);
  });
  const paso = async (etiqueta, fn) => {
    await fn();
    await page.waitForTimeout(250);
    log.push(etiqueta + ': ' + JSON.stringify(await geo()));
  };

  await paso('inicio', async () => {});
  // Selecciona la capa con un clic seco en su centro.
  await paso('clic centro (selecciona)', async () => {
    const c = await page.evaluate(() => {
      const st = window.__UIS__.state;
      const l = st.doc.layers[0];
      return window.__UIS__.renderer.docToScreen(l.x + l.w / 2, l.y + l.h / 2);
    });
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.up();
  });
  await paso('clic seco en tirador este', async () => {
    const p = await eastHandle();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.up();
  });
  await paso('arrastre +40 en tirador este', async () => {
    const p = await eastHandle();
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i += 1) {
      await page.mouse.move(p.x + i * 5, p.y);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
  });
  await page.screenshot({ path: base + '11-antes-salto-tirador.png' });
  return log.join('\n');
}
