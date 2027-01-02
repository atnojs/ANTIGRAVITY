<?php
/**
 * Proxy seguro para el extractor de estilos del Centro de Estilos.
 *
 * Acciones:
 *   health        — estado de configuración sin gastar API ni exponer secretos.
 *   inspect_url   — descarga segura (anti-SSRF) de HTML y hojas CSS públicas para extraer tokens/paleta/fuentes.
 *   extract_style — análisis mixto con DeepSeek API (deepseek-flash multimodal directo o OpenRouter deepseek/deepseek-v4.1-flash).
 */
declare(strict_types=1);

require_once __DIR__ . '/lib-estilos.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
set_time_limit(95);

const CE_PROXY_VERSION = '68';
const CE_MAX_REQ_BYTES = 18 * 1024 * 1024;
const CE_MAX_WEB_BYTES = 1572864;
const CE_MAX_CSS_BYTES = 307200;
const CE_MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const CE_PROVIDER_TIMEOUT_SEC = 46;

function ce_is_public_ip(string $ip): bool
{
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
        return false;
    }
    // IPv4-mapped IPv6 (ej. ::ffff:100.64.0.1) -> validar la parte IPv4
    if (stripos($ip, '::ffff:') === 0) {
        $mapped = substr($ip, 7);
        if (filter_var($mapped, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
            return ce_is_public_ip($mapped);
        }
    }
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
        $long = ip2long($ip);
        if ($long === false) {
            return false;
        }
        $u = (int)sprintf('%u', $long);
        $blockedRanges = [
            [1681915904, 1686110207], // 100.64.0.0/10 (CGNAT RFC 6598)
            [3221225472, 3221225727], // 192.0.0.0/24
            [3221225984, 3221226239], // 192.0.2.0/24 (TEST-NET-1)
            [3323068416, 3323199487], // 198.18.0.0/15 (Benchmarking)
            [3325256704, 3325256959], // 198.51.100.0/24 (TEST-NET-2)
            [3405803776, 3405804031], // 203.0.113.0/24 (TEST-NET-3)
            [3758096384, 4294967295], // 224.0.0.0/4+ (Multicast/Reservadas)
            [0, 16777215],            // 0.0.0.0/8
        ];
        foreach ($blockedRanges as [$start, $end]) {
            if ($u >= $start && $u <= $end) {
                return false;
            }
        }
    }
    return true;
}

/** Valida URL http(s) pública, resuelve DNS y devuelve [host, port, ip] o lanza InvalidArgumentException. */
function ce_validate_public_url(string $url): array
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 2000) {
        throw new InvalidArgumentException('Indica una URL válida.');
    }
    $parts = parse_url($url);
    if (!is_array($parts)) {
        throw new InvalidArgumentException('La URL no tiene un formato válido.');
    }
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    if ($scheme !== 'http' && $scheme !== 'https') {
        throw new InvalidArgumentException('Solo se admiten direcciones http:// o https://.');
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
        throw new InvalidArgumentException('No se permiten credenciales dentro de la URL.');
    }
    $host = strtolower(trim((string)($parts['host'] ?? ''), '[]'));
    if ($host === '' || $host === 'localhost' || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
        throw new InvalidArgumentException('No se admiten direcciones locales ni privadas.');
    }
    $port = isset($parts['port']) ? (int)$parts['port'] : ($scheme === 'https' ? 443 : 80);
    if (!in_array($port, [80, 443], true)) {
        throw new InvalidArgumentException('Solo se admiten los puertos web estándar (80 y 443).');
    }

    $ips = [];
    if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
        $ips[] = $host;
    } else {
        $v4 = @gethostbynamel($host);
        if (is_array($v4)) {
            $ips = array_merge($ips, $v4);
        }
        if (function_exists('dns_get_record')) {
            $aaaa = @dns_get_record($host, DNS_AAAA);
            if (is_array($aaaa)) {
                foreach ($aaaa as $rec) {
                    if (!empty($rec['ipv6'])) {
                        $ips[] = (string)$rec['ipv6'];
                    }
                }
            }
        }
    }

    $ips = array_values(array_unique($ips));
    if ($ips === []) {
        throw new InvalidArgumentException('No se pudo resolver el dominio indicado.');
    }
    foreach ($ips as $ip) {
        if (!ce_is_public_ip($ip)) {
            throw new InvalidArgumentException('El destino apunta a una IP privada o reservada y queda bloqueado.');
        }
    }

    return [$host, $port, $ips[0]];
}

function ce_resolve_relative_url(string $baseUrl, string $ref): string
{
    $ref = trim($ref);
    if ($ref === '' || str_starts_with($ref, 'data:') || str_starts_with($ref, 'javascript:')) {
        return '';
    }
    if (preg_match('#^https?://#i', $ref) === 1) {
        return $ref;
    }
    $base = parse_url($baseUrl);
    if (!is_array($base) || empty($base['scheme']) || empty($base['host'])) {
        return '';
    }
    $origin = $base['scheme'] . '://' . $base['host'] . (isset($base['port']) ? ':' . $base['port'] : '');
    if (str_starts_with($ref, '//')) {
        return $base['scheme'] . ':' . $ref;
    }
    if (str_starts_with($ref, '/')) {
        return $origin . $ref;
    }
    $basePath = (string)($base['path'] ?? '/');
    $dir = preg_replace('#/[^/]*$#', '/', $basePath) ?? '/';
    return $origin . $dir . $ref;
}

/** Descarga segura sin SSRF con seguimiento manual de hasta 3 redirecciones. */
function ce_safe_fetch(string $url, int $maxBytes = CE_MAX_WEB_BYTES, int $timeout = 12): array
{
    $currentUrl = $url;
    for ($hop = 0; $hop <= 3; $hop++) {
        [$host, $port, $ip] = ce_validate_public_url($currentUrl);
        $ch = curl_init($currentUrl);
        $headersOut = [];
        $received = 0;
        $chunks = [];
        $truncated = false;

        $resolveIp = str_contains($ip, ':') ? "[{$ip}]" : $ip;
        curl_setopt_array($ch, [
            CURLOPT_HTTPHEADER => [
                'Accept: text/html,text/css,application/xhtml+xml;q=0.9,*/*;q=0.5',
                'Accept-Language: es-ES,es;q=0.9,en;q=0.7',
                'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
            ],
            CURLOPT_RESOLVE => ["{$host}:{$port}:{$resolveIp}"],
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 6,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_ENCODING => '',
            CURLOPT_HEADERFUNCTION => static function ($ch, string $line) use (&$headersOut): int {
                $parts = explode(':', $line, 2);
                if (count($parts) === 2) {
                    $headersOut[strtolower(trim($parts[0]))] = trim($parts[1]);
                }
                return strlen($line);
            },
            CURLOPT_WRITEFUNCTION => static function ($ch, string $chunk) use (&$received, &$chunks, &$truncated, $maxBytes): int {
                if ($received >= $maxBytes) {
                    $truncated = true;
                    return 0;
                }
                $received += strlen($chunk);
                $chunks[] = $chunk;
                if ($received >= $maxBytes) {
                    $truncated = true;
                    return 0;
                }
                return strlen($chunk);
            },
        ]);

        $ok = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($status >= 300 && $status < 400 && !empty($headersOut['location'])) {
            $next = ce_resolve_relative_url($currentUrl, $headersOut['location']);
            if ($next === '') {
                return ['status' => $status, 'url' => $currentUrl, 'body' => '', 'error' => 'Redirección no válida.', 'truncated' => false, 'contentType' => ''];
            }
            $currentUrl = $next;
            continue;
        }

        $body = implode('', $chunks);
        return [
            'status' => $status > 0 ? $status : 0,
            'url' => $currentUrl,
            'body' => $body,
            'error' => ($ok === false && $body === '') ? ($error ?: 'Sin respuesta') : '',
            'truncated' => $truncated,
            'contentType' => (string)($headersOut['content-type'] ?? ''),
        ];
    }
    return ['status' => 0, 'url' => $currentUrl, 'body' => '', 'error' => 'Demasiadas redirecciones.', 'truncated' => false, 'contentType' => ''];
}

function ce_extract_css_signals(string $html, string $finalUrl): array
{
    $title = '';
    if (preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $m)) {
        $title = ce_clean_text(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'), 120);
    }

    $themeColor = '';
    if (preg_match('/<meta[^>]+name=["\']theme-color["\'][^>]+content=["\']([^"\']+)["\']/is', $html, $m)
        || preg_match('/<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']theme-color["\']/is', $html, $m)) {
        $themeColor = trim($m[1]);
    }

    $googleFonts = [];
    if (preg_match_all('/<link[^>]+href=["\'](https:\/\/fonts\.googleapis\.com\/css2?\?[^"\']+)["\']/is', $html, $m)) {
        $googleFonts = array_values(array_unique($m[1]));
    }

    $inlineCss = [];
    if (preg_match_all('/<style\b[^>]*>(.*?)<\/style>/is', $html, $m)) {
        foreach ($m[1] as $block) {
            $inlineCss[] = $block;
        }
    }

    $stylesheetUrls = [];
    if (preg_match_all('/<link\b[^>]+rel=["\'][^"\']*stylesheet[^"\']*["\'][^>]*>/is', $html, $tags)) {
        foreach ($tags[0] as $tag) {
            if (preg_match('/href=["\']([^"\']+)["\']/is', $tag, $hm)) {
                $abs = ce_resolve_relative_url($finalUrl, html_entity_decode($hm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
                if ($abs !== '' && !str_contains($abs, 'fonts.googleapis.com')) {
                    $stylesheetUrls[] = $abs;
                }
            }
        }
    }
    $stylesheetUrls = array_slice(array_values(array_unique($stylesheetUrls)), 0, 4);

    $externalCss = [];
    foreach ($stylesheetUrls as $cssUrl) {
        try {
            $res = ce_safe_fetch($cssUrl, CE_MAX_CSS_BYTES, 8);
            if ($res['status'] >= 200 && $res['status'] < 400 && $res['body'] !== '') {
                $externalCss[] = $res['body'];
            }
        } catch (Throwable) {
            // Si una hoja secundaria falla o es privada, continuamos con el resto
        }
    }

    $combinedCss = implode("\n", array_merge($inlineCss, $externalCss));
    $combinedCss = ce_utf8_substr($combinedCss, 180000);

    // Variables CSS
    $cssVars = [];
    if (preg_match_all('/(--[a-zA-Z0-9_-]{2,48})\s*:\s*([^;}{]{1,140})/m', $combinedCss, $vm, PREG_SET_ORDER)) {
        foreach ($vm as $pair) {
            if (count($cssVars) >= 40) {
                break;
            }
            $k = trim($pair[1]);
            $v = trim(preg_replace('/\s+/', ' ', $pair[2]) ?? '');
            if (!isset($cssVars[$k]) && $v !== '') {
                $cssVars[$k] = $v;
            }
        }
    }

    // Frecuencia de colores hex/rgb/hsl
    $colorFreq = [];
    if (preg_match_all('/#(?:[0-9a-fA-F]{3,8})\b|rgba?\([^)]{3,40}\)|hsla?\([^)]{3,40}\)/i', $combinedCss, $cm)) {
        foreach ($cm[0] as $col) {
            $key = strtolower(preg_replace('/\s+/', '', $col) ?? $col);
            $colorFreq[$key] = ($colorFreq[$key] ?? 0) + 1;
        }
    }
    arsort($colorFreq);
    $topColors = array_slice(array_keys($colorFreq), 0, 20);

    $extractUnique = static function (string $pattern, int $limit) use ($combinedCss): array {
        $found = [];
        if (preg_match_all($pattern, $combinedCss, $m)) {
            foreach ($m[1] as $val) {
                $clean = trim(preg_replace('/\s+/', ' ', $val) ?? '');
                if ($clean !== '' && strlen($clean) <= 180 && !in_array($clean, $found, true)) {
                    $found[] = $clean;
                    if (count($found) >= $limit) {
                        break;
                    }
                }
            }
        }
        return $found;
    };

    $fontFamilies = $extractUnique('/font-family\s*:\s*([^;}{]+)/i', 10);
    $borderRadii = $extractUnique('/border-radius\s*:\s*([^;}{]+)/i', 10);
    $shadows = $extractUnique('/box-shadow\s*:\s*([^;}{]+)/i', 8);
    $blurs = $extractUnique('/backdrop-filter\s*:\s*([^;}{]+)/i', 5);
    $gradients = $extractUnique('/((?:linear|radial|conic)-gradient\([^;}{]{8,180})/i', 8);

    // Muestra legible de CSS clave para contexto de DeepSeek
    $snippet = '';
    if (preg_match_all('/(:root|html|body|header|main|\.card|\.panel|button)[^{]{0,60}\{[^}]{1,500}\}/is', $combinedCss, $sm)) {
        $snippet = implode("\n", array_slice($sm[0], 0, 12));
    }
    $snippet = ce_utf8_substr($snippet, 4500);

    $plainLen = strlen(trim(strip_tags(preg_replace('/<(script|style)\b[^>]*>.*?<\/\1>/is', '', $html) ?? '')));
    $isSpaShell = ($plainLen < 450 && preg_match('/id=["\'](?:root|app|__next)["\']/i', $html) === 1 && count($topColors) < 4);

    return [
        'title' => $title,
        'themeColor' => $themeColor,
        'googleFonts' => $googleFonts,
        'cssVars' => $cssVars,
        'topColors' => $topColors,
        'fontFamilies' => $fontFamilies,
        'borderRadii' => $borderRadii,
        'shadows' => $shadows,
        'blurs' => $blurs,
        'gradients' => $gradients,
        'cssSnippet' => $snippet,
        'stylesheetsCount' => count($externalCss),
        'jsHeavy' => $isSpaShell,
    ];
}

function ce_backend_config(): array
{
    $deepseekDirect = ce_env_secret('DEEPSEEK_API_KEY');
    if ($deepseekDirect === '') {
        $deepseekDirect = ce_env_secret('B');
    }
    $openRouter = ce_env_secret('R');

    if ($deepseekDirect !== '') {
        return [
            'backend' => 'deepseek_direct',
            'endpoint' => 'https://api.deepseek.com/chat/completions',
            'model' => 'deepseek-flash',
            'apiKey' => $deepseekDirect,
            'deepseekDirectConfigured' => true,
            'openRouterConfigured' => $openRouter !== '',
        ];
    }
    if ($openRouter !== '') {
        return [
            'backend' => 'openrouter',
            'endpoint' => 'https://openrouter.ai/api/v1/chat/completions',
            'model' => 'deepseek/deepseek-v4.1-flash',
            'apiKey' => $openRouter,
            'deepseekDirectConfigured' => false,
            'openRouterConfigured' => true,
        ];
    }
    return [
        'backend' => 'none',
        'endpoint' => '',
        'model' => 'deepseek-flash',
        'apiKey' => '',
        'deepseekDirectConfigured' => false,
        'openRouterConfigured' => false,
    ];
}

function ce_extract_provider_error(mixed $respJson, int $httpCode, string $rawResp): string
{
    if (is_array($respJson) && array_key_exists('error', $respJson)) {
        $err = $respJson['error'];
        if (is_array($err)) {
            $msg = ce_scalar_string($err['message'] ?? $err['error'] ?? '');
            $code = ce_scalar_string($err['code'] ?? '');
            $provider = is_array($err['metadata'] ?? null) ? ce_scalar_string($err['metadata']['provider_name'] ?? '') : '';
            $metaRaw = is_array($err['metadata'] ?? null) ? ce_scalar_string($err['metadata']['raw'] ?? '') : '';
            if ($metaRaw !== '') {
                $rawDecoded = json_decode($metaRaw, true);
                if (is_array($rawDecoded)) {
                    $inner = ce_scalar_string($rawDecoded['error']['message'] ?? $rawDecoded['message'] ?? $rawDecoded['detail'] ?? '');
                    if ($inner !== '') {
                        $metaRaw = $inner;
                    }
                }
            }
            $parts = [];
            if ($msg !== '') {
                $parts[] = $msg;
            }
            if ($provider !== '') {
                $parts[] = "proveedor: {$provider}";
            }
            if ($metaRaw !== '' && stripos($msg, $metaRaw) === false) {
                $parts[] = ce_clean_text($metaRaw, 120);
            }
            if ($parts !== []) {
                $out = implode(' · ', $parts) . ($code !== '' ? " [{$code}]" : '');
                return ce_clean_text($out, 260);
            }
        } else {
            $msg = ce_clean_text(ce_scalar_string($err), 240);
            if ($msg !== '') {
                return $msg;
            }
        }
    }
    if (is_array($respJson) && isset($respJson['message'])) {
        $msg = ce_clean_text(ce_scalar_string($respJson['message']), 240);
        if ($msg !== '') {
            return $msg;
        }
    }
    $plain = ce_clean_text($rawResp, 180);
    return $plain !== '' ? ('HTTP ' . $httpCode . ': ' . $plain) : ('HTTP ' . $httpCode);
}

/** Extrae bloques JSON `{...}` equilibrados ignorando llaves dentro de comillas. */
function ce_extract_json_objects(string $text): array
{
    $objects = [];
    $len = strlen($text);
    $depth = 0;
    $start = -1;
    $inStr = false;
    $escape = false;

    for ($i = 0; $i < $len; $i++) {
        $ch = $text[$i];
        if ($inStr) {
            if ($escape) {
                $escape = false;
            } elseif ($ch === '\\') {
                $escape = true;
            } elseif ($ch === '"') {
                $inStr = false;
            }
            continue;
        }
        if ($ch === '"') {
            $inStr = true;
            continue;
        }
        if ($ch === '{') {
            if ($depth === 0) {
                $start = $i;
            }
            $depth++;
        } elseif ($ch === '}' && $depth > 0) {
            $depth--;
            if ($depth === 0 && $start >= 0) {
                $objects[] = substr($text, $start, $i - $start + 1);
                $start = -1;
            }
        }
    }
    return $objects;
}

function ce_normalize_ai_theme_shape(mixed $decoded): ?array
{
    if (!is_array($decoded)) {
        return null;
    }
    if (isset($decoded[0]) && is_array($decoded[0])) {
        $decoded = $decoded[0];
    }
    foreach (['theme', 'tema', 'style', 'estilo', 'data', 'result'] as $wrapper) {
        if (isset($decoded[$wrapper]) && is_array($decoded[$wrapper])) {
            $inner = $decoded[$wrapper];
            if (isset($inner['tokens']) || isset($inner['--ag-bg']) || isset($inner['palette']) || isset($inner['colors'])) {
                $decoded = $inner;
                break;
            }
        }
    }

    $tokensRaw = null;
    foreach (['tokens', 'cssTokens', 'variables', 'cssVars', 'palette', 'colors'] as $tk) {
        if (!empty($decoded[$tk]) && is_array($decoded[$tk])) {
            $tokensRaw = $decoded[$tk];
            break;
        }
    }
    if ($tokensRaw === null) {
        $tokensRaw = [];
        foreach ($decoded as $k => $v) {
            if (is_string($k) && str_starts_with($k, '--ag-')) {
                $tokensRaw[$k] = $v;
            }
        }
    }
    if (!is_array($tokensRaw) || $tokensRaw === []) {
        return null;
    }

    $aliasMap = [
        'bg' => '--ag-bg',
        'background' => '--ag-bg',
        'ag-bg' => '--ag-bg',
        'panel' => '--ag-panel',
        'surface' => '--ag-panel',
        'ag-panel' => '--ag-panel',
        'ink' => '--ag-ink',
        'text' => '--ag-ink',
        'ag-ink' => '--ag-ink',
        'muted' => '--ag-muted',
        'textmuted' => '--ag-muted',
        'ag-muted' => '--ag-muted',
        'accent' => '--ag-accent',
        'ag-accent' => '--ag-accent',
        'action' => '--ag-action',
        'primary' => '--ag-action',
        'ag-action' => '--ag-action',
        'actionink' => '--ag-action-ink',
        'action-ink' => '--ag-action-ink',
        'action_ink' => '--ag-action-ink',
        'ag-action-ink' => '--ag-action-ink',
        'line' => '--ag-line',
        'border' => '--ag-line',
        'ag-line' => '--ag-line',
        'radio' => '--ag-radio',
        'radius' => '--ag-radio',
        'borderradius' => '--ag-radio',
        'ag-radio' => '--ag-radio',
        'shadow' => '--ag-shadow',
        'boxshadow' => '--ag-shadow',
        'ag-shadow' => '--ag-shadow',
    ];

    $normTokens = [];
    foreach ($tokensRaw as $k => $v) {
        if (is_string($k)) {
            $lk = strtolower(trim($k));
            $targetKey = str_starts_with($lk, '--ag-') ? $lk : ($aliasMap[str_replace('_', '', $lk)] ?? $aliasMap[$lk] ?? $k);
            $normTokens[$targetKey] = $v;
        }
    }
    if ($normTokens === []) {
        return null;
    }
    $decoded['tokens'] = $normTokens;
    return $decoded;
}

function ce_parse_style_response(string $content): array
{
    $cleaned = preg_replace('/<think\b[^>]*>[\s\S]*?<\/think>/is', '', $content) ?? $content;
    if (stripos($cleaned, '<think>') !== false && preg_match('/<\/think>\s*([\s\S]+)$/is', $cleaned, $tm)) {
        $cleaned = $tm[1];
    }
    $cleaned = trim($cleaned);
    if (preg_match('/```(?:json)?\s*([\s\S]*?)\s*```/i', $cleaned, $fm)) {
        $cleaned = trim($fm[1]);
    }

    $lastJsonErr = 'JSON vacío';
    $direct = json_decode($cleaned, true);
    $lastJsonErr = json_last_error() !== JSON_ERROR_NONE ? json_last_error_msg() : '';
    $norm = ce_normalize_ai_theme_shape($direct);
    if ($norm !== null) {
        return ['theme' => $norm, 'jsonError' => ''];
    }

    $candidates = ce_extract_json_objects($cleaned);
    if ($candidates === [] && $cleaned !== $content) {
        $candidates = ce_extract_json_objects($content);
    }
    // Evalúa desde el más completo al más corto por si hubiera objetos accesorios previos
    usort($candidates, static fn(string $a, string $b): int => strlen($b) <=> strlen($a));
    foreach ($candidates as $cand) {
        $dec = json_decode($cand, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            $lastJsonErr = json_last_error_msg();
            continue;
        }
        $norm = ce_normalize_ai_theme_shape($dec);
        if ($norm !== null) {
            return ['theme' => $norm, 'jsonError' => ''];
        }
    }

    // Rescate si la respuesta se cortó tras completar `"tokens": { ... }`
    if (preg_match('/"tokens"\s*:\s*(\{[\s\S]*)/i', $cleaned, $tokMatch)) {
        $tokObjs = ce_extract_json_objects($tokMatch[1]);
        if ($tokObjs !== []) {
            $tokDec = json_decode($tokObjs[0], true);
            if (is_array($tokDec) && $tokDec !== []) {
                $partial = ['tokens' => $tokDec];
                foreach (['id', 'nombre', 'detalle', 'descripcion', 'esquema'] as $field) {
                    if (preg_match('/"' . $field . '"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"/s', $cleaned, $fm2)) {
                        $val = json_decode('"' . $fm2[1] . '"');
                        if (is_string($val)) {
                            $partial[$field] = $val;
                        }
                    }
                }
                $norm = ce_normalize_ai_theme_shape($partial);
                if ($norm !== null) {
                    return ['theme' => $norm, 'jsonError' => ''];
                }
            }
        }
    }

    return ['theme' => null, 'jsonError' => $lastJsonErr !== '' ? $lastJsonErr : 'sin bloque tokens'];
}

function ce_extract_chat_content(array $respJson): string
{
    $rawContent = $respJson['choices'][0]['message']['content'] ?? '';
    if (is_string($rawContent)) {
        return $rawContent;
    }
    if (is_array($rawContent)) {
        $parts = [];
        foreach ($rawContent as $item) {
            if (is_string($item)) {
                $parts[] = $item;
            } elseif (is_array($item)) {
                $txt = ce_scalar_string($item['text'] ?? $item['content'] ?? '');
                if ($txt !== '') {
                    $parts[] = $txt;
                }
            }
        }
        return implode("\n", $parts);
    }
    return ce_scalar_string($rawContent);
}

function ce_call_chat_completion(array $cfg, array $payload): array
{
    ce_reserve_request();
    $encodedPayload = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    if (!is_string($encodedPayload) || $encodedPayload === '') {
        ce_respond(400, ['success' => false, 'error' => 'No se pudo serializar la petición para DeepSeek.']);
    }

    $headers = [
        'Content-Type: application/json',
        'Accept: application/json',
        'Authorization: Bearer ' . $cfg['apiKey'],
    ];
    if ($cfg['backend'] === 'openrouter') {
        $headers[] = 'HTTP-Referer: https://atnojs.es';
        $headers[] = 'X-Title: Centro de Estilos Antigravity';
    }

    $ch = curl_init($cfg['endpoint']);
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $encodedPayload,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => CE_PROVIDER_TIMEOUT_SEC,
        CURLOPT_SSL_VERIFYPEER => true,
    ];
    if (defined('CURL_IPRESOLVE_V4') && !str_starts_with($cfg['endpoint'], 'http://127.') && !str_starts_with($cfg['endpoint'], 'http://localhost')) {
        $opts[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
    }
    curl_setopt_array($ch, $opts);
    $rawResp = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    $curlErrno = curl_errno($ch);
    curl_close($ch);

    return [
        'raw' => $rawResp,
        'httpCode' => $httpCode,
        'curlError' => $curlErr,
        'curlErrno' => $curlErrno,
        'json' => is_string($rawResp) ? json_decode($rawResp, true) : null,
    ];
}

// Cupo único para todas las sesiones. Cada intento facturable reserva su plaza antes de salir.
const CE_DAILY_LIMIT = 20;
function ce_reserve_request(): void
{
    $file = fopen(ce_ensure_store_dir() . '/cupo-clonador.lock', 'c+');
    if (!$file || !flock($file, LOCK_EX)) {
        ce_respond(503, ['success'=>false, 'error'=>'No se pudo comprobar el cupo.']);
    }
    try {
        $today = (new DateTimeImmutable('now', new DateTimeZone('Europe/Madrid')))->format('Y-m-d');
        $raw = stream_get_contents($file);
        if ($raw === false || ($raw !== '' && !preg_match('/^([0-9]{4}-[0-9]{2}-[0-9]{2}) ([0-9]+)$/D', $raw, $m))) {
            ce_respond(503, ['success'=>false, 'error'=>'Cupo temporalmente no disponible.']);
        }
        $used = $raw !== '' && $m[1] === $today ? (int)$m[2] : 0;
        if ($used >= CE_DAILY_LIMIT) {
            ce_respond(429, ['success'=>false, 'error'=>'Se agotaron las 20 solicitudes compartidas. El cupo se renueva a medianoche en Madrid. Puedes seguir usando capturas en modo local.']);
        }
        $next = $today . ' ' . ($used + 1);
        if (!rewind($file) || fwrite($file, $next) !== strlen($next) || !ftruncate($file, strlen($next)) || !fflush($file)) {
            ce_respond(503, ['success'=>false, 'error'=>'No se pudo reservar el cupo.']);
        }
    } finally {
        flock($file, LOCK_UN);
        fclose($file);
    }
}

function ce_dispatch_proxy(): void
{
ce_install_json_error_handlers();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$rawInput = $method === 'POST' ? (file_get_contents('php://input') ?: '') : '';
$req = [];
if ($rawInput !== '') {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > CE_MAX_REQ_BYTES) {
        ce_respond(413, ['success' => false, 'error' => 'La solicitud supera el límite máximo permitido.']);
    }
    $decoded = json_decode($rawInput, true);
    if (!is_array($decoded) || json_last_error() !== JSON_ERROR_NONE) {
        ce_respond(400, ['success' => false, 'error' => 'El cuerpo de la petición no es JSON válido.']);
    }
    $req = $decoded;
}

$action = strtolower(trim((string)($_GET['action'] ?? ($req['action'] ?? ($method === 'GET' ? 'health' : '')))));

if ($action === 'health') {
    $cfg = ce_backend_config();
    $hasAuthLib = ce_load_auth_lib();
    ce_respond(200, [
        'success' => true,
        'version' => CE_PROXY_VERSION,
        'active_backend' => $cfg['backend'],
        'model' => $cfg['model'],
        'configured' => [
            'deepseek_direct' => $cfg['deepseekDirectConfigured'],
            'openrouter' => $cfg['openRouterConfigured'],
            'auth_edicion' => $hasAuthLib ? au_configurada('edicion') : false,
            'auth_acceso' => $hasAuthLib ? au_configurada('acceso') : false,
        ],
    ]);
}

if ($method !== 'POST') {
    ce_respond(405, ['success' => false, 'error' => 'Método no permitido.']);
}

if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin' ||
    strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    ce_respond(403, ['success'=>false,'error'=>'Usa el clonador desde el Centro de Estilos.']);
}

if ($action === 'inspect_url') {
    $url = trim((string)($req['url'] ?? ''));
    try {
        ce_reserve_request();
        $res = ce_safe_fetch($url, CE_MAX_WEB_BYTES, 12);
    } catch (InvalidArgumentException $e) {
        ce_respond(400, ['success' => false, 'error' => $e->getMessage()]);
    }

    if ($res['error'] !== '' && $res['body'] === '') {
        ce_respond(200, [
            'success' => true,
            'blocked' => true,
            'jsHeavy' => false,
            'status' => $res['status'],
            'finalUrl' => $res['url'],
            'notice' => 'No se pudo descargar la URL (' . $res['error'] . '). Sube o pega una captura de pantalla para clonar este estilo.',
        ]);
    }

    $blockedByStatus = in_array($res['status'], [401, 403, 429, 503], true)
        || (stripos($res['body'], 'cf-browser-verification') !== false)
        || (stripos($res['body'], 'Just a moment...') !== false && strlen($res['body']) < 30000);

    $signals = ce_extract_css_signals($res['body'], $res['url']);
    $notice = '';
    if ($blockedByStatus) {
        $notice = 'La web respondió con bloqueo o protección anti-bot (HTTP ' . $res['status'] . '). Pega una captura de pantalla para analizarla con DeepSeek.';
    } elseif ($signals['jsHeavy']) {
        $notice = 'Esta página parece renderizarse con JavaScript en el cliente y apenas expone CSS estático. Para una copia fiel, pega o sube también una captura.';
    }

    ce_respond(200, [
        'success' => true,
        'blocked' => $blockedByStatus,
        'status' => $res['status'],
        'finalUrl' => $res['url'],
        ...$signals,
        'notice' => $notice,
    ]);
}

if ($action === 'extract_style') {
    $cfg = ce_backend_config();
    if ($cfg['apiKey'] === '') {
        ce_respond(500, [
            'success' => false,
            'error' => 'Clave de API no configurada en el servidor. Añade SetEnv DEEPSEEK_API_KEY "..." (o SetEnv R "..." para OpenRouter) en el .htaccess raíz.',
        ]);
    }

    $imageData = trim((string)($req['imageData'] ?? ''));
    $urlData = is_array($req['urlData'] ?? null) ? $req['urlData'] : null;
    $canvasMetrics = is_array($req['canvasMetrics'] ?? null) ? $req['canvasMetrics'] : null;
    $targetName = ce_clean_text((string)($req['targetName'] ?? ''), 40);
    $hints = ce_clean_text((string)($req['hints'] ?? ''), 400);

    if ($imageData === '' && empty($urlData)) {
        ce_respond(400, ['success' => false, 'error' => 'Aporta una captura de pantalla o una URL para extraer el estilo.']);
    }

    if ($imageData !== '') {
        if (preg_match('#^data:image/(png|jpe?g|webp|gif);base64,(.+)$#is', $imageData, $m) !== 1) {
            ce_respond(400, ['success' => false, 'error' => 'La captura debe enviarse como data URL PNG, JPEG, WebP o GIF válida.']);
        }
        $bin = base64_decode($m[2], true);
        if ($bin === false || strlen($bin) > CE_MAX_IMAGE_BYTES) {
            ce_respond(400, ['success' => false, 'error' => 'La captura no es válida o supera los 12 MB permitidos.']);
        }
    }

    $systemPrompt = 'Eres un director de arte y arquitecto CSS experto en design tokens. '
        . 'Todo texto generado (nombre, detalle, descripción, notas de adaptación y ficha Markdown) debe estar obligatoriamente en español. '
        . 'Analizas capturas de interfaz y/o señales CSS extraídas de una web para sintetizar una copia fiel de su sistema visual adaptada al contrato del Centro de Estilos de Antigravity. '
        . 'Responde SIEMPRE con un único objeto JSON válido, sin markdown exterior ni bloques ```.';

    $contextParts = [];
    if ($targetName !== '') {
        $contextParts[] = 'Nombre sugerido por el usuario: ' . $targetName;
    }
    if ($hints !== '') {
        $contextParts[] = 'Indicaciones del usuario: ' . $hints;
    }
    if ($canvasMetrics !== null) {
        $contextParts[] = 'Métricas reales medidas en la captura (<canvas>): ' . json_encode($canvasMetrics, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    if ($urlData !== null) {
        $contextParts[] = 'Señales CSS/DOM extraídas de la URL: ' . json_encode($urlData, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    $schemaInstruction = "Devuelve EXCLUSIVAMENTE un único objeto JSON plano con esta estructura exacta (sin markdown ni texto extra):\n"
        . "{\n"
        . "  \"id\": \"slug-en-minusculas-sin-espacios\",\n"
        . "  \"nombre\": \"Nombre corto evocador en español\",\n"
        . "  \"detalle\": \"Subtítulo de 2 a 4 palabras en español\",\n"
        . "  \"esquema\": \"dark\" o \"light\",\n"
        . "  \"tokens\": {\n"
        . "    \"--ag-bg\": \"color o radial/linear-gradient de fondo\",\n"
        . "    \"--ag-panel\": \"fondo de tarjetas y paneles (puede llevar alfa o gradiente)\",\n"
        . "    \"--ag-ink\": \"#hex texto principal con contraste >= 4.5:1 sobre --ag-panel\",\n"
        . "    \"--ag-muted\": \"#hex texto secundario con contraste >= 4.5:1 sobre --ag-panel\",\n"
        . "    \"--ag-accent\": \"#hex color acento para foco, iconos y enlaces\",\n"
        . "    \"--ag-action\": \"color o gradiente del botón principal\",\n"
        . "    \"--ag-action-ink\": \"#ffffff o #0c1422 según contraste sobre --ag-action\",\n"
        . "    \"--ag-line\": \"color de borde de paneles e inputs\",\n"
        . "    \"--ag-radio\": \"ej. 16px\",\n"
        . "    \"--ag-shadow\": \"sombra o relieve CSS sin puntos y coma\"\n"
        . "  },\n"
        . "  \"descripcion\": \"Descripción breve de 1 frase sobre superficies, luz, color y controles en español\",\n"
        . "  \"extras\": {\n"
        . "    \"tipoPar\": \"Devuelve solo el índice numérico del 0 al 4 según la tipografía, colores y materiales medidos en la captura o las fuentes y CSS de la URL. 0 Tech Plus Jakarta Sans + Inter, 1 Editorial Playfair Display + DM Sans, 2 Geométrico Space Grotesk + DM Sans, 3 Amigable Nunito + Open Sans, 4 Brutalista Space Mono + IBM Plex Sans\",\n"
        . "    \"motivoTipo\": \"Explica en una frase breve en español qué señales concretas justifican la elección. No afirmes reconocer una fuente sin evidencia.\",\n"
        . "    \"fontFamily\": \"pila tipográfica CSS segura\",\n"
        . "    \"googleFontUrl\": \"https://fonts.googleapis.com/css2?family=... o cadena vacía\",\n"
        . "    \"panelCss\": \"declaraciones CSS seguras separadas por ; (ej. backdrop-filter:blur(12px))\",\n"
        . "    \"cardCss\": \"declaraciones CSS para .ag-tarjeta\",\n"
        . "    \"hoverCss\": \"declaraciones CSS para :hover (solo transform, box-shadow, border-color, background)\",\n"
        . "    \"actionCss\": \"declaraciones CSS extra para .ag-accion\",\n"
        . "    \"bgDecorSvg\": \"cadena vacía (solo pon un SVG geométrico mínimo <= 400 caracteres si aporta textura clave, nunca logos)\",\n"
        . "    \"thumbBaseCss\": \"declaraciones CSS para la miniatura .art.<id>\",\n"
        . "    \"thumbBeforeCss\": \"declaraciones CSS para .art.<id>:before\",\n"
        . "    \"thumbAfterCss\": \"declaraciones CSS para .art.<id>:after\",\n"
        . "    \"notasAdaptacion\": \"recomendaciones breves en español para adaptar apps existentes\"\n"
        . "  },\n"
        . "  \"origen\": {\n"
        . "    \"tipo\": \"" . ($imageData !== '' && $urlData !== null ? 'mixto' : ($imageData !== '' ? 'captura' : 'url')) . "\",\n"
        . "    \"url\": \"" . ce_clean_text((string)($urlData['finalUrl'] ?? ''), 250) . "\",\n"
        . "    \"resumenVisual\": \"resumen objetivo de paleta, atmósfera, tipografía, radios y profundidad en español\"\n"
        . "  }\n"
        . "}\n"
        . "Reglas obligatorias: 1) Respuesta JSON directa y compacta. 2) No copies logotipos, imágenes ni URLs externas en CSS o SVG. 3) Usa el contraste real medido para AA >= 4.5:1. 4) Prohibidos ids reservados: original, aurora, orbita, bruma, nacar.";

    $userText = ($contextParts !== [] ? implode("\n\n", $contextParts) . "\n\n" : '') . $schemaInstruction;
    $userContent = $imageData !== ''
        ? [
            ['type' => 'text', 'text' => $userText],
            ['type' => 'image_url', 'image_url' => ['url' => $imageData]],
        ]
        : $userText;

    $payload = [
        'model' => $cfg['model'],
        'messages' => [
            ['role' => 'system', 'content' => $systemPrompt . ' Devuelve JSON compacto sin explicaciones. Limita la descripción a una frase y omite SVG y CSS decorativo largo.'],
            ['role' => 'user', 'content' => $userContent],
        ],
        'temperature' => 0.25,
        'max_tokens' => 6144,
        'response_format' => ['type' => 'json_object'],
    ];
    if ($cfg['backend'] === 'openrouter') {
        $payload['reasoning'] = ['effort' => 'minimal', 'exclude' => true];
    }

    $tStart = microtime(true);
    $call = ce_call_chat_completion($cfg, $payload);

    // Si algún proveedor de OpenRouter rechaza el parámetro `reasoning`, reintentar una vez sin él
    if ($call['raw'] !== false && $call['httpCode'] === 400 && isset($payload['reasoning'])) {
        $errDetail = ce_extract_provider_error($call['json'], $call['httpCode'], (string)$call['raw']);
        if (stripos($errDetail, 'reasoning') !== false) {
            unset($payload['reasoning']);
            $call = ce_call_chat_completion($cfg, $payload);
        }
    }

    if ($call['raw'] === false) {
        $isTimeout = $call['curlErrno'] === 28 || stripos($call['curlError'], 'timed out') !== false || stripos($call['curlError'], 'timeout') !== false;
        ce_respond(502, [
            'success' => false,
            'error' => $isTimeout
                ? 'DeepSeek tardó más de ' . CE_PROVIDER_TIMEOUT_SEC . ' s en responder. Prueba con una captura más recortada o pulsa de nuevo.'
                : 'Error de conexión con DeepSeek: ' . $call['curlError'],
        ]);
    }

    $httpCode = $call['httpCode'];
    $respJson = $call['json'];
    if ($httpCode >= 400 || !is_array($respJson) || isset($respJson['error'])) {
        $msg = ce_extract_provider_error($respJson, $httpCode, (string)$call['raw']);
        ce_respond(502, ['success' => false, 'error' => 'El proveedor de IA devolvió un error: ' . $msg]);
    }

    $content = trim(ce_extract_chat_content($respJson));
    $finish = ce_clean_text(ce_scalar_string($respJson['choices'][0]['finish_reason'] ?? ''), 40);
    $parsedOut = $content !== '' ? ce_parse_style_response($content) : ['theme' => null, 'jsonError' => 'contenido vacío'];

    // Un intento de recuperación dentro del presupuesto de tiempo y del cupo compartido.
    if ($parsedOut['theme'] === null && ($finish === 'length' || $cfg['backend'] === 'openrouter')
        && (microtime(true) - $tStart) < 40.0) {
        if ($finish === 'length') {
            $payload['max_tokens'] = 8192;
            $brief = implode("\n", $contextParts) . "\nDevuelve solo los campos solicitados por el sistema.";
            if (is_array($userContent)) {
                $payload['messages'][1]['content'][0]['text'] = $brief;
            } else {
                $payload['messages'][1]['content'] = $brief;
            }
            $payload['messages'][0]['content'] = 'Diseña un tema desde la referencia. Responde solo con un objeto JSON compacto con id, nombre, esquema (dark o light), tokens y extras vacío. Usa colores hexadecimales. Tokens requeridos: --ag-bg, --ag-panel, --ag-ink, --ag-muted, --ag-accent, --ag-action, --ag-action-ink y --ag-line. Sin SVG ni explicaciones.';
        } else {
            unset($payload['reasoning'], $payload['response_format']);
        }
        $retryCall = ce_call_chat_completion($cfg, $payload);
        if ($retryCall['raw'] !== false && $retryCall['httpCode'] < 400 && is_array($retryCall['json']) && !isset($retryCall['json']['error'])) {
            $retryContent = trim(ce_extract_chat_content($retryCall['json']));
            $retryFinish = ce_clean_text(ce_scalar_string($retryCall['json']['choices'][0]['finish_reason'] ?? ''), 40);
            $retryParsed = $retryContent !== '' ? ce_parse_style_response($retryContent) : ['theme' => null, 'jsonError' => 'contenido vacío'];
            if ($retryParsed['theme'] !== null) {
                $respJson = $retryCall['json'];
                $content = $retryContent;
                $finish = $retryFinish;
                $parsedOut = $retryParsed;
            }
        }
    }

    if ($finish === 'length' && $parsedOut['theme'] === null) {
        ce_respond(502, ['success'=>false, 'error'=>'La IA alcanzó el límite de respuesta sin completar el estilo.']);
    }
    if ($content === '') {
        ce_respond(502, [
            'success' => false,
            'error' => 'DeepSeek devolvió una respuesta vacía' . ($finish !== '' ? " (motivo: {$finish})" : '') . '. Reintenta con otra captura o nota más breve.',
        ]);
    }

    if (!is_array($parsedOut['theme'])) {
        $usedModel = ce_clean_text(ce_scalar_string($respJson['model'] ?? $cfg['model']), 60);
        $sample = ce_clean_text($content, 160);
        $diagParts = ["modelo: {$usedModel}"];
        if ($finish !== '') {
            $diagParts[] = "motivo: {$finish}";
        }
        if ($parsedOut['jsonError'] !== '') {
            $diagParts[] = "JSON: {$parsedOut['jsonError']}";
        }
        if ($sample !== '') {
            $diagParts[] = 'inicio: "' . $sample . '"';
        }
        ce_respond(502, [
            'success' => false,
            'error' => 'La respuesta de DeepSeek no trajo tokens de estilo válidos (' . implode(' · ', $diagParts) . ').',
        ]);
    }

    $theme = ce_sanitize_theme_payload($parsedOut['theme'], true);
    ce_respond(200, [
        'success' => true,
        'backend' => $cfg['backend'],
        'model' => $cfg['model'],
        'recomendacion' => [
            'indice' => $theme['extras']['tipoPar'] ?? -1,
            'motivo' => ce_clean_text(ce_scalar_string($parsedOut['theme']['extras']['motivoTipo'] ?? ''), 200),
        ],
        'theme' => $theme,
        'css' => ce_compile_theme_css($theme, true),
    ]);
}

ce_respond(400, ['success' => false, 'error' => 'Acción no reconocida.', 'validActions' => ['health', 'inspect_url', 'extract_style']]);
}

if (PHP_SAPI !== 'cli') {
    ce_dispatch_proxy();
}
