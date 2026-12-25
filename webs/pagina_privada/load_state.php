<?php
header('Content-Type: application/json');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

$ruta_archivo = __DIR__ . '/contenido_web.json';

if (!file_exists($ruta_archivo)) {
    echo json_encode([
        'background' => '',
        'columns' => []
    ]);
    exit;
}

$contenido = file_get_contents($ruta_archivo);
if ($contenido === false) {
    http_response_code(500);
    echo json_encode(['error' => 'No se pudo leer el archivo']);
    exit;
}

$datos = json_decode($contenido, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(500);
    echo json_encode([
        'error' => 'JSON inválido en contenido.json',
        'detalles' => json_last_error_msg()
    ]);
    exit;
}

// La piel Aurora pinta su propio fondo. Con ?sin_fondo=1 no se envía el data URL
// de ~4 MB que el servidor guarda para el fondo personalizado (no se ve en Aurora).
if (isset($_GET['sin_fondo']) && $_GET['sin_fondo'] === '1') {
    $datos['background'] = '';
}

echo json_encode($datos);
?>