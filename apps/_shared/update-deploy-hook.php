<?php
declare(strict_types=1);

/**
 * Actualizador de una sola vez para deploy-hook.php (segunda pasada).
 * Se despliega por el webhook actual, escribe el endpoint nuevo desde main
 * y se borra a sí mismo. No acepta rutas ni contenido del cliente.
 */
$TOKEN = 'e4b8d2f6a1c94e7b8d3f0a2c6e9b1d47';
if (!isset($_GET['t']) || !hash_equals($TOKEN, (string) $_GET['t'])) {
    http_response_code(403);
    exit('forbidden');
}

$target = dirname(dirname(__DIR__)) . '/deploy-hook.php';
$url = 'https://raw.githubusercontent.com/atnojs/ANTIGRAVITY/main/deploy-hook.php';
$context = stream_context_create([
    'http' => ['timeout' => 30, 'user_agent' => 'ANTIGRAVITY-bootstrap/1.0'],
]);
$new = @file_get_contents($url, false, $context);
if ($new === false || strlen($new) < 2000) {
    http_response_code(500);
    exit('fetch');
}
$ok = @file_put_contents($target, $new, LOCK_EX);
@unlink(__FILE__);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['ok' => (bool) $ok, 'bytes' => strlen($new)]);
