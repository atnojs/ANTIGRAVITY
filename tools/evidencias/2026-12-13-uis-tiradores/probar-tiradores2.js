async (page) => {
  // Comprueba que los tiradores de la capa redimensionan sin desplazarla.
  const log = [];
  const geo = () => page.evaluate(() => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    return { id: l.id, x: l.x, y: l.y, w: l.w, h: l.h };
  });
  const handleAt = (name) => page.evaluate((n) => {
    const st = window.__UIS__.state;
    const l = st.doc.layers.find((x) => x.id === st.selection.layerId) || st.doc.layers[0];
    const sx = n.includes('e') ? 1 : n.includes('w') ? -1 : 0;
    const sy = n.includes('s') ? 1 : n.includes('n') ? -1 : 0;
    return window.__UIS__.renderer.docToScreen(l.x + l.w / 2 + (l.w / 2) * sx, l.y + l.h / 2 + (l.h / 2) * sy);
  }, name);
  const drag = async (from, dx, dy, steps = 8) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(from.x + (dx * i) / steps, from.y + (dy * i) / steps);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    await page.waitForTimeout(200);
  };

  // Asegura la herramienta de selección y que hay capa seleccionada.
  await page.evaluate(() => {
    const st = window.__UIS__.state;
    document.querySelector('[data-tool="select"]').click();
    if (!st.selection.layerId) st.selection.layerId = st.doc.layers[0].id;
  });
  await page.waitForTimeout(250);

  const antes = await geo();
  log.push('antes: ' + JSON.stringify(antes));

  // 1) Clic seco en el tirador este: no debe cambiar nada.
  let p = await handleAt('e');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(200);
  const trasClic = await geo();
  log.push('clic seco: ' + JSON.stringify(trasClic) + ' -> ' + (JSON.stringify(trasClic) === JSON.stringify(antes) ? 'OK sin cambios' : 'MAL cambió'));

  // 2) Arrastre de 40 px a la derecha en el tirador este: w crece, x NO se mueve.
  p = await handleAt('e');
  await drag(p, 40, 0);
  const trasEste = await geo();
  const creció = trasEste.w > antes.w + 20;
  const anclado = Math.abs(trasEste.x - antes.x) <= 1;
  const altoIgual = trasEste.h === antes.h;
  log.push('arrastre e: ' + JSON.stringify(trasEste) + ' -> ' + (creció && anclado && altoIgual ? 'OK (borde oeste fijo)' : 'MAL'));

  // 3) Arrastre de la esquina noroeste 30 px a la izquierda y 20 arriba:
  //    la esquina sureste se queda donde estaba.
  const seAntes = { x: trasEste.x + trasEste.w, y: trasEste.y + trasEste.h };
  p = await handleAt('nw');
  await drag(p, -30, -20);
  const trasNw = await geo();
  const seDespues = { x: trasNw.x + trasNw.w, y: trasNw.y + trasNw.h };
  const seFijo = Math.abs(seDespues.x - seAntes.x) <= 2 && Math.abs(seDespues.y - seAntes.y) <= 2;
  const crecióNw = trasNw.w > trasEste.w + 15 && trasNw.h > trasEste.h + 10;
  log.push('arrastre nw: ' + JSON.stringify(trasNw) + ' -> se fijo=' + JSON.stringify(seDespues) + ' vs ' + JSON.stringify(seAntes) + ' -> ' + (seFijo && crecióNw ? 'OK' : 'MAL'));

  // 4) Comprueba que sigue dentro del lienzo (no se ha ido de lado).
  const doc = await page.evaluate(() => [window.__UIS__.state.doc.width, window.__UIS__.state.doc.height]);
  log.push('documento: ' + JSON.stringify(doc) + ' · capa: ' + JSON.stringify(trasNw));
  return log.join('\n');
}
