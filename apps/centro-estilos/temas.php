<?php
/**
 * Almacén híbrido de temas personalizados para Centro de Estilos.
 * - GET  ?action=list → lista pública de temas personalizados (JSON)
 * - GET  ?action=css  → hoja CSS compilada y sanitizada de todos los temas
 * - POST ?action=save → requiere sesión 'edicion'; valida y guarda tema
 * - POST ?action=delete → requiere sesión 'edicion'; elimina tema por id
 */
declare(strict_types=1);

require_once __DIR__ . '/lib-estilos.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);

function ce_temas_file(): string
{
    return ce_ensure_store_dir() . '/temas.json';
}

function ce_temas_lock()
{
    $handle = fopen(ce_ensure_store_dir() . '/temas.lock', 'c+');
    if ($handle === false) {
        ce_respond(500, ['success' => false, 'error' => 'No se pudo bloquear el almacén de temas.']);
    }
    return $handle;
}

function ce_load_temas_unlocked(): array
{
    $file = ce_temas_file();
    if (!is_file($file)) {
        return [];
    }
    $raw = file_get_contents($file);
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function ce_save_temas_unlocked(array $temas): void
{
    $json = json_encode(array_values($temas), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json === false || file_put_contents(ce_temas_file(), $json, LOCK_EX) === false) {
        ce_respond(500, ['success' => false, 'error' => 'No se pudieron guardar los temas en el servidor.']);
    }
}

ce_install_json_error_handlers();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$action = strtolower(trim((string)($_GET['action'] ?? ($method === 'GET' ? 'list' : ''))));

if ($method === 'GET' && $action === 'list') {
    $lock = ce_temas_lock();
    flock($lock, LOCK_SH);
    $temas = ce_load_temas_unlocked();
    flock($lock, LOCK_UN);
    fclose($lock);

    $catalog = array_map(static function (array $t): array {
        return [
            'id' => $t['id'],
            'nombre' => $t['nombre'],
            'detalle' => $t['detalle'],
            'descripcion' => $t['descripcion'] ?? '',
            'esquema' => $t['esquema'] ?? 'dark',
            'tokens' => $t['tokens'] ?? [],
            'extras' => $t['extras'] ?? [],
            'origen' => $t['origen'] ?? [],
            'skillMarkdown' => $t['skillMarkdown'] ?? '',
            'updatedAt' => $t['updatedAt'] ?? '',
            'custom' => true,
        ];
    }, $temas);

    ce_respond(200, ['success' => true, 'temas' => $catalog, 'count' => count($catalog)]);
}

if ($method === 'GET' && $action === 'css') {
    $lock = ce_temas_lock();
    flock($lock, LOCK_SH);
    $temas = ce_load_temas_unlocked();
    flock($lock, LOCK_UN);
    fclose($lock);

    header('Content-Type: text/css; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');

    $out = "/* Temas personalizados del Centro de Estilos */\n";
    foreach ($temas as $t) {
        if (is_array($t) && !empty($t['id']) && !empty($t['tokens'])) {
            $out .= ce_compile_theme_css($t, true) . "\n";
        }
    }
    echo $out;
    exit;
}

if ($method !== 'POST') {
    ce_respond(405, ['success' => false, 'error' => 'Método no permitido.']);
}

ce_require_access_session();

$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody ?: '', true);
if (!is_array($body) || json_last_error() !== JSON_ERROR_NONE) {
    ce_respond(400, ['success' => false, 'error' => 'El cuerpo no contiene JSON válido.']);
}

$lock = ce_temas_lock();
if (!flock($lock, LOCK_EX)) {
    fclose($lock);
    ce_respond(500, ['success' => false, 'error' => 'No se pudo bloquear el almacén de temas.']);
}
$temas = ce_load_temas_unlocked();

if ($action === 'save') {
    $candidate = is_array($body['tema'] ?? null) ? $body['tema'] : $body;
    $tema = ce_sanitize_theme_payload($candidate);

    $temas = array_values(array_filter($temas, static fn(array $item): bool => ($item['id'] ?? '') !== $tema['id']));
    array_unshift($temas, $tema);
    if (count($temas) > 40) {
        $temas = array_slice($temas, 0, 40);
    }

    ce_save_temas_unlocked($temas);
    flock($lock, LOCK_UN);
    fclose($lock);

    ce_respond(200, [
        'success' => true,
        'tema' => $tema,
        'css' => ce_compile_theme_css($tema, true),
        'count' => count($temas),
    ]);
}

if ($action === 'delete') {
    $id = ce_sanitize_id((string)($body['id'] ?? ''));
    if ($id === '') {
        flock($lock, LOCK_UN);
        fclose($lock);
        ce_respond(400, ['success' => false, 'error' => 'Falta el identificador del tema.']);
    }

    $next = [];
    $deleted = false;
    foreach ($temas as $item) {
        if (($item['id'] ?? '') === $id) {
            $deleted = true;
            continue;
        }
        $next[] = $item;
    }

    if ($deleted) {
        ce_save_temas_unlocked($next);
    }
    flock($lock, LOCK_UN);
    fclose($lock);

    ce_respond($deleted ? 200 : 404, [
        'success' => $deleted,
        'deleted' => $deleted ? 1 : 0,
        'error' => $deleted ? null : 'No existe un tema personalizado con ese identificador.',
    ]);
}

flock($lock, LOCK_UN);
fclose($lock);
ce_respond(400, ['success' => false, 'error' => 'Acción no válida.', 'validActions' => ['list', 'css', 'save', 'delete']]);
