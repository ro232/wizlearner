import type { GameLevel, GameSlug, RoundResult } from './catalog';
import { NO_RECENT, asRecent, remember, type Recent } from './recent';

/**
 * What the games remember, only on this device (localStorage): the level the adult chose last, the
 * options of a game, the last result and, for each level, what its last sessions showed (games/recent.ts:
 * words, pictures, sentences, never anything about the child). Nothing is ever sent anywhere. Every access
 * is guarded: private windows, blocked storage or a full quota simply mean nothing is remembered.
 */

const KEY = 'liniatura.joaca.v1';

export interface GameMemory {
  /** 1–3 as always; 0 only in a game with an easier first level (sudoku 3 × 3, added later: 1–3 kept their meaning). */
  level?: GameLevel;
  last?: RoundResult;
  /** Free-form options of a game (letters chosen, speed, still mode). */
  options?: Record<string, unknown>;
  /** What the last sessions of each level showed („0”–„3”), so the next one brings something else. */
  recent?: Partial<Record<string, Recent>>;
}

type Store = Partial<Record<GameSlug, GameMemory>>;

function readAll(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

export function loadGame(slug: GameSlug): GameMemory {
  const m = readAll()[slug];
  return m && typeof m === 'object' ? m : {};
}

export function saveGame(slug: GameSlug, patch: GameMemory): void {
  try {
    const all = readAll();
    all[slug] = { ...all[slug], ...patch };
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // nothing remembered: the game works the same
  }
}

/** What the last sessions of a level showed on this device; nothing when there is no storage. */
export function loadRecent(slug: GameSlug, level: GameLevel): Recent {
  const m = loadGame(slug).recent;
  return m && typeof m === 'object' ? asRecent(m[String(level)]) : NO_RECENT;
}

/** Remembers a session of a level by its items (the game's words, pictures, sentences…). */
export function saveRecent(slug: GameSlug, level: GameLevel, keys: readonly string[]): void {
  try {
    const all = readAll();
    const game = all[slug] && typeof all[slug] === 'object' ? all[slug] : {};
    const recent = game.recent && typeof game.recent === 'object' ? { ...game.recent } : {};
    recent[String(level)] = remember(asRecent(recent[String(level)]), keys);
    all[slug] = { ...game, recent };
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // nothing remembered: the next session is random, as before
  }
}

/** Whether a saved value is one of the game's levels (anything else, from an older or edited store: not used). */
export function isLevel(v: unknown, levels: readonly GameLevel[] = [1, 2, 3]): v is GameLevel {
  return typeof v === 'number' && (levels as readonly number[]).includes(v);
}
