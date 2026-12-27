# Recetas verificadas en este equipo

Comandos que **funcionan aquí** (probados). Si uno deja de funcionar, se anota en
`errores.md` y se actualiza esta lista.

## Probar Descargas en copia aislada con PHP, worker y subidas grandes

El worker envía trozos de 16 MiB (`chunk_mb`), así que el PHP embebido de la copia
debe arrancar con límites de subida holgados; por defecto trae 2 MiB y responde 400
en `upload_chunk`:

```powershell
$env:PW_ACCESS='contraseña-de-prueba'
& 'E:\herramientas\php-8.3.37\php.exe' -d upload_max_filesize=64M -d post_max_size=80M `
  -S 127.0.0.1:8141 -t 'E:\ruta\fixture-root'
```

Comprobar `api.php?action=health` (versión y `limits.upload_max_filesize`) y arrancar
un worker aparte con `DESCARGAS_WORKER_CONFIG` apuntando a la copia y puerto local
distinto de 8125. El worker real se reinicia dejando que `iniciar-worker.vbs` lo
relance (10 s): no matar el supervisor. Evidencia:
`tools/evidencias/2026-12-27-descargas-facebook/`.

## DSH: ampliar capturas con la rueda del ratón

Plugin local `@local/image-wheel-zoom`: fuente en
`E:\herramientas\dsh-bundles\image-wheel-zoom`, instalado y activo en el perfil
`desktop` (enlace en `E:\dsh\profiles\desktop\node_modules\@local`). Probarlo en
Chrome con `node tools\evidencias\2026-12-27-capturas-zoom\probar-plugin.cjs`.
Si se cambia el cliente, `plugin_manager`/HMR lo recarga; si la ventana abierta no
lo aplica, recargar con Ctrl+R. La copia de seguridad de las capturas entregadas
sigue en `D:\Descargas`.

## Reiniciar el worker de Flow Studio y límite de tiempo por imagen

El worker instalado vive **fuera del repo**, en `E:\herramientas\google-flow\flow_studio_worker.py`
(no lo pisa un `git pull`; si se reinstala la herramienta, hay que reaplicar el timeout).

```powershell
$pyw='C:\Users\atnojs\AppData\Local\hermes\hermes-agent\venv\Scripts\pythonw.exe'
Get-CimInstance Win32_Process -Filter "Name='pythonw.exe'" |
  Where-Object { $_.CommandLine -match 'flow_studio_worker' } |
  Select-Object ProcessId, CreationDate, CommandLine
# parar el worker actual y relanzarlo (deja el lock al morir el proceso)
Stop-Process -Id <PID> -Force
Start-Process -FilePath $pyw -ArgumentList 'E:\herramientas\google-flow\flow_studio_worker.py','--minutes','6.0' `
  -WorkingDirectory 'E:\herramientas\google-flow' -WindowStyle Hidden
Get-Content 'E:\herramientas\google-flow\outputs\flow_studio\worker.log' -Tail 5
```

- **Timeout de imagen:** `FLOW_IMAGE_TIMEOUT` (segundos, por defecto **300**). Al vencer, `_run_flow` hace
  `taskkill /PID <flow.py> /T /F` y el trabajo pasa a `error` con «Flow no terminó en 300 s…».
- **Comprobar la cola:** `GET .../flow_queue.php?action=ping` → `worker:true`, `pending:0`.
  `POST {"action":"status","ids":["<id>"]}` → `error` con el motivo.
- **Si hay un `flow.py` colgado:** localizarlo con `Get-CimInstance Win32_Process` filtrando
  `flow.py image` y matarlo con `taskkill /PID <pid> /T /F`; el worker padre marcará FAIL.

## Servidor PHP local real (SQLite + curl) para probar apps del repo

El PHP de WinGet no carga `php.ini` por defecto: sin esto, `pdo_sqlite`, `curl` y `mbstring`
no existen y los `api.php` responden 503. Los DLL están en `<php>\ext`.

```powershell
$php=(Get-Command php).Source; $ext=Join-Path (Split-Path $php) 'ext'
$ca='C:\Users\atnojs\AppData\Local\hermes\hermes-agent\venv\Lib\site-packages\certifi\cacert.pem'
$env:PW_ACCESS='<clave-de-prueba>'      # solo entorno del proceso de prueba
& $php -d extension_dir="$ext" -d extension=php_pdo_sqlite.dll -d extension=php_curl.dll `
  -d extension=php_mbstring.dll -d extension=php_openssl.dll `
  -d curl.cainfo="$ca" -d openssl.cafile="$ca" `
  -S 127.0.0.1:8102 -t E:\ANTIGRAVITY\apps
```

- **Docroot en `apps`** si la app carga `../_shared/...`; con `-t <app>` esas rutas dan 404.
- `curl.cainfo`/`openssl.cafile` evitan `SSL certificate problem: unable to get local issuer`.
- Las claves van por entorno del proceso; nunca a un fichero versionado.
- `php -l` funciona sin extensiones; úsalo siempre tras editar PHP.

## CDN de Hostinger convierte PNG a WebP

Al pedir una imagen con `Accept: image/webp` (Chrome), el CDN devuelve WebP (pierde calidad) y
la descarga sale `.webp`; con `Accept: image/png` devuelve el PNG original. Cachea por ruta, así
que `?cb=` no siempre cambia la variante. Para comparar píxeles exactos, pide el PNG o usa
`urllib` sin Accept; para verificar una descarga del usuario, acepta también WebP.

## OCR de imágenes con el motor nativo de Windows (sin instalar nada)

Sirve para cazar texto en otro idioma, rótulos y erratas en cientos de imágenes. No hay
Tesseract ni pytesseract en el equipo; el motor `Windows.Media.Ocr` sí está (idioma `es-ES`).

```powershell
# una o muchas imágenes por llamada; imprime "<ruta><TAB><texto>"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\trickvault\_ocr.ps1 img1.jpg img2.jpg
```

Para lotes grandes: `python tools\trickvault\_ocr_todas.py` (1103 imágenes en ~70 s, lotes de
120 rutas por proceso; escribe `tools/trickvault/_ocr_resultado.tsv`) y luego
`python tools\trickvault\_detectar_ingles.py` para marcar las que tienen inglés.

**Trampa:** si el script imprime solo el nombre del fichero en vez de la ruta, no podrás
agrupar por carpeta; usa la ruta completa (ya corregido en `_ocr.ps1`).

## Ver si un puerto está abierto (sin CIM)

```powershell
netstat -ano | Select-String ":20128\s" | Select-String 'LISTENING'

# o connect TCP directo (funciona sin permisos especiales)
$t = New-Object System.Net.Sockets.TcpClient
try { $t.Connect('127.0.0.1',20128); 'ABIERTO'; $t.Dispose() } catch { 'CERRADO' }
```

## Ver procesos y su relación padre-hijo

```powershell
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -match 'omniroute' } |
  Select-Object ProcessId,ParentProcessId,Name,CommandLine
```

## ¿Un proceso tiene ventana de consola?

```powershell
tasklist /v /fo csv /nh | Select-String 'node.exe|pythonw.exe'
# "N/D" en la columna de título = sin ventana
```

## Parar un proceso concreto

```powershell
Stop-Process -Id 12345 -Force
```

## Arrancar algo despegado del job del agente (sobrevive al comando)

```powershell
$cmd = '"C:\Users\atnojs\AppData\Local\Programs\Python\Python312\pythonw.exe" "E:\hermes-data\omniroute_autostart.py" daemon'
([wmiclass]'Win32_Process').Create($cmd)
```

## Ejecutar un `.ps1` que la política bloquea

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "E:\ANTIGRAVITY\tools\...\script.ps1" -Param valor
```

## Git: publicar (el repo despliega solo en Hostinger)

**Regla de oro: commit por ruta explícita. NUNCA `git commit -a` ni `-am`** — escenifica
todo lo modificado del repo y publica trabajo ajeno o a medias (nos pasó el 2026-10-15).

Procedimiento completo y obligatorio (commit aislado, push, verificación del despliegue y de la
versión servida): skill **`publicar-git`** en `skills/SKILL_GIT_PUBLICAR.md`.

```powershell
git -C E:\ANTIGRAVITY status --porcelain                 # ver qué hay tocado ANTES
git -C E:\ANTIGRAVITY add tools/memoria/bitacora.md      # SOLO lo mío, ruta explícita
# pathspec en el commit: inmune a lo que otra sesión tenga preparado en .git/index
git -C E:\ANTIGRAVITY -c user.name='atnojs' -c user.email='atnojs@gmail.com' commit -m "tipo(ambito): resumen" -- tools/memoria/bitacora.md
git -C E:\ANTIGRAVITY show --name-only --pretty=format: HEAD   # confirmar que solo va lo mío
git -C E:\ANTIGRAVITY push origin main
git -C E:\ANTIGRAVITY log --oneline origin/main..HEAD    # vacío = todo subido
git -C E:\ANTIGRAVITY status --porcelain ruta/fichero    # vacío = limpio
```

Alternativa ya existente en el repo: `tools/commit-aislado.ps1` (índice temporal propio).

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\commit-aislado.ps1 -Mensaje "tipo(ambito): resumen" -Rutas ruta/uno.ext,ruta/dos.ext
```

### Desplegar más de 60 archivos (límite de `deploy-hook.php`)

`deploy-hook.php` rechaza con **413** cualquier push con más de **60 archivos desplegables**;
los commits vacíos posteriores no sirven porque el push ya está en `main`. Verificado 2026-12-10
con 72 archivos de `apps/`:

1. Partir la lista de archivos en lotes de ≤60 y, en cada lote, añadir un salto de línea temporal
   al final de cada archivo (no cambia el comportamiento), comitear y **push**. El hook despliega
   ese lote.
2. Repetir con el lote restante.
3. Limpiar los saltos en otros dos push (≤60 cada uno).
4. Comprobar que el árbol final es **idéntico** al commit bueno:
   `git diff <commit-bueno> HEAD -- apps` debe estar vacío.
5. Comprobar en producción que el HTML/JS servido coincide con
   `raw.githubusercontent.com/atnojs/ANTIGRAVITY/main/<ruta>` (comparar texto normalizando CRLF).

Nunca usar `git push --force` ni reescribir `main`. Si el hook aplica los push desordenados,
repetir el lote de limpieza y volver a comparar el contenido servido.

## Git: ver qué se va a publicar de verdad (antes del push)

```powershell
git -C E:\ANTIGRAVITY diff --stat HEAD      # modificados sin commitear
git -C E:\ANTIGRAVITY show --stat HEAD      # lo que acaba de entrar en el último commit
```


## Eliminar una app publicada (verificado 2026-10-25)

**Ojo: el despliegue de Hostinger NO borra los ficheros retirados del repo.** Replica/actualiza
el árbol de `main`, pero una carpeta que desaparece del repo **sigue publicada** hasta que se
retira a mano. Comprobado el 2026-10-25 con `webs/curso-ia-2026` (commit `658b881b`; 4 push y
~25 min después la URL seguía en 200 con el `Last-Modified` del despliegue anterior) y con
`apps/agenda/index.dev.html`, borrado del repo el 21-oct y todavía servido.

```powershell
# 0) referencias ANTES de borrar (nunca editar el estado vivo de nueva_pestana: ver load_state.php)
git -C E:\ANTIGRAVITY grep -in 'ruta-de-la-app' -- . ':!<carpeta>'

# 1) borrar del índice y del disco
git -C E:\ANTIGRAVITY rm -r --quiet -- webs/<app>

# 2) commit aislado + push
git -C E:\ANTIGRAVITY -c user.name='atnojs' -c user.email='atnojs@gmail.com' `
  commit -m "chore(webs): eliminar app <app>" -- webs/<app>
git -C E:\ANTIGRAVITY push origin main

# 3) retirar la carpeta del servidor A MANO:
#    hPanel -> Administrador de archivos -> public_html/webs/<app> -> Eliminar

# 4) verificar que ya no se sirve (parámetro nuevo en cada intento)
Invoke-WebRequest "https://atnojs.es/webs/<app>/index.html?cb=$([guid]::NewGuid().ToString('N'))" -UseBasicParsing
# 404 en index.html, app.js, app.css, proxy.php, history_data/... y en la raíz /webs/<app>/
```

- Los **untracked** del servidor (p. ej. `history_data/` de una app PHP) tampoco se borran
  solos: comprobar `https://atnojs.es/webs/<app>/history_data/history.json` (200 = quedan
  restos; retirarlos en el mismo paso manual de hPanel).
- Un enlace externo que apunte a la app (p. ej. un marcador del panel de `nueva_pestana`) no
  vive en el código de la app: está en `webs/nueva_pestana/estado_nueva_pestaña.json`. Ojo:
  **ese fichero sí está versionado** (aunque `load_state.php` avisa de que no debería, porque
  el despliegue lo sobrescribe con la copia del repo). Por eso **no se edita para quitar el
  marcador** —se pisaría el estado vivo del usuario—: se avisa y se deja que lo borre él desde
  la app.

## Git: ¿está un fichero ignorado? (importante antes de meter secretos)

```powershell
git -C E:\ANTIGRAVITY check-ignore -v inicio.md
```

## Leer un `.env` sin volcar secretos (solo nombres de claves)

```powershell
Get-Content E:\hermes-data\.env | ForEach-Object { ($_ -split '=')[0] } | Select-Object -First 40
```

## Listar una carpeta grande sin recursión infinita

```powershell
Get-ChildItem E:\ANTIGRAVITY -Force | Select-Object Mode,Name
Get-ChildItem E:\hermes-data\scripts -Recurse -Depth 1 -File -Include *.py
```

## OmniRoute

```powershell
# estado del daemon (puerto, node, entrypoint, credenciales)
& "C:\Users\atnojs\AppData\Local\Programs\Python\Python312\pythonw.exe" "E:\hermes-data\omniroute_autostart.py" status

# salud completa
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "E:\ANTIGRAVITY\tools\omniroute\verificar-omniroute.ps1" -Probe

# log en vivo
Get-Content E:\hermes-data\logs\omniroute-autostart.log -Tail 30 -Wait
```

## Organizar las descargas por mes (carpeta `YYYY-MM_Mes`)

La carpeta de descargas **no** es `%USERPROFILE%\Downloads` (no existe): `shell:Downloads`
apunta a **`D:\Descargas`**. Convención ya en uso allí: `2026-07_Julio`, `2026-08_Agosto`…
(verificado el 2026-10-16 con 705 objetos de septiembre).

```powershell
$p = 'D:\Descargas'
$mes = '2026-09'; $nombre = '2026-09_Septiembre'      # convencion YYYY-MM_Mes
$ini = [datetime]::ParseExact("$mes-01", 'yyyy-MM-dd', $null)
$fin = $ini.AddMonths(1)
$dest = Join-Path $p $nombre

if (-not (Test-Path -LiteralPath $dest)) { New-Item -ItemType Directory -Path $dest | Out-Null }

Get-ChildItem -LiteralPath $p -Force |
  Where-Object { $_.LastWriteTime -ge $ini -and $_.LastWriteTime -lt $fin } |
  Where-Object { -not ($_.PSIsContainer -and ($_.Name -match '^\d{4}-\d{2}_' -or
                                                $_.Name -eq 'PortableApps' -or
                                                $_.FullName -eq $dest)) } |
  ForEach-Object { Move-Item -LiteralPath $_.FullName -Destination $dest }

# verificar: recuento y tamano deben cuadrar con el lote calculado antes de mover
$d = Get-ChildItem -LiteralPath $dest -Force
"{0} objetos, {1:N2} MB" -f $d.Count, (($d | Where-Object { -not $_.PSIsContainer } |
  Measure-Object Length -Sum).Sum / 1MB)
```

**Las dos exclusiones no son opcionales** (si se mueven, se rompe algo):

- Carpetas de archivo `^\d{4}-\d{2}_`: su `LastWriteTime` es del mes en que **se crearon**,
  no del contenido. `2026-08_Agosto` tiene fecha 09/09/2026 y dentro están los de agosto.
- `PortableApps`: fecha 19/09/2026, pero es una instalación portátil de 2024.

**Trampa de entorno:** organizar descargas escribe en `D:\`, fuera de `E:\ANTIGRAVITY`, así
que el sandbox en modo `workspace-write` lo corta con *Acceso denegado a la ruta de acceso*.
Hay que reintentar esa operación con `sandbox_permissions: danger-full-access`.

**Antes de mover**, comprobar que el destino no exista y que no haya nombres repetidos en el
lote (`Group-Object Name | Where-Object Count -gt 1`); al venir de una carpeta plana no
debería haberlos, pero el destino podría tenerlos de una pasada anterior.

**Corrida del 2026-11-01 (octubre):** Antonio pidió «todas los archivos de descargas» y **rechazó**
que se metieran en octubre los que no lo eran («hay varios que son de noviembre, no de octubre»).
Estado final correcto: `2026-10_Octubre` con **461 archivos, solo de octubre-2026**; los **20 de
noviembre quedan sueltos en la raíz** de `D:\Descargas` (petición expresa de Antonio: «SUELTOS»;
el mes en curso no se archiva); el suelto de julio se unió a
`2026-07_Julio`; y los 3 antiguos (2017-06, 2017-09, 2019-12) a sus carpetas de mes. **Raíz con
solo los 20 de noviembre** y las 16 carpetas previas intactas. Todos los movimientos con SHA-256
origen/destino (485 movidos de la raíz + 24 reclasificados + 20 devueltos a la raíz, 0 perdidos);
evidencias en `tools/evidencias/2026-11-01-descargas-octubre/`. **Regla:** para archivar el mes se
mueve cada archivo a la carpeta de **su** mes (por `LastWriteTime`), y el mes en curso se deja
suelto.

**Ojo (2026-11-01):** siguen entrando descargas con **fecha antigua conservada** (una captura
de 2017 bajada ese mismo día), así que filtrar por `LastWriteTime` las deja en la raíz para
siempre: sirve para archivar «lo del mes», no para dejar la raíz limpia.

## Archivar descargas en segundos (herramienta)

`tools/descargas/archivar-mes.ps1` + dos `.cmd` de doble clic. Mueve cada archivo suelto de
`D:\Descargas` a la carpeta de **su** mes (`YYYY-MM_Mes`, por `LastWriteTime`), deja sueltos los
del mes en curso, no toca carpetas, nunca sobrescribe (sufijo `(2)`) y registra en
`D:\Descargas\_archivo-descargas.log`. Medido el 2026-11-01: 5 archivos de prueba en 0,13 s y la
carpeta real en 0,05 s (100 archivos ≈ 0,1 s de trabajo; el proceso entero, ~0,4 s).

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\descargas\archivar-mes.ps1             # mueve
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\descargas\archivar-mes.ps1 -Simular  # solo enseña
```

Doble clic: `tools\descargas\Archivar descargas por mes.cmd` · `Simular (no mueve nada).cmd`.

## TrickVault: publicar cambios desde la propia app (el flujo de Antonio)

Esto **no** es el flujo del agente. El del agente está en
`skills/SKILL_TRICKVAULT_IMAGENES.md` (generar imágenes → `assets/` → commit + push). Este es
el que usa **Antonio**, y **crea commits reales en `main`** que el agente no ha hecho.

### Cómo se hace (lado usuario)

1. Abrir la app (`https://atnojs.es/apps/trickvault/`).
2. Entrar en **modo edición** (candado → contraseña).
3. Al desbloquearse (`editUnlocked`), aparece **al final de la página, debajo de las tarjetas**,
   el panel **«🚀 Publicar en GitHub»** (`index.html`, ~líneas 6931-6958). Antes no existe en el
   DOM: sin la contraseña no hay botón.
4. En el panel:
   - **«Qué publicar:»** → `Solo lo que he cambiado (todas las carpetas)` o `Solo «<carpeta>»`.
   - **«🚀 Publicar cambios»**.
   - **«🔎 Comprobar conexión»** → diagnóstico (`action=estado`), no publica nada.
5. Al pulsar «Publicar cambios» sale un `window.confirm` con el resumen, y **solo si se acepta**
   se envía.

### Qué pasa por dentro

- `publicarCambios()` calcula la diferencia con el catálogo de serie (`buildPublishPayload`) y
  hace POST a `publicar.php` (`publishCatalogue`; FormData con `action=publicar`, `password`,
  `catalogo`, `imagenes`, `mensaje`).
- `publicar.php` **no lanza git** (en Hostinger están deshabilitados `exec`, `shell_exec` y
  `proc_open`): usa la **API de GitHub** (blobs → tree → commit → ref) y escribe **en un solo
  commit**:
  - `apps/trickvault/catalogo.json` — la capa de cambios;
  - `apps/trickvault/assets/publicado/<id>.jpg` — las imágenes propias.
- La contraseña se delega en `auth.php` (aquí no se guarda ni se conoce su hash). El **token de
  GitHub vive solo en el entorno del servidor** (`SetEnv` del `.htaccess` raíz) y nunca vuelve
  al navegador. Límites: 4 MB de JSON, 60 imágenes, 400 KB por imagen, 200 carpetas.
- El despliegue automático de Hostinger trae luego esos ficheros, así que el checkout del
  servidor queda limpio y el `pull` del despliegue no choca.
- La app espera hasta 10 × 3 s a que la capa publicada en el aire coincida
  (`loadPublishedCatalogue`) y entonces dice «✅ Publicado y ya en el aire».

### Consecuencia para el agente (importante)

Esos commits **aparecen en `main` de GitHub** sin pasar por el agente. Antes de tocar
`apps/trickvault/catalogo.json` o `assets/publicado/`, comprobar `origin/main` (o `git pull`):
si no, el push choca o se pisa lo que Antonio acaba de publicar.

### La confusión de «un montón de carpetas por subir» (no es un error)

En el `confirm` sale, cuando toca publicar carpetas:

```
• N carpetas y su orden
```

y ese **N es el TOTAL de carpetas** (`resumen.carpetas = listaCarpetas.length`), no las que han
cambiado. La lista de carpetas y su orden son datos **globales** que viajan en **todas** las
publicaciones a propósito (para que móvil, incógnito y cualquier otro navegador vean lo mismo),
y `foldersNeedPublish()` devuelve `true` si no hay capa publicada, si su `listaCarpetas` está
vacía, si difiere la lista o el orden, o si hay carpetas borradas pendientes.

O sea: ver «• 23 carpetas y su orden» al publicar dos tarjetas **no** quiere decir que vaya a
subir 23 carpetas de ficheros. Es el recuento informativo de la lista global. Para limitar de
verdad lo que se publica, usar **«Solo «<carpeta>»»**.

### Verificado el 2026-10-16

- `https://atnojs.es/apps/trickvault/publicar.php` por GET responde **405** con
  `{"success":false,"error":"Este endpoint solo acepta POST."}`, que es literalmente el mensaje
  de `publicar.php:507` → **lo desplegado es lo del repo**.
- El panel es cliente: solo se pinta con `editUnlocked` (`index.html:6931`) y va **después** de
  las vistas de tarjetas (`index.html:6881-6927`).
- **Lo que NO se comprobó:** el clic real en producción (hace falta la contraseña de edición).

## Verificar una app en Chrome con Playwright CLI (verificado 2026-10-17)

`@playwright/cli` **0.1.22** global → `E:\npm\playwright-cli.ps1` (ya en PATH). No descarga
navegadores: `--browser=chrome` usa el Chrome 155 instalado.

```powershell
$ev = 'tools\evidencias\2026-10-17-mi-app'; New-Item -ItemType Directory -Force $ev | Out-Null
Set-Location $ev                      # el CLI escribe .playwright-cli\ aquí (ignorado por git)
playwright-cli -s=miapp open https://atnojs.es/apps/mi-app/ --browser=chrome
playwright-cli -s=miapp snapshot      # refs e12, e32... (YAML en .playwright-cli\)
playwright-cli -s=miapp fill e32 "texto"
playwright-cli -s=miapp press Enter
playwright-cli -s=miapp screenshot --filename=01-resultado.png
playwright-cli -s=miapp console       # errores y warnings
playwright-cli -s=miapp requests      # red (--static para estáticas)
playwright-cli -s=miapp resize 393 844
playwright-cli -s=miapp screenshot --filename=02-movil.png
playwright-cli -s=miapp close
playwright-cli list                   # no debe quedar sesión
```

- **Sandbox:** en DSH `workspace-write` el navegador no arranca (`spawn EPERM`); hace falta permiso
  ampliado. En Claude Code no aplica.
- **No matar Chrome por nombre** (`Get-Process chrome | Stop-Process` se lleva también el de
  Antonio): cerrar con `-s=<app> close`.
- Detalle del flujo y checklist: skill `verificacion-playwright`
  (`skills/SKILL_VERIFICACION_PLAYWRIGHT.md`).

## Añadir un código nuevo a TrickVault (tanda tipo Xabatz) — verificado 2026-10-17

Un código de **imagen** necesita 4 sitios en `apps/trickvault/index.html`; uno de **texto**, 3:

1. `CODE_FOLDER`: `'/codigo': 'xl-<carpeta>'`.
2. La lista de comandos que toque (`ADDITIONAL_IMAGE_COMMANDS`, `CAPTURE_COMMANDS`, `REEL_COMMANDS`…):
   `['/codigo', 'descripción corta en español']`.
3. `PROMPT_TEMPLATES` (imagen) o `TEXT_COMMAND_TEMPLATES` (texto).
4. Solo imagen: el ejemplo. Pista en `tools/trickvault/_ejemplos_<carpeta>.json` con la clave del id
   (`ig-dcek-NNN`) y **el sujeto único de esa carpeta**.
5. **La tanda lleva su fecha de push en `lote`** (`'AAAA-MM-DD'`) en el constructor de sus tarjetas
   dentro de `SEED_TRICKS` (junto a `createdAt`/`updatedAt`). El botón **«Últimas»** enseña SOLO
   las tarjetas del `lote` más reciente (`tvUltimoPush`): si la tanda no lleva `lote`, «Últimas»
   seguirá enseñando la tanda anterior. Si una tanda se amplía días después, lo añadido lleva la
   fecha del push nuevo (lote nuevo) para que «Últimas» lo vea.

**Cuidado con las comas:** la última entrada de cada bloque no lleva coma; si se inserta después
sin añadirla, el JSX rompe (pasó y lo cazó `validar`). Los ids son posicionales: añadir al final
del array no desplaza los existentes.

Generar y registrar (Python 3.12 del proyecto, con Pillow):

```powershell
$py='C:\Users\atnojs\AppData\Local\Programs\Python\Python312\python.exe'
& $py tools\trickvault\_carpeta_lote.py <carpeta> plan      # da el id nuevo y el pendiente
& $py tools\trickvault\_carpeta_lote.py <carpeta> rehacer <id>   # solo ese (backup antes de los _xl-*.json versionados)
& $py tools\trickvault\_carpeta_lote.py <carpeta> aplicar  # PNG→JPG, SEED_COMMAND_IMAGES y release
& $py tools\trickvault\_carpeta_lote.py <carpeta> validar  # sintaxis JSX con @babel/parser
```

Después: revisar las imágenes generadas en una hoja de contacto (que coincidan con el prompt y el
código), commit + push, esperar el despliegue y verificar en producción con
`verificacion-playwright`: buscar el código, comprobar que aparece su carpeta y que la imagen
carga (`naturalWidth > 0`), consola y red.

## Leer los códigos de un reel de Instagram — verificado 2026-10-19

Los reels de «comandos de ChatGPT» suelen llevar los códigos en la **descripción** o **en pantalla**.
Se descargan con `yt-dlp` y las cookies de Instagram exportadas (viven fuera del repo, en
`D:\Vídeos\ytdownloader\cookies-instagram.txt`; renovarlas cuando caduquen):

```powershell
$dir='tools\_reel_new'          # material de trabajo: /tools/_* está en .gitignore
& yt-dlp --no-warnings --cookies 'D:\Vídeos\ytdownloader\cookies-instagram.txt' `
  --skip-download --print "FULLTITLE: %(fulltitle)s`nDATE: %(upload_date)s`nDESCRIPTION:`n%(description)s" `
  'https://www.instagram.com/reels/<ID>/'
& yt-dlp --no-warnings --cookies 'D:\Vídeos\ytdownloader\cookies-instagram.txt' `
  -f "bestvideo[height<=1080]+bestaudio/best" --merge-output-format mp4 -o "$dir\<ID>.%(ext)s" `
  'https://www.instagram.com/reels/<ID>/'
```

Si la descripción no trae la lista (pasó con `DcrMIItPSOa`), se leen los códigos de los fotogramas:

```powershell
& ffmpeg -hide_banner -loglevel error -i "$dir\<ID>.mp4" -vf fps=2 -q:v 2 "$dir\frames_<ID>\f%03d.jpg"
# OCR nativo de Windows sobre los fotogramas completos:
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools\trickvault\_ocr.ps1 (Get-ChildItem "$dir\frames_<ID>" -Filter *.jpg | % FullName)
```

- Si el OCR no acierta (texto pequeño del rótulo), **recortar la banda del rótulo** y ampliarla 3x:
  en los reels de producto el comando va sobre `y=640..790` de 1280 px (`tools/_reel_new/_bandas.py`).
- **Leer las hojas de contactos con la vista** (`_hoja.py`, 4-6 fotogramas por fila con etiqueta de
  tiempo) suele ser más rápido y fiable que el OCR para confirmar la grafía exacta y el significado.
- Ojo con la **caja**: el mockup de ChatGPT anima el texto y a veces solo se ve el principio
  (`/PINKPA`); la descripción del reel es la que confirma el código completo.
- Antes de añadir nada, comprobar duplicados **sin distinguir mayúsculas**: `/METAAD` del reel es
  `/metaad` del catálogo y no entra. Un script rápido: recorrer con regex todos los literales
  `'/xxx'` del `index.html` y comparar en minúsculas.

## Incrustar una infografía de códigos de texto (50/100 códigos) — verificado 2026-10-21

Las infografías tipo «50 secret codes of ChatGPT» / «100 ChatGPT secret prompt codes» **no traen
código con barra**: traen un nombre y una descripción por fila. Se traducen a códigos de texto de
`xl-texto` con esta regla, la misma del 2026-10-19:

1. **Extraer** la lista de la imagen con recortes ampliados (2x) por columnas y OCR nativo
   (`tools\trickvault\_ocr.ps1`). El OCR acierta el texto; la vista confirma grafías raras.
2. **Comparar cada fila** contra los códigos del catálogo y contra `TEXT_COMMAND_TEMPLATES`:
   - Si el código ya existe (aunque sea de imagen), **no entra** (`/proscons`, `/analogy`…).
   - Si la función ya la cubre un prompt de texto, **tampoco** (`Make it Shorter` → `/concise`,
     `Different Perspectives` → `/contrarian`, `Video Ideas` → `/youtube`).
   - Se añaden solo las funciones nuevas, con un código corto en inglés y su descripción en español.
   - Los códigos con errata de la infografía se respetan tal cual (`/uussnce`).
3. **Cuatro sitios en `index.html`**: `CODE_FOLDER` → `xl-texto`; un array por tanda
   (p. ej. `GPT100_CODES`) con `[código, descripción]`; spread en `SEED_TRICKS` con ids propios
   (`gpt100-cmd-001…`), `lote` = fecha del push y `createdAt`/`updatedAt` de esa fecha; y
   `TEXT_COMMAND_TEMPLATES` con un prompt por código que empiece por verbo, lleve `[PLACEHOLDER]`
   y no repita ninguno de los prompts existentes.
4. **Validar antes de publicar** con `@babel/parser` (sintaxis JSX) y comprobando que los códigos
   nuevos no aparecen en `PROMPT_TEMPLATES` (eso los convertiría en tarjetas de imagen). El texto
   que copia la tarjeta es `'/codigo ' + prompt` (`getTrickCopyText`).
5. Recordar que **«Últimas» no enseña tarjetas de texto** (decisión 2026-10-21): una tanda solo de
   texto no aparece ahí; se comprueba en «Comandos de texto» y con la búsqueda.

## Portar una app de AI Studio (React + Node) a Hostinger — verificado 2026-10-21

El hosting es compartido (LiteSpeed + PHP): **Node no corre**. Patrón aplicado en `apps/agenda`
(la app del modelo venía con Express + SQLite + Gemini; se quedó el frontend React y se rehízo el
backend en PHP). Pasos:

1. **Copia el export completo.** Comprobar que están `src/`, `server/`, `index.html`,
   `vite.config.ts`… En el caso de la agenda, `E:\ANTIGRAVITY\agenda` solo tenía 9 de 19 ficheros;
   el zip completo estaba en `D:\Descargas\agenda-digital-con-audio-e-ia.zip`.
2. **Build estático:** `index.dev.html` como plantilla; `vite.config.ts` con `base: './'` y
   `build.rollupOptions.input` apuntando a `index.dev.html`; `scripts/publish.js` copia
   `dist/index.dev.html` → `index.html` y `dist/assets` → `assets/`. Scripts:
   `"build": "vite build"`, `"publish": "vite build && node scripts/publish.js"`.
3. **Rutas relativas en el frontend:** un helper `src/lib/api.ts` con
   `const API_BASE = new URL('api/', document.baseURI).toString()` y `audioUrl()`. **No** dejar
   `fetch('/api/...')` absoluto: en `/apps/<app>/` apunta a la raíz del dominio.
4. **Backend PHP:** `api.php` (router REST que lee `$_GET['path']`), `auth.php` (sesión + CSRF),
   `audio.php` (sirve audios con sesión y `Range`), `lib.php` (estado JSON con `flock`, reglas y
   STT). `.htaccess` de la app:
   `RewriteRule ^api/(.*)$ api.php?path=/$1 [L,QSA]` y
   `RewriteRule ^uploads/audio/([A-Za-z0-9._-]+)$ audio.php?file=$1 [L,QSA]`.
5. **Datos privados:** `data/` con `.htaccess` (`Require all denied`) y `.gitignore` (`*` +
   `!.gitignore`/`!.htaccess`). Añadir excepciones en el `.gitignore` raíz para los `.htaccess` de
   la app (el `.gitignore` global ignora `.htaccess` en cualquier ruta).
6. **Pruebas locales sin gastar API:** router `php -S 127.0.0.1:8091 -t apps/<app> router-local.php`
   (UTF-8 **sin BOM**), con `AGENDA_MOCK_STT=1` y `AGENDA_PASSWORD_HASH` =
   `sha256('prueba-local')`. El router emula los rewrites y fija `SCRIPT_NAME` a rutas raíz para
   que la cookie de sesión valga en local.
7. **Verificación:** Playwright (venv de Hermes, Chrome 155, `channel="chrome"`) contra local y
   contra producción: login, CRUD por UI, audio (texto y WAV real), 401 sin sesión, códigos de red,
   consola y 3 anchos. Borrar los datos de prueba al terminar (`stats` debe quedar a 0). Capturas
   en `tools/evidencias/<fecha>-<app>/`.

**Trampas vistas:** `npm install`/`vite build` en `workspace-write` dan `spawn EPERM` (usar
`--ignore-scripts` + permiso ampliado y `--cache` dentro del workspace); el BOM de PowerShell rompe
los PHP; y el despliegue de Hostinger puede tardar >10 min o servir un commit anterior (ver
`errores.md`: reempujar; y **borrar una carpeta a mano no la borra**).

**Vite 7 en ESTE equipo: `Access denied` al borrar temporales de esbuild (verificado 2026-10-27 en
`apps/unified-app`).** `npm run build` muere al minificar con
`remove C:\Users\atnojs\AppData\Local\Temp\esbuild-<hash>: Acceso denegado`, aunque el código esté
bien. **No es la versión de esbuild** (pasa con 0.27.2 y 0.27.7); es Defender/sandbox bloqueando el
borrado del temporal. Solución: mover TEMP/TMP a una carpeta del proyecto antes de compilar:

```powershell
cd E:\ANTIGRAVITY\apps\unified-app
New-Item -ItemType Directory -Force E:\ANTIGRAVITY\.tmp-build\esb | Out-Null
$env:TEMP='E:\ANTIGRAVITY\.tmp-build\esb'; $env:TMP=$env:TEMP
npm run build     # OK también con entradas de 1-2 MB
```

`.tmp-build/` está en `.gitignore`, así que no ensucia el árbol. Reproducción mínima sin Vite:
`node -e "require('esbuild').transform('var a=1;/*'+'x'.repeat(1048676)+'*/',{loader:'js',target:'es2015'}).then(()=>console.log('OK')).catch(e=>console.log('FAIL',e.message))"`.


## Ver/ocultar contraseña en las apps y webs (password-eye) — verificado 2026-10-25

El componente vive en `apps/_shared/password-eye.js` y se incluye en cada página con
`<script src="/apps/_shared/password-eye.js?v=20261025b" defer></script>` antes de `</body>`.

```powershell
# 1) ver el alcance y si falta alguna página (sin escribir nada)
node tools\inject-password-eye.mjs

# 2) añadir la etiqueta a las que falten (idempotente, a nivel de bytes)
node tools\inject-password-eye.mjs --apply
node tools\inject-password-eye.mjs --check

# 3) humo en Chrome real (local o producción); deja JSON con el detalle
node tools\smoke-password-eye.mjs
node tools\smoke-password-eye.mjs --base https://atnojs.es --json tools\evidencias\...\smoke-prod.json
```

**Al cambiar el componente:** subir `VERSION` en `apps/_shared/password-eye.js` y en
`tools/inject-password-eye.mjs` y re-ejecutar `--apply`: reescribe el `?v=` de todas las páginas.
El `.js` se sirve con `Cache-Control: max-age=604800`; sin cambiar la versión se queda en caché
hasta 7 días.

**Servidor local para el humo:** `php -S 127.0.0.1:8123 -t E:\ANTIGRAVITY`. En `php -S` no hay
`.htaccess` y algunas páginas legacy abren `alert()` porque les falta un JSON de datos; el smoke los
descarta solo. El componente cubre también los campos que crea el JS (TrickVault, gate de modelos,
bóveda, login de Firebase) porque se detectan por `MutationObserver`.

## Descargas: comprobar y reanimar el worker del PC

```powershell
# ¿está corriendo? (debe salir 1; si sale 0, la cola no avanza)
@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ? { $_.CommandLine -match 'worker.mjs' }).Count

# logs (supervisor = arranques/paradas; worker = descargas)
Get-Content "$env:LOCALAPPDATA\descargas-worker\supervisor.log" -Tail 20
Get-Content "$env:LOCALAPPDATA\descargas-worker\worker.log" -Tail 40 -Encoding UTF8

# reanimarlo ya (el VBS no duplica si ya corre)
Start-Process wscript.exe '"E:\ANTIGRAVITY\tools\descargador\iniciar-worker.vbs"' -WindowStyle Hidden

# tarea que lo revive cada 5 min
Get-ScheduledTask -TaskName 'DescargasWorkerWatchdog' | Select-Object TaskName,State
Start-ScheduledTask -TaskName 'DescargasWorkerWatchdog'

# (re)instalarla sin administrador
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\descargador\instalar-watchdog.ps1
```

La web lo enseña en el chip de cabecera: «PC conectado» / «PC desconectado (hace X)».

## PASAFOTOS (copiar carpetas de fotos al servidor de ANTONIO)

```powershell
# compilar (csc de .NET Framework; en este equipo no hay dotnet SDK)
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\pasafotos\build.ps1

# copia automática a la biblioteca de Jellyfin
E:\ANTIGRAVITY\tools\pasafotos\PasaFotos.exe --cli --origen "D:\fotos1|E:\fotos2" --destino "\\192.168.18.10\D\Media\Fotos\evento"

# verificar sin tocar nada (SHA-256, soporta >260 y UNC)
powershell -NoProfile -ExecutionPolicy Bypass -File E:\ANTIGRAVITY\tools\pasafotos\verificar-copia.ps1 -Origen "D:\fotos1" -Destino "\\192.168.18.10\D\Media\Fotos\evento\fotos1"

# borrar una carpeta del servidor con nombres >260 (Remove-Item normal falla)
$p='\\?\UNC\192.168.18.10\D\Media\Fotos\carpeta'; [IO.Directory]::Delete($p,$true)

# diagnóstico de usuario/permisos del ejecutable
E:\ANTIGRAVITY\tools\pasafotos\PasaFotos.exe --diagnostico --destino "\\192.168.18.10\D\Media\Fotos"
```

## Movi Transfer (pasar archivos móvil ↔ PC por Wi-Fi)

App local Node en `apps/movi-transfer/`. El móvil abre `http://<IP-del-PC>:8099`
(el QR de la página ya trae la IP). Bandeja: `apps/movi-transfer/_inbox/`.

```powershell
# arrancar en primer plano (abre el navegador) o en segundo plano sin abrirlo
cd E:\ANTIGRAVITY\apps\movi-transfer; node server.mjs --open
cd E:\ANTIGRAVITY\apps\movi-transfer; node server.mjs

# ¿está escuchando?
netstat -ano | Select-String ':8099\s' | Select-String 'LISTENING'

# salud desde la red (no desde 127.0.0.1, que no prueba el firewall)
wsl.exe -e wget -qO- -T 8 http://192.168.18.10:8099/api/health

# pruebas (API y UI real en Chrome)
cd E:\ANTIGRAVITY; node tools/movi-transfer-test/verify.mjs
cd E:\ANTIGRAVITY; node tools/movi-transfer-test/ui-test.mjs
```

- **Firewall:** en este PC ya existe una regla `node.exe` (TCP, Privada+Pública,
  `App=...\Programs\node\node.exe`) que permite cualquier puerto local; por eso el móvil
  conecta sin tocar nada. Si en otro PC no conecta: `permitir-firewall.cmd` (UAC).
- **Config:** `config.json` (`port`, `inbox`, `maxFileBytes`) o variables `MOVI_PORT`,
  `MOVI_INBOX`, `MOVI_MAX_BYTES`.
- **UI test:** necesita `playwright-core` y `axe-core` fuera del repo, en
  `%TEMP%\movi-pw` (`npm install --prefix %TEMP%\movi-pw playwright-core axe-core`),
  y usa el Chrome del sistema. Las capturas quedan en
  `tools/evidencias/<fecha>-movi-transfer/`.
- **Arranque con Windows (opcional):** `instalar-en-inicio.vbs` crea el acceso en Inicio;
  `desinstalar-de-inicio.vbs` lo quita.
- **Ojo:** la carpeta está en la raíz pública del despliegue; su `.htaccess` la deniega y
  `_inbox/` está ignorada por git. No metas archivos recibidos en el repo.

