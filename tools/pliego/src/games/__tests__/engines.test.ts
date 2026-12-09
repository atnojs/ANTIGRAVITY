import { describe, expect, it } from 'vitest';
import {
  countSolutions,
  generateSudoku,
  getConflictCells,
  isBoardCompleteAndValid,
} from '../sudoku/sudokuEngine';
import { normalizeSpanishWord, parseCustomWords } from '../wordsearch/wordBank';
import { WORD_SEARCH_PRESETS, generateWordSearch } from '../wordsearch/wordSearchEngine';
import { DOT_TEMPLATES, computeLabelPositions } from '../dots/dotTemplates';
import type { SudokuDifficulty, WordSearchSize } from '../../types/game';

describe('Sudoku Engine', () => {
  it.each<SudokuDifficulty>(['principiante', 'intermedio', 'experto'])(
    'genera tableros válidos con solución única para %s',
    (difficulty) => {
      const { puzzle, solution } = generateSudoku(difficulty);

      expect(puzzle).toHaveLength(9);
      expect(solution).toHaveLength(9);
      expect(isBoardCompleteAndValid(solution, solution)).toBe(true);
      expect(getConflictCells(solution).size).toBe(0);

      // Cada pista en puzzle debe coincidir con solution
      let clues = 0;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (puzzle[r][c] !== 0) {
            expect(puzzle[r][c]).toBe(solution[r][c]);
            clues++;
          }
        }
      }
      expect(clues).toBeGreaterThanOrEqual(24);
      expect(countSolutions(puzzle, 2)).toBe(1);
    }
  );
});

describe('Word Search Engine', () => {
  it('normaliza acentos españoles conservando la Ñ', () => {
    expect(normalizeSpanishWord('Pingüino')).toBe('PINGUINO');
    expect(normalizeSpanishWord('Cigüeña')).toBe('CIGUEÑA');
    expect(normalizeSpanishWord('España')).toBe('ESPAÑA');
    expect(parseCustomWords('árbol, montaña; niñez')).toEqual(['ARBOL', 'MONTAÑA', 'NIÑEZ']);
  });

  it.each<WordSearchSize>(['pequena', 'mediana', 'grande'])(
    'genera cuadrículas exactas y coloca cada palabra correctamente para tamaño %s',
    (size) => {
      const preset = WORD_SEARCH_PRESETS[size];
      const generated = generateWordSearch({
        size,
        wordCount: preset.defaultWords,
        source: 'category',
        categoryId: 'animales',
        customWordsText: '',
        allowDiagonals: true,
        allowReverse: true,
      });

      expect(generated.gridSize).toBe(preset.gridSize);
      expect(generated.grid).toHaveLength(preset.gridSize);
      generated.grid.forEach((row) => {
        expect(row).toHaveLength(preset.gridSize);
        row.forEach((ch) => expect(ch).toMatch(/^[A-ZÑ]$/));
      });

      expect(generated.placements.length).toBeGreaterThan(0);

      for (const p of generated.placements) {
        let extracted = '';
        for (let i = 0; i < p.word.length; i++) {
          extracted += generated.grid[p.row + p.dr * i][p.col + p.dc * i];
        }
        expect(extracted).toBe(p.word);
      }
    }
  );

  it('admite palabras propias escritas por el usuario', () => {
    const generated = generateWordSearch({
      size: 'pequena',
      wordCount: 5,
      source: 'custom',
      categoryId: 'animales',
      customWordsText: 'SOL, LUNA, ESTRELLA, MONTAÑA, NUBE',
      allowDiagonals: false,
      allowReverse: false,
    });

    expect(generated.words).toContain('SOL');
    expect(generated.words).toContain('MONTAÑA');
    expect(generated.words).toContain('ESTRELLA');
  });
});

describe('Dot-to-Dot Templates', () => {
  it('todas las plantillas tienen coordenadas válidas y etiquetas finitas', () => {
    expect(DOT_TEMPLATES.length).toBe(9);

    for (const tpl of DOT_TEMPLATES) {
      expect(tpl.points.length).toBeGreaterThanOrEqual(10);
      for (let i = 0; i < tpl.points.length; i++) {
        const pt = tpl.points[i];
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(600);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(600);

        if (i > 0) {
          const prev = tpl.points[i - 1];
          const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
          expect(dist).toBeGreaterThan(5);
        }
      }

      const labels = computeLabelPositions(tpl.points, tpl.closed);
      expect(labels).toHaveLength(tpl.points.length);
      for (const lbl of labels) {
        expect(Number.isFinite(lbl.x)).toBe(true);
        expect(Number.isFinite(lbl.y)).toBe(true);
      }
    }
  });
});
