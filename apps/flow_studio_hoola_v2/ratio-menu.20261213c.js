/* ============================================================
   FLOW STUDIO · V2 — selector de formato (2026-12-13f)
   Desplegable con los 14 AR de la referencia. Solo se habilitan
   los que el motor elegido puede generar de verdad: Flow 5, API 10.
   8:1, 4:1, 1:8 y 1:4 no existen en ningún proveedor del catálogo.
   ============================================================ */
(() => {
    'use strict';

    const trigger = document.getElementById('ratioTrigger');
    const menu = document.getElementById('ratioChips');
    if (!trigger || !menu) return;

    const valueEl = document.getElementById('ratioValue');
    const useEl = document.getElementById('ratioUse');
    const glyphEl = document.getElementById('ratioTriggerGlyph');
    const hintEl = document.getElementById('ratioHint');
    const modelChips = document.getElementById('modelChips');
    const modeVideo = document.getElementById('modeVideo');

    const FLOW = ['1:1', '16:9', '9:16', '4:3', '3:4'];
    const API = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];
    const NB3 = 'flow-nano-banana-3';
    const ALL = ['8:1', '4:1', '21:9', '16:9', '3:2', '4:3', '5:4', '1:8', '1:4', '9:16', '2:3', '3:4', '4:5', '1:1'];

    const options = () => Array.from(menu.querySelectorAll('.chip'));

    // El menú sale del panel para que el scroll interno y el cristal no lo
    // recorten; los listeners del chipGroup siguen en el mismo nodo.
    document.body.appendChild(menu);
    menu.classList.add('is-floating');

    const modelId = () => {
        const active = modelChips ? modelChips.querySelector('.chip.is-active') : null;
        return active ? String(active.dataset.model || NB3) : NB3;
    };

    const allowedFor = (id) => {
        if (id === NB3) return ALL;
        return id.startsWith('flow-') ? FLOW : API;
    };

    const syncTrigger = () => {
        const active = menu.querySelector('.chip.is-active') || menu.querySelector('[data-ratio="1:1"]');
        if (!active) return;
        const ratio = active.dataset.ratio;
        const use = active.dataset.use || '';
        if (valueEl) valueEl.textContent = ratio;
        if (useEl) useEl.textContent = use;
        if (glyphEl) {
            glyphEl.style.setProperty('--w', active.dataset.w || '1');
            glyphEl.style.setProperty('--h', active.dataset.h || '1');
        }
        trigger.setAttribute('aria-label', `Formato ${ratio}, ${use}. Abrir selector de formato.`);
    };

    const syncEnabled = () => {
        const id = modelId();
        const allowed = allowedFor(id);
        options().forEach((chip) => {
            const ratio = chip.dataset.ratio;
            const ok = allowed.includes(ratio);
            chip.disabled = !ok;
            chip.classList.toggle('is-off', !ok);
            chip.setAttribute('aria-disabled', String(!ok));
            chip.title = ok ? `${ratio} · ${chip.dataset.use}` : 'No disponible con el motor actual';
            chip.setAttribute('aria-selected', String(chip.classList.contains('is-active')));
        });
        if (hintEl) {
            const videoMode = Boolean(modeVideo && modeVideo.classList.contains('is-active'));
            hintEl.textContent = videoMode
                ? 'En vídeo solo se admiten 16:9 y 9:16.'
                : id === NB3
                    ? 'Nano Banana 3 admite los 14 formatos. Los demás modelos de Flow, 5; los de API, 10.'
                    : id.startsWith('flow-')
                        ? 'Este modelo de Flow admite 5 formatos. Cambia a Nano Banana 3 para los 14.'
                        : 'Modelos de API: 10 formatos. Cambia a Nano Banana 3 para los 14.';
        }
        const active = menu.querySelector('.chip.is-active');
        if (active && active.disabled) {
            const fallback = menu.querySelector('[data-ratio="1:1"]');
            if (fallback && !fallback.disabled) fallback.click();
        }
        syncTrigger();
    };

    const open = () => {
        menu.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        const box = trigger.getBoundingClientRect();
        menu.style.width = `${Math.round(box.width)}px`;
        const height = menu.scrollHeight || menu.offsetHeight;
        let top = box.bottom + 7;
        if (top + height > window.innerHeight - 8) {
            top = Math.max(8, window.innerHeight - height - 8);
        }
        const left = Math.max(8, Math.min(box.left, window.innerWidth - box.width - 8));
        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(top)}px`;
        const first = options().find((chip) => !chip.disabled);
        if (first) first.focus({ preventScroll: true });
    };
    const close = () => {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
    };

    trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        if (menu.hidden) open();
        else close();
    });

    menu.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip');
        if (!chip || chip.disabled) return;
        close();
        trigger.focus({ preventScroll: true });
        window.setTimeout(syncTrigger, 0);
    });

    document.addEventListener('click', (event) => {
        if (menu.hidden) return;
        if (!menu.contains(event.target) && event.target !== trigger && !trigger.contains(event.target)) close();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !menu.hidden) {
            close();
            trigger.focus();
        }
    });

    document.addEventListener('scroll', () => {
        if (!menu.hidden) close();
    }, true);
    window.addEventListener('resize', () => {
        if (!menu.hidden) close();
    });

    // Cambio de modelo o de formato hecho por la app.
    if (modelChips) {
        new MutationObserver(syncEnabled).observe(modelChips, {
            subtree: true,
            attributes: true,
            attributeFilter: ['class'],
        });
    }
    if (modeVideo) {
        new MutationObserver(syncEnabled).observe(modeVideo, {
            attributes: true,
            attributeFilter: ['class', 'aria-pressed'],
        });
    }
    new MutationObserver(syncTrigger).observe(menu, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'hidden'],
    });

    syncEnabled();
})();
