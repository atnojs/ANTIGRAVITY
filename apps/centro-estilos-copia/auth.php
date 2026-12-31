<?php
/**
 * Endpoint de autenticación centralizada para Centro de Estilos (copia aislada).
 * Delega completamente en /auth/lib.php usando el tipo 'edicion' (PW_EDIT / PW_EDIT_SHA256).
 */
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

$authLib = dirname(__DIR__, 2) . '/auth/lib.php';
if (!is_file($authLib)) {
    $authLib = dirname(__DIR__, 3) . '/auth/lib.php';
}
if (!is_file($authLib)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['success' => false, 'error' => 'Módulo de autenticación centralizada no encontrado.'], JSON_UNESCAPED_UNICODE);
    exit;
}

require_once $authLib;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    au_json(200, [
        'success' => true,
        'configurado' => [
            'acceso' => au_configurada('acceso'),
            'edicion' => au_configurada('edicion'),
        ],
        'sesion' => [
            'acceso' => au_sesion_ok('acceso'),
            'edicion' => au_sesion_ok('edicion'),
        ],
    ]);
}

if ($method !== 'POST') {
    au_json(405, ['success' => false, 'error' => 'Método no permitido.']);
}

$datos = [];
$raw = file_get_contents('php://input');
if (is_string($raw) && $raw !== '' && stripos((string) ($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== false) {
    $json = json_decode($raw, true);
    if (is_array($json)) {
        $datos = $json;
    }
}
$datos += $_POST;

$tipo = strtolower(trim((string) ($datos['tipo'] ?? 'edicion')));
if ($tipo !== 'acceso' && $tipo !== 'edicion') {
    au_json(400, ['success' => false, 'error' => 'Tipo de sesión no válido.']);
}

if (strtolower(trim((string) ($datos['action'] ?? ''))) === 'logout') {
    au_cerrar_sesion($tipo);
    au_json(200, ['success' => true, 'tipo' => $tipo]);
}

if (!au_configurada($tipo)) {
    $vars = $tipo === 'edicion' ? 'PW_EDIT / PW_EDIT_SHA256' : 'PW_ACCESS / PW_ACCESS_SHA256';
    au_json(503, ['success' => false, 'error' => "Contraseña centralizada no configurada en el servidor ($vars)."]);
}

$password = (string) ($datos['password'] ?? '');
if (!au_comprobar($tipo, $password)) {
    usleep(250000);
    au_json(403, ['success' => false, 'error' => 'Contraseña incorrecta.']);
}

au_marcar($tipo);
au_json(200, ['success' => true, 'tipo' => $tipo]);
