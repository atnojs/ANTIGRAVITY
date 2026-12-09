import { celebrate } from "../../components/Victory";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Lightbulb,
  Printer,
  RotateCcw,
  Save,
} from 'lucide-react';
import { WORD_CATEGORIES, pictureClues } from './wordBank';
import {
  WORD_SEARCH_PRESETS,
  generateWordSearch,
  snapSelectionCells,
} from './wordSearchEngine';
import { formatDuration, labelWordSearchSize } from '../../lib/format';
import { addGameHistory, saveLibraryItem, upsertSavedGame } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import type {
  PrintJob,
  SavedGame,
  WordPlacement,
  WordSearchSize,
  WordSearchState,
} from '../../types/game';

interface WordSearchGameProps {
  initialSavedGame?: SavedGame | null;
  initialLibraryPayload?: WordSearchState | null;
  initialLibraryTitle?: string | null;
  onOpenPrint: (job: PrintJob) => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
  onRequireAuth: () => void;
}

function createInitialState(
  size: WordSearchSize = 'mediana',
  categoryId = 'animales',
  wordCount = WORD_SEARCH_PRESETS.mediana.defaultWords
): WordSearchState {
  const generated = generateWordSearch({
    size,
    wordCount,
    source: 'category',
    categoryId,
    customWordsText: '',
    allowDiagonals: true,
    allowReverse: true,
  });

  return {
    size,
    gridSize: generated.gridSize,
    grid: generated.grid,
    words: generated.words,
    placements: generated.placements,
    foundWords: [],
    categoryId,
    customWordsText: '',
    allowDiagonals: true,
    allowReverse: true,
    elapsedSeconds: 0,
    completed: false,
  };
}

function placementLineCoords(p: WordPlacement, gridSize: number) {
  const step = 100 / gridSize;
  const x1 = (p.col + 0.5) * step;
  const y1 = (p.row + 0.5) * step;
  const x2 = (p.col + p.dc * (p.word.length - 1) + 0.5) * step;
  const y2 = (p.row + p.dr * (p.word.length - 1) + 0.5) * step;
  return { x1, y1, x2, y2, strokeWidth: step * 0.72 };
}

export function WordSearchGame({
  initialSavedGame,
  initialLibraryPayload,
  initialLibraryTitle,
  onOpenPrint,
  onNotify,
  onRequireAuth,
}: WordSearchGameProps) {
  const { user } = useAuth();
  const [savedGameId, setSavedGameId] = useState<string | undefined>(initialSavedGame?.id);
  const [puzzleTitle, setPuzzleTitle] = useState<string>(() => {
    if (initialSavedGame) return initialSavedGame.title;
    if (initialLibraryTitle) return initialLibraryTitle;
    return 'Sopa de letras: Animales';
  });

  const [state, setState] = useState<WordSearchState>(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'sopa') {
      return initialSavedGame.state as WordSearchState;
    }
    if (initialLibraryPayload) {
      return {
        ...initialLibraryPayload,
        foundWords: [],
        elapsedSeconds: 0,
        completed: false,
      };
    }
    return createInitialState();
  });

  // Controles de configuración
  const [cfgSize, setCfgSize] = useState<WordSearchSize>(state.size);
  const [cfgWordCount, setCfgWordCount] = useState<number>(
    Math.max(WORD_SEARCH_PRESETS[state.size].minWords, state.words.length || WORD_SEARCH_PRESETS[state.size].defaultWords)
  );
  const [cfgSource, setCfgSource] = useState<'category' | 'custom'>(
    state.customWordsText ? 'custom' : 'category'
  );
  const [cfgCategoryId, setCfgCategoryId] = useState<string>(state.categoryId || 'animales');
  const [cfgCustomText, setCfgCustomText] = useState<string>(state.customWordsText || '');
  const [cfgDiagonals, setCfgDiagonals] = useState<boolean>(state.allowDiagonals);
  const [cfgReverse, setCfgReverse] = useState<boolean>(state.allowReverse);

  // Interacción con el tablero
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [dragStart, setDragStart] = useState<[number, number] | null>(null);
  const [dragCurr, setDragCurr] = useState<[number, number] | null>(null);
  const [saving, setSaving] = useState(false);
  const recordedWinRef = useRef(state.completed);

  useEffect(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'sopa') {
      const s = initialSavedGame.state as WordSearchState;
      setSavedGameId(initialSavedGame.id);
      setPuzzleTitle(initialSavedGame.title);
      setState(s);
      setCfgSize(s.size);
      setCfgWordCount(Math.max(WORD_SEARCH_PRESETS[s.size].minWords, s.words.length));
      setCfgSource(s.customWordsText ? 'custom' : 'category');
      setCfgCategoryId(s.categoryId);
      setCfgCustomText(s.customWordsText);
      setCfgDiagonals(s.allowDiagonals);
      setCfgReverse(s.allowReverse);
      recordedWinRef.current = s.completed;
    }
  }, [initialSavedGame]);

  useEffect(() => {
    if (initialLibraryPayload) {
      setSavedGameId(undefined);
      setPuzzleTitle(initialLibraryTitle || 'Sopa de letras guardada');
      setState({
        ...initialLibraryPayload,
        foundWords: [],
        elapsedSeconds: 0,
        completed: false,
      });
      setCfgSize(initialLibraryPayload.size);
      recordedWinRef.current = false;
    }
  }, [initialLibraryPayload, initialLibraryTitle]);

  useEffect(() => {
    if (state.completed) return;
    const id = window.setInterval(() => {
      setState((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.completed]);

  const preset = WORD_SEARCH_PRESETS[cfgSize];

  function handleSizeSelect(nextSize: WordSearchSize) {
    setCfgSize(nextSize);
    const nextPreset = WORD_SEARCH_PRESETS[nextSize];
    setCfgWordCount((prev) =>
      Math.min(nextPreset.maxWords, Math.max(nextPreset.minWords, prev))
    );
  }

  function handleGenerate() {
    const generated = generateWordSearch({
      size: cfgSize,
      wordCount: cfgWordCount,
      source: cfgSource,
      categoryId: cfgCategoryId,
      customWordsText: cfgCustomText,
      allowDiagonals: cfgDiagonals,
      allowReverse: cfgReverse,
    });

    if (generated.words.length === 0) {
      onNotify(
        'Escribe al menos una palabra válida (mínimo 3 letras y más corta que el tablero).',
        'error'
      );
      return;
    }

    if (generated.skippedWords.length > 0) {
      onNotify(
        `No cupieron ${generated.skippedWords.length} palabras (${generated.skippedWords.slice(0, 3).join(', ')}).`,
        'info'
      );
    }

    const catLabel =
      cfgSource === 'custom'
        ? 'Palabras propias'
        : WORD_CATEGORIES.find((c) => c.id === cfgCategoryId)?.label ?? 'Temática';

    setSavedGameId(undefined);
    setPuzzleTitle(`Sopa de letras: ${catLabel}`);
    setDragStart(null);
    setDragCurr(null);
    recordedWinRef.current = false;

    setState({
      size: cfgSize,
      gridSize: generated.gridSize,
      grid: generated.grid,
      words: generated.words,
      placements: generated.placements,
      foundWords: [],
      categoryId: cfgCategoryId,
      customWordsText: cfgSource === 'custom' ? cfgCustomText : '',
      allowDiagonals: cfgDiagonals,
      allowReverse: cfgReverse,
      elapsedSeconds: 0,
      completed: false,
    });
  }

  const activeCells = useMemo(() => {
    if (!dragStart || !dragCurr) return [];
    return snapSelectionCells(dragStart[0], dragStart[1], dragCurr[0], dragCurr[1], state.gridSize)
      .cells;
  }, [dragStart, dragCurr, state.gridSize]);

  const recordWinIfNeeded = useCallback(
    async (finalState: WordSearchState, title: string) => {
      if (recordedWinRef.current) return;
      recordedWinRef.current = true;
      if (!user) return;
      try {
        await addGameHistory({
          userId: user.id,
          gameType: 'sopa',
          title,
          difficulty: labelWordSearchSize(finalState.size),
          durationSeconds: finalState.elapsedSeconds,
          mistakes: 0,
        });
      } catch {
        // Silencioso
      }
    },
    [user]
  );

  const commitSelection = useCallback(
    (cells: [number, number][]) => {
      if (cells.length < 2) return;
      const forward = cells.map(([r, c]) => state.grid[r][c]).join('');
      const backward = [...forward].reverse().join('');

      const matched = state.words.find(
        (w) => !state.foundWords.includes(w) && (w === forward || w === backward)
      );

      if (!matched) return;

      const nextFound = [...state.foundWords, matched];
      const won = nextFound.length === state.words.length;
      const nextState: WordSearchState = {
        ...state,
        foundWords: nextFound,
        completed: won,
      };
      setState(nextState);

      if (won) {
        celebrate(); onNotify('¡Has encontrado todas las palabras!', 'success');
        void recordWinIfNeeded(nextState, puzzleTitle);
      } else {
        onNotify(`Encontrada: ${matched}`, 'success');
      }
    },
    [state, onNotify, recordWinIfNeeded, puzzleTitle]
  );

  function cellFromPointer(clientX: number, clientY: number): [number, number] | null {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    if (relX < 0 || relX >= 1 || relY < 0 || relY >= 1) return null;
    const col = Math.min(state.gridSize - 1, Math.max(0, Math.floor(relX * state.gridSize)));
    const row = Math.min(state.gridSize - 1, Math.max(0, Math.floor(relY * state.gridSize)));
    return [row, col];
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (state.completed) return;
    const cell = cellFromPointer(e.clientX, e.clientY);
    if (!cell) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart(cell);
    setDragCurr(cell);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStart) return;
    const cell = cellFromPointer(e.clientX, e.clientY);
    if (cell) setDragCurr(cell);
  }

  function handlePointerUp() {
    if (!dragStart || !dragCurr) return;
    const { cells } = snapSelectionCells(
      dragStart[0],
      dragStart[1],
      dragCurr[0],
      dragCurr[1],
      state.gridSize
    );
    commitSelection(cells);
    setDragStart(null);
    setDragCurr(null);
  }

  function handleHint() {
    if (state.completed) return;
    const remaining = state.words.filter((w) => !state.foundWords.includes(w));
    if (remaining.length === 0) return;
    const target = remaining[0];
    const nextFound = [...state.foundWords, target];
    const won = nextFound.length === state.words.length;
    const nextState: WordSearchState = {
      ...state,
      foundWords: nextFound,
      completed: won,
    };
    setState(nextState);
    onNotify(`Pista aplicada: ${target}`, 'info');
    if (won) {
      void recordWinIfNeeded(nextState, puzzleTitle);
    }
  }

  async function handleSaveProgress() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const pct = state.words.length
        ? Math.round((state.foundWords.length / state.words.length) * 100)
        : 0;
      const saved = await upsertSavedGame({
        id: savedGameId,
        userId: user.id,
        gameType: 'sopa',
        title: puzzleTitle,
        difficulty: labelWordSearchSize(state.size),
        state,
        progressPct: pct,
        elapsedSeconds: state.elapsedSeconds,
      });
      setSavedGameId(saved.id);
      onNotify('Sopa de letras guardada.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo guardar la partida.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveToLibrary() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      await saveLibraryItem({
        userId: user.id,
        gameType: 'sopa',
        title: puzzleTitle,
        difficulty: labelWordSearchSize(state.size),
        payload: {
          ...state,
          foundWords: [],
          elapsedSeconds: 0,
          completed: false,
        },
      });
      onNotify('Sopa de letras guardada en tu biblioteca.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo guardar en la biblioteca.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const foundPlacements = useMemo(
    () => state.placements.filter((p) => state.foundWords.includes(p.word)),
    [state.placements, state.foundWords]
  );

  const cellSizeClass =
    state.size === 'pequena'
      ? 'ws-cell--small'
      : state.size === 'mediana'
        ? 'ws-cell--medium'
        : 'ws-cell--large';

  return (
    <section aria-label="Generador y juego de Sopa de letras">
      <div className="workspace-header">
        <div className="workspace-title-group">
          <h1 className="workspace-title">{puzzleTitle}</h1>
          <div className="stat-strip">
            <span className="stat-item">
              Tamaño: <strong className="stat-value">{labelWordSearchSize(state.size)}</strong>
            </span>
            <span className="stat-item">
              Encontradas:{' '}
              <strong className="stat-value">
                {state.foundWords.length}/{state.words.length}
              </strong>
            </span>
            <span className="stat-item">
              Tiempo: <strong className="stat-value">{formatDuration(state.elapsedSeconds)}</strong>
            </span>
          </div>
        </div>

        <div className="workspace-actions">
          <button type="button" className="btn btn--sm" onClick={handleHint} disabled={state.completed}>
            <Lightbulb size={16} />
            Revelar palabra
          </button>
          <button type="button" className="btn btn--sm" onClick={handleSaveProgress} disabled={saving}>
            <Save size={16} />
            Guardar partida
          </button>
          <button type="button" className="btn btn--sm" onClick={handleSaveToLibrary} disabled={saving}>
            <BookmarkPlus size={16} />
            Guardar en biblioteca
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() =>
              onOpenPrint({
                kind: 'sopa', categoryId: state.customWordsText ? undefined : state.categoryId,
                title: puzzleTitle,
                size: state.size,
                gridSize: state.gridSize,
                grid: state.grid,
                words: state.words,
                placements: state.placements,
              })
            }
          >
            <Printer size={16} />
            Imprimir A4
          </button>
        </div>
      </div>

      <div className="workspace-layout">
        <div className="paper-sheet ws-stage">
          {state.completed && (
            <div className="banner-win" role="status">
              <div>
                <strong>¡Sopa de letras completada!</strong>
                <p className="helper-text">
                  Todas las palabras encontradas en {formatDuration(state.elapsedSeconds)}.
                </p>
              </div>
              <button type="button" className="btn btn--primary btn--sm" onClick={handleGenerate}>
                Generar otra
              </button>
            </div>
          )}

          <p className="helper-text">
            Arrastra el ratón o el dedo desde la primera letra hasta la última de cada palabra.
          </p>

          <div
            ref={boardRef}
            className="ws-board-wrap"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              setDragStart(null);
              setDragCurr(null);
            }}
          >
            <svg className="ws-overlay-svg" viewBox="0 0 100 100" aria-hidden="true">
              {foundPlacements.map((p) => {
                const { x1, y1, x2, y2, strokeWidth } = placementLineCoords(p, state.gridSize);
                return (
                  <line
                    key={p.word}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="var(--color-mint)"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    opacity={0.72}
                  />
                );
              })}

              {activeCells.length >= 1 && (() => {
                const first = activeCells[0];
                const last = activeCells[activeCells.length - 1];
                const step = 100 / state.gridSize;
                return (
                  <line
                    x1={(first[1] + 0.5) * step}
                    y1={(first[0] + 0.5) * step}
                    x2={(last[1] + 0.5) * step}
                    y2={(last[0] + 0.5) * step}
                    stroke="var(--color-accent)"
                    strokeWidth={step * 0.72}
                    strokeLinecap="round"
                    opacity={0.85}
                  />
                );
              })()}
            </svg>

            <div
              className="ws-grid"
              style={{
                gridTemplateColumns: `repeat(${state.gridSize}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${state.gridSize}, minmax(0, 1fr))`,
              }}
              role="grid"
              aria-label="Cuadrícula de sopa de letras"
            >
              {state.grid.map((row, r) =>
                row.map((letter, c) => (
                  <div key={`${r}-${c}`} role="gridcell" className={`ws-cell ${cellSizeClass}`}>
                    {letter}
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{ width: '100%' }}>
            <h2 style={{ marginBottom: 'var(--space-xs)' }}>Palabras a encontrar</h2>
            <div className="ws-word-list">
              {state.words.map((word) => {
                const found = state.foundWords.includes(word);
                return (
                  <div
                    key={word}
                    className={`ws-word-chip ${found ? 'ws-word-chip--found' : ''}`}
                  >
                    <span>{state.categoryId === 'dibujos' && !state.customWordsText ? pictureClues[word] : word}</span>
                    <span>{found ? 'Lista' : `${word.length} l.`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="workspace-sidebar">
          <div className="paper-sheet col-gap">
            <h2>Configurar sopa de letras</h2>

            <div className="field">
              <span className="field-label">Tamaño de impresión</span>
              <div className="segmented" role="group" aria-label="Tamaño de la sopa de letras">
                {(['pequena', 'mediana', 'grande'] as WordSearchSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`segmented-btn ${cfgSize === sz ? 'segmented-btn--active' : ''}`}
                    onClick={() => handleSizeSelect(sz)}
                  >
                    {WORD_SEARCH_PRESETS[sz].label}
                  </button>
                ))}
              </div>
              <span className="helper-text">{preset.folioDesc}</span>
            </div>

            <div className="field">
              <label htmlFor="ws-word-count" className="field-label">
                Número de palabras: <strong className="mono-num">{cfgWordCount}</strong>
              </label>
              <input
                id="ws-word-count"
                type="range"
                min={preset.minWords}
                max={preset.maxWords}
                value={cfgWordCount}
                onChange={(e) => setCfgWordCount(Number(e.target.value))}
              />
              <span className="helper-text">
                Entre {preset.minWords} y {preset.maxWords} palabras para este tamaño.
              </span>
            </div>

            <div className="field">
              <span className="field-label">Origen de las palabras</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${cfgSource === 'category' ? 'segmented-btn--active' : ''}`}
                  onClick={() => setCfgSource('category')}
                >
                  Categoría
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${cfgSource === 'custom' ? 'segmented-btn--active' : ''}`}
                  onClick={() => setCfgSource('custom')}
                >
                  Palabras propias
                </button>
              </div>
            </div>

            {cfgSource === 'category' ? (
              <div className="field">
                <label htmlFor="ws-category" className="field-label">
                  Categoría temática
                </label>
                <select
                  id="ws-category"
                  className="select"
                  value={cfgCategoryId}
                  onChange={(e) => setCfgCategoryId(e.target.value)}
                >
                  {WORD_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="field">
                <label htmlFor="ws-custom-words" className="field-label">
                  Escribe tus palabras (una por línea o separadas por comas)
                </label>
                <textarea
                  id="ws-custom-words"
                  className="textarea"
                  placeholder="SOL, LUNA, ESTRELLA, MONTAÑA..."
                  value={cfgCustomText}
                  onChange={(e) => setCfgCustomText(e.target.value)}
                />
              </div>
            )}

            <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
              <input
                type="checkbox"
                checked={cfgDiagonals}
                onChange={(e) => setCfgDiagonals(e.target.checked)}
              />
              Incluir palabras en diagonal
            </label>

            <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
              <input
                type="checkbox"
                checked={cfgReverse}
                onChange={(e) => setCfgReverse(e.target.checked)}
              />
              Incluir palabras al revés
            </label>

            <button type="button" className="btn btn--primary" onClick={handleGenerate}>
              <RotateCcw size={16} />
              Generar sopa de letras
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}


