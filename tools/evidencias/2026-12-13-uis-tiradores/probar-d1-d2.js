async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/';
  const log = [];
  const estado = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    return {
      crop: s.ui.crop ? { ...s.ui.crop } : null,
      tool: s.selection.tool,
      barraOculta: document.querySelector('#cropBar').classList.contains('hidden'),
      cropModal: !document.querySelector('#cropModal').classList.contains('hidden'),
      resizeModal: !document.querySelector('#resizeModal').classList.contains('hidden'),
      resizeInputs: [document.getElementById('resizeW').value, document.getElementById('resizeH').value],
      doc: [s.doc.width, s.doc.height],
    };
  });

  // 1) Escape con el diálogo de números abierto: cierra el diálogo y el recorte sigue vivo.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  await page.click('#cropNumbersBtn');
  await page.waitForTimeout(350);
  log.push('modal abierto: ' + JSON.stringify(await estado()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  log.push('tras 1er Escape: ' + JSON.stringify(await estado()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  log.push('tras 2º Escape: ' + JSON.stringify(await estado()));

  // 2) En modo Redimensionar, «Números…» hereda el rectángulo pendiente.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  await page.click('[data-crop-mode="resize"]');
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    // Fija un rectángulo pendiente como si se hubiera arrastrado.
    const s = window.__UIS__.state;
    s.ui.crop.w = 1200;
    s.ui.crop.h = 1180;
    document.getElementById('cropSize').textContent = '1200 × 1180 px';
  });
  await page.click('#cropNumbersBtn');
  await page.waitForTimeout(350);
  log.push('resize modal hereda: ' + JSON.stringify(await estado()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);

  // 3) Girar el documento con el recorte activo apaga el marco.
  await page.click('[data-tool="crop"]');
  await page.waitForTimeout(250);
  const previo = await estado();
  await page.evaluate(() => document.getElementById('rotateCwBtn').click());
  await page.waitForTimeout(500);
  log.push('giro con recorte activo · antes crop=' + JSON.stringify(previo.crop) + ' · ' + JSON.stringify(await estado()));
  await page.screenshot({ path: base + '25-despues-escape-y-giro.png' });
  return log.join('\n');
}
