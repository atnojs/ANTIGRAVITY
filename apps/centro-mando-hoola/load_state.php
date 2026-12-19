<?php
/**
 * Estado del panel "Nueva Pestaña" · copia Hoola.
 *
 * El estado vivo y las copias se guardan como ficheros PHP que devuelven un
 * array y llevan guarda contra acceso directo. Así no dependen de que el
 * hosting despliegue un .htaccess para no filtrar los enlaces del panel.
 * Siguen fuera de Git y se generan en el servidor.
 *
 * Este endpoint:
 *   1. Devuelve el estado para la app (mismo contrato de siempre).
 *   2. Se auto-repara: si la copia de seguridad es más reciente que el estado
 *      principal, restaura este desde ella.
 *   3. Con ?copias=1 devuelve la lista de copias disponibles (solo lectura).
 *   4. Con ?copia=<archivo> devuelve el contenido de una copia para restaurarla.
 */
define('CENTRO_MANDO_ESTADO', true);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

$ruta_archivo = __DIR__ . '/estado_nueva_pestaña.php';
$dir_copias   = __DIR__ . '/copias_estado_nueva_pestaña';
$ruta_backup  = $dir_copias . '/estado_nueva_pestaña_backup.php';
$sin_fecha    = '0000-00-00 00:00:00';

/** Lee un estado PHP guardado por la app y lo valida. Devuelve null si no sirve. */
function leer_estado($ruta)
{
    if (!is_file($ruta)) {
        return null;
    }
    try {
        $datos = include $ruta;
    } catch (Throwable $e) {
        error_log('[centro-mando-hoola] Estado ilegible: ' . $e->getMessage());
        return null;
    }
    if (!is_array($datos) || !isset($datos['columns']) || !is_array($datos['columns'])) {
        return null;
    }
    return $datos;
}

/** Genera un fichero PHP de estado con guarda contra peticiones directas. */
function texto_estado_php(array $datos)
{
    return "<?php\n"
        . "if (!defined('CENTRO_MANDO_ESTADO')) { http_response_code(404); exit; }\n"
        . 'return ' . var_export($datos, true) . ";\n";
}

/** Fecha de última actualización declarada dentro del propio estado. */
function fecha_estado($datos)
{
    global $sin_fecha;
    return !empty($datos['ultima_actualizacion']) ? (string) $datos['ultima_actualizacion'] : $sin_fecha;
}

/** Resumen legible de un estado (para el listado de copias). */
function resumen_estado($datos)
{
    $paneles = 0;
    $enlaces = 0;
    $nombres = [];
    foreach ($datos['columns'] as $columna) {
        if (empty($columna['tools']) || !is_array($columna['tools'])) {
            continue;
        }
        foreach ($columna['tools'] as $item) {
            if (!empty($item['isPanelHeader'])) {
                $paneles++;
                $nombres[] = isset($item['name']) ? (string) $item['name'] : '';
                // Los enlaces de un panel viven anidados dentro de él.
                if (!empty($item['tools']) && is_array($item['tools'])) {
                    $enlaces += count($item['tools']);
                }
            } else {
                $enlaces++;
            }
        }
    }
    return ['paneles' => $paneles, 'enlaces' => $enlaces, 'nombres' => $nombres];
}

// --- 1. Auto-reparación: la copia del servidor manda si es más reciente ------
// Se compara la fecha declarada DENTRO del JSON, nunca el mtime: un despliegue
// reescribe el fichero principal y le pondría la fecha de hoy.
$principal = leer_estado($ruta_archivo);
$respaldo  = leer_estado($ruta_backup);

if ($respaldo !== null && fecha_estado($respaldo) > fecha_estado($principal)) {
    @copy($ruta_backup, $ruta_archivo);
    @chmod($ruta_archivo, 0666);
    $principal = $respaldo;
}

// --- 2. Copia individual para el botón Restaurar (solo lectura) --------------
if (isset($_GET['copia'])) {
    $archivo = basename((string) $_GET['copia']);
    $ruta = realpath($dir_copias . '/' . $archivo);
    $dir_real = realpath($dir_copias);
    $permitido = $archivo !== ''
        && str_starts_with($archivo, 'estado_nueva_pestaña_')
        && str_ends_with($archivo, '.php')
        && $dir_real !== false
        && $ruta !== false
        && dirname($ruta) === $dir_real
        && is_file($ruta);

    if (!$permitido) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Copia no encontrada.']);
        exit;
    }
    $datos = leer_estado($ruta);
    if ($datos === null) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'La copia no tiene un formato válido.']);
        exit;
    }
    echo json_encode($datos, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// --- 3. Listado de copias disponibles (solo lectura) -------------------------
if (isset($_GET['copias'])) {
    $copias = [];
    $archivos = is_dir($dir_copias) ? glob($dir_copias . '/estado_nueva_pestaña*.php') : [];
    foreach ($archivos as $archivo) {
        $datos = leer_estado($archivo);
        if ($datos === null) {
            continue;
        }
        $copias[] = array_merge([
            'archivo' => basename($archivo),
            'fecha'   => fecha_estado($datos),
            // El backup estático es siempre el estado vigente (load_state.php lo
            // repara desde ahí cuando el principal se queda atrás).
            'actual'  => basename($archivo) === 'estado_nueva_pestaña_backup.php',
        ], resumen_estado($datos));
    }
    usort($copias, function ($a, $b) {
        return strcmp($b['fecha'], $a['fecha']);
    });
    echo json_encode(['success' => true, 'copias' => $copias], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// --- 4. Estado para la app ---------------------------------------------------
if ($principal === null) {
    // Semilla: el estado inicial viaja en estado_inicial.php. Se siembra una
    // sola vez y, si el sistema de ficheros lo permite, se deja también la
    // copia estática. Si no se puede escribir, ?copias=1 no la listará hasta
    // que un guardado real la cree.
    if (is_file(__DIR__ . '/estado_inicial.php')) {
        $semilla = require __DIR__ . '/estado_inicial.php';
        if (is_array($semilla) && isset($semilla['columns']) && is_array($semilla['columns'])) {
            if (empty($semilla['ultima_actualizacion'])) {
                $semilla['ultima_actualizacion'] = date('Y-m-d H:i:s');
            }
            $texto = texto_estado_php($semilla);
            @file_put_contents($ruta_archivo, $texto, LOCK_EX);
            @chmod($ruta_archivo, 0666);

            if (!is_dir($dir_copias)) {
                @mkdir($dir_copias, 0777, true);
            }
            $bytes_backup = @file_put_contents($ruta_backup, $texto, LOCK_EX);
            if ($bytes_backup !== false && $bytes_backup > 0) {
                @chmod($ruta_backup, 0666);
            }

            $principal = $semilla;
            $respaldo = $semilla;
        }
    }
    if ($principal === null) {
        if (file_exists($ruta_archivo) || $respaldo !== null) {
            // Existe algo, pero no es JSON válido: mejor avisar que mostrar el panel
            // vacío y arriesgarse a que un guardado borre el estado bueno.
            http_response_code(500);
            echo json_encode(['error' => 'El estado del panel no tiene un formato válido']);
            exit;
        }
        // Instalación nueva: todavía no hay nada guardado.
        echo json_encode([
            'background' => '',
            'columns' => []
        ]);
        exit;
    }
}

echo json_encode($principal, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
