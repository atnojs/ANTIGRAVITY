<?php
declare(strict_types=1);
/**
 * Proxy seguro multimodelo — Fusión Triple IA (apps/fusion_triple)
 *
 * Claves SOLO desde el entorno (.htaccess raíz de Hostinger):
 *   - OPENAI_API_KEY (alias O) → OpenAI image 2 / image 2.5 (/v1/images/edits multipart, 2 referencias)
 *   - R                        → OpenRouter (Gemini imagen y Qwen Image 3 Pro)
 *
 * Acciones permitidas (lista blanca cerrada):
 *   GET                         → estado y catálogo (sin gastar API, sin exponer claves)
 *   POST { action: "health" }   → estado, versión y catálogo
 *   POST { action: "models" }   → modelos de imagen reales de la cuenta OpenAI
 *   POST { action: "generate", mode, imageA, imageB, model, aspectRatio, resolution, extraPrompt? }
 */

require_once __DIR__ . '/image-models.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
set_time_limit(180);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

const APP_VERSION       = '20261205-fusion-triple-3';
const MAX_REQUEST_BYTES = 48 * 1024 * 1024;
const MAX_EXTRA_CHARS   = 2400;

function ft_respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ft_secret(string $name): string {
    return ag_image_key(__DIR__, $name);
}

function ft_configured(): array {
    return [
        'openai'     => (ft_secret('OPENAI_API_KEY') !== '' || ft_secret('O') !== ''),
        'openrouter' => ft_secret('R') !== '',
    ];
}

function ft_mode_prompts(): array {
    return [
        'estilo' => [
            'label'  => 'Transferir estilo',
            'prompt' => 'Transforma la PRIMERA imagen (Imagen A) aplicando ÚNICAMENTE el estilo artístico, la técnica de ilustración o renderizado, el tipo de trazo, el sombreado, las texturas y la paleta cromática de la SEGUNDA imagen (Imagen B). Mantén con máxima fidelidad al sujeto de la Imagen A: su identidad facial, peinado, expresión, postura corporal exacta, ropa, encuadre y el mismo fondo o escenario de la Imagen A. NO copies la persona, ni la pose, ni el vestuario ni el fondo de la Imagen B; utiliza la Imagen B exclusivamente como referencia de estilo visual. Todo texto que pudiera aparecer en la imagen debe estar obligatoriamente en español.',
        ],
        'identidad' => [
            'label'  => 'Transferir identidad',
            'prompt' => 'Recrea la SEGUNDA imagen (Imagen B) con los protagonistas de la PRIMERA imagen (Imagen A). Conserva exactamente la misma postura corporal, los gestos de brazos y manos, la expresión facial, el vestuario completo, los accesorios, el encuadre, el fondo y el estilo artístico o técnica visual de la Imagen B, integrando a cada protagonista de la Imagen A con su identidad física completa de forma totalmente natural y coherente con el trazo, la iluminación y la expresión de la Imagen B. Todo texto que pudiera aparecer en la imagen debe estar obligatoriamente en español.',
        ],
        'pose' => [
            'label'  => 'Transferir pose y expresión',
            'prompt' => 'Edita la PRIMERA imagen (Imagen A) para que la misma persona adopte exactamente la postura corporal, la posición de brazos y manos, la inclinación de la cabeza y la expresión facial que aparecen en la SEGUNDA imagen (Imagen B). Mantén con total fidelidad el estilo visual original (fotorrealismo, textura de piel, iluminación y óptica de cámara), la identidad facial, el peinado, la ropa exacta y el mismo fondo o escenario de la Imagen A. NO copies el estilo artístico ni ilustrado, ni la persona, ni el vestuario ni el fondo de la Imagen B; toma de la Imagen B únicamente la pose y la expresión facial. Todo texto que pudiera aparecer en la imagen debe estar obligatoriamente en español.',
        ],
    ];
}

function ft_closest_standard_ratio(int $w, int $h): string {
    if ($w <= 0 || $h <= 0) {
        return '1:1';
    }
    $target = $w / $h;
    $allowed = [
        '1:1'  => 1.0,
        '2:3'  => 2 / 3,
        '3:2'  => 3 / 2,
        '3:4'  => 3 / 4,
        '4:3'  => 4 / 3,
        '4:5'  => 4 / 5,
        '5:4'  => 5 / 4,
        '9:16' => 9 / 16,
        '16:9' => 16 / 9,
        '21:9' => 21 / 9,
    ];
    $best = '1:1';
    $bestDist = PHP_FLOAT_MAX;
    foreach ($allowed as $label => $val) {
        $d = abs($target - $val);
        if ($d < $bestDist) {
            $bestDist = $d;
            $best = $label;
        }
    }
    return $best;
}

/**
 * Calcula un tamaño WxH exacto para OpenAI Images API respetando la proporción
 * real de la imagen base (múltiplos de 16, presupuesto [1 MP, 4 MP], ratio [1/3, 3]).
 */
function ft_openai_exact_size(int $srcW, int $srcH, int $resolution): string {
    if ($srcW <= 0 || $srcH <= 0) {
        return '1024x1024';
    }
    $ratio = max(1 / 3, min(3.0, $srcW / $srcH));
    $w = $ratio >= 1.0 ? (float)$resolution : ($resolution * $ratio);
    $h = $ratio >= 1.0 ? ($resolution / $ratio) : (float)$resolution;
    $pixels = min(4194304.0, max(1048576.0, $w * $h));
    $outW = max(16, (int)(ceil(sqrt($pixels * $ratio) / 16) * 16));
    $outH = max(16, (int)(ceil(sqrt($pixels / $ratio) / 16) * 16));
    while ($outW / $outH > 3.0) {
        $outH += 16;
    }
    while ($outH / $outW > 3.0) {
        $outW += 16;
    }
    while ($outW * $outH > 4194304) {
        if ($outW >= $outH) {
            $outW -= 16;
        } else {
            $outH -= 16;
        }
    }
    return $outW . 'x' . $outH;
}

function ft_read_json(): array {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_REQUEST_BYTES) {
        ft_respond(413, ['success' => false, 'error' => 'La solicitud supera el tamaño máximo permitido (48 MB).']);
    }
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
        ft_respond(400, ['success' => false, 'error' => 'El cuerpo de la petición no contiene JSON válido.']);
    }
    return $data;
}

function ft_openai_models(): array {
    $key = ag_image_key(__DIR__, 'OPENAI_API_KEY', 'O');
    if ($key === '') {
        ft_respond(500, ['success' => false, 'error' => 'La clave de OpenAI (OPENAI_API_KEY/O) no está configurada en el servidor.']);
    }
    $cacheDir  = __DIR__ . '/qwen_cache';
    $cacheFile = $cacheDir . '/openai_models.json';
    $cached = is_file($cacheFile) ? json_decode((string)@file_get_contents($cacheFile), true) : null;
    if (is_array($cached) && (time() - (int)($cached['at'] ?? 0)) < 600 && !empty($cached['ids'])) {
        return (array)$cached['ids'];
    }
    $ch = curl_init('https://api.openai.com/v1/models');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $key],
        CURLOPT_TIMEOUT        => 30,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);
    $raw  = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $data = json_decode((string)$raw, true);
    if ($code >= 400 || !is_array($data)) {
        ft_respond(502, ['success' => false, 'error' => 'No se pudo consultar el catálogo de OpenAI (HTTP ' . $code . ').']);
    }
    $ids = [];
    foreach (($data['data'] ?? []) as $model) {
        $id = (string)($model['id'] ?? '');
        if ($id !== '' && preg_match('/image/i', $id) === 1) {
            $ids[] = $id;
        }
    }
    sort($ids);
    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    @file_put_contents($cacheFile, json_encode(['at' => time(), 'ids' => $ids], JSON_UNESCAPED_SLASHES));
    return $ids;
}

/**
 * Llama a OpenAI /v1/images/edits (multipart con las 2 referencias, sin response_format)
 * usando un tamaño exacto calculado desde las dimensiones reales de la imagen base.
 */
function ft_generate_openai_exact(array $selected, string $prompt, array $images, string $exactSize): array {
    $key = ag_image_key(__DIR__, 'OPENAI_API_KEY', 'O');
    if ($key === '') {
        throw new RuntimeException('La clave de OpenAI no está configurada.', 500);
    }
    $references = [];
    foreach ($images as $position => $image) {
        [$binary, $mime] = ag_image_input($image);
        $ext = str_contains($mime, 'png') ? 'png' : (str_contains($mime, 'webp') ? 'webp' : 'jpg');
        $references[] = ['binary' => $binary, 'mime' => $mime, 'filename' => 'referencia_' . ($position + 1) . '.' . $ext];
    }
    $fields = [
        'model'   => $selected['model'],
        'prompt'  => $prompt,
        'quality' => $selected['quality'],
        'size'    => $exactSize,
    ];
    [$postFields, $multipartType] = ag_image_multipart($fields, $references);
    $headers = [
        'Authorization: Bearer ' . $key,
        'Content-Type: ' . $multipartType,
    ];

    $ch = curl_init('https://api.openai.com/v1/images/edits');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $postFields,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT        => 180,
    ]);
    $raw    = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error  = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        throw new RuntimeException('Error conectando con OpenAI: ' . $error, 502);
    }
    $data = json_decode((string)$raw, true);
    if (!is_array($data) || $status < 200 || $status >= 300) {
        $message = is_array($data) ? (string)($data['error']['message'] ?? 'OpenAI no pudo completar la solicitud.') : 'OpenAI no pudo completar la solicitud.';
        throw new RuntimeException($message, $status >= 400 ? $status : 502);
    }
    $b64 = (string)($data['data'][0]['b64_json'] ?? '');
    $mimeOut = 'image/png';
    if ($b64 === '' && !empty($data['data'][0]['url'])) {
        $chDl = curl_init((string)$data['data'][0]['url']);
        curl_setopt_array($chDl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => 60,
        ]);
        $dl = curl_exec($chDl);
        $dlType = curl_getinfo($chDl, CURLINFO_CONTENT_TYPE);
        curl_close($chDl);
        if (is_string($dl) && $dl !== '') {
            $b64 = base64_encode($dl);
            if (is_string($dlType) && str_starts_with($dlType, 'image/')) {
                $mimeOut = $dlType;
            }
        }
    }
    if ($b64 === '') {
        throw new RuntimeException('OpenAI no devolvió ninguna imagen.', 502);
    }
    return ag_image_result($b64, $mimeOut, $selected, 'openai');
}

/**
 * Ejecuta Qwen Image 3 Pro con keepalive + caché/candado local para superar el timeout
 * intermedio de nginx (~55s) igual que las apps canónicas del proyecto.
 */
function ft_generate_qwen(array $selected, string $prompt, array $images, string $aspectRatio, string $mode, string $modeLabel): never {
    $key = ag_image_key(__DIR__, 'R');
    if ($key === '') {
        ft_respond(500, ['success' => false, 'error' => 'La clave de OpenRouter (R) no está configurada en el servidor.']);
    }

    $qwenAllowed = [
        '1:1' => 1.0, '1:2' => 0.5, '1:4' => 0.25, '2:1' => 2.0,
        '2:3' => 2 / 3, '3:2' => 1.5, '3:4' => 0.75, '4:1' => 4.0,
        '4:3' => 4 / 3, '4:5' => 0.8, '5:4' => 1.25,
        '9:16' => 9 / 16, '16:9' => 16 / 9,
    ];
    $parts = explode(':', ag_image_aspect($aspectRatio));
    $target = max(1, (int)$parts[0]) / max(1, (int)$parts[1]);
    $qwenRatio = '1:1';
    $bestDist  = PHP_FLOAT_MAX;
    foreach ($qwenAllowed as $label => $val) {
        $d = abs($target - $val);
        if ($d < $bestDist) {
            $bestDist  = $d;
            $qwenRatio = $label;
        }
    }

    $payload = [
        'model'         => $selected['model'],
        'prompt'        => $prompt,
        'resolution'    => '1K',
        'aspect_ratio'  => $qwenRatio,
        'n'             => 1,
        'output_format' => 'png',
    ];
    foreach (array_slice($images, 0, 4) as $img) {
        [, $mime] = ag_image_input($img);
        $pure = preg_replace('#^data:[^;]+;base64,#i', '', trim($img));
        $payload['input_references'][] = [
            'type'      => 'image_url',
            'image_url' => ['url' => 'data:' . $mime . ';base64,' . $pure],
        ];
    }

    $cacheKey  = hash('sha256', $selected['model'] . '|' . $prompt . '|' . json_encode($payload['input_references'] ?? []) . '|' . $qwenRatio);
    $cacheDir  = __DIR__ . DIRECTORY_SEPARATOR . 'qwen_cache';
    if (!is_dir($cacheDir)) {
        @mkdir($cacheDir, 0755, true);
    }
    $cacheFile = $cacheDir . DIRECTORY_SEPARATOR . 'qwen_' . $cacheKey . '.json';
    $lockFile  = $cacheFile . '.lock';

    if (is_file($cacheFile)) {
        $cached = json_decode((string)@file_get_contents($cacheFile), true);
        if (is_array($cached) && !empty($cached['b64'])) {
            $res = ag_image_result((string)$cached['b64'], 'image/png', $selected, 'qwen');
            $res['mode'] = $mode;
            $res['modeLabel'] = $modeLabel;
            $res['version'] = APP_VERSION;
            ft_respond(200, $res);
        }
    }
    if (is_file($lockFile) && (time() - (int)@filemtime($lockFile)) < 300) {
        ft_respond(202, ['success' => false, 'status' => 'processing']);
    }

    ignore_user_abort(true);
    set_time_limit(180);
    @file_put_contents($lockFile, (string)time());
    register_shutdown_function(static function () use ($lockFile, $cacheFile): void {
        if (is_file($lockFile) && !is_file($cacheFile)) {
            @unlink($lockFile);
        }
    });

    while (ob_get_level() > 0) {
        @ob_end_flush();
    }
    @ob_implicit_flush(true);

    $ch = curl_init('https://openrouter.ai/api/v1/images');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $key,
        ],
        CURLOPT_TIMEOUT        => 180,
        CURLOPT_CONNECTTIMEOUT => 20,
    ]);
    $mh = curl_multi_init();
    curl_multi_add_handle($mh, $ch);
    do {
        $status = curl_multi_exec($mh, $active);
        if ($active) {
            curl_multi_select($mh, 3.0);
            echo str_repeat(' ', 64) . "\n";
            @flush();
        }
    } while ($active && $status === CURLM_OK);
    $resp = (string)curl_multi_getcontent($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err  = curl_error($ch);
    curl_multi_remove_handle($mh, $ch);
    curl_multi_close($mh);
    curl_close($ch);

    if ($err !== '') {
        ft_respond(502, ['success' => false, 'error' => 'Error de conexión con OpenRouter: ' . $err]);
    }
    if ($code >= 400) {
        $eb = json_decode($resp, true);
        $em = $eb['error']['message'] ?? $eb['error'] ?? ('HTTP ' . $code);
        if (is_array($em)) {
            $em = json_encode($em, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }
        ft_respond($code, ['success' => false, 'error' => 'OpenRouter: ' . $em]);
    }
    $jr  = json_decode($resp, true);
    $b64 = (string)($jr['data'][0]['b64_json'] ?? '');
    if ($b64 === '') {
        ft_respond(502, ['success' => false, 'error' => 'Qwen no devolvió ninguna imagen.']);
    }

    @file_put_contents($cacheFile, json_encode(['b64' => $b64]));
    @unlink($lockFile);
    $res = ag_image_result($b64, 'image/png', $selected, 'qwen');
    $res['mode'] = $mode;
    $res['modeLabel'] = $modeLabel;
    $res['version'] = APP_VERSION;
    ft_respond(200, $res);
}

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$catalog = ag_image_catalog();
$modes   = ft_mode_prompts();
foreach ([
    'vestuario' => 'Vestuario',
    'escenario' => 'Escenario',
    'iluminacion' => 'Iluminación',
    'expresion' => 'Expresión',
    'personalizada' => 'Fusión personalizada',
] as $key => $label) {
    $modes[$key] = ['label' => $label, 'prompt' => ''];
}

if ($method === 'GET') {
    ft_respond(200, [
        'success'    => true,
        'service'    => 'fusion-triple-proxy',
        'version'    => APP_VERSION,
        'configured' => ft_configured(),
        'actions'    => ['health', 'models', 'generate'],
        'modes'      => array_keys($modes),
        'models'     => array_keys($catalog),
    ]);
}

if ($method !== 'POST') {
    ft_respond(405, ['success' => false, 'error' => 'Método no permitido.']);
}

if (!function_exists('curl_init')) {
    ft_respond(500, ['success' => false, 'error' => 'La extensión cURL no está disponible en el servidor.']);
}

$req    = ft_read_json();
$action = strtolower(trim((string)($req['action'] ?? 'generate')));

if ($action === 'health') {
    ft_respond(200, [
        'success'    => true,
        'service'    => 'fusion-triple-proxy',
        'version'    => APP_VERSION,
        'configured' => ft_configured(),
        'modes'      => array_keys($modes),
        'models'     => array_keys($catalog),
    ]);
}

if ($action === 'models') {
    ft_respond(200, [
        'success'     => true,
        'imageModels' => ft_openai_models(),
    ]);
}

if ($action !== 'generate') {
    ft_respond(400, ['success' => false, 'error' => 'Acción no permitida.']);
}

$mode = strtolower(trim((string)($req['mode'] ?? '')));
if (!isset($modes[$mode])) {
    ft_respond(400, ['success' => false, 'error' => 'Modo no válido.']);
}

$imageA = trim((string)($req['imageA'] ?? ''));
$imageB = trim((string)($req['imageB'] ?? ''));
$imageC = trim((string)($req['imageC'] ?? ''));
if ($imageA === '' || $imageB === '') {
    ft_respond(400, ['success' => false, 'error' => 'Debes subir ambas imágenes (Imagen A e Imagen B).']);
}

// Validar ambas imágenes y leer dimensiones reales de la imagen base (Imagen A).
try {
    [$binA] = ag_image_input($imageA);
    ag_image_input($imageB);
    if ($imageC !== '') {
        ag_image_input($imageC);
    }
    $selected = ag_image_selected((string)($req['model'] ?? 'flux-quality'));
} catch (Throwable $e) {
    $status = (int)$e->getCode();
    if ($status < 400 || $status > 599) {
        $status = 400;
    }
    ft_respond($status, ['success' => false, 'error' => $e->getMessage()]);
}

$infoA = @getimagesizefromstring($binA);
$baseW = (int)($infoA[0] ?? 0);
$baseH = (int)($infoA[1] ?? 0);

$extraPrompt = trim((string)($req['extraPrompt'] ?? ''));
if (function_exists('mb_substr')) {
    $extraPrompt = mb_substr($extraPrompt, 0, MAX_EXTRA_CHARS, 'UTF-8');
} else {
    $extraPrompt = substr($extraPrompt, 0, MAX_EXTRA_CHARS);
}

$prompt = $modes[$mode]['prompt'];
if ($prompt === '') {
    if ($extraPrompt === '') {
        ft_respond(400, ['success' => false, 'error' => 'Faltan instrucciones de fusión.']);
    }
    $prompt = $extraPrompt;
} elseif ($extraPrompt !== '') {
    $prompt .= "\n\nIndicaciones adicionales del usuario (mantener todo texto en español): " . $extraPrompt;
}

$rawAR       = strtolower(trim((string)($req['aspectRatio'] ?? 'auto')));
$isAutoAR    = ($rawAR === '' || $rawAR === 'auto');
$aspectRatio = $isAutoAR ? ft_closest_standard_ratio($baseW, $baseH) : ag_image_aspect($rawAR);

$resolution = (int)($req['resolution'] ?? 1024);
if (!in_array($resolution, [512, 1024, 2048, 4096], true)) {
    $resolution = 1024;
}

$images = [$imageA, $imageB];
if ($imageC !== '') {
    $images[] = $imageC;
}

if ($selected['provider'] === 'qwen') {
    ft_generate_qwen($selected, $prompt, $images, $aspectRatio, $mode, $modes[$mode]['label']);
}

try {
    if ($selected['provider'] === 'openai' && $isAutoAR && $baseW > 0 && $baseH > 0) {
        $exactSize = ft_openai_exact_size($baseW, $baseH, $resolution);
        $result = ft_generate_openai_exact($selected, $prompt, $images, $exactSize);
    } else {
        $result = ag_image_generate([
            'model'       => $selected['id'],
            'prompt'      => $prompt,
            'images'      => $images,
            'aspectRatio' => $aspectRatio,
            'resolution'  => $resolution,
        ], __DIR__);
    }
    $result['mode']      = $mode;
    $result['modeLabel'] = $modes[$mode]['label'];
    $result['version']   = APP_VERSION;
    ft_respond(200, $result);
} catch (Throwable $e) {
    $status = (int)$e->getCode();
    if ($status < 400 || $status > 599) {
        $status = 502;
    }
    ft_respond($status, ['success' => false, 'error' => $e->getMessage()]);
}
