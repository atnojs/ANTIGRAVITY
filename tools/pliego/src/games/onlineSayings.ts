
import { shuffle, type Level, type QuizCard } from './familyEngine';

const wiki = 'https://es.wiktionary.org';
const category = 'Categoría:ES:Refranes';
export const sayingsSource = wiki + '/wiki/' + encodeURIComponent(category);
export const sayingsLicense = 'https://creativecommons.org/licenses/by-sa/4.0/';
type WikiSaying = { title: string; pageid: number };
type ParsedSaying = { start: string; end: string; pageid: number; title: string };
let cache: WikiSaying[] | undefined;

export function fold(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function split(row: WikiSaying): ParsedSaying | null {
  const title = row.title.trim().replace(/\s+/gu, ' ').replace(/[.!?]+$/u, '');
  if (title.length < 15 || title.length > 110 || !/^[\p{L} ,;—'’¿?¡!.-]+$/u.test(title)) return null;
  const words = fold(title).split(' ');
  // Una criba básica para evitar vocabulario vulgar y alusiones explícitas en el modo familiar.
  if (words.some(word => /^(put[oa]s?|jod\w*|coñ\w*|con[oó]|cul[oa]s?|mierd\w*|maric\w*|cag\w*|viola\w*|folla\w*|tetas?|pene|vagina|verg\w*|nazis?|negro|negra|matar|mat[aó]|golpe|borrach\w*|cornud\w*|cojon\w*|cabr[oó]n\w*)$/u.test(word))) return null;
  const clause = title.split(/[,;]/u);
  const items = title.split(' ');
  if (items.length < 5) return null;
  const middle = Math.ceil(items.length / 2);
  const byClause = clause.length === 2 && clause.every(part => part.trim().split(' ').length >= 2 && part.length <= 60);
  const start = byClause ? clause[0] : items.slice(0, middle).join(' ');
  const end = (byClause ? clause[1] : items.slice(middle).join(' ')).trim();
  if (end.length < 5 || end.length > 66 || start.length > 72) return null;
  return { title, pageid: row.pageid, start: start.charAt(0).toUpperCase() + start.slice(1), end };
}

export function buildOnlineQuiz(
  entries: readonly WikiSaying[], level: Level, keyword: string,
  previous: readonly number[] = [], random = Math.random,
): { cards: QuizCard[]; matches: number } {
  const pool = [...new Map(entries.map(split).filter((entry): entry is ParsedSaying => Boolean(entry))
    .map(entry => [fold(entry.start), entry])).values()];
  const search = fold(keyword).split(' ').filter(Boolean);
  const matches = pool.filter(entry => search.every(term => fold(entry.title).includes(term)));
  const fresh = shuffle(matches.filter(entry => !previous.includes(entry.pageid)), random);
  const repeated = shuffle(matches.filter(entry => previous.includes(entry.pageid)), random);
  const count = level === 'tranquilo' ? 3 : 4;
  const cards = [...fresh, ...repeated].slice(0, 6).flatMap(entry => {
    const alternatives = [...new Map(pool.filter(other => fold(other.end) !== fold(entry.end) &&
      Math.abs(other.end.length - entry.end.length) < 38).map(other => [fold(other.end), other.end])).values()];
    if (alternatives.length < count) return [];
    return [{
      prompt: entry.start + '…', answer: entry.end,
      options: shuffle([entry.end, ...shuffle(alternatives, random).slice(0, count)], random),
      hint: 'La primera palabra del final es «' + entry.end.split(' ')[0] + '».',
      source: { id: entry.pageid, url: wiki + '/?curid=' + entry.pageid },
    }];
  });
  return { cards, matches: matches.length };
}

async function fromWiktionary(): Promise<WikiSaying[]> {
  const all: WikiSaying[] = [];
  let continuation: string | undefined;
  // El catálogo cabe normalmente en una llamada. Limita la paginación y no envía texto de búsqueda.
  for (let page = 0; page < 3; page++) {
    const params = new URLSearchParams({
      action: 'query', list: 'categorymembers', cmtitle: category, cmnamespace: '0',
      cmtype: 'page', cmlimit: '500', format: 'json', formatversion: '2', origin: '*',
    });
    if (continuation) params.set('cmcontinue', continuation);
    const response = await fetch(wiki + '/w/api.php?' + params, {
      credentials: 'omit', signal: AbortSignal.timeout(9000), referrerPolicy: 'no-referrer',
    });
    if (!response.ok) throw new Error('No se pudo consultar Wikcionario.');
    const payload = await response.json() as { query?: { categorymembers?: unknown[] }; continue?: { cmcontinue?: string } };
    if (!Array.isArray(payload.query?.categorymembers)) throw new Error('El catálogo no respondió.');
    for (const raw of payload.query.categorymembers) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Partial<WikiSaying>;
      if (typeof item.title === 'string' && typeof item.pageid === 'number' && Number.isSafeInteger(item.pageid) && item.pageid > 0) {
        all.push({ title: item.title, pageid: item.pageid });
      }
    }
    continuation = payload.continue?.cmcontinue;
    if (!continuation) break;
  }
  if (all.length < 3) throw new Error('No hay refranes disponibles.');
  return all;
}

export async function fetchOnlineSayings(): Promise<WikiSaying[]> {
  if (!cache) cache = await fromWiktionary();
  return cache;
}

