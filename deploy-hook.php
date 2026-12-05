<?php
declare(strict_types=1);

/**
 * Despliegue incremental por webhook de GitHub — ANTIGRAVITY
 *
 * No clona el repositorio: descarga de raw.githubusercontent.com solo los
 * archivos que vienen en el push y los escribe en public_html. Sirve para
 * publicar cambios pequeños sin depender del clon completo de Hostinger
 * (el repositorio tiene ~1,6 GB de historial y el clon agota el tiempo).
 *
 * Seguridad:
 *   - Secreto en un fichero FUERA de public_html (`../.deploy-secret`).
 *     Si no existe o es corto, el endpoint responde 503 y no hace nada.
 *   - Firma HMAC SHA-256 de GitHub (X-Hub-Signature-256), comparación
 *     en tiempo constante.
 *   - Solo repo/rama main; lista blanca de rutas; límite de archivos y
 *     de tamaño; escritura atómica; sin URLs controladas por el cliente.
 *
 * Configuración:
 *   - `../.deploy-secret` con el mismo valor que el secreto del webhook.
 *   - Webhook de GitHub: push, application/json, este endpoint.
 */

ini_set('display_errors', '0');
error_reporting(E_ALL);
set_time_limit(180);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const DEPLOY_REPO    = 'atnojs/ANTIGRAVITY';
const DEPLOY_BRANCH  = 'refs/heads/main';
const MAX_FILES      = 60;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_BODY_BYTES = 25 * 1024 * 1024;

$PUBLIC_ROOT = __DIR__;
$SECRET_FILE = dirname(__DIR__) . '/.deploy-secret';
$LOG_FILE    = dirname(__DIR__) . '/.deploy.log';

function deploy_respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode(
        $payload,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

function deploy_log(string $line): void
{
    global $LOG_FILE;
    // Evita que un flujo de peticiones sin firma haga crecer el log sin límite.
    if (is_file($LOG_FILE) && (int) @filesize($LOG_FILE) > 1048576) {
        @unlink($LOG_FILE);
    }
    @file_put_contents(
        $LOG_FILE,
        '[' . date('c') . '] ' . $line . PHP_EOL,
        FILE_APPEND | LOCK_EX
    );
}

function deploy_normalize(string $path): ?string
{
    $path = str_replace('\\', '/', trim($path));
    if ($path === '' || strlen($path) > 240 || str_contains($path, "\0") || $path[0] === '/') {
        return null;
    }
    $parts = explode('/', $path);
    foreach ($parts as $part) {
        if ($part === '' || $part === '.' || $part === '..') {
            return null;
        }
    }
    return $path;
}

function deploy_skip(string $path): bool
{
    $base = strtolower(basename($path));
    if ($base === '.htaccess' || $base === '.user.ini' || $base === '.deploy-secret' || $base === '.deploy.log') {
        return true;
    }
    // Cualquier variante de entorno: .env, .env.local, .env.production...
    if (str_starts_with($base, '.env')) {
        return true;
    }
    if (!str_contains($path, '/')) {
        // Ficheros de raíz que no son producción (documentación, configuración,
        // instaladores, gitlinks). Se omiten sin romper el webhook.
        if (in_array($base, [
            '.gitignore', '.gitattributes', 'agents.md', 'claude.md', 'readme.md',
            'qwen.md', 'soul.md', 'roadmap-infographic-app.md', 'bun.lock',
            'bun_output.txt', 'package.json', 'package-lock.json', 'install.cmd',
            'inicio.md', 'test_node.js', 'generar_repo', 'imagenes_ia_repo',
            'odysseus', 'google',
        ], true)) {
            return true;
        }
        if (preg_match('/\.(md|docx|txt|ps1|cmd|log|zip|sql)$/i', $base) === 1
            && !in_array($base, ['robots.txt', 'sitemap.txt'], true)
        ) {
            return true;
        }
    }
    if (in_array($path, ['estado_sitio.json', 'estado_sitio1.json'], true)) {
        return true;
    }
    if (preg_match('/^estado_[^\/]*\.json$/', $base) === 1) {
        return true;
    }
    if (str_contains($path, '/history_data/') || str_contains($path, '/history_store/')) {
        return true;
    }
    if (str_ends_with($base, '.log')) {
        return true;
    }
    foreach ([
        'tools/',
        '.github/',
        '.git/',
        '.claude/',
        '.private/',
        'keys/',
        'node_modules/',
        '_backups/',
        'Backup/',
        'apps/movi-transfer/',
        'history_data/',
        'history_store/',
        'skills/',
        'cli/',
        'agent/',
        'docs/',
    ] as $skipPrefix) {
        if (str_starts_with($path, $skipPrefix)) {
            return true;
        }
    }
    return false;
}

function deploy_allowed(string $path, string $action): bool
{
    $base = strtolower(basename($path));
    if (in_array($base, ['.htaccess', '.env', '.deploy-secret', '.deploy.log', 'deploy-hook.php'], true)) {
        return false;
    }
    // Los deploy.php antiguos se pueden BORRAR (es la limpieza de seguridad),
    // pero nunca volver a crear por esta vía.
    if ($base === 'deploy.php') {
        return $action === 'delete';
    }
    if (in_array($path, ['estado_sitio.json', 'estado_sitio1.json'], true)) {
        return false;
    }
    if (str_ends_with($base, '.log')) {
        return false;
    }
    foreach ([
        'tools/',
        '.git/',
        '.github/',
        '.private/',
        'keys/',
        'node_modules/',
        '_backups/',
        'Backup/',
        'apps/movi-transfer/',
        'history_data/',
        'history_store/',
    ] as $blocked) {
        if (str_starts_with($path, $blocked)) {
            return false;
        }
    }
    foreach ([
        'apps/',
        'webs/',
        'Paginas/',
        'imagenes/',
        'iconos/',
        'varios/',
        'Reforma/',
        'video-app/',
        'auth/',
    ] as $allowedPrefix) {
        if (str_starts_with($path, $allowedPrefix)) {
            return true;
        }
    }
    if (!str_contains($path, '/')) {
        // Ficheros de raíz que producción sirve y usa.
        return in_array($path, [
            'index.html',
            'script.js',
            'responsive.css',
            'styles.css',
            'validar_password.php',
            'estado_comun.php',
            'estado_copias.php',
            'guardar_cambios.php',
            'load_state.php',
            'db_ping.php',
            'require_active_subscription.php',
            'generate_ppt.js',
            'manifest.json',
            'robots.txt',
            'sitemap.xml',
            'favicon.ico',
        ], true);
    }
    return false;
}

function deploy_raw_url(string $sha, string $path): string
{
    $encoded = implode('/', array_map('rawurlencode', explode('/', $path)));
    return 'https://raw.githubusercontent.com/' . DEPLOY_REPO . '/' . $sha . '/' . $encoded;
}

function deploy_fetch(string $url): ?string
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 30,
            CURLOPT_MAXFILESIZE    => MAX_FILE_BYTES,
            CURLOPT_USERAGENT      => 'ANTIGRAVITY-deploy/1.0',
            CURLOPT_HTTPHEADER     => ['Accept: text/plain, */*'],
        ]);
        $data   = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($data === false || $status !== 200) {
            return null;
        }
    } else {
        // Hostinger tiene cURL; este respaldo permite probar el endpoint en
        // un PHP sin la extensión (por ejemplo, el binario local del repo).
        if (!filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
            return null;
        }
        $context = stream_context_create([
            'http' => [
                'timeout'       => 30,
                'user_agent'    => 'ANTIGRAVITY-deploy/1.0',
                'follow_location' => 0,
            ],
        ]);
        $data = @file_get_contents($url, false, $context);
        if ($data === false) {
            return null;
        }
    }
    if (strlen($data) > MAX_FILE_BYTES) {
        return null;
    }
    return $data;
}

function deploy_target(string $root, string $path): ?string
{
    $target = $root . '/' . $path;
    $dir    = dirname($target);
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        return null;
    }
    $realDir  = realpath($dir);
    $realRoot = realpath($root);
    if ($realDir === false || $realRoot === false) {
        return null;
    }
    $realRoot = rtrim($realRoot, DIRECTORY_SEPARATOR);
    if ($realDir !== $realRoot && !str_starts_with($realDir . DIRECTORY_SEPARATOR, $realRoot . DIRECTORY_SEPARATOR)) {
        return null;
    }
    return $target;
}

/* ── Método y configuración ─────────────────────────────────────────── */

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    deploy_respond(405, ['success' => false, 'error' => 'Método no permitido.']);
}

try {
$secret = is_file($SECRET_FILE) ? trim((string) @file_get_contents($SECRET_FILE)) : '';
if (strlen($secret) < 32) {
    deploy_respond(503, ['success' => false, 'error' => 'Deploy no configurado.']);
}

$raw = file_get_contents('php://input');
if (!is_string($raw) || $raw === '') {
    deploy_respond(400, ['success' => false, 'error' => 'Cuerpo vacío.']);
}
if (strlen($raw) > MAX_BODY_BYTES) {
    deploy_respond(413, ['success' => false, 'error' => 'Payload demasiado grande.']);
}

$signature = (string) ($_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '');
$expected  = 'sha256=' . hash_hmac('sha256', $raw, $secret);
if ($signature === '' || !hash_equals($expected, $signature)) {
    deploy_log('firma inválida');
    deploy_respond(403, ['success' => false, 'error' => 'Firma no válida.']);
}

$event = (string) ($_SERVER['HTTP_X_GITHUB_EVENT'] ?? '');
if ($event === 'ping') {
    deploy_respond(200, ['success' => true, 'pong' => true]);
}
if ($event !== 'push') {
    deploy_respond(202, ['success' => true, 'skipped' => 'evento ' . $event]);
}

$payload = json_decode($raw, true);
if (!is_array($payload)) {
    deploy_respond(400, ['success' => false, 'error' => 'JSON no válido.']);
}

$repo  = (string) ($payload['repository']['full_name'] ?? '');
$ref   = (string) ($payload['ref'] ?? '');
$after = strtolower((string) ($payload['after'] ?? ''));
if ($repo !== DEPLOY_REPO || $ref !== DEPLOY_BRANCH || !preg_match('/^[0-9a-f]{40}$/', $after)) {
    deploy_log('push rechazado repo=' . $repo . ' ref=' . $ref);
    deploy_respond(400, ['success' => false, 'error' => 'Repositorio o rama no válidos.']);
}

/* ── Cambios del push (el último estado de cada ruta manda) ─────────── */

$changes = [];
foreach (($payload['commits'] ?? []) as $commit) {
    if (!is_array($commit)) {
        continue;
    }
    foreach (['added', 'modified'] as $kind) {
        foreach (($commit[$kind] ?? []) as $path) {
            if (is_string($path)) {
                $changes[$path] = 'put';
            }
        }
    }
    foreach (($commit['removed'] ?? []) as $path) {
        if (is_string($path)) {
            $changes[$path] = 'delete';
        }
    }
}

if ($changes === []) {
    deploy_respond(200, ['success' => true, 'deployed' => [], 'deleted' => [], 'note' => 'sin cambios']);
}
$countable = 0;
foreach ($changes as $candidate => $candidateAction) {
    $candidate = deploy_normalize((string) $candidate);
    if ($candidate === null || $candidate === 'deploy-hook.php' || deploy_skip($candidate)) {
        continue;
    }
    $countable++;
}
if ($countable > MAX_FILES) {
    deploy_log('demasiados archivos: ' . $countable);
    deploy_respond(413, ['success' => false, 'error' => 'Demasiados archivos en el push (máximo ' . MAX_FILES . ').']);
}

/* ── Procesar ───────────────────────────────────────────────────────── */

$deployed = [];
$deleted  = [];
$skipped  = [];
$errors   = [];
$start    = time();

foreach ($changes as $path => $action) {
    $path = deploy_normalize((string) $path);
    if ($path === null) {
        $errors[] = 'ruta no válida';
        continue;
    }
    // El propio endpoint no se auto-despliega: se sube a mano por File Manager.
    if ($path === 'deploy-hook.php') {
        $skipped[] = $path;
        continue;
    }
    // Rutas no públicas (tools, .github, secretos, historial...) se omiten sin
    // romper el webhook: un push de documentación no debe dar error.
    if (deploy_skip($path)) {
        $skipped[] = $path;
        continue;
    }
    if (!deploy_allowed($path, $action)) {
        // Un fichero de raíz no listado se omite (no rompe un push de docs);
        // deploy.php en escritura sí es un error de seguridad.
        if (!str_contains($path, '/') && strtolower(basename($path)) !== 'deploy.php') {
            $skipped[] = $path;
            continue;
        }
        $errors[] = $path . ': ruta no permitida';
        continue;
    }
    if (time() - $start > 150) {
        $errors[] = 'tiempo máximo alcanzado; quedan archivos por desplegar';
        break;
    }

    $target = deploy_target($PUBLIC_ROOT, $path);
    if ($target === null) {
        $errors[] = $path . ': destino no válido';
        continue;
    }

    if ($action === 'delete') {
        if (is_file($target) && @unlink($target)) {
            $deleted[] = $path;
        } elseif (!file_exists($target)) {
            $deleted[] = $path;
        } else {
            $errors[] = $path . ': no se pudo borrar';
        }
        continue;
    }

    $content = deploy_fetch(deploy_raw_url($after, $path));
    if ($content === null) {
        $errors[] = $path . ': no se pudo descargar o supera el límite';
        continue;
    }

    $tmp = $target . '.tmp-' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, $content, LOCK_EX) === false) {
        $errors[] = $path . ': no se pudo escribir el temporal';
        @unlink($tmp);
        continue;
    }
    @chmod($tmp, 0644);
    if (!@rename($tmp, $target)) {
        $errors[] = $path . ': no se pudo mover a su destino';
        @unlink($tmp);
        continue;
    }
    $deployed[] = $path;
}

deploy_log('push ' . $after . ' desplegados=' . count($deployed) . ' borrados=' . count($deleted) . ' omitidos=' . count($skipped) . ' errores=' . count($errors));

deploy_respond(
    $errors === [] ? 200 : 500,
    [
        'success'  => $errors === [],
        'commit'   => $after,
        'deployed' => $deployed,
        'deleted'  => $deleted,
        'skipped'  => $skipped,
        'errors'   => $errors,
    ]
);
} catch (Throwable $error) {
    deploy_log('fatal: ' . $error->getMessage());
    deploy_respond(500, ['success' => false, 'error' => 'Error interno al desplegar.']);
}
