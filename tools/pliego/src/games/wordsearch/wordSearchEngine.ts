import type { WordPlacement, WordSearchSize } from '../../types/game';
import { WORD_CATEGORIES, normalizeSpanishWord, parseCustomWords } from './wordBank';

export interface SizePreset {
  size: WordSearchSize;
  label: string;
  folioDesc: string;
  gridSize: number;
  minWords: number;
  maxWords: number;
  defaultWords: number;
}

export const WORD_SEARCH_PRESETS: Record<WordSearchSize, SizePreset> = {
  pequena: {
    size: 'pequena',
    label: 'Pequeña',
    folioDesc: '1/4 de folio (10 × 10)',
    gridSize: 10,
    minWords: 4,
    maxWords: 10,
    defaultWords: 6,
  },
  mediana: {
    size: 'mediana',
    label: 'Mediana',
    folioDesc: '1/2 folio (14 × 14)',
    gridSize: 14,
    minWords: 6,
    maxWords: 16,
    defaultWords: 10,
  },
  grande: {
    size: 'grande',
    label: 'Grande',
    folioDesc: '1 folio completo (18 × 18)',
    gridSize: 18,
    minWords: 8,
    maxWords: 24,
    defaultWords: 16,
  },
};

// Frecuencia aproximada de letras en español para rellenar huecos de forma natural
const SPANISH_FILL_POOL =
  'EEEEEEEEAAAAAAAOOOOOOOSSSSSSNNNNNNRRRRRRIIIIIILLLLLLDDDDDTTTTTCCCCMMMMUUUUPPPPBBBBGGGGVVYYQQJJZZFFHHÑXK';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface GenerateWordSearchOptions {
  size: WordSearchSize;
  wordCount: number;
  source: 'category' | 'custom';
  categoryId: string;
  customWordsText: string;
  allowDiagonals: boolean;
  allowReverse: boolean;
}

export interface GeneratedWordSearch {
  gridSize: number;
  grid: string[][];
  words: string[];
  placements: WordPlacement[];
  skippedWords: string[];
}

function buildDirections(allowDiagonals: boolean, allowReverse: boolean): [number, number][] {
  const dirs: [number, number][] = [
    [0, 1], // derecha
    [1, 0], // abajo
  ];
  if (allowDiagonals) {
    dirs.push([1, 1], [-1, 1]);
  }
  if (allowReverse) {
    dirs.push([0, -1], [-1, 0]);
    if (allowDiagonals) {
      dirs.push([-1, -1], [1, -1]);
    }
  }
  return dirs;
}

export function generateWordSearch(opts: GenerateWordSearchOptions): GeneratedWordSearch {
  const preset = WORD_SEARCH_PRESETS[opts.size];
  const gridSize = preset.gridSize;
  const maxWordLen = gridSize - 1;

  const numeric = opts.source === 'category' && opts.categoryId === 'cifras';
  const filler = numeric ? '0123456789' : SPANISH_FILL_POOL;
  let pool: string[];
  const skippedWords: string[] = [];

  if (opts.source === 'custom') {
    const parsed = parseCustomWords(opts.customWordsText);
    const valid = parsed.filter((w) => {
      if (w.length <= maxWordLen) return true;
      skippedWords.push(w);
      return false;
    });
    pool = valid.slice(0, opts.wordCount);
  } else if (numeric) {
    const numbers = new Set<string>();
    while (numbers.size < opts.wordCount) numbers.add(String(10000 + Math.floor(Math.random() * 90000)));
    pool = [...numbers];
  } else {
    const cat = WORD_CATEGORIES.find((c) => c.id === opts.categoryId) ?? WORD_CATEGORIES[0];
    const normalized = cat.words
      .map(normalizeSpanishWord)
      .filter((w) => w.length >= 3 && w.length <= maxWordLen);
    pool = shuffle(normalized).slice(0, opts.wordCount);
  }

  // Colocar primero las palabras más largas facilita encajar todas
  const orderedWords = [...pool].sort((a, b) => b.length - a.length);
  const grid: string[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(''));
  const placements: WordPlacement[] = [];
  const directions = buildDirections(opts.allowDiagonals, opts.allowReverse);

  for (const word of orderedWords) {
    const candidates: { row: number; col: number; dr: number; dc: number; overlaps: number }[] = [];

    for (const [dr, dc] of directions) {
      for (let r = 0; r < gridSize; r++) {
        const endR = r + dr * (word.length - 1);
        if (endR < 0 || endR >= gridSize) continue;

        for (let c = 0; c < gridSize; c++) {
          const endC = c + dc * (word.length - 1);
          if (endC < 0 || endC >= gridSize) continue;

          let valid = true;
          let overlaps = 0;

          for (let i = 0; i < word.length; i++) {
            const rr = r + dr * i;
            const cc = c + dc * i;
            const cell = grid[rr][cc];
            if (cell !== '' && cell !== word[i]) {
              valid = false;
              break;
            }
            if (cell === word[i]) overlaps++;
          }

          if (valid) {
            candidates.push({ row: r, col: c, dr, dc, overlaps });
          }
        }
      }
    }

    if (candidates.length === 0) {
      skippedWords.push(word);
      continue;
    }

    // Priorizar cruces de letras cuando existan, con aleatoriedad
    const maxOverlap = Math.max(...candidates.map((c) => c.overlaps));
    const preferred =
      maxOverlap > 0
        ? candidates.filter((c) => c.overlaps >= maxOverlap)
        : candidates;
    const chosen = preferred[Math.floor(Math.random() * preferred.length)];

    for (let i = 0; i < word.length; i++) {
      grid[chosen.row + chosen.dr * i][chosen.col + chosen.dc * i] = word[i];
    }

    placements.push({
      word,
      row: chosen.row,
      col: chosen.col,
      dr: chosen.dr,
      dc: chosen.dc,
    });
  }

  // Rellenar celdas vacías con letras aleatorias en español
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = filler[Math.floor(Math.random() * filler.length)];
      }
    }
  }

  return {
    gridSize,
    grid,
    words: placements.map((p) => p.word),
    placements,
    skippedWords,
  };
}

/**
 * Dada una celda inicial y una celda actual del puntero, ajusta la selección
 * a una de las 8 direcciones rectas válidas (horizontal, vertical o diagonal 45°).
 */
export function snapSelectionCells(
  startRow: number,
  startCol: number,
  currRow: number,
  currCol: number,
  gridSize: number
): { cells: [number, number][]; word: string } {
  const drRaw = currRow - startRow;
  const dcRaw = currCol - startCol;

  if (drRaw === 0 && dcRaw === 0) {
    return { cells: [[startRow, startCol]], word: '' };
  }

  let dr = 0;
  let dc = 0;
  const absR = Math.abs(drRaw);
  const absC = Math.abs(dcRaw);

  if (absR === 0) {
    dc = Math.sign(dcRaw);
  } else if (absC === 0) {
    dr = Math.sign(drRaw);
  } else if (absR >= absC * 2) {
    dr = Math.sign(drRaw);
  } else if (absC >= absR * 2) {
    dc = Math.sign(dcRaw);
  } else {
    dr = Math.sign(drRaw);
    dc = Math.sign(dcRaw);
  }

  const steps = Math.max(absR, absC);
  const cells: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const r = startRow + dr * i;
    const c = startCol + dc * i;
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) break;
    cells.push([r, c]);
  }

  return { cells, word: '' };
}

