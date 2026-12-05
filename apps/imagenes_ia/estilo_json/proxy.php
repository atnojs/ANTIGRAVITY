<?php
/**
 * ============================================================
 * 🎨 ESTILO JSON — PROXY PHP (Multi-Backend)
 * Flujo:
 *   1) analizarEstilo : imagen de referencia -> JSON de estilo
 *                       (visión/texto: OpenRouter xiaomi/mimo-v2.6-pro; la antigua
 *                        ruta Google directa con gemini-3.8-flash quedó reenrutada)
 *   2) mejorarPrompt  : DeepSeek (texto) afina las instrucciones extra
 *   3) aplicarEstilo  : imagen del sujeto + JSON de estilo -> nueva imagen
 *                       ├─ openai-medium/high/xhigh/max-flare/max-sunburst → gpt-image-2.5-flare/sunburst (edits)
 *                       ├─ openai-image-2-low / openai-image-2 / openai-image-2-high → gpt-image-2 (edits)
 *                       └─ gemini-flash / gemini-pro → OpenRouter sync
 *
 * Claves (cascada, fuente real = SetEnv del .htaccess raíz de Hostinger):
 *   OPENAI_API_KEY / O -> OpenAI Images (gpt-image-2.5)
 *   A                  -> Gemini (visión para analizar el estilo)
 *   R                  -> OpenRouter (Gemini img + visión respaldo + Mejorar Prompt)
 * ============================================================
 */
declare(strict_types=1);
ini_set('display_errors', '0');
error_reporting(E_ALL);
set_time_limit(130);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../../dibujo_lineas_copia/canonical-image-model.php';
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    // ── Endpoint de salud (GET): comprueba que el proxy responde y qué claves hay ──
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $gemOk = false; $orOk = false; $dsOk = false;
        foreach (['A', 'REDIRECT_A'] as $v) {
            $gemOk = $gemOk || !empty(getenv($v)) || !empty($_SERVER[$v] ?? '') || !empty($_ENV[$v] ?? '');
        }
        foreach (['R', 'REDIRECT_R'] as $v) {
            $orOk = $orOk || !empty(getenv($v)) || !empty($_SERVER[$v] ?? '') || !empty($_ENV[$v] ?? '');
        }
        $dsOk = $orOk;
        echo json_encode([
            'success' => true,
            'service' => 'estilo-json-proxy',
            'configured' => [
                'gemini_vision' => $gemOk,
                'openrouter' => $orOk,
                'deepseek' => $dsOk,
            ],
            'actions' => ['analizarEstilo', 'mejorarPrompt', 'aplicarEstilo', 'health', 'models'],
        ]);
        exit;
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Método no permitido', 405);
    }
    if (!function_exists('curl_init')) {
        throw new Exception('cURL no habilitado en el servidor.', 500);
    }

    // ── Claves API (solo env: getenv / REDIRECT_ / $_SERVER / $_ENV — patrón getSecret) ──
    $gemKey  = '';
    $orKey   = '';
    $dsKey   = '';
    // Gemini (visión, para analizar el estilo -> JSON) — clave 'A' del .htaccess raíz
    foreach (['A', 'REDIRECT_A'] as $v) {
        if (!empty($gemKey)) break;
        $gemKey = getenv($v) ?: ($_SERVER[$v] ?? '') ?: ($_ENV[$v] ?? '');
    }
    // OpenRouter (Gemini imagen + visión respaldo + Mejorar Prompt) — clave canónica 'R' del .htaccess raíz
    foreach (['R', 'REDIRECT_R'] as $v) {
        if (!empty($orKey)) break;
        $orKey = getenv($v) ?: ($_SERVER[$v] ?? '') ?: ($_ENV[$v] ?? '');
    }
    // Mejorar Prompt (texto) usa la misma clave canónica 'R' (OpenRouter)
    $dsKey = $orKey;
    // OpenAI (imágenes: gpt-image-2.5 / gpt-image-2) — clave 'OPENAI_API_KEY' u 'O'
    $openaiKey = '';
    foreach (['OPENAI_API_KEY', 'REDIRECT_OPENAI_API_KEY', 'O', 'REDIRECT_O'] as $v) {
        if (!empty($openaiKey)) break;
        $openaiKey = getenv($v) ?: ($_SERVER[$v] ?? '') ?: ($_ENV[$v] ?? '');
    }

    // ── Leer body ──
    $input = file_get_contents('php://input');
    $json = json_decode($input, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($json)) {
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'JSON inválido.']]);
        exit;
    }

    $task = $json['task'] ?? '';

    // ═══════════════════════════════════════════════
    // ACCIONES DE DIAGNÓSTICO (no gastan imagen): health / models
    // Uso: POST {"action":"health"} · POST {"action":"models"}
    // Nunca devuelven claves.
    // ═══════════════════════════════════════════════
    $agAction = strtolower(trim((string) ($json['action'] ?? '')));
    if ($agAction === 'health') {
        http_response_code(200);
        echo json_encode([
            'success'    => true,
            'configured' => ['openai' => $openaiKey !== '', 'openrouter' => $orKey !== ''],
            // Catálogo vigente: lo aporta canonical-image-model.php (lista cerrada).
            'models'     => array_keys(ag_image_catalog()),
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
    if ($agAction === 'models') {
        if ($openaiKey === '') {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => ['message' => 'API Key de OpenAI (OPENAI_API_KEY/O) no configurada en el servidor.']]);
            exit;
        }
        // Consulta real a OpenAI (filtra ids de imagen) con caché de 10 min en la
        // carpeta de la app. La clave nunca sale en la respuesta.
        $agModelsCache = __DIR__ . '/qwen_cache/openai_models.json';
        $agIds = null;
        $agCached = is_file($agModelsCache) ? json_decode((string) @file_get_contents($agModelsCache), true) : null;
        if (is_array($agCached) && (time() - (int) ($agCached['at'] ?? 0)) < 600 && !empty($agCached['ids'])) {
            $agIds = (array) $agCached['ids'];
        } else {
            $agModelsCh = curl_init('https://api.openai.com/v1/models');
            curl_setopt_array($agModelsCh, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $openaiKey],
                CURLOPT_TIMEOUT        => 30,
                CURLOPT_CONNECTTIMEOUT => 15,
            ]);
            $agModelsRaw = curl_exec($agModelsCh);
            $agModelsCode = (int) curl_getinfo($agModelsCh, CURLINFO_HTTP_CODE);
            curl_close($agModelsCh);
            $agModelsData = json_decode((string) $agModelsRaw, true);
            if ($agModelsCode >= 400 || !is_array($agModelsData)) {
                http_response_code(502);
                echo json_encode(['success' => false, 'error' => ['message' => 'No se pudo consultar la lista de modelos (HTTP ' . $agModelsCode . ').']]);
                exit;
            }
            $agIds = [];
            foreach (($agModelsData['data'] ?? []) as $agModel) {
                $agId = (string) ($agModel['id'] ?? '');
                if ($agId !== '' && preg_match('/image/i', $agId) === 1) $agIds[] = $agId;
            }
            sort($agIds);
            if (!is_dir(dirname($agModelsCache))) @mkdir(dirname($agModelsCache), 0755, true);
            @file_put_contents($agModelsCache, json_encode(['at' => time(), 'ids' => $agIds], JSON_UNESCAPED_SLASHES));
        }
        http_response_code(200);
        echo json_encode(['success' => true, 'imageModels' => $agIds], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // Helper genérico de POST JSON
    $callApi = function ($url, $body, $headers, $timeout = 60) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => json_encode($body),
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_SSL_VERIFYPEER => true,
        ]);
        $resp = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($resp === false) {
            throw new Exception('Error conexión cURL: ' . $err, 502);
        }
        $data = json_decode($resp, true);
        return [$status, $data, $resp];
    };

    // ═══════════════════════════════════════════════
    // TAREA 1: ANALIZAR ESTILO (imagen -> JSON)
    // Preferente: OpenRouter xiaomi/mimo-v2.6-pro (json_object) — modelo de texto: xiaomi/mimo-v2.6-pro vía OpenRouter.
    // Respaldo:   Gemini con responseSchema (JSON ESTRICTO garantizado), Google directo.
    // Gemini SOLO LEE la imagen para el JSON; las imágenes se GENERAN con OpenAI/Gemini.
    // ═══════════════════════════════════════════════
    if ($task === 'analizarEstilo') {
        if (empty($gemKey) && empty($orKey)) {
            throw new Exception('Falta la clave de análisis (Gemini "A" o OpenRouter) en el servidor.', 401);
        }

        $imageB64 = (string) ($json['image'] ?? '');
        $mimeType = (string) ($json['mimeType'] ?? 'image/jpeg');
        if ($imageB64 === '') {
            throw new Exception('Falta la imagen de referencia.', 400);
        }
        // Base64 puro (sin prefijo data:) para Gemini inline_data
        $pureB64 = $imageB64;
        if (strpos($pureB64, ',') !== false && strpos($pureB64, 'data:') === 0) {
            $pureB64 = substr($pureB64, strpos($pureB64, ',') + 1);
        }

        // Claves que EXIGIMOS en el JSON de estilo
        $CLAVES = ['estilo_general', 'composicion', 'iluminacion', 'paleta_colores',
            'texturas_materiales', 'fondo_profundidad', 'atmosfera', 'post_procesado', 'prompt_estilo'];

        $instruccion = 'Analiza EXCLUSIVAMENTE el ESTILO visual de esta imagen (nunca el sujeto ni '
            . 'su identidad concreta), para recrear ese mismo estilo aplicándolo a OTRO sujeto distinto. '
            . 'Rellena TODOS los campos en español, salvo prompt_estilo que va en INGLÉS: una frase lista '
            . 'para un generador de imágenes que capture estilo, iluminación, composición y paleta SIN '
            . 'describir el sujeto concreto (para que sirva con cualquier sujeto nuevo).';

        $estilo = null;
        $cost = 0.0;

        // ---- Vía preferente: OpenRouter xiaomi/mimo-v2.6-pro (json_object) (§6) ----
        // modelo de texto: xiaomi/mimo-v2.6-pro vía OpenRouter
        if ($estilo === null && !empty($orKey)) {
            $dataUrl = 'data:' . $mimeType . ';base64,' . $pureB64;
            $sysText = 'Eres un analista visual experto. ' . $instruccion
                . ' Devuelve ÚNICAMENTE un objeto JSON con EXACTAMENTE estas claves: '
                . implode(', ', $CLAVES) . '.';
            [$status, $data] = $callApi(
                'https://openrouter.ai/api/v1/chat/completions',
                [
                    'model' => 'xiaomi/mimo-v2.6-pro',
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        ['role' => 'system', 'content' => $sysText],
                        ['role' => 'user', 'content' => [
                            ['type' => 'text', 'text' => 'Analiza el ESTILO visual y devuelve el JSON.'],
                            ['type' => 'image_url', 'image_url' => ['url' => $dataUrl]],
                        ]],
                    ],
                    'max_tokens' => 700,
                    'temperature' => 0.4,
                ],
                [
                    'Content-Type: application/json',
                    'Authorization: Bearer ' . $orKey,
                    'HTTP-Referer: ' . ($_SERVER['HTTP_HOST'] ?? 'localhost'),
                    'X-Title: Estilo JSON',
                ],
                90
            );
            if ($status < 200 || $status >= 300) {
                $msg = $data['error']['message'] ?? ('HTTP ' . $status);
                if (is_array($msg)) $msg = json_encode($msg);
                // Si falla y hay respaldo Gemini, seguimos con él; si no, error real
                if (empty($gemKey)) {
                    throw new Exception('OpenRouter: ' . $msg, $status);
                }
            }
            $text = (string) ($data['choices'][0]['message']['content'] ?? '');
            $clean = trim($text);
            $clean = preg_replace('/^```(?:json)?\s*/i', '', $clean);
            $clean = preg_replace('/\s*```$/', '', $clean);
            $parsed = json_decode($clean, true);
            if (!is_array($parsed) && preg_match('/\{.*\}/s', $clean, $m)) {
                $parsed = json_decode($m[0], true);
            }
            if (is_array($parsed)) $estilo = $parsed;
            $cost = (float) ($data['usage']['cost'] ?? 0);
        }

        // ---- Respaldo: texto/visión vía OpenRouter xiaomi/mimo-v2.6-pro ----
        // La antigua ruta Google directa (generativelanguage, clave A, modelo de
        // texto gemini-3.8-flash) queda reenrutada a OpenRouter: MiMo solo existe
        // en OpenRouter. La respuesta se devuelve en FORMA GEMINI para no romper
        // el contrato con el consumidor.
        if ($estilo === null && !empty($orKey)) {
            $sysText = 'Eres un analista visual experto. ' . $instruccion
                . ' Devuelve ÚNICAMENTE un objeto JSON con EXACTAMENTE estas claves: '
                . implode(', ', $CLAVES) . '.';
            [$status, $orResp] = $callApi(
                'https://openrouter.ai/api/v1/chat/completions',
                [
                    'model' => 'xiaomi/mimo-v2.6-pro',
                    'response_format' => ['type' => 'json_object'],
                    'messages' => [
                        ['role' => 'system', 'content' => $sysText],
                        ['role' => 'user', 'content' => [
                            ['type' => 'text', 'text' => 'Analiza el ESTILO visual y devuelve el JSON.'],
                            ['type' => 'image_url', 'image_url' => ['url' => 'data:' . $mimeType . ';base64,' . $pureB64]],
                        ]],
                    ],
                    'max_tokens' => 700,
                    'temperature' => 0.4,
                ],
                [
                    'Content-Type: application/json',
                    'Authorization: Bearer ' . $orKey,
                    'HTTP-Referer: ' . ($_SERVER['HTTP_HOST'] ?? 'localhost'),
                    'X-Title: Estilo JSON',
                ],
                90
            );
            // FORMA GEMINI (contrato intacto): mismo consumo que la ruta anterior.
            $data = [
                'model' => 'xiaomi/mimo-v2.6-pro',
                'candidates' => [[
                    'content' => ['role' => 'model', 'parts' => [[
                        'text' => (string) ($orResp['choices'][0]['message']['content'] ?? ''),
                    ]]],
                    'finishReason' => 'STOP',
                ]],
            ];
            $lastMsg = '';
            $lastStatus = 502;
            if ($status >= 200 && $status < 300) {
                $text = (string) ($data['candidates'][0]['content']['parts'][0]['text'] ?? '');
                if ($text !== '') {
                    $clean = trim($text);
                    $clean = preg_replace('/^```(?:json)?\s*/i', '', $clean);
                    $clean = preg_replace('/\s*```$/', '', $clean);
                    $parsed = json_decode($clean, true);
                    if (!is_array($parsed) && preg_match('/\{.*\}/s', $clean, $m)) {
                        $parsed = json_decode($m[0], true);
                    }
                    if (is_array($parsed)) { $estilo = $parsed; }
                }
            }
            // Si el respaldo MiMo también falló, informamos con el error real
            if ($estilo === null) {
                $lastStatus = $status ?: 502;
                $lastMsg = $orResp['error']['message'] ?? ('HTTP ' . $status);
                if (is_array($lastMsg)) $lastMsg = json_encode($lastMsg);
                throw new Exception('MiMo (análisis de estilo): ' . $lastMsg, $lastStatus);
            }
        }

        if (!is_array($estilo)) {
            throw new Exception('No se pudo interpretar el JSON de estilo devuelto.', 502);
        }

        echo json_encode(['success' => true, 'estilo' => $estilo, 'coste' => $cost]);
        exit;
    }

    // ═══════════════════════════════════════════════
    // TAREA 2: MEJORAR PROMPT (DeepSeek · texto · deepseek-chat)
    // modelo de texto: xiaomi/mimo-v2.6-pro vía OpenRouter
    // ═══════════════════════════════════════════════
    if ($task === 'mejorarPrompt') {
        if (empty($orKey)) {
            throw new Exception('API Key de OpenRouter (R) no configurada (para Mejorar Prompt).', 401);
        }

        $prompt = (string) ($json['prompt'] ?? '');
        $estilo = $json['estilo'] ?? null;
        $estiloTxt = is_array($estilo) ? json_encode($estilo, JSON_UNESCAPED_UNICODE) : '';

        $sysText = "Eres un experto en prompts para IA de imágenes. "
            . "El usuario aplicará un ESTILO ya analizado (te lo paso como JSON) al sujeto "
            . "de una imagen que él sube. A partir de su idea y de ese estilo, redacta 4 "
            . "variantes de instrucción en español, concisas (máx. 2 líneas cada una), que "
            . "indiquen cómo aplicar el estilo al sujeto CONSERVANDO su identidad (rostro, "
            . "ropa, rasgos) y cambiando solo iluminación, paleta, composición y atmósfera. "
            . "Devuelve SOLO las 4 variantes separadas por '|||', sin numeración ni texto extra.";

        $userIdea = ($prompt !== '' ? $prompt : 'Aplica el estilo de referencia a mi sujeto de forma realista.')
            . ($estiloTxt !== '' ? ("\n\nEstilo (JSON): " . $estiloTxt) : '');

        [$status, $data] = $callApi(
            'https://openrouter.ai/api/v1/chat/completions',
            [
                'model' => 'xiaomi/mimo-v2.6-pro',
                'messages' => [
                    ['role' => 'system', 'content' => $sysText],
                    ['role' => 'user', 'content' => $userIdea],
                ],
                'temperature' => 0.8,
            ],
            [
                'Content-Type: application/json',
                'Authorization: Bearer ' . $orKey,
            ],
            60
        );

        if ($status < 200 || $status >= 300) {
            $msg = $data['error']['message'] ?? ('HTTP ' . $status);
            if (is_array($msg)) $msg = json_encode($msg);
            throw new Exception('OpenRouter: ' . $msg, $status);
        }

        $text = (string) ($data['choices'][0]['message']['content'] ?? '');
        if ($text === '') {
            throw new Exception('El modelo de texto no devolvió respuesta.', 502);
        }

        $options = array_values(array_filter(array_map('trim', explode('|||', $text))));
        echo json_encode(['options' => array_slice($options, 0, 4)]);
        exit;
    }

    // ═══════════════════════════════════════════════
    // TAREA 3: APLICAR ESTILO (OpenAI GPT Image o Gemini vía OpenRouter)
    // ═══════════════════════════════════════════════
    if ($task === 'aplicarEstilo') {
        // ── Catálogo canónico compartido (canonical-image-model.php): una sola fuente. ──
        $reqModel = strtolower((string)($json['model'] ?? $json['calidad'] ?? 'openai-medium'));
        $modelCatalog = [];
        foreach (ag_image_catalog() as $agCatalogId => $agCatalogEntry) {
            $modelCatalog[$agCatalogId] = [
                'backend' => $agCatalogEntry['provider'],
                'model'   => $agCatalogEntry['model'],
                'quality' => $agCatalogEntry['quality'] ?? 'medium',
            ];
        }
        if (!isset($modelCatalog[$reqModel])) {
            throw new Exception('Modelo no soportado.', 400);
        }
        $selectedModel = $modelCatalog[$reqModel];
        $isOpenAI = ($selectedModel['backend'] === 'openai');
        $isGemini = ($selectedModel['backend'] === 'gemini');
        $isQwen   = ($selectedModel['backend'] === 'qwen');

        if ($isOpenAI && empty($openaiKey)) {
            throw new Exception('API Key de OpenAI (OPENAI_API_KEY/O) no configurada.', 401);
        }
        if ($isGemini && empty($orKey)) {
            throw new Exception('API Key de OpenRouter (Gemini) no configurada.', 401);
        }
        if ($isQwen && empty($orKey)) {
            throw new Exception('API Key de OpenRouter (Qwen) no configurada.', 401);
        }

        // Imagen del NUEVO sujeto (base64 con o sin prefijo data:)
        $subject = (string) ($json['subject'] ?? '');
        if ($subject === '') {
            throw new Exception('Falta la imagen del sujeto.', 400);
        }
        if (strpos($subject, ',') !== false && strpos($subject, 'data:') === 0) {
            $subject = substr($subject, strpos($subject, ',') + 1);
        }
        $decoded = base64_decode($subject, true);
        if ($decoded === false || strlen($decoded) > 2500000) {
            throw new Exception('Imagen del sujeto demasiado grande (máximo 2.5MB).', 400);
        }

        // Estilo (JSON) + instrucciones extra del usuario
        $estilo = $json['estilo'] ?? null;
        $extra  = trim((string) ($json['prompt'] ?? ''));

        // Construir el prompt de estilo a partir del JSON
        $estiloPrompt = '';
        if (is_array($estilo)) {
            if (!empty($estilo['prompt_estilo'])) {
                $estiloPrompt = (string) $estilo['prompt_estilo'];
            } else {
                $campos = ['estilo_general', 'iluminacion', 'paleta_colores', 'composicion', 'texturas_materiales', 'fondo_profundidad', 'atmosfera', 'post_procesado'];
                $trozos = [];
                foreach ($campos as $c) {
                    if (!empty($estilo[$c])) $trozos[] = (string) $estilo[$c];
                }
                $estiloPrompt = implode(', ', $trozos);
            }
        }
        if ($estiloPrompt === '' && $extra === '') {
            throw new Exception('Falta el estilo (JSON) o instrucciones para aplicar.', 400);
        }

        // Prompt final: conservar sujeto de la imagen, aplicar SOLO el estilo
        $fullPrompt = "Keep the exact subject of the provided image (same person/object, "
            . "same identity, face, clothing and key features). Re-render it in this VISUAL STYLE: "
            . $estiloPrompt . ". Apply only the lighting, color palette, composition, textures and "
            . "atmosphere of that style; do NOT change who or what the subject is.";
        if ($extra !== '') {
            $fullPrompt .= ' ' . $extra;
        }

        // ── Dimensiones: aspect ratio + lado objetivo, tope duro 4MP ──
        $aspectRatio = (string) ($json['aspectRatio'] ?? '1:1');
        $target = (int) ($json['targetPx'] ?? 1024);
        if ($target < 256)  $target = 256;
        if ($target > 2048) $target = 2048;
        $MAX_PX = 4194304;
        $parts = explode(':', $aspectRatio);
        $aw = (float) ($parts[0] ?? 1);
        $ah = (float) ($parts[1] ?? 1);
        if ($aw <= 0 || $ah <= 0) { $aw = 1.0; $ah = 1.0; }
        if ($aw >= $ah) { $w = $target; $h = $target * $ah / $aw; }
        else            { $h = $target; $w = $target * $aw / $ah; }
        if ($w * $h > $MAX_PX) {
            $scale = sqrt($MAX_PX / ($w * $h));
            $w *= $scale; $h *= $scale;
        }
        $w = max(256, (int) (round($w / 32) * 32));
        $h = max(256, (int) (round($h / 32) * 32));
        while ($w * $h > $MAX_PX) {
            if ($w >= $h) $w -= 32; else $h -= 32;
        }

        // ═══ MAI / FLUX: contrato canónico, respuesta `imageUrl` para el frontend ═══
        if (($selectedModel['backend'] ?? '') === 'openrouter_image') {
            try {
                $agResult = ag_image_generate([
                    'model'       => $reqModel,
                    'prompt'      => $fullPrompt,
                    'image'       => 'data:image/jpeg;base64,' . base64_encode($decoded),
                    'aspectRatio' => $aspectRatio,
                    'resolution'  => $target,
                ], __DIR__);
                $agB64 = (string)($agResult['image'] ?? '');
                $agUrl = (string)($agResult['dataUrl'] ?? '');
                if ($agUrl === '' && $agB64 !== '') {
                    $agUrl = 'data:' . (string)($agResult['mimeType'] ?? 'image/png') . ';base64,' . $agB64;
                }
                if ($agUrl === '') throw new RuntimeException('El modelo no devolvió imagen.', 502);
                header('Content-Type: application/json');
                echo json_encode([
                    'success'  => true,
                    'imageUrl' => $agUrl,
                    'model'    => $reqModel,
                    'provider' => 'openrouter',
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            } catch (Throwable $e) {
                http_response_code($e->getCode() >= 400 && $e->getCode() < 600 ? $e->getCode() : 502);
                echo json_encode(['error' => ['message' => $e->getMessage()]]);
            }
            exit;
        }

        // ═══ RAMA OPENAI (GPT Image 2.5: /v1/images/edits con el sujeto como referencia) ═══
        if ($isOpenAI) {
            $tmpPath = tempnam(sys_get_temp_dir(), 'openai_img_');
            if ($tmpPath === false || file_put_contents($tmpPath, $decoded) === false) {
                if ($tmpPath !== false) @unlink($tmpPath);
                throw new Exception('No se pudo preparar la imagen para OpenAI.', 500);
            }

            // Tamaño WxH: múltiplos de 16 y presupuesto mínimo de 1.048.576 px.
            $oaiW = $w; $oaiH = $h;
            if ($oaiW * $oaiH < 1048576) {
                $scale = sqrt(1048576 / ($oaiW * $oaiH));
                $oaiW = max(16, (int)(round($oaiW * $scale / 16) * 16));
                $oaiH = max(16, (int)(round($oaiH * $scale / 16) * 16));
            }

            $fields = [
                'model'   => $selectedModel['model'],
                'prompt'  => $fullPrompt,
                'quality' => $selectedModel['quality'],
                'size'    => $oaiW . 'x' . $oaiH,
                'image[]' => new CURLFile($tmpPath, 'image/jpeg', 'sujeto.jpg'),
            ];
            $ch = curl_init('https://api.openai.com/v1/images/edits');
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $fields,
                CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $openaiKey],
                CURLOPT_TIMEOUT => 180,
                CURLOPT_CONNECTTIMEOUT => 20,
                CURLOPT_SSL_VERIFYPEER => true,
            ]);
            $resp = curl_exec($ch);
            $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err = curl_error($ch);
            curl_close($ch);
            @unlink($tmpPath);

            if ($resp === false) {
                throw new Exception('Error de conexión con OpenAI: ' . $err, 502);
            }
            $jr = json_decode((string)$resp, true);
            if ($code >= 400 || !is_array($jr)) {
                $message = is_array($jr) ? (string)($jr['error']['message'] ?? ('HTTP ' . $code)) : ('HTTP ' . $code);
                throw new Exception('OpenAI: ' . $message, $code >= 400 ? $code : 502);
            }

            $imageData = (string)($jr['data'][0]['b64_json'] ?? '');
            $mimeOut = 'image/png';
            if ($imageData === '' && !empty($jr['data'][0]['url'])) {
                $ch = curl_init((string)$jr['data'][0]['url']);
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_TIMEOUT => 60,
                    CURLOPT_SSL_VERIFYPEER => true,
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
                throw new Exception('OpenAI no devolvió ninguna imagen.', 502);
            }

            echo json_encode([
                'success'  => true,
                'imageUrl' => 'data:' . $mimeOut . ';base64,' . $imageData,
                'coste'    => 0,
                'modelo'   => $reqModel,
                'width'    => $oaiW,
                'height'   => $oaiH,
            ]);
            exit;
        }

        // ═══ RAMA GEMINI (OpenRouter sync: chat completions con imagen) ═══
        if ($isGemini) {
            // El identificador real lo aporta el catálogo canónico (gemini-2 incluido).
            $geminiModel = (string) ($selectedModel['model'] ?? 'google/gemini-3.1-flash-image');

            $dataUrl = 'data:image/jpeg;base64,' . $subject;
            $userContent = [
                ['type' => 'text', 'text' => $fullPrompt],
                ['type' => 'image_url', 'image_url' => ['url' => $dataUrl]],
            ];

            [$status, $data] = $callApi(
                'https://openrouter.ai/api/v1/chat/completions',
                [
                    'model' => $geminiModel,
                    'messages' => [
                        ['role' => 'user', 'content' => $userContent],
                    ],
                    'max_tokens' => 4096,
                ],
                [
                    'Content-Type: application/json',
                    'Authorization: Bearer ' . $orKey,
                    'HTTP-Referer: ' . ($_SERVER['HTTP_HOST'] ?? 'localhost'),
                    'X-Title: Estilo JSON',
                ],
                120
            );

            if ($status < 200 || $status >= 300) {
                $msg = $data['error']['message'] ?? ('HTTP ' . $status);
                if (is_array($msg)) $msg = json_encode($msg);
                throw new Exception('OpenRouter Gemini: ' . $msg, $status);
            }

            // Extraer data URL de la respuesta (Gemini devuelve base64 en el contenido del mensaje)
            $content = $data['choices'][0]['message']['content'] ?? '';
            $imageDataUrl = '';
            // Las respuestas de Gemini pueden venir como texto markdown con data URL inline
            if (preg_match('/data:image\/[^;]+;base64,[A-Za-z0-9+\/=]+/', $content, $m)) {
                $imageDataUrl = $m[0];
            } elseif (strpos($content, 'data:image/') === 0) {
                $imageDataUrl = $content;
            }

            if ($imageDataUrl === '') {
                throw new Exception('Gemini no devolvió una imagen válida.', 502);
            }

            $cost = (float) ($data['usage']['cost'] ?? 0);

            echo json_encode([
                'success'  => true,
                'imageUrl' => $imageDataUrl,
                'coste'    => $cost,
                'modelo'   => $reqModel,
                'width'    => $w,
                'height'   => $h,
            ]);
            exit;
        }

        // ═══ RAMA QWEN (OpenRouter Image API, sincrono) ═══
        if ($isQwen) {
            // Qwen solo admite un set fijo de proporciones: se elige la mas
            // cercana a la imagen fuente (nunca se finge una proporcion inexistente).
            $qwenAllowed = [
                '1:1' => 1.0, '1:2' => 1 / 2, '1:4' => 1 / 4, '2:1' => 2.0,
                '2:3' => 2 / 3, '3:2' => 3 / 2, '3:4' => 3 / 4, '4:1' => 4.0,
                '4:3' => 4 / 3, '4:5' => 4 / 5, '5:4' => 5 / 4,
                '9:16' => 9 / 16, '16:9' => 16 / 9,
            ];
            $srcInfo = @getimagesizefromstring((string)$decoded);
            $targetRatio = (is_array($srcInfo) && $srcInfo[0] > 0 && $srcInfo[1] > 0)
                ? $srcInfo[0] / $srcInfo[1]
                : ($ah > 0 ? $aw / $ah : 1.0);
            $qwenRatio = '1:1'; $qwenDistance = PHP_FLOAT_MAX;
            foreach ($qwenAllowed as $label => $value) {
                $current = abs($targetRatio - $value);
                if ($current < $qwenDistance) { $qwenDistance = $current; $qwenRatio = $label; }
            }

            $payload = [
                'model'         => $selectedModel['model'],
                'prompt'        => $fullPrompt,
                'resolution'    => '1K',
                'aspect_ratio'  => $qwenRatio,
                'n'             => 1,
                'output_format' => 'png',
            ];
            $payload['input_references'] = [[
                'type' => 'image_url',
                'image_url' => ['url' => 'data:image/jpeg;base64,' . $subject],
            ]];

            // Qwen Image 3 Pro tarda ~100s/imagen y nginx corta la conexion a
            // los ~55s: se mantiene viva con pings (curl_multi + espacios +
            // flush) y el resultado se cachea en qwen_cache/ (carpeta de la
            // app: sys_get_temp_dir() NO persiste entre peticiones en Hostinger).
            $cacheKey = hash('sha256', $selectedModel['model'] . '|' . $fullPrompt . '|' . $subject . '|' . $qwenRatio);
            $cacheDir = __DIR__ . DIRECTORY_SEPARATOR . 'qwen_cache';
            if (!is_dir($cacheDir)) @mkdir($cacheDir, 0755, true);
            $cacheFile = $cacheDir . DIRECTORY_SEPARATOR . 'qwen_' . $cacheKey . '.json';
            $lockFile = $cacheFile . '.lock';

            if (is_file($cacheFile)) {
                $cached = json_decode((string)@file_get_contents($cacheFile), true);
                if (is_array($cached) && !empty($cached['b64'])) {
                    $info = @getimagesizefromstring((string)base64_decode($cached['b64']));
                    echo json_encode([
                        'success'  => true,
                        'imageUrl' => 'data:image/png;base64,' . $cached['b64'],
                        'coste'    => 0,
                        'modelo'   => $reqModel,
                        'width'    => (int)($info[0] ?? $w),
                        'height'   => (int)($info[1] ?? $h),
                    ]);
                    exit;
                }
            }
            if (is_file($lockFile) && (time() - (int)@filemtime($lockFile)) < 300) {
                http_response_code(202);
                echo json_encode(['status' => 'processing']);
                exit;
            }

            ignore_user_abort(true);
            set_time_limit(180);
            @file_put_contents($lockFile, (string)time());
            register_shutdown_function(static function () use ($lockFile, $cacheFile) {
                // Si la generacion termino sin guardar caché, libera el candado.
                if (is_file($lockFile) && !is_file($cacheFile)) @unlink($lockFile);
            });

            while (ob_get_level() > 0) { @ob_end_flush(); }
            @ob_implicit_flush(true);

            $ch = curl_init('https://openrouter.ai/api/v1/images');
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST           => true,
                CURLOPT_POSTFIELDS     => json_encode($payload),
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
                $mStatus = curl_multi_exec($mh, $active);
                if ($active) {
                    curl_multi_select($mh, 3.0);
                    echo str_repeat(' ', 64) . "\n";
                    @flush();
                }
            } while ($active && $mStatus === CURLM_OK);
            $resp = (string)curl_multi_getcontent($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err  = curl_error($ch);
            curl_multi_remove_handle($mh, $ch);
            curl_multi_close($mh);
            curl_close($ch);

            if ($err) {
                throw new Exception('Error conexión OpenRouter: ' . $err, 502);
            }
            $qwenResp = json_decode($resp, true);
            if ($code >= 400) {
                $em = is_array($qwenResp) ? ($qwenResp['error']['message'] ?? $qwenResp['error'] ?? ('HTTP ' . $code)) : ('HTTP ' . $code);
                if (is_array($em)) $em = json_encode($em);
                throw new Exception('OpenRouter Qwen: ' . $em, $code);
            }
            $imageData = is_array($qwenResp) ? (string)($qwenResp['data'][0]['b64_json'] ?? '') : '';
            if ($imageData === '') {
                throw new Exception('Qwen no devolvió ninguna imagen.', 502);
            }

            // Guarda el resultado: los reintentos del frontend lo recogen aunque
            // nginx haya cortado la respuesta original por timeout.
            @file_put_contents($cacheFile, json_encode(['b64' => $imageData]));
            @unlink($lockFile);

            $info = @getimagesizefromstring((string)base64_decode($imageData));
            echo json_encode([
                'success'  => true,
                'imageUrl' => 'data:image/png;base64,' . $imageData,
                'coste'    => 0,
                'modelo'   => $reqModel,
                'width'    => (int)($info[0] ?? $w),
                'height'   => (int)($info[1] ?? $h),
            ]);
            exit;
        }

        throw new Exception('Modelo no reconocido: ' . $reqModel, 400);
    }

    throw new Exception('Tarea no reconocida: ' . $task, 400);

} catch (Throwable $e) {
    $code = (int) $e->getCode();
    http_response_code($code >= 400 ? $code : 500);
    echo json_encode(['error' => ['message' => $e->getMessage()]]);
}
