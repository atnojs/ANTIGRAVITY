import type {MentalId} from '../games/mentalEngine';
import type {FamilyGameId} from '../games/familyEngine';
export type HistoryGameType=import('../games/cuaderno').Mode | import('../games/clasicos').Classic | GameType | MentalId | FamilyGameId;
export type GameType = 'sudoku' | 'sopa' | 'puntos';

export type SudokuDifficulty = 'principiante' | 'intermedio' | 'experto';

export interface SudokuState {
  difficulty: SudokuDifficulty;
  puzzle: number[][];
  solution: number[][];
  board: number[][];
  notes: number[][][];
  elapsedSeconds: number;
  mistakes: number;
  completed: boolean;
}

export type WordSearchSize = 'pequena' | 'mediana' | 'grande';

export interface WordPlacement {
  word: string;
  row: number;
  col: number;
  dr: number;
  dc: number;
}

export interface WordSearchState {
  size: WordSearchSize;
  gridSize: number;
  grid: string[][];
  words: string[];
  placements: WordPlacement[];
  foundWords: string[];
  categoryId: string;
  customWordsText: string;
  allowDiagonals: boolean;
  allowReverse: boolean;
  elapsedSeconds: number;
  completed: boolean;
}

export interface DotPoint {
  x: number;
  y: number;
}

export type DotsDifficulty = 'facil' | 'medio' | 'dificil' | 'personalizado';

export interface DotDrawing {
  id: string;
  title: string;
  difficulty: DotsDifficulty;
  points: DotPoint[];
  closed: boolean;
  revealPaths?: string[];
  isCustom?: boolean;
}

export interface DotsState {
  drawing: DotDrawing;
  connectedCount: number;
  elapsedSeconds: number;
  completed: boolean;
}

export interface SavedGame {
  id: string;
  userId: string;
  gameType: GameType;
  title: string;
  difficulty: string;
  state: SudokuState | WordSearchState | DotsState;
  progressPct: number;
  elapsedSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface GameHistoryEntry {
  id: string;
  userId: string;
  gameType: HistoryGameType;
  title: string;
  difficulty: string;
  durationSeconds: number;
  mistakes: number;
  completedAt: string;
}

export interface LibraryItem {
  id: string;
  userId: string;
  gameType: GameType;
  title: string;
  difficulty: string;
  payload: SudokuState | WordSearchState | DotDrawing;
  createdAt: string;
}

export type PrintJob =
  | { kind: 'familia'; game: 'memoria'; title: string; cards: import('../games/familyEngine').MemoryPicture[] }
  | { kind: 'familia'; game: import('../games/familyEngine').QuizKind; title: string; questions: import('../games/familyEngine').QuizCard[] }
  | {
      kind: 'sudoku';
      title: string;
      difficulty: SudokuDifficulty;
      puzzle: number[][];
      solution: number[][];
    }
  | {
      kind: 'sopa'; categoryId?: string;
      title: string;
      size: WordSearchSize;
      gridSize: number;
      grid: string[][];
      words: string[];
      placements: WordPlacement[];
    }
  | {
      kind: 'puntos';
      title: string;
      drawing: DotDrawing;
    };


