import { describe, expect, it } from 'vitest';
import { buildIntruderQuiz, intruderSignature } from './intruderEngine';

function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

describe('El intruso dinámico', () => {
  for (const level of ['tranquilo', 'reto'] as const) {
    it('crea seis retos válidos y variados en nivel ' + level, () => {
      const distinct = new Set<string>();
      for (let seed = 0; seed < 100; seed++) {
        const questions = buildIntruderQuiz(level, seeded(seed));
        expect(questions).toHaveLength(6);
        expect(new Set(questions.flatMap(card => card.options)).size).toBe(24);
        for (const card of questions) {
          expect(card.options).toHaveLength(4);
          expect(card.options.filter(word => word === card.answer)).toHaveLength(1);
          expect(card.hint).toMatch(/^Busca tres ejemplos /);
          expect(card.explanation).toContain('«' + card.answer + '»');
          distinct.add(intruderSignature(card));
        }
      }
      expect(distinct.size).toBeGreaterThan(500);
    });

    it('evita ejercicios de la ronda anterior aunque la semilla sea idéntica en ' + level, () => {
      const previous = buildIntruderQuiz(level, () => .42).map(intruderSignature);
      const next = buildIntruderQuiz(level, () => .42, previous);
      expect(next).toHaveLength(6);
      expect(next.every(card => !previous.includes(intruderSignature(card)))).toBe(true);
    });
  }

  it('hace menos obvia la categoría en el modo difícil', () => {
    const getExplanationGroups = (difficulty: 'tranquilo' | 'reto') =>
      buildIntruderQuiz(difficulty, () => .52).map(card =>
        card.explanation.match(/al grupo de (.+)\. .+pertenece al de (.+)\./)?.slice(1) ?? []
      );
    expect(getExplanationGroups('tranquilo').every(groups => groups.length === 2 && groups[0] !== groups[1])).toBe(true);
    expect(getExplanationGroups('reto').every(groups => groups.length === 2 && groups[0] !== groups[1])).toBe(true);
    expect(getExplanationGroups('tranquilo')).not.toEqual(getExplanationGroups('reto'));
  });
});