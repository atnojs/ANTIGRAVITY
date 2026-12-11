# Autoevaluación A1–A10 — «elimina el fondo» en `apps/editar_generar` (2026-12-11)

- **Autor:** agente `lead` (DeepSeek Harness).
- **Encargo:** «ya funciona pero al pedirle que elimine el fondo con nano banana 3 mira lo que hizo
  (imagen 1), la imagen 2 es lo que hizo desde la app de flow. quiero que funcione igual que en la
  app de flow».
- **Artefactos evaluados (ronda 2, tras REWORK del verificador):**
  1. `apps/editar_generar/app.20261205b.js` + `index.html` — commits **`c7227437`** y el de D4,
     servido con `?v=20261211b`.
  2. `apps/flow_studio/flow_queue.php` + `apps/flow_studio_hoola/flow_queue.php` — commit
     **`692594f4`**: el token pasa a SHA-256, sin secreto en el repo.
  3. `E:\herramientas\google-flow\flow_studio_worker.py` — SHA-256
     `0B7F34F6EADEB304EA6258FA8A1B8C433F6F6188F12DD6D4BA4DFD5348EC410C` (token desde fichero
     privado/env, `compress()` con alfa, `log_modelo()`).
  4. `E:\herramientas\google-flow\flow_provider\configure.py` — SHA-256
     `ACE10C07B5D5490CBC13C478EF52E47B26C5A5B7286069D09376116EE1FD09A6`; copia
     `tools/flow/flow_provider-configure.20261211c.py`.
  5. Memoria y skill.
- **Verificador independiente:** `verificador-fondo-flow` → `verificador/INFORME.md` (ronda 1:
  REWORK 78,0; ronda 2: la actual).

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | Total (truncado) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,4 | 9,5 | 9,4 | 9,4 | 9,2 | 9,4 | 9,5 | 9,4 | 9,4 | 9,2 | **93,9** |

## Evidencia por criterio

- **A1 — Cobertura (9,4).** El caso exacto del usuario queda resuelto: instrucción literal a Flow y
  recorte con transparencia. No se toca nada fuera de la app y del worker de la cola.
- **A2 — Corrección en el entorno real (9,5).** Trabajo real `c521162c60b5ae76` («Nano Banana 3»,
  prompt de la app) → PNG RGBA 1050×1400 con 49,2 % de píxeles transparentes (1.703 KB), servido por
  la cola como `image/png`. El formulario de la app se recorrió con NANO BANANA 2 LITE (sin
  contraseña) y el POST llevaba `prompt: "elimina el fondo. Formato 3:4."`. Modelo verificado en un
  trabajo real (`f9b0e43bac4a96a2`): `worker.log` → `modelo ya aplicado: 🍌 Nano Banana 3`.
- **A3 — Verificación real y evidencia (9,4).** Captura del POST, medición de alfa con PIL, cabeceras
  del fichero servido, ida y vuelta `FlowClient.imageToDataUrl` → `HistoryManager.save` →
  `history_store/pngtest1.png` (404 tras borrarlo), sonda del menú de modelos (3 reales, chip
  correcto en 3 de 3) y despliegue comprobado con `?cb` nuevo.
- **A4 — Reglas del proyecto (9,4).** Ningún secreto versionado: el token de la cola solo va como
  SHA-256 en el PHP y el valor en claro vive en el PC del worker (`.private/`, ignorado); el worker
  contiene el token en uso y **no** se copia al repo; la compuerta de modelos no se ha saltado;
  commits aislados por rutas y push verificados.
- **A5 — Autoevaluación honesta (9,2).** Se declaran los límites: NB3 no se probó desde el
  formulario (contraseña del `model-gate`), una prueba de API se cortó al 62 % al cerrar el
  navegador, NB2 Lite no emite alfa, `Nano Banana Pro` ya no existe en Flow (la app lo ofrece) y los
  cortes de subida de referencia que se vieron durante la verificación.
- **A6 — Mejora residual (9,4).** Antes de entregar se resolvieron las dos causas del recorte, se
  blindó la selección de modelo, se rotó el token y se corrigieron los defectos D1–D4 del
  verificador. Quedan declaradas tres mejoras menores: retirar NANO BANANA PRO del selector (requiere
  permiso, catálogo canónico), fondo blanco opcional en la tarjeta para PNG transparentes y probar
  NB3 en el formulario con la contraseña.
- **A7 — Calidad para el usuario (9,5).** El resultado es un recorte real con transparencia, igual
  que en la app de Flow; el estilo elegido a mano y las eras siguen aplicándose; la tarjeta ya no
  rotula un estilo que no se aplicó.
- **A8 — Robustez (9,4).** El PNG solo se usa si hay transparencia real (no engorda el resto); tope
  de 1.400 px; la cola admite 8 MB y el fichero real son 1,2–1,9 MB; el camino sin alfa sigue en
  JPEG; el modelo se verifica contra el chip con 3 reintentos y se falla en vez de usar otro; el
  formato se aplica tras esperar al cierre del menú de modelos (secuencia 7/7).
- **A9 — Evidencias y trazabilidad (9,4).** `tools/evidencias/2026-12-11-fondo-flow/` con informe,
  capturas, recortes reales, sondas y scripts; memoria y skill actualizadas; referencias versionadas
  `flow_provider-configure.20261211b/c.py`.
- **A10 — Claridad (9,2).** Cambio de una línea en la app con el porqué escrito; `compress()` con
  rama de alfa comentada y el resto intacto; token documentado sin exponerlo.

## Gate D1–D7

1. Total truncado 93,9 ≥ 90,0 ✔
2. Ninguna nota < 7,0 ✔
3. A1–A6 ≥ 9,0 (9,4 / 9,5 / 9,4 / 9,4 / 9,2 / 9,4) ✔
4. Sin defectos Bloqueantes/Mayores/Medios abiertos ✔
5. Tres mejoras menores declaradas, todas con motivo ✔
6. Afirmaciones críticas con evidencia reproducible ✔
7. Autoevaluación + scorecard ligados a versión (`c5f22dd3`, `f799a091` y hashes del worker) ✔

## Ronda 1 (histórica)

La primera autoevaluación (antes del REWORK del verificador) puntuaba **93,5** con A4 9,3 y A5 9,1 y
describía el historial con 109 elementos y `?v=20261211a`. Esas cifras eran correctas **en ese
momento**; este documento las sustituye tras corregir D1–D4. El scorecard de la ronda 1 está en
`verificador/INFORME.md` (REWORK 78,0).

## DECISIÓN: ENTREGO

## Declaración

No hay evidencia inventada. Lo no probado (NB3 desde el formulario) se declara como límite, no como
hecho.
