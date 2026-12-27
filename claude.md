# Instrucciones del proyecto para Claude Code

## Regla universal de edición de apps y webs existentes

Todos los agentes aplican `skills/SKILL_EDICION_EN_COPIA.md` antes de cualquier cambio, por pequeño que sea.
Trabaja y corrige en una copia funcional con datos aislados. Entrega la URL de pruebas y espera a que
Antonio apruebe expresamente pasar esa versión al original. Antes de tocarlo, verifica un respaldo
recuperable. Solo una petición expresa de Antonio de editar directamente el original permite omitir
la copia y la espera en ese encargo. Esta regla prevalece sobre toda instrucción de publicación automática.

En creación y edición de apps/webs, consultas de bibliotecas y altas de habilidades externas,
aplica también `skills/SKILL_FLUJO_ANTIGRAVITY.md`. Es el procedimiento compartido por los agentes
de PRINCIPAL para Context7, Design DNA y SkillSpector, con alternativa local sin cliente MCP.

## Reglas fijas del usuario (2026-10-25)

1. **Buscar siempre en el PC de red.** Si el usuario pide buscar algo «en el PC» (o
   «en el ordenador», «dónde está», «encuentra», «mira a ver»), la búsqueda se hace en
   `\\Principal` y en sus rutas de trabajo: `\\Principal\e\ANTIGRAVITY`,
   `\\Principal\e\ANTIGRAVITY\apps`, `\\Principal\e\ANTIGRAVITY\webs`, `…\skills`,
   etc. No empezar por el disco local (`C:\...`) salvo que el usuario lo pida.
2. **Leer todas las skills antes de tocar cualquier archivo.** Antes de crear,
   editar, mover, renombrar o borrar un archivo —aquí o en el equipo local— hay que
   haber leído **todas** las skills de `skills/` (los 28 `SKILL_*.md`), no solo la que
   parezca aplicable. Solo después se toca el archivo. Vale también para cambios de
   memoria y documentación.
3. **Todo documento generado se guarda SIEMPRE en `D:\Descargas`.** Cualquier
   documento, hoja, presentación, PDF, imagen o ZIP que generes para el usuario se
   guarda —o se copia al terminar, si se trabajó en otra ruta— en `D:\Descargas`, y al
   entregarlo se indica esa ruta. (2026-11-06)

## Memoria del proyecto (leer al empezar)

La memoria operativa vive en `tools/memoria/` (versionada, protegida por `.htaccess`):

- `MEMORIA.md` — índice y reglas de uso. **Empieza por aquí.**
- `entorno.md` — la máquina, rutas, herramientas y sus limitaciones.
- `mapa.md` — estructura del repo, herramientas existentes e índice tarea → skill.
- `errores.md` — errores ya cometidos, con causa y solución: consúltalo **antes** de repetir un camino.
- `errores-historicos.md` — 40 fallos resueltos rescatados de Hermes, cron y backups.
- `credenciales.md` — dónde vive cada clave, quién la usa y qué está expuesto (solo rutas).
- `produccion.md` — qué está publicado y desde cuándo (foto fechada).
- `recetas.md` — comandos verificados que funcionan en este equipo.
- `decisiones.md` — decisiones tomadas y su porqué: no las reviertas sin motivo.
- `pendientes.md` — lo abierto, con el siguiente paso concreto.
- `bitacora.md` — qué se hizo cada día y con qué commit.

**Obligación:** al terminar cualquier tarea que aporte algo replicable, y **siempre** que
cometas un error y lo resuelvas, añade la entrada correspondiente en esa carpeta antes de
dar la tarea por terminada (plantilla en `MEMORIA.md`). Nunca escribas valores de claves ni
contraseñas: solo dónde viven.

El contenido canónico de las skills vive en:

```text
skills/
```

`.claude/skills/<nombre>/SKILL.md` son solo **punteros** (conservan el front matter para
que se descubran por su descripción): al abrir uno, lee el archivo `skills/<archivo>.md`
que indica y aplícalo tal cual. No dupliques el contenido en el puntero.

El `AGENTS.md` de la raíz es el índice de entrada para los agentes que leen ese nombre de archivo
(entre ellos los workers del superagente, que no leen `claude.md`). Resume las reglas de este
fichero y añade dos operativas que aquí se dan por sabidas: escenificar con `git add -A -- <rutas>`
(nunca `git add .`) y dejar pruebas solo en `tools/`. Si discrepa, manda `claude.md` y se corrige
`AGENTS.md`.

**Antes de tocar cualquier archivo, lee TODAS las skills de `skills/`** (regla 2 del
usuario, arriba) y después aplica al encargo las que correspondan, además de
`autocalidad-90`.

## Gate de calidad obligatorio: `autocalidad-90`

**Antes de generar o editar cualquier cosa** —archivo, app, web, documento, hoja, presentación, imagen, datos, configuración, script o publicación— carga y aplica la skill **`autocalidad-90`**. No es opcional y no admite excepciones por prisa, por ser un cambio pequeño ni por costumbre.

- Todo agente que interviene se autoevalúa con la rúbrica A1–A10 y evidencia reproducible antes de entregar.
- Un verificador independiente (otro subagente o contexto separado) reproduce la evidencia y emite PASS o REWORK. Nadie se supervisa a sí mismo.
- **Suelo de calidad 90,0/100**: total truncado ≥ 90,0, ninguna nota < 7,0, criterios críticos A1–A6 ≥ 9,0 y cero defectos bloqueantes/mayores/medios.
- Sin PASS, el trabajo continúa; si no se puede verificar, se declara BLOCKED. Nunca se entrega «casi» ni «con reservas».
- Para generar o editar **webs o apps**, la skill carga el protocolo completo `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md` y se aplica junto a `crear` y `maestra-produccion-antigravity`.

## Skill maestra (cárgala SIEMPRE para crear o editar apps/webs)

### autocalidad-90

Puerta de calidad OBLIGATORIA antes de generar o editar cualquier artefacto. Fija la autoevaluación de todos los roles, la verificación independiente, el umbral 90,0, el rework hasta PASS y el BLOCKED. Para webs/apps aplica el protocolo completo `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md`. Cárgala en cualquier tarea de creación o edición, no solo en apps.

### crear

Puerta de entrada ÚNICA para crear o editar cualquier app/web del proyecto. Fija las reglas OBLIGATORIAS (estilo hoola, imágenes con OpenAI image 2, selectores de calidad + formato + resolución, historial en servidor, proxy.php, diseño responsive, commit+push) y llama a las skills de detalle según haga falta. Úsala en cuanto la tarea sea "crea una app/web…", "haz una herramienta…", "edita / mejora / añade / cambia X en esta app".

## Skills de detalle y apoyo

### analista-visual-pro

Úsala para el análisis visual hiperpreciso de una imagen: describirla, clonarla o extraer su prompt.

### arquitecto-backend-php-hostinger

Úsala cuando haya que configurar un proxy PHP seguro para llamadas a APIs de IA en Hostinger o proteger claves API.

### auditor-lighthouse-accesibilidad

Úsala de forma obligatoria como control de calidad técnico final antes de dar por completado un desarrollo o edición web.

### brainstorming-pro

Úsala para generar opciones creativas con criterio (nombres, hooks, formatos, enfoques) y obtener una recomendación clara.

### capturas-verificacion

Úsala en toda creación, edición o revisión con efecto visual: mide la geometría real en Chrome (anchos, líneas, desbordes, recortes), guarda la comparativa antes/después y **entrega el resultado con capturas de pantalla** en la respuesta. El resultado visual se enseña, no se describe.

### cirujano-codigo-produccion

Úsala siempre que haya que corregir, mejorar o refactorizar código existente sin destruir lo que ya funciona.

### director-orquestador-multiagente

Úsala cuando sea necesario coordinar tareas, dividir trabajo entre agentes, gestionar dependencias, crear archivos de control, usar locks o estructurar un flujo multiagente.

### estandarizador-skills-antigravity

Úsala cuando se solicite crear un nuevo skill reutilizable o convertir un procedimiento en instrucciones estructuradas.

### history-server

Úsala para dar historial persistente mediante PHP en Hostinger.

### planificacion-pro

Úsala para convertir una idea en un plan ejecutable por fases, con checklist, riesgos y entregables.

### publicar-git

Úsala para publicar cambios autorizados mediante commit aislado, push y comprobación de la versión servida. La vista previa local de una edición pendiente queda exenta. Publicar una copia nunca autoriza cambiar el original.

### style-guide-antigravity

Úsala para aplicar el estilo hoola/relatos (cian #00D0D0 + verde #26C626, Electrolize, glassmorphism) a una app o web.

### superagente-antigravity

Úsala cuando llegue trabajo por GitHub (issue, comentario o PR que mencione al agente) o cuando haya que instalar, arrancar o diagnosticar el superagente: triaje filtro → router → workers, ticket, rama `agent/<ticket>`, PR en draft sin merge, gate `autocalidad-90` y límites de atención. Runbook y estado: `tools/superagent/`.

## Reglas críticas del proyecto

- **Ninguna entrega sin PASS de `autocalidad-90`.** Cualquier creación o edición (aunque sea de un archivo suelto) lleva autoevaluación y verificación independiente; si el resultado queda por debajo de 90,0 o queda una mejora asequible, no se entrega: se corrige o se declara BLOCKED. No se admite «aprobado con reservas».
- **Comprueba SIEMPRE que la app funciona como debe EN UN NAVEGADOR antes de dar nada por terminado.** Recorre el flujo completo del usuario en Chrome, no basta con leer el código, ni con el diff, ni con comprobar el HTML servido: clics, navegación, formularios, subida, **descarga y generación de ficheros (.json incluidos)**, errores, consola y recarga. Una descarga se da por buena solo cuando el fichero aparece en disco y su contenido es válido. No afirmes que algo funciona sin haberlo probado en el entorno que realmente lo ejecutará.
- **Comprueba SIEMPRE que se ha seguido al pie de la letra la skill maestra** (`skills/SKILL_MAESTRA.md`, con sus Fases 4 y 5, y `skills/SKILL_CREAR.md`) y repasa su checklist de salida. Si un paso obligatorio no se ha cumplido, no lo maquilles: dilo y complétalo antes de entregar.
- **Distingue la vista previa de la entrega en producción.** Antes de la aprobación presenta la copia y espera. Para cerrar una publicación autorizada, comprueba que `git log --oneline origin/main..HEAD` está vacío, el estado de los archivos del encargo y la versión servida mediante tamaño, hash o marcador.
- Las imágenes se generan/editan SIEMPRE con OpenAI image 2 (`gpt-image-2`, calidad `low`, identificador `openai-image-2-low`).
- El estilo es SIEMPRE hoola/relatos: cian `#00D0D0` + verde `#26C626`, tipografía Electrolize, glassmorphism.
- Todo lo que se cree o edite debe ser RESPONSIVE (se ve y funciona bien en móvil, tablet y escritorio).
- Las apps que generen/editen imagen deben llevar selectores de calidad + formato (AR) + resolución (512/1024/2048/4096).
- El historial es SIEMPRE persistente en el servidor mediante PHP en Hostinger.
- No reescribas archivos completos desde cero si ya existen archivos del usuario. Modifica únicamente los bloques necesarios.
- Antes de editar código, lee y comprende el archivo original.
- Conserva las funcionalidades, rutas, nombres de archivos, IDs, clases y funciones existentes salvo petición expresa.
- No introduzcas dependencias nuevas salvo que sean necesarias y estén justificadas.
- No insertes claves API reales en archivos compartidos, documentación, ejemplos o código frontend.
- Si detectas una clave API expuesta, avisa de que debe revocarse y regenerarse.
- En proyectos web, revisa accesibilidad básica: contraste, atributos `alt`, `loading="lazy"`, foco visible y estados de carga.
- Haz commit y push según `publicar-git` para cambios autorizados. En ediciones pendientes de aprobación, solo se puede publicar una copia segura y aislada. La prueba local queda exenta. El webhook de Hostinger despliega automáticamente.
- Trabaja sobre `main` en `E:\ANTIGRAVITY`. La copia de prueba de una app no implica duplicar el repositorio. No crees ramas, worktrees ni segundos checkouts salvo la excepción documentada del superagente.
- Si por alguna razón abres una rama o un worktree, bórralos al terminar la tarea y publica siempre en `main`.
- **Excepción documentada, solo para el superagente:** sus PR salen de ramas `agent/<ticket>`, remotas y efímeras, creadas en un checkout aislado **fuera** del repo (`E:\_superagent\work\<ticket>`). Las mergea una persona con squash, nunca el agente, y se borran al mergear. Prohibido el worktree dentro de `E:\ANTIGRAVITY`: el repo de trabajo no aloja copias.
- El repositorio se despliega en la RAÍZ PÚBLICA de Hostinger: **cualquier archivo versionado es accesible por web**. Nunca versiones scripts de prueba ni herramientas de desarrollo; déjalas en `tools/`, que está protegida por `.htaccess`.
- Prioriza soluciones prácticas, seguras y fáciles de aplicar.
