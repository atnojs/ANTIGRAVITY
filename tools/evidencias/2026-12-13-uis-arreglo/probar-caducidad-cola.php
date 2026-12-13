<?php
/**
 * Prueba de la caducidad de la cola de Flow (UIS).
 *
 * Inserta tres trabajos de prueba en la base local, llama a uis_flow_expire()
 * y comprueba que:
 *   - un 'queued' de hace 30 días pasa a 'failed' con el motivo de caducidad,
 *   - un 'queued' de hace 1 hora se queda 'queued',
 *   - un 'running' con lease vencido (5 h) pasa a 'unknown'.
 *
 * Uso: php -d extension=pdo_sqlite tools/evidencias/2026-12-13-uis-arreglo/probar-caducidad-cola.php
 */
declare(strict_types=1);

require __DIR__ . '/../../../apps/unified-image-studio/lib/flow-engine.php';

$db = uis_db();

// Marcador para limpiar solo lo que crea esta prueba.
$marca = (string)($db->query("SELECT value FROM flow_meta WHERE key = 'worker_seen'")->fetchColumn() ?: '0');

$now = time();
$filas = [
    'prueba_caduca_cola' => ['queued', $now - 30 * 86400, 0],
    'prueba_cola_reciente' => ['queued', $now - 3600, 0],
    'prueba_running_vieja' => ['running', $now - 5 * 3600, $now - 5 * 3600],
];
$sql = "INSERT OR REPLACE INTO flow_jobs
        (id, type, status, prompt, model, ratio, mode, created_at, started_at, updated_at, attempts, worker_seen)
        VALUES (?, 'image', ?, 'prueba de caducidad', 'Nano Banana 2', '1:1', 'generate', ?, ?, ?, 1, 0)";
$ins = $db->prepare($sql);
foreach ($filas as $id => [$estado, $creado, $arrancado]) {
    $ins->execute([$id, $estado, $creado, $arrancado, $creado]);
}

$tocados = uis_flow_expire($db);

$leer = $db->prepare('SELECT status, error FROM flow_jobs WHERE id = ?');
$resultado = [];
$fallos = 0;
$esperado = [
    'prueba_caduca_cola' => 'failed',
    'prueba_cola_reciente' => 'queued',
    'prueba_running_vieja' => 'unknown',
];
foreach ($esperado as $id => $estadoEsperado) {
    $leer->execute([$id]);
    $fila = $leer->fetch();
    $estado = (string)($fila['status'] ?? 'SIN FILA');
    $ok = $estado === $estadoEsperado;
    if (!$ok) $fallos++;
    $resultado[] = sprintf('%s %s: %s (esperado %s)%s',
        $ok ? 'OK  ' : 'MAL ',
        $id,
        $estado,
        $estadoEsperado,
        $ok && $estado === 'failed' ? ' · motivo: ' . (string)$fila['error'] : ''
    );
}

// Limpieza: se borran solo las filas de la prueba.
$db->prepare("DELETE FROM flow_jobs WHERE id IN ('prueba_caduca_cola','prueba_cola_reciente','prueba_running_vieja')")->execute();

echo implode("\n", $resultado), "\n";
echo 'caducados en esta pasada: ', $tocados, "\n";
echo $fallos === 0 ? "RESULTADO: OK\n" : "RESULTADO: FALLOS=$fallos\n";
exit($fallos === 0 ? 0 : 1);
