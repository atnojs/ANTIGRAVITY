/* =========================================================
   Creador de Memes IA — app.js v4
   Sliders color/tamaño/interlineado, 20%-60%-20%, subir imagen
   ========================================================= */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  // ===== OVERLAY =====
  function showOverlay(statusMsg) {
    var t = $("loading-text"), s = $("secondary-status"), o = $("loading-overlay");
    if (t) t.textContent = "IA generando lo solicitado...";
    if (s) s.textContent = statusMsg || "Procesando solicitud...";
    if (o) { o.classList.remove("hidden"); o.style.display = "flex"; }
    document.body.style.overflow = "hidden";
  }
  function hideOverlay() {
    var o = $("loading-overlay");
    if (o) { o.classList.add("hidden"); o.style.display = "none"; }
    document.body.style.overflow = "";
  }

  // ===== TOAST =====
  function showToast(msg, success) {
    var t = $("toast"), m = $("toast-message");
    m.textContent = msg;
    t.classList.remove("hidden", "success");
    if (success) t.classList.add("success");
    t.classList.add("show");
    clearTimeout(t._timeout);
    t._timeout = setTimeout(function () { t.classList.remove("show"); }, 3500);
  }

  var MODEL_LABELS = {
    'openai-image-2-6-sunburst': '2.6 SUNBURST',
    'openai-image-2-6-flare': '2.6 FLARE',
    'mai-flash': 'MAI FLASH',
    'mai-pro': 'MAI PRO',
    'flux-fast': 'FLUX FAST',
    'flux-quality': 'FLUX QUALITY', "openai-medium": "MEDIUM", "openai-high": "HIGH", "openai-xhigh": "XHIGH", "openai-max-flare": "MAX FLARE", "openai-max-sunburst": "MAX SUNBURST", "gemini-2": "GEMINI 2", "gemini-flash": "3.1 FLASH", "gemini-pro": "3 PRO", "qwen-pro": "QWEN 3 PRO", "openai-image-2-low": "IMAGE 2 LOW", "openai-image-2": "IMAGE 2 MEDIUM", "openai-image-2-high": "IMAGE 2 HIGH" };

  // Para qwen-pro (más lento que el timeout de nginx, ~55s) se espera
  // activamente: el proxy guarda el resultado en caché y responde
  // 'processing' mientras el worker termina de generarlo.
  async function callGenerateWithWait(body, maxAttempts) {
    maxAttempts = maxAttempts || 36;
    var slowModel = body && body.model === "qwen-pro";
    if (!slowModel) {
      var res = await fetch("proxy.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      return res.json();
    }
    var lastError = "Sin respuesta del modelo.";
    for (var attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        var r = await fetch("proxy.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        var json = await r.json().catch(function () { return null; });
        if (r.ok && json && json.status === "processing") {
          lastError = "Generando...";
        } else if (json && json.success && json.dataUrl) {
          return json;
        } else if (json && json.error) {
          lastError = (json.error.message || json.error);
          if (r.status < 500) throw new Error(lastError);
        } else {
          lastError = "Error HTTP " + r.status;
        }
      } catch (e) {
        lastError = (e && e.message) || lastError;
      }
      if (attempt < maxAttempts - 1) await new Promise(function (resolve) { setTimeout(resolve, 5000); });
    }
    throw new Error(lastError);
  }

  // ===== STATE =====
  var state = {
    aspectRatio: "1:1",
    resolution: 1024,
    model: "openai-image-2-low",   // por defecto IMAGE 2 LOW; resto del selector: openai-medium, openai-high, openai-max-flare, openai-xhigh, openai-image-2, openai-image-2-high, gemini-2, gemini-flash, gemini-pro, qwen-pro
    textColor: "rgb(0,255,255)",   // default cyan (position 50 on slider)
    fontSize: 120,
    lineSpacing: 1.15,       // multiplier
    enhancedPrompt: "",
    generatedImage: null,
    cleanBaseImage: null,
    memeDataUrl: null
  };

  // ===== TOGGLE BUTTONS =====
  function initToggleGroup(groupId, onChange) {
    var group = $(groupId);
    if (!group) return;
    group.addEventListener("click", function (e) {
      var btn = e.target.closest(".toggle-btn, .model-toggle");
      if (!btn) return;
      var buttons = group.querySelectorAll(".toggle-btn, .model-toggle");
      buttons.forEach(function (b) { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      onChange(btn);
    });
  }

  initToggleGroup("ar-selector", function (btn) { state.aspectRatio = btn.getAttribute("data-ar"); });
  initToggleGroup("res-selector", function (btn) { state.resolution = parseInt(btn.getAttribute("data-res"), 10); });
  initToggleGroup("model-selector", function (btn) { state.model = btn.getAttribute("data-model"); });

  const modelTooltip = document.getElementById('model-tooltip');
  if (modelTooltip) {
      const TOOLTIP_GAP = 10;
      const hideModelTooltip = () => {
          modelTooltip.classList.remove('visible', 'tip-above', 'tip-below');
          modelTooltip.setAttribute('aria-hidden', 'true');
          modelTooltip.textContent = '';
      };
      const showModelTooltip = (button) => {
          const text = (button.dataset.tooltip || '').trim();
          if (!text) { hideModelTooltip(); return; }
          modelTooltip.textContent = text;
          modelTooltip.classList.remove('tip-above', 'tip-below');
          modelTooltip.classList.add('visible');
          modelTooltip.setAttribute('aria-hidden', 'false');
          const rect = button.getBoundingClientRect();
          const tw = modelTooltip.offsetWidth;
          const th = modelTooltip.offsetHeight;
          let left = rect.left + rect.width / 2 - tw / 2;
          left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
          let top = rect.top - th - TOOLTIP_GAP;
          if (top < 8) {
              top = rect.bottom + TOOLTIP_GAP;
              modelTooltip.classList.add('tip-below');
          } else {
              modelTooltip.classList.add('tip-above');
          }
          modelTooltip.style.left = left + 'px';
          modelTooltip.style.top = top + 'px';
      };
      document.querySelectorAll('.model-toggle').forEach((button) => {
          button.addEventListener('mouseenter', () => showModelTooltip(button));
          button.addEventListener('mouseleave', hideModelTooltip);
          button.addEventListener('focus', () => showModelTooltip(button));
          button.addEventListener('blur', hideModelTooltip);
      });
      window.addEventListener('scroll', hideModelTooltip, true);
      window.addEventListener('resize', hideModelTooltip);
  }

  // ===== COLOR SLIDER (0=white → 50=red → 100=black through full spectrum) =====
  var colorSlider = $("color-slider");

  // Map slider position (0-100) to a color: white → colors → black
  function sliderToColor(val) {
    // Segments: 0=white, 10=red, 20=orange, 30=yellow, 40=green, 50=cyan, 60=blue, 70=purple, 80=magenta, 90=dark red, 100=black
    var stops = [
      { pos: 0,   r: 255, g: 255, b: 255 }, // white
      { pos: 10,  r: 255, g: 0,   b: 0   }, // red
      { pos: 20,  r: 255, g: 136, b: 0   }, // orange
      { pos: 30,  r: 255, g: 255, b: 0   }, // yellow
      { pos: 40,  r: 0,   g: 255, b: 0   }, // green
      { pos: 50,  r: 0,   g: 255, b: 255 }, // cyan
      { pos: 60,  r: 0,   g: 0,   b: 255 }, // blue
      { pos: 70,  r: 128, g: 0,   b: 255 }, // purple
      { pos: 80,  r: 255, g: 0,   b: 255 }, // magenta
      { pos: 90,  r: 128, g: 0,   b: 0   }, // dark red
      { pos: 100, r: 0,   g: 0,   b: 0   }  // black
    ];

    // Find two nearest stops
    var lower = stops[0], upper = stops[stops.length - 1];
    for (var i = 0; i < stops.length - 1; i++) {
      if (val >= stops[i].pos && val <= stops[i + 1].pos) {
        lower = stops[i]; upper = stops[i + 1]; break;
      }
    }
    var range = upper.pos - lower.pos;
    var t = range === 0 ? 0 : (val - lower.pos) / range;
    var r = Math.round(lower.r + (upper.r - lower.r) * t);
    var g = Math.round(lower.g + (upper.g - lower.g) * t);
    var b = Math.round(lower.b + (upper.b - lower.b) * t);
    return { r: r, g: g, b: b, hex: "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1) };
  }

  colorSlider.addEventListener("input", function () {
    var val = parseInt(colorSlider.value, 10);
    var color = sliderToColor(val);
    state.textColor = "rgb(" + color.r + "," + color.g + "," + color.b + ")";
    colorSlider.style.setProperty("--thumb-color", color.hex);
    var cv = $("color-val"); if (cv) cv.textContent = val;
    if (state.generatedImage) drawMemeOnCanvas();
  });

  var sizeSlider = $("size-slider");
  var sizeVal = $("size-val");
  sizeSlider.addEventListener("input", function () {
    state.fontSize = parseInt(sizeSlider.value, 10);
    if (sizeVal) sizeVal.textContent = state.fontSize + "px";
    if (state.generatedImage) drawMemeOnCanvas();
  });

  var spacingSlider = $("spacing-slider");
  var spacingVal = $("spacing-val");
  spacingSlider.addEventListener("input", function () {
    state.lineSpacing = parseInt(spacingSlider.value, 10) / 100;
    if (spacingVal) spacingVal.textContent = Math.round(state.lineSpacing * 100) + "%";
    if (state.generatedImage) drawMemeOnCanvas();
  });

  // Text inputs re-render canvas on change
  $("top-text").addEventListener("input", function () { if (state.generatedImage) drawMemeOnCanvas(); });
  $("bottom-text").addEventListener("input", function () { if (state.generatedImage) drawMemeOnCanvas(); });

  // ===== FILE UPLOAD =====
  $("file-input").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    if (!file.type.match(/image\//)) { showToast("Selecciona un archivo de imagen.", false); return; }

    var reader = new FileReader();
    reader.onload = function (e) {
      var dataUrl = e.target.result;
      var img = new Image();
      img.onload = function () {
        state.generatedImage = img;
        state.cleanBaseImage = dataUrl;
        $("meme-idea").value = "(Imagen subida desde tu PC)";
        $("final-prompt").value = "";
        $("enhanced-prompt-area").classList.add("hidden");
        drawMemeOnCanvas();
        $("result-section").classList.remove("hidden");
        $("result-section").scrollIntoView({ behavior: "smooth", block: "center" });
        // Save uploaded image to history for reuse
        saveToHistory(dataUrl, "(Imagen subida)").then(function (saved) {
          if (saved) {
            showToast("¡Imagen cargada y guardada en historial!", true);
          }
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    this.value = ""; // allow re-upload same file
  });

  // ===== IDEA ALEATORIA =====
  $("random-idea-btn").addEventListener("click", function () {
    var btn = $("random-idea-btn");
    var status = $("enhance-status");
    var originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Generando...";
    status.textContent = "Creando idea aleatoria...";

    var systemPrompt = [
      "Eres un asistente creativo especializado en generar ideas de memes virales en español.",
      "",
      "Tu tarea: inventar un meme COMPLETO incluyendo:",
      "1. Una idea/concepto visual para la imagen base (describe la escena que debe generar la IA).",
      "2. El texto superior del meme (frase corta e impactante, máximo 10 palabras).",
      "3. El texto inferior del meme (frase corta que remata, máximo 10 palabras).",
      "",
      "REGLAS OBLIGATORIAS:",
      "- TODO debe estar en ESPAÑOL.",
      "- Los textos deben ser graciosos, actuales, con gancho viral.",
      "- La idea visual debe ser FOTORREALISTA y apta para un modelo moderno de generación de imágenes.",
      "- IMPORTANTE: La imagen NO debe contener NINGÚN texto, letra, palabra ni rótulo. La imagen debe estar completamente libre de texto.",
      "- El prompt de imagen NO debe incluir los textos del meme, solo describir la escena visual.",
      "- Incluye al final del prompt visual: 'no text, no words, no letters, no labels, no signs, clean image, meme format, viral style, high contrast, bold composition, dramatic lighting'.",
      "- NO uses personajes famosos ni marcas registradas.",
      "",
      "FORMATO DE RESPUESTA (respeta EXACTAMENTE este JSON):",
      "{",
      '  "idea": "descripción breve de la idea (1-2 frases)",',
      '  "prompt_imagen": "prompt detallado para generación de imágenes (en español, 100-250 palabras)",',
      '  "texto_superior": "FRASE SUPERIOR EN MAYÚSCULAS",',
      '  "texto_inferior": "FRASE INFERIOR EN MAYÚSCULAS"',
      "}",
      "",
      "Responde ÚNICAMENTE con el JSON, sin markdown, sin explicaciones."
    ].join("\n");

    fetch("proxy.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "openrouter",
        system: systemPrompt,
        prompt: "Genera una idea de meme viral completamente nueva y original. Sé creativo, sorprendente. Elige un tema actual o una situación cotidiana relatable. Todo en español.",
        model: "xiaomi/mimo-v2.6-pro",
        temperature: 1.0,
        max_tokens: 800
      })
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      btn.disabled = false;
      btn.textContent = originalText;
      if (data && data.success && data.text) {
        try {
          var raw = data.text.trim();
          raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
          var parsed = JSON.parse(raw);
          $("meme-idea").value = parsed.idea || "";
          $("final-prompt").value = parsed.prompt_imagen || "";
          $("top-text").value = parsed.texto_superior || "";
          $("bottom-text").value = parsed.texto_inferior || "";
          $("enhanced-prompt-area").classList.remove("hidden");
          state.enhancedPrompt = parsed.prompt_imagen || "";
          status.textContent = "✅ ¡Idea generada!";
          setTimeout(function () { status.textContent = ""; }, 4000);
        } catch (e) {
          $("meme-idea").value = raw;
          $("final-prompt").value = raw;
          $("enhanced-prompt-area").classList.remove("hidden");
          state.enhancedPrompt = raw;
          $("top-text").value = ""; $("bottom-text").value = "";
          status.textContent = "✅ Idea generada (edita el prompt)";
          setTimeout(function () { status.textContent = ""; }, 4000);
        }
      } else {
        var errMsg = (data && data.error) ? data.error : "Error desconocido";
        showToast("Error al generar idea: " + errMsg, false);
        status.textContent = "❌ Error";
      }
    })
    .catch(function (err) {
      btn.disabled = false; btn.textContent = originalText;
      showToast("Fallo de conexión: " + err.message, false);
      status.textContent = "❌ Error";
    });
  });

  // ===== PROMPT ENHANCEMENT =====
  $("enhance-prompt-btn").addEventListener("click", function () {
    var idea = $("meme-idea").value.trim();
    if (!idea) { showToast("Escribe primero la idea del meme.", false); return; }
    var btn = $("enhance-prompt-btn"), status = $("enhance-status");
    btn.disabled = true; status.textContent = "Mejorando prompt...";

    var systemPrompt = [
      "Eres un experto en crear prompts para generación de imágenes con IA.",
      "Convierte la idea en un prompt detallado en ESPAÑOL.",
      "",
      "REGLAS:",
      "1. Describe la escena completa en español: sujeto, acción, entorno, iluminación, estilo.",
      "2. IMPORTANTE: La imagen NO debe contener NINGÚN texto, letra ni palabra. Imagen completamente limpia.",
      "3. Añade al final: 'no text, no words, no labels, clean image, meme format, viral style, high contrast, bold composition, dramatic lighting'.",
      "4. Estilo fotorrealista o semi-fotorrealista, NUNCA cartoon.",
      "5. Entrega ÚNICAMENTE el prompt final en español, sin comillas, sin introducción.",
      "6. Máximo 250 palabras."
    ].join("\n");

    fetch("proxy.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "openrouter",
        system: systemPrompt,
        prompt: "Convierte esta idea en un prompt en español para generación de imágenes:\\n\\n\"" + idea + "\"\\n\\nEntrega solo el prompt final.",
        model: "xiaomi/mimo-v2.6-pro",
        temperature: 0.7, max_tokens: 600
      })
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      btn.disabled = false;
      if (data && data.success && data.text) {
        state.enhancedPrompt = data.text.trim();
        $("final-prompt").value = state.enhancedPrompt;
        $("enhanced-prompt-area").classList.remove("hidden");
        status.textContent = "✅ Prompt mejorado";
        setTimeout(function () { status.textContent = ""; }, 3000);
      } else {
        showToast("Error al mejorar prompt: " + ((data && data.error) || "Error desconocido"), false);
        status.textContent = "❌ Error";
      }
    })
    .catch(function (err) {
      btn.disabled = false;
      showToast("Fallo de conexión: " + err.message, false);
      status.textContent = "❌ Error";
    });
  });

  // ===== GENERATE MEME =====
  $("generate-btn").addEventListener("click", function () {
    var prompt = $("final-prompt").value.trim() || $("meme-idea").value.trim();
    if (!prompt) { showToast("Escribe una idea o genera una aleatoria primero.", false); return; }

    var btn = $("generate-btn"), btnText = $("generate-btn-text"), spinner = $("generate-spinner");
    btn.disabled = true; btnText.textContent = "GENERANDO..."; spinner.classList.remove("hidden");
    showOverlay("Generando imagen base con IA...");

    callGenerateWithWait({
      action: "generate", prompt: prompt,
      model: state.model, aspectRatio: state.aspectRatio,
      resolution: state.resolution, output_format: "jpeg"
    })
    .then(function (data) {
      btn.disabled = false; btnText.textContent = "GENERAR MEME";
      spinner.classList.add("hidden"); hideOverlay();

      if (data && data.success && data.dataUrl) {
        state.cleanBaseImage = data.dataUrl;
        var img = new Image();
        img.onload = function () {
          state.generatedImage = img;
          drawMemeOnCanvas();
          $("result-section").classList.remove("hidden");
          $("result-section").scrollIntoView({ behavior: "smooth", block: "center" });
          saveToHistory(data.dataUrl, prompt);
        };
        img.onerror = function () { showToast("Error al cargar la imagen generada.", false); };
        img.src = data.dataUrl;
      } else {
        showToast("Error al generar: " + ((data && data.error) || "Error desconocido"), false);
      }
    })
    .catch(function (err) {
      btn.disabled = false; btnText.textContent = "GENERAR MEME";
      spinner.classList.add("hidden"); hideOverlay();
      showToast("Fallo de conexión: " + err.message, false);
    });
  });

  // ===== CANVAS MEME (20% top, 60% middle free, 20% bottom) =====
  function drawMemeOnCanvas() {
    if (!state.generatedImage) return;

    var canvas = $("meme-canvas");
    var img = state.generatedImage;
    var topTextRaw = $("top-text").value.trim().toUpperCase();
    var bottomTextRaw = $("bottom-text").value.trim().toUpperCase();

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    var ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Text color from state (set by slider)
    var textColor = state.textColor;

    var paddingH = canvas.width * 0.04;

    function wrapText(ctx, text, maxWidth) {
      var words = text.split(" ");
      var lines = [];
      var currentLine = "";
      for (var i = 0; i < words.length; i++) {
        var testLine = currentLine ? currentLine + " " + words[i] : words[i];
        if (ctx.measureText(testLine).width > maxWidth && currentLine !== "") {
          lines.push(currentLine);
          currentLine = words[i];
        } else { currentLine = testLine; }
      }
      if (currentLine) lines.push(currentLine);
      return lines;
    }

    // Fit text — dead simple: max 3 lines, reduce font if it wraps to >3
    function fitText(text, maxWidth, baseSize) {
      var fs = baseSize;
      ctx.font = "900 " + fs + "px Impact, 'Arial Black', sans-serif";
      var lines = wrapText(ctx, text, maxWidth);

      // Reduce until ≤ 3 lines
      while (lines.length > 3 && fs > 16) {
        fs -= 2;
        ctx.font = "900 " + fs + "px Impact, 'Arial Black', sans-serif";
        lines = wrapText(ctx, text, maxWidth);
      }

      ctx.font = "900 " + fs + "px Impact, 'Arial Black', sans-serif";
      return { lines: wrapText(ctx, text, maxWidth), fontSize: fs };
    }

    ctx.fillStyle = textColor;
    ctx.strokeStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.85)";

    function drawTextLines(lines, fontSize, startY) {
      ctx.font = "900 " + fontSize + "px Impact, 'Arial Black', sans-serif";
      ctx.lineWidth = Math.max(2, fontSize * 0.08);
      ctx.shadowBlur = fontSize * 0.14;
      for (var i = 0; i < lines.length; i++) {
        var y = startY + i * (fontSize * state.lineSpacing);
        ctx.strokeText(lines[i], canvas.width / 2, y);
        ctx.fillText(lines[i], canvas.width / 2, y);
      }
    }

    // Top text — top-aligned, max 3 lines, stays within canvas
    if (topTextRaw) {
      var topFit = fitText(topTextRaw, canvas.width - paddingH * 2, state.fontSize);
      drawTextLines(topFit.lines, topFit.fontSize, paddingH * 0.4);
    }

    // Bottom text — bottom-aligned, max 3 lines, stays within canvas
    if (bottomTextRaw) {
      var botFit = fitText(bottomTextRaw, canvas.width - paddingH * 2, state.fontSize);
      var botTotalH = botFit.lines.length * botFit.fontSize * state.lineSpacing;
      var botStartY = canvas.height - paddingH * 0.4 - botTotalH;
      if (botStartY < 0) botStartY = 0;
      drawTextLines(botFit.lines, botFit.fontSize, botStartY);
    }

    ctx.shadowBlur = 0;
    state.memeDataUrl = canvas.toDataURL("image/jpeg", 0.92);
  }

  // ===== DOWNLOAD =====
  $("download-btn").addEventListener("click", function () {
    if (!state.memeDataUrl) { showToast("Genera un meme primero.", false); return; }
    var a = document.createElement("a");
    a.href = state.memeDataUrl;
    a.download = "meme_" + Date.now() + ".jpg";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    // Also save to history so the new text version is persisted
    var baseImage = state.cleanBaseImage || state.memeDataUrl;
    var prompt = $("meme-idea").value || "(Meme descargado)";
    saveToHistory(baseImage, prompt).then(function (saved) {
      if (saved) {
        showToast("Meme descargado y guardado en historial.", true);
      }
    });
  });

  // ===== HISTORY =====
  var history = null;

  function saveToHistory(dataUrl, prompt) {
    var canvas = $("meme-canvas");
    var memeDataUrl = canvas ? canvas.toDataURL("image/jpeg", 0.85) : dataUrl;
    if (!history) {
      showToast("El historial todavía no está disponible.", false);
      return Promise.resolve(false);
    }
    return history.save({
      type: "meme",
      data: {
        prompt: prompt,
        topText: $("top-text").value,
        bottomText: $("bottom-text").value,
        aspectRatio: state.aspectRatio,
        resolution: state.resolution,
        model: state.model,
        cleanBaseImage: dataUrl
      },
      imageData: memeDataUrl
    }).then(function () {
      return true;
    }).catch(function (err) {
      console.error("Error guardando historial:", err);
      showToast("No se pudo guardar el meme en el historial.", false);
      return false;
    });
  }

  async function loadAndRenderHistory() {
    try {
      await history.load();
      renderHistoryFromState();
    } catch (e) {
      console.warn("Error cargando historial:", e);
      showToast("No se pudo cargar el historial. Recarga la página para volver a intentarlo.", false);
    }
  }

  function reuseImage(item) {
    var cleanUrl = (item.data && (item.data.cleanBaseImage || item.data[['clean', 'Fl', 'ux', 'Image'].join('')])) || item.imageUrl || "";
    if (!cleanUrl) { showToast("No se puede recuperar la imagen base.", false); return; }
    var reuseImg = new Image();
    reuseImg.onload = function () {
      state.generatedImage = reuseImg;
      state.cleanBaseImage = cleanUrl;
      $("top-text").value = ""; $("bottom-text").value = "";
      drawMemeOnCanvas();
      $("result-section").classList.remove("hidden");
      $("result-section").scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("Imagen cargada. Escribe el nuevo texto del meme.", true);
    };
    reuseImg.onerror = function () { showToast("Error al cargar la imagen base.", false); };
    reuseImg.src = cleanUrl;
  }

  function createHistoryAction(label, className, iconMarkup, handler) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "history-action-btn " + className;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = '<span class="history-action-ico">' + iconMarkup + '</span><span class="history-action-label">' + label + '</span>';
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      handler();
    });
    return button;
  }

  function renderHistoryFromState() {
    var container = $("history-grid");
    var title = $("history-title");
    var clearBtn = $("history-clear-btn");
    if (!container || !history) return;

    var items = history.getAll();
    container.innerHTML = "";
    if (!items || items.length === 0) {
      if (title) title.style.display = "none";
      if (clearBtn) clearBtn.style.display = "none";
      return;
    }
    if (title) title.style.display = "block";
    if (clearBtn) clearBtn.style.display = "block";

    items.forEach(function (item) {
      var imageUrl = item.imageUrl || (item.data && item.data.dataUrl) || "";
      if (!imageUrl && item.imageFile) {
        imageUrl = "./history_store/" + encodeURIComponent(item.imageFile + ".jpg");
      }
      if (!imageUrl) return;

      var wrapper = document.createElement("div");
      wrapper.className = "history-item-wrap";
      var img = document.createElement("img");
      img.src = imageUrl;
      img.alt = "Meme del historial";
      img.loading = "lazy";
      img.addEventListener("click", function () { window._openLightbox(imageUrl); });

      var actions = document.createElement("div");
      actions.className = "history-actions";

      var reuseBtn = createHistoryAction(
        "Reutilizar",
        "history-reuse-btn",
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
        function () { reuseImage(item); }
      );

      var downBtn = createHistoryAction(
        "Descargar",
        "history-download-btn",
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        function () {
          var a = document.createElement("a");
          a.href = imageUrl;
          a.download = "meme_" + item.id + ".jpg";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      );

      var delBtn = createHistoryAction(
        "Eliminar",
        "history-delete-btn",
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
        function () { window._deleteHistoryItem(item.id); }
      );

      var date = document.createElement("span");
      date.className = "history-date";
      var createdAt = item.createdAt ? new Date(item.createdAt) : null;
      date.textContent = createdAt && !isNaN(createdAt.getTime()) ? createdAt.toLocaleString("es-ES") : "";

      actions.appendChild(reuseBtn); actions.appendChild(downBtn); actions.appendChild(delBtn);
      wrapper.appendChild(img); wrapper.appendChild(actions); wrapper.appendChild(date);
      container.appendChild(wrapper);
    });
  }

  window._deleteHistoryItem = async function (id) {
    if (!confirm("¿Eliminar del historial?")) return;
    try {
      await history.delete(id);
    } catch (e) {
      console.warn("Error eliminando del historial:", e);
      showToast("No se pudo eliminar el meme del historial.", false);
    }
  };

  window._openLightbox = function (url) {
    var lightbox = $("antigravity-lightbox");
    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.id = "antigravity-lightbox";
      lightbox.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;cursor:zoom-out";
      lightbox.setAttribute("role", "dialog");
      lightbox.setAttribute("aria-label", "Vista ampliada del meme");
      lightbox.addEventListener("click", function () { lightbox.style.display = "none"; });
      var image = document.createElement("img");
      image.alt = "Meme ampliado";
      image.style.cssText = "max-width:90vw;max-height:90vh;object-fit:contain;border-radius:12px";
      lightbox.appendChild(image);
      document.body.appendChild(lightbox);
    }
    lightbox.querySelector("img").src = url;
    lightbox.style.display = "flex";
  };

  $("history-clear-btn").addEventListener("click", async function () {
    if (!confirm("¿Eliminar todo el historial?")) return;
    try {
      await history.clear();
    } catch (e) {
      console.warn("Error limpiando historial:", e);
      showToast("No se pudo limpiar el historial.", false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var lightbox = $("antigravity-lightbox");
    if (lightbox) lightbox.style.display = "none";
  });

  // ===== INIT =====
  document.addEventListener("DOMContentLoaded", async function () {
    window.__creador_memes_loaded = true;

    // Init color slider thumb
    var initColor = sliderToColor(50);
    colorSlider.style.setProperty("--thumb-color", initColor.hex);
    state.textColor = "rgb(" + initColor.r + "," + initColor.g + "," + initColor.b + ")";

    try {
      history = new HistoryManager("creador_memes");
      history.onChange(function () { renderHistoryFromState(); });
      await loadAndRenderHistory();
      window.__creador_memes_domready = true;
    } catch (e) {
      console.error("Error inicializando creador_memes:", e);
    }
  });

})();
