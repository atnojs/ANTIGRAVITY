/* ============================================================
   FLOW STUDIO · V2 — leyenda de los botones de las tarjetas (2026-12-20)
   Al pasar el ratón (o enfocar con teclado) un .icon-btn de la barra de
   acciones, muestra su aria-label en una leyenda flotante. La leyenda vive
   en <body> con position:fixed: así no la recorta el overflow de la foto
   ni depende del formato de la tarjeta. No cambia ninguna acción.
   ============================================================ */
(() => {
    'use strict';

    const SELECTOR = '.card-actions .icon-btn';
    const tip = document.createElement('div');
    tip.id = 'ayuda-acciones';
    tip.className = 'ayuda-acciones';
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tip);

    let current = null;

    function hide(button) {
        if (!current || (button && button !== current)) return;
        current = null;
        tip.classList.remove('is-visible');
        tip.setAttribute('aria-hidden', 'true');
    }

    function place(button) {
        const r = button.getBoundingClientRect();
        const tw = tip.offsetWidth;
        const th = tip.offsetHeight;
        let left = r.left + (r.width - tw) / 2;
        left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
        let top = r.bottom + 8;
        if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 8);
        tip.style.left = `${Math.round(left)}px`;
        tip.style.top = `${Math.round(top)}px`;
    }

    function show(button) {
        if (!button) return;
        const text = button.getAttribute('aria-label') || 'Acción de la imagen';
        if (current === button && tip.classList.contains('is-visible')) return;
        current = button;
        tip.textContent = text;
        tip.classList.add('is-visible');
        tip.setAttribute('aria-hidden', 'false');
        place(button);
    }

    const buttonFrom = (event) => (event.target && event.target.closest ? event.target.closest(SELECTOR) : null);

    document.addEventListener('pointerover', (event) => {
        const button = buttonFrom(event);
        if (button) show(button);
    });

    document.addEventListener('pointerout', (event) => {
        const button = buttonFrom(event);
        if (!button || button !== current) return;
        // Pasar del SVG interior al <button> (o al revés) no es salir del botón.
        if (event.relatedTarget && button.contains(event.relatedTarget)) return;
        hide(button);
    });

    document.addEventListener('focusin', (event) => {
        const button = buttonFrom(event);
        if (button) show(button);
    });
    document.addEventListener('focusout', (event) => {
        const button = buttonFrom(event);
        if (button) hide(button);
    });

    // Si el foco provoca un desplazamiento (o el usuario hace scroll con el
    // botón aún activo), la leyenda sigue al botón; si ya no lo está, se oculta.
    const stillActive = (button) => button.matches(':hover') || document.activeElement === button;
    window.addEventListener('scroll', () => {
        if (!current) return;
        if (stillActive(current)) place(current);
        else hide();
    }, true);
    window.addEventListener('resize', () => {
        if (current) place(current);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') hide();
    });
})();
