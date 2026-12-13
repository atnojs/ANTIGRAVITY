async (page) => {
  const log = [];
  const estado = () => page.evaluate(() => {
    const s = window.__UIS__.state;
    return {
      doc: [s.doc.width, s.doc.height],
      crop: s.ui.crop ? [s.ui.crop.w, s.ui.crop.h] : null,
      tool: s.selection.tool,
      barra: !document.querySelector('#cropBar').classList.contains('hidden'),
      cropModal: !document.querySelector('#cropModal').classList.contains('hidden'),
    };
  });
  const activar = async () => {
    const activo = await page.evaluate(() => Boolean(window.__UIS__.state.ui.crop));
    if (!activo) await page.click('[data-tool="crop"]');
    await page.waitForTimeout(300);
  };

  // D4: Escape con el foco dentro del campo cierra el diálogo.
  await activar();
  await page.click('#cropNumbersBtn');
  await page.waitForTimeout(350);
  await page.click('#cropX');
  log.push('foco en cropX: ' + await page.evaluate(() => document.activeElement?.id));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
  log.push('D4 tras Escape en el campo: ' + JSON.stringify(await estado()));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // Deja el documento en 700×600 con el diálogo de números.
  await activar();
  await page.click('#cropNumbersBtn');
  await page.waitForTimeout(350);
  await page.fill('#cropW', '700');
  await page.fill('#cropH', '600');
  await page.click('#doCropBtn');
  await page.waitForTimeout(600);
  log.push('documento recortado: ' + JSON.stringify(await estado()));

  // Proyecto nuevo (B) y vuelta al anterior con el recorte activo.
  await page.click('#newProjectBtn');
  await page.waitForTimeout(700);
  await activar();
  log.push('B con recorte activo: ' + JSON.stringify(await estado()));
  await page.keyboard.press('Control+o');
  await page.waitForTimeout(800);
  const lista = await page.evaluate(() => document.querySelectorAll('#projectModalList [data-project-id]').length);
  log.push('proyectos en la lista: ' + lista);
  await page.evaluate(() => {
    const items = document.querySelectorAll('#projectModalList [data-project-id]');
    if (items.length) items[items.length - 1].click();
  });
  await page.waitForTimeout(1200);
  log.push('D3 tras abrir otro proyecto: ' + JSON.stringify(await estado()));
  await page.screenshot({ path: 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-tiradores/26-despues-proyecto-y-marco.png' });
  return log.join('\n');
}
