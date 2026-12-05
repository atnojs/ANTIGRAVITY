# Catálogo canónico de 10 modelos — progreso (2026-12-05)

## Hecho y verificado

- **Skills:** política de 7 API + 3 Flow gratis, selector `Modelo IA Calidad / Precio`, tabla y
  HTML canónicos, mapa PHP y 22 punteros regenerados. Commit `e986ac1f`.
- **Contrato compartido:** `apps/dibujo_lineas_copia/canonical-image-model.php` con los 7 API y
  aliases de historial. Commit `82d04420`.
- **17 apps en producción** con 7 botones API (o 10 con Flow), 6 candados, Flow libre donde
  aplica, sin desbordes a 1280 y 393:
  - `a5df4591`: color, creador_memes, generador_ia, generador_ia_flux, infografia-referencia,
    json, outfit, prompts_predeterminados, vestir_modelo, copiar_estilo.
  - `ee70fed1`: angulos_de_camara.
  - `f296da85` + `33dd7a55`: dibujo_lineas, escenario_modelo, estilizador_prompt,
    galletas_infografias.
  - `eef904cd`: dibujo_lineas_copia (10, Flow por defecto).
  - `fa7129b7`: imagenes_ia/combinar_imagenes (10).
- **Generación real:** IMAGE 2 LOW en angulos (5 resultados, 896×1184); `mai-flash` en angulos,
  dibujo_lineas, escenario_modelo, estilizador_prompt, galletas_infografias, dibujo_lineas_copia
  y combinar_imagenes (200, PNG, 10-15 s).
- **Deploy:** se desactivó el hook Git antiguo de Hostinger (`601672893`), que revertía los
  archivos después del webhook; solo queda `721059812`. Documentado en `errores.md`.

## Intento revertido (no entregado)

Se migraron seis apps con wrapper propio (`clonador`, `fotos_antonio`, `generar_ai_studio`,
`generar_imagene_personalizadas`, `protocolo_gemini_web`, `imagenes_ia/estilo_json`) y sus proxies
para MAI/FLUX. El selector servía 7 modelos, pero el fallback canónico devuelve `dataUrl` y esos
frontends esperan la forma Gemini (`candidates`); la generación nueva no se habría mostrado.
Se revirtió completo en `b464e1a7` para no dejar apps rotas. **No cuentan como entregadas.**

## Pendiente

Migrar una a una, adaptando la respuesta a cada frontend: `clonador`, `fotos_antonio`,
`generar_ai_studio`, `generar_imagene_personalizadas`, `protocolo_gemini_web`,
`imagenes_ia/estilo_json`, `estudio_imagenes`, `crear_historias`, `flow_studio_hoola`,
`unified-image-studio`, `unified-image-studio-hoola`, `banco_de_imagenes`,
`decorar_habitacion`, `editar_imagen`, `editar_generar_1` y webs de imágenes.
