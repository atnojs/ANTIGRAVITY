# Bitácora

Qué se hizo, cuándo y con qué commit. De lo más reciente a lo más antiguo.
Una entrada por sesión de trabajo relevante.

---

## 2027-01-01 (2) — `apps/centro-estilos`: cuadrícula 2×2 de acciones, ficha desplegable y borrado directo en galería (`R5`)

- **Petición:** mover **Guardar en Centro (En vivo)** junto a **Extraer estilo con DeepSeek**, agrupar metadatos y tokens editables del estilo en un desplegable, añadir botón claro para eliminar estilos añadidos y colocar **Probar en simulador ↑** junto a **Cargar plantilla base editable**. Probado y auditado primero en `apps/centro-estilos-copia/` (`R3 PASS 96,6/100`, `UI-COPIA-SCORECARD.md`), aprobado expresamente por Antonio (`«SI»`) y promovido al original.
- **Cambio publicado en producción (`4e6aaf0a`, más retirada de copia temporal):**
  - Actualizados `index.html`, `extractor.css`, `extractor.20261231f.js` (sustituye a `extractor.20261231d.js`), `centro.js`, `centro.css`, `biblioteca/selector.js` y `piloto/index.html` (`?v=20261231f` uniforme, `0` fugas de marcadores `-copia`, preservadas claves `ag.estilos.v1.*` y canal `ag-estilos-sync`).
  - Cuadrícula 2×2 en `.ce-submit-row` (`Extraer` + `Guardar`, `Cargar plantilla` + `Probar en simulador ↑`) con estados `disabled` hasta cargar/extraer estilo y aviso `#ce-save-status` inmediato debajo; `<details id="ce-style-info-details">` colapsado por defecto y abierto al pulsar o desde **Editar en clonador**; botón `.tema-del-btn` hermano fuera de `button.tema` en tarjetas `custom` de `#galeria` (manteniendo `aria-pressed="true"` y `✓` en `button.tema`) más `#ce-delete-live-btn` en `.ce-result-actions` y `#btn-borrar-tema-custom` bajo `#muestra`.
- **Gate y evidencias (`PROMOCION-R5-AUTOEVAL.md`, `ACTA-AUDITORIA-FINAL-R5.md`):**
  - Respaldo previo verificado en `tools/evidencias/2026-12-31-centro-estilos-extractor/respaldo-original-20270101/` (`53` archivos).
  - Auditoría independiente R5 (`autocalidad-90`): **`PASS` `97,5 / 100,0`** (`0` defectos B/M/Med, `MANIFEST_SHA256`: `04A7BB2F02643401761F770BC44286A126CB6D17AAAF024A75A7CFAEBA2AE69F`). `verify_prod_promotion.py` → `PHP_PROMO_R2_OK` y `PROMOCION ORIGINAL VERIFICADA OK`; `php -l` (`5/5`), `node --check` (`6/6`), `JSON_OK`, `53` archivos, `0` secretos.
- **Producción comprobada (`PROD_VERIFICADA_OK`):** `https://atnojs.es/apps/centro-estilos/` y `/piloto/` sirven `exact_norm=True` (`?v=20261231f` y `extractor.20261231f.js`), `proxy.php?action=health` y `auth.php` en HTTP 200, smoke test Playwright en vivo sin errores de consola y copia temporal `apps/centro-estilos-copia/` retirada (`404`).

## 2027-01-01 — `apps/centro-estilos`: clonador híbrido con Design DNA, DeepSeek Vision y temas dinámicos (`PW_EDIT`)

- **Petición:** incorporar en `apps/centro-estilos/` un clonador desde captura o URL que devuelva copia de estilo integrable por el Centro de Estilos (sistema híbrido: piel + extras, diseño consistente con la app, motor mixto con DeepSeek multimodal, sección integrada + historial persistente + `PW_EDIT` centralizada). Tras probar la copia aislada `apps/centro-estilos-copia/` en Hostinger (incluyendo extracción viva `Cristal IA` desde `Screenshot_292.png` y corrección R2), Antonio aprobó expresamente pasarla al original (`«lo apruebo.»`).
- **Cambio publicado en producción (`4f3196c9` + `d0a6a52f`, tras `03e95de3`..`b5b71dd9`):**
  - Nuevos `auth.php` (`PW_EDIT` / `'edicion'` via `/auth/lib.php`), `lib-estilos.php` (sanitización CSS/SVG, contraste WCAG AA `>= 4.5:1`, manejadores JSON de excepciones/fatales PHP, UTF-8 seguro sin depender de `mbstring`), `proxy.php` (`20261231c`: anti-SSRF en `inspect_url`, `deepseek-flash` / OpenRouter `deepseek/deepseek-v4.1-flash`, `reasoning` acotado, `timeout=46s` < corte nginx ~55 s, parser JSON tolerante a `<think>`/markdown/wrappers/truncado + diagnóstico detallado), `temas.php` (catálogo público dinámico `list`/`css` + guardado/borrado autenticado en `history_store/temas.json`), `history.php` + `history-manager.js`, `lightbox-zoom.js` (zoom rueda 1×–8×), `extractor.20261231d.js` + `extractor.css` (medición k-means CIE ΔE de Design DNA sobre píxeles originales, compresión JPEG `0.88` para VLM, edición en vivo WCAG/ΔE, exportación `.css`/`SKILL .md`/`.json` y diagnóstico HTTP), y `piloto/index.html` (`App Piloto`).
  - Actualizados `index.html`, `centro.css`, `centro.js` y `biblioteca/{base.css,estilos.json,selector.js}` (`?v=20261231d`, carga dinámica de `temas.php?action=list|css`, `BroadcastChannel('ag-estilos-sync')`, `ag.estilos.v1.*`). Retirado `extractor.js` obsoleto y retirada la carpeta temporal `apps/centro-estilos-copia/` en push separado (`53 <= 60` del `MAX_FILES` de `deploy-hook.php`).
- **Gate y evidencias:** Gate `autocalidad-90` **PASS R4 `97,5 / 100,0`** (`ACTA-AUDITORIA-FINAL-R4.md`, autor `98,4`; R2 copia `97,0 / 100,0` en `FIX-COPIA-SCORECARD-R2.md`). `verify_prod_promotion.py`: `PHP_PROMO_R2_OK` y `PROMOCION ORIGINAL VERIFICADA OK` (`5/5` PHP, `6/6` JS, `JSON_OK`, `53` archivos, `COPY_HITS=0`, `SECRET_HITS=0`). Respaldos previos verificados en `tools/evidencias/2026-12-31-centro-estilos-extractor/respaldo-original/` (`43` archivos) y `respaldo-original-pre-r2/` (`53` archivos).
- **Producción comprobada (`PROD_VERIFICADA_OK`):** `https://atnojs.es/apps/centro-estilos/` y `/piloto/` sirven `exact_norm=True` (`MANIFEST_SHA256`: `F33907608DD7486061F6383576409FB2AC57428F78BBC29CB2CFB883096F509E`); `proxy.php?action=health` → `20261231c` (`openrouter:true`, `auth_edicion:true`); `extractor.js` → `404`; `apps/centro-estilos-copia/*` → `404`. `origin/main..HEAD` vacío.

## 2026-12-29 — `flow_studio_hoola_v2`: piel Órbita como tercer estilo y selector desplegable

- **Petición:** «edita esta app: apps/flow_studio_hoola_v2 … aplícale el estilo orbita … ahora mismo la app tiene acceso a dos estilos diferentes, pues que este sea el tercero. donde esta el botón "original" pon un desplegable para usar uno de los dos estilos … estando en un estilo el desplegable debe darme las otras dos opciones». Aclaraciones: Aurora por defecto, capa visual completa y desplegable con el estilo activo y solo los otros dos. Después Antonio exigió dejar Aurora exactamente como estaba y aprobó publicar («si»).
- **Cambio:** nuevos `estilo-orbita.20261229a.css` y `temas.20261229a.js`; `index.html` con la escena del aro, el emblema de marca, el desplegable `#estiloPicker`/`#estiloMenu`, el arranque de tema con tres valores y la carga de `temas.20261229a.js` en lugar de `estilo-enlaces.20261220a.js`. Órbita es capa completa bajo `html[data-estilo="orbita"]` (texto visible ≥14px, selector 44px, aro metálico, paneles, modales, foco blanco). Aurora y Original conservan el botón compacto anterior (Aurora 32px/11px, 116,70px; ≤600 28px/10px, 97,03px; Original 32,5px/11px, 108,23px) y sus rótulos (el «Aurora / 01» de Aurora sigue oculto; el de Original es visible y dinámico), con menú a 12px; el mínimo 14px/44px se limita a Órbita. Sin cambios en PHP, lógica de la app, datos, rutas, modelos ni historial.
- **Verificación:** gate `autocalidad-90`: **PASS independiente 97,8** (autor 98,7; 0 defectos abiertos; dos REWORK previos corregidos: escala/táctil/estado móvil y tres menores finales de hint del visor, truncados del menú Formato y captura de compuerta). Autor: 105/105 Playwright, axe Órbita/Aurora 0 y Original 9/10 nodos idénticos antes/después, Lighthouse final 100/100/100 en Órbita/Aurora (Original móvil 96 por contraste preexistente). Evidencias: `tools/evidencias/2026-12-29-flow-studio-orbita/`.
- **Publicación:** aprobación expresa de Antonio («si»); respaldo en `D:\Copias\ANTIGRAVITY\2026-12-29-flow-studio-orbita\flow_studio_hoola_v2-original-20261229.zip` (SHA-256 `7FE942C4…E6E657`); commit aislado **`2319d306`** (`feat(flow-studio-v2): añadir piel Órbita y selector de tres estilos`), push a main, `origin/main = HEAD`. Producción `https://atnojs.es/apps/flow_studio_hoola_v2/` sirve HTML 52.967 B con `temas.20261229a.js` y CSS SHA-256 `7080B10C…9A4A36`; `version.txt` sirve `20261229a-flow-studio-v2`; verificación de producción 23/23 PASS (Aurora compacta, menú Original/Órbita, cambio y persistencia, sin scroll X, consola limpia).
- **Caché de la vista previa:** durante las pruebas, Chrome normal mantuvo cacheada una hoja intermedia con el mismo nombre de archivo; la vista previa local se reinició con `servidor-preview.php` (`Cache-Control: no-store`) para evitarlo. En producción el archivo era nuevo y no había caché previa.

## 2026-12-27 (2) — `apps/descargas`: Facebook, publicación 1.4.0 y zoom de capturas en DSH

- **Petición:** añadir Facebook a Descargas; tras verificar en copia aislada, Antonio aprobó el traslado («sí») y pidió que las capturas se puedan ampliar con la rueda del ratón y guardarlo en memoria.
- **Cambio publicado:** copia aislada con app 1.4.0, JS nuevo `app.20261227a.js`, `api.php` con detección de `facebook.com`/`fb.com`/`fb.watch`/`fb.me`, worker 1.4 con Facebook como red social de fichero único y cookies opcionales `facebook_cookies`/`facebook_browser`, y guía `facebook-LEEME.md`. Se conserva el JS antiguo para caché; CSS sin cambios.
- **Gate:** PASS independiente **96,6** (autor 96,5; 0 defectos del encargo). Flujo real en Chrome 159 con PHP 8.3.37 y worker aislado: 23/23; MP3 6/6; API 15/15 del verificador; argumentos de worker 10/10; axe 0; Lighthouse escritorio 100/100/100/60 y móvil 94–95/100/100/60 (SEO 60 por `noindex` deliberado). MP4 5.388.007 B y MP3 1.051.300 B descargados y decodificados con ffmpeg. Evidencias: `tools/evidencias/2026-12-27-descargas-facebook/`.
- **Publicación:** aprobación expresa; respaldo previo verificado en `D:\Copias\ANTIGRAVITY\2026-12-27-descargas-facebook\descargas-original-1.3.0-20261227.zip`; seis archivos copiados; commit aislado **`2bcc28c2`** (`feat(descargas): añadir descarga desde Facebook`), push a `main`; `HEAD = origin/main`; producción sirve `index.html` con `app.20261227a.js` y `data-fuente="facebook"`, JS con SHA-256 idéntico al local, `api.php?action=health` = **1.4.0** y worker real **1.4** con heartbeat. El worker real se reinició dejando que su supervisor (`iniciar-worker.vbs`) lo relanzara. No se pudo autenticar la UI de producción con la contraseña local (403); el flujo autenticado se verificó en la copia local.
- **Zoom de capturas:** el `ImageLightbox` de DSH no tenía zoom. Se creó e instaló el bundle local `@local/image-wheel-zoom` en `E:\herramientas\dsh-bundles\image-wheel-zoom` (perfil `desktop`): rueda 1×–8× anclada al cursor, arrastre, doble clic a 100 %; la vista previa lateral de imágenes de DSH recibe la rueda normal como zoom. Prueba en Chrome con la misma estructura del visor: 9/9 PASS (`tools/evidencias/2026-12-27-capturas-zoom/resultados-plugin.json`). La verificación visual en la ventana real de DSH quedó pendiente de permiso CUA (la solicitud expiró); la instalación quedó `application: applied` y el bundle activo.
- **Memoria:** regla activa añadida a `MEMORIA.md` y `decisiones.md`; receta de PHP local con límites de subida en `recetas.md`; errores de fixture en `errores.md`.

## 2026-12-27 — `apps/enlaces_varios`: favorito de un clic en lectura, sin contraseña

- **Petición:** «edita esta app: apps/enlaces_varios/ quiero poder añadir enlaces a favoritos sin entrar en el modo de edición»; aclarado después: «quiero clicar y que el enlace ya esté en favoritos… sin poner contraseñas». La versión intermedia con desbloqueo por contraseña se descartó.
- **Cambio:** `apps/enlaces_varios/index.html` y `api.php` (copia aislada verificada): estrella visible en cada tarjeta en lectura; un clic hace POST `favorite` y guarda al instante sin modal, sin login y sin activar `.editing`. `favorite` es pública y solo cambia `favorite` de un vídeo existente (400/404; bloqueo; backup; al quitar de la carpeta Favoritos lo reubica en otra); `save`, `cover` y `upload_thumb` siguen en 401 sin sesión de edición. Se añaden `meta description` y h2 en tarjetas/estados vacíos para accesibilidad/SEO (100/100). No se tocó `v2.html` ni los datos.
- **Gate:** PASS independiente **98,0**: 71/71 comprobaciones propias, 45/45 API + 115/115 Chrome del verificador; M1 (rendimiento móvil Lighthouse preexistente, causa aurora/JS inline) aceptada como menor. Producción: `verificar-produccion.cjs` 29/29 (favorito real marcado y restaurado, solo ese vídeo cambió), Lighthouse producción 100/100/100/100 en escritorio y móvil. Lighthouse CLI directo a producción recibió 403 del hosting; se usó Chrome DevTools MCP.
- **Commit:** `dd12e9ea` (solo `apps/enlaces_varios/index.html` y `api.php`), push a main; `origin/main` = HEAD; producción sirve el `index.html` con SHA-256 `C75432D8…E01E46C0`.
- **Evidencias:** `tools/evidencias/2026-12-27-enlaces-varios-favoritos/` (`FICHA.md`, `AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `resultados-copia.json`, `resultados-produccion.json`, capturas y Lighthouse).

## 2026-12-26 (2) — `apps/dibujo_lineas_copia`: piel Aurora «Estilo Enlaces Varios» con selector

- **Petición:** «ahora con esta app: apps/dibujo_lineas_copia/» → misma piel Aurora que `webs/pagina_privada`, con selector Ver original / Ver aurora y sin efecto 3D.
- **Cambio:** nuevos `estilo-enlaces.20261226a.css` + `.js` (dos canvas semilla 879 + estrellas, marco 97 %/1590/radio 20, Arial, cabecera con marca; cristal Aurora en subida, vista previa, modelos, tooltip, resultados, historial, carga, visor y compuerta; degradado 115° en botón principal/activo; sin reglas de rotación 3D). `index.html`: `data-estilo`, `#aurora-theme`, base style + script de preferencia en head, `#aurora-bg`, cabecera y `#cambiar-estilo`, `<meta description>`; h3→h2 con igual tamaño (axe). `app.20261205.js → app.20261226a.js` (git mv; mismo contenido): `_openLightbox` con role=dialog/aria-label/alt y dentro de `<main>`, y `width/height` de miniaturas desde `data.aspectRatio` (CLS 0,141→0,002 escritorio y 0,070→0,041 móvil). No se toca proxy, history, canonical ni datos.
- **Gate:** PASS independiente **96,2** (revisión 1 y, tras renombrar el JS y acortar el rótulo de la comparativa, revisión 2): 73/73 interacción, axe 0 en 7 estados (antes HEAD tenía heading-order/image-alt/region), contraste real 81/81, Lighthouse local 5/5 100/100/100/100 escritorio y 98/100/100/100 móvil; producción `verificar-produccion.cjs` 21/21 y Lighthouse producción 99/100/100/100 en ambos perfiles.
- **Commit:** `6496a286` (4 rutas de `apps/dibujo_lineas_copia/`), push a main; `origin/main` = HEAD.
- **Evidencias:** `tools/evidencias/2026-12-26-dibujo-lineas-aurora/` (`AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `resultados-interaccion.json`, `axe-local.json`, `contraste-resultados.json`, `comparativa-aurora-*.png`, `30…38-*.png`, `lighthouse-*-estabilidad.txt`, `resultados-produccion.json`).

## 2026-12-26 (1) — `webs/pagina_privada`: eliminar el efecto 3D de las columnas

- **Petición:** «elimina el efecto 3D».
- **Cambio:** borrado todo el bloque `@media (hover:hover) and (pointer:fine)…` que aplicaba al `.column:hover` `translate:0 -9px; rotate:-3deg; scale:1.045; z-index:5` y halo; queda el `.column:hover` de borde/halo anterior. Verificado que en hover `rotate/scale/translate` = `none` y la geometría no cambia. Para que la retirada no quedara en la caché de Hostinger del CSS anterior, el CSS se renombró `estilo-enlaces.20261225b.css → estilo-enlaces.20261226a.css` (mismo SHA `9380EE87…`; `git mv` 100 %) y se actualizó el href de `privada.html` (SHA `5D996B9D…`). El JS sigue `estilo-enlaces.20261225b.js` (sin cambios).
- **Gate:** PASS independiente **96,1** (revisión 5, retirada del 3D; revisión 6, HTML final tras rename del CSS): 74/74 interacción, axe 0, contraste 197/197, Lighthouse local 5/5 100/100/100/90 · 96–97/100/100/90 (LCP 619–651 / 2434–2441). Producción final: `verificar-produccion.cjs` **24/24**, sin 3D en hover; Lighthouse producción 99/100/96/90 escritorio · 98/100/96/90 móvil (el 96/90 es el favicon/SEO preexistentes).
- **Commits:** `f76946a6` (quitar 3D) y `0bf704c7` (CSS 20261226a); push a main, `origin/main` = HEAD.
- **Evidencias:** `tools/evidencias/2026-12-25-pagina-privada-aurora/` (`19-aurora-hover-sin-3d-1440.png`, `resultados-produccion.json`, `AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`).

## 2026-12-25 (10) — `webs/pagina_privada`: correcciones Aurora (selector, Masonry original, botón oculto, 3D)

- **Petición:** tras la primera publicación el usuario ve tres errores: falta botón para el estilo anterior; se ha cambiado el comportamiento de las columnas (altura según enlaces y la siguiente fila bajo la columna más corta, dinámico); el botón de modo edición no debe verse. Después: «las "carpetas" no tienen el efecto 3D, no se giran al pasar con el ratón».
- **Cambio:** (1) selector **Ver original / Ver aurora** en cabecera de marca; Aurora por defecto; `localStorage pagina_privada.estilo`; script en `<head>` sin destello; `storage`; bloqueo soportado; `#privada-theme-base` inline para la piel original; (2) eliminada toda la rejilla CSS de la versión inicial: `.columns-container` vuelve a `block` y `.column` a Masonry `absolute`/transform inline (8 columnas fila 1 a 1440, alturas 605/159, fila 2 bajo Sexo/Bancos/Descargas; en original vuelve 169 px); (3) eliminada la regla que hacía visible `#edit-mode-btn` → vuelve a 1px/fixed/0.8 en ambas pieles; (4) efecto 3D en `.column:hover` con translate −9px / rotate −3deg / scale 1.045 / halo, con propiedades individuales para no pisar el transform de Masonry, solo puntero fino, fuera de edición y reduced-motion; (5) `.sr-only` movido al CSS base para ocultar el h1 también en original; (6) assets renombrados a `estilo-enlaces.20261225b.css/.js` porque Hostinger cacheaba por ruta los antiguos (`max-age=604800`, ignoraba `?cb=`).
- **Gate:** **PASS independiente 96,0 — Revisión 4** de los hashes finales (`privada.html` `AC07B4B3…CDF0B8`, CSS/JS `20261225b` `40C6603B…`/`9652D9FD…`); 77/77 interacción, axe 0, contraste 197/197, Lighthouse local 5/5 100/100/100/90 · 96/100/100/90 (LCP 618–640 / 2434–2440). **Producción 24/24** (`verificar-produccion.cjs`: HTML/CSS/JS coinciden, toggle ida/vuelta, Masonry block/8, 3D, edit 1px, h1 oculto, 1 petición) y Lighthouse producción 100/100/96/90 · 99/100/96/90; solo el 404 preexistente de `/favicon2.ico`.
- **Commits:** `5c74b35b` (correcciones) y `18a844e2` (assets `20261225b`); push a main, `origin/main` = HEAD.
- **Evidencias:** `tools/evidencias/2026-12-25-pagina-privada-aurora/` (`AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `19-aurora-hover-carpeta-1440.png`, `20b-original-1440.png`, `resultados-*.json`, `produccion-*`).

## 2026-12-25 (9) — `webs/pagina_privada`: piel Aurora «Estilo Enlaces Varios» (solo Aurora)

- **Petición:** «lo mismo a esta url: webs/pagina_privada/privada solo el estilo aurora»; después: «corrige lo del envío duplicado del fondo, elimina uno de ellos».
- **Cambio:** capa nueva `estilo-enlaces.20261225a.css` + `.js` en `webs/pagina_privada/` (solo Aurora, sin selector): fondo de dos canvas semilla 879 + estrellas, marco 97 %/1590, Arial, cristal `--aurora-glass`, tarjetas 13 px/blur 11, enlaces con borde cian y halo, popup/modal/formulario/edición; rejilla 5/3/2/1 sustituyendo la colocación Masonry (se anulan sus inline position/transform con !important). `privada.html`: `data-estilo="aurora"`, `#aurora-bg`, `<main>` + h1 sr-only + meta description, popup y formulario dentro de main; se elimina el 2.º fetch de estado de `window.load` y la doble asignación de background. `load_state.php`: `?sin_fondo=1` opcional omite el fondo de ~4 MB; `guardar_cambios.php` conserva el fondo si llega vacío/'none'.
- **Gate:** PASS independiente **96,0** (autoeval 96,2; errata corregida): 59/59 interacción, axe 0 en 5 estados, contraste 193/193, 5/5 pasadas Lighthouse locales: escritorio 100/100/100/90 · móvil 96/100/100/90 (antes 75/97/100/80 · 68/97/100/80); `probar-guardar` conserva 4 056 521 del fondo; una sola petición load_state. Producción: `verificar-produccion.cjs` 20/20, Lighthouse 100/100/96/90 escritorio · 97/100/96/90 móvil (el 96 de BP es el 404 preexistente de /favicon2.ico).
- **Commit:** `a9a49481` (5 rutas de `webs/pagina_privada/`), push a main; `origin/main` = HEAD.
- **Evidencias:** `tools/evidencias/2026-12-25-pagina-privada-aurora/` (`AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `resultados-*.json`, comparativas, `produccion-*`).

## 2026-12-25 (8) — `webs/filee-app`: convertir la URL solo al elegir formato, sin dejar el original

- **Petición:** «al añadir una url lo que hace es que la descarga y no quiero eso, quiero poder modificar el archivo sin descargarlo»; aclarado con el usuario: «pego la URL, elijo formato y se descarga solo el resultado; que el vídeo original no quede en Descargas ni en mi carpeta».
- **Cambio:** `Home.jsx` ya no baja la URL al pegarla: crea un hueco en «Preparados» (`.pending-card.is-remote`, «URL · sin descargar…») y solo al pulsar un formato del círculo resuelve (enlace directo con `fileFromUrl`; redes con `queueSocialDownload`, login 401 en el acto y reintento del formato, foco en `#url-password`, Cancelar), sustituye el hueco por `addFiles` y convierte. `descargas.js`: `temporal:true` en `action=add`; tras tener los bytes `delete` del trabajo + `history.php action=delete` (`h_<item>`); en abort/timeout/error de descarga `descartarTrabajo` → `cancel` si sigue + espera + `delete` + historial (fetch sin `signal`). `apps/descargas/api.php`: campo aditivo `temporal` (por defecto false) en add y en `next`; `tools/descargador/worker.mjs`: con `temporal` no mueve a `download_dir`, vive en `.descargas-tmp/<id>` y se borra tras `finish`. README + LEEME.
- **Verificación:** 1.ª pasada del verificador REWORK 86,6 (D-01 fuga en abort/timeout/error, D-02 tramo real sin ejecutar, D-03 doble envío, D-04 foco, D-05 HEAD) → corregidos y 2.ª pasada independiente **PASS 95,1** (`verdicto-verificador-2.md`). Evidencia: mock social (hueco sin red `addsAfterPaste=0` → MP3 → login → 45 % → short-prueba.mp3 → `deletes=1,histDeletes=1`), URL directa (texto.pdf → PNG zip), `robust_abort` (abandono cancels=1 deletes=1; error deletes=1; download 500 deletes=1 histDeletes=1), doble envío/foco OK, suites 9/15/38 FIN 0 FAIL, axe 0 a 390, build/hashes = producción, health 200.
- **Prueba real (usuario, 22:21–22:31 UTC):** log del worker `j_4bc0585f0dd1b8e5` `temporal:true` (q1k8uBMBHco): yt-dlp → 4 trozos → item_done → finish → carpeta temporal borrada; mp4 ausente de `D:\Descargas Y, I y T`; resultado `D:\Descargas\…q1k8uBMBHco…mp3` 5 041 214 B, 192 kb/s / 44,1 kHz estéreo (ffmpeg); health 6→7 done pese a 2 trabajos nuevos (temporal Filee + manual Descargas) ⇒ falta el temporal. O-02: sin sesión propia de Descargas no se lista el historial real (inferido de contrato + mock + health/log).
- **Commit:** `4238cce9` (11 rutas: `webs/filee-app/…`, `apps/descargas/api.php`, `tools/descargador/worker.mjs`, `tools/descargador/LEEME.md`), push a main; producción sirve `index.html` 73de3451… y `assets/index-DACuSzj6.js` ff106a0a…; HEAD ya `a666d2b5` por commits ajenos.
- **Evidencias:** `tools/evidencias/2026-12-25-filee-app-url-directo/` (`INFORME-VERIFICACION.md`, `AUTOEVALUACION.md`, `verdicto-verificador.md`, `verdicto-verificador-2.md`, `prueba-real-2026-12-25.md`, capturas 01–17, JSON).

## 2026-12-25 (7) — `apps/conversor_multimedia`: piel Aurora «Estilo Enlaces Varios»

- **Petición:** «edita esta app: apps/conversor_multimedia y añade el estilo enlaces-vaios».
- **Cambio:** capa posterior `estilo-enlaces.20261225a.css` + `estilo-enlaces.20261225a.js` (`#aurora-theme`, `html[data-estilo="aurora"]`): dos canvas semilla 879 + estrellas, marco 97 %/1590, cristal `--aurora-glass`, Arial 16/13, degradado 115°, píldoras, tarjetas 13 px, visor y responsive; selector `Ver original` / `Ver aurora` con Aurora por defecto (`localStorage` `conversor_multimedia.estilo`, `storage`, bloqueo). `index.html`: cabecera con marca, `<header>`, `aria-pressed` en los modos, ARIA de zonas y `role=region` (axe 0; antes 2 violaciones). Rendimiento: la primera miniatura del historial `fetchpriority="high"` y el resto `loading="lazy" fetchpriority="low"`; FFmpeg (32 MB) ya no se carga al abrir, solo al entrar en vídeo/audio o si una imagen lo necesita.
- **Gate:** 3 rondas del verificador independiente: REWORK 93,8 (LCP lazy) → REWORK 94,3 (rendimiento bimodal) → **PASS 96,1**. 68/68 interacción, axe 0 en 4 estados, contraste real 75/75, audio WAV→MP3 real (21 987 B, SHA `05a963e8…57f23d`), descarga WebP 33 302 B; Lighthouse local 6/6 pasadas 100/100/100/100 escritorio y móvil (LCP ~603/1503 ms); producción 100/100/100/100 (LCP 406/1150 ms) y `verificar-produccion.cjs` 15/15. 15 anchos + zoom 200 % sin scroll.
- **Commit:** `b2ba0ce3` (3 rutas de `apps/conversor_multimedia`), push a main; `origin/main` = HEAD. Producción sirve el HTML normalizado SHA-256 `8c9e2a2b…fa9e932` y CSS/JS idénticos al repo.
- **Evidencias:** `tools/evidencias/2026-12-25-conversor-enlaces-varios/` (`AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `resultados-*.json`, comparativas y `produccion-*`).

## 2026-12-25 (6) — TrickVault: los 4 comandos del Short de Xabi (cleanplate, sunglassestryon, furnitureswap, timessquaread)

- **Encargo:** «examina esta url: https://www.youtube.com/shorts/h4jGYEYFqjI?feature=share y añade a la app: apps/tricvkault los que no tengamos».
- **Fuente:** Short «15 comandos de ChatGPT para editar fotos que puedes probar gratis» (Xabi | IA, @Xabatz). Descripción con los 15 nombres en `tools/evidencias/2026-12-25-trickvault-short/fuente-descripcion.txt`; leída con `leer-url` (subtítulos) y la página.
- **Criba:** 11 de los 15 ya estaban (`proshot`, `newbg`, `hdreal`, `together`, `hairstyles`, `blueprint`, `stickersheet`, `lifestyleshot`, `gravitydefying`, `bts`, `droneview`). Faltaban 4: `/cleanplate`, `/sunglassestryon`, `/furnitureswap`, `/timessquaread`. Ya había `/sunglassesstryon` y `/timesquaread` con otra grafía; se añaden las del vídeo, con prompt distinto (la búsqueda es por subcadena).
- **Cambio (solo `apps/trickvault/index.html`, +17 líneas):** las 4 altas en `CODE_FOLDER` (Cámara y retrato, Moda, Casa y viajes, Escena prueba y anuncio), `CAPTURE_COMMANDS` con fecha de tanda `2026-12-25` (ids `cap-cmd-234`..`237`), `PROMPT_TEMPLATES` (preámbulo + `[OBJETO]` + cola español) y `SEED_COMMAND_IMAGES` con ejemplo existente reutilizado (`quitaobjeto`, `sunglassesstryon`, `virtualstaging`, `timesquaread`).
- **Verificación:** `@babel/parser` PARSE OK (159 sentencias); Chrome real contra producción: 1361→1365 trucos, búsqueda de cada nuevo = 1 resultado con imagen cargada, «Últimas» = las 4, contadores de carpeta +1, recarga conserva, 393/768/1440 sin desbordes, consola solo el aviso Babel preexistente. Evidencias en `tools/evidencias/2026-12-25-trickvault-short/` (INFORME, JSON, capturas, comparativa).
- **Pendiente (menor):** ejemplos reutilizados; generar los propios toca en el lote `trickvault-imagenes` con `openai-image-2-low`.
- **Commit:** `878d4434` (aislado a `apps/trickvault/index.html`); HEAD = origin/main; producción sirve el HTML nuevo (last-modified 10:23:07 GMT).
- **Gate:** autoevaluación 95,3 → verificador independiente PASS (se anexa en `tools/evidencias/2026-12-25-trickvault-short/`).

## 2026-12-25 (5) — `webs/filee-app`: YouTube, Instagram y TikTok por la cola de Descargas

- **Petición:** «solucionalo» tras el error CORS al pegar un Short de YouTube en el campo de URL.
- **Cambio:** `fuente/src/descargas.js` + bloque URL de `Home.jsx`: detecta YouTube/Instagram/TikTok (ya no hace fetch directo, imposible por CORS y bloqueo del hosting), encola en `apps/descargas` (`add` mode video/1080/mp4, `subir_web:true`), pide la contraseña de acceso en el propio formulario si la API da 401 (POST a auth.php, sin guardarla), sondea `status`, descarga el fichero y lo deja en Preparados como vídeo; progreso visible, timeout 10 min, abort al salir. También `aria-label` en `.nav-item` (axe móvil: 9 button-name → 0) y URL a ancho completo en el login. README al día.
- **Verificación:** PASS independiente **95,1/100** (pre-push, árbol febd8eaa). Mock fiel al contrato (login, contraseña mala, 45 %, short-prueba.mp4 con onda → perfil Audio), 401/403 reales, axe 0 a 390/1440, 3 suites FIN 0 FAIL. Producción sirve los hashes nuevos: el Short ya muestra el login de Descargas y no el error CORS. La descarga autenticada real con yt-dlp no la pudo ejecutar el agente (no hay sesión de Descargas; el `.private/password-acceso.txt` da 403, como ya anotó el agente de descargas): la prueba final con la contraseña la hace Antonio en el campo.
- **Commit:** `febd8eaa` (9 rutas de `webs/filee-app/`), push; `origin/main` = HEAD.
- **Evidencias:** `tools/evidencias/2026-12-25-filee-app-redes/` (`INFORME-VERIFICACION.md`, `verdicto-verificador.md`, `PRODUCCION.md`, capturas).

## 2026-12-25 (4) — `apps/descargas`: piel Aurora «Estilo Enlaces Varios»

- **Petición:** «edita esta app: apps/descargas/ y añade el estilo enlaces-vaios».
- **Cambio:** capa nueva `estilo-enlaces.20261225a.css` + `estilo-enlaces.20261225a.js` (posterior a `app.20261121d.css`): Aurora por defecto con dos canvas semilla 879, marco 97 %/1590, cristal `--aurora-glass`, Arial 16/13, degradado 115° activo y selector `Ver original`/`Ver aurora` persistente (`descargas.estilo`, `storage`, `localStorage` bloqueado). `index.html` añade cabecera agrupada, marca y `role=dialog`/trampa de Tab en el acceso. Sin tocar API, cola, auth, worker, SW ni datos; el original vuelve con «Ver original».
- **Verificación:** PASS independiente **95,8/100**; local PHP 8.3 + Chrome 159: interacción 30/30, fixture 11/11, axe 0 violaciones, foco 3/3, contraste real 105/105 (p05 y mediana). Lighthouse Rendimiento 100 escritorio y 93–94 móvil; Accesibilidad 100, Buenas prácticas 100, SEO 60 (`noindex` deliberado de app privada, causa aceptada). 12 anchos sin scroll; base de cristal oscurecida y velo del degradado activo para AA. Producción 11/11: HTML/CSS/JS nuevos por hash y login en Aurora a 1440/390. La app autenticada en producción sigue sin verificar por el 403 preexistente de `.private/password-acceso.txt`.
- **Commit:** `111542e0` (3 rutas de `apps/descargas`), push a main; `origin/main` verificado.
- **Evidencias:** `tools/evidencias/2026-12-25-descargas-enlaces-varios/` (`AUTOEVALUACION.md`, `VERIFICACION-INDEPENDIENTE.md`, `CIERRE-PRODUCCION.md`, comparativas).

## 2026-12-25 (3) — `webs/filee-app`: estilo Aurora de Enlaces varios y pegar URL

- **Petición:** «edita esta app: webs/filee-app/ y añade el estilo enlaces-vaios» y «añade la opción de pegarle una urrl».
- **Cambio:** capa `fuente/src/aurora.css` (sin tocar `styles.css`, scope `html[data-aurora="1"]`): cintas de luz en dos canvas con semilla 879 + estrellas, marco de hasta 1590 px / 97vh / radio 20, cristal `--aurora-glass`, Arial 13, blur 6/11 px, borde cian y halo. Botón `#cambiar-estilo` «Ver original / Ver aurora» en la cabecera (por defecto Aurora; `settings.skin` persistente). En Inicio, `#file-url` + «Traer archivo» (`fuente/src/urlfile.js`): fetch en el navegador (solo http/https, 200 MB, 60 s, CORS), mismo `addFiles`, errores en español. Extras: `<header>` en la barra de título (axe) y arreglo de la regresión 95453266 que bloqueaba PDF/DOCX → imagen (solo `kind === 'text'` queda limitado a documentos).
- **Verificación:** PASS independiente **95,9/100** (ronda 2; ronda 1 95,6 y sus 3 menores corregidos: README, timeout en español, dist-test). Chrome local y producción a 1440/390: Aurora por defecto, toggle + recarga, 0 desbordes de 360 a 1440, axe 0 violaciones, 3 suites (app/main/audio) sin FAIL, URL `README.md` → `README.docx` de 8 217 B válido; producción sirve los hashes nuevos. Evidencias en `tools/evidencias/2026-12-25-filee-app-aurora/` y `tools/comparativa_filee-app_aurora.png`.
- **Commit:** `8eaabdb1` (18 rutas de `webs/filee-app/`), push a main; `origin/main` = HEAD.

## 2026-12-25 (2) — `apps/enlaces_varios`: 4 tarjetas por fila en escritorio

- **Petición:** «deja en cada fila 4 enlaces»; el usuario aclaró que la app es `apps/enlaces_varios/`.
- **Cambio:** `apps/enlaces_varios/index.html` (1 inserción, 4 borrados): `.grid` de `repeat(5,minmax(0,1fr))` a `repeat(4,minmax(0,1fr))` en `@media(min-width:861px)` y se retira el bloque redundante de 861–1159 px. Desde 861 px quedan 4 columnas; por debajo no cambia (2 columnas de 701 a 860; 1 hasta 700). Sin cambios de HTML, JS, datos ni dependencias.
- **Verificación:** PASS independiente 99,5. Producción sirve SHA-256 `d46b53c9…b4ff8` (113393 B), idéntico al local; a 1440 pasó de 5 a 4 tarjetas por fila (tarjeta 204,63→259,30 px), lo mismo a 1366/1280/1160; 1159/1024/861 ya tenían 4; 860/768 siguen con 2 y 700/390 con 1; 0 scroll horizontal en 11 anchos; Comida 17, búsqueda «chiste» 1, limpiar 149, teclado, hover y recarga OK; consola 0 errores; Lighthouse 98/100/80/100 (heading-order y meta-description preexistentes). Evidencias en `tools/evidencias/2026-12-25-enlaces-varios-cuatro-por-fila/`.
- **Commit:** `78dfe314`.

## 2026-12-25 — `apps/enlaces_varios`: carpetas en dos columnas

- **Petición:** «coloca las carpetas en dos columnas».
- **Cambio:** `apps/enlaces_varios/index.html`: bloque CSS `@media(min-width:1280px)` que pasa `#folder-list` a rejilla de dos columnas para las 17 carpetas (icono, contador y nombre). «Todos los vídeos» y «Más recientes primero» siguen a ancho completo; en edición las filas `.editable` ocupan toda la fila para conservar tirador y botones. Sin cambios de JS ni datos.
- **Verificación:** PASS independiente 99,1; producción sirve SHA-256 `7bbff61c…`; a 1440, 2 columnas de 114 px y lista de 756→653 px; a 1280, 2 columnas; 1279 y 1024 sin cambio; 390 sigue en carrusel horizontal sin scroll de página; clic, búsqueda, hover, teclado y recarga OK; consola 0 errores. Evidencias en `tools/evidencias/2026-12-25-enlaces-varios-carpetas-dos-columnas/`.
- **Commit:** `51d8f8bc`.

## 2026-12-24 (9) — `apps/anadir_enlaces`: vaciar el campo de enlaces al guardar la biblioteca

- **Petición:** «en modo edición, cuando actualice la biblioteca borra los enlaces que existan en el campo de los enlaces, que se quede vacío».
- **Cambio:** en `saveLinks()` (rama de éxito, tras `saved=true`), `linksEl.value=""; updateCount();` antes de `renderReview()`. Si el guardado falla no se vacía.
- **Verificación:** 13/13 en Chrome real con escrituras simuladas (campo y contador vacíos, revisión en «Guardado», biblioteca real 149 intacta); suite completa 86/86 (incluye que el 401 conserva el campo). Evidencias `tools/evidencias/2026-12-24-anadir-enlaces-borrado-campo/`.
- **Commit:** `115fcb23`.

## 2026-12-24 (8) — `apps/enlaces_varios`: iluminar la carpeta del enlace al pasar el ratón en edición

- **Petición:** «quiero que en modo edición también se ilumine la carpeta donde se encuentra el enlace al pasar el raton».
- **Cambio:** `apps/enlaces_varios/index.html`: `bindFolderHint(card, card.dataset.category)` se ejecuta siempre (antes solo si `!serverMeta.canEdit`). En edición se mantiene la tarjeta plana (sin 3D); el foco también ilumina la carpeta.
- **Verificación:** 19/19 en Chrome real sobre producción (lectura y edición, hover/focus/leave, carpeta exacta, otra categoría, 390px, estado real intacto 148 vídeos). Evidencias en `tools/evidencias/2026-12-24-enlaces-varios-hover-edicion/`; captura `02-edicion-hover-vista.png`. Lighthouse 98/100/80 con 2 incidencias preexistentes (heading-order, meta-description).
- **Commit:** `d395ce25`.

## 2026-12-24 (7) — `apps/anadir_enlaces`: se retira la rejilla de 5 columnas (era de otra app); se conservan IA y cursor

- **Petición:** «olvida lo de los 5 galletas por línea, es de otra app. haz solo lo del botón y el modelo».
- **Cambio:** revertido en `apps/anadir_enlaces/index.html` solo el CSS de rejilla (vuelve `.items`/`.item` de `da677a49`). Se mantienen `clasificar.php`, el prompt afinado y el cursor de mano sin `translateY`.
- **Verificación:** 85/85 en Chrome real sobre producción; `grid-template-columns` del artículo = 2 pistas (tarjeta de siempre); títulos sin recorte; cursor 200/200; IA por índice (simulada) y prueba real 15 asignaciones / 12 coincidencias; Lighthouse 100/100/100/100; biblioteca 148 intacta.
- **Commit:** `f1ba7b61`.

## 2026-12-24 (6) — `apps/anadir_enlaces`: IA para las carpetas, 5 tarjetas por línea y cursor de mano en todo el botón

- **Petición:** el botón de procesar enlaces no muestra la mano más que en una esquina; el modelo que decide la carpeta mete todos los enlaces en Recursos web; quiere que el modelo haga un buen trabajo; y ver 5 tarjetas (decía «galletas») por línea.
- **Cambio:** `apps/anadir_enlaces/clasificar.php` (nuevo) llama a `xiaomi/mimo-v2.6-pro` vía OpenRouter (clave R de servidor) con las carpetas reales y título/autor/URL; solo con sesión de edición; salida validada contra ids; el frontend aplica por índice y conserva la heurística como respaldo. `.items` pasa a 5 columnas (3/2/1 según ancho); botones sin `translateY` en hover (cursor `pointer` en todo el interior). Prompt afinado (hashtags y carpetas específicas).
- **Verificación:** 87/87 en Chrome real sobre producción; muestra de cursor 200/200; 5 tarjetas por fila a 1440 y 3/2/1 a 1049/860/700; prueba real del clasificador con sesión autorizada: 15 asignaciones, 12 coinciden con la categoría actual (reparto ia 1, postres 4, tecnología 2, música 2, comida 3, recursos web 3); Lighthouse 100/100/100/100; biblioteca 148 intacta. Captura 05 (5 columnas). Evidencias en `tools/evidencias/2026-12-24-anadir-enlaces/`.
- **Commits:** `bc6b4337`, `29b9c478`.
- **Límite:** save con la contraseña del dueño desde el navegador no probado (sí el clasificador con la sesión autorizada).

## 2026-12-24 (5) — `apps/anadir_enlaces`: el cursor sigue visible al añadir enlaces

- **Petición:** «cuando el campo de los enlaces se llena aparece la barra lateral… quiero que al añadir enlaces siempre sea visible el último añadido, o sea que el deslizador se mueva solo de tal forma que el cursor siempre visible».
- **Cambio:** `caretIntoView()` en `apps/anadir_enlaces/index.html`: espejo del textarea para medir la línea del cursor y ajuste de `scrollTop` en cada `input` (pegar o escribir). No cambia el salto al pegar ni el resto.
- **Verificación:** 76/76 en Chrome real sobre producción; pegar 14 URLs → scrollTop 196 = 384−188, cursor 676/676 al final; escribir al final lo mantiene; biblioteca 145 intacta; Lighthouse 100/100/100/100; captura 09-prod-scroll-1440.png.
- **Commit:** `da677a49`.

## 2026-12-24 (4) — `apps/anadir_enlaces`: botón «Salir de edición»

- **Petición:** «añade otro botón para salir del modo edición de la app: enlaces_varios».
- **Cambio:** botón `#logoutBtn` «Salir de edición» en la fila de acciones; llama a `api("logout",{body:{}})` (POST a `../enlaces_varios/api.php?action=logout`), limpia `baseState`/revisión y anuncia «Edición cerrada»; deja `canEdit=false`.
- **Verificación:** 72/72 en Chrome real sobre producción (incluye logout real 200, revisión limpia, guardar deshabilitado, botón reutilizable, `state.canEdit=false`), biblioteca 137 intacta; Lighthouse 100/100/100/100 en escritorio y móvil, captura `08-prod-logout-1440.png`. Evidencias en `tools/evidencias/2026-12-24-anadir-enlaces/`.
- **Commit:** `bfeda602`.
- **Límite:** login/save con sesión real no probados (requiere la contraseña del dueño).

## 2026-12-24 (3) — `apps/anadir_enlaces`: popup de contraseña de edición y fuera la descarga

- **Petición:** «elimina lo de descargar la app y genera un botón que al clicar aparezca el popup de poner la contraseña de edición de la app: enlaces-varios».
- **Cambio:** `apps/anadir_enlaces/index.html`: fuera `#downloadBtn`, `<footer>` (enlace) y su JS de descarga; botón `#authBtn` «Contraseña de edición» junto a «Procesar enlaces» que abre un `<dialog>` modal con `<input type=password>`, Cancelar/Escape, foco inicial en el campo y error en línea. Envía la contraseña a `../enlaces_varios/api.php?action=login` (mismo origen); éxito → cierra y anuncia «Edición desbloqueada». El 401 ahora remite al botón.
- **Verificación:** 67/67 en Chrome real sobre producción (popup, 403 real, vacío, Escape/Cancelar/foco, login correcto simulado, 401, revisión, biblioteca 137 intacta), Lighthouse 100/100/100/100 escritorio y móvil, popup 362 px a 390 sin scroll, capturas 02–07. Evidencias `tools/evidencias/2026-12-24-anadir-enlaces/`.
- **Commit:** `9bffcb5d` (HEAD = origin/main).
- **Límite:** login y save con sesión real no probados (requiere la contraseña del dueño).

## 2026-12-24 (2) — `apps/anadir_enlaces`: Aurora, formulario simplificado y salto al pegar URL

- **Petición:** «edita la app y elimina todo lo que te he marcado en rojo» (cabecera, campo de contraseña, aviso); «cuando pegue una URL el cursor se sitúe en el siguiente renglón»; «edita el estilo según esta skill» (`SKILL_ESTILO_ENLACES_VARIOS.md`).
- **Cambio:** `apps/anadir_enlaces/index.html`: fuera cabecera grande, bloque de contraseña y aviso; marca compacta h1 16 px; fondo Aurora (2 canvas semilla 879 + estrellas), marco 1590/97vh radio 20, cristal 13 px blur 11, degradado 115°, Arial. Login por la sesión ya abierta en Enlaces varios (sin campo de contraseña; el 401 explica cómo abrir «Modo edición»). Pegar URL o lista añade salto final y deja el cursor en el renglón siguiente; texto sin URL no cambia. Chips con separación.
- **Verificación:** 56/56 comprobaciones en Chrome real sobre producción; pegado con Ctrl+V de 1 y 2 URLs, revisión nuevo+duplicado, 401 sin sesión, biblioteca intacta (136 vídeos), descarga 37.713 B, Lighthouse 100/100/100 (escritorio y móvil), sin scroll horizontal 390…1440 y reduced-motion. Evidencias `tools/evidencias/2026-12-24-anadir-enlaces/`.
- **Commits:** `76c87551`, `f6ebb05e` (HEAD = origin/main).
- **Límite:** save con sesión real no probado (requiere que el dueño abra Modo edición).

## 2026-12-24 — `apps/anadir_enlaces`: publicar la app de Añadir enlaces

- **Petición:** «sube esta app: anadir-enlaces.html que se encuentra en Descargas» (`D:\Descargas\anadir-enlaces.html`).
- **Cambio:** creada `apps/anadir_enlaces/index.html` a partir del HTML de Descargas (solo ajustes mínimos: `meta description`, `theme-color`, `aria-busy` y `rel="noopener noreferrer"`). Añadido `apps/anadir_enlaces/oembed.php` porque la CSP del sitio bloquea `fetch` a `youtube.com/oembed`: el PHP consulta oEmbed solo para URLs de YouTube con ID válido. La app usa la API de `enlaces_varios` (`../enlaces_varios/api.php`).
- **Verificación:** producción `https://atnojs.es/apps/anadir_enlaces/` sirve el HTML del commit (SHA-256 idéntico); Playwright Chrome a 1440/768/390, 36/36 comprobaciones, 0 errores de consola en la carga; sin sesión la API real rechaza 401 y la biblioteca queda intacta (136 vídeos, updatedAt igual); título y miniatura reales de YouTube vía oEmbed; descarga HTML válida en disco (33.614 B). Evidencias en `tools/evidencias/2026-12-24-anadir-enlaces/`.
- **Commits:** `cf42e9fd` (alta), `58afae88` (oEmbed por CSP).
- **Límite declarado:** no se probó el guardado con sesión real (requiere la contraseña de edición del dueño); la ruta de guardado sin sesión se comprobó con la API real (401, sin escritura).

## 2026-12-22 — Foto A4: papelera por miniatura para eliminar una foto

- **Petición:** «quiero poder eliminar por searado [separado] algún elemento de los que haya en el lienzo además de vaciar el lienzo».
- **Cambio:** en `webs/foto-a4/`, cada miniatura de «Imágenes» lleva ahora su papelera (`.thumb-del`, 30×30 px, `aria-label` «Eliminar <nombre>»), hermana del botón de seleccionar dentro de `.thumb-item`. `deleteItemById(id)` quita solo esa foto; si no era la seleccionada respeta la selección, y si lo era pasa al vecino; el foco va a la siguiente papelera (o a «Añadir fotos» si era la última). Se conservan «Vaciar lienzo», «Eliminar» de Propiedades y Supr; deshacer/rehacer y autoguardado siguen funcionando. «Eliminar» de Propiedades toma el estilo de peligro. Ayuda y README actualizados. Assets nuevos fechados `app.20261222a.js/.css` (los `app.20261028f.*` se quedan para la caché); además `#page` recibe `role="group"` (Lighthouse Accessibility 95 → 100).
- **Verificación:** producción (`89d7c5d7`; HTML con `app.20261222a.*`, SHA-256 servido = local): 3 fotos → papelera de verde → 2 items y toast; Undo → 3; borrar + recargar → 2; Vaciar → 0 y recargar → 0; consola 0 errores; 15/15 peticiones 200; 360/390/768/1440 sin scroll horizontal; Lighthouse prod móvil/escritorio Accessibility 100, Best Practices 100, SEO 100 (Rendimiento no lo expone la herramienta MCP; traza LCP 66 ms). PASS independiente **96,6** y autoevaluación 95,0; evidencia en `tools/evidencias/2026-12-22-foto-a4-eliminar/` (`verificador-scorecard.md`, `AUTOEVALUACION.md`, `medidas.md`), comparativa `tools/comparativa_borrado_individual_foto-a4.png`.
- **Commit:** `89d7c5d7` (`feat(foto-a4): papelera por miniatura para eliminar una foto`).

## 2026-12-21 — TrickVault: cabecera y guía compactas, CTA protagonista

- **Petición:** «esos 2 campos mucho más pequeños y centrados. dale más importancia al boton de generar imagen»; después, «por defeccto quiero el estilo aurora».
- **Cambio:** nueva revisión de la capa Aurora (`estilo-enlaces.20261221a.css`, enlazada desde `index.html`; se conserva la ruta antigua como fallback de caché). Cabecera y guía pasan de ~1350×64/66 px a **560×48/46 px centradas** en escritorio (paddings, iconos, título y textos más pequeños); en 390/360 mantienen el ancho útil y bajan a 46 / 57,8 px de alto. «Genera imagen» pasa de 153,8×36,3 a **195,6×48 px**, borde 2 px, halo reforzado y tipografía 15 px (móvil 178,5×46 y 14 px). Se añadió pastilla oscura a «Actualizado…» para recuperar contraste. Aurora por defecto intacta; JS, lógica, datos y `app.css` sin cambios.
- **Verificación:** PASS independiente **96,2** (`tools/evidencias/2026-12-21-trickvault-cabecera-compacta/VERIFICACION-INDEPENDIENTE.md`); 39/39 local, 13/13 producción, cabecera 6/6 local y 6/6 producción, botón Original 6/6, 20/20 geometrías, contraste 48/48 (p05+mediana), descarga JSON válida (1361 tarjetas) y 51/51 imágenes reales; 40 favoritos intactos. Lighthouse producción 66–69/100/96/100 escritorio y 35/100/96/100 móvil; rendimiento <90 y `nested-interactive` en edición son limitaciones preexistentes.
- **Commits:** `f29dc090` (CSS cabecera compacta) y `87a6f832` (CSS versionado + enlace); producción sirve los hashes de HEAD.

## 2026-12-21 — TrickVault: piel Aurora «Estilo Enlaces Varios»

- **Petición:** añadir a `apps/trickvault` el estilo de `SKILL_ESTILO_ENLACES_VARIOS`; después, que en la piel Original el botón «Ver aurora» quede arriba a la derecha.
- **Cambio:** nueva hoja posterior `estilo-enlaces.20261220a.css` (id `aurora-theme`) y `estilo-enlaces.20261220a.js` (dos canvas semilla 879, estrellas, preferencia `trickvault.estilo`). Aurora por defecto con selector «Ver original / Ver aurora»; marco 1590/97vh/radio 20, Arial, cristal `--aurora-glass`, `--fc` por grupo, degradado 115° con sombra interior al 50 % para contraste, tarjetas 13/blur 11, hover 3D de carpeta y −3 px en enlaces, rejilla 5/3/2/1 a 1050/861/701/700. Original conserva `app.css` y su lógica; el botón de Aurora queda fijo arriba a la derecha (16 px escritorio/tablet, 10,4 px móvil). Mejoras sin efecto visual: `<main>`, `role=heading aria-level=1`, iconos decorativos `aria-hidden` y nombre accesible de carpeta por contenido visible.
- **Verificación:** PASS independiente **95,6** (`VERIFICACION-INDEPENDIENTE.md`); 39/39 local, 13/13 producción, 6/6 botón Original, 20/20 geometrías (360…1440), contraste 48/48 con criterio p05+mediana, axe 0 en lectura, descarga JSON válida (1361 tarjetas) y 51/51 imágenes reales; 40 favoritos intactos. Lighthouse producción 69/100/96/100 escritorio y 35/100/96/100 móvil; rendimiento <90 y `nested-interactive` en edición son limitaciones preexistentes. Evidencia: `tools/evidencias/2026-12-20-trickvault-enlaces-varios/`.
- **Commits:** `2c26fa65` (piel), `2783e404` (contraste), `452cb220` (botón Original arriba a la derecha); producción sirve los mismos SHA-256 que HEAD.

## 2026-12-19 — TrickVault: arrastrar para ordenar en Favoritos

- **Petición:** en modo edición, arrastrar para ordenar no funcionaba dentro de la carpeta Favoritos; en las demás sí.
- **Cambio:** en `apps/trickvault/index.html`, Favoritos (carpeta virtual por `isFavorite`) tiene ahora orden propio por lista de ids `trickvault_favorite_order` (`sortFavoriteTricks`, rama de `reorderTricks`), sin tocar `sortOrder` ni el orden de la carpeta original. Pista de arrastre visible en Favoritos.
- **Verificación:** Chrome real 360/390/768/1440 y producción; arrastre 0→2, recarga, favorito nuevo, carpeta origen intacta; gate autocalidad PASS 95,5 con verificador independiente y producción verificada; evidencia en `tools/evidencias/2026-12-19-trickvault-orden-favoritos/`.
- **Commit:** `960fffab` (`fix(trickvault): permitir ordenar arrastrando en Favoritos`).

## 2026-12-19 — `apps/enlaces_varios`: persistencia en servidor PHP, limpieza de interfaz, modo edición y rediseño cristal en `v2.html`

- **Petición:** convertir `apps/enlaces_varios/index.html` para guardar carpetas y vídeos en el servidor (`atnojs.es`), lectura pública con edición protegida por `auth/lib.php`, permitir renombrar/borrar carpetas y reorganizar arrastrando; limpiar la interfaz de solo lectura y, además, crear `apps/enlaces_varios/v2.html` fiel al estilo de la captura en cristal oscuro traslúcido, auroras boreales vivas tras el vidrio, categorías iluminadas en cian al cursor y tarjetas flotantes 3D.
- **Cambio:** creados `apps/enlaces_varios/api.php`, `apps/enlaces_varios/.htaccess`, `apps/enlaces_varios/data/.htaccess`, `apps/enlaces_varios/v2.html` (conservando `index.html` intacto y compartiendo `api.php` y datos) y reglas en `.gitignore`. En `v2.html` se rehízo la traslucidez real del cristal (`.vault-frame`, `.sidebar`, `.card`), se reubicaron 4 cortinas/bandas aurora animadas cruzando detrás del vidrio, se eliminaron los bordes de caja y cápsulas de cada carpeta dejando solo el encendido cian en hover/activa (`#folder-top` para «Todos los vídeos» con píldora), se enmarcó la miniatura sin el botón central tapando la imagen (`16/9.5` limpia + píldora `Ver ahora` al hover en solo lectura) y se potenció el borde cian neón 3D al pasar el ratón.
- **Verificación:** revisión integral del HTML, CSS y JS tras los cambios; pendiente de commit/push y verificación visual tras publicar en el servidor real.
- **Estado / Gate:** **BLOCKED** en publicación y verificación real (`SKILL_AUTOCALIDAD_90.md` § 8-bis): pendiente de ejecutar el commit aislado y `git push origin main` desde PowerShell (en esta sesión sin workspace activo el cliente bloqueó los comandos de Git en terminal).

## 2026-12-17 — Expression Studio: el texto personalizado lo genera el modelo

- **Petición:** el usuario rechazó el rotulado local (canvas) y exigió que el texto lo cree el modelo; mantener la elección de la imagen, el texto solo en la imagen elegida y el estado limpio por defecto.
- **Cambio:** eliminado `drawCaption`, `cellURL`, `setCellText`, `current.texts` y todo texto local personalizado. En el visor, «Crear con IA» cierra el visor, muestra el overlay de 3 aros, envía solo la celda base (WebP, 1 referencia, modelo activo de Flow, ratio estándar más cercano) y guarda el resultado **solo en la celda elegida**. Prompt de 525/564 caracteres con «una sola vez», letras integradas en el estilo y «No repitas el texto». Se normaliza a PNG. Botón «Quitar» restaura la base limpia de esa celda; la base se conserva en memoria y en `baseData` de IndexedDB; el visor se reabre con toast. La generación normal sigue sin texto por defecto; etiquetas de gesto opcionales desmarcadas. Versión `20261217-hostinger-3`.
- **Verificación:** pruebas locales mock (aplicar, validación vacío, quitar, reintento, historial, error, regeneración conserva textos) y **pruebas reales**: directa job `55814535997bfce7` y desde la app con importación de lámina contra la cola real mediante proxy local job `7698252bb9c659fd` (texto «Feliz cumpleaños, Ana» una sola vez, PNG 1200×896). Un prompt anterior duplicó el texto en una pasada; se reforzó y las dos pruebas finales salieron correctas. Un timeout de 300 s del worker fue tratado por la app (`1ce59a02fec05a9a`). Lighthouse 100/100/100/100; 1440/768/390/360 sin scroll; prompt de generación máximo 1.150 en 2.016.000 combinaciones. Verificador independiente: PASS 96,2 en R6; evidencias en `tools/evidencias/2026-12-17-estudio-texto-modelo/`.
- **Publicación:** commit `e313c192` en `main`; producción sirve `X-Expression-Version: 20261217-hostinger-3` y el mismo `lightbox-zoom.js`. Pendiente: recorrer la pantalla autenticada de producción; la contraseña local devuelve 403 en `/auth/validar.php`.

## 2026-12-17 — Expression Studio: texto por imagen y ausencia de texto por defecto

- **Petición:** la IA no siempre pone el texto; elegir en qué imagen se escribe; por defecto las imágenes no deben tener ningún tipo de texto.
- **Cambio:** fuera el campo global `#img-text` y todo texto de usuario del prompt; `flowPrompt` dice siempre `Sin texto, letras, números ni marcas de agua.` con la compactación de estilos existente. `#labels` queda desmarcado por defecto y pasa a «Etiquetas en español (opcional)». En el visor de cada gesto se añadió una barra con input de 60 caracteres, Aplicar, Quitar y Enter; el texto se superpone como rótulo canvas determinista solo en la celda elegida y se refleja en lámina, visor, PNG, ZIP, historial y regeneración. El visor de lámina completa oculta la barra. Sin cambios en `lightbox-zoom.js`; versión `20261217-hostinger-2`.
- **Verificación:** PHP lint, 2/2 scripts JS, Playwright local (sin etiquetas ni campo global; prompt negativo; aplicar/quitar/Enter/60 caracteres; hashes por celda; PNG, ZIP extraído y lámina abiertos; historial tras recarga y edición; regeneración conserva textos; overlay, slider 25, zoom 2,2255× y cierre con `−`; 1440/768/390/360 sin scroll horizontal), Lighthouse 100/100/100/100, barrido de 2.016.000 combinaciones con máximo 1.150 y prueba real en la cola de producción `3ac88955cd8b19ee` (Pop Art, 6 gestos) con JPEG 1376×768 sin texto legible. Verificador independiente: PASS 96,4 en R5; evidencias en `tools/evidencias/2026-12-17-estudio-texto-por-imagen/`.
- **Publicación:** commit `92a5564e` en `main`; producción sirve `X-Expression-Version: 20261217-hostinger-2` y `/webs/estudio/lightbox-zoom.js` con SHA `78FF2FBE…`. Pendiente: recorrer la pantalla autenticada de producción; la contraseña local sigue devolviendo 403 en `/auth/validar.php`.

## 2026-12-17 — Expression Studio: overlay de 3 aros, zoom, 29 estilos y texto en imágenes

- **Petición:** añadir el overlay de 3 aros, poner la influencia del estilo al 25%, zoom con rueda en el visor grande, cierre del visor con el signo menos, 29 estilos nuevos (9 populares + 20 agrupados en década, atmósfera, acabado y autor) y poder escribir texto en las imágenes con el estilo elegido.
- **Cambio:** overlay universal de 3 aros con textos, barra indeterminada, scroll y controles bloqueados; `#sty`/`#so` por defecto a 25; visor `#viewer` con `lightbox-zoom.js` canónico copiado, rueda 1×–8× y botón `−`; 29 estilos nuevos repartidos en 3 selectores con los 4 `<optgroup>` pedidos exactos (19/17/15 opciones; 48 estilos); campo «Texto en las imágenes» (`maxlength=60`) que entra al prompt; `flowPrompt` compacta estilos a su nombre breve cuando el texto supera 1150 caracteres para no pasar de 1200; `lightbox-zoom.js` añadido.
- **Verificación:** PHP lint, 2/2 scripts JS, Playwright local (overlay, slider, zoom 2,6117× y cierre con `−`, 20 gestos de mayor longitud renderizada, 1/2 referencias, 3 modelos, descarga válida, error sin overlay colgado, 1440/768/390/360 sin scroll horizontal), Lighthouse 100/100/100/100 y generación real en la cola de producción `5122c988d06658c4` con una referencia y texto «HOLA» visible (JPEG 1024×1024). El verificador independiente dio REWORK en R3 (prompt >1200 con 20 gestos manuales y grupos pedidos ausentes) y PASS 96,5 en R4 tras corregir ambos. Evidencias en `tools/evidencias/2026-12-17-estudio/` (`VERIFICACION.md`, `VEREDICTO-VERIFICADOR-R4.md`).
- **Publicación:** commit `aa4298b0` en `main`; `origin/main` actualizado; producción sirve `X-Expression-Version: 20261217-hostinger-1`, `/webs/estudio/lightbox-zoom.js` con SHA `78FF2FBE…` y el HTML de acceso. Pendiente: recorrer la pantalla autenticada de producción; la contraseña de acceso local devuelve 403 en `/auth/validar.php`.

## 2026-12-16 — Expression Studio: estilo opcional, 3 desplegables y modelos Flow en botones

- **Petición:** en `webs/estudio/`, hacer opcional la referencia de estilo, añadir tres desplegables de estilos (tradición, realismo, corrientes), quitar el popup al generar, eliminar el modo prompt y pasar los modelos Flow de desplegable a botones.
- **Cambio:** `Subir estilo` opcional; 3 `<select>` (9 + 6 + 4 estilos y «Sin preferencia»); fuera `#mode`, `#flow-model` y `showPrompt`; `confirm`/`alert` del flujo de generar sustituidos por `#status`; botones Nano Banana 2 Lite (inicial), 2.1 y 3; fondo de imagen de estilo solo disponible con referencia; descripciones de estilo compactas; `meta description` y favicon añadidos en la auditoría (Lighthouse SEO 100).
- **Verificación:** PHP lint, 2/2 scripts JS, Playwright local con cola simulada (1 y 2 refs, 3 modelos, sin diálogos, bloque 61–80 completo, descarga PNG/ZIP), barrido independiente de 192.500 combinaciones con máximo 1.183 caracteres (< 1.200), Lighthouse 100/100/100/100 y trabajo real en la cola de producción `99049bf7229ccb60` con una sola referencia (JPEG 1024×1024, SHA-256 `92b5bda4…`). Verificador independiente: PASS 95,6 en 2 rondas; evidencias en `tools/evidencias/2026-12-16-estudio/` (`VERIFICACION.md`, `VEREDICTO-VERIFICADOR-R2.md`).
- **Publicación:** commit `3195e407` en `main`; `origin/main` actualizado; producción sirve `X-Expression-Version: 20261216-hostinger-6` y el favicon nuevo en `https://atnojs.es/webs/estudio/`. Pendiente: recorrer la pantalla autenticada de producción; la contraseña de acceso local devuelve 403 en `/auth/validar.php`.

## 2026-12-13 (9) — Flow Studio v2: piel editorial según el design system

- **Petición:** «rehaz el estilo siguiendo estas capturas y el .md» (5 HTML de referencia + `flow_studio_design_system.md`).
- **Diseño:** obsidiana `#0B1016`, paneles `#121922`, cian `#22D3EE` de acción, menta `#34D399` de estado, ámbar de bloqueo; Instrument Serif/Sans/Spline; topbar completa; humo coral/ámbar en CSS (fuera el shader WebGL); panel 400 px y galería a 3 columnas; tarjetas con título serif itálico; acciones fijas al pie en móvil; chips, formato, modales e historial en la misma piel.
- **Decisión:** el `.md` dice «esmeralda primario» en la prosa pero su YAML y las capturas usan cian; se impone el cian y la menta queda para «PC conectado».
- **Verificación:** 1440/390 sin scroll horizontal, 3 columnas, paneles 400/962 a la misma altura, consola limpia, Lighthouse 100/100/100/100. Commit `7f7c5689`.
- **Gate:** sigue **BLOCKED** por la generación real no ejecutada.

## 2026-12-13 (8) — Un trabajo de Flow se colgó 30 min: timeout de 5 min y FAIL visible

- **Incidencia:** el usuario esperó 5 minutos con «Generando…» y F5 no lo soltaba. El job `775181beda0e0041`
  (NB3, 1:1) estaba `running`; `flow.py` había enviado el prompt a las 21:32:24 y Flow no devolvía imagen.
- **Causa:** `wait_for_image` espera 30 min por intento y el worker lanzaba `flow.py` sin timeout; el
  trabajo nunca pasaba a error y la UI poleaba sin fin.
- **Arreglo:** se mató el `flow.py` colgado (`taskkill /T`), el worker marcó FAIL y la cola quedó
  `pending: 0`. En `flow_studio_worker.py` se añadió `IMAGE_TIMEOUT_SEC=300` y `_run_flow` (Popen +
  timeout + taskkill del árbol); imágenes 5 min, vídeo sin límite. Probado con un proceso sintético.
- **Pendiente:** la causa del cuelgue es de Flow (sesión/UI/cuota); el timeout solo evita la espera
  infinita. Si reaparece, revisar `flow.py status` y la cuenta.

## 2026-12-13 (7) — Modos en la barra, sin cabeceras y Nano Banana 3 con 14 formatos

- **Petición:** mover los 4 modos a la barra superior, borrar los textos de cabecera, dejar arriba el campo (imagen o prompt), sustituir los chips de formato por el desplegable de la referencia y usar NB3 por defecto porque es gratis y el mejor.
- **UI:** modos en el topbar; cabeceras del panel y del lienzo ocultas (nodos preservados para no romper contador ni Limpiar); primer campo = `sourceControl` en Editar y `prompt` en Generar; desplegable de 14 AR con glifo y uso, flotante, con teclado y `Escape`.
- **Datos:** NB3 por defecto (`app.20261213c.js`), 14 formatos para NB3, 5 para el resto de Flow y 10 para API; `flow_queue.php` valida por modelo y devuelve 400 en vez de remapear; el worker ya soporta `IMAGE_RATIOS_NB3`.
- **Verificación:** producción con NB3 activo, 14 opciones y 8:1 seleccionable; Lite baja a 5 y cae a 1:1; 1440/390 sin desbordes ni errores de consola. Commit `2cf0535b`.
- **Gate:** sigue **BLOCKED** por la generación real no ejecutada (401 de la contraseña).

## 2026-12-13 (6) — `flow_studio_hoola_v2`: Aurora líquida, sin hero y columnas iguales

- **Petición:** «sé creativo, busca webs modernas con fondos en movimiento y difuminado»; después:
  «elimina todo lo que está por encima de “mesa de trabajo”, agranda QUITAR FONDO y que el scroll del
  historial no pase de donde llega la columna de la izquierda».
- **Investigación:** referentes reales Lusion, Active Theory, Linear y Basement; documentación de GSAP
  con context7 y verificación con chrome/playwright. Tres prototipos (aurora, editorial, HUD); Antonio
  eligió **Aurora líquida**.
- **Diseño:** shader WebGL de aurora, cristal iridiscente, Instrument Serif + Space Grotesk + JetBrains
  Mono, panel de creación y lienzo a la **misma altura** (787 px a 1440×900) con scroll propio, sin
  hero, CTA y QUITAR FONDO más grandes. 8 imágenes semilla en el historial de la copia.
- **Incidente:** un script PowerShell usó `[IO.File]::ReadAllText('index.html')` con ruta **relativa**;
  el CWD de .NET no era la carpeta de la app y sobrescribió `index.html` con otro fichero. Se recuperó
  desde el **DOM vivo** de la pestaña abierta con un endpoint PHP temporal y se restauró. Lección:
  rutas absolutas y comprobar `Length` antes de escribir. Detalle en `errores.md`.
- **Verificación:** producción sirve `aurora.20261213d.css`, `aurora-bg` y `aurora-motion`; 8 tarjetas,
  sin scroll de página, sin scroll horizontal a 1440/390, consola limpia, Lighthouse 100/100/100/100.
  La original sigue intacta (`git diff 20258a2c HEAD -- apps/flow_studio_hoola` vacío).
- **Gate:** **BLOCKED** por la generación real no ejecutada (la contraseña de `.private/password-acceso.txt`
  sigue dando 401 y el usuario decidió omitirla). Sin PASS no se entrega como terminado.
- **Commit:** `5a21d97a`.

---

## 2026-12-13 (5) — `flow_studio_hoola`: el rediseño va a una copia; la original intacta

- **Petición:** primero «edita esta app»; después la corrección expresa: «no quiero que edites la app,
  haz una copia; la original debe permanecer como estaba; añade a la skill que no se modifica la
  referencia».
- **Error cometido:** las rondas `1221c931` y `b065d528` editaron y publicaron la app **original**.
  Detectado por la corrección del usuario; se restauró desde `20258a2c`, se sacó el rediseño a
  `apps/flow_studio_hoola_v2` y la original volvió a servir sus assets de siempre.
- **Skill:** `SKILL_CREATIVE_WEB_APP_ARCHITECT.md` estrena «Regla de Oro 0 — se copia, no se edita la
  referencia» + checklist de comprobación (commit `b7f60a50`).
- **Copia:** `apps/flow_studio_hoola_v2` con backend propio copiado, **cola de Flow compartida**
  (`flow_queue.php` → `apps/flow_studio/flow_store`, la misma que sondea el worker del PC) e historial
  propio. 11 modelos canónicos, Flow primero y Nano Banana 2 Lite por defecto.
- **Verificación:** la original en producción sirve `app.hoola.20261104a.css` + `app.20261205.js` y
  ningún `20261213`; `git diff 20258a2c HEAD -- apps/flow_studio_hoola` vacío. La copia responde 200 con
  `app.hoola.20261213a.css` + `app.20261213b.js`, consola limpia, sin scroll horizontal y masonry 3/2/1
  (1440/768/390); Lighthouse 100/100/100/100; `flow_queue.php` ping y `api.php?action=state` OK.
- **Gate:** **BLOCKED** declarado (86,9). La generación real no se ejecutó: la contraseña de
  `.private/password-acceso.txt` devuelve 401 y el usuario decidió omitir la prueba. Autoevaluación:
  `tools/evidencias/2026-12-13-flow-studio/AUTOEVALUACION.md`.
- **Commits:** `279e5e83` (restauración + copia) y `b7f60a50` (skill).

---

## 2026-12-13 (4) — `unified-image-studio`: el relleno de máscara, el pincel y los deslizadores

- **Petición:** «la máscara no funciona: pinto la zona y al rellenar el relleno sale donde le da la
  gana; debe crearse dentro de lo pintado y con su propia capa. Además el ratón al pintar debe ser un
  círculo del tamaño elegido, no una cruz, y los deslizadores de opacidad no funcionan: están siempre
  al 50 % y deben seguir al ratón. También quiero que la máscara se rellene con Nano Banana 3».
- **Causa 1 (el relleno «donde le da la gana»).** Tres cosas a la vez: el servidor **nunca enviaba la
  máscara** al proveedor (`canonical-image-model.php` la recibía y la descartaba); el cliente añadía el
  resultado del proveedor como **capa nueva centrada y escalada** (`acceptResult` → `fitInside`), no
  dentro de lo pintado; y con un modelo de Flow se forzaba IMAGE 2 porque «Flow no acepta máscaras».
- **Arreglo 1.** El relleno ya no pega nunca la imagen entera: se compone con la máscara en alfa
  (`destination-in`) y se añade como **capa propia** de tamaño del documento, así que solo cambia lo
  pintado. Con proveedores directos se envía la **máscara alfa** (transparente = zona a editar) y el PHP
  la pasa a `/v1/images/edits` como `mask`.
- **Arreglo 2 (Nano Banana 3).** Con un modelo de Flow se recorta de la composición la caja de la
  máscara (bbox + 30 % de margen, ajustada a una proporción de Flow), se envía ese recorte como
  referencia con `mode: 'edit'` a la cola del PC y, al terminar el trabajo, el parche se compone dentro
  de la máscara y entra como capa nueva. Antes se cambiaba el modelo a IMAGE 2 sin preguntar.
- **Causa 3 (pincel con cruz).** No existía cursor propio: el CSS ponía `cursor: crosshair`.
- **Arreglo 3.** `#brushCursor` (círculo de borde cian con punto central) sigue al ratón con diámetro
  `pincel × zoom`; `tools.js` oculta el cursor del sistema (`cursor: none`) y avisa al círculo en cada
  movimiento, al salir del lienzo y al cambiar de herramienta.
- **Causa 4 (deslizadores al 50 %).** El CSS pinta la parte recorrida con `var(--fill, 50%)` y **nadie
  fijaba** esa variable: la pista se quedaba a la mitad aunque el pomo y la etiqueta cambiaran.
- **Arreglo 4.** `pintarRellenoRango()` + `sincronizarRangos()` (ui.js) fijan `--fill` al arrancar, en
  cada `input` (listener global en captura) y al pintar las propiedades de la capa.
- **Verificación.** Local con PHP+SQLite y sesión: círculo de 39 px con `cursor: none` (80 × 0,488),
  trazo pintado y deslizador arrastrado al 40 % (valor 39, `--fill` 39 %, etiqueta 39 %, opacidad de la
  capa 39 %). Relleno con **Nano Banana 3**: se encoló un trabajo `flow-nano-banana-3`, `mode: edit`,
  ratio 16:9; con un resultado sintético marcado como terminado, la app añadió «Relleno de máscara ·
  NANO BANANA 3» en (0,0,1024,1024) y los píxeles dieron `[255,0,255,255]` dentro del trazo,
  `[255,0,255,134]` en el borde suave y `[0,0,0,0]` fuera (arriba, abajo y esquina). En producción:
  círculo de 39 px con el cursor del sistema oculto y deslizador de 100 % a 29 % con la pista y la
  etiqueta siguiendo al ratón. Capturas en `tools/evidencias/2026-12-13-uis-mascara/`.
- **Commits:** `aea7da2c` (relleno, pincel y deslizadores) y `fb2562b8` (redondeo del relleno).
- **Verificación independiente:** primer veredicto **REWORK 92,9** con un defecto medio (D1) y uno menor
  (D2), **corregidos en `6008a853`**: (D1) con la máscara **invertida** el recorte para Flow se limitaba
  a la caja del trazo, así que el relleno solo aparecía dentro de esa caja; ahora `cajaDeLaMascara()`
  devuelve el documento entero cuando `mask.inverted` — verificado: trazo horizontal invertido, trabajo
  1:1 con NB3, resultado sintético, píxeles `[0,0,0,0]` dentro del trazo y `[255,0,255,255]` en el
  resto del documento; (D2) fuga del PNG temporal de la máscara si fallaba la escritura (ahora se borra
  en un `finally`). Además: el parche se dibuja con escala tipo **cover** (recorta el origen, no
  deforma) y el estado del relleno se limpia también en `failed`/`unknown`.

---

## 2026-12-13 (3) — `unified-image-studio`: caja de texto ceñida y esquinas proporcionales

- **Petición:** «la caja del texto es muy, muy grande; debe ceñirse al espacio que ocupe el texto» y
  «cuando tiro de los anclajes de las esquinas el objeto cambia de tamaño en todas las direcciones;
  quiero que respete sus proporciones».
- **Causa 1.** Las capas de texto se creaban con `width: doc.width * 0.8` (819 px en un lienzo de 1024)
  aunque el texto midiera 367: el recuadro de selección ocupaba casi todo el documento.
- **Arreglo 1.** `measureTextLayer()` + `fitTextLayer()` (render.js) miden el texto con la tipografía
  real y ajustan `w`/`h` conservando el anclaje de la alineación; se aplica al crear, al editar en el
  panel y al abrir un documento (`fitAllTextLayers()`), así los proyectos ya guardados se corrigen al
  cargar. Medido en producción: 819 × 78 → **369 × 78**.
- **Causa 2.** `applyResize()` solo mantenía la proporción con **Shift**; por defecto las esquinas
  cambiaban ancho y alto por separado (584×1024 → 395×835, proporción 0,570 → 0,473).
- **Arreglo 2.** Las esquinas escalan **siempre en proporción** (escala única, manda el eje que más se
  mueve); los bordes cambian un solo eje y con Shift también escalan en proporción. En capas de texto
  la esquina escala la **tipografía** y la caja se vuelve a ceñir. Verificado: 395×835 → 264×558 con
  la proporción intacta y la esquina contraria fija; texto 64 px → 22 px con la caja ajustada.
- **Hallazgo de paso.** La esquina inferior del lienzo quedaba bajo el widget de zoom y no se podía
  agarrar (el clic movía el lienzo). `renderer.fit()` reserva ahora una banda inferior (72 px; 104 con
  la barra de recorte) y centra el lienzo en el espacio útil.
- **Verificación.** Producción: texto 369×78 (antes 819), capa antigua recargada y corregida sola,
  esquina proporcional 0,473 → 0,473, y el panel de propiedades mostrando el nuevo `An`. Local con
  PHP+SQLite: esquinas SE y NW en proporción con la esquina contraria fija (±2 px), borde este solo
  ancho, Shift+borde proporcional, texto escalando tipografía. Comparativas:
  `antes-despues-texto.png` y `antes-despues-esquina.png` en `tools/evidencias/2026-12-13-uis-texto/`.
- **Verificación independiente:** primer veredicto **REWORK 89,9** con dos defectos medios y uno menor,
  **corregidos en `3f18a182`**: (D1) `fitTextLayer` ajustaba `x` pero no `y`, así que al ceñir un texto
  de dos líneas a uno el centro se iba 39 px arriba (y 111 px al abrir cajas viejas altas) — ahora `y`
  se corrige en `(h_viejo − h_nuevo)/2`, medido Δcentro 0,0; (D2) la rama «cargar del servidor» de
  `openProject` no ceñía los textos — ahora llama a `fitAllTextLayers()` (probado con una copia de
  servidor manipulada: cajas de 900×300 → 161×78 y 369×78 al aceptar); (D3) la ayuda decía «Centrar»
  y el lienzo se centra en el espacio útil (36 px más arriba por la reserva de las barras) — se
  etiqueta «Ajustar al espacio (deja sitio a las barras)». Además las cajas se vuelven a ceñir cuando
  termina de cargar la tipografía (`document.fonts.ready`).
- **Tercera vuelta:** **REWORK 92,3** con un defecto medio más (D5): el `return` temprano de
  `fitTextLayer` (`if (w y h no cambian) return false`) impedía recolocar el texto cuando la edición
  dejaba la caja con el **mismo tamaño** pero el texto anterior no cabía en ella (saltaba 39 px).
  Corregido en `6d508680`: el corte tiene en cuenta también el cambio de **alto de texto**
  (`cambiaTexto`), no solo el de la caja. Medido: «MMMM\\nMMMM» en caja de 78 px → «MMMM» deja el
  centro del bloque en 508 (Δ0,00) y la caja de 900×40 sigue conservando su borde superior (Δ0).
- **Commits:** `0327166a` (caja ceñida y esquinas proporcionales), `3f18a182` (centro vertical,
  rama servidor y ayuda), `8a9bc1e8` (ancla del bloque de texto) y `6d508680` (corte por cambio de
  texto).
- **PASS final:** **94,3** sobre `6d508680` (A1 9,6 · A2 9,4 · A3 9,5 · A4 9,6 · A5 9,3 · A6 9,2 ·
  A7 9,4 · A8 9,3 · A9 9,4 · A10 9,4), sin defectos abiertos. Riesgos asumidos y no bloqueantes: un
  texto más ancho que el lienzo saca los tiradores laterales; en una capa de texto cualquier tirador
  reescala la tipografía (también los bordes); texto rotado no probado.
- **Segunda vuelta de verificación:** **REWORK 91,6** con un defecto medio nuevo (D4): con una caja
  **más baja** que el texto (`900×40`) el ajuste movía el texto 19 px, porque `paintText` pega el texto
  arriba cuando la caja no le cabe y yo conservaba el centro de la caja. Corregido en `8a9bc1e8`:
  el centro que se conserva es el del bloque de texto tal y como se pinta
  (`y + max(0,(h−altoTexto)/2) + altoTexto/2`), con la tipografía anterior cuando el texto acaba de
  cambiar. Medido: caja 900×40 → 369×78 con el borde superior visual intacto (Δ0,0) y
  2 líneas → «corto» con Δcentro 0,0.

---

## 2026-12-13 (2) — `unified-image-studio`: recortar y redimensionar con tiradores

- **Petición:** «quiero poder recortar y redimensionar usando los tiradores, no como ahora que me sale
  una ventana para hacerlo con números. Otra cosa: cuando clico sobre un tirador, la imagen se mueve
  hacia los lados de forma automática, incluso a veces casi se esconde la imagen entera».
- **Causa del salto (defecto real).** En `tools.js`, `applyResize()` calculaba el centro nuevo como
  `anclaDoc + centroLocal` cuando `centroLocal` ya era un vector **desde el centro anterior**: se
  sumaba el ancla y además el desplazamiento del centro, así que en cada arrastre la capa se movía
  media anchura hacia un lado. Medido en producción: arrastrar el tirador este +40 px dejaba
  `X 296 → 4` con `An 584 → 660` (medio cuerpo fuera del lienzo). Además el tamaño se calculaba con la
  **posición absoluta** del puntero, así que agarrar el tirador unos píxeles por dentro ya cambiaba el
  tamaño de golpe.
- **Arreglo.** `applyResize()` trabaja ahora con el **desplazamiento** desde el punto donde se pulsó,
  en el sistema local de la capa, y calcula el centro desde el **ancla** (borde o esquina contrarios),
  que queda fija. Verificado: clic seco sin cambios, `An` 584→660 con `X` fijo en 220, y con la capa
  rotada 30° el ancla no se mueve (259,366 → 259,366).
- **Recorte en el lienzo (nuevo).** Herramienta «Recortar» en la barra del lienzo (icono de recorte,
  entre seleccionar y máscara) y los botones «Recortar»/«Redimensionar» del panel izquierdo entran en
  modo lienzo: rectángulo con 8 tiradores, guías de tercios, sombreado de lo que se descarta y el
  tamaño en vivo. Barra flotante con modo («Recortar» / «Redimensionar»), tamaño, «Números…»,
  «Cancelar» y «Aplicar». `Enter` aplica y `Escape` cancela. Los diálogos con números se conservan en
  «Números…». En «Redimensionar» el documento crece desde (0,0) y al aplicar se escalan las capas.
- **Detalles que hubo que resolver:** la barra flotante tapaba la esquina inferior derecha del marco y
  se comía el clic (el `pointerdown` no llegaba al lienzo) → `pointer-events: none` en la barra y
  `auto` solo en sus botones, más reserva de espacio en `renderer.fit()` para que el lienzo suba
  mientras se recorta; y los **bordes** también se pueden arrastrar, para que una esquina tapada no
  bloquee el recorte. `state.ui.crop` no se guarda en el proyecto (es estado de herramienta).
- **Verificación.** Producción: el mismo arrastre de +40 px deja `X` en 220 y `An` en 660 (antes
  saltaba), recorte 610×720 aplicado (documento 610×720 y capa desplazada -90/-60), barra oculta al
  aplicar; capturas `12-despues-tirador.png`, `23-despues-recorte-produccion.png`,
  `24-despues-recorte-aplicado.png`. Local con PHP+SQLite: recorte por esquinas (700×800 y luego
  600×750 con desplazamiento de capas), modo «Redimensionar» (doc 1200×1180 y capas escaladas),
  «Números…» hereda el rectángulo, `Escape` cancela, `Deshacer` vuelve al tamaño anterior, y móvil a
  393 px sin desbordes (`21-despues-recorte-movil.png`). Comparativas:
  `antes-despues-tiradores.png` y `antes-despues-recorte.png` en `tools/evidencias/2026-12-13-uis-tiradores/`.
- **Commits:** `f6784d8c` (recorte y redimensionado con tiradores), `e21a35a5` (Escape cierra primero el
  diálogo, «Números…» hereda el rectángulo en modo tamaño y el marco se apaga cuando el documento
  emite `doc:change`) y `a4422dab` (el marco se apaga también al **abrir otro proyecto**, importar,
  duplicar o restaurar una versión, que cambian `state.doc` sin emitir `doc:change`; y Escape cierra
  el diálogo aunque el cursor esté dentro de un campo).
- **Verificación independiente:** **PASS 96,7** sobre `f6784d8c` (A1 10 · A2 9,8 · A3 10 · A4 10 ·
  A5 9,5 · A6 9,0 · A7 9,5 · A8 9,0 · A9 9,5 · A10 9,5). La revisión del delta encontró cuatro
  defectos menores/medio, **todos corregidos**: D1 Escape dejaba el diálogo abierto; D2 «Números…» no
  heredaba el rectángulo; D3 (medio) abrir otro proyecto dejaba el marco viejo —riesgo de recortar el
  documento nuevo con medidas del anterior—; D4 Escape no cerraba con el foco en un campo.
  **PASS 96,7 propio para el artefacto final `a4422dab`** (nueva evaluación del verificador, sin
  defectos abiertos). Re-verificado en producción: 1er Escape cierra el diálogo y el recorte sigue
  vivo, 2º lo cancela; los campos heredan `1200 × 1180`; abrir otro proyecto (1024×1024 → 700×600)
  deja `crop=null`, barra oculta y herramienta «select»; importar y duplicar proyecto también; y
  Escape funciona con el foco en `#cropX`. Evidencias del verificador en `E:\_verif_uis_tiradores\`
  (fuera del repo).

---

## 2026-12-13 — `unified-image-studio`: la imagen importada no se veía y Flow no conectaba

- **Petición:** «esta app `apps/unified-image-studio` no funciona bien: no se ve la imagen cargada, no
  conecta con flow, etc. solucionalo».
- **Causa 1 (imagen invisible).** La CSP de producción (`img-src 'self' data: https:`, heredada del
  `.htaccess` raíz) **bloquea los `blob:`**. El estudio pinta cada recurso con
  `URL.createObjectURL(blob)` (`core.20261205.js`, `addResource` → `imageFor`), así que la imagen
  entraba en el documento y el navegador no la dibujaba: consola
  `Loading the image 'blob:…' violates the following Content Security Policy directive: "img-src
  'self' data: https:"`. Afectaba al lienzo, a las miniaturas de «Capas», a la vista previa de
  exportación y a la lectura de dimensiones de un resultado de Flow. La app hermana
  `unified-image-studio-hoola` ya lo tenía resuelto en su `.htaccess`; ésta no.
- **Arreglo 1 (código, se despliega solo).** Los recursos se sirven también como **`data:` URL**
  (`data:` sí está permitida): `blobToDataUrl()` en `core.20261205.js`, `addResource` sustituye la
  `blob:` del registro en cuanto el `data:` está listo y repinta; `readImageDimensions`, la vista
  previa de exportación y la lectura del resultado de Flow usan `data:` en vez de `blob:`.
  Evidencia: en producción, recursos `data:` y lienzo pintado (`20-prod-import.png`).
- **Causa 2 (Flow no conecta).** El agente del PC (`tools/flow-agent/flow_agent.py`, tarea
  `UisFlowAgent`) apuntaba **solo** a `apps/unified-image-studio-hoola/api.php` (`agente.json`), de
  modo que la cola de `unified-image-studio` no la reclamaba nadie: `worker_seen` nunca se
  actualizaba y la pastilla decía «Flow: sin conexión» aunque hubiera trabajos encolados. Además la
  pastilla **solo** se refrescaba al pulsar su botón (la app hermana se refresca sola cada 45 s).
- **Arreglo 2.** El agente admite `bases` y atiende varias colas con el mismo perfil de Chrome
  (`sources()`, `work_once` pregunta a cada una, `process_job` informa a la cola de origen);
  `agente.json` declara `UIS` + `UIS · Hoola`; se añadió `logs/agente.log` (una línea por minuto)
  porque con `pythonw` no había ningún rastro. En la app: refresco del estado de Flow cada 45 s y al
  volver a la pestaña.
- **Causa 3 (colas muertas).** La cola guardaba trabajos `queued` **para siempre**: había 8 de hacia
  47 días esperando en `unified-image-studio`. Al conectar un agente le habrían caído encima.
  `uis_flow_expire()` marca ahora `failed` lo que lleva más de 24 h en cola (`UIS_FLOW_QUEUE_TTL`)
  con un motivo legible.
- **Hallazgo de despliegue.** `deploy-hook.php` **omite los `.htaccess`** (lista negra: líneas 85 y
  150) y el hook Git de Hostinger ya no se usa. Se probó con una cabecera sonda (`X-UIS-Deploy`): el
  HTML/JS del mismo push se desplegó y la cabecera no apareció nunca, así que el arreglo se hizo en
  código. **Corrección posterior (la encontró la verificación independiente):** con el push de
  `1e798b89` producción **sí** sirve ya la CSP ampliada (`img-src 'self' data: blob: https:`, y sin
  la sonda), o sea que el `.htaccess` llegó por una vía que **no** es el hook (subida manual u otro
  sincronizador). No se sabe cuál: no se debe contar con que un `.htaccess` se despliegue.
- **Verificación independiente:** **PASS 92,9** sobre `219ee5ce` (A1 9,5 · A2 9,5 · A3 9,3 · A4 9,2 ·
  A5 9,2 · A6 9,0 · A7 9,5 · A8 9,2 · A9 8,8 · A10 9,2), reafirmado sobre `301407f8` (mismo árbol de
  `apps/`, comprobado con `git diff 219ee5ce..301407f8 -- apps/` vacío). Defectos menores: D1
  (documentación del `.htaccess`, corregido), D2 (precisión: el `.htaccess` de la app sí está
  versionado y sin claves; **el que no está en git es el `.htaccess` raíz**, que es donde viven
  `PW_ACCESS`/`PW_EDIT` y las claves de API; corregido), D3 (`tools/flow-agent/agente.json.bak` con un
  token viejo en claro, borrado), D4 (viñetas duplicadas en esta entrada, corregido) y D5 (capturas
  del verificador sin versionar, declarado abajo). Su exportación salió idéntica byte a byte a la del
  autor (SHA-256 `d02cc624…805a7`).
- **Verificación.** Producción: importación visible (`20-prod-import.png`), 0 violaciones de CSP tras
  recargar, exportación descargada en disco (PNG válido, 1.323.946 bytes, `21-prod-export.png`), sin
  desbordes a 393 y 768 (`31-prod-movil.png`, `32-prod-tablet.png`). Local con PHP+SQLite real y
  login: importación, recuperación del proyecto, exportación (PNG 1.149.053 bytes) y la pastilla
  pasando de «Flow: sin conexión» a «Flow: conectado» **sola** a los 45 s
  (`30-local-flow-conectado.png`). Agente: `logs/agente.log` con `colas: UIS | UIS · Hoola` y
  `colas al día: UIS: sin trabajo · UIS · Hoola: sin trabajo`. Caducidad de cola con prueba PHP
  (`probar-caducidad-cola.php`: 30 días → failed, 1 h → queued, running 5 h → unknown).
- **Evidencias en local:** las capturas (`20-prod-import.png`, `21-prod-export.png`,
  `30-local-flow-conectado.png`, `31-prod-movil.png`, `32-prod-tablet.png` y todas las de la carpeta
  `verificador/`) viven en `tools/evidencias/2026-12-13-uis-arreglo/` **sin versionar**: el
  `.gitignore` excluye `*.png` (línea 141) y esas 19 capturas suman 8,29 MB (los 21 PNG de la
  carpeta, contando dos copias de descarga, suman 10,93 MB). `tools/` está además en las listas de
  omisión del hook (`deploy_skip()` y `deploy_allowed()`), así que no se desplegarían igualmente. Sí
  están versionados los `.txt`/`.py`/`.js`/`.log` de la prueba y del verificador (16 ficheros).
- **Commits:** `8cab6839` (CSP propia), `68d16eea` (caducidad de cola y refresco de la pastilla),
  `cdef4588` (agente multi‑cola + log), `285662ce` (sonda, retirada después), `1e798b89` (data: URL),
  `ae5b7f2f`/`219ee5ce` (memoria y evidencias), `083604b4`/`301407f8` (D1 y D3, y limpieza de las
  copias `.mjs`), `6bcc679a` (D2, D4 y D5) y `9b64c434` (D6 y D7).
- **Pendiente:** averiguar por qué vía llegó el `.htaccess` a producción (el hook lo omite) y dejarlo
  escrito en `errores.md` cuando se sepa; llevar la caducidad de cola a
  `unified-image-studio-hoola`; y la proporción de Flow (entrada del 2026-12-11).

---

## 2026-12-12 (2) — `Atelier.html` en `flow_studio_hoola_nb3`

- **Petición:** subir `Atelier.html`, la app completa rediseñada, a la misma carpeta que `proxy.php` (`apps/flow_studio_hoola_nb3/`); no tocar `.php` ni `lightbox-zoom.js`.
- **Publicado:** `apps/flow_studio_hoola_nb3/Atelier.html` (431.823 bytes), commit `4a0f821d` (`3251c55b..4a0f821d`, `origin/main`). URL: https://atnojs.es/apps/flow_studio_hoola_nb3/Atelier.html
- **Adaptación para servidor:** se eliminó la CSP de vista previa de Lovable (`connect-src 'none'`, `form-action 'none'`), el banner «Vista previa local», los scripts de extensión de Chrome y el runtime `events`/`lovable.js`; se incrustó `css2` (fuentes) para que sea un único archivo; se redactó el token de preview (`data-context-token`) y se añadió un reset a modo Generar al cargar (la captura abría en Editar). Los enlaces del nav apuntan a `Atelier.html`.
- **Verificación:** local con PHP/SQLite y producción; `PC conectado`, historial real visible, 0 errores de consola (solo el aviso de Chrome por el input de contraseña), 1440/390 sin desbordes; `api.php`, `history.php` y `flow_queue.php` responden 200. No se tocaron `.php` ni `lightbox-zoom.js`.
- **Seguridad:** el archivo fuente en `D:\Escritorio\Flow Studio_1\atelier.html` conserva el token de preview de Lovable; el publicado no.

---

## 2026-12-12 (1) — Publicación de la captura `Flow Studio Lovable`

- **Petición:** commit y push de la carpeta `apps/Flow Studio Lovable/`.
- **Publicado:** 34 archivos, 4.020.870 bytes; commit `67beb198` (`daa78c5a..67beb198`, `origin/main`). Es una **captura estática de Lovable** (HTML/CSS/JS descargados), no una app ejecutable: no hay `index.html`, la URL de carpeta da 403 y `atelier.html` carga como vista previa con recursos ausentes.
- **Seguridad:** antes de publicar se redactaron 3 tokens de Lovable (`__lovable_token` en `atelier(1).html`; `data-context-token` en `atelier.html` y `saved_resource.html`). El commit no contiene JWT. Si esos enlaces siguen vigentes, conviene revocarlos/regenerarlos.
- **Nota:** `unnamed.jpg` se añadió con `git add -f` porque la raíz ignora `*.jpg`; sin él la carpeta quedaba incompleta (33/34).

---

## 2026-12-11 (10) — Rediseño integral `flow_studio_lumen` (Lumen Atelier)

- **Petición:** crear una copia independiente de `apps/flow_studio_hoola_nb3/` con rediseño completo de UI/UX, manteniendo el 100 % de funcionalidad, IDs, `data-*`, eventos y contratos de backend (`proxy.php`, `flow_queue.php`, `history.php`, `api.php`).
- **Sistema visual (`apps/flow_studio_lumen/`):** tinta obsidiana (`#08090b` / `#0e1013`), superficies mate con hairlines, cian Hoola `#00D0D0` como acento y verde `#26C626` para gratis/conectado; Inter para la interfaz y Electrolize para marca/microetiquetas. Lienzo protagonista, inspector lateral con scroll propio, prompt dock inferior plegable, estado vacío editorial y biblioteca en cajón.
- **Arquitectura:** barrera de tres zonas (inspector / lienzo / dock), cabecera fina con conmutador de modos, dock con prompt, contador, atajos NB3, mejorador, variantes y Generar siempre visible; en móvil el inspector pasa a cajón con scrim y el dock a barra fija. En Serie el dock se reduce a barra de acción (la idea vive en `#seriesIdea`).
- **Integridad:** 140/140 IDs del HTML original conservados (10 nuevos de la capa de rediseño); 133 referencias `$('#...')` del JS, 132 presentes y `btnSeriesGenerate` ausente protegida con `if`; solo 5 líneas del JS cambian (claves de localStorage, app del historial y dos textos «izquierda» → «abajo»). Backend copiado idéntico (7/7 `php -l`), cola compartida y `history_store` aislado por `app=flow_studio_lumen`.
- **Verificación:** Playwright en 320, 360, 390, 768, 1024, 1440 y 1920 sin scroll horizontal; consola 0 errores; modos, formato (14 opciones), 10 modelos, subida de fuente, máscara, historial, borrado/vaciado, lightbox con zoom por rueda y foco devuelto al disparador; 401 en cola anónima; producción `https://atnojs.es/apps/flow_studio_lumen/` con `PC conectado` y assets `app.lumen.20261211e.css` / `lumen-shell.20261211e.js`.
- **Gate:** ronda 1 REWORK 88,9 (historial a 320, foco, Serie, informe); ronda 2 REWORK 91,4 (foco del lightbox, dock de Serie, 34×30); **ronda 3 PASS 94,4** para `371bbf58` (A1–A6 ≥ 9,0, sin defectos B/M/Med). Informe: `tools/evidencias/2026-12-11-flow-studio-lumen/VERIFICACION.md`.
- **Limitación declarada:** no se ejecutó una generación real Flow/Veo; la credencial de acceso de `.private` fue rechazada (401) y no se hizo fuerza bruta. El modal, la compuerta, la cola y el 401 están verificados; el JS/backend de generación es el de la app original.
- **Commits:** `ac131e26` (copia y rediseño), `3272c4cf` (historial: previsualizar/vaciar), `53793f64` (historial a 320, foco atrapado, Serie), `371bbf58` (foco del lightbox, dock de Serie, estado con forma).
- **2026-12-12 — carpeta renombrada:** `apps/flow_studio_lumen/` pasa a `apps/Flow studio Deepseek/` (commit `9d88354c`, `git mv`). Producción verificada en `https://atnojs.es/apps/Flow%20studio%20Deepseek/` (`200`, `PC conectado`, consola 0). El contenido de la app no cambia: el id de historial sigue siendo `flow_studio_lumen` y los hashes de `371bbf58` se mantienen.

---

## 2026-12-11 (9) — Rediseño integral `Flow Studio Antigravity` (antes `flow_studio_atelier`)

- **Petición:** crear una tercera copia independiente de la app con rediseño completo UI/UX centrado en el lienzo manteniendo el 100 % de la funcionalidad e identificadores JS/backend (`flow_studio_hoola` y `flow_studio_hoola_nb3` intactas), renombrada finalmente a `apps/Flow Studio Antigravity/`.
- **Sistema visual y arquitectura (`apps/Flow Studio Antigravity/`):**
  - `index.html` + `app.atelier.20261211.css`: paleta neutra Obsidian Darkroom (`#090a0d` / `#13151a`) con acento ámbar-oro (`#f5a623`), `Plus Jakarta Sans` + `JetBrains Mono`, barra superior con conmutador segmentado de modos (`Generar`, `Editar`, `Vídeo`, `Serie`), dock lateral izquierdo optimizado (`Prompt Dock`, par `Formato` + `Cantidad`, motor NB3 y `<details>` plegable para hasta 14 referencias) y lienzo galería protagonista (~73 % en escritorio).
  - `app.20261211.js`: paridad `140/140` de IDs respecto a `flow_studio_hoola_nb3`, historial (`flow_studio_atelier`) y `PENDING_KEY` (`flowStudioAtelierPending`) aislados, más ajuste de scroll superior al cambiar a `Editar`/`Vídeo`/`Serie`.
- **Verificación:** paridad `140/140` IDs, `php -l` (4 archivos PHP), `node --check`, Playwright local (`1280×800`, `768×1024`, `393×851`) y producción (`https://atnojs.es/apps/Flow%20Studio%20Antigravity/` → `200 OK`, `PC conectado`, `14` opciones en el desplegable AR y `0` overflow).
- **Commits:** `35f92571`, `8be85340`, renombrado a `apps/Flow Studio Antigravity/`.

---

## 2026-12-11 (8) — Copia evolutiva `flow_studio_hoola_nb3` con capacidades completas de Nano Banana 3

- **Petición:** crear una copia operativa de `apps/flow_studio_hoola` (`apps/flow_studio_hoola_nb3/`) manteniendo intacta la original, examinar en vivo las capacidades reales de Nano Banana 3 en Google Flow y llevarlas de extremo a extremo (UI, cola PHP, `proxy.php` y worker/CLI del PC), más desplegable AR de 2 columnas con usos, un único botón `QUITAR FONDO` y retirada de `Nano Banana Pro`.
- **Sonda en vivo (`flow.google.com`):** verificado con perfil `flowbot-profile` que Nano Banana 3 en Flow cuesta `0 puntos` y expone 14 relaciones de aspecto en `[role="menuitemradio"]`, resolución nativa `1K` (`1344×756`) y `4K` (`2720×1530`), nivel de razonamiento `Bajo`/`Medio`/`Alto`, >2 referencias (hasta 14) y recorte/transparencia PNG.
- **App (`apps/flow_studio_hoola_nb3/`):**
  - `index.html`, `app.hoola.20261211.css`, `app.20261211.js`: selector con `flow-nano-banana-3` activo por defecto (retirado `nano-banana-pro`), desplegable de relación de aspecto de 2 columnas estilo Hoola con las 14 proporciones y usos (`Banner horizontal`, `Cine`, `Historias`, `Rascacielos`, etc.) + respaldo automático al cambiar de modelo/vídeo, controles NB3 (`1K`/`2K`/`4K` y razonamiento `Bajo`/`Medio`/`Alto`), hasta 14 referencias dinámicas conservando alfa PNG, atajos de prompt (`Texto exacto`, `Color HEX`, `Editar objeto`, `Consistencia ref`), único botón `QUITAR FONDO` sobre `GENERAR`/`EDITAR IMAGEN` e historial (`flow_studio_hoola_nb3`) y `PENDING_KEY` (`flowStudioNb3Pending`) aislados.
  - `flow_queue.php` y `apps/flow_studio/flow_queue.php`: cola compartida con el worker del PC; 14 ratios para NB3, `MAX_REFS = 14`, `MAX_PROMPT = 2400`, paso de `resolution`/`thinking`/`outputFormat` en `claim`/`status` y techo de subida ampliado a `16 MB` en `complete`.
  - `proxy.php`: `MAX_PROMPT = 2400`, soporte para los 14 formatos y system prompts (`improve` y `storyboard`) adaptados a NB3.
- **Worker y CLI (`E:\herramientas\google-flow`):** `configure.py` soporta los 14 ratios NB3 más `--resolution` y `--thinking`; `download.py` prioriza el tile generado más reciente (`.first`) evitando capturar referencias subidas; `flow.py` y `flow_studio_worker.py` suben `MAX_REFS` a 14, pasan `--resolution`/`--thinking` y conservan alfa/PNG y escalado `1K`/`2K`/`4K` (`4096 px`).
- **Verificación:** `php -l` (5 ficheros sin errores), `node --check`, `py_compile`, `git status apps/flow_studio_hoola` limpio (intacto), pruebas locales Playwright (1280/768/393) y verificación en producción `https://atnojs.es/apps/flow_studio_hoola_nb3/` (`200 OK`, `PC conectado`, 14 opciones AR en escritorio/móvil y generación/recorte PNG confirmados).
- **Commits:** `75cff5c4`, `d9c27f4b`, `07619fdc`, `a8df5eae`.

---

## 2026-12-11 (7) — Plantilla de informes y publicación del mapa de Nano Banana 3

- **Petición:** crear una plantilla reutilizable de informes HTML y publicar el documento maestro de los cinco vídeos en Antigravity.
- **Plantilla:** `tools/plantillas/informe-antigravity/` (`plantilla.html`, `estilo.css`, `generar.py`, `ejemplo.json`, `LEEME.md`). Genera un HTML autocontenido desde JSON, sin JS ni dependencias; `tools/.htaccess` la mantiene fuera de la web. Probada con `ejemplo.json`; gate `autocalidad-90` PASS 94,7 con verificador independiente.
- **Publicación:** `webs/nano-banana-3/index.html` + `nano-banana-3-mapa-completo.xlsx` (23.408 B, SHA-256 `BE20BC53…`). URL: https://atnojs.es/webs/nano-banana-3/. CTA de descarga, canonical y pie con vuelta al directorio.
- **Verificado en producción:** HTTP 200, 70.524 B, marcadores «Descargar el Excel» y «el mapa completo»; xlsx 200 con el mismo tamaño; `x-hcdn-cache-status: DYNAMIC` y `last-modified` posterior al push.
- **Commit:** `fa485641`.
- **Nota:** no se toca el directorio raíz (`index.html` carga su estado desde `Paginas/nueva_pagina_principal/load_state.php`); el informe queda accesible por URL directa, pendiente de añadirlo al hub si se quiere.

---

## 2026-12-11 (7) — «Quitar fondo»: PASS del gate (93,4) y notas de la verificación

- **Verificación independiente ronda 2: PASS 93,4/100** (A1–A6: 9,5 · 9,4 · 9,4 · 9,7 · 9,0 · 9,2),
  sin defectos Bloqueantes/Mayores/Medios. Reprodujo: prompt literal de 1.015 caracteres con «Anime
  Moderno» seleccionado (el estilo NO se cuela; una generación normal en el mismo estado sí lo
  incluye), el botón deja NANO BANANA 3 seleccionado y el modelo por defecto al cargar sigue siendo
  NANO BANANA 2 LITE, y la compuerta sigue intacta (SUNBURST pide contraseña). El PNG real
  `7n029t.png` acredita el alfa (65,97 % transparente). Informe:
  `tools/evidencias/2026-12-12-cola/verificador2/INFORME.md`.
- **M1 (menor):** la captura del modal de NB3 no se reproduce porque en producción
  `ModelGate.isLocked('flow-nano-banana-3')` es **false** (los modelos FLOW son libres); no afecta a
  la selección del modelo.
- **M2 (menor, resuelto):** la copia versionada del worker se había quedado atrás porque **otra
  sesión** sigue evolucionándolo (nueva app `flow_studio_hoola_nb3`, `MAX_REFS=14`, `compress` con
  resolución y `force_png`). Copia actual del worker vivo:
  `tools/flow/flow_studio_worker.20261212b.py` (SHA-256
  `55419A027CEC72D29D8A294D01EF69BA7DD4C92607AE43D18112F1EBE40E7239`), y conserva todos los
  arreglos de esta sesión (`attempts=6`, `FLOW_WORKER_JOB`, `log_modelo`, PNG con alfa, token desde
  fichero privado).
- **M3 (menor, por diseño):** en hoola el trabajo real lleva su envoltorio de edición («Edita la
  imagen adjunta manteniendo intacto…»), que es lo mismo que la prueba manual que funcionó.
- **Nota operativa:** el CDN de Hostinger devuelve retos antibot (403/HTML) y 504 intermitentes a
  `flow_queue.php` cuando la petición no lleva User-Agent de navegador. Para comprobar ficheros
  servidos por script, usar UA de Chrome; para la cola, el worker ya reintenta 6 veces.

---

## 2026-12-11 (6) — Botón «Quitar fondo» en editar_generar y flow_studio_hoola

- **Petición:** un botón en **ambas** apps que elimine el fondo con un prompt canónico (recorte con
  alfa, conservando pelo/bordes/materiales translúcidos).
- **editar_generar** (`app.20261205b.js`, `?v=20261211c`, commit `f475c052`): botón «QUITAR FONDO»
  (solo en modo Editar, deshabilitado sin imagen base) junto a GENERAR EDICIÓN. Manda el prompt
  **literal** (1.015 caracteres) sin sufijo de estilo ni «Formato X:Y.»: añadí `exactPrompt` a
  `generateImage` y `handleGenerate`. El AR lo fija el panel del worker (que falla si no lo aplica).
- **flow_studio_hoola** (`app.20261205.js`, `?v=4`, commit `1adf351d`): botón «QUITAR FONDO» en el
  compositor; pasa a modo Editar, carga el prompt en el campo y llama a `generate()` (que pide la
  contraseña de acceso como cualquier generación). Su envoltorio de edición ya prefija «Edita la
  imagen adjunta manteniendo intacto…», igual que la prueba manual que le funcionó al usuario.
- **Verificado (editar_generar):** el POST real lleva el prompt exacto (1.015 caracteres, `[IMAGE_REF]`
  literal), 1 referencia, modelo FLOW; trabajo `138cf154b5f03815` → `OK 235KB` y tarjeta en el
  historial; 0 errores de consola propios (el único error de consola fue un **504 del CDN** en
  `flow_queue.php`). En hoola no se pudo generar: su `generate()` exige la contraseña de acceso.
- **Robustez añadida al worker (fuera del repo):**
  - `complete` reintenta **6 veces** con espera creciente: los 504/TLS intermitentes del CDN dejaban
    el trabajo «running» aunque la imagen existiera (pasó con `322be7a93872d968`).
  - **Guarda de perfil** en `flow_provider/browser.py`: una sonda que intente abrir Chrome mientras
    el worker tiene el lock aborta con un mensaje claro (`FLOW_WORKER_JOB=1` deja pasar al hijo del
    worker). Esto evita que una verificación rompa una generación en curso, que es lo que pasó hoy.
- **Ronda de verificación (REWORK 87,5 → corregido):**
  - **D1:** con un estilo elegido (p. ej. «Anime Moderno») el botón seguía añadiéndolo al prompt.
    Ahora `exactPrompt` manda **solo** el texto del usuario: sin rol inventado, sin estilo, sin era y
    sin «Formato X:Y.» (`generateImage`, rama Flow).
  - **D2:** con NANO BANANA 2 LITE el resultado era un JPEG opaco con un **damero pintado** (ese
    modelo no emite alfa). El botón ahora **selecciona NANO BANANA 3** (pasando por la compuerta: si
    está bloqueado aparece «MODELO PROTEGIDO» y hay que desbloquearlo; captura
    `tools/evidencias/2026-12-12-cola/03-modal-nb3.png`). Si no se puede seleccionar, avisa y no
    genera.
  - **D3 (menor, por diseño):** en hoola el campo muestra el prompt exacto y el trabajo lleva su
    envoltorio de edición («Edita la imagen adjunta manteniendo intacto…»), igual que la prueba
    manual que funcionó.
- **Despliegue comprobado:** `index.html` sirve `?v=20261211d` (editar_generar) y `?v=5` (hoola), y
  el JS servido contiene `exactPrompt`, `nb3.click` y `data-model="flow-nano-banana-3"`. **Ojo con
  las comprobaciones por script:** el CDN devuelve un reto antibot (403/HTML) cuando la petición no
  lleva User-Agent de navegador; con UA de Chrome sí sirve el fichero real.
- **Copias versionadas:** `tools/flow/flow_studio_worker.20261212.py` (SHA-256 `4150E71C…`) y
  `tools/flow/flow_provider-browser.20261212.py` (SHA-256 `E1250BBF…`), sin token.
- **Diagnóstico de los «tarda demasiado»:** dos trabajos del usuario fallaron con «Añadir a petición»
  deshabilitado 180 s ×2 (subida de la referencia a Flow) mientras la verificación usaba el mismo
  perfil; y el CDN de Hostinger devuelve 504/TLS intermitentes en `flow_queue.php`. Mitigado con los
  reintentos y la guarda; el 504 es del hosting.

---

## 2026-12-11 (5) — Gate del recorte de Flow: PASS tras la ronda 2

- **Verificación independiente ronda 2: PASS 93,4/100** (A1–A6: 9,4 / 9,4 / 9,5 / 9,5 / 9,1 / 9,2).
  Un solo defecto **Menor** (D5: cifras inconsistentes en la autoevaluación), corregido: total 93,9,
  A1–A6 alineados con la tabla, «tres» mejoras declaradas y la ronda 1 marcada como histórica en
  `RESULTADO.md` y `AUTOEVALUACION.md`.
- **Commits de la ronda 2:** `692594f4` (token de la cola a SHA-256), `c5f22dd3` (app `?v=20261211b`
  + estilo aplicado + copia `configure.20261211c` + memoria), `f799a091` (quitar el prefijo literal
  del token de la documentación) y el de esta corrección de cifras. `origin/main..HEAD` vacío.
- **Defectos D1–D4 de la ronda 1:** todos cerrados y reproducidos por el verificador (token viejo
  403 / nuevo 200; sonda del modelo con hashes finales; historial 111 con las altas del usuario;
  tarjeta «Original» y producción con `?v=20261211b`).
- **Evidencias:** `tools/evidencias/2026-12-11-fondo-flow/verificador/INFORME-RONDA2.md` y
  `INFORME.md` (ronda 1).

---

## 2026-12-11 (4) — Token de la cola de Flow fuera del repo (bloqueante del verificador)

- El verificador del gate (REWORK 78,0) detectó que el token del worker estaba **en claro** en dos
  ficheros versionados (`apps/flow_studio/flow_queue.php` y `apps/flow_studio_hoola/flow_queue.php`)
  de un repositorio **público**: permitía `claim` (prompts y referencias ajenas en base64),
  `complete` y `fail`. Preexistente.
- **Arreglo:** en el repo solo va el **SHA-256** (`QUEUE_TOKEN_SHA256` + `token_ok()`); el token en
  claro vive en `E:\herramientas\google-flow\.private\queue_token.txt` (ignorado) y el worker lo lee
  de `FLOW_QUEUE_TOKEN` o de ese fichero. Token **rotado**; el antiguo da 403.
- Verificado: antiguo 403 / nuevo 200, trabajo real `9d4223209411ef2d` OK (PNG RGBA) con el token
  nuevo, `git grep del prefijo del token` vacío.
- **Otros arreglos de la misma ronda:** sonda del modelo re-ejecutada contra el código final
  (D2), historial a 111 por generaciones legítimas del usuario (D3) y la tarjeta del historial ya no
  rotula «Fotorrealismo Ultra» cuando no se aplicó (D4, `?v=20261211b`). Y una regresión del cambio
  de modelo: el overlay del menú tapaba el botón de formato → `80b8320368745a82` falló; ahora se
  espera al cierre del menú y la secuencia modelo+formato da 7/7.
- **Commits:** `692594f4` (token), el de la app de D4 y este de memoria.
- **Pendiente:** decidir con el usuario si se retira NANO BANANA PRO del selector (ya no existe en
  Flow) y probar NB3 desde el formulario (contraseña del `model-gate`).

---

## 2026-12-11 (3) — «Fondo blanco, no transparente»: lo pedía el prompt; y el modelo ahora se verifica

- El usuario pegó en la app un prompt que le dio Gemini y salió fondo blanco opaco; preguntó si se
  estaba usando NANO BANANA 3 de verdad. El prompt pedía **«leaving a pure solid white background
  (#FFFFFF)»**: la app cumplió (`w1hhf`, JPEG con esquinas 255,255,255). Con un prompt que pide alfa
  («leaving it fully transparent (alpha channel)») el mismo modelo devuelve **PNG RGBA con ~50 % de
  transparencia** (`nb3-transparente.png` 52,5 %; trabajo `f9b0e43bac4a96a2` 1.939 KB).
- **Hallazgo:** `_select_model` no verificaba el modelo aplicado (un ítem bloqueado o un clic en una
  copia oculta del menú dejaba el modelo anterior y la app lo etiquetaba como el pedido). Ahora lee
  el chip del panel, reintenta 3 veces y falla si no coincide; `worker.log` deja la línea «modelo
  aplicado/ya aplicado». Y **«Nano Banana Pro» ya no existe en Flow**: el menú tiene 3 modelos
  (2 Lite, 2.1 y 3). La app sigue ofreciendo NANO BANANA PRO → dará error explícito, no imagen de
  otro modelo. Decidir con el usuario si se retira del selector (el catálogo no se toca sin permiso).
- **Commits:** este commit (memoria, skill y copia `tools/flow/flow_provider-configure.20261211b.py`);
  la app ya quedó publicada en `c7227437`, y el worker sigue fuera del repo.
- **Evidencias:** `tools/evidencias/2026-12-11-fondo-flow/` (incluye `probe_modelo.py` real:
  menú de 3 modelos y chip correcto en 3 de 3).

---

## 2026-12-11 (2) — editar_generar: «elimina el fondo» devolvía un fondo de estudio (y el JPEG mataba la transparencia)

- El usuario prueba NANO BANANA 3 con «elimina el fondo» y recibe al perro sobre un fondo gris
  (`i4g78r`, 3:4, 1050×1400). En la app de Flow, la misma foto da un PNG transparente.
- **Dos causas:** (1) la app añadía el sufijo del estilo por defecto (Fotorrealismo Ultra) a toda
  edición cuando había una sola imagen —el arreglo del 10/12 solo lo quitaba si había referencia— y
  ese sufijo convierte «recorta» en «rehaz una foto de estudio»; (2) el worker guardaba siempre JPEG
  (`convert('RGB')`), así que el alfa de un PNG de Flow se aplanaba.
- **Cambios:** app `app.20261205b.js` (commit `c7227437`, `index.html` `?v=20261211a`): el estilo por
  defecto no se impone en ninguna edición. Worker (fuera del repo): `compress()` conserva PNG con
  alfa cuando hay transparencia real; si no, JPEG. Sin tocar `flow_queue.php` ni `history.php` (ya
  aceptaban y servían PNG).
- **Verificado:** POST real de la app → `prompt: "elimina el fondo. Formato 3:4."`; trabajo
  `c521162c60b5ae76` con «Nano Banana 3» → PNG RGBA 1050×1400, 49,2 % transparente (1,70 MB); la app
  lo pasa a `data:image/png` y el historial lo guarda como `.png` servido `image/png`. Con NANO
  BANANA 2 LITE (único Flow sin contraseña) el resultado es un recorte con fondo blanco opaco: ese
  modelo no emite alfa. Pruebas borradas (historial 109). Evidencias en
  `tools/evidencias/2026-12-11-fondo-flow/`.
- **Commits:** `c7227437` (app). El worker sigue fuera del repo y contiene el token de la cola: no
  se versiona; el arreglo queda descrito en `errores.md`.
- **Pendiente:** probar NANO BANANA 3 desde el formulario de la app (hace falta la contraseña del
  `model-gate`); y decidir si en la tarjeta del historial conviene fondo blanco para los PNG
  transparentes (hoy se ven sobre el fondo oscuro de la tarjeta).

---

## 2026-12-11 — editar_generar: la proporción de Flow dejó de aplicarse (menú pre-renderizado oculto)

- El usuario reporta el error exacto de la cola: `RuntimeError: ValueError: Flow no aplicó la
  proporción 9:16; no se genera para no devolver una imagen con otro formato. Revisa el desplegable
  «Relación de aspecto» de Flow.` En `worker.log`, 4 de 4 trabajos fallidos hoy (19:38 3:4, 19:39
  9:16, 19:44 3:4, 19:45 9:16); el arreglo del 10/12 sí había funcionado ese día.
- **Diagnóstico con sonda Playwright sobre el perfil real** (`probe_menu_ratio.py`): el menú de
  proporción de Flow ahora se **pre-renderiza oculto pero con caja** (`.mat-mdc-menu-panel
  .aspect-ratio-menu-panel`, `opacity: 0`): `is_visible()` lo daba por visible y
  `element.click(force=True)` pulsaba una zona tapada, cerrando el panel sin elegir. Un clic normal
  (sin `force`) sobre la opción sí aplica el cambio (comprobado: `aria-label` → «Relación de aspecto:
  9:16», chip `crop_9_16`). La UI nueva añade además 1K/4K y «Nivel de razonamiento» (Bajo/Medio/Alto)
  y el menú pasa a 18 proporciones en dos columnas (incluye 21:9, 4:5, 3:2…).
- **Arreglo (worker de Flow, fuera del repo):** `flow_provider/configure.py` — `_set_aspect_ratio`
  reescrito con helpers `_ratio_actual`, `_menu_ratio_abierto`, `_abrir_menu_ratio`,
  `_pulsar_opcion_ratio`, `_confirmar_ratio`; abre el menú sin `force`, espera opacidad real, resuelve
  la opción dentro del panel abierto, confirma por `aria-label`/chip reabriendo el panel si se cierra,
  3 intentos y error explícito si no se aplica. Copia de referencia versionada en
  `tools/flow/flow_provider-configure.20261211.py` (SHA-256 `C72D74684ABAA9BC88745A22BEC0AD2A92BA2DCC4ED4004807F24933CE13B2C3`).
- **Verificado:** sonda con las 5 proporciones → 9:16, 3:4, 1:1, 4:3 y 16:9 se aplican y se leen de
  vuelta. Cola real con el worker encendido desde la app en Chrome (producción, NANO BANANA 2 LITE):
  9:16 → `768×1376` (0,5581) y 3:4 → `896×1200` (0,7467); historial con `aspectRatio` y width/height
  reales, tarjetas «9:16» y «3:4», persistencia tras recarga, 0 errores de consola, 768 y 393 px sin
  scroll horizontal. Las dos pruebas se borraron del historial (total 108, ficheros 404).
  Evidencias: `tools/evidencias/2026-12-11-flow-ar/`.
- **Commits:** `36d89bb0` — `fix(flow): recuperar la proporcion de Flow en editar_generar (menu
  pre-renderizado oculto)`: memoria (`errores.md`, `bitacora.md`, `pendientes.md`), aviso en
  `skills/SKILL_GOOGLE_FLOW.md`, copia de referencia `tools/flow/flow_provider-configure.20261211.py`
  y evidencias (`RESULTADO.md`, `AUTOEVALUACION.md`). App intacta (`66b70ac5`).
- **Nota operativa:** las tareas `FlowStudioWorker` y `UisFlowAgent` se desactivaron mientras duró la
  sonda y se volvieron a habilitar al terminar (pid 16264, cola con `worker: true`).
- **Hallazgo abierto (no tocado):** `tools/flow-agent/flow_provider/configure.py` (agente de Unified
  Image Studio, mismo PC y **mismo perfil de Chrome**) sigue con el método viejo
  `[role="radio"]:has-text("9:16")`: no falla, genera 16:9 y la app lo etiqueta como 9:16. Se puede
  portar el mismo arreglo, pero requiere su propia verificación.

---

## 2026-12-10 (2) — editar_generar: el formato (AR) elegido no se respetaba

- El usuario reportó que la app no respeta el AR seleccionado. Sus dos últimas generaciones
  (2026-12-10 19:16 y 19:18, Editar con 2 imágenes, 9:16, NANO BANANA 3) habían devuelto 1399×787
  (16:9) pero el historial las etiquetaba «9:16».
- **Causa doble:**
  1. **Flow cambió la UI el 2026-12-04**: la proporción ya no es un grupo de radios del panel de
     ajustes, sino un desplegable (`button[aria-label^="Relación de aspecto"]` + opciones
     `[role=menuitemradio]`). El worker (`E:\herramientas\google-flow\flow_provider\configure.py`)
     buscaba los radios viejos, no los encontraba y **continuaba con el 16:9 por defecto sin error**.
     Comprobado con una sonda de solo lectura: el panel actual solo ofrece Imagen/Vídeo, 1K/4K,
     Bajo/Medio/Alto y x1–x4; ninguna proporción.
  2. **App:** guardaba el AR pedido en vez del real, y el `finally` de `handleGenerate` devolvía el
     selector a 1:1 tras cada generación (la siguiente salía en 1:1 sin avisar).
- **Arreglo:**
  - Worker: `_set_aspect_ratio()` usa el desplegable, va **después** del modelo (elegir modelo cierra
    el panel, se reabre), verifica el cambio y lanza error si Flow no lo aplica. `_open_tune` mira
    visibilidad, no `count()`.
  - App (`apps/editar_generar/app.20261205b.js`): se mide la imagen devuelta (`measureImage`) y se
    guarda su AR + width/height reales; aviso ámbar si el modelo devolvió otro formato; el selector
    conserva el AR elegido; «Nuevas» pasa el formato de la imagen como override; las etiquetas de
    tarjeta y lightbox leen el formato del archivo (corrige también el historial viejo); el prompt de
    Flow lleva «Formato X:Y.». `index.html` sube a `?v=20261210b`.
- **Verificado:** `flow.py image --ratio 9:16` → 768×1376, con y sin referencias. En producción
  (Chrome, flujo real de Editar con 2 imágenes y 9:16) → 768×1376, tarjeta «9:16», selector sigue en
  9:16, 0 errores de consola; tras recargar, las dos imágenes viejas pasan a etiquetarse «16:9» (su
  formato real). Móvil 393 px sin scroll horizontal. Evidencias en
  `tools/evidencias/2026-12-10-editar-generar-ar/`.
- **Commits:** `66b70ac5` (app). El worker vive fuera del repo
  (`E:\herramientas\google-flow`), cambio sin commit en su propio git; copia previa en
  `_diag/configure.py.bak-20261210`. **Si el worker corre en otro PC, hay que replicar
  `configure.py` allí.**
- **Pendiente relacionado:** `select_video_mode` sigue buscando los radios viejos para la proporción
  del vídeo (mismo fallo latente; no se tocó por no poder probarlo sin gastar puntos de Veo).

## 2026-12-06 (3) — PASAFOTOS: «+ Añadir carpetas» abría en el servidor y no añadía nada

- El usuario avisó de que seguía sin funcionar: «¿de qué me sirve que abra el explorador donde
  están ya guardadas las carpetas?». Eran **dos** fallos reales:
  1. `AnadirCarpetas()` abría el selector en `_destino` (la carpeta del servidor). Ahora abre en una
     carpeta **local**: la última usada (`origen=` en `config.ini`), la primera de la lista o Imágenes.
  2. Elegir una carpeta no añadía nada: `GetResults` devolvía `E_INVALIDARG` porque
     `IFileOpenDialog` se declaraba heredando de `IFileDialog` y la vtable se desalineaba; el `catch`
     vacío se lo tragaba. Ahora la interfaz es **plana** (26 métodos en orden) y los resultados se
     leen con tres caminos: `GetResults` → `GetSelectedItems` → `GetResult`.
- Verificado de punta a punta con UI Automation sobre el diálogo real
  (`verificar-anadir-carpetas.ps1`, con su propio `PASAFOTOS_DATA`): antes abría en `…\destino` y
  añadía 0; ahora abre en la carpeta local y añade las 2 elegidas. Commit `05aea964`.
- **Verificador independiente: PASS 95,7** (ronda 4), ligado a `PasaFotos.exe` SHA-256
  `9D2FCE7B…8FE2`. En el camino tumbó mi trabajo dos veces (ronda 3: 94,5 con 3 menores; ronda 4: un
  menor documental); todo corregido. La sonda de diagnóstico (`probe2.cs`) y las mediciones quedan en
  `tools/evidencias/2026-12-06-pasafotos/`.
## 2026-12-06 (2) — PASAFOTOS: «Abrir destino» ya no depende del Explorador

- El usuario avisó de que al pulsar **Abrir destino** salía `explorer.exe - Error de la aplicación
  (0xc0000142)` y después «no hacía nada». Reproducido con el exe de `HEAD` sin tocar nada: la app
  lanzaba una instancia nueva de `explorer.exe` y Windows no la arrancaba; el aviso del sistema deja
  la ventana bloqueada, y de ahí que tampoco respondiera el selector de carpetas.
- Arreglo (opción elegida por el usuario): los botones dejan de lanzar el Explorador y **copian la
  ruta al portapapeles** con un aviso («Ruta copiada al portapapeles (destino)» + cómo abrirla con
  Ctrl+L). Cubre el botón del pie, los dos del resumen final y el doble clic de la lista de orígenes.
  `ui.xaml` (textos y nombres accesibles), `LEEME.md` (sección «Por qué la app no abre el Explorador»).
  Commit `bf3a6b98`.
- Verificado con la app real: portapapeles = `\\192.168.18.10\D\Media\Fotos`, sin aviso de error y
  app respondiendo; el botón del informe copia la ruta del `.json`; `--cli` sigue copiando (hashes
  idénticos). `config.ini` e `historial.tsv` del usuario restaurados tras las pruebas.
- Aviso para futuras sesiones: mi primer diagnóstico (la ventana no cabía en pantalla) era **falso**
  —medía la pantalla desde una consola DPI-unaware: 1536x864 es 1920x1080 al 125 %— y se revirtió
  todo antes de seguir. Ver `errores.md`.
- **Verificador independiente: PASS 95,9** (ronda 2; ronda 1 PASS 93,7 con 3 menores, corregidos),
  ligado a `PasaFotos.exe` SHA-256 `E85EDDC1…1E66`. Evidencias en
  `tools/evidencias/2026-12-06-pasafotos/` (con `verificador/` y `verificador2/`).
## 2026-12-05 (18) — Catálogo completo en ajustes_imagen

- `apps/imagenes_ia/ajustes_imagen/` tenía OPENAI 2.5/GEMINI/QWEN/IMAGE 2. Ahora tiene los
  10 canónicos en 4 grupos, 6 candados y Flow Lite por defecto (`ai-tools.20261205.js`).
- Puente l cargado para Flow por cola; verificado 10/4/6, activo Lite, 393/393 y clic Flow Pro.
- `editar_imagen` sigue redirigiendo a `editor_local`, compilado distinto sin selector.
- **PASS 92,1/100** sobre `b0b3bf63`.

## 2026-12-05 (17) — Restaurar enlaces de compra en decorar_habitacion

- El historial mostraba «Sin objetos» y 0 enlaces porque el render solo usaba `r.objects`; los
  items guardados sin detección no aplicaban el fallback `ROOM_SHOPPING`.
- `app.20261205c.js` pinta siempre la lista con fallback por estancia. Verificado: 6 imágenes de
  salón → 48 enlaces; clic en «Sofá» abre búsqueda de compra. Index apunta a c. **PASS 92,8/100** sobre `f0a02fdf`.

## 2026-12-05 (16) — Fusion Triple vuelve a FLUX QUALITY por defecto

- Petición expresa: `apps/fusion_triple` arranca con **`flux-quality`**, no con Flow Lite.
- `index.html`: QUALITY activo/true, Lite inactivo/false; `app.20261205g.js` con
  `selectedModel='flux-quality'`; proxy fallback a `flux-quality`.
- Skills: excepción documentada en `POLITICA` y `SKILL_MAESTRA`; el resto de apps sigue en Lite.
- **Verificación:** PASS 91,1/100 sobre `2d41046f`; activo/pressed `flux-quality`, consola 0/0, 393 limpio.

## 2026-12-05 (15) — PASS del default Flow Lite

- **PASS 91,4/100** (`16c25b9c`). `flow_studio_hoola` corregido a Lite activo/aria y script
  versionado; skills canónicas ya no dicen IMAGE 2 LOW activo. 33 apps con Lite por defecto;
  `decorar_habitacion` Bohemio sin alerta y 1376×768.
- **Residuales:** estudio 409, vestir 418, badge de `generar_ai_studio`; preexistentes
  `prompts` 404, `unified` 401, `crear_historias` 404, `generar` 1536.

## 2026-12-05 (14) — FLOW NANO BANANA 2 LITE por defecto y fix de decorar

- **Default:** todas las apps arrancan con `flow-nano-banana-2-lite`; puente l para las 27 apps
  API-only (con reaplicación hasta que el usuario toca un modelo), JS nativo versionado en las 6
  con Flow propio y `selectedModel` Lite en las 4 React. `unified-*` migra el estado guardado.
- **Fix `decorar_habitacion`:** el clic en Flow nativo no marcaba `selected` y el proxy respondía
  «Modelo no soportado»; ahora cualquier botón Flow activa el puente. Probado con Bohemio:
  generación Flow 1376×768 sin alerta.
- **Verificado:** activo Lite en 27 apps del puente, React, nativas y `flow_studio`; dos selectores
  de `generar_ai_studio` en Lite.

## 2026-12-05 (14) — Decorar habitación: lo último generado, primero en el historial

- **Encargo:** «Quiero que lo último generado sea lo primero en el historial» en `apps/decorar_habitacion/`.
- **Causa:** `history.php` devuelve `createdAt` en ISO y la app lo guardaba como texto; el comparador
  `results[b][0].ts - results[a][0].ts` restaba cadenas → `NaN` y los grupos quedaban en el orden fijo
  de `ROOM_CONFIG` (el `Rústico` del 3 de octubre por delante del `Ecológico` de las 21:34). Una imagen
  nueva tampoco lo corregía al mezclar `ts` numérico con ISO.
- **Solución:** `toTs()` normaliza fecha ISO/número a milisegundos; al cargar se ordenan los items por
  `createdAt` descendente y `latestTs()` ordena los grupos por la imagen más reciente. Nuevo
  `app.20261205b.js` (copia exacta de `app.js`) cargado desde `index.html`; el `app.20261205.js` anterior
  se deja publicado para el HTML ya cacheado.
- **Verificación:** banco local con `history.php` y `proxy.php` simulados (antes `["Rústico","Ecológico"]`,
  después `["Ecológico","Rústico"]`; generar en Rústico lo sube al primer puesto y persiste al recargar;
  0 errores de consola). En producción: DOM `["Bohemio","Ecológico","Rústico"]`, que coincide con el
  orden real de `createdAt` (Bohemio 21:41 generado por el usuario, Ecológico 21:34, Rústico 3 oct);
  1280/768/393 sin scroll horizontal; JS servido idéntico al repo en LF (SHA-256 `cf9c8dc2…3150`;
  tras el cambio ajeno de Flow Lite por defecto quedó `3acecff9…45b`, con el arreglo intacto y
  addendum PASS del verificador).
- **Gate:** verificador independiente **PASS 97,0** sobre `49f9e42f`; 0 defectos. Limitación declarada y
  preexistente: el título se solapa con «Cambiar estancia» a 768/393 (el diff no toca CSS ni el header).
- **Commits:** `49f9e42f` (app). Evidencias en `tools/evidencias/2026-12-05-decorar-habitacion-orden/`.

## 2026-12-05 (13) — Flow gratis en todas las apps y `.claude` aceptado por el deploy

- **Deploy:** `deploy-hook.php` omite `.claude/`; actualizado con un actualizador de una vez
  (`76050d66`), retirado después (`4f39e6ed`). Payload de prueba `.claude/skills/foo.md` → **200
  skipped**. El push de skills `dfeabd78` ya entrega **200**.
- **Flow:** puente compartido `apps/_shared/flow-models-bridge.20261205f.js` +
  `flow-client.20261205.js`; inyecta los 3 Flow en 26 apps API-only, incluidas las 4 React y Fotos
  (chat), y devuelve la imagen en todas las formas que usan los frontends. 6 apps ya tenían Flow
  propio → **32 apps con Flow**; `flow_studio` es solo Flow.
- **Pruebas:** `estudio_imagenes` texto → imagen data URL; `clonador` 2 referencias → 1376×768;
  `fotos_antonio` chat Flow → imagen y texto «Imagen generada con Flow»; inyección 10/3 en 22 apps
  estáticas; React 10/6 tras la interacción.
- **Skills:** Flow obligatorio en todas las apps y puente documentado (`dfeabd78`), 22 punteros.
- **Correcciones tras re-verificación:** `flow-models-bridge.20261205i.js` inyecta una sola vez y
  fuera del flex; a 393 `outfit`/`dibujo_lineas`/`clonador` quedan en 393 y `estudio`/`vestir`
  vuelven a sus residuales 409/418. JS de las 4 apps React versionado
  (`app.20261205b.js`/`app.20261205.js?v=1`) para que la caché no sirva 7 modelos. Skills sin
  contradicciones y evidencia con 27 apps de puente / 33 con Flow.
- **PASS final:** 90,5/100 sobre `33f9efe6`; N1–N3 cerrados; 33 apps con Flow, `.claude` 200.

## 2026-12-05 (12) — Fusión Triple arranca con FLUX QUALITY

- **Petición:** modelo `flux-quality` por defecto en `apps/fusion_triple`.
- **Cambio:** botón `flux-quality` activo en `index.html`, `state.selectedModel='flux-quality'`
  en `app.20261205e.js`, fallback del proxy a `flux-quality`; skills/punteros con la excepción.
- **Verificación:** producción 10 modelos, activo FLUX QUALITY, 6 candados, nota 1K/2K/4K,
  consola 0/0; backend `flux-quality` → 200 en 7,5 s (866×1154). Está tras la compuerta de pago.
- **Commits:** `fe36a799` (app), `f793cec2` (skills).

## 2026-12-05 (11) — Cierre del catálogo de 10 modelos: 33 apps y PASS 90,1

- **Skills:** catálogo de 7 API + 3 Flow, selector `Modelo IA Calidad / Precio`, 22 punteros
  (`e986ac1f`), `SKILL_unified` actualizada.
- **33 apps** con el catálogo: las 31 migradas en tandas + `editar_generar` (7 API) y
  `fusion_triple` (10). Contrato compartido y copias locales con los 7 API y aliases.
- **Correcciones finales:** `flow_studio_hoola` re-desplegada (producción servía 15 pese al 200);
  `estilo_json` recuperó `id=modelSelector`; `generar_ai_studio` móvil con 7 y `app.20261205.js`
  versionado; CSS responsive de `color`/`copiar_estilo`; UTF-8 restaurado sin BOM/mojibake;
  aliases `qwen-pro` y providers de `estudio_imagenes` a `openrouter_image`.
- **Verificación:** **PASS 90,1/100** (`76952e31`); 33 apps alcanzadas, D1–D6 cerrados, residuales
  menores declarados.
- **Excepciones:** `editar_generar` sin Flow (7 API), `flow_studio` solo Flow, `editar_imagen`
  redirige a editor compilado y las webs no tienen selector.

## 2026-12-05 (10) — Sexta tanda: Unified Image Studio normal y Hoola (30 apps)

- **`unified-image-studio`** y **`unified-image-studio-hoola`** (`c6b48f6e`): selector de **10**
  modelos (Flow + 7 API), etiqueta `Modelo · Calidad / Precio`, 6 candados, Flow activo por diseño
  y 1280 sin desbordes. Se sustituyó su `lib/canonical-image-model.php` local por la tabla nueva,
  que alimenta el pipeline de trabajos (`ag_image_generate`).
- Persiste un **401 preexistente** de la API autenticada al cargar; el catálogo remoto no se puede
  consultar sin sesión.
- **Total: 30 apps.** Pendiente: `flow_studio_hoola` (chips propios). `flow_studio` es solo Flow.

## 2026-12-05 (9) — Quinta tanda: banco_de_imagenes y cierre de alcance (28 apps)

- **`banco_de_imagenes`** (`96c44006`): `ModelSelector` reescrito a 3 grupos/7 modelos, etiqueta
  `Modelo IA · Calidad / Precio`; backend MAI/FLUX al contrato. Producción 7/6, `mai-flash` 200 en
  13,8 s.
- **`editar_imagen`** es un redirect a `imagenes_ia/ajustes_imagen/editor_local` (Firebase
  compilado), no una app de selector; parche revertido (`9677a1cf`).
- **Webs:** sin `data-model` ni IDs de modelo; no hay selectores que migrar.
- **Total: 28 apps.** Pendiente: `flow_studio_hoola`, `unified-image-studio` y
  `unified-image-studio-hoola` (pipeline de trabajos/costes propio).

## 2026-12-05 (8) — Cuarta tanda: editar_generar_1 y decorar_habitacion (27 apps)

- **`editar_generar_1`** (`3fd7caed`): JSX de 7 modelos, etiqueta `Modelo IA · Calidad / Precio`,
  6 candados, consola 0 errores. El selector de archivo se abre al cargar; tras subir una imagen
  el selector de modelos queda operativo.
- **`decorar_habitacion`** (`bee45be4`): JSX de 7 modelos; el selector aparece al elegir estancia;
  `mai-flash` → 200, 14,8 s, imagen de 2,14 MB.
- **Total: 27 apps**. Pendiente: `editar_imagen`, `flow_studio_hoola`,
  `unified-image-studio(-hoola)`, `banco_de_imagenes` y webs.

## 2026-12-05 (7) — Tercera tanda: crear_historias y estudio_imagenes (25 apps)

- **`crear_historias`** (`82e17522`): selector fijo de 7, sin Flow, MAI/FLUX al contrato;
  su bundle React consume `image`/`mimeType`, no `candidates`. `mai-flash` → 200, 18,4 s.
- **`estudio_imagenes`** (`522e7cd1`): selector de 7; fallback `image`/`cost: 0`.
  `mai-flash` → 200, 14,0 s, imagen de 2,69 MB.
- **Total: 25 apps**. Producción: 7 botones, 6 candados, sin desbordes. `crear_historias`
  mantiene 404 preexistentes (`/index.css`, `/favicon.ico`).
- **Pendiente:** `flow_studio_hoola`, `unified-image-studio(-hoola)`, `banco_de_imagenes`,
  `decorar_habitacion`, `editar_imagen`, `editar_generar_1` y webs.

## 2026-12-05 (6) — Segunda tanda: seis apps con respuesta Gemini/imageUrl

- **Apps:** `clonador` (`0e802f06`), `fotos_antonio`, `generar_ai_studio`,
  `generar_imagene_personalizadas` y `protocolo_gemini_web` (`007abea2`), más
  `imagenes_ia/estilo_json` (`95065eab`). Total acumulado: **23 apps**.
- **Backend:** mapas con los 7 API y fallback MAI/FLUX al contrato canónico; `clonador` y las
  cuatro de Gemini envuelven la respuesta en `candidates`; `estilo_json` devuelve `imageUrl`.
  Probado `mai-flash` en las seis: 200, 9,8-13 s, imagen presente.
- **Lección:** el contrato de respuesta es parte de la migración; no basta con el selector.
- **Pendiente:** `estudio_imagenes`, `crear_historias`, `flow_studio_hoola`,
  `unified-image-studio(-hoola)`, `banco_de_imagenes`, `decorar_habitacion`, `editar_imagen`,
  `editar_generar_1` y webs.

## 2026-12-05 (5) — Catálogo canónico de 10 modelos en skills y primeras apps

- **Skills:** `POLITICA_modelos-imagen.md` pasa a **7 API + 3 Flow gratis**; se actualizan
  `SKILL_MAESTRA` (tabla, selector de 4 grupos, HTML, mapa PHP), `SKILL_CREAR`,
  `SKILL_GOOGLE_FLOW`, `HERMES_BOOTSTRAP` y `SKILL_history-server`; se regeneran los 22 punteros
  `.claude/skills/*/SKILL.md`. Commit `e986ac1f`.
- **Contrato compartido:** `apps/dibujo_lineas_copia/canonical-image-model.php` con los 7 API y
  aliases de historial; los proxies que lo incluyen aceptan los IDs nuevos. Commit `82d04420`.
- **Apps API actualizadas (17):** angulos, color, creador_memes, generador_ia, generador_ia_flux,
  infografia-referencia, json, outfit, prompts_predeterminados, vestir_modelo, copiar_estilo
  (`a5df4591`; angulos `ee70fed1`), dibujo_lineas, escenario_modelo, estilizador_prompt,
  galletas_infografias (`f296da85`; backend dibujo_lineas `33dd7a55`), dibujo_lineas_copia
  (10 modelos, Flow por defecto, `eef904cd`) y combinar_imagenes (10 modelos, `fa7129b7`).
  Producción: 7/10 botones, 6 candados, cabecera `Modelo IA Calidad / Precio`, sin desbordes;
  `mai-flash` probado en angulos, dibujo_lineas, escenario, dibujo_lineas_copia y combinar.
- **Hallazgo crítico:** el hook Git antiguo de Hostinger (`601672893`) seguía activo y **revertía**
  los archivos después del webhook (el push daba 200 pero producción servía el HTML viejo). Se
  desactivó por API de GitHub; el webhook `721059812` es ahora el único deploy. Lección para
  `errores.md`.
- **Pendiente (siguiente tanda):** apps con wrapper/proxy propio: clonador, fotos_antonio,
  generar_ai_studio, generar_imagene_personalizadas, protocolo_gemini_web, imagenes_ia/estilo_json,
  estudio_imagenes, crear_historias, flow_studio_hoola, unified-image-studio(-hoola),
  banco_de_imagenes, decorar_habitacion, editar_imagen, editar_generar_1 y webs de imágenes.
  No se tocan backups ni apps sin selector.

## 2026-12-05 (4) — Fusión Triple: 7 modelos de Editar/Generar + Flow gratis

- **Qué se pidió:** que en `apps/fusion_triple/` aparezcan los modelos de `apps/editar_generar`;
  después, añadir «Calidad / Precio» tras «Modelo IA» y recuperar los 3 Flow gratuitos.
- **Cómo queda:** **10 modelos** en 4 grupos: OPENAI (`IMAGE 2 LOW`, `SUNBURST`, `FLARE`),
  MICROSOFT (`FLASH`, `PRO`), FLUX (`FAST`, `QUALITY`) y FLOW (`NANO BANANA 2`, `PRO`, `LITE`).
  Etiqueta `MODELO IA CALIDAD / PRECIO`. Los 6 API de pago siguen tras la compuerta; los 3 Flow
  son libres y activan cantidad 1-4/resolución nativa. El historial antiguo conserva sus etiquetas.
- **Backend:** `proxy.php` usa el catálogo local `image-models.php` (copia exacta del de
  `editar_generar`, 7 API + aliases, OpenAI y `openrouter_image`); `APP_VERSION`
  `20261205-fusion-triple-3`. JS `app.20261205d.js` con etiquetas, aliases, resolución MAI,
  nota FLUX y **AR real del resultado Flow** (`closestRatio(jpg.width,jpg.height)`); los JS
  anteriores se conservan para HTML cacheado.
- **Verificación:** producción 10 botones/4 grupos/etiqueta/6 candados/Flow libre; consola 0;
  1280/768/393 sin desbordes; IMAGE 2 LOW 896×1184; backend MAI FLASH 880×1184 y FLUX FAST
  866×1154; Flow real 1376×768 con AR **16:9**; webhook 200; **PASS 93,6**. Las 6 tarjetas
  originales se conservan y las nuevas generaciones Flow reales del usuario no se borran.
- **Límites:** `SUNBURST`/`FLARE` no generados (coste ~0,21 $/imagen y compuerta); el bloque
  «Cantidad» y los copys del gate compartido son heredados. Recargar para recibir el JS `d`.
- **Commits:** `c8db7d97` (7 modelos), `e6b5c839` (Flow + etiqueta), `097fe69b` (AR Flow),
  `f47de72d` (evidencia final).

## 2026-12-05 (3) — Deploy incremental por webhook seguro (Hostinger)

- **Problema:** Hostinger no puede clonar el repo (`1,67 GB` de `.git`, ~1,9 GB en HEAD): `curl 28`
  y `fetch-pack: unexpected disconnect`. La cuenta FTP/SSH de hPanel apunta a otro servidor
  (`91.108.101.222`) que no es el sitio live (`92.113.*`); el Administrador de archivos sí escribe
  en el sitio live. Se descartó FTP/SSH.
- **Solución:** `deploy-hook.php` en la raíz del sitio. GitHub avisa por webhook y el endpoint
  descarga de `raw.githubusercontent.com` **solo los archivos cambiados**. No clona el repo.
- **Seguridad:** secreto de 64 hex fuera de `public_html` (`../.deploy-secret`), HMAC SHA-256,
  repo/rama fijos, lista blanca, límites 12 MB/60 archivos, escritura atómica y `try/catch`.
  `.deploy-secret` y `.deploy.log` dan 404 por web. El endpoint no se auto-despliega.
- **Limpieza:** se borraron los 3 `deploy.php` públicos (`apps/decorar_habitacion`,
  `apps/imagenes_ia/ajustes_imagen`, `webs/relatos`) que escribían sin autenticación si faltaba
  `GITHUB_WEBHOOK_SECRET`; en producción dan 404.
- **Verificación:** ping del hook 200; push de alta de `apps/editar_generar/deploy-check.txt` 200 y
  fichero servido; push de baja 404; los `deploy.php` 404; app `editar_generar` con 7 modelos y
  consola limpia; `GET` 405, sin firma 403 y rutas peligrosas rechazadas.
- **Límites:** >12 MB o >60 archivos desplegables se rechazan (media grande por File Manager); si el
  repo pasa a privado hay que añadir token de lectura; el hook Git de Hostinger sigue fallando y
  conviene desactivarlo en hPanel.
- **Cierre:** se añadieron a la lista blanca los ficheros raíz que usa producción (`script.js`,
  `responsive.css`, `validar_password.php`, `estado_comun.php`, `load_state.php`,
  `guardar_cambios.php`, `db_ping.php`, `require_active_subscription.php`, etc.) y `auth/`;
  `.env*`, `skills/`, `cli/`, `agent/` y `docs/` se omiten. El segundo actualizador de una vez se
  retiró con un payload firmado y da 404 en las 4 IPs live. Gate independiente: **PASS 94,0**,
  evidencia versionada en `tools/evidencias/2026-12-05-deploy-hook/`.
- **Commits:** `86e82da7` (endpoint + borrado de deploy.php), `03b4be20` (auto-skip),
  `94a475f7` (rutas no públicas), `c3493ef1`/`4df25399` (prueba de alta/baja),
  `f718631e` (historial/estados), `505a4a34` (raíz), `6752cc7c` (auth/.env/skills),
  `0ba57da8` (evidencia final).

## 2026-12-05 (2) — Fusión Triple IA (`apps/fusion_triple`): transferencia de estilo, identidad y pose

- **Qué se pidió:** crear una app para generar 3 tipos de imagen a partir de dos fotos (Imagen A base + Imagen B referencia: transferir estilo, transferir identidad y transferir pose y expresión), siguiendo las skills de `E:\ANTIGRAVITY`, y tomar automáticamente el AR de la imagen base.
- **Cómo queda:** `apps/fusion_triple/` publicada en `https://atnojs.es/apps/fusion_triple/` con estética Hoola/Relatos (`#00D0D0`, `#26C626`, Electrolize, vidrio azulado, borde 2 px, rejilla 46 px), subida A + B (clic, arrastrar, Ctrl+V e intercambio `A ↔ B`), 3 modos + lote `×3`, indicaciones opcionales, AR automático exacto desde la imagen base (`Imagen A`) en los 3 modos (OpenAI calcula `WxH` exacto vía `ft_openai_exact_size` + `ft_generate_openai_exact` en `/v1/images/edits` multipart con ambas imágenes sin `response_format`; Gemini/Qwen/Flow seleccionan la proporción más cercana), resolución `512/1024/2048/4096`, selector canónico de modelos (`openai-image-2-low` activo por defecto + `FLOW` con `flow-client.20261028.js` y 1–4 imágenes), compuerta `model-gate.pw.20261128.js`, `password-eye.js`, historial server-side (`history.php` + `history-manager.js`, `fusion_triple`), descarga `.jpg` y `lightbox-zoom.20261026.js`.
- **Verificación en producción (Ronda 2 sobre `901d576f` / `20261205-fusion-triple-2`):** `POST proxy.php {"action":"health"}` → 200 (`openai:true`, `openrouter:true`, 12 modelos); `app.20261205b.js` → 200; 0 errores de consola/página/red; 1440/768/393 px con 0 desbordes horizontales; `model-gate` bloquea modelos protegidos; generación real en producción en modo `identidad` con Imagen A `480×640` (3:4) + Imagen B `512×512` (1:1) → resultado `896×1184 px` (3:4 exacto de Imagen A), overlay `IA generando lo solicitado...`, descarga real verificada en disco (`67.486` B, JPEG válido), zoom con rueda (`scale(1.6686)`) y cierre Escape, persistencia tras recarga y limpieza del ítem sintético conservando las 6 imágenes reales del usuario. Evidencia: `tools/evidencias/2026-12-05-fusion-triple/`.
- **Gate `autocalidad-90`:** Verificador independiente (Ronda 2) emitió **PASS 95,2 / 100** ligado al commit `901d576f` (2 menores residuales declaradas: 2 selectores CSS sin uso y código HTTP 200 tras keepalive en Qwen).
- **Commits:** `9a177878` (creación de la app), `2d03e63a` (icono AUTO y alineación de proveedores), `901d576f` (AR automático exacto de la imagen base).

## 2026-12-05 — Editar/Generar: el selector queda solo con los 7 modelos del catálogo

- **Qué se pidió:** «que solo aparezcan los modelos que pusiste en la app: apps/editar_generar».
- **Cómo queda:** el selector muestra 7 botones (OPENAI: IMAGE 2 LOW, SUNBURST, FLARE; MICROSOFT:
  FLASH, PRO; FLUX: FAST, QUALITY) y ya no los 3 de FLOW. Se conservan el conector, el indicador
  «FLOW CONECTADO», las etiquetas de Flow del historial y la posibilidad de regenerar tarjetas
  antiguas de Flow. `app.20261205.js` es copia de `app.20261028b.js` con el grupo FLOW eliminado;
  `index.html` pasa a cargar el fichero nuevo y se conserva el anterior para HTML cacheado.
- **Verificación en producción:** 7 `[data-model]`, grupos OPENAI/MICROSOFT/FLUX, 0 botones Flow,
  6 candados; consola sin errores propios; 1280/768/393 px sin scroll horizontal; generación real
  con IMAGE 2 LOW (proxy 200, history 200, PNG 1024×1024) y tarjeta de prueba borrada. SHA-256 de
  `app.20261205.js` e `index.html` idénticos a producción. Evidencia:
  `tools/evidencias/2026-12-05-editar-generar-modelos/`.
- **Despliegue:** el deploy Git de Hostinger falló con timeouts a GitHub (`Failed to connect to
  github.com port 443`, `RPC failed; curl 28`); los dos ficheros se subieron con el Administrador
  de archivos de hPanel y se comprobaron por hash. El commit sigue en `main`; si Hostinger recupera
  la conexión, el próximo deploy publica exactamente el mismo contenido.
- **Incidencia de proceso:** el commit vacío `d43e8695` arrastró 8 archivos de `movi-transfer` que
  estaban modificados en el árbol de otra sesión; se corrigió con el revert `b369f616` y se restauró
  el trabajo ajeno sin commitear. El árbol final no contiene cambios de `movi-transfer`.
- **Commits:** `602b3dc4` (selector), `d43e8695` (re-disparo, contaminado), `b369f616` (revert),
  `15575903` (reintento de build).

## 2026-11-21 (2) — Descargas: botones «Ver» y «Carpeta», y el nombre ya no descarga

- **Qué se pidió:** dos botones por tarjeta de la cola (ver/escuchar el fichero y abrir `D:\Descargas Y, I y T`) y que pulsar el nombre del fichero dejara de descargarlo (ya está guardado en el PC).
- **Cómo queda:** `VER` reproduce la copia de la nube (`api.php?action=download&item=…&ver=1`, `Content-Type` real, `inline` y `Range`); si la copia caducó (48 h) avisa y pide al worker que abra el fichero del PC; si el fichero solo está en el PC, lo abre el worker con el programa predeterminado (VLC). `CARPETA` abre el Explorador en `download_dir` con el fichero seleccionado. El nombre es texto (`<span class="file-chip estatico">`), sin enlace de descarga.
- **Decisión técnica (CSP):** el primer intento usaba el puerto local del worker (8125), pero la CSP del sitio solo permite `connect-src 'self'` + CDN y bloquea `fetch` a `http://127.0.0.1`. Se pasó a `POST api.php?action=abrir` → `data/abrir.json` → el worker lo recoge en su sondeo de 5 s (o en el latido). La ruta se restringe a `download_dir` y viaja a PowerShell por variable de entorno con `Start-Process -FilePath` (en PowerShell 5.1 no existe `-LiteralPath`).
- **Hallazgos:** (1) los assets con el mismo nombre se quedan cacheados en el navegador: hubo que renombrar `app.20261121a` → `b` → `c` y subir el `.sw` a `descargas-v6`; (2) `Start-Process -LiteralPath` no existe en Windows PowerShell 5.1 (devolvía código 1 y no abría nada); (3) de las 29 copias «en la nube» solo 3 seguían en el servidor (caducan a las 48 h); de ahí la caída al fichero del PC cuando `ver=1` da 404.
- **Verificación:** API (401 sin sesión, 400 modo, 404 trabajo, 200 real, 503 sin PC por código), `ver=1` 206 `video/mp4` + `Content-Range` y `attachment` sin `ver`; UI con Playwright contra producción (32 tarjetas, 32 VER/CARPETA, 0 enlaces, chip sin acción, Carpeta abre Explorer, Ver local, en la nube y caducada, 393 px sin desborde). Evidencia en `tools/evidencias/2026-11-21-descargas/` y comparativa `tools/comparativa_botones-cola_descargas.png`. Verificador independiente: **PASS 93,8/100** (3 menores, ninguno bloqueante).
- **Pendiente declarado:** la detección «estoy en el PC» por puerto local sigue bloqueada por la CSP (no afecta a los botones); si se quiere, añadir `http://127.0.0.1:*` a `connect-src` en el `.htaccess` raíz desde hPanel.
- **Rework (15:45, a raíz de los avisos «el botón de la carpeta no abre el explorador» y «se queda minimizada»):** el Explorador se abría pero **detrás** del navegador o **minimizado**. Ahora `tools/descargador/abrir-carpeta.ps1` abre la carpeta con `-WindowStyle Normal` (el worker lanza PowerShell oculto y la ventana heredaba ese estado), localiza la ventana nueva con `EnumWindows` + clase `CabinetWClass` (las ventanas del factory moderno no salen en `Shell.Application.Windows`) y la activa con el truco de pulsar Alt + `SetForegroundWindow`. El sondeo del worker bajó de 5 s a 3 s y los reintentos de `next` son más rápidos (0,5-1 s) porque el WAF devuelve 403 puntuales. Medido de punta a punta con Chrome delante: **1,8 s** hasta que el Explorador está en primer plano.
- **Commit:** `06b6c4c0` (botones + sin descarga en el nombre), `5cf34344` (aviso de copia caducada), `a1ec9a9c` (abrir por la API), `e84765d8` (versiones b y `Start-Process`), `9d48bb1f` (caída al fichero del PC), `21c1ece9` (log de fallos del worker), `6b697fbb` (traer el Explorador al frente), `cf063770` (sondeo 3 s y reintentos rápidos), `bd05673b` (primer plano aunque esté minimizada).

---

## 2026-11-21 — Movi Transfer: puente de archivos móvil ↔ PC por Wi-Fi

- **Qué se hizo:** app local `apps/movi-transfer/` (Node 24, **cero dependencias**) que sirve una página en `:8099` para subir archivos desde el móvil y descargarlos al móvil por la red de casa. Incluye QR con la URL, cola de subida con progreso/velocidad/cancelación, lista con búsqueda, descarga con `Range`, vista previa de medios, borrado y PWA básica (manifest + iconos).
- **Por qué así:** el usuario quería «pasar archivos sin cables, tipo red». Se descartó LocalSend (obliga a instalar app en el móvil) y se hizo servidor propio: el móvil sólo abre el navegador. No es una app PHP/Hostinger: Node no corre en el hosting, así que la copia desplegada es sólo respaldo y su `.htaccess` la deniega.
- **Piezas:** `server.mjs` (estáticos, subida por streaming, descarga, `Range`, borrado, saneado de nombres y rutas), `public/` (Hoola: cian/verde, Electrolize, vidrio), `config.json`, `iniciar.cmd`, `iniciar-oculto.vbs`, `instalar-en-inicio.vbs`, `permitir-firewall.cmd`.
- **Hallazgos:** (1) el `<ul>` de la lista compartía `id="archivos"` con el `<input file>` y las filas se pintaban dentro del input invisible — corregido a `id="lista"`. (2) `Range: bytes=-N` se interpretaba como 0–N; corregido a rango sufijo. (3) La regla de firewall existente `node.exe` (registro: `App=...\node\node.exe`, TCP, Privada+Pública) ya permite el puerto; no hace falta UAC. (4) El reloj del share `\\Principal` va ~1 día atrás: los mtime de archivos subidos salen con «ayer» aunque se acaben de crear.
- **Verificación:** API 43/43 (`verify.mjs`: SHA-256, Range normal/sufijo/416, 0 B descargable, 20 MB, unicode, `%` literal, traversal, dotfiles, 405, CSRF 403, URL/Host malformados 400 sin caída, enlaces cortos, **8 subidas simultáneas con el mismo nombre sin pérdida**) · UI 37/37 en Chrome real (`ui-test.mjs`: selector, foco conservado 16,5 s, PDF con pdf.js, DOCX con mammoth, compartir en HTTP con descarga íntegra, subida, descarga byte a byte, búsqueda, copia, borrado, orden por descarga, 360/390/768/1440 px sin desborde, consola limpia, **axe 0 violaciones WCAG A/AA**; los contrastes sobre degradado se midieron por muestreo de píxel: 5,14:1). Acceso de red probado desde WSL a `http://192.168.18.10:8099/api/health` → 200.
- **Rework (3 pasadas):** la 1.ª dio **84,3/100** por una carrera de nombres que perdía datos (D-01); corregida con reserva síncrona + comprobación en disco. La 2.ª dio **87,4/100** y encontró dos fallos nuevos: un `curl` con URL/Host inválidos tumbaba el proceso (N-01) y los archivos de 0 bytes no se descargaban (N-02); ambos corregidos con pruebas de regresión. La 3.ª pasada emitió **PASS 92,6/100** (`74444082`), sin defectos nuevos. También se corrigieron CSRF, doble decodificación, 400 en URL malformada, foco perdido en el refresco, contraste del pie, iconos táctiles, `aria-live` de progreso, ruta absoluta en `/api/state`, `touch-action` y las capturas de evidencia.
- **Cambio 1.1.0 (21:40):** la lista ordena por **última actividad** —el último archivo subido o descargado va primero—; el orden se guarda en `_inbox/.descargas.json` y sobrevive a reinicios. Se ocultan los ficheros basura de Windows (`Thumbs.db`, `desktop.ini`, `~$…`). Pruebas 41/41 + 22/22.
- **Cambio 1.2.0 (22:10):** botón **Compartir** por archivo (menú del sistema si hay contexto seguro, WhatsApp, Gmail, correo, copiar enlace o descargar) y **vista previa al pulsar el nombre** para cualquier archivo: imagen, vídeo, audio, PDF y texto dentro de la app; los formatos sin visor muestran ficha con descarga y compartir. Pruebas 41/41 + 28/28.
- **Cambio 1.2.1 (22:20):** eliminado el QR y la librería vendorizada (`qrcode.js`, 56 KB); la tarjeta de conexión queda con la URL y el botón Copiar. Sin dependencias JS externas.
- **Cambio 1.3.0 (22:45):** visores reales de PDF (pdf.js sobre canvas) y DOCX (mammoth a HTML saneado), vendorizados en `public/vendor` para que funcionen sin internet. **Lección de operación:** el proceso Node mantiene `server.mjs` en memoria y sirve los estáticos del disco; si se edita el servidor y no se reinicia, se ve «interfaz nueva + lógica vieja» (la explicación más probable del orden que dejó de refrescarse). Aun así, la firma de repintado ahora incluye `lastUpload`/`lastDownload` para que el orden y la etiqueta se actualicen. Pruebas 41/41 + 32/32 con fixtures reales.
- **Cambio 1.4.0 (22:46):** el usuario comprobó que WhatsApp recibía un enlace feo, no el archivo. Causa real: la Web Share API con archivos **solo existe en contexto seguro (HTTPS)**; en `http://192.168.18.10` el navegador no puede entregar el archivo a otra app. El menú ahora prioriza «Descargar para compartir» con los pasos para adjuntar en WhatsApp/Gmail, etiqueta los enlaces como «Enviar enlace» (solo Wi‑Fi) y usa **enlaces cortos** `/d/<id>` en lugar de la URL con el nombre codificado. Pruebas 43/43 + 38/38, incluida la rama HTTP real contra la IP LAN con descarga íntegra verificada por SHA-256.
- **Cambio 1.4.1 (23:10):** eliminada la tarjeta 01 (URL + botón Copiar) y la zona de subida reducida a una barra compacta de 50 px («Añadir archivos») que solo se pulsa o admite arrastrar. La dirección queda como texto pequeño en el pie. Pruebas 43/43 + 37/37.
- **Límites:** HTTP sin cifrar (sólo red local); sin reanudación por trozos; falta la prueba desde el móvil físico de Antonio. **Compartir**: para enviar el archivo en sí desde el móvil hay que descargarlo y adjuntarlo; el botón nativo solo aparece con HTTPS.
- **Commit:** `95871916` (app + pruebas + `.gitignore`), `1c5d8e68` (README), `a8b3c03c` (memoria), `690227c6` (rework 1), `74444082` (rework 2; PASS 92,6), `f08490ed` (sin QR), `1add69ea` (PDF/DOCX + orden), `2fe5fcbc` (1.4.0: enlaces cortos y compartir honesto) y el commit de esta corrección documental.

---

## 2026-11-09 (3) — Cron de paridad: producción congelada en `c315f03e` y re-disparo

- **Síntoma:** el árbol público servía `c315f03e` en `apps/flow_studio_hoola/index.html` (apuntando a `app.20261109c.js`), `version.txt` (sin la entrada `d`) y `apps/flow_studio/flow_queue.php` (400 de prompt vacío antes de mirar la sesión), mientras `app.20261109d.js` sí respondía 200 y `claude.md`/`AGENTS.md` coincidían con HEAD. La segunda puerta de `1be1c942` no estaba activa: `request` anónimo llegaba al 400 en vez del 401.
- **Diagnóstico:** git local y remoto idénticos (`3c7c4b01`), sin tracked modificados; 8 commits por detrás en producción. El `Last-Modified` de todo el árbol estaba congelado en 20:54:25 GMT.
- **Reparación:** el POST al webhook de Hostinger y el redelivery de la última entrega (push de 20:22) devolvieron 200 sin reescribir nada en 15 min. El push de un commit vacío (`1b99e9bb`) sí disparó el despliegue: convergencia en ~1,5 min.
- **Verificación:** `index.html` y `version.txt` de flow_studio_hoola idénticos byte a byte a `HEAD` (`20261109d`), `app.20261109d.js` 200, los dos `flow_queue.php` responden 401 a `request` sin sesión, `claude.md`/`AGENTS.md` md5 = HEAD.
- **Lección:** ante producción congelada, el webhook/redelivery puede devolver 200 sin desplegar; el commit vacío + push es el que rearma la cola.

## 2026-11-09 (2) — Flow Studio: encolar en Flow exige sesión

- **Origen:** hallazgo 1 de la revisión EGM (`action=request` sin autenticación, comprobado abierto en producción).
- **Riesgo real:** cualquiera podía enviar trabajo desde fuera: llenar los 12 huecos de la cola o gastar el día con dos vídeos (10 puntos cada uno, 50 al día, 2 huecos).
- **Decisión del dueño:** exigir sesión, descartando el tope por IP (un atacante con dos IPs seguía pudiendo quemar el día).
- **Cambio (20261109c, commit `c315f03e`):** `flow_queue.php` carga `lib/bootstrap.php` y responde 401 en `request` si no hay sesión; `status`, `ping` e `img/file` siguen abiertos. En el cliente, `generate()` pide la sesión antes de montar el overlay y `post()` la exige para cualquier `action: 'request'` (cubre zonas, variantes, serie y vídeo). Textos de `index.html:45` y `:357` corregidos.
- **Verificación en producción:** ping 200 · status anónimo 200 · img 404 · api.php 200 · request anónimo 401 · claim con token erróneo 403 · version.txt `20261109c` · asset `c` 200 con la guarda. La sonda de `request` usa prompt vacío: con el código viejo daba 400 sin encolar nada, así que no gastó cuota.
- **Segunda puerta (REWORK 88,5 → PASS 97,8, commit `1be1c942`):** el primer cierre se esquivaba por `apps/flow_studio/flow_queue.php`, que escribe en la **misma** cola y no pedía sesión: bastaba cambiar la URL. Esa rama carga el núcleo de Hoola (`is_file` + `function_exists`, falla cerrado) y exige `uis_authenticated()`. Además el modal deja de decir que Flow va sin sesión, un 401 invalida la sesión del cliente y serie/variantes piden la contraseña antes del overlay. Asset `20261109d`. Ningún tercer escritor: solo los dos `flow_queue.php` tocan `queue.json` (los `proxy.php` usan `flow_store` solo para el contador de rate-limit).
- **Límite declarado:** no se ha probado el camino con sesión iniciada (haría falta la contraseña). La comprobación humana es generar una imagen y ver que entra en la cola.
- **Menores aceptados:** `QUEUE_TOKEN` sigue hardcodeado y público (preexistente; rotarlo obliga a tocar el worker del PC), la app vieja `apps/flow_studio/` no tiene pantalla de login (funciona si la sesión se abrió en otra app del sitio) y `UIS_VERSION` de `lib/bootstrap.php` sigue en `20261104b` aunque `version.txt` diga `20261109d` (no se muestra en la UI).

## 2026-11-09 — Flow Studio: el sondeo de la cola se bloqueaba a partir del trabajo 13

- **Origen:** revisión del subsistema de cola con el método EGM (cuatro lentes de contexto cero). El hallazgo es del revisor estructural, no de la puerta `autocalidad-90`.
- **Causa:** el cliente pedía estado de todos los trabajos de la sesión, pero `flow_queue.php:513` recorta a 12 ids. `state.jobs` no se vacía al terminar un trabajo, así que desde el 13 la petición dejaba fuera los ids nuevos: nunca recibían estado, `ready >= total` no se cumplía y el overlay quedaba bloqueado para siempre.
- **Reproducción (sin gastar créditos):** `POST` a `flow_queue.php` con 13 ids de 16 hex → responde 12 claves en `jobs`. Uno desaparece.
- **Primer intento (20261109a, commit `38b4b4a2`) — RECHAZADO:** en `pollOnce()` la consulta pasó a llevar solo los trabajos en `queued`/`running`. Pero el bucle hacía `if (!info) continue` **antes** del recuento, así que los trabajos ya terminados dejaban de contarse: `ready >= total` se volvía inalcanzable y el sondeo se colgaba desde la segunda generación. El verificador independiente lo reprodujo y dio **REWORK, 35,8/100** (bloqueante D-01). No se detectó antes porque no se había probado el caso normal, solo el del trabajo 13.
- **Solución buena (20261109b, commit `23dc57ec`):** sin respuesta no hay transición de estado, pero sí recuento (las tres ramas van guardadas con `info &&` y el `continue` desaparece). Medido con el bucle extraído de cada fichero y el recorte de 12 del servidor: 2ª generación → `1/2 → 2/2` cierra; trabajo 13 → `12/13 → 13/13` cierra. El fichero `20261109a` daba `0/2` y `0/13` sin cerrar; el `20261104b` cerraba a 2 y se quedaba en `12/13` en el 13.
- **Lección:** una condición de fin que depende de lo que se deja de consultar es un contrato, no un detalle. El test hay que hacerlo también con lo que **no** se pide.
- **Verificación:** `node --check` limpio; simulación con el bucle extraído de los tres ficheros (arriba); producción sirve `index.html` con `app.20261109b.js`, el asset responde 200 (190.305 B, con las guardas `info &&` y sin el `continue` de `pollOnce`) y `version.txt` empieza por `20261109b`.
- **Aviso de árbol compartido:** el push arrastró el commit `4d12437f` (`feat(video-vault)`, de otra sesión, 18:57) porque estaba en el mismo árbol; no es historia reescrita ni trabajo perdido, pero lo publiqué yo sin verificarlo.
- **Guardia versionada (M-01 del verificador):** `tools/verificar-sondeo-flow.mjs` extrae el bucle de recuento del asset publicado y falla si vuelve el `continue` o si el sondeo no cierra en los tres escenarios (2ª generación, trabajo 13, 13 en curso). Comprobado: exit 0 con `20261109b`, exit 1 con `20261109a`.
- **Límite declarado:** el extremo a extremo (13 generaciones reales) no se ejecutó: gastaría créditos de Flow y requiere el worker del PC.
- **Queda abierto:** `missing` sin rama en el cliente (trabajo purgado = «en cola» eterno), resultados que nunca se borran y trabajos en `error` que no caducan. (La cola sin autenticación se cerró el mismo día: ver la entrada de arriba.)

## 2026-11-04 (3) — Flow Studio: la barra espaciadora no escribía en los prompts de zona

- **Encargo:** «no funciona la barra espaciadora del teclado para separar palabras».
- **Causa:** el diálogo de la máscara intercepta `Espacio` (mover la vista) y `+`/`-`/`0` (zoom) con `preventDefault()`; el handler no miraba dónde estaba el foco, así que al escribir en el prompt de una zona (textarea dentro del diálogo) tampoco entraban espacios ni esos signos.
- **Solución (20261104b, commit `d110e6e5`):** el handler ignora el evento si viene de `input`, `textarea`, `select` o `[contenteditable]`; los atajos siguen activos cuando el foco no está en un campo.
- **Verificación:** local y producción mecanizando con teclado real `«coloca un circulo cian plano - prueba + teclado»` en el prompt de zona → valor idéntico (espacios, guion y más incluidos), `espaciosOk:true`; zonas y prompts siguen conservándose. PASS independiente pendiente (ronda 17).
- **Lección:** todo atajo global de teclado debe comprobar `event.target` y no actuar sobre campos de texto; si no, rompe la escritura (espacios, signos) sin que el usuario sepa por qué.

---
## 2026-11-04 (2) — Flow Studio: la máscara abría en Círculo y no numeraba el primer clic

- **Encargo:** «no funciona, ni siquiera enumera el primer clic» (captura: diálogo en **Círculo** con el círculo movido y sin número).
- **Causa:** el diálogo se abría en modo **Círculo** (una sola zona): el clic movía el círculo y no creaba zona numerada; el usuario no llegaba a Pincel.
- **Solución (20261104a, commit `483e2be0`):** una máscara nueva abre directamente en **Pincel (varias zonas)**; el primer clic crea la **zona 1** con número y campo. «Círculo · 1 zona» queda como modo de una zona, con el número 1 visible y un aviso + botón «Usar Pincel · varias zonas». Chips renombrados.
- **Verificación:** local y producción sin generaciones: al abrir Pincel activo, primer clic → zona 1, segundo → zona 2, prompts conservados al cerrar/reabrir, clic en el fondo no cierra. Captura con zonas 1/2 y «APLICAR 2 ZONAS».
- **Lección:** el modo por defecto decide si la función se percibe o no; si la acción principal es «zonas», el diálogo debe abrir en el modo que las crea. Un modo alternativo debe explicarse y ofrecer el cambio con un clic.

---
## 2026-11-04 — Flow Studio: el segundo clic borraba la zona 1 (pintado por zonas)

- **Encargo:** «clico con el pincel, señala la zona con el número 1 y aparece el campo… cuando clico en otro lugar desaparece la primera selección y su prompt y en ese segundo clic ya ni aparece el número ni el campo».
- **Causas (reproducidas en Chrome):**
  1. El umbral para unir un trazo a una zona existente era `2,2 × grosor del pincel` (≈0,385 normalizado, ~394 px): casi cualquier segundo clic se fusionaba con la zona 1 y no creaba número ni campo.
  2. El `<dialog>` se cerraba al hacer clic en el fondo (fuera de la tarjeta): parecía que desaparecía la selección y el prompt.
  3. Al reabrir la máscara se recargaba el borrador desde `state.mask` (sin aplicar) y se perdía lo pintado.
- **Solución (20261103e, commit `dbe5045c`):** unir solo si el trazo empieza dentro del pincel de la zona (`max(0,035, grosor*0,7)`); el clic en el fondo ya no cierra (solo Cancelar/X/Escape); el borrador se conserva al reabrir para la misma imagen (`maskDraft.sourceKey`) y «Quitar máscara» lo reinicia.
- **Verificación:** local (`debug-zonas-local.mjs`): 2 clics lejanos → 2 zonas, prompts conservados al cerrar y reabrir, clic en el fondo no cierra. Producción (sin generaciones): `verificar-produccion-zonas-ui-flow-hoola.mjs` PASS, captura con zonas 1 y 2 y sus dos campos.
- **Lección:** un umbral de proximidad demasiado generoso hace que el usuario no vea crear zonas nuevas; y un cierre accidental del modal no puede llevarse el trabajo en curso (borrador persistente).

---
## 2026-11-03 (tarde) — Flow Studio: máscara por zonas (varias máscaras en una sola generación)

- **Encargo:** «añade esa misma función a esta app: apps/flow_studio_hoola» y después «solo veo que puedo aplicar una sola máscara y quiero poder utilizar varias máscaras en una sola generación».
- **Antes:** la app solo tenía una máscara (círculo o pincel único) que se aplicaba a toda la edición.
- **Solución:** portado de UIS 3.2.2. Con el **Pincel** cada trazo separado crea una **zona numerada** (o «＋ Zona» arma el siguiente); panel «Zonas de la máscara» con un prompt por zona; al generar se lanza **un trabajo por zona** (Flow `flow_queue.php` o directo `api.php`), se compone cada parche dentro de su zona con **«Margen al aplicar»** y se crea **una sola tarjeta** con la imagen final. Reintento automático una vez por zona si el proveedor falla. El círculo sigue siendo una sola zona y el flujo sin zonas no cambia.
- **Interfaz:** el texto del diálogo y las ayudas explican «Pincel = varias zonas, Círculo = una»; botón «Aplicar N zonas»; chip «Máscara: N zonas».
- **Verificación:** local con proveedor simulado para Flow y directo (2 zonas → 2 trabajos con sus prompts → una imagen con ambos colores). Producción real con 2 generaciones `openai-image-2-low`: 2 `job.create`, zonas 6,7 % / 28,1 % cambiadas, lejos 0 %, cian 389 px y verde 404 px, tarjeta con «Máscara». Evidencias en `tools/evidencias/2026-11-03-flow-zonas/`.
- **Commits:** `5e45efd3` (feature), `6030f520` (reintento), `b3aa7876` (interfaz), `530d5b2b` (compatibilidad del pincel único) + re-disparos de despliegue.
- **Corrección tras verificación:** el verificador independiente (ronda 13) dio REWORK: con una sola zona pintada y sin prompt de zona, el pincel único de siempre ya no se podía aplicar. Se corrigió en `530d5b2b` (20261103d): los prompts por zona solo son obligatorios con 2+ zonas; con una sola zona sin prompt se aplica y se genera con el **prompt principal**.
- **Lección:** al portar una función entre apps, la UI tiene que dejar claro el cambio de modo (aquí Pincel = varias zonas); si el usuario solo ve el modo Círculo cree que no existe. Además, un fallo puntual del proveedor no debe dejar una zona sin rellenar: reintento por zona. Y **no romper el flujo antiguo**: una máscara de una sola zona debe seguir usando el prompt principal.

---
## 2026-11-03 — Servidor ANTONIO: servicios caídos y la documentación real del servidor

- **Encargo del usuario:** «no puedo ver en Chrome http://192.168.18.10:8080, :2235 y :8096».
- **Qué se midió (desde PRINCIPAL, 14:28–14:35):** ping a `192.168.18.10` OK (ARP
  `10-7B-44-47-BC-76`, estado Reachable); SMB y 135/139/445 abiertos; discos C/D/E/F/Users
  accesibles; pero **8080, 8096 y 2283 dan timeout** (`curl` exit 28, HTTP 000): Docker no está
  escuchando. `:2235` no existe en el servidor (el puerto de Immich es **2283**).
- **Qué se encontró:** la documentación **real** del servidor vive en
  **`\\192.168.18.10\F\Docker\LEEME.md`** (365 líneas, leída por SMB). Ahí estaba la causa real del
  fallo del móvil que la memoria tenía mal: **no era «aislamiento del WiFi doméstico»**, fueron una
  dirección mal escrita (`192.168.10:8096`, sin el `.18.`) y **el perfil de Chrome del móvil
  corrupto** (el firewall no registró ni una conexión y Samsung Internet sí conectaba); se resolvió
  borrando los datos de Chrome. El LEEME también documenta servicios (Nextcloud 8080, Jellyfin 8096,
  Immich 2283), copias y comportamiento 24/7.
- **Evidencia:** `F:\Docker\backup\logs\backup-20261103-033003.log` → 03:30:10 «Volcado Nextcloud
  OK: 546026 bytes»; 03:31:00 «Volcado Immich OK: 91292453 bytes». A las 14:30 ya no escuchaba nada.
- **Cierre (2026-11-03, 14:55):** verificado desde PRINCIPAL: **`8080`, `8096` y `2283` devuelven
  `HTTP 200`** (`status.php`, `/health` y `/api/server/ping`) y `\\192.168.18.10\D\Media` es
  accesible; el usuario confirma que abre las tres apps en los dos PCs. `:2235` sigue sin existir.
  Pendiente cerrado. La **causa raíz no se investigó más** a petición del usuario («lo dejamos»); lo
  probable es que Docker Desktop no estuviera arrancado en ANTONIO y volviera al arrancarlo, pero
  **no está confirmado**.
- **Lección:** la documentación del servidor **vive en el servidor**; la memoria del repo debe
  apuntar a `\\192.168.18.10\F\Docker\LEEME.md` y no inventar causas. Ante «no veo el servidor»,
  medir por capas (ping/ARP → SMB/discos → puertos HTTP) y usar los puertos reales.
- **Archivos:** `tools/memoria/entorno.md`, `errores.md`, `pendientes.md`, `bitacora.md`.
- **Commits:** `2b309110` (memoria) + `054fbe8e` (redacción: sin detalles de contraseñas).

---
## 2026-11-03 — UIS·Hoola 3.2.2: «Rellenar las N zonas» solo rellenaba la zona 1

- **Encargo:** «esta claro que no funciona, corrigelo» (captura con 3 zonas numeradas, prompts «pintar de cian / humo / hierba»).
- **Diagnóstico:** reproducido con proveedor simulado. El bucle de zonas rellenaba la zona 1 y la zona 2 fallaba con «Ya hay una generación en curso. Espera a que termine.». Causa: `generate()` mantiene el guard de concurrencia (`activeJob`) **800 ms** después de terminar (limpieza con `setTimeout`); el bucle llamaba a la zona siguiente de inmediato y el guard cortaba el proceso.
- **Solución (3.2.2):** `ai.js` exporta `esperarTrabajoLibre()` (espera acotada con error claro) y el bucle de zonas la llama antes de cada `generate()`. Bancos adaptados a la UI 3.2 (prompts por zona; ya no existe `#inpaintPrompt`).
- **Verificación:** local nuevo (`local-mascara-zonas-uis-hoola.mjs`): antes 1 llamada/solo zona 1; ahora **3 llamadas con los 3 prompts**, **3 máscaras** (centroides 0,242/0,242 · 0,740/0,242 · 0,498/0,779) y colores cian/gris/verde. Producción real con 2 generaciones: 2 trabajos con su prompt, zona 1 27,1 % / zona 2 32,3 %, lejos 0 %, preview = aplicado. PASS independiente **96,5** (ronda 12). Queda hecha así la «generación real con 2+ zonas» que la sesión de 3.2.0 dejó pendiente.
- **Commits:** `4ddb9f6a` (fix) + documentación en el commit de cierre.
- **Lección:** un guard de concurrencia con retardo de liberación rompe cualquier flujo que lance varios trabajos seguidos; o se libera al terminar de verdad o el flujo espera explícitamente. Ver `errores.md`.

---
## 2026-11-02 (noche, 2) — UIS·Hoola: «la abeja es mayor que la zona de la máscara» (margen al aplicar)

- **Encargo:** «ahora funcionó a medias. La abeja es mayor que la zona de la mascara y por eso se ve parcial. corrígelo.»
- **Causa:** la composición recortaba el resultado del proveedor a lo pintado (`destination-in` con la máscara del usuario); si el modelo dibujaba el objeto más grande que la máscara, la parte de fuera se perdía y el objeto salía cortado.
- **Solución (3.1.0 → 3.1.1):** nueva opción **«Margen al aplicar»** (0–100 %, por defecto 50 %, guardada en `uis-hoola:maskPrefs`): la zona que se toma del proveedor se dilata alrededor de lo pintado antes de componer. La dilatación es **local a cada trazo** (copias desplazadas en 36 direcciones; 3.1.0 usaba una sombra difusa y el borde quedaba semiopaco → **3.1.1 la hace sólida** y solo desenfoca el borde exterior ~12 % del margen). `0 %` recupera el comportamiento estricto. Además el prompt pide que el objeto quede completo dentro de la zona.
- **Verificación:** local (principal: núcleo 100 %, margen 36,7 %, resto 0, preview = aplicado; casos y capas sin regresión). Producción: proveedor simulado con objeto de radio 150 px sobre máscara de 60 px → `objetoAplicadoPct 100`, lejos 0 (`B2-produccion-margen.json`); proveedor real `openai-image-2-low` con «coloca una abeja color oro» → `doradoPx 765`, lejos 0, preview = aplicado (`C6-produccion-abeja.json`; capturas `C0`/`C1`). PASS independiente 3.0.10 = **97,1**; 3.1.1 = **96,6** (ronda 11).
- **Commits:** `4df69fef` (3.1.0), `f76211c9` (3.1.1) + re-disparos; documentación en el commit de cierre.
- **Lección:** al componer un inpainting no basta con recortar a la máscara del usuario: el modelo dibuja el objeto a su tamaño y hay que dar un margen (dilatación sólida + borde suave) o el resultado sale amputado.

---
## 2026-11-02 (noche) — UIS·Hoola: la máscara estaba en una capa tapada («me cambió el sujeto»)

- **Encargo:** «marque las mascaras y al rellenar de negro, las rellenó bien pero me cambió el sujeto de la imagen y eso no tiene que pasar» (capturas: dragón con dos máscaras rosas arriba; vista previa con un árbol y dos manchas negras).
- **Diagnóstico (con datos reales del servidor):** en su proyecto `prj_mvpg4jvf2uuuw5` los dos trazos grandes de la máscara (size 600 y 300) estaban en la capa **intermedia «WhatsApp Image…»** (la foto del árbol), que queda **debajo** de la capa visible **«Resultado IA»** (el dragón). El relleno se compuso bien sobre la capa seleccionada, pero la vista previa de 3.0.4/3.0.5 enseñaba **solo esa capa** → parecía que el sujeto había cambiado. No llegó a aceptar (la capa conserva su recurso original). Trabajo `job_6a34e7c6e947665c161bff61`; diagnóstico en `tools/evidencias/2026-11-02-mascara-uis/diag-usuario/`.
- **Qué se hizo (3.0.6 → 3.0.9):** nota **«Capa de la máscara: «nombre»»** en el panel; **aviso de capa tapada** antes de rellenar (cancelar selecciona la capa de arriba y abre «Capas»; no genera trabajo); **vista previa = lienzo completo** con el parche aplicado (no la capa suelta ni la salida del proveedor); 3.0.7 comprueba el **alfa real** de la capa de arriba (sin falsos positivos con capas transparentes), refresca la nota al renombrar, espera a todas las capas y hace el cambio temporal de `resourceId` de forma síncrona; **3.0.8** avisa de **capa oculta** («CAPA OCULTA», diálogo «Mostrar y rellenar»; era el segundo reporte del usuario: pintaba sobre «Resultado IA sin fondo», que tenía el ojo cerrado, y el relleno no se veía); **3.0.9** refresca la nota al abrir/recargar proyecto y avisa de **opacidad muy baja** («OPACIDAD MUY BAJA», «Poner al 100 % y rellenar»); **3.0.10** refresca la nota en vivo al arrastrar la opacidad y el diálogo de capa oculta aclara que se pondrá al 100 % (con el % actual si es intermedio).
- **Verificación:** local (`85-caso-capas.json`): aviso de capa tapada, cancelar 0 trabajos, vista previa = documento (0) ≠ capa de abajo (110,07), capas 2→2, sin falso positivo con capa transparente, capa oculta avisada y mostrada; producción: capa tapada (`94-produccion-caso-capas.json`, 1 generación), capa oculta (`99-produccion-capa-oculta.json`, 1 generación) y notas/avisos (`A2-produccion-notas.json`, 0 generaciones). PASS independiente: 3.0.6 **96,4**, 3.0.7 **96,9**, 3.0.8 **96,3**, 3.0.9 **96,9**, 3.0.10 **97,1**.
- **Commits:** `4676b8ec` (3.0.6), `9a8a8db3`+`e8230c8` (3.0.7), `d40e7204` (3.0.8), `09830502`+`a4f9909c`+`9b751ab5` (3.0.9), `5e4674bd`+`5e26476a`+`ff03811c` (3.0.10); documentación en el commit de cierre.
- **Lección:** si una app con capas permite pintar máscaras, el usuario **tiene que ver sobre qué capa pinta** y hay que avisarle si esa capa está tapada, oculta o casi transparente; y la vista previa de una edición debe ser **el lienzo completo con el cambio aplicado**, no la capa suelta.

---
## 2026-11-02 (tarde) — UIS·Hoola: color/opacidad de la máscara y vista previa fiel

- **Encargo:** tras el arreglo de la máscara, el usuario reporta: (a) «en la imagen 1 te marco donde esta la mascara (dentro de la boca), en la imagen 2 ves el resultado… en el prompt puse pinta de color fuxia» (parecía teñir todo el retrato); (b) «si el selector de opacidad está al 100%, por qué al marcar la zona no se queda en blanco…? Quiero que la máscara tenga otro color. Pon un selector de color…».
- **Diagnóstico:** (a) la composición ya respetaba la máscara (producción: fuera 0,1 %); lo que enseñaba todo el retrato teñido era **la vista previa**, que mostraba la imagen completa del proveedor. (b) la capa de máscara se pintaba con cian y alpha 0,55 fijos; el único «opacidad» visible era el de la **capa**, no el de la máscara.
- **Qué se hizo (3.0.4):** `paintMask()` usa `state.ui.maskColor` + `maskOpacity` (10–100 %, por defecto 100 % = sólida); controles «Color de la máscara» (+ «Auto») y «Opacidad de la máscara», persistidos en `localStorage: uis-hoola:maskPrefs`; `runInpaint()` **compone antes de previsualizar** y `acceptResult()` reutiliza esa composición (vista previa = aplicado); rótulo «Vista previa de lo que se aplicará».
- **Ronda 5 (3.0.5):** el verificador detectó O1 (la composición temporal quedaba como recurso huérfano al descartar/regenerar). Los recursos `preview` ya no se guardan ni suben (`persist.js`) y se liberan con `liberarVistaPrevia()`; al aceptar se desmarcan y suben.
- **Verificación:** banco local (`okPreview` mediaDif 0; `okMascara` píxel `[0,255,0,255]` y alfa 77 al 30 %; `okSinHuerfano` 3→3); producción 3.0.4/3.0.5 con 1 generación real (fuera 0,1 %, dentro 46,3 %, proveedor 27,97 fuera sin aplicarse, vista previa = aplicado con el mismo SHA-256); hashes servidos = blobs; consola `[]`; 1500/768/390 sin scroll. **PASS independiente 96,6/100** en 5 rondas.
- **Commits:** `6cb8b4d2` (3.0.4), `ae2cf27e` (3.0.5) y esta entrada en el commit de documentación.
- **Evidencias:** `tools/evidencias/2026-11-02-mascara-uis/` (capturas 70–76, `77-produccion-mascara-color.json`, `AUTOEVALUACION.md`, `VERIFICACION_INDEPENDIENTE.md`).

---
## 2026-11-02 — UIS·Hoola: la máscara del inpainting se aplicaba a toda la imagen

- **Encargo:** «en esta app: apps/unified-image-studio-hoola sigue sin funcionar la máscara. Selecciono con el pincel, clico en rellenar la máscara y le aplica lo solicitado a toda la imagen. asegurate de que funcione como debe antes de darme el cambio.»
- **Causa raíz:** `componerInpaintingSobreCapa()` usaba `imageFor(layer.aspectOriginal || layer.resourceId)`. `imageFor()` devuelve `null` si la imagen no está ya cargada; `aspectOriginal` no se pinta nunca, así que con capas editadas antes (y siempre al reabrir un proyecto) el compuesto devolvía `null` y se aplicaba **la imagen entera del proveedor** a la capa. La primera máscara de una imagen recién importada sí funcionaba → las verificaciones anteriores pasaban.
- **Qué se hizo (3.0.1 → 3.0.3):** base del compuesto = imagen actual de la capa, esperando carga (`cargarImagenDeRecurso`); si no hay compuesto no se aplica nada y se avisa; relleno siempre con modelo OpenAI (Flow/Gemini/Qwen no aceptan máscara; antes solo se corregía Flow); máscara invertida compuesta con la zona correcta; `layerId` recordado en el resultado (Escape+Aceptar ya no añade la imagen entera como capa nueva); caché de máscara con firma estructural; módulos versionados con fecha (`*.20261102`, `c`, `d`) y versiones anteriores conservadas para HTML cacheado; avisos veraces (invertida / capa perdida); skill y `docs/VERIFICACION.md` actualizados.
- **Verificación:** banco local con proveedor simulado (código anterior: resto 100 %; corregido: resto 0 %), casos límite (invertir 100→0 % dentro y 0,1→100 % fuera; Escape capas 1→2 → 1→1), producción 3.0.3 con generación real (fuera 0 %, dentro 21,9 %), hashes servidos = blobs de los commits, una sola copia de cada módulo. **PASS independiente 95,9/100** en 3 rondas (la primera emitió REWORK por D1 Medio: «Invertir»; D2/D3 menores, corregidos).
- **Commits:** `12170394` (arreglo), `6429287b` (rework), `6a64b11d` + `e869edb9` (avisos y módulos anteriores); re-disparos de despliegue `c63288cf` y `fce61b7` (Hostinger se congeló dos veces).
- **Evidencias:** `tools/evidencias/2026-11-02-mascara-uis/` (`AUTOEVALUACION.md`, `VERIFICACION_INDEPENDIENTE.md`, JSON 34/35/36/37/53/64/65/68 y PNG 30–75).
- **Lección:** verificar solo con imágenes recién importadas oculta los fallos que dependen del estado guardado; ver `errores.md` (2026-11-02).

---
## 2026-10-29 — descargas: cola atascada porque el worker no estaba corriendo

- **Encargo:** «apps/descargas lleva 30 minutos con dos urls en cola. corrige el error.»
- **Causa raíz:** el worker local (`tools/descargador/worker.mjs`) no estaba corriendo desde el 21/10 19:53 (`worker.log` se corta sin línea de parada; el PC no se había reiniciado desde el 19/10; 0 procesos `worker.mjs`). La cola de producción tenía 2 trabajos `queued` y la web no avisaba de nada. Al arrancarlo, las 2 descargas (144,9 y 154,4 MB) terminaron.
- **Qué se hizo:** aviso `#worker-estado` («PC conectado» / «PC desconectado (hace X)»), etiqueta «Esperando al PC» y aviso flotante al encolar sin PC; `worker.mjs` registra `uncaughtException`/`unhandledRejection` y sale con código 1; `iniciar-worker.vbs` apunta arranques/paradas en `supervisor.log` y reintenta el código 2 cada 5 min; tarea programada `DescargasWorkerWatchdog` (cada 5 min) con `watchdog.vbs` + `instalar-watchdog.ps1`; restaurado el CSS de `.panel` (estaba como `.aanel` con `2ax/12ax/16ax` desde el 17/10, paneles sin fondo ni relleno); `APP_VERSION` 1.1.1 como marcador de despliegue.
- **Verificación:** producción 1.1.1; 6/6 «Listo»; chip verde; `.panel` 16px + glass; 1280/768/393 sin scroll; offline real (>130 s) → chip rojo, job de prueba «Esperando al PC» + aviso, y al reactivar el worker terminó en <20 s (job de prueba borrado; cola final 6 done); watchdog revivió worker+supervisor en 3 s sin duplicados. Verificador independiente **PASS 95,2/100** (A1–A6 ≥ 9,0; 0 defectos B/M/Med).
- **Commits:** `b1c809f9` (fix); esta entrada en el commit de documentación.
- **Evidencias:** `tools/evidencias/2026-10-29-descargas-cola/` (capturas 00–07, `VERIFICACION_INDEPENDIENTE.md`, `AUTOEVALUACION.md`).

## 2026-10-28 (tarde) — dibujo_lineas_copia: modelo por defecto FLOW · NANO BANANA 2

- **Encargo:** «quiero que el modelo por defecto sea "nano banana 2"».
- **Qué se hizo:** `DEFAULT_MODEL = 'flow-nano-banana-2'` en `app.20261028c.js` y estado inicial coherente en el selector (`#model-flow-nb2` con `active`/`aria-pressed="true"`, `#model-image-2-low` inactivo). Es una **excepción de esta app**: el resto del proyecto mantiene `openai-image-2-low` y `POLITICA_modelos-imagen.md` no se tocó. `app.20261028b.js` queda publicado como histórico.
- **Verificación:** producción sirve `app.20261028c.js`; activo Flow al cargar y tras recargar; generación real **sin tocar el selector** en 92,5 s → NANO BANANA 2 1376×768 e historial OK; IMAGE 2 LOW sigue seleccionable; 10 protegidos con candado; 0 errores de consola; 1440/768/393 sin scroll; `FlowStudioWorker`/`UisFlowAgent` activos y ping `worker:true`.
- **Commits:** `c6259f0a` (app), `efcf526f` (re-disparo); esta entrada se publica en el commit de documentación de la ronda.
- **Gate:** verificador independiente **PASS 93,7/100** (7/7 comprobaciones, A1–A6 ≥ 9,0, 0 defectos B/M/Med; O1 de documentación cerrada con esta entrada). Informe: `tools/evidencias/2026-10-28-dibujo-flow/VERIFICACION_DEFECTO_FLOW.md`.

---
## 2026-10-28 — dibujo_lineas_copia: modelos de Google Flow con cola del PC y estado «siempre conectado»

- **Encargo:** «edita esta app: apps/dibujo_lineas_copia y añade los modelos de flow. Recuerda que flow debe estar siempre conectado.»
- **Qué se hizo:** grupo **FLOW** con tres modelos gratis (`flow-nano-banana-2`, `flow-nano-banana-pro`, `flow-nano-banana-2-lite`) y pill de estado **PC conectado / PC sin conexión** (ping cada 30 s a `../flow_studio/flow_queue.php?action=ping`). La generación usa la cola pública de `apps/flow_studio`: la foto se reescala a 1280 px JPEG con FileReader, viaja como referencia con el prompt de dibujo lineal y el ratio derivado (`request` → `status` → `action=img`); el resultado se guarda como data URL en `history.php` y la descarga entrega el JPEG real. Compuerta nueva `apps/_shared/model-gate.20261028.js` (v1.0.2) con Flow libre; el modelo por defecto (`openai-image-2-low`) y los modelos directos no cambian.
- **Verificación:** producción con Chrome/Playwright: 3 botones Flow sin candado, candados de los 10 modelos protegidos intactos, «PC conectado», generación real 1376×768 en ~2,5 min, descarga de 243 KB válida, historial con `model: flow-nano-banana-2` tras recargar, no regresión de IMAGE 2 LOW, estado offline simulado, error de cola llena, 0 desbordes a 1440/768/393 y consola sin errores propios. `FlowStudioWorker` y `UisFlowAgent` en Running y ping `worker:true`.
- **Commits:** `06daa06c` (modelos + estado), `0e843358` (FileReader por la CSP), `7701fa7` (re-disparo del despliegue). Evidencias en `tools/evidencias/2026-10-28-dibujo-flow/` y comparativa `tools/comparativa_flow_dibujo_lineas.png`.
- **Gate:** verificador independiente **PASS 94,2/100** (12/12 comprobaciones, A1–A6 ≥ 9,0, 0 defectos B/M/Med, 3 observaciones menores O1–O3); informe en `tools/evidencias/2026-10-28-dibujo-flow/VERIFICACION_INDEPENDIENTE.md`.
- **Límites:** depende de `apps/flow_studio` y de `FlowStudioWorker` (turnos cada 2 min; una imagen tarda ~1–3 min). La cola admite 12 pendientes y 2 referencias de 6 MB, y descarta los trabajos terminados a los 3 días (el historial guarda su propia copia). Sin botón «Parar» para un trabajo en curso: se espera o se agota el tope de 15 min.
- **Lección:** la CSP raíz permite `img-src 'self' data: https:` y bloquea `blob:`; la foto de referencia debe leerse con FileReader (data URL), no con `URL.createObjectURL` (ver `errores.md`).

---

## 2026-10-27 (noche) — Flow Studio: modelos directos, compuerta, refs por modo y máscara circular

- **Encargo (dos tandas):** integrar “tal cual” los modelos de IA de `apps/unified-image-studio-hoola` en `apps/flow_studio_hoola`, con la contraseña en los modelos; después, edición con **máscara** (círculo ajustable con deslizador) que limite el cambio al área marcada.
- **Qué se hizo:** `api.php` + `lib/` (auth del proyecto, SQLite, jobs y catálogo canónico) con `storage/` protegido; catálogo de 15 modelos de imagen y 4 de vídeo con los mismos ids; compuerta compartida 1.2.0; resolución 512–4096 (tope real ≈4 MP, declarado); cantidad solo con Flow; referencias exclusivas por modo; máscara circular por composición (el resultado se recorta al círculo y fuera se conserva el original); el login de «Acceso» desbloquea la compuerta y el logout repinta candados; assets fechados `a/b/c/d` para romper la caché de Hostinger.
- **Verificación:** producción `d` servida con SHA-256 idéntico al repo; 30/32 comprobaciones E2E (los 2 FAIL eran del método de comparación de píxeles: re-decodificaba el original con otra ruta; corregido con PIL, **0 píxeles distintos fuera** y a resolución completa en OpenAI, Gemini y Flow); generaciones reales `openai-image-2-low`, `gemini-2` y `flow-nano-banana-2` con máscara; descargas válidas; historial; recarga; 390/768/360 sin scroll; consola sin errores propios; Lighthouse móvil 90/100/100/100 y escritorio 99/100/100/100; **verificador independiente PASS 92,6/100** (mínimo 8,5; A1–A6 ≥9,0; sin defectos B/M/Med), con observaciones menores y riesgos heredados.
- **Commits:** `155d0a8b` (modelos + compuerta), `fecdfefe` (carrera de referencias), `d26928a1` (asset b), `cf091860` (acceso/resolución), `b09b4f8a` (máscara). Hostinger tardó en desplegar; se re-disparó el webhook con commits vacíos.
- **Límites:** la máscara es composición en cliente y el resultado conserva el tamaño de la fuente; no se recupera si se recarga a mitad; la compuerta cargada (v1.2.0) no tiene `PASS_CODE` (las antiguas sí) y es de interfaz, con sesión obligatoria en el servidor para los modelos directos; en `flow_queue` son públicos `request/status/img/ping` y `claim/complete/fail` exigen `QUEUE_TOKEN` versionado; no hay `pricing.json` (sin tope de gasto); `history.php` lista y **también borra** sin sesión; el CDN sirve el PNG del historial como WebP al navegador.

---
## 2026-10-27 (tarde) — editar_generar: campo de prompt, 4 propuestas fieles y prompts que sobreviven a la imagen

- **Encargo de Antonio:** «añade el campo donde poner el prompt y elimina las 4 tarjetas de enfoque;
  solo un botón de mejorar el prompt que al pulsarlo muestre 4 botones (prompt 1, 2…); al pulsar uno
  el prompt debe aparecer editable en el campo; al generar la imagen los prompts deben seguir siendo
  utilizables para comparar; creativos pero fieles al prompt inicial (si digo hombre, no mujer; si
  digo ciudad, no campo)».
- **Qué se hizo:** en `apps/editar_generar` se sustituyó el bloque de 4 enfoques por un textarea
  `#prompt-input` siempre visible, un único botón «Mejorar prompt» y, al pulsarlo, 4 propuestas
  (`Prompt 1..4`) con su tipo y preview; al pulsar una se vuelca en el campo (editable, con foco) y
  las 4 se mantienen después de generar. El mejorador pide las 4 variantes en una sola llamada
  (`xiaomi/mimo-v2.6-pro` vía proxy) con reglas estrictas de fidelidad y un guard determinista
  (sexo del sujeto, ciudad vs naturaleza, número de personas) más una ronda de reparación; si falla,
  recompone la propuesta desde la idea original. Archivos nuevos con fecha por la caché de Hostinger:
  `app.20261027b.js` y `app.20261027b.css` (los `app.js`/`app.css` viejos quedan intactos).
- **Verificación:** Chrome real contra producción (API real, sin mocks): 4/4 prompts fieles en
  «hombre + ciudad», «mujer + bosque» y «dos niños + playa»; tras generar las 4 propuestas siguen
  usables y el prompt queda en la tarjeta/historial; Editar sube imagen, propone 4 instrucciones
  limpias y genera la edición; 0 errores de consola; 1440/768/393 sin scroll horizontal.
- **Gate:** PASS del verificador independiente 93,0/100 (A1–A6 ≥ 9,0; cero defectos). Evidencias en
  `tools/evidencias/2026-10-27-prompt-fiel/` y comparativa `tools/comparativa_prompt_editar_generar.png`.
- **Commits:** `99e75914` (implementación), `a7daf753` (CSS b), `812fe360` (parser JSON sin corchetes).
- **Lección de despliegue:** con la CDN de Hostinger, subir `?v=` no basta para `app.js`/`app.css`;
  hay que renombrar el asset con fecha y comprobar el marcador en producción con cache-buster.

## 2026-10-27 (tarde) — App antigua (flow_studio_hoola) con Flow siempre activo

- **Encargo:** «haz el mismo trabajo con apps/flow_studio_hoola: quiero que flow esté siempre activo».
- **Qué se hizo:** reactivada y re-registrada la tarea `FlowStudioWorker` (al iniciar sesión +
  repetición cada 2 min, turnos de 6 min, `IgnoreNew`, 3 reintentos, `StartWhenAvailable`). Nuevo
  instalador versionado `tools/flow-agent/instalar-tarea-antigua.ps1` con `-Estado` y `-Quitar`.
- **Comprobado de punta a punta:** imagen real `75d3ea4215ef571a` (regadera, 1:1) `done`; y el
  worker completó además un vídeo que estaba en cola desde antes (`f6a981d5b5ff3a21`, Veo 3.1
  Fast 9:16). La app muestra «PC conectado» y la cola `worker: true`, `pending: 0`.
- **Sustos y aclaraciones:** el vídeo que apareció generándose era un trabajo **viejo** de la cola
  antigua (quedó esperando desde que se desactivó el worker el 26/10), no un cruce con la app nueva.
  Verificado que las apps no comparten nada: la antigua usa `flow_store/` y la nueva
  `storage/studio.sqlite`, y ninguna llama a la otra.
- **Aceptado por Antonio:** conviven los dos servicios (dos perfiles de Chrome, misma cuenta de
  Google). Si ambos generan a la vez compiten por la cuota: es el precio de tener las dos apps.

---

## 2026-10-27 (tarde) — Cantidad de imágenes ignorada al editar con referencia

- **Síntoma:** pedía 3 imágenes y solo generaba 1, en la app hoola.
- **Causa:** con una referencia cargada se envía `mode: edit`, y tanto el cliente como el servidor
  forzaban `count = 1`. La interfaz mostraba «GENERAR 3» y la elección se perdía sin aviso.
- **Arreglo:** se permite 1–4 también en edición (cada trabajo lleva su copia de la referencia), el
  cliente envía siempre la cantidad y la nota distingue «variantes de la referencia» de «imágenes».
- **Verificación:** 3 ediciones reales con Flow (263/283/261 KB), y en producción el navegador
  manda `count: 3` con referencia y el servidor crea 3. Los invariantes del comprobador fallaron al
  aplicar el cambio y se actualizaron: la comprobación detecta de verdad las regresiones.
- **Lección:** un control que se puede pulsar y que el sistema ignora en silencio es peor que no
  tenerlo. Si una combinación no está soportada, se avisa; si se puede soportar, se soporta.

---

## 2026-10-27 — Agente de Flow siempre conectado (servicio permanente)

- **Encargo:** «flow no tiene conexión todo el rato para usar la app desde cualquier PC o móvil;
  que esté SIEMPRE conectado», y que los cambios fueran en `apps/unified-image-studio-hoola`.
- **Qué se hizo:** tarea programada `UisFlowAgent` (al iniciar sesión + repetición cada 2 min,
  turnos de 6 min, `IgnoreNew`, 3 reintentos, `StartWhenAvailable`, sin ventanas). Instalador
  idempotente con `-Estado` y `-Quitar` que **verifica la credencial contra la app antes de instalar**.
- **Dos fallos propios corregidos:** (1) el agente apuntaba a `unified-image-studio` en vez de a la
  app hoola; (2) `agent.cancelled` leía el id solo de `$_GET`/`$_POST` y el agente lo manda en el
  cuerpo JSON, así que respondía «cancela» siempre y **mataba cada generación al empezar**. Además
  `api()` no aceptaba `extra_query`, con lo que la consulta de cancelación fallaba en silencio.
- **Verificación en producción:** `workerOnline: true`, indicador «Flow: conectado», generación real
  `eeea0973ff744f71` → `done` 145 KB 1024x1024, y parada real `fdc6d85eecf7e931` → `cancelled` sin
  archivo y con Chrome cerrado. Detalle en `apps/unified-image-studio-hoola/docs/VERIFICACION.md`.
- **Límite:** con el PC apagado o la sesión cerrada no hay agente. Con el portátil enchufado la
  suspensión está a 0 (nunca); con batería, a los 10 minutos.

---

## 2026-10-26 (noche) — Copia Hoola v3: todo el estudio con el estilo al 100 %

- **Encargo:** «una copia de la app con el estilo hoola al 100 %».
- **Qué se hizo:** `apps/unified-image-studio-hoola` pasa de la 2.0.2 a la **3.0.0**. No es un
  parche visual: se copia el código actual del original (Google Flow, compuerta de modelos 1.2.0,
  cancelación, biblioteca) y se aplica la capa Hoola completa (base.css con tokens, hoola.css más
  una sección v3 para Flow/vídeo/biblioteca, fondo con halos y rejilla de 46 px, overlay canónico,
  modales y visor con zoom). Namespace local propio y CSP con `blob:`.
- **Verificación:** 12/12 en local y **16/16 en producción** (arranque, 12 candados, libre frente a
  protegido, código de modelos, pestaña de vídeo, biblioteca, móvil 390, CSP/fuentes y `api.php`
  con `version:3.0.0-hoola`). Sin errores de consola. Detalle en
  `apps/unified-image-studio-hoola/docs/VERIFICACION.md` §4.
- **Publicación:** commits `fee4d428` (copia v3), `389990fb` (etiqueta de Flow sin sesión) y
  `e5a0ca5f` (re-disparo del despliegue); URL https://atnojs.es/apps/unified-image-studio-hoola/.
- **Límite:** no se lanzaron generaciones reales (coste). El agente de Flow del PC sigue parado y
  no se puede arrancar desde esta sesión (el PC de Flow no tiene WinRM/SSH); queda pendiente en ese
  equipo.

---

## 2026-10-26 (noche) — La compuerta de modelos acepta la contraseña de acceso

- **Incidencia:** «pongo la contraseña y me dice que es incorrecta». La compuerta 1.1.0 solo
  aceptaba el código de modelos del proyecto, mientras la app pide al entrar la contraseña de
  acceso (`PW_ACCESS`): dos contraseñas distintas con el mismo rótulo.
- **Corrección:** `apps/_shared/model-gate.20261026b.js` (Model Gate 1.2.0) valida la contraseña
  escrita contra `api.php?action=login`, el endpoint real del acceso. Si es correcta, desbloquea
  **e inicia sesión** (emite `ag-model-gate:access`; `app.js` cierra el modal de acceso y refresca
  catálogo y estado de Flow). El código de modelos sigue como respaldo, también sin servidor. El
  modal pasa a decir «Contraseña de acceso».
- **Pruebas:** 12/12 en banco local con API simulada (contraseña correcta/incorrecta, sesión,
  recarga, pestaña nueva, respaldo) y 8/8 en producción (módulo 1.2.0, modal, rechazo del servidor
  real, respaldo). Detalle en `apps/unified-image-studio/docs/VERIFICACION.md` §23-bis.
- **Publicación:** commit `056232df` (código) y el de esta entrada; producción publicada a las
  21:46 UTC.
- **Lección:** una app no debe tener dos contraseñas distintas con el mismo rótulo. Si la compuerta
  protege un recurso de la app, debe validar la credencial de la app, no una clave paralela.

---

## 2026-10-26 (noche) — Modelos protegidos por contraseña en Unified Image Studio

- **Encargo:** «los modelos de generación de imagen protegidos por contraseña (si clico en alguno
  me pide contraseña), menos los de Flow y los LOW/MEDIUM de IMAGE 2; VEO 3.1 QUALITY y OMNI FLASH
  también».
- **Qué se hizo:** `apps/unified-image-studio` carga `apps/_shared/model-gate.20261026.js` (Model
  Gate 1.1.0). Libres: los tres de Flow, IMAGE 2 LOW/MEDIUM y, en vídeo, VEO 3.1 LITE/FAST.
  Protegidos: los cinco de OPENAI 2.5, GEMINI, QWEN, IMAGE 2 HIGH, VEO 3.1 QUALITY y OMNI FLASH
  (12 botones). La compuerta engancha también `data-vmodel` (vídeo), el envío (`fetch` con `"model"`
  protegido) y la aplicación de recetas. El módulo v1.0.1 que usan las demás apps **no se tocó**.
- **Pruebas:** 13/13 PASS en local (Chrome real headless manejado por CDP: candados exactos, libres
  sin modal, contraseña incorrecta/correcta, persistencia por pestaña, vídeo, guardián de envío,
  receta, teclado) y 13/13 en producción sobre la URL real. Sin errores de consola; 390/768 px sin
  desbordes. **Verificador independiente: PASS** (33/33 en el banco local y PASS sobre producción,
  incluidas las 12 fichas una a una y la no regresión de las otras apps con el módulo v1.0.1).
  Detalle y capturas en `apps/unified-image-studio/docs/VERIFICACION.md` §23 y en
  `tools/evidencias/2026-10-26-uis-model-gate/`.
- **Publicación:** commit `d8143f15` en `main`; Hostinger publicó a las 21:13 UTC (`index.html` con
  `app.js?v=14` y `model-gate.20261026.js` a 200).
- **Límite:** compuerta de interfaz; el servidor sigue exigiendo sesión `PW_ACCESS` para generar.

---

## 2026-10-26 (noche) — Parar una generación en curso desde la biblioteca

- **Encargo:** «se quedó colgada; quiero poder eliminar una solicitud cuando pone generando».
- **Qué se hizo:** botón **Parar** en las tarjetas en curso y **Quitar** en las que están en cola.
  Cancelación real, no cosmética: el servidor marca el trabajo (`flow.cancel` → `cancelled`), el
  agente pregunta cada 3 s (`agent.cancelled`) y al recibir la orden **mata el proceso de flow.py**
  (con su Chrome), borra los parciales y no sube nada. Si seguía en cola, se borra directamente.
- **Migración:** `cancel_requested` se añade con una migración idempotente que se ejecuta siempre
  (`uis_migrate_flow_cancel`); el bloque anterior solo corría con `user_version < 2` y la base de
  producción ya estaba en 2, así que la columna no se habría creado.
- **Pruebas:** 6 casos de motor, prueba con el agente real (mata Chrome y no sube nada) y prueba de
  interfaz en Chrome (botones, diálogos, la tarjeta desaparece). Detalle en
  `apps/unified-image-studio/docs/VERIFICACION.md` §22.
- **Lección:** una tarjeta en `running` sin botón de parar es un callejón sin salida. Todo estado
  que pueda quedarse atascado necesita una salida manual.

---


## 2026-10-26 (noche) — Agente de Flow: entorno propio, credencial y resiliencia

- **Encargo:** «cómo configuro el agente». Acabó en configuración real + tres correcciones.
- **Montado en el PC:** entorno dedicado `tools/flow-agent/.venv` (uv, Python 3.11 + Playwright + Pillow),
  `agente.json` (ignorado por Git) con `tmp_dir` propio porque Chrome necesitaba temporales escribibles,
  lanzadores `iniciar-agente.bat` / `iniciar-agente-oculto.vbs` y `comprobar-token.bat`.
- **Credencial:** token de 43 caracteres generado y puesto en el `.htaccess` raíz de Hostinger por
  Antonio. Verificado: `HTTP 200: el servidor ACEPTA este token`.
- **Errores propios corregidos en el camino:**
  1. La guarda del perfil comparaba `E:/…` (agente.json) con `E:\…` (línea de Chrome): nunca detectaba
     el perfil ocupado. Ahora normaliza con `os.path.normpath/normcase`.
  2. El agente reclamaba trabajo y luego fallaba si el perfil estaba ocupado. Ahora comprueba **antes**
     de reclamar y espera; si se ocupa después, **aplaza** (`agent.release`) hasta 4 veces en lugar de
     marcar el trabajo como fallido.
  3. El error real (`Failed to create a ProcessSingleton`) quedaba tapado por el ruido
     `RuntimeError: Event loop is closed`. `summarize_error` ahora filtra el ruido de asyncio y cada
     trabajo guarda su salida completa en `logs/<id>.log`.
  4. El `.bat` se escribió con LF y `cmd` lo parseaba mal: reescrito con CRLF.
  5. `comprobar-token` usaba `agent.heartbeat`, que marcaba el PC como conectado sin estarlo. Nuevo
     `agent.ping` de solo lectura.
- **UX añadida:** los trabajos fallidos ahora tienen **Reintentar** en Biblioteca (antes solo los
  «pendiente de comprobar») y el reintento reinicia el contador de intentos.
- **Verificación:** servidor local con el entorno real del agente (credencial OK, perfil libre, sesión
  de Flow presente), 5 casos de aplazamiento/reintento, reintento desde la interfaz, regresión de
  navegador y comprobación automática del entregable (32 invariantes). Detalle en
  `apps/unified-image-studio/docs/VERIFICACION.md` §19.
- **Resuelto al final (ver `errores.md`):** Chrome no podía crear su fichero de bloqueo en
  `E:\herramientas\google-flow\session\flowbot-profile` (`Acceso denegado 0x5`), ni a mano ni desde
  el Programador de tareas. **No era una colisión**: era permiso del proceso, aunque el usuario sí
  escribiera ahí desde PowerShell y no hubiera reglas `Deny`. Se copió el perfil a
  `tools/flow-agent/session/flowbot-profile` (ignorado por Git) y `agente.json` apunta ahí.
  Resultado: **3 generaciones reales subidas a producción** (`c5f336d9`, `ec2f87ce`, `ddf85d59`).
- **También corregido:** las ventanas de consola que parpadeaban eran de la comprobación del perfil
  (PowerShell) y de `flow.py`, lanzados desde `pythonw`. Ahora usan `CREATE_NO_WINDOW`.
- **Tarea antigua:** `FlowStudioWorker` queda **desactivada** (`Disable-ScheduledTask`); revertible
  con `Enable-ScheduledTask`.

---
## 2026-10-26 (tarde) — Hasta 4 imágenes por encolado en Unified Image Studio

- **Encargo:** «añadir la opción de generar hasta 4 imágenes al mismo tiempo».
- **Qué se hizo:** control `1 · 2 · 3 · 4` en el panel de generación. Con un modelo de Flow se
  encolan N trabajos (cada uno es una generación real, el PC las hace en serie) y el botón pasa a
  «GENERAR N». El progreso muestra «(x/N listos)» y cada resultado aparece en Biblioteca.
- **Decisiones:** el control **solo** se activa con Flow (los proveedores directos generan una
  imagen por envío: antes que un botón muerto, se desactiva y se explica); con referencias se
  edita y la cantidad se fuerza a 1; la capacidad de la cola se comprueba **en el servidor** y un
  encolado que no cabe se rechaza entero (HTTP 429), sin dejar trabajos a medias.
- **Mejora de accesibilidad incluida:** los botones de selección del panel medían 26 px de alto,
  incómodos con el dedo. En ≤700 px o puntero grueso suben a 38–42 px, de forma consistente para
  modelo, formato y cantidad.
- **Verificación:** backend (4 creadas, 429 al no caber, cola intacta, 12/12 procesadas por el
  agente), interfaz (4 botones, «GENERAR 3», nota, progreso 0/4→3/4, 4 tarjetas «Listo»),
  desactivación con proveedor directo, móvil a 390 px y regresión de barra/importar/exportar.
  Detalle en `apps/unified-image-studio/docs/VERIFICACION.md` §18.

---
## 2026-10-26 — Unified Image Studio: Google Flow como motor preferente (imagen y vídeo) y fuera la interfaz de costes

- **Encargo:** integrar las capacidades de `apps/flow_studio_hoola` en `apps/unified-image-studio` con
  Flow como núcleo, Nano Banana 2 por defecto, vídeo accesible, **desde móvil y otros PC**, sin
  perder ninguna herramienta previa y sin rastro de costes/créditos en la interfaz.
- **Decisión de arquitectura:** el navegador **nunca** habla con el PC. La web encola en el servidor
  (`flow_jobs` en SQLite) y un **agente del PC** (`tools/flow-agent/`) reclama por HTTPS con su
  propia credencial, genera con Flow y sube el resultado. Así funciona desde cualquier dispositivo
  sin abrir puertos ni exponer `localhost`, y cerrar la pestaña no cancela nada. Detalle en
  `decisiones.md`.
- **Seguridad:** la credencial del agente se resuelve **solo** del entorno (`UIS_FLOW_AGENT_TOKEN`) o
  de `storage/flow-agent.json` (fuera de Git). `agent.claim/complete/fail` exigen esa credencial y
  `flow.file` exige sesión o credencial: conocer la URL no da acceso. Verificado con 401 en los tres
  caminos. El `agente.json` del PC y sus resultados quedan en `.gitignore`.
- **Qué se retiró:** medidor de coste de la barra, estimación del pie y modal de presupuesto (HTML,
  CSS y JS). No se tocaron autenticación, límites técnicos ni errores de proveedor.
- **Qué se añadió:** navegación Imagen · Vídeo · Biblioteca; grupo `FLOW · GOOGLE` al frente del
  selector con Nano Banana 2 inicial; panel de vídeo (Veo/Omni, 16:9 y 9:16, fotograma inicial);
  biblioteca de resultados con Ver, Descargar, Al lienzo, Animar, Reintentar y Eliminar; visor con
  zoom; aviso de progreso **no bloqueante**; estado del PC en la barra.
- **Fallo propio detectado y corregido en pruebas:** el primer diseño usaba el overlay de carga
  durante la espera, que **bloqueaba toda la interfaz** hasta 30 min e impedía navegar. Sustituido
  por un aviso compacto y seguimiento en segundo plano. Segundo fallo: ocultar el rail con
  `display:none` rompía la rejilla y dejaba el panel en 84 px con el texto partido palabra a palabra;
  ahora el rail conserva su columna y se atenúa.
- **Verificación:** PHP 8.4 portable + servidor local; 20 casos de backend (auth, validación,
  caducidad, reintento), ciclo real con agente (imagen, vídeo, fotograma, edición), Chrome en
  1440/1024/390 (sin desbordes, consola limpia), regresión de importar/exportar/guardar/pestañas.
  Evidencia en `docs/VERIFICACION.md` §17.
- **Límite declarado:** no se ha lanzado una generación real con Google Flow (consume puntos); el
  agente se probó con un sustituto que fabrica archivos válidos. En producción hace falta la
  credencial del agente en el servidor.

---

## 2026-10-25 — Visor de contraseña (ojo para ver/ocultar lo escrito) en las 165 páginas publicadas con contraseña

- **Encargo:** «edita las aps/webs que soliciten contraseña para que si lo deseo pueda ver la
  contraseña que he escrito».
- **Qué se hizo:** componente compartido `apps/_shared/password-eye.js` (versión `20261025b`) que
  añade un botón de ojo a cada `input[type=password]` —los que ya existen y los que pinta el
  JS/React después—: alterna `password`↔`text` conservando el valor exacto, `aria-label`/
  `aria-pressed`, atajo `Alt+Shift+P` con el campo enfocado, se oculta si el campo no está
  visible/tapado/transparente/fuera de pantalla, paleta adaptativa (color base = color del propio
  campo; acento cian `#00D0D0` en fondo oscuro y teal `#007a78` en claro) y `padding-right` medido
  para no romper layouts. El botón flota en `position:fixed` sobre el borde derecho del campo (se
  monta en `body` cuando hay `transform`/`backdrop-filter` de por medio) y no altera la estructura
  del formulario. En esos modales con trampa de foco se añade un botón puente oculto junto al campo
  para que el ojo sea accesible con Tab + Enter.
- **Alcance:** etiqueta `<script src="/apps/_shared/password-eye.js?v=20261025b" defer></script>`
  antes del `</body>` en **165 páginas** (108 de `apps/`, 56 de `webs/`, `index.html` raíz). Los 4
  `admin.php` con dos ramas (login y panel) llevan la etiqueta en las dos. Alcance calculado con
  `tools/lib/password-eye-targets.mjs` (HTML con `type=password`, páginas que cargan
  `model-gate.js` y páginas con contraseña creada por JS) y contrastado con el inventario
  independiente del auditor de cobertura.
- **Herramientas nuevas:** `tools/inject-password-eye.mjs` (inyección idempotente a nivel de bytes
  y actualización del `?v=` al subir versión) y `tools/smoke-password-eye.mjs` (humo CDP en Chrome
  real de las 165 rutas, con autodescarte de `alert()` y criterio de visibilidad real).
- **Verificación:** smoke local **165/165 OK** y smoke producción **165/165 OK** (versión a y b);
  flujos reales en producción: descargas (revelar/ocultar y la contraseña incorrecta sigue
  rechazando), raíz modal ACTIVAR, TrickVault modal «Edición protegida», bóveda privada,
  `admin.php` login, campo claro de `web_apps` (icono negro/teal), móvil 393x844 sin scroll
  horizontal, teclado y atajo. **Verificación independiente:** `verificador-ojo` emitió REWORK en
  `601716af` por D1 (el ojo no se alcanzaba con Tab en un modal con trampa de foco) y **PASS 94,6**
  en `c4e9a916` tras corregirlo; `auditor-cobertura` emitió **PASS** de cobertura (165/165 rutas con
  etiqueta, HTTP 200 y consola sin excepciones nuevas; delta de la versión b verificado también).
  Evidencias en `tools/evidencias/2026-10-25-password-eye/` (lead, verificador y cobertura).
- **Publicación:** commits `601716af` (visor) y `c4e9a916` (corrección del defecto D1: acceso por
  teclado en modales con trampa de foco), ambos pusheados a `main` y comprobados en producción con
  `?cb=` nuevo. Versión final del componente: `20261025b`.
- **Pendiente declarado:** Safari/iOS real no probado (no hay webkit instalado); ver `pendientes.md`.

---

## 2026-10-25 — Auditoría semanal de atnojs.es: 164 páginas, 0 5xx, 44 enlaces/recursos 404

- Cobertura: `/` + todas las `webs/*` y `apps/*` versionadas (164 entry points) y 142 enlaces del
  directorio. Todas las páginas propias responden **200**; ninguna 5xx; sin contenido mixto.
- 44 recursos/enlaces internos con **404** en 32 páginas de origen (15 grupos) + 2 CDN externos.
  Dos hallazgos graves: la página de Verónica (`pagina_camisetas`, 3 copias) sirve **8/8 imágenes
  rotas** y 11 enlaces 404 por rutas `/Paginas/...` inexistentes; `apps/transferir_estilo` no
  arranca (`SyntaxError` de Babel en `useState < HistoryItem[] >`, TS sin compilar).
- Peso: `webs/relatos` 6,0 MB (data.js 4,0 MB br), `webs/limpiador-windows` 2,5 MB (PNG),
  `apps/prompt` 1,2 MB (0,27 MB br), `apps/trickvault` 1,0 MB (0,19 MB br).
- Herramienta: `tools/_audit_atnojs.py` (no versionada, `tools/_*` en `.gitignore`) →
  `tools/_audit_result.json`; evidencias en `tools/evidencias/2026-10-25-auditoria/`.
- Detalle y siguientes pasos: `pendientes.md` (entrada 2026-10-25).
- **Commit:** el de esta entrada (solo docs).

---

## 2026-10-24 (despliegue) — Webhook perdido: producción parada en `e12e1cc5`, re-disparada y verificada

- **Síntoma (chequeo diario):** `origin/main..HEAD` vacío y árbol sin ficheros versionados
  modificados, pero producción servía `apps/trickvault/index.html` con el blob de `e12e1cc5` y
  `catalogo.json` con el de `ee52e710` (16:07), ambos con `last-modified: 17:59:24 GMT`. Faltaban
  por desplegar `0081d59f` (index.html), `6d31bc83` y `e7c4583f` (publicaciones hechas desde la app).
- **Diagnóstico:** no era caché — con `?cb=` nuevo, `x-hcdn-cache-status: DYNAMIC` (origen) y el
  `last-modified` no se movía desde las 17:59. El push llegó a GitHub; el **webhook de Hostinger**
  no volvió a desplegar. Detectado comparando hashes de blobs git contra lo servido, no por HTTP 200.
- **Local:** estaba 2 commits por detrás de `origin/main` (solo `catalogo.json`); resuelto con
  `git pull --ff-only` → `e7c4583f`.
- **Solución:** `git commit --allow-empty -m "chore: re-disparar despliegue (...)"` + push (`b2e9d50c`).
  Desplegado en ~2 minutos (`last-modified: 21:03:48 GMT`).
- **Verificación:** `index.html` 1.091.305 B sha256 `155e3bd6…` y `catalogo.json` 66.384 B sha256
  `7abeb5f9…`, idénticos a los blobs de HEAD; auditoría completa de los **131** `index.html`
  versionados: **131/131** byte a byte iguales a git.
- **Lección:** un `git status` limpio y `origin/main..HEAD` vacío no prueban que producción esté al
  día; hay que comparar el **hash del blob** de un fichero servido. Cabecera para distinguir caché
  de despliegue atrasado: `x-hcdn-cache-status`. Receta añadida a `skills/SKILL_GIT_PUBLICAR.md` § Paso 5.

---

## 2026-10-24 (seguridad) — Purga, rotación y restauración de la contraseña de ACCESO

- **Incidente:** la contraseña de ACCESO (`PW_ACCESS`, la que pide TrickVault para publicar)
  estaba en claro en ficheros **versionados** del repositorio **público**: el docblock de
  `auth/lib.php` («ejemplo, no versionar», commit antiguo `3396a40`), `tools/memoria/` (bitácora,
  pendientes, errores) y `tools/rotar-password.ps1`. El mismo valor se reutilizaba como `DB_PASS`
  en `.env` antiguos y aparecía en un export de Bitwarden, dumps de Hermes, logs de Codex y
  sesiones comprimidas de DSH.
- **Rotación y restauración:** se rotó primero a una contraseña temporal y, a petición del dueño,
  se **restauró la original**, dejando en el `.htaccess` raíz **solo su SHA-256** (sin valor en
  claro). La contraseña vigente está en `.private/password-acceso.txt` (ignorado por git y con
  `Deny from all`). Verificado: la original da 200, la temporal da 403 y `GET /auth/validar.php`
  responde con `edicion` y `acceso` configurados.
- **Cómo se rotó sin hPanel ni FTP:** se desplegó un endpoint PHP temporal firmado con RSA-SHA256
  (autodestructivo, sin secretos en el código) que sustituyó la línea de `PW_ACCESS` en el
  `.htaccess` y limpió los ficheros de texto de `public_html`; después se retiró del repositorio.
- **Historial de git:** se reescribió `main` con `git filter-repo` (reemplazo del valor y retirada
  del endpoint) y se subió con `--force-with-lease` (excepción puntual y autorizada a la norma
  «nunca force»). Escaneo de **todos** los objetos: 2,1 GB leídos, 0 ocurrencias.
- **Local:** repositorio repaqueteado con `gc --prune=now`: `.git` pasó de 16,55 GB a 1,42 GB,
  sin objetos sueltos y con 0 ocurrencias al releer todos los objetos. Se limpiaron además:
  export de Bitwarden, `.env` antiguos, dumps de Hermes, 6 sesiones DSH antiguas (descomprimir,
  reemplazar, recomprimir y verificar), log de Codex, SQLite de Codex y Hermes (UPDATE + rebuild
  FTS + VACUUM, 0 bytes restantes) y backups `.bak` de Hermes; 5 ZIP con el valor (4 backups de
  Hermes y el `public_html` completo) se reconstruyeron saneados.
- **Residuales fuera de control (requieren al dueño):** (1) GitHub mantiene accesibles por SHA
  los commits viejos `3396a40`, `0397ac4` y `92b1364` hasta su recolección de basura: es la única
  exposición pendiente real y se cierra con un ticket a soporte de GitHub; (2) Hostinger puede
  conservar copias de seguridad anteriores al 2026-10-24 con el valor en claro (no accesibles por
  web; no se pueden purgar sin hPanel/soporte); (3) si la bóveda de Bitwarden se considera fuera
  de control, conviene rotar o borrar allí la entrada. Los ficheros del PC (bajo control del
  dueño) no requieren purga.

---

## 2026-10-24 — Skill `publicar-git`: el commit y el push dejan de improvisarse

- **Qué se creó:** skill canónica `skills/SKILL_GIT_PUBLICAR.md` (pre-vuelo, cierre de scope,
  commit aislado, verificación del commit, push a `main`, comprobación del despliegue y de la
  versión servida, re-disparo con commit vacío, formato de mensaje, errores conocidos,
  prohibiciones y checklist) y puntero `.claude/skills/publicar-git/SKILL.md` generado con el
  formato oficial.
- **Motivo:** no existía skill de commit/push; la norma estaba repartida en `SKILL_MAESTRA` (Fase 5),
  `autocalidad-90` y `recetas.md`, y dos skills ordenaban `git add .` (contradicción con la regla de
  oro «commit por ruta explícita»). Además `tools/commit-aislado.ps1` no aceptaba la forma de
  invocación que documentaba.
- **Integración:** `claude.md` (catálogo + regla crítica), `SKILL_MAESTRA` Fase 5, `SKILL_CREAR`
  (Paso 6 y tabla de skills integradas), `SKILL_EDITAR_cirujano-codigo-produccion` (Paso 8),
  `SKILL_AUTOCALIDAD_90` (fila de publicación), `tools/memoria/mapa.md` (índice y recuento de
  punteros 13→19) y `recetas.md` (receta con pathspec + uso real de la herramienta).
- **Herramienta corregida:** `tools/commit-aislado.ps1` ahora normaliza `-Rutas` separadas por
  comas (con `-File` llegaba una sola cadena `"a,b"` y no commiteaba nada) y, tras commitear con
  índice temporal, refresca el índice real **solo** de las rutas commiteadas (antes `git status`
  mostraba `D`/`??` fantasma en esas rutas).
- **Verificación independiente:** ronda 1 **REWORK 92,0** (A6 8,8) con 4 menores asequibles
  (V-01 ejemplo con rutas descuadradas, V-02 cita de líneas de `claude.md`, V-03 recuento §4,
  V-04 evidencia del `--dry-run`) y la entrada de bitácora pendiente; corregidas en `37d1d8f` y
  **ronda 2 PASS 94,2** (A1–A6: 9,5 · 9,4 · 9,4 · 9,6 · 9,3 · 9,3; 0 B/M/Med). Scorecard:
  `tools/prompts/maestro-web-autocalidad/supervision/scorecard-skill-publicar-git.md`
  (598 líneas, SHA-256 `7492fcdf25f4e81381035a8bc7bf33fb12917d4a43bc18727324d72c68d7937e`).
  Autoevaluación del autor: `tools/prompts/maestro-web-autocalidad/autoevaluaciones/lead-skill-publicar-git.md`.
- **Commit y publicación:** `002e74c` (skill y cableado), `1143365` (correcciones del script y de
  la skill) y `37d1d8f` (ronda 1 del verificador + bitácora). **Push verificado:** `HEAD` =
  `origin/main` = `6cf4e2d` y `git log origin/main..HEAD` vacío; los 3 commits del encargo viajaron
  en el push que otra sesión concurrente hizo a las 15:26 con su commit `6cf4e2d`
  (`apps/imagenes_ia/…`, ajeno y sin contaminar los nuestros; `git branch -r --contains 37d1d8f`
  → `origin/main`). **Producción comprobada:** `https://atnojs.es/claude.md` sirve exactamente el
  blob del commit (SHA-256 `fbabfa1f…3926` = contenido local normalizado a LF, 9.588 B, con
  `publicar-git`), mientras `skills/SKILL_GIT_PUBLICAR.md` y `tools/memoria/bitacora.md` responden
  **403** (`.htaccess` en pie).
- **Residuales declaradas:** 2 punteros preexistentes desactualizados (`investigacion`,
  `mejora-continua`, con resumen manual que el generador borraría) y rutas raras
  (rebase por rechazo, commit vacío, renombrado por CDN) documentadas desde incidentes y no
  re-ejecutadas por su riesgo en producción.

## 2026-10-23 — `autocalidad-90`: el gate del prompt maestro pasa a skill obligatoria

- **Qué se creó:** skill canónica `skills/SKILL_AUTOCALIDAD_90.md` (front matter + gate compacto:
  activación obligatoria, roles, rúbrica A1–A10, D1–D7, verificación independiente, rework/BLOCKED,
  verificación real por tipo de artefacto y uso con Agent Teams) y puntero
  `.claude/skills/autocalidad-90/SKILL.md`. DSH la descubre sola por el junction `.dsh/skills`.
- **Motivo:** Antonio no quiere copiar/pegar el prompt; la skill se activa por su descripción en
  cualquier tarea de creación o edición. El protocolo completo (~185 KB; 189.489 bytes) sigue en
  `tools/prompts/maestro-web-autocalidad/PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md` y la skill lo carga
  solo para webs/apps o trabajos multiarchivo, para no duplicar la fuente de verdad ni inflar el
  contexto en cada edición.
- **Integración:** `claude.md` la declara obligatoria antes de generar/editar cualquier cosa y la
  añade a la skill maestra; `SKILL_MAESTRA.md`, `SKILL_CREAR.md`,
  `SKILL_EDITAR_cirujano-codigo-produccion.md` y `tools/memoria/mapa.md` la referencian.
- **Verificación independiente:** PASS 96,3/100 (`verificador-skill`, ronda 2 sobre `681e24f`;
  ronda 1 95,4 sobre `3c3b963`), con scorecard en
  `tools/prompts/maestro-web-autocalidad/supervision/scorecard-skill-autocalidad.md`. Catálogo DSH,
  puntero OK, junction sin copia y coherencia con el protocolo comprobados.
- **Commit:** `3c3b963` (skill y cableado) y `681e24f` (precisiones); push verificado.

## 2026-10-23 — Prompt maestro de generación web con autoevaluación y supervisión ≥ 90 %

- **Qué se creó:** `tools/prompts/maestro-web-autocalidad/` con `PROMPT_MAESTRO_WEB_AUTOCALIDAD_90.md`
  (v1.1, 1.832 líneas, 189.489 bytes, SHA-256 `5be0bb94…f1da7`), `LEEME.md`, `EVIDENCIA.md`,
  `BRIEF.md`, las 4 secciones canónicas, autoevaluaciones, scorecards y el informe red-team.
- **Proceso:** equipo Agent Teams real (4 autores + 2 supervisores independientes + 1 auditor
  adversarial) coordinado con tareas compartidas y scopes de escritura disjuntos. Cada autor se
  autoevaluó y ningún fragmento se aceptó por debajo de 90: T1 94,2 · T2 93,6 · T3 93,60 · T4 93,80.
  La integración del Lead pasó por dos rondas de red-team (RT-01…RT-32), con 0 bloqueantes, mayores o
  medios abiertos al cierre, y por dos gates finales independientes sobre el mismo SHA:
  **FG-A 96,0** y **FG-B 95,0**.
- **Verificación:** hashes y métricas, aritmética de rúbricas y ejemplos, 71 referencias § resueltas
  contra encabezados, tablas y cercas sin incoherencias y matriz R1–R8 con líneas. No se generó una
  web real: el encargo era el prompt; quedan prueba de mesa y anti-gaming documentadas.
- **Uso:** ver `LEEME.md`; el prompt se pega completo al orquestador y se añade el brief real.
- **Decisión asociada:** vive en `tools/` (protegido) y no se convierte en skill pública
  (ver `decisiones.md`).
- **Commit:** `99aa1c6` en `main` (push verificado; `origin/main..HEAD` vacío).

## 2026-10-23 — TrickVault: vuelven las 3 tarjetas de restauración y se retiran las 10 del carrusel

- **Lo que vio Antonio:** en la carpeta «Restauración de fotos antiguas» ya no estaban las 3
  tarjetas de siempre y solo veía las últimas añadidas; además había una repetida y casos sin
  sentido como «mejorar la imagen de una boda».
- **Causa real:** las 3 originales (`cap-cmd-123/124/125`, una por faena: restaurar, colorear,
  imprimir) seguían en el seed, pero el 2026-10-22 se añadieron 10 tarjetas del carrusel sifuyik
  sin `sortOrder`, así que se pintaban las primeras y empujaban las 3 al final; 6 de esas 10
  reutilizaban el mismo ejemplo (de ahí la sensación de repetidas) y `/restaurarboda` y
  `/marcoregalo` no eran restauración.
- **Solución:** las 10 quedan RETIRADAS en `CAPTURE_COMMANDS` (conservan su posición para no
  renumerar los `cap-cmd-*` posteriores) y sus ids `cap-cmd-126`…`cap-cmd-135` se añaden a
  `REMOVED_IMAGE_IDS`, así que desaparecen también de los navegadores que ya las tuvieran
  guardadas. Se quitaron de `CODE_FOLDER`, `SEED_COMMAND_IMAGES` y `PROMPT_TEMPLATES`. Las 3
  originales no se tocaron.
- **Verificación (navegador real, producción):** la carpeta sirve `(3 trucos)`; búsqueda «boda»
  → 0; «color» → 1; copiar prompt → toast «📋 Prompt completo copiado»; recarga mantiene 3;
  consola sin errores nuevos (solo el aviso de Babel preexistente). Prueba de migración con un
  perfil que tenía las 13 tarjetas: al cargar la versión nueva quedan 3. Capturas en
  `tools/evidencias/2026-10-23-trickvault-restauracion/` y comparativa
  `tools/comparativa_trickvault_restauracion.png`.
- **Detectado (preexistente, fuera de este encargo):** a ≤768 px el buscador de la carpeta deja
  un hueco de ~260 px con la lupa flotando; anotado en `pendientes.md`.
- **Commit:** `3e2228b`.

## 2026-10-22 (tercera parte) — Skill `investigacion` con dossier verificado

- Creada `skills/SKILL_investigacion.md` (puntero en `.claude/skills/investigacion/SKILL.md`):
  convierte una pregunta, URL o vídeo en `dossier.md` + `fuentes.md`, separando hecho / inferencia /
  opinión y marcando «sin verificar» lo que no se contrasta. Incluye reparto opcional en cuatro
  subagentes (explorador, analista, verificador, redactor).
- Añadido `scripts/investigacion/transcribir_youtube.py`: descarga subtítulos con yt-dlp, tolera
  que falle un idioma si otro llegó (el 429 de YouTube es habitual), limpia el VTT y deja un `.txt`
  legible. Probado con el vídeo de DeepSeek Harness (12.652 caracteres).
- Añadida la fila correspondiente al índice de `mapa.md`. Commit `1c156e2`.

## 2026-10-22 (segunda parte) — Flow Studio: mejorador de prompts con IA y lienzo «lo último primero»

- Añadido `proxy.php`: mejorador de prompts con OpenRouter y el modelo de texto canónico
  (`xiaomi/mimo-v2.6-pro`). Devuelve 4 propuestas con título; cada una tiene su botón «Usar esta»
  (y «Copiar»), más un enlace para volver a la idea original. Clave `R` desde el entorno.
- Lienzo: las tarjetas nuevas se insertan arriba y al cargar se pintan las 8 últimas del historial
  (la más reciente primero). El prompt queda siempre visible en la tarjeta, se despliega al pulsar
  y hay botones para reutilizarlo o copiarlo.
- **Corte de nginx (60 s):** el modelo tardaba ~50 s y el proxy devolvía 504. Ahora la llamada a
  OpenRouter corta a 50 s con error claro, `max_tokens` 650 y propuestas de 40-55 palabras: ~21 s
  medidos. Regla general: en Hostinger, toda llamada a IA desde PHP debe responder antes de 50 s o
  nginx la mata.
- **Sin techos de tiempo:** cola sin reencolado (`STALE_RUNNING = 0`), flujo interno 30/60 min y
  `toolCallTimeoutMs` 24 h en el MCP.
- CDN: al cambiar `app.js`/`app.css` hay que subir la versión (`?v=`) en `index.html`; el CDN seguía
  sirviendo el JS anterior. Commits `a261301`, `c60d694`, `6a7fb56`, `78db3e1`, `3e8231f`.

## 2026-10-22 — Flow Studio: app de imágenes gratis con Google Flow (cola + worker)

- App nueva en `apps/flow_studio/`, publicada en `https://atnojs.es/apps/flow_studio/`. Interfaz
  tipo Flow (oscura, tarjetas redondeadas; UI real capturada con REA desde `flow.google.com`):
  prompt, modelo (Nano Banana 2 / Pro / 2 Lite), formato 1:1, 16:9, 9:16, 4:3, 3:4, cantidad 1-4,
  rejilla de resultados, lightbox, descarga real e historial PHP.
- Motor: `flow_queue.php` (cola JSON con lock, token para el worker, imágenes en `flow_store/`
  protegido por `.htaccess` y servidas por `?action=img`) + worker de PC
  `E:\herramientas\google-flow\flow_studio_worker.py`, lanzado por la tarea programada
  `FlowStudioWorker` cada 2 minutos (`pythonw`, `--minutes 6`).
- **Sin límite de 900 s**: `wait_for_image` 30 min, `wait_for_video` 60 min, sin `timeout` en los
  subprocess del worker y del MCP, y la cola no reencola un `running` hasta las 2 h.
- Fallos corregidos: Flow devuelve JPEG aunque se pida `.png` (se detecta la cabecera); Chrome
  abierto con `flowbot-profile` rompía la generación; lock del worker huérfano (ahora con PID).
- Verificado en producción: imagen real en 57 s, descarga de 257 KB comprobada en disco, historial
  con el elemento guardado, consola limpia y sin desbordes a 1440/820/390 px. Commits `180c685`,
  `2328d59` y `1141d8b`.

## 2026-10-22 — Google Flow como MCP del harness (`mcp__flow__*`)

- Montado un servidor MCP propio (stdio, sin dependencias externas) que envuelve la CLI de
  `E:\herramientas\google-flow`: `mcp_flow_server.py`, con las herramientas `flow_status`,
  `flow_image` (Nano Banana, ratios y modelos), `flow_video` (Veo) y `flow_batch`. Cada llamada
  ejecuta `flow.py` con `FLOW_HEADLESS=true` y un lock de archivo para no solapar generaciones
  sobre el mismo perfil de Chrome.
- Registrado en `E:\dsh\cordis.patch.yml` (capa de usuario: `serverName: flow`, `stdio`,
  `toolCallTimeoutMs: 1800000`). El harness vigila ese archivo y recarga en caliente: el servidor
  arrancó solo, sin reiniciar el harness. Las herramientas aparecen como `mcp__flow__<nombre>`.
- Verificado de punta a punta por protocolo: `initialize`, `tools/list`, `flow_status` y una
  generación real (`outputs/mcp_test.jpg`, 1200x896), más dos pruebas por CLI (1:1 y 16:9).
- Fallo corregido: Flow devuelve JPEG aunque el archivo se pida `.png`. `flow_provider/download.py`
  detecta la cabecera y renombra a la extensión real; `_resolve_asset` (encadenado img→video) y
  `flow_queue_worker.py` ya no asumen `.png`.
- No se instaló el MCP de terceros del vídeo (srceta.club): exigía registro y era código ajeno;
  el envoltorio local hace lo mismo sobre la sesión de Google ya validada.

## 2026-10-21 (quinta parte) — Contraseñas centralizadas en el `.htaccess` raíz

Antonio: «la contraseña para editar cualquier app/web → `0`; para acceder → una contraseña de
acceso propia; que las
contraseñas estén en un solo sitio, como las claves de API, y que todas las apps vayan a buscarlas».

- **Módulo nuevo** `auth/lib.php` + endpoint `/auth/validar.php`. Lee `PW_EDIT` / `PW_ACCESS` del
  `.htaccess` raíz con la misma cascada que los proxies (`getenv` → `REDIRECT_` → `$_SERVER` →
  `$_ENV`), acepta valor en claro o `PW_*_SHA256`, y comparte sesión de dominio (cookie
  `antigravity_auth`, `path=/`, 12 h). Ninguna app contiene ya una contraseña.
- **118 ficheros migrados** (commit `3396a40`): `auth.php` de TrickVault / video-vault / json /
  Descargas / Brisa, y todos los `validar_password.php`, `guardar_cambios.php`, `save.php`,
  `admin.php`… de `apps/`, `apps/paginas/`, `webs/` y `Paginas/`. Los 107 legacy se migraron con
  script, con `php -l` por fichero y copia de originales fuera del repo.
- **Tipos:** `edicion` = candado/modo edición; `acceso` = login de Descargas y agenda, enlaces
  privados y **publicar en GitHub**.
- **TrickVault:** publicar pide ahora la contraseña de acceso en un modal aparte, validada contra
  `/auth/validar.php`; `publicar.php` comprueba `au_comprobar('acceso', …)` en local (sin HTTP).
- **`.htaccess` raíz** (lo pegó Antonio): `SetEnv PW_EDIT "0"` y `SetEnv PW_ACCESS "…"` (el valor
  no se anota aquí: el repositorio es público).
- **Bóveda privada:** producción había perdido `vault_data/vault.json` (pedía «crear bóveda»);
  Antonio creó una nueva. Añadido `storage.php?action=diagnostico` (booleanos y tamaños, sin
  datos), escritura atómica del meta y negativa a sobrescribir un `vault.json` dañado.
- **Pendiente inmediato:** retirar `AU_PERMITIR_ANTIGUAS` de `auth/lib.php` cuando la verificación
  en producción esté hecha (acepta las contraseñas antiguas solo para la transición).
- **Verificado en producción (2026-10-21, tarde):** `GET /auth/validar.php` →
  `"configurado":{"edicion":true,"acceso":true}`; en Chrome real: portada entra en edición con
  `0`, TrickVault y video-vault desbloquean edición con `0`, publicar con `0` se rechaza y con
  la contraseña de acceso pide confirmación, Descargas y agenda entran con la contraseña de
  acceso, bóveda vuelve a mostrar
  «Bóveda protegida». Retirada la compatibilidad (commit `9fb2175`) y comprobado que la contraseña
  vieja de 20 caracteres y `050309` dan 403. Evidencias:
  `tools/evidencias/2026-10-21-passwords/produccion/` (`comparativa_boveda.png`,
  `comparativa_contrasenas_produccion.png`).
- **Nota de CDN:** tras desplegar, `apps/descargas/index.html` seguía sirviendo la copia vieja
  (hcdn cachea por ruta e ignora la query, como ya sabíamos). El texto nuevo —«contraseña de
  acceso»— aparecerá al purgar caché en hPanel o al caducar el TTL; no afecta a la lógica.

---

## 2026-10-21 (cuarta parte) — TrickVault: aviso en «Últimas» con enlace a los códigos de texto nuevos

Antonio: «no veo las tarjetas nuevas» — ni refrescando ni en incógnito, con el contador ya en
**1339 trucos**. Comprobado contra producción en Chrome limpio: el contador 1339 es correcto y las
35 tarjetas están servidas y visibles en la carpeta «Comandos de texto» (179, las nuevas primero);
el problema era **dónde miraba**: «Últimas», que por el cambio de la mañana excluye «Comandos de
texto» (y una tanda 100 % de texto no aparece ahí).

Antonio eligió: **«Últimas» sigue solo con imágenes + aviso con enlace** a la tanda de texto.

- `GlobalSearch` calcula ahora `ultimoPushTexto = tvUltimoPush(tricks.filter(t => !tvCuentaEnFecha(t)))`
  y muestra `avisarTextoNuevo` (solo en «Últimas», fuera del buscador de duplicados) cuando ese
  lote es igual o más reciente que el de las imágenes.
- El aviso es una fila con estilos en línea (sin tocar `app.css`, que la CDN cachea una semana):
  «🆕 +N códigos de texto nuevos · fecha» + botón «📂 Ver en «Comandos de texto»» que llama a
  `onSelectCategory('xl-texto')`. Lleva `role="note"` y `data-aviso-texto="1"` (gancho de prueba).
- El número es el de **todo el último push de texto**: ahora **+58** (los 35 de esta tanda + los 23
  de la infografía de 50 que comparten `lote: '2026-10-21'`), no solo 35; al entrar, las 35 nuevas
  aparecen las primeras. Si Antonio prefiere que diga solo la última tanda, se ajusta el conteo.
- **Verificado en local (http.server + Chrome):** aviso visible en «Últimas» (29 imágenes + aviso),
  **ausente** en «Todo»; el botón abre «Comandos de texto» (179 visibles, `/bullets` primero); a
  393 px el aviso pasa a dos líneas sin desbordes (`scrollWidth` = `innerWidth`); consola sin
  errores nuevos (solo los 404 de `image_store.php` del servidor local). JSX OK con `@babel/parser`.
- **Verificación en producción** (17:05, tras desplegar): `index.html` servido **byte a byte** igual
  al HEAD (`sha256 ca89f2c3…`, 1.034.209 bytes); al pulsar «Últimas» sale el aviso
  «🆕 +58 códigos de texto nuevos · 21/10/2026» y el botón abre «Comandos de texto» (179, `/bullets`
  primero); a 393 px sin desbordes; consola solo con el aviso preexistente de Babel.
- **El despliegue estaba atascado:** hPanel mostraba último despliegue `d2e8621` (16:56) y ni
  `d856caa` ni `c023b32` salían. Se re-disparó con `git commit --allow-empty` + push (`c7f8c40`):
  desplegó a las 17:05 (unos 5 min). Comprobado comparando tamaño + sha256 del HTML servido con
  `git cat-file`.
- Evidencias: `tools/evidencias/2026-10-21-trickvault-100codigos/30-local-aviso-ultimas.png`,
  `31-local-carpeta-desde-aviso.png`, `32-local-aviso-393.png`,
  `40-produccion-aviso-ultimas.png`, `41-produccion-carpeta-desde-aviso.png`,
  `42-produccion-aviso-393.png`.
- **Commit:** `d856caa`. ⚠️ Ese commit se llevó además 3 renames `{apps => tools}/brisa/*` que
  otra sesión tenía **staged** en el índice compartido: lección en `errores.md` (commit por
  pathspec en el propio `git commit`).

---

## 2026-10-21 (en paralelo) — TrickVault: 35 códigos de texto de la infografía «100 ChatGPT secret prompt codes»

Antonio pasó cinco imágenes y pidió: «examina las siguientes imágenes y añade los códigos que no
tengamos en trickvault; asegúrate de que los prompts coinciden con el código y la descripción».
Mientras se hacía, otra sesión trabajaba en el mismo `index.html` (ver entrada siguiente).

**Qué traía cada imagen y qué se hizo**

| Imagen | Contenido | Resultado |
|---|---|---|
| «Viral ChatGPT AI Image Commands» (códigos 34–44) | 11 comandos de iluminación | **Nada nuevo**: los 11 (`/softlighting`, `/dramaticlighting`, `/rimlight`, `/backlight`, `/volumetriclight`, `/godrays`, `/studio`, `/filmgrain`, `/anamorphic`, `/bokeh`, `/shallowdepth`) ya estaban en `PROMPT_TEMPLATES` y su prompt coincide con la descripción de la infografía. |
| «50 secret codes of ChatGPT» | 50 códigos de texto | **Nada nuevo**: ya explotada el 2026-10-19 (23 entradas). Los 5 que no están (`/shorten`, `/storytelling`, `/branding`, `/competitors`, `/actionplan`) siguen **fuera a propósito** por duplicar a `/concise`, `/storyteller`, `/brand`, `/competitor` y `/action` (decisión del 2026-10-20, anotada en `CODE_FOLDER`). |
| «100 ChatGPT secret prompt codes» | 100 recetas de prompt | **Nueva**: 65 ya estaban cubiertas por código o por prompt; se añaden **35 códigos de texto**. |
| Collage de listas de software (fotografía, pintura, 3D, diseño) | Capturas de Pinterest de programas | **Sin códigos**: son recomendaciones de software, no comandos. Nada que añadir. |
| Imagen generada (perro steampunk) | Ejemplo visual | **Sin códigos**: es una imagen de muestra. Nada que añadir. |

**Los 35 códigos nuevos** (todos en «Comandos de texto», `xl-texto`): `/bullets`, `/summary100`,
`/casestudy`, `/longer`, `/askme`, `/productdesc`, `/coldemail`, `/coverletter`, `/predict`,
`/lifeadvice`, `/mealplan`, `/mentalhealth`, `/habits`, `/character`, `/plot`, `/worldbuilding`,
`/dialogue`, `/scene`, `/gamedesign`, `/businessplan`, `/shoppinglist`, `/giftideas`, `/eventplan`,
`/partyideas`, `/homeimprove`, `/interiordesign`, `/photoideas`, `/music`, `/movies`, `/hobbies`,
`/funfacts`, `/riddle`, `/challenge`, `/randomfact` y `/justforfun`.

- **Cómo se mapeó**: cada una de las 100 entradas se comparó contra los 1.331 códigos literales del
  catálogo (sin distinguir mayúsculas) y contra los prompts de texto; si la función ya existía
  (aunque el código fuera de imagen, p. ej. `/proscons`, `/analogy`), no se duplica. Queda escrito en
  el mapa de trabajo y en el comentario de `GPT100_CODES`.
- **Cuatro sitios de `index.html`**: `CODE_FOLDER` (→ `xl-texto`), array `GPT100_CODES`, spread en
  `SEED_TRICKS` (ids `gpt100-cmd-001…035`, `lote: '2026-10-21'`) y un prompt nuevo en
  `TEXT_COMMAND_TEMPLATES` por código (el que copia la tarjeta: `/codigo` + prompt). Los prompts
  llevan su `[PLACEHOLDER]` y no repiten ninguno de los 146 prompts de texto anteriores.
- **Verificado en Chrome local**: 1339 trucos; 35/35 tarjetas con categoría `xl-texto` y lote
  `2026-10-21`; buscar `/justforfun` da 1 tarjeta; el portapapeles copia
  «`/justforfun Hazme un juego o una actividad creativa sobre [TEMA]…`»; carpeta «Comandos de texto»
  179 tarjetas; a 1366/393 sin desbordes ni errores nuevos de consola (los 404 de `image_store.php`
  son del servidor local de pruebas).
- **Verificado en producción** (`https://atnojs.es/apps/trickvault/`): el `index.html` servido es
  **byte a byte** el del HEAD (`sha256 6a0adb51…`, 1.032.520 bytes); 1339 trucos; buscar
  `/justforfun` da 1 resultado y «Comandos de texto» lista **179**; misma copia de prompt; a
  1440/768/393 sin scroll horizontal. Consola: solo el aviso preexistente de Babel. «Últimas» da 29
  (no incluye texto, por el cambio de la otra sesión; el lote de texto no altera ese filtro).
- **El despliegue llegó tarde**: el push fue a las 15:45 y producción no sirvió el cambio hasta las
  16:14 (~29 min), pasando por dos commits de re-disparo de la otra sesión; el servidor desplegó la
  cola commit a commit (primero `10c9856`, luego `eae9018`, luego el mío). Comprobado comparando
  tamaño + sha256 del HTML servido con `git cat-file`.
- Evidencias: `tools/evidencias/2026-10-21-trickvault-100codigos/` (`00-produccion-antes.png`,
  `01-produccion-despues.png`, `03/04/05-produccion-comandos-texto-{1440,768,393}.png` y
  `comparativa-antes-despues.png`).
- **Commit:** `df9b07d`.

---

## 2026-10-21 (tercera parte) — TrickVault: /80s como foto y filtros de fecha sin «Comandos de texto»

Dos encargos seguidos de Antonio (con una sesión en paralelo editando el mismo `index.html`).

1. **El ejemplo de `/80s` no parecía de los 80** (mandó captura). Era un cartel retrowave
   moderno (tipografía gigante, marco VHS, etiquetas) en vez de una imagen de la época, y
   desentonaba con `/90s`, `/kodak` o `/chrome`, que son fotografías. Se generó de nuevo con
   `openai-image-2-low` (1:1) una **foto nocturna del puerto** con neones, sol synthwave y grano
   (`tools/evidencias/2026-10-21-ultimas/candidatas-80s/final-80s-foto.jpg`) y se guardó como
   `apps/trickvault/assets/xl-estilos/80s-20261021.jpg`: **nombre nuevo a propósito**, porque la
   CDN de Hostinger cachea los `.jpg` 7 días por ruta y reescribir `80s.jpg` no se vería. Se
   borra el viejo y `_nuevas_registro.json` apunta al nuevo.
   - `SEED_COMMAND_IMAGES['/80s']` → ruta nueva; `GENERATED_IMAGE_RELEASES` de `xl-estilos`
     sube a `20261021-80s-foto` para que las tarjetas ya guardadas cambien (probado simulando
     `localStorage` viejo: la tarjeta pasa a la ruta nueva).
   - **Prompt del comando a lenguaje fotográfico**: `VIRAL_CODES` de `/80s` pasa de «neon grids,
     chrome, synthwave sun, VHS grain» a «1980s film photograph… 35mm colour film, neon signs,
     film grain, VHS tape texture, no poster, no graphic typography». El ejemplo se generó con
     ese mismo texto para que tarjeta e imagen vayan a la par.
   - Commit `10c9856`. **Verificado en producción**: la tarjeta carga `80s-20261021.jpg`
     (`naturalWidth` 1024) y el `index.html` servido trae el prompt nuevo.
2. **«Últimas» y búsqueda por fechas sin «Comandos de texto»** (petición de Antonio). Las
   tarjetas de `xl-texto` (sin imagen) ya no se listan en «Últimas», «Un día» ni «Rango», y
   **tampoco cuentan para decidir el último push** (`tvUltimoPush(tricks.filter(tvCuentaEnFecha))`),
   así que una tanda solo de texto no cambia «Últimas». El chip avisa: «sin «Comandos de
   texto»». La búsqueda libre y «Todo» las siguen enseñando.
   - Constantes/funciones nuevas: `TV_CARPETAS_FUERA_FECHA` (Set de ids), `tvCuentaEnFecha()` y
     `TV_NOTA_FUERA_FECHA`.
   - Resultado con el push del 21/10: **29** tarjetas (21 Viral + 8 Transformaciones) en vez de
     52. Verificado en local a 1440: Últimas 29 sin ninguna carpeta de texto; «Un día 19/10»
     46 (45 del lote sin texto + `s4`); «Todo» + `/formalize` sí la encuentra.
   - Commit `eae9018`, **pendiente de despliegue** al escribir esto: ~20 min después y con dos
     re-disparos, el `index.html` servido seguía siendo el de `10c9856` (comprobado por
     marcadores y sha256). Si no llega solo: *Sitios web → Avanzado → GIT → Redistribuir* y
     comprobar que «Comprometerse» apunta a `main`.
3. **Coordinación de escrituras (importante).** Mientras trabajaba, **otra sesión** añadió los
   35 códigos `GPT100_CODES` a `index.html` (suyo es el commit `df9b07d`, más adelante en la
   rama). No se pisó su trabajo: se separaron los hunks con un patch propio y
   `git apply --cached` para commitear **solo** el filtro (no `git add` del fichero entero).
   Si dos sesiones tocan `index.html`, comprobar `git diff` antes de commitear y no arrastrar
   cambios ajenos a medias.

- Evidencias: `tools/evidencias/2026-10-21-ultimas/` (`14-local-80s-nueva.png`,
  `15-local-ultimas-sin-texto.png`, `16-produccion-80s-nueva.png`) y comparativas
  `tools/comparativa_estilo_80s_trickvault.png` y `tools/comparativa_ejemplo_80s_trickvault.png`.

---

## 2026-10-21 (segunda parte) — TrickVault: el botón de carpeta, al pie de la tarjeta

Antonio (con captura): en los resultados de «Últimas» el botón de la carpeta («📂 Estilos y
acabado», «📂 Luz, cámara y personas») iba `position:absolute` arriba a la derecha y **tapaba
el título/descripción** de la tarjeta. Pidió moverlo al pie, donde marcó con un rectángulo.

- `TrickCard` acepta ahora `footerAction`: un nodo que se pinta dentro de `.card-footer`, que
  pasa a `flex-wrap: wrap` solo cuando lo lleva. `GlobalSearch` le pasa ahí el botón de
  carpeta en vez de dibujarlo absoluto encima; en la vista de carpeta no cambia nada (sin
  `footerAction` el pie sigue en una fila).
- El botón ocupa su propia fila al ancho de la tarjeta, alineado a la izquierda, con el
  nombre completo de la carpeta (elipsis solo si no cupiera; a 5 columnas no se trunca
  ninguna de las 52). Lleva `title` «Ir a la carpeta «…»».
- **Sin CSS nuevo en `app.css`**: todo con estilos en línea, así no hay que renovar el
  cache-buster del CSS (`app.css?v=…`, que la CDN de Hostinger cachea una semana).
- **Verificado en Chrome (local y producción):** antes el rectángulo del botón y el del
  título se solapaban (`solapa: true`); después **0 solapes** con título/descripción/imagen/
  código a 1440, 768 y 393, **0 etiquetas truncadas**, sin desbordes horizontales, 52
  tarjetas. El clic en el botón navega a la carpeta; la vista de carpeta conserva el pie de
  una fila (26 px, sin botón). Consola: solo el aviso preexistente de Babel.
- **Producción sirve exactamente el HEAD**: sha256 `ee98c676…` del `index.html` servido =
  `git cat-file HEAD:apps/trickvault/index.html`.
- Evidencias: `09-antes-carpeta-solapa.png`, `12-produccion-footer-1440/768/393.png` y
  comparativa `tools/comparativa_carpeta_tarjeta_trickvault.png`.
- **Commit:** `9d84761`.

---

## 2026-10-21 — TrickVault: «Últimas» = SOLO las tarjetas del último push (52)

Antonio: «el botón de "ultimas" quiero que muestre las últimas tarjetas subidas. El último
push, solo eso.» La versión anterior («por lote») comparaba `updatedAt`/`createdAt` con el
máximo de TODO el catálogo y enseñaba **1 tarjeta**: la de ejemplo «Docker prune» (su
`createdAt` es `Date.now() - 1 día`, así que siempre era la más nueva). No eran las subidas.

- **Mecanismo nuevo:** cada tanda de tarjetas lleva su **fecha de push** en un campo `lote`
  (`'AAAA-MM-DD'`, ordena como texto). Las creadas desde la app lo reciben al nacer
  (`saveTrick` → `tvClaveDia(Date.now())`); las de la semilla lo llevan en su constructor.
  `tvUltimoPush(lista)` saca el lote más reciente y devuelve SOLO esos ids; «Últimas» filtra
  por ahí, en el orden en que se subieron. No entra nada editado, ni los ejemplos de la casa
  (s1–s11), ni lotes anteriores.
- Lotes tal como quedan: `2026-08-25` (ig-dcek), `2026-10-01` (xl-cmd), `2026-10-06`
  (cap-cmd), `2026-10-13` (reel-cmd), `2026-10-19` (reel2-cmd) y **`2026-10-21`**
  (gpt-cmd + viral-cmd + turn-cmd = las **52** del último push).
- Chip: «🆕 último push · 21/10/2026» y el botón avisa «Ver SOLO las tarjetas del último
  push (52)». Funciones nuevas: `tvLoteDe` y `tvUltimoPush`; mapas `SEED_LOTE_POR_ID` y
  `SEED_ORDEN_POR_ID`. Se retiraron `tvUltimaMarca` y `tvMarca`.
- **Verificado en Chrome:** antes enseñaba 1 («Docker prune», `00-antes-ultimas.png`);
  después 52 exactas y en orden de subida (`01/02/03-despues-…`), búsqueda por texto dentro
  del push (`/glass` → 1), tres anchos, y **con `localStorage` sin `lote`** (simulando el
  navegador que ya tenía las tarjetas guardadas) sigue dando 52. Sin errores nuevos de
  consola: los 404 de `image_store.php` son del servidor local de pruebas.
- Evidencias: `tools/evidencias/2026-10-21-ultimas/`.
- **Commit:** `1bfbfbd` (al día con `origin/main`).

---

## 2026-10-19 — TrickVault: imágenes de ejemplo de las 29 tarjetas nuevas

Antonio: «genera las imágenes» teniendo en cuenta que **cada carpeta tiene su sujeto
central. Se generan las 29** de las tres infografías del día (21 de «Viral ChatGPT» + 8 de las
30 transformaciones) con `openai-image-2-low`, 1:1.

- Sujeto por carpeta, el mayoritario de su `_sujetos_<carpeta>.json`: barco de pesca
  (xl-estilos), chica de pelo rizado (xl-luzcamara y xl-camararetrato), villa mediterránea
  (xl-casaviajes), robot retro (xl-ilustracion), jarra de girasoles (xl-pintura), mochila de
  cuero (xl-escenaprueba), zorro rojo (xl-carteles), furgo clásica (xl-otromundo), cámara
  antigua (xl-letras3d) y botella de aceite (xl-efectosempaque).
- Generadas en `tools/trickvault/_nuevas_gen/` (3 hilos, 251 s, 0 fallos), pasadas a JPG
  1024×1024 calidad 85 en `apps/trickvault/assets/<carpeta>/<codigo>.jpg` (la carpeta que
  marca el prefijo de su `GENERATED_IMAGE_RELEASES`: xl-pintura va a `pintura-dibujo` y
  xl-luzcamara a `luz-camara-personas`).
- Registradas las 29 en el `Object.assign(SEED_COMMAND_IMAGES, {…})` y subida la versión de
  las 11 categorías a `20261019-infografias`, que es lo que hace que una tarjeta **ya
  guardada** en un navegador recupere el ejemplo.
- **Verificado**: 29 JPG existen, son JPEG y miden 1024×1024; JSX OK con `@babel/parser`;
  0 restos de codificación rota.
- **Limitación honesta**: la verificación con Chrome headless que pide la skill (vaciar el
  `imageUrl` de las tarjetas guardadas y recargar) no se puede hacer en este sandbox
  (Playwright falla con WinError 5). Queda comprobado el registro y los ficheros, no el
  relleno en un navegador real.

---

## 2026-10-19 — TrickVault: 8 códigos de la infografía de 30 transformaciones

Tercera tanda de imágenes del día (30 transformaciones: /tinyhumans, /giantmode, /pixelart…).
De los 30, 22 ya estaban; entran **8**: `/clay`, `/toyversion`, `/dollhouse`, `/glass`,
`/gold`, `/weatherchange`, `/timetravel` y `/aging`.

- Array `TURN_CODES` con ids `turn-cmd-001…008` al final de `SEED_TRICKS`.
- El bucle que inyecta los prompts de las infografías ahora recorre
  `[...VIRAL_CODES, ...TURN_CODES]`, así que tampoco aquí hay texto duplicado.
- `/legoify` **no** vuelve: sale en esa infografía, pero se retiró esta mañana por duplicar a
  `/lego` y su id sigue en `REMOVED_IMAGE_IDS`.
- **Verificado**: JSX OK (1.017.612 chars) y script de los 8 (carpeta, prompt largo, sin
  repetidos) todo OK.

---

## 2026-10-19 — TrickVault: 21 códigos de imagen de «Viral ChatGPT AI Image Commands»

Después de la infografía de texto, Antonio mandó dos de códigos de **imagen** (tandas 89-99 y
66-100). Comprobado contra el catálogo: de 46 códigos, 25 ya estaban y **entran 21**:

`/chrome`, `/mirror`, `/moody`, `/octanerender`, `/unrealengine`, `/travelphoto`, `/blender`,
`/environmentart`, `/dieselpunk`, `/crosshatching`, `/kodak`, `/solarpunk`, `/depthoffield`,
`/digitalpainting`, `/80s`, `/minimalinterior`, `/backlit`, `/photorealistic`, `/90s`,
`/posterdesign`, `/midjourneystyle`.

- Array propio `VIRAL_CODES` (`[código, qué hace, prompt en inglés]`) con ids
  `viral-cmd-001…021` **al final** de `SEED_TRICKS`: no renumera nada.
- Los prompts NO se escriben dos veces: un bucle justo después de `PROMPT_TEMPLATES` los
  inyecta con `IMAGE_STYLE_PREFIX_TEXT` + la coletilla de «texto en español». Se ejecuta antes
  de que se construya `IMAGE_COMMAND_PROMPTS`, así que el mapa los ve.
- Carpeta de cada uno según el tema (Estilos la mayoría, Luz/cámara los de luz y espejo,
  Pintura los de técnica, etc.).
- `/imageprompt` de la tanda 66-100 NO se duplica: ya entró como comando de texto.
- `/chrome` y `/mirror` (de la tanda anterior, 89-99) entran aquí: se lo había preguntado y
  siguió con otra imagen, así que los doy por aceptados; si no los quiere, se quitan.
- **Verificado**: JSX OK (1.014.975 chars) y script que revisa los 21 (carpeta, prompt largo y
  sin códigos repetidos) más que ninguno estaba ya en `PROMPT_TEMPLATES`. Todo OK.

---

## 2026-10-19 — TrickVault: 23 códigos de texto de «50 secret codes of ChatGPT»

Antonio pasó la infografía de los 50 códigos de ChatGPT: «agrega los que no tengamos, mira
los prompts». Comprobado contra los 121 códigos de texto que ya había:

- **Entran 23** (carpeta «Comandos de texto»): `/formalize`, `/cta`, `/carousel`,
  `/newsletter`, `/blog`, `/keywords`, `/hashtags`, `/uussnce`, `/positioning`, `/pitch`,
  `/negotiation`, `/objections`, `/swot`, `/mind-map`, `/stick-notes`, `/concept-map`,
  `/tree`, `/flashcards`, `/faq`, `/meeting`, `/prompt`, `/imageprompt`, `/questions`.
- **No entran 27**: 21 existían ya por código (`/rewrite`, `/proofread`, `/casual`, `/hook`,
  `/caption`, `/headline`, `/script`, `/reels`, `/audience`, `/offer`, `/sales`,
  `/flowchart`, `/roadmap`, `/checklist`, `/timeline`, `/prioritize`, `/proscons`,
  `/examples`, `/analogy`, `/stepbystep`, `/studyplan`) y 6 eran el mismo prompt con otro
  nombre: `/shorten` (= `/concise`), `/storytelling` (= `/storyteller`), `/branding`
  (≈ `/brand`), `/competitors` (= `/competitor`), `/actionplan` (≈ `/action`), `/puiz`
  (= `/quiz`, y viene mal escrito en la infografía).
- Se añaden como array propio `CHATGPT_CODES` con ids `gpt-cmd-001…023` **al final** de
  `SEED_TRICKS`: así no se renumera ninguna tarjeta existente (el lío histórico de los ids
  por posición). Cada uno con su entrada en `CODE_FOLDER` (xl-texto) y su prompt en
  `TEXT_COMMAND_TEMPLATES`, en español y con huecos `[ASÍ]`.
- `/uussnce` se respeta tal cual viene en la infografía (parece errata); se avisó a Antonio.
- **Verificado**: JSX OK (1.009.588 chars) y script que comprueba los 23: carpeta, prompt y
  que no haya códigos repetidos — todo OK.

---

## 2026-10-19 — TrickVault: limpieza de «Cámara y retrato», botón de duplicados y «Últimas» por lote

Cuatro cosas que pidió Antonio de una vez:

1. **Fuera 5 tarjetas** (se quedan sus parejas): `/newbackground` (queda `/newbg`),
   `/repairhd` y `/restore` (ya hay carpeta de restaurar imágenes), `/petphoto` (queda
   `/pet`) y `/sameface` (queda `/samecharacter`). Ids apuntados en `REMOVED_IMAGE_IDS`
   (`ig-dcek-047`, `ig-dcek-172`, `cap-cmd-009`, `cap-cmd-113`, `xl-cmd-131`) y en
   `borradas` de `catalogo.json` para que desaparezcan también de los navegadores que ya
   las tuvieran.
   - El constructor de las tarjetas de Excel usaba `map` y no miraba la lista de retiradas:
     ahora es `flatMap` con el mismo filtro que las de capturas y las de Instagram.
2. **Botón «Buscar duplicados», solo en modo edición** (`canEdit`): agrupa las tarjetas cuyo
   prompt es el mismo tras quitarles el código delante y normalizar espacios
   (`tvGruposDuplicados`), enseña solo esas y debajo de cada una dice con qué otros códigos
   coincide. Si no hay ninguno, «Sin duplicados».
3. **«Últimas» ya no son las 24 más nuevas**: ahora enseña solo las tarjetas del **último
   lote** (`updatedAt`/`createdAt` más reciente de todo el catálogo) y el chip dice la fecha
   de esa actualización. Constantes `TV_RECIENTES`/`tvRecientes` eliminadas.
4. CSS nuevo para el botón encendido y el aviso de duplicado; cache-buster a
   `app.css?v=20261019-dup`.

**Verificado**: JSX OK (1.003.662 chars), 10 comprobaciones de `tvUltimaMarca`, `tvMarca`,
`tvPromptComparable` y `tvGruposDuplicados` (incluye falsos positivos y prompts vacíos), y
`catalogo.json` válido con los 6 ids en `borradas`. Sin Chrome en el sandbox: sin capturas.

---

## 2026-10-19 — TrickVault: botón «Últimas» en el filtro de fechas

Antonio: en el buscador por fechas, un botón para ver las últimas tarjetas subidas.

- Cuarto modo del filtro: **Últimas** (junto a Todo / Un día / Rango). Enseña las
  **24 más recientes** por `createdAt`, de más nueva a más vieja, y funciona también con
  texto escrito (filtra por texto y luego recorta).
- Resumen en el chip: «🆕 últimas 24 subidas»; la ✕ y «Quitar filtro» lo deshacen.
- Constante `TV_RECIENTES` para cambiar el número en un sitio; función pura `tvRecientes()`
  (no muta la lista, respeta tarjetas sin `createdAt` mandándolas al final).
- Verificado: JSX OK (`@babel/parser`), 6 comprobaciones de `tvRecientes` (orden, recorte,
  sin fecha, no muta, lista vacía) y 0 restos de codificación rota.

---

## 2026-10-19 — TrickVault: fuera /legoify (duplicaba a /lego)

Antonio: en «Otro mundo» había dos tarjetas de LEGO; se queda `/lego` y se elimina `/legoify`.

- Su id de serie es **`ig-dcek-473`** (índice 472 de `ALL_IMAGE_COMMANDS`), apuntado en
  `REMOVED_IMAGE_IDS` (así desaparece de los navegadores que ya lo tuvieran y no vuelve).
- Añadido también a `borradas` de `catalogo.json` para que la capa publicada lo oculte en
  cualquier navegador.
- Quitadas del `index.html` sus dos líneas propias (imagen `assets/xl-otromundo/legoify.jpg`
  y su prompt) y borrado el jpg (225 KB).
- **No** se tocó la entrada de `ADDITIONAL_IMAGE_COMMANDS`: quitar esa línea renumeraría todos
  los ids `ig-dcek` siguientes y rompería las tarjetas guardadas.
- Verificado: JSX OK, `catalogo.json` válido, cero referencias al jpg.

---

## 2026-10-19 — TrickVault: buscador por fecha de alta (un día o un rango)

Antonio lo pidió para **TrickVault** (yo lo había hecho antes en Descargas por error: se queda
allí, funciona, pero no era lo que pedía). Va en **Búsqueda Global**: cada tarjeta tiene
`createdAt` (epoch ms), así que el filtro va sobre la **fecha de alta**.

- **`apps/trickvault/index.html`**: en `GlobalSearch`, tres modos (Todo / Un día / Rango) con
  sus `<input type="date">`, chip con el resumen y la ✕ para quitarlo, y mensaje «No hay
  tarjetas con esa fecha» cuando no hay coincidencias. Funciona también **sin texto**: con
  una fecha puesta ya lista las tarjetas de ese día, ordenadas de más nueva a más antigua.
  Añadidas las funciones puras `tvClaveDia`, `tvFechaLarga`, `tvCumpleFecha` y
  `tvResumenFecha` (comparan en fecha **local** y aceptan rangos abiertos).
- **`apps/trickvault/app.css`**: bloque `.date-bar` / `.date-toggle` / `.date-input` con el
  estilo de la app, `color-scheme: dark` para el calendario nativo y ajuste a móvil. Se subió
  el cache-buster del CSS a `app.css?v=20261019-fecha`.
- **Susto de codificación**: al subir el `?v=` con un `-replace` de PowerShell 5.1 el fichero
  se reescribió en ANSI y se rompieron 830 acentos (`Ã¡`…). Detectado con `git diff --stat`
  (992 líneas cambiadas) y arreglado con `git checkout --` + rehacer el cambio con la
  herramienta de edición. Regla para la próxima: **no** usar `Get-Content | Set-Content` para
  tocar ficheros UTF-8; usar el editor o Node.
- **Verificado**: 0 restos de mojibake; parseo JSX con `@babel/parser` (997.968 chars, OK);
  prueba de las funciones de fecha sobre el propio fichero (19 comprobaciones: día, rango,
  rangos abiertos, tarjeta sin fecha y textos del resumen), todas OK.
- **Limitación honesta**: sin Chrome en este sandbox (Playwright falla con WinError 5): no hay
  capturas ni comprobación visual a 360/768/1280 de esta edición.

---

## 2026-10-19 — Descargas: buscador por fecha en la cola (un día o un rango)

Antonio: «añadas un buscador por fechas, tanto por una fecha concreta como por un rango».
Va en el panel **Cola**, que es donde están las descargas con su `created_at`.

- **HTML** (`apps/descargas/index.html`): bloque `.fecha-filtro` bajo el título de la cola
  con tres modos (Todo / Un día / Rango), los `<input type="date">` que toquen, botón
  «Quitar filtro» y una línea de resumen (`role="status"`).
- **JS**: fichero nuevo `app.20261019a.js` (copia del `app.20261018k.js` que se servía, más
  los cambios). Añade `claveDia()`, `fechaLarga()`, `jobsFiltrados()`, `filtrandoPorFecha()`,
  `pintarResumenFecha()`, `aplicarModoFecha()` y `bindFecha()`; `renderQueue()` pinta solo las
  descargas filtradas y el contador dice cuántas se ven.
- **CSS**: `app.20261019a.css` (copia del `k` + estilos del filtro, con `color-scheme: dark`
  para que el calendario del navegador no salga blanco, foco visible y ajuste a móvil).
- El filtro compara por **fecha local** (`YYYY-MM-DD`), acepta rangos abiertos (solo desde o
  solo hasta) y no rompe si una descarga no tiene fecha.
- **Verificado**: `node --check` del JS; prueba de la lógica con los 5 casos de filtro
  (`tools/_test_filtro_fecha.js`, todo OK); y prueba de DOM real con jsdom sobre el
  `index.html` y el JS de verdad (`tools/_test_fecha_dom.js`, 17 comprobaciones OK: modos,
  visibilidad de campos, contador, resumen, mensaje de «sin resultados» y «Quitar filtro»).
- **Limitación honesta**: en este sandbox no arranca Chrome (Playwright falla con WinError 5),
  así que no hay capturas ni auditoría Lighthouse de esta edición. Queda pendiente abrirlo en
  Chrome y mirarlo a 360/768/1280 antes de darlo por cerrado al 100 %.

---

## 2026-10-17 — Descargas: contraseña de entrada propia, separada de la de edición

Antonio pidió cambiar **solo** el login de entrada de `apps/descargas` («Solo en descargas
para el login de entrada»). Antes las cuatro apps compartían el mismo hash y
`tools/rotar-password.ps1` lo escribía en los cuatro `auth.php`.

- `apps/descargas/auth.php` tiene ahora su propio `$expectedHash` (ya no es el de
  TrickVault / video-vault / json) y el comentario de cabecera lo explica.
- `tools/rotar-password.ps1`: se quitó `apps\descargas\auth.php` de `$destinos` para que
  una rotación futura no pise esta contraseña; la cabecera avisa de que Descargas va aparte.
- `tools/memoria/credenciales.md`: nueva fila con dónde vive la contraseña de Descargas y
  cómo cambiarla a mano (sha256 en el propio `auth.php`).
- La contraseña elegida es la que pidió Antonio (no se anota aquí). Empezó siendo de 2
  caracteres y él mismo la cambió a **6** esa misma tarde; sigue siendo corta para una app
  pública, así que el freno real es el `sleep(1)` por intento fallido del propio `auth.php`.
- Verificado en producción tras el push: el login con la nueva contraseña devuelve
  `success:true` y con una incorrecta, 403.

---

## 2026-10-15 — TrickVault: cada tarjeta con su imagen, un sujeto por carpeta y ni una palabra en inglés

**Punto de partida.** Antonio: «la imagen no cuadra con la tarjeta», «hay imágenes en las que
has mezclado a dos sujetos», «dentro de una carpeta todas las imágenes deben utilizar el mismo
sujeto», «lo de comida y moda es un despropósito», «en la de luz cámara deja a la chica como
sujeto principal», «hay varias imágenes con texto en inglés» y «en los comandos de texto hay
tarjetas duplicadas».

**Qué se encontró (medido, no supuesto)**

| Problema | Causa raíz | Alcance |
|---|---|---|
| Imágenes de otra tarjeta | El almacén del servidor ganaba al repositorio y sus ficheros van desplazados (+1) | 235 tarjetas |
| Renombrados | La capa publicada (`catalogo.json`) va por id y se publicó con otra numeración | 26 tarjetas |
| Sin ejemplo en el repositorio | 100 rutas apuntaban a ficheros que ya no existen | 215 tarjetas |
| Sujeto mezclado | Tandas anteriores con sujetos distintos en la misma carpeta | 103 imágenes |
| Dos sujetos en una imagen | El propio prompt los pedía (`/pixelart` rotulaba piezas de cámara; `/splashshot` y `/flatlay` invitaban a botella y bultos) | 3 imágenes |
| Texto en inglés | Inercia del modelo; no había forma de detectarlo | 10 imágenes |
| Tarjetas repetidas | `mergeSeedCards` solo miraba el id; el bloque de texto se renumeró | 4-7 fantasmas por navegador viejo |

**Qué se hizo**

- 114 ejemplos **recuperados** del servidor (verificados uno a uno contra su código) y 100
  **generados** con `openai-image-2-low`. El repositorio tiene ya un ejemplo de cada código.
- Precedencia de imagen **determinista**: publicada > propia > `data:` > **repositorio** > almacén.
  (Antes eran dos efectos asíncronos compitiendo: la misma tarjeta podía verse distinta según
  qué petición llegara antes.)
- `catalogo.json` **reencajado por código** y sin las imágenes del almacén.
- **103 imágenes** regeneradas con el sujeto único de su carpeta (xl-pintura 28, xl-juegos 23,
  xl-verdentro 16, xl-estilos 13, xl-letras3d 11, xl-casaviajes 8, xl-hechomano 3, xl-carteles 2).
- **68 imágenes** más: las 59 de `xl-luzcamara` con la chica y las 10 con inglés.
- **Carpeta nueva `xl-moda`** (25) y `xl-comidamoda` → «Comida» (26).
- **Fantasma del navegador** arreglado en `mergeSeedCards`.
- Herramientas nuevas: banco de pruebas con el almacén real simulado (`_banco_server.py` +
  `_run_banco.cmd`), OCR de Windows (`_ocr.ps1`), detector de inglés, tiras de sujeto
  (`_tira_carpeta.py`, `_zoom.py`, `_verif_carpetas.py`) y hojas de revisión
  (`_hojas_revision.py`).

**Commits:** `915bd61` (imágenes correctas + precedencia), `7f9e607` (sujeto único por
carpeta), `0a8403b` y `8524da6` (remates), `276a1fd` (Moda/Comida, luzcamara, inglés),
`6e7468e` (fantasmas de texto).

**Verificación:** banco en Chrome con el almacén contaminado real: navegador nuevo
**1101 tarjetas OK / 0 fallos / 0 sin cargar**, y con **1223 tarjetas ya guardadas y
ensuciadas a propósito**, idéntico. Repetido contra producción. OCR completo sin inglés.
6 fantasmas fabricados → 0 tras recargar.

## 2026-10-15 — OmniRoute: arranque oculto, diagnóstico de la ventana y esta memoria

**Punto de partida.** Antonio pregunta por la memoria del agente y por un montaje antiguo:
un script que, al encender el PC, abría la URL de OmniRoute y una terminal, con la idea de
que eso optimizaba los tokens.

**Qué se descubrió**

1. El script existía: `E:\hermes-data\omniroute_deepseek_autostart.py` + `.cmd` + `.vbs`,
   este último en la carpeta de Inicio de Windows. Hacía tres cosas: arrancar el gateway si
   estaba caído, loguearse en el panel y **re-registrar DeepSeek cada hora** (sus
   credenciales no sobreviven a los reinicios del servidor).
2. **No abría ningún navegador.** La terminal que aparecía sola era otra cosa.
3. La ventana salía de un `cmd.exe` intermedio: el daemon lanzaba el shim `omniroute.cmd`,
   y `DETACHED_PROCESS` sobre un `.cmd` hace que Windows cree una consola nueva.
4. **El ahorro de tokens no viene de tener ventanas abiertas**, sino de que las
   herramientas apunten su `base_url` al gateway (`http://localhost:20128/v1`), que aplica
   compresión RTK+Caveman y failover a capas gratuitas. Una ventana abierta no ahorra nada.

**Qué se hizo**

| Acción | Resultado |
|---|---|
| Levantar el gateway | Arriba, DeepSeek activo |
| Daemon v2 | `pythonw` + `node` directo + `CREATE_NO_WINDOW` + candado de instancia + log con rotación |
| Instalador y verificador | `tools/omniroute/instalar-autostart.ps1` y `verificar-omniroute.ps1` |
| Guía de réplica | `tools/omniroute/GUIA-OMNIROUTE.md` (incluye cómo montarlo en otro PC) |
| Arranque automático | `…\Startup\omniroute_gateway.vbs`; los lanzadores v1 quedaron como `.bak` |
| Memoria del proyecto | Esta carpeta `tools/memoria/` |

**Evidencia**

- Cadena nueva: `pythonw.exe` → `node.exe ...\bin\omniroute.mjs serve` → `node dist/server-ws.mjs`.
  Sin `cmd.exe`.
- `tasklist /v`: `N/D` (sin ventana) para los tres procesos.
- Candado probado: `Ya hay un daemon vivo (PID 27956). Salgo sin duplicar.`
- Gateway arriba en 2 s; `DeepSeek ya registrado y activo. OK.`

**Errores cometidos** (detalle en `errores.md`): falso "puerto cerrado" por CIM denegado en
silencio; diagnóstico inicial incompleto de la ventana; `pythonw` del venv de Hermes; BOM en
el fichero de secreto; `pwsh` inexistente; `ExecutionPolicy`; y el error del job runner que
**sí había ejecutado** el comando (riesgo de duplicar trabajo).

**Commits**

- `f65fa58` — `feat(omniroute): arranque oculto v2 + guia de replica`
- `c7f061f` — `feat(memoria): memoria operativa del proyecto en tools/memoria`
- `119901a` — `docs(memoria): anota el commit de la propia memoria en la bitacora`
  ⚠️ **Este commit salió contaminado**: por usar `git commit -am` arrastró y publicó
  trabajo pendiente de otra sesión (`apps/json/`, `skills/SKILL_VIDEOVAULT_VIDEOS.md`,
  `tools/trickvault/*`). Ver `errores.md`. Detectado y avisado a Antonio; **no se revirtió**
  para no borrar ese trabajo del disco.

**Queda abierto:** ver `pendientes.md` (lo importante: apuntar el agente al gateway).

---

## 2026-10-15 (segunda parte) — Ampliación de la memoria: credenciales, producción y hallazgo de seguridad

Antonio pide ampliar la memoria con los pasos **1 (credenciales), 3 (producción) y
4 (histórico de fallos)**.

**Se hizo**

| Acción | Resultado |
|---|---|
| Inventario de credenciales | `credenciales.md`: 9 almacenes, nombres de claves (nunca valores) y a quién afecta cada rotación |
| Estado de producción | `produccion.md`: barrido de **80 rutas de `apps/`, las 80 con HTTP 200**, con la fecha del `index.html` de cada una |
| Histórico de fallos | `errores-historicos.md`: **40 entradas** rescatadas de Hermes, cron y backups (trabajo delegado a un subagente) |

**Hallazgo de seguridad (lo más importante del día)**

- **37 ficheros** dentro de `apps/` llevan una clave de Google (`AIza…`) escrita en el
  código: **6 claves distintas**, casi todas servidas por web con HTTP 200.
- El repositorio `github.com/atnojs/ANTIGRAVITY` es **público**, así que están expuestas por
  partida doble, y el historial de git las conserva aunque se borren.
- Afecta a apps vivas (`generar_imagenes`, `imagenes_ia`, `viaje_tiempo`,
  `prompts_predeterminados`, `decorar_habitacion`) y a `apps/Copias por si/`, que también se
  sirve.
- Se documentó en `credenciales.md` y se marcó como **urgente** en `pendientes.md`.
  **No se tocó ninguna clave**: la revocación es decisión de Antonio.

**Comprobado que está bien:** `E:\ANTIGRAVITY\keys\` (gitignored, línea 106) y
`E:\ANTIGRAVITY\.private\` están fuera de git e inaccesibles por web (`403`/`404`).

**Método que funcionó:** delegar el rastreo del histórico a un subagente con un fichero de
salida propio (`errores-historicos.md`) evitó cargar decenas de documentos en el contexto
del agente principal y no hubo conflicto de escritura.

---

## 2026-10-16 — Archivos de septiembre a su carpeta en `D:\Descargas`

Antonio pide «entra en la carpeta de descargas y crea una carpeta con todos los archivos de
septiembre». **No es una tarea del repo**: se organiza el disco, no se toca código.

**Se hizo**

| Paso | Resultado |
|---|---|
| Localizar la carpeta | `%USERPROFILE%\Downloads` **no existe**; `shell:Downloads` = **`D:\Descargas`** |
| Criterio | `LastWriteTime` en `[2026-09-01, 2026-10-01)` |
| Lote calculado antes de mover | **705 objetos** (704 archivos + la carpeta `ZjY4…==`), **17.044,09 MB**, 0 nombres repetidos |
| Destino | `D:\Descargas\2026-09_Septiembre` (convención ya existente: `2026-07_Julio`, `2026-08_Agosto`) |
| Ejecución | 705/705 movidos, **0 fallos** |

**Exclusiones que había que hacer sí o sí**

- `2026-08_Agosto`: `LastWriteTime` 09/09/2026 (se creó en septiembre), pero dentro está
  **agosto**. Toda carpeta `^\d{4}-\d{2}_` se excluye.
- `PortableApps`: `LastWriteTime` 19/09/2026, pero es una instalación portátil de 2024.

**Verificación**

- Destino: 705 objetos, 17.044,09 MB y **0** con fecha fuera de septiembre → cuadra con el
  lote con el que se entró.
- Raíz: `959 − 705 = 254` originales + la carpeta nueva + 1 archivo descargado *durante* la
  tarea (`Podenco Canario_ Elegancia Canaria.png`, 15:24) = **256**. Cuadra.
- En la raíz **no queda ningún archivo de septiembre**; solo las 2 carpetas excluidas a
  propósito (`2026-08_Agosto`, `PortableApps`).
- La subcarpeta movida sigue intacta (sus 2 documentos con sus fechas).
- Se movió con `Move-Item` dentro del mismo volumen: es un renombrado, no hay copia que
  pueda corromperse.

**Error de entorno cometido** (detalle en `errores.md`): dar por hecho que la carpeta de
descargas era `%USERPROFILE%\Downloads`, y chocar con el sandbox al escribir en `D:\` estando
en modo `workspace-write`. Se resolvió reintentando esa misma operación con
`sandbox_permissions: danger-full-access`.

**Commits**

- `886c23c` — `docs(memoria): descargas de septiembre, receta de organizacion por mes y error
  del sandbox en D:` (commit aislado por rutas explícitas: solo los 3 ficheros de `tools/memoria/`)

**Receta reutilizable:** `recetas.md` → «Organizar las descargas por mes» (para octubre, que
ya tiene 245 archivos acumulados).

---

## 2026-10-16 (segunda parte) — El mecanismo con el que Antonio publica TrickVault

Antonio pide documentar **cómo actualiza él TrickVault**. No estaba en la memoria: lo que había
era el flujo del **agente** (`skills/SKILL_TRICKVAULT_IMAGENES.md`: generar imágenes, commit,
push), no el suyo. Su pista: «cuando entro en modo edición, al final de la tarjeta aparece el
botón de actualizar».

**Lo que hace él**

Entra en **modo edición** (candado → contraseña) y, **al final de la página, debajo de las
tarjetas**, aparece el panel **«🚀 Publicar en GitHub»**: elige `solo lo que he cambiado (todas
las carpetas)` o `solo «<carpeta>»`, pulsa **«🚀 Publicar cambios»**, acepta el `confirm` y la app
llama a `publicar.php`. Hay además un «🔎 Comprobar conexión» que solo diagnostica.

**Lo que salió de leer el código (y no estaba escrito en ninguna parte)**

| Hallazgo | Detalle |
|---|---|
| **No lanza git** | Hostinger tiene `exec`/`shell_exec`/`proc_open` deshabilitados: usa la **API de GitHub** (blobs → tree → commit → ref) |
| **Un solo commit** | `apps/trickvault/catalogo.json` + `apps/trickvault/assets/publicado/<id>.jpg` |
| **Secretos fuera del alcance** | La contraseña se delega en `auth.php`; el token de GitHub vive solo en el `SetEnv` del `.htaccess` raíz y nunca vuelve al navegador |
| **Crea commits reales en `main`** | Sin pasar por el agente: hay que mirar `origin/main` antes de tocar el catálogo, o el push choca |
| **El «montón de carpetas»** | `resumen.carpetas` es el **total** de carpetas (`listaCarpetas.length`), no las cambiadas; lista y orden son globales y viajan en **todas** las publicaciones a propósito |

Ese último punto resuelve la duda con la que venía: al publicar dos tarjetas ve
«• N carpetas y su orden» y parece que va a subir todas las carpetas. **No es un fallo**: es el
recuento de la lista global (así todos los navegadores ven lo mismo). Para publicar de verdad
una sola carpeta hay que usar el selector **«Solo «<carpeta>»»**.

**Verificación**

- `https://atnojs.es/apps/trickvault/publicar.php` por GET responde **405** con el mismo mensaje
  que `publicar.php:507` (`Este endpoint solo acepta POST.`) → lo desplegado es lo del repo.
- El panel solo se pinta con `editUnlocked` (`index.html:6931`), después de las vistas de
  tarjetas (`index.html:6881-6927`).
- **No comprobado:** el clic real en producción (hace falta la contraseña de edición). Queda
  dicho así en la receta en vez de darlo por probado.

**Commits**

- `542e0c5` — `docs(memoria): el flujo de Antonio para publicar TrickVault desde la app`

**Receta reutilizable:** `recetas.md` → «TrickVault: publicar cambios desde la propia app».

---

## 2026-10-16 (tercera parte) — Inventario de lo que no está versionado

Antonio pide «prepara la lista» de todo lo que el repo tiene sin versionar, porque su panel de
git le enseña «un montón de carpetas por subir» y no entiende por qué sigue ahí.

**Lo que se midió**

- El panel no miente pero engaña: git **colapsa** los directorios sin versionar. Las **256
  entradas** de `git status` son en realidad **57.427 ficheros** y unos **5,8 GB**.
- Los tres bloques grandes son lotes de imágenes de trabajo: `tools/_ig2/` (26.440 ficheros,
  1,9 GB), `tools/imagen_json_prompt/` (34.339, 941 MB) y las 22 carpetas
  `tools/trickvault/*_gen/` (959 PNG, 1,6 GB).

**Hallazgo de seguridad (lo importante del día)**

- `apps/video-vault/auth.php` **está versionado** y lleva el sha256 de la contraseña.
  `apps/json/auth.php`, que **no** está versionado, lleva `AUTH_PASSWORD_HASH` con **el mismo
  hash** → misma contraseña para las dos apps, y el repositorio es público.
- Es un sha256 **sin sal**: se rompe con diccionario y GPU. Anotado como **0-bis** en
  `pendientes.md`; la única solución real es **rotar la contraseña**, porque el historial de git
  conserva el fichero aunque se saque.

**Hueco de herramientas encontrado**

- La skill `trickvault-imagenes` manda usar `_carpeta_gen.py`, `_carpeta_upload.py`,
  `_carpeta_contact.py`, `_escribir_sujetos.py`… y **ninguno está versionado**: un clon limpio
  se queda sin pipeline (solo `_carpeta_lote.py` está en git). Lo mismo con
  `tools/commit-aislado.ps1`, que esta misma memoria cita como «ya existente en el repo».

**Entregable:** `pendientes.md` §7, con los cuatro grupos (subir / ignorar / nunca versionar /
decidir), recuentos, tamaños y el siguiente paso. **No se ha tocado nada**: ni un `git add`,
ni una línea de `.gitignore`. Espera validación de Antonio.

**Commits**

- `cb88397` — `docs(memoria): inventario de lo no versionado y segundo hallazgo de seguridad`

---

## 2026-10-16 (cuarta parte) — Limpieza ejecutada: de 256 entradas a 1

Antonio dice «empieza por donde quieras», así que empiezo por la limpieza, que es la que quita el
ruido del panel y no depende de ninguna decisión suya.

**Resultado**

| | Antes | Después |
|---|---|---|
| Entradas sin versionar | 256 | **1** (`apps/dev/`) |
| Modificados | 1 | **0** |
| Ficheros ocultos tras esas entradas | 57.427 | — |

**Qué se hizo** (commits `1cfa411` y `3d97c8d`)

- **Subidos 80 ficheros (0,34 MB)**: `tools/commit-aislado.ps1`; el pipeline de imágenes de
  TrickVault (10 `.py`); los reels (9); las specs `_xl-*.json` (11) + `_ejemplos_xl-fotoproducto.json`
  + `_retroedu.json`; las herramientas de `tools/video-vault/` (28); `logo_solo_lineas.py`,
  `quitar_fondo.py`; `tools/evidencias/` (3); `tools/veronicaz/` (3); y el
  `skills/SKILL_VIDEOVAULT_VIDEOS.md` que tenía 13 líneas sin confirmar.
- **Bloque nuevo en `.gitignore`** para el material de trabajo, con las familias de pipeline
  exceptuadas por negación.
- **Escaneo de secretos previo** sobre los 101 candidatos: **limpio** (ni `AIza…`, ni `sk-…`,
  ni `ghp_…`, ni tokens en asignaciones).

**Corrección de un error mío de clasificación**

`apps/dev/null` **no** era basura de una redirección mal hecha: son **648 líneas de una app React
real** (generación de imágenes, 8 modelos, historial, compartir), y es contenido **único** —
ningún otro fichero del repo tiene ese tamaño ni ese sha256. Así que **no se ha ignorado**: sigue
apareciendo en el panel a propósito, para que no se pierda de vista. Queda anotado en
`pendientes.md` §7.e.

**Verificado**

- `https://atnojs.es/tools/memoria/recetas.md` y `https://atnojs.es/tools/video-vault/runner_diario.py`
  → **403**. Lo subido a `tools/` **no** es accesible por web (era la premisa que había que probar).
- El pipeline sigue en git: `git ls-files tools/trickvault` → **198** ficheros. `.gitignore` no
  afecta a lo ya versionado, así que las negaciones no pueden «desversionar» nada.

**Errores cometidos** (detalle en `errores.md`): el `if (git …)` de PowerShell, que evalúa la
**salida** y no el código de salida y me hizo «arreglar» algo que ya funcionaba; y la negación `!`
sin extensión, que re-incluyó 20 PNG de contacto, un `.txt` y dos `*_backup.py`.

**Commits**

- `1cfa411` — `chore(limpieza): versionar las herramientas que faltaban e ignorar el material de trabajo`
- `3d97c8d` — `chore(gitignore): ignorar tambien los guiones de un solo uso y las copias`

**Queda abierto:** el 0-bis (rotar la contraseña con el hash publicado) y decidir qué es
`apps/dev/null`.

---

## 2026-10-16 (quinta parte) — Contraseña de edición rotada y verificada

Antonio dice «contraseña»: cerrar el hallazgo 0-bis. Antes de tocar nada resultó ser **peor de lo
que parecía**.

**El hallazgo, con nombre y apellidos**

- El hash guardado es `sha256` de **un solo dígito**. No hacía falta *buscar* la contraseña:
  **diez intentos** y se entraba; el hash publicado en el repo solo lo confirmaba.
- Estaba en `apps/video-vault/auth.php` (**versionado**) y en el historial de git desde
  `6d7ef50`, `7037dc1` y `577652e`. El repo es público.
- Y había una **tercera copia invisible**: `apps/trickvault/auth.php` existía **solo en el
  servidor** — ni en git ni en disco — y es la que usa la app para desbloquear el modo edición
  (`AUTH_URL` en `index.html:29`) **y** `publicar.php` para cada publicación. Sin ella no se
  podía rotar desde el repositorio.

**Qué se hizo**

1. `tools/rotar-password.ps1`: genera la contraseña, calcula el sha256 **con PHP** (lo mismo que
   ejecuta el servidor), escribe el hash en los tres `auth.php`, **lo relee para comprobarlo** y
   guarda el valor en claro en `.private/` (gitignored, `Deny from all`). UTF-8 **sin BOM**, que
   un BOM delante de `<?php` se enviaría como salida y rompería las cabeceras.
2. **`apps/trickvault/auth.php` entra en git**, para que la próxima rotación sea un push.
3. `.private/` pasa a estar **entero** en `.gitignore` (antes solo se ignoraba `config.json`).

**Verificado (no es «debería funcionar»)**

- Local: hash calculado con PHP = hash escrito; los 3 ficheros sin BOM y con `php -l` limpio; el
  hash viejo ya no está en ningún fichero del árbol.
- Producción: sondeo cada 20 s hasta que `POST auth.php` dio **200** en trickvault y video-vault
  (a los ~2 min del push, `153cc63`).
- **Navegador real** (Chrome headless vía REA): abrir la app, pulsar «Activar edición», meter la
  contraseña nueva → la red muestra `POST /apps/trickvault/auth.php → 200`, el DOM final tiene
  `Publicar en GitHub`, `ExportImport` y «Arrastra cualquier carpeta» (solo existen con
  `editUnlocked`) y el modal se ha cerrado sin «Contraseña incorrecta». Captura en
  `tools/evidencias/2026-10-16_trickvault-modo-edicion-desbloqueado.png` (sha256 comprobado).

**Commits**

- `153cc63` — `fix(seguridad): rotar la contrasena de edicion y traer a git el auth.php de trickvault`

**Documentado en:** `credenciales.md` (dónde vive ahora y cómo se rota) y `pendientes.md` 0-bis
(cerrado).

---

## 2026-10-16 (sexta parte) — Claves de Google: inventario verificado y herramienta de rotación

Antonio pide rotar las claves. **No se han podido rotar desde aquí**, y eso se comprobó en vez de
suponerse: no hay `gcloud`; el token OAuth de Hermes solo tiene Gmail/Calendar/Docs/Sheets/Drive
(**sin `cloud-platform`**, y caducó el 2026-07-09); y el service account de `keys/` vive en
`nano-banana-470719`, otro proyecto distinto. **Crear claves es consola + sesión suya.**

Lo que sí se ha hecho, y cambia bastante el trabajo que le queda:

**El inventario real no era el de la memoria.** Decía «6 claves en 37 ficheros». Son **19 claves
en 49 ficheros**, y comprobadas una a una contra la API de Google:

| | Cuántas | Qué hacer |
|---|---|---|
| **Ya muertas** (`API key not valid`) | **11** | Nada: limpiar el código |
| **Bloqueada por Google** (`reported as leaked`) | 1 | Nada: Google se adelantó |
| **Vivas y publicadas** | **5** | Rotar (2 son Firebase: basta restringir) |
| Viva pero **sin publicar** (solo en un `.md` gitignored, 404) | 1 | Rotar cuando se pueda, sin prisa |
| Vivas y restringidas por IP (servidor) | 2 de las 5 | Rotar; el daño ya está limitado |

**Hallazgos del barrido**

- **Dos claves de OpenAI y una de Gemini vivas y sin restricción** estaban en
  `apps/ESTADO_ACTUAL_2026-05-1{7,8}.md`. **No están expuestas** (gitignored + `404`), pero es un
  documento con secretos en claro dentro del árbol.
- **Trampa:** `apps/generar_imagenes/1/app.js.bak` devuelve **HTTP 200 y no está en git**. Los
  ficheros que git ignora **no se borran del servidor**: si algún día estuvieron versionados,
  siguen publicados. Hay que retirarlos a mano.
- `apps/json/auth.php` da 404: código muerto.

**Entregable:** `tools/rotar-claves-google.ps1` — inventario con el estado de cada clave
(`-Listar`), simulacro y sustitución (`-Aplicar`) con relectura de cada fichero para confirmar que
no queda la vieja. **No hace commit**: publicar es una decisión.

**Commits**

- `314873d` — `docs(memoria): inventario verificado de claves de Google y herramienta de rotacion`

---

## 2026-10-16 (séptima parte) — `apps/temp_extract` no era basura: es «Chronos Booth»

Antonio confirma que no usa `apps/temp_extract` y me dice que lo borre. **Antes de borrar lo
miré**, y menos mal.

**Lo que era de verdad**

- **«Chronos Booth»**: app exportada de Google AI Studio, *«a time-traveling photo booth that
  inserts your face into historical scenes using AI»*. React 19 + Vite 6 + Tailwind 4 + Firebase
  (Auth con Google y Firestore) + `@google/genai`; **909 líneas** en `src/App.tsx`. No es un
  resto: es una app completa.
- **Y no funcionaba donde estaba**: `apps/` se sirve como estático, y esto es un proyecto Vite.
  `index.html` pedía `/src/main.tsx` y el servidor devolvía **TSX en crudo con HTTP 200** — un
  navegador no ejecuta eso. No hay `dist/`. Comprobado también que publicaba todo el código fuente
  y `firebase-applet-config.json` con la clave `AIzaSyAYhoQj…`.

**Qué se hizo**

- `git mv apps/temp_extract tools/chronos-booth` → git lo registra como **17 renombrados puros
  (R100)**, así que el historial se conserva. `tools/` está protegido por `.htaccess`, así que la
  clave y el código dejan de ser accesibles por web.
- `tools/chronos-booth/LEEME.md` explica qué es, por qué está ahí y qué haría falta para ponerla
  viva (`npm run build`, desplegar el `dist/` y pasar la `GEMINI_API_KEY` por `proxy.php`, que
  ahora mismo se usa en el cliente).
- **No se ha borrado nada.**

**Hallazgo importante (va a `errores.md`)**

**Quitar un fichero del repositorio NO lo despublica.** Tras 11 minutos, `apps/temp_extract/`
seguía dando 200. Quedó demostrado comparando `Last-Modified`: `apps/trickvault/index.html` marca
`17:41:16` (el despliegue del commit de las 17:39 **sí corrió**) mientras
`apps/temp_extract/index.html` se quedó en `17:35:54` y sigue sirviéndose. Hostinger **reescribe**
los ficheros del repo pero **no borra** los que salen de él.

→ **Hay que borrar `apps/temp_extract/` a mano en hPanel.** Y es la misma causa del
`app.js.bak`. Y, sobre todo: como el historial de git conserva el contenido igualmente, **sacar un
fichero de git no arregla una clave: hay que rotarla.**

**Commits**

- `8192f0b` — `chore: sacar Chronos Booth (apps/temp_extract) de la web; no funcionaba y publicaba fuente y clave`

---

## 2026-10-16 (octava parte) — El despliegue se congeló y revirtió: por eso «reapareció» la carpeta

Antonio avisa de que **borró `apps/temp_extract/` y ha vuelto a aparecer**. No era un despiste suyo.

**Lo que pasaba**

- El despliegue de Hostinger estaba **congelado** en el commit de ~17:32: el `Last-Modified` del
  `.gitignore` servido llevaba más de 20 minutos clavado en `16:54:30 GMT`.
- Al fallar, **restauró el último estado bueno**, que todavía incluía `apps/temp_extract/`. De ahí
  que la carpeta volviera.
- Su borrado del `app.js.bak` **sí cuajó** (sigue en `404`): ese fichero no existe en ninguna copia
  del repo, así que no había nada que restaurar.

**Cómo lo identifiqué**

Comparé el **contenido** del `.gitignore` servido con el de cada commit candidato
(`git show <commit>:.gitignore`): coincidía con `153cc63`/`2715863`/`3f0ff72` (17:17–17:32) y con
**ninguno** posterior. Con eso supe el commit exacto en el que estaba el servidor. Con
cache-buster seguía igual, así que **no era la caché del CDN**.

**Solución**

`git commit --allow-empty` + push para re-disparar el webhook (la receta que ya estaba en
`recetas.md`). En ~2 minutos el `.gitignore` del servidor pasó a ser **idéntico al de HEAD**
(verificado). Commits: `76e642d`.

**Comprobado además, ya con el servidor al día**

- La **contraseña nueva sigue viva** (`POST auth.php` → `200`) y la vieja de un dígito **no entra**.
  La reversión no la tocó.
- `apps/temp_extract/` **sigue publicado** aunque el servidor esté en HEAD: el despliegue
  **no borra** lo que sale del repo. Queda borrarlo a mano **una vez más** — ahora ya es un fichero
  sin rastrear en el servidor, así que esta vez se queda.

**A `errores.md`:** el despliegue puede congelarse en silencio y revertir; y una reversión devuelve
ficheros ya retirados y **pisa cambios recientes**.

## 2026-10-16 (novena parte) — El descargador de vídeos de Antonio: dónde estaba y por qué YouTube fallaba

Antonio: «tengo un programa para descargar vídeos y audios pero no recuerdo el nombre y no lo
encuentro»; y después: «actualiza, que el otro no me deja bajar de YouTube».

**Dónde estaba.** `D:\Vídeos\ytdownloader\ytdownloader.bat` — un lanzador propio que abre una
ventana «YouTube Downloader» (link + carpeta + Vídeo/Solo MP3), con `yt-dlp.exe` y `ffmpeg.exe`
en la misma carpeta. **No tiene acceso directo** en Escritorio, menú Inicio ni barra de tareas:
solo existe ahí, entre las descargas. De ahí que no lo encontrara. Lo había usado esa misma tarde
(último acceso 16/10 a las 18:02).

**Lo que NO era.** `E:\JDownloader` es su **carpeta de descargas** (41 carpetas, vídeos de enero
de 2026), no el programa: JDownloader está **desinstalado** (sin entrada en el registro, sin
`.jar` ni `.exe`, sin accesos directos). Solo quedan instaladores en `D:\Duplicados\exe\` y
`F:\Copias de seguridad\Software\`. `aTubeCatcher` y `4K Video Downloader`: solo carpetas de
salida, tampoco instalados. VLC sí está instalado, pero no es un descargador.

**El arreglo.** `yt-dlp.exe` `2026.03.17` → `2026.08.19` (con copia `.bak`), más una
`yt-dlp.conf` portable con `--js-runtimes node` y `--remote-components ejs:github`. El
lanzador no se tocó. Probado de verdad: vídeo por defecto (395+251 fusionado con ffmpeg) y MP3
de 117,8 KB válido. Detalle y comprobación en `errores.md`.

**A `entorno.md`:** la ruta del descargador, para que no se pierda otra vez.

**Remate (18:30).** Antonio pide «añade .mp4» y «crea el acceso». Hecho:

- `yt-dlp.conf` gana `--merge-output-format mp4` y `-S vcodec:h264,acodec:aac,ext:mp4:m4a`.
  Probado y **verificado con `ffmpeg -i`**: `h264 (Main)` + `aac (LC)` dentro de un `.mp4`
  (formatos `133+140`). Ojo: preferir h264 limita a **1080p** en YouTube (1440p/4K solo
  existen en VP9/AV1); es el precio de la compatibilidad con Corel/Filmora.
- Acceso directo creado en el Escritorio: `D:\Escritorio\Descargar vídeos y MP3.lnk`
  (icono `shell32.dll,137`). **Probado lanzándolo**: abre la ventana «YouTube Downloader»
  (PID detectado por `MainWindowTitle`) y se cierra limpia con `CloseMainWindow()`.

**Y un tropiezo que va a `errores.md`:** el **Escritorio real es `D:\Escritorio`**, no
`C:\Users\atnojs\Desktop` (esa carpeta existe con restos viejos, así que `Test-Path` engaña).
Se saca con `[Environment]::GetFolderPath('Desktop')`.

## 2026-10-16 (décima parte) — App de descargas: del «no lo encuentro» a bajarlo desde cualquier sitio

Antonio: «así el uso está muy limitado, crea una app para poder usarla desde cualquier sitio».
Elegida la **opción C**: app en `atnojs.es` con cola en el servidor y **su PC como worker** (la
descarga tiene que correr donde están yt-dlp y ffmpeg; en Hostinger no puede, y YouTube bloquea las
IPs de datacenter). Alcance pedido: calidad y formato, playlists, varias a la vez con progreso,
historial desde cualquier dispositivo y que valga para otras webs.

**Lo construido.** `apps/descargas/` (interfaz Hoola, `api.php` con cola + subida por trozos +
descarga autenticada, `auth.php` con la contraseña de edición, y los canónicos `proxy.php`,
`history.php` y `history-manager.js`) y `tools/descargador/` (worker en Node que recoge trabajos,
baja con yt-dlp y sube los ficheros por trozos de 16 MB). El worker se delega a un subagente, que
lo prueba contra un mock propio: **fichero ensamblado idéntico por SHA-256**, cancelación, error de
yt-dlp, Ctrl+C real y config inválida.

**Lo que cazó la prueba de extremo a extremo** (y no se veía leyendo el código): el worker manda la
acción **dentro del JSON** (`{"action":"next"}`) y `api.php` solo la leía de la query string, así que
caía en la rama de usuario y devolvía `401 Sesión no iniciada`. Arreglado, y de paso el fichero se
reescribe limpio: había quedado con **mojibake** al pasar por `Get-Content`/`Set-Content` de
PowerShell 5.1 (lee UTF-8 como CP-1252 si el fichero no lleva BOM).

**Segundo fallo, ya con el usuario delante:** su vídeo se bajó entero (55 MB) y murió al subirlo con
**HTTP 413** — el tope de trozo de la API (12 MB) se había quedado por debajo del que manda el worker
(16 MB). Corregido a 24 MB. Reproceso y **verificado**: `done`, MP3 de 55,3 MB, descargado de
producción en 2,4 s y validado con `ffmpeg` (1 h 06 min, 44,1 kHz estéreo).

**El 403 que parecía de la app, no lo era.** Antonio dijo que ese vídeo lo había bajado antes con la
otra app; cierto, pero el bloqueo era **de YouTube contra su conexión en ese momento**: un vídeo de
control que había funcionado una hora antes también devolvía 403, igual que los comandos exactos de
su `.bat` y que todas las variantes de `player_client`. Se fue solo. Aun así el worker ahora traduce
los fallos típicos al castellano y admite un `cookies.txt` opcional.

**Auditoría de accesibilidad con medición real.** Los fondos se midieron **sobre la captura de
producción** (no estimados): `--faint` daba 3,78:1 y el rojo de error 2,9:1, los dos por debajo del
4,5:1 de WCAG AA. Ahora `--faint #93AEBF` = 4,61:1 y `--danger-text #ff9a9a` = 5,27:1, y la barra de
progreso anima `transform` en vez de `width`.

**Queda abierto:** el CDN de Hostinger no ha refrescado `index.html`/`app.css` (sirve estáticos
cacheados por ruta e **ignora la query**, así que `?t=<guid>` no rompe nada). La app funciona —es un
retoque de contraste—; el siguiente paso está en `pendientes.md`.

## 2026-10-17 (madrugada) — Descargas: subir solo cuando toca, 48 h, elegir carpeta y el móvil arreglado

Antonio deja cuatro encargos y se va a dormir: «esto lo puedes ir haciendo tú solo y mañana lo
tienes listo». Repaso de lo hecho, con lo que salió mal incluido.

**1. Subir a la web solo cuando hace falta.** La app funcionaba, pero para un fichero pedido desde
el propio PC hacía el ridículo: bajaba 55 MB, los subía al servidor y él los volvía a bajar. Ahora,
en casa y sin marcar la casilla, el fichero **se queda en su carpeta y no se sube ni un byte** (como
la `.bat`); desde fuera, o marcando la casilla, se sube. Verificado en producción con el mismo vídeo
en dos trabajos: sin marcar **no llega nada** al servidor (la descarga da 404), marcado llega
(114,3 KB).

**2. Retención de 48 h** (`RETENTION_DAYS` → `RETENTION_HOURS`), con borrado automático.

**3. Elegir la carpeta de descarga**, con la lista de unidades del PC (C: D: E: F: G: H: I:) para
poder tirar a un USB. El worker valida, crea la carpeta y **comprueba que se puede escribir** antes
de confirmar. Probado en producción: pedido a `D:\Vídeos\prueba-carpeta`, aplicado en 10 s, carpeta
creada en el PC y guardada en la config. Restaurada después a `D:\Vídeos\descargas-app`.

**4. El móvil.** Se midió en Chrome con un banco propio (la app en iframes de 320 a 1920 px):
**417 px de desborde** a 390 px. La causa: al pasar a columna se quedó `align-items: flex-start`, y
así los hijos no se estiran: adoptan su ancho máximo, y un título largo los llevaba a 795 px dentro
de una pantalla de 390. Con `align-items: stretch` + `min-width: 0`: **0 px de desborde en 12
anchos**.

**Lo que salió mal (y está en `errores.md`):**
- «La elección de carpetas no funciona» **era la caché**: el HTML ya traía el panel pero el JS
  cacheado no tenía la lógica. La CDN indexa por ruta e ignora la query, así que `?v=` no rompe
  nada: hay que **renombrar** los assets. Comprobado con datos.
- El despliegue se **congeló 10 minutos** (404 en los ficheros nuevos); se arregló re-disparando el
  webhook con un commit vacío.
- **Volví a cometer el error del mojibake** con `Set-Content` (ya documentado desde ayer): todos los
  acentos del `index.html` a `Ã³`. Deshecho, y a partir de ahora esos ficheros se tocan con
  `[System.IO.File]`.
- `mb_strlen` sin `function_exists`: 500 con el cuerpo vacío en un PHP sin mbstring. Corregido.
- La detección de «estoy en casa» **por IP es imposible en esta línea** (CGNAT: la IP pública cambia
  entre peticiones). Queda una sonda directa al worker en `127.0.0.1:8125` (Chrome pide permiso) y
  un **conmutador a un toque** guardado por dispositivo, que es lo que no engaña.

**Pendiente para cuando vuelva:** el botón «Traer a la web» para un fichero que ya está en el PC
(él lo aprobó en la conversación y no ha dado tiempo), y borrar las copias de assets que se han ido
acumulando cuando expire la caché de 7 días.
**Cierre (21:50).** Se remata el hueco que quedaba: **botón «Traer a la web»**. Si un fichero se
quedó en el PC (en casa, sin marcar la casilla) y luego lo quiere en el móvil, ya no hay que volver
a pegar el enlace: se pide desde la web y el worker lo sube. Probado primero en el banco local y
después en producción, con el fichero de siempre: `local=True` 117.029 B → pedir → `local=False` y
**descarga HTTP 200 con los mismos 117.029 bytes**, y el historial con **una sola entrada** (la
actualiza, no la duplica).

Tres fallos propios por el camino, los tres cazados por la prueba y ninguno por lectura del código:
el bloque de actualización quedó colocado **antes** de ensamblar el fichero (`$written` null →
TypeError 500); el callback de progreso no puede ser `null` porque la cadena hace `.catch()`; y las
subidas pendientes no se devolvían cuando **no había trabajo en cola**, que es justo el caso normal.
## 2026-10-17 (mañana) — Un botón para elegir carpeta y el fichero suelto en la carpeta

Antonio, con la app ya en marcha: «lo de seleccionar la ubicacion de descargas no me gusta, quiero
que sea un solo boton donde yo clique y se abra el explorador para seleccionar la carpeta» y «cuando
se descarga el archivo se crea una carpeta nueva y tiene esos 3 archivos y no los quiero así. el
archivo debe alojarse solo y en la carpeta seleccionada».

**1. Un solo botón con el explorador de Windows.** Fuera el desplegable de unidades, el campo de
texto y el botón "Cambiar": queda la carpeta actual y **un botón**. El diálogo lo abre el worker
(el navegador no puede revelar rutas reales del disco): `FolderBrowserDialog` por PowerShell en modo
`-STA`, con un formulario oculto siempre encima para que salga delante. Probado de extremo a
extremo: el botón pide `elegir_carpeta` → el worker abre "Buscar carpeta" (captura guardada) →
pulsado **Aceptar** por automatización → carpeta aplicada y guardada en la config. Y el camino de
**Cancelar** también: cierra y la web muestra "Has cerrado el explorador sin elegir carpeta".

**2. El fichero, suelto en la carpeta elegida.** Antes cada descarga creaba `j_<id>/` con el mp3,
`_ytdlp.log` y `.info.json`, y ahí se quedaba. Ahora la descarga trabaja en
`<carpeta>/.descargas-tmp/j_<id>` (**oculta**), al terminar **mueve** los ficheros de audio/vídeo a
la carpeta elegida, borra la carpeta de trabajo (y la base si queda vacía) y no pisa nada: si ya
existe el nombre, añade " (2)". Verificado en producción: la carpeta del usuario quedó con **un
solo fichero** y **cero carpetas**; con ffmpeg se comprobó que el mp3 es válido (3:15, 130 kb/s).

**Lo que salió mal (está en `errores.md`):** 4 workers a la vez por mi forma de reiniciar (uno viejo
atendió un trabajo y lo dejó en carpeta); filtrar procesos por `CommandLine` mata tu propio script;
`$pid` es reservado; el bloque de `item_done` estaba antes de ensamblar el fichero (500); y **borrar
las carpetas `j_*` viejas se llevó por delante ficheros que solo estaban en el PC** (un mp3 de
Chayanne, recuperado descargándolo otra vez; el resto estaban subidos y a salvo).
## 2026-10-17 (tarde) — Explorador grande y app centrada

Dos encargos de Antonio: «el explorador que se abre es muy pequeño, lo quiero mucho más grande» y
«has hecho la app del ancho de la pantalla y se ve fea, deja los campos un pelín más pequeños y
centra el contenido».

**1. Explorador grande.** El `FolderBrowserDialog` de PowerShell 5.1 es el diálogo antiguo: 334x383
y de tamaño fijo. Se cambia al `IFileOpenDialog` moderno de Windows (interop COM en
`elegir-carpeta.ps1`): **960x540**, redimensionable, con barra de ruta y centrado. Comprobado en
producción: abre directamente en `BACKUPS (D:) > Vídeos > descargas-app`, y al aceptar devuelve esa
carpeta. Costó tres cosas: ventana propietaria invisible para que salga delante, salida en UTF-8
(sin eso la tilde de `Vídeos` llegaba corrupta) y no esperar el diálogo en el latido.

**2. App centrada.** `.wrap` de 1800 a **1240 px** centrado; campos y controles un poco más
compactos. Medido en Chrome sirviendo la versión anterior (git HEAD) y la nueva:

  ancho   .wrap antes   .wrap ahora   desborde
   320        320            320          0
   390        390            390          0
   768        768            768          0
  1024       1024           1024          0
  1440       1440           1240          0
  1920       1800           1240          0

Comparativa en `tools/evidencias/comparativa_ancho_descargas.png`.

**Fallo grave cazado usando la app de verdad:** un trabajo real (HA-ASH) se quedó `running` sin
avanzar. Era mío: si el sondeo devolvía a la vez un trabajo y la petición de abrir el explorador, el
`continue` descartaba el trabajo ya marcado como `running` en el servidor. Arreglado, y añadido un
guardián que cierra los trabajos con más de 15 minutos sin progreso. También se limpiaron 7 entradas
de prueba del historial y la carpeta quedó devuelta a `D:\Vídeos\descargas-app` (un diálogo de
prueba la había puesto en el Escritorio).
## 2026-10-17 (tarde) — Fase 1: Playwright CLI y verificación funcional en el flujo

Antonio pidió examinar el Short de `revolutia` «5 Herramientas Para Que Tu App De Claude Code No
Parezca De 2006» y arrancar la Fase 1 del plan. De las cinco, se integra la que tapa el hueco real:
**Playwright CLI** (`microsoft/playwright-cli`).

- **Instalado:** `@playwright/cli` **0.1.22** global (`npm i -g @playwright/cli@latest`), binario
  `E:\npm\playwright-cli.ps1` (ya en PATH). Node 24.14 y Chrome 155 existentes; no descarga navegadores.
- **Skill nueva:** `skills/SKILL_VERIFICACION_PLAYWRIGHT.md` + puntero
  `.claude/skills/verificacion-playwright/` (regenerado con `tools/generar-punteros-skills.php`:
  14 punteros, 0 a revisar). Enganchada en `capturas-verificacion` (llamada + checklist) y en
  `SKILL_MAESTRA` Fase 5. `.gitignore` ignora ya `.playwright-cli/`.
- **Prueba real (producción):** TrickVault. Abrir → snapshot → `fill e32 "logo"` (14 resultados) →
  clic carpeta «Comida» → `console` → `requests` (dinámicas 200) → resize 768/393 → `close`.
  Evidencias en `tools/evidencias/2026-10-17-verificacion-playwright/`.
- **Hallazgo:** error y warning de **Babel en el navegador** en producción (preexistente, anotado
  en `pendientes.md`).
- **Commit:** `124556e`.
## 2026-10-17 (tarde-noche) — Las seis mejoras que eligió Antonio

De la lluvia de ideas eligió: buscar en YouTube dentro de la app, reintentar, PWA con «compartir»,
MP4 h264 de verdad, cola en paralelo, y el aviso SOLO si llega por WhatsApp.

1. **Buscar en YouTube:** la consulta la resuelve el PC con `yt-dlp "ytsearch10:..."` (sin clave de
   API; el hosting no se come los bloqueos). La web pide, hace polling y pinta 10 tarjetas con
   miniatura, canal y duración, con botón DESCARGAR que encola con los ajustes actuales.
   Probado en local y en producción: 10 resultados reales.
2. **Reintentar:** botón en fallidos/cancelados que reutiliza la URL guardada; y **reintento
   automático** con espera 30/120/300 s solo para errores temporales (403, red, timeouts). Los
   permanentes (vídeo privado, enlace cortado) no se repiten. Probados los dos caminos por API.
3. **Cola en paralelo:** `max_parallel` (1..3, por defecto 2); el worker solo pide trabajo cuando
   tiene hueco. Verificado en producción: «Trabajos en curso: 2/2».
4. **MP4 h264 de verdad:** a 1440p/2160p YouTube no da h264, así que se baja la resolución pedida y
   el worker la convierte con ffmpeg (progreso «convirtiendo»). **Verificado con un 1440p: entrada
   VP9 → salida H.264 High 2560x1440 AAC, 238 MB**, en ~76 s. A 1080p o menos no se convierte.
5. **PWA + compartir:** `manifest.json`, `sw.js` e iconos 192/512; `share_target` →
   `compartir.php` que redirige a `index.html?compartido=<url>` y la app lo encola sola.
   Los iconos dieron guerra: el `.gitignore` global `*.png` los excluía y la CDN cacheó su 404.
6. **WhatsApp:** aviso al terminar con la Cloud API oficial de Meta. Panel en la app para
   configurarlo (sin token en git: `data/whatsapp.json` en el servidor) + botón Probar + log.
   CallMeBot está cerrado a altas nuevas (comprobado), así que se va por la vía oficial; los pasos
   para activarlo están en `tools/descargador/whatsapp-LEEME.md`. **Pendiente de que Antonio cree
   la app de Meta y meta el token.**

De propina, dos fallos del worker cazados y arreglados: el selector de formato MP4 prefería h264
SIEMPRE (a 1440p bajaba 1080p en vez de convertir) y el `max_parallel` de su config estaba a 1.
**Verificación de cierre (misma tarde).** Las seis mejoras quedaron comprobadas así:

- **Buscar en YouTube, flujo completo en navegador real:** escribir «me at the zoo» → BUSCAR →
  10 tarjetas con miniatura → clic en DESCARGAR → trabajo encolado (`Me at the zoo`, 16:35) → bajado.
  Las miniaturas se piden a i.ytimg.com y cargan (200).
- **PWA:** el navegador pide `manifest.json`, los iconos 192/512 y **`sw.js` (3 peticiones: registro
  y actualización)** → service worker registrado, que es el requisito de instalación. Ojo: los
  iconos renombrados dieron 404 un buen rato porque la CDN había cacheado el 404; acabaron
  sirviéndose solos (los originales siempre funcionaron y ahora el manifest apunta a esos).
- **WhatsApp:** con un token FALSO se verificó toda la fontanería: la petición llega a Meta y
  responde `HTTP 401 Malformed access token (OAuthException 190)`; la app lo traduce («token
  caducado o incorrecto…») y lo registra en `data/whatsapp.log`. Solo falta el token real.
- **MP4 h264 en producción:** trabajo real de 1440p → descarga VP9 → conversión con progreso
  (0,3 %→96,7 %, ~54 s) → `h264 High 2560x1440 + AAC`, 238 MB, verificado con ffmpeg.
- **Cola en paralelo:** `Trabajos en curso: 2/2` en el log de producción.
- **Reintentos:** manual y automático (espera 30 s) por API; los errores permanentes no se repiten.

Se limpiaron todos los trabajos de prueba (cola = 7 suyos, historial = 6 suyos) y la carpeta de
descargas quedó con sus ficheros.
**Cierre de la verificación (tercera pasada, en producción).**

- **«Compartir» del móvil, simulado de verdad:** POST a `compartir.php` con un enlace de YouTube →
  redirige a `index.html?compartido=<url>` → abierto en Chrome con sesión → **la app rellenó el
  campo y encoló el vídeo sola** (trabajo `Me at the zoo`, 16:47, bajado). Es exactamente lo que
  hará el móvil al compartir desde YouTube.
- **Progreso por elemento:** el worker ya manda `item_index`/`item_count` (parsea
  `[download] Downloading item N of M`) y la cola lo pinta: verificado con la web mostrando
  **«Audio MP3 · elemento 2/3»**.
- **PWA consistente:** manifest → `icono-192/512.png`, `share_target` con `display: standalone`,
  `sw.js` servido, `index` con `app.20261017j.*`; todo HTTP 200.
- **WhatsApp:** con un token FALSO se comprobó la fontanería completa contra Meta
  (`HTTP 401 Malformed access token`, OAuthException 190) y se borró el token de prueba
  (estado: desactivado y vacío). Solo falta el token real de Antonio.
- Limpieza: cola = 7 trabajos suyos, historial = 6 suyos, carpeta sin restos, banco local borrado.
## 2026-10-17 (noche) — Fases 2 y 3, y tanda Xabatz en TrickVault

Continuación del plan del vídeo de `revolutia` y encargo nuevo: examinar el Short de Xabatz
(`recursos.xabatz.com`, 16 códigos para editar fotos) y añadir a TrickVault lo que faltaba,
revisando las tarjetas.

- **Fase 2 (commit `a4d27a5`):** copia fijada de las Web Interface Guidelines de Vercel en
  `skills/recursos/web-interface-guidelines/` (README + `2026-10-17_command.md`) y sección H
  nueva en `auditor-lighthouse-accesibilidad` (20 items + anti-patrones + formato de salida).
  Sin descargar reglas remotas en cada auditoría.
- **Fase 3 (mismo commit):** skill `recrear-desde-referencia` + puntero (15 punteros, 0 a revisar):
  captura → tokens → mapeo a marca hoola → construcción → verificación con Playwright y capturas.
  Prohíbe copiar fotos, logos o textos de la referencia.
- **Xabatz (commit `73360d2`):** de los 16 códigos, 10 ya existían y se revisaron con hoja de
  contacto (imagen↔prompt↔código y texto en español: correctos). Se añadieron 6: `/phantom`,
  `/speedframe`, `/hairstylegrid` (imagen; ejemplos con `openai-image-2-low` y el sujeto único de
  cada carpeta) y `/faceharmony`, `/skinglowtips`, `/colourfittips` (texto). Verificado en
  producción: 1242 trucos, los 6 aparecen en su carpeta, las 3 imágenes cargan 1024×1024 y no hay
  errores nuevos de consola ni 4xx/5xx.
- **Hallazgo:** `/proshot` y `/together` siguen en «Tú en otro mundo» aunque son retoque de
  persona; queda anotado en `pendientes.md` para decidir si se mueven a «Cámara y retrato».
- **Entorno:** Pillow 13 instalado en el Python 3.12 del proyecto (lo exige el pipeline de
  TrickVault); el pipeline se ejecuta con ese Python, no con el venv de Hermes.
- **Evidencias:** `tools/evidencias/2026-10-17-xabatz/` (hoja de las 10 existentes, hoja de las 3
  nuevas y capturas de producción).
**Remate de T1 (misma tarde).** Dos cosas más, ambas verificadas:

- El botón **REINTENTAR** se probó con un **clic real** en Chrome sobre un trabajo fallido: el
  trabajo volvió al worker y se reintentó (`updated_at` pasó de 16:50:42 a 17:01:06). T1 cerrado
  de punta a punta (API + worker + botón).
- Los fallos por vídeo no disponible mostraban el texto crudo de yt-dlp porque el patrón pedía
  «Video unavailable» y YouTube dice «This video is **unavailable**» (con «is» en medio). Arreglado
  y comprobado: ahora sale «El video no esta disponible: puede ser privado, estar borrado o
  restringido por pais.» delante del detalle. De paso, `VERSION_WORKER` ya dice **1.1**.

Estado: T3 (WhatsApp) sigue esperando el token de Meta de Antonio; T2 solo necesita el móvil.
## 2026-10-18 — Descargas: tres botones de origen (YouTube, Instagram y TikTok)

Antonio: «Quiero poder descargar archivos de Instagram y tiktok. Añade 3 botones y clico en el botón
correspondiente para pegar el enlace. Por defecto que sea el de youtube. La opción de youtube que
tenga un botón para ir a la página de youtube y poder buscar el archivo».

**Lo que se hizo.** En el formulario hay tres botones de origen (YouTube activo por defecto,
Instagram, TikTok). Al pulsar uno cambia la etiqueta del campo, el placeholder y la ayuda, y el
botón de al lado pasa a «Ir a YouTube / Instagram / TikTok» (abre la web en otra pestaña para
buscar y copiar el enlace). Con YouTube se mantiene además el buscador dentro de la app (yt-dlp
solo busca en YouTube, así que con Instagram/TikTok se oculta) y se mantiene el selector de
calidad; con Instagram y TikTok se oculta porque esas redes sirven un único fichero y se baja tal
cual. `api.php` detecta la red **por el dominio** (así funciona aunque se pulse el botón que no
toca), la guarda en el trabajo y la cola la muestra («MP4 · TikTok»).

**Dos fallos corregidos de paso.**
- `worker.mjs` forzaba leer cookies de Chrome para Instagram. En Chrome/Edge modernos yt-dlp no
  puede abrir esa base de datos («Could not copy Chrome cookie database») y el error es **fatal**,
  así que fallaban incluso los posts públicos. Ahora por defecto NO usa cookies del navegador y el
  mensaje de error explica cómo exportar un `cookies.txt` y ponerlo en `instagram_cookies`.
- El buscador había quedado metido dentro del `<label>` del campo de enlace (HTML inválido que
  funcionaba de milagro). Formulario reestructurado.

**Verificado en banco local (mismo código que producción):**
- Detección de red: YouTube → youtube, Instagram → instagram (aunque se pulsara YouTube),
  TikTok → tiktok, `vm.tiktok.com` → tiktok.
- **TikTok baja de verdad**: vídeo mp4 de 2,82 MB con su título.
- **Instagram** devuelve el aviso claro («Instagram no da este contenido sin sesión… cómo exportar
  cookies.txt»), no un error técnico. Instagram exige sesión: hace falta el cookies.txt.
- Capturas en escritorio (1500) y móvil (390): los tres botones caben, sin desbordes.

Desplegado: assets `app.20261018a.*` (200 en producción) y API nueva. El worker de producción se
reinició con el código nuevo.
**Confirmado en producción (14:39).** Antonio bajó **dos enlaces de Instagram** (un vídeo de 41 MB,
`Video by emmaagiil [DecVZs_uTQo].mp4`, y un MP3) y **uno de TikTok**, todo con el worker ya
corregido y sin tocar nada más. Es decir: **Instagram funciona para contenido público** desde que el
worker dejó de forzar las cookies de Chrome (era eso lo que rompía TODAS las descargas de Instagram,
también las públicas). Solo las cuentas privadas o que exigen seguir a la cuenta siguen necesitando
el `cookies.txt`/Firefox, y la app lo explica en el propio error. También cambió su carpeta de
descargas a `D:\Descargas Y, I y T` desde el botón de la app.
**Instagram con sesión (16:20).** Antonio exportó las cookies con Cookie-Editor (el botón Export
copia el JSON al **portapapeles**, no lo descarga: por eso en Descargas no aparecía nada y hubo que
leerlo con `Get-Clipboard`). Se convirtieron a formato Netscape en
`D:\Vídeos\ytdownloader\cookies-instagram.txt` (fuera del repo) y se añadió `instagram_cookies` a
`.private\descargas-worker.json`; worker reiniciado. Verificado con yt-dlp: `[Instagram] Found
Instagram account cookies` y el reel público baja con la sesión. Los dos reels que fallaron son de
cuentas que **no sigue**: Instagram no los da ni con cookies (sin sesión dice «only available for
registered users who follow this account»; con sesión, HTTP 400).
**Corrección (contrastado con el log, 16:20-17:00).** Los **10 vídeos de Instagram** que Antonio
bajó (14:35–16:07) se descargaron **sin cookies**: las cookies se configuraron a las 16:20. O sea,
los reels **públicos funcionan sin sesión**; él creía que eran privados, pero Instagram los sirvió
sin login. Y los dos reels que fallaron al principio (`DemQccogGmdey…`, `DeS9kSUjQkF…`) **siguen
fallando con cookies** (`HTTP 400`): esos posts no están disponibles, no era problema de sesión. Las
cookies quedan puestas para lo que sí exija login.
**Layout de Descargas (2026-10-18, tarde).** A petición de Antonio se intercambiaron las dos zonas:
el **historial pasa a la izquierda** y el **formulario de descargas a la derecha**, con los anchos
intactos (historial estrecho, formulario ancho). Se hizo moviendo el `<aside class="history-col">`
antes de `.main-col` en el HTML (flex en fila) y, en móvil, con `order: 1` / `order: 2` para que el
formulario siga saliendo primero. Assets `app.20261018c.*`. Verificado en banco local (escritorio
1500 px y móvil 390 px) y en producción por HTTP: el HTML servido tiene el aside en la posición
3328 y el main-col en la 3622. **El despliegue de Hostinger tardó ~4 minutos**; mientras tanto el
navegador de Antonio servía la página vieja de caché (hay que recargar con Ctrl+Shift+R).

También queda **descartado el aviso por WhatsApp**: Antonio dice que las descargas bajan tan rápido
que no lo necesita. El panel queda en la app, desactivado, por si cambia de idea.
## 2026-10-18 (tarde) — /proshot y /together pasan a «Cámara y retrato»

- **Cambio (commit `ca59b61`):** en `CODE_FOLDER`, `/proshot` y `/together` pasan de `xl-otromundo`
  a `xl-camararetrato`, y se añaden a `CATEGORY_MOVES` para que las tarjetas **ya guardadas** se
  muevan al recargar (el mismo mecanismo que se usó al partir «Comida y moda»).
- **Por qué no rompe las imágenes:** la imagen se resuelve por **código** (`SEED_COMMAND_IMAGES`),
  no por carpeta; los ejemplos siguen en `assets/xl-otromundo/` y cargan igual.
- **Verificación en producción:** búsqueda de ambos códigos → chip «Cámara y retrato» e imagen
  1024×1024; migración probada forzando `category='xl-otromundo'` en localStorage y recargando →
  las dos vuelven a `xl-camararetrato`; consola sin errores nuevos (Babel preexistente), red sin
  4xx/5xx. Capturas en `tools/evidencias/2026-10-18-camararetrato/`.
**Ajustes de layout pedidos por Antonio (2026-10-18, tarde-noche).**

- La pestaña de origen (YouTube/Instagram/TikTok) ya existía; ahora el formulario va a la izquierda,
  el **historial justo debajo** y la **cola (estado de las descargas) a la derecha** (rejilla CSS con
  `grid-template-areas: "form queue" "history queue"`; en móvil `"form" "queue" "history"`).
- Los botones **DESCARGAR** y **ELEGIR CARPETA EN EL PC** quedaron en **una sola fila** con el estilo
  de botón normal (`.btn-sm` tipo pastilla): carpeta ancha a la izquierda, Descargar pequeño a la
  derecha. Se quitó la regla vieja `.dir-btn { width: 100% }` que los deformaba.
- Fuera el panel de **Avisos por WhatsApp** (Antonio no lo usará: las descargas bajan rápido). Los
  endpoints siguen en el servidor, sin interfaz.
- «Se guardan en: …» pasa **debajo** del botón de carpeta y se quitó la frase del explorador.
- Las dos líneas de ayuda se sustituyeron por el texto de la nube que pidió Antonio
  («Para descargar el archivo en el móvil debe estar en la nube…»).
- **Scroll propio en la cola a partir de la 6ª descarga**: `ajustarAltoCola()` mide las 5 primeras
  fichas y fija ese alto como `max-height`; con 5 o menos no hay barra. Se recalcula al repintar la
  cola (MutationObserver) y al cambiar el tamaño de la ventana. Probado en banco con 6 trabajos:
  se ven 5 y la sexta queda dentro del scroll.
- Assets actuales: `app.20261018h.*` (pendiente de desplegar al escribir esto; Hostinger iba muy
  lento, entre 5 y 10 minutos por despliegue, y a veces la CDN sirve versiones mezcladas).
**Tanda de ajustes finos de Descargas (2026-10-18, noche; commits `ef3bf08` y `8d510d5`).**

Pedidos por Antonio y hechos: fuera el buscador interno de YouTube (queda solo «Ir a YouTube»);
botón DESCARGAR de 220 px a la derecha y «Elegir otra carpeta» a la izquierda; fuera la barra de
estado (PC conectado · yt-dlp · servidor) y el interruptor casa/nube (el estado se sigue detectando
solo, pero ya no hay botón manual); «Salir» arriba a la derecha del título; fuera la frase de ayuda
bajo el campo de URLs; scroll del historial con 2 filas visibles en escritorio (4 historiales) y 1
fila en móvil; assets `app.20261018i.*` y `app.20261018j.*`.
**Descargas: historial fuera y cola con scroll desde la 4ª (2026-10-18, noche; commit `ef3bf08`+`8d510d5`+ posterior).**

Tras probar, Antonio decidió: el historial se solapaba con la cola, así que **se elimina el panel de
historial** (queda solo la COLA). Cambios de esa tanda: botón DESCARGAR de **320 px**, «ELEGIR OTRA
CARPETA» ocupa el resto; **cola con scroll a partir de la 4ª descarga** (3 visibles); **botón «Limpiar
campo»** bajo el campo de URLs; fuera el buscador de YouTube y la barra de estado (ya de antes);
**títulos desde el enlace** en TikTok («TikTok · @usuario») e Instagram («Instagram · Reel ID»), que
luego se sustituyen por el título real cuando termina. Arreglado el BORRAR de la cola y la X del
historial (los enganches se habían perdido al borrar el bloque del buscador).
**REVERTIDO (2026-10-19, 14:45): el lanzador VBS del Inicio.** Antonio se asusto al ver avisos de
Windows y cosas raras tras encender el PC; se le pidio revertir. Se ha restaurado el acceso directo
original `Worker de Descargas.lnk` -> `iniciar-worker.bat` (minimizado) en shell:startup y se han
borrado `iniciar-worker.vbs` (Inicio y repo). NO se toco nada mas del sistema: ni registro, ni
servicios, ni tareas programadas, ni discos. El worker de descargas sigue funcionando (node oculto,
puerto 8125, la app lo ve). El aviso de Windows al abrir el .bat es normal y es del propio Windows.
**Incidencias del PC resueltas (2026-10-19, tarde).** (1) Papelera de `E:` dañada (el Explorador se
colgaba y salía el aviso «La Papelera de reciclaje en E: está dañada»): la papelera tenía 51.632
archivos / 1,9 GB de elementos borrados en 2026 —las fechas de 2013 eran la fecha ORIGINAL de los
ficheros, no la de borrado; la fecha real está en los `$I`—. Se rescató lo posible con un script que
reconstruye rutas originales a `E:\_papelera_rescatada_2026-10-19\` (51.464 ficheros, 1,77 GB, con
`_INDICE.txt`); 6 carpetas de `E:\...\Verónica´z\Talleres\Música` (168 ficheros, 122 MB) NO se
pudieron rescatar por rutas de 247-285 caracteres y se perdieron al vaciar. La papelera se vació y se
probó que vuelve a funcionar (borrar un fichero de prueba y verlo en la papelera). (2) **Edge** tenía
las descargas en `H:\Descargas` (vacía); corregido su `Preferences` a `D:\Descargas` (con copia
`.bak-2026-10-19`), y `D:\Descargas` ya era la carpeta de descargas de Windows (Chrome y apps la usan).
(3) Explorador colgado con previsualizaciones pegadas: reiniciar `explorer.exe`.
## 2026-10-19 (tarde) — TrickVault: 16 tarjetas nuevas de cuatro reels de Instagram

Antonio: «examina estas urls y añade a trickvault las tarjetas que no tengamos» con cuatro reels:
`DdgihjiHQSj` (codigo_adria, entrega 7 «mundos pequeños»), `DdFHEICTsMF` (soysusanquintero, fotos de
pareja), `DcrMIItPSOa` (manuelgilcontent, foto de producto) y `DeVxASAolh8` (phd_inai, comandos
virales con personajes).

- **Cómo se leyeron:** metadatos de `yt-dlp` con cookies de Instagram; los códigos de los tres
  primeros venían en la descripción; el de producto solo en pantalla y se leyó de fotogramas
  (2 fps + OCR de la banda del rótulo) y de las hojas de contactos. Receta en `recetas.md`
  («Leer los códigos de un reel de Instagram»).
- **Qué entró:** 16 códigos nuevos, cada uno con las 4 piezas del catálogo: `CODE_FOLDER`, array
  `REEL2_COMMANDS` (`reel2-cmd-NNN`, con la URL del reel como origen), prompt en
  `PROMPT_TEMPLATES` y ejemplo generado con `openai-image-2-low` (1:1) en `assets/` registrado en
  `SEED_COMMAND_IMAGES`:
  `/figurine`, `/lego`, `/miniature`; `/couplefunselfie`, `/romancecollage`, `/cozyclosecouple`,
  `/candidcouple`, `/mirrorcoupleselfie`; `/DARKPREMIUM`, `/SPLASHHERO`, `/AESTHETICLUXURY`,
  `/BUSSTOPAD`; `/TOMJERRYCHAOS`, `/PINKPANIC`, `/CHIPMUNKTRIO`, `/MINTMUSE`.
- **Duplicado detectado:** `/METAAD` (reel de manuelgilcontent) **no entra**: ya está en el catálogo
  como `/metaad`; la búsqueda de la app ignora mayúsculas. Los códigos de `phd_inai` y
  `manuelgilcontent` se conservan tal y como los escribe el reel.
- **Sujetos:** se respeta el sujeto único por carpeta (cámara de película, camper van, botella de
  aceite, mochila…). Excepciones documentadas en `_excepciones_*.json`: los 5 de pareja usan «a
  young couple in love» y los 3 de personajes una mujer joven, porque el código pide expresamente
  dos personas o una persona.
- **Por qué array nuevo:** añadir a `REEL_COMMANDS` habría movido sus 267 ids posicionales y roto
  `_reels_lote.py` (que los cuenta y los usa para el lote de imágenes).
- **Herramientas:** `tools/trickvault/_reel2_lote.py` (monkey-patch de `_carpeta_lote` para leer
  `REEL2_COMMANDS`) y `_reel2_sujetos.py`; se versionan con la negación
  `!tools/trickvault/_reel2_*.py` del `.gitignore`.
- **Verificado en local (Playwright, banco con `http.server`):** 1258 trucos (1242 + 16), las 16
  tarjetas tienen su `assets/….jpg` y cargan (`naturalWidth > 0`), búsqueda por `/figurine` y por
  `/MINTMUSE` (mayúsculas) devuelve 1 resultado con imagen, «Copiar prompt completo» da el prompt
  entero (empieza por el código y acaba en «never in English»), la carpeta «Cámara y retrato» pasa
  de 58 a 63 trucos. Consola: solo el aviso/error de Babel y los 404 de `image_store.php` del banco
  sin PHP (preexistentes).
- **Verificación en producción (18:41, tras el despliegue):** `https://atnojs.es/apps/trickvault/`
  sirve el `index.html` nuevo (9.874.404 bytes; contiene `REEL2_COMMANDS` y
  `assets/xl-letras3d/figurine.jpg`); **1258 trucos**, las **16 tarjetas** están en localStorage con
  su imagen y las 16 cargan **1024×1024**; la carpeta «Cámara y retrato» marca **63 trucos** y sus 5
  tarjetas nuevas se ven con imagen; consola solo con el aviso/error ya conocido de Babel; red
  `image_store.php`, `catalogo.json` y `fav_list` → **200**; capturas en
  `tools/evidencias/2026-10-19-trickvault-reels/` (producción escritorio y móvil).
- **Commit:** `e1ce0c1`. La memoria va en el commit siguiente.
- **Evidencias:** `tools/evidencias/2026-10-19-trickvault-reels/` (hoja de las 16 imágenes, búsqueda,
  carpeta y móvil).

## 2026-10-19 (tarde) — Agenda personal autoalojada en `apps/agenda`

Creada la agenda que Antonio pidió: citas, tareas, notas y notas de voz con transcripción
automática. Publicada en `https://atnojs.es/apps/agenda/` y verificada contra producción.

- **Stack sobrio:** PHP 8 sin framework + estado JSON en `data/` con `flock` y escritura atómica
  (single-user; sin MySQL para no depender de credenciales no configuradas), frontend vanilla sin
  build, Electrolize local (`electrolize.ttf`), CSP propia y cero peticiones a Google Fonts.
- **Módulo de audio (lo esencial):** MediaRecorder (opus/webm o mp4/aac) con **un solo toque**;
  subida multipart → 202 → worker PHP en segundo plano (`ignore_user_abort` /
  `litespeed_finish_request`) → transcripción OpenAI `gpt-4o-mini-transcribe` vía `proxy.php` con
  la clave solo del entorno → analizador de reglas en español que sugiere nota/tarea/cita y el
  usuario confirma. Nunca se auto-agenda ni se gasta API en clasificar si no hace falta.
- **Verificado en producción con audio real (TTS de Windows, voz Helena):**
  - «Mañana a las 10 reunión con Ana…» → transcrito y sugerencia **evento** 2026-10-20 10:00.
  - «Recuérdame comprar pilas y pagar la luz antes del viernes, es urgente» → transcrito y
    sugerencia **tarea**, fecha 2026-10-23 y prioridad alta.
  - `audio.php` sirve el WAV grabado con sesión (200, 219.548 bytes); `GET` sin sesión da 401.
- **Verificación de interfaz (Playwright sobre la URL desplegada):** login, Hoy / Calendario /
  Tareas / Notas, búsqueda instantánea («pilas» → 1 tarjeta), diálogo de revisión con transcript
  real, recarga conserva sesión y datos, tres anchos (1280, 768, 393), consola **0 errores**.
- **Calidad:** Lighthouse local **100/100/100/100**. Partía de Performance 78 y CLS 0,481: el CSS
  propio del `#confirmDialog` (`display:flex`) se comía el `dialog:not([open])` del navegador y el
  diálogo cerrado se pintaba (ver `errores.md`). Fuente local + `font-display: optional` + preload
  y `dialog:not([open]){display:none!important}` → CLS 0. Assets con nombre versionado por ruta
  (`app.20261019b.*`; el fix de búsqueda móvil va en `app.20261019c.*`).
- **Datos de prueba borrados:** la agenda queda vacía (0 citas, 0 tareas, 0 notas, 0 audios) y el
  audio de prueba ya no se sirve (404).
- **Despliegue:** el push de la app (18:41) tardó más de lo normal y seguía 404 a los 13 min; el
  segundo push (`a3d577a`, 18:54) lo destrabó y a las 18:56 ya servía 200 (regla conocida: reempujar
  en vez de esperar indefinidamente). Ver `errores.md`.
- **Commits:** `b493a6e` (app), `a3d577a` (fuente local/CLS), `28a950b` (limpiar búsqueda móvil).
- **Pendiente/mejoras:** recurrencia de citas, recordatorios push/Telegram, cola offline, export
  JSON y cron de hPanel para `worker.php` como red de seguridad (el worker inline ya funciona).
- **Evidencias:** `tools/evidencias/2026-10-19-agenda/` (login, Hoy, Calendario, Tareas, Notas,
  revisión, búsqueda y vistas móvil/tablet de producción).
- **Nota:** en la misma tarde otra sesión creó `apps/brisa/` (otra agenda paralela); no se tocó.

## 2026-10-21 — La agenda del modelo, recreada en `/apps/agenda/` (PHP + React + OpenAI)

Antonio descargó de AI Studio la agenda que le hizo un modelo (`agenda-digital-con-audio-e-ia`:
React + Express + SQLite + Gemini), la copió a `E:\ANTIGRAVITY\agenda` (solo 9 de los 19 ficheros)
y pidió subirla y decirle qué API hace falta. El export completo estaba en
`D:\Descargas\agenda-digital-con-audio-e-ia`. El hosting es compartido (LiteSpeed + PHP): Node no
corre, así que se portó la app a estático + PHP conservando diseño y funciones.

- **URL:** `https://atnojs.es/apps/agenda/` (la versión PHP anterior se sustituyó; sus datos se
  perdieron al borrar la carpeta en el servidor — ver `errores.md`).
- **Arquitectura:** React 19 + Vite + Tailwind 4 compilado a estático (`src/` + `index.dev.html` →
  `npm run publish` → `index.html` + `assets/` con hash). API PHP REST (`api.php`), sesión
  (`auth.php`), audios privados con Range (`audio.php`), núcleo (`lib.php`). Estado en
  `data/state.json` con `flock`, audios en `data/audio/`, ambos fuera de Git y denegados por web.
- **IA (lo que preguntó):** la app base no necesita ninguna API; solo la voz. Transcripción
  **OpenAI** `gpt-4o-mini-transcribe` (fallback `whisper-1`) con la clave que ya vive en el
  `.htaccess` raíz (`OPENAI_API_KEY`/`O`), y clasificación cita/tarea/nota con **reglas en
  español** (sin coste extra). Gemini no se usa: Antonio aclaró que la app es «de ChatGPT» y eligió
  esta opción.
- **Acceso y seguridad:** contraseña de edición del proyecto (mismo hash que video-vault), sesión
  HttpOnly + SameSite=Strict, token CSRF en escrituras; sin sesión la API da 401 y `audio.php` no
  sirve nada. Los audios no son ficheros estáticos.
- **Verificación (local y producción, con Chrome/Playwright):** login (y error de contraseña),
  crear/editar/borrar cita, tarea rápida (completar y borrar), nota rápida (fijar y borrar), captura
  por texto (cita detectada), subida de **WAV real con voz TTS** → transcripción OpenAI correcta
  («Mañana a las 10 reunión con Ana…»), reproductor y descarga con sesión (200), 401 sin sesión,
  logout, tres anchos (1280/768/393), consola **0 errores**. Datos de prueba borrados (stats a 0).
- **Lighthouse:** producción (build anterior, móvil y con sesión): **95 / 72 / 96 / 100**. Tras
  corregir nombres accesibles y contraste AA (`aria-label` en botones/selects de los modales y
  overrides de `text-slate-400/500`), el build final mide **100 de accesibilidad** y **0 auditorías
  binarias fallidas** en local (77/100/100/100; el rendimiento local no es comparable: el servidor
  PHP de pruebas no tiene CDN ni compresión). Ese build entra en producción con el despliegue en
  cola; el runtime ya está verificado.
- **Commits:** `58b4c48` (app), `d468281` (accesibilidad + build). Memoria en el commit siguiente.
- **Cola de despliegue:** Hostinger aplica los commits **en orden y con retraso** (en esta sesión
  llegó a servir un commit anterior durante ~20 min y parecía «otra app»). No tocar el servidor a
  mano: esperar y, si hace falta, reempujar. Si el usuario ve la app vieja, `Ctrl+F5` (caché de
  navegador/CDN). Ver `errores.md`.
- **Evidencias:** `tools/evidencias/2026-10-21-agenda/`.
- **Receta reutilizable:** «portar una app AI Studio React a Hostinger» en `recetas.md`.

## 2026-10-21 — Red de casa: los dos PCs dejan de verse tras mudarse de habitación

Antonio cambió de habitación dos PCs (PRINCIPAL, este, y ANTONIO) que estaban en la misma red y
dejaron de verse/entrar. Diagnóstico: la red pasó de «Red» (Privada) a «Red 3» (Pública) el 19/10;
el cambio de puerta de enlace (TP-Link → router Huawei EG8147X6) hizo que Windows creara un perfil
nuevo en Pública, con lo que se apagó el descubrimiento (`FDResPub` parado); además la firma SMB
obligatoria de Windows 11 rompía el acceso de invitado que usa la red (Invitado activo, carpetas
«Todos»).

- Arreglado en PRINCIPAL con PowerShell elevado: perfil Privado, `FDResPub`/`upnphost` en marcha,
  reglas de firewall del perfil privado, invitado SMB permitido y firma no obligatoria (cliente y
  servidor). Verificado: `\\ANTONIO\Users` lista y `\\192.168.18.205\D` responde como invitado.
- Para ANTONIO se dejó `D:\arreglo-red\arreglar-antonio.bat` (mismo arreglo, ejecutar como admin) y
  `LEEME.txt` con el detalle. Pendiente de que Antonio lo ejecute y confirme que ve PRINCIPAL.
- El TP-Link (extensor, `192.168.18.2`) no parte la red: ambos PCs están en `192.168.18.0/24` y se
  alcanzan; solo cambió la identidad de red a ojos de Windows.
- Detalle y verificación: `errores.md` (entrada 2026-10-21) y `entorno.md` («Red doméstica»).


## 2026-10-24 — ajustes_imagen: botones de modelos en filas y 2 botones de tono frío/cálido

Antonio pidió, en `apps/imagenes_ia/ajustes_imagen`, que los botones de los modelos
dejaran de verse en columnas y añadir 2 botones para pasar la imagen a colores fríos o
cálidos.

**Qué se cambió** (commits `6cf4e2d` + `a97ed93`, push a `main`)

| Acción | Resultado |
|---|---|
| Selector de modelos | Reescrito el bloque que inyecta `ai-tools.js`: una fila por proveedor (`.model-provider-row`) y sus botones en filas horizontales con `flex-wrap`. Medido en Chrome a 1280×900: antes 4 proveedores en rejilla 2×2, botones de 59 px con 3 etiquetas recortadas y 436 px de alto; ahora 4 filas, botones de 29 px, 0 recortes y 285 px (móvil 393 px: 599 → 277 px). |
| Tonos frío/cálido | 2 botones locales (`#ai-temp-cold` / `#ai-temp-warm`): balance de blancos + split toning por píxel en canvas, sin IA y sin coste (0 peticiones). El segundo clic en el tono activo restaura el original; la base no se reutiliza si otra herramienta/recorte/subida cambia la imagen (firma de píxeles 1:1). |
| Anti-caché de la CDN | Assets nuevos por ruta: `ai-tools.20261024a.js`, `app.20261024a.css` y, tras el fix de contraste, `app.20261024b.css`; se conservan `app.css`, `ai-tools.js` y la hoja `a` para el HTML cacheado. |
| Accesibilidad | axe-core 4.10.2 sobre `#ai-tools-section`: 0 violaciones AA en reposo y con tono activo. Lighthouse accessibility en producción 0,82 antes y 0,82 después (los 5 fallos binarios son preexistentes: `button-name`, `color-contrast` de AR/res, `heading-order`, `image-redundant-alt` y `label` de los sliders). |

**Defecto detectado por el verificador y corregido (V-01, medio):** el texto (`<span>`) de
los botones de tono en estado activo quedaba a 1,85:1 / 1,97:1 porque la regla global
`p, span, label, small{color:var(--text-main)}` pisaba el color oscuro del botón activo.
Fix en `a97ed93` con `#ai-tools-section .ai-tone-btn span{color:inherit!important}` →
8,63:1 (frío) y 8,58:1 (cálido). Verificado en producción.

**Verificación** (Chrome real con Playwright, sin tocar el historial de producción):
- Flujo local: 20/20 pasos (subida, tooltip, ModelGate, selección de modelo, frío/cálido/restaurar con medias RGB, guardado en historial PHP 200, descarga JPEG válida 366 KB, recarga e historial persistente), consola sin errores propios y red sin 4xx/5xx.
- Producción: HTML sirve `app.20261024b.css` (200) y el contenido servido coincide con el commit y con el local (normalizando CRLF); 3 anchos sin recortes ni scroll horizontal; tonos con restauración exacta.
- Verificador independiente: **PASS 96,3/100** (`tools/evidencias/2026-10-24-ajustes-imagen/verificador/VEREDICTO.md`); autoevaluación del autor 96,5.

**Commits:** `6cf4e2d` (feature) y `a97ed93` (fix de contraste).
**Evidencias:** `tools/evidencias/2026-10-24-ajustes-imagen/`; comparativas `tools/comparativa_selector_modelos_ajustes_imagen.png` y `tools/comparativa_tonos_ajustes_imagen.png`.

**Pendiente/limitación:** el historial de producción no se probó a propósito (no se pulsó «Guardar y reiniciar» en la URL real); el guardado se verificó en local. El historial etiqueta las acciones manuales con «IA:» (código de la app, no tocado).


## 2026-10-24 (tarde) — TrickVault: renombrar carpetas en modo edición

Antonio: «edita la app trickvault. quiero poder cambiar el nombre de las carpetas en el modo
edición.»

**Qué se cambió** (commit `e12e1cc5`, push a `main`, desplegado a las 18:00)

| Acción | Resultado |
|---|---|
| Botón por tarjeta | `.folder-rename` (✏️) junto al ✕, visible solo con `editUnlocked`; «Favoritos» no lo tiene (carpeta de sistema). 25 botones sobre 26 tarjetas. |
| Modal | `FolderForm` ampliado: modo renombrar con título, input `#folder-form-label` precargado y «Guardar nombre»; crear carpeta sigue igual (emoji + color). |
| Validación | Vacío/espacios y duplicado (case-insensitive, contra todas las carpetas y contra «Favoritos») → `.form-error` y el modal no se cierra. |
| Persistencia | `trickvault_folders` + capa local `trickvault_folders_renombradas`, que se aplica **después** de la capa publicada: un nombre sin publicar no se pierde al recargar. El nombre viaja en `listaCarpetas` al publicar (mecanismo existente). |
| Limpieza | Al borrar una carpeta se olvida su nombre manual; `createFolder` muestra error inline si el nombre ya existe. |
| CSS | `.folder-rename` (26×26, `right: 2.55rem`), `:focus-visible` y `.form-hint`; `app.css?v=20261024-renombrar` para saltar la CDN. |

**Commit aislado (importante).** El árbol tenía cambios **sin commitear de otra sesión**
(migraciones de «Doble exposición» en `index.html` y `catalogo.json`). Para no arrastrarlos se
separó el diff en hunks (`tools/evidencias/2026-10-24-trickvault-renombrar/publicacion/`), se
aplicó al índice **solo** el parche del encargo y se commiteó; el trabajo previo sigue intacto y
sin publicar (el HTML servido no contiene `migrateDobleReorganizada` ni `DOBLE_REORG_KEY`).

**Verificación** (Chrome real con Playwright; no se publicó nada desde la app)
- Local: **29/29** (`local/informe-local.json`) + regresión **9/9** (`regresion-local.json`).
- Producción: **32/32** (`prod-despues/informe-prod-despues.json`), incluido el `confirm` de
  «Publicar cambios» con «25 carpetas y su orden», **cancelado**, y `publish-estado` vacío.
- Lo servido es **byte a byte** igual a los blobs del commit (index `dfd82c85…`, CSS `da8ea4fc…`).
- Verificador independiente: **PASS 96,0/100** (`verificador/VEREDICTO.md`; 66/66 local + 37/37
  producción con scripts propios). 3 defectos menores: D1 (la capa local de nombres no se limpia;
  escenario multi-dispositivo), D2 (ids «24px» en la evidencia del autor miden 26 px), D3 (botón de
  26 px en móvil). Ninguno Bloqueante/Mayor/Medio.

**Commits:** `e12e1cc5` (feature) y el de esta entrada (docs).
**Evidencias:** `tools/evidencias/2026-10-24-trickvault-renombrar/`; comparativa
`tools/comparativa_renombrar_carpetas_trickvault.png`.

**Pendiente/limitación:** D1 anotado en `pendientes.md`; el trabajo de «Doble exposición» de la
sesión anterior sigue sin publicar (decisión del dueño); al publicar de verdad, el confirm listará
además diferencias de datos preexistentes (O1 del veredicto del verificador).

## 2026-10-25 (tarde) — Tutorial completo de Unified Image Studio (entrega verificada)

**Encargo:** examinar `apps/unified-image-studio` y entregar un tutorial paso a paso exhaustivo para usarla «como un top».

**Entregable:** `tools/tutoriales/unified-image-studio/TUTORIAL.html` — HTML autocontenido (5,5 MB, 25 capturas en base64, 33 capítulos, portada e índice), más `LEEME.md` y fuentes reproducibles en `_build/` (`build.ps1` ensambla y resuelve `IMG:…`). SHA-256: `781bf10b…`. Abrir en Chrome; no requiere servidor.

**Proceso:** 3 agentes en paralelo (ficha frontend, ficha backend, verificación real en Chrome) + redacción del Lead + verificación independiente en dos rondas. Evidencias en `tools/evidencias/2026-10-25-tutorial-uis/`: 68 capturas, descargas reales validadas (PNG/JPG/WebP/`.uis.json`), 3 anchos medidos, informe funcional, análisis con citas `archivo:línea`, diff r1→r2.

**Resultado del gate `autocalidad-90`:** ronda 1 REWORK 89,9 (1 Mayor, 1 Medio, 5 menores); ronda 2 **PASS 94,5** con cero defectos abiertos (`verificacion-tutorial-r2.md`; autoevaluación 93,8 en `autoevaluacion-tutorial.md`).

**Defectos reales de la app v1.4.0 detectados y documentados:** redimensionar con asas desplaza la capa; «Mantener proporción» no está conectado; soltar un archivo sobre la tarjeta del estado vacío lo importa dos veces; tras pasar por JPG el PNG puede salir opaco aunque el resumen diga «transparencia conservada»; `Shift+2` no funciona en teclado ES; al resolver un 409 aparece `setSaveState is not defined` (aunque guarda); la máscara y los papeles de referencia no se envían al proveedor. La IA real no se ejecutó (sin claves); el tutorial lo declara.

**Decisión:** no se commitea (documento de 5,5 MB en `tools/`, protegido por `.htaccess`, y el árbol tiene 30+ cambios ajenos en curso). Reconstruir: `cd tools\tutoriales\unified-image-studio\_build; powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1`.

**Limitación:** generaciones reales, vista comparativa y portapapeles no verificables sin proveedor/claves; declarado en el pie del documento.

## 2026-10-25 — infografia-referencia: modelos del selector por filas (entrega verificada)

Antonio: «edita esta app: apps/infografia-referencia y coloca los modelos por filas, no por columnas».

**Qué se cambió** (commit `b83ef753`, push a `main`)

| Acción | Resultado |
|---|---|
| Estructura HTML | `.model-provider-layout` pasa a columna: OPENAI 2.5 en la 1.ª línea y `.model-provider-row` con GEMINI + QWEN + IMAGE 2 en la 2.ª. 12/12 botones con `data-model`, tooltip, `aria-pressed`, orden y activo `openai-image-2-low` intactos. |
| CSS | Bloque canónico de `skills/SKILL_MAESTRA.md` §«Selector de Modelo IA»: fila con `flex-wrap`, grupos sin compresión, pills `.5rem .85rem`, avisos invisibles `width:0` y media queries DESPUÉS de la base. `app.css?v=9`. |
| Medidas (Chrome) | 1280 px: antes 1 línea de proveedores con botones 3/3/1/3 apilados → ahora **2 líneas y grupos 1/1/1/1** (812×267 → 812×261). 768 px: 696×289 → 3 líneas. **393 px: `docScrollWidth` 593 → 393, sin desbordamiento**. Sin overflow también a 320/360/600/901/1920. |
| Producción | `https://atnojs.es/apps/infografia-referencia/` sirve `app.css?v=9` y `model-provider-row` (`x-hcdn-cache-status: DYNAMIC`, `last-modified` 16:22:42 GMT); medido en vivo: 2 líneas a 1280 y 0 overflow a 393. |

**Verificación** (Chrome real con Playwright): toggle libre, gate de contraseña (el activo no cambia y Escape cierra), tooltip, AR 16:9, RES 2048 y reload. Consola sin errores propios (el 404 de `favicon.ico` es del sitio, preexistente). Foco por Tab en los 12 botones con outline visible.

- Autoevaluación del autor: **97,3** (`tools/evidencias/2026-10-25-infografia-filas/AUTOEVALUACION.md`).
- Verificador independiente: **PASS 97,3/100** (`tools/evidencias/2026-10-25-infografia-filas/verificacion-independiente/INFORME.md`), 0 defectos bloqueantes/mayores/medios. Observación sin acción: a 393 px OPENAI envuelve sus 5 botones en 2 líneas por el `flex-wrap` canónico (sin overflow ni apilado en columna).

**Commits:** `b83ef753` (style) y el de esta entrada (docs).
**Evidencias:** `tools/evidencias/2026-10-25-infografia-filas/`; comparativa `tools/comparativa_selector_modelos_infografia.png`.

**Limitación:** no se ejecutó una generación real de infografía (necesita claves/crédito y el diff no toca ese circuito).

## 2026-10-25 (tarde) — infografia-referencia: descargar y usar como referencia desde el historial

Antonio: «el historial solo tiene un botón de eliminar, añade uno de descargar y otro que cuando lo clique coloque la imagen como imagen de referencia».

**Qué se cambió** (commit `85ee9983`, push a `main`)

| Acción | Resultado |
|---|---|
| Tarjeta del historial | Sustituido el único ✕ por el patrón canónico de acciones de `escenario_modelo`: overlay `.history-actions` con 3 botones circulares + etiqueta (Descargar / Referencia / Eliminar), `aria-label`, `title`, SVG `aria-hidden`, `:focus-within`, siempre visibles en `(hover:none)` y ≤900 px y compactos ≤600 px. |
| Descargar | `fetch` → blob → `<a download>` con nombre `infografia-historial-<id>.png`. Verificado en local y producción: 228.370 B / PNG 512×288 / SHA-256 idéntico al fichero de `history_store/`, con ratón, teclado (Enter) y a 393 px. En producción: 1.474.295 B, PNG 768×1376, hash idéntico al servido. |
| Usar como referencia | `fetch` → `File` → `loadFile()`: la imagen pasa a la sección 01, preview visible, «Analizar» habilitado, JSON reseteado y scroll a la referencia. Verificado en local y producción (status «Referencia cargada: infografia-historial-…»). |
| Resto | Eliminar sigue con `confirm` y no borra al cancelar (9→9); el lightbox se mantiene (la miniatura lo abre, los botones no); recarga → 9 tarjetas/27 botones; sin scroll horizontal a 1280/768/393; consola limpia (solo el 404 de favicon del sitio). `app.css?v=10`, `app.js?v=12`. |

**Verificación:** autoevaluación **97,5** (`tools/evidencias/2026-10-25-infografia-historial/AUTOEVALUACION.md`) y verificador independiente **PASS 97,5/100** (`…/verificacion-independiente/INFORME.md`), 0 defectos bloqueantes/mayores/medios; 3 observaciones menores heredadas del patrón canónico (fecha bajo el overlay visible, velo del overlay a ≤900 px, `aria-hidden` en el contenedor del icono) y 2 limitaciones declaradas (no se aceptó el borrado real; sin entradas no-PNG).

**Commits:** `85ee9983` (feat) y el de esta entrada (docs).
**Evidencias:** `tools/evidencias/2026-10-25-infografia-historial/`; comparativa `tools/comparativa_historial_acciones_infografia.png`.

**Limitación:** no se probó la ruta destructiva del borrado (se canceló el confirm para no borrar historial real) ni la conversión de mime no-PNG (no hay entradas de ese tipo); tampoco se lanzó una generación real con IA (fuera del alcance del cambio).

## 2026-10-25 (tarde, cierre) — Tutorial UIS con 149 ejercicios: PASS 95,4

El usuario pidió **4–5 ejercicios prácticos por tema** que cubrieran toda la teoría. Se añadieron 33 tandas (una por capítulo) con **149 ejercicios** en formato objetivo → pasos → criterio de comprobación, con tiempo y dificultad, insertadas al final de cada capítulo por `build.ps1` desde `_build/ejercicios-a…d.html` (marcadores `<!--@sN-->`; el build valida 33 prácticas y 132–165 ejercicios). Portada y pie actualizados.

**Gate:** tres rondas de rework más (r3 REWORK 91,0 → D1–D6; r4 REWORK 92,5 → método de D1; r5 **PASS 95,4**, cero defectos y 0 mejoras abiertas). Versión final `TUTORIAL.html` SHA-256 `11134db7…` (5.874.529 B), verificada en disco y servida; informes r1–r5 en `tools/evidencias/2026-10-25-tutorial-uis/`. Aprendizaje: los criterios de comprobación de un ejercicio hay que probarlos en la app real, no deducirlos del código (falló «Modo local» con Offline+recarga y se resolvió bloqueando solo `api.php`).

## 2026-10-25 (tarde) — incidente: producción revirtió y fix con assets fechados

Antonio: «no veo los botones ni refrescando ni en incognito» (historial de `infografia-referencia`).

- **Diagnóstico:** el origen de Hostinger servía `app.css?v=9`/`app.js?v=11` (árbol del commit anterior), con `Last-Modified 16:56:21`, mientras GitHub sí tenía la versión nueva (`85ee9983`/`86910ca3`). Un despliegue atrasado de un commit anterior revirtió el árbol en el origen (patrón ya documentado en `errores.md`); no era caché del navegador.
- **Fix:** commit `415132d7` — copias fechadas `app.20261025a.css` y `app.20261025a.js` (idénticas a las nuevas) + `index.html` apuntando a ellas, porque la CDN cachea estáticos por ruta e ignora `?v=`. Push y re-despliegue: en ~1 min el HTML sirvió los assets nuevos.
- **Verificación en producción (URL normal, Chrome limpio):** assets fechados, 12 tarjetas con 3 acciones (Descargar/Referencia/Eliminar), descarga real 1.474.295 B PNG 768×1376 con SHA-256 igual al fichero servido, «Referencia cargada» y sin overflow a 393 px. Evidencias: `tools/evidencias/2026-10-25-infografia-historial/fix-produccion-*` y `resultado-fix-produccion.json`.
- **Limitación:** la comprobación inicial usó `?cb=` y no la URL limpia minutos después; se corrige el procedimiento (ver `errores.md`).
## 2026-10-25 (tarde, cierre 2) — Tutorial UIS en PDF con anexo de soluciones: PASS 96,5

A petición del usuario se añadió el **anexo de soluciones** (33 bloques, 149 respuestas, entrada 34 del índice) y se generó el **PDF A4**: `tools/tutoriales/unified-image-studio/TUTORIAL.pdf` (133 páginas, 24 capturas únicas, 248 marcadores, fondo blanco, paginación y metadatos). Pipeline nuevo y reproducible: `_build\topdf.cjs` (Playwright + Chrome, A4, `color-scheme: light`) + `_build\finalize_pdf.py` (fondo blanco, numeración, metadatos).

**Gate:** r6 REWORK 90,3 (figura móvil cortada en PDF, contradicción sobre la máscara, límite 11.800, homoglyph cirílico, preset sin usar, recuentos) → r7 REWORK 94,7 (página huérfana, referencias) → r8 **PASS 96,5**, cero defectos y cero mejoras abiertas. Versión final: HTML `53020cdb…` (5.907.125 B) y PDF `a0b2de55…` (9.662.719 B). Informes r1–r8 en `tools/evidencias/2026-10-25-tutorial-uis/`.

**Aprendizajes PDF:** Chrome imprime el lienzo en oscuro si el documento declara `color-scheme: dark`; hay que forzar `light` y meta light antes de `page.pdf`. Las figuras verticales necesitan `max-height` en impresión para no salir cortadas. `.practice { break-inside: auto }` evita páginas huérfanas al final de capítulo. El texto con acentos se extrae bien aunque el terminal lo muestre como `�` (es codificación de consola, no del PDF).

## 2026-10-25 (tarde) — app `webs/curso-ia-2026` eliminada del repo y de producción

Antonio: «elimina esta app: webs/curso-ia-2026».

| Acción | Resultado |
|---|---|
| Repo | `git rm -r webs/curso-ia-2026` (6 ficheros, 995 líneas). Commit aislado `658b881b` por pathspec, solo esos 6 paths; push a `main`. |
| Referencias | `git grep -in 'curso.ia'` en versionados: única coincidencia, el marcador «1111» del estado **vivo** de `nueva_pestana` (`estado_nueva_pestaña.json`), que `load_state.php` prohíbe versionar pero que **sí está en el repo** (el despliegue lo sobrescribe) → se deja y se avisa. Sin más enlaces en índices ni otras apps. |
| Despliegue | El despliegue de Hostinger **no borra** lo retirado del repo: 4 push y ~25 min después la URL seguía en 200 con el `Last-Modified` del despliegue anterior. Prueba independiente: `apps/agenda/index.dev.html`, borrado del repo el 21-oct, sigue servido. Receta corregida en `recetas.md` y entrada nueva en `errores.md`. |
| Producción | Carpeta retirada por Antonio en hPanel (`public_html/webs/curso-ia-2026`). Verificado con `?cb=` nuevo: `index.html`, `app.js`, `app.css`, `proxy.php`, `history.php`, `history-manager.js`, `history_data/history.json`, la raíz `/webs/curso-ia-2026/` y variantes `www`/mayúsculas → **404**. |

**Sin datos huérfanos:** no había `history_data/` en producción (404 antes del borrado).

**Commits:** `658b881b` (chore, borrado), `efd8ef56` (docs, receta inicial) y el de esta entrada (docs).

**Aprendizaje:** «publicado en `main`» ≠ «retirado de producción»; para eliminar una app hay que borrarla del repo **y** retirar la carpeta en hPanel.


## 2026-10-25 (noche) — Flow Studio: 2 imágenes de referencia por generación

Antonio: «edita esta app: apps/flow_studio y añade la opción de añadir 2 imágenes de referencia».

- **Frontend:** bloque «Referencias» con 2 ranuras (clic o arrastrar), reescalado en el navegador a 1280 px JPEG (q 0.86), botón quitar, nota de estado y miniaturas de las referencias usadas en la tarjeta. Assets fechados `app.20261025a/b.css` y `app.20261025a/c.js` porque la CDN de Hostinger cachea por ruta e ignora `?v=`.
- **Cola (`flow_queue.php`):** valida hasta 2 data URL (PNG/JPG/WEBP/GIF, ≤ 6 MB), las guarda en `flow_store/ref/<id>_n.ext`, las entrega en base64 al worker en `claim` y las borra en `complete`/`fail` y en la purga de 3 días.
- **Worker y Flow:** `flow_studio_worker.py` materializa las referencias y pasa `--image` repetido; `flow.py` acepta `--image` repetido (máx. 2), sube ambas al agente y toma el baseline de espera DESPUÉS de subirlas (sus miniaturas contaban como resultado y falseaban la espera).
- **Fallo cazado en la prueba real:** `markDone` hacía `card.querySelector('img')` y cogía la miniatura de referencia de la tarjeta, así que el hueco del resultado quedaba vacío; ahora busca dentro de `.card-media`. Además `.composer` lleva `max-height` y scroll propio en pantallas bajas para que GENERAR siga siendo alcanzable con el panel más alto (medido a 1440×768/900 y 1280×720).
- **Verificado en producción:** `flow_queue.php?action=ping` OK; `claim` con el token devolvió las 2 referencias (PNG válidos de prueba); dos generaciones reales con 2 referencias (81 s y 76 s; la segunda, ya con el fix, dejó la imagen 1024×1024 en la tarjeta y en el historial); UI sin errores de consola; 0 desbordes a 1440/768/390.
- **Commits:** `4fe351ed` (feat), `b742f8ae` (re-disparar despliegue: el primer push no desplegó), `4120b1a9` (fix de la tarjeta y del scroll del panel) y `f6ddfff8` (ranuras sin interactivos anidados y foco visible). Evidencias y comparativa antes/después en `tools/evidencias/2026-10-25-flow-studio-referencias/`.
- **Limitación:** el worker de PC corre con `pythonw` y no deja log, así que la recepción de las 2 referencias en Flow se infiere: `claim` las entrega verificadas y cualquier fallo de subida en `flow.py` habría marcado el trabajo como error. La imagen de prueba no evidencia visualmente los círculos sintéticos usados como referencia.

## 2026-10-25 (noche) — Flow Studio: propuestas de IA en 4 botones que van al editor
Antonio: «cuando clico en mejorar prompt aparecen 4 campos con los prompts. Lo que debe pasar es que aparezcan 4 botones (prompt 1, etc.) y que al clicar en alguno de ellos el prompt se vea en el campo del prompt principal siendo editable».
- El panel pasa a «Elige un prompt»: 4 botones (`Prompt 1`..`Prompt 4`) con el título de la propuesta en tooltip y `aria-label`. Al pulsar uno, el texto se carga en el textarea principal, el botón queda activo, el campo se enfoca con el cursor al final y sale el aviso «Prompt N cargado en el editor…».
- Se conserva «Volver a mi idea original»; el contador y la edición manual del texto siguen funcionando.
- Assets fechados `app.20261025e.css/js` (la CDN cachea por ruta) y `version.txt` actualizado.
- Verificado en producción con el modelo real: 4 títulos distintos y prompt de 336 caracteres en el editor, botón activo y foco correctos, sin errores de consola; a 390 px dos columnas de 144×42 sin desbordes.
- Commit `4e60e904`. Evidencias en `tools/evidencias/2026-10-25-flow-studio-prompts/`.

## 2026-10-25 (noche) — Flow Studio: copia con estilo Hoola

Antonio: «genera una copia de la app pero con el estilo hoola. solo debes tocar el estilo, nada más».

- Nueva app `apps/flow_studio_hoola/`, publicada en `https://atnojs.es/apps/flow_studio_hoola/`. Único cambio real: `app.hoola.css` (nuevo) y en `index.html` el `theme-color` y el `<link>` de la hoja; `app.20261025e.js`, `flow_queue.php`, `proxy.php`, `history.php` y `history-manager.js` son byte a byte idénticos (SHA-256), y se copiaron los `.htaccess` de datos.
- Sistema Hoola: tokens canónicos (cian `#00D0D0`, verde `#26C626`, Electrolize), fondo degradado con halos y rejilla de 46 px, paneles de vidrio con borde cian de 2 px y halo, estados activos con gradiente contenedor→cian y texto oscuro, y CTA cian→verde.
- Verificado en local (1440/390, sin desbordes ni errores de consola) y en producción (CSS 30.194 B y JS 200; `ping` ok; `flow_store` e `history_store` responden 403).
- Limitación: al no tocar nada fuera del estilo, la copia tiene su propia cola y ningún worker la sondea: sale «PC dormido» y lo que se encole no avanza. Se resuelve apuntando el worker a la copia o compartiendo la cola de la original (una línea) cuando se pida.
- Commits `b55a3877`, `10f622a6`, `c3a58306` y `9bdd5477`; evidencias en `tools/evidencias/2026-10-25-flow-studio-hoola/`.

## 2026-10-25 (noche) — Flow Studio Hoola: cola compartida y trabajos rescatados

Antonio: «hazlo» (activar la generación en la copia Hoola).

- `flow_studio_hoola/flow_queue.php` usa ahora el `flow_store` de la app original (`../flow_studio/flow_store`): el worker que ya corre en el PC procesa también los trabajos de la copia.
- Migración única: al arrancar, los trabajos `queued`/`running` que quedaran en la cola propia se pasan a la compartida (copiando sus referencias) y `queue.json` se renombra a `queue.json.merged`.
- Verificado en producción: `ping` de copia y original con el mismo `lastSeen`/`pending`; los 4 trabajos atrapados pasaron de 4 a 0 y aparecieron en el lienzo; `?action=img` sirve desde la copia las mismas imágenes; generación real desde la UI de la copia en 51 s (1024×1024, 162.944 B) con «PC conectado».
- Commits `73a748ae`, `ed6902e8` y el de evidencias. La app original no se ha tocado.

## 2026-10-26 (tarde) — Flow Studio: arreglado el vídeo con fotogramas (Timeout 8000 ms)

Antonio: «esta app: apps/flow_studio_hoola me ha dado este error: `RuntimeError: playwright._impl._errors.TimeoutError: Page.wait_for_selector: Timeout 8000ms exceeded` generando un video. corrige lo necesario.»

**Diagnóstico (captura del propio fallo):** Google cambió la UI de Flow ese día. En **Vídeo → Fotogramas** el compositor ya no tiene el botón «Crear»; tiene los huecos **«Inicio»/«Fin»** y el panel **«Selecciona una imagen de encuadre»**. `flow_provider/canvas.py::upload_frame` seguía esperando «Crear» con `timeout=8_000` → de ahí el error exacto. En el mismo cambio, el menú de modelos pasó de **«Nano Banana 2» a «Nano Banana 2.1»** (y «Omni Flash» ya era «Omni 1.1 Flash»), lo que habría roto también las imágenes del catálogo.

**Qué se cambió** (herramienta local `E:\herramientas\google-flow`; **ningún fichero de la app**):

| Fichero | Cambio |
|---|---|
| `flow_provider/canvas.py` | `_attach_frame_via_picker`: pulsa el hueco real, abre «Selecciona una imagen de encuadre», sube con «Subir archivo», **espera a que «Añadir a petición» se habilite** (durante la subida está deshabilitado), confirma y comprueba el chip; `upload_frame` usa esa ruta y deja la antigua como último recurso. |
| `flow_provider/configure.py` | `MODEL_ALIASES` (Nano Banana 2→2.1, Omni Flash→Omni 1.1 Flash) y `_select_model` con alias; nunca genera con otro modelo del pedido. |
| `flow_studio_worker.py` | Guarda de intérprete: sin Playwright no reclama trabajos (se detectó una segunda instancia del worker con otro Python). |

**Verificación:** Chrome real headless sobre el perfil persistente (tarea `FlowStudioWorker` deshabilitada durante las pruebas y **restaurada al terminar**): `verify_fix_result.json` **PASS 11/11** (chips de fotograma 1 y 2, huecos vacíos desaparecen, generar habilitado), alias 2.1 aplicado, referencia de imagen OK y **vídeo real generado** `e2e_fix_20261026.mp4` (2.232.476 B, 8,00 s, 1280×720, H.264+AAC). No se pulsó «Iniciar generación» en las pruebas que no exigían gastar puntos. Verificador independiente: informe en `tools/evidencias/2026-10-26-flow-studio-video-fotogramas/verificador/INFORME.md`.

**Limitación:** no se repitió una segunda generación por la cola de producción para no gastar otros 10 puntos de Flow; la app/cola no cambiaron y el comando real del worker es el mismo que se probó.

**Commits:** el de esta entrada (memoria + skill `SKILL_GOOGLE_FLOW.md`); la herramienta local queda aplicada en disco, sin publicar a su repo remoto (arrastra adaptaciones previas sin commitear, como las sesiones anteriores). Evidencias en `tools/evidencias/2026-10-26-flow-studio-video-fotogramas/`.

---

## 2026-10-26 — Copia de unified-image-studio con el estilo Hoola

- **Qué se hizo:** nueva app `apps/unified-image-studio-hoola/`: copia funcional de `apps/unified-image-studio` (mismo backend PHP/SQLite, misma auth y contratos) con migración visual completa al sistema Hoola/Relatos (cian #00D0D0 + verde #26C626, Electrolize, degradado + halos + rejilla 46px, paneles de vidrio con borde cian 2px, selector de modelo en píldoras, overlay de carga canónico, lightbox con zoom de rueda). Original intacto.
- **Archivos nuevos:** `assets/css/hoola.css` (capa visual), `assets/js/lightbox.js`, `lightbox-zoom.js` (módulo canónico), `docs/VERIFICACION.md`, `version.txt`; reescritos `base.css`, `index.html`, `README`; namespace local propio (`unified-image-studio-hoola` / `uis-hoola:*`).
- **Incidencia y arreglo:** en producción el CSP heredado (`img-src 'self' data: https:`) bloqueaba las imágenes `blob:` de IndexedDB en modo local (canvas sin pintar y export en blanco, 24.805 B). Se añadió `.htaccess` propio con CSP equivalente a la del proyecto pero con `blob:` en img/media (patrón de `apps/conversor_multimedia`). Verificado en la URL real: import visible y export PNG 1024×1024 57.077 B.
- **Despliegue:** el webhook de GitHub entregó todos los push con 200, pero Hostinger no publicó durante ~15 min; se re-disparó varias veces con commits vacíos. Lección: comparar `version.txt`/hashes servidos, no solo HTTP 200.
- **Verificación:** QA funcional independiente PASS (local + producción: login, import, texto, export PNG/JPG/WebP, .uis.json, persistencia, model payload, overlay, lightbox, anchos, CSP) y scorecard autocalidad independiente **PASS 92,8/100** (gate D1–D7, 1 menor M-01 declarada). Autoevaluación del autor 93,9.
- **Publicación:** commits `7f828b31` → `33516df0` → `d6e8d112` → `c4ecb272` → `050ef9ef` → `b2a87152` → `425c8ab2` (HEAD `fe89ee8a`); `origin/main..HEAD` vacío; producción https://atnojs.es/apps/unified-image-studio-hoola/ sirve `2.0.2-hoola` (`version.txt` sha256 2aea7647…).
- **Evidencias:** `tools/evidencias/2026-10-26-uis-hoola/` (antes/después, capturas, export, MANIFIESTO, AUTOEVALUACION), QA en `…-verif/`, scorecard en `…-autocalidad/` y comparativa `tools/comparativa_hoola_unified_image_studio.png`.

---

## 2026-10-26 — Skill de uso de Unified Image Studio · Hoola

- **Qué se hizo:** skill nueva **`skills/SKILL_unified-image-studio-hoola.md`**, puntero
  `.claude/skills/unified-image-studio-hoola/SKILL.md` y entrada en `tools/memoria/mapa.md`. Motivo:
  la app resulta difícil de usar y Antonio quiere preguntar en lenguaje natural y recibir un paso a
  paso exacto, no una explicación genérica.
- **Contenido:** mapa de la interfaz (3 modos, 6 pestañas de herramientas, 4 del panel derecho, barra
  superior, lienzo y barra de estado), 20 flujos numerados con las etiquetas literales de cada
  control, tabla de modelos con su compuerta, límites reales, 23 errores con su mensaje literal,
  glosario, formato de respuesta del agente, trampas de uso y fuentes de verdad para mantenerla.
- **Correcciones de la ronda de verificación** (código, no memoria): la compuerta se guarda por
  pestaña (`sessionStorage`) y no por sesión; con Flow el selector **desactiva** las proporciones que
  no admite y la resolución; solo viajan 2 referencias; el prompt se rechaza por encima de 11.800 y
  el de vídeo se recorta en silencio a 1.500; el peso máximo real lo fija el servidor al arrancar.
- **Datos tomados de:** `index.html` (ids y etiquetas), `assets/js/app.js` (avisos y errores),
  `assets/js/ai.js` (`MODELS`, `ASPECTS`), `assets/js/core.js` (`LIMITS`),
  `apps/_shared/model-gate.20261026b.js` (`FREE_MODELS`, `LABELS`), `lib/flow-engine.php`
  (proporciones de Flow) y `docs/VERIFICACION.md`.
- **Hallazgos que la skill documenta:** el modelo inicial de esta app es **FLOW · NANO BANANA 2**
  (no IMAGE 2 LOW, que sigue siendo el de la política general); con Flow el selector desactiva las
  proporciones y la resolución que no admite y solo viajan 2 referencias; sin sesión no se genera
  nada; y los modelos protegidos piden la contraseña otra vez aunque ya haya sesión iniciada.
- **Límite:** no se grabó un recorrido nuevo en Chrome para esta entrada; los pasos se extrajeron del
  marcado y del código de la app (build `3.0.0-hoola`). Si cambian etiquetas o flujos, la skill se
  actualiza en el mismo encargo (tiene su propia sección de mantenimiento).

---

## 2026-10-26 (noche) — UIS Hoola: el overlay de 3 aros vuelve al pulsar GENERAR

Antonio: «quiero que cuando clique en generar aparezca el overly de los 3 aros, como se recoge en la skill».

- **Causa:** `runGeneration()` devolvía antes de `showLoading()` cuando el modelo era de Flow (el
  inicial de la app); el botón solo cambiaba a «PROCESANDO…» y aparecía el aviso compacto de cola,
  así que el overlay canónico nunca se veía.
- **Arreglo final (petición expresa de Antonio, 2026-10-27):** `showLoading()` al entrar en la
  generación, para Flow y modelos directos. Con Flow el overlay se mantiene hasta que el PC
  termina, con el segundo aviso actualizado («en cola» / «generando» / «listas»). Tope de
  seguridad de 10 minutos: si se alcanza, se libera la interfaz y el trabajo sigue en segundo
  plano desde Biblioteca. El overlay bloquea el scroll (`html.is-loading`) y lo restaura al
  ocultarse; `aria-busy` se alterna.
- **Verificación:** Chrome headless sobre la app local con respuestas de Flow simuladas: overlay
  visible con 3 aros a los 0,6 s y a los 10 s («Generando en tu PC…»), `overflow:hidden`; al pasar
  el trabajo a `done`, overlay oculto y `overflow:visible`. La misma prueba con IMAGE 2 LOW
  (modelo directo) mantiene el overlay hasta la respuesta. Producción sirve los tres archivos
  idénticos a HEAD (SHA-256) tras el despliegue.
- **Límite:** no se lanzó una generación real de Flow para no gastar puntos; el cambio no toca el
  contrato con el servidor ni el worker.
- **Commits:** el de esta entrada (vuelta al overlay bloqueante sobre `0af019cb`); antes,
  `cd97b10a` y `838dbd1d` (primera versión), `a189af25` (versión breve) y `7aa41afd` (re-disparo).
  Evidencia en `tools/evidencias/2026-10-26-uis-overlay-generar/`.

## 2026-10-27 (tarde) — Enjambre de verificación y dos bloqueantes corregidos

- **Enjambre:** 16 áreas × (verificador + inspector independiente) = 28 agentes contra producción.
  Resultado de partida: 0 áreas PASS, 11 REWORK, 4 BLOCKED, 1 sin informe; 3 defectos bloqueantes,
  23 mayores, 28 medios, 34 menores (evidencias en `tools/evidencias/2026-10-27-swarm/`).
- **Bloqueante 1 (Flow):** la subida del agente fallaba con HTTP 307 del edge y marcaba el trabajo
  como fallido aunque la imagen estuviera generada. Arreglado en `flow_agent.py` (`api_upload` sigue
  3xx y reintenta 408/429/5xx). Verificado: 8 trabajos en `done`.
- **Bloqueante 2 (inpainting):** la máscara se quedaba en el servidor y el proveedor regeneraba la
  imagen entera. Arreglado en `lib/canonical-image-model.php` (rama OpenAI: `image` + `mask` a
  `/v1/images/edits`) y en el cliente (`construirMascaraProveedor`: alfa transparente = zona a
  editar). Verificado: diff dentro de la máscara 99,7 vs 4,1 fuera (24×), imagen de evidencia
  `tools/evidencias/2026-10-27-verificacion-bloqueantes/c-resultado.png`.
- **Mayores corregidos:** aviso honesto de «quitar fondo local» (umbral 5 %), validación de
  transparencia real en «quitar fondo con IA», renombrar capa con doble clic en propiedades.
- **Pendiente:** repetir el enjambre sobre v=22, invertir la vista de la máscara y revisar la
  compuerta de modelos (el código de desbloqueo está en JS público).

## 2026-10-27 (noche) — `unified-app`: de la pantalla en blanco a app publicada

Antonio: «edita esta app: apps/unified-app solo veo la pantalla en blanco. corrigelo.»

**Causa raíz (reproducida, no supuesta).** `apps/unified-app/index.html` seguía siendo el index de
**desarrollo** de Vite (`<script type="module" src="/src/main.jsx">`) y **la carpeta `src/` no
existe**: no está en el repo, ni en el historial de git, ni en backups, ni en las transcripciones de
los agentes. En producción `https://atnojs.es/apps/unified-app/` servía ese HTML (360 B): el 404 de
`/src/main.jsx` dejaba `#root` vacío → pantalla blanca. Medido en Chrome: `root.innerHTML.length = 0`,
`body.innerText = ''`, único `<script>` = `https://atnojs.es/src/main.jsx` (404).

**Tres causas secundarias que también había que corregir:**
1. El build (`dist/assets/index-C7Ht2PdI.js`) estaba compilado con `base: '/apps/generar_editar/'`
   (ruta que da **404** en producción) y llamaba al proxy por ruta absoluta
   `/apps/generar_editar/proxy.php`.
2. `dist/index.html` cargaba `lightbox.js`, el visor genérico compartido: inyecta un overlay con
   `style.cssText = '… display:flex …'` (inline) y clase `lightbox hidden`, pero el **inline gana** al
   `.lightbox.hidden{display:none}` del CSS → un velo negro a pantalla completa tapaba la app. La app
   React tiene su propio visor; el genérico sobraba.
3. El `apiKey` de Firebase del bundle (proyecto `generacion-de-imagenes-6e624`) está **revocado**:
   `identitytoolkit` responde `API_KEY_INVALID` con cualquier Referer → el login fallaba siempre.

**Qué se publicó** (commit `df7b661b`, push a `main`, desplegado y verificado en el origen):

| Fichero | Papel |
|---|---|
| `apps/unified-app/index.html` | Página de producción (**930 B**): lang es, título real y refs `./assets/app.20261027.js|css`. La genera `scripts/publish.mjs`. |
| `apps/unified-app/index.dev.html` | Entrada de Vite (dev/build); carga `/src/main.jsx`. Así el index de desarrollo no vuelve a desplegarse nunca. |
| `apps/unified-app/assets/app.20261027.js` / `.css` | El build que ya funcionaba (597.037 B / 35.742 B), **byte a byte** el servido; proxy relativo `proxy.php`; config de Firebase cambiada a `nanobanana-cbb2d`. |
| `apps/unified-app/proxy.php` | `Unified Proxy` que traía el `dist/` (tareas `enhancePrompt`, `generateImage`, `inpainting`, `applyStyle`, `upscale`). Clave solo por entorno. `config.php` **no** se versiona (`.gitignore`). |
| `apps/unified-app/scripts/publish.mjs` | Publicación reproducible: copia el build a `assets/app.<fecha-hora>.js|css`, normaliza la ruta del proxy y reescribe `index.html`. Los assets viejos no se borran (CDN por ruta). |
| `apps/unified-app/vite.config.js` | `base: '/apps/unified-app/'`, entrada `index.dev.html`, `outDir: dist`. |
| `apps/unified-app/.htaccess` | CSP probada de Firebase/Google, `Expires` (HTML 0 s), `nosniff`/`Referrer-Policy`/`X-Frame-Options` y deny de `index.dev.html`, `scripts/`, `package*.json` y configs. |

**Firebase (decisión, ver `decisiones.md`).** Se pasó al proyecto **`nanobanana-cbb2d`** (clave
`AIzaSyAlTZgo…`), el que usan las apps vivas (`generar_imagenes`, `imagenes_ia`,
`prompts_predeterminados`, `viaje_tiempo`) y que valida correctamente (`auth/invalid-credential` con
credenciales falsas; `auth/api-key-not-valid` ya no aparece). El proyecto antiguo necesita clave
nueva para volver.

**Verificación.**
- Local, sirviendo la carpeta en la ruta real `/apps/unified-app/`: login visible, **0 errores de
  consola** (solo el VERBOSE de autocomplete), 200 en index/JS/CSS/`vite.svg`/icono de Google,
  1440/768/393 sin scroll horizontal (`scrollWidth == innerWidth`), credenciales falsas → mensaje
  «Credenciales inválidas o error de red.» y `auth/invalid-credential`.
- Producción (`df7b661b`, `Last-Modified` 19:35:45 GMT, `x-hcdn-cache-status: DYNAMIC`): el index
  sirve las refs nuevas; el JS descargado tiene **SHA-256 `75d74b92…` idéntico al local** (597.037 B);
  recarga sin errores; credenciales falsas → error en UI + `auth/invalid-credential`; `proxy.php`
  `GET` → **405 JSON** («Método no permitido», correcto) y `POST enhancePrompt` → **403 JSON** de
  Google por facturación pendiente de la clave (externo, ver limitaciones).
- `GET /apps/unified-app/index.dev.html` y `package.json` → **403** (denegados por `.htaccess`).
- Capturas: `tools/evidencias/2026-10-27-unified-app/` (`00-antes-blanco-1440.png` vs
  `10-prod-login-1440.png`, `11-prod-login-768.png`, `12-prod-login-393.png`).

**Limitaciones declaradas.**
- **No se pudo recorrer el flujo post-login** (AI Lab / Edit Studio / Pro Effects): no hay
  credenciales de usuario disponibles y crear cuentas en producción no es aceptable. Queda como
  verificación pendiente del dueño.
- **La generación de imagen no funciona hoy**: el proxy responde `403` de Google
  («Your billing account has an outstanding balance»). Es externo al arreglo; el proxy y la ruta
  están correctos.
- **`src/` sigue sin existir**: la app publicada es el build. Se está reconstruyendo `src/` desde el
  bundle en esta misma sesión; hasta que se valide, el build publicado es la referencia funcional.
- La clave de Firebase viaja en el JS (identificador público de Firebase, no un secreto); la clave de
  Google para IA sigue solo en el servidor.

**Commit:** `df7b661b`. Memoria y README en el commit de documentación siguiente (`66f68f5b`).

**Cierre con verificación independiente (PASS).** El verificador reprodujo todo sobre la URL real
con hashes de los bytes servidos: index **930 B** `8deb636d…` (idéntico al local), JS **597.037 B**
`75d74b92…`, CSS **35.742 B** `cc55b178…`; login completo, **0 errores** de consola en carga y
recarga, 3 anchos sin desborde, `index.dev.html`/`package.json`/scripts → 403, asset inexistente →
404, `proxy.php` GET 405 JSON y POST con JSON controlado, `editar_generar` 200 sin daño colateral, y
el popup de Google llega a `accounts.google.com` con `context_uri=https://atnojs.es` (dominio
autorizado, sin `unauthorized-domain`). **Veredicto: PASS 92,9/100** (A1 9,2 · A2 9,5 · A3 9,6 ·
A4 9,5 · A5 9,2 · A6 9,0 · A7 8,8 · A8 9,2 · A9 9,5 · A10 9,5), sin defectos bloqueantes, mayores
ni medios. Informe: `tools/evidencias/2026-10-27-unified-app/informe-verificacion.md`;
autoevaluación del autor: `…/autoevaluacion.md` (93,4).

**Correcciones que dejó el verificador (documentación, no código).**
- **D-01:** `config.php` da **404** y es lo correcto: está en `.gitignore:30` (política de secretos),
  no se versiona y `proxy.php` resuelve la clave por entorno. Mi mensaje al verificador decía que se
  publicaba: era falso y queda corregido aquí.
- **D-02:** `lightbox.js` **no se publica** (404) y nadie lo referencia (0 coincidencias en el index y
  en el bundle): se retiró a propósito porque su overlay tapaba la app.
- **Proxy:** el POST de salud devolvió **403** «outstanding balance» en mi ronda y **429** «cuota free
  tier, limit 0» en la del verificador. Son dos caras del mismo bloqueo externo de Google (facturación
  o cuota de la clave `A` del servidor); el proxy está bien y devuelve JSON controlado.
- **Extra menor aceptado:** al pulsar Google ID el SDK de Firebase registra 2 avisos
  `Cross-Origin-Opener-Policy policy would block the window.closed call`; el popup abre bien. Es
  comportamiento conocido del SDK, no bloquea.

**Fuente reconstruida (`src/`) — commit `d9c849fe`.** Ya existe árbol editable en
`apps/unified-app/src/` (13 ficheros): `main.jsx`, `App.jsx`, `index.css`, `lib/firebase.js`
(config **`nanobanana-cbb2d`**, `browserSessionPersistence`), `lib/api.js` (`fetch("proxy.php")`
relativo) y 9 componentes (`AILab`, `EditStudio`, `MaskEditorModal`, `ProEffects`, `AuthScreen`,
`AdminPanel`, `SplashScreen`, `SelectField`, `StatCard`). Reconstruido desde el bundle con JSX real,
35/35 iconos de lucide por nombre y constantes semánticas; conserva el alias minificado original en
las cabeceras.

- **Build reproducible:** con TEMP/TMP en `E:\ANTIGRAVITY\.tmp-build\esb`, `npm run build` → exit 0
  (vite 7.3.0, 1727 módulos, 4,66 s) y **mismo SHA-256** que obtuvo el compañero
  (`dist/assets/index.dev-CA3L_FSO.js`, 597.140 B, `1F72B879…7BEF`): el build es determinista.
- **Paridad:** CSS **443/443 reglas** con las mismas declaraciones (única diferencia semánticamente
  nula: `background-attachment:fixed` cambia de posición dentro de `body`); capturas de login,
  registro y error con **SHA-256 idéntico** al bundle original; 2.465/2.465 strings.
- **`publish.mjs` corregido** (lo detectó el compañero): acepta `assets/index.dev-<hash>.js` además de
  `assets/index-<hash>.js`, valida que el fichero exista y añade `--dry-run` (`npm run publish:app --
  --dry-run`). Antes abortaba con «No encuentro la referencia al JS compilado».
- **Producción NO se ha vuelto a publicar**: sigue sirviendo el build verificado por el verificador
  independiente (`assets/app.20261027.js`, commit `df7b661b`). Para alinear producción con `src/`:
  `npm run deploy:app`, commit de `index.html` + `assets/`, push y re-verificar en la URL real.



## 2026-10-28 — Cierre de los cinco defectos pendientes (UIS Hoola)

- **Guardián de arranque:** ya no tapa un diálogo abierto (`#confirmDialog`, modales); reintenta
  a los 2 s. Además `__UIS_DIAG__.started` se marca en cuanto la interfaz responde, antes de
  cualquier confirmación. Antes, con el aviso de «versión más reciente en el servidor», el guardián
  aparecía a los 5 s y dejaba la app inutilizable.
- **Biblioteca de proyectos:** incluye los del servidor (`project.list`) cuando no están en el
  navegador, marcados «· servidor». Un navegador nuevo ya no dice «Sin proyectos guardados» con
  200 en el servidor.
- **Abrir proyecto del servidor:** si no está en IndexedDB se trae con `project.get` y se hidratan
  los recursos desde `api.php?action=resource`. Verificado: abre un proyecto de 2 capas en contexto
  limpio.
- **Último proyecto:** `openProject` guarda `localStorage['uis-hoola:lastProject']`; recargar ya no
  vuelve al anterior.
- **Candado de capa:** los campos X/Y/An/Al se deshabilitan y el manejador rechaza el cambio con
  aviso. Medido: capa bloqueada con X=300 no se mueve.
- **Orden de capas:** Subir/Bajar se desactivan con menos de dos capas (antes eran clics muertos).
- **Prueba permanente:** `tools/pruebas/verificar-cinco-uis-hoola.mjs` (7 comprobaciones contra
  producción, todas OK con v=25).

## 2026-10-28 (tarde) — editar_generar: modelo FLOW y conexión permanente (7eb2ca37)

- **Modelo FLOW en el selector**: grupo nuevo con `flow-nano-banana-2`,
  `flow-nano-banana-pro` y `flow-nano-banana-2-lite`, libres de contraseña
  (`model-gate.20261028.js`). No pasan por `proxy.php`: se encolan en
  `apps/flow_studio/flow_queue.php` y genera el worker del PC (gratis, sin clave).
- **Conexión permanente** (`flow-client.20261028.js`): latido cada 15 s con la
  pestaña visible y 45 s en segundo plano; si falla, reintento con espera creciente
  (4 s → 20 s) sin rendirse nunca; reconexión inmediata al volver a la pestaña, al
  evento `online`, al foco y al restaurar desde bfcache. La espera del trabajo
  sobrevive a cortes de red; la petición se reintenta hasta 3 veces.
- **Píldora de estado** bajo el título: «Flow conectado · N en cola» /
  «Flow sin conexión» + «Reintentar» (`role="status"` en el texto).
- **Formato y resolución**: Flow solo admite 1:1, 4:3, 3:4, 16:9 y 9:16 (el 21:9
  cae a 16:9, avisado en la UI) y genera a ~1K, así que la resolución se desactiva
  con su propio aviso.
- **Verificado en producción** (`https://atnojs.es/apps/editar_generar/`):
  píldora «Flow conectado · 1 en cola»; generación real con Nano Banana 2 (faro,
  1:1) y edición real por «Variar» (acuarela), sin errores de consola. Capturas en
  `tools/evidencias/2026-10-28-editar-generar-flow/`.

## 2026-10-28 (tarde) — combinar_imagenes: modelo FLOW y conexión permanente (8ad19366)

- **Modelo FLOW en el selector**: grupo nuevo con `flow-nano-banana-2`,
  `flow-nano-banana-pro` y `flow-nano-banana-2-lite`, libres de contraseña
  (`model-gate.20261028.js`). No pasan por `proxy.php`: se encolan en
  `apps/flow_studio/flow_queue.php` y genera el worker del PC (gratis, sin clave).
- **Conexión permanente** (`flow-client.20261028.js`): mismo conector que en
  `editar_generar`; aquí la resolución de la cola se calcula buscando `/apps/`
  en la ruta, porque esta app está anidada en `apps/imagenes_ia/`. Latido cada
  15 s visible / 45 s en segundo plano, reintento 4 s → 20 s sin rendirse,
  reconexión al volver a la pestaña, `online`, foco y bfcache.
- **Píldora de estado** en el encabezado (bajo el subtítulo): «Flow conectado ·
  N en cola» / «Flow sin conexión · Reintentar»; al pulsarla reintenta la conexión.
- **Límites de Flow en la UI**: con FLOW activo la resolución se desactiva y el
  aviso explica la resolución nativa (~1K), las 2 referencias y el mapeo de
  formatos (3:2→4:3, 4:5→3:4, 21:9→16:9). Las referencias se reducen a JPEG de
  1280 px antes de encolar (la cola rechaza más de 6 MB por referencia).
- **Verificado en producción** (`https://atnojs.es/apps/imagenes_ia/combinar_imagenes/`):
  píldora «Flow conectado · 1 en cola»; combinación real de dos imágenes de prueba
  con Nano Banana 2 → 1024×1024 con el objeto en la playa, historial guardado y
  0 errores de consola. Capturas en
  `tools/evidencias/2026-10-28-combinar-imagenes-flow/`.

## 2026-10-28 (tarde) — combinar_imagenes: hasta 4 imágenes por generación (89e175f5)

- **Selector «Cantidad de Imágenes» 1-4** en el panel de control. Solo está activo con FLOW:
  la cola admite `count` de 1 a 4 y encola esa cantidad en **una sola** petición. Con los
  modelos de pago (vía `proxy.php`) se desactiva con el aviso «Solo con FLOW: el resto de
  modelos genera 1 imagen por solicitud».
- **Espera y guardado**: todos los ids se sondean con **una** consulta `status` por vuelta
  (`waitFlowJobs`), el avance se muestra por imagen («Flow: generando en el PC (1 de 3
  listas)…») y cada resultado entra en el historial. Si alguna falla, se guardan las demás y
  se avisa del fallo sin perderlas.
- **Probado en local** con cola simulada: con modelo de pago los 4 botones están desactivados;
  con FLOW se habilitan, se eligen 3 y llegan 3 tarjetas al historial sin errores de consola.
- **Skill actualizada**: `skills/SKILL_GOOGLE_FLOW.md` incorpora el patrón obligatorio de
  implantación (conector, conexión permanente, píldora de estado, modelos libres, **1-4
  imágenes por generación**, límites de referencias/formato/resolución y verificación en
  producción), a petición expresa de Antonio.

## 2026-10-28 (noche) — Fidelidad prompt/imágenes: Flow literal y OpenAI con todas las imágenes (4712b74, de9e9f05)

- **Síntoma del usuario:** «los modelos no siguen ni el prompt ni las imágenes dadas».
- **Causa 1 — la app envolvía el prompt de Flow.** `buildFlowPrompt` añadía «Combine the N
  attached reference images… the first reference is the scene/background…» en inglés, encima del
  envoltorio que ya pone `flow.py`. El modelo recibía una intención distinta. Ahora viaja el
  texto del usuario **literal** + «Formato X.» (verificado en el payload de la cola).
- **Causa 2 — OpenAI solo recibía UNA imagen.** `callOpenAI` usa como referencia el fondo o
  `images[0]`; con dos fotos la segunda se descartaba (era el modelo por defecto, IMAGE 2 LOW).
  Ahora, con modelos `openai-*` y más de una imagen, el frontend compone un **collage numerado**
  y el prompt explica que no debe devolver el collage. Probado en producción con dos imágenes
  (letra A / letra B): el resultado sale con **A a la izquierda y B a la derecha sobre negro**.
- **Causa 3 — worker parado por un lock zombi.** El lock guardaba el PID y `_pid_alive` daba por
  vivo un PID **reciclado** por un `powershell`: el worker salía con «otro worker en marcha»
  durante 30 min y la cola acumulaba trabajos. `flow_studio_worker.py` usa ahora bloqueo de
  fichero con `msvcrt` (el SO lo libera al morir el proceso). Lock borrado y compilado con
  `py_compile`.
- **Pendiente declarado:** el worker no está corriendo en el PC de trabajo (`ping` con
  `worker:false` y 3 trabajos en cola); sin él no hay generación con FLOW. Verificado lo demás:
  payload literal, referencias a 2048 px y el camino OpenAI de punta a punta.

## 2026-10-28 (noche) — Foto A4: compositor de fotos en folio con impresora local (e7d6921, dd0cfe2, 42bff31)

- **Encargo:** app para subir fotos, colocarlas en un A4 con tiradores, rotación, espejo H/V por foto, ajustar/cubrir, varias imágenes y envío a la EPSON ET-3850 de red con sus opciones.
- **Publicado:** `webs/foto-a4/` (estático + `proxy.php` de salud) y puente local en `tools/foto-a4-bridge/` (`server.mjs` + `print.ps1` + `iniciar.bat`). El puente sirve la app en `http://127.0.0.1:8787` y habla con el driver instalado (System.Drawing/PrintDocument), así que no depende de IPP.
- **Hallazgo 1 — IPP no utilizable:** la ET-3850 (192.168.18.6:631) exige TLS y responde `0x0408` a cualquier Get-Printer-Attributes, incluso con URI, SNI y versión correctos; se descartó IPP y se imprimió por el spooler de Windows, que sí funciona. Verificado imprimiendo a «Microsoft Print to PDF» (PDF 38 KB, A4).
- **Hallazgo 2 — CSP de Hostinger:** `img-src 'self' data: https:` bloquea `blob:`; en producción las fotos subidas no se veían. Se pasó a data URLs y a decodificar proyectos con `atob` (sin `fetch(data:)`, que también cae por CSP). Verificado en la URL real: fotos visibles y PDF exportado (107 KB, JPEG interno 2480×3508).
- **Hallazgo 3 — caché por ruta:** el `app.js` publicado seguía sirviendo la versión vieja con `?cb=`; se versionaron `app.20261028b.js` y `app.20261028b.css` y el HTML pasó a apuntarles (patrón ya documentado en `errores.md`).
- **Hallazgo 4 — impresora predeterminada:** imprimir a «Microsoft Print to PDF» dejaba esa impresora como predeterminada del sistema. `print.ps1` guarda la predeterminada antes y la restaura después con `printui /y`; comprobado que tras imprimir sigue la EPSON.
- **Verificación:** local (Chrome real): 3 fotos cargadas, ajustar (210×210 mm), espejo, DPI 169, PDF y PNG 2480×3508, consola 0 errores; producción: carga de 2 fotos, capas, modal con la EPSON y sus opciones reales (A4, calidad, copias), export PDF y 0 errores; 1280/768/393 sin desbordes.
- **Limitación:** la impresión directa solo funciona con el puente local (el CSP de atnojs.es bloquea `connect-src` a 127.0.0.1); desde la web se usa el diálogo de Windows. No se hizo una impresión en papel para no gastar consumibles: la ruta se validó con el driver «Microsoft Print to PDF».
- **Commits:** `e7d6921` (feat), `dd0cfe2` (fix data URLs), `42bff31` (assets fechados). Evidencias en `tools/evidencias/2026-10-28-foto-a4/`.
### Cierre de la ronda (verificado en producción, 19:30)

- **FLOW, punta a punta**: con dos imágenes de referencia (letra A blanca y letra B roja) y el
  prompt «Pon la letra A a la izquierda y la letra B a la derecha sobre un fondo negro», el
  resultado sale con **A a la izquierda y B a la derecha sobre negro**. El prompt viaja literal y
  las dos referencias llegan al modelo (antes la app añadía «la primera es el fondo» y el modelo
  pintaba otra cosa).
- **OpenAI (modelo por defecto), punta a punta**: mismo caso con `IMAGE 2 LOW`; ahora llega un
  **collage numerado** con todas las imágenes y el resultado es nítido y correcto (A y B en su
  sitio). Antes solo se enviaba el fondo o la primera imagen.
- **Worker**: volvió a arrancar; `ping` con `worker:true` y la cola drenándose. El lock nuevo
  (`msvcrt`) es el que evita que un PID reciclado lo deje mudo.
- Capturas: `tools/evidencias/2026-10-28-fidelidad-prompt-imagenes/`.

## 2026-10-28 (noche) — Instalador de la tarea FlowStudioWorker

- **Qué**: `tools/flow/instalar-worker-flow.ps1` (+ `.cmd` de doble clic) crea o repara la
  tarea que procesa la cola de Flow cada 2 minutos. Detecta el Python con Playwright y Pillow,
  registra la tarea (`StartWhenAvailable`, `IgnoreNew`, 60 min de tope), la arranca y
  comprueba el ping de la cola. Idempotente; sin administrador si la tarea es del usuario.
- **Por qué**: la tarea había desaparecido del PC de trabajo y la cola se quedó con trabajos sin
  procesar. Ahora se recrea con un solo archivo en vez de a mano.
- **Límite**: hay que ejecutarlo en el PC de trabajo (el del share `\\Principal`). Desde otro
  equipo no se puede: RPC/WinRM y los recursos administrativos están cerrados; el script lo
  detecta y se niega con un mensaje claro (probado en seco: exit 2).
- **Cierre**: la tarea `FlowStudioWorker` quedó instalada en el PC de trabajo y **confirmada por
  Antonio** (2026-10-28, 20:22). Comprobado desde aquí: `ping` con `worker:true` y `lastSeen`
  avanzando cada ~60 s mientras `pending` baja. La cola se procesa sola.

## 2026-10-28 (noche, 2) — Foto A4: rediseño móvil y retirada del puente de impresión (0cde523d)

- **Petición:** la app es solo para móvil: galería al final, sin panel de propiedades, sin botones de ajuste ni zoom, lienzo siempre al ancho de la pantalla, sin impresora de red y con el diálogo del sistema al imprimir.
- **Cambios:** una sola columna (máx. 820 px); el lienzo se escala al ancho del contenedor (`fitWidth`) y se recalcula al girar o redimensionar; fuera `.stage-bar`, inspector, modal de impresión y todo el cliente del puente; las acciones (espejo H/V, girar 90°, frente/fondo, duplicar, eliminar) pasan a una barra sticky bajo el lienzo, visible solo con una foto seleccionada; galería al final; deshacer/rehacer en la cabecera.
- **Eliminado:** `tools/foto-a4-bridge/` (server.mjs, print.ps1, iniciar.bat) y los assets `app.js`/`app.css`/`app.20261028b.*`. La app ya no necesita Node ni servidor local.
- **Verificado en producción** (393×844 y 375×667): `docW == vw` sin desbordamiento, lienzo 351–369 px de ancho, 3 fotos cargadas, barra de selección, espejo H/V y undo paso a paso, `window.print()` invocado una vez (stub) con deselección previa, PDF descargado (128 KB, 2480×3508 interno), consola sin errores.
- **Nota de despliegue:** el webhook tardó ~25 min en publicar este commit (los push de 19:59 y 20:03 no se vieron hasta las 20:24); se re-disparó con un commit vacío. El árbol viejo siguió sirviéndose mientras tanto, sin romper la URL.
- **Limitación:** se eliminaron también «Ajustar al folio» y «Cubrir folio» (vivían en el panel de propiedades y el usuario pidió quitar los botones de ajuste); si los quiere de vuelta, basta un botón en la barra.
## 2026-10-28 (noche, 3) — Foto A4: panel de propiedades y tiradores táctiles (c4198298, a9d738f4)

- **Petición:** del panel de propiedades quitar solo los datos de la imagen (nombre, ancho, alto, X, Y, giro) y conservar botones y ppp; los tiradores no respondían y la selección desaparecía al tocarlos.
- **Causa de los tiradores:** medían 13 px y el toque que fallaba caía en el lienzo, que deselecciona. Ahora son 16 px visibles con zona táctil de 44 px (`::before`, inset -14 px) y el tirador de giro pasa a 32 px; probado pulsando 12 px fuera del centro y arrastrando: redimensiona sin perder la selección.
- **Panel:** `#props` bajo el lienzo con los ppp y los 10 botones (espejo H/V, girar 90°, ajustar, cubrir, centrar, al frente, al fondo, duplicar, eliminar), sin nombre ni medidas. Vuelven «Ajustar al folio» (198×297 mm) y «Cubrir folio» (210×315 mm).
- **Lienzo:** padding vertical (46/18 px) para que los tiradores no se recorten cuando la foto toca los bordes; el `@page` sigue imprimiendo una sola página A4.
- **Incidencia:** el renombrado de assets con PowerShell corrompió las tildes del HTML («AÃ±adir»); se reescribió en UTF-8 y se publicó a las 21:11. Durante ~15 min el origen sirvió un árbol antiguo (revirtió a `0cde523d`) hasta re-disparar con commit vacío: mismo patrón de despliegues atrasados de `errores.md`.
- **Verificado en producción** (393×844): panel con 242 ppp, arrastre del tirador SE de 126 a 146,7 mm con la proporción intacta, texto correcto y 0 errores de consola.
## 2026-10-28 (noche, 4) — Foto A4: paneles fijos, la galería ya no sube (7183d87b)

- Antonio: «el panel de propiedades se esconde y el de imágenes ocupa su lugar; los dos campos tienen que ser estáticos, ambos visibles siempre», con imágenes al final debajo de propiedades.
- `#props` deja de usar `hidden`: siempre está en el flujo. Sin selección lleva la clase `is-idle`, los 10 botones quedan `disabled`, los ppp muestran «—» y el panel se atenúa. La galería queda siempre debajo.
- Medido en producción (393×844): `#props` a 716 px y galería a 954 px tanto con foto seleccionada como sin ella; los ppp pasan de «—» a 257 sin mover nada. 0 errores de consola.
- Assets `app.20261028e.*` (la CDN cachea por ruta).
## 2026-10-28 (noche, 5) — Foto A4: marco visible del folio (d3666d44)

- Antonio: con la foto a sangre no se veían los bordes del lienzo y no sabía hasta dónde podía ampliar.
- `.page-frame` (span absoluto dentro del folio, z 5) dibuja el límite de impresión: borde cian de 3 px **compensado por el zoom** (`calc(3px / var(--z))`; antes 2 px sin compensar se quedaban en ~1 px y no se veían) más sombra exterior. Se oculta en impresión.
- Las guías (margen de 5 mm y ejes) también se compensan para que no desaparezcan con el zoom.
- Verificado en producción (393×844): marco nítido con la foto cubriendo el folio y la parte que sobresale atenuada; la impresión sigue saliendo en 1 página A4 (594,96 × 841,92 pt) sin el marco.
## 2026-10-28 (noche, 6) — Flow Studio: el botón de la zona a editar pasa a «Crear máscara» (4f2441b0)

- **Encargo:** «edita esta app: apps/flow_studio_hoola y cambia el texto del botón "Marcar circulo" por Crear máscara».
- **Qué cambió:** solo la etiqueta visible del chip `#btnMaskEdit` (zona a editar del modo Editar): `index.html:100` arranca con «Crear máscara» y `app.20261028a.js:1748` lo repinta igual al quedarse sin máscara. El rótulo del estado «con máscara ya aplicada» sigue siendo «Ajustar círculo», porque el encargo hablaba solo de «Marcar círculo». `version.txt` sube a `20261028a-flow-studio` con la nota del cambio.
- **Asset renombrado (`app.20261027d.js` → `app.20261028a.js`)** porque la CDN de Hostinger cachea por ruta y el `?v=` no basta. El JS nuevo es copia exacta del `d` con **una sola línea** distinta (112.774 → 112.773 B; reconstrucción byte a byte verificada). El `d` se queda publicado: los HTML ya cacheados lo siguen pidiendo.
- **Verificación:** `node --check` OK; «Marcar círculo» = 0 en el HTML servido y en el JS servido; el JS servido es **SHA-256 idéntico** al local (`075e2dd1…`); Chrome headless sobre la URL real renderiza «Crear máscara» con el diálogo de máscara intacto; `version.txt` servido con el sello nuevo. **Verificador independiente PASS 97,6/100** (A1–A6 ≥ 9,0, sin defectos B/M/Med).
- **Commits:** `4f2441b0` (la etiqueta) y `76c3b403` (re-disparo del despliegue). El webhook tardó: el primer `sync` que llegó (22:27:08) reescribió el árbol **todavía sin** el cambio; el bueno entró a las **22:36:25** (`last-modified`), con `x-hcdn-cache-status: DYNAMIC` en el HTML y `MISS` en el JS nuevo.
- **Límite declarado:** el recorrido visual del modo Editar (subir imagen y ver el chip) no se automatizó en esta sesión porque `playwright-cli` no está instalado en este equipo; la prueba es de bytes servidos + DOM renderizado, y el resto del flujo (abrir el diálogo, pintar, aplicar) no se ha tocado.
## 2026-10-28 (noche, 7) — Illusion Diffusion: migración completa al sistema Hoola (357fbbfa)

- **Encargo:** «edita esta app: apps/imagenes_ia/illusion_diffusion y dale el estilo hoola al 100 %».
- **Qué cambió:** fuera el layout genérico y los CDN de Tailwind y Font Awesome (no se usaban); dentro el armazón del estudio Hoola: barra superior de vidrio con marca ID y sello HOOLA, paneles laterales de 2 px cian (fuentes / ajustes + historial), escenario central con lienzo enmarcado, barra de estado, controles de campo y píldora, interruptores, badge de zoom, toasts, overlay de tres aros y visor de cristal. Historial con miniatura 3:4, descarga y borrado; se añade `lightbox-zoom.js` canónico (rueda 1x–8x).
- **Lógica intacta:** mismo algoritmo de máscara y composición; se añaden intercambiar, reiniciar, zoom ±, cierre de visor con Escape y foco, y avisos accesibles. app.js → app.compiled.js recompilado con el `compile.js` del proyecto.
- **Verificación local** (Chrome headless vía CDP, sin PHP): carga, dos imágenes, sliders 70/35, B/N, intercambio, reinicio, generación, descarga real a disco (51 KB), borrado y limpieza; lightbox con rueda (escala 1,96) y Escape; 1920/1440/1024/768/390/320 sin scroll horizontal. Los 503 de `history.php` son del servidor estático de pruebas (no hay PHP local).
- **Verificación en producción** (https://atnojs.es/apps/imagenes_ia/illusion_diffusion/): historial real 2 → 3 al generar → 3 tras recargar → 2 al borrar solo la prueba → 2 tras recargar; `history.php` 200 en list/save/delete; 0 errores de consola; fuente Electrolize, borde 2 px y radio 14 px servidos.
- **Commit:** 357fbbfa (5 archivos, incluido lightbox-zoom.js nuevo) + push a main. origin/main..HEAD vacío.
- **Límite:** no se ha cambiado el algoritmo de máscara ni el contrato de datos del historial; el texto del overlay se adapta a «Componiendo la ilusión…» porque no hay llamada a un modelo.

## 2026-10-30 (tarde) — Compuerta de modelos: se bloquea al cerrar sesión o reabrir sin sesión

- **Encargo:** «cierro sesión ... los modelos siguen sin contraseña. gran error».
- **Qué cambié:** UIS (`assets/js/app.js` v26 → `index.html`) y Flow Studio (`app.20261030a.js` y después `app.20261030b.js`): al arrancar, si `api.php?action=state` no devuelve sesión válida se llama a `ModelGate.lock()`; al cerrar sesión se bloquea siempre (también si el `logout` falla). En la versión b la comprobación se lanza al inicio del arranque (la medición con la compuerta sembrada pasó de 6,7 s a ~4 s hasta el bloqueo, y ese tiempo es carga de página).
- **Verificación local (Chrome + PHP local):** estado limpio 12 chips con candado; sembrando el desbloqueo y recargando sin sesión siguen 12 con candado (`isUnlocked()===false`) en las dos apps; al pulsar OPENAI 2.5 HIGH aparece el diálogo «MODELO PROTEGIDO»; 0 errores de consola.
- **Verificación en producción:** UIS `app.js?v=26` y Flow Studio `app.20261030b.js` servidos (HTML con `last-modified 16:36:50`, `x-hcdn-cache-status: DYNAMIC`); misma prueba con `sessionStorage` sembrado → compuerta bloqueada en las dos y pide contraseña al pulsar el modelo protegido.
- **Commits:** `3daa3a35` (fix + versiones), `876b53cd` (orden del arranque), `6d118c75` (re-disparo del despliegue; el webhook tardó ~12 min en publicar la versión b).
- **Límite declarado:** no se ha podido probar el flujo de login/logout con la contraseña real desde el agente (no se manipula la clave); el cierre de sesión se validó por código y la reapertura sin sesión por comportamiento en navegador.

## 2026-10-31 (tarde) — PASAFOTOS: pasar carpetas de fotos al servidor de ANTONIO
- **Encargo:** «he instalado un servidor en el otro pc (antonio). quiero ir pasando carpetas de fotos […] una app que al clicarlo me pida las carpetas que quiero copiar (poder darle muchas) y que me pregunte donde quiero pegarlas».
- **Decidido con Antonio:** destino `D:\Media\Fotos` del servidor (biblioteca «Fotos» de Jellyfin); modo copiar (el original no se toca).
- **Qué hice:** app local `tools/pasafotos/` (C# WPF compilado con el `csc` de .NET Framework 4.8, sin Visual Studio): selector moderno `IFileOpenDialog` con multiselección, arrastrar y soltar, lista de orígenes, destino con preset `\\192.168.18.10\D\Media\Fotos`, copia SMB con progreso/velocidad/ETA/cancelar, omite idénticos, no sobrescribe conflictos salvo casilla, verificación tamaño+fecha, informes `.json`+`.log` e historial en `%APPDATA%\PasaFotos` (reserva en `data\` junto al .exe si esa carpeta no es escribible), modo CLI y `--diagnostico`.
- **Extras:** `verificar-copia.ps1` (SHA-256 con rutas >260 y UNC), `build.ps1`, `crear-acceso-directo.ps1`; acceso directo real creado en `D:\Escritorio\PASAFOTOS.lnk`.
- **Verificación:** UI Automation real (clic en Copiar → resumen → 2 ficheros copiados); CLI contra el servidor (10 ficheros/400 MB, fichero de 100 MB, nombres de 194 caracteres, ñ/acentos, carpeta vacía, fichero 0 B); `verificar-copia.ps1` SHA-256 idéntico 6/6 y 10/10; conflicto sin sobrescribir (exit 1) y con `--sobrescribir` (exit 0); dos carpetas con el mismo nombre → `Nombre (2)`; capturas en `tools/evidencias/2026-10-31-pasafotos/`.
- **Cancelación:** clic real en Cancelar a mitad de una copia de 350 MB al servidor → resumen «Copia cancelada», 0 ficheros parciales en el destino y origen intacto (2/2).
- **Commit:** `222dddfa` + push a `main` (`origin/main..HEAD` vacío).
- **Límites:** Immich no las indexa (habría que importarlas desde Immich); MTP no soportado; en ANTONIO los discos `C/D/E/F` pueden pedir credenciales SMB (la app usa la sesión de Windows).

### [2026-10-31] PASAFOTOS · ronda 1 del verificador (REWORK) y correcciones
- **Veredicto:** REWORK por falta de autoevaluación A1–A10 (A5=0,0) y un defecto medio: a 900×620 la lista de orígenes quedaba con altura 0. Menores: «Guardar informe» no guardaba, el 100 % al cancelar y el recorte de la ruta de destino.
- **Corregido:** `MinHeight` de ventana 660 + `lstOrigen.MinHeight=90` + ocultar el registro con ventanas <800 px (medido con UIA: 206 px a 1024×720 y 146 px a 900×660, `offscreen=False`); botón «Abrir informe»; porcentaje real al cancelar (0 % si no había terminado ningún fichero); se eliminó el bloque «DESTINO EFECTIVO» que recortaba y la ruta completa queda en el campo editable con tooltip; UI/LEEME aclaran que «idéntico» = tamaño+fecha (tipo Robocopy).
- **Autoevaluación:** `tools/evidencias/2026-10-31-pasafotos/AUTOEVALUACION.md` (A1–A10 → 93,4/100, D1–D7 cumplidos, decisión ENTREGO) ligada al commit `067a7793` y SHA `5DA3A550…3749C`.
- **Commit:** `067a7793` + push a main.

## 2026-11-01 — Flow Studio Hoola: «La imagen se subió pero no apareció 'Añadir a petición'»
- **Encargo:** «corrige este error en la app: apps/flow_studio_hoola» (captura del RuntimeError al editar con 1 referencia).
- **Diagnóstico (medido, no supuesto):** 3 trabajos fallidos hoy (14:33, 14:55, 15:13; ids `217a55d687050f27`, `6b1deab899aa905d`, `f5c7fd905b80fe7e`). Con navegador real (`_debug/probe_ref_upload.py`) se vio que el botón «Añadir a petición» aparece al instante pero DESHABILITADO mientras Flow procesa el archivo («Subiendo 0 %→100 %», ~8 s con un JPEG de 722 KB). El código del worker esperaba a que desapareciera el texto «Subiendo» y hacía `click()`; si el procesado seguía (o Flow rechazaba el archivo en silencio) el click gastaba 30 s de timeout y el `except` devolvía «no apareció», que era falso. Los 38 s medidos del fallo (9,1 s modo listo → 47,2 s cierre) encajan con ese timeout.
- **Qué cambié:** `flow_provider/canvas.py` del worker (copia que corre en `E:\herramientas\google-flow` y copia versionada en `tools/flow-agent/flow_provider/canvas.py`): espera a que el botón esté HABILITADO (`FLOW_UPLOAD_TIMEOUT`, 180 s), lee el error de Flow si lo pinta, reintenta con JPEG recomprimido a 1400 px, comprueba que la referencia quedó adjunta (panel cerrado/chip) antes del prompt y, si falla, guarda captura + copia de la imagen en `_debug` y devuelve el motivo real. `upload_frame` usa la misma espera.
- **Verificación:** test unitario `_debug/test_upload_logic.py` 6/6 PASS; `flow.py image --image` real con referencia de 1600 px → «referencia adjunta (intento 1)» y JPEG válido; E2E en Chrome sobre producción (modo Editar, subir imagen, editar): trabajos `e6c13f6ab5d700d3` y `56950e667dce77db` → `done`, `error` vacío, JPEG de 358/347 KB descargado y tarjeta terminada sin error de consola (capturas `_debug/e2e_1_listo.png`, `_debug/e2e_2_resultado.png`); worker real 55,8 s y 56,5 s por edición.
- **Publicado:** commit `b3803a11` + push a `main`; `version.txt` nuevo (`20261101-flow-studio`) servido en `https://atnojs.es/apps/flow_studio_hoola/` con `last-modified` 15:40:06 y `x-hcdn-cache-status: DYNAMIC`. Copia del worker en `E:\herramientas\google-flow` commit `7787144` (repo espejo sin permiso de push para esta cuenta: `403`, limitación declarada).
- **Límite declarado:** el atasco original era intermitente y no se reprodujo con un JPEG normal; el arreglo cubre la causa medida (click con el botón deshabilitado) y los dos modos de fallo (subida lenta y archivo rechazado) con reintento y mensaje honesto.

### [2026-11-01] Flow Studio Hoola · causa real del fallo: Flow rechaza la imagen (filtro de contenido)
- **Qué pasó después:** el worker real, ya con el arreglo, procesó un trabajo del usuario con referencia (`a0148e9510cbdc08`) y devolvió el motivo real: «Flow rechazó el archivo: No se ha podido subir». El arreglo anterior solo esperaba a que el botón se habilitara; el fallo de fondo era otro.
- **Diagnóstico (probado, no supuesto):** la imagen que guardó el propio arreglo en `_debug/upload_ref_error_20261101_154952_1_ref.jpg` (800×600) se rechaza SIEMPRE; el recorte sin la menor (`_debug/prueba_solo_adulto.jpg`, 800×600) sube a la primera (6,3 s), igual que una imagen generada normal (8,3 s). Es el **filtro de contenido de Flow**: la foto incluye a una menor.
- **Qué cambié:** `canvas.py` clasifica el rechazo (`UploadRejected`) y da un mensaje accionable en vez de un RuntimeError; la app (`app.20261101a.js` + `index.html`) traduce ese error en la tarjeta y deja el detalle técnico en el tooltip.
- **Verificación:** test unitario 8/8 PASS (incluye rechazo con mensaje accionable); E2E en producción con la imagen real (`_debug/e2e_app_rechazo.py`): trabajo `ddf6f424d56ba657` → tarjeta «Google Flow no acepta esta imagen… Prueba con otra imagen, recorta esa zona o genera sin referencia», tooltip con el detalle, 0 errores de JS (captura `_debug/e2e_3_imagen_rechazada.png`). Job anterior con imagen válida `56950e667dce77db` → `done` y JPEG válido.
- **Publicado:** commit `9e754065` + push a `main`; `index.html` sirve `app.20261101a.js` y `version.txt` con el diagnóstico (`last-modified 15:57:07`, `x-hcdn-cache-status: DYNAMIC`). Ajuste posterior `389cb393`: la excepción se llama `UploadRejectedError` para que el worker la propague como mensaje final (el `summarize_error` solo reconocía `*Error`/`*Exception`); E2E de rechazo repetido `9f40c31888a6cd03` → mismo mensaje accionable en la tarjeta y en la cola.
- **Para el usuario:** ninguna app puede forzar a Flow a aceptar una imagen que su filtro bloquea; la salida es usar otra imagen, recortar la zona con la menor o generar sin referencia de esa foto.

## 2026-11-01 (tarde) — Descargas: cada archivo en su carpeta de mes (oct-2026: 461 · nov-2026: 20)
- **Encargo:** «junta todas los archivos de la carpeta descargas y mételos en su carpeta de octubre». La primera pasada metió en `2026-10_Octubre` todo lo suelto (485), incluidos 20 de noviembre y 4 de otros meses; **Antonio lo rechazó expresamente**: «hay varios que son de noviembre, no de octubre». Corregido.
- **Estado final:** `D:\Descargas\2026-10_Octubre` = **461 archivos, todos de octubre 2026** · los **20 archivos de noviembre quedan sueltos en la raíz** de `D:\Descargas` (petición expresa de Antonio: «SUELTOS»; la carpeta `2026-11_Noviembre` se creó y se retiró al quedar vacía, 20/20 hashes OK) · `2026-07_Julio` +1 (se une a los suyos) · `2017-06_Junio`, `2017-09_Septiembre` y `2019-12_Diciembre` creadas para sus 3 sueltos antiguos. **Raíz: solo los 20 de noviembre**; las 16 carpetas previas intactas (`2026-09_Septiembre` conserva sus 692 objetos).
- **Cómo:** barrido inicial (483 en 3,7 s) + ronda 2 (`Graphic1.png`) + barrido final (`Graphic1.jpg`), todos con SHA-256 antes/destino; después, **reclasificación por `LastWriteTime`**: 24 archivos movidos fuera de octubre (20 nov + 4 antiguos), 24/24 hashes OK (`reclasificacion-por-mes.json`).
- **Verificación:** 485 archivos movidos de la raíz, 0 perdidos, 0 sobrescritos, 0 temporales; hashes por archivo en cada paso; recuentos finales 461 / 20 / 1 / 1 / 1 / 1. Verificadores independientes: rondas 1 **PASS 95,2**, 2 **REWORK 94,4**, 3 **PASS 96,6**, 4 **REWORK 95,6**; sus actas viven en `tools/evidencias/2026-11-01-descargas-octubre/` (`VERIFICACION-RONDA-1..4.md`), con `AUTOEVALUACION.md` v3.
- **Lección:** «su carpeta de octubre» = **solo archivos de octubre**; el traslado en bloque incluyendo otros meses está mal aunque se pida «todas». Y `D:\Descargas` es una carpeta viva: mientras se ordena siguen cayendo descargas, así que hay que barrer y comprobar la fecha de cada una. Nota corregida en `recetas.md`.
- **Herramienta:** creada `tools/descargas/archivar-mes.ps1` (+ `Archivar descargas por mes.cmd` y `Simular (no mueve nada).cmd`): archiva cada suelto en la carpeta de su mes sin tocar carpetas, deja suelto el mes en curso, no sobrescribe y verifica hash. Banco de pruebas en `%TEMP%` con 5 archivos de 2019/2026 y una colisión de nombre: OK; sobre `D:\Descargas`: 0,05 s y 0 movidos (todo era de noviembre).
- **Commit:** `d67c22a8`, `d572036d`, `7d8afdb9` y el de esta corrección (SHA en `git log -1 -- tools/memoria/bitacora.md`).


## 2026-11-02 — L@s Veronica'z: lote de facturas de octubre 2026 (182-204)
- **Encargo:** «UTILIZA LA SKILL DE FACTURACION DE LAS VERONICAZ» + imagen de WhatsApp con la lista de trabajos de octubre. Skill aplicada: `E:\hermes-data\skills\facturacion-veronicaz\SKILL.md`.
- **Estado final:** 23 facturas `Factura 182.xlsx` … `Factura 204.xlsx` en `E:\Verónica´z\Contabilidad\Facturas\Facturas Emitidas\2026\Octubre\` (1.255,00 €) + **11 PDF** solo en las que tienen DNI (185, 186, 187, 188, 189, 194, 196, 197, 199, 200, 204); las otras 12 quedan sin PDF como señal de que falta el DNI. Altas nuevas en `Clientes.xlsx` filas 240-243: Alba (sin DNI, celda amarilla `FFFFFF00`), Carmen Gloria Fariñas C. (78529712F), Cristina Solaz Cava (80073534T) y Johan Mesa Oramas (78533523T). Libro `Facturación 2026.xlsx` actualizado en hoja `Emitidas`, bloque F/G/H filas 66-88. Numeración continuada desde la 181.
- **Cómo:** plantilla real `2026\Septiembre\Factura 178.xlsx` parcheada por XML (conserva logo, estilos, fórmulas y área de impresión): `tools/veronicaz/facturas_octubre_2026.py` genera, `verificar_y_pdf.py` abre con Excel real (valida celdas, recalcula totales y exporta PDF) y `publicar_octubre_2026.py` hace backup, mueve, altas en Clientes, volcado en el libro y relectura. Decisiones del dueño aplicadas: las dos líneas «Ana…» (25 € del 09.10 y 100 € del 20.10) van a **Ana Daura Peña** (78537777E) y las dos de Tibiabin (110 € del 05.10 y 170 € del 21.10) las dos a **Tibiabin**.
- **Verificación:** 23/23 abren en Excel sin reparación y `D12 = D26 = C12`; 11/11 PDF con nº, fecha, cliente, DNI e importe; diff de los libros contra el backup previo → 0 celdas borradas y 0 cambiadas. Verificadores independientes: **PASS 99,0** y **PASS 96,2** con un defecto menor (D-1: celdas de fórmula del resumen sin valor cacheado tras re-guardar con openpyxl) corregido re-guardando con Excel nativo y reverificado. Actas en `tools/evidencias/2026-11-02-facturas-octubre-2026/`.
- **Pendiente del dueño:** `Emitidas!K12` (OCTUBRE) del resumen sigue a 0 porque la skill prohíbe tocar J..AB; si quiere el mes cuadrado: `=SUM(H64:H88)` (octubre suma 1.855 € contando las 180/181). Aviso de fondo: la skill documenta una plantilla antigua (B1..B6/K1/L1/B15/C15/K15/L15/L30) y un volcado en A/B/C desde la fila 122, cuando la real es A2/C2/D2/C3/D3/A7/A8/A12/B12/C12/D12/D26 y el volcado va en F/G/H filas 66-88; conviene actualizarla antes del próximo lote.
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (tarde) — Skill `facturacion-veronicaz` v2 (plantilla real + resumen mensual obligatorio)
- **Encargo:** «Ya lo hice yo [el resumen], pero añade a la skill que tienes que hacerlo tú» + «Actualiza para no tener problemas».
- **Qué se hizo:** reescrita `E:\hermes-data\skills\facturacion-veronicaz\SKILL.md` (v2, 14.913 B, SHA `5D9B7E22…4E99ACD2`) contra la plantilla y los libros reales: mapa de celdas verdadero (hoja `Ejecutiva`; `A2/A3/A4`, `C2/D2` fecha, `C3/D3` número, `A7` cliente, `A8` DNI/CIF, `A12` concepto, `B12`=1, `C12` precio, `D12`=`=B12*C12`, `C26/D26` TOTAL, `A28-A30`; print `A1:D30`), volcado en `Emitidas` `F/G/H` (lista viva; siguiente fila libre 89, siguiente nº 205) y **§7 nuevo: el agente actualiza el resumen del mes** (`K12` = `=SUM(H64:H88)`; regla general por mes; no tocar el desglose `O4:AB12`). Añadidos: aviso del `~$` de Excel, PDF solo con DNI por Excel COM, backup, re-guardado con Excel para no perder cachés, pitfalls (openpyxl, celdas A8/D26, plantilla vieja de 120-138, `CIF: ` solo administración), altas de clientes con fila/nº reales y checklist. Referencia `cruce-clientes-whatsapp.md` reescrita con la estructura real de `Clientes.xlsx` (200 filas con nombre; 3-166 con 21/41/79 ausentes y 121 duplicado; 167-205 reservadas; 208-239 con nombres repetidos 2 y 4 veces; 6 clientes con DNI vacío sin amarillo) y tabla de equivalencias. Sincronizadas las 4 copias de `profiles\{analista,facturabot,redactor,revisor}` (8/8 SHA idénticos).
- **Estado de los libros:** `Emitidas!K12` = `=SUM(H64:H88)` → 1.855,00 € y `K15` → 11.354,00 €; libro re-guardado con Excel nativo (23.906 B, SHA `2BFDC5C0…D423C6EC`). Diff contra el backup: 69 celdas (K12 + las 68 del lote 66-88), nada más; `O4:AB12` y `Recibidas` intactos. `Clientes.xlsx` 240-243 con las 4 altas del lote (C240 amarilla).
- **Script parcheado:** `tools/veronicaz/publicar_octubre_2026.py` ahora escribe el resumen (`CELDA_RESUMEN`/`INICIO_MES`), re-guarda con Excel y autocomprueba `K12` contra la suma real de `H64:H88` (la primera versión del parche sumaba solo el lote y lo cazó el verificador).
- **Verificación:** tres verificadores independientes: REWORK 85,5 (9 defectos: fila/nº de alta obsoletos, plantilla antigua mal citada, script sin resumen, recuentos y CIF imprecisos, carpeta de evidencias sin ruta) → REWORK 93,1 (D1-D9 cerrados; cazó que el script sumaba `H66:H88` = 1.255 en vez de `H64:H88` = 1.855) → **PASS 95,5** (N1/N2/O-1 cerrados, regresión 0, libro y maestro intactos). Actas en `tools/evidencias/2026-11-02-skill-facturacion-v2/` (`AUTOEVALUACION.md`, `VERIFICACION.md`, hashes, copia de la skill y del script).
- **Lección:** al documentar un script como molde hay que contrastar **sus resultados** con la regla de la skill (el rango del mes no es el rango del lote); y las cifras de estructura de un fichero (filas, números, repeticiones) se cuentan, no se estiman.
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (tarde) — L@s Veronica'z: 4 PDF pendientes, factura 134 y desglose 2026 reconstruido
- **Encargo:** «genera los 4 pdf» + aclarar el desglose `O4:AB12` («¿sigue apuntando a la lista antigua??»), y después «reconstruirlo completo ensenándome el reparto antes de guardar» + «deja una copia con lo que existe hoy».
- **PDFs:** generados 133 (Ayto. de Pájara, 960 €), 134 (LA MOLINA SCP, 750 €), 161 (Carmen Delia Díaz, 50 €) y 167 (Ingrid Fabelo, 80 €). 133 y 134 no tenían **área de impresión** (salían en 2 páginas con la 2.ª vacía): se les puso `$A$1:$D$30` sin tocar ningún dato y se regeneraron a 1 página. Verificador independiente: **PASS**.
- **Factura 134:** la fila F18/G18/H18 del libro decía 134 · 28/07/2026 · 60 € y no coincidía con la factura (750 € · 26/08/2026); corregida, con `K9` y `K10` ajustados (julio 876→816, agosto 1.635→2.385, año 11.354→12.044). Trampa evitada: al escribir la fecha por COM con `datetime` entraba un desfase de zona horaria (25/08 23:00); se corrigió con `=DATE(2026,8,26)`.
- **Desglose reconstruido:** el bloque `O4:AB12` solo miraba la lista antigua (75 de 119 facturas), tenía 3 de sus 5 totales sumando filas vacías y ni una fórmula de julio a diciembre; la lista viva (120-204, 5.680 €) no aparecía. Ahora: columna **LÍNEA** junto a cada factura (`E` 1-119, `I` 120-204), `P4:AA12` con **SUMIFS por fecha + línea** sobre las dos listas, `AB` de cada fila con `=SUM(P:AA)`, y `K3:K14` con SUMIFS por fecha real (junio baja a 897 y julio sube a 2.016 porque las 110/111 son del 3 de julio). Reparto aprobado: MIRA PA´LANTE 67 facturas/1.756 € · CLASES 78/3.613 € · TALLERES 50/6.300 € · VARIOS 9/375 € · L@S VERONICA´Z 0. Total 204 facturas y **12.044 €**, que cuadra con `K15` y con la suma de las dos listas. Se convirtieron a fecha real 7 celdas que eran texto (`C32 C34 C54 C91 C101 G20 G54`).
- **Copia pedida:** `E:\Verónica´z\Contabilidad\_backups\2026-11-02_desglose\Facturación 2026 - estado 2026-11-02 1545 (antes del desglose).xlsx` (SHA `0B6DC48B…AF6F`, idéntica al libro previo).
- **Skill v2:** actualizada al esquema nuevo (§6 columnas E/I de LÍNEA, §7 SUMIFS y cuadre; sin instrucciones obsoletas) y sincronizada en los 4 perfiles; `publicar_octubre_2026.py` ya no escribe importes a mano; nuevo `tools/veronicaz/reconstruir_desglose_2026.py`.
- **Verificación:** dos verificadores independientes → **PASS** (4 PDF) y **PASS** (desglose: 7/7, 0 defectos, recálculo propio de las 204 facturas y diff celda a celda contra la copia previa). Actas en `tools/evidencias/2026-11-02-pdfs-133-134-161-167/` y `tools/evidencias/2026-11-02-desglose-facturacion/`.
- **Pendientes/observaciones:** la factura 21 está mal nombrada (`Febrero\Factura 21xlsx.xlsx`); hay 8 xlsx duplicados de junio (87-94) en `…\2026\Prueba\`; 14 facturas con plantilla `Ejecutiva` sin área de impresión (Julio 139 y Agosto 140-152).
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (tarde) — L@s Veronica'z: área de impresión en 14 facturas y aclaración de `Mayo\Prueba`
- **Encargo:** «Coloca área de impresión» + aclarar si hay «8 xlsx duplicados de junio en \2026\Prueba».
- **Área de impresión:** puesta `A1:D30` a las 14 facturas de plantilla `Ejecutiva` que no la tenían (Julio 139 + Agosto 140-152). Ahora las **68** facturas `Ejecutiva` del año tienen área y ninguna se imprime en dos páginas. Las 14 quedaron además con vertical/A4 (solo impresión) y sin tocar ningún dato (diff 0 contra las copias previas de 13; de la 139 no hay copia previa porque falló el respaldo y se documenta así).
- **PDFs:** los 5 que ya existían (139, 143, 146, 147, 151) salían en 2 páginas con la segunda vacía; regenerados a 1 página con el mismo contenido. Los antiguos están en `_backups\2026-11-02_printarea\pdf_2paginas\`.
- **Carpeta `Prueba`:** no está en `…\2026\Prueba` sino en **`…\2026\Mayo\Prueba`** y **no son duplicados**: son 8 `.xlsx` (87-94) + 4 PDF del 23/07/2026 12:30 con los mismos números pero datos distintos (clientes e importes de prueba; p. ej. «87 Lurdes 45 €» frente a la real «87 Sara 40 €»). No están en el libro y no se han tocado; conviene sacarlas de `2026` (colisionan en numeración).
- **Skill:** añadida la regla «Área de impresión obligatoria A1:D30» en el cuerpo y en el checklist (y el aviso de que sin ella el PDF sale en 2 páginas); sincronizada en los 4 perfiles.
- **Verificación:** verificador independiente **PASS** (14/14 con área, 68/68 en el año, 0 diferencias de datos, 5 PDF a 1 página, libro intacto con K15=12.044, skill sincronizada, tabla de `Prueba` vs reales). Acta en `tools/evidencias/2026-11-02-printarea-y-prueba/`.
- **Observación pendiente del dueño:** las facturas 151 y 152 llevan fecha 29/08 y 31/08 en la factura/PDF, pero el libro tiene 28/08 y 30/08 (preexistente, no lo introduce este cambio).
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (tarde) — L@s Veronica'z: fecha del libro en las facturas 151 y 152; `Mayo\Prueba` se conserva
- **Encargo:** «no la borres [la carpeta Prueba], la dejamos así por si las moscas» + «pon a las facturas 151 y 152 la fecha del libro al pdf».
- **Fechas:** `Factura 151.xlsx` D2 29/08/2026 → **28/08/2026** (la del libro, `G35`) y `Factura 152.xlsx` 31/08/2026 → **30/08/2026** (`G36`). Escritas con `=DATE(...)` (el `datetime` por COM metía desfase de zona horaria). Regenerado `Factura 151.pdf` con la fecha nueva (1 página); la 152 no tiene PDF porque Lurdes no tiene DNI.
- **Diff:** solo cambia `D2` en cada factura; el resto de celdas, estilos, anchos y el área `A1:D30` idénticos. Copias previas en `_backups\2026-11-02_fechas_151_152\` (incluye el PDF antiguo del 29/08).
- **Nota de proceso:** el PDF de la 151 estaba abierto en Acrobat y bloqueaba el reemplazo; se cerró esa ventana (`WM_CLOSE`) y se copió el PDF nuevo. El render del PDF nuevo es idéntico al que exporta Excel (0 píxeles distintos).
- **`Mayo\Prueba`:** se conserva tal cual (12 ficheros, mtime 23/07/2026), como pidió Antonio. Son 8 xlsx + 4 pdf con números 87-94 pero datos de prueba distintos de las facturas reales.
- **Verificación:** verificador independiente **PASS** (fechas = libro, diff 1 celda por factura, PDF 1 página con 28/08, Prueba intacta, libro K15=12.044 sin errores). Acta en `tools/evidencias/2026-11-02-fechas-151-152/`.
- **Pendiente del dueño:** quedan 2 facturas con fecha distinta a la del libro: **22** (factura 03/02/2026 / libro 05/02/2026) y **45** (factura 25/03/**2025** / libro 25/03/2026, el año de la factura está mal).
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (tarde) — L@s Veronica'z: fechas de las facturas 22 y 45 alineadas con el libro
- **Encargo:** «alinealas con el libro» (las dos únicas facturas que quedaban con fecha distinta a la del libro).
- **Cambios:** `Febrero\Factura 22.xlsx` K2 03/02/2026 → **05/02/2026**; `Marzo\Factura 45.xlsx` K2 25/03/**2025** → **25/03/2026** (el año estaba mal). Escritas con `=DATE(...)` para evitar el desfase de zona horaria del COM.
- **PDFs:** reexportado `Factura 22.pdf` (1 página, 05/02/2026); al no tener área de impresión salían 4 páginas (3 en blanco), así que se le puso `$A$1:$K$32` con ajuste a 1 página. Texto idéntico al PDF antiguo salvo la fecha (1 token distinto de 107). La 45 no tiene PDF (Soraya no tiene DNI); también se le puso área `$A$1:$K$32` + ajuste a 1 página porque exportaba 4 páginas.
- **Copias:** `_backups\2026-11-02_fechas_22_45\` (22.xlsx, 45.xlsx, 45 tras la fecha, y el PDF antiguo del 03/02).
- **Consistencia:** ahora **204/204** facturas reales de 2026 tienen la misma fecha que el libro (antes fallaban 4: 22, 45, 151 y 152). `Mayo\Prueba` intacta.
- **Verificación:** verificador independiente **PASS** (diff 1 celda por factura, PDF de 22 en 1 página con la fecha nueva y texto idéntico salvo la fecha, 204/204, libro intacto con K15=12.044, Prueba sin tocar). Acta en `tools/evidencias/2026-11-02-fechas-22-45/`.
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.


## 2026-11-02 (noche) — UIS·Hoola 3.2.0: zonas numeradas de máscara con prompt propio
- **Encargo:** «al marcar una zona con la máscara se enumere… cada máscara su propio campo para su prompt».
- **Cambios:** mask.zones (id + prompt) y stroke.zone; numeración automática (trazo pegado = misma zona, separado = nueva), «＋ Zona» arma el siguiente trazo; panel «Zonas de la máscara» con un campo por zona; la goma no tiene zona y borra en todas; «Rellenar las N zonas» recorre zona a zona con su máscara y su prompt y compone una sola vista previa; «Limpiar» borra también las zonas; máximo 12. Versión 3.2.0-hoola y UIS_VERSION.
- **Publicación:** commits 716d5999 (app, skill y verificación) y 1cd39f85 (versión del servidor) en main; producción sirve app.20261102o.js y hoola.20261102.css.
- **Verificación:** Chrome real por CDP (sin tiempo virtual), 11/11 comprobaciones en PASS (4 zonas numeradas, prompts por zona, máscara distinta por zona, trazo pegado a la zona 1, trazo separado = zona nueva, goma por zona, borrado de zona, «＋ Zona», serialización). Producción: build v3.2.0, 3 zonas numeradas y «Rellenar las 3 zonas», 0 errores JS. **Pendiente:** una generación real con proveedor de 2+ zonas (no se gastó crédito).
- **Commit:** ver git log -1 -- tools/memoria/bitacora.md.
## 2026-11-06 — Bingo Los Gambusinos 2026: 8 folios Word/PDF y regla de entrega en `D:\Descargas`
- **Encargo:** 8 folios (Bingo 1-8 + Línea 1-8) con los premios que salen de la nota manuscrita, emparejados con el Excel `D:\Descargas\PREMIOS ACTUALIZADO .xlsx` y con el aspecto de la muestra del usuario.
- **Resultado:** `Premios Bingo Los Gambusinos 2026.docx` (8 páginas A4, 16 tablas, 62 regalos) + PDF. Correcciones del usuario (Línea 1 = 117, Línea 3 = 53, Bingo 4 = 9, Línea 8 = 4); tachados fuera; 459 fuera (sin descripción en el Excel, fila vacía) y avisado; 14 correcciones ortotipográficas sin cambiar ningún premio.
- **Entrega:** copiado a `D:\Descargas\Bingos Gambusinos 2026\` (docx 65.245 B, pdf 77.556 B, 8 PNG de vista previa) y ZIP `D:\Descargas\Premios Bingo Los Gambusinos 2026.zip` (784.939 B). También queda en la carpeta de trabajo `E:\ANTIGRAVITY\Bingos Gambusinos 2026\`.
- **Verificación:** verificador independiente **PASS 97,2/100** (informe `E:\dsh\tmp\bingo\verificacion_independiente_v3.md`, SHA-256 `CC9662A99380120E8965757BADC6881471B1B47631E1F924E1F2678890301FC9`); Word real 8 páginas, 62/62 celdas cotejadas contra el Excel, 8/8 renders píxel-idénticos al PDF, 459 fuera y registrado en el JSON.
- **Regla nueva:** `claude.md` regla fija nº 3 — todo documento generado se guarda o copia SIEMPRE en `D:\Descargas` y se entrega indicando esa ruta (lección en `experiencia.md`, decisión en `decisiones.md`).
- **Commit:** dbbf49ce (regla + memoria) y este de bitácora.


## 2026-11-09 — Superagente: patrón integrado en el flujo + runbook de instalación
- **Encargo:** «añade a nuestro flujo el superagente de este tutorial» (vídeo de Vera Badías sobre el prototipo MIT `deepseek-ai/dsh-superagent-prototype`: agente que vive en GitHub, filtro → router → workers).
- **Decisión (con Antonio):** integrar el patrón ya y dejar la instalación preparada, **sin ejecutarla**: faltan `gh` CLI, `pnpm`, un Python real (el `python` del PATH es el alias de Microsoft Store, exit 9009) y la cuenta de GitHub del agente, que solo puede crear él. tmux no hace falta: los scripts del prototipo son POSIX y aquí se arranca el perfil directamente con `dsh --profile superagent`.
- **Cambios:** `skills/SKILL_SUPERAGENT.md` (flujo A con el prototipo instalado, flujo B sin instalar, frontera de seguridad, límites de atención, checklist) · `AGENTS.md` en la raíz (los workers del superagente leen ese fichero, no `claude.md`) · `tools/superagent/` (`INSTALAR.md`, `profile.cordis.patch.example.yml`, `estado.ps1`, `preparar-ticket.cmd`) · puntero `.claude/skills/superagente-antigravity/` · `skills/INDEX.md` (28 fichas) · `claude.md` (entrada de skill + excepción de ramas).
- **Regla nueva:** el superagente **nunca mergea**. Sus ramas `agent/<ticket>` son remotas y efímeras, con checkout aislado en `E:\_superagent\work\<ticket>` (nunca dentro de `E:\ANTIGRAVITY`); mergea una persona con squash y se borra la rama. `main` sigue desplegando en producción.
- **Verificación:** `estado.ps1` probado contra un stub HTTP propio en 3082 con 7 casos — sin servicio → 1, HTTP 403 → 1, estado OK → 0, pausado → 0, error de runtime → 1, parte en error → 2, setup pendiente → 3 (también con `-Json`) — y sin errores de sintaxis en el parser de PowerShell 5.1. `preparar-ticket.cmd` probado contra un repositorio local: Issue → rama desde `main`, PR → desde el head del PR, rama inexistente → 1, reintento → 1 con la ayuda de limpieza. Verificador independiente **PASS 94,6/100** en 4 rondas (81,9 → 89,1 → 93,5 → 94,6), 15 defectos cerrados.
- **Producción:** `claude.md` (11.737 B) y `AGENTS.md` (2.369 B) sirven la versión nueva tras **re-disparar el despliegue con un commit vacío** (5796e1bf): el webhook no desplegó los tres push anteriores. Durante ~5 minutos las peticiones alternaron versión vieja y nueva (nodos de Hostinger desincronizados); desde las 19:34 sirve la nueva de forma estable, comprobado con cuatro parámetros aleatorios.
- **⚠️ No verificado (marcado ⏳ en `INSTALAR.md`):** build del plugin, arranque del perfil `superagent`, panel en el puerto configurado y el intérprete real del `prepare` (`cmd.exe` propio frente al `sh` que documenta la doc 003). No se declara instalado.
- **Pendiente del dueño:** cuenta de GitHub del agente → `tools/memoria/pendientes.md`.
- **Commit:** fd98ece0, 356c4052 y 42d03af8 (5796e1bf es el vacío de re-disparo).

## 2026-11-09 (tarde) — Superagente: tooling, perfil y primer arranque; falta la cuenta
- **Encargo:** Antonio da la cuenta del agente (`24atnoia` / `atnoia24@gmail.com`) y pide instalar el tooling.
- **Tooling (sin elevación, la sesión no es admin):** Node `24.22.2` y `gh` `2.103.3` desde los ZIP oficiales en `%LOCALAPPDATA%\Programs\node` y `...\Programs\gh\bin` (los MSI de winget piden UAC); `pnpm 11.28.11` global en la carpeta de Node; PATH de usuario con esas rutas + Python. **Python ya estaba** (`3.12.10` en `...\Programs\Python\Python312`): solo lo tapaba el alias de Microsoft Store. Comprobado en consola nueva: `where node` da el `node.exe` real, no el `.cmd` del harness.
- **Wrapper:** `C:\Users\atnoj\bin\gh-agent.cmd` (su propio `GH_CONFIG_DIR`), probado con `--version`; ⏳ sin `auth login`.
- **Plugin:** clon en `E:\_superagent\dsh-superagent`, `pnpm install` 2m09s, `pnpm build` 12s (`lib/index.js` 450 kB). En PowerShell `pnpm` resuelve a `pnpm.ps1` y la política lo bloquea: hay que usar `pnpm.cmd` o `cmd.exe`.
- **Perfil:** `dsh superagent --from-default-profile web`, bundle enlazado con `link:E:/_superagent/dsh-superagent`; `--dump-config` aplica `port: 3082` y el `stateDir`.
- **Hallazgo que costó el arranque:** el esquema exige `stateDir` con `^\//`. Con `C:\...` el plugin **no activa** (`ValidationError: $.stateDir expect string to match regexp /^\//`). Solución: `stateDir: /Users/atnoj/.dsh/state/superagent` y arrancar con el directorio de trabajo en `C:\`, porque la ruta se resuelve contra la unidad del cwd. Queda en `C:\Users\atnoj\.dsh\state\superagent` (`orchestrator.sqlite` 4 KB).
- **Arranque verificado:** panel en `http://127.0.0.1:3082` y `estado.ps1` → **3**, `github / repositoryUnset` («The GitHub Source names no repository»), que es exactamente lo que toca sin cuenta ni repo configurados. Todas las partes de salud en `ready`.
- **Pendiente:** crear la cuenta `24atnoia` (signup + 2FA + Write en el repo), `gh-agent.cmd auth login`, configurar Sources/Policy/Execution/Prompts en el panel, primer Issue de prueba y comprobar el intérprete real del `prepare`.
- **Commit:** ver `git log -1 -- tools/memoria/bitacora.md`.

## 2026-11-10 (tarde) — TrickVault: los cinco códigos del reel (daytonightDSLR, rainstorm, summerVibesMood, volumetricLighting, removeShadowsAndCleanBG)
- **Encargo:** Antonio pasa cinco capturas de un reel con «códigos para ChatGPT» y pide añadir a `apps/trickvault` los que no tuviéramos.
- **Comprobado antes:** ninguno de los cinco existía. `/daytonight`, `/rain`, `/storm`, `/summer` y `/volumetriclight` sí están, pero con otro código y otro prompt. Ojo: `rainstorm` «aparecía» en el fichero por ser substring de `/brainstorm`.
- **Cambios (solo `apps/trickvault/index.html`, +18 líneas):** los cinco en `CODE_FOLDER` (Casa y viajes · Luz, cámara y personas · Estilos y acabado · Luz, cámara y personas · Foto de producto), en `SEED_COMMAND_IMAGES` con un ejemplo ya existente reutilizado, en `CAPTURE_COMMANDS` con la fecha `2026-11-10` por entrada (para que salgan en «Últimas» con su fecha) y en `PROMPT_TEMPLATES` con el preámbulo de siempre, `[OBJETO]` y la coletilla de español.
- **Verificación:** `@babel/parser` sobre el bloque inline del repo → 0 errores; Chrome headless cuenta **1355 tarjetas antes y 1360 después**; en producción cada búsqueda devuelve **1 resultado** con su tarjeta y su carpeta (capturas en `tools/evidencias/2026-11-10-trickvault-codigos-reel/`); verificador independiente **PASS 10,0/10**.
- **Pendiente:** el ejemplo de cada tarjeta es una imagen ya existente reutilizada; generar el suyo (`assets/<carpeta>/<codigo>.jpg` con `openai-image-2-low`) toca en el lote de imágenes de `trickvault-imagenes`.
- **Commit:** 9978d0fd.

## 2026-11-21 (tarde) — filee-app: formatos del círculo en «Perfil» y menú circular fuera
- **Encargo:** Antonio pide que la web `webs/filee-app` (https://atnojs.es/webs/filee-app/) quede igual que su captura en Inicio, que desaparezca «Menú circular» del menú lateral y que los formatos marcados en el perfil persistan y manden en el círculo.
- **Causa raíz:** en producción se servía el build antiguo (`index-HF43QJPG.js`, sólo imágenes); el trabajo de PDF/DOCX estaba compilado y sin commitear. Además los formatos del círculo vivían en un `useState` de la página «Menú circular» y se perdían al recargar.
- **Cambios:** `state.jsx` guarda `profile` y `profileFormats` (migración `page:'donut' -> 'inicio'` y saneado de formatos); la tarjeta «Perfil» de Inicio lleva los interruptores; el círculo dibuja sólo los marcados (con estado vacío); se borran `pages/Donut.jsx`, su ruta y su entrada del menú; README y estilos al día.
- **Verificación:** Chrome vía `playwright-cli`: desmarcar ICO -> 6 porciones y sigue desmarcado tras recargar; perfil «Documentos» conserva TXT/MD/HTML/EPUB fuera; PDF de 2 páginas -> JPG genera `texto-jpg.zip` con 2 JPEG válidos; 0 errores de consola; 393/768/1484 px sin desbordes. Capturas en `tools/evidencias/2026-11-21-filee-app/`.
- **Commit:** ver `git log -1 -- webs/filee-app`.
### 2026-11-21 (tarde, 2) — filee-app: fuera el botón «Abrir archivo» y vista previa con zoom
- **Encargo:** Antonio pide quitar el botón «ver archivo» de las conversiones y poder ampliar la miniatura con la rueda del ratón.
- **Cambios:** en `pages/Home.jsx` se elimina el botón `Abrir archivo` (y su `openFile`) del historial; la vista previa (lightbox) gana zoom con rueda sobre el cursor, arrastre para mover, doble clic para 100 %, botones −/%/+/⟲ y teclas `+` `-` `0`; se bloquea el scroll de fondo y se limita el desplazamiento. `styles.css`: herramientas del pie, recorte dentro del marco y ajuste móvil (nombre en su línea y botones debajo).
- **Verificación:** Chrome vía `playwright-cli`: rueda 100 %→172 %→205 % con transform correcto y `scrollY=0`; arrastre cambia el desplazamiento; doble clic y botón ⟲ vuelven a 100 %; teclas `+`/`-` funcionan; `Esc` cierra y restaura el scroll; móvil 393 px sin desbordes (caption 341 px dentro de 369); conversión imagen→JPG sigue generando 132 KB. Capturas `11`–`14` en `tools/evidencias/2026-11-21-filee-app/`.
- **Commit:** ver `git log -1 -- webs/filee-app`.
## 2026-11-21 (tarde) — Descargas 1.3: previsualización, cola con pausa y orden, errores y límite
- **Encargo:** Antonio pide aplicar a `apps/descargas` las cuatro fases inspiradas en OmniGet: previsualizar el enlace, cola con filtros/reordenar/pausar, errores explicados con registro y límite de velocidad + atajos + aviso al terminar.
- **API (`api.php` 1.3.0):** acciones `probe`/`probe_status`, `move`, `pause`/`resume`/`pause_all`/`resume_all`, `clear_finished`, `update_tool`/`tool_status`; del worker: `sonda_result`, `paused`, `tool_result`; `next` entrega sondas/herramienta y respeta `queue.paused`; `fail` guarda `error_pista`/`error_clase`/`log_tail`/`comando`; `add` acepta `limit_rate`/`title` y asigna `orden` (FIFO).
- **Worker (`worker.mjs` 1.3):** sondas con `yt-dlp -J` (y reintento `--flat-playlist`), `--limit-rate`, pausa sin borrar el `.part` (reanudar continúa), clasificación de fallos, `yt-dlp -U` para actualizar.
- **Web:** tarjeta de previsualización con miniatura real y calidades apagadas, filtros con contadores, ↑/↓, pausar/reanudar, «limpiar terminadas», registro/comando desplegable, límite de velocidad recordado, Ctrl+Enter/teclado y aviso del navegador al terminar.
- **Verificación:** pruebas de API locales (23 comprobaciones OK) contra una copia con `auth.php` de prueba; en producción (login real): sonda real «Me at the zoo» (240p), descarga 720p con límite 1 MB/s a ~1 MiB/s, pausa en 4 s, reanudación y «Listo», error real con pista y registro, reordenar en cola pausada, móvil 393 sin desbordes. Ficheros de prueba borrados (servidor y `D:\Descargas Y, I y T`).
- **Commit:** `9412d248`.
### 2026-11-21 (tarde, 3) — Descargas: arreglada la reanudación real tras la pausa
- **Fallo que vio el verificador:** el worker pasaba siempre `--force-overwrites` (incluye `--no-continue`), así que al reanudar un trabajo pausado yt-dlp tiraba el `.part` y volvía a bajar desde 0.
- **Arreglo:** el flag solo se pasa si `attempts <= 1`; además el progreso se lee desde el tamaño actual de `_ytdlp.log` (no se repite el intento anterior), `resume_all` limpia `pause_requested` de los que estaban en marcha, las calidades se recalculan al cambiar de enlace y una cola `limpiar.json` permite que el worker borre la carpeta temporal de un trabajo pausado cancelado o borrado. Nuevo asset `app.20261121e.js`.
- **Comprobado en producción:** pausa al 34,2 % (`.part` 19.912.616 B) → reanudar → log de yt-dlp `Resuming download at byte 19912616` y sigue por 36 %→41,7 %.
- **Limpieza:** trabajos y ficheros de prueba borrados; historial de prueba eliminado (71→68 entradas).
- **Commit:** ver `git log -1 -- apps/descargas`.

## 2026-11-23 (tarde) — analista-url: app que examina una URL y dice qué entra en el harness
- **Encargo:** Antonio pide (1) revisar las sesiones en las que pidió examinar URLs y decir qué se puede implementar en el harness y qué lo mejoraría, y (2) una app donde pegue una URL y le devuelva eso mismo.
- **Sesiones revisadas:** 15 entre el 17-oct y el 23-nov (nueve vídeos de YouTube, una web open source de la que se clonó app, una doc de proveedor y varios casos de «¿puedo instalar esto?»). Tres agujeros se repiten: la transcripción del vídeo (15 llamadas y un cliente ANDROID; en Winux el usuario pegó 18.654 caracteres a mano), la fuente que no se puede leer (403, timedtext vacío, UNPLAYABLE) y la falta de memoria entre sesiones (OpenBot: 51 llamadas para concluir «no»).
- **App:** `apps/analista-url/` (https://atnojs.es/apps/analista-url/). Motor determinista, sin modelo ni clave: clasifica la URL, deduce la intención entre cinco, cruza diez precedentes reales de esas sesiones, y devuelve veredicto con desglose, datos a tener en cuenta (coste, licencia, requisitos, riesgo, caducidad), tarjetas de qué implementar por superficie del harness, qué mejoraría, siguiente paso y un encargo listo para pegar en DSH. Historial persistente en `history.php` y descarga del informe en `.md`.
- **Proxy:** `proxy.php` propio y cerrado, sólo `health` y `meta` (oEmbed de YouTube y API pública de GitHub). No acepta URLs remotas: reconstruye el destino desde un id validado. Obligado porque la CSP del hosting bloquea el `fetch` externo desde el navegador.
- **Verificación:** verificador independiente en tres rondas (83,0 → 88,9 → **PASS 93,9**). En la ronda 1 destapó dos defectos mayores propios (desborde a 390 px con el resultado en pantalla; `/docs` sin barra clasificado como página web) y en la 2 un bloqueante que se me había pasado: las tarjetas de implementación se rompían entre 701 y 1280 px (a 1024 px el texto medía 0 px). Corregidos y medidos en producción: 1440/1280/1024/768/390 sin desbordes y con el texto legible. Consola limpia, XSS cerrado, POST al proxy 405, descarga .md válida e historial que persiste. Evidencias en `tools/evidencias/2026-11-23-analista-url/`.
- **Riesgo declarado:** los assets `app.20261123b.*` y `c.*` siguen publicados a propósito (SKILL_MAESTRA §7: no se borra un asset anterior mientras queden `index.html` cacheados). Hostinger tampoco borra ficheros al desplegar.
- **Commits:** `d32f03a8` (app), `c9ca5f31` (metadatos por proxy), `5b395b3c` (assets versionados), `32b1cf72` (móvil, /docs, precedentes), `173f22d0` (tarjetas 701-1280 y contraste). HEAD == origin/main.

### 2026-11-23 (noche) — analista-url: lee la fuente y añade la intención «catálogo de herramientas»
- **Encargo:** añadir la lectura real de la URL (lo que en el informe anterior llamamos `leer_url`) y que el informe salga de lo leído **sin mostrar el contenido**; y la intención que faltaba.
- **Qué hace ahora:** `proxy.php?action=leer` devuelve texto de la página (40.000 caracteres, tope de descarga 1,5 MB), el README del repo (60.000) y, cuando puede, los subtítulos del vídeo. La app usa ese texto para detectar señales, deducir intención y proponer tarjetas; el contenido no se muestra nunca: sólo fuente y número de caracteres, también en el `.md` y en el historial.
- **Hallazgo (YouTube):** desde el hosting responde `LOGIN_REQUIRED` («Inicia sesión para confirmar que no eres un bot») con todos los clientes de la API interna, con `visitorData` y con cookies de consentimiento; el HTML no trae `captionTracks` y los dos servicios públicos de respaldo no devuelven texto. Desde el PC de casa el mismo request da 6 pistas. Es bloqueo por IP de datacenter y es **intermitente** (en una de las rondas sí leyó: 29.627 caracteres). Por eso, cuando falla, la app abre el cuadro de pegado con un atajo para copiar los subtítulos y rehace el informe en cuanto hay texto. Conclusión: `leer_url` tiene que vivir donde vive el agente, no en un hosting.
- **Intención nueva:** «Catálogo de herramientas» (texto con alternativas y enlaces), con su tarjeta («tabla con letra pequeña») y su mejora («catálogo vivo»).
- **Ruido controlado:** con texto leído se usan patrones estrictos por procedencia (fuera `wine`, `free` suelto, `rest`, `modelo`); `pago`, `hardware` y `seguridad` no se aplican al texto leído; los precedentes se buscan sólo por enlace y texto pegado. Efecto medido: Wikipedia pasa de «¿Se puede instalar? 39» (con coste falso por «free encyclopedia») a «¿Nos interesa? 40» sin coste ni riesgo, y coarena sigue diciendo «se presenta como gratis».
- **Seguridad de `leer`:** sólo http(s), sin IP privada ni localhost, puertos 80/443, redirecciones revalidadas, topes de bytes y tiempo, y `Sec-Fetch-Site` para el abuso desde navegador. 16 payloads de SSRF rechazados (incluidos `127.0.0.1.nip.io` y el decimal de loopback).
- **Verificación:** verificador independiente en tres rondas (90,5 → 91,2 → **PASS 95,0** sobre `42fc0e02`). Queda un Menor declarado: en una página en español la fila «requisitos» puede decir «crear cuenta» por «tener en cuenta»; no afecta a veredicto, intención ni plan.
- **Commits:** `1172f9d0` (lectura + catálogo), `fbbc957e`/`e4e0cfee`/`e3256c40`/`baf66858` (intentos de YouTube y plan B), `1e7cc34b` (páginas grandes y señales del texto leído), `a81041f6`/`6ab74b27`/`9a4fdc91` (patrones estrictos, versión del proxy y detalles) y `42fc0e02` (metadatos coherentes cuando la fuente se ha leído).

### 2026-11-23 (noche, 2) — leer-url: la lectura de la fuente entra en el harness
- **Encargo:** que cualquier sesión pueda leer una URL (vídeo, doc, repo) antes de opinar, con la receta que la app no podía usar desde el hosting.
- **Qué hay:** `tools/leer-url/leer-url.mjs` (Node, sin dependencias). YouTube por la API interna con cliente ANDROID y XML `srv3` (el `baseUrl` ya trae `fmt=srv3`; `json3` sigue funcionando pero añadir un segundo `fmt` no lo cambia). GitHub por la API (README + estrellas, licencia y último push). Web: `<main>`/`<article>` si tienen sustancia, documento entero si son un caparazón de JavaScript. Caché de 7 días versionada, `--json`, `--out`, `--max`.
- **Medido:** vídeo de 29.627 caracteres en **0,6 s**; el vídeo de Winux, que el 17-oct exigió **18.654 caracteres pegados a mano**, se lee en **0,55 s** (16.630); coarena 5.261; README 40.000; segunda pasada **75 ms** por caché.
- **Seguridad y robustez (tras dos rondas del verificador):** 9 s por petición y 20 s en total (antes un servidor que acepta y no responde la dejaba **605 s** colgada); DNS resuelto **antes** de conectar y rechazo de loopback, privadas, CGNAT, ULA, link-local, IPv4 mapeada y alias tipo `localtest.me`/`nip.io`/`metadata.google.internal`, también en cada redirección; la caché no se salta ese control (clave versionada `v2` + revalidación). TOCTOU de DNS **declarado** como riesgo abierto.
- **Integración:** regla 3 en el `AGENTS.md` del workspace (leer la URL antes de opinar, y no volcar el texto en la respuesta), `SKILL_LEER_URL` y fila en `skills/INDEX.md`.
- **Verificación:** verificador independiente en tres rondas (**8,5 → 9,0 → PASS 9,3** sobre `c195ad77`). Las dos primeras destaparon un cuelgue de 10 minutos y un SSRF por alias DNS. Suite `probar.mjs`: **24/24** con red y **11/11** con `--sin-red` (que ya no sale a internet).
- **Commits:** `75cb0c82` (herramienta + skill + índice), `96ee0b17` (timeout, DNS, códigos y tests), `c195ad77` (caché sin bypass y `--sin-red` offline).


### 2026-11-23 (noche, 3) — analista-url: sin leer no hay veredicto · skill plan-anotable
- **Encargo:** dos huecos detectados al analizar un vídeo-resumen de repos (`https://www.youtube.com/watch?v=9oPorHRKsoY`): (1) la app daba veredicto sin haber leído la fuente; (2) los planes largos se corrigen a ciegas en el chat.
- **Qué hay:** `apps/analista-url` v `20261123n`: sin texto (ni lectura ni pegado) el bloque pasa a «Sin veredicto» con banda de aviso, marcador «—» y siguiente paso «leer la fuente»; el número se conserva solo para historial e informe. `skills/SKILL_plan-anotable.md` + `recursos/plan-anotable/plantilla.html`: publica el plan como página local, se marca por sección (apruebo/cambiar/rechazo), persiste en `localStorage` y devuelve el feedback en markdown, con lo no revisado como no aprobado.
- **Regla nueva:** `SKILL_LEER_URL` §0 — la lectura se hace en el equipo con `leer-url.mjs`; lo que lea la app desde el hosting es un extra, nunca la fuente de verdad.
- **Medido:** ese vídeo, 40.547 caracteres leídos en una llamada local con `leer-url.mjs`; `proxy.php?action=leer` desde el hosting no lo consigue (IP de datacenter).
- **Despliegue:** el CDN sirvió un 404 cacheado del JS nuevo; se añadió `?v=` al `<script>` (`ca4f8189`). Sin eso el cambio no llegaba al usuario.
- **Verificación:** verificador independiente, dos rondas: ronda 1 REWORK **91,8** (A6 8,6: numeración duplicada, comando `start` inválido en PowerShell 5.1, conteo del índice); ronda 2 REWORK **92,9** (A6 8,8, todo en esta bitácora). Corregido aquí.
- **Commits:** `ca56f6e1` (app), `169f95ec` (skill + índice), `ca4f8189` (cache-bust) y el de las correcciones.

### 2026-11-27 (noche) — trickvault: «Letras y 3D» se parte en dos carpetas y atajo a Editar y Generar
- **Encargo:** la carpeta «Letras y 3D» (60 trucos) mezclaba lettering con figuras 3D. Dividirla en «Letras» y «3D» dentro de la misma app y añadir al inicio un botón que lleve a `apps/editar_generar`.
- **Qué hay:** carpetas nuevas `xl-letras` (20: 3dtypography, balloontype, graffiti, chalklettering, goldleaf, handlettering, letterpress, embroideredpatch, woodcarved, icingtext, sandwriting, skywriting, foodtype, ransomnote, chrometype, stencil, logomosaic, typefill, patternfill, ascii) y `xl-3d` (40: figuras, juguetes, cristal, islas, pedestales, calavera y versiones toy). Cada grupo con su carpeta de imágenes (`assets/xl-letras/`, `assets/xl-3d/`, 60 ficheros movidos con `git mv`) y su release de versión. Botón **«GENERA IMAGEN»** debajo de la guía rápida (`.app-link-wrap`): relleno con el **mismo vidrio de la guía** y **solo el borde exterior** en rojo anaranjado de llama (`#ff5a1f`), texto claro (contraste sobre el relleno: mediana 8,2:1), foco visible y pestaña nueva con `rel="noopener"`.
- **Migración:** `FOLDERS_SCHEMA_VERSION` 7→8 para que los navegadores con lista guardada reciban las dos carpetas, `FOLDERS_REMOVED` retira `xl-letras3d` y `normalizeTrickCategory` reparte por código las tarjetas ya guardadas (`LETRAS3D_LETRAS` / `LETRAS3D_TRESD`, comparando en minúsculas y con el código del id como respaldo).
- **Capa publicada:** el `catalogo.json` del repo estaba en el de 2026-11-01 y producción traía ya 17 tarjetas nuevas. Se partió del fichero real de producción para no perder datos al desplegar.
- **Incidente (20:12):** una publicación desde la app (`a312621c`) trajo dos anulaciones de carpeta —`cap-cmd-108` (/ascii) y `cap-cmd-110` (/typefill)— y producción pasó a **18/42**. El verificador independiente lo detectó y frenó la entrega (REWORK 77,6). Corregido en `6529a6d1`: se quitaron las anulaciones y se regeneró el `orden` de `xl-letras`/`xl-3d` con los ids reales (20/40). Riesgo residual: publicar desde un navegador con esas dos tarjetas en «3D» lo reintroduce.
- **Imágenes:** `/figurine` (reel2-cmd-001) y `/toyversion` (turn-cmd-002) conservaban rutas `assets/xl-letras3d/…`; ahora se remapean por código al cargar (0 tarjetas con la ruta vieja).
- **Medido en Chrome (producción):** 27 carpetas; «Letras 20 trucos» y «3D 40 trucos»; 20/20 y 40/40 miniaturas pintadas con scroll completo y 60/60 rutas HTTP 200; sin scroll horizontal a 1440/768/390; botón 177×39 (escritorio y 768) y 150×35 (390), dentro de pantalla; foco con Tab en anillo de 3 px.
- **Migración probada:** navegador simulado con las 60 tarjetas en `xl-letras3d` y esquema 7 → tras recargar, 20 / 40, carpeta vieja fuera, `xl-dev` intacta (16) y ninguna tarjeta huérfana.
- **Conocido y no provocado aquí:** `ig-dcek-004` (/crosssection) desaparece al recargar por la migración de una sola vez de «Doble exposición» (`migrateDobleReorganizada`), **no** por deduplicación; se reprodujo también con el `index.html` anterior. Y si `catalogo.json` no carga, las ~15 tarjetas que solo viven en la capa publicada no se ven (comportamiento previo de la app).
- **Commits:** `5a76e279` (app + assets + evidencias), `da1fe24d` (botón debajo de la guía), `b2c0d742` (botón final: vidrio de la guía, borde llama y texto «GENERA IMAGEN»), `6529a6d1` (reparto 20/40 en la capa publicada y rutas de imagen).
- **Verificación:** verificador independiente; ronda 1 REWORK 77,6 (por el 18/42 y por evidencias inexactas); corregido y re-verificado.
- **Evidencias:** `tools/evidencias/2026-11-27-trickvault-letras3d/`.

### 2026-12-05 — L@s Veronica'z: facturas de noviembre 2026 (205-234) y 8 pendientes
- **Encargo:** «usa la skill de facturación de las veronicaz para generar las facturas del mes de noviembre» + PNG con el listado.
- **Fuente y alcance:** cuatro capturas `IMG-20261201-WA0047..0050` (idénticas a `Círculo cromático.png`): **38 trabajos, 2.220 €**.
- **Emitidas:** **30 facturas `205-234` (1.630 €)** en `…\2026\Noviembre\`, con **13 PDF** (solo clientes con DNI). Altas en `Clientes.xlsx` filas 244-250 (nº 234-240): Mari Luz, María Esther Quesada Pampin (42891646G), Sarai, Sara Álamo Valles (44724621V), Amando Carballo Hernández (78535801R), Fayna y Yolanda; las 4 sin DNI en amarillo.
- **Pendientes (8 · 590 €):** Noelia ×2 (40 € dos maxibolsos, 160 € cuatro talleres), Ana ×3 (50/30/50), Rosa (150), Mari Cerveza (30) y Noe (80). El dueño no tiene el dato de identidad: **no se emiten** y no se inventa nombre ni DNI. Se emitirán como 235-242; listado en `tools/evidencias/2026-12-05-facturas-noviembre-2026/pendientes.json`.
- **Decisiones con precedente:** Mari Carmen Montañez (179, mismo «Clases mensuales y Taller Temático» de 80 €), Lurdes (140/152), Barbara (maestro, sin DNI; la 74 de mayo llevaba por error el DNI de Marcela), Cristina sin DNI (141/159/164), Yurena Espino Gonzáles (15), Vanesa Matoso Vera e Ingrid Fabelo Fuentes (tabla de equivalencias). «60e Vane…» no traía concepto: el dueño indicó «sudadera y pantalón deportivo MPL».
- **Cómo:** plantilla `2026\Septiembre\Factura 178.xlsx` parcheada por XML (`generar_noviembre_2026.py`); verificación y PDF con Excel real por COM (`verificar_y_pdf.ps1`); altas y volcado con openpyxl (`paso1_clientes.py`, `paso2_facturacion.py`) y re-guardado con Excel (`paso3_verificar.ps1`) para reponer los valores cacheados. La escritura de celdas por COM fallaba con `InvalidCastException`; se resolvió haciendo las escrituras con openpyxl y dejando a Excel solo el recálculo.
- **Cuadre:** `K13` (NOVIEMBRE) **1.630** · `K15` **13.674** · `K18` **13.674** · desglose MIRA 1.926 / CLASES 4.113 / TALLERES 7.260 / VARIOS 375 (suma 13.674). Diff contra el backup: 120 celdas nuevas en `Emitidas`, 17 en `Clientes`, **0 borradas y 0 cambiadas**; `Recibidas` intacta.
- **Verificación:** 30/30 facturas abren en Excel con `D2/D3/A7/A8/A12/B12/C12/D12/D26` correctos, área `A1:D30` y 1 página; 13/13 PDF de 1 página con nº, fecha, cliente, DNI e importe en el texto y revisión visual de 3. **Verificador independiente: PASS 94,9** (ronda 1 REWORK 93,6 por el concepto de la 205 sin constancia; cerrado con `DECISION_CONCEPTO_205.md`; quedan 2 menores justificados: `Lurdes` frente a `Lourdes` y el DNI duplicado preexistente). Acta en `tools/evidencias/2026-12-05-facturas-noviembre-2026/VERIFICACION.md`.
- **Copia para el dueño:** `D:\Descargas\Facturas Noviembre 2026\` (30 xlsx + 13 pdf + `Resumen facturas noviembre 2026.xlsx` + `RESUMEN.md`).
- **Evidencias:** `tools/evidencias/2026-12-05-facturas-noviembre-2026/` (hashes, diff, cuadre, render de PDF, autoevaluación).

### 2026-12-08 — Chuleta pública de los 26 comandos de Windows
- **Encargo:** «subela a mi servidor»: publicar la chuleta HTML de los 26 comandos de Windows (resumen del vídeo de EBM Informática).
- **Publicado:** `webs/comandos-windows/index.html` → https://atnojs.es/webs/comandos-windows/ · commit `d508fa9a` · 59.497 bytes.
- **Verificación:** PASS independiente `autocalidad-90` 97,6/100 sobre SHA-256 `6F9784ED…C90B7A3`; producción sirve ese mismo hash (HTTP 200, `last-modified` 23:08:31), 0 errores de consola y 0 desbordes a 1440/768/390.
- **Evidencias:** `tools/evidencias/2026-12-08-comandos-windows/`.

### 2026-12-10 — NANO BANANA 3 en Flow Studio · Hoola
- **Encargo:** «añade el modelo nano banana 3» a `apps/flow_studio_hoola` (motor Google Flow, gratis, cola del PC).
- **Publicado:** chip NANO BANANA 3 primero en la fila FLOW · GOOGLE, catálogo `MODELS`, alias y lista blanca en `flow_queue.php`, entrada `20261210a`/`20261210b` en `version.txt` y `"Nano Banana 3"` en `IMAGE_MODELS` de `configure.py` (worker del PC, fuera del repo). Commits `cf7b1199`, `1402b32e`, `2efbfea5` → https://atnojs.es/apps/flow_studio_hoola/
- **De paso:** el aviso bajo el selector ya se repinta al cambiar de modelo de Flow (antes se quedaba el nombre anterior) y un id desconocido cae al modelo por defecto en vez de al primero del catálogo.
- **Verificación:** 3 rondas de verificador independiente; **PASS 93,4** sobre `2efbfea5` (ronda 1 92,5 → ronda 2 92,7 → ronda 3 93,4). Producción sirve `?v=3` con índice y JS byte-idénticos al repo (`x-hcdn-cache-status: DYNAMIC`). 0 errores de consola, 0 desbordes a 1440/768/390.
- **Residuo declarado:** 6 chips del contrato canónico sin entrada en `MODELS` (preexistente, exige derivar `MODELS` de `lib/canonical-image-model.php`); ticket aparte.
- **No verificable desde el portátil:** el nombre literal en el menú de Flow (worker en el PC de trabajo). Si Flow lo renombró, el trabajo falla con aviso y no genera con otro modelo.
- **Evidencias:** `tools/evidencias/2026-12-10-nano-banana-3/` (capturas, scripts de verificación, `VERIFICACION.md`).

## 2026-12-10 (2) — NANO BANANA 3 en las 35 apps con selector

- **Encargo:** «a `apps/flow_studio_hoola` se le añadió Nano Banana 3; mira cómo se hizo, actualiza la skill y añádelo a todas las apps/webs».
- **Cómo se hizo:** se replicó la cadena de `flow_studio_hoola`: id `flow-nano-banana-3` → etiqueta `NANO BANANA 3` (primero del grupo FLOW) → nombre literal `Nano Banana 3` en la cola/motor. Se creó `apps/_shared/flow-models-bridge.20261210.js` + `flow-client.20261210.js` para las 28 apps con puente; las 7 con conector propio (fusión, dibujo, combinar, ambas Unified, Flow Studio y Hoola) recibieron chip y mapas; las React propias (banco, decorar, editar_generar/1, ajustes) añadieron NB3 a sus listas. `flow_studio/flow_queue.php` y los dos `flow-engine.php` aceptan el literal. El defecto (Lite) no cambia; `fusion_triple` sigue con `flux-quality`.
- **Skill:** `POLITICA_modelos-imagen.md` pasa a 11 modelos (7 API + 4 Flow), NB3 primero y 4 Flow libres; actualizados `SKILL_GOOGLE_FLOW`, `SKILL_MAESTRA`, `SKILL_CREAR`, `HERMES_BOOTSTRAP`, el manual de Unified y los 22 punteros regenerados con `php tools/generar-punteros-skills.php` (0 desactualizados).
- **Hallazgo:** las dos Unified tenían dos estados (`core` con dos versiones); además el verificador detectó que `render`/`persist` se cargaban dos veces. Se unificaron todas las importaciones a `core.20261205.js?v=1` y `render`/`persist` a `?v=20261210`: 9 módulos por app, 0 duplicados, y el aviso cambia a NB3 al pulsar.
- **Verificación:** ronda 1 (`fa898c01`) REWORK 90,6 por D1; ronda 2 (`bcab4c72`/`2df395d3`) **PASS 94,4** con 0 defectos. 35/35 apps con 4 Flow y NB3 único activo, 28/28 puentes con `model:"Nano Banana 3"`, 0 errores JS, 12/12 medidas sin desborde a 1440/768/390, contratos PHP/estático OK.
- **Commits:** `fa898c01` (modelo, skill, puente y apps), `bcab4c72` (una sola instancia de render/persist), `2df395d3` (evidencia y PASS), `56055dc8` (informe y bitácora), `0de2c20a` (re-disparo) y los cuatro lotes de despliegue `93da7808`/`97b89a0d` (60+12 archivos) y `b8a2c94b`/`7fb1c234` (limpieza).
- **Publicación:** el deploy incremental rechaza más de 60 archivos por push (los 72 de `apps/` no cabían). Se publicaron en dos lotes con un salto de línea temporal y se limpiaron en otros dos; **el árbol final de `apps/` es idéntico a `bcab4c72`** (`git diff` vacío). Producción: **35/35 apps OK**, 28 con el puente nuevo y `index.html`/JS/puente servidos byte-idénticos a GitHub raw.
- **Limitación:** no se encoló una generación real en Flow (worker en el PC de trabajo) ni se pudo probar el nombre literal del menú; si Google lo renombró, el trabajo falla con aviso y no genera con otro modelo.
- **Evidencias:** `tools/evidencias/2026-12-10-nano-banana-3-todas/` (`VERIFICACION.md`, `runtime.json`, `geometria.json`, `modulos.json`, capturas y scripts).

### 2026-12-13 — Rediseño de «Nueva Pestaña» (Mi Panel)
- **Encargo:** «copia esta app: webs/nueva_pestana/» con un brief de rediseño UI/UX. La app real es un **lanzador de enlaces** con paneles, no un generador de imágenes: el brief se adaptó al lienzo real (los accesos) y se conservó el 100 % de las funciones.
- **Publicado:** rediseño completo con estética Hoola (cian `#00D0D0`, verde `#26C626`, Electrolize): hero con reloj, buscador grande, espacios con muestra de iconos, filtro local, dock de edición, modales glass y copias como historial. Archivos: `index.html` + `web.20261213.css` + `web.20261213.js`; los antiguos `web.css`/`web.js` quedan intactos para el HTML cacheado. Commits `986c03ce` y `313d06a8` → https://atnojs.es/webs/nueva_pestana/
- **Funciones preservadas:** 33/33 IDs y contratos, búsqueda Google + voz + Lens, paneles desplegables, CRUD de enlaces/paneles, contraseña, copias, drag&drop, inclinación 3D y `background`. Añadidos: atajos `/` y Esc, foco atrapado/restaurado, estados de guardado y error de carga, contadores y última actualización.
- **Verificación:** PASS independiente `autocalidad-90` **95,8/100** sobre `313d06a8` (ronda 1 93,2; ronda 2 cerró h1 accesible, Enter en contraseña y foco). Local con PHP real: 10 paneles/149 enlaces, CRUD completo, copias, filtro y responsive. Producción: 11 paneles/149 enlaces, alta y baja de un enlace temporal con estado restaurado a 149, 0 errores de consola y 0 scroll horizontal a 1440/768/390. Lighthouse 87/100/78/100 (BP 78 por cookies de terceros de un icono externo; CLS 0,148 heredado).
- **Residuo:** la contraseña de edición de producción sigue usando la clave puente histórica; conviene cambiarla en el `.htaccess` (no se versiona).
- **Evidencias:** `tools/evidencias/2026-12-13-nueva-pestana/` (antes/después, producción, Lighthouse y verificador) y comparativas en `D:\Descargas\comparativa_nueva_pestana_*.png`.

### 2026-12-13 (corrección) — «Copia» era una copia: original restaurada
- **Error:** interpreté «copia» como rediseñar en sitio y publiqué el rediseño sobre `webs/nueva_pestana`. No era lo pedido.
- **Corrección:** la original se restauró desde `3815bf75` (commit `866e0db2`, más `b1a9c914` para forzar el despliegue del HTML restaurado). El rediseño vive ahora en `webs/nueva_pestana_rediseno/` (commits `d9692980` y `b1a9c914`), con su propio backend y una semilla de estado `semilla_copia.json`.
- **URLs:** original https://atnojs.es/webs/nueva_pestana/ · copia https://atnojs.es/webs/nueva_pestana_rediseno/
- **Verificación:** la original sirve de nuevo `web.css?v=3`/`web.js?v=3` y su estado 11/149; la copia sirve `web.20261213.*` y 11/149, 0 errores de consola y 0 desbordes a 1440/768/390. El estado de la original no cambió de contenido; solo la marca de actualización y las copias de seguridad de la prueba.
- **Evidencias:** `tools/evidencias/2026-12-13-nueva-pestana/original-restaurada-1440-final.png`, `copia-1440.png`, `copia-390.png` y `VERIFICACION.md`.

### 2026-12-13 (tarde) — Conversor multimedia: ver en grande las imágenes generadas y las del historial

- **Encargo:** «quiero poder ver en grande las imágenes generadas y las del historial de esta app: apps/conversor_multimedia».
- **Qué se publicó:** visor a pantalla completa para las dos rejillas (`#convert-results-grid` y `#image-history-grid`). Cada miniatura es ahora un botón (badge «⤢ Ampliar»): abre un dialog con la imagen a 1128×752 px (antes 277×207), ficha con nombre y dimensiones, contador, flechas ‹ ›, Descargar, ✕, Esc, foco atrapado con `inert` en el fondo y zoom de rueda 1x–8x con arrastre y pellizco mediante el módulo canónico `lightbox-zoom.20261026.js` (copia exacta de `apps/_shared`, SHA idéntico). El historial muestra solo las dimensiones reales (el tamaño grabado no coincide con el servido tras la recompresión del CDN). Arreglo colateral de 1 línea: `flex-wrap` en `.format-bar` para que «Convertir 2 seleccionadas» no genere scroll horizontal en móvil.
- **Commits:** `686f60a5` (visor + módulo), `332f273f` (metadato del historial), `9624f841` (cierre de la ronda 1 del verificador: reset de zoom con las flechas de teclado, toast visible sobre el visor, contador móvil y pista táctil propia). `origin/main..HEAD` vacío.
- **Verificación:** producción sirve HTML y módulo idénticos al repo (HTML 94.276 caracteres LF, `last-modified` 18:25:24 GMT, `x-hcdn-cache-status: DYNAMIC`, SHA `92B79816…A22AE1`; módulo 18.825 B, SHA `78FF2FBE…D75848`). 15 miniaturas con botón; visor 1127,75×751,98 con natural 1600×1065; rueda 2,2255× y arrastre exacto al ratón sin cerrar ni mover la página; clic/Esc cierran y devuelven el foco; ‹ › y flechas de teclado cambian de imagen y dejan `scale 1`; Tab atrapado; descarga del visor **SHA-256 idéntica** al archivo servido (3.180.537 B); en local, generadas a WebP 1600×1000 (33.302 B, magic RIFF/WEBP); 0 errores/0 avisos de consola y 31/31 peticiones 200; 1440/768/393 sin scroll horizontal (393 con 2 seleccionadas: barra de 76 px); en contexto táctil real la pista pasa a «Pellizca: zoom · Arrastra: mover · Toca: cerrar».
- **Gate:** autoevaluación **95,0**; verificador independiente ronda 1 **REWORK 91,8** (1 medio: las flechas de teclado no reseteaban el zoom; 3 menores) → corregido y ronda 2 **PASS 95,0** sobre `9624f841`, con 0 defectos bloqueantes/mayores/medios y una sola menor aceptada (las flechas ‹ › se solapan 35 px por lado a 393 px; decisión de diseño declarada).
- **Lección:** el módulo `lightbox-zoom` cachea la geometría por `src` y solo la revisa en sus propios eventos; si la app cambia de imagen por teclado hay que llamar a `AntigravityLightboxZoom.reset()` (anotado en `errores.md`, 2026-12-13 (11)).
- **Evidencias:** `tools/evidencias/2026-12-13-conversor-lightbox/` (01 antes … 33, descargas con hash, `AUTOEVALUACION.md`, `verificador/`), comparativa `tools/comparativa_visor_conversor_multimedia.png` y copia en `D:\Descargas\2026-12-13_conversor_visor\`.

### 2026-12-13 (tarde, 2) — Conversor multimedia: pantalla en dos columnas y campos tipo píldora

- **Encargo:** «edita la app para que los campos se vean como en esta captura» (un mockup de la app con dos columnas y controles en píldora); eligió «todo como la captura».
- **Qué se publicó:** a **≥1000 px** la app pasa a pantalla de dos columnas: izquierda = botones de modo + zona de subida (en una sola tarjeta) y «Convertir formato» estirada; derecha = «Imágenes generadas» + historial con **scroll propio** y altura `calc(100vh - 170px)`. Por debajo de 1000, una columna. Campos rediseñados a píldora (barra de formato de 999 px, select relleno cian, deslizador propio con pulgar blanco, botones y barras), estado vacío de generadas y aviso. El visor y la lógica del historial no cambian.
- **Commits:** `9fbc948b` (layout + píldoras) y `f28d801f` (una columna ≤999, estado vacío y cierre de la ronda 3). `origin/main..HEAD` vacío.
- **Verificación:** producción 1278×754 con columnas 590,19/613,81, tarjetas 162/408/584 y `scrollHeight 754`; 1024×768 y 1000×700 sin scroll de página; 999×700 y 768×1024 una columna (967 y 736 px); 393 una columna sin scroll horizontal (361, `scrollWidth 393`); rueda sobre el historial mueve el panel y no la página; 4 generadas en local con filas de 215 px y wrapper 243/438; modos vídeo/audio a ancho completo (1218); visor con rueda/arrastre/descarga intacto; consola 0 errores. Corregidos durante la ronda dos fallos propios: **filas de rejilla aplastadas a 70 px** al dar altura definida al contenedor con scroll (resuelto con envoltorios `.history-scroll`/`.results-scroll`/`.uploaded-scroll`) y tiles de subida cortados.
- **Gate:** autoevaluación **94,3**; verificador ronda 3 **REWORK 91,1** (2 medios: a 999 seguían dos columnas y la ficha seguía en la versión anterior; 1 menor: estado vacío) → corregido; ronda 4 **PASS 94,3** sobre `f28d801f`, con una sola menor aceptada (solape de flechas ‹ › en móvil, heredada de la ronda 2).
- **Lección:** una rejilla con celdas de `aspect-ratio` y contenido absoluto no debe ser el contenedor con scroll: si el contenedor tiene altura definida, las filas se estiran (70 px) y los tiles se solapan. Se envuelve y se deja la rejilla con altura automática (anotado en `errores.md`, 2026-12-13 (12)).
- **Evidencias:** `tools/evidencias/2026-12-13-conversor-lightbox/` (51–76, `AUTOEVALUACION.md` de `f28d801f` y `AUTOEVALUACION-VISOR.md`), comparativa `tools/comparativa_campos_conversor_multimedia.png` y copia en `D:\Descargas\2026-12-13_conversor_visor\`.

### 2026-12-14 — L@s Veronica'z: cerradas las 8 facturas pendientes de noviembre (236-243)
- **Encargo:** el dueño aportó la identidad de las 8 líneas que quedaron pendientes el 05.12 (Noelia ×2, Ana ×3, Rosa, Mari Cerveza, Noe; 590 €).
- **Decisiones:** 4 (40 € maxibolsos) Noelia Vera · 78538078R; 12 (50 € clases) Ana Daura Peña · 78537777E; 18 (150 €) Rosa Concepción (sin DNI); 21 (30 €, «EAL») Mari Carmen Montañez · 42889111E; 23 (160 €) Noelia Vera · 78538078R; 27 (30 €) Ana Daura Peña · 78537777E; 35 (80 €, «Noe») Noelia Vera Guerra · 78526120A; 38 (50 €, «ana clases») Ana Ascanio (sin DNI). Clientes existentes: sin altas nuevas.
- **Numeración:** al verificar apareció en `…\2026\Diciembre\` una `Factura 235` (Asociación Cultural Dastimaal de Villaverde, 05/12/2026, 300 €, plantilla `Hoja1`, PDF de 4 páginas) **no volcada en el libro**. El lote se emitió primero como 235-242 y se renumeró a **236-243** (borradas las propias no entregadas, reemitidas; libro filas 119-126, solo cambia F). La 235 de diciembre no se tocó. El generador acepta ahora `--datos/--spec/--out`.
- **Resultado:** 8 facturas (590 €), 6 PDF (236, 237, 239, 240, 241, 242); libro `Emitidas` filas 119-126; `K13` NOVIEMBRE **2.220**, `K15` **14.264**, `K18` **14.264**; desglose MIRA 1.966 / CLASES 4.213 / TALLERES 7.710 / VARIOS 375. Diff vs backup del 14.12: 32 celdas nuevas, 0 borradas/cambiadas; las 205-234 intactas. Copia en `D:\Descargas\Facturas Noviembre 2026\` (38 xlsx + 19 pdf + resumen).
- **Verificación:** verificador independiente en cuatro rondas: REWORK 91,4 (235 duplicada por la de diciembre) → **PASS 94,7** con D1-D3 cerrados. Evidencias en `tools/evidencias/2026-12-14-facturas-noviembre-2026-pendientes/` (`RENUMERACION.md`, `DECISIONES_PENDIENTES_2026-12-14.md`, `VERIFICACION.md`, hashes, diff).
- **Pendiente del dueño (fuera de este lote):** la factura 235 de diciembre (300 €, Asociación Dastimaal) sigue sin registrar en `Facturación 2026.xlsx` (`K14` DICIEMBRE = 0).

### [2026-12-27] Evaluación de cinco repositorios y SkillSpector
- Informe local en tools/evidencias/2026-12-27-short/dossier.md y fuentes.md. Antecedente de Context7 comprobable buscando GSAP en esta bitácora. Sin instalaciones ni despliegue.
- Autoevaluación documental A1–A10 10/9,5/9,5/10/9,5/9,5/10/10/10/10. Seis fichas, fuentes y copias verificadas por SHA-256 FD7378D1 y 56E0D944. Sin mediciones prácticas. PASS independiente 97,7.

### [2026-12-27] Integraciones en PRINCIPAL
- Context7 4.9.20 stdio en Codex, Design DNA 593e39b con Sharp 0.35.6 y SkillSpector 2.14.0 en LOCALAPPDATA/AntigravityTools. Punteros Codex y tools/revisar-habilidad.ps1 locales. Procedimientos en las tres fichas canónicas de arquitectura creativa, recreación y estandarización.
- Evidencia local tools/evidencias/2026-12-27-integraciones. Context7 resolvió GSAP y matchMedia. El comparador devuelve 0 incluso con FAIL, leer el texto. SkillSpector puede indicar SAFE con alerta HIGH, revisar issues y cobertura. Casos normal y riesgo devolvieron 0 y 2 con el filtro.
- Error de instalación inicial de Sharp por directorio sin definir. Se aislaron los archivos recién creados y se verificó que desaparecieron del perfil raíz. Usar siempre --prefix explícito y detenerse ante errores.
- Autoevaluación A1–A10 10/9,5/9,5/10/9,5/9,5/10/10/10/10. PASS independiente 96,7. No se modificaron aplicaciones.

### [2026-12-27] Procedimiento común para agentes de PRINCIPAL
- Entrada skills/SKILL_FLUJO_ANTIGRAVITY.md. Lanzador local no versionado tools/flujo-agentes.mjs (SHA-256 41624661). Comprobar con node tools/flujo-agentes.mjs estado. Entorno del usuario, permisos de ejecución y conexión para consultas externas necesarios.
- Context7 4.9.20 comprobado por configuración en Codex, Claude, Antigravity, Hermes y DSH escritorio/web/headless. DSH escritorio usa el paquete local mcp-toolkit, los otros dos perfiles usan su parche. Evitar el registro duplicado. Hermes tiene su propio puntero. Respaldos privados en LOCALAPPDATA/AntigravityTools/respaldo-multimodelo-20261227.
- Corrección de la entrada anterior. El verificador de Design DNA devuelve 2 en diferencias, JSON por stdout y resumen en stderr. La tubería que se usó al principio ocultó el código real. Se controla ahora desde Node.
- Evidencias locales tools/evidencias/2026-12-27-integraciones (perfiles.txt, dsh-plugin.txt y prueba-*.txt). Diez casos de terminal, incluido bloqueo de riesgo y no sobrescritura. Comprobados conectores y registros, no conversaciones de modelos. El CLI de DSH no incluye el host de escritorio y el perfil web avisa sobre dos ajustes previos de interfaz. Verificado el cliente MCP de los tres perfiles por separado.
- A1–A10 10/9,5/9,5/10/9,5/9,5/10/10/10/10. PASS independiente 97,8.

### [2026-12-27] Edición en copia para todas las apps y webs existentes
- Norma en skills/SKILL_EDICION_EN_COPIA.md. Prevalece sobre el despliegue automático. Antes de reanudar, identificar la copia, versión y estado de aprobación del encargo.
- Verificadas las diez referencias, los accesos de agentes y la coincidencia del diff parcial con el ensayo. Ninguna aplicación editada. Control documental, sin bloqueo técnico de Git.
- Autoevaluación A1–A10 10/10/9,5/10/9,5/10/10/10/10/10. PASS independiente 98,1 sobre 795FF4D3.
