
import { describe, expect, it } from 'vitest';
import { buildOnlineQuiz, fold } from '../games/onlineSayings';
const entries = [
  'al mal tiempo, buena cara', 'no hay mal que por bien no venga',
  'dime con quién andas, y te diré quién eres', 'quien canta, su mal espanta',
  'a río revuelto, ganancia de pescadores', 'después de la tormenta siempre llega la calma',
  'en abril, aguas mil', 'al pan, pan y al vino, vino',
  'del dicho al hecho, hay mucho trecho', 'al buen tiempo, buena compañía',
].map((title, i) => ({ title, pageid: i + 1 }));
describe('Refranes de una fuente abierta', () => {
  it('busca sin distinguir mayúsculas ni tildes', () => {
    expect(fold('  RÍo? ')).toBe('rio');
    const set = buildOnlineQuiz(entries, 'tranquilo', 'RÍO', [], () => .12);
    expect(set.matches).toBe(1);
    expect(set.cards[0].answer).toBe('ganancia de pescadores');
  });
  it('crea opciones distintas y mantiene la fuente', () => {
    const set = buildOnlineQuiz(entries, 'reto', '', [], () => .37);
    expect(set.cards).toHaveLength(6);
    for (const c of set.cards) {
      expect(new Set(c.options).size).toBe(5);
      expect(c.options.filter(x => x === c.answer)).toHaveLength(1);
      expect(c.source?.url).toMatch(/^https:\/\/es\.wiktionary\.org\/\?curid=\d+$/);
    }
  });
  it('da prioridad a los refranes que no se han usado', () => {
    const a = buildOnlineQuiz(entries, 'reto', '', [1,2], () => .44);
    expect(a.cards.map(card => card.source?.id)).not.toContain(1);
    expect(a.cards.map(card => card.source?.id)).not.toContain(2);
  });
  it('no inventa coincidencias para rellenar una búsqueda', () => {
    expect(buildOnlineQuiz(entries, 'tranquilo', 'helicóptero').cards).toEqual([]);
  });
});
