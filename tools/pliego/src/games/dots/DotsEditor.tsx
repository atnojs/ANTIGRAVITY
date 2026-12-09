import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  ImagePlus,
  Play,
  Printer,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { computeLabelPositions } from './dotTemplates';
import type { DotDrawing, DotPoint } from '../../types/game';

interface DotsEditorProps {
  onPlayDrawing: (drawing: DotDrawing) => void;
  onSaveDrawing: (drawing: DotDrawing) => Promise<void>;
  onPrintDrawing: (drawing: DotDrawing) => void;
  onCancel: () => void;
  onNotify: (message: string, variant?: 'info' | 'success' | 'error') => void;
}

export function DotsEditor({
  onPlayDrawing,
  onSaveDrawing,
  onPrintDrawing,
  onCancel,
  onNotify,
}: DotsEditorProps) {
  const [title, setTitle] = useState('Mi dibujo de puntos');
  const [points, setPoints] = useState<DotPoint[]>([]);
  const [closed, setClosed] = useState(true);
  const [snapGrid, setSnapGrid] = useState(true);
  const [traceUrl, setTraceUrl] = useState<string | null>(null);
  const [traceOpacity, setTraceOpacity] = useState(0.35);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const movedRef = useRef(false);

  const labelPositions = useMemo(() => computeLabelPositions(points, closed), [points, closed]);

  function toBoardCoords(clientX: number, clientY: number): DotPoint | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    let x = ((clientX - rect.left) / rect.width) * 600;
    let y = ((clientY - rect.top) / rect.height) * 600;
    if (snapGrid) {
      x = Math.round(x / 20) * 20;
      y = Math.round(y / 20) * 20;
    }
    x = Math.max(20, Math.min(580, Math.round(x)));
    y = Math.max(20, Math.min(580, Math.round(y)));
    return { x, y };
  }

  function handleCanvasClick(e: React.MouseEvent<SVGSVGElement>) {
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    if (draggingIdx !== null) return;
    const pt = toBoardCoords(e.clientX, e.clientY);
    if (!pt) return;
    const duplicatePrev =
      points.length > 0 &&
      Math.hypot(points[points.length - 1].x - pt.x, points[points.length - 1].y - pt.y) < 10;
    if (duplicatePrev) return;
    setPoints((prev) => [...prev, pt]);
  }

  function handleDotPointerDown(idx: number, e: React.PointerEvent<SVGCircleElement>) {
    e.stopPropagation();
    movedRef.current = false;
    setDraggingIdx(idx);
    svgRef.current?.setPointerCapture(e.pointerId);
  }

  function handleSvgPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (draggingIdx === null) return;
    const pt = toBoardCoords(e.clientX, e.clientY);
    if (!pt) return;
    movedRef.current = true;
    setPoints((prev) => prev.map((p, i) => (i === draggingIdx ? pt : p)));
  }

  function handleSvgPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    if (draggingIdx !== null) {
      setDraggingIdx(null);
      if (svgRef.current?.hasPointerCapture(e.pointerId)) {
        svgRef.current.releasePointerCapture(e.pointerId);
      }
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (traceUrl) URL.revokeObjectURL(traceUrl);
    setTraceUrl(URL.createObjectURL(file));
  }

  function buildDrawing(): DotDrawing | null {
    if (points.length < 3) {
      onNotify('Coloca al menos 3 puntos para crear un dibujo.', 'error');
      return null;
    }
    return {
      id: `custom-${Date.now()}`,
      title: title.trim() || 'Mi dibujo de puntos',
      difficulty: 'personalizado',
      points,
      closed,
      isCustom: true,
    };
  }

  async function handleSave() {
    const drawing = buildDrawing();
    if (!drawing) return;
    setSaving(true);
    try {
      await onSaveDrawing(drawing);
    } finally {
      setSaving(false);
    }
  }

  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="workspace-layout">
      <div className="paper-sheet dots-stage">
        <div className="row-between" style={{ width: '100%' }}>
          <div>
            <h2>Editor de dibujo por puntos</h2>
            <p className="helper-text">
              Haz clic en el lienzo para añadir puntos en orden o arrastra un punto existente para moverlo.
            </p>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>
            <X size={16} />
            Volver al juego
          </button>
        </div>

        <div className="dots-canvas-wrap">
          <svg
            ref={svgRef}
            className="dots-svg"
            viewBox="0 0 600 600"
            onClick={handleCanvasClick}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
          >
            {snapGrid && (
              <g stroke="var(--color-rule)" strokeWidth="0.7" opacity="0.55">
                {Array.from({ length: 14 }, (_, i) => (i + 1) * 40).map((pos) => (
                  <React.Fragment key={pos}>
                    <line x1={pos} y1={0} x2={pos} y2={600} />
                    <line x1={0} y1={pos} x2={600} y2={pos} />
                  </React.Fragment>
                ))}
              </g>
            )}

            {traceUrl && (
              <image
                href={traceUrl}
                x="40"
                y="40"
                width="520"
                height="520"
                preserveAspectRatio="xMidYMid meet"
                opacity={traceOpacity}
              />
            )}

            {points.length >= 2 && (
              closed && points.length >= 3 ? (
                <polygon
                  points={polylineStr}
                  fill="var(--color-accent)"
                  fillOpacity="0.18"
                  stroke="var(--color-accent-2)"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              ) : (
                <polyline
                  points={polylineStr}
                  fill="none"
                  stroke="var(--color-accent-2)"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              )
            )}

            {points.map((pt, idx) => {
              const lbl = labelPositions[idx] ?? { x: pt.x + 14, y: pt.y - 12 };
              return (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    fill="transparent"
                    style={{ cursor: 'grab' }}
                    onPointerDown={(e) => handleDotPointerDown(idx, e)}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={5}
                    fill={idx === 0 ? 'var(--color-accent-3)' : 'var(--color-ink)'}
                    stroke="var(--color-card)"
                    strokeWidth="2"
                  />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="13"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="var(--color-ink)"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <aside className="workspace-sidebar">
        <div className="paper-sheet col-gap">
          <h2>Detalles del dibujo</h2>

          <div className="field">
            <label htmlFor="dots-editor-title" className="field-label">
              Título del dibujo
            </label>
            <input
              id="dots-editor-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
            />
          </div>

          <p className="helper-text">
            Puntos colocados: <strong className="mono-num">{points.length}</strong>
          </p>

          <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
            <input
              type="checkbox"
              checked={closed}
              onChange={(e) => setClosed(e.target.checked)}
            />
            Cerrar figura al unir el último punto con el 1
          </label>

          <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
            <input
              type="checkbox"
              checked={snapGrid}
              onChange={(e) => setSnapGrid(e.target.checked)}
            />
            Ajustar puntos a cuadrícula
          </label>

          <div className="row-gap">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setPoints((prev) => prev.slice(0, -1))}
              disabled={points.length === 0}
            >
              <Undo2 size={15} />
              Deshacer último
            </button>
            <button
              type="button"
              className="btn btn--sm btn--danger"
              onClick={() => setPoints([])}
              disabled={points.length === 0}
            >
              <Trash2 size={15} />
              Vaciar
            </button>
          </div>
        </div>

        <div className="paper-sheet col-gap">
          <h3>Imagen de calco opcional</h3>
          <p className="helper-text">
            Sube una imagen de tu equipo solo para calcarla en el navegador (no se sube al servidor).
          </p>
          <label className="btn btn--sm" style={{ cursor: 'pointer' }}>
            <ImagePlus size={15} />
            Elegir imagen para calcar
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleImageUpload}
            />
          </label>
          {traceUrl && (
            <>
              <div className="field">
                <label htmlFor="trace-opacity" className="field-label">
                  Opacidad de calco: {Math.round(traceOpacity * 100)}%
                </label>
                <input
                  id="trace-opacity"
                  type="range"
                  min={0.1}
                  max={0.8}
                  step={0.05}
                  value={traceOpacity}
                  onChange={(e) => setTraceOpacity(Number(e.target.value))}
                />
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  URL.revokeObjectURL(traceUrl);
                  setTraceUrl(null);
                }}
              >
                Quitar imagen de calco
              </button>
            </>
          )}
        </div>

        <div className="paper-sheet col-gap">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              const d = buildDrawing();
              if (d) onPlayDrawing(d);
            }}
          >
            <Play size={16} />
            Jugar mi dibujo
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleSave}
            disabled={saving}
          >
            <BookmarkPlus size={16} />
            Guardar en biblioteca
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const d = buildDrawing();
              if (d) onPrintDrawing(d);
            }}
          >
            <Printer size={16} />
            Imprimir A4
          </button>
        </div>
      </aside>
    </div>
  );
}
