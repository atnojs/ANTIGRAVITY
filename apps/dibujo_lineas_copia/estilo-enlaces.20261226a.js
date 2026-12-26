/* ============================================================
   DIBUJO LÍNEAS COPIA — AURORA «Estilo Enlaces Varios» (2026-12-26)
   Dibuja una vez las dos cintas de luz (semilla 879) y las estrellas
   dentro de #aurora-bg. Solo estética: no toca enlaces, estado,
   contraseñas, edición ni el DOM funcional de la página. Solo estética.
   ============================================================ */
(() => {
    'use strict';

    const siguienteCuadro = () => new Promise((resolve) => {
        if (document.hidden) resolve();
        else requestAnimationFrame(() => resolve());
    });

    async function paintAurora() {
        const bg = document.getElementById('aurora-bg');
        const sky = bg && bg.querySelector('.aurora');
        if (!sky || sky.querySelector('canvas')) return;
        const BASE_W = 1800, BASE_H = 1000;
        const ancho = Math.min(BASE_W, Math.max(720, Math.round((window.innerWidth || 1280) * 1.1 * Math.min(window.devicePixelRatio || 1, 2))));
        const alto = Math.round(ancho * BASE_H / BASE_W);
        const paso = BASE_W / ancho;
        const pasoTrazo = Math.max(3, 3 * paso);
        const estrellas = Math.max(140, Math.round(970 / (paso * paso)));
        let seed = 879;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

        const lienzos = [];
        for (let i = 0; i < 2; i++) {
            const canvas = document.createElement('canvas');
            canvas.width = ancho;
            canvas.height = alto;
            canvas.setAttribute('aria-hidden', 'true');
            sky.append(canvas);
            const c = canvas.getContext('2d');
            if (!c) return;
            c.scale(ancho / BASE_W, alto / BASE_H);
            c.globalCompositeOperation = 'lighter';
            const hue = i ? 265 : 177;
            const y = (x, t) => {
                const u = x / 1800, a = Math.sin(u * 16 + t * .8), b = Math.sin(u * 33 + t * 1.5);
                return (i ? 760 : 500) - (i ? 110 : 230) * Math.exp(-Math.pow((u - .99) / .082, 2)) + a * (i ? 46 : 98) + b * (i ? 14 : 34) + (i ? 0 : 92 * Math.sin(u * 8)) +
                    t * (30 + 27 * Math.sin(u * 20)) + 12 * Math.sin(u * 57 + t);
            };
            lienzos.push({ i, c, hue, y });
        }

        for (const { c, hue, y } of lienzos) {
            let columnas = 0;
            for (let x = 0; x < BASE_W; x += paso) {
                const h = y(x, 0), size = 190 + 75 * Math.sin(x / 55) + random() * 30;
                const g = c.createLinearGradient(0, h - size * 1.7, 0, h + size * .5);
                const col = 'hsla(' + (hue + 20 * Math.sin(x / 140)) + ',100%,53%,';
                for (const [p, v] of [[0, 0], [.45, .09], [.68, .56], [.77, .67], [.84, .24], [1, 0]]) {
                    g.addColorStop(p, col + v * (.7 + random() * .3) + ')');
                }
                c.fillStyle = g;
                c.fillRect(x, 0, paso + .05, BASE_H);
                if (++columnas % 160 === 0) await siguienteCuadro();
            }
            await siguienteCuadro();
            for (let j = 0; j < 130; j++) {
                const t = (random() - .5) * 2.9;
                c.strokeStyle = 'hsla(' + (hue + random() * 28) + ',100%,66%,' + (.014 + random() * .035) + ')';
                c.lineWidth = random() * 3 + .6;
                c.beginPath();
                for (let x = 0; x <= BASE_W; x += pasoTrazo) c.lineTo(x, y(x, t) + Math.sin(x / 62 + j) * 4);
                c.stroke();
                if (j % 26 === 25) await siguienteCuadro();
            }
            await siguienteCuadro();
            for (let j = 0; j < estrellas; j++) {
                const x = random() * BASE_W, h = random() * BASE_H, r = random() ** 6 * 2 + .35;
                c.fillStyle = 'hsla(' + hue + ',90%,72%,' + random() * .7 + ')';
                c.beginPath();
                c.arc(x, h, r, 0, 7);
                c.fill();
                if (j % 90 === 89) await siguienteCuadro();
            }
            await siguienteCuadro();
        }
        sky.dataset.auroraLista = '1';
    }

    const KEY = 'dibujo_lineas_copia.estilo';
    const root = document.documentElement;

    // Avisa a la página de que el ancho disponible cambia al pasar de piel.
    // El page ya tiene su observador de resize; además avisamos con un resize.
    function avisarLayout() {
        requestAnimationFrame(() => {
            try { window.dispatchEvent(new Event('resize')); } catch (_) {}
        });
    }

    function initThemeToggle() {
        const button = document.getElementById('cambiar-estilo');
        const css = document.getElementById('aurora-theme');
        const bg = document.getElementById('aurora-bg');
        if (!button || !css || !bg) return false;
        if (button.dataset.themeReady === '1') return true;
        button.dataset.themeReady = '1';

        function apply(aurora) {
            css.media = aurora ? 'all' : 'not all';
            bg.hidden = !aurora;
            root.dataset.estilo = aurora ? 'aurora' : 'original';
            button.textContent = aurora ? 'Ver original' : 'Ver aurora';
            button.hidden = false;
            avisarLayout();
        }

        // El <head> ya fijó data-estilo (y el media de la hoja) antes de pintar.
        apply(root.dataset.estilo !== 'original');

        button.addEventListener('click', () => {
            const aurora = bg.hidden; // oculto = ahora mismo se ve el original
            apply(aurora);
            try {
                localStorage.setItem(KEY, aurora ? 'aurora' : 'original');
            } catch (e) { /* almacenamiento bloqueado: vale para esta sesión */ }
        });

        window.addEventListener('storage', (event) => {
            if (event.key !== KEY) return;
            apply(event.newValue !== 'original');
        });
        return true;
    }

    function start() {
        if (!document.querySelector('#aurora-bg .aurora')) return;
        paintAurora();
        if (!initThemeToggle()) {
            const host = document.getElementById('contenido') || document.body;
            if (host && typeof MutationObserver !== 'undefined') {
                const observer = new MutationObserver(() => {
                    if (initThemeToggle()) observer.disconnect();
                });
                observer.observe(host, { childList: true, subtree: true });
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();
