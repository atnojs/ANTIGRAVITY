import {classics,type Classic} from '../games/clasicos';
import {modes,familyOf,type Mode} from '../games/cuaderno';
import { mentalGames } from '../games/mentalEngine';
import { useEffect, useState } from 'react';
import { Play, Printer, Trash2 } from 'lucide-react';
import { cloudAvailable, switchStorageMode } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { formatDateShort, formatDuration, labelGameType } from '../lib/format';
import { deleteSavedGame, listSavedGames } from '../lib/storage';
import type { AppView } from '../components/TopBar';
import type { SavedGame } from '../types/game';
import { games } from '../games/familyEngine';

interface HomePageProps {
  onNavigate: (view: AppView) => void;
  onResumeGame: (saved: SavedGame) => void;
  onOpenAuth: () => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
}

export function HomePage({
  onNavigate,
  onResumeGame,
  onOpenAuth,
  onNotify,
}: HomePageProps) {
  const { user, mode } = useAuth();
  const [savedGames, setSavedGames] = useState<SavedGame[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setSavedGames([]);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    listSavedGames(user.id)
      .then((rows) => {
        if (!active) return;
        setSavedGames(rows);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar tus partidas.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  async function handleDeleteSaved(id: string) {
    if (!user) return;
    try {
      await deleteSavedGame(user.id, id);
      setSavedGames((prev) => prev.filter((item) => item.id !== id));
      onNotify('Partida eliminada.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo eliminar.', 'error');
    }
  }

  return (
    <div>
      <section className="home-header">
        <div>
          <h1 className="home-title">Pasatiempos listos para jugar o imprimir</h1>
          <p className="home-subtitle">
            Genera sudokus de solución única, sopas de letras, láminas de unir puntos y diez juegos para disfrutar sin reloj.
            Juégalos en pantalla o imprímelos en A4.
          </p>
        </div>
        <span className="tag">
          Base de datos: {mode === 'supabase' ? 'Supabase (Nube)' : 'Modo local navegador'}
        </span>
        {cloudAvailable && <button type="button" className="btn btn--sm" onClick={switchStorageMode}>
          {mode === 'local' ? 'Usar cuenta en la nube' : 'Usar partidas de este navegador'}
        </button>}
      </section>

      <section className="games-grid" aria-label="Juegos disponibles">
        {/* Tarjeta 1: Sudoku */}
        <article className="game-card">
          <div className="col-gap">
            <div className="game-card-preview" aria-hidden="true">
              <svg width="116" height="116" viewBox="0 0 90 90">
                <rect
                  x="3"
                  y="3"
                  width="84"
                  height="84"
                  fill="var(--color-card)"
                  stroke="var(--color-ink)"
                  strokeWidth="2.5"
                />
                <line x1="31" y1="3" x2="31" y2="87" stroke="var(--color-ink)" strokeWidth="2" />
                <line x1="59" y1="3" x2="59" y2="87" stroke="var(--color-ink)" strokeWidth="2" />
                <line x1="3" y1="31" x2="87" y2="31" stroke="var(--color-ink)" strokeWidth="2" />
                <line x1="3" y1="59" x2="87" y2="59" stroke="var(--color-ink)" strokeWidth="2" />
                <text x="17" y="21" textAnchor="middle" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-ink)">5</text>
                <text x="45" y="21" textAnchor="middle" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-accent-2)">3</text>
                <text x="73" y="49" textAnchor="middle" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-ink)">8</text>
                <text x="17" y="77" textAnchor="middle" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-accent-2)">9</text>
                <text x="45" y="49" textAnchor="middle" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-ink)">6</text>
              </svg>
            </div>
            <div>
              <h2 className="game-card-title">Sudoku</h2>
              <p className="game-card-desc">
                Niveles principiante, intermedio y experto con solución única verificada, notas de
                lápiz y hoja de soluciones para imprimir.
              </p>
            </div>
            <div className="game-card-meta">
              <span className="tag">3 niveles</span>
              <span className="tag">1 o 2 por A4</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate('sudoku')}
          >
            <Play size={16} />
            Abrir Sudoku
          </button>
        </article>

        {/* Tarjeta 2: Sopa de letras */}
        <article className="game-card">
          <div className="col-gap">
            <div className="game-card-preview" aria-hidden="true">
              <svg width="132" height="116" viewBox="0 0 120 100">
                <rect
                  x="6"
                  y="6"
                  width="108"
                  height="88"
                  rx="6"
                  fill="var(--color-card)"
                  stroke="var(--color-ink)"
                  strokeWidth="2"
                />
                <line
                  x1="22"
                  y1="34"
                  x2="94"
                  y2="34"
                  stroke="var(--color-mint)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <text x="24" y="39" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--color-ink)">S O L A R</text>
                <text x="24" y="61" fontSize="13" fontFamily="var(--font-mono)" fontWeight="500" fill="var(--color-muted)">M N P Ñ T</text>
                <text x="24" y="81" fontSize="13" fontFamily="var(--font-mono)" fontWeight="500" fill="var(--color-muted)">A R B O L</text>
              </svg>
            </div>
            <div>
              <h2 className="game-card-title">Sopa de letras</h2>
              <p className="game-card-desc">
                Elige el número de palabras y el tamaño físico exacto: pequeña (1/4 de folio),
                mediana (1/2 folio) o grande (1 folio).
              </p>
            </div>
            <div className="game-card-meta">
              <span className="tag">1/4, 1/2 y 1 folio</span>
              <span className="tag">Palabras propias</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate('sopa')}
          >
            <Play size={16} />
            Abrir Sopa de letras
          </button>
        </article>

        {/* Tarjeta 3: Unir los puntos */}
        <article className="game-card">
          <div className="col-gap">
            <div className="game-card-preview" aria-hidden="true">
              <svg width="132" height="116" viewBox="0 0 120 100">
                <polyline
                  points="24,74 44,24 76,24 96,74"
                  fill="none"
                  stroke="var(--color-ink)"
                  strokeWidth="2.5"
                />
                <line
                  x1="96"
                  y1="74"
                  x2="24"
                  y2="74"
                  stroke="var(--color-accent-2)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                {[
                  [24, 74, '1'],
                  [44, 24, '2'],
                  [76, 24, '3'],
                  [96, 74, '4'],
                ].map(([cx, cy, label]) => (
                  <g key={String(label)}>
                    <circle cx={Number(cx)} cy={Number(cy)} r="4" fill="var(--color-ink)" />
                    <text
                      x={Number(cx)}
                      y={Number(cy) - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="var(--color-ink)"
                    >
                      {label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div>
              <h2 className="game-card-title">Unir los puntos</h2>
              <p className="game-card-desc">
                Colección de dibujos vectoriales por niveles para revelar trazando, además de un
                editor para crear e imprimir tus propios diseños.
              </p>
            </div>
            <div className="game-card-meta">
              <span className="tag">Dibujos nuevos</span>
              <span className="tag">Editor propio</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onNavigate('puntos')}
          >
            <Play size={16} />
            Abrir Unir puntos
          </button>
        </article>
        {(Object.keys({...modes,...classics}) as (Mode|Classic)[]).filter(id=>familyOf(id)===id).map(id=><article className="game-card" key={id}><h2 className="game-card-title">{{...modes,...classics}[id]}</h2><button className="btn btn--primary" onClick={()=>onNavigate(id)}>Abrir {{...modes,...classics}[id]}</button></article>)}
        {[...games,...mentalGames].map((game, i) => (
          <article className="game-card" key={game.id}>
            <div className="col-gap">
              <div className="game-card-preview family-home-preview" aria-hidden="true">{['«…»', '≠', '▧ ▧', 'A _', '▦', 'CO·PA', '2 · ?', '?', '◧', 'ABC'][i]}</div>
              <div>
                <h2 className="game-card-title">{game.title}</h2>
                <p className="game-card-desc">{game.description}</p>
              </div>
              <div className="game-card-meta"><span className="tag">Sin reloj</span><span className="tag">A4</span></div>
            </div>
            <button type="button" className="btn btn--primary" onClick={() => onNavigate(game.id)}>
              <Play size={16} /> Abrir {game.title}
            </button>
          </article>
        ))}
      </section>

      <section className="paper-sheet col-gap" aria-label="Partidas en curso">
        <div className="row-between">
          <div>
            <h2>Continuar donde lo dejaste</h2>
            <p className="helper-text">
              {mode === 'supabase' ? 'Tus partidas y tu biblioteca se guardan en tu cuenta.' : 'Tus partidas y tu biblioteca se guardan solo en este navegador.'}
            </p>
          </div>
          {user && (
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => onNavigate('biblioteca')}
            >
              <Printer size={15} />
              Ver biblioteca e historial
            </button>
          )}
        </div>

        {!user ? (
          <div className="empty-state">
            <h3>Inicia sesión para guardar tu progreso</h3>
            <p className="helper-text">
              Puedes jugar e imprimir libremente sin cuenta, o entrar para guardar partidas en curso,
              consultar tus tiempos y archivar tus dibujos propios.
            </p>
            <button type="button" className="btn btn--primary btn--sm" onClick={onOpenAuth}>
              Iniciar sesión o registrarse
            </button>
          </div>
        ) : loading ? (
          <div className="loading-state" aria-busy="true">
            <div className="skeleton-line" />
            <div className="skeleton-line skeleton-line--short" />
          </div>
        ) : error ? (
          <div className="error-state" role="alert">
            <strong>No se pudieron cargar tus partidas</strong>
            <p className="helper-text">{error}</p>
          </div>
        ) : savedGames.length === 0 ? (
          <div className="empty-state">
            <h3>No tienes partidas guardadas todavía</h3>
            <p className="helper-text">
              Abre Sudoku, Sopa de letras o Unir los puntos y pulsa «Guardar partida» cuando quieras continuar
              más tarde.
            </p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pasatiempo</th>
                  <th>Juego</th>
                  <th>Nivel / Tamaño</th>
                  <th>Progreso</th>
                  <th>Tiempo</th>
                  <th>Guardado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {savedGames.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                    </td>
                    <td>{labelGameType(item.gameType)}</td>
                    <td>{item.difficulty}</td>
                    <td className="mono-num">{item.progressPct}%</td>
                    <td className="mono-num">{formatDuration(item.elapsedSeconds)}</td>
                    <td className="mono-num">{formatDateShort(item.updatedAt)}</td>
                    <td>
                      <div className="row-gap">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => onResumeGame(item)}
                        >
                          <Play size={14} />
                          Reanudar
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => void handleDeleteSaved(item.id)}
                          aria-label={`Eliminar ${item.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}






