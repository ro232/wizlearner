import type { GameLevel, GameSlug, RoundResult } from './catalog';

/**
 * What the games remember, only on this device (localStorage): the level the adult chose last, the
 * options of a game and the last result. Nothing is ever sent anywhere. Every access is guarded:
 * private windows, blocked storage or a full quota simply mean nothing is remembered.
 */

const KEY = 'liniatura.joaca.v1';

export interface GameMemory {
  /** 1–3 as always; 0 only in a game with an easier first level (sudoku 3 × 3, added later: 1–3 kept their meaning). */
  level?: GameLevel;
  last?: RoundResult;
  /** Free-form options of a game (letters chosen, speed, still mode). */
  options?: Record<string, unknown>;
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

/** Whether a saved value is one of the game's levels (anything else, from an older or edited store: not used). */
export function isLevel(v: unknown, levels: readonly GameLevel[] = [1, 2, 3]): v is GameLevel {
  return typeof v === 'number' && (levels as readonly number[]).includes(v);
}
