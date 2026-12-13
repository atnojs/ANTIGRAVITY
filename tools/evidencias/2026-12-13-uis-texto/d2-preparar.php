<?php
/**
 * Envejece la copia del servidor a propósito: deja una caja de texto enorme y
 * marca el documento como «más reciente» para que la app ofrezca cargarlo.
 *
 * Uso: php -d extension=pdo_sqlite d2-preparar.php <docId>
 */
$docId = $argv[1] ?? '';
if ($docId === '') {
    fwrite(STDERR, "Falta el id del documento\n");
    exit(2);
}
$db = new PDO('sqlite:E:/ANTIGRAVITY/apps/unified-image-studio/storage/studio.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$stmt = $db->prepare('SELECT json FROM documents WHERE id = ?');
$stmt->execute([$docId]);
$row = $stmt->fetch();
if (!$row) {
    fwrite(STDERR, "No existe el documento $docId\n");
    exit(3);
}
$doc = json_decode((string)$row['json'], true);
$cambiadas = 0;
foreach ($doc['layers'] as &$layer) {
    if (($layer['type'] ?? '') === 'text') {
        $layer['w'] = 900;
        $layer['h'] = 300;
        $cambiadas++;
    }
}
unset($layer);
$doc['updatedAt'] = (int)round(microtime(true) * 1000) + 3600000;
$db->prepare('UPDATE documents SET json = ?, updated_at = ? WHERE id = ?')
   ->execute([json_encode($doc, JSON_UNESCAPED_UNICODE), time() + 3600, $docId]);
$db->prepare('UPDATE projects SET updated_at = ? WHERE doc_id = ?')
   ->execute([time() + 3600, $docId]);
echo "documento $docId preparado · capas de texto=$cambiadas · updatedAt=", $doc['updatedAt'], "\n";
