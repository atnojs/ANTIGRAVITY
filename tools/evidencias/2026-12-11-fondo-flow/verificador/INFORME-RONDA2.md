# Verificación independiente — ronda 2 · gate `autocalidad-90`

- **Proyecto:** ANTIGRAVITY · caso «elimina el fondo» con NANO BANANA 3 en `apps/editar_generar`.
- **Verificador:** `verificador-fondo-flow-2` (subagente independiente; **no** es el autor y no comparte su scope de escritura).
- **Fecha:** 2026-12-11, 21:28 (Atlantic/Canary).
- **Versión evaluada:** commit **`f799a0911b2c6c7e895ae6ac74def7ff5faada1a`** = `origin/main` (`origin/main..HEAD` vacío; `git status --porcelain -- apps/editar_generar apps/flow_studio apps/flow_studio_hoola` **vacío**).
- **Veredicto: PASS**
- **Total truncado: 93,4 / 100** (autoevaluación del autor: 93,9 → diferencia 0,5, sin defecto de calibración).
- **Defectos:** 1 **Menor** de documentación (D5); **cero Bloqueantes, Mayores o Medios**.

---

## 1. Versión y hashes comprobados

| Elemento | Valor verificado |
|---|---|
| Repo / HEAD | `f799a0911b2c6c7e895ae6ac74def7ff5faada1a`; `origin/main` = HEAD; sin commits pendientes |
| JS de la app (repo, normalizado a LF) | SHA-256 **`70E632FFA3E130C2061B953E0CC72CB4A623BD47B542B0AAB96544E4EA6E9A41`** |
| JS servido en producción | mismo SHA-256 anterior (byte a byte tras normalizar CRLF→LF) |
| `index.html` servido | pide `app.20261205b.js?v=20261211b` (con `?cb=<guid>` nuevo) |
| Worker (fuera del repo) | `E:\herramientas\google-flow\flow_studio_worker.py` SHA-256 **`0B7F34F6EADEB304EA6258FA8A1B8C433F6F6188F12DD6D4BA4DFD5348EC410C`** |
| `configure.py` (fuera del repo) | SHA-256 **`ACE10C07B5D5490CBC13C478EF52E47B26C5A5B7286069D09376116EE1FD09A6`** |
| Copia versionada `tools/flow/flow_provider-configure.20261211c.py` | idéntica byte a byte al `configure.py` real (mismo SHA-256) |
| Token de la cola | `QUEUE_TOKEN_SHA256 = c7d3ba86d78dd0d64df59fcec4a05605a7483ecfa05e8f0b2dec8f450d835b68` en **los dos** `flow_queue.php`; el token en claro **no** está en el repo |
| Token viejo (de `692594f4^`) | SHA-256 `8307150A6F07D5F290089FC30F61C54F2EC78252CA2EE882C45A2D265D9FDDFE` (prefijo `fs7`) → **rechazado** |
| Token nuevo (`.private/queue_token.txt`) | su SHA-256 = la constante del PHP → **aceptado** |
| Historial `editar_generar` | **111** entradas |

> El token no se escribe en este informe ni en ningún fichero de evidencia: solo su SHA-256.

---

## 2. Qué reproduje y qué solo leí

| Afirmación crítica | Cómo la comprobé | Resultado |
|---|---|---|
| D1: sin token en el repo | `git grep -n "fs7-"`; `git grep -l -F <token nuevo>`; `git grep -n "TOKEN = '"` | **vacío** en los tres casos (exit 1 / 0 coincidencias) |
| D1: PHP con SHA-256 | lectura de `apps/flow_studio/flow_queue.php` y `flow_studio_hoola/flow_queue.php` | `QUEUE_TOKEN_SHA256` + `token_ok()` con `hash_equals(hash('sha256',$token))`; sin literal en claro |
| D1: token viejo rechazado | `curl.exe` POST `claim` con JSON exacto en fichero y `--data-binary "@fichero"` | **HTTP 403** `Token no válido` |
| D1: token nuevo aceptado | mismo procedimiento con el token de `.private/queue_token.txt` (también replicado con `urllib` de Python) | **HTTP 200** `{"ok":true,"job":null}` |
| D1: worker sin token en claro | lectura de `_queue_token()` (líneas 42-72) y búsqueda del literal | solo `FLOW_QUEUE_TOKEN` o `.private/queue_token.txt`; el literal no aparece |
| D1: cola viva | `action=ping` y `action=status` (POST con JSON en fichero) | `worker:true`, `pending:0` al cierre |
| D2: sonda sellada con hashes finales | `Get-FileHash` de los ficheros reales vs el sello del `.txt` | coinciden exactamente; `probe_modelo-salida-final.txt` lista **3** modelos y el error de PRO cita los **3** válidos, sin PRO |
| D2: sonda reproducible | **re-ejecuté** `probe_modelo.py` contra el código final | misma salida: 3 modelos (`2 Lite`, `2.1`, `3`) y `ValueError` de PRO con `['Nano Banana 3','Nano Banana 2 Lite','Nano Banana 2']` |
| D4: despliegue | `index.html?cb=<guid>` y descarga del JS con `?cb` nuevo | `?v=20261211b`; el JS servido contiene `name: 'Original', promptSuffix: ''` en el bloque que guarda el estilo, `mode === 'remix' && styleIsDefault` (×2) y **0** `remixRef && styleIsDefault` |
| Regresión formato/modelo | paré `FlowStudioWorker` y `UisFlowAgent`, maté los `pythonw` de flow y los `chrome` con `flowbot`, y ejecuté `probe_ratio_secuencia.py` (7 combinaciones) | **7/7 OK**, `RESULTADO: TODO OK`; después re-habilité las tareas y arranqué el worker |
| Recorte y transparencia | PIL sobre los ficheros de la carpeta | `nb3-transparente.png` **52,5 %** de alfa 0; `nb3-fondo.png` **49,2 %**; `w1hhf.jpg` JPEG RGB 1050×1400 con esquinas **(255,255,255)** |
| End-to-end real (sin gastar generación propia) | vigilé la cola tras el rearranque; trabajo **`3be7f8f4c4bb851e`** (NB3, prompt de recorte, ya encolado) | `done`: crudo PNG RGBA 2336×1752; servido por la cola **HTTP 200 `image/png`, 1400×1050, 39,6 % de alfa 0** |
| D1 sobre el worker real | el worker rearrancado (token del fichero, sin variables de entorno) reclamó y completó ese trabajo | confirma la rotación extremo a extremo |
| Estado del usuario | `history.php?action=list&app=editar_generar` | `count=111`; `w1hhf` 20:38:04, `7n029t` 20:50:51 e `i4g78r` 20:09:53 presentes |
| Limpieza del historial | HEAD/GET de `history_store/<id>.<ext>` | `pngtest1`, `wpmd2`, `lhqu8d`, `76bfpe`: ausentes y **404** en jpg/png/jpeg/webp; `w1hhf.jpg`, `i4g78r.jpg`, `7n029t.png`: **200** |
| `/tools/` protegido | GET a `/tools/`, a un fichero nuevo (`tools/flow/...20261211c.py`) y a mi propia evidencia en `tools/evidencias/...` | **403** en los tres |
| Alcance: catálogo y compuerta | diff `c7227437^..HEAD` de `apps/editar_generar` y `apps/_shared` | solo `app.20261205b.js` (condición + etiqueta) e `index.html` (versión); `NANO BANANA PRO` sigue en el selector; la compuerta (`model-gate.pw.20261128.js`, último commit `b1ecb342` del 2026-11-28) no se tocó |
| Límite declarado «NB3 tras contraseña» | abrí el formulario real con Playwright, elegí NB3, puse 3:4 y una imagen, y pulsé GENERAR EDICIÓN **sin introducir contraseña** | aparece el modal **«MODELO PROTEGIDO: Para usar NANO BANANA 3 necesitas la contraseña…»** y el POST no sale; el límite es **real** y no se saltó |

**Lo que solo leí / no generé yo:** la captura del POST de ronda 1, el `worker.log` de los trabajos anteriores a mi ventana y el contenido de `compress()` más allá de su lectura y de las mediciones. **No gasté ninguna generación propia** (0 de las 2 FLOW gratuitas permitidas): el trabajo end-to-end `3be7f8f4c4bb851e` ya estaba encolado y lo procesó el worker que yo mismo rearranqué. **No probé una generación NB3 desde el formulario** porque la compuerta la bloquea y la regla prohíbe saltarla; el formulario se verificó hasta el POST (que la compuerta intercepta) y la cadena equivalente se verificó por la cola, que es el camino legítimo.

---

## 3. Tabla A1–A10

`total = (A1×18 + A2×15 + A3×13 + A4×10 + A5×12 + A6×10 + A7×8 + A8×6 + A9×5 + A10×3) / 10`, truncado a un decimal.

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | A8 | A9 | A10 | **Total** |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 9,4 | 9,4 | 9,5 | 9,5 | 9,1 | 9,2 | 9,4 | 9,4 | 9,1 | 9,2 | **93,4** |

- **A1 — Cobertura del encargo (9,4).** El caso del usuario queda cubierto: al editar no se impone el estilo por defecto y el resultado conserva el alfa. El diff es mínimo y sin scope drift: `c7227437` toca solo `app.20261205b.js` e `index.html`; `c5f22dd3` añade la etiqueta «Original» y la rotación del token. El catálogo de modelos y la compuerta no se tocan (los exige el usuario).
- **A2 — Corrección funcional en el entorno real (9,4).** Regresión 7/7 con el código final; trabajo real NB3 completado y servido como PNG RGBA 1400×1050 con 39,6 % de alfa; JS de producción idéntico al del repo; la cola autentica con el token del fichero. Único punto no ejercitado: generación NB3 desde el formulario (bloqueada por contraseña, límite real y declarado).
- **A3 — Verificación real y evidencia (9,5).** Reproduje el 100 % de las afirmaciones críticas salvo las que exigen saltar la compuerta o gastar API de pago. Re-ejecuté la sonda del modelo y comparé hashes; medí las imágenes; comprobé el despliegue con `?cb`; verifiqué la cola en vivo.
- **A4 — Reglas del proyecto y seguridad (9,5).** Sin secretos versionados (grep vacío, token solo en `.private/` fuera del repo); token viejo 403 / nuevo 200; `hash_equals` y SHA-256; compuerta y catálogo intactos; commit y push correctos (`HEAD = origin/main`).
- **A5 — Autoevaluación honesta y calibrada (9,1).** Declara límites reales (comprobé el de NB3), no inventa y su total (93,9) queda a 0,5 del mío. Baja por inconsistencias clericales del propio scorecard (D5).
- **A6 — Mejora residual agotada (9,2).** Dos causas corregidas, modelo blindado con verificación en el chip, regresión encontrada y corregida, sonda de estabilidad añadida. Las mejoras declaradas (retirar PRO del selector, fondo blanco opcional, probar NB3 con contraseña) requieren permiso o la contraseña: no son asequibles sin saltarse reglas.
- **A7 — Calidad para el usuario final (9,4).** El recorte es real y transparente; la tarjeta ya no rotula un estilo que no se aplicó; el estilo manual y las eras se siguen aplicando.
- **A8 — Robustez y seguridad (9,4).** PNG solo con alfa real, tope de 1400 px, JPEG para el resto, fallo explícito si el modelo no se aplica, worker que no arranca sin token, 403 en `claim/complete/fail`, compuerta respetada.
- **A9 — Evidencias y trazabilidad (9,1).** Evidencias completas y ligadas a hashes; penalizan las cifras obsoletas que quedan en el mismo `RESULTADO.md` (D5).
- **A10 — Claridad y limpieza (9,2).** Cambios de una línea con el caso real comentado y `compress()` con rama de alfa; la documentación acumulada mezcla cifras de ronda 1 y ronda 2.

---

## 4. Gate D1–D7

| Condición | Resultado |
|---|---|
| D1. Total truncado ≥ 90,0 | **Sí** — 93,4 |
| D2. Ninguna nota < 7,0 | **Sí** — mínimo 9,1 |
| D3. A1–A6 ≥ 9,0 | **Sí** — 9,4 / 9,4 / 9,5 / 9,5 / 9,1 / 9,2 |
| D4. Cero Bloqueantes/Mayores/Medios | **Sí** — solo 1 Menor (D5) |
| D5. ≤ 3 mejoras menores, ninguna asequible pendiente | **Sí** — las 3 declaradas exigen permiso o la contraseña; el defecto Menor es de documentación |
| D6. Evidencia reproducible de las afirmaciones críticas | **Sí** — ver §2 |
| D7. Autoevaluación y scorecard ligados a versión | **Sí** — commit y hashes arriba; scorecard de esta ronda en este informe |

---

## 5. Defectos

### D5 — **Menor** — Inconsistencias de documentación en la autoevaluación y en el informe acumulado

- **Ubicación:** `AUTOEVALUACION.md` y `RESULTADO.md` (raíz de la carpeta de evidencias).
- **Hechos:**
  1. `AUTOEVALUACION.md:24` da **93,9** en la tabla y `:60` escribe «Total truncado **93,5**».
  2. `AUTOEVALUACION.md:39` y `:44` puntúan A4 y A6 como «(9,3)», pero la tabla (`:24`) les da **9,4**.
  3. `AUTOEVALUACION.md:64` dice «**Dos** mejoras menores declaradas», mientras que A6 (`:45-47`) enumera **tres**.
  4. `AUTOEVALUACION.md:8-9` cita «c7227437 y el de D4» sin el hash de D4; `RESULTADO.md:93-95` conserva la tabla de ronda 1 con **109** y `?v=20261211a`, y `:155` dice que el worker «contiene el token», afirmaciones superadas por la propia sección «Ronda 2» (111, `20261211b`, token fuera del worker) pero no marcadas como históricas.
- **Impacto:** ninguno sobre el estado verificado (la evidencia y la sección de ronda 2 son correctas y las he reproducido); afecta a A5/A9/A10. **No es Bloqueante/Mayor/Medio** y no invalida el PASS según el criterio del encargo. Corrección recomendada (2 min) la próxima vez que se toque el fichero.

### Observaciones que **no** son defectos del autor

- **O1 — La compuerta bloquea NB3 al generar (preexistente, fuera de alcance).** `model-gate.pw.20261128.js` libera los `flow-*` del selector, pero el POST lleva el nombre humano `Nano Banana 3`, que no está en `FREE_MODELS` (sí están `nano banana 2`, `nano banana pro` y `nano banana 2 lite`); por eso salta «MODELO PROTEGIDO». Es anterior (commit `b1ecb342`, 2026-11-28) y el usuario ordenó no tocar la compuerta; el autor la respetó y verificó por la cola. Queda documentado para quien decida arreglarlo.
- **O2 — Fallo transitorio de Flow.** El trabajo `466083f899423a49` falló con «Flow no terminó de procesar el archivo en 180 s (2 intentos)»: es del lado de Flow en la adjunción de la referencia, no del código; el worker lo marcó `error` y siguió. El siguiente trabajo NB3 con referencia terminó bien.
- **O3 — Red/TLS local inestable.** Durante la verificación, algunas peticiones `GET` a `history.php`/`ping` devolvieron **403 intermitentes** (y un `curl` dio `schannel SEC_E_INTERNAL_ERROR`); reintentadas, devuelven **200** y el historial sigue dando `count=111`. El worker no registra ningún «cola no disponible» desde el rearranque y sigue actualizando `lastSeen`. Es del equipo/red, no del producto.

---

## 6. Estado final del entorno (restaurado)

- `FlowStudioWorker`: **habilitada**; worker vivo (pid 22164 al cierre; el relevo automático cambia el pid cada 6 min, la tarea sigue habilitada).
- `UisFlowAgent`: **habilitada y corriendo** (pid 30604 al cierre).
- Cola: `action=status` → `{"ok":true,"jobs":[],"worker":true,"pending":0}`; `action=ping` → `{"ok":true,"worker":true,…}`.
- `git status --porcelain -- apps/editar_generar apps/flow_studio apps/flow_studio_hoola` → **vacío**.
- No he hecho commit ni push; no he tocado `.htaccess`, código, memoria ni las evidencias del autor. Solo he creado ficheros en `verificador/`.

---

## 7. Evidencias de esta ronda (en `verificador/`)

| Fichero | Contenido |
|---|---|
| `ronda2-d1-token.txt` | claim viejo **403** / nuevo **200** y hashes (sin token) |
| `ronda2-probe-ratio.txt` | `probe_ratio_secuencia.py`: **7/7 OK** |
| `ronda2-probe-modelo-repro.txt` | re-ejecución de `probe_modelo.py`: 3 modelos y error PRO con los 3 válidos |
| `ronda2-parada-tareas.txt` | parada de tareas/procesos para la sonda |
| `ronda2-rearranque-tareas.txt` | re-habilitación, arranque del worker y `worker:true` |
| `ronda2-estado-final.txt` | estado final de tareas, cola y git |
| `ronda2-mediciones.txt` | mediciones PIL y trabajo end-to-end |
| `ronda2-form-nb3.txt` + `ronda2-form-nb3.png` + `ronda2_form_nb3.py` | formulario con NB3 sin saltar la compuerta: modal «MODELO PROTEGIDO» |
| `ronda2-prod-app.20261205b.js` | JS servido (SHA-256 `70E632…`) |
| `ronda2-prod-model-gate.js` | compuerta servida (idéntica al repo) |
| `ronda2-history-list.json` | listado del historial (111) |

## 8. Declaración

No hay evidencia inventada: todo lo anterior se reproduce desde los ficheros y comandos citados. No he modificado el entregable ni sus evidencias, no he publicado en git y no he saltado ninguna contraseña. El token no aparece en este informe ni en las evidencias. Lo no verificado se declara en §2.
