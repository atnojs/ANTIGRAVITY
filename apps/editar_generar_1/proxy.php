<?php
// ============================================================
// PROXY UNIFICADO — OpenAI Image 2.5 (5 calidades) + OpenAI image 2
// (openai-image-2-low / openai-image-2 / openai-image-2-high) + Gemini + Qwen.
// Modelo por defecto de la app: openai-image-2-low (IMAGE 2 LOW).
// Selector: openai-medium / openai-high / openai-xhigh /
// openai-max-flare / openai-max-sunburst / openai-image-2-low /
// openai-image-2 / openai-image-2-high / gemini-2 / gemini-flash / gemini-pro /
// qwen-pro. Otros modelos rechazados (400 "Modelo no soportado").
// Respuesta SIEMPRE en formato Gemini (candidates) para no
// tocar los frontends existentes.
// Acciones de diagnostico: {"action":"health"} y {"action":"models"}.
// Claves: SOLO entorno (getenv/REDIRECT_/$_SERVER/$_ENV). NUNCA
// ficheros locales de configuracion.
// ============================================================
declare(strict_types=1);
require_once __DIR__ . '/../dibujo_lineas_copia/canonical-image-model.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
header('Content-Type: application/json; charset=utf-8');

// CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => ['message' => 'Solo POST.']]);
    exit;
}

if (!function_exists('curl_init')) {
    http_response_code(500);
    echo json_encode(['error' => ['message' => 'cURL no habilitado.']]);
    exit;
}

// ===== Claves SOLO por entorno (patrón .htaccess de Hostinger) =====
function getKey(string $name): string
{
    foreach ([getenv($name), getenv('REDIRECT_' . $name), $_SERVER[$name] ?? '', $_SERVER['REDIRECT_' . $name] ?? '', $_ENV[$name] ?? '', $_ENV['REDIRECT_' . $name] ?? ''] as $v) {
        if (!empty($v)) return (string)$v;
    }
    return '';
}

$API_KEY = getKey('A'); // Gemini directo (Google AI)
$openaiKey = getKey('OPENAI_API_KEY');
if ($openaiKey === '') $openaiKey = getKey('O');

// ===== Catálogo canónico de modelos (lista blanca exacta) =====
$modelCatalog = [
    'openai-medium'       => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'medium'],
    'openai-high'         => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'high'],
    'openai-xhigh'        => ['backend' => 'openai', 'model' => 'gpt-image-2.5-sunburst', 'quality' => 'xhigh'],
    'openai-max-flare'    => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'max'],
    'openai-max-sunburst' => ['backend' => 'openai', 'model' => 'gpt-image-2.5-sunburst', 'quality' => 'max'],
    'openai-image-2-low'  => ['backend' => 'openai', 'model' => 'gpt-image-2',           'quality' => 'low'],
    'openai-image-2-6-sunburst' => ['backend' => 'openai', 'model' => 'gpt-image-2.6-sunburst', 'quality' => 'max'],
    'openai-image-2-6-flare'    => ['backend' => 'openai', 'model' => 'gpt-image-2.6-flare', 'quality' => 'max'],
    'mai-flash'                 => ['backend' => 'openrouter_image', 'model' => 'microsoft/mai-image-2.7-flash', 'quality' => ''],
    'mai-pro'                   => ['backend' => 'openrouter_image', 'model' => 'microsoft/mai-image-2.7', 'quality' => ''],
    'flux-fast'                 => ['backend' => 'openrouter_image', 'model' => 'black-forest-labs/flux-3-1-image', 'quality' => 'low'],
    'flux-quality'              => ['backend' => 'openrouter_image', 'model' => 'black-forest-labs/flux-3-1-image', 'quality' => 'high'],
    'openai-image-2'      => ['backend' => 'openai', 'model' => 'gpt-image-2',           'quality' => 'medium'],
    'openai-image-2-high' => ['backend' => 'openai', 'model' => 'gpt-image-2',           'quality' => 'high'],
    'gemini-2'            => ['backend' => 'openrouter', 'model' => 'google/gemini-2.5-flash-image'],
    'gemini-flash'        => ['backend' => 'gemini', 'model' => 'gemini-3.1-flash-image-preview'],
    'gemini-pro'          => ['backend' => 'gemini', 'model' => 'gemini-3-pro-image-preview'],
    'qwen-pro'            => ['backend' => 'qwen', 'model' => 'qwen/qwen-image-3-pro'],
];

// ===== Entrada =====
$requestBody = file_get_contents('php://input');
if (empty($requestBody)) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'Cuerpo vacío.']]);
    exit;
}

$req = json_decode($requestBody, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($req)) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'JSON inválido.']]);
    exit;
}

// MAI / FLUX: contrato canónico y respuesta Gemini.
$agReqModel = strtolower(trim((string)($req['model'] ?? '')));
$agCatalog = function_exists('ag_image_catalog') ? ag_image_catalog() : [];
if ($agReqModel !== '' && isset($agCatalog[$agReqModel]) && ($agCatalog[$agReqModel]['provider'] ?? '') === 'openrouter_image') {
    try {
        $agResult = ag_image_generate($req, __DIR__);
        $agB64 = (string)($agResult['image'] ?? '');
        if ($agB64 === '' && !empty($agResult['dataUrl'])) $agB64 = (string)preg_replace('#^data:[^;]+;base64,#i','',(string)$agResult['dataUrl']);
        if ($agB64 === '') throw new RuntimeException('El modelo no devolvió imagen.', 502);
        echo json_encode(['candidates'=>[['content'=>['parts'=>[['inlineData'=>['mimeType'=>(string)($agResult['mimeType']??'image/png'),'data'=>$agB64]]]]]]], JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    } catch (Throwable $e) {
        http_response_code($e->getCode()>=400&&$e->getCode()<600?$e->getCode():502);
        echo json_encode(['error'=>['message'=>$e->getMessage()]]);
    }
    exit;
}

// ===== Acciones de diagnostico (no gastan cuota de generacion) =====
// health: que claves ve el entorno y que modelos acepta el proxy. NUNCA devuelve claves.
if (strtolower(trim((string)($req['action'] ?? ''))) === 'health') {
    http_response_code(200);
    echo json_encode([
        'success'    => true,
        'configured' => ['openai' => $openaiKey !== '', 'openrouter' => getKey('R') !== ''],
        'models'     => array_keys($modelCatalog),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// models: lista REAL de modelos de imagen de la API de OpenAI (nunca la clave).
if (strtolower(trim((string)($req['action'] ?? ''))) === 'models') {
    if ($openaiKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenAI (OPENAI_API_KEY/O) no configurada en el entorno.']]);
        exit;
    }
    $modelsCache = __DIR__ . '/qwen_cache/openai_models.json';
    $ids = null;
    $cached = is_file($modelsCache) ? json_decode((string)@file_get_contents($modelsCache), true) : null;
    if (is_array($cached) && (time() - (int)($cached['at'] ?? 0)) < 600 && !empty($cached['ids'])) {
        $ids = (array)$cached['ids'];
    } else {
        $ch = curl_init('https://api.openai.com/v1/models');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $openaiKey],
            CURLOPT_TIMEOUT        => 30,
            CURLOPT_CONNECTTIMEOUT => 15,
        ]);
        $modelsResp = curl_exec($ch);
        $modelsCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $modelsData = json_decode((string)$modelsResp, true);
        if ($modelsCode >= 400 || !is_array($modelsData)) {
            http_response_code(502);
            echo json_encode(['error' => ['message' => 'No se pudo consultar la lista de modelos (HTTP ' . $modelsCode . ').']]);
            exit;
        }
        $ids = [];
        foreach (($modelsData['data'] ?? []) as $modelsEntry) {
            $modelsId = (string)($modelsEntry['id'] ?? '');
            if ($modelsId !== '' && preg_match('/image/i', $modelsId) === 1) $ids[] = $modelsId;
        }
        sort($ids);
        if (!is_dir(dirname($modelsCache))) @mkdir(dirname($modelsCache), 0755, true);
        @file_put_contents($modelsCache, json_encode(['at' => time(), 'ids' => $ids], JSON_UNESCAPED_SLASHES));
    }
    http_response_code(200);
    echo json_encode(['success' => true, 'imageModels' => $ids], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// ===== Selección de modelo (lista blanca) =====
// Modelo por defecto de la app: IMAGE 2 LOW (openai-image-2-low, gpt-image-2 low).
$requested = strtolower(trim((string)($req['model'] ?? 'openai-image-2-low')));
// Alias legacy de IDs completos de Google (flujos antiguos conservados).
if ($requested === 'gemini-3.1-flash-image-preview' || $requested === 'gemini-3.1-flash-image') $requested = 'gemini-flash';
if ($requested === 'gemini-3-pro-image-preview' || $requested === 'gemini-3-pro-image' || $requested === 'gemini-3-pro') $requested = 'gemini-pro';
// Modelo de TEXTO/VISIÓN (spec §6): xiaomi/mimo-v2.6-pro vía OpenRouter (respuesta forma Gemini).
// (Alias legacy 'gemini-3.8-flash'/'google/gemini-3.8-flash' conservado para flujos antiguos.)
$textModel = '';
if ($requested === 'xiaomi/mimo-v2.6-pro' || $requested === 'mimo' || $requested === 'google/gemini-3.8-flash' || $requested === 'gemini-3.8-flash') $textModel = 'xiaomi/mimo-v2.6-pro';

if ($textModel === '' && !isset($modelCatalog[$requested])) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'Modelo no soportado.']]);
    exit;
}

// ===== Utilidades =====
function normalizeImage(string $data): array
{
    $mime = 'image/jpeg';
    if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $data, $m) === 1) {
        $mime = strtolower($m[1]);
        $data = substr($data, strpos($data, ',') + 1);
    }
    $binary = base64_decode($data, true);
    if ($binary === false || $binary === '') throw new InvalidArgumentException('Imagen base64 inválida.');
    if (strlen($binary) > 2500000) throw new LengthException('Imagen demasiado grande (máximo 2.5MB).');
    return [$binary, $mime];
}

function openAiSize(string $ratio): string
{
    $parts = explode(':', trim($ratio));
    $rw = max(1, (int)($parts[0] ?? 1));
    $rh = max(1, (int)($parts[1] ?? 1));
    $targetPixels = 1048576;
    $r = max(1 / 3, min(3, $rw / $rh));
    $width = max(16, (int)(round(sqrt($targetPixels * $r) / 16) * 16));
    $height = max(16, (int)(round(sqrt($targetPixels / $r) / 16) * 16));
    return $width . 'x' . $height;
}

function mergeImagesSideBySide(array $binaries): ?string
{
    if (count($binaries) === 0) return null;
    if (count($binaries) === 1) return $binaries[0];
    if (!function_exists('imagecreatefromstring')) return null;
    $imgs = [];
    foreach ($binaries as $binary) {
        $im = @imagecreatefromstring($binary);
        if ($im === false) return null;
        $imgs[] = $im;
    }
    $width = 0;
    $height = 1;
    foreach ($imgs as $im) {
        $width += imagesx($im);
        $height = max($height, imagesy($im));
    }
    $canvas = imagecreatetruecolor($width, $height);
    $white = imagecolorallocate($canvas, 255, 255, 255);
    imagefilledrectangle($canvas, 0, 0, $width, $height, $white);
    $x = 0;
    foreach ($imgs as $im) {
        imagecopy($canvas, $im, $x, 0, 0, 0, imagesx($im), imagesy($im));
        $x += imagesx($im);
        imagedestroy($im);
    }
    ob_start();
    imagejpeg($canvas, null, 92);
    $out = ob_get_clean();
    imagedestroy($canvas);
    return is_string($out) && $out !== '' ? $out : null;
}

function sendGeminiStyleImage(string $binary, string $mimeType = 'image/png'): void
{
    echo json_encode([
        'candidates' => [[
            'content' => ['parts' => [['inlineData' => ['data' => base64_encode($binary), 'mimeType' => $mimeType]]]],
        ]],
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

// ===== Extracción de prompt e imágenes (varios formatos de frontend) =====
$prompt = trim((string)($req['prompt'] ?? ''));
$images = [];
if (isset($req['contents'][0]['parts']) && is_array($req['contents'][0]['parts'])) {
    foreach ($req['contents'][0]['parts'] as $part) {
        if (!is_array($part)) continue;
        if ($prompt === '' && !empty($part['text'])) $prompt = trim((string)$part['text']);
        if (!empty($part['inlineData']['data'])) {
            $images[] = ['data' => (string)$part['inlineData']['data'], 'mimeType' => (string)($part['inlineData']['mimeType'] ?? 'image/jpeg')];
        }
    }
}
$legacyImage = (string)($req['base64ImageData'] ?? $req['image'] ?? '');
if ($legacyImage !== '' && $images === []) {
    $images[] = ['data' => $legacyImage, 'mimeType' => (string)($req['mimeType'] ?? 'image/jpeg')];
}

// ====================================================================
// BACKEND: OPENAI GPT IMAGE 2.5 (Images API)
// ====================================================================
if (isset($modelCatalog[$requested]) && $modelCatalog[$requested]['backend'] === 'openai') {
    if ($openaiKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenAI (OPENAI_API_KEY/O) no configurada en el entorno.']]);
        exit;
    }
    if ($prompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }

    $selected = $modelCatalog[$requested];
    $aspect = (string)($req['generationConfig']['imageConfig']['aspectRatio'] ?? $req['aspectRatio'] ?? '1:1');
    $endpoint = 'https://api.openai.com/v1/images/generations';
    $fields = ['model' => $selected['model'], 'prompt' => $prompt, 'quality' => $selected['quality'], 'size' => openAiSize($aspect)];
    $headers = ['Authorization: Bearer ' . $openaiKey, 'Content-Type: application/json'];
    $postFields = json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $tmpPath = null;

    if ($images !== []) {
        try {
            $binaries = [];
            $mime = 'image/jpeg';
            foreach ($images as $img) {
                [$binary, $imgMime] = normalizeImage($img['data']);
                $binaries[] = $binary;
                $mime = $imgMime;
            }
            $reference = mergeImagesSideBySide($binaries);
            if ($reference === null) throw new RuntimeException('No se pudo preparar la imagen de referencia.');
        } catch (Throwable $e) {
            http_response_code(400);
            echo json_encode(['error' => ['message' => $e->getMessage()]]);
            exit;
        }
        $tmpPath = tempnam(sys_get_temp_dir(), 'openai_img_');
        if ($tmpPath === false || file_put_contents($tmpPath, $reference) === false) {
            if ($tmpPath !== false) @unlink($tmpPath);
            http_response_code(500);
            echo json_encode(['error' => ['message' => 'No se pudo preparar la imagen para OpenAI.']]);
            exit;
        }
        $ext = str_contains($mime, 'png') ? 'png' : (str_contains($mime, 'webp') ? 'webp' : 'jpg');
        $fields['image[]'] = new CURLFile($tmpPath, $mime, 'referencia.' . $ext);
        $endpoint = 'https://api.openai.com/v1/images/edits';
        $headers = ['Authorization: Bearer ' . $openaiKey];
        $postFields = $fields;
    }

    $ch = curl_init($endpoint);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $postFields,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 180,
        CURLOPT_CONNECTTIMEOUT => 20,
    ]);
    $resp = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($tmpPath !== null) @unlink($tmpPath);

    if ($err) {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Error de conexión con OpenAI: ' . $err]]);
        exit;
    }
    if ($code >= 400) {
        $eb = json_decode((string)$resp, true);
        $em = $eb['error']['message'] ?? $eb['error'] ?? ('HTTP ' . $code);
        if (is_array($em)) $em = json_encode($em);
        http_response_code($code);
        echo json_encode(['error' => ['message' => 'OpenAI: ' . $em]]);
        exit;
    }

    $jr = json_decode((string)$resp, true);
    $imageData = (string)($jr['data'][0]['b64_json'] ?? '');
    $mimeOut = 'image/png';

    // Algunos proveedores devuelven una URL en vez de b64_json.
    if ($imageData === '' && !empty($jr['data'][0]['url'])) {
        $imageUrl = (string)$jr['data'][0]['url'];
        $ch = curl_init($imageUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 60,
        ]);
        $download = curl_exec($ch);
        $downloadType = curl_getinfo($ch, CURLINFO_CONTENT_TYPE);
        curl_close($ch);
        if (is_string($download) && $download !== '') {
            $imageData = base64_encode($download);
            if (is_string($downloadType) && strpos($downloadType, 'image/') === 0) $mimeOut = $downloadType;
        }
    }

    if ($imageData === '') {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'OpenAI no devolvió ninguna imagen.']]);
        exit;
    }

    sendGeminiStyleImage(base64_decode($imageData), $mimeOut);
}

// ====================================================================
// BACKEND: GEMINI 2 vía OpenRouter (clave R). Modelo base (image 2.5 flash).
// Respuesta con la MISMA forma JSON que el resto de rutas (Gemini).
// ====================================================================
if (isset($modelCatalog[$requested]) && $modelCatalog[$requested]['backend'] === 'openrouter') {
    $gemini2Key = getKey('R');
    if ($gemini2Key === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenRouter (R) no configurada.']]);
        exit;
    }
    if ($prompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }
    $gemini2Model = $modelCatalog[$requested]['model'];
    $gemini2Aspect = (string)($req['generationConfig']['imageConfig']['aspectRatio'] ?? $req['aspectRatio'] ?? '1:1');

    $gemini2Content = [['type' => 'text', 'text' => $prompt]];
    foreach (array_slice($images, 0, 4) as $gemini2Img) {
        $gemini2Raw = (string)$gemini2Img['data'];
        $gemini2Mime = (string)($gemini2Img['mimeType'] ?? 'image/jpeg');
        if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $gemini2Raw, $gemini2Match) === 1) {
            $gemini2Mime = strtolower($gemini2Match[1]);
            $gemini2Raw = substr($gemini2Raw, strpos($gemini2Raw, ',') + 1);
        }
        $gemini2Content[] = ['type' => 'image_url', 'image_url' => ['url' => 'data:' . $gemini2Mime . ';base64,' . $gemini2Raw]];
    }

    $gemini2Payload = [
        'model'        => $gemini2Model,
        'modalities'   => ['image', 'text'],
        'messages'     => [['role' => 'user', 'content' => $gemini2Content]],
        'max_tokens'   => 8000,
        'image_config' => ['aspect_ratio' => $gemini2Aspect],
    ];

    $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($gemini2Payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json', 'Authorization: Bearer ' . $gemini2Key],
        CURLOPT_TIMEOUT        => 120,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);
    $gemini2Resp = curl_exec($ch);
    $gemini2Code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $gemini2Err  = curl_error($ch);
    curl_close($ch);

    if ($gemini2Err) {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Error conexion OpenRouter: ' . $gemini2Err]]);
        exit;
    }
    $gemini2Json = json_decode((string)$gemini2Resp, true);
    if ($gemini2Code >= 400 || (is_array($gemini2Json) && isset($gemini2Json['error']))) {
        $gemini2Msg = is_array($gemini2Json) ? ($gemini2Json['error']['message'] ?? ('HTTP ' . $gemini2Code)) : ('HTTP ' . $gemini2Code);
        if (is_array($gemini2Msg)) $gemini2Msg = json_encode($gemini2Msg);
        http_response_code($gemini2Code >= 400 ? $gemini2Code : 502);
        echo json_encode(['error' => ['message' => 'OpenRouter: ' . $gemini2Msg]]);
        exit;
    }
    $gemini2Url = (string)($gemini2Json['choices'][0]['message']['images'][0]['image_url']['url'] ?? '');
    if ($gemini2Url === '' || strpos($gemini2Url, 'data:') !== 0) {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Gemini no devolvio imagen.']]);
        exit;
    }
    $gemini2MimeOut = 'image/png';
    if (preg_match('#^data:(image/[^;]+);#i', $gemini2Url, $gemini2M) === 1) $gemini2MimeOut = strtolower($gemini2M[1]);
    sendGeminiStyleImage(base64_decode(substr($gemini2Url, strpos($gemini2Url, ',') + 1)), $gemini2MimeOut);
}

// ====================================================================
// BACKEND: QWEN IMAGE 3 PRO (OpenRouter Image API)
// Qwen tarda ~100s/imagen y nginx corta a ~55s: worker con keepalive
// (pings curl_multi + espacios + flush) y caché/lock en carpeta de la
// app (qwen_cache/ + register_shutdown_function). sys_get_temp_dir()
// NO persiste entre peticiones en Hostinger.
// Respuesta con la MISMA forma JSON que el resto de rutas (Gemini).
// ====================================================================
if (isset($modelCatalog[$requested]) && $modelCatalog[$requested]['backend'] === 'qwen') {
    $qwenOrKey = getKey('R');
    if ($qwenOrKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenRouter (R) no configurada.']]);
        exit;
    }
    if ($prompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }
    $qwenModel = $modelCatalog[$requested]['model'];

    // Qwen solo admite un set fijo de proporciones: se elige la mas cercana
    // a la imagen fuente (nunca se finge una proporción inexistente).
    $qwenAllowed = [
        '1:1' => 1.0, '1:2' => 1 / 2, '1:4' => 1 / 4, '2:1' => 2.0,
        '2:3' => 2 / 3, '3:2' => 3 / 2, '3:4' => 3 / 4, '4:1' => 4.0,
        '4:3' => 4 / 3, '4:5' => 4 / 5, '5:4' => 5 / 4,
        '9:16' => 9 / 16, '16:9' => 16 / 9,
    ];
    $qwenTarget = 0.0;
    $qwenReferences = [];
    foreach (array_slice($images, 0, 4) as $qwenImg) {
        $qwenRaw = (string)$qwenImg['data'];
        $qwenMime = (string)($qwenImg['mimeType'] ?? 'image/jpeg');
        if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $qwenRaw, $qwenM) === 1) {
            $qwenMime = strtolower($qwenM[1]);
            $qwenRaw = substr($qwenRaw, strpos($qwenRaw, ',') + 1);
        }
        if ($qwenTarget === 0.0) {
            $qwenBin = base64_decode($qwenRaw, true);
            $qwenInfo = $qwenBin !== false ? @getimagesizefromstring($qwenBin) : false;
            if (is_array($qwenInfo) && (int)$qwenInfo[0] > 0 && (int)$qwenInfo[1] > 0) {
                $qwenTarget = (int)$qwenInfo[0] / (int)$qwenInfo[1];
            }
        }
        $qwenReferences[] = [
            'type' => 'image_url',
            'image_url' => ['url' => 'data:' . $qwenMime . ';base64,' . $qwenRaw],
        ];
    }
    if ($qwenTarget === 0.0) {
        $qwenAspect = (string)($req['generationConfig']['imageConfig']['aspectRatio'] ?? $req['aspectRatio'] ?? '1:1');
        $qwenParts = explode(':', trim($qwenAspect));
        $qwenTarget = max(1, (int)($qwenParts[0] ?? 1)) / max(1, (int)($qwenParts[1] ?? 1));
    }
    $qwenRatio = '1:1'; $qwenDistance = PHP_FLOAT_MAX;
    foreach ($qwenAllowed as $qwenLabel => $qwenValue) {
        $qwenCurrent = abs($qwenTarget - $qwenValue);
        if ($qwenCurrent < $qwenDistance) { $qwenDistance = $qwenCurrent; $qwenRatio = $qwenLabel; }
    }

    $qwenPayload = [
        'model'         => $qwenModel,
        'prompt'        => $prompt,
        'resolution'    => '1K',
        'aspect_ratio'  => $qwenRatio,
        'n'             => 1,
        'output_format' => 'png',
    ];
    if ($qwenReferences !== []) $qwenPayload['input_references'] = $qwenReferences;

    // Caché/lock en carpeta de la app: los reintentos del frontend recogen
    // el resultado aunque nginx haya cortado la respuesta por timeout.
    $qwenCacheKey = hash('sha256', $qwenModel . '|' . $prompt . '|' . json_encode($qwenReferences) . '|' . $qwenRatio);
    $qwenCacheDir = __DIR__ . DIRECTORY_SEPARATOR . 'qwen_cache';
    if (!is_dir($qwenCacheDir)) @mkdir($qwenCacheDir, 0755, true);
    $qwenCacheFile = $qwenCacheDir . DIRECTORY_SEPARATOR . 'qwen_' . $qwenCacheKey . '.json';
    $qwenLockFile = $qwenCacheFile . '.lock';

    if (is_file($qwenCacheFile)) {
        $qwenCached = json_decode((string)@file_get_contents($qwenCacheFile), true);
        if (is_array($qwenCached) && !empty($qwenCached['b64'])) {
            sendGeminiStyleImage(base64_decode((string)$qwenCached['b64']), 'image/png');
        }
    }
    if (is_file($qwenLockFile) && (time() - (int)@filemtime($qwenLockFile)) < 300) {
        http_response_code(202);
        echo json_encode(['status' => 'processing']);
        exit;
    }

    ignore_user_abort(true);
    set_time_limit(180);
    @file_put_contents($qwenLockFile, (string)time());
    register_shutdown_function(static function () use ($qwenLockFile, $qwenCacheFile) {
        // Si la generación terminó sin guardar caché, libera el candado.
        if (is_file($qwenLockFile) && !is_file($qwenCacheFile)) @unlink($qwenLockFile);
    });

    // Mantener viva la conexión con nginx (corta a ~55s sin tráfico): la
    // generación puede tardar más; se emiten espacios periódicos que no
    // invalidan el JSON final (el parser tolera espacio en blanco inicial).
    while (ob_get_level() > 0) { @ob_end_flush(); }
    @ob_implicit_flush(true);

    $ch = curl_init('https://openrouter.ai/api/v1/images');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($qwenPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $qwenOrKey,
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

    if ($err) {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Error conexion OpenRouter: ' . $err]]);
        exit;
    }
    if ($code >= 400) {
        $eb = json_decode($resp, true); $em = $eb['error']['message'] ?? $eb['error'] ?? ('HTTP ' . $code);
        if (is_array($em)) $em = json_encode($em);
        http_response_code($code);
        echo json_encode(['error' => ['message' => 'OpenRouter: ' . $em]]);
        exit;
    }

    $jr = json_decode($resp, true);
    $qwenData = (string)($jr['data'][0]['b64_json'] ?? '');
    if ($qwenData === '') {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Qwen no devolvio imagen.']]);
        exit;
    }

    // Guarda el resultado: los reintentos del frontend lo recogen aunque
    // nginx haya cortado la respuesta original por timeout.
    @file_put_contents($qwenCacheFile, json_encode(['b64' => $qwenData]));
    @unlink($qwenLockFile);
    sendGeminiStyleImage(base64_decode($qwenData), 'image/png');
}

// ════════════════════════════════════════════════════════════════════════
// TEXTO/VISIÓN → OpenRouter xiaomi/mimo-v2.6-pro (clave R).
// Devuelve [$httpcode, $response] con $response en FORMA GEMINI (candidates)
// para mantener el contrato con los frontends existentes.
// ════════════════════════════════════════════════════════════════════════
$mimoTextCall = function (array $req, array $genCfg) {
    // ── Clave R (OpenRouter): SOLO entorno (getenv → REDIRECT_ → $_SERVER → $_ENV).
    // No se leen ficheros locales de configuracion ni constantes de clave.
    $orKey = (string)(getenv('R') ?: getenv('REDIRECT_R') ?: '');
    if ($orKey === '') { $orKey = (string)($_SERVER['R'] ?? $_SERVER['REDIRECT_R'] ?? ''); }
    if ($orKey === '') { $orKey = (string)($_ENV['R'] ?? $_ENV['REDIRECT_R'] ?? ''); }
    if ($orKey === '') {
        return [500, json_encode(['error' => ['message' => 'Clave OpenRouter (R) no configurada.']])];
    }

    // ── system
    $systemText = '';
    if (isset($req['system']) && is_string($req['system'])) {
        $systemText = trim($req['system']);
    } else {
        $sysParts = $req['systemInstruction']['parts'] ?? $req['system_instruction']['parts'] ?? $req['payload']['systemInstruction']['parts'] ?? null;
        if (is_array($sysParts)) {
            foreach ($sysParts as $p) { if (!empty($p['text'])) { $systemText .= (string)$p['text'] . "\n"; } }
            $systemText = trim($systemText);
        }
    }

    // ── contents (formato Google) → messages (formato OpenRouter)
    $contents = null;
    if (isset($req['contents']) && is_array($req['contents'])) { $contents = $req['contents']; }
    elseif (isset($req['payload']['contents']) && is_array($req['payload']['contents'])) { $contents = $req['payload']['contents']; }

    $messages = [];
    if ($systemText !== '') { $messages[] = ['role' => 'system', 'content' => $systemText]; }

    if ($contents !== null) {
        foreach ($contents as $c) {
            if (!is_array($c)) { continue; }
            $role = (($c['role'] ?? 'user') === 'model') ? 'assistant' : 'user';
            $parts = (isset($c['parts']) && is_array($c['parts'])) ? $c['parts'] : [$c];
            $content = [];
            foreach ($parts as $p) {
                if (!empty($p['text'])) {
                    $content[] = ['type' => 'text', 'text' => (string)$p['text']];
                } elseif (!empty($p['inlineData']['data']) || !empty($p['inline_data']['data'])) {
                    $mime = (string)($p['inlineData']['mimeType'] ?? $p['inline_data']['mime_type'] ?? 'image/jpeg');
                    $data = (string)($p['inlineData']['data'] ?? $p['inline_data']['data']);
                    $content[] = ['type' => 'image_url', 'image_url' => ['url' => 'data:' . $mime . ';base64,' . $data]];
                }
            }
            if (!$content) { continue; }
            $messages[] = ['role' => $role, 'content' => (count($content) === 1 && $content[0]['type'] === 'text') ? $content[0]['text'] : $content];
        }
    } else {
        $prompt = (string)($req['prompt'] ?? '');
        if ($prompt === '') { return [400, json_encode(['error' => ['message' => 'Falta el prompt.']])]; }
        $imageB64 = (string)($req['base64ImageData'] ?? $req['image'] ?? '');
        if ($imageB64 !== '') {
            $b64 = $imageB64;
            if (strpos($b64, ',') !== false) { $b64 = substr($b64, strpos($b64, ',') + 1); }
            $mime = (string)($req['mimeType'] ?? 'image/jpeg');
            if (strpos($imageB64, 'data:image/png') === 0) { $mime = 'image/png'; }
            elseif (strpos($imageB64, 'data:image/webp') === 0) { $mime = 'image/webp'; }
            $messages[] = ['role' => 'user', 'content' => [
                ['type' => 'image_url', 'image_url' => ['url' => 'data:' . $mime . ';base64,' . $b64]],
                ['type' => 'text', 'text' => $prompt],
            ]];
        } else {
            $messages[] = ['role' => 'user', 'content' => $prompt];
        }
    }

    $hasUser = false;
    foreach ($messages as $m) { if ($m['role'] === 'user' || $m['role'] === 'assistant') { $hasUser = true; break; } }
    if (!$hasUser) { return [400, json_encode(['error' => ['message' => 'Falta el prompt.']])]; }

    // ── payload OpenRouter
    $payload = ['model' => 'xiaomi/mimo-v2.6-pro', 'messages' => $messages, 'stream' => false];
    if (isset($genCfg['temperature']) && is_numeric($genCfg['temperature'])) {
        $t = (float)$genCfg['temperature'];
        if ($t >= 0.0 && $t <= 2.0) { $payload['temperature'] = $t; }
    }
    if (isset($genCfg['maxOutputTokens']) && is_numeric($genCfg['maxOutputTokens'])) {
        $payload['max_tokens'] = max(1, min(32768, (int)$genCfg['maxOutputTokens']));
    }
    if (isset($genCfg['responseMimeType']) && $genCfg['responseMimeType'] === 'application/json') {
        $payload['response_format'] = ['type' => 'json_object'];
    }

    // ── llamada OpenRouter
    $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_HTTPHEADER => ['Content-Type: ' . 'application/json', 'Authorization: Bearer ' . $orKey, 'accept: application/json'],
        CURLOPT_TIMEOUT => 120,
        CURLOPT_CONNECTTIMEOUT => 15,
    ]);
    $raw = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) { return [500, json_encode(['error' => ['message' => 'Error cURL: ' . $err]])]; }

    $orData = json_decode($raw, true);
    if ($code >= 400 || isset($orData['error'])) {
        $msg = 'Error HTTP ' . $code;
        if (isset($orData['error']) && is_array($orData['error'])) { $msg = (string)($orData['error']['message'] ?? $msg); }
        elseif (isset($orData['error'])) { $msg = (string)$orData['error']; }
        return [$code ?: 500, json_encode(['error' => ['message' => $msg]])];
    }

    $text = '';
    if (isset($orData['choices'][0]['message']['content'])) {
        $ct = $orData['choices'][0]['message']['content'];
        $text = is_string($ct) ? $ct : json_encode($ct, JSON_UNESCAPED_UNICODE);
    }

    // ── respuesta con forma Gemini (contrato intacto)
    $gem = [
        'candidates' => [[
            'content' => ['role' => 'model', 'parts' => [['text' => $text]]],
            'finishReason' => 'STOP',
            'index' => 0,
        ]],
        'modelVersion' => 'xiaomi/mimo-v2.6-pro',
    ];
    return [200, json_encode($gem, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)];
};

// Modelo de texto: xiaomi/mimo-v2.6-pro vía OpenRouter (texto/visión; imágenes intactas).
if ($textModel !== '') {
    $genCfgMimo = [];
    if (isset($req['generationConfig']) && is_array($req['generationConfig'])) { $genCfgMimo = $req['generationConfig']; }
    elseif (isset($req['payload']['generationConfig']) && is_array($req['payload']['generationConfig'])) { $genCfgMimo = $req['payload']['generationConfig']; }
    [$httpcode, $response] = $mimoTextCall($req, $genCfgMimo);
    http_response_code((int)$httpcode);
    echo $response;
    exit;
}

// ====================================================================
// BACKEND: GEMINI (Google directo, passthrough SIN cambios)
// ====================================================================
if ($API_KEY === '') {
    http_response_code(500);
    echo json_encode(['error' => ['message' => 'API key de Gemini no configurada.']]);
    exit;
}

$model = $textModel !== '' ? $textModel : $modelCatalog[$requested]['model'];
$endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' . $model . ':generateContent?key=' . urlencode($API_KEY);

// Construir payload — soporte passthrough + formato sencillo
if (isset($req['contents'])) {
    $payload = ['contents' => $req['contents']];
    if (isset($req['generationConfig']) && is_array($req['generationConfig'])) {
        $payload['generationConfig'] = $req['generationConfig'];
    }
} elseif (isset($req['payload']) && is_array($req['payload'])) {
    $payload = $req['payload'];
} else {
    $payloadPrompt = (string)($req['prompt'] ?? '');
    $imageB64 = (string)($req['base64ImageData'] ?? $req['image'] ?? '');
    $mimeType = (string)($req['mimeType'] ?? 'image/jpeg');

    if ($payloadPrompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }

    // Control de tamaño de imagen (heredado de dibujo_lineas)
    if ($imageB64 !== '') {
        $imgBinary = base64_decode($imageB64);
        if ($imgBinary === false || strlen($imgBinary) > 2500000) {
            http_response_code(400);
            echo json_encode(['error' => ['message' => 'Imagen demasiado grande (máximo 2.5MB).']]);
            exit;
        }
    }

    $parts = [];
    if ($imageB64 !== '') {
        $parts[] = ['inlineData' => ['mimeType' => $mimeType, 'data' => $imageB64]];
    }
    $parts[] = ['text' => $payloadPrompt];

    $payload = [
        'contents' => [['parts' => $parts]],
        'generationConfig' => [
            'responseModalities' => ['IMAGE', 'TEXT'],
            'imageConfig' => ['imageSize' => '1K']
        ]
    ];
}

// Llamada a la API
$ch = curl_init($endpoint);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    CURLOPT_TIMEOUT => 120,
    CURLOPT_CONNECTTIMEOUT => 15
]);

$response = curl_exec($ch);
$httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    http_response_code(500);
    echo json_encode(['error' => ['message' => 'Error cURL: ' . curl_error($ch)]]);
    curl_close($ch);
    exit;
}

curl_close($ch);

$data = json_decode($response, true);

if ($httpcode >= 400 || isset($data['error'])) {
    http_response_code($httpcode ?: 500);
    $msg = $data['error']['message'] ?? ('Error HTTP ' . $httpcode);
    echo json_encode(['error' => ['message' => $msg]]);
    exit;
}

// Respuesta — passthrough raw Gemini (compatible con frontends existentes)
http_response_code((int)$httpcode);
echo $response;
