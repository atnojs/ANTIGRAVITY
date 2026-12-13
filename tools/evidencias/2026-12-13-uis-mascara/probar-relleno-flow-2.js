async (page) => {
  const base = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-mascara/';
  const log = [];
  // Espera a que el sondeo de Flow recoja el trabajo terminado y aplique el relleno.
  await page.waitForTimeout(9000);
  const estado = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const capa = s.doc.layers.find((l) => /^Relleno de máscara/.test(l.name));
    return {
      capas: s.doc.layers.map((l) => ({ nombre: l.name, x: l.x, y: l.y, w: l.w, h: l.h, res: l.resourceId })),
      capaRelleno: capa ? { id: capa.id, nombre: capa.name, x: capa.x, y: capa.y, w: capa.w, h: capa.h, res: capa.resourceId } : null,
    };
  });
  log.push('capas: ' + JSON.stringify(estado.capas));
  if (!estado.capaRelleno) { log.push('NO se ha aplicado el relleno'); return log.join('\n'); }
  // Comprobación de píxeles: dentro del trazo pintado debe haber relleno;
  // fuera, transparente.
  const pixeles = await page.evaluate(async (resId) => {
    const s = window.__UIS__.state;
    const res = s.resources.get(resId);
    if (!res?.blob) return { error: 'sin blob' };
    const bitmap = await createImageBitmap(res.blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    const leer = (x, y) => Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data);
    return {
      dentro: leer(500, 500),      // en mitad del trazo pintado
      borde: leer(500, 460),
      fueraArriba: leer(500, 200),
      fueraAbajo: leer(500, 800),
      esquina: leer(20, 20),
    };
  }, estado.capaRelleno.res);
  log.push('píxeles: ' + JSON.stringify(pixeles));
  await page.screenshot({ path: base + '04-relleno-aplicado.png' });
  return log.join('\n');
}
