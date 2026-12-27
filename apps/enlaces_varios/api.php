<?php
/**
 * Mis vídeos guardados (enlaces_varios) — API de persistencia en servidor.
 *
 * Lectura pública (GET ?action=state, GET ?action=thumb&f=...) y escritura
 * protegida con la sesión centralizada de edición (`auth/lib.php` -> 'edicion').
 *
 * Los datos viven en `data/` (ignorado en Git salvo `data/.htaccess`) para
 * que los despliegues automáticos desde el repositorio no sobrescriban la
 * biblioteca guardada.
 */
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/auth/lib.php';

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

const EV_MAX_BODY_BYTES = 12 * 1024 * 1024;
const EV_MAX_THUMB_BYTES = 3 * 1024 * 1024;
const EV_MAX_CATEGORIES = 200;
const EV_MAX_VIDEOS = 5000;
const EV_MAX_BACKUPS = 20;

function ev_json(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ev_htaccess_deny_rules(): string
{
    return "Options -Indexes\n"
        . "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n"
        . "<IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n</IfModule>\n";
}

function ev_data_dir(): string
{
    $dir = __DIR__ . '/data';
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        ev_json(500, ['success' => false, 'error' => 'No se pudo crear la carpeta de datos en el servidor.']);
    }
    $htaccess = $dir . '/.htaccess';
    if (!is_file($htaccess)) {
        @file_put_contents($htaccess, ev_htaccess_deny_rules(), LOCK_EX);
    }
    return $dir;
}

function ev_thumbs_dir(): string
{
    $dir = ev_data_dir() . '/thumbs';
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        ev_json(500, ['success' => false, 'error' => 'No se pudo crear la carpeta de miniaturas.']);
    }
    return $dir;
}

function ev_backups_dir(): string
{
    $dir = ev_data_dir() . '/backups';
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        ev_json(500, ['success' => false, 'error' => 'No se pudo crear la carpeta de copias de seguridad.']);
    }
    return $dir;
}

function ev_library_file(): string
{
    return ev_data_dir() . '/library.json';
}

function ev_backup_file(): string
{
    return ev_data_dir() . '/library.backup.json';
}

function ev_default_categories(): array
{
    return [
        ['id' => 'comida',     'name' => 'Comida',         'color' => '#fbbf24', 'icon' => 'chef'],
        ['id' => 'tecnologia', 'name' => 'Tecnología',     'color' => '#22d3ee', 'icon' => 'cpu'],
        ['id' => 'ia',         'name' => 'IA',             'color' => '#a78bfa', 'icon' => 'spark'],
        ['id' => 'hardware',   'name' => 'Hardware',       'color' => '#34d399', 'icon' => 'chip'],
        ['id' => 'windows',    'name' => 'Trucos Windows', 'color' => '#38bdf8', 'icon' => 'window'],
        ['id' => 'favoritos',  'name' => 'Favoritos',      'color' => '#fbbf24', 'icon' => 'star'],
    ];
}

function ev_default_state(): array
{
    return [
        'version' => 1,
        'updatedAt' => 0,
        'favoritosAdded' => true,
        'categories' => ev_default_categories(),
        'videos' => [],
    ];
}

function ev_clean_text(mixed $value, int $max, bool $multiline = false): string
{
    if (!is_string($value)) {
        return '';
    }
    $pattern = $multiline ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u' : '/[\x00-\x1F\x7F]+/u';
    $clean = preg_replace($pattern, $multiline ? "\n" : ' ', $value);
    if ($clean === null) {
        $clean = '';
    }
    if (!$multiline) {
        $clean = preg_replace('/\s+/u', ' ', $clean) ?? $clean;
    } else {
        $clean = str_replace("\r\n", "\n", $clean);
        $clean = str_replace("\r", "\n", $clean);
    }
    $clean = trim($clean);
    if (function_exists('mb_substr')) {
        return mb_substr($clean, 0, $max, 'UTF-8');
    }
    $cut = preg_replace('/^(.{0,' . $max . '}).*$/us', '$1', $clean);
    return $cut === null ? substr($clean, 0, $max) : $cut;
}

function ev_clean_id(mixed $value, string $fallback = ''): string
{
    if (!is_string($value)) {
        return $fallback;
    }
    $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', $value) ?? '';
    $clean = substr($clean, 0, 64);
    return $clean !== '' ? $clean : $fallback;
}

function ev_clean_color(mixed $value): string
{
    if (is_string($value) && preg_match('/^#[0-9a-fA-F]{6}$/', trim($value)) === 1) {
        return strtolower(trim($value));
    }
    return '#22d3ee';
}

function ev_clean_url(mixed $value): string
{
    if (!is_string($value)) {
        return '';
    }
    $url = trim($value);
    if (strlen($url) > 2048) {
        return '';
    }
    if (preg_match('#^https?://[^\s<>"\']+$#i', $url) !== 1) {
        return '';
    }
    return $url;
}

function ev_thumb_filename_from_url(string $url): ?string
{
    if (preg_match('#^(?:\./)?api\.php\?action=thumb&f=([a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif))$#', $url, $m) === 1) {
        return $m[1];
    }
    return null;
}

function ev_save_base64_thumb(string $dataUrl, string $videoId): ?string
{
    if (preg_match('/^data:image\/(?:jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+\/=\s]+)$/i', $dataUrl, $matches) !== 1) {
        return null;
    }
    $b64 = preg_replace('/\s+/', '', $matches[1]) ?? '';
    $bytes = base64_decode($b64, true);
    if ($bytes === false || $bytes === '' || strlen($bytes) > EV_MAX_THUMB_BYTES) {
        return null;
    }
    $info = @getimagesizefromstring($bytes);
    if ($info === false || !isset($info['mime'])) {
        return null;
    }
    $mimeMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    $mime = strtolower((string) $info['mime']);
    if (!isset($mimeMap[$mime])) {
        return null;
    }
    $ext = $mimeMap[$mime];
    $safeId = ev_clean_id($videoId, 'v');
    $filename = 'th_' . $safeId . '_' . bin2hex(random_bytes(5)) . '.' . $ext;
    $dest = ev_thumbs_dir() . '/' . $filename;
    if (file_put_contents($dest, $bytes, LOCK_EX) === false) {
        return null;
    }
    return 'api.php?action=thumb&f=' . $filename;
}

function ev_sanitize_state(array $raw): array
{
    $rawCats = is_array($raw['categories'] ?? null) ? $raw['categories'] : [];
    $categories = [];
    $seenCats = [];
    foreach ($rawCats as $cat) {
        if (!is_array($cat)) {
            continue;
        }
        $id = ev_clean_id($cat['id'] ?? '');
        $name = ev_clean_text($cat['name'] ?? '', 60);
        if ($id === '' || $name === '' || isset($seenCats[$id])) {
            continue;
        }
        $seenCats[$id] = true;
        $icon = ev_clean_id($cat['icon'] ?? 'folder', 'folder');
        $categories[] = [
            'id' => $id,
            'name' => $name,
            'color' => ev_clean_color($cat['color'] ?? '#22d3ee'),
            'icon' => substr($icon, 0, 24),
        ];
        if (count($categories) >= EV_MAX_CATEGORIES) {
            break;
        }
    }
    if ($categories === []) {
        ev_json(400, ['success' => false, 'error' => 'Debe existir al menos una carpeta válida.']);
    }

    $validCatIds = [];
    foreach ($categories as $cat) {
        $validCatIds[$cat['id']] = true;
    }
    $fallbackCatId = $categories[0]['id'];

    $allowedPlatforms = [
        'youtube' => true,
        'instagram' => true,
        'facebook' => true,
        'tiktok' => true,
        'x' => true,
        'vimeo' => true,
        'web' => true,
    ];

    $rawVideos = is_array($raw['videos'] ?? null) ? $raw['videos'] : [];
    $videos = [];
    $seenVideos = [];
    $thumbsDir = ev_thumbs_dir();

    foreach ($rawVideos as $item) {
        if (!is_array($item)) {
            continue;
        }
        $id = ev_clean_id($item['id'] ?? '');
        if ($id === '') {
            $id = 'v_' . bin2hex(random_bytes(6));
        }
        if (isset($seenVideos[$id])) {
            continue;
        }
        $url = ev_clean_url($item['url'] ?? '');
        $phrase = ev_clean_text($item['phrase'] ?? '', 140);
        if ($url === '' || $phrase === '') {
            continue;
        }
        $seenVideos[$id] = true;

        $catId = ev_clean_id($item['category'] ?? '', $fallbackCatId);
        if (!isset($validCatIds[$catId])) {
            $catId = $fallbackCatId;
        }

        $title = ev_clean_text($item['title'] ?? '', 180);
        $notes = ev_clean_text($item['notes'] ?? '', 800, true);

        $plat = strtolower(ev_clean_id($item['platform'] ?? 'web', 'web'));
        if (!isset($allowedPlatforms[$plat])) {
            $plat = 'web';
        }

        $thumbKind = strtolower(ev_clean_id($item['thumbKind'] ?? 'generada', 'generada'));
        if ($thumbKind !== 'original' && $thumbKind !== 'propia' && $thumbKind !== 'generada') {
            $thumbKind = 'generada';
        }

        $rawThumb = is_string($item['thumb'] ?? null) ? trim($item['thumb']) : '';
        $thumb = '';

        if ($thumbKind === 'propia') {
            if (strpos($rawThumb, 'data:image/') === 0) {
                $savedThumb = ev_save_base64_thumb($rawThumb, $id);
                if ($savedThumb !== null) {
                    $thumb = $savedThumb;
                } else {
                    $thumbKind = 'generada';
                }
            } else {
                $fname = ev_thumb_filename_from_url($rawThumb);
                if ($fname !== null && is_file($thumbsDir . '/' . $fname)) {
                    $thumb = 'api.php?action=thumb&f=' . $fname;
                } else {
                    $extUrl = ev_clean_url($rawThumb);
                    if ($extUrl !== '') {
                        $thumb = $extUrl;
                    } else {
                        $thumbKind = 'generada';
                    }
                }
            }
        } elseif ($thumbKind === 'original') {
            $extUrl = ev_clean_url($rawThumb);
            if ($extUrl !== '') {
                $thumb = $extUrl;
            } else {
                $thumbKind = 'generada';
            }
        }
        // Para 'generada' se omite base64 en disco: el navegador la dibuja al vuelo y refleja cambios de carpeta.

        $createdAt = isset($item['createdAt']) && is_numeric($item['createdAt'])
            ? (int) $item['createdAt']
            : (int) round(microtime(true) * 1000);

        $videos[] = [
            'id' => $id,
            'url' => $url,
            'phrase' => $phrase,
            'category' => $catId,
            'title' => $title,
            'notes' => $notes,
            'platform' => $plat,
            'thumb' => $thumb,
            'thumbKind' => $thumbKind,
            'favorite' => !empty($item['favorite']),
            'seen' => !empty($item['seen']),
            'createdAt' => $createdAt,
        ];
        if (count($videos) >= EV_MAX_VIDEOS) {
            break;
        }
    }

    return [
        'categories' => $categories,
        'videos' => $videos,
    ];
}

function ev_read_json_file(string $path): ?array
{
    if (!is_file($path)) {
        return null;
    }
    $raw = @file_get_contents($path);
    if (!is_string($raw) || $raw === '') {
        return null;
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded) || !is_array($decoded['categories'] ?? null) || !is_array($decoded['videos'] ?? null)) {
        return null;
    }
    return $decoded;
}

function ev_ensure_favoritos_folder(array $decoded): array
{
    if (!empty($decoded['favoritosAdded'])) {
        return $decoded;
    }
    foreach (($decoded['categories'] ?? []) as $cat) {
        if (is_array($cat) && ($cat['id'] ?? '') === 'favoritos') {
            $decoded['favoritosAdded'] = true;
            return $decoded;
        }
    }
    $decoded['categories'][] = ['id' => 'favoritos', 'name' => 'Favoritos', 'color' => '#fbbf24', 'icon' => 'star'];
    $decoded['favoritosAdded'] = true;
    return $decoded;
}

function ev_load_state_unlocked(): array
{
    $primary = ev_read_json_file(ev_library_file());
    if ($primary !== null) {
        return ev_ensure_favoritos_folder($primary);
    }
    $backup = ev_read_json_file(ev_backup_file());
    if ($backup !== null) {
        return ev_ensure_favoritos_folder($backup);
    }
    return ev_default_state();
}

function ev_write_atomic(string $dest, string $content): bool
{
    $tmp = $dest . '.tmp-' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $content, LOCK_EX) === false) {
        @unlink($tmp);
        return false;
    }
    if (!@rename($tmp, $dest)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

function ev_collect_thumb_files(?array $state): array
{
    if (!is_array($state) || !is_array($state['videos'] ?? null)) {
        return [];
    }
    $used = [];
    foreach ($state['videos'] as $v) {
        if (!is_array($v) || !is_string($v['thumb'] ?? null)) {
            continue;
        }
        $fname = ev_thumb_filename_from_url($v['thumb']);
        if ($fname !== null) {
            $used[$fname] = true;
        }
    }
    return $used;
}

function ev_prune_unused_thumbs(array $current, ?array $backup): void
{
    $dir = ev_thumbs_dir();
    $entries = @scandir($dir);
    if ($entries === false) {
        return;
    }
    $keep = ev_collect_thumb_files($current) + ev_collect_thumb_files($backup);
    $cutoff = time() - 60;
    foreach ($entries as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }
        if (isset($keep[$entry])) {
            continue;
        }
        $path = $dir . '/' . $entry;
        if (!is_file($path)) {
            continue;
        }
        $mtime = @filemtime($path);
        if ($mtime !== false && $mtime < $cutoff) {
            @unlink($path);
        }
    }
}

function ev_rotate_backup(string $previousRaw): void
{
    $dir = ev_backups_dir();
    $stamp = date('Ymd_His') . '_' . bin2hex(random_bytes(2));
    @file_put_contents($dir . '/library_' . $stamp . '.json', $previousRaw, LOCK_EX);

    $files = @glob($dir . '/library_*.json');
    if (!is_array($files) || count($files) <= EV_MAX_BACKUPS) {
        return;
    }
    usort($files, static fn(string $a, string $b): int => (@filemtime($a) ?: 0) <=> (@filemtime($b) ?: 0));
    $toDelete = count($files) - EV_MAX_BACKUPS;
    for ($i = 0; $i < $toDelete; $i++) {
        @unlink($files[$i]);
    }
}

function ev_read_json_body(): array
{
    $len = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len > EV_MAX_BODY_BYTES) {
        ev_json(413, ['success' => false, 'error' => 'La petición supera el tamaño máximo permitido.']);
    }
    $raw = file_get_contents('php://input', false, null, 0, EV_MAX_BODY_BYTES + 1);
    if (!is_string($raw) || $raw === '') {
        ev_json(400, ['success' => false, 'error' => 'Cuerpo de petición vacío.']);
    }
    if (strlen($raw) > EV_MAX_BODY_BYTES) {
        ev_json(413, ['success' => false, 'error' => 'La petición supera el tamaño máximo permitido.']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        ev_json(400, ['success' => false, 'error' => 'JSON inválido.']);
    }
    return $decoded;
}

/* ── Despacho de acciones ──────────────────────────────────────────────── */

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = strtolower(trim((string) ($_GET['action'] ?? 'state')));

// 1. Servir miniatura almacenada en data/thumbs/ (sin tocar sesión ni JSON)
if ($method === 'GET' && $action === 'thumb') {
    $file = (string) ($_GET['f'] ?? '');
    if (preg_match('/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/', $file) !== 1) {
        http_response_code(400);
        exit;
    }
    $path = __DIR__ . '/data/thumbs/' . $file;
    if (!is_file($path)) {
        http_response_code(404);
        exit;
    }
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    $mime = match ($ext) {
        'png' => 'image/png',
        'webp' => 'image/webp',
        'gif' => 'image/gif',
        default => 'image/jpeg',
    };
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . (string) filesize($path));
    header('Cache-Control: public, max-age=31536000, immutable');
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}

// 2. Obtener biblioteca actual + estado de sesión
if ($method === 'GET' && $action === 'state') {
    $dataDir = ev_data_dir();
    $lock = fopen($dataDir . '/library.lock', 'c+');
    if ($lock === false || !flock($lock, LOCK_SH)) {
        if ($lock !== false) {
            fclose($lock);
        }
        ev_json(500, ['success' => false, 'error' => 'No se pudo leer la biblioteca del servidor.']);
    }
    $stored = ev_load_state_unlocked();
    flock($lock, LOCK_UN);
    fclose($lock);

    ev_json(200, [
        'success' => true,
        'authConfigured' => au_configurada('edicion'),
        'canEdit' => au_sesion_ok('edicion'),
        'updatedAt' => (int) ($stored['updatedAt'] ?? 0),
        'state' => [
            'categories' => $stored['categories'] ?? ev_default_categories(),
            'videos' => $stored['videos'] ?? [],
        ],
    ]);
}

if ($method !== 'POST') {
    ev_json(405, ['success' => false, 'error' => 'Método no permitido.']);
}

// 3. Iniciar / cerrar sesión de edición (auth/lib.php)
if ($action === 'login') {
    if (!au_configurada('edicion')) {
        ev_json(503, [
            'success' => false,
            'error' => 'La contraseña de edición (PW_EDIT) no está configurada en el servidor.',
        ]);
    }
    $body = ev_read_json_body();
    $password = (string) ($body['password'] ?? '');
    if (!au_comprobar('edicion', $password)) {
        usleep(250000);
        ev_json(403, ['success' => false, 'error' => 'Contraseña incorrecta.']);
    }
    au_marcar('edicion');
    ev_json(200, ['success' => true, 'canEdit' => true]);
}

if ($action === 'logout') {
    au_cerrar_sesion('edicion');
    ev_json(200, ['success' => true, 'canEdit' => false]);
}

// 3-bis. Marcar o quitar UN favorito, sin guardar el resto de la biblioteca.
// Acción pública de un clic: no pide contraseña ni concede permiso de edición.
// Solo cambia el campo favorite de un vídeo existente (y lo saca de la
// carpeta Favoritos si deja de serlo); el resto de escrituras sigue protegido.
if ($action === 'favorite') {
    $body = ev_read_json_body();
    $videoId = ev_clean_id($body['id'] ?? '');
    if ($videoId === '' || !array_key_exists('favorite', $body) || !is_bool($body['favorite'])) {
        ev_json(400, ['success' => false, 'error' => 'Faltan el vídeo o el valor de favorito.']);
    }
    $wanted = $body['favorite'];

    $dataDir = ev_data_dir();
    $lock = fopen($dataDir . '/library.lock', 'c+');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        if ($lock !== false) {
            fclose($lock);
        }
        ev_json(500, ['success' => false, 'error' => 'No se pudo bloquear la biblioteca para guardar el favorito.']);
    }

    $state = ev_load_state_unlocked();
    $currentFile = ev_library_file();
    $previousRaw = is_file($currentFile) ? @file_get_contents($currentFile) : null;
    $previousUpdatedAt = (int) ($state['updatedAt'] ?? 0);

    $targetIndex = -1;
    foreach (($state['videos'] ?? []) as $index => $item) {
        if (is_array($item) && (string) ($item['id'] ?? '') === $videoId) {
            $targetIndex = $index;
            break;
        }
    }
    if ($targetIndex < 0) {
        flock($lock, LOCK_UN);
        fclose($lock);
        ev_json(404, ['success' => false, 'error' => 'Ese vídeo ya no está en la biblioteca.']);
    }

    $video = $state['videos'][$targetIndex];
    $changed = ((bool) ($video['favorite'] ?? false)) !== $wanted;
    if ($wanted === false && (string) ($video['category'] ?? '') === 'favoritos') {
        foreach (($state['categories'] ?? []) as $cat) {
            if (!is_array($cat) || (string) ($cat['id'] ?? '') === 'favoritos') {
                continue;
            }
            $nextCat = (string) ($cat['id'] ?? '');
            if ($nextCat !== '' && $nextCat !== (string) ($video['category'] ?? '')) {
                $video['category'] = $nextCat;
                $changed = true;
            }
            break;
        }
    }

    $newUpdatedAt = $previousUpdatedAt;
    if ($changed) {
        $video['favorite'] = $wanted;
        $state['videos'][$targetIndex] = $video;
        $nowMs = (int) round(microtime(true) * 1000);
        $newUpdatedAt = $nowMs > $previousUpdatedAt ? $nowMs : ($previousUpdatedAt + 1);
        $state['updatedAt'] = $newUpdatedAt;
        $state['ultimaActualizacion'] = date('Y-m-d H:i:s');
        $json = json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json === false) {
            flock($lock, LOCK_UN);
            fclose($lock);
            ev_json(500, ['success' => false, 'error' => 'No se pudo serializar la biblioteca.']);
        }
        if (is_string($previousRaw) && $previousRaw !== '') {
            ev_write_atomic(ev_backup_file(), $previousRaw);
            ev_rotate_backup($previousRaw);
        }
        if (!ev_write_atomic($currentFile, $json)) {
            flock($lock, LOCK_UN);
            fclose($lock);
            ev_json(500, ['success' => false, 'error' => 'No se pudo escribir el archivo en el servidor.']);
        }
    }
    flock($lock, LOCK_UN);
    fclose($lock);

    ev_json(200, [
        'success' => true,
        'updatedAt' => $newUpdatedAt,
        'video' => [
            'id' => $videoId,
            'favorite' => (bool) ($video['favorite'] ?? false),
            'category' => (string) ($video['category'] ?? ''),
        ],
    ]);
}

// A partir de aquí todas las acciones modifican el servidor: exigen sesión de edición.
if (!au_sesion_ok('edicion')) {
    ev_json(401, [
        'success' => false,
        'needsAuth' => true,
        'error' => 'Debes desbloquear el modo edición con tu contraseña para guardar cambios.',
    ]);
}

// 4. Subir miniatura suelta (útil al guardar o importar copias con muchas imágenes)
if ($action === 'cover') {
    $body = ev_read_json_body();
    $cover = null;
    try {
        require_once __DIR__ . '/cover.php';
        $cover = ev_cover(ev_clean_url($body['url'] ?? ''));
    } catch (Throwable $e) {
        // La falta de miniatura nunca debe impedir guardar el enlace.
    }
    ev_json(200, ['success' => true, 'image' => $cover]);
}

if ($action === 'upload_thumb') {
    $body = ev_read_json_body();
    $dataUrl = (string) ($body['dataUrl'] ?? '');
    $videoId = ev_clean_id($body['videoId'] ?? '', 'v');
    $savedUrl = ev_save_base64_thumb($dataUrl, $videoId);
    if ($savedUrl === null) {
        ev_json(400, ['success' => false, 'error' => 'Imagen no válida o demasiado grande (máx. 3 MB).']);
    }
    ev_json(200, ['success' => true, 'url' => $savedUrl]);
}

// 5. Guardar biblioteca completa (carpetas + vídeos + su orden)
if ($action === 'save') {
    $body = ev_read_json_body();
    $incoming = $body['state'] ?? null;
    if (!is_array($incoming)) {
        ev_json(400, ['success' => false, 'error' => 'Faltan los datos de la biblioteca.']);
    }

    $baseUpdatedAt = isset($body['baseUpdatedAt']) && is_numeric($body['baseUpdatedAt'])
        ? (int) $body['baseUpdatedAt']
        : null;
    $force = !empty($body['force']);

    $dataDir = ev_data_dir();
    $lock = fopen($dataDir . '/library.lock', 'c+');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        if ($lock !== false) {
            fclose($lock);
        }
        ev_json(500, ['success' => false, 'error' => 'No se pudo bloquear la biblioteca para guardar.']);
    }

    $currentFile = ev_library_file();
    $previous = ev_read_json_file($currentFile);
    $previousUpdatedAt = is_array($previous) ? (int) ($previous['updatedAt'] ?? 0) : 0;

    if (!$force && $baseUpdatedAt !== null && $previousUpdatedAt > 0 && $baseUpdatedAt !== $previousUpdatedAt) {
        flock($lock, LOCK_UN);
        fclose($lock);
        ev_json(409, [
            'success' => false,
            'conflict' => true,
            'error' => 'Había cambios más recientes en el servidor desde otro dispositivo o pestaña.',
            'updatedAt' => $previousUpdatedAt,
            'state' => [
                'categories' => $previous['categories'] ?? ev_default_categories(),
                'videos' => $previous['videos'] ?? [],
            ],
        ]);
    }

    $sanitized = ev_sanitize_state($incoming);
    $nowMs = (int) round(microtime(true) * 1000);
    $newUpdatedAt = $nowMs > $previousUpdatedAt ? $nowMs : ($previousUpdatedAt + 1);

    $payload = [
        'version' => 1,
        'updatedAt' => $newUpdatedAt,
        'favoritosAdded' => true,
        'ultimaActualizacion' => date('Y-m-d H:i:s'),
        'categories' => $sanitized['categories'],
        'videos' => $sanitized['videos'],
    ];
    $json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        flock($lock, LOCK_UN);
        fclose($lock);
        ev_json(500, ['success' => false, 'error' => 'No se pudo serializar la biblioteca.']);
    }

    if (is_array($previous)) {
        $prevCanonical = json_encode(
            ['categories' => $previous['categories'] ?? [], 'videos' => $previous['videos'] ?? []],
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );
        $nextCanonical = json_encode($sanitized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($prevCanonical !== $nextCanonical) {
            $prevRaw = json_encode($previous, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if (is_string($prevRaw)) {
                ev_write_atomic(ev_backup_file(), $prevRaw);
                ev_rotate_backup($prevRaw);
            }
        }
    }

    if (!ev_write_atomic($currentFile, $json)) {
        flock($lock, LOCK_UN);
        fclose($lock);
        ev_json(500, ['success' => false, 'error' => 'No se pudo escribir el archivo en el servidor.']);
    }

    ev_prune_unused_thumbs($sanitized, $previous);
    flock($lock, LOCK_UN);
    fclose($lock);

    ev_json(200, [
        'success' => true,
        'canEdit' => true,
        'updatedAt' => $newUpdatedAt,
        'state' => $sanitized,
    ]);
}

ev_json(400, ['success' => false, 'error' => 'Acción no reconocida.']);
