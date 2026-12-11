<?php
declare(strict_types=1);
/**
 * proxy.php — mejorador de prompts de Flow Studio.
 *
 * Recibe {action:"improve", prompt, ratio?} y devuelve 4 propuestas de prompt
 * distintas para que el usuario elija. Usa OpenRouter con el modelo de texto
 * canónico del proyecto (google/gemini-2.5-flash).
 *
 * La clave vive SOLO en el entorno del servidor (SetEnv R en el .htaccess raíz
 * de Hostinger). Este fichero no contiene claves y nunca las devuelve.
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const TEXT_MODEL = 'google/gemini-2.5-flash';
const MAX_PROMPT = 2400;
const RATE_LIMIT = 12;          // peticiones por minuto y IP
const STORE_DIR = 'flow_store';
const VALID_IMAGE_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '4:5', '5:4', '21:9', '4:1', '8:1', '1:4', '1:8'];

function getKey(string $name): string
{
    foreach ([
        getenv($name), getenv('REDIRECT_' . $name),
        $_SERVER[$name] ?? '', $_SERVER['REDIRECT_' . $name] ?? '',
        $_ENV[$name] ?? '', $_ENV['REDIRECT_' . $name] ?? '',
    ] as $value) {
        if (is_string($value) && trim($value) !== '') {
            return trim($value);
        }
    }
    return '';
}

function respond(array $payload, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function textLen(string $text): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($text, 'UTF-8');
    }
    $n = preg_match_all('/./us', $text);
    return $n === false ? strlen($text) : $n;
}

function textCut(string $text, int $max): string
{
    if (textLen($text) <= $max) {
        return $text;
    }
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $max, 'UTF-8');
    }
    $chars = preg_split('//u', $text, -1, PREG_SPLIT_NO_EMPTY);
    return $chars === false ? substr($text, 0, $max) : implode('', array_slice($chars, 0, $max));
}

/** Límite sencillo por IP para no abusar del modelo de texto. */
function rateLimitOk(): bool
{
    $dir = __DIR__ . '/' . STORE_DIR;
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'anon';
    $file = $dir . '/ai_rate_' . md5($ip) . '.json';
    $now = time();
    $hits = [];
    if (is_file($file)) {
        $raw = @file_get_contents($file);
        $data = json_decode((string) $raw, true);
        if (is_array($data)) {
            $hits = array_values(array_filter($data, fn($t) => is_int($t) && $now - $t < 60));
        }
    }
    if (count($hits) >= RATE_LIMIT) {
        return false;
    }
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits));
    return true;
}

function buildSystemPrompt(string $ratio, string $mode): string
{
    if ($mode === 'video') {
        return 'Eres director de cine especializado en prompts para modelos de vídeo (Veo / Google Flow) '
            . 'que generan clips de unos 8 segundos. Reescribe la idea del usuario en español de España como '
            . 'un prompt de 40 a 55 palabras con: sujeto y acción concreta, movimiento de cámara (plano fijo, '
            . 'acercamiento, órbita o travelling), escena y momento del día, iluminación, paleta y ritmo. '
            . 'Sin texto en pantalla, sin cortes, sin varias escenas, sin marcas ni personas reales. '
            . 'Formato del clip: ' . $ratio . '. '
            . 'Devuelve EXACTAMENTE 4 líneas, una por propuesta, con este formato: '
            . 'TITULO CORTO || prompt completo. '
            . 'Sin numeración, sin JSON, sin markdown, sin comillas y sin texto extra.';
    }
    if ($mode === 'edit') {
        return 'Eres director de retoque fotográfico especializado en instrucciones para Nano Banana 3 en Google Flow '
            . '(edición por objeto/capa, consistencia multi-referencia, tipografía exacta en español, colores HEX y recortes PNG). '
            . 'Reescribe la idea del usuario en español de España como una instrucción imperativa y precisa de 35 a 60 palabras. '
            . 'Di qué objeto o zona cambia (sujeto, acción, luz, color exacto, tipografía entre comillas o fondo transparente) '
            . 'y qué debe permanecer intacto (composición, identidad, geometría, iluminación y resto de elementos). No describas '
            . 'una escena nueva, no inventes marcas ni personas reales y no repitas la imagen original. '
            . 'Devuelve EXACTAMENTE 4 líneas, una por propuesta, con este formato: '
            . 'TITULO CORTO || instrucción completa. '
            . 'Sin numeración, sin JSON, sin markdown, sin comillas exteriores y sin texto extra.';
    }
    return 'Eres director de arte y fotógrafo especializado en prompts para Nano Banana 3 (Google Flow). '
        . 'Reescribes la idea del usuario en español de España, sin inventar marcas ni personas reales. '
        . 'Cada propuesta debe ser un prompt visual completo de 40 a 60 palabras con: sujeto y acción, escena y capas, '
        . 'encuadre adaptado al formato ' . $ratio . ' (aprovecha el formato panorámico o vertical si es extremo), '
        . 'iluminación, paleta (puedes sugerir códigos HEX cuando ayuden) y acabado fotográfico; si el usuario pide texto '
        . 'o fondo transparente PNG, consérvalo con precisión. '
        . 'Devuelve EXACTAMENTE 4 líneas, una por propuesta, con este formato: '
        . 'TITULO CORTO || prompt completo. '
        . 'Sin numeración, sin JSON, sin markdown, sin comillas exteriores y sin texto extra.';
}

/**
 * Sistema del modo Serie: convierte una idea en un guion de escenas con
 * narración (voz en off) y prompt visual listo para Flow.
 */
function buildStoryboardSystemPrompt(int $scenes, string $ratio, bool $character): string
{
    $personaje = $character
        ? 'El usuario adjunta una imagen del personaje: descríbelo igual en todas las '
            . 'escenas (mismo aspecto y misma ropa) y no lo cambies de una escena a otra.'
        : 'No inventes marcas, logos ni personas reales.';
    return 'Eres guionista y director de arte de series cortas para redes sociales. '
        . 'A partir de la idea del usuario escribe un guion de exactamente ' . $scenes . ' escenas. '
        . 'Devuelve SOLO un JSON válido, sin markdown y sin texto fuera del JSON, con esta forma: '
        . '{"escenas":[{"titulo":"...","narracion":"...","prompt":"...","duracion":5}]}. '
        . 'Reglas: exactamente ' . $scenes . ' objetos en orden narrativo y con cierre; '
        . 'titulo de 2 a 5 palabras; '
        . 'narracion de 1 o 2 frases (10 a 25 palabras) en español de España, pensada como voz en off; '
        . 'prompt de 35 a 55 palabras en español con la descripción visual completa para Nano Banana 3 '
        . '(sujeto y acción, encuadre adaptado al formato ' . $ratio . ', iluminación, paleta coherente con códigos HEX si ayudan y acabado), sin texto en pantalla salvo indicación explícita; '
        . 'duracion en segundos, entero de 3 a 8. '
        . $personaje . ' '
        . 'Todo el texto generado debe estar obligatoriamente en español.';
}

/** Lee el JSON del guion aunque venga con cercas de markdown o texto alrededor. */
function parseStoryboard(string $content, int $max): array
{
    $text = trim($content);
    $text = preg_replace('/```(?:json|JSON)?\s*/', '', $text) ?? $text;
    $text = str_replace('```', '', $text);
    $start = strpos($text, '{');
    $end = strrpos($text, '}');
    $json = ($start !== false && $end !== false && $end > $start)
        ? substr($text, $start, $end - $start + 1)
        : $text;
    $data = json_decode($json, true);
    if (!is_array($data)) {
        return [];
    }
    $list = $data['escenas'] ?? $data['scenes'] ?? $data['storyboard'] ?? null;
    if (!is_array($list)) {
        return [];
    }
    $out = [];
    foreach ($list as $item) {
        if (!is_array($item)) {
            continue;
        }
        $prompt = trim((string) ($item['prompt'] ?? $item['descripcion'] ?? ''));
        if ($prompt === '') {
            continue;
        }
        $out[] = [
            'titulo' => textCut(trim((string) ($item['titulo'] ?? $item['title'] ?? 'Escena')), 60),
            'narracion' => textCut(trim((string) ($item['narracion'] ?? $item['narration'] ?? '')), 400),
            'prompt' => textCut($prompt, 1200),
            'duracion' => max(3, min(8, (int) ($item['duracion'] ?? $item['duration'] ?? 5))),
        ];
        if (count($out) >= $max) {
            break;
        }
    }
    return $out;
}

function looksLikeJunk(string $text): bool
{
    foreach (['{', '}', 'options:', '"prompt"', 'titulo:', '```'] as $needle) {
        if (str_contains($text, $needle)) {
            return true;
        }
    }
    return false;
}

function extractPromptItem(array $item): ?array
{
    $prompt = (string) ($item['prompt'] ?? $item['texto'] ?? $item['text'] ?? $item['descripcion'] ?? '');
    if (trim($prompt) === '') {
        return null;
    }
    return [
        'titulo' => textCut(trim((string) ($item['titulo'] ?? $item['title'] ?? $item['nombre'] ?? 'Propuesta')), 40),
        'prompt' => trim($prompt),
    ];
}

function parseLines(string $text): array
{
    $options = [];
    $lines = preg_split('/\R/u', $text) ?: [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '') {
            continue;
        }
        $line = trim(preg_replace('/^\s*(?:\d+[\.\)\-:]|[-*•])\s*/u', '', $line) ?? $line);
        if (looksLikeJunk($line)) {
            continue;
        }
        if (preg_match('/^(.{2,60}?)\s*(?:\|\||\||—|–)\s*(.{40,})$/u', $line, $m)) {
            $options[] = ['titulo' => textCut(trim($m[1]), 40), 'prompt' => trim($m[2])];
        } elseif (textLen($line) >= 60) {
            $options[] = ['titulo' => 'Propuesta', 'prompt' => textCut($line, 700)];
        }
        if (count($options) >= 4) {
            break;
        }
    }
    return $options;
}

function parseOptions(string $content): array
{
    $text = trim($content);
    $text = preg_replace('/```(?:json|JSON)?\s*/', '', $text) ?? $text;
    $text = str_replace('```', '', $text);

    // 1) Formato pedido: 4 líneas "TITULO || prompt".
    $options = parseLines($text);
    if ($options) {
        return array_slice($options, 0, 4);
    }

    // 2) Respaldo: JSON válido (array u objeto con la lista).
    $candidates = [$text];
    if (preg_match('/\[[\s\S]*\]/u', $text, $m)) {
        $candidates[] = $m[0];
    }
    if (preg_match('/\{[\s\S]*\}/u', $text, $m2)) {
        $candidates[] = $m2[0];
    }

    foreach ($candidates as $candidate) {
        $data = json_decode($candidate, true);
        if (is_array($data) && !array_is_list($data)) {
            foreach (['options', 'propuestas', 'opciones', 'items', 'result'] as $key) {
                if (isset($data[$key]) && is_array($data[$key])) {
                    $data = $data[$key];
                    break;
                }
            }
        }
        if (!is_array($data) || !array_is_list($data)) {
            continue;
        }
        $parsed = [];
        foreach ($data as $item) {
            if (is_string($item) && trim($item) !== '' && !looksLikeJunk($item)) {
                $parsed[] = ['titulo' => 'Propuesta', 'prompt' => trim($item)];
            } elseif (is_array($item)) {
                $normalized = extractPromptItem($item);
                if ($normalized !== null && !looksLikeJunk($normalized['prompt'])) {
                    $parsed[] = $normalized;
                }
            }
            if (count($parsed) >= 4) {
                break;
            }
        }
        if ($parsed) {
            return array_slice($parsed, 0, 4);
        }
    }

    return [];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'POST') {
    respond(['ok' => false, 'error' => 'Método no permitido'], 405);
}

$raw = file_get_contents('php://input') ?: '';
$body = json_decode($raw, true);
if (!is_array($body)) {
    respond(['ok' => false, 'error' => 'JSON no válido'], 400);
}

$action = (string) ($body['action'] ?? 'improve');

if ($action === 'health') {
    respond([
        'ok' => true,
        'model' => TEXT_MODEL,
        'configured' => getKey('R') !== '',
    ]);
}

// --- Modo Serie: idea -> guion de escenas (texto -> JSON) -----------------
if ($action === 'storyboard') {
    $idea = trim((string) ($body['idea'] ?? ''));
    if ($idea === '') {
        respond(['ok' => false, 'error' => 'Escribe primero la idea de la serie.'], 400);
    }
    $idea = textCut($idea, 1200);
    $scenes = (int) ($body['scenes'] ?? 5);
    $scenes = max(3, min(8, $scenes));
    $ratio = (string) ($body['ratio'] ?? '1:1');
    if (!in_array($ratio, VALID_IMAGE_RATIOS, true)) {
        $ratio = '1:1';
    }
    $character = !empty($body['character']);

    if (!rateLimitOk()) {
        respond(['ok' => false, 'error' => 'Demasiadas peticiones seguidas. Espera un minuto.'], 429);
    }
    $key = getKey('R');
    if ($key === '') {
        respond(['ok' => false, 'error' => 'Falta la clave del proveedor de texto (R) en el servidor.'], 503);
    }

    $content = '';
    $finish = '';
    // Hasta 2 intentos: el modelo a veces devuelve una respuesta vacía o cortada.
    for ($attempt = 0; $attempt < 2 && trim($content) === ''; $attempt++) {
        $payload = [
            'model' => TEXT_MODEL,
            'messages' => [
                ['role' => 'system', 'content' => buildStoryboardSystemPrompt($scenes, $ratio, $character)],
                ['role' => 'user', 'content' => $idea],
            ],
            'temperature' => $attempt === 0 ? 0.8 : 0.5,
            'max_tokens' => 2600,
        ];

        $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 50,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $key,
                'Content-Type: application/json',
                'HTTP-Referer: https://atnojs.es',
                'X-Title: Flow Studio',
            ],
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
        ]);

        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($response === false) {
            $slow = stripos($curlError, 'timed out') !== false || stripos($curlError, 'timeout') !== false;
            respond([
                'ok' => false,
                'error' => $slow
                    ? 'El guion tardó demasiado (más de 50 s). Vuelve a intentarlo.'
                    : 'No se pudo contactar con el proveedor de texto.',
            ], 502);
        }

        $decoded = json_decode((string) $response, true);
        if ($status < 200 || $status >= 300) {
            $message = is_array($decoded) ? (string) ($decoded['error']['message'] ?? '') : '';
            respond([
                'ok' => false,
                'error' => 'El proveedor respondió HTTP ' . $status . ($message !== '' ? ': ' . textCut($message, 160) : ''),
            ], 502);
        }
        if (is_array($decoded)) {
            $content = (string) ($decoded['choices'][0]['message']['content'] ?? '');
            $finish = (string) ($decoded['choices'][0]['finish_reason'] ?? '');
        }
    }

    if (trim($content) === '') {
        respond([
            'ok' => false,
            'error' => 'El modelo no devolvió guion (motivo: ' . ($finish !== '' ? $finish : 'vacío') . '). Reintenta.',
        ], 502);
    }

    $scenesOut = parseStoryboard($content, $scenes);
    if (count($scenesOut) < 1) {
        respond([
            'ok' => false,
            'error' => 'No se pudo leer el guion. Inténtalo otra vez.',
            'preview' => textCut(trim($content), 320),
        ], 502);
    }

    respond([
        'ok' => true,
        'model' => TEXT_MODEL,
        'idea' => $idea,
        'scenes' => $scenesOut,
    ]);
}

if ($action !== 'improve') {
    respond(['ok' => false, 'error' => 'Acción desconocida'], 400);
}

$prompt = trim((string) ($body['prompt'] ?? ''));
if ($prompt === '') {
    respond(['ok' => false, 'error' => 'Escribe primero una idea para mejorar.'], 400);
}
$prompt = textCut($prompt, MAX_PROMPT);

$mode = (string) ($body['mode'] ?? 'generate');
if (!in_array($mode, ['generate', 'edit', 'video'], true)) {
    $mode = 'generate';
}
// En vídeo Flow solo genera 16:9 o 9:16.
$ratio = (string) ($body['ratio'] ?? ($mode === 'video' ? '16:9' : '1:1'));
$validRatios = $mode === 'video' ? ['16:9', '9:16'] : VALID_IMAGE_RATIOS;
if (!in_array($ratio, $validRatios, true)) {
    $ratio = $validRatios[0];
}

if (!rateLimitOk()) {
    respond(['ok' => false, 'error' => 'Demasiadas peticiones seguidas. Espera un minuto.'], 429);
}

$key = getKey('R');
if ($key === '') {
    respond(['ok' => false, 'error' => 'Falta la clave del proveedor de texto (R) en el servidor.'], 503);
}

$content = '';
$finish = '';

// Hasta 2 intentos: el modelo a veces devuelve una respuesta vacía.
for ($attempt = 0; $attempt < 2 && trim($content) === ''; $attempt++) {
    $payload = [
        'model' => TEXT_MODEL,
        'messages' => $attempt === 0 ? [
            ['role' => 'system', 'content' => buildSystemPrompt($ratio, $mode)],
            ['role' => 'user', 'content' => $prompt],
        ] : [
            ['role' => 'system', 'content' => 'Devuelve 4 líneas. Cada línea: TITULO || ' . (
                $mode === 'edit'
                    ? 'instrucción de edición en español de 35 a 55 palabras que diga qué cambia y qué debe permanecer intacto.'
                    : ($mode === 'video'
                        ? 'prompt de vídeo en español de 40 a 55 palabras con acción, movimiento de cámara, luz y ritmo para formato ' . $ratio . ', para un clip de unos 8 segundos.'
                        : 'prompt visual en español de 40 a 55 palabras para formato ' . $ratio . '.')
            ) . ' Sin JSON, sin numeración, sin comillas, sin texto extra.'],
            ['role' => 'user', 'content' => $prompt],
        ],
        'temperature' => $attempt === 0 ? 0.85 : 0.6,
        // El modelo es de razonamiento: sin margen se gasta los tokens pensando
        // y devuelve finish_reason=length con el contenido vacío.
        'max_tokens' => 2200,
    ];

    $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        // 50 s: por debajo del corte de nginx (60 s) para poder devolver un error claro.
        CURLOPT_TIMEOUT => 50,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $key,
            'Content-Type: application/json',
            'HTTP-Referer: https://atnojs.es',
            'X-Title: Flow Studio',
        ],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
    ]);

    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($response === false) {
        $slow = stripos($curlError, 'timed out') !== false || stripos($curlError, 'timeout') !== false;
        respond([
            'ok' => false,
            'error' => $slow
                ? 'El modelo tardó demasiado (más de 50 s). Vuelve a intentarlo.'
                : 'No se pudo contactar con el proveedor de texto.',
        ], 502);
    }

    $decoded = json_decode((string) $response, true);
    if ($status < 200 || $status >= 300) {
        $message = is_array($decoded) ? (string) ($decoded['error']['message'] ?? '') : '';
        respond(['ok' => false, 'error' => 'El proveedor respondió HTTP ' . $status . ($message !== '' ? ': ' . textCut($message, 160) : '')], 502);
    }

    if (is_array($decoded)) {
        $content = (string) ($decoded['choices'][0]['message']['content'] ?? '');
        $finish = (string) ($decoded['choices'][0]['finish_reason'] ?? '');
    }
}

if (trim($content) === '') {
    respond([
        'ok' => false,
        'error' => 'El modelo no devolvió texto (motivo: ' . ($finish !== '' ? $finish : 'vacío') . '). Reintenta.',
    ], 502);
}

$options = parseOptions($content);
if (count($options) < 1) {
    respond([
        'ok' => false,
        'error' => 'No se pudieron leer las propuestas. Inténtalo otra vez.',
        'preview' => textCut(trim($content), 320),
    ], 502);
}

respond([
    'ok' => true,
    'model' => TEXT_MODEL,
    'mode' => $mode,
    'original' => $prompt,
    'options' => array_slice($options, 0, 4),
]);

