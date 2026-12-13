# Autoevaluación `autocalidad-90` — Flow Studio · copia v2

- **Tarea:** crear una **copia** de `apps/flow_studio_hoola` con el rediseño «Estudio cinematográfico» (dirección A) y el catálogo canónico. La app original **no se toca**.
- **Autor:** lead (DSH). **Verificador independiente:** `verificador-flow`.
- **Versión evaluada:** commit `279e5e83` (rama `main`, == `origin/main`).
- **Original:** `apps/flow_studio_hoola` restaurada; `git diff --stat 20258a2c HEAD -- apps/flow_studio_hoola` vacío. Produce sus assets de siempre.
- **Copia:** `apps/flow_studio_hoola_v2` · https://atnojs.es/apps/flow_studio_hoola_v2/
- **Skill actualizada:** `skills/SKILL_CREATIVE_WEB_APP_ARCHITECT.md` (Regla de Oro 0: se copia, no se edita la referencia), commit `b7f60a50`.
- **Fecha:** 2026-12-13.

## 1. Rúbrica A1–A10

| ID | Criterio | Peso | Nota | Evidencia |
|---|---|---:|---:|---|
| A1 | Cobertura del encargo | 18 | 9,5 | Copia completa con 11 modelos canónicos y rediseño A; original intacta (diff vacío). Skill actualizada con la regla de copia. |
| A2 | Corrección funcional | 15 | 8,0 | `node --check` OK; producción 200; catálogo, controles y compuerta probados con clics reales; backend de la copia responde (`flow_queue.php` ping, `api.php` state). **Generación no ejecutada** (sin sesión válida). |
| A3 | Verificación real y evidencia | 13 | 7,5 | Consola limpia, 3 anchos sin scroll horizontal, masonry 3/2/1, Lighthouse 100/100/100/100, assets servidos = locales. Falta el flujo de generación. |
| A4 | Reglas del proyecto | 10 | 9,5 | `main`, commits por rutas, `origin/main..HEAD` vacío, original restaurada, sin secretos, hoola/Electrolize, sin dependencias nuevas. |
| A5 | Autoevaluación honesta | 12 | 9,0 | Este documento, con la limitación declarada y sin inflar A2/A3. |
| A6 | Mejora residual agotada | 10 | 8,5 | Cerrados: copy de notas, etiquetas de historial, comentarios, clave duplicada. Fuera de alcance: copy de la compuerta compartida (afecta a otras apps). |
| A7 | Calidad para el usuario | 8 | 9,0 | Jerarquía, resumen vivo, masonry sin huecos, candado sin tapar texto, foco visible, móvil/tablet correctos. |
| A8 | Robustez y seguridad | 6 | 9,0 | `ensureCatalogModel` bloquea ids sin ficha; sesión exigida antes de generar; `.htaccess` de storage/history_store copiados; sin claves en frontend. |
| A9 | Evidencias y trazabilidad | 5 | 8,0 | `version.txt`, commits, capturas antes/después, este informe. Falta evidencia de generación. |
| A10 | Claridad y limpieza | 3 | 9,0 | Catálogo centralizado; assets versionados por fecha; copia separada de la original. |

**Total truncado:** (9,5×18 + 8,0×15 + 7,5×13 + 9,5×10 + 9,0×12 + 8,5×10 + 9,0×8 + 9,0×6 + 8,0×5 + 9,0×3) / 10 = **86,9**.

## 2. Condiciones D1–D7

| Condición | Resultado |
|---|---|
| D1 · Total ≥ 90,0 | NO (86,9) |
| D2 · Ninguna nota < 7,0 | SÍ |
| D3 · Críticos A1–A6 ≥ 9,0 | NO (A2 8,0 · A3 7,5 · A6 8,5) |
| D4 · Cero defectos B/M/Med | NO (bloqueante: generación sin verificar) |
| D5 · Máx. 3 mejoras menores | SÍ |
| D6 · Evidencia de afirmaciones críticas | NO (generación sin ejecutar) |
| D7 · Autoevaluación + scorecard ligados a versión | SÍ (scorecard independiente de `verificador-flow`, ronda 2: 85,1) |

## 3. Decisión

**NO ENTREGO / BLOCKED.** Interfaz, catálogo, copia, original restaurada y accesibilidad verificados; **no se ha podido ejecutar ninguna generación real** (la contraseña de `.private/password-acceso.txt` devuelve 401 y el usuario decidió omitir la prueba). `autocalidad-90` §8-bis y D6 prohíben declarar PASS sin ese flujo.

## 3-bis. Scorecard independiente (ronda 2)

`verificador-flow` reprodujo el estado final sobre `279e5e83`: **85,1** y veredicto **BLOCKED**. Defectos abiertos:

- **D1 · Bloqueante:** generación real no ejecutada (login 401; el usuario decidió omitirla).
- **D2 · Medio:** selector apilado y Flow primero; pendiente de aprobación expresa del usuario o de pasar al patrón canónico de dos filas.
- **D3–D7 · Menores:** total de este documento (corregido a 86,9), D7 (ya se cumple con este scorecard), comentario `20261213a` frente a JS `20261213b`, campo `note` muerto y copy de la compuerta compartida (fuera del alcance de la copia).

El código queda **congelado en `279e5e83`**; este documento y la bitácora se corrigen sin tocar la app para no invalidar el scorecard.

## 4. Qué falta para PASS

1. Credencial válida de `PW_ACCESS` y **una generación real** (Flow Lite) en la copia, con recarga, historial y captura.
2. Aprobar expresamente la adaptación del selector (D2) o pasarlo al patrón de dos filas.
3. Repetir la verificación independiente sobre el commit final.

## 5. Riesgos y decisiones

- La copia comparte la **cola de Flow** con la original (`flow_queue.php` apunta a `apps/flow_studio/flow_store`), para que el worker del PC procese sus trabajos. El **historial es propio** (`history_store/`), así que la copia arranca con el lienzo vacío.
- Selector apilado (panel de 396 px) y orden Flow → OpenAI → Microsoft → FLUX: adaptación al ancho; no cabe la fila doble canónica sin scroll horizontal.
- Compuerta compartida: muestra el id crudo del modelo; corregirla toca `apps/_shared` y afecta a otras apps.
