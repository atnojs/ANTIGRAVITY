# Comprueba en producción que las 35 apps sirven el selector con NANO BANANA 3.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File tools\evidencias\2026-12-10-nano-banana-3-todas\_verif_produccion.ps1
$ErrorActionPreference = 'Stop'
$base = 'https://atnojs.es/apps/'
$apps = @(
  'fusion_triple','dibujo_lineas_copia','imagenes_ia/combinar_imagenes',
  'unified-image-studio','unified-image-studio-hoola','flow_studio','flow_studio_hoola',
  'angulos_de_camara','banco_de_imagenes','clonador','color','creador_memes',
  'crear_historias','decorar_habitacion','dibujo_lineas','editar_generar',
  'editar_generar_1','escenario_modelo','estilizador_prompt','estudio_imagenes',
  'fotos_antonio','galletas_infografias','generador_ia','generador_ia_flux',
  'generar_ai_studio','generar_imagene_personalizadas','imagenes_ia/ajustes_imagen',
  'imagenes_ia/copiar_estilo','imagenes_ia/estilo_json','infografia-referencia',
  'json','outfit','prompts_predeterminados','protocolo_gemini_web','vestir_modelo'
)
$rows = @()
$bridgeOk = $false
try {
    $b = Invoke-WebRequest ('https://atnojs.es/apps/_shared/flow-models-bridge.20261210.js?cb=' + [guid]::NewGuid().ToString('N')) -UseBasicParsing -TimeoutSec 30
    $bridgeOk = ($b.StatusCode -eq 200) -and ($b.Content -match 'flow-nano-banana-3')
    Write-Output ("Puente compartido: status={0} nb3={1}" -f $b.StatusCode, $bridgeOk)
} catch {
    Write-Output ("Puente compartido: ERR {0}" -f $_.Exception.Message)
}
foreach ($app in $apps) {
    $url = $base + $app + '/?cb=' + [guid]::NewGuid().ToString('N')
    try {
        $r = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 45
        $c = $r.Content
        $hasNb3 = ($c -match 'flow-nano-banana-3|Nano Banana 3|NANO BANANA 3')
        $hasBridge = ($c -match 'flow-models-bridge\.20261210\.js')
        $hasVersion = ($c -match '20261210')
        $ok = ($r.StatusCode -eq 200) -and ($hasNb3 -or ($hasBridge -and $bridgeOk))
        $rows += [pscustomobject]@{ app = $app; status = $r.StatusCode; nb3 = $hasNb3; bridge = $hasBridge; version = $hasVersion; ok = $ok }
        Write-Output ("{0} {1} status={2} nb3={3} bridge={4} v={5}" -f ($(if ($ok) { 'OK ' } else { 'REV' })), $app.PadRight(34), $r.StatusCode, $hasNb3, $hasBridge, $hasVersion)
    } catch {
        $rows += [pscustomobject]@{ app = $app; status = 0; nb3 = $false; bridge = $false; version = $false; ok = $false; error = $_.Exception.Message }
        Write-Output ("ERR {0} {1}" -f $app.PadRight(34), $_.Exception.Message)
    }
}
$out = Join-Path $PSScriptRoot 'produccion.json'
$rows | ConvertTo-Json -Depth 4 | Set-Content -Path $out -Encoding utf8
$ko = @($rows | Where-Object { -not $_.ok }).Count
Write-Output ("`nApps: {0} · OK: {1} · REV: {2} · JSON: {3}" -f $rows.Count, ($rows.Count - $ko), $ko, $out)
if ($ko -gt 0) { exit 1 }
