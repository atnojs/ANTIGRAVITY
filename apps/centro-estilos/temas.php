<?php
/**
 * Almacén híbrido de temas personalizados para Centro de Estilos.
 * - GET  ?action=list → lista pública de temas personalizados (JSON)
 * - GET  ?action=css  → hoja CSS compilada y sanitizada de todos los temas
 * - POST ?action=save → requiere sesión 'edicion'; valida y guarda tema
 * - POST ?action=delete → requiere sesión 'edicion'; elimina tema por id
 */
declare(strict_types=1);

require_once __DIR__ . '/lib-estilos.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);

function ce_temas_file(): string
{
    return ce_ensure_store_dir() . '/temas.json';
}

function ce_temas_lock()
{
    $handle = fopen(ce_ensure_store_dir() . '/temas.lock', 'c+');
    if ($handle === false) {
        ce_respond(500, ['success' => false, 'error' => 'No se pudo bloquear el almacén de temas.']);
    }
    return $handle;
}

function ce_load_temas_unlocked(): array
{
    $file = ce_temas_file();
    if (!is_file($file)) {
        return [];
    }
    return ce_read_archive('temas');
}

function ce_save_temas_unlocked(array $temas): void
{
    ce_replace_file(ce_temas_file(), array_values($temas));
}

function ce_read_archive(string $name): array
{
    $path = ce_ensure_store_dir() . '/' . $name . '.json';
    if (!is_file($path)) return [];
    $data = json_decode((string)file_get_contents($path), true);
    if (!is_array($data)) ce_respond(500, ['success'=>false,'error'=>'Copia ilegible. Se ha conservado el archivo.']);
    return $data;
}

function ce_replace_file(string $file, array $data): void
{
    $text = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $temp = $file . '.tmp.json';
    if (file_put_contents($temp, $text, LOCK_EX) !== strlen($text) || !rename($temp, $file)) {
        ce_respond(500, ['success'=>false,'error'=>'No se ha podido guardar la copia.']);
    }
}

function ce_archive_theme(array $theme): void
{
    $all = ce_read_archive('versiones');
    array_unshift($all, ['key'=>bin2hex(random_bytes(12)), 'fecha'=>gmdate('c'), 'tema'=>$theme]);
    ce_replace_file(ce_ensure_store_dir().'/versiones.json', array_slice($all,0,60));
}

// Asignar identidad dentro del bloqueo de escritura, incluso con dos pestañas abiertas.
function ce_independent_theme(array $theme, array $themes): array
{
    $ids = array_column($themes,'id');
    $names = array_map('strtolower',array_column($themes,'nombre'));
    if (!in_array($theme['id'],$ids,true) && !in_array(strtolower($theme['nombre']),$names,true)) return $theme;
    [$slug,$label] = match ($theme['extras']['volumen'] ?? 0) {
        1 => ['color3d','3D con mis colores'],
        2 => ['porcelana3d','Porcelana 3D'],
        default => ['copia','Copia']
    };
    $base = preg_replace('/-(color3d|porcelana3d|copia)(-[0-9]+)?$/D','',$theme['id']);
    $name = preg_replace('/ · (3D con mis colores|Porcelana 3D|Copia)( [0-9]+)?$/uD','',$theme['nombre']);
    for ($i=1; ; $i++) {
        $tail = '-'.$slug.($i===1?'':'-'.$i);
        $suffix = ' · '.$label.($i===1?'':' '.$i);
        $id = rtrim(substr($base,0,28-strlen($tail)),'-').$tail;
        $title = rtrim(ce_utf8_substr($name,40-strlen($suffix))).$suffix;
        if (!in_array($id,$ids,true) && !in_array(strtolower($title),$names,true)) break;
    }
    $theme['id']=$id;
    $theme['nombre']=$title;
    $theme['skillMarkdown']=ce_build_skill_markdown($theme);
    return $theme;
}

function ce_check_theme_name(array $themes, array $theme): void
{
    $name = trim($theme['nombre']);
    if ($name === '' || in_array(strtolower($name), ['original','aurora','órbita','Órbita','orbita','bruma','nácar','nacar'], true))
        ce_respond(400,['success'=>false,'error'=>'Elige otro nombre para el estilo.']);
    foreach ($themes as $other) {
        if ($other['id'] !== $theme['id'] && strcasecmp($other['nombre'], $name) === 0)
            ce_respond(409,['success'=>false,'error'=>'Ya hay un estilo con ese nombre.']);
    }
}

function ce_preferences(array $raw): array
{
    $invalid = static function (): never {ce_respond(400, ['success'=>false,'error'=>'Preferencias no válidas.']);};
    $id = static function ($s) use ($invalid): string {
        if (!is_string($s) || !preg_match('/^[a-z0-9_-]{1,80}$/D',$s)) $invalid();
        return $s;
    };
    $ids = static function ($v) use ($id,$invalid): array {
        if (!is_array($v) || !array_is_list($v) || count($v)>500) $invalid();
        return array_map($id,$v);
    };
    if (($raw['version']??0)!==1 || !is_array($raw['apps']??null) || !$raw['apps'] || count($raw['apps'])>500) $invalid();
    $apps=[];
    foreach ($raw['apps'] as $key=>$v) {
        $apps[$id((string)$key)]=['tema'=>$id($v['tema']??null),'off'=>$ids($v['off']??null)];
    }
    return ['version'=>1,'apps'=>$apps,'global'=>$id($raw['global']??null),'favoritos'=>$ids($raw['favoritos']??[])];
}

ce_install_json_error_handlers();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$action = strtolower(trim((string)($_GET['action'] ?? ($method === 'GET' ? 'list' : ''))));

if ($method === 'GET' && $action === 'list') {
    $lock = ce_temas_lock();
    flock($lock, LOCK_SH);
    $temas = ce_load_temas_unlocked();
    flock($lock, LOCK_UN);
    fclose($lock);

    $catalog = array_map(static function (array $t): array {
        return [
            'id' => $t['id'],
            'nombre' => $t['nombre'],
            'detalle' => $t['detalle'],
            'descripcion' => $t['descripcion'] ?? '',
            'esquema' => $t['esquema'] ?? 'dark',
            'tokens' => $t['tokens'] ?? [],
            'extras' => $t['extras'] ?? [],
            'origen' => $t['origen'] ?? [],
            'skillMarkdown' => $t['skillMarkdown'] ?? '',
            'updatedAt' => $t['updatedAt'] ?? '',
            'custom' => true,
        ];
    }, $temas);

    ce_respond(200, ['success' => true, 'temas' => $catalog, 'count' => count($catalog)]);
}

if ($method === 'GET' && $action === 'css') {
    $lock = ce_temas_lock();
    flock($lock, LOCK_SH);
    $temas = ce_load_temas_unlocked();
    flock($lock, LOCK_UN);
    fclose($lock);

    header('Content-Type: text/css; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');

    $out = "/* Temas personalizados del Centro de Estilos */\n";
    foreach ($temas as $t) {
        if (is_array($t) && !empty($t['id']) && !empty($t['tokens'])) {
            $out .= ce_compile_theme_css($t, true) . "\n";
        }
    }
    echo $out;
    exit;
}

if ($method !== 'POST') {
    ce_respond(405, ['success' => false, 'error' => 'Método no permitido.']);
}

ce_require_access_session();

$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody ?: '', true);
if (!is_array($body) || json_last_error() !== JSON_ERROR_NONE) {
    ce_respond(400, ['success' => false, 'error' => 'El cuerpo no contiene JSON válido.']);
}

$lock = ce_temas_lock();
if (!flock($lock, LOCK_EX)) {
    fclose($lock);
    ce_respond(500, ['success' => false, 'error' => 'No se pudo bloquear el almacén de temas.']);
}
$temas = ce_load_temas_unlocked();

if ($action === 'push') {
    $prefs=ce_preferences((array)($body['prefs']??[]));
    ce_replace_file(ce_ensure_store_dir().'/preferencias.json',$prefs);
    ce_respond(200,['success'=>true]);
}
if ($action === 'pull') {
    $prefs=ce_read_archive('preferencias');
    if (!$prefs) ce_respond(404,['success'=>false,'error'=>'Aún no existe una copia compartida.']);
    ce_respond(200,['success'=>true,'prefs'=>$prefs]);
}
if ($action === 'versions') {
    $versions=array_map(static fn($v)=>['key'=>$v['key'],'fecha'=>$v['fecha'],'nombre'=>$v['tema']['nombre'],'volumen'=>$v['tema']['extras']['volumen']??0],ce_read_archive('versiones'));
    ce_respond(200,['success'=>true,'versions'=>$versions]);
}
if ($action === 'rename') {
    foreach ($temas as $i=>$t) {
        if ($t['id']!==($body['id']??'')) continue;
        if ($t['nombre']!==($body['previo']??'')) ce_respond(409,['success'=>false,'error'=>'El estilo cambió. Actualiza la página.']);
        $next=$t;
        $next['nombre']=ce_clean_text(ce_scalar_string($body['nombre']??''),40);
        ce_check_theme_name($temas,$next);
        $next['updatedAt']=gmdate('c');
        $next['skillMarkdown']=ce_build_skill_markdown($next);
        ce_archive_theme($t);
        $temas[$i]=$next;
        ce_save_temas_unlocked($temas);
        ce_respond(200,['success'=>true,'nombre'=>$next['nombre']]);
    }
    ce_respond(404,['success'=>false,'error'=>'Estilo no encontrado.']);
}
$restoreOriginal = $action === 'restore';
if ($restoreOriginal || $action === 'recover') {
    $found=null;
    foreach (ce_read_archive('versiones') as $v) {
        if ($v['key']===($body['key']??null)) { $found=$v['tema']; break; }
    }
    if (!$found) ce_respond(404,['success'=>false,'error'=>'Versión no disponible.']);
    $body=['tema'=>$found];
    $action=$restoreOriginal?'update':'create';
}

if (in_array($action,['save','create','update'],true)) {
    $candidate = is_array($body['tema'] ?? null) ? $body['tema'] : $body;
    $tema = ce_sanitize_theme_payload($candidate);

    if ($action==='create' || $action==='save') $tema=ce_independent_theme($tema,$temas);
    if ($action==='update' && !$restoreOriginal && !in_array($tema['id'],array_column($temas,'id'),true))
        ce_respond(409,['success'=>false,'error'=>'El estilo ya no existe. Usa Guardar como nuevo.']);
    ce_check_theme_name($temas,$tema);
    $existing = array_search($tema['id'],array_column($temas,'id'),true);
    if ($existing!==false) ce_archive_theme($temas[$existing]);
    elseif (count($temas)>=40) ce_respond(409,['success'=>false,'error'=>'Hay 40 temas. Elimina uno antes de añadir otro.']);
    $temas = array_values(array_filter($temas, static fn(array $item): bool => ($item['id'] ?? '') !== $tema['id']));
    array_unshift($temas, $tema);


    ce_save_temas_unlocked($temas);
    flock($lock, LOCK_UN);
    fclose($lock);

    ce_respond(200, [
        'success' => true,
        'tema' => $tema,
        'css' => ce_compile_theme_css($tema, true),
        'count' => count($temas),
    ]);
}

if ($action === 'delete') {
    $id = ce_sanitize_id((string)($body['id'] ?? ''));
    if ($id === '') {
        flock($lock, LOCK_UN);
        fclose($lock);
        ce_respond(400, ['success' => false, 'error' => 'Falta el identificador del tema.']);
    }

    $next = [];
    $deleted = false;
    foreach ($temas as $item) {
        if (($item['id'] ?? '') === $id) {
            ce_archive_theme($item);
            $deleted = true;
            continue;
        }
        $next[] = $item;
    }

    if ($deleted) {
        ce_save_temas_unlocked($next);
    }
    flock($lock, LOCK_UN);
    fclose($lock);

    ce_respond($deleted ? 200 : 404, [
        'success' => $deleted,
        'deleted' => $deleted ? 1 : 0,
        'error' => $deleted ? null : 'No existe un tema personalizado con ese identificador.',
    ]);
}

flock($lock, LOCK_UN);
fclose($lock);
ce_respond(400, ['success' => false, 'error' => 'Acción no válida.', 'validActions' => ['list', 'css', 'save', 'delete']]);
