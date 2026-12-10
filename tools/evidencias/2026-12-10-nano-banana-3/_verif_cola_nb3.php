<?php
// Comprueba, sobre el flow_queue.php REAL, el mapeo id -> nombre de Flow y la
// lista blanca de modelos de imagen. No toca la cola ni encola nada.
$path = $argv[1];
$src = file_get_contents($path);
$fail = [];
$ok = function (bool $cond, string $msg) use (&$fail) { if (!$cond) { $fail[] = $msg; } };

// 1) IMAGE_MODEL_ALIASES tal cual está en el archivo.
preg_match('/const IMAGE_MODEL_ALIASES = \[(.*?)\];/s', $src, $m);
$aliases = eval('return [' . $m[1] . '];');

$ok(($aliases['flow-nano-banana-3'] ?? null) === 'Nano Banana 3', "alias flow-nano-banana-3 incorrecto: " . var_export($aliases['flow-nano-banana-3'] ?? null, true));
$ok(($aliases['flow-nano-banana-2'] ?? null) === 'Nano Banana 2', 'se rompió el alias de Nano Banana 2');
$ok(($aliases['flow-nano-banana-pro'] ?? null) === 'Nano Banana Pro', 'se rompió el alias de Nano Banana Pro');
$ok(($aliases['flow-nano-banana-2-lite'] ?? null) === 'Nano Banana 2 Lite', 'se rompió el alias de Nano Banana 2 Lite');

// 2) Lista blanca del bloque de imagen, extraída de la línea real.
preg_match("/if \(!in_array\(\\\$model, \[(.*?)\], true\)\) \{/s", $src, $w);
$whitelist = eval('return [' . $w[1] . '];');
$ok(in_array('Nano Banana 3', $whitelist, true), 'Nano Banana 3 no está en la lista blanca');
foreach (['Nano Banana 2', 'Nano Banana Pro', 'Nano Banana 2 Lite'] as $prev) {
    $ok(in_array($prev, $whitelist, true), "se perdió $prev de la lista blanca");
}

// 3) Simulación del camino real: id del navegador -> nombre que recibe el worker.
$resolve = function (string $id) use ($aliases, $whitelist): string {
    $model = $aliases[$id] ?? $id;
    if (!in_array($model, $whitelist, true)) { $model = 'Nano Banana 2'; }
    return $model;
};
$ok($resolve('flow-nano-banana-3') === 'Nano Banana 3', 'flujo: flow-nano-banana-3 no llega como "Nano Banana 3"');
$ok($resolve('flow-nano-banana-2-lite') === 'Nano Banana 2 Lite', 'flujo: Lite cambió');
$ok($resolve('modelo-inventado') === 'Nano Banana 2', 'el fallback ya no es Nano Banana 2');

echo "Alias: " . json_encode($aliases, JSON_UNESCAPED_UNICODE) . PHP_EOL;
echo "Lista blanca de imagen: " . json_encode($whitelist, JSON_UNESCAPED_UNICODE) . PHP_EOL;
echo "flow-nano-banana-3 -> '" . $resolve('flow-nano-banana-3') . "'" . PHP_EOL;

if ($fail) { echo PHP_EOL . "FALLOS:" . PHP_EOL . ' - ' . implode(PHP_EOL . ' - ', $fail) . PHP_EOL; exit(1); }
echo PHP_EOL . "COLA OK" . PHP_EOL;
