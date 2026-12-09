import { describe, expect, it } from 'vitest';
import { generateDotsDrawing, GENERATED_DOT_COUNTS } from './dotGenerator';

const seeded = (n: number) => () => {
  n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
  return n / 4294967296;
};

describe('Dibujos de puntos generados', () => {
  for (const count of GENERATED_DOT_COUNTS) {
    it('mantiene ' + count + ' puntos distintos y separados en el papel', () => {
      for (let seed = 0; seed < 180; seed++) {
        const drawing = generateDotsDrawing(count, undefined, seeded(seed * 174763));
        expect(drawing.points).toHaveLength(count);
        expect(drawing.closed).toBe(true);
        for (const [i, p] of drawing.points.entries()) {
          expect(p.x >= 54 && p.x <= 546 && p.y >= 54 && p.y <= 546).toBe(true);
          for (const q of drawing.points.slice(i + 1)) {
            expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(22);
          }
        }
      }
    });
  }
  it('cambia de figura aunque se use la misma secuencia aleatoria', () => {
    const first = generateDotsDrawing(24, undefined, () => .42);
    const second = generateDotsDrawing(24, first.id, () => .42);
    expect(second.title).not.toBe(first.title);
    expect(second.points).not.toEqual(first.points);
  });
});
