
import { describe, expect, it } from 'vitest';
import { buildLocalSayings, isFamilyGame, shuffle } from '../games/familyEngine';
describe('Juegos para jugar con calma', () => {
  it('solo reconoce las tres rutas propias', () => {
    expect(['refranes','intruso','memoria'].every(isFamilyGame)).toBe(true);
    expect(isFamilyGame('sudoku')).toBe(false);
    expect(isFamilyGame(null)).toBe(false);
  });
  it('baraja sin cambiar la lista original', () => {
    const source = [1,2,3,4];
    expect(shuffle(source, () => 0)).toEqual([2,3,4,1]);
    expect(source).toEqual([1,2,3,4]);
  });
  for (const level of ['tranquilo','reto'] as const) {
    it('ofrece seis refranes con una solución y renueva la ronda en modo ' + level, () => {
      const first = buildLocalSayings(level, [], () => .42);
      const cards = buildLocalSayings(level, first.map(card => card.prompt), () => .42);
      expect(cards).toHaveLength(6);
      expect(new Set(cards.map(card => card.answer)).size).toBe(6);
      expect(cards.some(card => first.some(old => old.prompt === card.prompt))).toBe(false);
      for (const card of cards) {
        expect(card.options.filter(option => option === card.answer)).toHaveLength(1);
        expect(new Set(card.options).size).toBe(card.options.length);
        expect(card.hint.length).toBeGreaterThan(10);
        expect(card.options).toHaveLength(level === 'tranquilo' ? 4 : 5);
      }
    });
  }
});
