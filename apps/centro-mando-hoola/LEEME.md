# Mi Panel · Centro de mando Hoola

Copia independiente de `apps/centro-mando/` con el tema **Hoola/Relatos**
(`SKILL_style-guide-antigravity`): cian `#00D0D0`, verde `#26C626`,
Electrolize, fondo degradado con halos y rejilla de 46 px, y paneles de
vidrio azulados con borde cian de 2 px.

- URL: `https://atnojs.es/apps/centro-mando-hoola/`
- Vista principal: `https://atnojs.es/apps/centro-mando-hoola/#espacios`
- La app original no se modifica.

## Qué se conserva

- Los 10 espacios y 149 enlaces de la semilla, el filtro, la ficha de cada
  espacio, accesos directos, edición, altas/bajas, copias y restauración.
- La disposición responsive: 5 columnas en escritorio, 2 en tablet y 2 en
  móvil (1 en el rango intermedio de 431–720 px).
- La contraseña centralizada de edición (`validar_password.php`) y la
  persistencia en servidor (`load_state.php` + `guardar_cambios.php`).

## Datos y seguridad

- El estado vivo y sus copias se guardan como ficheros PHP con guarda contra
  acceso directo y fuera de Git (`estado_nueva_pestaña.php` y
  `copias_estado_nueva_pestaña/`). Nunca se versionan.
- `guardar_cambios.php` valida contra la contraseña centralizada de edición; no
  usa el puente antiguo `clave_panel.php`.
- `proxy.php` es un endpoint de salud sin proveedores de IA: solo responde a
  `?action=health`. Esta app no usa claves.
- `assets/electrolize-regular.woff2` se sirve desde la propia app. No hay
  petición a Google Fonts.
- Los avatares se cargan con `loading="lazy"`, dimensiones declaradas y
  prioridad baja. El logo de Antonio que el estado repite decenas de veces se
  sirve desde `assets/logo-antonio-128.png` (14,7 KB) en vez del PNG original
  de 1,08 MB.

## Fuentes y build

- Fuentes legibles: `index.html`, `centro-mando.css`, `tema-hoola.20261219.css`,
  `orbital.js`, `centro-mando.js`.
- El HTML sirve el CSS y el JS minificados con fecha:
  `centro-mando-hoola.20261219.min.css` y
  `centro-mando-hoola.20261219.min.js`.
- Si se cambia una fuente, hay que regenerar los dos minificados (por ejemplo
  con `esbuild --minify`) manteniendo el orden: base + tema, y orbital +
  centro-mando.
