async (page) => {
  const log = [];
  // Inicia sesión contra el servidor local (la app abre en modo servidor).
  const status = await page.evaluate(async (pw) => {
    const r = await fetch('api.php?action=login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ password: pw }),
    });
    return r.status + ' ' + (await r.text()).slice(0, 80);
  }, 'prueba-local-2026');
  log.push('login: ' + status);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const modo = await page.evaluate(() => window.__UIS__.state.ui.mode);
  log.push('modo: ' + modo);
  const b = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Seguir en local');
    if (btn) { btn.click(); return 'cerrado modal local'; }
    return 'sin modal';
  });
  log.push('modal: ' + b);
  await page.waitForTimeout(500);

  // Texto y guardado en servidor.
  await page.evaluate(() => {
    document.querySelector('#textContent').value = 'vaya mierda';
    document.querySelector('#textSize').value = '64';
    document.querySelector('#addTextBtn').click();
  });
  await page.waitForTimeout(700);
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(2500);
  const estado = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const l = s.doc.layers.filter((x) => x.type === 'text').at(-1);
    return {
      projectId: s.project?.id, docId: s.doc?.id, saveState: s.ui.saveState,
      texto: l ? { id: l.id, x: l.x, y: l.y, w: l.w, h: l.h } : null,
    };
  });
  log.push('tras guardar: ' + JSON.stringify(estado));
  return log.join('\n');
}
