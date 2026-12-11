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
    const historyScrim = document.getElementById('historyScrim');
    const historyToggle = document.getElementById('btnHistory');
    const historyClose = document.getElementById('btnHistoryClose');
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

    /* ------------------------------ atajos ------------------------------ */

    document.addEventListener('keydown', (event) => {
        const target = event.target;
        const typing = target && target.closest && target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');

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
