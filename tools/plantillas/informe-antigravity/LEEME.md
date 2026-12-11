# Plantilla · informe HTML Antigravity

Plantilla autocontenida para publicar informes, comparativas y dossiers con el estilo
Antigravity (cian `#00D0D0`, verde `#26C626`, Electrolize, glassmorphism). El resultado es
**un solo HTML** sin JavaScript, sin dependencias locales y con versión para imprimir.

## Archivos

| Archivo | Para qué |
|---|---|
| `plantilla.html` | Esqueleto con los tokens `{{…}}`. No hace falta tocarlo salvo que se quiera cambiar la estructura. |
| `estilo.css` | Todo el CSS: portada, índice, tablas, notas, tarjetas, fuentes, responsive y `@media print`. |
| `generar.py` | Rellena la plantilla desde un JSON. Solo biblioteca estándar de Python 3. |
| `ejemplo.json` | Datos de muestra con tabla, nota, lista y fuentes. |
| `LEEME.md` | Este documento. |

## Uso rápido

```powershell
$py = "E:\dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
& $py E:\ANTIGRAVITY\tools\plantillas\informe-antigravity\generar.py `
     E:\ANTIGRAVITY\tools\plantillas\informe-antigravity\ejemplo.json `
     "$env:TEMP\informe.html"
```

Abre `informe.html` en Chrome, revisa escritorio y móvil, y publica copiándolo a
`webs/<slug>/index.html`.

## Estructura del JSON

```jsonc
{
  "titulo": "Título de la pestaña",
  "descripcion": "Meta description",
  "kicker": "Informe verificado",        // etiqueta de la portada
  "fecha": "11 de diciembre de 2026",
  "resumen": "5 vídeos · 3 superficies", // línea pequeña tras la fecha
  "h1_linea1": "Nano Banana 3:",         // primera línea del titular
  "h1_linea2": "el mapa completo",       // segunda línea, con degradado
  "lede": "Entradilla. Admite HTML en línea.",
  "meta": [["7", "apps"], ["22", "opciones"]],
  "secciones": [ /* ver abajo */ ],
  "fuentes": [
    {"titulo": "…", "url": "https://…", "fecha": "2026-12-11", "aporta": "…"}
  ],
  "pie": "<p>Pie del documento.</p>"
}
```

### Sección

```jsonc
{
  "numero": "01",              // opcional: si falta, se numera solo
  "id": "mapa",                // opcional: ancla; si falta, se genera del título
  "titulo": "Qué opción vive en cada app",
  "intro": "Texto de entrada. Admite HTML.",
  "clase": "merged",           // opcional
  "bloques": [ /* … */ ]
}
```

### Bloques

| `tipo` | Campos | Resultado |
|---|---|---|
| `tabla` | `cabeceras`, `filas`, `clase`, `ancho_min`, `aviso`, `primera_columna_th` | Tabla con scroll interno y cabecera fija. La primera celda de cada fila es `<th scope="row">` salvo que se ponga `primera_columna_th: false`. |
| `nota` | `html` | Caja destacada con borde cian. |
| `lista` | `items`, `etiqueta` (`ol`/`ul`), `clase` (`route` por defecto) | Lista de pasos numerados. |
| `html` | `html` | HTML libre (tarjetas, avisos, lo que haga falta). |

Las celdas y los `html` **no se escapan**: se insertan tal cual. Es una plantilla para uso
propio; no la alimentes con datos de terceros sin sanearlos.

## Reglas de diseño que ya trae

- Fondo oscuro con halos y rejilla, paneles de vidrio y bordes cian.
- Electrolize para titulares y secciones; Inter para el cuerpo.
- Índice automático con las secciones y «Fuentes».
- Tablas con `min-width` y scroll interno en móvil; el cuerpo de la página nunca scrollea en horizontal.
- `@media print`: fondo blanco, textos oscuros y contraste ≥ 4,5:1; las tablas no se cortan.
- Accesibilidad: enlace «Saltar al contenido», `scope` en tablas, `aria-label` en el índice, foco visible.

## Publicar en Antigravity

1. Genera el HTML y revísalo en Chrome a 1440 y 390 px.
2. Cópialo a `E:\ANTIGRAVITY\webs\<slug>\index.html` (si el informe lleva Excel u otro anexo, cópialo en la misma carpeta y enlázalo con `download`).
3. Commit aislado por rutas y push a `main`:

```powershell
git -C E:\ANTIGRAVITY add -- webs/<slug>
git -C E:\ANTIGRAVITY commit -m "feat(informes): publica <slug>" -- webs/<slug>
git -C E:\ANTIGRAVITY push origin main
```

4. Comprueba la URL real con un parámetro nuevo:

```powershell
$cb = [guid]::NewGuid().ToString('N')
(Invoke-WebRequest "https://atnojs.es/webs/<slug>/?cb=$cb" -UseBasicParsing).Content -match '<marcador>'
```

## Checklist antes de publicar

- [ ] Sin tokens `{{…}}` en el HTML final (el generador avisa si queda alguno).
- [ ] Sin enlaces relativos rotos: fuentes con `https://`, anexos en la misma carpeta.
- [ ] Revisado a 1440 px y 390 px, sin scroll horizontal de página.
- [ ] PDF de impresión legible (`chrome --print-to-pdf`).
- [ ] Datos y cifras con fuente; lo no verificado, marcado como tal.
