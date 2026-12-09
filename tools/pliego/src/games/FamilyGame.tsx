import {useRoundHistory} from '../lib/useRoundHistory';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Lightbulb, Printer, RefreshCw, Search } from 'lucide-react';
import type { PrintJob } from '../types/game';
import { buildLocalSayings, games, type FamilyGameId, type Level, type MemoryPicture, type QuizKind, type QuizCard } from './familyEngine';
import { buildIntruderQuiz, intruderSignature } from './intruderEngine';
import { buildOnlineQuiz, fetchOnlineSayings, sayingsLicense, sayingsSource } from './onlineSayings';
import { MemoryGame } from './MemoryGame';
import '../styles/family.css';

type Props = { game: FamilyGameId; onBack: () => void; onPrint: (job: PrintJob) => void };
type PlayProps = { cards: QuizCard[]; onPrint: Props['onPrint']; onAgain: () => void; busy: boolean };

function Picture({ icon, name }: MemoryPicture) {
  return <><span className="family-picture" aria-hidden="true">{icon}</span><span>{name}</span></>;
}

export function FamilyPrintSheet({ job, includeSolution }: {
  job: Extract<PrintJob, { kind: 'familia' }>; includeSolution: boolean;
}) {
  if (job.game === 'memoria') {
    return <section className="family-print">
      <h2>{job.title}</h2>
      <p>Recorta por las líneas. Mezcla las cartas, ponlas boca abajo y busca las parejas.</p>
      <div className="family-print-cards">{job.cards.map((card, i) => <div key={i}><Picture {...card} /></div>)}</div>
    </section>;
  }
  return <>
    <section className="family-print">
      <h2>{job.title}</h2>
      <p>{job.game === 'refranes' ? 'Rodea la opción que completa cada refrán.' : 'Rodea la palabra que no encaja en cada fila.'}</p>
      {job.questions.some(card => card.source) && <p className="family-print-source">Fuente: <a href={sayingsSource}>Wikcionario</a>, <a href={sayingsLicense}>CC BY-SA</a>. Refranes adaptados como ejercicios.</p>}
      <ol>{job.questions.map((card, i) => <li key={i}>
        {job.game === 'refranes' && <strong>{card.prompt}</strong>}
        <div className="family-print-options">{card.options.map(option => <span key={option}>□ {option}</span>)}</div>
      </li>)}</ol>
    </section>
    {includeSolution && <section className="family-print print-page-break">
      <h2>{job.title}: soluciones</h2>
      <ol>{job.questions.map((card, i) => <li key={i}>
        <strong>{job.game === 'refranes' ? card.prompt + ' ' : ''}{card.answer}</strong>
        {card.source && <> · <a href={card.source.url}>Fuente</a></>}
      </li>)}</ol>
    </section>}
  </>;
}

function Quiz({ game, cards, onPrint, onAgain, busy }: PlayProps & { game: QuizKind }) {
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [tried, setTried] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const prompt = useRef<HTMLHeadingElement>(null);
  const {finishRound}=useRoundHistory(game, cards.length+" ejercicios");
  const card = cards[index];
  const title = games.find(item => item.id === game)!.title;
  function next() {
    if (index + 1 === cards.length) setFinished(true);
    else { setIndex(index + 1); setSolved(false); setShowHint(false); setTried([]); setFeedback(''); }
    window.requestAnimationFrame(() => prompt.current?.focus());
  }
  function choose(answer: string) {
    if (solved || tried.includes(answer)) return;
    if (answer === card.answer) {
      setSolved(true); if(index+1===cards.length) finishRound();
      setFeedback(game === 'refranes' ? '¡Correcto! ' + card.prompt + ' ' + card.answer + '.' : '¡Correcto! ' + (card.explanation ?? ('La palabra intrusa es «' + card.answer + '».')));
    } else {
      setTried([...tried, answer]);
      if(game==='refranes'){
        if(tried.length===0){setFeedback('Te queda una oportunidad. Elige otro final.');return}
        setSolved(true);
        setFeedback(card.prompt.replace(/[.…]+$/u,'')+' '+card.answer+'.');
        return;
      }
      setFeedback('Esa no es. Prueba otra opción.');
    }
  }
  return <>
    <div className="family-actions">
      <button type="button" className="btn" onClick={() => onPrint({ kind: 'familia', game, title, questions: cards })}><Printer size={20} /> Imprimir A4</button>
    </div>
    {finished ? <section className="family-panel">
      <h2 ref={prompt} tabIndex={-1}>¡Ronda completada!</h2>
      <p>Has resuelto los {cards.length} ejercicios. ¿Una ronda más?</p>
      <button type="button" className="btn btn--primary" disabled={busy} onClick={onAgain}><RefreshCw size={18} /> Jugar otra ronda</button>
    </section> : <section className="family-panel" aria-label="Ejercicio actual">
      <p className="family-count">Ejercicio {index + 1} de {cards.length}</p>
      <h2 ref={prompt} tabIndex={-1}>{card.prompt}</h2>
      <div className="family-choices">
        {card.options.map(answer => <button key={answer} type="button"
          className={'family-choice' + (solved && answer === card.answer ? ' is-right' : tried.includes(answer) ? ' is-tried' : '')}
          aria-disabled={solved || tried.includes(answer)}
          onClick={() => choose(answer)}>
          {answer}{tried.includes(answer) && <small>No encaja</small>}{solved && answer === card.answer && <small>Correcta</small>}
        </button>)}
      </div>
      <p className="family-feedback" role="status">{feedback}</p>
      <div className="family-actions">
        <button type="button" className="btn" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}><Lightbulb size={20} /> {showHint ? 'Ocultar pista' : 'Ver pista'}</button>
        {solved && <button type="button" className="btn btn--primary" onClick={next}>{index + 1 === cards.length ? 'Terminar ronda' : 'Siguiente'} <ArrowRight size={20} /></button>}
      </div>
      {showHint && <p className="family-hint">{card.hint}</p>}
      {solved && card.source && <p className="family-source"><a href={card.source.url} target="_blank" rel="noreferrer">Ver este refrán en Wikcionario</a></p>}
    </section>}
  </>;
}


function QuizGame({ game, onPrint }: { game: QuizKind; onPrint: Props['onPrint'] }) {
  const [level, setLevel] = useState<Level>('tranquilo');
  const [round, setRound] = useState<{ id: number; online: boolean; keyword: string; cards: QuizCard[] }>(() => ({
    id: 0, online: false, keyword: '',
    cards: game === 'intruso' ? buildIntruderQuiz('tranquilo') : buildLocalSayings('tranquilo'),
  }));
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  function local(nextLevel: Level) {
    const cards = game === 'intruso'
      ? buildIntruderQuiz(nextLevel, Math.random, round.cards.map(intruderSignature))
      : buildLocalSayings(nextLevel, round.cards.map(card => card.prompt));
    setMessage('');
    setRound({ id: round.id + 1, online: false, keyword: '', cards });
  }

  async function online(keyword: string, nextLevel: Level) {
    if (pending) return;
    setPending(true);
    setMessage('Buscando refranes en Wikcionario…');
    try {
      const pool = await fetchOnlineSayings();
      const lastIds = round.cards.flatMap(card => card.source ? [card.source.id] : []);
      const result = buildOnlineQuiz(pool, nextLevel, keyword, lastIds);
      if (!result.cards.length) {
        setMessage('No encontré refranes jugables con esa búsqueda. Prueba otra palabra o deja la casilla vacía.');
        return;
      }
      setRound({ id: round.id + 1, online: true, keyword, cards: result.cards });
      const status = keyword ? 'Coincidencias para «' + keyword + '»: ' + result.matches + '.' :
        'Ronda preparada con refranes de Wikcionario.';
      setMessage(status);
    } catch {
      setMessage('No se pudo consultar Wikcionario. Puedes volver a intentarlo o jugar con los refranes locales.');
    } finally { setPending(false); }
  }

  function newRound() {
    if (round.online) void online(round.keyword, level);
    else local(level);
  }

  return <>
    <div className="family-actions">
      <label>Nivel de la próxima ronda <select value={level} disabled={pending} onChange={(event) => setLevel(event.target.value as Level)}>
        <option value="tranquilo">Tranquilo</option>
        <option value="reto">Un poco más difícil</option>
      </select></label>
      <button type="button" className="btn btn--primary" disabled={pending} onClick={newRound}>
        <RefreshCw size={18} /> {game === 'intruso' ? 'Generar nuevo intruso' : 'Nueva ronda'}
      </button>
    </div>
    {game === 'refranes' && <form className="family-search" onSubmit={(event) => {
      event.preventDefault(); void online(search.trim(), level);
    }}>
      <label htmlFor="saying-search">Buscar refranes en internet</label>
      <div className="family-actions">
        <input id="saying-search" value={search} onChange={event => setSearch(event.target.value)} maxLength={70}
          placeholder="Ej.: tiempo, agua o pan" autoComplete="off" disabled={pending} />
        <button type="submit" className="btn btn--primary" disabled={pending}><Search size={18} /> Buscar y jugar</button>
        {round.online && <button type="button" className="btn" disabled={pending} onClick={() => local(level)}>Usar refranes locales</button>}
      </div>
      <p className="family-source">Sin palabra se prepara una selección al azar. Fuente: <a href={sayingsSource} target="_blank" rel="noreferrer">Wikcionario</a> · <a href={sayingsLicense} target="_blank" rel="noreferrer">CC BY-SA</a>.</p>
      <p className="family-source family-feedback" role="status">{message}</p>
    </form>}
    <Quiz key={round.id} game={game} cards={round.cards} onPrint={onPrint} onAgain={newRound} busy={pending} />
  </>;
}

export function FamilyGame({ game, onBack, onPrint }: Props) {
  const selected = games.find(item => item.id === game)!;
  return <div className="family-game">
    <button type="button" className="btn family-back" onClick={onBack}><ArrowLeft size={20} /> Volver a los juegos</button>
    <h1>{selected.title}</h1>
    <p>{selected.description} Juega a tu ritmo, sin reloj.</p>
    {game === 'memoria' ? <MemoryGame onPrint={onPrint} /> : <QuizGame game={game} onPrint={onPrint} />}
  </div>;
}
