document.addEventListener('DOMContentLoaded', () => {
    // ─── HistoryManager ──────────────────────────────────────
    HistoryManager.configure({ dbName: 'color_app_db' });

    const colorModeBtn = document.getElementById('color-mode-btn');
    const imageModeBtn = document.getElementById('image-mode-btn');
    const colorInputContainer = document.getElementById('color-input-container');
    const imageInputContainer = document.getElementById('image-input-container');
    const generatorForm = document.getElementById('generator-form');
    const colorInput = document.getElementById('color-input');
    const imageUpload = document.getElementById('image-upload');
    const imageUploadLabel = document.querySelector('.image-upload-label');
    const fileNameSpan = document.getElementById('file-name');
    const generateBtn = document.getElementById('generate-btn');
    const loader = document.getElementById('loader');
    const resultsContainer = document.getElementById('results-container');
    const textOptionContainer = document.getElementById('text-option-container');
    const withTextBtn = document.getElementById('with-text-btn');
    const noTextBtn = document.getElementById('no-text-btn');
    const customTextBtn = document.getElementById('custom-text-btn');
    const customTextWrapper = document.getElementById('custom-text-wrapper');
    const customTextInput = document.getElementById('custom-text-input');

    let currentMode = 'color';
    let uploadedFile = null;
    let textChoice = null; // null, true (con), false (sin), 'custom'

    // ─── Estado de los selectores de salida ──────────────────
    // Modelo base del proyecto: OpenAI image 2 (gpt-image-2) en calidad baja.
    let selectedModel = 'openai-image-2-low';
    const selectedAR = '9:16';   // formato fijo por defecto
    const selectedRes = 512;     // resolución fija por defecto

    // Etiquetas del catálogo canónico 2.5 (spec §5)
    const MODEL_LABELS = {
    'openai-image-2-6-sunburst': '2.6 SUNBURST',
    'openai-image-2-6-flare': '2.6 FLARE',
    'mai-flash': 'MAI FLASH',
    'mai-pro': 'MAI PRO',
    'flux-fast': 'FLUX FAST',
    'flux-quality': 'FLUX QUALITY',
        'openai-medium': 'MEDIUM',
        'openai-high': 'HIGH',
        'openai-xhigh': 'XHIGH',
        'openai-max-flare': 'MAX FLARE',
        'openai-max-sunburst': 'MAX SUNBURST',
        'gemini-2': 'GEMINI 2',
        'gemini-flash': '3.1 FLASH',
        'gemini-pro': '3 PRO',
        'qwen-pro': 'QWEN 3 PRO',
        'openai-image-2-low': 'IMAGE 2 LOW',
        'openai-image-2': 'IMAGE 2 MEDIUM',
        'openai-image-2-high': 'IMAGE 2 HIGH'
    };

    // ─── Selectores de modelo ─────────────────────────────────
    const modelBtns = document.querySelectorAll('#model-selector .model-toggle');
    modelBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = btn.dataset.model || 'openai-image-2-low';
            if (!MODEL_LABELS[next]) return;
            selectedModel = next;
            modelBtns.forEach(b => {
                const on = b === btn;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        });
    });
    const modelTooltip = document.getElementById('model-tooltip');
    if (modelTooltip) {
      const TOOLTIP_GAP = 10;
      const hideModelTooltip = () => {
        modelTooltip.classList.remove('visible','tip-above','tip-below');
        modelTooltip.setAttribute('aria-hidden','true');
        modelTooltip.textContent = '';
      };
      const showModelTooltip = (button) => {
        const text = (button.dataset.tooltip || '').trim();
        if (!text) { hideModelTooltip(); return; }
        modelTooltip.textContent = text;
        modelTooltip.classList.remove('tip-above','tip-below');
        modelTooltip.classList.add('visible');
        modelTooltip.setAttribute('aria-hidden','false');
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

    function setInputMode(mode) {
        currentMode = mode;
        textChoice = false; // por defecto: "Sin Texto"
        updateGenerateButtonState();

        // Mostrar botones de texto ("Sin Texto" activo por defecto)
        withTextBtn.classList.remove('active');
        withTextBtn.setAttribute('aria-pressed', 'false');
        noTextBtn.classList.add('active');
        noTextBtn.setAttribute('aria-pressed', 'true');
        customTextBtn.classList.remove('active');
        customTextBtn.setAttribute('aria-pressed', 'false');
        textOptionContainer.classList.remove('hidden');
        customTextWrapper.classList.add('hidden');
        customTextInput.value = '';

        if (mode === 'color') {
            colorModeBtn.classList.add('active');
            imageModeBtn.classList.remove('active');
            colorModeBtn.setAttribute('aria-pressed', 'true');
            imageModeBtn.setAttribute('aria-pressed', 'false');
            colorInputContainer.classList.remove('hidden');
            imageInputContainer.classList.add('hidden');
            colorInput.required = true;
            imageUpload.required = false;
        } else {
            colorModeBtn.classList.remove('active');
            imageModeBtn.classList.add('active');
            colorModeBtn.setAttribute('aria-pressed', 'false');
            imageModeBtn.setAttribute('aria-pressed', 'true');
            colorInputContainer.classList.add('hidden');
            imageInputContainer.classList.remove('hidden');
            colorInput.required = false;
            imageUpload.required = true;
        }
    }

    function updateGenerateButtonState() {
        const hasInput = currentMode === 'color' ? colorInput.value : uploadedFile;
        let isTextOk = textChoice !== null;

        if (textChoice === 'custom') {
            isTextOk = customTextInput.value.trim().length > 0;
        }

        generateBtn.disabled = !(hasInput && isTextOk);
    }

    colorModeBtn.addEventListener('click', () => setInputMode('color'));
    imageModeBtn.addEventListener('click', () => setInputMode('image'));

    colorInput.addEventListener('input', () => updateGenerateButtonState());
    customTextInput.addEventListener('input', () => updateGenerateButtonState());

    imageUpload.addEventListener('change', (e) => {
        uploadedFile = e.target.files[0];
        if (uploadedFile) {
            imageUpload.required = true;

            const reader = new FileReader();
            reader.onload = function (event) {
                const imageUrl = event.target.result;

                imageUploadLabel.style.backgroundImage = `url('${imageUrl}')`;
                imageUploadLabel.style.backgroundSize = 'contain';
                imageUploadLabel.style.backgroundPosition = 'center';
                imageUploadLabel.style.backgroundRepeat = 'no-repeat';
                imageUploadLabel.classList.add('has-image');

                const img = new Image();
                img.onload = function () {
                    const width = img.naturalWidth;
                    const height = img.naturalHeight;
                    imageUploadLabel.style.aspectRatio = width / height;
                };
                img.src = imageUrl;
            }
            reader.readAsDataURL(uploadedFile);

            // Mostrar opción de texto cuando hay imagen
            textOptionContainer.classList.remove('hidden');
            updateGenerateButtonState();

        } else {
            imageUpload.required = true;
            imageUploadLabel.style.backgroundImage = 'none';
            imageUploadLabel.style.aspectRatio = 'auto';
            imageUploadLabel.classList.remove('has-image');
            textOptionContainer.classList.add('hidden');
            updateGenerateButtonState();
            const spanElement = imageUploadLabel.querySelector('span:first-of-type');
            if (spanElement) {
                spanElement.style.display = 'block';
            }
        }
    });

    withTextBtn.addEventListener('click', () => {
        textChoice = true;
        withTextBtn.classList.add('active');
        noTextBtn.classList.remove('active');
        customTextBtn.classList.remove('active');
        customTextWrapper.classList.add('hidden');
        updateGenerateButtonState();
    });

    noTextBtn.addEventListener('click', () => {
        textChoice = false;
        noTextBtn.classList.add('active');
        withTextBtn.classList.remove('active');
        customTextBtn.classList.remove('active');
        customTextWrapper.classList.add('hidden');
        updateGenerateButtonState();
    });

    customTextBtn.addEventListener('click', () => {
        textChoice = 'custom';
        customTextBtn.classList.add('active');
        withTextBtn.classList.remove('active');
        noTextBtn.classList.remove('active');
        customTextWrapper.classList.remove('hidden');
        customTextInput.focus();
        updateGenerateButtonState();
    });

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        imageUploadLabel.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    imageUploadLabel.addEventListener('dragenter', () => imageUploadLabel.classList.add('dragover'));
    imageUploadLabel.addEventListener('dragleave', () => imageUploadLabel.classList.remove('dragover'));
    imageUploadLabel.addEventListener('drop', (e) => {
        imageUploadLabel.classList.remove('dragover');
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            imageUpload.files = files;
            const changeEvent = new Event('change');
            imageUpload.dispatchEvent(changeEvent);
        }
    });

    // ─── Dimensiones a partir de formato + resolución ────────
    function round32(n) {
        return Math.max(256, Math.round(n / 32) * 32);
    }

    function computeTargetDims(ar, res) {
        const map = { '1:1': [1, 1], '16:9': [16, 9], '9:16': [9, 16], '4:3': [4, 3], '3:4': [3, 4] };
        const [aw, ah] = map[ar] || [1, 1];
        let w, h;
        if (aw >= ah) { w = res; h = res * ah / aw; }
        else { h = res; w = res * aw / ah; }
        return { width: round32(w), height: round32(h) };
    }

    // Upscale en cliente para preparar descargas de 4096 px.
    function upscaleDataUrl(dataUrl, targetW, targetH) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                if (img.naturalWidth >= targetW && img.naturalHeight >= targetH) {
                    resolve(dataUrl);
                    return;
                }
                const c = document.createElement('canvas');
                c.width = targetW;
                c.height = targetH;
                const ctx = c.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, targetW, targetH);
                resolve(c.toDataURL('image/jpeg', 0.92));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    // Extraer color dominante (promedio) de una imagen subida
    function extractDominantColor(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const size = 48;
                    const c = document.createElement('canvas');
                    c.width = size; c.height = size;
                    const ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0, size, size);
                    const d = ctx.getImageData(0, 0, size, size).data;
                    let r = 0, g = 0, b = 0, n = 0;
                    for (let i = 0; i < d.length; i += 4) {
                        if (d[i + 3] < 125) continue; // saltar transparente
                        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
                    }
                    if (n === 0) { resolve('#808080'); return; }
                    r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
                    const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
                    resolve(hex);
                };
                img.onerror = reject;
                img.src = event.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    generatorForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // 1) Determinar el color base
        let baseColor;
        if (currentMode === 'color') {
            baseColor = colorInput.value.trim();
            if (!baseColor) return;
        } else {
            if (!uploadedFile) return;
            try {
                baseColor = await extractDominantColor(uploadedFile);
            } catch (err) {
                console.error('Error extrayendo color de la imagen:', err);
                alert('Hubo un error al procesar la imagen.');
                return;
            }
        }

        // 2) Payload de texto para los conceptos
        let tc = 'without';
        if (textChoice === true) tc = 'with';
        else if (textChoice === 'custom') tc = 'custom';

        setLoading(true, 'Interpretando concepto...');
        resultsContainer.innerHTML = '';

        try {
            // 3) DeepSeek: obtener las propuestas (paletas + tipografías + prompts)
            const concepts = await fetchConcepts({
                baseColor,
                textChoice: tc,
                customText: customTextInput.value.trim(),
                count: 3
            });

            if (!concepts || !concepts.length) {
                resultsContainer.innerHTML = `<p class="error-message">No se pudieron generar propuestas. Inténtalo de nuevo.</p>`;
                return;
            }

            // 4) Dimensiones objetivo (formato + resolución)
            const target = computeTargetDims(selectedAR, selectedRes);

            // 5) Para cada concepto, generar la imagen (secuencial)
            let anyOk = false;
            for (let i = 0; i < concepts.length; i++) {
                const concept = concepts[i];
                setLoading(true, `Generando imagen ${i + 1} de ${concepts.length}...`);
                try {
                    const generated = await fetchImageModel({
                        prompt: buildImagePrompt(concept),
                        model: selectedModel,
                        width: target.width,
                        height: target.height
                    });

                    let imageUrl = generated.imageUrl;
                    if (imageUrl && (generated.width < target.width || generated.height < target.height)) {
                        imageUrl = await upscaleDataUrl(imageUrl, target.width, target.height);
                    }

                    renderConceptCard(concept, imageUrl);
                    saveConceptToHistory(concept, imageUrl, baseColor);
                    anyOk = true;
                } catch (imgErr) {
                    console.error('Error generando imagen del concepto:', imgErr);
                    renderConceptCard(concept, null, imgErr.message);
                }
            }

            if (!anyOk) {
                const note = document.createElement('p');
                note.className = 'error-message';
                note.textContent = 'Se generaron las paletas pero falló la creación de imágenes. Revisa la configuración de OpenAI/Gemini e inténtalo de nuevo.';
                resultsContainer.appendChild(note);
            }
        } catch (error) {
            console.error('Error en la generación:', error);
            resultsContainer.innerHTML = `<p class="error-message">${error.message || 'Hubo un error al generar. Inténtalo de nuevo.'}</p>`;
        } finally {
            setLoading(false);
        }
    });

    // ─── Llamadas a los proxies ──────────────────────────────
    async function fetchConcepts(payload) {
        const response = await fetch('concept.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok || data.error) {
            throw new Error(data.error?.message || 'Error al generar las propuestas.');
        }
        return data.concepts || [];
    }

    // Para qwen-pro (más lento que el timeout de nginx, ~55s) se espera
    // activamente: el proxy guarda el resultado en caché y responde
    // 'processing' mientras el worker termina de generarlo.
    async function fetchImageModel(payload, maxAttempts = 36) {
        const slowModel = payload && payload.model === 'qwen-pro';
        let lastError = 'Sin respuesta del modelo.';
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const response = await fetch('proxy.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });
                const data = await response.json().catch(() => null);
                if (response.ok && data && data.status === 'processing') {
                    lastError = 'Generando...';
                } else if (response.ok && data && !data.error && (data.image || data.dataUrl || data.imageUrl)) {
                    return data;
                } else if (data && data.error) {
                    lastError = data.error.message || data.error;
                    if (!slowModel || response.status < 500) throw new Error(lastError);
                } else {
                    lastError = `Error HTTP ${response.status}`;
                }
            } catch (e) {
                if (!slowModel) throw e;
                lastError = (e && e.message) || lastError;
            }
            if (!slowModel) throw new Error(lastError);
            if (attempt < maxAttempts - 1) await new Promise((resolve) => setTimeout(resolve, 5000));
        }
        throw new Error(lastError);
    }

    // Construye el prompt final para el modelo seleccionado
    function buildImagePrompt(concept) {
        let p = concept.imagePrompt || '';
        const palette = Array.isArray(concept.palette) ? concept.palette.join(', ') : '';
        if (palette && !/#/.test(p)) {
            p += ` Color palette: ${palette}.`;
        }
        if (!/glassmorph|neon|premium/i.test(p)) {
            p += ' Premium advertising visual, neon glassmorphism aesthetic, high detail.';
        }
        return p.trim();
    }

    function setLoading(isLoading, message) {
        const overlay = document.getElementById('loading-overlay');
        const loadingText = document.getElementById('loading-text');
        const secondaryStatus = document.getElementById('secondary-status');
        document.body.classList.toggle('loading-locked', isLoading);
        if (isLoading) {
            generateBtn.disabled = true;
            if (overlay) {
                overlay.classList.remove('hidden');
                overlay.setAttribute('aria-busy', 'true');
            }
            if (loadingText) loadingText.textContent = 'IA generando lo solicitado...';
            if (secondaryStatus) secondaryStatus.textContent = message || 'Procesando solicitud...';
            resultsContainer.classList.remove('hidden');
        } else {
            generateBtn.disabled = false;
            if (overlay) {
                overlay.classList.add('hidden');
                overlay.setAttribute('aria-busy', 'false');
            }
            document.body.classList.remove('loading-locked');
            resultsContainer.classList.remove('hidden');
        }
    }

    function getTextColorForBg(hexColor) {
        if (!hexColor || hexColor === 'transparent') return '#000000';
        const h = hexColor.replace('#', '');
        if (h.length < 6) return '#FFFFFF';
        const r = parseInt(h.substr(0, 2), 16);
        const g = parseInt(h.substr(2, 2), 16);
        const b = parseInt(h.substr(4, 2), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance > 0.5 ? '#000000' : '#FFFFFF';
    }

    // ─── Render de una tarjeta de propuesta ──────────────────
    function renderConceptCard(concept, imageUrl, errorMsg) {
        const title = concept.title || 'Diseño Generado';
        // Mostrar SOLO la armonía (Complementaria / Análoga / Monocromática)
        const heading = concept.harmony || title;
        const palette = Array.isArray(concept.palette) ? concept.palette : [];
        const fontName = concept.font?.name || 'Desconocida';
        const fontUrl = concept.font?.url || 'https://fonts.google.com/';

        const colorBlocks = palette.map(hex => {
            const bg = /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(hex) ? hex : 'transparent';
            const fg = getTextColorForBg(bg);
            return `<div class="color-code" style="background-color: ${bg}; color: ${fg};">${hex}</div>`;
        }).join('');

        const imageBlock = imageUrl
            ? `<div class="image-container">
                    <img src="${imageUrl}" alt="${title}">
                    <button class="download-card-btn" title="Descargar Imagen">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 1 0-1.09-1.03l-2.955 3.129V2.75Z" />
                            <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                        </svg>
                    </button>
               </div>`
            : `<div class="image-container"><div class="image-error">⚠️ ${errorMsg || 'No se pudo generar la imagen'}</div></div>`;

        const cardHTML = `
            <article class="result-card">
                ${imageBlock}
                <div class="result-info">
                    <h3>${heading}</h3>
                    <div class="info-section">
                        <h4>Códigos de Color</h4>
                        <div class="color-codes">${colorBlocks}</div>
                    </div>
                    <div class="info-section">
                        <h4>Tipografía</h4>
                        <p class="typography-info">
                            ${fontName} - <a href="${fontUrl}" target="_blank" rel="noopener noreferrer">Descargar</a>
                        </p>
                    </div>
                </div>
            </article>
        `;
        resultsContainer.insertAdjacentHTML('beforeend', cardHTML);

        // Eventos de visor + descarga (solo si hay imagen)
        if (imageUrl) {
            const lastCard = resultsContainer.lastElementChild;
            const img = lastCard.querySelector('img');
            if (img) img.addEventListener('click', () => openViewer(imageUrl, title));
            const downloadBtn = lastCard.querySelector('.download-card-btn');
            if (downloadBtn) {
                downloadBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    downloadImage(imageUrl, `diseno_${title.toLowerCase().replace(/\s+/g, '_')}.jpg`);
                });
            }
        }
    }

    function openViewer(url, title = 'imagen') {
        let viewer = document.getElementById('image-viewer');
        if (!viewer) {
            viewer = document.createElement('div');
            viewer.id = 'image-viewer';
            viewer.className = 'image-viewer zoom-out';
            viewer.innerHTML = `
                <span class="close-viewer">&times;</span>
                <div class="viewer-content">
                    <img src="" alt="Vista ampliada">
                    <button class="download-viewer-btn" title="Descargar Imagen">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 1 0-1.09-1.03l-2.955 3.129V2.75Z" />
                            <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                        </svg>
                        Descargar
                    </button>
                </div>
            `;
            document.body.appendChild(viewer);
            viewer.querySelector('.close-viewer').addEventListener('click', () => viewer.classList.remove('active'));
            viewer.addEventListener('click', (e) => {
                if (e.target === viewer) viewer.classList.remove('active');
            });
        }

        const viewerImg = viewer.querySelector('img');
        viewerImg.src = url;

        const downloadBtn = viewer.querySelector('.download-viewer-btn');
        const newDownloadBtn = downloadBtn.cloneNode(true);
        downloadBtn.parentNode.replaceChild(newDownloadBtn, downloadBtn);

        newDownloadBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadImage(url, `diseno_${title.toLowerCase().replace(/\s+/g, '_')}.jpg`);
        });

        viewer.classList.add('active');
    }

    function downloadImage(dataUrl, filename) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // ─── Persistencia con HistoryManager ────────────────────────
    function saveConceptToHistory(concept, imageUrl, baseColor) {
        if (!imageUrl) return;
        HistoryManager.saveItem({
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 6),
            url: imageUrl,
            prompt: (concept.title || 'Paleta') + (baseColor ? ' · ' + baseColor : ''),
            aspectRatio: selectedAR,
            size: selectedRes + 'px',
            model: selectedModel,
            palette: Array.isArray(concept.palette) ? concept.palette : [],
            font: concept.font || null,
            style: { mode: currentMode },
            createdAt: Date.now()
        });
        loadAndRenderHistory();
    }

    function deleteHistoryItem(id) {
        if (confirm('¿Eliminar esta imagen del historial?')) {
            HistoryManager.deleteItem(id).then(function () { loadAndRenderHistory(); });
        }
    }

    function clearAllHistory() {
        if (confirm('¿Eliminar todo el historial?')) {
            HistoryManager.clearAll().then(function () { loadAndRenderHistory(); });
        }
    }

    function loadAndRenderHistory() {
        HistoryManager.loadAll().then(function (items) {
            var grid = document.getElementById('history-grid');
            var title = document.getElementById('history-title');
            var empty = document.getElementById('history-empty');
            var clearBtn = document.getElementById('history-clear-btn');
            if (!grid) return;
            var validItems = (items || []).filter(function (item) {
                return item.url || item.imageUrl || (item.data && (item.data.url || item.data.dataUrl));
            });
            grid.innerHTML = '';
            if (!validItems.length) {
                if (title) title.style.display = 'none';
                if (clearBtn) clearBtn.style.display = 'none';
                if (empty) empty.style.display = 'block';
                return;
            }
            if (title) title.style.display = 'block';
            if (clearBtn) {
                clearBtn.style.display = 'block';
                clearBtn.onclick = clearAllHistory;
            }
            if (empty) empty.style.display = 'none';

            validItems.forEach(function (item) {
                var src = item.url || item.imageUrl || (item.data && (item.data.url || item.data.dataUrl)) || '';
                var card = document.createElement('div');
                card.className = 'history-item-wrap';

                var img = document.createElement('img');
                img.src = src;
                img.alt = 'Generación guardada';
                img.addEventListener('click', function () { openViewer(src, 'Historial'); });

                var downloadBtn = document.createElement('button');
                downloadBtn.type = 'button';
                downloadBtn.className = 'btn-square btn-download';
                downloadBtn.title = 'Descargar';
                downloadBtn.setAttribute('aria-label', 'Descargar generación');
                downloadBtn.textContent = '↓';
                downloadBtn.addEventListener('click', function (event) {
                    event.stopPropagation();
                    downloadImage(src, 'generacion_' + item.id + '.jpg');
                });

                var deleteBtn = document.createElement('button');
                deleteBtn.type = 'button';
                deleteBtn.className = 'btn-square btn-delete';
                deleteBtn.title = 'Eliminar';
                deleteBtn.setAttribute('aria-label', 'Eliminar generación');
                deleteBtn.textContent = '×';
                deleteBtn.addEventListener('click', function (event) {
                    event.stopPropagation();
                    deleteHistoryItem(item.id);
                });

                var date = document.createElement('span');
                date.className = 'history-date';
                date.textContent = new Date(item.createdAt || Date.now()).toLocaleString('es-ES');

                card.append(img, downloadBtn, deleteBtn, date);
                grid.appendChild(card);
            });
        });
    }

    // Exponer función de borrado para onclick inline
    window._deleteHistoryItem = deleteHistoryItem;

    // Cargar historial al iniciar
    HistoryManager.init().then(function () { loadAndRenderHistory(); });

    setInputMode('image');
});
