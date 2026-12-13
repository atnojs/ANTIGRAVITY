# Autoevaluación `autocalidad-90` — Flow Studio · Hoola

- **Tarea:** editar `apps/flow_studio_hoola` con la dirección A «Estudio cinematográfico» y corregir el catálogo canónico de modelos.
- **Autor:** lead (DSH), con verificación independiente de `verificador-flow`.
- **Versión evaluada:** commit de la ronda 2 (`apps/flow_studio_hoola/app.20261213b.js`, `app.hoola.20261213a.css`, `index.html`, `version.txt`).
- **Producción:** https://atnojs.es/apps/flow_studio_hoola/
- **Fecha:** 2026-12-13.

## 1. Rúbrica A1–A10

| ID | Criterio | Peso | Nota | Evidencia |
|---|---|---:|---:|---|
| A1 | Cobertura del encargo | 18 | 9,0 | 11 chips y 11 fichas canónicas; rediseño A aplicado; commit aislado con 4 rutas. Desviación declarada: selector apilado (panel de 396 px) y Flow primero. |
| A2 | Corrección funcional | 15 | 8,0 | `node --check` OK; producción 200; catálogo y compuerta probados con clics reales. **Generación no ejecutada** (sin sesión válida). |
| A3 | Verificación real y evidencia | 13 | 7,0 | Consola limpia, 3 anchos sin scroll horizontal, masonry 3/2/1, Lighthouse 100/100/100/100, hashes servidos = locales. Falta el flujo de generación. |
| A4 | Reglas del proyecto | 10 | 9,5 | `main`, commit por rutas, `origin/main..HEAD` vacío, sin secretos, hoola/Electrolize, sin dependencias nuevas. |
| A5 | Autoevaluación honesta | 12 | 9,0 | Este documento, con la limitación declarada y sin inflar A2/A3. |
| A6 | Mejora residual agotada | 10 | 8,5 | Cerrados: copy de notas, etiquetas de historial, comentarios, clave duplicada. Fuera de alcance: copy de la compuerta compartida (afecta a otras apps). |
| A7 | Calidad para el usuario | 8 | 9,0 | Jerarquía, resumen vivo, masonry sin huecos, candado sin tapar texto, foco visible, móvil/tablet correctos. |
| A8 | Robustez y seguridad | 6 | 9,0 | `ensureCatalogModel` bloquea ids sin ficha; sesión exigida antes de generar; sin claves en frontend. |
| A9 | Evidencias y trazabilidad | 5 | 8,0 | `version.txt`, commit, capturas antes y después, este informe. Falta evidencia de generación. |
| A10 | Claridad y limpieza | 3 | 9,0 | Catálogo centralizado y comentado; assets versionados por fecha. |

**Total truncado:** (9,0×18 + 8,0×15 + 7,0×13 + 9,5×10 + 9,0×12 + 8,5×10 + 9,0×8 + 9,0×6 + 8,0×5 + 9,0×3) / 10 = **85,4**.

## 2. Condiciones D1–D7

| Condición | Resultado |
|---|---|
| D1 · Total ≥ 90,0 | NO (85,4) |
| D2 · Ninguna nota < 7,0 | SÍ |
| D3 · Críticos A1–A6 ≥ 9,0 | NO (A2 8,0 · A3 7,0 · A6 8,5) |
| D4 · Cero defectos B/M/Med | NO (queda el bloqueante de generación) |
| D5 · Máx. 3 mejoras menores | SÍ (copy de la compuerta compartida, fuera del alcance) |
| D6 · Evidencia de afirmaciones críticas | NO (generación sin ejecutar) |
| D7 · Autoevaluación + scorecard ligados a versión | SÍ |

## 3. Decisión

**NO ENTREGO / BLOCKED.** La interfaz, el catálogo, el despliegue y la accesibilidad están verificados, pero **no se ha podido ejecutar ninguna generación real** en producción: la contraseña de `.private/password-acceso.txt` devuelve `401` y el usuario decidió omitir la prueba. La skill `autocalidad-90` (§8-bis, D6) prohíbe declarar PASS sin ese flujo.

## 4. Qué falta para PASS

1. Credencial válida de `PW_ACCESS` y **una generación real** (Flow Lite) con recarga, historial y captura del resultado.
2. Repetir la verificación independiente sobre el commit final.

## 5. Riesgos residuales

- El selector conserva el orden Flow → OpenAI → Microsoft → FLUX y formato apilado (panel estrecho); no sigue la fila doble canónica de `SKILL_MAESTRA` §593-669. Se documenta como adaptación al ancho de 396 px y decisión de producto existente.
- La compuerta compartida muestra el id crudo del modelo y menciona «IMAGE 2 MEDIUM»; corregirlo toca `apps/_shared` y afecta a otras apps.
