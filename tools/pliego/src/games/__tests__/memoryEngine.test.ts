import { describe, expect, it } from 'vitest';
import { buildMemoryDeck, memoryThemes, pairCounts } from '../memoryEngine';

describe('Memoria por temas', () => {
  for (const theme of memoryThemes) {
    it('ofrece de 4 a 12 parejas distintas en ' + theme.label, () => {
      for (const count of pairCounts) {
        const deck = buildMemoryDeck({ theme: theme.id, count, random: () => .32 });
        const numbers = new Map<string, number>();
        for (const [index, card] of deck.entries()) {
          expect(card.id).toBe(index);
          expect(card.icon.length).toBeGreaterThan(0);
          numbers.set(card.name, (numbers.get(card.name) ?? 0) + 1);
        }
        expect(deck).toHaveLength(count * 2);
        expect(numbers.size).toBe(count);
        expect([...numbers.values()].every(value => value === 2)).toBe(true);
      }
    });
  }

  it('cambia al menos una figura al regenerar el mismo tema y cantidad, incluso si se repite el sorteo', () => {
    const opts = { theme: 'animales', count: 12, random: () => .55 } as const;
    const previous = buildMemoryDeck(opts);
    const newDeck = buildMemoryDeck({ ...opts, previous });
    const oldNames = new Set(previous.map(card => card.name));
    const newNames = new Set(newDeck.map(card => card.name));
    expect(newNames).not.toEqual(oldNames);
    expect(newNames.size).toBe(12);
  });

  it('usa imágenes diferentes en las categorías específicas', () => {
    const animals = buildMemoryDeck({theme:'animales',count:12});
    const plants = buildMemoryDeck({theme:'naturaleza',count:12});
    expect(animals.some(animal => plants.some(plant => plant.name === animal.name || plant.icon === animal.icon))).toBe(false);
  });
});