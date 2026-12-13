/* ============================================================
   FLOW STUDIO · V2 — AURORA LÍQUIDA (2026-12-13d)
   Movimiento de la app: revelado de tarjetas, contador del hero
   y parallax del halo. Sin dependencias externas.
   ============================================================ */
(() => {
    'use strict';

    const root = document.documentElement;
    const grid = document.getElementById('grid');
    const statImages = document.getElementById('statImages');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const countCards = () => (grid ? grid.querySelectorAll('.card').length : 0);
    const paintStat = () => {
        if (statImages) statImages.textContent = String(countCards());
    };

    // Parallax del halo del hero (solo puntero fino y sin reduce).
    const visual = document.querySelector('.hero-visual');
    if (visual && !reduce.matches && window.matchMedia('(pointer: fine)').matches) {
        let tx = 0;
        let ty = 0;
        let cx = 0;
        let cy = 0;
        let raf = 0;
        const tick = () => {
            cx += (tx - cx) * 0.08;
            cy += (ty - cy) * 0.08;
            visual.style.setProperty('--mx', cx.toFixed(3));
            visual.style.setProperty('--my', cy.toFixed(3));
            if (Math.abs(tx - cx) > 0.0015 || Math.abs(ty - cy) > 0.0015) {
                raf = requestAnimationFrame(tick);
            } else {
                raf = 0;
            }
        };
        window.addEventListener('pointermove', (event) => {
            if (event.pointerType === 'touch') return;
            tx = event.clientX / window.innerWidth - 0.5;
            ty = event.clientY / window.innerHeight - 0.5;
            if (!raf) raf = requestAnimationFrame(tick);
        }, { passive: true });
    }

    // Revelado de tarjetas.
    const reveal = (card) => card.classList.add('in');
    let observer = null;

    if (!reduce.matches && 'IntersectionObserver' in window && grid) {
        root.classList.add('aurora-motion');
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                reveal(entry.target);
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '120px 0px 60px 0px', threshold: 0.04 });

        grid.querySelectorAll('.card').forEach((card) => observer.observe(card));

        new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1 && node.classList.contains('card')) {
                        observer.observe(node);
                    }
                });
            });
            paintStat();
        }).observe(grid, { childList: true });

        // Red de seguridad: nada puede quedarse invisible.
        window.setTimeout(() => {
            grid.querySelectorAll('.card:not(.in)').forEach((card) => {
                const box = card.getBoundingClientRect();
                if (box.top < window.innerHeight * 1.2) reveal(card);
            });
        }, 2600);
    } else if (grid) {
        grid.querySelectorAll('.card').forEach(reveal);
    }

    paintStat();
    const studioCount = document.getElementById('studioCount');
    if (studioCount) {
        new MutationObserver(paintStat).observe(studioCount, {
            childList: true,
            characterData: true,
            subtree: true,
        });
    }
})();
