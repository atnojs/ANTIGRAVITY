async (page) => {
  const log = [];
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(3500);
  const dialogo = await page.evaluate(() => {
    const m = document.querySelector('#confirmModal');
    const visible = m && !m.classList.contains('hidden');
    return { visible, texto: visible ? document.querySelector('#confirmText')?.textContent?.slice(0, 80) : null };
  });
  log.push('diálogo del servidor: ' + JSON.stringify(dialogo));
  if (dialogo.visible) {
    await page.evaluate(() => document.querySelector('#confirmOk').click());
    await page.waitForTimeout(2500);
  }
  const estado = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const textos = s.doc.layers.filter((l) => l.type === 'text').map((l) => ({ id: l.id, x: l.x, y: l.y, w: l.w, h: l.h }));
    return { modo: s.ui.mode, doc: [s.doc.width, s.doc.height], textos };
  });
  log.push('tras aceptar: ' + JSON.stringify(estado));
  const t = estado.textos[0];
  log.push(t ? (t.w === 900 && t.h === 300 ? 'MAL sigue la caja vieja' : 'OK caja ceñida ' + t.w + '×' + t.h) : 'sin texto');
  await page.screenshot({ path: 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-texto/31-d2-servidor-ceñido.png' });
  return log.join('\n');
}
