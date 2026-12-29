## 2026-12-29 — Flow Studio v2: Órbita como tercera piel sin tocar Aurora ni Original

- **Decisión:** el selector de estilos es compartido, pero en las pieles preexistentes (Aurora y Original) conserva el aspecto, tamaño y tipografía del botón que sustituye (Aurora 32px/11px Arial 700, 116,70px; ≤600 28px/10px, 97,03px; Original 32,5px/11px Instrument Sans 400, 108,23px; menú a 12px; en Aurora el rótulo «Aurora / 01» sigue oculto). El mínimo de texto ≥0,875rem y los objetivos táctiles de 44px de la skill `estilo-orbita` se aplican solo a la piel nueva Órbita. El rótulo del estilo activo se actualiza allí donde ya era visible (Original y el interior del botón desplegable).
- **Por qué:** instrucción expresa de Antonio («DEJA EL ESTILO AURORA COMO ESTABA»); el encargo era añadir un estilo, no rediseñar los existentes. Antonio eligió Aurora como estilo por defecto.
- **Cómo se comprueba:** cajas y estilos calculados de `#cambiar-estilo` en `antes-root` frente a la candidata; regresión visual congelada (`tools/evidencias/2026-12-29-flow-studio-orbita/regresion-aurora-original.json`: Aurora 393 con 0 píxeles cambiados fuera del botón); `verificar-orbita.cjs` incluye las comprobaciones del botón compacto; `verificar-produccion.cjs` 23/23.
- **Lección:** no aplicar los mínimos de una skill de estilo nuevo a controles compartidos con pieles existentes; encapsular las reglas bajo el `data-estilo` nuevo o replicar los tokens del tema anterior. Una vista previa local editada repetidamente necesita `no-store` o nombres nuevos para que no se vea una versión cacheada.

## 2026-12-27 — Capturas ampliables con la rueda del ratón (apps y visor de DSH)

- **Decisión:** toda captura o imagen que se enseñe a Antonio debe poder abrirse en un visor que permita ampliar y reducir con la rueda del ratón (1×–8×, anclado al cursor), arrastrar para moverse y volver al 100 % con doble clic o reduciendo al mínimo. No se entregan capturas que solo se vean a un tamaño fijo sin posibilidad de ampliarlas.
- **Por qué:** petición expresa de Antonio (2026-12-27): «cuando entro a ver las capturas se ven a medias porque no se pueden ampliar. quiero poder aumentar sus tamaños con el scroll del ratón. añádelo a tu memoria».
- **Implementación:** en apps/webs se mantiene el visor canónico con `lightbox-zoom.js` (rueda, arrastre, pellizco, reset). En el visor de imágenes de DSH (`ImageLightbox` de `dsh-client-ui-primitives`, sin zoom) se instaló el plugin local `@local/image-wheel-zoom`; también convierte la rueda normal en zoom en la vista previa lateral de imágenes. Fuente y README: `E:\herramientas\dsh-bundles\image-wheel-zoom`. El plugin está enlazado en el perfil `desktop` y activo en `list_bundles`.
- **Verificación:** prueba propia en Chrome real sobre la misma estructura del visor: 9/9 PASS (rueda, límites, arrastre, doble clic, reenvío a la vista lateral y limpieza); `plugin_manager install_bundle` devolvió `application: applied`. La comprobación visual en la ventana abierta de DSH quedó pendiente porque el permiso de control CUA no se concedió; si no se ve al instante, recargar la ventana (Ctrl+R).
- **Consecuencia:** antes de entregar capturas, comprobar que el visor aplicable tiene zoom con rueda. Si una app no lo tiene, añadirlo antes de presentar la captura; si se entregan en el chat, usar el plugin de DSH o un visor HTML equivalente.

## 2026-12-27 — Enlaces varios: favorito público de un clic, sin contraseña

- **Decisión:** en `apps/enlaces_varios`, la estrella de favorito está visible en lectura y un clic guarda o quita el favorito vía `api.php?action=favorite` sin login, sin modal y sin modo edición. `favorite` es pública y solo toca `favorite` de un vídeo existente (y su carpeta si sale de Favoritos); `save`, `cover` y `upload_thumb` siguen exigiendo sesión de edición.
- **Por qué:** petición expresa de Antonio: «quiero clicar y que el enlace ya esté en favoritos, sin editar, sin poner contraseñas, o sea clicar y listo». La alternativa con desbloqueo por contraseña se descartó.
- **Consecuencia:** cualquier visitante con el enlace puede marcar o desmarcar favoritos (escrituras y backups); el resto de la biblioteca sigue protegida. No añadir rate limit ni login a `favorite` sin nueva petición expresa.
- **Verificación:** PASS independiente 98,0; 71/71 propias, 45/45 API + 115/115 Chrome; producción 29/29 (favorito real marcado y restaurado) y Lighthouse producción 100/100/100/100. Commit `dd12e9ea`. Evidencias en `tools/evidencias/2026-12-27-enlaces-varios-favoritos/`.

## 2026-12-21 — TrickVault: cabecera y guía centradas de 560 px; CTA «Genera imagen» protagonista

- **Decisión:** tras el PASS 95,6 de la piel Aurora, se reduce muchísimo la huella de la cabecera y la guía: `max-width:560px` y centradas, 48/46 px de alto en escritorio, iconos 30 px, título 14 px y guía 13,5 px. El CTA «Genera imagen» se agranda (195,6×48 px, 15 px, borde 2 px, halo exterior de doble capa y foco visible; 178,5×46 y 14 px en móvil). En 390/360 los campos conservan el ancho útil y reducen altura. La revisión vive en `estilo-enlaces.20261221a.css`, enlazado desde `index.html`; la ruta anterior se conserva como fallback de caché. Se añade pastilla oscura a «Actualizado…» porque el nuevo flujo lo dejaba sobre una zona más clara.
- **Por qué:** petición expresa del usuario («esos 2 campos mucho más pequeños y centrados. dale más importancia al boton de generar imagen») y confirmación de que Aurora siga siendo el estilo por defecto. El nombre nuevo del CSS evita la caché `HIT` antigua que Hostinger seguía sirviendo en la ruta `20261220a` pese al commit.
- **Verificación:** PASS independiente **96,2** de la versión `87a6f832` (`tools/evidencias/2026-12-21-trickvault-cabecera-compacta/VERIFICACION-INDEPENDIENTE.md`); 39/39 local, 13/13 producción, cabecera 6/6+6/6, botón Original 6/6, 20/20 geometrías, contraste 48/48 y descarga JSON válida. El PASS anterior de `452cb220` no se reutiliza.

## 2026-12-21 — TrickVault: piel Aurora «Estilo Enlaces Varios»

- **Decisión:** `apps/trickvault` conserva `app.css` y añade después `estilo-enlaces.20261220a.css` (id `aurora-theme`) y `estilo-enlaces.20261220a.js`: dos canvas con semilla 879 + estrellas, marco 1590/97vh/radio 20, Arial, cristal `--aurora-glass`, `--fc` por grupo, degradado 115° con sombra interior al 50 % para contraste, tarjetas de radio 13/blur 11, hover 3D de carpeta y −3 px en enlaces, rejilla 5/3/2/1 a 1050/861/700. Aurora es el estilo por defecto (clave `trickvault.estilo`); el selector permite volver a Original sin tocar datos ni filtros. En Original el botón «Ver aurora» queda fijo arriba a la derecha (16 px escritorio/tablet, 10,4 px móvil).
- **Por qué:** petición expresa del usuario de aplicar `SKILL_ESTILO_ENLACES_VARIOS` y de situar el botón de Aurora arriba a la derecha en Original. `.category-card` se mapea a carpeta y `.trick-card` a enlace interior; no se importan API, datos ni lógica de la biblioteca de referencia.
- **Accesibilidad:** `<main>`, `role=heading aria-level=1`, iconos decorativos `aria-hidden` y nombre accesible de carpeta por su contenido visible; contraste de textos medido contra fondo renderizado (48/48 con p05+mediana).
- **Verificación:** gate `autocalidad-90`: PASS independiente **95,6** (`tools/evidencias/2026-12-20-trickvault-enlaces-varios/VERIFICACION-INDEPENDIENTE.md`), 39/39 local, 13/13 producción, 6/6 botón Original, 20/20 geometrías, descarga JSON válida y 51/51 imágenes reales. Lighthouse producción 69/100/96/100 escritorio y 35/100/96/100 móvil; rendimiento <90 y `nested-interactive` en edición son limitaciones preexistentes. Commits `2c26fa65`, `2783e404` y `452cb220`; hashes servidos = HEAD.

## 2026-12-20 — flow_studio_hoola_v2: piel Aurora «Estilo Enlaces Varios» con selector

- **Decisión:** la app conserva sus capas CSS previas y añade después `estilo-enlaces.20261220a.css` (id `aurora-theme`) y `estilo-enlaces.20261220a.js`: fondo de 2 canvas con semilla 879 + estrellas, marco 1590/97vh/radio 20, cristal `--aurora-glass`, Arial, degradado 115° solo en activos/principal, tarjetas de radio 13 con hover 3D y botón `#cambiar-estilo` en la fila de título. Aurora es el estilo por defecto; la preferencia `flow_studio_hoola_v2.estilo` recuerda Original/Aurora y con storage bloqueado funciona en la sesión.
- **Por qué:** petición expresa de Antonio de aplicar la skill `SKILL_ESTILO_ENLACES_VARIOS` a esta copia. Se adapta la geometría al compositor de 400 px: 3 columnas en 1400+ y 861–1080, 2 en 1081–1399 y 701–860, 1 hasta 700. El pie sticky móvil lleva base opaca bajo el mismo cristal para no transparentar el cuerpo, y el tramo de 2 columnas amplía el padding del lienzo para que el giro de 3° no recorte el borde.
- **Verificación:** gate `autocalidad-90`: REWORK R1 87,0 → correcciones D1/D2 → **PASS independiente 95,5** con los hashes de `tools/evidencias/2026-12-20-flow-studio-enlaces-varios/VERIFICACION-INDEPENDIENTE.md`; 25/25 interacción, 5/5 extra, 4/4 correcciones, 12 anchos sin scroll, Lighthouse producción 100/100/100/100. Commit `364f2c41`; el HTML/CSS/JS servidos coinciden por SHA-256 con lo verificado. Evidencias en `tools/evidencias/2026-12-20-flow-studio-enlaces-varios/`.

## 2026-12-19 — Regla de trabajo en apps/webs: leer skills primero y commit + push automático a main

- **Decisión:** al crear o editar cualquier app o web en `E:\ANTIGRAVITY`, leer primero las skills de `skills/` (`claude.md`, `SKILL_MAESTRA.md`, `SKILL_AUTOCALIDAD_90.md`, `SKILL_GIT_PUBLICAR.md`, `SKILL_VERIFICACION_PLAYWRIGHT.md`, etc.) y, tras verificar, ejecutar el commit aislado (`tools/commit-aislado.ps1`) y `git push origin main` por defecto sin preguntar antes en el chat.
- **Por qué:** petición expresa de Antonio (2026-12-19): evitar omisiones del protocolo del repo y publicar directamente en `main` tras cada cambio de app/web.
- **Nota operativa del entorno:** si el agente se abre **sin workspace activo** en Antigravity, los comandos de terminal sobre `E:\ANTIGRAVITY` salen del sandbox y la plataforma muestra un diálogo de confirmación en inglés aunque el usuario dé permiso por chat. Abrir `E:\ANTIGRAVITY` como workspace activo evita ese bloqueo.

## 2026-12-13 — flow_studio_hoola_v2: piel editorial, cian primario y menta de estado

- **Decisión:** la copia usa la piel del `flow_studio_design_system.md` y las capturas: obsidiana `#0B1016`, paneles `#121922`, **cian `#22D3EE` como acción principal**, menta `#34D399` para «PC conectado», ámbar para bloqueos, coral/ámbar solo en el humo de fondo; Instrument Serif (marca y títulos de obra), Instrument Sans (UI) y Spline Sans Mono (metadatos).
- **Por qué:** el `.md` se contradice (en la prosa dice esmeralda primario, pero el YAML dark y las cinco capturas usan cian). Manda lo que se ve: cian para acciones, menta para estado. El fondo pasa de WebGL violeta a tres capas CSS de humo (18–26 s) como pide el apartado de movimiento.
- **Alcance:** solo piel; estructura, IDs y JS funcional intactos. Topbar completa, panel izquierdo 400 px, galería a 3 columnas en ≥1400, acciones fijas al pie en móvil.
- **Verificación:** 1440/390 sin desbordes, consola limpia, Lighthouse 100/100/100/100. Commit `7f7c5689`.

## 2026-12-13 — flow_studio_hoola_v2: Nano Banana 3 por defecto, con los 14 formatos

- **Decisión:** en la copia `apps/flow_studio_hoola_v2` el modelo por defecto es `flow-nano-banana-3` (gratis en Flow) y su selector de formato habilita los 14 AR; el resto de modelos Flow mantiene 5 y los de API, 10.
- **Por qué:** petición expresa de Antonio tras comprobar en la UI de Flow que NB3 ofrece 8:1, 4:1, 21:9, 1:8, 1:4, etc. Es una excepción local a la regla «Flow Lite por defecto», no un cambio de política global.
- **Backend:** `flow_queue.php` valida el formato según el modelo y responde 400 en vez de remapear a 1:1; el worker ya tiene `IMAGE_RATIOS_NB3` en `flow_provider/configure.py`.
- **Verificación:** desplegable con 14 activos y 8:1 seleccionable en producción; al pasar a Lite quedan 5 y cae a 1:1. Commit `2cf0535b`.

## 2026-12-05 — Historial de Decorar Habitación: orden por fecha real, no por orden de estilo

- **Decisión:** el historial de `apps/decorar_habitacion` se ordena por la imagen más reciente de cada estilo (`latestTs()`) y, dentro de cada estilo, de más nueva a más antigua; no por el orden fijo de `ROOM_CONFIG` ni por el primer elemento del array.
- **Por qué:** el usuario pidió «que lo último generado sea lo primero en el historial». El servidor devuelve `createdAt` ISO y el comparador anterior restaba cadenas (`NaN`), así que el orden no cambiaba.
- **Contrapartida:** un estilo con una imagen vieja pero muchas nuevas sube por la más reciente; es el comportamiento pedido. Las fechas inválidas se tratan como `0` (van al final), no como «ahora».
- **Verificación:** `tools/evidencias/2026-12-05-decorar-habitacion-orden/` (banco local con antes/después, DOM de producción contra la API y PASS 97,0 del verificador).

## 2026-11-21 — Movi Transfer: servidor Node local, no app PHP/Hostinger

- **Decisión:** la app para pasar archivos móvil ↔ PC es un servidor **Node local** en `apps/movi-transfer/` (página servida en `:8099`, bandeja en `_inbox/`). No lleva `proxy.php`, `history.php` ni `history_store/` porque Node no se ejecuta en Hostinger: el backend tiene que correr en el PC del usuario.
- **Por qué:** el objetivo es transferir por la Wi-Fi de casa sin instalar nada en el móvil. LocalSend obligaría a instalar app en el teléfono; un servidor propio en Node (cero dependencias) hace el trabajo con el navegador y deja los archivos en disco.
- **Contrapartida:** es HTTP sin cifrar y sin autenticación (sólo red local, documentado). La copia del repo se publica en la raíz de Hostinger, así que la carpeta lleva un `.htaccess` que la deniega y la bandeja está ignorada por git. El arranque automático es opcional (acceso en Inicio), no una tarea programada: `schtasks` está denegado en este equipo.
- **Alternativa descartada:** PWA con service worker; el navegador exige HTTPS (o localhost) para instalarla y aquí se sirve por IP en HTTP.
- **Verificación:** ver `bitacora.md` 2026-11-21 (API 32/32, UI 22/22, axe 0 violaciones, acceso de red desde WSL).

## 2026-11-03 — ANTONIO: C: solo sistema y programas; los datos, fuera

- **Decisión:** en el PC ANTONIO, C: queda reservado para Windows y programas. Todo dato —proyectos, descargas, fotos, Docker/WSL, cachés grandes y copias— vive fuera de C:, para poder formatear C: sin perder nada. Al instalar software nuevo, elegir siempre su carpeta de datos fuera de C:.
- **Por qué:** petición expresa de Antonio (2026-11-03): «en C: solo quiero los programas, el resto de datos los quiero en otra ubicación por si tengo que formatear C: no perder datos».
- **Mapa de discos (manda la etiqueta, no la letra; las letras cambian al cambiar hardware):** Sistema (C:, 540 GB, Kingston NV2) · Datos (D:, WD Red 4 TB, serie WX82D6FXMJAQ) · Externo (E:, ST500LT012 465 GB, serie W3P6AS1P) · Trabajo (F:, 390 GB, misma NVMe que C:) · BACKUP (R:, WD Red 4 TB, serie WD-WCC7K1TZUN5N).
- **Dependencia crítica:** la tarea «Servidor - copia de seguridad» ejecuta `F:\Docker\backup\copiar.ps1` y escribe en `R:`. Tras cualquier cambio de hardware, reasignar las letras para que esas rutas sigan siendo válidas.
- **Pendiente:** C: está al 78 % (117 GB libres) y Trabajo (F:) vacío con 389 GB en el mismo NVMe: mover ahí Docker/WSL y las cachés grandes cuando el equipo esté estable.
- **Hardware:** pendiente de montar i5-12400 + Asus Prime B760M-A D4-CSM en el ANTONIO (pedido 14102-7ADF3R, 03/11/2026). Nunca volver a un CPU de 2 hilos.
- **Verificación:** etiquetas puestas y comprobadas en Explorer el 2026-11-03; discos identificados por número de serie con `Get-Volume`/`Get-Disk`, no por letra.

## 2026-11-01 — Descargas: archivar con la herramienta, no a mano

- **Decisión:** archivar las descargas por mes se hace con `tools/descargas/archivar-mes.ps1` (o los `.cmd` de doble clic), no con un proceso manual ni con el circuito largo de verificación. Mueve cada archivo suelto a la carpeta de **su** mes por `LastWriteTime`, deja sueltos los del mes en curso y no toca carpetas.
- **Por qué:** el 2026-11-01 el traslado real tardó 3,7 s, pero el proceso alrededor se fue a ~30 min y encima metió en octubre 24 archivos que no eran de octubre. Antonio lo rechazó expresamente: «no puedes tardar media hora para crear una carpeta y meter 100 archivos».
- **Alcance:** operación determinista y con hash por archivo; se verifica con el propio recuento del script y un listado. El circuito completo de autocalidad vuelve a reservarse a artefactos (apps, webs, documentos, imágenes).
- **Verificación:** banco de pruebas en `%TEMP%` (5 archivos de 2019/2026, colisión de nombre, mes en curso intacto) y ejecución real sobre `D:\Descargas`: 0,05 s, 0 movidos (todo era de noviembre), 461 en `2026-10_Octubre`.

## 2026-10-29 — Descargas: watchdog por tarea programada y estado del PC visible

- **Decisión:** el worker se arranca con `iniciar-worker.vbs` (supervisor con log) y la tarea programada `DescargasWorkerWatchdog` lo revive cada 5 minutos; la web muestra un chip con el estado del PC y la cola usa «Esperando al PC» cuando está desconectado.
- **Por qué:** el fallo no fue de descarga sino de un proceso muerto sin aviso; el watchdog cubre la muerte del supervisor y el chip elimina la ambigüedad para el usuario. El disparador «al iniciar sesión» exige elevación (`Acceso denegado`), por eso la tarea usa «una vez» + repetición indefinida; el arranque al entrar en Windows lo sigue haciendo el acceso directo de Inicio.
- **Contrapartida:** la tarea solo se instala/actualiza ejecutando `tools\descargador\instalar-watchdog.ps1` en el PC (no viaja con el despliegue web).
- **Verificación:** prueba de caída real (worker+supervisor muertos → 1 worker + 1 supervisor en 3 s, sin duplicados), estado offline reproducido y **PASS 95,2/100** del verificador independiente.

## 2026-10-28 — dibujo_lineas_copia arranca con FLOW · NANO BANANA 2

- **Decisión:** el modelo por defecto de `apps/dibujo_lineas_copia` es `flow-nano-banana-2`, por petición expresa de Antonio (2026-10-28).
- **Por qué:** es gratis (se genera en el PC), es el motor preferente de la app y evita gasto de API en el caso de uso principal.
- **Alcance:** solo esa app. El resto del proyecto mantiene `openai-image-2-low` por la política vigente; no se tocó `POLITICA_modelos-imagen.md`, ni el catálogo, ni las demás apps.
- **Contrapartida:** sin PC/Flow conectado el trabajo se queda en cola y el pill lo avisa («PC sin conexión»); el usuario puede cambiar a un modelo directo con un clic.

## 2026-10-28 — dibujo_lineas_copia usa la cola de flow_studio en vez de crear otra

- **Decisión:** los modelos Flow de `apps/dibujo_lineas_copia` llaman por URL relativa a la cola pública de `apps/flow_studio` (`request`/`status`/`img`/`ping`), atendida por `FlowStudioWorker` y `E:\herramientas\google-flow\flow_studio_worker.py`.
- **Por qué:** la cola y el worker ya existen, están siempre conectados (tarea cada 2 min) y son el patrón documentado en `SKILL_GOOGLE_FLOW.md`; duplicar cola y worker habría añadido otro Chrome, otro lock y otro punto de fallo para una sola función.
- **Contrapartida:** la app depende de que `apps/flow_studio` siga publicada y de `FlowStudioWorker` activo; si se retira esa app habrá que migrar los tres modelos al sistema nuevo (`api.php` + `UisFlowAgent`). Comparten cuenta de Google y cuota con el resto de apps Flow.
- **Verificación:** ping de producción `worker:true`, generación real desde la UI y trabajos `done` en la cola; evidencia en `tools/evidencias/2026-10-28-dibujo-flow/`.

## 2026-10-27 — Flow Studio: máscara circular por composición en cliente

- **Decisión:** la máscara de edición se aplica **después** de generar: se dibuja el original, se recorta el resultado al círculo y se pega dentro; fuera del círculo quedan los píxeles del original.
- **Por qué:** Flow (PC) y los proveedores directos no aceptan la misma máscara (OpenAI la admite en `/images/edits`; Gemini/Qwen no; Flow no la expone). Componer garantiza el límite con cualquier motor y se puede verificar píxel a píxel.
- **Contrapartida:** el resultado conserva el tamaño de la imagen original (preparada a 1600 px como máximo) y el modelo trabaja sobre la imagen completa: el prompt no ve el círculo. Si se recarga mientras se genera, el trabajo de Flow se recupera pero la máscara no.
- **Implementación:** `<dialog>` nativo (un overlay fijo a pantalla completa hacía que el visor con zoom lo tratara como lightbox y lo cerrara al primer clic), canvas con aro cian y zona oscurecida, deslizador de diámetro 5–100 %, arrastre del círculo y `composeMaskedUrl()` en `app.20261027d.js`.
- **Verificación:** PIL sobre descargas reales (OpenAI y Flow) y sobre Gemini guardado en el historial: **0 píxeles distintos fuera** del círculo y miles de muestras cambiadas dentro. Evidencia en `tools/evidencias/2026-10-27-flow-studio-modelos/`.

## 2026-10-27 — Flow Studio adopta el catálogo y la compuerta del estudio

- **Decisión:** copiar a `apps/flow_studio_hoola` el catálogo de 15 modelos y la compuerta Model Gate 1.2.0 de `apps/unified-image-studio-hoola`, con `api.php` + `lib/` del contrato canónico, y conservar la cola de Flow existente (`flow_queue.php` + worker del PC).
- **Por qué:** el usuario pidió integrarlos “tal cual”, con la contraseña en los modelos, sin tocar el worker ni perder historial, visor, escalado o mejorador de prompts.
- **Detalles:** el frontend manda los ids canónicos y `flow_queue.php` los traduce al nombre del menú de Flow para el worker; las referencias son tres juegos independientes (`refsByMode`), con captura del modo al elegir el archivo para cerrar la carrera de cambio de modo; entrar por «Acceso» desbloquea también la compuerta en esa pestaña.
- **Contrapartida:** conviven dos motores Flow (ya documentado en la entrada del 2026-10-27) y la compuerta sigue siendo de interfaz: el servidor exige sesión para los modelos directos.

## 2026-10-27 — Conviven dos sistemas de Flow (estudio nuevo y app antigua)

- **Decisión:** mantener activos a la vez `UisFlowAgent` (app nueva) y `FlowStudioWorker` (apps
  antiguas), cada uno con su cola y su perfil de Chrome.
- **Por qué:** Antonio sigue usando las dos apps y quería Flow siempre disponible en ambas.
- **Cómo conviven sin romperse:** perfiles de Chrome distintos (el agente nuevo usa una copia dentro
  del repo; el antiguo, el original de `E:\herramientas\google-flow`). Cada uno tiene su candado y su
  tarea programada con repetición cada 2 minutos.
- **Contrapartida aceptada:** comparten la misma cuenta de Google. Si generan a la vez, compiten por
  la cuota y pueden tardar más.
- **Si algún día se quiere simplificar:** desactivar el worker antiguo con
  `instalar-tarea-antigua.ps1 -Quitar` y vaciar su cola desde la app.

---
# Decisiones tomadas y por qué

Registro de cosas que **parecen raras a propósito**. Antes de cambiarlas, lee el motivo;
si el motivo ya no aplica, actualiza esta entrada en el mismo cambio.

---

### [2026-10-25] Visor de contraseña: un componente compartido con botón flotante, en vez de editar 165 formularios

- **Decisión:** un único `apps/_shared/password-eye.js` incluido con una etiqueta por página, y el
  botón posicionado en `position:fixed` sobre el borde derecho del campo (montado en `body` o en el
  `<dialog>` abierto), sin envolver el input ni tocar la estructura del formulario.
- **Por qué:** hay 165 páginas con estilos y stacks distintos (apps React/Babel, modales
  glassmorphism con `backdrop-filter`, webs legacy, login PHP con dos ramas). Envolver el campo o
  inyectar el botón dentro del formulario rompía selectores CSS y layouts flex; editar 165
  formularios a mano duplicaba código y divergía. Un componente único se mantiene una sola vez,
  cubre campos creados por JS (modales de TrickVault, gate de modelos, bóveda, login de Firebase) y
  se actualiza subiendo la versión en la URL.
- **Contrapartidas asumidas:** cuando un antecesor del campo crea bloque contenedor
  (`transform`/`filter`/`backdrop-filter`), el control visible se monta en `body` y se añade un
  **botón puente oculto** junto al campo para que entre en el orden de tabulación y en la trampa de
  foco del modal (así el ojo se alcanza con Tab + Enter incluso en modales que atrapan el foco;
  defecto D1 detectado por el verificador). Los campos muy pequeños (<56 px de ancho o <14 px de
  alto) no reciben ojo. El `.js` se sirve con `Cache-Control: max-age=604800`: al cambiarlo hay que
  subir `VERSION` y re-ejecutar `tools/inject-password-eye.mjs --apply` (actualiza el `?v=` de las
  165 páginas).
- **Verificación:** smoke local y de producción 165/165 y flujos manuales en producción; evidencias
  en `tools/evidencias/2026-10-25-password-eye/`.

---

### [2026-10-24] Reescritura del historial de `main`: excepción puntual para borrar un secreto

- **Decisión:** se reescribió el historial de `main` con `git filter-repo` y se publicó con
  `--force-with-lease`. Es la **única excepción autorizada** a las normas «nunca `--force`» y
  «nunca reescribir historia publicada» de la skill `publicar-git`.
- **Motivo:** la contraseña de ACCESO estaba en claro en commits públicos (`auth/lib.php`,
  memoria y `rotar-password.ps1`). Rotarla no basta si el valor sigue visible en el historial:
  el dueño pidió explícitamente que no quedara ni una copia.
- **Cómo:** `git filter-repo --replace-text` con el valor sustituido + retirada del endpoint
  temporal; verificación objeto a objeto antes y después; `force-with-lease` sobre el SHA
  remoto esperado. Después: `reflog expire --expire=now --all` y `gc --prune=now` en local.
- **Contrapartida:** los SHA cambian (los locales y los de cualquier otra sesión quedan
  obsoletos: hay que hacer `fetch --force` y `reset --hard origin/main`); GitHub puede mantener
  commits viejos accesibles por SHA hasta su GC. Para lo segundo, ticket a soporte de GitHub.
- **Regla que queda:** nunca escribir valores reales de contraseñas en ficheros versionados,
  ni siquiera en docblocks de ejemplo. Solo placeholders y rutas de almacén.
- **Cierre (mismo día):** a petición del dueño se **restauró la contraseña original**; el
  servidor guarda solo su SHA-256 y el valor vive en `.private/password-acceso.txt`. La
  reescritura del historial se mantiene (el valor ya no está en ningún commit del historial
  actual); GitHub aún puede servir los commits viejos por SHA hasta su GC.

### [2026-10-23] Restauración de fotos antiguas: 3 tarjetas canónicas, nunca una por caso

- **Decisión:** la carpeta «Restauración de fotos antiguas» contiene solo 3 tarjetas, una por
  faena (`/restaurarfotoantigua`, `/colorizarfotoantigua`, `/prepararparaimprimir`). Cualquier
  código nuevo de restauración se funde en una de esas tres; no se crean tarjetas por tipo de
  foto (boda, entierro, etc.) ni variantes que repitan la misma faena.
- **Motivo:** Antonio lo pidió expresamente el 2026-10-23: «las imágenes se restauran todas
  igual, ya sean de una boda o de un entierro». Las 10 tarjetas del carrusel sifuyik (2026-10-22)
  repetían las mismas faenas con los mismos ejemplos y dos no eran restauración
  (`/restaurarboda`, `/marcoregalo`).
- **Cómo se retira una tarjeta sin romper ids:** se deja la entrada en `CAPTURE_COMMANDS` con
  descripción `RETIRADO: …` (los ids son posicionales: borrar la fila renumeraría todas las
  posteriores) y se añade su `cap-cmd-NNN` a `REMOVED_IMAGE_IDS`, que la borra también de los
  navegadores que ya la tuvieran guardada. No se le deja `CODE_FOLDER` ni prompt propio.
- **Verificación:** producción muestra `(3 trucos)` en la carpeta y la búsqueda «boda» no
  devuelve nada; un perfil con las 13 tarjetas guardadas queda con 3 al recargar.

### [2026-10-21] Las contraseñas del proyecto viven en el `.htaccess` raíz, no en el código

- **Contexto:** había ~50 ficheros con una contraseña cada uno (`auth.php` con un hash de 20
  caracteres, `validar_password.php` con `0`, `01`, `1`, `0503` en claro en un repo público, JS con
  `ADMIN_PASSWORD`…). Cambiarla obligaba a tocar varios ficheros por app y desplegar.
- **Decisión:** dos contraseñas únicas —`PW_EDIT` (editar) y `PW_ACCESS` (acceder)— declaradas con
  `SetEnv` en el `.htaccess` raíz de Hostinger, **fuera de git**, igual que las claves de API.
  Todas las apps las leen con `auth/lib.php`; un endpoint común `/auth/validar.php` sirve a las
  apps nuevas. Cambiarla es editar una línea del `.htaccess` (sin commit ni despliegue).
- **Por qué:** Antonio lo pidió así y es el patrón del proyecto: un secreto, un sitio, nada de
  valores en el repositorio. Además elimina 107 ficheros con contraseñas escritas.
- **Contrapartida aceptada:** `PW_EDIT` vale `0` a propósito — no protege. Por eso **publicar en
  GitHub no usa `PW_EDIT`**: pide `PW_ACCESS` (decisión de Antonio), porque `publicar.php` mueve el
  token de GitHub. Si algún día se quiere más seguridad, solo hay que cambiar `PW_ACCESS`.
- **Excepción:** `apps/boveda_privada` no se centraliza: su contraseña es la llave de cifrado de los
  datos (zero-knowledge). Cambiarla obligaría a re-cifrar y no hay forma de hacerlo sin la actual.
- **Verificación:** `GET /auth/validar.php` → `"configurado":{"edicion":true,"acceso":true}`;
  candado de TrickVault con la de edición, login de Descargas con la de acceso.

### [2026-10-21] Agenda (`apps/agenda`): la app del modelo se porta a PHP + estático

- **Decisión:** la app que generó un modelo (React 19 + Express + SQLite + Gemini, descargada de AI
  Studio) se publica como **build estático de React + backend PHP**, no como app Node.
  **Motivo:** el hosting de atnojs.es es compartido (LiteSpeed + PHP) y no ejecuta Node; además el
  repo ya tiene una convención probada (estado JSON con `flock`, proxy con claves del entorno,
  sesión con contraseña). **Contrapartida:** se descarta el backend Node original (no se versiona);
  el fuente React sí queda en `apps/agenda/src/` y el build se regenera con `npm run publish`.
- **Decisión:** transcripción con **OpenAI** (`gpt-4o-mini-transcribe`, fallback `whisper-1`) en vez
  de Gemini, y clasificación cita/tarea/nota con **reglas en español**. **Motivo:** la clave de
  OpenAI ya está configurada en el `.htaccess` raíz y funciona (probado); Antonio pidió «la opción 1»
  y aclaró que la app es «de ChatGPT». **Contrapartida:** la clasificación es explicable pero menos
  semántica que un LLM; el contrato del modal permite añadir un clasificador LLM después sin tocar
  la UI.
- **Decisión:** misma URL `/apps/agenda/` y misma contraseña de edición; datos en `data/` fuera de
  Git y audios servidos solo por `audio.php` con sesión. **Motivo:** privacidad y no romper el
  acceso que Antonio ya conoce.
- **Decisión:** el `.htaccess` de la app (rewrites de `api/` y `uploads/audio/`) sí se versiona,
  con excepción explícita en el `.gitignore` raíz. **Motivo:** sin él no hay API REST en Hostinger;
  no contiene claves (la de OpenAI sigue solo en el `.htaccess` raíz).

### [2026-10-19] Agenda (`apps/agenda`): JSON en disco y fuente autoalojada

- **Decisión:** el MVP guarda el estado en `data/state.json` con `flock` y escritura atómica, en vez
  de MySQL. Motivo: no hay credenciales de base de datos configuradas para esta app y el volumen
  personal no necesita motor; se evita un punto de fallo y el despliegue sigue siendo un push.
  Contrapartida: si algún día hay multiusuario o miles de registros, migrar al esquema documentado
  en la entrega (`events`, `tasks`, `notes`, `audios`).
- **Decisión:** Electrolize se sirve local (`apps/agenda/electrolize.ttf`) con `@font-face` y CSP
  propia, sin Google Fonts. Motivo: elimina dependencia externa, mejora privacidad y reduce CLS.
- **Decisión:** la clasificación del audio es un analizador de reglas en español (la IA es la
  transcripción) y el usuario confirma siempre. Motivo: el caso es personal, una regla explicable
  acierta lo común y no gasta API; si hace falta más, un LLM entra después del mismo contrato.
- **Decisión:** el audio se entrega solo por `audio.php` con sesión y `realpath` validado; `data/`
  está fuera de git y con `Require all denied`. Es la única forma de que un fichero privado no
  quede accesible en la raíz pública de Hostinger.

### [2026-10-15] Una carpeta = un sujeto; y «Comida y moda» se parte en dos

- **Decisión:** cada carpeta de TrickVault usa **un solo sujeto** en todas sus imágenes
  (Antonio: «dentro de una carpeta todas las imágenes deben utilizar el mismo sujeto para que
  de verdad se vea la diferencia»). Excepciones documentadas: códigos de lettering (una
  palabra), escenas autosuficientes (`/galaxy`, `/dragon`), y códigos que exigen una categoría
  concreta (un animal, una célula, un plato) o cuyo prompt nombra otra cosa (p. ej.
  `/footweartechpack` dice «footwear tech pack / sneaker»).
- **Decisión:** `xl-comidamoda` («Comida y moda») se parte en **`xl-comidamoda` = «Comida»**
  (26 tarjetas) y **`xl-moda` = «Moda»** (25: ropa, estilismo, belleza, joyería).
  Las fotos **siguen en `assets/comida-moda/`**: ya funcionan y moverlas obligaría a tocar
  todas las URLs.
- **Motivo:** mezclar dos temas en una carpeta impide comparar el mismo sujeto entre códigos,
  que es para lo que sirve la carpeta.
- **Contrapartida:** al cambiar el nombre de una carpeta, un navegador que ya tenía la lista
  guardada conserva el nombre viejo. Se resuelve con `FOLDERS_SCHEMA_VERSION` (5 → 6) y el
  mapa `FOLDERS_LABELS_ANTIGUOS`, que renombra solo si el nombre guardado es el viejo por
  defecto (si Antonio le puso otro a mano, se respeta).

### [2026-10-15] La memoria vive en `tools/memoria/`, no en la raíz

- **Decisión:** toda la memoria operativa va en `tools/memoria/`.
- **Motivo:** el repo se despliega en la **raíz pública** de Hostinger: cualquier fichero
  versionado es accesible por web. `tools/` tiene un `.htaccess` con `Require all denied`.
  La memoria acumulará rutas y detalles internos; no tienen por qué ser públicos.
- **Contrapartida:** hay que conocer la ruta. Se resuelve con el puntero en `claude.md`,
  que sí se lee siempre.

### [2026-10-15] En la memoria se escriben rutas, nunca valores de claves

- **Decisión:** ni contraseñas, ni tokens, ni API keys — solo **dónde** están.
- **Motivo:** el valor caduca (se rota) y el fichero viaja por git. Un secreto escrito aquí
  es un secreto publicado.

### [2026-10-15] OmniRoute sigue escuchando en `0.0.0.0` (no se cambió a loopback)

- **Decisión:** dejar el bind como estaba y documentarlo en vez de "arreglarlo".
- **Motivo:** existe una skill `omniroute-wsl-claude-code` en Hermes: hay clientes que
  pueden llegar desde WSL o desde otro equipo. Cambiar a `127.0.0.1` sin comprobarlo
  rompería ese flujo. El interruptor está listo (`OMNIROUTE_BIND=127.0.0.1`).
- **Pendiente asociado:** ver `pendientes.md`.

### [2026-10-15] No se cambió la contraseña del panel de OmniRoute

- **Decisión:** dejarla y documentar sus dependencias.
- **Motivo:** al menos dos sitios la usan (el daemon y
  `E:\hermes-data\scripts\monitor-omniroute-diario.py`). Cambiarla a lo loco rompe el
  registro automático de DeepSeek. Ahora vive en
  `C:\Users\atnojs\.omniroute\panel.secret` (fuera del repo), no dentro del `.py`.

### [2026-10-15] Los ficheros sustituidos se guardan como `.bak-<fecha>`, no se borran

- **Decisión:** todo instalador deja respaldo de lo que reemplaza.
- **Motivo:** el montaje de OmniRoute llevaba meses funcionando; un arranque automático
  roto deja a Hermes sin proveedor. Los respaldos del arranque se movieron a
  `E:\hermes-data\backups\autostart-backups`.

### [2026-10-15] Nunca ramas ni worktrees (regla del proyecto)

- **Decisión:** todo se publica en `main`.
- **Motivo:** cada worktree genera historia paralela con SHAs distintos y deja ramas
  huérfanas. Ya está en `claude.md`; se repite aquí porque es el error más caro de deshacer.

### [2026-10-17] Se documenta con guía + scripts, no con capturas

- **Decisión:** para montajes de sistema, guía en Markdown y scripts ejecutables.
- **Motivo:** las capturas caducan y no se pueden volver a ejecutar. La regla de
  `capturas-verificacion` es para resultados **visuales** de apps/web, no para esto.

### [2026-10-17] Web Interface Guidelines, copia fijada en el repo

- **Decisión:** las reglas de interfaz de Vercel se guardan fechadas en
  `skills/recursos/web-interface-guidelines/` y se aplican desde la sección H de
  `auditor-lighthouse-accesibilidad`; no se descargan en cada revisión.
- **Motivo:** una skill que baja instrucciones de una URL cada vez es superficie de inyección y
  cambia el criterio sin avisar. Fijarla hace la auditoría reproducible; actualizarla es una
  decisión explícita (nueva copia fechada + revisar la sección H).
- **Contrapartida:** hay que actualizarla a mano cuando cambien las guías.

### [2026-10-17] Recrear desde referencia: sistema sí, assets no

- **Decisión:** `recrear-desde-referencia` copia el **sistema** de la referencia (jerarquía, ritmo,
  layout) y lo mapea a los tokens hoola; nunca copia fotos, logos, ilustraciones ni textos ajenos,
  y las imágenes se generan con `openai-image-2-low`.
- **Motivo:** derechos de terceros y coherencia de marca. El pixel-perfect no aporta y el material
  ajeno no se puede usar.
- **Contrapartida:** si Antonio pide el look exacto, se avisa de la desviación de marca y se decide
  juntos.

### [2026-10-17] Playwright CLI como verificación funcional estándar

- **Decisión:** el flujo real en navegador (clics, formularios, subida/descarga, consola, red,
  recarga y 3 anchos) se comprueba con `playwright-cli` siguiendo la skill `verificacion-playwright`.
  `capturas-verificacion` sigue siendo la herramienta de **medida de geometría** (harness + iframes + PIL).
- **Motivo:** `capturas-verificacion` no puede pulsar ni rellenar, y la regla del proyecto exige
  recorrer el flujo completo en el navegador y verificar descargas. Playwright CLI es oficial
  (Microsoft), reutiliza el Chrome instalado (no descarga navegadores) y evita cargar en contexto
  esquemas MCP grandes.
- **Contrapartida:** en DSH con sandbox `workspace-write` Chrome no arranca (`spawn EPERM`): hay que
  ejecutarlo con permiso ampliado. No sustituye a Safari/iOS real (webkit no está instalado).

### [2026-10-23] El prompt maestro de calidad web vive en `tools/prompts/` y se valida con doble gate

- **Decisión:** el prompt que exige autoevaluación de **todos** los roles, supervisión independiente
  y suelo de 90 % vive en `tools/prompts/maestro-web-autocalidad/` (carpeta protegida por
  `.htaccess`), no en `skills/`. Se entrega como documento con `LEEME.md`, `EVIDENCIA.md`, las
  secciones canónicas, autoevaluaciones, scorecards y auditoría adversarial.
- **Motivo:** Antonio pidió un prompt, no una skill, y el contenido incluye evidencias, rutas y
  detalles internos que no tienen por qué publicarse. El contrato de calidad (autoevaluación de cada
  agente, supervisor independiente, 90 % inviolable) exige un proceso de validación propio: red-team
  y dos gates finales sobre el mismo SHA.
- **Contrapartida:** no se autodescubre como skill: hay que cargarlo explícitamente. Compensa porque
  el documento completo ocupa ~185 KB (189.489 bytes) y no debe consumir contexto en tareas que no lo necesiten; el
  `LEEME` explica el reparto por rol.
- **Verificación:** `EVIDENCIA.md` (matriz R1–R8, gates FG-A 96,0 y FG-B 95,0, red-team sin
  B/M/Med/Men abiertos) y `supervision/scorecard-supervisor-*.md`.
- **Actualización (misma fecha):** Antonio pidió que el gate se aplique solo, sin copiar/pegar; se
  convierte en skill obligatoria `autocalidad-90` (ver la entrada siguiente). El protocolo completo
  sigue siendo la fuente de verdad en `tools/prompts/maestro-web-autocalidad/`.

### [2026-10-23] `autocalidad-90`: el gate del prompt maestro pasa a skill obligatoria

- **Decisión:** el protocolo de autoevaluación + supervisión ≥ 90 se operativiza como skill canónica
  `skills/SKILL_AUTOCALIDAD_90.md` (puntero `.claude/skills/autocalidad-90/SKILL.md`), obligatoria
  antes de generar o editar cualquier artefacto. El protocolo completo sigue en
  `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md` y se carga solo para
  webs/apps o trabajos multiarchivo.
- **Motivo:** Antonio no quiere copiar/pegar: la skill se autodescubre y se activa por su descripción
  en cualquier tarea de creación/edición. Cargar los ~185 KB (189.489 bytes) completos en cada edición sería inviable
  y duplicaría la fuente de verdad; la skill compacta aplica el gate y remite al protocolo completo
  cuando hace falta.
- **Contrapartida:** en tareas pequeñas el gate se aplica con la versión compacta (rúbrica + PASS);
  para webs/apps hay una lectura adicional del protocolo completo, una vez por tarea.
- **Verificación:** `autocalidad-90` aparece en el catálogo de skills de DSH de la sesión; puntero
  validado con `php tools/generar-punteros-skills.php --check`; `claude.md` la declara obligatoria y
  `SKILL_MAESTRA.md`, `SKILL_CREAR.md`, `SKILL_EDITAR_cirujano-codigo-produccion.md` y `mapa.md` la
  referencian.


## 2026-10-24 — Los tonos frío/cálido de `ajustes_imagen` se calculan en local, no con IA

- **Contexto:** había que añadir 2 botones para pasar la imagen a colores fríos/cálidos.
- **Decisión:** grading local por píxeles en canvas (balance de blancos normalizado por luminancia + split toning + micro saturación), aplicado a la imagen de trabajo y guardado con el botón de historial existente.
- **Por qué:** es instantáneo, gratis y determinista; no depende de `proxy.php` ni de la clave de ninguna API, y el resultado es reversible (segundo clic en el tono activo restaura el original) sin acumular el efecto.
- **Cómo se comprueba:** `tools/evidencias/2026-10-24-ajustes-imagen/verificacion-produccion-fix.json` (contraste activo 8,63:1 / 8,58:1) y `flujo-verificacion.json` (medias RGB: original 153,162,171 → frío 141,163,190 → cálido 166,161,146 → restaurado 153,162,171).


## 2026-10-24 — TrickVault: el nombre manual de una carpeta gana a la capa publicada en ese navegador

- **Contexto:** `applyPublishedFolders` deja que la capa publicada mande en el nombre de las
  carpetas. Un renombrado local aún sin publicar se perdía al recargar, justo lo que pide el
  encargo («cambiar el nombre de las carpetas en el modo edición»).
- **Decisión:** apuntar los nombres puestos a mano en `trickvault_folders_renombradas` y aplicarlos
  **después** de la capa publicada (`loadFolders` y `applyPublishedFolders`). «Favoritos» no se
  puede renombrar: es una carpeta de sistema que se resuelve por constante (`FAVORITES_FOLDER`).
- **Por qué:** no se pierde el trabajo local y publicar sigue siendo el mecanismo para propagarlo a
  los demás equipos (`listaCarpetas`). Alternativa descartada: reescribir la capa publicada en cada
  recarga (perdería los nombres puestos desde otros navegadores).
- **Contrapartida:** en multi-dispositivo, un nombre local viejo puede pisar un cambio remoto
  posterior; limpiar/rebasar la capa al publicar con éxito queda como mejora futura (D1 del
  veredicto del verificador). `PW_EDIT` del proyecto es «0» (ver `credenciales.md`): el candado no
  protege, la publicación sí pide `PW_ACCESS`.
- **Verificación:** `tools/evidencias/2026-10-24-trickvault-renombrar/prod-despues/informe-prod-despues.json`
  (persistencia tras recarga con la capa publicada antigua) y `verificador/VEREDICTO.md` (PASS 96,0).

### [2026-10-26] Copia Hoola de unified-image-studio: namespace local y CSP propia

- **Decisión:** la copia `apps/unified-image-studio-hoola/` usa su propio IndexedDB (`unified-image-studio-hoola`) y claves `uis-hoola:*`, porque IndexedDB/localStorage son por origen y la copia vive en el mismo dominio que la original: sin namespace se mezclarían proyectos locales.
- **Decisión:** `.htaccess` propio con CSP que permite `blob:` solo en img/media (el resto igual de restrictivo que la política del proyecto). No se toca la CSP raíz. Motivo: el modo local del estudio usa object URLs y el CSP heredado lo bloqueaba; el patrón ya existía en `apps/conversor_multimedia`.
- **Decisión:** el historial sigue siendo proyectos + versiones + `jobs` en SQLite (diseño del original), sin añadir `history.php`/`history-manager.js` para no duplicar almacenamiento.
- **Decisión:** el selector de modelo conserva los 12 ids canónicos y el estado inicial `openai-image-2-low`; en el panel lateral se reparte en varias líneas por ancho (la skill lo permite cuando el panel es más estrecho que el grupo).
---

### [2026-10-26] Unified Image Studio: Flow se ejecuta en el PC y la web solo encola

- **Decisión:** la generación con Google Flow **no** ocurre en el navegador ni en Hostinger. La web
  encola en SQLite (`flow_jobs`) y un agente instalado en el PC
  (`tools/flow-agent/flow_agent.py`) reclama por HTTPS con su propia credencial, genera con la CLI de
  Flow y sube el resultado al servidor.
- **Por qué:** Antonio pidió usar el estudio **desde el móvil y desde otros ordenadores**. Hostinger
  no puede alcanzar su PC (CGNAT, IP variable, sin puertos abiertos) y `localhost` del visitante es
  su propio dispositivo, no el PC con Flow. Una conexión **saliente** del PC resuelve el problema sin
  tocar el router ni exponer nada.
- **Contrapartida:** el PC tiene que estar encendido y con la sesión de Flow iniciada. Se asume y se
  comunica: la interfaz muestra «Flow: conectado / desconectado», permite encolar igualmente y la
  cola sobrevive a cerrar la pestaña.
- **Credencial:** solo del entorno (`UIS_FLOW_AGENT_TOKEN`) o de `storage/flow-agent.json`, nunca en
  Git ni en el frontend; el `agente.json` del PC está en `.gitignore`. Es independiente de la
  contraseña de la persona: `claim/complete/fail` exigen credencial de agente y `flow.file` exige
  sesión o credencial.
- **Estados honestos:** un trabajo cuyo PC dejó de responder pasa a `unknown` («pendiente de
  comprobar») y **no se reenvía solo**; el usuario decide con «Reintentar» después de mirar en Flow.
  Evita gastar dos veces la generación.
- **Verificación:** `apps/unified-image-studio/docs/VERIFICACION.md` §17 (backend, agente, Chrome en
  tres anchos, regresión). Generación real de Flow no ejecutada en esa ronda (consume puntos).

### [2026-10-26] La interfaz de costes sale del estudio; la protección económica se queda en el servidor

- **Decisión:** se retiran del DOM, CSS y JS el medidor de coste, la estimación por operación y el
  modal de presupuesto. **No** se retiran autenticación, límites técnicos (trabajos por minuto,
  tamaño de subida), protección de proveedores ni mensajes de cuota del proveedor.
- **Por qué:** Antonio lo pidió expresamente. Ocultar euros no hace gratuita una generación: los
  límites reales siguen donde deben estar (servidor), y los errores de cuota se explican tal cual.
- **Contrapartida:** `budget.get/set` y la tabla `ledger` siguen en el backend, sin interfaz que los
  use. Se conservan para no romper la base de datos ni el histórico; si se quiere limpiar del todo,
  es un cambio de esquema aparte.
### [2026-10-27] `unified-app`: el build publicado vive en la raíz y el index de Vite pasa a `index.dev.html`

- **Contexto:** la app es Vite + React, pero en esta Hostinger la carpeta de la app es la raíz
  pública (`/apps/unified-app/`) y `dist/` está en `.gitignore`. El repo solo tenía el
  `index.html` de desarrollo → producción recibía un HTML que pedía `/src/main.jsx` (404) y la
  pantalla quedaba en blanco.
- **Decisión:** `index.html` es la **página de producción** (la genera `scripts/publish.mjs` con
  refs `./assets/app.<fecha-hora>.js|css`) y la entrada de Vite se mueve a **`index.dev.html`**
  (`rollupOptions.input`, `server.open`), con `base: '/apps/unified-app/'`.
- **Por qué:** es la única forma de que convivan en el mismo directorio el HTML que se sirve y el
  grafo de módulos sin que uno pise al otro; y el nombre versionado por fecha evita la caché de la
  CDN de Hostinger, que indexa **por ruta** e ignora `?v=`.
- **Contrapartida:** en desarrollo la URL es `…/apps/unified-app/index.dev.html` (documentado en el
  README) y el `.htaccess` deniega `index.dev.html`, `scripts/` y los `package*.json` en producción.
- **Verificación:** `npm run publish:app` reescribe el index y copia los assets; el servido en
  producción tiene el mismo SHA-256 que el local (`75d74b92…`) y `index.dev.html` responde 403.

### [2026-10-27] `unified-app`: el login usa el proyecto Firebase `nanobanana-cbb2d`

- **Contexto:** el build traía el proyecto `generacion-de-imagenes-6e624`, cuya apiKey está revocada
  (`API_KEY_INVALID` en `identitytoolkit` con cualquier Referer). Sin clave válida, el login falla
  siempre y la app es inútil aunque la pantalla ya no esté en blanco.
- **Decisión:** usar la configuración de **`nanobanana-cbb2d`** (`AIzaSyAlTZgo…`), la misma de las
  apps vivas del catálogo (`generar_imagenes`, `imagenes_ia`, `prompts_predeterminados`,
  `viaje_tiempo`), sin tocar nada más del bundle.
- **Por qué:** es el único proyecto del que consta una clave que hoy responde
  (`INVALID_LOGIN_CREDENTIALS` con credenciales falsas = clave válida), y es el que ya usan los
  usuarios reales de Antonio, así que los inicios de sesión existentes sirven.
- **Contrapartida:** si el proyecto antiguo se recupera (apiKey nueva), habría que volver a cambiar
  la config y republicar; los usuarios que solo existan en el proyecto viejo no podrán entrar.
- **Cómo se comprueba:** POST directo a
  `identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=<clave>` → con la vieja
  `API_KEY_INVALID`, con la nueva `INVALID_LOGIN_CREDENTIALS`; y en la UI, credenciales falsas
  devuelven «Credenciales inválidas o error de red.» con `auth/invalid-credential` en consola.

### [2026-10-27] `unified-app`: se retira el `lightbox.js` genérico del build publicado

- **Contexto:** el `dist/index.html` cargaba el visor compartido `lightbox.js`; su overlay nace con
  `display:flex` en línea y tapa a pantalla completa la app al cargar.
- **Decisión:** no publicar ese script en esta app. El visor propio de React (modal de máscara y
  ampliación de resultados) se conserva intacto.
- **Por qué:** el script compartido está pensado para apps vanilla que no tienen visor propio; aquí
  duplica función y rompe la interfaz. Se prefiere no incluir antes que retocar un módulo compartido
  que usan otras apps.
- **Cómo se comprueba:** en producción no existe `#lightbox-antigravity` en el DOM y la pantalla de
  login se ve sin velo (`document.querySelectorAll('#lightbox-antigravity').length === 0`).

### [2026-10-31] PASAFOTOS: app de escritorio en `tools/`, copia y no mueve

- **Contexto:** Antonio instala un servidor Nextcloud/Jellyfin/Immich en el PC ANTONIO (192.168.18.10) y quiere ir pasando carpetas de fotos desde este PC con una app que pregunte origen (muchas carpetas) y destino.
- **Decisión:** app local de Windows en `tools/pasafotos/` (WPF/C#, un solo `.exe` + fuentes), no una web. Destino por defecto `\\192.168.18.10\D\Media\Fotos`, la biblioteca que ya lee Jellyfin. Solo copia: nunca borra ni mueve originales, nunca sobrescribe ficheros distintos sin marcar la casilla, y comprueba el resultado.
- **Por qué:** el destino está en otro PC y en una ruta SMB: el navegador no puede copiar carpetas locales a una ruta de red con esta fiabilidad. `tools/` está protegido por `.htaccess`, así que el ejecutable y los scripts no quedan públicos en Hostinger.
- **Cómo se comprueba:** acceso directo `D:\Escritorio\PASAFOTOS.lnk` → ventana «PASAFOTOS»; `--diagnostico`; copia real + `verificar-copia.ps1` (SHA-256 idéntico).

### [2026-11-06] Los documentos generados se entregan siempre en `D:\Descargas`

- **Contexto:** tras entregar el Word/PDF de «Premios Bingo Los Gambusinos 2026» desde la carpeta de trabajo, el usuario preguntó «¿cómo puedo descargar los archivos?».
- **Decisión:** regla fija nº 3 en `claude.md` (§ Reglas fijas del usuario) y lección en `experiencia.md`: todo documento generado (Word, PDF, hoja, presentación, imagen o ZIP) se guarda o copia siempre en `D:\Descargas`, y al entregarlo se indica esa ruta. La carpeta de trabajo es solo intermedia.
- **Por qué:** `D:\Descargas` es la carpeta donde el usuario recoge, revisa y reenvía los archivos; entregar solo en la carpeta del proyecto le obliga a buscar y preguntar.
- **Cómo se comprueba:** `Get-ChildItem D:\Descargas` contiene la entrega; en el mensaje de entrega se indica `D:\Descargas\...`.

### [2026-11-21] FILEE-APP: los formatos del círculo se guardan en el navegador (la app no tiene backend)

- **Contexto:** la réplica de Filee es 100 % cliente (Vite + React, sin PHP ni servidor propio) y la skill maestra dice que «el servidor es la fuente de verdad» de los ajustes.
- **Decisión:** el perfil activo y los formatos marcados por perfil se guardan en `localStorage` (clave `filee-app-settings-v1`), igual que el resto de ajustes de la app. Se declara como excepción consciente en la autoevaluación.
- **Por qué:** el usuario pide expresamente que lo marcado persista al refrescar; sin backend, `localStorage` es el único almacén disponible y ya era el patrón del resto de ajustes.
- **Cómo se comprueba:** desmarcar un formato, recargar y leer `localStorage`; capturas `03-ico-desmarcado.png` y `04-tras-recargar.png` en `tools/evidencias/2026-11-21-filee-app/`.
### [2026-11-21] DESCARGAS: cola FIFO con pausa que conserva el `.part` y errores clasificados

- **Contexto:** la cola era LIFO (el último trabajo empezaba primero), no se podía pausar ni reordenar, y los fallos llegaban como texto crudo de yt-dlp.
- **Decisión:** orden explícito `orden` (FIFO), pausa que mata yt-dlp **sin borrar** la carpeta de trabajo para que `--continue` reanude, clasificación de fallos en el worker (`login`/`actualizar`/`limite`/`bloqueo`/`espacio`/`nodisponible`/`red`/`otro`) y botón de arreglo según la clase.
- **Por qué:** FIFO es lo que espera cualquiera de una cola; conservar el `.part` evita volver a bajar lo ya descargado; la clase del fallo es lo que permite ofrecer el botón correcto sin que el usuario lea el log.
- **Cómo se comprueba:** pruebas de API (`move`/`pause`/`resume`/`clear_finished`) y en producción: pausa 720p con límite 1 MB/s → «En pausa» → «Reanudar» → «Listo».
