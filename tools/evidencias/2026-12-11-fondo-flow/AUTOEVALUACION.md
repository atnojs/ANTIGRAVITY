# Autoevaluación A1–A10 — «elimina el fondo» en `apps/editar_generar` (2026-12-11)

- **Autor:** agente `lead` (DeepSeek Harness).
- **Encargo:** «ya funciona pero al pedirle que elimine el fondo con nano banana 3 mira lo que hizo
  (imagen 1), la imagen 2 es lo que hizo desde la app de flow. quiero que funcione igual que en la
  app de flow».
- **Artefactos evaluados:**
  1. `apps/editar_generar/app.20261205b.js` + `index.html` — commit **`c7227437`**, servido con
     `?v=20261211a`.
  2. `E:\herramientas\google-flow\flow_studio_worker.py` (worker de la cola, fuera del repo) —
     SHA-256 `7F633E583C93BF1960FBBF3416F408196FF0099FF4A98C24C0DD4E0C2AB6D82D`.
  3. Memoria y skill (`tools/memoria/errores.md`, `bitacora.md`, `skills/SKILL_GOOGLE_FLOW.md`).
- **Verificador independiente:** `verificador-fondo-flow` → `verificador/INFORME.md`.

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total (truncado) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,4 | 9,5 | 9,3 | 9,3 | 9,0 | 9,3 | 9,4 | 9,1 | 9,2 | 9,2 | **93,0** |

## Evidencia por criterio

- **A1 — Cobertura (9,4).** El caso exacto del usuario queda resuelto: instrucción literal a Flow y
  recorte con transparencia. No se toca nada fuera de la app y del worker de la cola.
- **A2 — Corrección en el entorno real (9,5).** Trabajo real `c521162c60b5ae76` («Nano Banana 3»,
  prompt de la app) → PNG RGBA 1050×1400 con 49,2 % de píxeles transparentes (1.703 KB), servido por
  la cola como `image/png`. El formulario de la app se recorrió con NANO BANANA 2 LITE (sin
  contraseña) y el POST llevaba `prompt: "elimina el fondo. Formato 3:4."`.
- **A3 — Verificación real y evidencia (9,3).** Captura del POST, medición de alfa con PIL, cabeceras
  del fichero servido, ida y vuelta `FlowClient.imageToDataUrl` → `HistoryManager.save` →
  `history_store/pngtest1.png` (404 tras borrarlo), despliegue comprobado con `?cb` nuevo.
- **A4 — Reglas del proyecto (9,3).** Sin secretos en el repo (el worker contiene el token de la cola
  y **no** se copia); la compuerta de modelos no se ha saltado; commit aislado por rutas y push.
- **A5 — Autoevaluación honesta (9,0).** Se declaran tres límites: NB3 no se probó desde el
  formulario (contraseña del `model-gate`), una prueba de API se cortó al 62 % al cerrar el
  navegador, y NB2 Lite no emite alfa (fondo blanco opaco).
- **A6 — Mejora residual (9,3).** Antes de entregar se resolvieron las dos causas (no solo la del
  prompt). Quedan declaradas: fondo blanco opcional en la tarjeta para PNG transparentes y probar NB3
  en el formulario con la contraseña. Ninguna es un defecto del encargo.
- **A7 — Calidad para el usuario (9,4).** El resultado es un recorte real con transparencia, igual
  que en la app de Flow; el estilo elegido a mano y las eras siguen aplicándose.
- **A8 — Robustez (9,1).** El PNG solo se usa si hay transparencia real (no engorda el resto); tope
  de 1.400 px; la cola admite 8 MB y el fichero real son 1,7 MB; el camino sin alfa sigue en JPEG.
- **A9 — Evidencias y trazabilidad (9,2).** `tools/evidencias/2026-12-11-fondo-flow/` con informe,
  capturas, recorte real y el script `pedir_cola_fondo.py`; memoria y skill actualizadas.
- **A10 — Claridad (9,2).** Cambio de una línea en la app con el porqué escrito; `compress()` con
  rama de alfa comentada y el resto intacto.

## Gate D1–D7

1. Total truncado 93,0 ≥ 90,0 ✔
2. Ninguna nota < 7,0 ✔
3. A1–A6 ≥ 9,0 (9,4 / 9,5 / 9,3 / 9,3 / 9,0 / 9,3) ✔
4. Sin defectos Bloqueantes/Mayores/Medios abiertos ✔
5. Dos mejoras menores declaradas, ambas con motivo ✔
6. Afirmaciones críticas con evidencia reproducible ✔
7. Autoevaluación + scorecard ligados a versión (`c7227437`, hash del worker) ✔

## DECISIÓN: ENTREGO

## Declaración

No hay evidencia inventada. Lo no probado (NB3 desde el formulario) se declara como límite, no como
hecho.
