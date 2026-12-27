---
name: edicion-en-copia
description: Para cualquier modificación de una app o web existente de ANTIGRAVITY, trabajar y validar en una copia aislada hasta que Antonio apruebe expresamente actualizar el original.
---

# Edición en copia y aprobación del original

Regla permanente para todos los modelos, agentes, automatizaciones y sesiones de ANTIGRAVITY. Se aplica al editar una app o web existente, incluidos texto, estilos, errores urgentes, funciones, backend, datos, configuración y recursos compartidos. Prevalece sobre las órdenes generales de publicar, desplegar o verificar en producción. Una creación desde cero queda fuera si no cambia nada que use una aplicación existente.

**Única excepción.** Antonio puede pedir expresamente trabajar directamente en el original para un encargo concreto. Registra esa indicación y limita la excepción al alcance indicado. Haz el respaldo antes de la primera escritura y mantén los controles de seguridad, calidad, verificación y recuperación. La excepción no se hereda.

## 1. Identificar y proteger

- Antes de escribir, identifica ruta, URL, revisión, cambios locales y versión desplegada del original. Registra en privado el estado inicial de archivos y dependencias, incluidos archivos sin seguimiento relevantes. Conserva los cambios ajenos. Si no puedes determinar la base correcta, detén la parte afectada.
- Busca una copia pendiente del mismo encargo y reutilízala. Si no existe, crea una copia funcional en una ubicación independiente, sin sobrescribir otra. No dupliques el repositorio ni crees ramas o worktrees por este procedimiento. No uses enlaces que escriban en el original. Si la aplicación sirve solo de referencia para otro producto, permanece intacta incluso al aprobar el nuevo producto.
- Mantén fuera de la raíz pública los respaldos, secretos, registros y datos reales. Guarda una ficha privada del encargo con original, base, copia, URL, versión probada, estado y evidencia. Reanuda desde ella al cambiar de modelo o sesión. Si falta evidencia de aprobación, conserva el original intacto.

## 2. Editar y probar únicamente la copia

- Dirige a la copia todos los cambios, scripts, compilaciones, migraciones y pruebas. Revisa rutas absolutas, archivos compartidos, API, bases de datos, historial, subidas, sesiones, cookies, almacenamiento del navegador, cachés y service workers. Usa un origen separado y recursos de prueba con datos ficticios o anonimizados. Desactiva envíos, pagos, tareas y efectos externos reales. Si falta aislamiento, bloquea la operación afectada e informa del motivo.
- Verifica que la copia reproduce el punto de partida. Ejecuta las pruebas funcionales y visuales pertinentes, también en móvil, y el control independiente de calidad vigente. Comprueba con evidencia que el original, sus datos y su URL siguen como estaban. Investiga diferencias sin restaurar a ciegas ni descartar cambios de terceros.
- Facilita a Antonio una **URL de pruebas operativa**, identificada como copia, con versión y pasos concretos para comprobar el cambio. Usa una vista previa local accesible para Antonio o un entorno protegido. No expongas una copia privada en la raíz pública. Si la URL no es accesible, indica el bloqueo y mantén intacto el original.
- Antes de la aprobación solo se permite publicar la copia aislada cuando sea seguro. Una vista previa local puede quedar sin commit ni push. Antes de cualquier push comprueba el conjunto completo de commits salientes y el efecto del despliegue. Si también cambiaría el original, no lo ejecutes.

## 3. Esperar la decisión de Antonio

Entrega la vista previa como **pendiente de aprobación** y pregunta «¿Apruebas pasar esta versión de la copia al original?». Espera. Una petición inicial de edición, un PASS técnico, el silencio o una valoración favorable sin autorización de traslado no bastan. Una respuesta afirmativa inequívoca a esa pregunta sí basta. No vuelvas a pedir la misma aprobación.

Cada corrección se hace en la misma copia. Vuelve a verificarla, identifica la nueva versión y enséñala. Una autorización anterior no cubre cambios posteriores. Si Antonio descarta la propuesta, no toques el original. No elimines trabajo del usuario.

## 4. Aplicar solo la versión aprobada

1. Vincula la aprobación al encargo y a la versión exacta mostrada. Compara de nuevo original y copia con los estados registrados. Si la base o la versión cambiaron, reconcilia en la copia, valida y solicita aprobación del resultado actualizado.
2. **Antes de modificar el original**, guarda fuera de la web y de Git un respaldo recuperable de la versión vigente, con los datos y la configuración afectados. Comprueba su integridad y define cómo revertir el cambio. Si el respaldo falla, no continúes.
3. Traslada únicamente el cambio aprobado. Conserva secretos, datos vivos, historial y configuración de producción. Excluye datos ficticios, rutas provisionales y ajustes de prueba. Verifica el diff y ejecuta los controles de calidad y publicación por rutas explícitas. Ningún agente adquiere permisos de merge o despliegue adicionales.
4. Comprueba la URL original, el flujo cambiado y las funciones sensibles sin introducir datos de prueba en producción. Si falla, detén el despliegue y revierte solo los cambios propios con la versión verificada, sin pisar datos recientes. Informa del resultado y de cualquier bloqueo. Conserva el respaldo y registra la revisión final.
