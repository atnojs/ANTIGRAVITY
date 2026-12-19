<?php
/**
 * Endpoint de salud de la copia Hoola.
 *
 * Esta app no llama a proveedores de IA ni necesita claves: por eso su proxy
 * solo responde a la acción cerrada `health`, sin aceptar destinos ni acciones
 * arbitrarias. El proxy canónico de apps con IA no aplica a este caso.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if (!in_array($method, ['GET', 'POST'], true)) {
    http_response_code(405);
    header('Allow: GET, POST');
    echo json_encode(['success' => false, 'error' => 'Método no permitido.']);
    exit;
}

$action = isset($_GET['action']) ? strtolower(trim((string) $_GET['action'])) : 'health';
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    if (is_string($raw) && trim($raw) !== '') {
        $body = json_decode($raw, true);
        if (is_array($body) && isset($body['action'])) {
            $action = strtolower(trim((string) $body['action']));
        }
    }
}

if ($action !== 'health') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Acción no disponible.']);
    exit;
}

echo json_encode([
    'success' => true,
    'app' => 'centro-mando-hoola',
    'version' => '2026-12-19a',
    'status' => 'ok',
    'ai' => false,
    'configured' => ['openai' => false, 'openrouter' => false],
], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
