import { PHONO_WORDS, type PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { makeRng, sample } from './rng';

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
  1: PHONO_WORDS.filter((w) => splitLevel(w) === 1),
  2: PHONO_WORDS.filter((w) => splitLevel(w) === 2),
  3: PHONO_WORDS.filter((w) => splitLevel(w) === 3),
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

export function splitRound(level: Level, seed: number, size = SPLIT_ROUND): SplitItem[] {
  const rng = makeRng(seed);
  return sample(SPLIT_WORDS[level], size, rng).map((w) => ({
    word: w.word,
    picture: w.picture,
    syllables: [...w.syllables],
    letters: [...w.word],
    breaks: breaksOf(w.syllables),
  }));
}
