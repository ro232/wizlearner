import { makeRng, shuffle, type Rng } from './rng';

/**
 * What a level of a game showed lately on this device, so that the next session brings something else: the
 * items (words, pictures, sentences, times, puzzles…) of the last few sessions and a short fingerprint of each
 * of the last dozen. Only the game's own content is kept, never anything about the child. A child can play a
 * level ten times in a row (and more) without getting the same session again, and an item seen in one session
 * does not come back in the next two or three while the level has enough of them. Without storage (a private
 * window) the memory is simply empty: the sessions are random, as before. Pure, no DOM; the device side is in
 * games/storage.ts.
 */

export interface Recent {
  /** The item keys of the last sessions, the most recent first (at most RECENT_ITEMS sessions). */
  items: readonly (readonly string[])[];
  /** A fingerprint of each of the last sessions, the most recent first (at most RECENT_SESSIONS). */
  seen: readonly string[];
}

export const NO_RECENT: Recent = { items: [], seen: [] };

/** Sessions whose items are kept: an item does not come back for this many sessions while the pool allows. */
export const RECENT_ITEMS = 3;
/** Sessions whose fingerprint is kept: a new session is none of them, so ten in a row are always different. */
export const RECENT_SESSIONS = 12;

/**
 * A short fingerprint of a session: its keys in any order (the same words in another order are the same session).
 * Keys starting with „#” say what kind of thing an item is (a sound, a rhyme, a picture set) and are left out: the
 * same square of a sudoku with other pictures is still the same square.
 */
export function fingerprint(keys: readonly string[]): string {
  let h = 2166136261;
  for (const ch of keys.filter((k) => !k.startsWith('#')).sort().join('\u0001')) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return (h >>> 0).toString(36);
}

/** The memory after a session with these keys. Told twice in a row (React runs effects twice in development), kept once. */
export function remember(recent: Recent, keys: readonly string[]): Recent {
  const fp = fingerprint(keys);
  if (recent.seen[0] === fp) return recent;
  return {
    items: [[...keys], ...recent.items].slice(0, RECENT_ITEMS),
    seen: [fp, ...recent.seen].slice(0, RECENT_SESSIONS),
  };
}

const strings = (v: unknown, max: number): string[] | null =>
  Array.isArray(v) && v.every((s) => typeof s === 'string' && s.length <= 200) ? (v as string[]).slice(0, max) : null;

/** A stored value read back: anything else than the shape above (an older, a newer or an edited store) counts as nothing. */
export function asRecent(v: unknown): Recent {
  if (!v || typeof v !== 'object') return NO_RECENT;
  const { items, seen } = v as { items?: unknown; seen?: unknown };
  const list = Array.isArray(items) ? items.slice(0, RECENT_ITEMS).map((s) => strings(s, 64)) : null;
  const fps = strings(seen, RECENT_SESSIONS);
  if (!list || list.some((s) => !s) || !fps) return NO_RECENT;
  return { items: list as string[][], seen: fps };
}

/** How many sessions ago a key was last seen: 0 = the last session; as many as are remembered when not lately. */
export function ageIn(recent: Recent): (key: string) => number {
  const ages = new Map<string, number>();
  recent.items.forEach((keys, age) => {
    for (const k of keys) if (!ages.has(k)) ages.set(k, age);
  });
  return (key) => ages.get(key) ?? recent.items.length;
}

/** The items in random order, the oldest by `age` first (see freshFirst). */
export function oldestFirst<T>(items: readonly T[], age: (item: T) => number, recent: Recent, rng: Rng, noise = 0): T[] {
  const shuffled = shuffle(items, rng);
  if (!recent.items.length) return shuffled;
  return shuffled
    .map((item) => ({ item, score: age(item) + (noise > 0 ? rng() * noise : 0) }))
    .sort((a, b) => b.score - a.score)
    .map((s) => s.item);
}

/**
 * The items in random order, those not seen for longest first: never seen lately, then seen three sessions ago,
 * two, one. With no memory, exactly a shuffle. `noise` (0 = none) lets items of close ages trade places, so that
 * a level with few items does not swing between the same two halves.
 */
export function freshFirst<T>(items: readonly T[], key: (item: T) => string, recent: Recent, rng: Rng, noise = 0): T[] {
  const age = ageIn(recent);
  return oldestFirst(items, (item) => age(key(item)), recent, rng, noise);
}

/** `n` different items, the freshest, in random order. */
export function pickFresh<T>(items: readonly T[], n: number, key: (item: T) => string, recent: Recent, rng: Rng, noise = 0): T[] {
  return shuffle(freshFirst(items, key, recent, rng, noise).slice(0, n), rng);
}

/** The items of a session of a word game (silabe, desparte, scrie), for its memory: the words. */
export const wordKeys = (items: readonly { word: string }[]): string[] => items.map((i) => i.word);

/** Tries that only take other items of the same freshness, before the items of close ages may trade places. */
const SAME_FRESHNESS = 8;

/** A seed of its own for each try, from the session's seed. */
const trySeed = (seed: number, attempt: number) => (attempt === 0 ? seed : (Math.imul(seed ^ 0x5bd1e995, attempt + 1) + attempt * 0x9e3779b9) >>> 0);

/**
 * A session that is none of the remembered ones: built from the seed (the same seed and memory, the same
 * session), and while it is one of the last sessions built again, built again: first with other equally fresh
 * items, then letting the items mix a little more each time (at first only with those seen one session later,
 * so what the last session showed still comes last). Only when every try is a remembered session (a level with
 * a single possible session) the first one is kept.
 */
export function unlike<R>(seed: number, recent: Recent, keysOf: (round: R) => readonly string[], build: (rng: Rng, noise: number) => R, tries = 40): R {
  const seen = new Set(recent.seen);
  let first: R | undefined;
  for (let attempt = 0; attempt < tries; attempt++) {
    const round = build(makeRng(trySeed(seed, attempt)), attempt < SAME_FRESHNESS ? 0 : 1 + (attempt - SAME_FRESHNESS) / 4);
    if (!seen.has(fingerprint(keysOf(round)))) return round;
    first ??= round;
  }
  return first!;
}
