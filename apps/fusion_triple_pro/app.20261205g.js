/**
 * Fusión Triple IA — Lógica cliente (apps/fusion_triple)
 * 3 modos: Transferir estilo · Transferir identidad · Transferir pose y expresión (+ Lote x3)
 * AR automático: toma siempre de forma automática el AR real de la imagen base (Imagen A).
 */
(function () {
  'use strict';

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const PROXY_URL = 'proxy.php';

  const MODE_META = {
    estilo: {
      label: 'Transferir estilo',
      short: 'Estilo',
      flowPrompt:
        'Transforma la PRIMERA imagen (Imagen A) aplicando únicamente el estilo artístico, trazo, sombreado y paleta de color de la SEGUNDA imagen (Imagen B). Mantén fielmente al sujeto, rostro, pose, ropa y escenario de la Imagen A. No copies la persona, pose, ropa ni fondo de la Imagen B. Todo texto debe estar en español.'
    },
    identidad: {
      label: 'Transferir identidad',
      short: 'Identidad',
      flowPrompt:
        'Recrea la SEGUNDA imagen (Imagen B) con los protagonistas de la PRIMERA imagen (Imagen A). Conserva exactamente la pose, expresión, vestuario, fondo y estilo artístico de la Imagen B respetando la identidad física de cada protagonista de A. Todo texto debe estar en español.'
    },
    pose: {
      label: 'Transferir pose y expresión',
      short: 'Pose y expresión',
      flowPrompt:
        'Edita la PRIMERA imagen (Imagen A) para que la misma persona adopte exactamente la postura corporal, posición de brazos y manos y expresión facial de la SEGUNDA imagen (Imagen B). Conserva fielmente el estilo visual original (fotorrealismo e iluminación), identidad, ropa y fondo de la Imagen A. No copies el estilo ni el vestuario de la Imagen B. Todo texto debe estar en español.'
    }
  };

  const MODEL_LABELS = {
    // Catálogo vigente de la app (el mismo de apps/editar_generar).
    'openai-image-2-low': 'IMAGE 2 LOW',
    'openai-image-2-6-sunburst': '2.6 SUNBURST',
    'openai-image-2-6-flare': '2.6 FLARE',
    'mai-flash': 'MAI FLASH',
    'mai-pro': 'MAI PRO',
    'flux-fast': 'FLUX FAST',
    'flux-quality': 'FLUX QUALITY',
    // Alias de historial antiguo (el proxy los sigue resolviendo).
    'openai-medium': 'OPENAI 2.5 MEDIUM',
    'openai-high': 'OPENAI 2.5 HIGH',
    'openai-max-flare': 'MAX FLARE',
    'openai-xhigh': 'XHIGH',
    'openai-max-sunburst': 'MAX SUNBURST',
    'gemini-2': 'GEMINI 2',
    'gemini-flash': 'GEMINI 3.1 FLASH',
    'gemini-pro': 'GEMINI 3 PRO',
    'qwen-pro': 'QWEN 3 PRO',
    'openai-image-2': 'IMAGE 2 MEDIUM',
    'openai-image-2-high': 'IMAGE 2 HIGH',
    'flow-nano-banana-3': 'FLOW NANO BANANA 3',
    'flow-nano-banana-2': 'FLOW NANO BANANA 2',
    'flow-nano-banana-2-lite': 'FLOW NANO BANANA 2 LITE'
  };

  const MAI_MODELS = ['mai-flash', 'mai-pro'];
  function isMaiModel(modelId) {
    return MAI_MODELS.includes(modelId);
  }

  const FLOW_MODELS = {
    'flow-nano-banana-3': 'Nano Banana 3',
    'flow-nano-banana-2': 'Nano Banana 2',
    'flow-nano-banana-2-lite': 'Nano Banana 2 Lite'
  };

  const STANDARD_RATIOS = [
    { id: '1:1', value: 1 },
    { id: '2:3', value: 2 / 3 },
    { id: '3:2', value: 3 / 2 },
    { id: '3:4', value: 3 / 4 },
    { id: '4:3', value: 4 / 3 },
    { id: '4:5', value: 4 / 5 },
    { id: '5:4', value: 5 / 4 },
    { id: '16:9', value: 16 / 9 },
    { id: '9:16', value: 9 / 16 },
    { id: '21:9', value: 21 / 9 }
  ];

  const FLOW_RATIO_MAP = {
    '1:1': '1:1',
    '4:3': '4:3',
    '3:4': '3:4',
    '16:9': '16:9',
    '9:16': '9:16',
    '3:2': '4:3',
    '2:3': '3:4',
    '4:5': '3:4',
    '5:4': '4:3',
    '21:9': '16:9'
  };

  const dateFmt = new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  const state = {
    imageA: null, // { dataUrl, width, height, name }
    imageB: null,
    selectedMode: 'estilo', // estilo | identidad | pose | todos
    selectedAR: 'auto',
    selectedRes: 1024,
    selectedModel: 'flow-nano-banana-2-lite',
    imageCount: 1,
    isGenerating: false,
    sessionResults: [],
    lastFocusedBeforeLightbox: null
  };

  let historyMgr = null;

  const el = {
    inputA: document.getElementById('input-image-a'),
    inputB: document.getElementById('input-image-b'),
    dropzoneA: document.getElementById('dropzone-a'),
    dropzoneB: document.getElementById('dropzone-b'),
    emptyA: document.getElementById('empty-a'),
    emptyB: document.getElementById('empty-b'),
    previewWrapA: document.getElementById('preview-wrap-a'),
    previewWrapB: document.getElementById('preview-wrap-b'),
    previewA: document.getElementById('preview-a'),
    previewB: document.getElementById('preview-b'),
    dimsA: document.getElementById('dims-a'),
    dimsB: document.getElementById('dims-b'),
    removeA: document.getElementById('remove-a'),
    removeB: document.getElementById('remove-b'),
    btnSwap: document.getElementById('btn-swap'),
    extraPrompt: document.getElementById('extra-prompt'),
    arSelector: document.getElementById('ar-selector'),
    arAutoLabel: document.getElementById('ar-auto-label'),
    arNote: document.getElementById('ar-note'),
    resSelector: document.getElementById('res-selector'),
    resNote: document.getElementById('res-note'),
    countSelector: document.getElementById('count-selector'),
    countNote: document.getElementById('count-note'),
    btnGenerate: document.getElementById('btn-generate'),
    btnGenerateText: document.getElementById('btn-generate-text'),
    ctaSparkle: document.getElementById('cta-icon-sparkle'),
    ctaSpinner: document.getElementById('cta-icon-spinner'),
    statusBanner: document.getElementById('status-banner'),
    resultsSection: document.getElementById('results-section'),
    resultsGrid: document.getElementById('results-grid'),
    resultsCount: document.getElementById('results-count'),
    loadingOverlay: document.getElementById('loading-overlay'),
    secondaryStatus: document.getElementById('secondary-status'),
    flowStatus: document.getElementById('flow-status'),
    flowStatusText: document.getElementById('flow-status-text'),
    historyTitle: document.getElementById('history-title'),
    historyGrid: document.getElementById('history-grid'),
    historyClearBtn: document.getElementById('history-clear-btn'),
    historyEmptyNote: document.getElementById('history-empty-note'),
    historyError: document.getElementById('history-error'),
    modelTooltip: document.getElementById('model-tooltip')
  };

  function isFlowModel(modelId) {
    return Object.prototype.hasOwnProperty.call(FLOW_MODELS, modelId);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showError(msg) {
    if (!el.statusBanner) return;
    el.statusBanner.textContent = msg;
    el.statusBanner.classList.remove('hidden');
  }

  function clearError() {
    if (!el.statusBanner) return;
    el.statusBanner.textContent = '';
    el.statusBanner.classList.add('hidden');
  }

  function showHistoryError(msg) {
    if (!el.historyError) return;
    el.historyError.textContent = msg;
    el.historyError.classList.remove('hidden');
  }

  function clearHistoryError() {
    if (!el.historyError) return;
    el.historyError.textContent = '';
    el.historyError.classList.add('hidden');
  }

  function closestRatio(width, height) {
    if (!width || !height) return '1:1';
    const ratio = width / height;
    let best = '1:1';
    let bestDiff = Infinity;
    for (const item of STANDARD_RATIOS) {
      const d = Math.abs(ratio - item.value);
      if (d < bestDiff) {
        bestDiff = d;
        best = item.id;
      }
    }
    return best;
  }

  // En modo Auto toma SIEMPRE el AR de la imagen base (Imagen A).
  function baseImageRatioLabel() {
    if (!state.imageA) return '';
    return closestRatio(state.imageA.width, state.imageA.height);
  }

  function resolveAspectRatioForDisplay() {
    if (state.selectedAR !== 'auto') return state.selectedAR;
    return baseImageRatioLabel() || '1:1';
  }

  function updateNotesAndCta() {
    const flow = isFlowModel(state.selectedModel);
    const isBatch = state.selectedMode === 'todos';
    const baseRatio = baseImageRatioLabel();

    // Etiqueta viva del botón AUTO
    if (el.arAutoLabel) {
      el.arAutoLabel.textContent = baseRatio ? `AUTO (${baseRatio})` : 'AUTO';
    }

    // Resolución
    const mai = isMaiModel(state.selectedModel);
    el.resSelector.querySelectorAll('.pill-option').forEach((btn) => {
      btn.disabled = flow || mai;
      btn.classList.toggle('is-disabled', flow || mai);
    });
    if (flow) {
      el.resNote.textContent = 'Flow genera en su resolución nativa (~1K) usando tus 2 imágenes.';
    } else if (mai) {
      el.resNote.textContent = 'MAI fija 1K: el modelo no admite otra resolución.';
    } else if (state.selectedRes >= 4096) {
      el.resNote.textContent = '4096 px se reescala en tu equipo desde la salida máxima nativa del modelo.';
    } else if (state.selectedModel.indexOf('flux-') === 0) {
      el.resNote.textContent = `Resolución objetivo: ${state.selectedRes} px · FLUX ajusta a 1K/2K/4K.`;
    } else {
      el.resNote.textContent = `Resolución objetivo: ${state.selectedRes} px.`;
    }

    // Cantidad (solo Flow en modo individual)
    const countEnabled = flow && !isBatch;
    el.countSelector.querySelectorAll('.pill-option').forEach((btn) => {
      btn.disabled = !countEnabled;
      btn.classList.toggle('is-disabled', !countEnabled);
    });
    if (!flow) {
      el.countNote.textContent = 'Solo con FLOW: el resto de modelos genera 1 imagen por solicitud.';
    } else if (isBatch) {
      el.countNote.textContent = 'En el modo «Los 3 tipos» se encola 1 imagen por cada tipo (3 en total).';
    } else {
      el.countNote.textContent =
        state.imageCount === 1
          ? '1 imagen por generación · la cola de Flow la procesa en el PC.'
          : `${state.imageCount} imágenes por generación · la cola de Flow las procesa en el PC.`;
    }

    // Nota de proporción
    if (state.selectedAR === 'auto') {
      if (state.imageA) {
        if (flow) {
          const mapped = FLOW_RATIO_MAP[baseRatio] || '1:1';
          el.arNote.textContent = `AR automático de la imagen base (${state.imageA.width} × ${state.imageA.height} px → ${baseRatio}; Flow usará ${mapped}).`;
        } else {
          el.arNote.textContent = `AR automático exacto de la imagen base (Imagen A: ${state.imageA.width} × ${state.imageA.height} px · ${baseRatio}).`;
        }
      } else {
        el.arNote.textContent = 'Auto toma automáticamente la proporción de la imagen base (Imagen A).';
      }
    } else if (flow) {
      const mapped = FLOW_RATIO_MAP[state.selectedAR] || '1:1';
      el.arNote.textContent =
        mapped === state.selectedAR
          ? `Formato fijo ${state.selectedAR} compatible con Flow.`
          : `Flow aproximará ${state.selectedAR} a ${mapped}.`;
    } else {
      el.arNote.textContent = `Formato fijo seleccionado: ${state.selectedAR}.`;
    }

    // Botón principal
    const ready = Boolean(state.imageA && state.imageB);
    el.btnGenerate.disabled = state.isGenerating || !ready;
    el.btnGenerate.setAttribute('aria-disabled', String(el.btnGenerate.disabled));

    if (state.isGenerating) {
      el.btnGenerateText.textContent = 'PROCESANDO...';
      el.ctaSparkle.classList.add('hidden');
      el.ctaSpinner.classList.remove('hidden');
    } else {
      el.ctaSparkle.classList.remove('hidden');
      el.ctaSpinner.classList.add('hidden');
      if (!ready) {
        el.btnGenerateText.textContent = 'Sube Imagen A y B para generar';
      } else if (isBatch) {
        el.btnGenerateText.textContent = 'Generar los 3 tipos';
      } else {
        el.btnGenerateText.textContent = `Generar · ${changeLabel() || MODE_META[state.selectedMode].label}`;
      }
    }
  }

  function renderSlot(slotKey) {
    const img = slotKey === 'a' ? state.imageA : state.imageB;
    const dropzone = slotKey === 'a' ? el.dropzoneA : el.dropzoneB;
    const emptyEl = slotKey === 'a' ? el.emptyA : el.emptyB;
    const previewWrap = slotKey === 'a' ? el.previewWrapA : el.previewWrapB;
    const previewImg = slotKey === 'a' ? el.previewA : el.previewB;
    const dimsEl = slotKey === 'a' ? el.dimsA : el.dimsB;
    const removeBtn = slotKey === 'a' ? el.removeA : el.removeB;

    if (img) {
      previewImg.src = img.dataUrl;
      dimsEl.textContent = `${img.width} × ${img.height} px`;
      emptyEl.classList.add('hidden');
      previewWrap.classList.remove('hidden');
      removeBtn.classList.remove('hidden');
      dropzone.classList.add('has-image');
    } else {
      previewImg.removeAttribute('src');
      dimsEl.textContent = '';
      emptyEl.classList.remove('hidden');
      previewWrap.classList.add('hidden');
      removeBtn.classList.add('hidden');
      dropzone.classList.remove('has-image');
    }
    updateNotesAndCta();
  }

  function loadImageFile(file, slotKey) {
    clearError();
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      showError('Formato no admitido. Usa una imagen JPG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showError('La imagen supera el límite de 20 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const probe = new Image();
      probe.onload = () => {
        const record = {
          dataUrl,
          width: probe.naturalWidth || probe.width,
          height: probe.naturalHeight || probe.height,
          name: file.name || `imagen_${slotKey}.jpg`
        };
        if (slotKey === 'a') state.imageA = record;
        else state.imageB = record;
        renderSlot(slotKey);
      };
      probe.onerror = () => showError('No se pudo leer la imagen seleccionada.');
      probe.src = dataUrl;
    };
    reader.onerror = () => showError('No se pudo cargar el archivo desde el disco.');
    reader.readAsDataURL(file);
  }

  function loadDataUrlIntoSlot(dataUrl, slotKey) {
    const probe = new Image();
    probe.onload = () => {
      const record = {
        dataUrl,
        width: probe.naturalWidth || probe.width,
        height: probe.naturalHeight || probe.height,
        name: `resultado_${slotKey}.jpg`
      };
      if (slotKey === 'a') state.imageA = record;
      else state.imageB = record;
      renderSlot(slotKey);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    probe.onerror = () => showError('No se pudo cargar el resultado en el hueco seleccionado.');
    probe.src = dataUrl;
  }

  function setupUploadSlot(slotKey) {
    const input = slotKey === 'a' ? el.inputA : el.inputB;
    const dropzone = slotKey === 'a' ? el.dropzoneA : el.dropzoneB;
    const removeBtn = slotKey === 'a' ? el.removeA : el.removeB;

    input.addEventListener('change', (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (file) loadImageFile(file, slotKey);
      input.value = '';
    });

    dropzone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));

    dropzone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('dragover');
      const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (file) loadImageFile(file, slotKey);
    });

    removeBtn.addEventListener('click', () => {
      if (slotKey === 'a') state.imageA = null;
      else state.imageB = null;
      renderSlot(slotKey);
    });
  }

  function setupPasteSupport() {
    document.addEventListener('paste', (ev) => {
      const active = document.activeElement;
      if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) return;
      const items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            if (state.imageA && state.imageB && !thirdImage) {
              const transfer = new DataTransfer();
              transfer.items.add(file);
              byId('third').files = transfer.files;
              byId('third').dispatchEvent(new Event('change'));
              ev.preventDefault();
              return;
            }
            const targetSlot = state.imageA && !state.imageB ? 'b' : 'a';
            loadImageFile(file, targetSlot);
            break;
          }
        }
      }
    });
  }

  function prepareImageForSend(dataUrl, maxSide, quality, maxChars) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error('No se pudieron leer las dimensiones de la imagen.'));
          return;
        }
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const outW = Math.max(1, Math.round(w * scale));
        const outH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('El navegador no pudo preparar la imagen.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(img, 0, 0, outW, outH);
        let q = quality;
        let out = canvas.toDataURL('image/jpeg', q);
        while (maxChars && out.length > maxChars && q > 0.6) {
          q -= 0.08;
          out = canvas.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('No se pudo procesar una de las imágenes subidas.'));
      img.src = dataUrl;
    });
  }

  function convertToJpegDataUrl(sourceUrl, targetLongSide) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        let outW = w;
        let outH = h;
        if (targetLongSide && Math.max(w, h) < targetLongSide) {
          const factor = targetLongSide / Math.max(w, h);
          outW = Math.round(w * factor);
          outH = Math.round(h * factor);
        }
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo preparar la imagen de salida.'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(img, 0, 0, outW, outH);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.94),
          width: outW,
          height: outH
        });
      };
      img.onerror = () => reject(new Error('No se pudo decodificar la imagen generada.'));
      img.src = sourceUrl;
    });
  }

  async function downloadAsJpg(url, filename) {
    try {
      const converted = await convertToJpegDataUrl(url, 0);
      const a = document.createElement('a');
      a.href = converted.dataUrl;
      a.download = filename.endsWith('.jpg') ? filename : `${filename}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.endsWith('.jpg') ? filename : `${filename}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  function setLoading(active, secondaryText) {
    state.isGenerating = active;
    if (secondaryText && el.secondaryStatus) {
      el.secondaryStatus.textContent = secondaryText;
    }
    if (el.loadingOverlay) {
      el.loadingOverlay.classList.toggle('hidden', !active);
      el.loadingOverlay.setAttribute('aria-busy', String(active));
    }
    document.body.classList.toggle('scroll-locked', active);
    updateNotesAndCta();
  }

  async function proxyGenerateWithPolling(body) {
    const isSlow = body.model === 'qwen-pro';
    const maxAttempts = isSlow ? 36 : 1;
    let lastErr = 'No se recibió respuesta del proveedor.';

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.success && (data.dataUrl || data.image)) {
          return data;
        }
        if (data && data.status === 'processing') {
          lastErr = 'Qwen sigue procesando la imagen…';
        } else if (data && data.error) {
          const msg = typeof data.error === 'string' ? data.error : (data.error.message || 'Error generando la imagen.');
          if (!isSlow || res.status < 500) throw new Error(msg);
          lastErr = msg;
        } else {
          lastErr = `Error del servidor (HTTP ${res.status}).`;
          if (!isSlow) throw new Error(lastErr);
        }
      } catch (err) {
        if (!isSlow) throw err;
        lastErr = (err && err.message) || lastErr;
      }
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
    throw new Error(lastErr);
  }

  const byId = id => document.getElementById(id);
  const transfers = {
    vestuario: ['Vestuario', 'la ropa y los accesorios'],
    escenario: ['Escenario', 'el entorno y el fondo'],
    iluminacion: ['Iluminación', 'la luz, sombras y ambiente'],
    expresion: ['Expresión', 'la expresión facial'],
    personalizada: ['Personalizada', '']
  };
  const features = ['Identidad física','Gafas y accesorios','Vestuario','Pose corporal','Expresión','Fondo','Iluminación','Estilo artístico','Encuadre'];
  const changes = new Set();

  function selectModes(modes) {
    changes.clear();
    for (const mode of modes) {
      if (transfers[mode] && mode !== 'personalizada') changes.add(mode);
    }
    state.selectedMode = modes[0] || 'estilo';
    const custom = state.selectedMode === 'personalizada';
    byId('mix').hidden = !custom;
    byId('customMode').setAttribute('aria-expanded', String(custom));
    document.querySelectorAll('.mode-card, #moreModes button').forEach(button => {
      const active = changes.size ? changes.has(button.dataset.mode) : button.dataset.mode === state.selectedMode;
      button.classList.toggle('active',active);
      button.setAttribute(button.getAttribute('role') === 'radio' ? 'aria-checked' : 'aria-pressed',String(active));
    });
    updateNotesAndCta();
  }

  function changeLabel() {
    return Array.from(changes, mode => transfers[mode][0]).join(' + ');
  }

  let thirdImage = '';
  let recipes = [];
  const recipeKey = 'fusion_triple_pro.recipes.v1';

  function settings() {
    return {
      mode: state.selectedMode,
      changes: Array.from(changes),
      sources: features.map((_, i) => byId('sources').querySelector('input[name="feature' + i + '"]:checked')?.value),
      text: el.extraPrompt.value.trim()
    };
  }

  function customPrompt(config, needsC) {
    if (config.sources.some(value => !['A', 'B', 'C'].includes(value))) {
      throw Error('Selecciona una referencia en cada fila.');
    }
    const [person, accessories, clothes, pose, expression, background, light, style, frame] = config.sources;
    return [
      'Usa las etiquetas REF A y REF B' + (needsC ? ' y REF C' : '') + ' para identificar las fotos. Omite las bandas y etiquetas del resultado. Una sola imagen.',
      'EDITA REF ' + clothes + ' como base. Vestuario de ' + clothes + ': fija toda la ropa original hasta el borde inferior, sin mezclar colores, rayas, estampados, capas, mangas ni cortes de otras fotos.',
      'Identidad física de ' + person + ': conserva en cada persona rostro, huesos, edad, tono de piel, color de ojos, cejas, pestañas, cabello (color, textura, largo), peinado, barba, bigote, vello, complexión, altura, proporciones, arrugas, lunares, cicatrices y tatuajes. Respeta su ausencia. No mezcles identidades.',
      'Gafas y accesorios de ' + accessories + ': copia exclusivamente los presentes.',
      'Pose corporal de ' + pose + ': postura, brazos, manos y piernas.',
      'Expresión de ' + expression + ': gesto y mirada, sin cambiar el rostro.',
      'Fondo de ' + background + ': solo el entorno.',
      'Iluminación de ' + light + ': dirección, intensidad y sombras.',
      'Estilo artístico de ' + style + ': solo técnica y acabado.',
      'Encuadre de ' + frame + ': ángulo, distancia y composición.',
      'Elimina bandas, rótulos y franjas superpuestas. Mantén intacta la ropa de REF ' + clothes + '.',
      config.text && 'Solo si es compatible: ' + config.text.replace(/\s+/g, ' ')
    ].filter(Boolean).join(' ');
  }

  function buildRequest() {
    const config = settings();
    const custom = config.mode === 'personalizada';
    const needsC = custom && config.sources.includes('C');
    if (needsC && isFlowModel(state.selectedModel)) throw Error('Flow admite dos imágenes. Elige otro modelo o asigna solo A y B.');
    if (needsC && !thirdImage) throw Error('Carga la imagen C para completar la combinación.');
    const subject = custom ? config.sources[0] : 'A';
    const instructions = [];
    if (transfers[config.mode] && !custom) {
      instructions.push('En la primera imagen A cambia únicamente ' + config.changes.map(mode => transfers[mode][1]).join(' y ') + ' tomando como referencia la segunda B. Conserva todo lo demás de A.');
    }
    instructions.unshift(
      'Prioridad absoluta para cada protagonista de la imagen ' + subject +
      '. Conserva su identidad sin mezclar personas ni embellecer. Respeta rostro, estructura ósea, edad, piel, color de ojos, cejas, pestañas, cabello (color, textura, longitud y peinado), barba, bigote, vello, complexión, altura relativa, proporciones, arrugas, lunares, cicatrices y tatuajes. Respeta también la ausencia de estos rasgos. Adapta el estilo y la pose a cada persona.'
    );
    instructions.push(config.text);
    const prompt = custom ? customPrompt(config, needsC) : instructions.join(' ').trim();
    if (prompt.length > 2400) throw Error('Reduce las indicaciones adicionales para conservar todas las elecciones.');
    return {
      imageA: state.imageA, imageB: state.imageB, imageC: needsC ? thirdImage : '',
      selectedModel: state.selectedModel, selectedAR: state.selectedAR, selectedRes: state.selectedRes,
      selectedMode: config.mode, imageCount: state.imageCount, label: changeLabel(), prompt, sources: custom ? config.sources : null
    };
  }

  const presets = [
    { name: 'Vestuario + Escenario', changes: ['vestuario', 'escenario'] },
    { name: 'Luz + Expresión', changes: ['iluminacion', 'expresion'] }
  ];

  function listRecipes() {
    const menu = byId('recipes');
    const options = recipes.map((entry, i) => new Option(entry.name, i));
    const defaults = document.createElement('optgroup');
    defaults.label = 'Combinaciones rápidas';
    presets.forEach((entry, i) => defaults.append(new Option(entry.name, 'preset-' + i)));
    menu.replaceChildren(...options, defaults);
    menu.selectedIndex = 0;
    menu.onchange = () => {
      byId('deleteRecipe').hidden = menu.selectedIndex >= recipes.length;
    };
    menu.onchange();
  }

  function saveRecipes(next) {
    try {
      localStorage.setItem(recipeKey, JSON.stringify(next));
      recipes = next;
      listRecipes();
      byId('proStatus').textContent = 'Combinaciones actualizadas.';
    } catch { byId('proStatus').textContent = 'No se pudo guardar en este navegador.'; }
  }

  function setupAdvanced() {
    for (const [mode,[label]] of Object.entries(transfers)) {
      MODE_META[mode] = {label, short:label, flowPrompt:''};
      if (mode === 'personalizada') continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.mode = mode;
      button.setAttribute('aria-pressed','false');
      button.title = 'Aplica ' + transfers[mode][1] + ' de B sobre A';
      button.innerHTML = '<strong>'+label+'</strong><small>'+transfers[mode][1]+'</small>';
      button.onclick = () => {
        if (changes.has(mode)) changes.delete(mode);
        else changes.add(mode);
        selectModes(Array.from(changes));
      };
      byId('moreModes').append(button);
    }
    features.forEach((name,i) => {
      const row = document.createElement('div');
      row.setAttribute('role','radiogroup');
      row.setAttribute('aria-label',name);
      row.innerHTML = '<span>'+name+'</span>';
      for (const source of 'ABC') {
        const label = document.createElement('label');
        label.innerHTML = '<input type="radio" name="feature'+i+'" value="'+source+'">'+source;
        label.firstChild.checked = source === (i < 2 ? 'A' : 'B');
        row.append(label);
      }
      byId('sources').append(row);
    });
    byId('clearC').onclick = () => {
      thirdImage = '';
      byId('third').value = '';
      byId('previewC').removeAttribute('src');
      byId('clearC').hidden = byId('previewC').hidden = true;
    };
    const dropC = byId('dropzone-c');
    dropC.ondragover = event => {
      event.preventDefault();
      dropC.classList.add('dragover');
    };
    dropC.ondragleave = () => dropC.classList.remove('dragover');
    dropC.ondrop = event => {
      dropC.classList.remove('dragover');
      event.preventDefault();
      if (!event.dataTransfer.files.length) return;
      byId('third').files = event.dataTransfer.files;
      byId('third').dispatchEvent(new Event('change'));
    };
    byId('third').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      thirdImage = '';
      byId('clearC').hidden = byId('previewC').hidden = true;
      try {
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20000000) throw Error();
        const reader = new FileReader();
        const data = await new Promise((resolve,reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const prepared = await prepareImageForSend(data, 2048, 0.92, 7500000);
        if (byId('third').files[0] !== file) return;
        thirdImage = byId('previewC').src = prepared;
        byId('clearC').hidden = byId('previewC').hidden = false;
        byId('proStatus').textContent = 'Imagen C lista. Selecciona C en las filas que quieras.';
      } catch { showError('Elige un JPG, PNG o WebP válido de hasta 20 MB para C.'); }
    };
    try { recipes = JSON.parse(localStorage.getItem(recipeKey) || '[]'); } catch { recipes = []; }
    if (!Array.isArray(recipes)) recipes = [];
    listRecipes();
    byId('saveRecipe').onclick = () => {
      const name = byId('recipeName').value.trim();
      if (!name) return byId('proStatus').textContent = 'Escribe un nombre.';
      if (recipes.some(item => item.name === name)) return byId('proStatus').textContent = 'Ya existe. Elige otro nombre.';
      saveRecipes([{name,...settings()},...recipes]);
    };
    byId('deleteRecipe').onclick = () => saveRecipes(recipes.filter((_,i) => i !== byId('recipes').selectedIndex));
    byId('applyRecipe').onclick = () => {
      const index = byId('recipes').selectedIndex;
      if (index >= recipes.length) {
        const preset = presets[index - recipes.length];
        selectModes(preset.changes);
        byId('proStatus').textContent = 'Aplicada · ' + preset.name;
        return;
      }
      const recipe = recipes[index];
      selectModes(recipe.changes?.length ? recipe.changes : [recipe.mode]);
      // Antes el cabello tenía su propia columna, justo después de la identidad.
      const sources = recipe.sources.length === 10
        ? recipe.sources.filter((_, index) => index !== 1)
        : recipe.sources;
      sources.forEach((source,i) => {
        for (const radio of document.getElementsByName('feature'+i)) radio.checked = radio.value === source;
      });
      el.extraPrompt.value = recipe.text;
      byId('proStatus').textContent = 'Aplicada · ' + recipe.name;
    };
    setupFavorites();
  }

  function setupFavorites() {
    byId('clear-results').onclick = () => {
      if (state.isGenerating || !confirm('¿Vaciar los resultados de esta sesión? Se conservan el historial y las favoritas.')) return;
      state.sessionResults.length = 0;
      renderSessionResults();
      el.btnGenerate.focus();
    };
    el.resultsGrid.addEventListener('input', event => {
      const slider = event.target;
      if (!slider.matches('.comparison input')) return;
      const item = state.sessionResults[slider.dataset.index];
      item.split = slider.valueAsNumber;
      slider.closest('.result-card').style.setProperty('--split', item.split + '%');
    });
    let db;
    function refresh() {
      const query = db.transaction('stars').objectStore('stars').getAll();
      query.onsuccess = () => {
        byId('stars').replaceChildren();
        for (const item of query.result) {
          const card = document.createElement('article');
          const picture = new Image();
          picture.src = item.dataUrl;
          picture.alt = item.modeLabel;
          card.append(picture);
          for (const slot of ['a','b','remove']) {
            const button = document.createElement('button');
            button.textContent = slot === 'remove' ? 'Quitar' : 'Usar como '+slot.toUpperCase();
            button.onclick = () => {
              if (slot !== 'remove') return loadDataUrlIntoSlot(item.dataUrl,slot);
              const tx = db.transaction('stars','readwrite');
              tx.objectStore('stars').delete(item.id);
              tx.oncomplete = refresh;
            };
            card.append(button);
          }
          byId('stars').append(card);
        }
        if (!query.result.length) byId('stars').textContent = 'Marca un resultado como favorito para verlo aquí.';
      };
    }
    try {
      const open = indexedDB.open('fusion_triple_pro',1);
      open.onupgradeneeded = () => open.result.createObjectStore('stars',{keyPath:'id'});
      open.onsuccess = () => { db = open.result; refresh(); };
      open.onerror = () => byId('stars').textContent = 'Almacenamiento local no disponible.';
    } catch { byId('stars').textContent = 'Almacenamiento local no disponible.'; }
    el.resultsGrid.addEventListener('click', event => {
      const button = event.target.closest('[data-pro]');
      if (!button || state.isGenerating) return;
      const item = state.sessionResults[button.parentElement.dataset.index];
      switch (button.dataset.pro) {
        case 'remove': {
          const index = Number(button.parentElement.dataset.index);
          state.sessionResults.splice(index, 1);
          renderSessionResults();
          const buttons = el.resultsGrid.querySelectorAll('[data-pro="remove"]');
          (buttons[index] || buttons[index - 1] || el.btnGenerate).focus();
          break;
        }
        case 'star': {
          if (!db) return showError('Favoritas requiere almacenamiento local.');
          const tx = db.transaction('stars','readwrite');
          tx.objectStore('stars').put({id:item.id,dataUrl:item.dataUrl,modeLabel:item.modeLabel});
          tx.oncomplete = () => { button.textContent = '★ Guardada'; refresh(); };
          tx.onabort = () => showError('No se pudo guardar la favorita. Revisa el espacio disponible.');
          break;
        }
        default:
          if (item.model !== state.selectedModel) return showError('Selecciona el modelo original para repetir: '+item.modelLabel);
          if (item.mode === 'personalizada' && state.selectedMode === 'personalizada') {
            try {
              handleGenerate({...buildRequest(), imageCount:1});
            } catch (error) {
              showError(error.message);
            }
            return;
          }
          handleGenerate({...item.request, selectedMode:item.mode, imageCount:1});
      }
    });
  }
  // Los adjuntos pueden llegar al modelo en otro orden. Identificar cada copia fuera de la foto.
  async function referenceForModel(request, key, limit) {
    const source = request['image' + key];
    const url = key === 'C' ? source : source.dataUrl;
    if (!request.sources) return prepareImageForSend(url, 2048, 0.92, limit);

    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const band = Math.max(24, Math.round(width * 0.08));
    canvas.width = width;
    canvas.height = height + band;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, canvas.height);
    ctx.drawImage(image, 0, band, width, height);
    ctx.fillStyle = '#000';
    ctx.font = 'bold ' + Math.round(band * 0.75) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const caption = request.sources[2] === key ? 'BASE + ROPA' : 'IGNORAR ROPA';
    ctx.fillText('REF ' + key + ' | ' + caption, width / 2, band / 2, width);
    return prepareImageForSend(canvas.toDataURL('image/jpeg', 0.96), 2048, 0.92, limit);
  }

  async function generateViaFlow(request, mode, extraPrompt, count, stepLabel) {
    const client = window.FlowClient;
    if (!client) {
      throw new Error('El conector de Google Flow no está disponible.');
    }
    const ar = (request.selectedAR === 'auto' ? closestRatio(request.imageA.width, request.imageA.height) : request.selectedAR);
    const flowRatio = FLOW_RATIO_MAP[ar] || '1:1';
    const refA = await referenceForModel(request, 'A', 7500000);
    const refB = await referenceForModel(request, 'B', 7500000);

    let promptText = MODE_META[mode].flowPrompt;
    if (mode === 'personalizada') {
      promptText = extraPrompt;
    } else if (extraPrompt) {
      promptText += ` Indicaciones adicionales: ${extraPrompt}`;
    }
    promptText = `${promptText} Formato ${flowRatio}.`;
    if (promptText.length > 1200) throw Error('Reduce las indicaciones adicionales para Flow (máximo total 1200 caracteres).');

    el.secondaryStatus.textContent = `${stepLabel} · Encolando en Google Flow…`;
    const queued = await client.request({
      prompt: promptText,
      ratio: flowRatio,
      model: FLOW_MODELS[request.selectedModel],
      count,
      refs: [refA, refB]
    });
    const ids = Array.isArray(queued && queued.ids) ? queued.ids : [];
    if (!ids.length) {
      throw new Error('La cola de Flow no devolvió ningún trabajo.');
    }

    const outputs = [];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const job = await client.waitJob(id, {
        onProgress: (st) => {
          const phase = st === 'running' ? 'Generando en el PC con Flow' : 'En cola de Flow';
          el.secondaryStatus.textContent =
            ids.length > 1 ? `${stepLabel} · ${phase} (${i + 1}/${ids.length})…` : `${stepLabel} · ${phase}…`;
        }
      });
      const absUrl = /^https?:\/\//i.test(job.url) ? job.url : client.QUEUE_DIR + String(job.url || '').replace(/^\.?\//, '');
      const rawDataUrl = await client.imageToDataUrl(absUrl);
      const jpg = await convertToJpegDataUrl(rawDataUrl, 0);
      outputs.push({
        dataUrl: jpg.dataUrl,
        width: jpg.width,
        height: jpg.height,
        aspectRatio: closestRatio(jpg.width, jpg.height)
      });
    }
    return outputs;
  }

  async function generateViaProxy(request, mode, extraPrompt, stepLabel) {
    const arToSend = request.selectedAR === 'auto' ? 'auto' : request.selectedAR;
    const arLabel = (request.selectedAR === 'auto' ? closestRatio(request.imageA.width, request.imageA.height) : request.selectedAR);
    el.secondaryStatus.textContent = `${stepLabel} · Preparando referencias…`;
    const imgA = await referenceForModel(request, 'A', 9000000);
    const imgB = await referenceForModel(request, 'B', 9000000);

    el.secondaryStatus.textContent = `${stepLabel} · Generando con ${MODEL_LABELS[request.selectedModel] || request.selectedModel}…`;
    const resp = await proxyGenerateWithPolling({
      action: 'generate',
      mode,
      imageA: imgA,
      imageB: imgB,
      ...(request.imageC ? {imageC:await referenceForModel(request, 'C', 7500000)} : {}),
      model: request.selectedModel,
      aspectRatio: arToSend,
      resolution: request.selectedRes,
      extraPrompt
    });

    const rawUrl = resp.dataUrl || `data:${resp.mimeType || 'image/png'};base64,${resp.image}`;
    const targetUpscale = request.selectedRes >= 4096 ? 4096 : 0;
    const jpg = await convertToJpegDataUrl(rawUrl, targetUpscale);
    return [
      {
        dataUrl: jpg.dataUrl,
        width: jpg.width,
        height: jpg.height,
        aspectRatio: request.selectedAR === 'auto' ? `Auto (${arLabel})` : arLabel
      }
    ];
  }

  function renderSessionResults() {
    if (!state.sessionResults.length) {
      el.resultsSection.classList.add('hidden');
      el.resultsGrid.innerHTML = '';
      el.resultsCount.textContent = '0';
      return;
    }

    el.resultsSection.classList.remove('hidden');
    el.resultsCount.textContent = String(state.sessionResults.length);

    el.resultsGrid.innerHTML = state.sessionResults
      .map((item, idx) => {
        const safeMode = escapeHtml(item.modeLabel);
        const safeModel = escapeHtml(item.modelLabel);
        const dims = item.width && item.height ? `${item.width} × ${item.height} px` : item.aspectRatio;
        return `
          <article class="result-card" style="--split:${item.split ?? 100}%; --ratio:${item.width / item.height || 1}">
            <div class="result-media">
              <div class="comparison-frame">
                <img src="${escapeHtml(item.url)}" alt="Resultado de ${safeMode}" width="${item.width || 1024}" height="${item.height || 1024}" loading="lazy" data-open-lightbox="${idx}">
                <img class="original-layer" src="${escapeHtml(item.request.imageA.dataUrl)}" alt="" loading="lazy">
              </div>
              <div class="result-badges">
                <span class="result-badge result-badge-mode">${safeMode}</span>
                <span class="result-badge">${safeModel}</span>
              </div>
            </div>
            <label class="comparison">
              <span>Original A</span>
              <input type="range" min="0" max="100" value="${item.split ?? 100}" data-index="${idx}" aria-label="Comparar original A con resultado ${idx + 1} de ${safeMode}">
              <span>Resultado</span>
            </label>
            <div class="result-footer">
              <div class="result-meta">
                <span>${escapeHtml(dims)}</span>
                <span>${escapeHtml(item.aspectRatio)}</span>
              </div>
              ${item.request.sources ? '<details class="used-sources"><summary>Referencias usadas · Vestuario ' + item.request.sources[2] + '</summary>' + features.map((name,i) => name + ' · ' + item.request.sources[i]).join('<br>') + '</details>' : ''}
              <div class="result-actions">
                <button type="button" class="btn-card btn-card-download" data-download-idx="${idx}">Descargar JPG</button>
                <button type="button" class="btn-card" data-use-slot="a" data-result-idx="${idx}">Usar como A</button>
                <button type="button" class="btn-card" data-use-slot="b" data-result-idx="${idx}">Usar como B</button>
              </div>
              <div class="proActions" data-index="${idx}"><button data-pro="again">Regenerar</button><button data-pro="star">☆ Favorita</button><button data-pro="remove" title="Quitar de esta vista">Quitar</button></div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function handleGenerate(request) {
    if (state.isGenerating) return;
    try { request ||= buildRequest(); } catch (error) { showError(error.message); return; }
    clearError();
    if (!request.imageA || !request.imageB) {
      showError('Sube tanto la Imagen A como la Imagen B antes de generar.');
      return;
    }

    const modesToRun = request.selectedMode === 'todos' ? ['estilo', 'identidad', 'pose'] : [request.selectedMode];
    const extraPrompt = request.prompt;
    const flow = isFlowModel(request.selectedModel);
    const countPerMode = flow && modesToRun.length === 1 ? request.imageCount : 1;

    setLoading(true, `Preparando ${modesToRun.length === 3 ? 'los 3 tipos' : MODE_META[modesToRun[0]].label}…`);

    try {
      for (let mIdx = 0; mIdx < modesToRun.length; mIdx++) {
        const mode = modesToRun[mIdx];
        const stepLabel =
          modesToRun.length > 1
            ? `Imagen ${mIdx + 1} de ${modesToRun.length} (${MODE_META[mode].short})`
            : MODE_META[mode].label;

        const generated = flow
          ? await generateViaFlow(request, mode, extraPrompt, countPerMode, stepLabel)
          : await generateViaProxy(request, mode, extraPrompt, stepLabel);

        for (const out of generated) {
          const histId = 'ft_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
          let persistedUrl = out.dataUrl;

          el.secondaryStatus.textContent = 'Guardando en el historial del servidor…';
          try {
            const saved = await historyMgr.save({
              id: histId,
              type: 'image',
              model: request.selectedModel,
              data: {
                mode,
                modeLabel: request.label || MODE_META[mode].label,
                model: request.selectedModel,
                modelLabel: MODEL_LABELS[request.selectedModel] || request.selectedModel,
                aspectRatio: out.aspectRatio,
                resolution: request.selectedRes,
                width: out.width,
                height: out.height,
                extraPrompt
              },
              imageData: out.dataUrl,
              createdAt: new Date().toISOString()
            });
            if (saved && saved.imageUrl) {
              persistedUrl = saved.imageUrl;
            }
            clearHistoryError();
          } catch (saveErr) {
            showHistoryError(`No se pudo guardar en el servidor: ${(saveErr && saveErr.message) || 'error de persistencia'}`);
          }

          state.sessionResults.unshift({
            request,
            id: histId,
            url: persistedUrl,
            dataUrl: out.dataUrl,
            mode,
            modeLabel: request.label || MODE_META[mode].label,
            model: request.selectedModel,
            modelLabel: MODEL_LABELS[request.selectedModel] || request.selectedModel,
            aspectRatio: out.aspectRatio,
            width: out.width,
            height: out.height
          });
        }
        renderSessionResults();
      }
      el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      showError((err && err.message) || 'No se pudo completar la generación.');
    } finally {
      setLoading(false);
    }
  }

  // === Historial canónico (SKILL_MAESTRA) ===
  function renderHistoryFromState() {
    const items = historyMgr ? historyMgr.getAll() : [];
    if (!items.length) {
      el.historyGrid.innerHTML = '';
      el.historyTitle.style.display = 'none';
      el.historyClearBtn.style.display = 'none';
      el.historyEmptyNote.classList.remove('hidden');
      return;
    }

    el.historyTitle.style.display = 'block';
    el.historyClearBtn.style.display = 'block';
    el.historyEmptyNote.classList.add('hidden');

    el.historyGrid.innerHTML = items
      .map((item) => {
        const url = item.imageUrl || (item.data && item.data.url) || '';
        const modeShort = (item.data && (item.data.modeLabel || MODE_META[item.data.mode]?.short)) || 'Fusión';
        const created = item.createdAt ? dateFmt.format(new Date(item.createdAt)) : '';
        const safeUrl = escapeHtml(url);
        const safeId = escapeHtml(item.id);
        const safeMode = escapeHtml(modeShort);
        return `
          <div class="history-item-wrap">
            <img src="${safeUrl}" alt="Fusión guardada: ${safeMode}" width="240" height="320" loading="lazy" data-hist-open="${safeUrl}">
            <span class="history-mode-tag">${safeMode}</span>
            <button type="button" class="btn-dl-mini" data-hist-dl="${safeUrl}" data-hist-name="fusion_${safeMode.toLowerCase()}_${safeId}" aria-label="Descargar imagen del historial" title="Descargar JPG">↓</button>
            <button type="button" class="btn-square" data-hist-del="${safeId}" aria-label="Eliminar del historial" title="Eliminar">✕</button>
            <span class="history-date">${escapeHtml(created)}</span>
          </div>
        `;
      })
      .join('');
  }

  async function loadAndRenderHistory() {
    try {
      await historyMgr.load();
      clearHistoryError();
      renderHistoryFromState();
    } catch (err) {
      showHistoryError((err && err.message) || 'No se pudo cargar el historial del servidor.');
    }
  }

  // === Lightbox accesible (compatible con lightbox-zoom.20261026.js) ===
  window._openLightbox = function (url) {
    state.lastFocusedBeforeLightbox = document.activeElement;
    let lb = document.getElementById('antigravity-lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'antigravity-lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Imagen ampliada');
      lb.tabIndex = -1;
      lb.style.cssText =
        'position:fixed;inset:0;z-index:30000;background:rgba(0,0,0,0.9);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;cursor:zoom-out;overscroll-behavior:contain';
      lb.onclick = function () {
        closeLightbox();
      };
      const img = document.createElement('img');
      img.alt = 'Imagen generada ampliada';
      img.draggable = false;
      img.style.cssText = 'max-width:90vw;max-height:90vh;object-fit:contain;border-radius:12px';
      lb.appendChild(img);
      document.body.appendChild(lb);
    }
    const imgEl = lb.querySelector('img');
    imgEl.src = url;
    lb.style.display = 'flex';
    lb.focus();
  };

  function closeLightbox() {
    const lb = document.getElementById('antigravity-lightbox');
    if (lb) lb.style.display = 'none';
    if (state.lastFocusedBeforeLightbox && typeof state.lastFocusedBeforeLightbox.focus === 'function') {
      state.lastFocusedBeforeLightbox.focus();
    }
    state.lastFocusedBeforeLightbox = null;
  }

  // === Tooltip de modelos ===
  function setupModelTooltips() {
    const tip = el.modelTooltip;
    if (!tip) return;
    const hide = () => {
      tip.classList.remove('visible');
      tip.setAttribute('aria-hidden', 'true');
      tip.textContent = '';
    };
    const show = (btn) => {
      const text = (btn.dataset.tooltip || '').trim();
      if (!text) {
        hide();
        return;
      }
      tip.textContent = text;
      tip.classList.add('visible');
      tip.setAttribute('aria-hidden', 'false');
      const rect = btn.getBoundingClientRect();
      const tw = tip.offsetWidth;
      const th = tip.offsetHeight;
      let left = rect.left + rect.width / 2 - tw / 2;
      left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
      let top = rect.top - th - 10;
      if (top < 8) top = rect.bottom + 10;
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    };
    document.querySelectorAll('.model-toggle').forEach((btn) => {
      btn.addEventListener('mouseenter', () => show(btn));
      btn.addEventListener('mouseleave', hide);
      btn.addEventListener('focus', () => show(btn));
      btn.addEventListener('blur', hide);
    });
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
  }

  // === Estado Flow ===
  function renderFlowStatus(info) {
    if (!el.flowStatus || !el.flowStatusText) return;
    const st = (info && info.status) || 'checking';
    const pending = Number(info && info.pending) || 0;
    el.flowStatus.classList.remove('is-checking', 'is-online', 'is-offline');
    el.flowStatus.classList.add(`is-${st}`);
    if (st === 'online') {
      el.flowStatusText.textContent = pending > 0 ? `Flow conectado · ${pending} en cola` : 'Flow conectado';
      el.flowStatus.title = 'El PC de Flow responde. Los modelos FLOW se generan gratis en tu PC.';
    } else if (st === 'offline') {
      el.flowStatusText.textContent = 'Flow sin conexión · Reintentar';
      el.flowStatus.title = 'El PC de Flow no responde. Pulsa para reintentar o usa IMAGE 2.';
    } else {
      el.flowStatusText.textContent = 'Conectando con Flow…';
    }
  }

  function setupFlow() {
    const client = window.FlowClient;
    if (el.flowStatus) {
      el.flowStatus.addEventListener('click', () => {
        if (window.FlowClient) window.FlowClient.ping();
      });
    }
    if (!client) {
      renderFlowStatus({ status: 'offline' });
      return;
    }
    client.start();
    client.subscribe(renderFlowStatus);
  }

  function setupEventListeners() {
    setupUploadSlot('a');
    setupUploadSlot('b');
    setupPasteSupport();

    // Intercambiar A <-> B
    el.btnSwap.addEventListener('click', () => {
      const tmp = state.imageA;
      state.imageA = state.imageB;
      state.imageB = tmp;
      renderSlot('a');
      renderSlot('b');
    });

    // Selector de modo
    document.querySelectorAll('.mode-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectModes([card.dataset.mode]);
      });
    });

    // Selector de formato (AR)
    el.arSelector.querySelectorAll('.aspect-ratio-button').forEach((btn) => {
      btn.addEventListener('click', () => {
        el.arSelector.querySelectorAll('.aspect-ratio-button').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.selectedAR = btn.dataset.ar;
        updateNotesAndCta();
      });
    });

    // Selector de resolución
    el.resSelector.querySelectorAll('.pill-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        el.resSelector.querySelectorAll('.pill-option').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.selectedRes = parseInt(btn.dataset.res, 10) || 1024;
        updateNotesAndCta();
      });
    });

    // Selector de cantidad (solo Flow)
    el.countSelector.querySelectorAll('.pill-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        el.countSelector.querySelectorAll('.pill-option').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.imageCount = Math.max(1, Math.min(4, parseInt(btn.dataset.count, 10) || 1));
        updateNotesAndCta();
      });
    });

    // Selector de modelo IA
    document.querySelectorAll('.model-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.model-toggle').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.selectedModel = btn.dataset.model;
        window.selectedModel = state.selectedModel;
        updateNotesAndCta();
      });
    });
    window.selectedModel = state.selectedModel;

    // Botón generar
    el.btnGenerate.addEventListener('click', () => handleGenerate());

    // Delegación en resultados de sesión
    el.resultsGrid.addEventListener('click', (ev) => {
      const openImg = ev.target.closest('[data-open-lightbox]');
      if (openImg) {
        const item = state.sessionResults[Number(openImg.dataset.openLightbox)];
        if (item) window._openLightbox(item.url);
        return;
      }
      const dlBtn = ev.target.closest('[data-download-idx]');
      if (dlBtn) {
        const item = state.sessionResults[Number(dlBtn.dataset.downloadIdx)];
        if (item) {
          downloadAsJpg(item.dataUrl || item.url, `fusion_${item.mode}_${item.id}.jpg`);
        }
        return;
      }
      const useBtn = ev.target.closest('[data-use-slot]');
      if (useBtn) {
        const item = state.sessionResults[Number(useBtn.dataset.resultIdx)];
        if (item) {
          loadDataUrlIntoSlot(item.dataUrl || item.url, useBtn.dataset.useSlot);
        }
      }
    });

    // Delegación en historial
    el.historyGrid.addEventListener('click', async (ev) => {
      const delBtn = ev.target.closest('[data-hist-del]');
      if (delBtn) {
        ev.stopPropagation();
        if (confirm('¿Eliminar esta imagen del historial?')) {
          try {
            await historyMgr.delete(delBtn.dataset.histDel);
            clearHistoryError();
          } catch (err) {
            showHistoryError((err && err.message) || 'No se pudo eliminar del historial.');
          }
        }
        return;
      }
      const dlBtn = ev.target.closest('[data-hist-dl]');
      if (dlBtn) {
        ev.stopPropagation();
        downloadAsJpg(dlBtn.dataset.histDl, `${dlBtn.dataset.histName || 'fusion'}.jpg`);
        return;
      }
      const openImg = ev.target.closest('[data-hist-open]');
      if (openImg) {
        window._openLightbox(openImg.dataset.histOpen);
      }
    });

    // Limpiar historial
    el.historyClearBtn.addEventListener('click', async () => {
      if (confirm('¿Eliminar todo el historial de Fusión Triple IA?')) {
        try {
          await historyMgr.clear();
          clearHistoryError();
        } catch (err) {
          showHistoryError((err && err.message) || 'No se pudo limpiar el historial.');
        }
      }
    });

    // Escape cierra lightbox
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        const lb = document.getElementById('antigravity-lightbox');
        if (lb && lb.style.display !== 'none') {
          closeLightbox();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    setupAdvanced();
    setupEventListeners();
    setupModelTooltips();
    setupFlow();
    updateNotesAndCta();

    if (typeof window.HistoryManager === 'function') {
      historyMgr = new window.HistoryManager('fusion_triple_pro');
      historyMgr.onChange(() => renderHistoryFromState());
      await loadAndRenderHistory();
    } else {
      showHistoryError('No se pudo inicializar el gestor de historial.');
    }
  });
})();
