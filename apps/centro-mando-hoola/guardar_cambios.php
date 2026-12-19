<?php
// Copia Hoola: guardado con la contraseña centralizada de edición y estado en
// ficheros PHP con guarda, para que los enlaces del panel no sean descargables.
define('CENTRO_MANDO_ESTADO', true);
header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

function responder(int $estadoHttp, array $carga): never
{
    http_response_code($estadoHttp);
    echo json_encode($carga, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

// Recibir datos
$input = file_get_contents('php://input');
if (empty($input)) {
    responder(400, ['success' => false, 'error' => 'No se recibieron datos.']);
}

$data = json_decode($input, true);
if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
    responder(400, ['success' => false, 'error' => 'El cuerpo de la petición no es válido.']);
}

// Misma contraseña centralizada que usa validar_password.php.
require_once dirname(__DIR__, 2) . '/auth/lib.php';
$password = isset($data['password']) && is_string($data['password']) ? $data['password'] : '';
if (!au_autorizado('edicion', $password)) {
    responder(403, ['success' => false, 'error' => 'Contraseña incorrecta o sesión caducada.']);
}

// Validar estructura de datos
if (!isset($data['columns']) || !is_array($data['columns'])) {
    responder(400, ['success' => false, 'error' => 'Estructura de datos incorrecta.']);
}
$background = isset($data['background']) && is_string($data['background']) ? $data['background'] : '';

// Guardar en archivo
try {
    $nuevo_estado = [
        'background' => $background,
        'columns' => $data['columns'],
        'ultima_actualizacion' => date('Y-m-d H:i:s')
    ];
    $ruta_archivo = __DIR__ . '/estado_nueva_pestaña.php';
    $contenido = "<?php\n"
        . "if (!defined('CENTRO_MANDO_ESTADO')) { http_response_code(404); exit; }\n"
        . 'return ' . var_export($nuevo_estado, true) . ";\n";

    // Un despliegue de Hostinger puede haber recreado el fichero con otro
    // propietario o sin permisos de escritura para PHP: se fuerza antes de
    // intentar escribir.
    if (file_exists($ruta_archivo)) {
        @chmod($ruta_archivo, 0666);
    }

    // Sistema de Backups Redundantes
    $dir_backups = __DIR__ . '/copias_estado_nueva_pestaña';
    if (!is_dir($dir_backups)) {
        mkdir($dir_backups, 0777, true);
    }

    // 1. Guardar el backup persistente estático (siempre actualizado)
    $ruta_backup_estatico = $dir_backups . '/estado_nueva_pestaña_backup.php';

    // ¿El estado cambió respecto al último guardado? Sólo entonces se crea una
    // copia nueva con timestamp: así la rotación conserva historial de verdad y
    // no se agota con guardados que no cambiaban nada.
    $estado_canonico = json_encode(
        ['background' => $background, 'columns' => $data['columns']],
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    $es_nuevo = true;
    if (file_exists($ruta_backup_estatico)) {
        $previo = include $ruta_backup_estatico;
        if (is_array($previo) && isset($previo['columns'])) {
            $previo_canonico = json_encode(
                [
                    'background' => isset($previo['background']) ? $previo['background'] : '',
                    'columns' => $previo['columns']
                ],
                JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
            );
            $es_nuevo = ($previo_canonico !== $estado_canonico);
        }
    }

    if (file_put_contents($ruta_backup_estatico, $contenido, LOCK_EX) === false) {
        throw new RuntimeException('No se pudo escribir la copia estática.');
    }
    @chmod($ruta_backup_estatico, 0666);

    // 2. Guardar backup histórico con timestamp (sólo si hay cambios reales)
    if ($es_nuevo) {
        $timestamp = date('Ymd_His');
        $ruta_backup_historico = $dir_backups . '/estado_nueva_pestaña_' . $timestamp . '.php';
        if (file_put_contents($ruta_backup_historico, $contenido, LOCK_EX) === false) {
            throw new RuntimeException('No se pudo escribir la copia histórica.');
        }
        @chmod($ruta_backup_historico, 0666);
    }

    // 3. Rotación de copias (mantener las últimas 60)
    $max_copias = 60;
    $patron = $dir_backups . '/estado_nueva_pestaña_*.php';
    $archivos = glob($patron);
    
    // Excluir el backup estático de la lista de rotación
    $archivos_historicos = array_filter($archivos, function($archivo) {
        return basename($archivo) !== 'estado_nueva_pestaña_backup.php';
    });

    if (count($archivos_historicos) > $max_copias) {
        // Ordenar por tiempo de modificación (más antiguos primero)
        usort($archivos_historicos, function($a, $b) {
            return filemtime($a) - filemtime($b);
        });
        
        // Eliminar excedentes
        $a_eliminar = count($archivos_historicos) - $max_copias;
        for ($i = 0; $i < $a_eliminar; $i++) {
            @unlink($archivos_historicos[$i]);
        }
    }
    
    // El fichero principal se escribe AL FINAL. Si fallara (permisos, disco) el
    // trabajo ya está en la copia de seguridad y load_state.php la restaura en
    // la siguiente carga, en lugar de perderse como pasaba antes.
    $bytes = @file_put_contents($ruta_archivo, $contenido, LOCK_EX);
    $principal_escrito = ($bytes !== false);
    if ($principal_escrito) {
        @chmod($ruta_archivo, 0666);
    }

    $respuesta = [
        'success' => true,
        'aviso' => $principal_escrito ? null : 'No se pudo escribir el estado directamente, pero se guardó la copia de seguridad y se restaurará al recargar la página.'
    ];
    responder(200, $respuesta);
    
} catch (Throwable $e) {
    error_log('[centro-mando-hoola] Error al guardar: ' . $e->getMessage());
    responder(500, ['success' => false, 'error' => 'No se pudieron guardar los cambios. Inténtalo de nuevo.']);
}
