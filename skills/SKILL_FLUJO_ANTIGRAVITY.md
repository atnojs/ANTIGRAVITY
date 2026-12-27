---
name: flujo-antigravity
description: Al crear o editar apps y webs en ANTIGRAVITY, resolver consultas de API, medir referencias visuales y revisar habilidades externas desde cualquier agente de PRINCIPAL.
---

# Herramientas comunes de desarrollo

Para cualquier edición de app o web existente, aplica primero `skills/SKILL_EDICION_EN_COPIA.md`. Usa las herramientas sobre la copia aislada. Espera la aprobación expresa de Antonio para trasladar la versión probada al original y verifica antes el respaldo. Solo su petición expresa de edición directa permite omitir la copia y la espera.

Activa solo el paso que corresponda al encargo. Lee antes las reglas de AGENTS.md, claude.md, skills/INDEX.md y tools/memoria/MEMORIA.md. Este procedimiento complementa las fichas de creación, edición, calidad y publicación.

## Alcance y comprobación

Trabaja desde la raíz de ANTIGRAVITY en PRINCIPAL con la cuenta del proyecto. El lanzador local `node tools/flujo-agentes.mjs estado` comprueba la instalación de Design DNA, la versión de NVIDIA SkillSpector y las dos herramientas de Context7. No necesita que el cliente tenga soporte MCP ni PowerShell 7. El primer uso en una sesión nueva o después de una actualización es el momento de comprobarlo. Si falla un componente conserva los demás. No descargues ni reinstales paquetes automáticamente.

## Selección del procedimiento

1. **API o dependencia dudosa.** Consulta la versión usada en el proyecto. Si están disponibles las herramientas MCP de Context7, usa primero `resolve-library-id` y después `query-docs`. Si el cliente no las ofrece, ejecuta desde la terminal los dos comandos siguientes, sustituyendo el ejemplo por la consulta real. Elige el ID de la fuente correcta que devolvió la búsqueda. Solo se envían consultas públicas, sin información del proyecto, código privado, claves ni rutas.

   ```text
   node tools/flujo-agentes.mjs buscar gsap "matchMedia cleanup"
   node tools/flujo-agentes.mjs docs /greensock/gsap "matchMedia cleanup"
   ```

   Contrasta la versión y prueba en navegador. Si faltan red, cuota o cobertura, utiliza documentación oficial verificable y deja constancia del límite. Aplica la sección de consultas de SKILL_CREATIVE_WEB_APP_ARCHITECT.md.

2. **Referencia visual disponible.** Sigue SKILL_RECREAR_DESDE_REFERENCIA.md. Captura el mismo estado y viewport antes y después. Pasa rutas absolutas locales entre comillas y guarda el JSON nuevo en una carpeta privada por encargo. Ejemplos con nombres ficticios:

   ```text
   node tools/flujo-agentes.mjs medir referencia.png medida.json
   node tools/flujo-agentes.mjs comparar resultado.png medida.json
   ```

   Un 2 indica diferencia de paleta. Revisa las desviaciones, la adaptación a la marca y la composición en pantalla. El color no valida el diseño completo. Si no hay medidor, utiliza CSS y comparación visual y declara qué no se midió.

3. **Alta o actualización de una habilidad externa.** Antes de activarla o ejecutar su contenido, sigue SKILL_estandarizador-skills-antigravity.md y usa `node tools/flujo-agentes.mjs revisar "ruta-de-la-candidata"`. Analiza la carpeta completa fuera de los directorios activos. Sin LLM, OSV aún puede recibir nombres y versiones de paquetes. Para material confidencial exige entorno sin salida y datos locales, o deja la incorporación pendiente. Un 2 bloquea la incorporación. Un 0 permite únicamente revisión humana. Si falta el lanzador, el procedimiento alternativo en PowerShell 7 está en la ficha. Ante cualquier fallo, omisión o duda, no actives la habilidad.

Los errores técnicos devuelven 1. Conserva evidencias privadas y comunica qué comprobaste. Las herramientas viven en el perfil local de PRINCIPAL, fuera de Git. Un modelo remoto sin acceso al equipo solo puede seguir el procedimiento hasta el límite de sus permisos. Nunca afirmes que una prueba se ejecutó basándote en la mera presencia de la ficha.
