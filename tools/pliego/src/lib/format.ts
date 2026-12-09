import {modes} from '../games/cuaderno';
import {classics} from '../games/clasicos';
import {mentalGames} from '../games/mentalEngine';
import {games} from '../games/familyEngine';
import type { HistoryGameType, SudokuDifficulty, WordSearchSize } from '../types/game';

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function labelGameType(type: HistoryGameType): string {
  const extra:Record<string,string>={...modes,...classics}; if(extra[type])return extra[type]; if (type === 'sudoku') return 'Sudoku';
  if (type === 'sopa') return 'Sopa de letras';
  if(type==='puntos')return 'Unir los puntos';
  return [...games,...mentalGames].find(g=>g.id===type)?.title ?? type;
}

export function labelSudokuDifficulty(diff: SudokuDifficulty): string {
  if (diff === 'principiante') return 'Principiante';
  if (diff === 'intermedio') return 'Intermedio';
  return 'Experto';
}

export function labelWordSearchSize(size: WordSearchSize): string {
  if (size === 'pequena') return 'Pequeña (1/4 folio)';
  if (size === 'mediana') return 'Mediana (1/2 folio)';
  return 'Grande (1 folio)';
}


