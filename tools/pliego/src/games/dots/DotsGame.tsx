import { celebrate } from "../../components/Victory";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Sparkles,
  PenTool,
  Printer,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import { DOT_TEMPLATES, computeLabelPositions } from './dotTemplates';
import { DotsEditor } from './DotsEditor';
import { generateDotsDrawing, GENERATED_DOT_COUNTS, type GeneratedDotCount } from './dotGenerator';
import './dotsGame.css';
import { formatDuration } from '../../lib/format';
import {
  addGameHistory,
  listLibraryItems,
  saveLibraryItem,
  upsertSavedGame,
} from '../../lib/storage';
import { useAuth } from '../../context/AuthContext';
import type {
  DotDrawing,
  DotPoint,
  DotsDifficulty,
  DotsState,
  PrintJob,
  SavedGame,
} from '../../types/game';

interface DotsGameProps {
  initialSavedGame?: SavedGame | null;
  initialLibraryPayload?: DotDrawing | null;
  onOpenPrint: (job: PrintJob) => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
  onRequireAuth: () => void;
}

function difficultyLabel(d: DotsDifficulty): string {
  if (d === 'facil') return 'Fácil';
  if (d === 'medio') return 'Medio';
  if (d === 'dificil') return 'Difícil';
  return 'Propio';
}

export function DotsGame({
  initialSavedGame,
  initialLibraryPayload,
  onOpenPrint,
  onNotify,
  onRequireAuth,
}: DotsGameProps) {
  const { user } = useAuth();
  const [editorMode, setEditorMode] = useState(false);
  const [customDrawings, setCustomDrawings] = useState<DotDrawing[]>([]);
  const [savedGameId, setSavedGameId] = useState<string | undefined>(initialSavedGame?.id);

  const [state, setState] = useState<DotsState>(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'puntos') {
      return initialSavedGame.state as DotsState;
    }
    if (initialLibraryPayload) {
      return {
        drawing: initialLibraryPayload,
        connectedCount: 1,
        elapsedSeconds: 0,
        completed: false,
      };
    }
    return {
      drawing: DOT_TEMPLATES[0],
      connectedCount: 1,
      elapsedSeconds: 0,
      completed: false,
    };
  });

  const [pointerPos, setPointerPos] = useState<DotPoint | null>(null);
  const [draggingFromDot, setDraggingFromDot] = useState(false);
  const [newDotCount, setNewDotCount] = useState<GeneratedDotCount>(24);
  const [saving, setSaving] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const recordedWinRef = useRef(state.completed);

  // Cargar dibujos propios del usuario desde su biblioteca
  useEffect(() => {
    if (!user) {
      setCustomDrawings([]);
      return;
    }
    listLibraryItems(user.id, 'puntos')
      .then((items) => {
        setCustomDrawings(items.map((it) => it.payload as DotDrawing));
      })
      .catch(() => {
        setCustomDrawings([]);
      });
  }, [user]);

  useEffect(() => {
    if (initialSavedGame && initialSavedGame.gameType === 'puntos') {
      const s = initialSavedGame.state as DotsState;
      setSavedGameId(initialSavedGame.id);
      setState(s);
      setEditorMode(false);
      recordedWinRef.current = s.completed;
    }
  }, [initialSavedGame]);

  useEffect(() => {
    if (initialLibraryPayload) {
      setSavedGameId(undefined);
      setState({
        drawing: initialLibraryPayload,
        connectedCount: 1,
        elapsedSeconds: 0,
        completed: false,
      });
      setEditorMode(false);
      recordedWinRef.current = false;
    }
  }, [initialLibraryPayload]);

  useEffect(() => {
    if (editorMode || state.completed) return;
    const id = window.setInterval(() => {
      setState((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [editorMode, state.completed]);

  const { drawing, connectedCount, completed } = state;
  const totalDots = drawing.points.length;
  const targetIndex = completed ? -1 : connectedCount >= totalDots ? 0 : connectedCount;
  const labelPositions = useMemo(
    () => computeLabelPositions(drawing.points, drawing.closed),
    [drawing.points, drawing.closed]
  );

  const recordWinIfNeeded = useCallback(
    async (finalState: DotsState) => {
      if (recordedWinRef.current) return;
      recordedWinRef.current = true;
      if (!user) return;
      try {
        await addGameHistory({
          userId: user.id,
          gameType: 'puntos',
          title: finalState.drawing.title,
          difficulty: difficultyLabel(finalState.drawing.difficulty),
          durationSeconds: finalState.elapsedSeconds,
          mistakes: 0,
        });
      } catch {
        // Silencioso
      }
    },
    [user]
  );

  const advanceDot = useCallback(
    (clickedIndex: number) => {
      if (completed) return;
      const expected = connectedCount >= totalDots ? 0 : connectedCount;
      if (clickedIndex !== expected) return;

      let nextConnected = connectedCount;
      let isDone = false;

      if (connectedCount < totalDots) {
        nextConnected = connectedCount + 1;
        if (nextConnected === totalDots && !drawing.closed) {
          isDone = true;
        }
      } else if (drawing.closed && clickedIndex === 0) {
        isDone = true;
      }

      const nextState: DotsState = {
        ...state,
        connectedCount: nextConnected,
        completed: isDone,
      };
      setState(nextState);

      if (isDone) {
        setDraggingFromDot(false);
        setPointerPos(null);
        celebrate(); onNotify(`¡Dibujo completado: ${drawing.title}!`, 'success');
        void recordWinIfNeeded(nextState);
      }
    },
    [completed, connectedCount, totalDots, drawing, state, onNotify, recordWinIfNeeded]
  );

  function toSvgPoint(clientX: number, clientY: number): DotPoint | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const transform = svg.getScreenCTM();
    if (!transform) return null;
    const point = new DOMPoint(clientX, clientY).matrixTransform(transform.inverse());
    return { x: point.x, y: point.y };
  }

  function handleSvgPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!draggingFromDot || completed) return;
    const pt = toSvgPoint(e.clientX, e.clientY);
    if (!pt) return;
    setPointerPos(pt);

    if (targetIndex >= 0) {
      const targetPt = drawing.points[targetIndex];
      if (Math.hypot(pt.x - targetPt.x, pt.y - targetPt.y) <= 22) {
        advanceDot(targetIndex);
      }
    }
  }

  function selectDrawing(d: DotDrawing) {
    setSavedGameId(undefined);
    setEditorMode(false);
    setDraggingFromDot(false);
    setPointerPos(null);
    recordedWinRef.current = false;
    setState({
      drawing: d,
      connectedCount: 1,
      elapsedSeconds: 0,
      completed: false,
    });
  }

  async function handleSaveProgress() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      const stepsTotal = drawing.closed ? totalDots : Math.max(1, totalDots - 1);
      const stepsDone = completed ? stepsTotal : Math.max(0, connectedCount - 1);
      const pct = Math.round((stepsDone / stepsTotal) * 100);

      const saved = await upsertSavedGame({
        id: savedGameId,
        userId: user.id,
        gameType: 'puntos',
        title: drawing.title,
        difficulty: difficultyLabel(drawing.difficulty),
        state,
        progressPct: pct,
        elapsedSeconds: state.elapsedSeconds,
      });
      setSavedGameId(saved.id);
      onNotify('Progreso guardado en tu cuenta.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo guardar.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDrawingToLibrary(targetDrawing: DotDrawing) {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      await saveLibraryItem({
        userId: user.id,
        gameType: 'puntos',
        title: targetDrawing.title,
        difficulty: difficultyLabel(targetDrawing.difficulty),
        payload: targetDrawing,
      });
      setCustomDrawings((prev) => [targetDrawing, ...prev]);
      onNotify('Dibujo guardado en tu biblioteca personal.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No se pudo guardar en la biblioteca.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const connectedPoints = drawing.points.slice(0, connectedCount);
  const currentAnchor =
    connectedCount > 0 ? drawing.points[Math.min(connectedCount - 1, totalDots - 1)] : null;
  const connectedPolyline = connectedPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const fullPolygon = drawing.points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <section aria-label="Juego de Unir los puntos">
      <div className="workspace-header">
        <div className="workspace-title-group">
          <h1 className="workspace-title">
            {editorMode ? 'Crear dibujo de Unir los puntos' : completed ? drawing.title : 'Unir los puntos'}
          </h1>
          {!editorMode && (
            <div className="stat-strip">
              <span className="stat-item">
                Nivel: <strong className="stat-value">{difficultyLabel(drawing.difficulty)}</strong>
              </span>
              <span className="stat-item">
                Puntos:{' '}
                <strong className="stat-value">
                  {connectedCount}/{totalDots}
                </strong>
              </span>
              <span className="stat-item">
                Tiempo: <strong className="stat-value">{formatDuration(state.elapsedSeconds)}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="workspace-actions">
          <button
            type="button"
            className={`btn btn--sm ${editorMode ? 'btn--ink' : ''}`}
            onClick={() => setEditorMode((v) => !v)}
          >
            <PenTool size={16} />
            {editorMode ? 'Ver dibujos' : 'Crear mi dibujo'}
          </button>

          {!editorMode && (
            <>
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
                onClick={() => void handleSaveDrawingToLibrary(drawing)}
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
                    kind: 'puntos',
                    title: drawing.title,
                    drawing,
                  })
                }
              >
                <Printer size={16} />
                Imprimir A4
              </button>
            </>
          )}
        </div>
      </div>

      {editorMode ? (
        <DotsEditor
          onPlayDrawing={(d) => selectDrawing(d)}
          onSaveDrawing={handleSaveDrawingToLibrary}
          onPrintDrawing={(d) => onOpenPrint({ kind: 'puntos', title: d.title, drawing: d })}
          onCancel={() => setEditorMode(false)}
          onNotify={onNotify}
        />
      ) : (
        <div className="workspace-layout">
          <div className="paper-sheet dots-stage">
            {completed ? (
              <div className="banner-win" role="status">
                <div>
                  <strong>¡Figura revelada: {drawing.title}!</strong>
                  <p className="helper-text">
                    Unidos los {totalDots} puntos en {formatDuration(state.elapsedSeconds)}.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => selectDrawing(drawing)}
                >
                  Repetir dibujo
                </button>
              </div>
            ) : (
              <p className="helper-text">
                Une los números en orden. Pulsa cada punto o arrastra desde el último que uniste.
                Si la figura es cerrada, termina volviendo al 1.
              </p>
            )}

            <div className="dots-canvas-wrap">
              <svg
                ref={svgRef}
                className="dots-svg"
                viewBox="0 0 600 600"
                role="group"
                aria-label="Tablero de puntos numerados"
                onPointerMove={handleSvgPointerMove}
                onPointerCancel={() => {
                  setDraggingFromDot(false);
                  setPointerPos(null);
                }}
                onPointerUp={() => {
                  setDraggingFromDot(false);
                  setPointerPos(null);
                }}
              >
                {/* Relleno y detalles revelados al completar */}
                {completed && drawing.closed && (
                  <polygon
                    points={fullPolygon}
                    fill="var(--color-accent)"
                    fillOpacity="0.28"
                    stroke="var(--color-ink)"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                )}

                {completed &&
                  drawing.revealPaths?.map((dPath, i) => (
                    <path
                      key={i}
                      d={dPath}
                      fill="none"
                      stroke="var(--color-ink)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}

                {/* Segmentos conectados hasta ahora */}
                {!completed && connectedPoints.length >= 2 && (
                  <polyline
                    points={connectedPolyline}
                    fill="none"
                    stroke="var(--color-ink)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {completed && !drawing.closed && (
                  <polyline
                    points={fullPolygon}
                    fill="none"
                    stroke="var(--color-ink)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Línea elástica mientras el usuario arrastra */}
                {draggingFromDot && currentAnchor && pointerPos && !completed && (
                  <line
                    x1={currentAnchor.x}
                    y1={currentAnchor.y}
                    x2={pointerPos.x}
                    y2={pointerPos.y}
                    stroke="var(--color-accent-2)"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                )}

                {/* Puntos y etiquetas numéricas */}
                {drawing.points.map((pt, idx) => {
                  const isConnected = idx < connectedCount;
                  const lbl = labelPositions[idx] ?? { x: pt.x + 14, y: pt.y - 12 };

                  return (
                    <g key={idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={19}
                        fill="transparent"
                        className={completed ? undefined : 'dots-point-target'}
                        role={completed ? undefined : 'button'}
                        tabIndex={completed ? undefined : 0}
                        aria-label={completed ? undefined : 'Punto ' + (idx + 1)}
                        aria-hidden={completed || undefined}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            advanceDot(idx);
                          }
                        }}
                        onPointerDown={(e) => {
                          if (idx === connectedCount - 1 && !completed) {
                            setDraggingFromDot(true);
                            svgRef.current?.setPointerCapture(e.pointerId);
                            const p = toSvgPoint(e.clientX, e.clientY);
                            if (p) setPointerPos(p);
                          } else {
                            advanceDot(idx);
                          }
                        }}
                      />

                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={5}
                        aria-hidden="true"
                        pointerEvents="none"
                        fill={isConnected ? 'var(--color-mint-deep)' : 'var(--color-ink)'}
                        stroke="var(--color-card)"
                        strokeWidth="1.5"
                      />

                      {!completed && (
                        <text
                          x={lbl.x}
                          y={lbl.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="13"
                          fontFamily="var(--font-mono)"
                          fontWeight="500"
                          aria-hidden="true"
                          fill="var(--color-ink)"
                          style={{ pointerEvents: 'none' }}
                        >
                          {idx + 1}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="row-gap">
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    connectedCount: Math.max(1, prev.connectedCount - 1),
                    completed: false,
                  }))
                }
                disabled={connectedCount <= 1 && !completed}
              >
                <Undo2 size={15} />
                Retroceder punto
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => selectDrawing(drawing)}
              >
                <RotateCcw size={15} />
                Reiniciar
              </button>
            </div>
          </div>

          <aside className="workspace-sidebar">
            <div className="paper-sheet col-gap">
              <h2>Colección de dibujos</h2>
              <div className="dots-generation-controls">
                <label htmlFor="dots-new-count">Número de puntos</label>
                <select
                  id="dots-new-count"
                  value={newDotCount}
                  onChange={(event) => {
                    const chosen = Number(event.target.value);
                    const valid = GENERATED_DOT_COUNTS.find((count) => count === chosen);
                    if (valid) setNewDotCount(valid);
                  }}
                >
                  {GENERATED_DOT_COUNTS.map((count) => <option key={count} value={count}>{count}</option>)}
                </select>
                <button type="button" className="btn btn--primary" onClick={() => {
                  selectDrawing(generateDotsDrawing(newDotCount, drawing.id));
                  onNotify('Nuevo dibujo de ' + newDotCount + ' puntos.', 'success');
                }}>
                  <Sparkles size={16} aria-hidden="true" />
                  Generar nuevo dibujo
                </button>
              </div>
              <div className="dots-template-list">
                {DOT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`dots-template-item ${drawing.id === tpl.id ? 'dots-template-item--active' : ''}`}
                    onClick={() => selectDrawing(tpl)}
                  >
                    <span>{tpl.points.length} puntos</span>
                  </button>
                ))}
              </div>
            </div>

            {customDrawings.length > 0 && (
              <div className="paper-sheet col-gap">
                <h3>Tus dibujos propios</h3>
                <div className="dots-template-list">
                  {customDrawings.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`dots-template-item ${drawing.id === tpl.id ? 'dots-template-item--active' : ''}`}
                      onClick={() => selectDrawing(tpl)}
                    >
                      <span>{tpl.points.length} puntos</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
