# Autoevaluación `autocalidad-90` — Flow Studio · copia v2 «Aurora líquida»

> **Actualización 2026-12-13 (k):** la copia lleva ahora la piel editorial del design system y las capturas (`7f7c5689`). Este informe sigue siendo la autoevaluación del rediseño Aurora (`5a21d97a`); el gate continúa **BLOCKED** por la generación real no ejecutada. No se declara PASS.

- **Tarea:** crear una **copia** de `apps/flow_studio_hoola` con un rediseño creativo (dirección A, Aurora líquida), sin tocar la original.
- **Autor:** lead (DSH). **Verificador independiente:** pendiente de una ronda sobre este diseño; el scorecard de `verificador-flow` (85,1) corresponde al diseño anterior.
- **Versión evaluada:** commit `5a21d97a` (rama `main`).
- **Original:** `apps/flow_studio_hoola` intacta (`git diff --stat 20258a2c HEAD -- apps/flow_studio_hoola` vacío).
- **Copia:** `apps/flow_studio_hoola_v2` · https://atnojs.es/apps/flow_studio_hoola_v2/
- **Fecha:** 2026-12-13.

## 1. Rúbrica A1–A10

| ID | Criterio | Peso | Nota | Evidencia |
|---|---|---:|---:|---|
| A1 | Cobertura del encargo | 18 | 9,5 | Copia rediseñada con shader, cristal y tipografía nueva; original intacta; sin hero; columnas iguales; botón grande; 8 semillas. |
| A2 | Corrección funcional | 15 | 8,0 | Producción 200; modos, historial, modelos y tarjetas probados con clics reales; **generación no ejecutada** (401). |
| A3 | Verificación real y evidencia | 13 | 8,0 | 1440/390 sin scroll horizontal, sin scroll de página a 1440, 8 tarjetas, consola limpia, Lighthouse 100/100/100/100, assets servidos. |
| A4 | Reglas del proyecto | 10 | 9,5 | `main`, commit por rutas, original restaurada e intacta, sin secretos, sin dependencias externas (shader propio). |
| A5 | Autoevaluación honesta | 12 | 9,0 | Este documento, con la limitación declarada. |
| A6 | Mejora residual agotada | 10 | 8,5 | Cerrados hero, altura de columnas y botón; queda el copy de la compuerta compartida (fuera de alcance). |
| A7 | Calidad para el usuario | 8 | 9,0 | Interfaz de una pantalla, jerarquía clara, fondo vivo y tarjetas legibles; móvil correcto. |
| A8 | Robustez y seguridad | 6 | 9,0 | Shader pausado con `hidden` y `reduce`; `prefers-reduced-motion`; sesión exigida antes de generar; `.htaccess` copiados. |
| A9 | Evidencias y trazabilidad | 5 | 8,5 | `version.txt`, commit, capturas 1440/390, bitácora y este informe. Falta generación real. |
| A10 | Claridad y limpieza | 3 | 9,0 | Catálogo centralizado, CSS/JS separados y versionados, restos del intento anterior borrados. |

**Total truncado:** (9,5×18 + 8,0×15 + 8,0×13 + 9,5×10 + 9,0×12 + 8,5×10 + 9,0×8 + 9,0×6 + 8,5×5 + 9,0×3) / 10 = **87,8**.

## 2. Condiciones D1–D7

| Condición | Resultado |
|---|---|
| D1 · Total ≥ 90,0 | NO (87,8) |
| D2 · Ninguna nota < 7,0 | SÍ |
| D3 · Críticos A1–A6 ≥ 9,0 | NO (A2 8,0 · A3 8,0 · A6 8,5) |
| D4 · Cero defectos B/M/Med | NO (bloqueante: generación sin verificar) |
| D5 · Máx. 3 mejoras menores | SÍ |
| D6 · Evidencia de afirmaciones críticas | NO (generación sin ejecutar) |
| D7 · Autoevaluación + scorecard ligados a versión | NO (scorecard nuevo pendiente) |

## 3. Decisión

**NO ENTREGO / BLOCKED.** La copia, el rediseño, el fondo animado, la disposición de una pantalla, el botón grande y la galería están verificados en producción; **no se ha ejecutado ninguna generación real** (la contraseña de `.private/password-acceso.txt` devuelve 401 y el usuario decidió omitirla). `autocalidad-90` §8-bis y D6 prohíben PASS sin ese flujo. Además, el scorecard independiente existente es del diseño anterior, así que este cambio necesita una ronda nueva de verificación.

## 4. Qué falta para PASS

1. Credencial válida de `PW_ACCESS` y una generación real (Flow Lite) con recarga, historial y captura.
2. Verificación independiente del commit `5a21d97a`.

## 5. Riesgos y decisiones

- La copia comparte la cola de Flow con la original; el historial es propio y se sembró con 8 imágenes.
- El shader es WebGL propio (sin Three.js) y respeta `prefers-reduced-motion` y `document.hidden`.
- La compuerta compartida sigue mostrando ids crudos; corregirla afecta a otras apps.
