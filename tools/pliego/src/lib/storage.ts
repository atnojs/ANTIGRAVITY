import { isSupabaseConfigured, supabase } from './supabase';
import type {
  GameHistoryEntry,
  HistoryGameType,
  GameType,
  LibraryItem,
  SavedGame,
} from '../types/game';

const SAVED_KEY = 'pliego_saved_games_v1';
const HISTORY_KEY = 'pliego_game_history_v1';
const LIBRARY_KEY = 'pliego_puzzle_library_v1';

function readLocalList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// --- Partidas en curso ---

export async function listSavedGames(userId: string): Promise<SavedGame[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('saved_games')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      gameType: row.game_type as GameType,
      title: String(row.title),
      difficulty: String(row.difficulty),
      state: row.state,
      progressPct: Number(row.progress_pct),
      elapsedSeconds: Number(row.elapsed_seconds),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));
  }

  return readLocalList<SavedGame>(SAVED_KEY)
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function upsertSavedGame(input: {
  id?: string;
  userId: string;
  gameType: GameType;
  title: string;
  difficulty: string;
  state: SavedGame['state'];
  progressPct: number;
  elapsedSeconds: number;
}): Promise<SavedGame> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const payload = {
      ...(input.id ? { id: input.id } : {}),
      user_id: input.userId,
      game_type: input.gameType,
      title: input.title,
      difficulty: input.difficulty,
      state: input.state,
      progress_pct: Math.max(0, Math.min(100, Math.round(input.progressPct))),
      elapsed_seconds: Math.max(0, Math.round(input.elapsedSeconds)),
      updated_at: now,
    };

    const { data, error } = await supabase
      .from('saved_games')
      .upsert(payload)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: String(data.id),
      userId: String(data.user_id),
      gameType: data.game_type as GameType,
      title: String(data.title),
      difficulty: String(data.difficulty),
      state: data.state,
      progressPct: Number(data.progress_pct),
      elapsedSeconds: Number(data.elapsed_seconds),
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  const all = readLocalList<SavedGame>(SAVED_KEY);
  const existingIdx = input.id ? all.findIndex((g) => g.id === input.id && g.userId === input.userId) : -1;

  if (existingIdx >= 0) {
    const updated: SavedGame = {
      ...all[existingIdx],
      title: input.title,
      difficulty: input.difficulty,
      state: input.state,
      progressPct: Math.max(0, Math.min(100, Math.round(input.progressPct))),
      elapsedSeconds: Math.max(0, Math.round(input.elapsedSeconds)),
      updatedAt: now,
    };
    all[existingIdx] = updated;
    writeLocalList(SAVED_KEY, all);
    return updated;
  }

  const created: SavedGame = {
    id: makeId(),
    userId: input.userId,
    gameType: input.gameType,
    title: input.title,
    difficulty: input.difficulty,
    state: input.state,
    progressPct: Math.max(0, Math.min(100, Math.round(input.progressPct))),
    elapsedSeconds: Math.max(0, Math.round(input.elapsedSeconds)),
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(created);
  writeLocalList(SAVED_KEY, all);
  return created;
}

export async function deleteSavedGame(userId: string, id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('saved_games')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return;
  }

  const all = readLocalList<SavedGame>(SAVED_KEY);
  writeLocalList(
    SAVED_KEY,
    all.filter((item) => !(item.id === id && item.userId === userId))
  );
}

// --- Historial de partidas completadas ---

export async function listGameHistory(userId: string): Promise<GameHistoryEntry[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('game_history')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      gameType: row.game_type as HistoryGameType,
      title: String(row.title),
      difficulty: String(row.difficulty),
      durationSeconds: Number(row.duration_seconds),
      mistakes: Number(row.mistakes ?? 0),
      completedAt: String(row.completed_at),
    }));
  }

  return readLocalList<GameHistoryEntry>(HISTORY_KEY)
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export async function addGameHistory(input: {
  userId: string;
  gameType: HistoryGameType;
  title: string;
  difficulty: string;
  durationSeconds: number;
  mistakes?: number;
}): Promise<GameHistoryEntry> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('game_history')
      .insert({
        user_id: input.userId,
        game_type: input.gameType,
        title: input.title,
        difficulty: input.difficulty,
        duration_seconds: Math.max(0, Math.round(input.durationSeconds)),
        mistakes: Math.max(0, Math.round(input.mistakes ?? 0)),
        completed_at: now,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: String(data.id),
      userId: String(data.user_id),
      gameType: data.game_type as HistoryGameType,
      title: String(data.title),
      difficulty: String(data.difficulty),
      durationSeconds: Number(data.duration_seconds),
      mistakes: Number(data.mistakes ?? 0),
      completedAt: String(data.completed_at),
    };
  }

  const all = readLocalList<GameHistoryEntry>(HISTORY_KEY);
  const entry: GameHistoryEntry = {
    id: makeId(),
    userId: input.userId,
    gameType: input.gameType,
    title: input.title,
    difficulty: input.difficulty,
    durationSeconds: Math.max(0, Math.round(input.durationSeconds)),
    mistakes: Math.max(0, Math.round(input.mistakes ?? 0)),
    completedAt: now,
  };
  all.unshift(entry);
  writeLocalList(HISTORY_KEY, all);
  return entry;
}

// --- Biblioteca personal ---

export async function listLibraryItems(userId: string, gameType?: GameType): Promise<LibraryItem[]> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('puzzle_library')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (gameType) {
      query = query.eq('game_type', gameType);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      gameType: row.game_type as GameType,
      title: String(row.title),
      difficulty: String(row.difficulty),
      payload: row.payload,
      createdAt: String(row.created_at),
    }));
  }

  return readLocalList<LibraryItem>(LIBRARY_KEY)
    .filter((item) => item.userId === userId && (!gameType || item.gameType === gameType))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveLibraryItem(input: {
  userId: string;
  gameType: GameType;
  title: string;
  difficulty: string;
  payload: LibraryItem['payload'];
}): Promise<LibraryItem> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('puzzle_library')
      .insert({
        user_id: input.userId,
        game_type: input.gameType,
        title: input.title,
        difficulty: input.difficulty,
        payload: input.payload,
        created_at: now,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: String(data.id),
      userId: String(data.user_id),
      gameType: data.game_type as GameType,
      title: String(data.title),
      difficulty: String(data.difficulty),
      payload: data.payload,
      createdAt: String(data.created_at),
    };
  }

  const all = readLocalList<LibraryItem>(LIBRARY_KEY);
  const item: LibraryItem = {
    id: makeId(),
    userId: input.userId,
    gameType: input.gameType,
    title: input.title,
    difficulty: input.difficulty,
    payload: input.payload,
    createdAt: now,
  };
  all.unshift(item);
  writeLocalList(LIBRARY_KEY, all);
  return item;
}

export async function deleteLibraryItem(userId: string, id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('puzzle_library')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return;
  }

  const all = readLocalList<LibraryItem>(LIBRARY_KEY);
  writeLocalList(
    LIBRARY_KEY,
    all.filter((item) => !(item.id === id && item.userId === userId))
  );
}
