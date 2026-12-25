import { useEffect, useRef } from 'react';

/**
 * Fondo Aurora (estilo Enlaces varios · Centro de Mando).
 * Dos cintas de luz generadas con semilla 879 y estrellas, detrás de la interfaz.
 * Solo se monta mientras el estilo Aurora está activo: al cambiar a «Ver original»
 * se desmontan los dos canvas y no queda ninguna animación viva.
 */
export default function AuroraBackground() {
  const skyRef = useRef(null);

  useEffect(() => {
    const sky = skyRef.current;
    if (!sky) return undefined;
    sky.replaceChildren();
    let seed = 879;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    for (let i = 0; i < 2; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 1800;
      canvas.height = 1000;
      sky.append(canvas);
      const c = canvas.getContext('2d');
      if (!c) continue;
      c.globalCompositeOperation = 'lighter';
      const hue = i ? 265 : 177;
      const y = (x, t) => {
        const u = x / 1800;
        const a = Math.sin(u * 16 + t * 0.8);
        const b = Math.sin(u * 33 + t * 1.5);
        return (
          (i ? 760 : 500) -
          (i ? 110 : 230) * Math.exp(-Math.pow((u - 0.99) / 0.082, 2)) +
          a * (i ? 46 : 98) +
          b * (i ? 14 : 34) +
          (i ? 0 : 92 * Math.sin(u * 8)) +
          t * (30 + 27 * Math.sin(u * 20)) +
          12 * Math.sin(u * 57 + t)
        );
      };

      for (let x = 0; x < 1800; x++) {
        const h = y(x, 0);
        const size = 190 + 75 * Math.sin(x / 55) + random() * 30;
        const g = c.createLinearGradient(0, h - size * 1.7, 0, h + size * 0.5);
        const col = `hsla(${hue + 20 * Math.sin(x / 140)},100%,53%,`;
        for (const [p, v] of [
          [0, 0],
          [0.45, 0.09],
          [0.68, 0.56],
          [0.77, 0.67],
          [0.84, 0.24],
          [1, 0],
        ]) {
          g.addColorStop(p, `${col}${v * (0.7 + random() * 0.3)})`);
        }
        c.fillStyle = g;
        c.fillRect(x, 0, 1, 1000);
      }
      for (let j = 0; j < 130; j++) {
        const t = (random() - 0.5) * 2.9;
        c.strokeStyle = `hsla(${hue + random() * 28},100%,66%,${0.014 + random() * 0.035})`;
        c.lineWidth = random() * 3 + 0.6;
        c.beginPath();
        for (let x = 0; x <= 1800; x += 3) {
          c.lineTo(x, y(x, t) + Math.sin(x / 62 + j) * 4);
        }
        c.stroke();
      }
      for (let j = 0; j < 970; j++) {
        const x = random() * 1800;
        const h = random() * 1000;
        const r = random() ** 6 * 2 + 0.35;
        c.fillStyle = `hsla(${hue},90%,72%,${random() * 0.7})`;
        c.beginPath();
        c.arc(x, h, r, 0, 7);
        c.fill();
      }
    }

    return () => {
      sky.replaceChildren();
    };
  }, []);

  return (
    <div id="aurora-bg" aria-hidden="true">
      <div className="aurora" ref={skyRef} />
      <div className="stars" />
    </div>
  );
}
