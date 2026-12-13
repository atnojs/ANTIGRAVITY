async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-mascara/';
  const log = [];
  const st = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc?.layers.find((x) => x.id === s.selection.layerId);
    return {
      tool: s.selection.tool,
      brush: s.ui.brushSize,
      zoom: Math.round(s.ui.zoom * 1000) / 1000,
      capa: l ? { id: l.id, tipo: l.type, opacidad: l.opacity, trazos: l.mask?.strokes?.length || 0 } : null,
    };
  });

  // 1) Herramienta de máscara y cursor circular.
  await page.click('[data-tool="mask"]');
  await page.waitForTimeout(300);
  const centro = await page.evaluate(() => {
    const st2 = window.__UIS__.state;
    const l = st2.doc.layers[0];
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2, l.y + l.h / 2);
  });
  await page.mouse.move(centro.x, centro.y);
  await page.mouse.move(centro.x + 4, centro.y + 4);
  await page.waitForTimeout(250);
  const cursor = await page.evaluate(() => {
    const el = document.querySelector('#brushCursor');
    const rect = el.getBoundingClientRect();
    return {
      visible: el.classList.contains('is-visible'),
      ancho: Math.round(rect.width),
      alto: Math.round(rect.height),
      cursorSistema: document.querySelector('#stageInner').style.cursor,
      centrado: Math.abs((rect.left + rect.width / 2) - (window.__lastX || 0)) < 1,
      esquinas: getComputedStyle(el).borderRadius,
    };
  });
  log.push('cursor: ' + JSON.stringify(cursor) + ' · esperado ≈ ' + Math.round(80 * (await page.evaluate(() => window.__UIS__.state.ui.zoom))) + ' px');

  // 2) Pinta un trazo horizontal en coordenadas del documento.
  const p1 = await page.evaluate(() => window.__UIS__.renderer.docToScreen(300, 500));
  const p2 = await page.evaluate(() => window.__UIS__.renderer.docToScreen(700, 500));
  await page.mouse.move(p1.x, p1.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) {
    await page.mouse.move(p1.x + ((p2.x - p1.x) * i) / 12, p1.y + ((p2.y - p1.y) * i) / 12);
    await page.waitForTimeout(16);
  }
  // Durante el trazo el círculo debe seguir al ratón.
  const durante = await page.evaluate(() => {
    const el = document.querySelector('#brushCursor');
    const rect = el.getBoundingClientRect();
    return { visible: el.classList.contains('is-visible'), izquierda: Math.round(rect.left), arriba: Math.round(rect.top) };
  });
  await page.mouse.up();
  await page.waitForTimeout(300);
  log.push('durante el trazo: ' + JSON.stringify(durante));
  log.push('tras pintar: ' + JSON.stringify(await st()));
  await page.screenshot({ path: base + '01-pincel-circulo.png' });

  // 3) Deslizador de opacidad: arrastre real sobre la pista.
  const slider = await page.evaluate(() => {
    const el = document.querySelector('#layerOpacity');
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height, value: el.value, fill: el.style.getPropertyValue('--fill'), label: document.querySelector('#opacityValue').textContent };
  });
  log.push('deslizador antes: ' + JSON.stringify(slider));
  const destino = slider.left + slider.width * 0.4;
  await page.mouse.move(slider.left + slider.width * 0.95, slider.top + slider.height / 2);
  await page.mouse.down();
  await page.mouse.move(destino, slider.top + slider.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const tras = await page.evaluate(() => {
    const el = document.querySelector('#layerOpacity');
    const s = window.__UIS__.state;
    const l = s.doc.layers.find((x) => x.id === s.selection.layerId);
    return { value: el.value, fill: el.style.getPropertyValue('--fill'), label: document.querySelector('#opacityValue').textContent, opacidadCapa: Math.round((l?.opacity ?? 0) * 100) };
  });
  log.push('deslizador tras arrastrar al 40 %: ' + JSON.stringify(tras));
  await page.screenshot({ path: base + '02-slider-opacidad.png' });
  return log.join('\n');
}
