import {useRoundHistory} from '../lib/useRoundHistory';
import { useRef, useState } from 'react';
import { Lightbulb, Printer, RefreshCw } from 'lucide-react';
import type { PrintJob } from '../types/game';
import { buildMemoryDeck, memoryThemes, pairCounts, type MemoryTheme, type PairCount } from './memoryEngine';
import '../styles/memory.css';

type Config = { theme: MemoryTheme; count: PairCount };
const start: Config = { theme: 'mezcla', count: 6 };

export function MemoryGame({ onPrint }: { onPrint: (job: PrintJob) => void }) {
  const [config, setConfig] = useState<Config>(start);
  const [board, setBoard] = useState(() => ({ config: start, deck: buildMemoryDeck(start) }));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState('');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const deck = board.deck;
  const themeLabel = memoryThemes.find(theme => theme.id === board.config.theme)!.label;
  const {finishRound,resetHistory}=useRoundHistory("memoria", board.config.count+" parejas");
  const complete = found.length === deck.length;
  const mismatch = open.length === 2;
  const configChanged = config.theme !== board.config.theme || config.count !== board.config.count;

  function generate() {
    resetHistory(); setBoard({ config, deck: buildMemoryDeck({ ...config, previous: deck }) });
    setOpen([]);
    setFound([]);
    setFeedback(`Nuevo tablero: ${config.count} parejas.`);
    window.requestAnimationFrame(() => heading.current?.focus());
  }

  function cover(returnFocus: boolean) {
    const first = open[0];
    setOpen([]);
    setFeedback('Las dos cartas están boca abajo.');
    if (returnFocus) window.requestAnimationFrame(() => buttons.current[first]?.focus());
  }

  function turn(id: number, keyboard: boolean) {
    if (mismatch && open.includes(id)) {
      cover(keyboard);
      return;
    }
    if (found.includes(id) || open.includes(id)) return;
    if (!open.length || mismatch) {
      setOpen([id]);
      setFeedback(deck[id].name + '. Gira otra carta.');
      return;
    }
    if (deck[open[0]].name === deck[id].name) {
      const nowFound = [...found, open[0], id];
      setFound(nowFound); if(nowFound.length===deck.length) finishRound();
      setOpen([]);
      setFeedback(nowFound.length < deck.length
        ? '¡Pareja encontrada: ' + deck[id].name + '!'
        : '¡Has encontrado todas las parejas!');
      if (keyboard && nowFound.length < deck.length) {
        const positions = [...deck.slice(id + 1), ...deck.slice(0, id)];
        const next = positions.find(card => !nowFound.includes(card.id));
        if (next) window.requestAnimationFrame(() => buttons.current[next.id]?.focus());
      }
    } else {
      setOpen([open[0], id]);
      setFeedback('No son iguales: ' + deck[open[0]].name + ' y ' + deck[id].name + '. Elige otra carta para continuar.');
    }
  }

  return <>
    <form className="family-actions memory-settings" aria-label="Configurar tablero de memoria"
      onSubmit={event => { event.preventDefault(); generate(); }}>
      <label>Tema
        <select value={config.theme} onChange={event => setConfig({ ...config, theme: event.target.value as MemoryTheme })}>
          {memoryThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.label}</option>)}
        </select>
      </label>
      <label>Número de parejas
        <select value={config.count} onChange={event => setConfig({ ...config, count: Number(event.target.value) as PairCount })}>
          {pairCounts.map(count => <option key={count} value={count}>{count}</option>)}
        </select>
      </label>
      <button type="submit" className="btn btn--primary"><RefreshCw size={18} aria-hidden="true" /> Generar tablero</button>
    </form>
    {configChanged && <p className="memory-pending">Pulsa «Generar tablero» para aplicar la nueva configuración.</p>}
    <div className="family-actions">
      <button type="button" className="btn" onClick={() => onPrint({ kind: 'familia', game: 'memoria', title: 'Memoria de parejas: ' + themeLabel, cards: deck })}><Printer size={20} aria-hidden="true" /> Imprimir cartas A4</button>
      <button type="button" className="btn" aria-expanded={hint} aria-controls="memory-help" onClick={() => setHint(!hint)}><Lightbulb size={20} aria-hidden="true" /> {hint ? 'Ocultar ayuda' : 'Ver ayuda'}</button>
    </div>
    <p id="memory-help" className="family-hint" hidden={!hint}>{open.length === 1 ? 'Busca la otra carta de «' + deck[open[0]].name + '».' : 'Mira la ilustración y recuerda dónde estaba. Las parejas encontradas se quedan visibles.'}</p>
    <section className="family-panel" aria-labelledby="memory-heading">
      <h2 id="memory-heading" tabIndex={-1} ref={heading}>Encuentra las parejas</h2>
      <p className="family-count">Parejas encontradas: {found.length / 2} de {board.config.count}</p>
      <p className="memory-board-theme">Tema del tablero: {themeLabel}</p>
      <div className="family-deck memory-deck" aria-label="Cartas de memoria">
        {deck.map((card, i) => {
          const paired = found.includes(i);
          const turned = open.includes(i);
          const revealed = paired || turned;
          const inactive = paired || (!mismatch && turned);
          return <button key={i} ref={node => { buttons.current[i] = node; }} type="button"
            className={'family-card' + (revealed ? ' is-open' : '') + (paired ? ' is-right' : '')}
            aria-label={'Carta ' + (i + 1) + (revealed ? ': ' + card.name + (paired ? ', pareja encontrada' : mismatch ? ', pulsar para tapar las dos cartas' : '') : ', boca abajo')}
            aria-disabled={inactive} tabIndex={inactive ? -1 : 0}
            onClick={event => turn(i, event.detail === 0)}>
            {revealed ? <><span className="family-picture" aria-hidden="true">{card.icon}</span><span>{card.name}</span></>
              : <><b aria-hidden="true">?</b><span aria-hidden="true">{i + 1}</span></>}
            {paired && <small>Encontrada</small>}
          </button>;
        })}
      </div>
      <p className="family-feedback" role="status">{feedback}</p>
      {mismatch && <button type="button" className="btn btn--primary" onClick={event => cover(event.detail === 0)}>Volver a taparlas</button>}
      {complete && <button type="button" className="btn btn--primary" onClick={generate}><RefreshCw size={18} aria-hidden="true" /> Jugar otra ronda</button>}
    </section>
  </>;
}