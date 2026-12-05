# Deploy incremental por webhook seguro — ANTIGRAVITY

**Fecha:** 2026-12-05 · **Endpoint:** <https://atnojs.es/deploy-hook.php> · **Hook GitHub:** `721059812`
**Commits:** `86e82da7` (endpoint + retirada de deploy.php), `03b4be20` (auto-skip), `94a475f7` (rutas no públicas),
`c3493ef1`/`4df25399` (prueba de punta a punta), `f718631e` (historial/estados de apps),
`505a4a34` (ficheros raíz de producción), `85c0e87b` (retirada del actualizador de una vez),
`6752cc7c` (`auth/`, `.env.*`, `skills/`/`cli/`/`docs/`), `cbda14cf` (retirada del segundo actualizador).

## Por qué

Hostinger clona el repositorio completo en cada despliegue Git. El repo tiene **1,67 GB** de `.git`
(1,60 GB de pack) y ~1,9 GB en `HEAD`: el clon agota el tiempo (`curl 28`, `fetch-pack: unexpected
disconnect`) y falla antes de leer nada. La cuenta FTP/SSH de hPanel apunta además a otro servidor
(`91.108.101.222`) que no es el sitio live (`92.113.16.119`/`92.113.23.198`). Este endpoint evita
el clon: GitHub avisa del push y el propio PHP descarga de `raw.githubusercontent.com` **solo los
archivos cambiados**.

## Qué hay

| Pieza | Dónde |
|---|---|
| Endpoint | `deploy-hook.php` en la raíz del repo y en `public_html/deploy-hook.php` |
| Secreto | `.private/deploy-secret.txt` (local, gitignored) y `../.deploy-secret` en el servidor (fuera de `public_html`) |
| Webhook GitHub | repo `atnojs/ANTIGRAVITY`, evento `push`, `application/json`, activo |
| Registro | `../.deploy.log` en el servidor (fuera de `public_html`) |

Flujo: push a `main` → GitHub firma el payload con HMAC SHA-256 → el endpoint valida firma, repo y
rama → descarga cada archivo desde `raw.githubusercontent.com/<sha>/<ruta>` → escritura atómica;
los borrados se aplican con `unlink`. El endpoint **no se auto-despliega** (se sube a mano por File
Manager) y no toca `.htaccess`, `.env`, secretos, `estado_sitio.json`, historial, `tools/`,
`node_modules`, `_backups` ni `apps/movi-transfer`.

## Seguridad

- Secreto de **64 hex** (32 bytes) fuera de `public_html`; sin él, el endpoint responde **503**.
- Firma `X-Hub-Signature-256` con `hash_hmac` + `hash_equals`; sin firma válida, **403**.
- Solo `repository.full_name = atnojs/ANTIGRAVITY` y `ref = refs/heads/main`; si no, **400**.
- Lista blanca de rutas; rechaza `..`, rutas absolutas, `.htaccess`, `deploy.php` en escritura,
  `estado_sitio.json`, `estado_*.json`, `tools/`, `.github/`, `.git/`, `keys/`, `node_modules/`,
  `_backups/`, `apps/movi-transfer/`; **omite** `.env`, `.env.local`, `.user.ini`,
  `*/history_data/`, `*/history_store/` y `estado_*.json` (estado vivo), sin error.
- Ficheros raíz que producción usa: `index.html`, `script.js`, `responsive.css`, `styles.css`,
  `validar_password.php`, `estado_comun.php`, `estado_copias.php`, `guardar_cambios.php`,
  `load_state.php`, `db_ping.php`, `require_active_subscription.php`, `generate_ppt.js`,
  `manifest.json`, `robots.txt`, `sitemap.xml`, `favicon.ico`. También se permite `auth/`
  (`lib.php`, `validar.php`), del que dependen los PHP raíz. El resto de raíz (docs,
  `package.json`, `README.md`, gitlinks) se omite sin error; `skills/`, `cli/`, `agent/` y
  `docs/` también se omiten. Cualquier `.env*` se omite.
- Límite por archivo **12 MB**, **60 archivos** desplegables por push, cuerpo **25 MB**, tiempo 150 s.
- Escritura atómica (tmp + rename), permisos 0644, sin URLs controladas por el cliente.
- El endpoint y el log no son accesibles por web: `.deploy-secret` y `.deploy.log` dan **404**.

## Verificación

| Prueba | Resultado |
|---|---|
| `GET /deploy-hook.php` | **405** JSON |
| `POST` sin firma | **403** |
| `POST` con ping válido | **200** `{"pong":true}` |
| Push real que añade `apps/editar_generar/deploy-check.txt` | **200** en GitHub; fichero servido **200** con el contenido |
| Push real que borra ese fichero | **200**; fichero **404** |
| Borrado de los 3 `deploy.php` | **404** en los tres |
| Payload con `tools/...` (docs) | **200**, ruta omitida |
| Payload con `apps/.../history_data/...` y `estado_*.json` | **200**, omitidos sin tocar el estado vivo |
| Payload con los ficheros raíz `script.js`, `responsive.css`, `validar_password.php`, `estado_comun.php`, `load_state.php`, `guardar_cambios.php`, `db_ping.php` | **200**, todos `deployed` |
| Payload con `README.md`/`package.json` (raíz no pública) | **200**, omitidos |
| Payload con `auth/lib.php`, `auth/validar.php`, `validar_password.php`, `guardar_cambios.php` | **200**, todos `deployed` |
| Payload con `.env.production` y `skills/INDEX.md` | **200**, ambos omitidos |
| Payload con `../` / `apps/x/deploy.php` en escritura / `estado_sitio.json` | rechazado, sin escritura |
| `deploy.php` en escritura | **500** con «ruta no permitida» (solo se permite borrar) |
| Ping del hook | GitHub delivery **200** |
| Push del hook | GitHub delivery **200** (el primer push dio 500 por auto-incluir `deploy-hook.php`; corregido con `03b4be20`) |
| App tras el deploy | `editar_generar` sirve **7** modelos, **0 modelos Flow** (el indicador/conector `FLOW CONECTADO` sigue visible), **0 errores propios** (2 warnings preexistentes de Tailwind/Babel) |
| Secret/log por HTTP | **404** |
| Actualizadores de una vez | 1.º en `85c0e87b`; 2.º en `cbda14cf`. El borrado del 2.º por webhook no retiró el fichero; se eliminó con un payload firmado de `removed` y se comprobó **404** con cache-buster desde las 4 IPs live (`92.113.16.119`, `92.113.23.198`, `92.113.16.124`, `92.113.23.192`) |

Evidencias de UI/FTP: `../2026-12-05-editar-generar-modelos/_hpanel-*.png`.

## Incidencia D6 (actualizador persistente)

El push `cbda14cf` eliminó el actualizador del repo y GitHub dio **200**, pero la URL pública
seguía respondiendo **403 `forbidden`** (el script existía). Un payload firmado con
`removed: ["apps/_shared/update-deploy-hook.php"]` lo borró; después la URL da **404** con
cache-buster desde las 4 IPs live, igual que un `.php` inexistente en esa carpeta. Los dos tokens
de un solo uso quedan en el historial público, pero ya no hay script que los compruebe y no deben
reutilizarse. No fue un fallo del endpoint principal: fue una baja que no se aplicó en producción.

## Límites declarados

1. Los archivos >12 MB y los pushes con >60 archivos desplegables se rechazan; para vídeos/imágenes
   grandes se usa el Administrador de archivos (el contenido de `video-vault`/`trickvault` es media).
2. El endpoint es público; la seguridad depende del secreto HMAC y de que el repo sea público para
   `raw.githubusercontent.com`. Si el repo pasa a privado, hay que añadir un token de lectura.
3. Cuando cambie el propio `deploy-hook.php`, hay que subirlo a mano por File Manager (se omite a
   propósito para que no se auto-modifique).
4. El hook Git de Hostinger sigue activo y sigue fallando por el clon; este webhook lo sustituye,
   pero conviene desactivarlo en hPanel si ya no se usa.
5. El secreto vive en `.private/deploy-secret.txt` y en el servidor; si se rota, hay que cambiar
   ambos y el secreto del webhook de GitHub.
6. Los tokens de los dos actualizadores de una vez están en el historial público de Git; sus
   endpoints ya no existen (**404** comprobado en las 4 IPs live) y no deben reutilizarse. El
   endpoint se actualiza ahora por File Manager. Los scripts solo escribían `deploy-hook.php`
   desde `main`; no aceptaban rutas ni contenido del cliente.

## Autoevaluación del autor (A1–A10)

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | 9,5 | **95,0** |

- **A1** 9,5: webhook incremental, retirada de los 3 `deploy.php` y lista blanca de los ficheros
  raíz que producción usa; los docs/config de raíz se omiten sin error.
- **A2** 9,5: push real (alta/baja), ping, borrado de deploy.php, ficheros raíz y app 7 modelos.
- **A3** 9,5: entregas de GitHub 200, endpoint live 200/403/405, app 7 modelos, secret/log 404.
- **A4** 9,5: HMAC, secreto fuera de `public_html`, lista blanca, sin el secreto de deploy en Git.
  Los tokens de los dos actualizadores de una vez quedaron en el historial público, pero ambos
  endpoints están retirados (404) y los tokens ya no son utilizables.
- **A5** 9,5: límites, el 500 inicial y el actualizador de una vez documentados; sin afirmaciones
  no probadas.
- **A6** 9,5: mejoras asequibles hechas (raíz, tamaño previo con `CURLOPT_MAXFILESIZE`, tope de log,
  `.env.local`/`.user.ini`); quedan límites declarados.
- **A7** 9,5: flujo automático, sin intervención humana en cada push.
- **A8** 9,5: escritura atómica, try/catch, límites, rutas peligrosas rechazadas.
- **A9** 9,5: este informe + evidencias de hPanel + entregas de GitHub.
- **A10** 9,5: código comentado y separado por funciones.

**Decisión:** ENTREGO — pendiente de verificación independiente.
