import type { GameSlug, Level, RoundResult } from './catalog';

/**
 * What the games remember, only on this device (localStorage): the level the adult chose last, the
 * options of a game and the last result. Nothing is ever sent anywhere. Every access is guarded:
 * private windows, blocked storage or a full quota simply mean nothing is remembered.
 */

const KEY = 'liniatura.joaca.v1';

export interface GameMemory {
  level?: Level;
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

export function isLevel(v: unknown): v is Level {
  return v === 1 || v === 2 || v === 3;
}
