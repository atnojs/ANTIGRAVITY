import type { SudokuDifficulty } from '../../types/game';

export type Board = number[][];

const ALL_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const FULL_MASK = 0x3fe; // bits 1..9

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
}

function boxIndex(r: number, c: number): number {
  return Math.floor(r / 3) * 3 + Math.floor(c / 3);
}

function initMasks(board: Board): { rows: number[]; cols: number[]; boxes: number[] } | null {
  const rows = Array(9).fill(0);
  const cols = Array(9).fill(0);
  const boxes = Array(9).fill(0);

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) continue;
      const bit = 1 << val;
      const b = boxIndex(r, c);
      if ((rows[r] & bit) || (cols[c] & bit) || (boxes[b] & bit)) {
        return null;
      }
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
    }
  }
  return { rows, cols, boxes };
}

/**
 * Cuenta cuántas soluciones válidas tiene un tablero (se detiene en cuanto llega a 2).
 * Usa bitmasks + heurística MRV (celda con menos candidatos) para máxima velocidad.
 */
export function countSolutions(board: Board, limit = 2): number {
  const work = cloneBoard(board);
  const masks = initMasks(work);
  if (!masks) return 0;

  const { rows, cols, boxes } = masks;
  let count = 0;

  function search(): void {
    if (count >= limit) return;

    let bestR = -1;
    let bestC = -1;
    let bestAvail = 0;
    let minOptions = 10;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (work[r][c] !== 0) continue;
        const used = rows[r] | cols[c] | boxes[boxIndex(r, c)];
        const avail = FULL_MASK & ~used;
        if (avail === 0) return;

        // Contar bits encendidos en avail
        let bits = 0;
        let tmp = avail;
        while (tmp) {
          tmp &= tmp - 1;
          bits++;
        }

        if (bits < minOptions) {
          minOptions = bits;
          bestR = r;
          bestC = c;
          bestAvail = avail;
          if (bits === 1) break;
        }
      }
      if (minOptions === 1) break;
    }

    if (bestR === -1) {
      count++;
      return;
    }

    const b = boxIndex(bestR, bestC);
    for (let num = 1; num <= 9; num++) {
      const bit = 1 << num;
      if (!(bestAvail & bit)) continue;

      work[bestR][bestC] = num;
      rows[bestR] |= bit;
      cols[bestC] |= bit;
      boxes[b] |= bit;

      search();

      work[bestR][bestC] = 0;
      rows[bestR] &= ~bit;
      cols[bestC] &= ~bit;
      boxes[b] &= ~bit;

      if (count >= limit) return;
    }
  }

  search();
  return count;
}

export function generateFullBoard(): Board {
  const board: Board = Array.from({ length: 9 }, () => Array(9).fill(0));
  const rows = Array(9).fill(0);
  const cols = Array(9).fill(0);
  const boxes = Array(9).fill(0);

  function fill(pos: number): boolean {
    if (pos === 81) return true;
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const b = boxIndex(r, c);
    const used = rows[r] | cols[c] | boxes[b];

    for (const num of shuffle(ALL_DIGITS)) {
      const bit = 1 << num;
      if (used & bit) continue;

      board[r][c] = num;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;

      if (fill(pos + 1)) return true;

      board[r][c] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  }

  fill(0);
  return board;
}

const TARGET_CLUES: Record<SudokuDifficulty, number> = {
  principiante: 44,
  intermedio: 34,
  experto: 25,
};

export interface GeneratedSudoku {
  puzzle: Board;
  solution: Board;
}

export function generateSudoku(difficulty: SudokuDifficulty): GeneratedSudoku {
  const solution = generateFullBoard();
  const puzzle = cloneBoard(solution);
  const target = TARGET_CLUES[difficulty];

  const coords: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      coords.push([r, c]);
    }
  }
  const shuffledCoords = shuffle(coords);
  let clues = 81;

  for (const [r, c] of shuffledCoords) {
    if (clues <= target) break;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[r][c] = backup;
    } else {
      clues--;
    }
  }

  return { puzzle, solution };
}

export function getConflictCells(board: Board): Set<string> {
  const conflicts = new Set<string>();

  // Filas
  for (let r = 0; r < 9; r++) {
    const seen = new Map<number, number[]>();
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) continue;
      const list = seen.get(val) ?? [];
      list.push(c);
      seen.set(val, list);
    }
    for (const cols of seen.values()) {
      if (cols.length > 1) {
        cols.forEach((c) => conflicts.add(`${r}-${c}`));
      }
    }
  }

  // Columnas
  for (let c = 0; c < 9; c++) {
    const seen = new Map<number, number[]>();
    for (let r = 0; r < 9; r++) {
      const val = board[r][c];
      if (val === 0) continue;
      const list = seen.get(val) ?? [];
      list.push(r);
      seen.set(val, list);
    }
    for (const rows of seen.values()) {
      if (rows.length > 1) {
        rows.forEach((r) => conflicts.add(`${r}-${c}`));
      }
    }
  }

  // Cajas 3x3
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const seen = new Map<number, [number, number][]>();
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const r = br * 3 + dr;
          const c = bc * 3 + dc;
          const val = board[r][c];
          if (val === 0) continue;
          const list = seen.get(val) ?? [];
          list.push([r, c]);
          seen.set(val, list);
        }
      }
      for (const cells of seen.values()) {
        if (cells.length > 1) {
          cells.forEach(([r, c]) => conflicts.add(`${r}-${c}`));
        }
      }
    }
  }

  return conflicts;
}

export function isBoardCompleteAndValid(board: Board, solution: Board): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0 || board[r][c] !== solution[r][c]) {
        return false;
      }
    }
  }
  return true;
}

export function computeSudokuProgress(puzzle: Board, board: Board): number {
  let totalToFill = 0;
  let filled = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (puzzle[r][c] === 0) {
        totalToFill++;
        if (board[r][c] !== 0) filled++;
      }
    }
  }
  if (totalToFill === 0) return 100;
  return Math.round((filled / totalToFill) * 100);
}

export function getHintCell(
  puzzle: Board,
  board: Board,
  solution: Board
): { row: number; col: number; value: number } | null {
  const candidates: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (puzzle[r][c] === 0 && board[r][c] !== solution[r][c]) {
        candidates.push([r, c]);
      }
    }
  }
  if (candidates.length === 0) return null;
  const [row, col] = candidates[Math.floor(Math.random() * candidates.length)];
  return { row, col, value: solution[row][col] };
}
