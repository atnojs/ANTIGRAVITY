import { celebrate } from "../../components/Victory";
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  Eraser,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Printer,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import {
  cloneBoard,
  computeSudokuProgress,
  createEmptyNotes,
  generateSudoku,

  getHintCell,
  isBoardCompleteAndValid,
  type Board,
} from './sudokuEngine';
import { formatDuration, labelSudokuDifficulty } from '../../lib/format';
import { addGameHistory, saveLibraryItem, upsertSavedGame } from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import type { PrintJob, SavedGame, SudokuDifficulty, SudokuState } from '../../types/game';

interface SudokuGameProps {
  initialSavedGame?: SavedGame | null;
  initialLibraryPayload?: SudokuState | null;
  initialLibraryTitle?: string | null;
  onOpenPrint: (job: PrintJob) => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
  onRequireAuth: () => void;
}

interface Snapshot {
  board: Board;
  notes: number[][][];
}

function createFreshState(difficulty: SudokuDifficulty): SudokuState {
  const { puzzle, solution } = generateSudoku(difficulty);
  return {
    difficulty,
    puzzle,
    solution,
    board: cloneBoard(puzzle),
    notes: createEmptyNotes(),
    elapsedSeconds: 0,
    mistakes: 0,
    completed: false,
  };
}

export function SudokuGame({
  initialSavedGame,
  initialLibraryPayload,
  initialLibraryTitle,
  onOpenPrint,
  onNotify,
  onRequireAuth,
}: SudokuGameProps) {
  const { user } = useAuth();
  const [savedGameId, setSavedGameId] = useState<string | undefined>(initialSavedGame?.id);
  const [puzzleTitle, setPuzzleTitle] = useState<string>(() => {
    if (initialSavedGame) return initialSavedGame.title;
    if (initialLibraryTitle) return initialLibraryTitle;
    return 'Sudoku Principiante';
  });

  const [state, setState] = useState<SudokuState>(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'sudoku') {
      const s = initialSavedGame.state as SudokuState;
      return {
        ...s,
        board: cloneBoard(s.board),
        notes: s.notes.map((row) => row.map((cell) => [...cell])),
      };
    }
    if (initialLibraryPayload) {
      return {
        ...initialLibraryPayload,
        board: cloneBoard(initialLibraryPayload.puzzle),
        notes: createEmptyNotes(),
        elapsedSeconds: 0,
        mistakes: 0,
        completed: false,
      };
    }
    return createFreshState('principiante');
  });

  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [saving, setSaving] = useState(false);
  const recordedWinRef = useRef(state.completed);

  useEffect(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'sudoku') {
      const s = initialSavedGame.state as SudokuState;
      setSavedGameId(initialSavedGame.id);
      setPuzzleTitle(initialSavedGame.title);
      setState({
        ...s,
        board: cloneBoard(s.board),
        notes: s.notes.map((row) => row.map((cell) => [...cell])),
      });
      setUndoStack([]); setShowErrors(false);
      setSelected(null);
      setPaused(false);
      recordedWinRef.current = s.completed;
    }
  }, [initialSavedGame]);

  useEffect(() => {
    if (initialLibraryPayload) {
      setSavedGameId(undefined);
      setPuzzleTitle(initialLibraryTitle || `Sudoku ${labelSudokuDifficulty(initialLibraryPayload.difficulty)}`);
      setState({
        ...initialLibraryPayload,
        board: cloneBoard(initialLibraryPayload.puzzle),
        notes: createEmptyNotes(),
        elapsedSeconds: 0,
        mistakes: 0,
        completed: false,
      });
      setUndoStack([]); setShowErrors(false);
      setSelected(null);
      setPaused(false);
      recordedWinRef.current = false;
    }
  }, [initialLibraryPayload, initialLibraryTitle]);

  // Temporizador
  useEffect(() => {
    if (paused || state.completed) return;
    const id = window.setInterval(() => {
      setState((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, state.completed]);

  const [showErrors,setShowErrors]=useState(false);

  const pushSnapshot = useCallback((curr: SudokuState) => {
    setUndoStack((prev) => [
      ...prev.slice(-30),
      {
        board: cloneBoard(curr.board),
        notes: curr.notes.map((row) => row.map((c) => [...c])),
      },
    ]);
  }, []);

  const recordWinIfNeeded = useCallback(
    async (finalState: SudokuState, title: string) => {
      if (recordedWinRef.current) return;
      recordedWinRef.current = true;
      if (!user) return;
      try {
        await addGameHistory({
          userId: user.id,
          gameType: 'sudoku',
          title,
          difficulty: labelSudokuDifficulty(finalState.difficulty),
          durationSeconds: finalState.elapsedSeconds,
          mistakes: finalState.mistakes,
        });
      } catch {
        // Silencioso para no interrumpir la celebración
      }
    },
    [user]
  );

  const applyDigit = useCallback(
    (digit: number) => {
      if (!selected || paused || state.completed) return;
      const [r, c] = selected;
      if (state.puzzle[r][c] !== 0) return;

      pushSnapshot(state);

      if (notesMode && digit !== 0) {
        setState((prev) => {
          const nextNotes = prev.notes.map((row) => row.map((cell) => [...cell]));
          const cellNotes = nextNotes[r][c];
          const exists = cellNotes.includes(digit);
          nextNotes[r][c] = exists
            ? cellNotes.filter((n) => n !== digit)
            : [...cellNotes, digit].sort((a, b) => a - b);
          return { ...prev, notes: nextNotes };
        });
        return;
      }

      const nextBoard = cloneBoard(state.board);
      const nextNotes = state.notes.map((row) => row.map((cell) => [...cell]));
      nextBoard[r][c] = digit;
      nextNotes[r][c] = [];

      const isMistake = digit !== 0 && digit !== state.solution[r][c];
      const nextMistakes = isMistake ? state.mistakes + 1 : state.mistakes;
      const won = isBoardCompleteAndValid(nextBoard, state.solution);

      const nextState: SudokuState = {
        ...state,
        board: nextBoard,
        notes: nextNotes,
        mistakes: nextMistakes,
        completed: won,
      };
      setState(nextState);

      if (won) {
        celebrate(); onNotify('Sudoku completado correctamente.', 'success');
        void recordWinIfNeeded(nextState, puzzleTitle);
      }
    },
    [selected, paused, state, notesMode, pushSnapshot, onNotify, recordWinIfNeeded, puzzleTitle]
  );

  // Teclado físico
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (!selected) return;

      if(e.key==='Enter' && e.target instanceof Element && e.target.closest('.sudoku-cell')){
        e.preventDefault();
        const start=selected[0]*9+selected[1];
        for(let step=1;step<=81;step++){const k=(start+step)%81,r=Math.floor(k/9),c=k%9;if(!state.puzzle[r][c]&&!state.board[r][c]){setSelected([r,c]);document.querySelectorAll<HTMLButtonElement>('.sudoku-cell')[k]?.focus();break}}
        return;
      }
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        applyDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        applyDigit(0);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesMode((v) => !v);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((prev) => (prev ? [Math.max(0, prev[0] - 1), prev[1]] : null));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((prev) => (prev ? [Math.min(8, prev[0] + 1), prev[1]] : null));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected((prev) => (prev ? [prev[0], Math.max(0, prev[1] - 1)] : null));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((prev) => (prev ? [prev[0], Math.min(8, prev[1] + 1)] : null));
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, applyDigit,state.board,state.puzzle]);

  function handleNewGame(difficulty: SudokuDifficulty) {
    const fresh = createFreshState(difficulty);
    setState(fresh);
    setSavedGameId(undefined);
    setPuzzleTitle(`Sudoku ${labelSudokuDifficulty(difficulty)}`);
    setSelected(null);
    setUndoStack([]); setShowErrors(false);
    setPaused(false);
    recordedWinRef.current = false;
  }

  function handleUndo() {
    if (undoStack.length === 0 || paused || state.completed) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setState((prev) => ({
      ...prev,
      board: last.board,
      notes: last.notes,
    }));
  }

  function handleHint() {
    if (paused || state.completed) return;
    const hint = getHintCell(state.puzzle, state.board, state.solution);
    if (!hint) return;
    pushSnapshot(state);
    const nextBoard = cloneBoard(state.board);
    nextBoard[hint.row][hint.col] = hint.value;
    const nextNotes = state.notes.map((row) => row.map((cell) => [...cell]));
    nextNotes[hint.row][hint.col] = [];
    const won = isBoardCompleteAndValid(nextBoard, state.solution);
    const nextState: SudokuState = {
      ...state,
      board: nextBoard,
      notes: nextNotes,
      completed: won,
    };
    setSelected([hint.row, hint.col]);
    setState(nextState);
    if (won) {
      celebrate(); onNotify('Sudoku completado.', 'success');
      void recordWinIfNeeded(nextState, puzzleTitle);
    }
  }

  function handleCheckBoard() {
    if (state.completed) return;
    let errors = 0;
    let filled = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (state.board[r][c] !== 0) {
          filled++;
          if (state.board[r][c] !== state.solution[r][c]) {
            errors++;
          }
        }
      }
    }
    if (errors > 0) {
      onNotify(`Hay ${errors} ${errors === 1 ? 'número incorrecto' : 'números incorrectos'} en el tablero.`, 'error');
    } else if (filled === 81) {
      setState((prev) => ({ ...prev, completed: true }));
      celebrate(); onNotify('¡Tablero perfecto! Has completado el sudoku.', 'success');
    } else {
      onNotify('Vas por buen camino: todas las casillas rellenas son correctas.', 'success');
    }
  }

  async function handleSaveProgress() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const saved = await upsertSavedGame({
        id: savedGameId,
        userId: user.id,
        gameType: 'sudoku',
        title: puzzleTitle,
        difficulty: labelSudokuDifficulty(state.difficulty),
        state,
        progressPct: computeSudokuProgress(state.puzzle, state.board),
        elapsedSeconds: state.elapsedSeconds,
      });
      setSavedGameId(saved.id);
      onNotify('Partida guardada en tu cuenta.', 'success');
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
        gameType: 'sudoku',
        title: puzzleTitle,
        difficulty: labelSudokuDifficulty(state.difficulty),
        payload: {
          ...state,
          board: cloneBoard(state.puzzle),
          notes: createEmptyNotes(),
          elapsedSeconds: 0,
          mistakes: 0,
          completed: false,
        },
      });
      onNotify('Sudoku guardado en tu biblioteca personal.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo guardar en la biblioteca.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const selectedVal = selected ? state.board[selected[0]][selected[1]] : 0;

  return (
    <section aria-label="Juego de Sudoku">
      <div className="workspace-header">
        <div className="workspace-title-group">
          <h1 className="workspace-title">{puzzleTitle}</h1>
          <div className="stat-strip">
            <span className="stat-item">
              Nivel: <strong className="stat-value">{labelSudokuDifficulty(state.difficulty)}</strong>
            </span>
            <span className="stat-item">
              Tiempo: <strong className="stat-value">{formatDuration(state.elapsedSeconds)}</strong>
            </span>
            {(showErrors || state.completed) && <span className="stat-item">
              Fallos: <strong className="stat-value">{state.mistakes}</strong>
            </span>}
          </div>
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setPaused((p) => !p)}
            disabled={state.completed}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
            {paused ? 'Reanudar' : 'Pausar'}
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={handleSaveProgress}
            disabled={saving}
          >
            <Save size={16} />
            Guardar partida
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={handleSaveToLibrary}
            disabled={saving}
          >
            <BookmarkPlus size={16} />
            Guardar en biblioteca
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() =>
              onOpenPrint({
                kind: 'sudoku',
                title: puzzleTitle,
                difficulty: state.difficulty,
                puzzle: state.puzzle,
                solution: state.solution,
              })
            }
          >
            <Printer size={16} />
            Imprimir A4
          </button>
        </div>
      </div>

      <div className="workspace-layout">
        <div className="paper-sheet sudoku-stage">
          {state.completed && (
            <div className="banner-win" role="status">
              <div>
                <strong>¡Sudoku resuelto!</strong>
                <p className="helper-text">
                  Completado en {formatDuration(state.elapsedSeconds)} con {state.mistakes}{' '}
                  {state.mistakes === 1 ? 'fallo' : 'fallos'}.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => handleNewGame(state.difficulty)}
              >
                Jugar otro
              </button>
            </div>
          )}

          {paused ? (
            <div className="empty-state">
              <h2>Partida en pausa</h2>
              <p className="helper-text">El cronómetro está detenido para que puedas descansar.</p>
              <button type="button" className="btn btn--primary" onClick={() => setPaused(false)}>
                <Play size={16} />
                Continuar partida
              </button>
            </div>
          ) : (
            <div className="sudoku-board" role="grid" aria-label="Tablero de Sudoku 9 por 9">
              {state.board.map((row, r) =>
                row.map((val, c) => {
                  const isGiven = state.puzzle[r][c] !== 0;
                  const isSelected = selected?.[0] === r && selected?.[1] === c;
                  const isPeer =
                    selected !== null &&
                    !isSelected &&
                    (selected[0] === r ||
                      selected[1] === c ||
                      (Math.floor(selected[0] / 3) === Math.floor(r / 3) &&
                        Math.floor(selected[1] / 3) === Math.floor(c / 3)));
                  const isSame = selectedVal !== 0 && val === selectedVal && !isSelected;
                  const isConflict = showErrors && !isGiven && val !== 0 && val !== state.solution[r][c];
                  const cellNotes = state.notes[r][c];

                  const classes = [
                    'sudoku-cell',
                    isGiven ? 'sudoku-cell--given' : '',
                    isPeer ? 'sudoku-cell--peer' : '',
                    isSame ? 'sudoku-cell--same' : '',
                    isSelected ? 'sudoku-cell--selected' : '',
                    isConflict ? 'sudoku-cell--conflict' : '',
                    c === 2 || c === 5 ? 'sudoku-cell--box-right' : '',
                    r === 2 || r === 5 ? 'sudoku-cell--box-bottom' : '',
                    c === 8 ? 'sudoku-cell--last-col' : '',
                    r === 8 ? 'sudoku-cell--last-row' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      role="gridcell"
                      aria-label={`Fila ${r + 1}, columna ${c + 1}${val ? `, valor ${val}` : ', vacía'}`}
                      aria-selected={isSelected}
                      className={classes}
                      onClick={() => setSelected([r, c])}
                    >
                      {val !== 0 ? (
                        val
                      ) : cellNotes.length > 0 ? (
                        <span className="sudoku-notes">
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                            <span key={n}>{cellNotes.includes(n) ? n : ''}</span>
                          ))}
                        </span>
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          )}

          <div className="numpad" aria-label="Teclado numérico">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                className="numpad-btn"
                onClick={() => applyDigit(n)}
                disabled={!selected || paused || state.completed}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              className="numpad-btn"
              onClick={() => applyDigit(0)}
              disabled={!selected || paused || state.completed}
              aria-label="Borrar casilla"
            >
              <Eraser size={18} />
            </button>
          </div>
        </div>

        <aside className="workspace-sidebar">
          <div className="paper-sheet col-gap">
            <h2>Dificultad</h2>
            <div className="segmented" role="group" aria-label="Nivel del sudoku">
              {(['principiante', 'intermedio', 'experto'] as SudokuDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  className={`segmented-btn ${state.difficulty === diff ? 'segmented-btn--active' : ''}`}
                  onClick={() => handleNewGame(diff)}
                >
                  {labelSudokuDifficulty(diff)}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => handleNewGame(state.difficulty)}
            >
              <RotateCcw size={16} />
              Generar nuevo sudoku
            </button>
          </div>

          <div className="paper-sheet col-gap">
            <h2>Herramientas</h2>
            <button type="button" className="btn" aria-pressed={showErrors} onClick={()=>setShowErrors(v=>!v)}>{showErrors?"Ocultar errores":"Mostrar errores"}</button>
            <button
              type="button"
              className={`btn ${notesMode ? 'btn--ink' : ''}`}
              onClick={() => setNotesMode((v) => !v)}
              aria-pressed={notesMode}
            >
              <Pencil size={16} />
              {notesMode ? 'Notas de lápiz activadas' : 'Activar notas de lápiz (N)'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleUndo}
              disabled={undoStack.length === 0 || paused || state.completed}
            >
              <Undo2 size={16} />
              Deshacer movimiento
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleHint}
              disabled={paused || state.completed}
            >
              <Lightbulb size={16} />
              Pista automática
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleCheckBoard}
              disabled={paused || state.completed}
            >
              <CheckCircle2 size={16} />
              Comprobar tablero
            </button>
          </div>

          <div className="paper-well col-gap">
            <h3>Atajos de teclado</h3>
            <p className="helper-text">
              Usa las flechas para moverte, teclas del 1 al 9 para escribir, Supr o Retroceso para
              borrar y la tecla N para alternar notas.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}



