import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { NO_RECENT, pickFresh, unlike, wordKeys, type Recent } from './recent';
import { GAME_WORDS } from './words';

/**
 * „Desparte în silabe”: a picture and its word; the child taps between letters to place the breaks.
 * The right split is the one of the phonological sheets (worksheet/phonology.ts), written out by
 * hand after DOOM 3 and checked against the dictionaries; nothing is computed here. Pure, no DOM.
 */

export interface SplitItem {
  word: string;
  picture: string;
  syllables: string[];
  /** The letters, one per box (ș, ț, ă, â, î are single letters). */
  letters: string[];
  /** The right breaks: a break k sits after the k-th letter (1 … letters − 1). */
  breaks: number[];
}

/** 1 = two syllables, 2 = three, 3 = four (one-syllable words have nothing to split). */
export function splitLevel(w: PhonoWord): Level | null {
  const n = w.syllables.length;
  return n === 2 ? 1 : n === 3 ? 2 : n === 4 ? 3 : null;
}

export const SPLIT_WORDS: Record<Level, PhonoWord[]> = {
  1: GAME_WORDS.filter((w) => splitLevel(w) === 1),
  2: GAME_WORDS.filter((w) => splitLevel(w) === 2),
  3: GAME_WORDS.filter((w) => splitLevel(w) === 3),
};

export const SPLIT_ROUND = 6;

/** Where the breaks of a split fall: after 2 letters and after 4 for „pi-si-că” → [2, 4]. */
export function breaksOf(syllables: readonly string[]): number[] {
  const out: number[] = [];
  let at = 0;
  for (const s of syllables.slice(0, -1)) {
    at += [...s].length;
    out.push(at);
  }
  return out;
}

/** The word written with the breaks the child placed: „pi-si-că”. */
export function withBreaks(letters: readonly string[], breaks: Iterable<number>): string {
  const set = new Set(breaks);
  return letters.map((l, i) => (set.has(i) ? `-${l}` : l)).join('');
}

export interface SplitCheck {
  ok: boolean;
  /** Breaks placed where the word does not split. */
  wrong: number[];
  /** How many right breaks are still missing. */
  missing: number;
}

export function checkSplit(item: SplitItem, placed: Iterable<number>): SplitCheck {
  const set = new Set(placed);
  const right = new Set(item.breaks);
  const wrong = [...set].filter((b) => !right.has(b)).sort((a, b) => a - b);
  const missing = item.breaks.filter((b) => !set.has(b)).length;
  return { ok: wrong.length === 0 && missing === 0, wrong, missing };
}

// ───────────────────────── Layout ─────────────────────────

/** The smallest tap area between two letters, in CSS px (WCAG 2.5.5 target size). */
export const SPLIT_TAP = 44;
/** The widest letter box on a large screen. */
export const SPLIT_CELL_MAX = 64;
/** Room after the last letter of a line that goes on, for the break already shown there. */
export const SPLIT_LINE_END = 14;

export interface SplitLayout {
  /** How many letters on each line, in order: one line, or two when the word does not fit. */
  rows: number[];
  /** The width of one letter box, px: also the width of the tap area of each break. */
  cell: number;
  /** The break at the end of the first line, already placed for the child (none on one line). */
  given: number[];
}

/**
 * How the letters of a word are laid out in `width` px. Each break is tapped in an area one letter
 * box wide (from the middle of one letter to the middle of the next), so a box is never narrower
 * than SPLIT_TAP. When letters × box does not fit (a long word on a phone), the word goes on two
 * lines the way it would in a notebook: only where it splits, at the break that makes the lines most
 * even, and that break is shown already placed (as the first letter is written in „Scrie
 * cuvântul”); the child finds the others. A line never breaks where the word does not split, so the
 * screen never shows a wrong split. `breaks` are the right breaks (breaksOf).
 */
export function splitLayout(letters: number, width: number, breaks: readonly number[]): SplitLayout {
  const fit = (n: number, room: number) => Math.min(SPLIT_CELL_MAX, Math.floor(room / n));
  const one = fit(letters, width);
  if (one >= SPLIT_TAP || !breaks.length) return { rows: [letters], cell: one, given: [] };
  let best: SplitLayout | null = null;
  for (const b of breaks) {
    const cell = Math.min(fit(b, width - SPLIT_LINE_END), fit(letters - b, width));
    if (!best || cell > best.cell) best = { rows: [b, letters - b], cell, given: [b] };
  }
  return best!;
}

/** A session: words not seen in the last sessions of the level first, and none of the last sessions again (games/recent.ts). */
export function splitRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = SPLIT_ROUND): SplitItem[] {
  return unlike(seed, recent, wordKeys, (rng, noise) =>
    pickFresh(SPLIT_WORDS[level], size, (w) => w.word, recent, rng, noise).map((w) => ({
      word: w.word,
      picture: w.picture,
      syllables: [...w.syllables],
      letters: [...w.word],
      breaks: breaksOf(w.syllables),
    })),
  );
}
