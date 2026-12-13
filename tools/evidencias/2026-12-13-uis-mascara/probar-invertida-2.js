async (page) => {
  const log = [];
  await page.waitForTimeout(9000);
  const capa = await page.evaluate(() => {
    const s = window.__UIS__.state;
    const c = s.doc.layers.find((l) => /^Relleno de máscara/.test(l.name));
    return c ? { nombre: c.name, x: c.x, y: c.y, w: c.w, h: c.h, res: c.resourceId } : null;
  });
  log.push('capa de relleno: ' + JSON.stringify(capa));
  if (!capa) return log.join('\n');
  const pixeles = await page.evaluate(async (resId) => {
    const s = window.__UIS__.state;
    const res = s.resources.get(resId);
    const bitmap = await createImageBitmap(res.blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    const leer = (x, y) => Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data);
    return {
      dentroDelTrazo: leer(500, 500),
      fueraDelTrazoArriba: leer(500, 200),
      fueraDelTrazoEsquina: leer(80, 80),
      fueraDelTrazoAbajo: leer(500, 900),
    };
  }, capa.res);
  log.push('píxeles: ' + JSON.stringify(pixeles));
  await page.screenshot({ path: 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-mascara/06-invertida-aplicada.png' });
  return log.join('\n');
}
