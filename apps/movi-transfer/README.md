# Movi Transfer

Pasa archivos **del móvil al PC y del PC al móvil** por la red Wi-Fi de casa, sin cables,
sin cuentas y sin nube. El PC hace de servidor; el móvil sólo abre una dirección en el
navegador.

```
móvil  ──Wi-Fi──►  PC (Node en :8099)  ──►  apps/movi-transfer/_inbox/
```

## Arranque rápido

1. Doble clic en **`iniciar.cmd`**. Se abre el navegador del PC con la página.
   En este PC el firewall ya permite `node.exe` en redes privadas; si Windows
   preguntara, pulsa **Permitir**. En otro PC donde no conecte, ejecuta una vez
   **`permitir-firewall.cmd`** (pide administrador y abre el puerto 8099).
2. En el móvil: escribe la dirección `http://IP-DEL-PC:8099` en el navegador (aparece
   como texto pequeño en el pie de la página). Tienen que estar en la misma Wi-Fi.
3. Arrastra o elige archivos en el móvil → se guardan en la bandeja del PC.
   Desde el PC, cada archivo de la lista se descarga al móvil con su botón.

Para parar el servidor, cierra la ventana de `iniciar.cmd`.

### Arrancar solo con Windows (opcional)

- **`instalar-en-inicio.vbs`** crea un acceso en la carpeta Inicio que arranca el
  vigilante al iniciar sesión.
- **`INSTALAR-VIGILANTE.cmd`** (doble clic, una vez) crea además una tarea del
  Programador de tareas que **comprueba cada 5 minutos** que el servidor responde y
  lo levanta si se ha caído. `desinstalar-de-inicio.vbs` quita las dos cosas.
- El vigilante es **`asegurar-servidor.vbs`**: si el puerto 8099 ya responde no hace
  nada; si no, lanza el servidor sin ventana. Anota los arranques en `servidor.log`
  (solo escribe cuando tiene que arrancar o cuando no encuentra `server.mjs`, por
  ejemplo si el disco E: aún no está montado al encender).

## Dónde van los archivos

A la carpeta indicada en `config.json` (`inbox`), por defecto `_inbox/` dentro de esta
app. Está ignorada por git: lo que llega del móvil **no se publica** en el repositorio.
Los nombres repetidos se guardan como `foto (2).jpg`; nunca se sobrescribe nada.

## Configuración (`config.json`)

| Clave | Por defecto | Qué hace |
|---|---|---|
| `port` | `8099` | Puerto HTTP del servidor. |
| `host` | `0.0.0.0` | Interfaz de escucha (todas las de la red local). |
| `inbox` | `_inbox` | Carpeta de destino, relativa a la app o ruta absoluta. |
| `maxFileBytes` | `26843545600` | Tamaño máximo por archivo (25 GB). |

También se puede forzar por variables de entorno: `MOVI_PORT`, `MOVI_HOST`,
`MOVI_INBOX`, `MOVI_MAX_BYTES`.

## Qué hace la página

- **Subida** con una barra compacta («Añadir archivos») que se pulsa o admite arrastrar y
  soltar; varios archivos a la vez, con barra de progreso, velocidad y cancelación.
- **Bandeja de salida**: al elegir archivos **no se envían solos**: se acumulan en una
  lista («N listos para enviar») donde se pueden añadir más, quitar con la ✕ y enviar
  todos de una vez con el botón. Manteniendo pulsado un archivo (o con «Marcar varios»)
  se entra en modo selección y se marcan solo los que interesen para enviarlos juntos.
  El selector del móvil a veces devuelve un archivo por toque; aquí se juntan sin prisa.
- **Lista** de la bandeja con miniatura de las imágenes, nombre, tamaño, **fecha en que
  entró en la carpeta** y tipo; buscador y refresco. El orden por defecto es esa fecha de
  entrada: lo último que llegó a `_inbox` aparece primero, sin importar qué fecha traía el
  archivo de fuera. Los ficheros basura de Windows (`Thumbs.db`, `desktop.ini`, `~$…`) no
  se muestran.
- **Orden** a elegir en el selector de la cabecera de la lista: más recientes primero (por
  defecto), más antiguos, nombre A→Z o tamaño. La elección se recuerda en el navegador.
- **Miniaturas**: las imágenes enseñan una vista reducida en la propia lista y se abren en
  grande al pulsarlas (las de formato raro caen al icono, sin romper la fila).
- **Zoom** en la vista previa de imágenes: rueda del ratón para acercar o alejar hacia el
  punto del puntero, arrastrar para moverse, doble clic para ajustar/2,5× y botones
  `−` / `+` / **Ajustar** en el pie (para el móvil, donde no hay rueda).
- **Descarga** individual (con soporte `Range` para vídeos) y **vista previa** al pulsar
  el nombre: imágenes, vídeo, audio, **PDF** (dibujado con pdf.js, también en el móvil),
  **DOCX** (convertido a HTML con mammoth), texto y código. Para formatos sin visor
  (Excel, PPT, ZIP…) se muestra la ficha con descarga y compartir.
- **Compartir** con un botón por archivo. En HTTP (red local) el navegador **no puede
  entregar el archivo a otra app**: la Web Share API exige HTTPS. Por eso el menú
  prioriza **«Descargar para compartir»** y explica los pasos para adjuntarlo en
  WhatsApp/Gmail; además ofrece **enlaces cortos** (`/d/…`, solo funcionan en tu Wi‑Fi),
  copiar enlace y descargar. Servida por HTTPS, aparece «Compartir archivo» con el menú
  nativo del móvil.
- **Borrado** con confirmación.

## Límites y seguridad

- Es **HTTP sin cifrar y sin autenticación**, pensado para la red de casa. No lo publiques
  en internet ni lo dejes arrancado en redes públicas o compartidas: cualquiera que llegue
  al puerto puede subir, descargar **y borrar** archivos.
- En este PC la regla de firewall existente para `node.exe` es TCP y está activa en los
  perfiles **Privada y Pública** (la creó Windows al usar Node). Si eso te preocupa,
  restringe esa regla al perfil Privada o ejecuta `permitir-firewall.cmd` y desactiva la
  genérica; el servidor no comprueba el perfil de red.
- La carpeta lleva un `.htaccess` que la deniega por web en Hostinger; el servidor Node
  no se ejecuta allí, así que la copia desplegada es sólo respaldo de código.
- En subidas muy largas desde el móvil, mantén la pantalla encendida: si el navegador se
  suspende, la subida se corta (no hay reanudación por trozos en esta versión).
- Los nombres repetidos se guardan como `foto (2).jpg`: dos subidas simultáneas con el
  mismo nombre se reservan antes de escribir y nunca comparten archivo.
- Límite por archivo de 25 GB; el resto depende del espacio del disco del PC.

## Estructura

| Archivo | Papel |
|---|---|
| `server.mjs` | Servidor HTTP sin dependencias: estáticos, subida, descarga, borrado. |
| `public/` | Página (`index.html`, `app.css`, `app.js`), fuente, iconos y librerías vendorizadas (`pdf.js`, `mammoth`) para ver PDF y DOCX sin conexión. |
| `config.json` | Puerto, bandeja y límite de tamaño. |
| `iniciar.cmd` / `iniciar-oculto.vbs` | Arranque manual / oculto. |
| `asegurar-servidor.vbs` | Vigilante: arranca el servidor si no responde (deja `servidor.log`). |
| `INSTALAR-VIGILANTE.cmd` | Crea la tarea que ejecuta el vigilante cada 5 minutos. |
| `permitir-firewall.cmd` | Regla de entrada para el puerto 8099 (UAC). |
| `_inbox/` | Archivos recibidos (ignorada por git). |

## Nota sobre el estándar del repo

El resto de apps del repo son PHP + Hostinger (proxy, historial). Esta **no**: es una
herramienta local que necesita un servidor Node en el PC, así que no lleva `proxy.php`,
`history.php` ni `history_store/`. Se mantienen las reglas que sí aplican: estilo
Hoola/Relatos (cian `#00D0D0`, verde `#26C626`, Electrolize, vidrio), responsive,
accesibilidad, evidencia con capturas y commit+push. El detalle está en
`tools/memoria/decisiones.md`.

## Verificación

- API: `node tools/movi-transfer-test/verify.mjs` (subida, SHA-256, descarga, borrado,
  rutas maliciosas y concurrencia).
- UI real: `node tools/movi-transfer-test/ui-test.mjs` (Chrome headless, escritorio y
  móvil, capturas en `tools/evidencias/`).
- Miniaturas, orden y zoom: `node tools/movi-transfer-test/verificar-orden-zoom.mjs`
  (Chrome real por CDP sin dependencias; guarda capturas en
  `tools/evidencias/<fecha>-movi-transfer-zoom/`).
- Bandeja de salida y selección múltiple:
  `node tools/movi-transfer-test/verificar-bandeja-salida.mjs` (elegir varios sin enviar,
  pulsación larga, marcar, enviar los marcados y quitar con la ✕).
