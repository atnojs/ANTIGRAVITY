# Filee 2.5 — réplica web de la aplicación

Reproducción de la **interfaz de la app de escritorio** Filee 2.5 (Avalonia, .NET).
Por defecto usa el **estilo Aurora de Enlaces varios** (Arial, cristal azul, cian
`#2ee8ff` y violeta, cintas de luz); el botón «Ver original» recupera la estética
clásica de la casa: cian `#00D0D0` y verde `#26C626`, Electrolize, paneles de vidrio
azulado y bordes de 2 px.

> **Aviso.** No es oficial ni está afiliada a Filee. El producto, sus textos y sus
> capturas son de **Myeonggu Kim (KnifeLemon)**, que lo publica con licencia MIT —
> https://github.com/KnifeLemon/Filee. El logotipo de esta página es propio.

## Qué es

Una maqueta navegable de la ventana de Filee: barra de título, barra lateral con
las nueve secciones, y cada página con sus controles reales. Se reconstruyó a partir
de la app instalada en este equipo: se capturaron sus pantallas y se extrajeron
sus textos con UI Automation, así que los rótulos son los que muestra la app en español.
Además, en Inicio hay un perfil **Audio** (no está en la app original) que cambia de
verdad el formato de los audios en el navegador.

| Sección | Qué incluye |
|---|---|
| **Inicio** | Zona de suelta compacta (imágenes, PDF, DOCX, TXT, MD, HTML, EPUB, audio y vídeo; del vídeo se saca el audio), **perfil activo** (Predeterminado, Imágenes, Documentos, Vídeo y **Audio**; eliges el perfil y marcas los formatos que salen en el círculo, y se guardan entre visitas), **menú circular integrado** y lista de «Preparados» con miniatura ampliable (rueda del ratón para acercar, arrastrar para mover, doble clic para el tamaño normal; el audio muestra su onda y los textos su primera página). El perfil **Predeterminado** lleva un catálogo con **todos los formatos** de la app, agrupados (imágenes, documentos, vídeo y audio): marcas los que quieras, hasta 12 en el círculo. Con el perfil Audio aparecen además calidad, frecuencia, canales y «igualar el volumen». Nada se toca hasta que eliges formato. Después, «Conversiones recientes» con búsqueda y acciones Abrir con / Abrir carpeta / Deshacer. |
| **General** | Idioma, inicio de sesión, al cerrar la ventana, menú contextual, carpeta de guardado, fechas originales, arrastre desde el navegador, proxy, historial, exportar/importar y carpeta de ajustes. |
| **Atajos** | Gestos (Ctrl + Left, Ctrl + Alt + Space, Ctrl + Alt + Left), tecla de giro y apps excluidas. |
| **Ajustes preestablecidos** | Lista de ajustes y editor: nombre, formato, nombre corto, opciones de imagen y salida. |
| **Áreas** | Ocho áreas de formatos de nicho con interruptor y la lista de «siempre visibles». |
| **Carpetas supervisadas** | Alta de carpetas con formato de destino y aviso de la línea de comandos. |
| **Tema** | Estilo (Filee Soft / Material You), aspecto claro/oscuro, color de acento, redondeo, opacidad, escala y vista previa. |
| **Motores** | Estado de Ghostscript, FFmpeg, Calibre, WeasyPrint, Tesseract, LibreOffice y Pandoc, con descarga y progreso. |
| **Acerca de** | Versión, enlaces, aviso de réplica y componentes de terceros con su licencia. |

## Qué funciona de verdad

- **Flujo de conversión en dos pasos**, como la app: sueltas un archivo y se queda
  en «Preparados» con su miniatura (clic para verla en grande y **zoom con la rueda
  del ratón**, botones o teclas `+` / `-`; arrastra para mover y doble clic para
  volver al tamaño normal), su peso y sus dimensiones o páginas. **No se convierte
  nada** hasta que pulsas un formato del menú circular; entonces se genera el
  archivo y se añade al historial.
- **Imágenes** (JPG, PNG, WEBP, AVIF, GIF, BMP…): salida JPG, PNG y WEBP con
  `canvas`; ICO (contenedor con PNG dentro); PDF de una página con la imagen
  incrustada en JPEG; y DOCX con la imagen a página completa.
- **PDF**: salida JPG, PNG, WEBP e ICO (una imagen por página, en ZIP si hay
  varias), PDF (copia), DOCX con el texto extraído página a página y **TXT, MD, HTML
  y EPUB** con ese mismo texto.
- **DOCX**: salida PDF (una página por hoja), JPG, PNG, WEBP e ICO (primera página
  o ZIP con todas), DOCX (copia) y **TXT, MD, HTML y EPUB** con el texto.
- **Texto y libros** (TXT, MD, HTML, EPUB): salida TXT, MD, HTML, EPUB, DOCX y PDF
  (páginas dibujadas). Se puede pasar cualquier documento de texto a cualquier otro.
- **Audio** (MP3, WAV, OGG, FLAC, M4A/AAC, AIFF): se decodifica con `Web Audio` y se
  vuelve a codificar en **MP3** (96–320 kbps, `lamejs`), **WAV** y **AIFF** (PCM 16
  bits), **FLAC** (predictores fijos + Rice, sin pérdida; los 30 s de prueba ocupan el
  23 % del WAV), **OGG** (Opus), **M4A** (AAC) y **AAC** suelto (ADTS), estos tres con
  `WebCodecs`. Se puede cambiar la frecuencia (48, 44,1, 32, 22,05 o 16 kHz), pasar a
  mono o estéreo y normalizar el volumen. Varios archivos a la vez se descargan en un
  ZIP. La onda, la duración y la frecuencia se leen del propio archivo.
- **Vídeo, solo para sacarle el audio** (MOV, MP4, M4V, MKV, WEBM, AVI, WMV…): se
  acepta el archivo, se decodifica su pista de audio y se convierte a cualquiera de
  los formatos de audio. El vídeo en sí no se recodifica.
- **Todo en el navegador**: las conversiones de documentos usan `pdfjs-dist`
  (PDF), `docx-preview` + `html2canvas` (DOCX) y `fflate` (ZIP), cargados solo
  cuando hacen falta; el audio carga `lamejs` o el módulo de WebCodecs solo al
  convertir. Nada se sube a ningún servidor.
- **Perfil Predeterminado a tu gusto**: su lista muestra los 22 formatos de la
  réplica agrupados (imágenes, documentos, vídeo y audio) y puedes marcar cualquiera
  de ellos; el círculo dibuja hasta 12. El resto de perfiles conservan su lista
  propia. Lo marcado se guarda en `localStorage`.
- **Ajustes persistentes**: interruptores, idioma, acento, redondeo, opacidad,
  escala, tema, carpetas supervisadas, el perfil activo y **los formatos marcados de
  cada perfil** (lo que aparece en el menú circular) se guardan en `localStorage` y
  sobreviven a la recarga.
- **Estilo Aurora (Enlaces varios)**: la app arranca con el aspecto de Enlaces varios
  / Centro de Mando: cintas de luz en dos canvas (semilla 879), estrellas, marco
  centrado de hasta 1590 px, cristal azul translúcido, Arial y acentos cian/violeta.
  El botón **«Ver original / Ver aurora»** de la cabecera alterna entre ese aspecto y
  el diseño original de Filee; la elección se guarda en los ajustes (`skin`). La capa
  Aurora vive en `aurora.css` (posterior a `styles.css`) y solo se activa con
  `html[data-aurora="1"]`: el diseño original queda intacto. Aurora mantiene rutas,
  datos y conversiones; el fondo se desmonta al volver al estilo original.
- **Pegar una URL**: en Inicio se pega el enlace (directo a un archivo —imagen, PDF,
  DOCX, TXT/MD/HTML/EPUB, audio o vídeo— o vídeo de YouTube, Instagram o TikTok) y
  **«Preparar URL»** lo añade a «Preparados» **sin descargarlo todavía**. Después se
  elige el formato en el círculo: entonces se trae, se convierte y se descarga **solo
  el resultado**. El hueco de la URL dice «sin descargar» y no se abre como vista previa.
  - Enlace directo: `fetch` en el navegador (CORS mediante; sin proxy). Tope 200 MB.
    El nombre sale de `Content-Disposition`, de la ruta de la URL o del `Content-Type`.
  - YouTube, Instagram y TikTok: se encolan en **Descargas** (`/apps/descargas/`) con
    la marca `temporal`; lo baja el worker del PC con yt-dlp en MP4 a 1080p, Filee lo
    convierte y **borra el original**: el worker no lo mueve a la carpeta de Descargas
    (vive en su carpeta temporal, que se borra al terminar) y Filee elimina el trabajo
    y su entrada del historial de Descargas al recibir los bytes. La primera vez pide la
    contraseña de acceso de Descargas (se escribe en el formulario, la valida
    `auth.php`, no se guarda). Hace falta el PC encendido con el worker conectado. El
    progreso se ve en el propio campo. Si el origen no admite CORS, sigue saliendo el aviso.
- **Tema en vivo**: en el estilo original, el acento cambia toda la interfaz, el
  aspecto pasa a claro y el redondeo y la escala se aplican al instante. Con Aurora
  activa, el marco, el acento cian y la tipografía los fija la skin (la página Tema lo
  avisa); el resto de ajustes sigue guardado y vuelve con «Ver original».
- **Ventana**: minimizar, maximizar, cerrar y volver a abrir; barra lateral
  contraíble.
- **Descarga de motores**: progreso simulado con estado final «Instalado».

## Límites conocidos

- Un PDF se convierte a DOCX como **texto** (párrafos y saltos de página): no se
  conservan tablas, columnas ni imágenes del PDF original.
- Un DOCX se convierte a PDF **dibujando cada hoja tal y como la maqueta el
  navegador**: el resultado se parece mucho, pero no es idéntico al de Word.
- Las macros, los documentos protegidos y los formatos `.doc` antiguos no se
  admiten.
- El audio se genera entero en el navegador: MP3, WAV, AIFF y FLAC funcionan en
  cualquier navegador; **OGG, M4A y AAC** dependen de WebCodecs (Chrome o Edge
  actualizados) y, si el navegador no lo trae, avisan en vez de fallar en silencio.
- El círculo admite **12 porciones** (más se solapan las etiquetas). Si marcas una
  decimotercera en Predeterminado, la app avisa y no la añade hasta que quites otra.
- El PDF que sale de un texto se **dibuja en páginas** (como una impresión): no
  lleva texto seleccionable. Para texto editable, genera DOCX o TXT.
- Un PDF escaneado no tiene texto: la app avisa en vez de generar un TXT vacío. De
  una imagen no se puede sacar texto (haría falta OCR).
- El vídeo se acepta solo para **sacar el audio** (MOV, MP4, AVI…): el navegador
  decodifica la pista de audio, no el vídeo. Si el códec de audio del vídeo no está
  soportado (algunos MOV antiguos o con códecs raros), la app lo dice en vez de
  quedarse colgada; convertirlo a MP4 (H.264 + AAC) suele arreglarlo.
- Los audios de más de 100 MB no dibujan la onda (para no cargar el archivo entero);
  se convierten igual, aunque un audio o vídeo de horas pedirá mucha memoria al
  navegador.
- **Pegar una URL depende de CORS**: el navegador solo deja leer la respuesta si la
  web de origen envía `Access-Control-Allow-Origin`. No hay proxy que lo evite a
  propósito. Tampoco se admite `data:`, `file:` ni `javascript:`; solo http(s). Si la
  URL sirve una página HTML (`text/html`), se lee como documento HTML de texto; si
  devuelve otro contenido sin un formato admitido, se avisa. El tope de 200 MB se
  comprueba con `Content-Length` y con el tamaño real descargado.
- **Vídeos de redes**: usan la cola de Descargas (marca `temporal`, sin copia en la
  carpeta de Descargas ni en su historial); hace falta el PC encendido con el worker
  conectado y sesión en Descargas. Si el worker está apagado, el trabajo se queda en
  cola en Descargas y Filee lo avisa a los 10 minutos. Se pide 1080p en MP4; si el vídeo
  no llega a esa calidad, el worker baja la mejor disponible. Un enlace a una lista o
  a un canal puede no ser un único vídeo y se avisa con el error de Descargas. El
  trabajo `temporal` necesita el worker de Descargas actualizado (se reinicia solo al
  arrancar Windows); con el worker viejo el `temporal` se ignora y quedaría la copia.

## Qué está representado y no ejecutado

Los gestos globales, la detección de entrada de Windows, el menú contextual del
Explorador, la carpeta de ajustes del sistema y la descarga real de motores
necesitan la app de escritorio. Aquí se muestran y se configuran, y la propia
interfaz lo advierte en los pies de página correspondientes.

## Estructura

```
filee-app/
├── index.html              ← página compilada (esto es lo que se sirve)
├── assets/                 ← JS y CSS con hash (worker de pdf.js, lamejs y WebCodecs)
├── favicon.svg
└── fuente/                 ← proyecto Vite (React 18)
    ├── src/
    │   ├── App.jsx  shell.jsx  state.jsx  ui.jsx  icons.jsx  styles.css
    │   ├── aurora.css      ← capa del estilo Aurora (hoja posterior, tras styles.css)
    │   ├── urlfile.js      ← traer un File desde una URL (CORS, nombre, tipo y tope)
    │   ├── descargas.js    ← YouTube/Instagram/TikTok: cola de Descargas (yt-dlp del PC)
    │   ├── convert.js      ← imágenes y PDF de una página
    │   ├── docs.js         ← PDF y DOCX (pdf.js, docx-preview, html2canvas, fflate)
    │   ├── audio.js        ← audio: decodificar, WAV/AIFF/FLAC/MP3 y onda
    │   ├── audioWebCodecs.js ← OGG (Opus), M4A y AAC con WebCodecs
    │   ├── pdf.worker.min.js  ← worker de pdf.js (se sirve como archivo aparte)
    │   ├── components/Logo.jsx  Waveform.jsx  AuroraBackground.jsx
    │   └── pages/  (Home, General, Shortcuts, Presets, Areas, Watched, Theme, Engines, About)
    └── test/               ← pruebas automáticas (no se publican)
        ├── index.html  main.js   ← conversiones con archivos reales
        ├── app.html    app.js    ← integración: suelta PDF + DOCX y convierte
        ├── audio.html  audio.js  ← audio: 7 formatos, onda, perfil Audio de Inicio
        └── fixtures/  informe.docx, texto.pdf
```

## Reconstruir

```bash
cd fuente
npm install
npm run build      # dist/
```

Y se copia `fuente/dist/*` a la raíz de esta carpeta.

## Verificación

- Conversiones (Chrome headless, con CSP estricta `script-src 'self'`,
  `worker-src 'self'` y sin `unsafe-eval`): **13/13 OK** — abrir PDF, páginas a
  canvas, PDF de varias páginas, PDF→DOCX, miniatura de PDF, DOCX→canvas,
  DOCX→PDF, DOCX→PNG, miniatura de DOCX, ZIP, PDF→PNG en ZIP, DOCX→JPG e
  imagen→DOCX.
- Integración con la app real: soltar un PDF y un DOCX, ver las dos miniaturas y
  convertir a PDF, JPG y DOCX: **OK**, sin avisos de error.
- Los PDF generados se comprueban con Ghostscript (sin errores ni reparaciones) y
  el DOCX generado con `python-docx`.
- Documentos y audio (Chrome headless): **37/37 OK** — tipos admitidos, textos de
  duración y frecuencia, decodificar WAV, onda y volumen, WAV→WAV, WAV→AIFF (cabecera
  FORM/COMM/SSND y frecuencia de 80 bits), WAV→FLAC (se vuelve a leer y las muestras
  coinciden; 23 % del tamaño del WAV), WAV→MP3, WAV→OGG (Opus), WAV→M4A (AAC),
  WAV→AAC (ADTS), remuestreo y mono, MP3 mono, FLAC de 30 s en 0,2 s, normalizar
  (pico 0,98); texto: TXT/MD/HTML, EPUB que se vuelve a leer, DOCX de ida y vuelta,
  PDF de texto, PDF y DOCX reales que dan texto, TXT que se lee y se pasa a HTML y
  EPUB, y HTML sin etiquetas; y la app real: el catálogo del Predeterminado con 22
  formatos en 4 grupos, el tope de 12 con aviso al intentar el 13.º, que los marcados
  se recuerden al recargar, Audio en el desplegable y no en el menú, el perfil Audio
  con sus 7 formatos y 3 opciones, soltar un WAV con su onda, convertir a los siete
  formatos desde el círculo, el perfil que cambia solo al soltar una imagen, que un
  .mov se acepta y se le saca el audio, **PDF → TXT** y un .txt que sale como EPUB.
- Prueba con un .mov real (WhatsApp, 30 s): se prepara como «Vídeo», se convierte a
  MP3 (722 KB) y el perfil Vídeo mantiene su círculo con MP3 disponible.
- Prueba con documentos reales: un PDF de 5 páginas → TXT en 1 s (5.275 caracteres,
  texto correcto) y el DOCX de prueba → TXT.
- Prueba con audios reales (no sintéticos): un MP3 de 1:17 y 48 kHz → WAV en 1 s
  (14,8 MB, cabecera correcta) y → MP3 de 320 kbps en 4–5 s (3,08 MB); muestras FLAC,
  M4A y OGG leídas con su frecuencia real y pasadas a WAV.

Para repetir las pruebas:

```bash
cd fuente
npm run build:test
# sirve dist-test y abre /test/index.html, /test/app.html o /test/audio.html en Chrome
```
