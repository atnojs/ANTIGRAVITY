<?php
/**
 * Biblioteca compartida de seguridad, sanitización CSS/SVG, contraste WCAG
 * y compilación de temas híbridos para Centro de Estilos.
 */
declare(strict_types=1);

const CE_RESERVED_IDS = ['original', 'aurora', 'orbita', 'bruma', 'nacar', 'global', 'auto', 'default'];
const CE_STORE_DIR = __DIR__ . '/history_store';

function ce_respond(int $status, array $payload): never
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: no-store');
    }
    $encoded = json_encode(
        $payload,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
    );
    if (!is_string($encoded) || $encoded === '') {
        $encoded = '{"success":false,"error":"No se pudo codificar la respuesta JSON del servidor."}';
    }
    echo $encoded;
    exit;
}

function ce_install_json_error_handlers(): void
{
    static $installed = false;
    if ($installed || PHP_SAPI === 'cli') {
        return;
    }
    $installed = true;

    set_exception_handler(static function (Throwable $e): never {
        @error_log('centro-estilos uncaught ' . get_class($e) . ': ' . $e->getMessage() . ' in ' . basename($e->getFile()) . ':' . $e->getLine());
        ce_respond(500, [
            'success' => false,
            'error' => 'Error interno del servidor (' . basename($e->getFile()) . ':' . $e->getLine() . ').',
        ]);
    });

    register_shutdown_function(static function (): void {
        $err = error_get_last();
        if (!is_array($err)) {
            return;
        }
        $fatals = E_ERROR | E_PARSE | E_CORE_ERROR | E_COMPILE_ERROR | E_USER_ERROR | E_RECOVERABLE_ERROR;
        if (($err['type'] & $fatals) === 0) {
            return;
        }
        @error_log('centro-estilos fatal: ' . ($err['message'] ?? '') . ' in ' . basename((string)($err['file'] ?? '')) . ':' . ($err['line'] ?? 0));
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: no-store');
        }
        $msg = 'Error interno de ejecución PHP (' . basename((string)($err['file'] ?? 'php')) . ':' . (int)($err['line'] ?? 0) . ').';
        echo json_encode(['success' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    });
}

function ce_scalar_string(mixed $value): string
{
    if (is_string($value)) {
        return $value;
    }
    if (is_int($value) || is_float($value)) {
        return (string)$value;
    }
    if (is_bool($value)) {
        return $value ? 'true' : 'false';
    }
    if (is_array($value)) {
        foreach ($value as $item) {
            $s = ce_scalar_string($item);
            if ($s !== '') {
                return $s;
            }
        }
    }
    return '';
}

function ce_utf8_substr(string $value, int $maxChars): string
{
    if ($maxChars <= 0 || $value === '') {
        return '';
    }
    if (function_exists('mb_strlen') && function_exists('mb_substr')) {
        return mb_strlen($value, 'UTF-8') > $maxChars
            ? mb_substr($value, 0, $maxChars, 'UTF-8')
            : $value;
    }
    if (strlen($value) <= $maxChars) {
        return $value;
    }
    $cut = substr($value, 0, $maxChars);
    // Retira bytes multibyte partidos al final para no invalidar UTF-8 ni romper json_encode
    return preg_replace('/[\xC0-\xFF][\x80-\xBF]*$/', '', $cut) ?? '';
}

function ce_env_secret(string $name): string
{
    foreach ([
        getenv($name),
        getenv('REDIRECT_' . $name),
        $_SERVER[$name] ?? '',
        $_SERVER['REDIRECT_' . $name] ?? '',
        $_ENV[$name] ?? '',
        $_ENV['REDIRECT_' . $name] ?? '',
    ] as $value) {
        if (is_string($value) && trim($value) !== '') {
            return trim($value);
        }
    }
    return '';
}

function ce_load_auth_lib(): bool
{
    if (function_exists('au_sesion_ok')) {
        return true;
    }
    foreach ([dirname(__DIR__, 2) . '/auth/lib.php', dirname(__DIR__, 3) . '/auth/lib.php'] as $candidate) {
        if (is_file($candidate)) {
            require_once $candidate;
            return function_exists('au_sesion_ok');
        }
    }
    return false;
}

function ce_require_access_session(): void
{
    if (!ce_load_auth_lib()) {
        ce_respond(500, ['success' => false, 'error' => 'Módulo de autenticación centralizada no disponible.']);
    }
    $ok = au_sesion_ok('edicion');
    // Libera el candado de archivo de sesión antes de llamadas cURL largas
    if (session_status() === PHP_SESSION_ACTIVE) {
        @session_write_close();
    }
    if (!$ok) {
        ce_respond(401, ['success' => false, 'error' => 'Sesión no autorizada. Introduce la contraseña de edición para continuar.']);
    }
}

function ce_ensure_store_dir(): string
{
    if (!is_dir(CE_STORE_DIR) && !mkdir(CE_STORE_DIR, 0755, true) && !is_dir(CE_STORE_DIR)) {
        ce_respond(500, ['success' => false, 'error' => 'No se pudo preparar el almacén del servidor.']);
    }
    $htaccess = CE_STORE_DIR . '/.htaccess';
    if (!is_file($htaccess)) {
        $rules = "# Proteger el almacen del historial y temas: servir solo imagenes, denegar JSON/PHP/lock\n"
            . "<IfModule mod_autoindex.c>\n    Options -Indexes\n</IfModule>\n"
            . "<FilesMatch \"\\.(jpg|jpeg|png|gif|webp)$\">\n    Require all granted\n</FilesMatch>\n"
            . "<FilesMatch \"\\.(json|php|lock)$\">\n    Require all denied\n</FilesMatch>\n";
        @file_put_contents($htaccess, $rules, LOCK_EX);
    }
    return CE_STORE_DIR;
}

function ce_sanitize_id(string $raw): string
{
    $id = strtolower(trim($raw));
    $id = strtr($id, [
        'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n',
    ]);
    $id = preg_replace('/[^a-z0-9-]+/', '-', $id) ?? '';
    $id = trim($id, '-');
    $id = substr($id, 0, 28);
    if ($id === '' || preg_match('/^[a-z][a-z0-9-]{1,27}$/', $id) !== 1) {
        return '';
    }
    if (in_array($id, CE_RESERVED_IDS, true)) {
        $id .= '-clon';
    }
    return $id;
}

function ce_clean_text(string $value, int $maxLen = 120): string
{
    $clean = strip_tags($value);
    $clean = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $clean) ?? '';
    $clean = trim(preg_replace('/\s+/u', ' ', $clean) ?? '');
    return ce_utf8_substr($clean, $maxLen);
}

function ce_sanitize_google_font_url(string $url): string
{
    $url = trim($url);
    if ($url === '') {
        return '';
    }
    if (preg_match('/^https:\/\/fonts\.googleapis\.com\/css2\?[A-Za-z0-9_=&+:.,;%@\-]+$/', $url) !== 1) {
        return '';
    }
    return ce_utf8_substr($url, 400);
}

function ce_quotes_and_parens_balanced(string $val): bool
{
    $parens = 0;
    $inSingle = false;
    $inDouble = false;
    $len = strlen($val);
    for ($i = 0; $i < $len; $i++) {
        $ch = $val[$i];
        if ($ch === "'" && !$inDouble) {
            $inSingle = !$inSingle;
        } elseif ($ch === '"' && !$inSingle) {
            $inDouble = !$inDouble;
        } elseif (!$inSingle && !$inDouble) {
            if ($ch === '(') {
                $parens++;
            } elseif ($ch === ')') {
                $parens--;
                if ($parens < 0) {
                    return false;
                }
            }
        }
    }
    return !$inSingle && !$inDouble && $parens === 0;
}

function ce_sanitize_css_value(string $value, string $fallback, bool $allowDataSvg = false): string
{
    $val = trim(str_replace(["\r", "\n", "\0"], ' ', $value));
    if ($val === '' || strlen($val) > 800) {
        return $fallback;
    }
    // Bloquea escapes hex CSS (\75rl), comentarios sin cerrar y delimitadores de bloque
    if (str_contains($val, '\\') || str_contains($val, '/*') || str_contains($val, '*/')) {
        return $fallback;
    }
    if (!ce_quotes_and_parens_balanced($val)) {
        return $fallback;
    }
    $lower = strtolower($val);
    foreach (['{', '}', ';', '</', '@import', 'expression(', 'javascript:', 'vbscript:', '-moz-binding', 'behavior:', 'image-set(', '-webkit-image-set(', 'src('] as $bad) {
        if (str_contains($lower, $bad)) {
            return $fallback;
        }
    }
    // Prohibe cualquier url(...) externa salvo data:image/svg+xml explícitamente permitida
    if (preg_match_all('/url\s*\(([^)]+)\)/i', $val, $matches)) {
        foreach ($matches[1] as $inner) {
            $u = trim($inner, " \t\"'");
            if (!$allowDataSvg || stripos($u, 'data:image/svg+xml') !== 0) {
                return $fallback;
            }
        }
    }
    return $val;
}

function ce_sanitize_font_family(string $value): string
{
    $val = ce_sanitize_css_value($value, '"Segoe UI", system-ui, sans-serif');
    if (preg_match('/^[A-Za-z0-9\s,"\'_-]{2,160}$/', $val) !== 1 || !ce_quotes_and_parens_balanced($val)) {
        return '"Segoe UI", system-ui, sans-serif';
    }
    return $val;
}

function ce_sanitize_radius(string $value): string
{
    $val = trim($value);
    if (preg_match('/^\d{1,3}(px|rem)$/', $val) === 1) {
        $num = (int)$val;
        if (str_ends_with($val, 'px')) {
            return min(40, max(0, $num)) . 'px';
        }
        return min(3, max(0, $num)) . 'rem';
    }
    if (preg_match('/^\d{1,3}$/', $val) === 1) {
        return min(40, max(0, (int)$val)) . 'px';
    }
    return '16px';
}

function ce_sanitize_svg(string $svg): string
{
    $svg = trim($svg);
    if ($svg === '' || strlen($svg) > 24000 || stripos($svg, '<svg') === false) {
        return '';
    }
    if (!class_exists('DOMDocument')) {
        return '';
    }
    $allowedTags = [
        'svg', 'defs', 'lineargradient', 'radialgradient', 'stop',
        'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
    ];
    $allowedAttrs = [
        'xmlns', 'viewbox', 'width', 'height', 'fill', 'stroke', 'stroke-width',
        'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity',
        'stroke-opacity', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1',
        'x2', 'y2', 'points', 'transform', 'id', 'offset', 'stop-color',
        'stop-opacity', 'gradientunits', 'gradienttransform', 'preserveaspectratio',
        'aria-hidden', 'focusable',
    ];

    $dom = new DOMDocument();
    $prev = libxml_use_internal_errors(true);
    try {
        $loaded = $dom->loadXML($svg, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
    } catch (Throwable) {
        $loaded = false;
    }
    libxml_clear_errors();
    libxml_use_internal_errors($prev);
    if (!$loaded || !$dom->documentElement || strtolower($dom->documentElement->nodeName) !== 'svg') {
        return '';
    }

    $sanitizeAttrs = static function (DOMElement $el, bool $isRoot) use ($allowedAttrs): void {
        $toRemove = [];
        foreach ($el->attributes as $attr) {
            $name = strtolower($attr->name);
            $val = trim($attr->value);
            if (!in_array($name, $allowedAttrs, true)) {
                $toRemove[] = $attr->name;
                continue;
            }
            if ($isRoot && $name === 'xmlns' && $val === 'http://www.w3.org/2000/svg') {
                continue;
            }
            $lowVal = strtolower(preg_replace('/\s+/', '', $val) ?? $val);
            if (
                str_contains($lowVal, 'javascript:') ||
                str_contains($lowVal, 'vbscript:') ||
                str_contains($lowVal, 'data:') ||
                str_contains($lowVal, 'http:') ||
                str_contains($lowVal, 'https:') ||
                str_contains($lowVal, '//') ||
                str_contains($lowVal, '\\')
            ) {
                $toRemove[] = $attr->name;
                continue;
            }
            if (preg_match_all('/url\(([^)]*)\)/i', $lowVal, $um)) {
                foreach ($um[1] as $inner) {
                    $ref = trim($inner, "\"'");
                    if (preg_match('/^#[a-z_][a-z0-9_-]*$/i', $ref) !== 1) {
                        $toRemove[] = $attr->name;
                        break;
                    }
                }
            }
        }
        foreach ($toRemove as $attrName) {
            $el->removeAttribute($attrName);
        }
    };

    $walk = function (DOMNode $node) use (&$walk, $allowedTags, $sanitizeAttrs): void {
        $children = [];
        foreach ($node->childNodes as $child) {
            $children[] = $child;
        }
        foreach ($children as $child) {
            if ($child instanceof DOMComment || $child instanceof DOMProcessingInstruction) {
                $node->removeChild($child);
                continue;
            }
            if ($child instanceof DOMElement) {
                $tag = strtolower($child->nodeName);
                if (!in_array($tag, $allowedTags, true)) {
                    $node->removeChild($child);
                    continue;
                }
                $sanitizeAttrs($child, false);
                $walk($child);
            }
        }
    };

    $root = $dom->documentElement;
    $sanitizeAttrs($root, true);
    $root->setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    $root->setAttribute('aria-hidden', 'true');
    $root->setAttribute('focusable', 'false');
    $walk($root);

    $out = $dom->saveXML($root);
    return is_string($out) ? trim($out) : '';
}

function ce_sanitize_declarations(string $rawDecls, array $allowedProps): string
{
    $rawDecls = str_replace(["\r", "\n", "\0", '{', '}', '</'], ' ', $rawDecls);
    $parts = array_filter(array_map('trim', explode(';', $rawDecls)));
    $safe = [];
    foreach ($parts as $part) {
        $colon = strpos($part, ':');
        if ($colon === false) {
            continue;
        }
        $prop = strtolower(trim(substr($part, 0, $colon)));
        $val = trim(substr($part, $colon + 1));
        if (!in_array($prop, $allowedProps, true)) {
            continue;
        }
        $cleanVal = ce_sanitize_css_value($val, '');
        if ($cleanVal !== '') {
            $safe[] = $prop . ':' . $cleanVal;
        }
    }
    return implode(';', $safe);
}

/** Extrae el primer color hex/rgb sólido aproximado de una expresión CSS para medir contraste. */
function ce_extract_rgb(string $css): ?array
{
    if (preg_match('/#([0-9a-f]{3,8})\b/i', $css, $m)) {
        $h = $m[1];
        if (strlen($h) === 3 || strlen($h) === 4) {
            return [
                hexdec($h[0] . $h[0]),
                hexdec($h[1] . $h[1]),
                hexdec($h[2] . $h[2]),
            ];
        }
        if (strlen($h) === 6 || strlen($h) === 8) {
            return [
                hexdec(substr($h, 0, 2)),
                hexdec(substr($h, 2, 2)),
                hexdec(substr($h, 4, 2)),
            ];
        }
    }
    if (preg_match('/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i', $css, $m)) {
        return [
            min(255, max(0, (int)$m[1])),
            min(255, max(0, (int)$m[2])),
            min(255, max(0, (int)$m[3])),
        ];
    }
    return null;
}

function ce_relative_luminance(array $rgb): float
{
    $channels = [];
    foreach ($rgb as $c) {
        $s = $c / 255.0;
        $channels[] = ($s <= 0.03928) ? ($s / 12.92) : pow(($s + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * $channels[0] + 0.7152 * $channels[1] + 0.0722 * $channels[2];
}

function ce_contrast_ratio(array $a, array $b): float
{
    $l1 = ce_relative_luminance($a);
    $l2 = ce_relative_luminance($b);
    return (max($l1, $l2) + 0.05) / (min($l1, $l2) + 0.05);
}

function ce_blend_rgb(array $fg, array $bg, float $alpha): array
{
    return [
        (int)round($fg[0] * $alpha + $bg[0] * (1 - $alpha)),
        (int)round($fg[1] * $alpha + $bg[1] * (1 - $alpha)),
        (int)round($fg[2] * $alpha + $bg[2] * (1 - $alpha)),
    ];
}

function ce_extract_alpha(string $css): float
{
    if (preg_match('/#([0-9a-f]{8})\b/i', $css, $m)) {
        return hexdec(substr($m[1], 6, 2)) / 255.0;
    }
    if (preg_match('/#([0-9a-f]{4})\b/i', $css, $m)) {
        return hexdec($m[1][3] . $m[1][3]) / 255.0;
    }
    if (preg_match('/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/i', $css, $m)) {
        return min(1.0, max(0.0, (float)$m[1]));
    }
    return 1.0;
}

function ce_wcag_adjust_theme(array $theme): array
{
    $tokens = $theme['tokens'];
    $adjustments = [];

    $bgRgb = ce_extract_rgb($tokens['--ag-bg']) ?? ($theme['esquema'] === 'light' ? [232, 236, 244] : [10, 20, 38]);
    $rawPanelRgb = ce_extract_rgb($tokens['--ag-panel']) ?? $bgRgb;
    $panelAlpha = ce_extract_alpha($tokens['--ag-panel']);
    $panelRgb = $panelAlpha < 0.99 ? ce_blend_rgb($rawPanelRgb, $bgRgb, $panelAlpha) : $rawPanelRgb;

    $isDarkSurface = ce_relative_luminance($panelRgb) < 0.32;
    $theme['esquema'] = $isDarkSurface ? 'dark' : 'light';

    $inkRgb = ce_extract_rgb($tokens['--ag-ink']);
    if (!$inkRgb || ce_contrast_ratio($inkRgb, $panelRgb) < 4.5 || ce_contrast_ratio($inkRgb, $bgRgb) < 4.5) {
        $tokens['--ag-ink'] = $isDarkSurface ? '#f1f7ff' : '#141a29';
        $adjustments[] = '--ag-ink ajustado para cumplir contraste WCAG AA >= 4.5:1.';
    }

    $mutedRgb = ce_extract_rgb($tokens['--ag-muted']);
    if (!$mutedRgb || ce_contrast_ratio($mutedRgb, $panelRgb) < 4.5) {
        $tokens['--ag-muted'] = $isDarkSurface ? '#bdd2ec' : '#3d465b';
        $adjustments[] = '--ag-muted ajustado para cumplir contraste WCAG AA >= 4.5:1.';
    }

    $actionRgb = ce_extract_rgb($tokens['--ag-action']) ?? [32, 92, 198];
    $whiteRatio = ce_contrast_ratio([255, 255, 255], $actionRgb);
    $darkRatio = ce_contrast_ratio([12, 20, 34], $actionRgb);
    $actionInk = ($whiteRatio >= 4.5 || $whiteRatio >= $darkRatio) ? '#ffffff' : '#0c1422';
    if (($tokens['--ag-action-ink'] ?? '') !== $actionInk) {
        $inkRgbAct = ce_extract_rgb((string)($tokens['--ag-action-ink'] ?? ''));
        if (!$inkRgbAct || ce_contrast_ratio($inkRgbAct, $actionRgb) < 4.5) {
            $tokens['--ag-action-ink'] = $actionInk;
            $adjustments[] = '--ag-action-ink ajustado a ' . $actionInk . ' sobre botón principal.';
        }
    }

    $theme['tokens'] = $tokens;
    $theme['contrastAdjustments'] = $adjustments;
    return $theme;
}

function ce_sanitize_theme_payload(array $raw, bool $allowAutoId = false): array
{
    $rawId = ce_scalar_string($raw['id'] ?? $raw['nombre'] ?? '');
    $id = ce_sanitize_id($rawId);
    if ($id === '' && $allowAutoId) {
        $fallbackSeed = ce_scalar_string($raw['nombre'] ?? '') ?: 'tema';
        $id = 'tema-' . substr(hash('sha256', $fallbackSeed . microtime(true)), 0, 8);
    }
    if ($id === '') {
        ce_respond(400, ['success' => false, 'error' => 'El identificador del tema debe tener al menos 2 letras/números válidos.']);
    }

    $nombre = ce_clean_text(ce_scalar_string($raw['nombre'] ?? $id), 40);
    if ($nombre === '') {
        $nombre = ucfirst(str_replace('-', ' ', $id));
    }
    $detalle = ce_clean_text(ce_scalar_string($raw['detalle'] ?? 'Estilo personalizado'), 48);
    $descripcion = ce_clean_text(ce_scalar_string($raw['descripcion'] ?? 'Estilo importado para el Centro de Estilos.'), 220);
    $esquema = strtolower(trim(ce_scalar_string($raw['esquema'] ?? 'dark'))) === 'light' ? 'light' : 'dark';

    $t = is_array($raw['tokens'] ?? null) ? $raw['tokens'] : [];
    $defaults = $esquema === 'light'
        ? [
            '--ag-bg' => 'linear-gradient(145deg,#eef2f9,#d8e0ef)',
            '--ag-panel' => '#ffffffeb',
            '--ag-ink' => '#141a29',
            '--ag-muted' => '#3f4a63',
            '--ag-accent' => '#2b50d8',
            '--ag-action' => '#2b50d8',
            '--ag-action-ink' => '#ffffff',
            '--ag-line' => '#c7d0e2',
            '--ag-radio' => '16px',
            '--ag-shadow' => '0 10px 26px #1822381c',
        ]
        : [
            '--ag-bg' => 'radial-gradient(ellipse at 65% 25%,#122b4d,#060f1e 75%)',
            '--ag-panel' => '#0b1b33e0',
            '--ag-ink' => '#f1f7ff',
            '--ag-muted' => '#bcd2eb',
            '--ag-accent' => '#4fe3ff',
            '--ag-action' => 'linear-gradient(135deg,#087ea4,#2855d6)',
            '--ag-action-ink' => '#ffffff',
            '--ag-line' => '#66a9dc66',
            '--ag-radio' => '16px',
            '--ag-shadow' => '0 12px 28px #02081466',
        ];

    $tokens = [
        '--ag-bg' => ce_sanitize_css_value(ce_scalar_string($t['--ag-bg'] ?? ''), $defaults['--ag-bg']),
        '--ag-panel' => ce_sanitize_css_value(ce_scalar_string($t['--ag-panel'] ?? ''), $defaults['--ag-panel']),
        '--ag-ink' => ce_sanitize_css_value(ce_scalar_string($t['--ag-ink'] ?? ''), $defaults['--ag-ink']),
        '--ag-muted' => ce_sanitize_css_value(ce_scalar_string($t['--ag-muted'] ?? ''), $defaults['--ag-muted']),
        '--ag-accent' => ce_sanitize_css_value(ce_scalar_string($t['--ag-accent'] ?? ''), $defaults['--ag-accent']),
        '--ag-action' => ce_sanitize_css_value(ce_scalar_string($t['--ag-action'] ?? ''), $defaults['--ag-action']),
        '--ag-action-ink' => ce_sanitize_css_value(ce_scalar_string($t['--ag-action-ink'] ?? ''), $defaults['--ag-action-ink']),
        '--ag-line' => ce_sanitize_css_value(ce_scalar_string($t['--ag-line'] ?? ''), $defaults['--ag-line']),
        '--ag-radio' => ce_sanitize_radius(ce_scalar_string($t['--ag-radio'] ?? $defaults['--ag-radio'])),
        '--ag-shadow' => ce_sanitize_css_value(ce_scalar_string($t['--ag-shadow'] ?? ''), $defaults['--ag-shadow']),
    ];

    $ex = is_array($raw['extras'] ?? null) ? $raw['extras'] : [];
    $allowedPanelProps = ['backdrop-filter', '-webkit-backdrop-filter', 'background', 'border-color', 'box-shadow', 'outline'];
    $allowedCardProps = ['background', 'border-color', 'box-shadow', 'backdrop-filter', '-webkit-backdrop-filter'];
    $allowedActionProps = ['background', 'color', 'border-color', 'box-shadow', 'text-shadow', 'border-radius'];
    $allowedThumbProps = ['background', 'background-image', 'box-shadow', 'border', 'border-radius', 'transform', 'opacity', 'width', 'height', 'top', 'left', 'right', 'bottom', 'aspect-ratio'];

    $zonas = is_array($ex['zonas'] ?? null) ? array_values(array_slice($ex['zonas'],0,9)) : [];
    $extras = [
        'zonas' => array_map(static fn($v) => ce_sanitize_css_value(ce_scalar_string($v), ''), $zonas),
        'baseVisual' => in_array($ex['baseVisual'] ?? null,['original','aurora','orbita','bruma','nacar'],true)?$ex['baseVisual']:'',
        'volumen' => in_array($ex['volumen'] ?? null,[1,2],true) ? $ex['volumen'] : 0,
        'saliente' => ce_sanitize_css_value(ce_scalar_string($ex['saliente'] ?? ''),'none'),
        'hundido' => ce_sanitize_css_value(ce_scalar_string($ex['hundido'] ?? ''),'none'),
        'tipoPar' => in_array($ex['tipoPar'] ?? null, [0,1,2,3,4,'0','1','2','3','4'], true) ? (int)$ex['tipoPar'] : -1,
        'pesoTitulo' => ($ex['pesoTitulo'] ?? null) === 600 ? 600 : 700,
        'fontFamily' => ce_sanitize_font_family(ce_scalar_string($ex['fontFamily'] ?? '')),
        'googleFontUrl' => ce_sanitize_google_font_url(ce_scalar_string($ex['googleFontUrl'] ?? '')),
        'panelCss' => ce_sanitize_declarations(ce_scalar_string($ex['panelCss'] ?? ''), $allowedPanelProps),
        'cardCss' => ce_sanitize_declarations(ce_scalar_string($ex['cardCss'] ?? ''), $allowedCardProps),
        'hoverCss' => ce_sanitize_declarations(ce_scalar_string($ex['hoverCss'] ?? ''), $allowedCardProps),
        'actionCss' => ce_sanitize_declarations(ce_scalar_string($ex['actionCss'] ?? ''), $allowedActionProps),
        'bgDecorSvg' => ce_sanitize_svg(ce_scalar_string($ex['bgDecorSvg'] ?? '')),
        'thumbBaseCss' => ce_sanitize_declarations(ce_scalar_string($ex['thumbBaseCss'] ?? ''), $allowedThumbProps),
        'thumbBeforeCss' => ce_sanitize_declarations(ce_scalar_string($ex['thumbBeforeCss'] ?? ''), $allowedThumbProps),
        'thumbAfterCss' => ce_sanitize_declarations(ce_scalar_string($ex['thumbAfterCss'] ?? ''), $allowedThumbProps),
        'notasAdaptacion' => ce_clean_text(ce_scalar_string($ex['notasAdaptacion'] ?? ''), 600),
    ];

    $origenRaw = is_array($raw['origen'] ?? null) ? $raw['origen'] : [];
    $origen = [
        'tipo' => ce_clean_text(ce_scalar_string($origenRaw['tipo'] ?? 'captura'), 24),
        'url' => ce_clean_text(ce_scalar_string($origenRaw['url'] ?? ''), 300),
        'resumenVisual' => ce_clean_text(ce_scalar_string($origenRaw['resumenVisual'] ?? ''), 400),
    ];

    $theme = [
        'id' => $id,
        'nombre' => $nombre,
        'detalle' => $detalle,
        'descripcion' => $descripcion,
        'esquema' => $esquema,
        'tokens' => $tokens,
        'extras' => $extras,
        'origen' => $origen,
        'skillMarkdown' => trim(ce_scalar_string($raw['skillMarkdown'] ?? '')),
        'updatedAt' => date(DATE_ATOM),
    ];

    if (empty($extras['baseVisual'])) $theme = ce_wcag_adjust_theme($theme);
    if ($theme['skillMarkdown'] === '') {
        $theme['skillMarkdown'] = ce_build_skill_markdown($theme);
    }
    return $theme;
}

function ce_compile_theme_css(array $theme, bool $includeThumb = true): string
{
    $id = $theme['id'];
    $t = $theme['tokens'];
    $ex = $theme['extras'];
    $sel = '[data-ag-tema="' . $id . '"]';

    $bgValue = $t['--ag-bg'];
    if (!empty($ex['bgDecorSvg'])) {
        $encodedSvg = rawurlencode($ex['bgDecorSvg']);
        $bgValue = 'url("data:image/svg+xml,' . $encodedSvg . '") right -2vw top 3vh/min(760px,78vw) auto no-repeat,' . $bgValue;
    }

    $lines = [];
    $lines[] = $sel . '{';
    $lines[] = ' color-scheme:' . ($theme['esquema'] === 'light' ? 'light' : 'dark') . ';';
    $lines[] = ' --ag-bg:' . $bgValue . ';';
    foreach (['--ag-panel', '--ag-ink', '--ag-muted', '--ag-accent', '--ag-action', '--ag-action-ink', '--ag-line', '--ag-radio', '--ag-shadow'] as $tok) {
        $lines[] = ' ' . $tok . ':' . $t[$tok] . ';';
    }
    if (!empty($ex['fontFamily'])) {
        $lines[] = ' --ag-font:' . $ex['fontFamily'] . ';';
    }
    $lines[] = '}';

    if (!empty($ex['fontFamily'])) {
        $lines[] = $sel . ' body{' . 'font-family:var(--ag-font);}';
    }
    $zonas = [".topbar,.panel-head,.ag-cabecera", ".empty,.ag-tarjeta,.card", ".composer-footer,.panel-footer,.composer-actions", "textarea,.control,.mode-switch,.pc", ":where(button:not(.is-active):not(.btn-generate):not(.ag-accion):not([aria-pressed=true]))", ".examples button:nth-child(3n+1)", ".examples button:nth-child(3n+2)", ".examples button:nth-child(3n)", ".studio.panel-canvas:has(.empty)"];
    foreach ($zonas as $i => $selector) {
        $value = $ex['zonas'][$i] ?? '';
        if ($value !== '') $lines[] = $sel . ' body :is(' . $selector . '){--ag-panel:' . $value . ';}';
    }
    $titles = ['"Plus Jakarta Sans", sans-serif','"Playfair Display", Georgia, serif','"Space Grotesk", sans-serif','"Nunito", sans-serif','"Space Mono", monospace'];
    $pair = $ex['tipoPar'] ?? -1;
    if (is_int($pair) && isset($titles[$pair])) {
        $rules = <<<'CSS'
@S body,@S :is(input,textarea,select,p,button,.ag-accion){font-family:var(--ag-font)!important}
@S :is(p,input,textarea,select){font-size:16px;line-height:1.55}
@S :is(h1,h2,h3,#emptyTitle,.ag-titulo){font-family:@H!important;font-weight:@W!important;line-height:1.16!important;letter-spacing:-.02em!important}
@S :is(.subtitle,.overline,.eyebrow,.ag-etiqueta,.kicker,legend){font-family:var(--ag-font)!important;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em}
@S :is(button,.ag-secundario,.btn-secundario){font-weight:500}
@S :is(.ag-accion,.btn-primary,.primary,button[type=submit],.generate,.btn-generate){font-size:15px;font-weight:700}
@S :is(table,code,pre,output,.price,.precio,.counter,.count,button,input[type=number]){font-variant-numeric:tabular-nums}
CSS;
        $lines[] = str_replace(['@S','@H','@W'], [$sel,$titles[$pair],($ex['pesoTitulo'] ?? 700) === 600 ? '600':'700'], $rules);
    }
    if (!empty($ex['baseVisual'])) {
        $sel = '[data-ag-relieve="' . $id . '"]';
        if (empty($ex['volumen'])) return '';
        $lines = [$sel . '{--ag-shadow:' . $t['--ag-shadow'] . ';}'];
    }
    if (!empty($ex['volumen'])) {
        $lines[] = $sel . '{--ag-saliente:' . $ex['saliente'] . ';--ag-hundido:' . $ex['hundido'] . ';}';
        $surface = <<<'CSS'
html@S@S@S@S body :is(.ag-panel,.ag-tarjeta,.panel,.topbar,.card,.mt-placa){box-shadow:var(--ag-shadow)!important}
html@S@S@S@S body :is(button,.ag-accion,.ag-boton,.mt-accion,.mode-switch,.estilo-trigger,.pc){box-shadow:var(--ag-saliente)!important}
html@S@S@S@S body :is(button,.ag-accion,.ag-boton):hover:not(:disabled){box-shadow:var(--ag-shadow)!important}
html@S@S@S@S body :is(textarea,select,input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=hidden],[type=color]),.ag-campo,.empty,.mode-switch,.mt-orbita),html@S@S@S@S body :is(button,.ag-accion,.ag-boton):is(:active,.is-active,[aria-pressed=true],[aria-selected=true]):not(:disabled){box-shadow:var(--ag-hundido)!important}
html@S@S@S@S body :is(button:disabled,[aria-disabled=true]){box-shadow:none!important}
html@S@S@S@S body :is(button,input,textarea,select):focus-visible{outline:2px solid var(--ag-accent)!important;outline-offset:3px}
CSS;
        $lines[] = str_replace('@S', $sel, $surface);
    }
    if (!empty($ex['baseVisual'])) return implode("\n",$lines)."\n";
    if (!empty($ex['panelCss'])) {
        $lines[] = $sel . ' :is(.ag-panel,.ag-tarjeta,.vista,article.ag-panel){' . $ex['panelCss'] . ';}';
    }
    if (!empty($ex['cardCss'])) {
        $lines[] = $sel . ' .ag-tarjeta{' . $ex['cardCss'] . ';}';
    }
    if (!empty($ex['hoverCss'])) {
        $lines[] = '@media(hover:hover){' . $sel . ' :is(.ag-tarjeta,.tema):hover{' . $ex['hoverCss'] . ';}}';
    }
    if (!empty($ex['actionCss'])) {
        $lines[] = $sel . ' .ag-accion{' . $ex['actionCss'] . ';}';
    }

    if ($includeThumb) {
        $baseThumb = $ex['thumbBaseCss'] !== '' ? $ex['thumbBaseCss'] : ('background:' . $t['--ag-bg']);
        $lines[] = '.art.' . $id . '{' . $baseThumb . ';}';
        if (!empty($ex['thumbBeforeCss'])) {
            $lines[] = '.art.' . $id . ':before{' . $ex['thumbBeforeCss'] . ';}';
        } else {
            $lines[] = '.art.' . $id . ':before{width:54%;height:56%;left:16%;top:18%;border-radius:14px;background:' . $t['--ag-panel'] . ';border:1px solid ' . $t['--ag-line'] . ';box-shadow:' . $t['--ag-shadow'] . ';}';
        }
        if (!empty($ex['thumbAfterCss'])) {
            $lines[] = '.art.' . $id . ':after{' . $ex['thumbAfterCss'] . ';}';
        } else {
            $lines[] = '.art.' . $id . ':after{width:28%;height:22%;right:15%;bottom:18%;border-radius:999px;background:' . $t['--ag-action'] . ';}';
        }
    }

    return implode("\n", $lines) . "\n";
}

function ce_build_skill_markdown(array $theme): string
{
    $id = $theme['id'];
    $t = $theme['tokens'];
    $ex = $theme['extras'];
    $origen = $theme['origen']['url'] ?: $theme['origen']['tipo'];

    return "---\n"
        . "name: estilo-{$id}\n"
        . "description: \"Aplica el estilo {$theme['nombre']} ({$theme['detalle']}) mediante el Centro de Estilos o de forma autónoma.\"\n"
        . "---\n\n"
        . "# {$theme['nombre']}\n\n"
        . "{$theme['descripcion']}\n\n"
        . "- **Identificador:** `{$id}`\n"
        . "- **Esquema:** `{$theme['esquema']}`\n"
        . "- **Origen de extracción:** `{$origen}`\n"
        . ($theme['origen']['resumenVisual'] ? "- **Rasgos visuales:** {$theme['origen']['resumenVisual']}\n" : '')
        . "\n## Tokens CSS\n\n"
        . "| Token | Valor |\n|---|---|\n"
        . "| `--ag-bg` | `{$t['--ag-bg']}` |\n"
        . "| `--ag-panel` | `{$t['--ag-panel']}` |\n"
        . "| `--ag-ink` | `{$t['--ag-ink']}` |\n"
        . "| `--ag-muted` | `{$t['--ag-muted']}` |\n"
        . "| `--ag-accent` | `{$t['--ag-accent']}` |\n"
        . "| `--ag-action` | `{$t['--ag-action']}` |\n"
        . "| `--ag-action-ink` | `{$t['--ag-action-ink']}` |\n"
        . "| `--ag-line` | `{$t['--ag-line']}` |\n"
        . "| `--ag-radio` | `{$t['--ag-radio']}` |\n"
        . "| `--ag-shadow` | `{$t['--ag-shadow']}` |\n\n"
        . "## Tipografía y extras\n\n"
        . "- **Tipografía:** `{$ex['fontFamily']}`\n"
        . ($ex['googleFontUrl'] ? "- **Google Fonts:** `{$ex['googleFontUrl']}`\n" : '')
        . ($ex['notasAdaptacion'] ? "- **Notas de adaptación:** {$ex['notasAdaptacion']}\n" : '')
        . "\n## Receta CSS (`apps/centro-estilos/biblioteca/{$id}.css`)\n\n"
        . "```css\n" . ce_compile_theme_css($theme, false) . "```\n\n"
        . "## Integración y verificación\n\n"
        . "- Importar `{$id}.css` en `apps/centro-estilos/biblioteca/base.css` y registrar `{$id}` en `biblioteca/estilos.json`.\n"
        . "- Probar a 360, 390, 768 y 1440 px, foco visible, contraste WCAG AA y alternancia con Original.\n";
}
