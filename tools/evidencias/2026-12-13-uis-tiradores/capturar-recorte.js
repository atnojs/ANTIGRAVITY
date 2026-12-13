async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/';
  const docSize = () => page.evaluate(() => [window.__UIS__.state.doc.width, window.__UIS__.state.doc.height]);
  const screen = (x, y) => page.evaluate(([px, py]) => window.__UIS__.renderer.docToScreen(px, py), [x, y]);
  const dragTo = async (from, to, steps = 8) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(200);
  };

  const [dw, dh] = await docSize();
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(300);
  // Del tamaño completo a un área interior: esquina SE y esquina NW.
  await dragTo(await screen(dw, dh), await screen(760, 820));
  await dragTo(await screen(0, 0), await screen(120, 90));
  await page.waitForTimeout(400);
  const crop = await page.evaluate(() => ({ ...window.__UIS__.state.ui.crop }));
  const barra = await page.evaluate(() => document.querySelector('#cropSize').textContent);
  await page.screenshot({ path: base + '20-despues-recorte-lienzo.png' });

  // Móvil: la barra debe caber sin desbordar.
  await page.setViewportSize({ width: 393, height: 844 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: base + '21-despues-recorte-movil.png' });
  const desborde = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    bar: (() => { const b = document.querySelector('#cropBar').getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width)]; })(),
  }));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(400);
  return JSON.stringify({ crop, barra, desborde });
}
