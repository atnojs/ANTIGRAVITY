import {modes} from '../games/cuaderno';
import {classics} from '../games/clasicos';
import {mentalGames} from '../games/mentalEngine';
import {games} from '../games/familyEngine';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Play, Printer, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDateShort, formatDuration, labelGameType } from '../lib/format';
import {
  deleteLibraryItem,
  deleteSavedGame,
  listGameHistory,
  listLibraryItems,
  listSavedGames,
} from '../lib/storage';
import type {
  DotDrawing,
  GameHistoryEntry,
  HistoryGameType,
  LibraryItem,
  PrintJob,
  SavedGame,
  SudokuState,
  WordSearchState,
} from '../types/game';

export type LibraryTab = 'en-curso' | 'guardados' | 'historial';

interface LibraryPageProps {
  activeTab: LibraryTab;
  onChangeTab: (tab: LibraryTab) => void;
  onResumeGame: (saved: SavedGame) => void;
  onPlayLibraryItem: (item: LibraryItem) => void;
  onOpenPrint: (job: PrintJob) => void;
  onOpenAuth: () => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
}

export function LibraryPage({
  activeTab,
  onChangeTab,
  onResumeGame,
  onPlayLibraryItem,
  onOpenPrint,
  onOpenAuth,
  onNotify,
}: LibraryPageProps) {
  const { user } = useAuth();
  const [savedGames, setSavedGames] = useState<SavedGame[]>([]);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [history, setHistory] = useState<GameHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | HistoryGameType>('all');

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [s, l, h] = await Promise.all([
        listSavedGames(user.id),
        listLibraryItems(user.id),
        listGameHistory(user.id),
      ]);
      setSavedGames(s);
      setLibraryItems(l);
      setHistory(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar tu biblioteca.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setSavedGames([]);
      setLibraryItems([]);
      setHistory([]);
      return;
    }
    void loadAll();
  }, [user, loadAll]);

  const stats = useMemo(() => {
    const totalCompleted = history.length;
    const totalSeconds = history.reduce((sum, h) => sum + h.durationSeconds, 0);
    const avgSeconds = totalCompleted > 0 ? Math.round(totalSeconds / totalCompleted) : 0;
    return {
      totalCompleted,
      avgSeconds,
      savedCount: savedGames.length,
      libraryCount: libraryItems.length,
    };
  }, [history, savedGames.length, libraryItems.length]);

  const filteredHistory = useMemo(
    () =>
      historyFilter === 'all'
        ? history
        : history.filter((entry) => entry.gameType === historyFilter),
    [history, historyFilter]
  );

  function printFromLibrary(item: LibraryItem) {
    if (item.gameType === 'sudoku') {
      const p = item.payload as SudokuState;
      onOpenPrint({
        kind: 'sudoku',
        title: item.title,
        difficulty: p.difficulty,
        puzzle: p.puzzle,
        solution: p.solution,
      });
    } else if (item.gameType === 'sopa') {
      const p = item.payload as WordSearchState;
      onOpenPrint({
        kind: 'sopa', categoryId: p.customWordsText ? undefined : p.categoryId,
        title: item.title,
        size: p.size,
        gridSize: p.gridSize,
        grid: p.grid,
        words: p.words,
        placements: p.placements,
      });
    } else {
      const d = item.payload as DotDrawing;
      onOpenPrint({
        kind: 'puntos',
        title: item.title,
        drawing: d,
      });
    }
  }

  if (!user) {
    return (
      <section className="paper-sheet empty-state">
        <h1>Tu biblioteca personal</h1>
        <p className="helper-text">
          Inicia sesión para consultar tus partidas en curso, los pasatiempos que hayas archivado y
          tu historial de tiempos completados.
        </p>
        <button type="button" className="btn btn--primary" onClick={onOpenAuth}>
          Entrar o crear cuenta
        </button>
      </section>
    );
  }

  return (
    <section className="col-gap" aria-label="Biblioteca personal e historial">
      <div className="workspace-header">
        <div className="workspace-title-group">
          <h1 className="workspace-title">Biblioteca de {user.displayName}</h1>
          <p className="helper-text">
            Reanuda partidas guardadas, reimprime pasatiempos archivados o revisa tus tiempos.
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="Secciones de la biblioteca">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'en-curso'}
            className={`segmented-btn ${activeTab === 'en-curso' ? 'segmented-btn--active' : ''}`}
            onClick={() => onChangeTab('en-curso')}
          >
            Partidas en curso ({savedGames.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'guardados'}
            className={`segmented-btn ${activeTab === 'guardados' ? 'segmented-btn--active' : ''}`}
            onClick={() => onChangeTab('guardados')}
          >
            Biblioteca ({libraryItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'historial'}
            className={`segmented-btn ${activeTab === 'historial' ? 'segmented-btn--active' : ''}`}
            onClick={() => onChangeTab('historial')}
          >
            Historial ({history.length})
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-num">{stats.totalCompleted}</div>
          <div className="stat-card-label">Partidas completadas</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-num">{formatDuration(stats.avgSeconds)}</div>
          <div className="stat-card-label">Tiempo medio</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-num">{stats.savedCount}</div>
          <div className="stat-card-label">Partidas en curso</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-num">{stats.libraryCount}</div>
          <div className="stat-card-label">Pasatiempos archivados</div>
        </div>
      </div>

      <div className="paper-sheet">
        {loading ? (
          <div className="loading-state" aria-busy="true">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line skeleton-line--short" />
          </div>
        ) : error ? (
          <div className="error-state" role="alert">
            <strong>Error al leer los datos</strong>
            <p className="helper-text">{error}</p>
            <button type="button" className="btn btn--sm" onClick={() => void loadAll()}>
              Reintentar
            </button>
          </div>
        ) : activeTab === 'en-curso' ? (
          savedGames.length === 0 ? (
            <div className="empty-state">
              <h3>No hay partidas en curso</h3>
              <p className="helper-text">
                Cuando pulses «Guardar partida» dentro de un juego aparecerá aquí.
              </p>
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Juego</th>
                    <th>Detalle</th>
                    <th>Progreso</th>
                    <th>Tiempo</th>
                    <th>Actualizado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {savedGames.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong></td>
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
                            aria-label={`Eliminar ${item.title}`}
                            onClick={async () => {
                              await deleteSavedGame(user.id, item.id);
                              setSavedGames((prev) => prev.filter((x) => x.id !== item.id));
                              onNotify('Partida eliminada.', 'info');
                            }}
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
          )
        ) : activeTab === 'guardados' ? (
          libraryItems.length === 0 ? (
            <div className="empty-state">
              <h3>Tu biblioteca está vacía</h3>
              <p className="helper-text">
                Guarda sudokus, sopas de letras o tus propios dibujos de unir puntos para volver a
                jugarlos o imprimirlos cuando quieras.
              </p>
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Juego</th>
                    <th>Detalle</th>
                    <th>Guardado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {libraryItems.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong></td>
                      <td>{labelGameType(item.gameType)}</td>
                      <td>{item.difficulty}</td>
                      <td className="mono-num">{formatDateShort(item.createdAt)}</td>
                      <td>
                        <div className="row-gap">
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => onPlayLibraryItem(item)}
                          >
                            <Play size={14} />
                            Jugar
                          </button>
                          <button
                            type="button"
                            className="btn btn--sm"
                            onClick={() => printFromLibrary(item)}
                          >
                            <Printer size={14} />
                            Imprimir
                          </button>
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            aria-label={`Borrar ${item.title}`}
                            onClick={async () => {
                              await deleteLibraryItem(user.id, item.id);
                              setLibraryItems((prev) => prev.filter((x) => x.id !== item.id));
                              onNotify('Eliminado de tu biblioteca.', 'info');
                            }}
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
          )
        ) : (
          <div className="col-gap">
            <div className="row-between">
              <h3>Historial de partidas completadas</h3>
              <label>Filtrar por juego <select value={historyFilter} onChange={e=>setHistoryFilter(e.target.value as 'all'|HistoryGameType)}>
                <option value="all">Todos</option>{(['sudoku','sopa','puntos',...games.map(g=>g.id),...mentalGames.map(g=>g.id),...Object.keys(modes),...Object.keys(classics)] as HistoryGameType[]).map(id=><option key={id} value={id}>{labelGameType(id)}</option>)}
              </select></label>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="empty-state">
                <h3>Sin partidas completadas en esta categoría</h3>
                <p className="helper-text">
                  Completa un pasatiempo mientras tienes la sesión iniciada para registrar tu
                  tiempo.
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
                      <th>Duración</th>
                      <th>Fallos</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((entry) => (
                      <tr key={entry.id}>
                        <td><strong>{entry.title}</strong></td>
                        <td>{labelGameType(entry.gameType)}</td>
                        <td>{entry.difficulty}</td>
                        <td className="mono-num">{formatDuration(entry.durationSeconds)}</td>
                        <td className="mono-num">{entry.mistakes}</td>
                        <td className="mono-num">{formatDateShort(entry.completedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}



