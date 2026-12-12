/* ============================================================
   Flow Studio Lumen · shell del rediseño
   Solo interfaz: cajón del inspector, dock plegable, atajos y
   sincronización de scrims. No toca la lógica de generación.
   ============================================================ */
(() => {
    'use strict';

    const body = document.body;
    const rail = document.getElementById('composerRail');
    const railToggle = document.getElementById('btnRailToggle');
    const railClose = document.getElementById('btnRailClose');
    const railScrim = document.getElementById('railScrim');
    const historyPanel = document.getElementById('historyPanel');
    const historyList = document.getElementById('historyList');
    const historyScrim = document.getElementById('historyScrim');
    const historyToggle = document.getElementById('btnHistory');
    const historyClose = document.getElementById('btnHistoryClose');
    const historyClear = document.getElementById('btnHistoryClear');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxClose = document.getElementById('lightboxClose');
    const grid = document.getElementById('grid');
    let lightboxReturnFocus = null;
    const dock = document.getElementById('promptDock');
    const dockToggle = document.getElementById('btnDockToggle');
    const prompt = document.getElementById('prompt');
    const canvasScroll = document.getElementById('canvasScroll');
    const studio = document.querySelector('.studio');
    const generate = document.getElementById('btnGenerate');

    if (!rail || !dock || !prompt) return;

    const mobile = window.matchMedia('(max-width: 1100px)');
    const narrow = window.matchMedia('(max-width: 720px)');
    const DOCK_KEY = 'flowStudioLumenDockCollapsed';

    /* ------------------------------ inspector ------------------------------ */

    let railReturnFocus = null;

    function isMobileRail() {
        return mobile.matches;
    }

    function setRail(open, returnFocus = false) {
        const shouldOpen = Boolean(open) && isMobileRail();
        body.classList.toggle('rail-open', shouldOpen);
        if (railToggle) railToggle.setAttribute('aria-expanded', String(shouldOpen));
        rail.setAttribute('aria-hidden', String(isMobileRail() && !shouldOpen));
        if (isMobileRail()) {
            if (shouldOpen) rail.removeAttribute('inert');
            else rail.setAttribute('inert', '');
        } else {
            rail.removeAttribute('inert');
            rail.removeAttribute('aria-hidden');
        }
        if (shouldOpen) {
            railReturnFocus = document.activeElement;
            window.setTimeout(() => {
                const first = rail.querySelector('#btnRailClose');
                if (first) first.focus();
            }, 60);
        } else if (returnFocus && railReturnFocus && typeof railReturnFocus.focus === 'function') {
            railReturnFocus.focus();
            railReturnFocus = null;
        }
    }

    function syncRailMode() {
        setRail(body.classList.contains('rail-open'), false);
    }

    if (railToggle) {
        railToggle.addEventListener('click', () => {
            setRail(!body.classList.contains('rail-open'), false);
        });
    }
    if (railClose) railClose.addEventListener('click', () => setRail(false, true));
    if (railScrim) railScrim.addEventListener('click', () => setRail(false, true));

    syncRailMode();
    if (mobile.addEventListener) mobile.addEventListener('change', syncRailMode);
    else mobile.addListener(syncRailMode);

    /* ------------------------------ historial ------------------------------ */

    let historyWasOpen = false;

    function syncHistoryScrim() {
        const open = Boolean(historyPanel && historyPanel.classList.contains('is-open'));
        body.classList.toggle('history-open', open);
        if (historyScrim) historyScrim.setAttribute('aria-hidden', String(!open));
        if (open && !historyWasOpen) {
            window.setTimeout(() => { if (historyClose) historyClose.focus(); }, 80);
        } else if (!open && historyWasOpen) {
            if (historyToggle) historyToggle.focus();
        }
        historyWasOpen = open;
    }

    if (historyPanel && window.MutationObserver) {
        new MutationObserver(syncHistoryScrim).observe(historyPanel, {
            attributes: true,
            attributeFilter: ['class'],
        });
    }
    if (historyScrim) {
        historyScrim.addEventListener('click', () => {
            if (historyClose) historyClose.click();
            else syncHistoryScrim();
        });
    }
    if (historyToggle) {
        historyToggle.addEventListener('click', () => window.setTimeout(syncHistoryScrim, 0));
    }
    syncHistoryScrim();

    function openHistoryPreview(src, alt, trigger) {
        if (!lightbox || !lightboxImg || !src) return;
        lightboxReturnFocus = trigger || document.activeElement;
        lightboxImg.src = src;
        lightboxImg.alt = alt || 'Imagen del historial';
        if (lightboxCaption) lightboxCaption.textContent = alt || '';
        lightbox.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        if (lightboxClose) lightboxClose.focus();
    }

    function labelHistoryImages() {
        if (!historyList) return;
        if (historyClear) historyClear.hidden = !historyList.querySelector('.history-item');
        historyList.querySelectorAll('.history-item img').forEach((img) => {
            img.tabIndex = 0;
            img.setAttribute('role', 'button');
            img.setAttribute('aria-label', `Ampliar imagen: ${img.alt || 'sin título'}`);
        });
    }

    function labelCardImages() {
        if (!grid) return;
        grid.querySelectorAll('.card-media img').forEach((img) => {
            img.tabIndex = 0;
            img.setAttribute('role', 'button');
            img.setAttribute('aria-label', `Ampliar imagen: ${img.alt || 'sin título'}`);
        });
    }

    if (grid) {
        grid.addEventListener('keydown', (event) => {
            const img = event.target.closest ? event.target.closest('.card-media img') : null;
            if (!img) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                img.click();
            }
        });
        if (window.MutationObserver) {
            new MutationObserver(labelCardImages).observe(grid, { childList: true, subtree: true });
        }
        labelCardImages();
    }

    /* El lightbox debe devolver el foco a la imagen que lo abrió. */
    document.addEventListener('click', (event) => {
        const img = event.target.closest
            ? event.target.closest('#grid .card-media img, #historyList .history-item img')
            : null;
        if (img) lightboxReturnFocus = img;
    }, true);

    let lightboxWasOpen = false;
    function syncLightboxFocus() {
        if (!lightbox) return;
        const open = !lightbox.classList.contains('hidden');
        if (!open && lightboxWasOpen) {
            const target = lightboxReturnFocus;
            if (target && document.contains(target) && target.getClientRects().length) {
                try { target.focus({ preventScroll: true }); } catch { target.focus(); }
            } else if (historyPanel && historyPanel.classList.contains('is-open') && historyClose) {
                historyClose.focus();
            } else if (prompt) {
                prompt.focus();
            }
            lightboxReturnFocus = null;
        }
        lightboxWasOpen = open;
    }
    if (lightbox && window.MutationObserver) {
        new MutationObserver(syncLightboxFocus).observe(lightbox, { attributes: true, attributeFilter: ['class'] });
    }
    syncLightboxFocus();

    if (historyList) {
        historyList.addEventListener('click', (event) => {
            const img = event.target.closest ? event.target.closest('.history-item img') : null;
            if (!img) return;
            openHistoryPreview(img.currentSrc || img.src, img.alt, img);
        });
        historyList.addEventListener('keydown', (event) => {
            const img = event.target.closest ? event.target.closest('.history-item img') : null;
            if (!img) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openHistoryPreview(img.currentSrc || img.src, img.alt, img);
            }
        });
        if (window.MutationObserver) {
            new MutationObserver(labelHistoryImages).observe(historyList, { childList: true, subtree: true });
        }
        labelHistoryImages();
    }

    if (historyClear) {
        historyClear.addEventListener('click', async () => {
            if (!window.confirm('¿Vaciar todo el historial de Lumen? Se borrarán las imágenes guardadas en el servidor y no se puede deshacer.')) return;
            historyClear.disabled = true;
            try {
                const response = await fetch('history.php?action=clear', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    body: JSON.stringify({ app: 'flow_studio_lumen' }),
                });
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.error || `HTTP ${response.status}`);
                window.location.reload();
            } catch (err) {
                historyClear.disabled = false;
                window.alert('No se pudo vaciar el historial: ' + err.message);
            }
        });
    }

    /* ------------------------------ prompt dock ------------------------------ */

    let dockTouched = false;

    function storedDockState() {
        try {
            const saved = window.localStorage.getItem(DOCK_KEY);
            if (saved === '1') return true;
            if (saved === '0') return false;
        } catch { /* sin almacenamiento */ }
        return narrow.matches;
    }

    function setDockCollapsed(collapsed, persist = true) {
        dock.classList.toggle('is-collapsed', collapsed);
        if (dockToggle) {
            dockToggle.setAttribute('aria-expanded', String(!collapsed));
            dockToggle.setAttribute('aria-label', collapsed ? 'Ampliar el editor de prompt' : 'Minimizar el editor de prompt');
        }
        if (persist) {
            try { window.localStorage.setItem(DOCK_KEY, collapsed ? '1' : '0'); } catch { /* sin almacenamiento */ }
        }
        growPrompt();
    }

    setDockCollapsed(storedDockState(), false);

    if (dockToggle) {
        dockToggle.addEventListener('click', () => {
            dockTouched = true;
            setDockCollapsed(!dock.classList.contains('is-collapsed'));
        });
    }

    function growPrompt() {
        if (dock.classList.contains('is-collapsed')) {
            prompt.style.height = '';
            return;
        }
        prompt.style.height = 'auto';
        const next = Math.min(Math.max(prompt.scrollHeight, 32), 156);
        prompt.style.height = `${next}px`;
    }

    prompt.addEventListener('input', growPrompt);
    prompt.addEventListener('focus', () => {
        if (dock.classList.contains('is-collapsed')) setDockCollapsed(false);
        window.setTimeout(growPrompt, 0);
    });
    growPrompt();

    narrow.addEventListener?.('change', (event) => {
        if (!dockTouched) setDockCollapsed(event.matches, false);
    });

    /* ------------------------------ foco y atajos ------------------------------ */

    function focusablesIn(container) {
        if (!container) return [];
        return [...container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
            .filter((el) => !el.disabled && !el.hidden && el.getAttribute('aria-hidden') !== 'true' && el.getClientRects().length > 0);
    }

    function trapTab(container, event) {
        const items = focusablesIn(container);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (!container.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
            return;
        }
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    document.addEventListener('keydown', (event) => {
        const target = event.target;
        const typing = target && target.closest && target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');

        if (event.key === 'Tab') {
            if (lightbox && !lightbox.classList.contains('hidden')) { trapTab(lightbox, event); return; }
            if (historyPanel && historyPanel.classList.contains('is-open')) { trapTab(historyPanel, event); return; }
            if (body.classList.contains('rail-open')) { trapTab(rail, event); return; }
        }

        if (event.key === 'Escape' && body.classList.contains('rail-open')) {
            setRail(false, true);
            return;
        }

        if (typing) {
            // Ctrl/Cmd + Enter envía aunque el foco esté en el prompt.
            if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && generate && !generate.disabled) {
                event.preventDefault();
                generate.click();
            }
            return;
        }

        if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            if (dock.classList.contains('is-collapsed')) setDockCollapsed(false);
            prompt.focus();
        }
    });

    /* ------------------------------ lienzo ------------------------------ */

    if (canvasScroll && studio) {
        const onScroll = () => {
            studio.classList.toggle('is-scrolled', canvasScroll.scrollTop > 3);
        };
        canvasScroll.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }
})();
