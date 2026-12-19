# 2026-12-19 — Copia Hoola de Centro de mando

- **Qué:** nueva app `apps/centro-mando-hoola/` (copia independiente de
  `apps/centro-mando/` con tema Hoola/Relatos: Electrolize local, cian
  `#00D0D0`, verde `#26C626`, fondo degradado con rejilla de 46 px, paneles de
  vidrio azulados y borde cian de 2 px). La original no se modificó.
- **URL:** https://atnojs.es/apps/centro-mando-hoola/#espacios
  (`#accesos` y anclas directas funcionan). Estado inicial 10 paneles / 149
  enlaces; datos y copias propios en la carpeta de la copia.
- **Publicación:** commit `6db9ba1a` en `main` (+ `.gitignore`: excepción
  `!apps/centro-mando-hoola/assets/logo-antonio-128.png`). Desplegado y
  verificado en producción el 2026-12-19.
- **Gate:** PASS independiente 95,5/100 en ronda 3; D-01 y D-R2-01 cerrados;
  48/48 interacciones, 17/17 comprobaciones de producción, 6 viewports sin
  overflow. Lighthouse producción: móvil 99/100/100/100 y escritorio
  97/100/100/100.
- **Evidencia:** `tools/evidencias/2026-12-19-centro-mando-hoola/`
  (`INFORME_RONDA3.md` del verificador, `PRODUCCION_VERIFICACION.md`,
  comparativas antes/después y capturas).
- **Lección de Git:** el `.gitignore` raíz ignora `*.png`. Un recurso nuevo de
  app con esa extensión no entra en el commit aunque exista en disco: añadir
  una excepción exacta y comprobar `git ls-files --others --exclude-standard`
  + `git add --dry-run` antes de dar el inventario por bueno.
- **Rendimiento:** no asignar `img.src` antes de `loading="lazy"` y
  `fetchPriority="low"`; los logos grandes reutilizados como icono se sirven
  como miniatura local (128 px) para que Lighthouse móvil sea reproducible.
