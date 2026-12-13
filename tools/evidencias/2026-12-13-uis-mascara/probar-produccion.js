async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-mascara/';
  const log = [];
  // Cierra el modal de acceso («Seguir en local»): sin sesión se puede pintar y
  // mover los deslizadores, que es lo que se comprueba aquí.
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Seguir en local');
    if (b) b.click();
  });
  await page.waitForTimeout(500);
  const vacio = await page.evaluate(() => Boolean(window.__UIS__?.state.doc));
  log.push('documento: ' + vacio);

  // Pincel: activa máscara y mueve el ratón por el lienzo.
  await page.click('[data-tool="mask"]');
  await page.waitForTimeout(300);
  const punto = await page.evaluate(() => {
    const r = document.querySelector('#canvasWrap').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(punto.x, punto.y);
  await page.mouse.move(punto.x + 6, punto.y + 6);
  await page.waitForTimeout(300);
  const cursor = await page.evaluate(() => {
    const el = document.querySelector('#brushCursor');
    const r = el.getBoundingClientRect();
    return {
      visible: el.classList.contains('is-visible'),
      ancho: Math.round(r.width),
      cursorSistema: document.querySelector('#stageInner').style.cursor,
      zoom: Math.round(window.__UIS__.state.ui.zoom * 1000) / 1000,
    };
  });
  log.push('cursor en producción: ' + JSON.stringify(cursor) + ' · esperado ≈ ' + Math.round(80 * cursor.zoom) + ' px');
  await page.screenshot({ path: base + '10-prod-pincel.png' });

  // Deslizador de opacidad: valor inicial y tras arrastrar.
  await page.click('[data-tool="select"]');
  await page.waitForTimeout(300);
  const slider = await page.evaluate(() => {
    const el = document.querySelector('#layerOpacity');
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, value: el.value, fill: el.style.getPropertyValue('--fill'), label: document.querySelector('#opacityValue').textContent };
  });
  log.push('deslizador antes: ' + JSON.stringify(slider));
  await page.mouse.move(slider.left + slider.width * 0.95, slider.top + slider.height / 2);
  await page.mouse.down();
  await page.mouse.move(slider.left + slider.width * 0.3, slider.top + slider.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const tras = await page.evaluate(() => {
    const el = document.querySelector('#layerOpacity');
    return { value: el.value, fill: el.style.getPropertyValue('--fill'), label: document.querySelector('#opacityValue').textContent };
  });
  log.push('deslizador tras arrastrar: ' + JSON.stringify(tras));
  await page.screenshot({ path: base + '11-prod-slider.png' });
  return log.join('\n');
}
