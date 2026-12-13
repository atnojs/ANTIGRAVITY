async (page) => {
  const espera = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: 'Exportar' }).last().click();
  const descarga = await espera;
  const destino = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-arreglo/14-export-local.png';
  await descarga.saveAs(destino);
  return descarga.suggestedFilename();
}
