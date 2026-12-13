async (page) => {
  // Abre el modal de exportación desde la barra superior y descarga el PNG.
  await page.getByRole('button', { name: 'Exportar' }).first().click();
  await page.waitForTimeout(1200);
  const espera = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: 'Exportar' }).last().click();
  const descarga = await espera;
  const destino = 'E:/ANTIGRAVITY/tools/evidencias/2026-12-13-uis-arreglo/verificador/41-prod-export-verif.png';
  await descarga.saveAs(destino);
  return descarga.suggestedFilename();
}
