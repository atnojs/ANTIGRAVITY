document.addEventListener('DOMContentLoaded', () => {
    // ===== STATE =====
    // Inicializamos con estructura completa para evitar errores de "undefined"
    let appData = {
        background: '',
        panels: [],
        tools: []
    };
    let isEditable = false;
    let currentPassword = '';
    let isDragging = false;
    // Nº de elementos que había al cargar: sirve para avisar si un guardado va a
    // dejar el panel completamente vacío (típico síntoma de haber cargado mal).
    let loadedItemCount = 0;
    // Fecha del último guardado que declara el servidor (o "ahora" tras guardar).
    let lastUpdated = '';
    // Filtro local de la interfaz (no afecta a Google ni al estado guardado).
    let filterQuery = '';

    // ===== DOM ELEMENTS =====
    const panelsContainer = document.getElementById('panels-container');
    const tilesGrid = document.getElementById('tiles-grid');
    const editModeBtn = document.getElementById('edit-mode-btn');
    const addItemBtn = document.getElementById('add-item-btn');
    const addPanelBtn = document.getElementById('add-panel-btn');

    // Resumen, reloj y filtro
    const clockEl = document.getElementById('clock');
    const dateEl = document.getElementById('date');
    const statPanelsEl = document.getElementById('stat-panels');
    const statLinksEl = document.getElementById('stat-links');
    const panelCountEl = document.getElementById('panel-count');
    const linkCountEl = document.getElementById('link-count');
    const lastSavedEl = document.getElementById('last-saved');
    const filterInput = document.getElementById('filter-input');
    const filterClear = document.getElementById('filter-clear');
    const filterEmpty = document.getElementById('filter-empty');
    const directSection = document.getElementById('direct-section');
    const loadError = document.getElementById('load-error');
    const saveStatusEl = document.getElementById('save-status');
    const editDoneBtn = document.getElementById('edit-done-btn');

    // Password Modal
    const passwordModal = document.getElementById('password-modal');
    const passwordInput = document.getElementById('admin-password-input');
    const submitPasswordBtn = document.getElementById('submit-password-btn');
    const cancelPasswordBtn = document.getElementById('cancel-password-btn');
    const passwordForm = document.getElementById('password-form');

    // Item Form Modal
    const formModal = document.getElementById('form-modal');
    const formTitle = document.getElementById('form-title');
    const editingIdInput = document.getElementById('editing-id');
    const editingPanelIdInput = document.getElementById('editing-panel-id');
    const formTitleInput = document.getElementById('form-title-input');
    const formUrlInput = document.getElementById('form-url-input');
    const formDescInput = document.getElementById('form-desc-input');
    const formIconInput = document.getElementById('form-icon-input');
    const formSaveBtn = document.getElementById('form-save-btn');
    const formCancelBtn = document.getElementById('form-cancel-btn');

    // Panel Form Modal
    const panelFormModal = document.getElementById('panel-form-modal');
    const panelFormTitle = document.getElementById('panel-form-title');
    const editingPanelIdFormInput = document.getElementById('editing-panel-id-form');
    const panelFormTitleInput = document.getElementById('panel-form-title-input');
    const panelFormSaveBtn = document.getElementById('panel-form-save-btn');
    const panelFormCancelBtn = document.getElementById('panel-form-cancel-btn');

    // Copies Modal
    const copiasBtn = document.getElementById('copias-btn');
    const copiasModal = document.getElementById('copias-modal');
    const copiasList = document.getElementById('copias-list');
    const copiasCloseBtn = document.getElementById('copias-close-btn');



    // ===== BACKEND INTERACTION (FIXED) =====
    async function loadState() {
        try {
            const response = await fetch('load_state.php?t=' + Date.now());
            const data = await response.json();

            if (!data || !Array.isArray(data.columns)) {
                throw new Error('El servidor no devolvió un panel válido');
            }

            const loadedTools = data?.columns?.[0]?.tools || [];
            const panels = [];
            const standaloneTools = [];

            // Reconstruir paneles y herramientas sueltas
            loadedTools.forEach(item => {
                if (item.isPanelHeader) {
                    panels.push({
                        id: item.id,
                        title: item.name,
                        isOpen: false, // Siempre cerrados al inicio
                        tools: item.tools || []
                    });
                } else {
                    standaloneTools.push(item);
                }
            });

            // CORRECCIÓN IMPORTANTE: Preservar background y estructura
            appData = {
                background: data.background || '',
                panels: panels,
                tools: standaloneTools
            };

            lastUpdated = data.ultima_actualizacion || '';
            loadedItemCount = panels.length + standaloneTools.length;
            if (loadError) loadError.hidden = true;
            document.body.classList.remove('load-failed');

        } catch (e) {
            console.error("Error al cargar el estado:", e);
            // Fallback seguro
            appData = { background: '', panels: [], tools: [] };
            lastUpdated = '';
            if (loadError) loadError.hidden = false;
            document.body.classList.add('load-failed');
        }
        render();
    }

    function setSaveStatus(estado) {
        if (!saveStatusEl) return;
        const textos = {
            idle: 'Sin cambios',
            saving: 'Guardando…',
            saved: 'Guardado',
            error: 'Error al guardar'
        };
        saveStatusEl.textContent = textos[estado] || textos.idle;
        saveStatusEl.dataset.state = estado;
    }

    async function saveState() {
        // Permitimos guardar si estamos editando
        if (!isEditable) return;

        setSaveStatus('saving');

        try {
            const unifiedTools = [];

            // 1. Añadir Paneles (como items especiales que contienen sus herramientas)
            (appData.panels || []).forEach(panel => {
                unifiedTools.push({
                    id: panel.id,
                    name: panel.title,
                    isPanelHeader: true,
                    // Guardamos una copia limpia de las herramientas del panel
                    tools: panel.tools || []
                });
            });

            // 2. Añadir Herramientas sueltas
            unifiedTools.push(...(appData.tools || []));

            // Un guardado vacío sobre un panel con contenido suele ser señal de
            // que el estado no se cargó bien: mejor preguntar antes de perderlo.
            if (unifiedTools.length === 0 && loadedItemCount > 0) {
                const seguir = confirm(
                    'El panel se va a guardar COMPLETAMENTE VACÍO y había ' + loadedItemCount +
                    ' elementos.\n\n¿Seguro que quieres continuar?'
                );
                if (!seguir) { setSaveStatus('idle'); return; }            }

            // Construir payload compatible con el backend
            const payload = {
                // La clave la valida el PHP (variable de entorno del .htaccess).
                password: currentPassword,
                background: appData.background || '',
                columns: [{
                    title: "Panel",
                    tools: unifiedTools
                }]
            };

            const response = await fetch('guardar_cambios.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

            const result = await response.json();
            if (!result.success) {
                console.error('Error del servidor:', result);
                setSaveStatus('error');
                alert(`Error al guardar: ${result.error || 'Desconocido'}`);
            } else {
                lastUpdated = 'ahora';
                setSaveStatus('saved');
                actualizarResumen();
                if (result.aviso) {
                    console.warn(result.aviso);
                    alert(result.aviso);
                }
            }
        } catch (e) {
            console.error("Error crítico en saveState:", e);
            setSaveStatus('error');
            alert("Error de conexión al guardar los cambios.");
        }
    }

    // ===== RENDER FUNCTION =====
    function formatearResumenFecha(fecha) {
        if (!fecha) return 'Sin guardar';
        if (fecha === 'ahora') return 'Guardado ahora mismo';
        return 'Actualizado ' + formatearFecha(fecha);
    }

    function actualizarResumen() {
        const paneles = (appData.panels || []).length;
        const enlaces = (appData.tools || []).length +
            (appData.panels || []).reduce((total, panel) => total + (panel.tools || []).length, 0);

        if (statPanelsEl) statPanelsEl.textContent = String(paneles);
        if (statLinksEl) statLinksEl.textContent = String(enlaces);
        if (panelCountEl) panelCountEl.textContent = String(paneles);
        if (linkCountEl) linkCountEl.textContent = String((appData.tools || []).length);
        if (lastSavedEl) lastSavedEl.textContent = formatearResumenFecha(lastUpdated);
    }

    function normalizarTexto(texto) {
        return String(texto || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function aplicarFiltro() {
        if (!filterInput) return;
        filterQuery = normalizarTexto(filterInput.value.trim());
        const hayFiltro = filterQuery.length > 0;

        document.body.classList.toggle('filtering', hayFiltro);
        if (filterClear) filterClear.hidden = !hayFiltro;

        let panelesVisibles = 0;
        document.querySelectorAll('#panels-container .panel').forEach(panel => {
            const titulo = normalizarTexto(panel.querySelector('.panel-title')?.textContent);
            const coincideTitulo = hayFiltro && titulo.includes(filterQuery);
            let algunEnlace = false;

            panel.querySelectorAll('.tile-wrap').forEach(tile => {
                const coincide = !hayFiltro || coincideTitulo ||
                    normalizarTexto(tile.textContent).includes(filterQuery);
                tile.classList.toggle('is-filtered-out', !coincide);
                if (coincide) algunEnlace = true;
            });

            const coincidePanel = !hayFiltro || coincideTitulo || algunEnlace;
            panel.classList.toggle('is-filtered-out', !coincidePanel);
            panel.classList.toggle('search-open', hayFiltro && coincidePanel);
            if (coincidePanel) panelesVisibles++;
        });

        let enlacesVisibles = 0;
        document.querySelectorAll('#tiles-grid > .tile-wrap').forEach(tile => {
            const coincide = !hayFiltro || normalizarTexto(tile.textContent).includes(filterQuery);
            tile.classList.toggle('is-filtered-out', !coincide);
            if (coincide) enlacesVisibles++;
        });

        const sinResultados = hayFiltro && panelesVisibles === 0 && enlacesVisibles === 0;

        // No ocultamos la sección de espacios: dentro vive el filtro.
        // Si no hay espacios, el mensaje explica dónde están los resultados.
        if (directSection) {
            directSection.hidden = hayFiltro && enlacesVisibles === 0;
        }
        if (filterEmpty) {
            if (hayFiltro && panelesVisibles === 0) {
                filterEmpty.hidden = false;
                filterEmpty.textContent = sinResultados
                    ? 'Sin resultados. Prueba con otra palabra.'
                    : 'Ningún espacio coincide. Los resultados están en Accesos directos.';
            } else {
                filterEmpty.hidden = true;
            }
        }
    }

    function render() {
        panelsContainer.innerHTML = '';
        tilesGrid.innerHTML = '';

        // Render panels: los abiertos van primero para no dejar huecos en la rejilla.
        const panelesOrdenados = [...(appData.panels || [])].sort(
            (a, b) => Number(Boolean(b.isOpen)) - Number(Boolean(a.isOpen))
        );
        panelesOrdenados.forEach(panel => {
            const panelEl = createPanelElement(panel);
            panelsContainer.appendChild(panelEl);
        });

        // Render standalone tools
        (appData.tools || []).forEach(app => {
            const cardWrapper = createTileCardElement(app, appData.tools);
            tilesGrid.appendChild(cardWrapper);
        });

        attach3DTilt('.tile-wrap .tile-card');
        document.body.classList.toggle('edit-mode', isEditable);
        editModeBtn.textContent = isEditable ? 'Finalizar' : 'Editar';
        editModeBtn.classList.toggle('active', isEditable);
        editModeBtn.setAttribute('aria-pressed', String(isEditable));
        actualizarResumen();
        aplicarFiltro();
    }

    function createPanelElement(panel) {
        const panelEl = document.createElement('div');
        panelEl.className = `panel ${panel.isOpen ? '' : 'closed'}`;
        panelEl.dataset.id = panel.id;

        const totalEnlaces = (panel.tools || []).length;
        const letraPanel = (panel.title || '?').trim().charAt(0).toUpperCase() || '·';
        panelEl.dataset.letter = letraPanel;

        const header = document.createElement('div');
        header.className = 'panel-header';
        header.tabIndex = 0;
        header.setAttribute('role', 'button');

        const identity = document.createElement('div');
        identity.className = 'panel-identity';

        const monogram = document.createElement('span');
        monogram.className = 'panel-monogram';
        monogram.setAttribute('aria-hidden', 'true');
        monogram.textContent = letraPanel;

        const heading = document.createElement('div');
        heading.className = 'panel-heading';

        const title = document.createElement('h3');
        title.className = 'panel-title';
        title.textContent = panel.title;

        const meta = document.createElement('span');
        meta.className = 'panel-meta';
        meta.textContent = totalEnlaces === 1 ? '1 enlace' : `${totalEnlaces} enlaces`;

        heading.appendChild(title);
        heading.appendChild(meta);
        identity.appendChild(monogram);
        identity.appendChild(heading);
        header.appendChild(identity);

        const toggle = document.createElement('span');
        toggle.className = 'panel-toggle';
        toggle.setAttribute('aria-hidden', 'true');

        const toggleIcon = document.createElement('i');
        toggleIcon.className = 'panel-toggle-icon fa-solid fa-chevron-down';
        toggle.appendChild(toggleIcon);

        let editButtons = null;

        if (isEditable) {
            editButtons = document.createElement('div');
            editButtons.className = 'panel-edit-buttons';
            editButtons.innerHTML = `
                <button type="button" aria-label="Añadir enlace a ${panel.title}" title="Añadir Enlace"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
                <button type="button" aria-label="Editar panel ${panel.title}" title="Editar Panel"><i class="fa-solid fa-pencil" aria-hidden="true"></i></button>
                <button type="button" aria-label="Eliminar panel ${panel.title}" title="Eliminar Panel"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
            `;
            // Detener propagación para no abrir/cerrar el panel al hacer clic en botones
            const btnAdd = editButtons.querySelector('[title="Añadir Enlace"]');
            const btnEdit = editButtons.querySelector('[title="Editar Panel"]');
            const btnDel = editButtons.querySelector('[title="Eliminar Panel"]');

            btnAdd.addEventListener('click', (e) => { e.stopPropagation(); openFormForAdd(panel.id); });
            btnEdit.addEventListener('click', (e) => { e.stopPropagation(); openPanelFormForEdit(panel); });
            btnDel.addEventListener('click', (e) => { e.stopPropagation(); deletePanel(panel.id); });
        }

        header.appendChild(toggle);

        // Muestra de iconos del espacio (solo en la tarjeta cerrada)
        const preview = document.createElement('div');
        preview.className = 'panel-preview';
        preview.setAttribute('aria-hidden', 'true');

        (panel.tools || []).slice(0, 4).forEach(tool => {
            const chip = document.createElement('span');
            chip.className = 'panel-preview-icon';
            chip.innerHTML = processIconHtml(tool.iconHtml);
            const chipImg = chip.querySelector('img');
            if (chipImg) {
                chipImg.alt = '';
                chipImg.loading = 'lazy';
                chipImg.decoding = 'async';
                let aplicado = false;
                const fallback = () => {
                    if (aplicado) return;
                    aplicado = true;
                    const letra = (tool.name || '?').trim().charAt(0).toUpperCase() || '·';
                    const letraEl = document.createElement('span');
                    letraEl.className = 'panel-preview-letter';
                    letraEl.dataset.letter = letra;
                    chip.replaceChildren(letraEl);
                };
                chipImg.addEventListener('error', fallback, { once: true });
                if (chipImg.complete && chipImg.naturalWidth === 0) fallback();
            }
            preview.appendChild(chip);
        });

        if (totalEnlaces > 4) {
            const more = document.createElement('span');
            more.className = 'panel-preview-more';
            more.textContent = `+${totalEnlaces - 4}`;
            preview.appendChild(more);
        }

        if (totalEnlaces > 0) {
            header.appendChild(preview);
        }

        const actualizarAria = () => {
            header.setAttribute('aria-expanded', String(Boolean(panel.isOpen)));
        };

        const alternarPanel = () => {
            panel.isOpen = !panel.isOpen;
            const abriendo = panel.isOpen;
            const panelId = panel.id;

            // Los paneles abiertos se dibujan primero para que la fila completa
            // no deje un hueco enorme a su alrededor.
            render();

            const nuevoPanel = Array.from(panelsContainer.querySelectorAll('.panel'))
                .find(el => el.dataset.id === String(panelId));
            if (nuevoPanel) {
                const nuevoHeader = nuevoPanel.querySelector('.panel-header');
                if (nuevoHeader) nuevoHeader.focus({ preventScroll: true });
                if (abriendo) {
                    const suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                    requestAnimationFrame(() => {
                        nuevoPanel.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
                    });
                }
            }
        };

        actualizarAria();

        header.addEventListener('click', alternarPanel);
        header.addEventListener('keydown', (e) => {
            if (e.target.closest('button')) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                alternarPanel();
            }
        });

        const content = document.createElement('div');
        content.className = 'panel-content';
        content.id = 'panel-content-' + String(panel.id || 'panel').replace(/[^\w-]/g, '_');
        header.setAttribute('aria-controls', content.id);

        (panel.tools || []).forEach(app => {
            const cardWrapper = createTileCardElement(app, panel.tools);
            content.appendChild(cardWrapper);
        });

        panelEl.appendChild(header);
        if (editButtons) panelEl.appendChild(editButtons);
        panelEl.appendChild(content);
        return panelEl;
    }

    // Helper: Convierte URL de imagen a etiqueta img si es necesario
    function processIconHtml(iconInput) {
        if (!iconInput || !String(iconInput).trim()) return '<i class="fa-solid fa-globe"></i>';

        const trimmed = String(iconInput).trim();

        // Un resto de extensión suelta (".webp") no es un icono: evitamos un 404.
        if (trimmed.startsWith('.')) return '<i class="fa-solid fa-globe"></i>';

        // Si ya es HTML (contiene < ), lo dejamos como está
        if (trimmed.includes('<')) {
            return trimmed;
        }

        // Si parece una URL de imagen, la convertimos a <img>
        const isUrl = trimmed.match(/^(https?:\/\/|www\.|\/)/i) ||
            trimmed.match(/\.(png|jpg|jpeg|gif|svg|webp|ico)$/i);

        if (isUrl) {
            // Asegurar que tiene protocolo
            let url = trimmed;
            if (url.startsWith('www.')) {
                url = 'https://' + url;
            }
            return `<img src="${url}" alt="" loading="lazy" decoding="async" />`;
        }

        // Si no es nada reconocido, lo tratamos como clase de FontAwesome
        return trimmed;
    }

    function createTileCardElement(app, sourceArray) {
        const wrapper = document.createElement('div');
        wrapper.className = 'tile-wrap';

        const card = document.createElement('a');
        card.className = 'tile-card';
        // En modo edición desactivamos el link real
        card.href = isEditable ? 'javascript:void(0)' : app.websiteUrl;
        if (!isEditable) {
            card.target = '_blank';
            card.rel = 'noopener';
        }
        card.dataset.id = app.id;

        // Dominio legible para dar contexto sin ruido
        let domain = '';
        try {
            domain = new URL(app.websiteUrl, window.location.href).hostname.replace(/^www\./i, '');
        } catch (e) {
            domain = '';
        }

        // Icono de fondo decorativo (se agranda y rota en hover)
        const bgIconHtml = processIconHtml(app.iconHtml);

        card.innerHTML = `
            <div class="bg-icon" aria-hidden="true">${bgIconHtml}</div>
            <div class="tile-head">
                <div class="tile-icon" aria-hidden="true">${bgIconHtml}</div>
                <div class="tile-copy">
                    <div class="tile-title">${app.name}</div>
                    ${domain ? `<span class="tile-domain">${domain}</span>` : ''}
                </div>
            </div>
            <div class="tile-desc">${app.briefDescription || ''}</div>
        `;

        // Los iconos son pequeños, pero no deben bloquear la carga ni romper el layout.
        card.querySelectorAll('img').forEach(img => {
            img.loading = 'lazy';
            img.decoding = 'async';
            if (!img.hasAttribute('alt')) img.alt = '';
            let aplicado = false;
            const fallback = () => {
                if (aplicado) return;
                aplicado = true;
                const contenedor = img.parentElement;
                if (contenedor && contenedor.classList.contains('tile-icon')) {
                    contenedor.innerHTML = '<i class="fa-solid fa-globe" aria-hidden="true"></i>';
                } else if (contenedor && contenedor.classList.contains('bg-icon')) {
                    contenedor.innerHTML = '<i class="fa-solid fa-globe" aria-hidden="true"></i>';
                } else {
                    img.style.visibility = 'hidden';
                }
            };
            img.addEventListener('error', fallback, { once: true });
            if (img.complete && img.naturalWidth === 0) fallback();
        });

        if (isEditable) {
            wrapper.draggable = true;

            const editButtons = document.createElement('div');
            editButtons.className = 'item-edit-buttons';
            editButtons.innerHTML = `
                <button type="button" class="edit-btn" aria-label="Editar ${app.name}" title="Editar"><i class="fa-solid fa-pencil" aria-hidden="true"></i></button>
                <button type="button" class="delete-btn" aria-label="Eliminar ${app.name}" title="Eliminar"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
            `;
            card.appendChild(editButtons);

            editButtons.querySelector('.edit-btn').addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                openFormForEdit(app, sourceArray);
            });
            editButtons.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                deleteItem(app.id, sourceArray);
            });

            // Eventos Drag & Drop
            wrapper.addEventListener('dragstart', e => {
                e.stopPropagation();
                isDragging = true;
                e.dataTransfer.setData('text/plain', app.id);
                // Delay para estilo visual
                setTimeout(() => wrapper.querySelector('.tile-card').classList.add('dragging'), 0);
            });

            wrapper.addEventListener('dragend', e => {
                e.stopPropagation();
                isDragging = false;
                document.querySelectorAll('.dragging, .drop-target').forEach(el => el.classList.remove('dragging', 'drop-target'));
            });

            wrapper.addEventListener('dragover', e => {
                e.preventDefault();
                e.stopPropagation();
                if (document.querySelector('.dragging')) {
                    wrapper.querySelector('.tile-card').classList.add('drop-target');
                }
            });

            wrapper.addEventListener('dragleave', e => {
                e.stopPropagation();
                wrapper.querySelector('.tile-card').classList.remove('drop-target');
            });

            wrapper.addEventListener('drop', e => {
                e.preventDefault();
                e.stopPropagation();
                wrapper.querySelector('.tile-card').classList.remove('drop-target');

                const draggedId = e.dataTransfer.getData('text/plain');
                if (draggedId === app.id) return;

                // Buscar índices en el array origen (sourceArray)
                const fromIndex = sourceArray.findIndex(t => t.id === draggedId);
                const toIndex = sourceArray.findIndex(t => t.id === app.id);

                if (fromIndex > -1 && toIndex > -1) {
                    const [movedItem] = sourceArray.splice(fromIndex, 1);
                    sourceArray.splice(toIndex, 0, movedItem);
                    render();
                    saveState();
                }
            });
        }
        wrapper.appendChild(card);
        return wrapper;
    }

    // ===== EDIT MODE & PASSWORD =====
    function setEditMode(enabled) {
        isEditable = enabled;
        setSaveStatus('idle');
        render();
    }
    editModeBtn.addEventListener('click', () => {
        if (isEditable) { setEditMode(false); }
        else { passwordInput.value = ''; passwordModal.style.display = 'flex'; passwordInput.focus(); }
    });
    submitPasswordBtn.addEventListener('click', async () => {
        const pass = passwordInput.value;
        if (!pass) return;
        const fd = new FormData(); fd.append('password', pass);
        try {
            const r = await fetch('validar_password.php', { method: 'POST', body: fd });
            const res = await r.json();
            if (res.success) { currentPassword = pass; passwordModal.style.display = 'none'; setEditMode(true); }
            else { alert('Contraseña incorrecta.'); }
        } catch (e) { alert('Error de validación.'); }
    });
    if (passwordForm) {
        passwordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitPasswordBtn.click();
        });
    }
    passwordInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitPasswordBtn.click();
        }
    });
    cancelPasswordBtn.addEventListener('click', () => passwordModal.style.display = 'none');

    // ===== ITEM FORM LOGIC (FIXED) =====
    function openFormForAdd(panelId = null) {
        formTitle.textContent = 'Añadir Enlace';
        editingIdInput.value = '';
        editingPanelIdInput.value = panelId || '';
        formTitleInput.value = '';
        formUrlInput.value = '';
        formDescInput.value = '';
        formIconInput.value = '<i class="fa-solid fa-link"></i>';
        formModal.style.display = 'flex';
        formTitleInput.focus();
    }

    function openFormForEdit(app, sourceArray) {
        // Encontrar a qué panel pertenece para el input hidden, o vacío si es root
        let panelId = '';
        const parentPanel = appData.panels.find(p => p.tools === sourceArray);
        if (parentPanel) panelId = parentPanel.id;

        formTitle.textContent = 'Editar Enlace';
        editingIdInput.value = app.id;
        editingPanelIdInput.value = panelId;

        formTitleInput.value = app.name;
        formUrlInput.value = app.websiteUrl;
        formDescInput.value = app.briefDescription;
        formIconInput.value = app.iconHtml;
        formModal.style.display = 'flex';
    }

    formSaveBtn.addEventListener('click', () => {
        const id = editingIdInput.value || `tool_${Date.now()}`;
        const panelId = editingPanelIdInput.value; // Puede ser string vacío

        const newData = {
            id,
            name: formTitleInput.value.trim(),
            websiteUrl: formUrlInput.value.trim(),
            briefDescription: formDescInput.value.trim(),
            iconHtml: formIconInput.value.trim(),
            tags: [],
            timestampAdded: Date.now()
        };

        if (!newData.name || !newData.websiteUrl) {
            alert('El título y la URL son obligatorios.');
            return;
        }

        let targetArray;
        if (panelId) {
            const panel = appData.panels.find(p => p.id === panelId);
            if (panel) {
                targetArray = panel.tools;
            } else {
                console.error("Panel ID no encontrado:", panelId);
                // Si falla, podrías decidir meterlo en tools generales o abortar
                alert("Error: El panel destino no existe.");
                return;
            }
        } else {
            targetArray = appData.tools;
        }

        const existingIndex = targetArray.findIndex(t => t.id === id);
        if (existingIndex > -1) {
            targetArray[existingIndex] = { ...targetArray[existingIndex], ...newData };
        } else {
            targetArray.push(newData);
        }

        formModal.style.display = 'none';
        render();
        saveState();
    });

    formCancelBtn.addEventListener('click', () => formModal.style.display = 'none');
    addItemBtn.addEventListener('click', () => openFormForAdd(null));

    // ===== PANEL FORM LOGIC =====
    function openPanelFormForAdd() {
        panelFormTitle.textContent = 'Añadir Panel';
        editingPanelIdFormInput.value = '';
        panelFormTitleInput.value = '';
        panelFormModal.style.display = 'flex';
        panelFormTitleInput.focus();
    }

    function openPanelFormForEdit(panel) {
        panelFormTitle.textContent = 'Editar Panel';
        editingPanelIdFormInput.value = panel.id;
        panelFormTitleInput.value = panel.title;
        panelFormModal.style.display = 'flex';
    }

    panelFormSaveBtn.addEventListener('click', () => {
        const id = editingPanelIdFormInput.value || `panel_${Date.now()}`;
        const title = panelFormTitleInput.value.trim();
        if (!title) { alert('El título del panel es obligatorio.'); return; }

        const existingPanel = appData.panels.find(p => p.id === id);
        if (existingPanel) {
            existingPanel.title = title;
        } else {
            appData.panels.push({ id, title, isOpen: true, tools: [] }); // isOpen true al crear para verlo
        }
        panelFormModal.style.display = 'none';
        render();
        saveState();
    });

    panelFormCancelBtn.addEventListener('click', () => panelFormModal.style.display = 'none');
    addPanelBtn.addEventListener('click', openPanelFormForAdd);

    // ===== COPIES / HISTORIAL DEL SERVIDOR =====
    // Cada guardado deja una copia en copias_estado_nueva_pestaña/ (fuera de Git,
    // así ningún despliegue la sobrescribe). Aquí se listan y se restauran.
    function formatearFecha(fecha) {
        const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(fecha || '');
        if (!m) return fecha || 'Sin fecha';
        const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
            'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        const mes = meses[Number(m[2]) - 1] || m[2];
        return `${Number(m[3])} de ${mes} de ${m[1]}, ${m[4]}:${m[5]}`;
    }

    async function cargarCopias() {
        copiasList.innerHTML = '<p class="copias-empty">Cargando copias…</p>';
        try {
            const r = await fetch('load_state.php?copias=1&t=' + Date.now());
            const data = await r.json();

            if (!data || !data.success || !Array.isArray(data.copias) || data.copias.length === 0) {
                copiasList.innerHTML = '<p class="copias-empty">Todavía no hay copias guardadas.</p>';
                return;
            }

            copiasList.innerHTML = '';
            data.copias.forEach(copia => {
                const item = document.createElement('div');
                item.className = 'copia-item' + (copia.actual ? ' actual' : '');

                const info = document.createElement('div');
                info.className = 'copia-info';

                const fecha = document.createElement('span');
                fecha.className = 'copia-fecha';
                fecha.textContent = formatearFecha(copia.fecha) + (copia.actual ? ' · en uso' : '');

                const detalle = document.createElement('span');
                detalle.className = 'copia-detalle';
                const nombres = Array.isArray(copia.nombres) ? copia.nombres.filter(Boolean) : [];
                detalle.textContent = `${copia.paneles} paneles · ${copia.enlaces} enlaces`
                    + (nombres.length ? ' — ' + nombres.join(', ') : '');

                info.appendChild(fecha);
                info.appendChild(detalle);

                const boton = document.createElement('button');
                boton.className = 'copia-restaurar';
                boton.textContent = copia.actual ? 'En uso' : 'Restaurar';
                boton.disabled = Boolean(copia.actual);
                boton.addEventListener('click', () => restaurarCopia(copia, boton));

                item.appendChild(info);
                item.appendChild(boton);
                copiasList.appendChild(item);
            });
        } catch (e) {
            console.error('Error al cargar las copias:', e);
            copiasList.innerHTML = '<p class="copias-empty">No se pudieron cargar las copias.</p>';
        }
    }

    async function restaurarCopia(copia, boton) {
        const confirmado = confirm(
            `¿Restaurar la copia del ${formatearFecha(copia.fecha)}?\n\n` +
            'El panel se sustituirá por esa copia. El estado actual también se guarda ' +
            'como copia nueva, así que siempre podrás volver atrás.'
        );
        if (!confirmado) return;

        const textoOriginal = boton.textContent;
        boton.disabled = true;
        boton.textContent = 'Restaurando…';

        try {
            // La copia es un fichero público dentro de la carpeta de copias.
            const r = await fetch(encodeURI('copias_estado_nueva_pestaña/' + copia.archivo) + '?t=' + Date.now());
            const datos = await r.json();
            if (!datos || !Array.isArray(datos.columns)) {
                throw new Error('la copia no tiene un formato válido');
            }

            const response = await fetch('guardar_cambios.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    password: currentPassword,
                    background: datos.background || '',
                    columns: datos.columns
                })
            });

            if (!response.ok) throw new Error(`error HTTP ${response.status}`);

            const result = await response.json();
            if (!result.success) throw new Error(result.error || 'el servidor rechazó la restauración');

            copiasModal.style.display = 'none';
            await loadState();
            alert('Copia restaurada correctamente.');
        } catch (e) {
            console.error('Error al restaurar la copia:', e);
            boton.disabled = false;
            boton.textContent = textoOriginal;
            alert('No se pudo restaurar la copia: ' + e.message);
        }
    }

    // Si el navegador aún tiene cacheado un index.html antiguo (sin el botón) el
    // resto de la app debe seguir funcionando igual.
    if (copiasBtn && copiasModal && copiasList && copiasCloseBtn) {
        copiasBtn.addEventListener('click', () => {
            copiasModal.style.display = 'flex';
            cargarCopias();
        });
        copiasCloseBtn.addEventListener('click', () => copiasModal.style.display = 'none');
    }


    // ===== DELETE LOGIC =====
    function deleteItem(id, sourceArray) {
        if (confirm('¿Estás seguro de que quieres eliminar este enlace?')) {
            const index = sourceArray.findIndex(t => t.id === id);
            if (index > -1) {
                sourceArray.splice(index, 1);
                render();
                saveState();
            }
        }
    }

    function deletePanel(panelId) {
        if (confirm('¿Seguro que quieres eliminar este panel? Los enlaces dentro se moverán a la lista principal.')) {
            const panelIndex = appData.panels.findIndex(p => p.id === panelId);
            if (panelIndex > -1) {
                const [panel] = appData.panels.splice(panelIndex, 1);
                // Mover herramientas del panel a la lista principal (al principio)
                appData.tools.unshift(...(panel.tools || []));
                render();
                saveState();
            }
        }
    }

    // ===== 3D TILT EFFECT =====
    function attach3DTilt(selector) {
        // Solo aplicar si no es móvil y el usuario no pide menos movimiento
        if (window.innerWidth < 768) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        document.querySelectorAll(selector).forEach(card => {
            const parent = card.parentElement; // .tile-wrap
            const max = 8;
            const reset = () => { card.style.transform = `rotateX(0deg) rotateY(0deg) translateZ(0)`; };

            parent.addEventListener('mousemove', (e) => {
                if (isDragging) return;
                const rect = parent.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;
                const rotY = (px - .5) * (max * 2);
                const rotX = -(py - .5) * (max * 2);
                card.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(8px)`;
            });
            parent.addEventListener('mouseleave', reset);
        });
    }

    // ===== AUTO-SCROLL ON DRAG =====
    document.addEventListener('dragover', (e) => {
        if (!isDragging) return;
        const scrollZone = 80, scrollSpeed = 15;
        if (e.clientY < scrollZone) { window.scrollBy(0, -scrollSpeed); }
        else if (e.clientY > window.innerHeight - scrollZone) { window.scrollBy(0, scrollSpeed); }
    });

    // ===== GOOGLE SEARCH & LENS =====
    const googleForm = document.getElementById('google-form');
    const searchInput = googleForm ? googleForm.querySelector('input[name="q"]') : null;
    const lensBtn = document.getElementById('lens-btn');
    const voiceBtn = document.getElementById('voice-btn');

    if (lensBtn) {
        lensBtn.addEventListener('click', () => {
            window.open('https://lens.google.com/upload?hl=es', '_blank', 'noopener');
        });
    }

    // Robust Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recog = SpeechRecognition ? new SpeechRecognition() : null;

    if (recog && voiceBtn && searchInput) {
        recog.lang = 'es-ES';
        recog.continuous = false;
        recog.interimResults = false;

        recog.onstart = () => {
            voiceBtn.classList.add('recording');
            searchInput.placeholder = 'Escuchando...';
        };

        recog.onresult = (e) => {
            const transcript = e.results[0][0].transcript;
            searchInput.value = transcript;
            if (googleForm) googleForm.submit();
        };

        recog.onerror = (e) => {
            console.error('Speech recognition error:', e.error);
            stopRecording();
        };

        recog.onend = () => {
            stopRecording();
        };

        function stopRecording() {
            voiceBtn.classList.remove('recording');
            searchInput.placeholder = 'Escribe una búsqueda…';
        }

        voiceBtn.addEventListener('click', () => {
            try {
                recog.start();
            } catch (err) {
                console.warn('Recognition already started or error:', err);
            }
        });
    } else if (voiceBtn) {
        voiceBtn.title = "Búsqueda por voz no soportada en este navegador";
        voiceBtn.style.opacity = '0.3';
        voiceBtn.style.cursor = 'not-allowed';
    }

    // ===== RELOJ Y FECHA =====
    const formatoHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
    const formatoFecha = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    function actualizarReloj() {
        const ahora = new Date();
        if (clockEl) clockEl.textContent = formatoHora.format(ahora);
        if (dateEl) {
            const texto = formatoFecha.format(ahora);
            dateEl.textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
        }
    }

    actualizarReloj();
    setInterval(actualizarReloj, 30000);

    // ===== FILTRO LOCAL =====
    if (filterInput) {
        filterInput.addEventListener('input', aplicarFiltro);
        filterInput.addEventListener('search', aplicarFiltro);
    }

    if (filterClear) {
        filterClear.addEventListener('click', () => {
            if (filterInput) {
                filterInput.value = '';
                aplicarFiltro();
                filterInput.focus();
            }
        });
    }

    // ===== SALIR DEL MODO EDICIÓN =====
    if (editDoneBtn) {
        editDoneBtn.addEventListener('click', () => {
            if (isEditable) {
                editModeBtn.click();
                editModeBtn.focus({ preventScroll: true });
            }
        });
    }

    // ===== MODALES: FOCO, ESCAPE Y TRAMPOLÍN =====
    const modalReturnFocus = new WeakMap();
    const selectorFoco = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    let ultimoDisparador = null;

    // Guardamos el control que abrió el modal ANTES de que el foco se mueva
    // dentro de él. Así, al cerrar, el teclado vuelve exactamente a su sitio.
    document.addEventListener('focusin', (e) => {
        if (!e.target.closest || !e.target.closest('.modal-overlay')) {
            ultimoDisparador = e.target;
        }
    }, true);

    document.addEventListener('pointerdown', (e) => {
        if (!e.target.closest || e.target.closest('.modal-overlay')) return;
        const control = e.target.closest('button, a, [tabindex]');
        if (control) ultimoDisparador = control;
    }, true);

    function modalVisible() {
        return Array.from(document.querySelectorAll('.modal-overlay')).find(modal => {
            return modal.style.display !== 'none' && window.getComputedStyle(modal).display !== 'none';
        }) || null;
    }

    function focoDelModal(modal) {
        return Array.from(modal.querySelectorAll(selectorFoco)).filter(el => el.getClientRects().length > 0);
    }

    const modalObserver = new MutationObserver((mutaciones) => {
        mutaciones.forEach(mutacion => {
            const modal = mutacion.target;
            if (!modal.classList || !modal.classList.contains('modal-overlay')) return;

            const visible = modal.style.display !== 'none' && window.getComputedStyle(modal).display !== 'none';
            const estabaAbierto = modal.dataset.abierto === '1';

            if (visible && !estabaAbierto) {
                modal.dataset.abierto = '1';
                const disparador = (ultimoDisparador && !modal.contains(ultimoDisparador))
                    ? ultimoDisparador
                    : document.activeElement;
                modalReturnFocus.set(modal, disparador);
                const enfocables = focoDelModal(modal);
                if (enfocables.length) {
                    setTimeout(() => {
                        if (modalVisible() === modal && !modal.contains(document.activeElement)) {
                            enfocables[0].focus({ preventScroll: true });
                        }
                    }, 40);
                }
            } else if (!visible && estabaAbierto) {
                modal.dataset.abierto = '0';
                const anterior = modalReturnFocus.get(modal);
                if (anterior && typeof anterior.focus === 'function' && document.contains(anterior) &&
                    anterior.getClientRects().length > 0) {
                    anterior.focus({ preventScroll: true });
                }
            }
        });
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modalObserver.observe(modal, { attributes: true, attributeFilter: ['style'] });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            const modal = modalVisible();
            if (!modal) return;
            const enfocables = focoDelModal(modal);
            if (!enfocables.length) return;

            const primero = enfocables[0];
            const ultimo = enfocables[enfocables.length - 1];

            if (e.shiftKey && (document.activeElement === primero || !modal.contains(document.activeElement))) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primero.focus();
            }
            return;
        }

        if (e.key === 'Escape') {
            const modal = modalVisible();
            if (modal) {
                e.preventDefault();
                modal.style.display = 'none';
                return;
            }
            if (filterInput && document.activeElement === filterInput && filterInput.value) {
                filterInput.value = '';
                aplicarFiltro();
                filterInput.blur();
            }
            return;
        }

        const esCampo = (() => {
            const activo = document.activeElement;
            if (!activo) return false;
            return activo.tagName === 'INPUT' || activo.tagName === 'TEXTAREA' ||
                activo.tagName === 'SELECT' || activo.isContentEditable;
        })();

        if (e.key === '/' && !esCampo && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
        }
    });

    // ===== INITIALIZATION =====
    loadState();
});