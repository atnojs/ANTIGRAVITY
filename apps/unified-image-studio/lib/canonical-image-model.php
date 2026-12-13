<?php
declare(strict_types=1);

/* Contrato único de generación de imágenes para todas las aplicaciones.
   Modelos vigentes (2026-12-05):
   - OpenAI: openai-image-2-low (gpt-image-2/low), openai-image-2-6-sunburst
     (gpt-image-2.6-sunburst/max) y openai-image-2-6-flare (gpt-image-2.6-flare/max).
   - Microsoft vía OpenRouter: mai-flash (microsoft/mai-image-2.7-flash) y
     mai-pro (microsoft/mai-image-2.7), resolución fija 1K.
   - FLUX vía OpenRouter: flux-fast (black-forest-labs/flux-3-1-image/low) y
     flux-quality (misma familia/high), resolución 1K/2K/4K.
   - Aliases de historial (openai-image-2, openai-medium, gemini-*, qwen-pro...)
     se resuelven a los modelos nuevos, pero no se muestran en el selector.
   - Los flow-nano-banana-* NO pasan por este contrato: usan la cola del PC.
   - Los OpenAI editan por /v1/images/edits (multipart) y sin response_format. */
function ag_image_catalog(): array
{
    return [
        // 7 modelos de esta app: Image 2 low + los 6 del tramo puro.
        // El orden del array no es el del selector; el selector vive en app.js.
        'openai-image-2-low'        => ['provider'=>'openai', 'model'=>'gpt-image-2', 'quality'=>'low'],
        'mai-flash'                 => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7-flash', 'quality'=>'', 'resolution'=>false],
        'flux-fast'                 => ['provider'=>'openrouter_image', 'model'=>'black-forest-labs/flux-3-1-image', 'quality'=>'low', 'resolution'=>true],
        'mai-pro'                   => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7', 'quality'=>'', 'resolution'=>false],
        'flux-quality'              => ['provider'=>'openrouter_image', 'model'=>'black-forest-labs/flux-3-1-image', 'quality'=>'high', 'resolution'=>true],
        'openai-image-2-6-sunburst' => ['provider'=>'openai', 'model'=>'gpt-image-2.6-sunburst', 'quality'=>'max'],
        'openai-image-2-6-flare'    => ['provider'=>'openai', 'model'=>'gpt-image-2.6-flare', 'quality'=>'max'],

        // Alias de compatibilidad: el historial antiguo puede pedir estos IDs.
        // No se muestran en el selector, pero el proxy los sigue resolviendo.
        'openai-medium'             => ['provider'=>'openai', 'model'=>'gpt-image-2.6-flare', 'quality'=>'medium'],
        'openai-high'               => ['provider'=>'openai', 'model'=>'gpt-image-2.6-flare', 'quality'=>'high'],
        'openai-xhigh'              => ['provider'=>'openai', 'model'=>'gpt-image-2.6-sunburst', 'quality'=>'xhigh'],
        'openai-max-flare'          => ['provider'=>'openai', 'model'=>'gpt-image-2.6-flare', 'quality'=>'max'],
        'openai-max-sunburst'       => ['provider'=>'openai', 'model'=>'gpt-image-2.6-sunburst', 'quality'=>'max'],
        'openai-image-2'            => ['provider'=>'openai', 'model'=>'gpt-image-2', 'quality'=>'medium'],
        'openai-image-2-high'       => ['provider'=>'openai', 'model'=>'gpt-image-2', 'quality'=>'high'],
        'gemini-2'                  => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7-flash', 'quality'=>'', 'resolution'=>false],
        'gemini-flash'              => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7-flash', 'quality'=>'', 'resolution'=>false],
        'gemini-pro'                => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7', 'quality'=>'', 'resolution'=>false],
        'qwen-pro'                 => ['provider'=>'openrouter_image', 'model'=>'microsoft/mai-image-2.7', 'quality'=>'', 'resolution'=>false],
    ];
}

function ag_image_selected(string $requested): array
{
    $requested = strtolower(trim($requested));
    if ($requested === '') $requested = 'openai-image-2-low';
    $catalog = ag_image_catalog();
    if (!isset($catalog[$requested])) throw new InvalidArgumentException('Modelo no soportado.', 400);
    return ['id'=>$requested] + $catalog[$requested];
}

function ag_image_key(string $configDir, string ...$names): string
{
    // Fuente ÚNICA de claves: el entorno, con las claves protegidas en el .htaccess
    // raíz de Hostinger (SetEnv). No se leen ficheros de configuración locales ni
    // constantes de clave: un fichero con claves antiguas provocaba 401 al rotarlas.
    // El parámetro $configDir se conserva solo por compatibilidad de firma con las
    // apps que llaman a ag_image_generate($request, $configDir).
    foreach ($names as $name) {
        foreach ([getenv($name), getenv('REDIRECT_'.$name), $_SERVER[$name] ?? '', $_SERVER['REDIRECT_'.$name] ?? '', $_ENV[$name] ?? '', $_ENV['REDIRECT_'.$name] ?? ''] as $value) {
            if (is_string($value) && trim($value) !== '') return trim($value);
        }
    }
    return '';
}

function ag_image_json(string $url, array $headers, array $payload): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>json_encode($payload, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_INVALID_UTF8_SUBSTITUTE), CURLOPT_HTTPHEADER=>$headers, CURLOPT_CONNECTTIMEOUT=>20, CURLOPT_TIMEOUT=>180]);
    $raw = curl_exec($ch); $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $error = curl_error($ch); curl_close($ch);
    if ($raw === false) throw new RuntimeException('Error conectando con el proveedor: '.$error, 502);
    $data = json_decode((string)$raw, true);
    if (!is_array($data)) throw new RuntimeException('Respuesta no válida del proveedor.', 502);
    if ($status < 200 || $status >= 300 || isset($data['error'])) {
        $message = $data['error']['message'] ?? $data['error'] ?? ('HTTP '.$status);
        if (is_array($message)) $message = json_encode($message, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
        throw new RuntimeException((string)$message, $status >= 400 ? $status : 502);
    }
    return $data;
}

function ag_image_input(string $value): array
{
    $value = trim($value); $mime = 'image/jpeg';
    if (preg_match('#^data:(image/[a-z0-9.+-]+);base64,#i', $value, $m) === 1) { $mime = strtolower($m[1]); $value = substr($value, strpos($value, ',') + 1); }
    $binary = base64_decode($value, true);
    if ($binary === false || $binary === '') throw new InvalidArgumentException('Imagen de referencia no válida.', 400);
    if (strlen($binary) > 20 * 1024 * 1024) throw new LengthException('La imagen supera 20 MB.', 413);
    return [$binary, $mime];
}

function ag_image_result(string $b64, string $mime, array $selected, string $provider): array
{
    $binary = base64_decode($b64, true);
    $info = $binary === false ? false : @getimagesizefromstring($binary);
    $width = (int)($info[0] ?? 0);
    $height = (int)($info[1] ?? 0);
    $url = 'data:' . $mime . ';base64,' . $b64;
    return [
        'success'=>true, 'type'=>'image', 'provider'=>$provider, 'model'=>$selected['id'],
        'mimeType'=>$mime, 'image'=>$b64, 'dataUrl'=>$url, 'imageUrl'=>$url,
        'width'=>$width, 'height'=>$height,
        'aspectRatio'=>$width > 0 && $height > 0 ? $width . ':' . $height : null,
    ];
}

function ag_image_multipart(array $fields, array $files): array
{
    // Algunos PHP no exponen curl_mime_* : este constructor arma el
    // multipart a mano para poder repetir el campo "image[]" tal y como lo
    // envían los SDK oficiales cuando la edición lleva varias referencias.
    $boundary = '----agimage' . bin2hex(random_bytes(16));
    $crlf = "\r\n";
    $body = '';
    foreach ($fields as $name => $value) {
        if (!is_string($value) && !is_int($value) && !is_float($value)) continue;
        $body .= '--' . $boundary . $crlf
            . 'Content-Disposition: form-data; name="' . $name . '"' . $crlf . $crlf
            . (string)$value . $crlf;
    }
    foreach ($files as $file) {
        $body .= '--' . $boundary . $crlf
            . 'Content-Disposition: form-data; name="image[]"; filename="' . $file['filename'] . '"' . $crlf
            . 'Content-Type: ' . $file['mime'] . $crlf . $crlf
            . $file['binary'] . $crlf;
    }
    $body .= '--' . $boundary . '--' . $crlf;
    return [$body, 'multipart/form-data; boundary=' . $boundary];
}

function ag_image_aspect(string $ratio): string
{
    return in_array($ratio, ['1:1','2:3','3:2','3:4','4:3','4:5','5:4','9:16','16:9','21:9'], true) ? $ratio : '1:1';
}

function ag_image_size(array $request): string
{
    $resolution = (int)($request['resolution'] ?? $request['targetPx'] ?? 1024);
    $resolution = in_array($resolution, [512,1024,2048,4096], true) ? $resolution : 1024;
    $parts = explode(':', ag_image_aspect((string)($request['aspectRatio'] ?? '1:1')));
    $rw = max(1, (int)$parts[0]); $rh = max(1, (int)$parts[1]);
    $width = $rw >= $rh ? $resolution : (int)round($resolution * $rw / $rh);
    $height = $rw >= $rh ? (int)round($resolution * $rh / $rw) : $resolution;
    // Presupuesto mínimo de la API Images de OpenAI: 1.048.576 px (1024x1024).
    // Tamaños menores se rechazan ("below the current minimum pixel budget").
    $pixels = min(4194304, max(1048576, $width * $height)); $ratio = max(1/3, min(3, $width / max(1, $height)));
    $width = max(16, (int)(ceil(sqrt($pixels * $ratio) / 16) * 16)); $height = max(16, (int)(ceil(sqrt($pixels / $ratio) / 16) * 16));
    return $width . 'x' . $height;
}

function ag_image_generate(array $request, string $configDir = ''): array
{
    $selected = ag_image_selected((string)($request['model'] ?? ''));
    $prompt = trim((string)($request['prompt'] ?? ''));
    if ($prompt === '' && isset($request['contents'][0]['parts'])) foreach ($request['contents'][0]['parts'] as $part) if (!empty($part['text'])) { $prompt = trim((string)$part['text']); break; }
    if ($prompt === '') throw new InvalidArgumentException('Falta el prompt.', 400);
    if (strlen($prompt) > 12000) throw new LengthException('El prompt es demasiado largo.', 413);
    $images = [];
    foreach (['image','imagen','imageData','subject','referenceImage'] as $key) if (isset($request[$key]) && is_string($request[$key]) && trim($request[$key]) !== '') $images[] = $request[$key];
    if (isset($request['images']) && is_array($request['images'])) foreach ($request['images'] as $image) {
        if (is_string($image) && trim($image) !== '') $images[] = $image;
        elseif (is_array($image) && !empty($image['data'])) $images[] = 'data:' . ($image['mimeType'] ?? 'image/jpeg') . ';base64,' . $image['data'];
    }
    if (isset($request['contents'][0]['parts']) && is_array($request['contents'][0]['parts'])) foreach ($request['contents'][0]['parts'] as $part) if (!empty($part['inlineData']['data'])) $images[] = 'data:' . ($part['inlineData']['mimeType'] ?? 'image/jpeg') . ';base64,' . $part['inlineData']['data'];
    $images = array_slice($images, 0, 8);

    if ($selected['provider'] === 'openai') {
        $key = ag_image_key($configDir, 'OPENAI_API_KEY', 'O');
        if ($key === '') throw new RuntimeException('La clave de OpenAI no está configurada.', 500);
        $fields = ['model'=>$selected['model'], 'prompt'=>$prompt, 'quality'=>$selected['quality'], 'size'=>ag_image_size($request)];
        $endpoint = 'https://api.openai.com/v1/images/generations'; $tmp = null;
        $maskFiles = [];
        $headers = ['Authorization: Bearer '.$key, 'Content-Type: application/json'];
        $postFields = json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($images !== []) {
            // TODAS las referencias (hasta 8, el tope de este contrato) viajan al
            // endpoint de edición: enviar solo la primera descartaba la prenda, el
            // estilo u objeto que la app adjunta como segunda imagen.
            $references = [];
            foreach ($images as $position => $image) {
                [$binary, $mime] = ag_image_input($image);
                $ext = str_contains($mime, 'png') ? 'png' : (str_contains($mime, 'webp') ? 'webp' : 'jpg');
                $references[] = ['binary'=>$binary, 'mime'=>$mime, 'filename'=>'referencia_'.($position + 1).'.'.$ext];
            }
            $endpoint = 'https://api.openai.com/v1/images/edits';
            $headers = ['Authorization: Bearer '.$key];
            if (count($references) === 1) {
                $tmp = tempnam(sys_get_temp_dir(), 'ag_image_');
                if ($tmp === false || file_put_contents($tmp, $references[0]['binary']) === false) throw new RuntimeException('No se pudo preparar la imagen.', 500);
                $fields['image[]'] = new CURLFile($tmp, $references[0]['mime'], $references[0]['filename']);
                // La máscara del relleno viaja al proveedor: así edita SOLO la zona
                // pintada. Va en PNG con alfa (transparente = zona a editar), que
                // es lo que espera /v1/images/edits. Antes se ignoraba y el modelo
                // rehacía la imagen entera.
                $maskValue = $request['mask'] ?? null;
                if (is_string($maskValue) && trim($maskValue) !== '') {
                    $maskTmp = null;
                    try {
                        [$maskBinary, $maskMime] = ag_image_input($maskValue);
                        $maskTmp = tempnam(sys_get_temp_dir(), 'ag_mask_');
                        if ($maskTmp !== false && file_put_contents($maskTmp, $maskBinary) !== false) {
                            $fields['mask'] = new CURLFile($maskTmp, $maskMime !== '' ? $maskMime : 'image/png', 'mascara.png');
                            $maskFiles[] = $maskTmp;
                            $maskTmp = null; // ya lo borra el final de la petición
                        }
                    } catch (Throwable $maskError) {
                        // Sin máscara válida se edita la imagen entera: no se aborta.
                    } finally {
                        // Si la escritura falló, el temporal creado no debe quedar.
                        if ($maskTmp !== null && $maskTmp !== false && is_file($maskTmp)) @unlink($maskTmp);
                    }
                }
                $postFields = $fields;
            } else {
                [$postFields, $multipartType] = ag_image_multipart($fields, $references);
                $headers[] = 'Content-Type: ' . $multipartType;
            }
        }
        $ch = curl_init($endpoint); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>$postFields, CURLOPT_HTTPHEADER=>$headers, CURLOPT_CONNECTTIMEOUT=>20, CURLOPT_TIMEOUT=>180]);
        $raw = curl_exec($ch); $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $error = curl_error($ch); curl_close($ch); if ($tmp !== null) @unlink($tmp);
        foreach ($maskFiles as $maskFile) @unlink($maskFile);
        if ($raw === false) throw new RuntimeException('Error conectando con OpenAI: '.$error, 502);
        $data = json_decode((string)$raw, true);
        if (!is_array($data) || $status < 200 || $status >= 300) {
            $message = is_array($data) ? (string)($data['error']['message'] ?? 'OpenAI no pudo completar la solicitud.') : 'OpenAI no pudo completar la solicitud.';
            throw new RuntimeException($message, $status >= 400 ? $status : 502);
        }
        $b64 = (string)($data['data'][0]['b64_json'] ?? ''); if ($b64 === '') throw new RuntimeException('OpenAI no devolvió ninguna imagen.', 502);
        return ag_image_result($b64, 'image/png', $selected, 'openai');
    }

    if ($selected['provider'] === 'qwen') {
        // Qwen Image 3 Pro vía OpenRouter Image API (POST /api/v1/images).
        $key = ag_image_key($configDir, 'R');
        if ($key === '') throw new RuntimeException('La clave de OpenRouter no está configurada.', 500);
        $qwenAllowed = ['1:1'=>1.0,'1:2'=>1/2,'1:4'=>1/4,'2:1'=>2.0,'2:3'=>2/3,'3:2'=>3/2,'3:4'=>3/4,'4:1'=>4.0,'4:3'=>4/3,'4:5'=>4/5,'5:4'=>5/4,'9:16'=>9/16,'16:9'=>16/9];
        $parts = explode(':', ag_image_aspect((string)($request['aspectRatio'] ?? '1:1')));
        $target = max(1, (int)$parts[0]) / max(1, (int)$parts[1]);
        $ratioLabel = '1:1'; $best = PHP_FLOAT_MAX;
        foreach ($qwenAllowed as $label => $value) {
            $current = abs($target - $value);
            if ($current < $best) { $best = $current; $ratioLabel = $label; }
        }
        $fields = ['model'=>$selected['model'], 'prompt'=>$prompt, 'resolution'=>'1K', 'aspect_ratio'=>$ratioLabel, 'n'=>1, 'output_format'=>'png'];
        foreach (array_slice($images, 0, 4) as $image) {
            [, $mime] = ag_image_input($image);
            $pure = preg_replace('#^data:[^;]+;base64,#i', '', trim($image));
            $fields['input_references'][] = ['type'=>'image_url', 'image_url'=>['url'=>'data:'.$mime.';base64,'.$pure]];
        }
        $data = ag_image_json('https://openrouter.ai/api/v1/images', ['Authorization: Bearer '.$key, 'Content-Type: application/json'], $fields);
        $b64 = (string)($data['data'][0]['b64_json'] ?? '');
        if ($b64 === '') throw new RuntimeException('Qwen no devolvió ninguna imagen.', 502);
        return ag_image_result($b64, 'image/png', $selected, 'qwen');
    }

    if ($selected['provider'] === 'openrouter_image') {
        // MAI y FLUX por la Image API unificada de OpenRouter. Misma clave R
        // que Gemini/Qwen, pero endpoint /api/v1/images y facturación por
        // tokens de imagen. FLUX usa quality low (Fast) / high (Quality);
        // MAI no lleva quality y fija 1K.
        $key = ag_image_key($configDir, 'R');
        if ($key === '') throw new RuntimeException('La clave de OpenRouter no está configurada.', 500);
        $fields = [
            'model'         => $selected['model'],
            'prompt'        => $prompt,
            'n'             => 1,
            'output_format' => 'png',
            'aspect_ratio'  => ag_image_aspect((string)($request['aspectRatio'] ?? '1:1')),
        ];
        if (($selected['quality'] ?? '') !== '') $fields['quality'] = $selected['quality'];
        if (!empty($selected['resolution'])) {
            $res = (int)($request['resolution'] ?? 1024);
            $fields['resolution'] = $res >= 4096 ? '4K' : ($res >= 2048 ? '2K' : '1K');
        }
        foreach (array_slice($images, 0, 8) as $image) {
            [, $mime] = ag_image_input($image);
            $pure = preg_replace('#^data:[^;]+;base64,#i', '', trim($image));
            $fields['input_references'][] = ['type'=>'image_url', 'image_url'=>['url'=>'data:'.$mime.';base64,'.$pure]];
        }
        $data = ag_image_json('https://openrouter.ai/api/v1/images', ['Authorization: Bearer '.$key, 'Content-Type: application/json'], $fields);
        $b64 = (string)($data['data'][0]['b64_json'] ?? '');
        if ($b64 === '' && !empty($data['data'][0]['url'])) {
            $chImg = curl_init((string)$data['data'][0]['url']);
            curl_setopt_array($chImg, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>60, CURLOPT_CONNECTTIMEOUT=>15]);
            $imgBin = curl_exec($chImg);
            curl_close($chImg);
            if ($imgBin !== false && $imgBin !== '') $b64 = base64_encode((string)$imgBin);
        }
        if ($b64 === '') throw new RuntimeException('El proveedor no devolvió ninguna imagen.', 502);
        return ag_image_result($b64, 'image/png', $selected, 'openrouter');
    }

    $key = ag_image_key($configDir, 'R'); if ($key === '') throw new RuntimeException('La clave de OpenRouter no está configurada.', 500);
    $content = [['type'=>'text','text'=>$prompt]];
    foreach ($images as $image) { [, $mime] = ag_image_input($image); $pure = preg_replace('#^data:[^;]+;base64,#i', '', trim($image)); $content[] = ['type'=>'image_url','image_url'=>['url'=>'data:'.$mime.';base64,'.$pure]]; }
    $data = ag_image_json('https://openrouter.ai/api/v1/chat/completions', ['Authorization: Bearer '.$key,'Content-Type: application/json'], ['model'=>$selected['model'],'modalities'=>['image','text'],'messages'=>[['role'=>'user','content'=>$content]],'max_tokens'=>8000,'image_config'=>['aspect_ratio'=>ag_image_aspect((string)($request['aspectRatio'] ?? '1:1'))]]);
    $url = (string)($data['choices'][0]['message']['images'][0]['image_url']['url'] ?? ''); if (strpos($url, 'data:') !== 0) throw new RuntimeException('Gemini no devolvió una imagen.', 502);
    $b64 = substr($url, strpos($url, ',') + 1); $mime = 'image/png'; if (preg_match('#^data:(image/[^;]+);#i', $url, $m) === 1) $mime = strtolower($m[1]);
    return ag_image_result($b64, $mime, $selected, 'gemini');
}

function ag_image_response(array $request, string $configDir = ''): void
{
    try { $result = ag_image_generate($request, $configDir); http_response_code(200); echo json_encode($result, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); }
    catch (Throwable $error) { $status = (int)$error->getCode(); if ($status < 400 || $status > 599) $status = 500; http_response_code($status); echo json_encode(['success'=>false,'error'=>$error->getMessage()], JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); }
    exit;
}
