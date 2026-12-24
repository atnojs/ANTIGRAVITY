<?php
/**
 * Título y autor públicos de un vídeo de YouTube para «Añadir enlaces».
 *
 * La CSP del sitio (connect-src) no permite que el navegador llame a
 * youtube.com, así que se consulta el oEmbed desde el mismo origen. No es un
 * proxy abierto: solo acepta URLs de YouTube con un ID de vídeo válido.
 */
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

function ae_json(int $status, array $payload): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Extrae el ID de vídeo de una URL de YouTube o devuelve null. */
function ae_youtube_id(string $url): ?string
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2048) {
        return null;
    }
    $parts = parse_url($url);
    if (!is_array($parts) || !isset($parts['scheme'], $parts['host'])) {
        return null;
    }
    if (strtolower($parts['scheme']) !== 'https' && strtolower($parts['scheme']) !== 'http') {
        return null;
    }
    $host = strtolower($parts['host']);
    $host = preg_replace('/^(www\.|m\.|music\.)/', '', $host) ?? $host;

    if ($host === 'youtu.be') {
        $seg = explode('/', ltrim($parts['path'] ?? '', '/'))[0] ?? '';
        return preg_match('/^[A-Za-z0-9_-]{11}$/', $seg) === 1 ? $seg : null;
    }
    if (in_array($host, ['youtube.com', 'youtube-nocookie.com'], true)) {
        if (!empty($parts['query'])) {
            parse_str($parts['query'], $query);
            $v = is_string($query['v'] ?? null) ? $query['v'] : '';
            if (preg_match('/^[A-Za-z0-9_-]{11}$/', $v) === 1) {
                return $v;
            }
        }
        $path = $parts['path'] ?? '';
        if (preg_match('~^/(?:shorts|embed|live|v)/([A-Za-z0-9_-]{11})(?:/|$)~', $path, $m) === 1) {
            return $m[1];
        }
    }
    return null;
}

function ae_fetch(string $url, float $until): ?string
{
    if (!function_exists('curl_init')) {
        return null;
    }
    $buf = '';
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROXY => '',
        CURLOPT_CONNECTTIMEOUT_MS => 3000,
        CURLOPT_TIMEOUT_MS => max(500, (int) (1000 * ($until - microtime(true)))),
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'EnlacesVarios/1.0 (+https://atnojs.es)',
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
        CURLOPT_WRITEFUNCTION => static function ($ch, $part) use (&$buf): int {
            if (strlen($buf) + strlen($part) > 262144) {
                return 0;
            }
            $buf .= $part;
            return strlen($part);
        },
    ]);
    if (!curl_exec($ch)) {
        curl_close($ch);
        return null;
    }
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return $status === 200 ? $buf : null;
}

$rawUrl = (string) ($_GET['url'] ?? '');
$videoId = ae_youtube_id($rawUrl);
if ($videoId === null) {
    ae_json(400, ['success' => false, 'error' => 'URL de YouTube no válida.']);
}

$oembed = 'https://www.youtube.com/oembed?format=json&url='
    . rawurlencode('https://www.youtube.com/watch?v=' . $videoId);
$body = ae_fetch($oembed, microtime(true) + 6);

if ($body === null) {
    ae_json(502, ['success' => false, 'error' => 'No se pudo consultar YouTube.']);
}

$data = json_decode($body, true);
if (!is_array($data) || !is_string($data['title'] ?? null) || trim($data['title']) === '') {
    ae_json(502, ['success' => false, 'error' => 'YouTube no devolvió el título.']);
}

$title = trim(preg_replace('/\s+/u', ' ', $data['title']) ?? $data['title']);
$author = is_string($data['author_name'] ?? null) ? trim($data['author_name']) : '';
if (function_exists('mb_substr')) {
    $title = mb_substr($title, 0, 300, 'UTF-8');
    $author = mb_substr($author, 0, 200, 'UTF-8');
}

ae_json(200, [
    'success' => true,
    'id' => $videoId,
    'title' => $title,
    'author' => $author,
]);
