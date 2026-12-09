import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { FamilyPrintSheet } from '../games/FamilyGame';
import { generateSudoku } from '../games/sudoku/sudokuEngine';
import {pictureClues} from '../games/wordsearch/wordBank';
import { generateWordSearch } from '../games/wordsearch/wordSearchEngine';
import { computeLabelPositions } from '../games/dots/dotTemplates';
import { labelSudokuDifficulty, labelWordSearchSize } from '../lib/format';
import type { PrintJob, WordPlacement } from '../types/game';

interface PrintModalProps {
  job: PrintJob | null;
  onClose: () => void;
}

function buildMarkedCellSet(placements: WordPlacement[]): Set<string> {
  const set = new Set<string>();
  for (const p of placements) {
    for (let i = 0; i < p.word.length; i++) {
      set.add(`${p.row + p.dr * i}-${p.col + p.dc * i}`);
    }
  }
  return set;
}

function SudokuPrintGrid({
  puzzle,
  solution,
  showSolution,
  sizeClass,
}: {
  puzzle: number[][];
  solution: number[][];
  showSolution: boolean;
  sizeClass: string;
}) {
  return (
    <div className={`sudoku-print-grid ${sizeClass}`}>
      {puzzle.map((row, r) =>
        row.map((val, c) => {
          const isGiven = val !== 0;
          const display = isGiven ? val : showSolution ? solution[r][c] : '';
          const classes = [
            'sudoku-print-cell',
            isGiven ? 'sudoku-print-cell--given' : 'sudoku-print-cell--solved',
            c === 2 || c === 5 ? 'sudoku-print-cell--box-right' : '',
            r === 2 || r === 5 ? 'sudoku-print-cell--box-bottom' : '',
            c === 8 ? 'sudoku-print-cell--last-col' : '',
            r === 8 ? 'sudoku-print-cell--last-row' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div key={`${r}-${c}`} className={classes}>
              {display}
            </div>
          );
        })
      )}
    </div>
  );
}

function WordSearchPrintSheet({
  title,
  size,
  gridSize,
  grid,
  words,
  placements,
  showSolution,
}: {
  title: string;
  size: 'pequena' | 'mediana' | 'grande';
  gridSize: number;
  grid: string[][];
  words: string[];
  placements: WordPlacement[];
  showSolution: boolean;
}) {
  const marked = useMemo(
    () => (showSolution ? buildMarkedCellSet(placements) : new Set<string>()),
    [showSolution, placements]
  );

  const gridEl = (
    <div
      className="ws-print-grid"
      style={{
        gridTemplateColumns: `repeat(${gridSize}, auto)`,
        gridTemplateRows: `repeat(${gridSize}, auto)`,
      }}
    >
      {grid.map((row, r) =>
        row.map((ch, c) => (
          <div
            key={`${r}-${c}`}
            className={`ws-print-cell ${marked.has(`${r}-${c}`) ? 'ws-print-cell--marked' : ''}`}
          >
            {ch}
          </div>
        ))
      )}
    </div>
  );

  const wordsEl = (
    <div className="ws-print-words">
      {words.map((w) => (
        <span key={w}>{w}</span>
      ))}
    </div>
  );

  return (
    <article className={`ws-print-box ws-print-${size}`}>
      <div className="print-sheet-header">
        <h3 className="print-sheet-title">{showSolution ? `${title} (Solución)` : title}</h3>
        <span className="print-sheet-meta">{labelWordSearchSize(size)}</span>
      </div>

      {size === 'mediana' ? (
        <div className="ws-print-body-mediana">
          {gridEl}
          {wordsEl}
        </div>
      ) : (
        <>
          {gridEl}
          {wordsEl}
        </>
      )}

      <div className="print-footer-note">
        <span>Pliego · Pasatiempos imprimibles</span>
        <span>{words.length} palabras</span>
      </div>
    </article>
  );
}

export function PrintModal({ job, onClose }: PrintModalProps) {
  const [includeSolution, setIncludeSolution] = useState(true);
  const [fillFolio, setFillFolio] = useState(false);

  const extraSudokus = useMemo(() => {
    if (!job || job.kind !== 'sudoku' || !fillFolio) return [];
    return [generateSudoku(job.difficulty)];
  }, [job, fillFolio]);

  const extraWordSearches = useMemo(() => {
    if (!job || job.kind !== 'sopa' || !fillFolio || job.size === 'grande') return [];
    const needed = job.size === 'pequena' ? 3 : 1;
    return Array.from({ length: needed }, () =>
      generateWordSearch({
        size: job.size,
        wordCount: Math.max(4, job.words.length),
        source: 'category',
        categoryId: job.categoryId || 'animales',
        customWordsText: '',
        allowDiagonals: true,
        allowReverse: true,
      })
    );
  }, [job, fillFolio]);

  if (!job) return null;

  const canFillFolio =
    job.kind === 'sudoku' || (job.kind === 'sopa' && job.size !== 'grande');

  const fillLabel =
    job.kind === 'sudoku'
      ? 'Imprimir 2 sudokus en el mismo folio A4'
      : job.kind === 'sopa' && job.size === 'pequena'
        ? 'Llenar el folio A4 con 4 sopas (1/4 cada una)'
        : 'Llenar el folio A4 con 2 sopas (1/2 cada una)';

  function renderPages() {
    if (!job) return null;

    if (job.kind === 'sudoku') {
      const items = [
        { title: job.title, puzzle: job.puzzle, solution: job.solution },
        ...extraSudokus.map((s, idx) => ({
          title: `${job.title} #${idx + 2}`,
          puzzle: s.puzzle,
          solution: s.solution,
        })),
      ];

      return (
        <>
          <div className="sudoku-print-stack">
            {items.map((item, idx) => (
              <section
                key={idx}
                className={`sudoku-print-card ${items.length === 1 ? 'sudoku-print-card--single' : ''}`}
              >
                <div className="print-sheet-header" style={{ width: '100%' }}>
                  <h2 className="print-sheet-title">{item.title}</h2>
                  <span className="print-sheet-meta">
                    Nivel: {labelSudokuDifficulty(job.difficulty)}
                  </span>
                </div>
                <SudokuPrintGrid
                  puzzle={item.puzzle}
                  solution={item.solution}
                  showSolution={false}
                  sizeClass={items.length === 1 ? 'sudoku-print-grid--large' : 'sudoku-print-grid--duo'}
                />
              </section>
            ))}
          </div>

          {includeSolution && (
            <div className="print-page-break sudoku-print-stack">
              {items.map((item, idx) => (
                <section key={`sol-${idx}`} className="sudoku-print-card">
                  <div className="print-sheet-header" style={{ width: '100%' }}>
                    <h2 className="print-sheet-title">{item.title} — Solución</h2>
                    <span className="print-sheet-meta">
                      Nivel: {labelSudokuDifficulty(job.difficulty)}
                    </span>
                  </div>
                  <SudokuPrintGrid
                    puzzle={item.puzzle}
                    solution={item.solution}
                    showSolution={true}
                    sizeClass="sudoku-print-grid--solution"
                  />
                </section>
              ))}
            </div>
          )}
        </>
      );
    }

    if (job.kind === 'sopa') {
      const sheets = [
        {
          title: job.title,
          gridSize: job.gridSize,
          grid: job.grid,
          words: job.words,
          placements: job.placements,
        },
        ...extraWordSearches.map((ws, idx) => ({
          title: `${job.title} #${idx + 2}`,
          gridSize: ws.gridSize,
          grid: ws.grid,
          words: ws.words,
          placements: ws.placements,
        })),
      ];

      const wrapperClass =
        fillFolio && job.size === 'pequena'
          ? 'ws-sheet-grid-4'
          : fillFolio && job.size === 'mediana'
            ? 'ws-sheet-grid-2'
            : '';

      return (
        <>
          <div className={wrapperClass}>
            {sheets.map((s, idx) => (
              <WordSearchPrintSheet
                key={idx}
                title={s.title}
                size={job.size}
                gridSize={s.gridSize}
                grid={s.grid}
                words={job.kind==='sopa' && job.categoryId==='dibujos' ? s.words.map(w=>pictureClues[w] || w) : s.words}
                placements={s.placements}
                showSolution={false}
              />
            ))}
          </div>

          {includeSolution && (
            <div className={`print-page-break ${wrapperClass}`}>
              {sheets.map((s, idx) => (
                <WordSearchPrintSheet
                  key={`sol-${idx}`}
                  title={s.title}
                  size={job.size}
                  gridSize={s.gridSize}
                  grid={s.grid}
                  words={job.kind==='sopa' && job.categoryId==='dibujos' ? s.words.map(w=>pictureClues[w] || w) : s.words}
                  placements={s.placements}
                  showSolution={true}
                />
              ))}
            </div>
          )}
        </>
      );
    }

    if (job.kind === 'familia') return <FamilyPrintSheet job={job} includeSolution={includeSolution} />;

    // Unir los puntos
    const labels = computeLabelPositions(job.drawing.points, job.drawing.closed);
    const polyPoints = job.drawing.points.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <>
        <section className="dots-print-sheet">
          <div className="print-sheet-header" style={{ width: '174mm' }}>
            <h2 className="print-sheet-title">{job.title}</h2>
            <span className="print-sheet-meta">{job.drawing.points.length} puntos</span>
          </div>
          <svg className="dots-print-svg" viewBox="0 0 600 600">
            {job.drawing.points.map((pt, idx) => {
              const lbl = labels[idx] ?? { x: pt.x + 14, y: pt.y - 12 };
              return (
                <g key={idx}>
                  <circle cx={pt.x} cy={pt.y} r={3.6} fill="var(--color-print-ink)" />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="12"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="var(--color-print-ink)"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="dots-print-caption">
            <span>Une los puntos del 1 al {job.drawing.points.length} en orden.</span>
            <span>Pliego · Hoja A4</span>
          </div>
        </section>

        {includeSolution && (
          <section className="print-page-break dots-print-sheet">
            <div className="print-sheet-header" style={{ width: '174mm' }}>
              <h2 className="print-sheet-title">{job.title} — Solución</h2>
              <span className="print-sheet-meta">{job.drawing.points.length} puntos</span>
            </div>
            <svg className="dots-print-svg" viewBox="0 0 600 600">
              {job.drawing.closed ? (
                <polygon
                  points={polyPoints}
                  fill="none"
                  stroke="var(--color-print-ink)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              ) : (
                <polyline
                  points={polyPoints}
                  fill="none"
                  stroke="var(--color-print-ink)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              )}
              {job.drawing.revealPaths?.map((dPath, i) => (
                <path
                  key={i}
                  d={dPath}
                  fill="none"
                  stroke="var(--color-print-ink)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ))}
            </svg>
          </section>
        )}
      </>
    );
  }

  const pagesContent = renderPages();

  return (
    <>
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="print-modal-title">
        <div className="modal-panel">
          <div className="modal-head">
            <div>
              <h2 id="print-modal-title">Vista previa de impresión A4</h2>
              <p className="helper-text">
                Consejo: en el diálogo de impresión elige papel A4 y escala 100% (desactiva ajustar a página) para respetar el tamaño exacto de folio.
              </p>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onClose}
              aria-label="Cerrar vista previa"
            >
              <X size={18} />
            </button>
          </div>

          <div className="row-between">
            <div className="row-gap">
              {!(job.kind === 'familia' && job.game === 'memoria') && <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
                <input
                  type="checkbox"
                  checked={includeSolution}
                  onChange={(e) => setIncludeSolution(e.target.checked)}
                />
                Incluir hoja de solución aparte
              </label>}

              {canFillFolio && (
                <label className="row-gap" style={{ fontSize: 'var(--text-sm)' }}>
                  <input
                    type="checkbox"
                    checked={fillFolio}
                    onChange={(e) => setFillFolio(e.target.checked)}
                  />
                  {fillLabel}
                </label>
              )}
            </div>
          </div>

          <div className="print-preview-frame">
            <div className="print-preview-a4">{pagesContent}</div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn" onClick={onClose}>
              Cerrar
            </button>
            <button type="button" className="btn btn--primary" onClick={() => window.print()}>
              <Printer size={16} />
              Imprimir o guardar PDF
            </button>
          </div>
        </div>
      </div>

      {createPortal(<div className="print-portal">{pagesContent}</div>, document.body)}
    </>
  );
}



