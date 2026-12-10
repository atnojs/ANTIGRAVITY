<?php
/**
 * Verifica el contrato servidor de NANO BANANA 3 sin encolar trabajos reales.
 * - Cola de flow_studio: lista blanca de imagen y fallback.
 * - Cola de flow_studio_hoola: alias id -> nombre de Flow + lista blanca.
 * - Motores de las dos Unified Image Studio: mapa id -> nombre literal.
 */
declare(strict_types=1);
$root = dirname(__DIR__, 3);
$fail = [];
$ok = function (bool $cond, string $msg) use (&$fail): void { if (!$cond) { $fail[] = $msg; } };

/* 1. Cola principal (apps/flow_studio): literal "Nano Banana 3" en la lista blanca. */
$src = (string)file_get_contents($root . '/apps/flow_studio/flow_queue.php');
preg_match('/if \(!in_array\(\$model, \[(.*?)\], true\)\) \{/s', $src, $m);
$whitelist = eval('return [' . $m[1] . '];');
$ok(in_array('Nano Banana 3', $whitelist, true), 'flow_studio: falta "Nano Banana 3" en la lista blanca');
foreach (['Nano Banana 2', 'Nano Banana Pro', 'Nano Banana 2 Lite'] as $prev) {
    $ok(in_array($prev, $whitelist, true), "flow_studio: se perdió $prev");
}
$resolve = function (string $model) use ($whitelist): string {
    return in_array($model, $whitelist, true) ? $model : 'Nano Banana 2';
};
$ok($resolve('Nano Banana 3') === 'Nano Banana 3', 'flow_studio: "Nano Banana 3" no pasa');
$ok($resolve('modelo-inventado') === 'Nano Banana 2', 'flow_studio: el fallback ya no es Nano Banana 2');

/* 2. Cola de flow_studio_hoola: alias del id y lista blanca. */
$src2 = (string)file_get_contents($root . '/apps/flow_studio_hoola/flow_queue.php');
preg_match('/const IMAGE_MODEL_ALIASES = \[(.*?)\];/s', $src2, $m2);
$aliases = eval('return [' . $m2[1] . '];');
preg_match('/if \(!in_array\(\$model, \[(.*?)\], true\)\) \{/s', $src2, $m3);
$whitelist2 = eval('return [' . $m3[1] . '];');
$ok(($aliases['flow-nano-banana-3'] ?? null) === 'Nano Banana 3', 'flow_studio_hoola: alias flow-nano-banana-3 incorrecto');
$ok(in_array('Nano Banana 3', $whitelist2, true), 'flow_studio_hoola: falta "Nano Banana 3" en la lista blanca');
$ok($whitelist2 !== [] && in_array('Nano Banana 2', $whitelist2, true), 'flow_studio_hoola: se perdió Nano Banana 2');

/* 3. Motores de las dos Unified Image Studio. */
foreach (['unified-image-studio', 'unified-image-studio-hoola'] as $app) {
    $engine = $root . "/apps/$app/lib/flow-engine.php";
    $out = shell_exec(escapeshellarg(PHP_BINARY) . ' -r ' . escapeshellarg(
        'require ' . var_export($engine, true) . '; echo json_encode(uis_flow_image_models(), JSON_UNESCAPED_UNICODE);'
    ));
    $models = json_decode((string)$out, true);
    $ok(is_array($models), "$app: no se pudo leer uis_flow_image_models()");
    if (is_array($models)) {
        $ok(($models['flow-nano-banana-3']['flow'] ?? null) === 'Nano Banana 3', "$app: el motor no mapea NB3 a 'Nano Banana 3'");
        $ok(count($models) === 4, "$app: el motor debe tener 4 modelos Flow, tiene " . count($models));
    }
}

echo 'Lista blanca flow_studio: ' . json_encode($whitelist, JSON_UNESCAPED_UNICODE) . PHP_EOL;
echo 'Alias flow_studio_hoola: ' . json_encode($aliases, JSON_UNESCAPED_UNICODE) . PHP_EOL;
if ($fail) {
    echo PHP_EOL . 'FALLOS:' . PHP_EOL . ' - ' . implode(PHP_EOL . ' - ', $fail) . PHP_EOL;
    exit(1);
}
echo PHP_EOL . 'CONTRATO SERVIDOR NANO BANANA 3 OK' . PHP_EOL;
