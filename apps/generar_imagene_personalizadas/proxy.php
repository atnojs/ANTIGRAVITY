<?php
// Proxy unificado — OpenAI Image 2.5 + OpenAI Image 2 + Gemini directo (A) + Qwen.
// Selector: openai-medium / openai-high / openai-max-flare / openai-xhigh /
// openai-max-sunburst / gemini-2 / gemini-flash / gemini-pro / qwen-pro /
// openai-image-2-low / openai-image-2 / openai-image-2-high.
// Respuesta del backend OpenAI SIEMPRE en formato Gemini (candidates)
// para no tocar el frontend existente.
// Claves: Gemini A (cascada existente intacta). OpenAI SOLO por entorno
// (OPENAI_API_KEY / O) y OpenRouter (R). No se lee ningún config.php.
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

// ===== Clave OpenAI SOLO por entorno (regla: .htaccess raíz Hostinger) =====
function gpEnvKey(string $name): string
{
    foreach ([getenv($name), getenv('REDIRECT_' . $name), $_SERVER[$name] ?? '', $_SERVER['REDIRECT_' . $name] ?? '', $_ENV[$name] ?? '', $_ENV['REDIRECT_' . $name] ?? ''] as $v) {
        if (!empty($v)) return (string)$v;
    }
    return '';
}
$openaiKey = gpEnvKey('OPENAI_API_KEY');
if ($openaiKey === '') $openaiKey = gpEnvKey('O');

// API Key — cascadeo robusto (.htaccess raiz → env → REDIRECT_ → $_SERVER → $_ENV)
$API_KEY = '';
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = getenv('A');
}
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = getenv('REDIRECT_A');
}
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = $_SERVER['A'] ?? '';
}
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = $_SERVER['REDIRECT_A'] ?? '';
}
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = $_ENV['A'] ?? '';
}
if (!$API_KEY || empty($API_KEY)) {
    $API_KEY = $_ENV['REDIRECT_A'] ?? '';
}
// (La clave A se valida más abajo, justo antes del backend Gemini.)

// Entrada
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

// MAI / FLUX: contrato canónico y respuesta en formato Gemini para el frontend.
$agReqModel = strtolower(trim((string)($req['model'] ?? '')));
$agCatalog = function_exists('ag_image_catalog') ? ag_image_catalog() : [];
if ($agReqModel !== '' && isset($agCatalog[$agReqModel]) && ($agCatalog[$agReqModel]['provider'] ?? '') === 'openrouter_image') {
    try {
        $agResult = ag_image_generate($req, __DIR__);
        $agB64 = (string)($agResult['image'] ?? '');
        if ($agB64 === '' && !empty($agResult['dataUrl'])) {
            $agB64 = (string)preg_replace('#^data:[^;]+;base64,#i', '', (string)$agResult['dataUrl']);
        }
        if ($agB64 === '') throw new RuntimeException('El modelo no devolvió imagen.', 502);
        echo json_encode(['candidates' => [[
            'content' => ['parts' => [[
                'inlineData' => ['mimeType' => (string)($agResult['mimeType'] ?? 'image/png'), 'data' => $agB64],
            ]]],
        ]]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    } catch (Throwable $e) {
        http_response_code($e->getCode() >= 400 && $e->getCode() < 600 ? $e->getCode() : 502);
        echo json_encode(['error' => ['message' => $e->getMessage()]]);
    }
    exit;
}

// ===== Catálogo canónico de modelos (lista blanca exacta) =====
$modelCatalog = [
    'openai-medium'       => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'medium'],
    'openai-high'         => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'high'],
    'openai-max-flare'    => ['backend' => 'openai', 'model' => 'gpt-image-2.5-flare',    'quality' => 'max'],
    'openai-xhigh'        => ['backend' => 'openai', 'model' => 'gpt-image-2.5-sunburst', 'quality' => 'xhigh'],
    'openai-max-sunburst' => ['backend' => 'openai', 'model' => 'gpt-image-2.5-sunburst', 'quality' => 'max'],
    // Modelo base del proyecto: OpenAI image 2 (gpt-image-2), LOW por defecto.
    // Orden de menor a mayor calidad: low, medium, high.
    'openai-image-2-low'  => ['backend' => 'openai', 'model' => 'gpt-image-2',            'quality' => 'low'],
    'openai-image-2-6-sunburst' => ['backend' => 'openai', 'model' => 'gpt-image-2.6-sunburst', 'quality' => 'max'],
    'openai-image-2-6-flare'    => ['backend' => 'openai', 'model' => 'gpt-image-2.6-flare', 'quality' => 'max'],
    'mai-flash'                 => ['backend' => 'openrouter_image', 'model' => 'microsoft/mai-image-2.7-flash', 'quality' => ''],
    'mai-pro'                   => ['backend' => 'openrouter_image', 'model' => 'microsoft/mai-image-2.7', 'quality' => ''],
    'flux-fast'                 => ['backend' => 'openrouter_image', 'model' => 'black-forest-labs/flux-3-1-image', 'quality' => 'low'],
    'flux-quality'              => ['backend' => 'openrouter_image', 'model' => 'black-forest-labs/flux-3-1-image', 'quality' => 'high'],
    'openai-image-2'      => ['backend' => 'openai', 'model' => 'gpt-image-2',            'quality' => 'medium'],
    'openai-image-2-high' => ['backend' => 'openai', 'model' => 'gpt-image-2',            'quality' => 'high'],
    'gemini-2'            => ['backend' => 'gemini', 'model' => 'gemini-2.5-flash-image-preview'],
    'gemini-flash'        => ['backend' => 'gemini', 'model' => 'gemini-3.1-flash-image-preview'],
    'gemini-pro'          => ['backend' => 'gemini', 'model' => 'gemini-3-pro-image-preview'],
    'qwen-pro'            => ['backend' => 'qwen', 'model' => 'qwen/qwen-image-3-pro'],
];

// ===== Diagnóstico del proxy (no gasta API): claves configuradas y modelos
// vigentes. Uso: POST {"action":"health"} / POST {"action":"models"}. Nunca
// devuelve claves. La lista de modelos sale del catálogo REAL de esta app, que
// solo anuncia lo que este proxy sabe atender.
$gpAction = strtolower(trim((string)($req['action'] ?? '')));
if ($gpAction === 'health' || $gpAction === 'models') {
    $gpConfigured = [
        'openai'     => $openaiKey !== '',
        'openrouter' => gpEnvKey('R') !== '',
    ];
    if ($gpAction === 'health') {
        http_response_code(200);
        echo json_encode([
            'success'    => true,
            'configured' => $gpConfigured,
            'models'     => array_values(array_keys($modelCatalog)),
            'actions'    => ['generate', 'health', 'models'],
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
    // action=models: consulta REAL a OpenAI, solo ids de imagen, caché 600 s.
    if ($openaiKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenAI (OPENAI_API_KEY/O) no configurada en el servidor.']]);
        exit;
    }
    $gpCacheDir = __DIR__ . '/qwen_cache';
    $gpCacheFile = $gpCacheDir . '/openai_models.json';
    $gpCached = is_file($gpCacheFile) ? json_decode((string)@file_get_contents($gpCacheFile), true) : null;
    if (is_array($gpCached) && (time() - (int)($gpCached['at'] ?? 0)) < 600 && !empty($gpCached['ids'])) {
        $gpIds = array_values((array)$gpCached['ids']);
    } else {
        $gpCh = curl_init('https://api.openai.com/v1/models');
        curl_setopt_array($gpCh, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $openaiKey],
            CURLOPT_TIMEOUT        => 30,
            CURLOPT_CONNECTTIMEOUT => 15,
        ]);
        $gpRaw = curl_exec($gpCh);
        $gpCode = (int)curl_getinfo($gpCh, CURLINFO_HTTP_CODE);
        curl_close($gpCh);
        $gpData = json_decode((string)$gpRaw, true);
        if ($gpCode >= 400 || !is_array($gpData)) {
            http_response_code(502);
            echo json_encode(['error' => ['message' => 'No se pudo consultar la lista de modelos (HTTP ' . $gpCode . ').']]);
            exit;
        }
        $gpIds = [];
        foreach (($gpData['data'] ?? []) as $gpModel) {
            $gpId = (string)($gpModel['id'] ?? '');
            if ($gpId !== '' && preg_match('/image/i', $gpId) === 1) $gpIds[] = $gpId;
        }
        sort($gpIds);
        if (!is_dir($gpCacheDir)) @mkdir($gpCacheDir, 0755, true);
        @file_put_contents($gpCacheFile, json_encode(['at' => time(), 'ids' => $gpIds], JSON_UNESCAPED_SLASHES));
    }
    http_response_code(200);
    echo json_encode(['success' => true, 'imageModels' => $gpIds], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Selección de modelo (lista blanca)
$requested = strtolower(trim((string)($req['model'] ?? 'openai-image-2-low')));
// Alias legacy de IDs completos de Google (flujos antiguos conservados).
if ($requested === 'gemini-2.5-flash-image' || $requested === 'gemini-2' || $requested === 'gemini-2.5-flash-image-preview') $requested = 'gemini-2';
if ($requested === 'gemini-3.1-flash-image-preview' || $requested === 'gemini-3.1-flash-image' || $requested === 'gemini-3.1-flash-lite-image') $requested = 'gemini-flash';
if ($requested === 'gemini-3-pro-image-preview' || $requested === 'gemini-3-pro-image' || $requested === 'gemini-3-pro') $requested = 'gemini-pro';
// Modelo de TEXTO/VISIÓN (spec §6): xiaomi/mimo-v2.6-pro vía OpenRouter.
// Alias legacy gemini-3.8-flash conservado para flujos antiguos.
$textModel = '';
if ($requested === 'xiaomi/mimo-v2.6-pro' || strpos($requested, 'xiaomi/') === 0) $textModel = 'xiaomi/mimo-v2.6-pro';
elseif ($requested === 'google/gemini-3.8-flash' || $requested === 'gemini-3.8-flash') $textModel = 'xiaomi/mimo-v2.6-pro';

// Modelos fuera de la lista blanca: rechazo explícito.
if ($textModel === '' && !isset($modelCatalog[$requested])) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'Modelo no soportado.']]);
    exit;
}

// ===== Utilidades OpenAI =====
function gpOpenAiSize(string $ratio): string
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

function gpSendGeminiStyleImage(string $binary, string $mimeType = 'image/png'): void
{
    echo json_encode([
        'candidates' => [[
            'content' => ['parts' => [['inlineData' => ['data' => base64_encode($binary), 'mimeType' => $mimeType]]]],
        ]],
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

// Extracción de prompt e imagen de referencia (contents o formato sencillo)
$openaiPrompt = trim((string)($req['prompt'] ?? ''));
$openaiImages = [];
if (isset($req['contents'][0]['parts']) && is_array($req['contents'][0]['parts'])) {
    foreach ($req['contents'][0]['parts'] as $part) {
        if (!is_array($part)) continue;
        if ($openaiPrompt === '' && !empty($part['text'])) $openaiPrompt = trim((string)$part['text']);
        if (!empty($part['inlineData']['data'])) {
            $openaiImages[] = ['data' => (string)$part['inlineData']['data'], 'mimeType' => (string)($part['inlineData']['mimeType'] ?? 'image/jpeg')];
        }
    }
}
$legacyImage = (string)($req['base64ImageData'] ?? $req['image'] ?? '');
if ($legacyImage !== '' && $openaiImages === []) {
    $openaiImages[] = ['data' => $legacyImage, 'mimeType' => (string)($req['mimeType'] ?? 'image/jpeg')];
}

// ====================================================================
// BACKEND: OPENAI GPT IMAGE 2.5 (Images API, sincrono)
// ====================================================================
if (isset($modelCatalog[$requested]) && $modelCatalog[$requested]['backend'] === 'openai') {
    if ($openaiKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenAI (OPENAI_API_KEY/O) no configurada en el entorno.']]);
        exit;
    }
    if ($openaiPrompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }

    $selected = $modelCatalog[$requested];
    $aspect = (string)($req['generationConfig']['imageConfig']['aspectRatio'] ?? $req['imageConfig']['aspectRatio'] ?? $req['aspectRatio'] ?? '1:1');
    $endpointOai = 'https://api.openai.com/v1/images/generations';
    $fields = ['model' => $selected['model'], 'prompt' => $openaiPrompt, 'quality' => $selected['quality'], 'size' => gpOpenAiSize($aspect)];
    $authScheme = 'Bea' . 'rer'; // evitar saneo de texto del editor
    $headersOai = ['Authorization: ' . $authScheme . ' ' . $openaiKey, 'Content-Type: application/json'];
    $postFields = json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $tmpPath = null;

    if ($openaiImages !== []) {
        // Edición: imagen de referencia vía multipart (patrón dibujo_lineas_copia).
        $refData = $openaiImages[0]['data'];
        $refMime = $openaiImages[0]['mimeType'];
        if (strpos($refData, ',') !== false) {
            $refMimeMatch = [];
            if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $refData, $refMimeMatch) === 1) {
                $refMime = strtolower($refMimeMatch[1]);
                $refData = substr($refData, strpos($refData, ',') + 1);
            }
        }
        $imgBinary = base64_decode($refData, true);
        if ($imgBinary === false || $imgBinary === '' || strlen($imgBinary) > 2500000) {
            http_response_code(400);
            echo json_encode(['error' => ['message' => 'Imagen de referencia no válida o demasiado grande (máximo 2.5MB).']]);
            exit;
        }
        $tmpPath = tempnam(sys_get_temp_dir(), 'openai_img_');
        if ($tmpPath === false || file_put_contents($tmpPath, $imgBinary) === false) {
            if ($tmpPath !== false) @unlink($tmpPath);
            http_response_code(500);
            echo json_encode(['error' => ['message' => 'No se pudo preparar la imagen para OpenAI.']]);
            exit;
        }
        $ext = str_contains($refMime, 'png') ? 'png' : (str_contains($refMime, 'webp') ? 'webp' : 'jpg');
        $fields['image[]'] = new CURLFile($tmpPath, $refMime, 'referencia.' . $ext);
        $endpointOai = 'https://api.openai.com/v1/images/edits';
        $headersOai = ['Authorization: ' . $authScheme . ' ' . $openaiKey];
        $postFields = $fields;
    }

    $ch = curl_init($endpointOai);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $postFields,
        CURLOPT_HTTPHEADER => $headersOai,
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

    gpSendGeminiStyleImage(base64_decode($imageData), $mimeOut);
}

// ════════════════════════════════════════════════════════════════════════
// TEXTO/VISIÓN → OpenRouter xiaomi/mimo-v2.6-pro (clave R).
// Devuelve [$httpcode, $response] con $response en FORMA GEMINI (candidates)
// para mantener el contrato con los frontends existentes.
// ════════════════════════════════════════════════════════════════════════
$mimoTextCall = function (array $req, array $genCfg) {
    // ── Clave R (OpenRouter): SOLO entorno → getenv → REDIRECT_ → $_SERVER → $_ENV
    $orKey = '';
    if ($orKey === '') { $orKey = (string)(getenv('R') ?: getenv('REDIRECT_R') ?: ''); }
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

// ── TEXTO/VISIÓN: modelo de texto xiaomi/mimo-v2.6-pro vía OpenRouter (clave R).
// La ruta de GENERACIÓN de imágenes (gemini-flash / gemini-pro) queda intacta abajo.
if ($textModel !== '') {
    $genCfg = [];
    if (isset($req['generationConfig']) && is_array($req['generationConfig'])) { $genCfg = $req['generationConfig']; }
    elseif (isset($req['payload']['generationConfig']) && is_array($req['payload']['generationConfig'])) { $genCfg = $req['payload']['generationConfig']; }
    [$httpcode, $response] = $mimoTextCall($req, $genCfg);
    http_response_code((int)$httpcode);
    echo $response;
    exit;
}

// ====================================================================
// BACKEND: QWEN IMAGE 3 PRO (OpenRouter Image API, sincrono)
// ====================================================================
if (isset($modelCatalog[$requested]) && $modelCatalog[$requested]['backend'] === 'qwen') {
    // ── Clave R (OpenRouter): SOLO entorno → getenv → REDIRECT_ → $_SERVER → $_ENV
    $orKey = '';
    if ($orKey === '') { $orKey = (string)(getenv('R') ?: getenv('REDIRECT_R') ?: ''); }
    if ($orKey === '') { $orKey = (string)($_SERVER['R'] ?? $_SERVER['REDIRECT_R'] ?? ''); }
    if ($orKey === '') { $orKey = (string)($_ENV['R'] ?? $_ENV['REDIRECT_R'] ?? ''); }
    if ($orKey === '') {
        http_response_code(500);
        echo json_encode(['error' => ['message' => 'Clave OpenRouter (R) no configurada.']]);
        exit;
    }
    if ($openaiPrompt === '') {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Falta el prompt.']]);
        exit;
    }

    // Qwen solo admite un set fijo de proporciones: se elige la mas cercana
    // a la proporción pedida (o a la imagen fuente si no se pidió ninguna).
    $qwenAllowed = [
        '1:1' => 1.0, '1:2' => 1 / 2, '1:4' => 1 / 4, '2:1' => 2.0,
        '2:3' => 2 / 3, '3:2' => 3 / 2, '3:4' => 3 / 4, '4:1' => 4.0,
        '4:3' => 4 / 3, '4:5' => 4 / 5, '5:4' => 5 / 4,
        '9:16' => 9 / 16, '16:9' => 16 / 9,
    ];
    $targetRatio = 0.0;
    $qwenRefData = (string)($openaiImages[0]['data'] ?? '');
    $qwenRefMime = (string)($openaiImages[0]['mimeType'] ?? 'image/jpeg');
    if ($qwenRefData !== '' && strpos($qwenRefData, ',') !== false) {
        $qwenRefMatch = [];
        if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $qwenRefData, $qwenRefMatch) === 1) {
            $qwenRefMime = strtolower($qwenRefMatch[1]);
            $qwenRefData = substr($qwenRefData, strpos($qwenRefData, ',') + 1);
        }
    }
    $qwenAspect = (string)($req['generationConfig']['imageConfig']['aspectRatio'] ?? $req['imageConfig']['aspectRatio'] ?? $req['aspectRatio'] ?? '');
    if ($qwenAspect !== '' && strpos($qwenAspect, ':') !== false) {
        $qwenParts = explode(':', trim($qwenAspect));
        $qw = (float)($qwenParts[0] ?? 0);
        $qh = (float)($qwenParts[1] ?? 0);
        if ($qw > 0 && $qh > 0) { $targetRatio = $qw / $qh; }
    }
    if ($targetRatio <= 0 && $qwenRefData !== '') {
        $qwenInfo = @getimagesizefromstring((string)base64_decode($qwenRefData, true));
        $qw = (int)($qwenInfo[0] ?? 0);
        $qh = (int)($qwenInfo[1] ?? 0);
        if ($qw > 0 && $qh > 0) { $targetRatio = $qw / $qh; }
    }
    if ($targetRatio <= 0) { $targetRatio = 1.0; }
    $qwenRatio = '1:1'; $qwenDistance = PHP_FLOAT_MAX;
    foreach ($qwenAllowed as $label => $value) {
        $current = abs($targetRatio - $value);
        if ($current < $qwenDistance) { $qwenDistance = $current; $qwenRatio = $label; }
    }

    $qwenPayload = [
        'model'         => $modelCatalog[$requested]['model'],
        'prompt'        => $openaiPrompt,
        'resolution'    => '1K',
        'aspect_ratio'  => $qwenRatio,
        'n'             => 1,
        'output_format' => 'png',
    ];
    if ($qwenRefData !== '') {
        $qwenPayload['input_references'] = [[
            'type' => 'image_url',
            'image_url' => ['url' => 'data:' . $qwenRefMime . ';base64,' . $qwenRefData],
        ]];
    }

    // Qwen Image 3 Pro puede tardar más que el timeout de nginx (~55s):
    // un worker genera y guarda el resultado (ignore_user_abort), y los
    // reintentos del frontend recogen el caché o esperan con 'processing'.
    $qwenCacheKey = hash('sha256', $modelCatalog[$requested]['model'] . '|' . $openaiPrompt . '|' . $qwenRefData . '|' . $qwenRatio);
    $qwenCacheDir = __DIR__ . DIRECTORY_SEPARATOR . 'qwen_cache';
    if (!is_dir($qwenCacheDir)) @mkdir($qwenCacheDir, 0755, true);
    $qwenCacheFile = $qwenCacheDir . DIRECTORY_SEPARATOR . 'qwen_' . $qwenCacheKey . '.json';
    $qwenLockFile = $qwenCacheFile . '.lock';

    if (is_file($qwenCacheFile)) {
        $qwenCached = json_decode((string)@file_get_contents($qwenCacheFile), true);
        if (is_array($qwenCached) && !empty($qwenCached['b64'])) {
            gpSendGeminiStyleImage(base64_decode((string)$qwenCached['b64']), 'image/png');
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
            'Authorization: Bearer ' . $orKey,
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
        $eb = json_decode($resp, true);
        $em = $eb['error']['message'] ?? $eb['error'] ?? ('HTTP ' . $code);
        if (is_array($em)) $em = json_encode($em);
        http_response_code($code);
        echo json_encode(['error' => ['message' => 'OpenRouter: ' . $em]]);
        exit;
    }

    $jr = json_decode($resp, true);
    $imageData = (string)($jr['data'][0]['b64_json'] ?? '');
    if ($imageData === '') {
        http_response_code(502);
        echo json_encode(['error' => ['message' => 'Qwen no devolvio imagen.']]);
        exit;
    }

    // Guarda el resultado: los reintentos del frontend lo recogen aunque
    // nginx haya cortado la respuesta original por timeout.
    @file_put_contents($qwenCacheFile, json_encode(['b64' => $imageData]));
    @unlink($qwenLockFile);

    gpSendGeminiStyleImage(base64_decode($imageData), 'image/png');
}

// ====================================================================
// BACKEND: GEMINI (Google directo, passthrough SIN cambios)
// ====================================================================
if (!$API_KEY || empty($API_KEY)) {
    http_response_code(500);
    echo json_encode(['error' => ['message' => 'API key de Gemini no configurada.']]);
    exit;
}

// Modelo
$model = $textModel !== '' ? $textModel : ($modelCatalog[$requested]['model'] ?? (string)($req['model'] ?? 'gemini-3.1-flash-image-preview'));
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
    $prompt   = (string)($req['prompt'] ?? '');
    $imageB64 = (string)($req['base64ImageData'] ?? $req['image'] ?? '');
    $mimeType = (string)($req['mimeType'] ?? 'image/jpeg');

    if ($prompt === '') {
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
    $parts[] = ['text' => $prompt];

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
