/* ============================================================
   ORBITAL · capa de movimiento
   Canvas de nebulosa y partículas, halo de cursor, inclinación 3D,
   revelado al hacer scroll y contadores. Sin lógica de negocio.
   ============================================================ */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  document.documentElement.classList.add('js');

  let reduced = mqReduce.matches;
  let iniciado = false;
  let canvas = null;
  let ctx = null;
  let halo = null;

  /* ===================== CANVAS ===================== */

  const lienzo = {
    ancho: 0,
    alto: 0,
    dpr: 1,
    tiempo: 0,
    ultimo: 0,
    raf: 0,
    corriendo: false,
    visible: !document.hidden,
    particulas: [],
    nebulosa: document.createElement('canvas'),
    nebulosaCtx: null,
    frame: 0
  };

  function construirNebulosa() {
    const escala = 0.22;
    const ancho = Math.max(2, Math.round(lienzo.ancho * escala));
    const alto = Math.max(2, Math.round(lienzo.alto * escala));
    lienzo.nebulosa.width = ancho;
    lienzo.nebulosa.height = alto;
    if (!lienzo.nebulosaCtx) lienzo.nebulosaCtx = lienzo.nebulosa.getContext('2d');
    const nctx = lienzo.nebulosaCtx;
    if (!nctx) return;

    nctx.clearRect(0, 0, ancho, alto);

    const focos = [
      { x: 0.16, y: 0.2, r: 0.72, color: '0, 208, 208', alfa: 0.12 },
      { x: 0.82, y: 0.7, r: 0.66, color: '38, 198, 38', alfa: 0.11 },
      { x: 0.52, y: 0.12, r: 0.5, color: '0, 208, 208', alfa: 0.05 },
      { x: 0.36, y: 0.92, r: 0.6, color: '38, 198, 38', alfa: 0.035 }
    ];

    focos.forEach((foco) => {
      const x = foco.x * ancho;
      const y = foco.y * alto;
      const radio = foco.r * Math.max(ancho, alto);
      const gradiente = nctx.createRadialGradient(x, y, 0, x, y, radio);
      gradiente.addColorStop(0, `rgba(${foco.color}, ${foco.alfa})`);
      gradiente.addColorStop(0.5, `rgba(${foco.color}, ${foco.alfa * 0.35})`);
      gradiente.addColorStop(1, `rgba(${foco.color}, 0)`);
      nctx.fillStyle = gradiente;
      nctx.fillRect(0, 0, ancho, alto);
    });
  }

  function construirParticulas() {
    const cantidad = lienzo.ancho < 600 ? 26 : lienzo.ancho < 1000 ? 36 : 46;
    lienzo.particulas = Array.from({ length: cantidad }, (_, indice) => {
      const rx = (0.16 + Math.random() * 0.78) * lienzo.ancho;
      const frio = indice % 7 === 0;
      return {
        cx: lienzo.ancho * (0.46 + (Math.random() - 0.5) * 0.12),
        cy: lienzo.alto * (0.4 + (Math.random() - 0.5) * 0.12),
        rx,
        ry: rx * (0.34 + Math.random() * 0.4),
        angulo0: Math.random() * Math.PI * 2,
        velocidad: (0.000018 + Math.random() * 0.000055) * (Math.random() > 0.5 ? 1 : -1),
        tamano: 0.55 + Math.random() * 1.7,
        alfa: 0.14 + Math.random() * 0.48,
        frio,
        fase: Math.random() * Math.PI * 2
      };
    });
  }

  function redimensionar() {
    if (!canvas || !ctx) return;
    lienzo.ancho = window.innerWidth;
    lienzo.alto = window.innerHeight;
    lienzo.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(lienzo.ancho * lienzo.dpr));
    canvas.height = Math.max(1, Math.round(lienzo.alto * lienzo.dpr));
    canvas.style.width = lienzo.ancho + 'px';
    canvas.style.height = lienzo.alto + 'px';
    ctx.setTransform(lienzo.dpr, 0, 0, lienzo.dpr, 0, 0);
    construirNebulosa();
    construirParticulas();
    if (reduced || !lienzo.visible) dibujar(18000);
  }

  function dibujar(tiempo) {
    if (!ctx) return;
    const ancho = lienzo.ancho;
    const alto = lienzo.alto;
    ctx.clearRect(0, 0, ancho, alto);

    // Nebulosa: una capa pequeña ampliada. Se repinta a 20 fps aprox.
    if (lienzo.nebulosa.width > 2) {
      const respiracion = 1 + Math.sin(tiempo * 0.00008) * 0.035;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.translate(ancho / 2, alto / 2);
      ctx.scale(respiracion, respiracion);
      ctx.drawImage(lienzo.nebulosa, -ancho / 2, -alto / 2, ancho, alto);
      ctx.restore();
    }

    const cx = ancho * 0.5;
    const cy = alto * 0.44;

    // Anillos orbitales de la firma visual.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.42 + Math.sin(tiempo * 0.00003) * 0.03);
    ctx.strokeStyle = 'rgba(0, 208, 208, 0.055)';
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 11]);
    ctx.beginPath();
    ctx.ellipse(0, 0, ancho * 0.36, alto * 0.19, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(38, 198, 38, 0.04)';
    ctx.beginPath();
    ctx.ellipse(0, 0, ancho * 0.27, alto * 0.42, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Partículas en órbita.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const posiciones = [];
    lienzo.particulas.forEach((p) => {
      const anguloParticula = p.angulo0 + tiempo * p.velocidad;
      const x = p.cx + Math.cos(anguloParticula) * p.rx;
      const y = p.cy + Math.sin(anguloParticula) * p.ry;
      const parpadeo = 0.7 + Math.sin(tiempo * 0.0011 + p.fase) * 0.3;
      const color = p.frio ? '38, 198, 38' : '0, 208, 208';
      posiciones.push({ x, y, color, alfa: p.alfa });

      ctx.fillStyle = `rgba(${color}, ${p.alfa * 0.16 * parpadeo})`;
      ctx.beginPath();
      ctx.arc(x, y, p.tamano * 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${color}, ${p.alfa * parpadeo})`;
      ctx.beginPath();
      ctx.arc(x, y, p.tamano, 0, Math.PI * 2);
      ctx.fill();
    });

    // Constelaciones muy tenues entre partículas cercanas.
    ctx.lineWidth = 0.7;
    for (let i = 0; i < posiciones.length; i += 1) {
      for (let j = i + 1; j < posiciones.length; j += 1) {
        const dx = posiciones[i].x - posiciones[j].x;
        const dy = posiciones[i].y - posiciones[j].y;
        const distancia = Math.sqrt(dx * dx + dy * dy);
        if (distancia < 118) {
          const alfa = (1 - distancia / 118) * 0.05;
          ctx.strokeStyle = `rgba(${posiciones[i].color}, ${alfa})`;
          ctx.beginPath();
          ctx.moveTo(posiciones[i].x, posiciones[i].y);
          ctx.lineTo(posiciones[j].x, posiciones[j].y);
          ctx.stroke();
        }
      }
    }

    // Punto que orbita de verdad: el remate de la firma.
    const angulo = tiempo * 0.00016;
    const px = cx + Math.cos(angulo) * ancho * 0.36;
    const py = cy + Math.sin(angulo) * alto * 0.19;
    ctx.fillStyle = 'rgba(0, 208, 208, 0.15)';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 208, 208, 0.9)';
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function bucle(ts) {
    if (!lienzo.corriendo) return;
    const delta = Math.min(64, ts - (lienzo.ultimo || ts));
    lienzo.ultimo = ts;
    lienzo.tiempo += delta;
    dibujar(lienzo.tiempo);
    lienzo.raf = window.requestAnimationFrame(bucle);
  }

  function arrancarCanvas() {
    if (!lienzo.visible || reduced || lienzo.corriendo || !ctx) return;
    lienzo.corriendo = true;
    lienzo.ultimo = 0;
    lienzo.raf = window.requestAnimationFrame(bucle);
  }

  function pararCanvas() {
    lienzo.corriendo = false;
    if (lienzo.raf) window.cancelAnimationFrame(lienzo.raf);
    lienzo.raf = 0;
  }

  /* ===================== HALO ===================== */

  const puntero = {
    objetivoX: -1000,
    objetivoY: -1000,
    x: -1000,
    y: -1000,
    raf: 0,
    activo: false
  };

  function bucleHalo() {
    puntero.x += (puntero.objetivoX - puntero.x) * 0.16;
    puntero.y += (puntero.objetivoY - puntero.y) * 0.16;
    if (halo) {
      halo.style.transform = `translate3d(${puntero.x}px, ${puntero.y}px, 0)`;
    }
    const dx = puntero.objetivoX - puntero.x;
    const dy = puntero.objetivoY - puntero.y;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      puntero.raf = window.requestAnimationFrame(bucleHalo);
    } else {
      puntero.raf = 0;
    }
  }

  function moverHalo(evento) {
    if (!halo || reduced || !mqFinePointer.matches || evento.pointerType !== 'mouse') return;
    puntero.objetivoX = evento.clientX;
    puntero.objetivoY = evento.clientY;
    if (!puntero.activo) {
      puntero.activo = true;
      puntero.x = evento.clientX;
      puntero.y = evento.clientY;
      halo.classList.add('is-active');
    }
    if (!puntero.raf) puntero.raf = window.requestAnimationFrame(bucleHalo);
  }

  function ocultarHalo() {
    puntero.activo = false;
    if (halo) halo.classList.remove('is-active');
  }

  /* ===================== TILT 3D ===================== */

  const tilt = {
    activa: null,
    rect: null
  };

  function resetTilt() {
    if (!tilt.activa) return;
    tilt.activa.classList.remove('is-tilting');
    tilt.activa.style.transform = '';
    tilt.activa = null;
    tilt.rect = null;
  }

  function moverTilt(evento) {
    if (reduced || !mqFinePointer.matches || evento.pointerType !== 'mouse') return;
    if (!evento.target || typeof evento.target.closest !== 'function') return;
    const objetivo = evento.target.closest('.tilt');

    if (!objetivo) {
      if (tilt.activa) resetTilt();
      return;
    }

    if (tilt.activa !== objetivo) {
      resetTilt();
      tilt.activa = objetivo;
      tilt.rect = objetivo.getBoundingClientRect();
      objetivo.classList.add('is-tilting');
    }

    if (!tilt.rect || !tilt.rect.width || !tilt.rect.height) return;

    const px = clamp((evento.clientX - tilt.rect.left) / tilt.rect.width, 0, 1);
    const py = clamp((evento.clientY - tilt.rect.top) / tilt.rect.height, 0, 1);
    const rotY = (px - 0.5) * 6;
    const rotX = (0.5 - py) * 6;

    objetivo.style.transform =
      `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(4px)`;
  }

  /* ===================== REVELADOS ===================== */

  let observer = null;

  function revelarTodo() {
    $$('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  function estaEnViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < (window.innerHeight || document.documentElement.clientHeight);
  }

  function asegurarStagger(el) {
    if (el.style.getPropertyValue('--i')) return;
    const padre = el.parentElement;
    if (!padre) {
      el.style.setProperty('--i', '0');
      return;
    }
    const hermanos = Array.from(padre.children).filter((hijo) => hijo.classList && hijo.classList.contains('reveal'));
    const indice = hermanos.indexOf(el);
    el.style.setProperty('--i', String(clamp(indice < 0 ? 0 : indice, 0, 6)));
  }

  function iniciarObserver() {
    if (typeof window.IntersectionObserver !== 'function') {
      revelarTodo();
      return;
    }
    try {
      observer = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add('is-visible');
          observer.unobserve(entrada.target);
        });
      }, {
        // Un panel abierto con 53 enlaces puede medir más de 6.000 px: exigir un
        // 12 % de su altura es imposible en un viewport normal. Con threshold 0
        // se revela en cuanto asoma un píxel, sin depender del tamaño del bloque.
        threshold: 0,
        rootMargin: '0px 0px -10% 0px'
      });
    } catch (_) {
      observer = null;
      revelarTodo();
    }
  }

  function refrescarRevelados(root = document) {
    const objetivos = $$('.reveal', root);
    if (reduced) {
      objetivos.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (!observer) iniciarObserver();
    if (!observer) {
      revelarTodo();
      return;
    }

    objetivos.forEach((el) => {
      asegurarStagger(el);
      if (el.classList.contains('is-visible')) return;
      // Red de seguridad: lo que ya está en pantalla se revela sin esperar al
      // observer. Así el primer frame nunca queda vacío aunque el callback
      // tarde o el bloque sea enorme.
      if (estaEnViewport(el)) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });
  }

  /* ===================== CONTADORES ===================== */

  const contadores = new WeakMap();

  function contarHasta(el, valor, opciones = {}) {
    if (!el) return;
    const destino = Math.max(0, Math.round(Number(valor) || 0));
    const pad = Number(opciones.pad) || 0;
    const duracion = Number(opciones.duracion) || 950;

    if (reduced) {
      el.textContent = String(destino).padStart(pad, '0');
      el.dataset.value = String(destino);
      return;
    }

    const anterior = contadores.get(el);
    if (anterior) window.cancelAnimationFrame(anterior);

    const desde = Number(el.dataset.value || 0);
    el.dataset.value = String(destino);
    const inicio = performance.now();

    const paso = (ahora) => {
      const progreso = Math.min(1, (ahora - inicio) / duracion);
      const suavizado = 1 - Math.pow(1 - progreso, 3);
      const actual = Math.round(desde + (destino - desde) * suavizado);
      el.textContent = String(actual).padStart(pad, '0');
      if (progreso < 1) {
        contadores.set(el, window.requestAnimationFrame(paso));
      } else {
        el.textContent = String(destino).padStart(pad, '0');
        contadores.delete(el);
      }
    };

    contadores.set(el, window.requestAnimationFrame(paso));
  }

  /* ===================== MODO REDUCIDO / VISIBILIDAD ===================== */

  function aplicarPreferencias() {
    reduced = mqReduce.matches;
    if (reduced) {
      pararCanvas();
      if (ctx) dibujar(18000);
      revelarTodo();
      resetTilt();
      ocultarHalo();
    } else if (lienzo.visible) {
      arrancarCanvas();
    }
  }

  function alCambiarVisibilidad() {
    lienzo.visible = !document.hidden;
    if (!lienzo.visible) {
      pararCanvas();
    } else if (!reduced) {
      arrancarCanvas();
    }
  }

  /* ===================== ARRANQUE ===================== */

  function iniciar() {
    if (iniciado) return;
    iniciado = true;

    canvas = $('#orbital-canvas');
    halo = $('#cursor-halo');
    // La capa de tema Hoola oculta el canvas orbital a propósito: si no se va a
    // pintar, no arrancamos su bucle de animación (ahorro de batería y CPU).
    if (canvas && window.getComputedStyle(canvas).display !== 'none') {
      ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
      redimensionar();
      if (reduced) dibujar(18000);
      else arrancarCanvas();
    } else {
      canvas = null;
      ctx = null;
    }

    refrescarRevelados(document);
    aplicarPreferencias();

    let temporizadorResize = 0;
    window.addEventListener('resize', () => {
      window.clearTimeout(temporizadorResize);
      temporizadorResize = window.setTimeout(redimensionar, 140);
    }, { passive: true });

    window.addEventListener('pointermove', moverHalo, { passive: true });
    window.addEventListener('pointermove', moverTilt, { passive: true });
    document.addEventListener('pointerleave', () => {
      ocultarHalo();
      resetTilt();
    }, { passive: true });
    window.addEventListener('scroll', () => {
      if (tilt.activa) tilt.rect = tilt.activa.getBoundingClientRect();
    }, { passive: true });

    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    if (typeof mqReduce.addEventListener === 'function') {
      mqReduce.addEventListener('change', aplicarPreferencias);
    } else if (typeof mqReduce.addListener === 'function') {
      mqReduce.addListener(aplicarPreferencias);
    }
  }

  window.Orbital = {
    refresh(root) {
      refrescarRevelados(root || document);
    },
    countTo(el, valor, opciones) {
      contarHasta(el, valor, opciones);
    },
    isRunning() {
      return lienzo.corriendo;
    },
    redraw() {
      if (ctx) dibujar(lienzo.tiempo || 18000);
    }
  };

  // Red de seguridad independiente del observer: si algo falla durante el
  // arranque o el callback no llega, ningún .reveal puede quedarse invisible.
  window.setTimeout(() => {
    $$('.reveal:not(.is-visible)').forEach((el) => el.classList.add('is-visible'));
  }, 1200);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
