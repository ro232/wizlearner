import { ORDER_SETS, READING_LEVELS } from '@/lib/worksheet/reading';
import type { Level } from './catalog';
import { makeRng, sample, shuffle, type Rng } from './rng';

/**
 * „Construiește propoziția”: the words of a sentence shuffled; the child taps them in order. The
 * sentences are those of the sheet „Ordonează cuvintele” (worksheet/reading.ts ORDER_SETS), written
 * so that the only capital is at the start, the only full stop at the end, and no other order of
 * the words is a Romanian sentence. The full stop is shown in place, never a tile. Pure, no DOM.
 */

export interface SentenceItem {
  sentence: string;
  /** The words in order, without the final punctuation („s-a” and „ne-a” are one word). */
  words: string[];
  /** The final punctuation, shown fixed after the last box. */
  end: string;
  /** The words as shown: shuffled, never already in order. */
  tiles: string[];
}

const all = ORDER_SETS.flatMap((set, i) => set.map((sentence) => ({ sentence, cls: READING_LEVELS.order[i] })));
const count = (s: string) => s.split(' ').length;

/** 1 = clasa I, three words; 2 = clasa I, four or five; 3 = clasa a II-a (five to seven). */
export const SENTENCES: Record<Level, string[]> = {
  1: all.filter((s) => s.cls === 'I' && count(s.sentence) === 3).map((s) => s.sentence),
  2: all.filter((s) => s.cls === 'I' && count(s.sentence) > 3).map((s) => s.sentence),
  3: all.filter((s) => s.cls === 'II').map((s) => s.sentence),
};

export const SENTENCE_ROUND = 6;

export function splitSentence(sentence: string): { words: string[]; end: string } {
  const m = /^(.*?)([.!?])$/.exec(sentence.trim());
  const body = m ? m[1] : sentence.trim();
  return { words: body.split(' '), end: m ? m[2] : '' };
}

/**
 * The width of every empty box of a sentence, in `ch` of the box's own font: the same for all the
 * boxes, so a box never tells how long its word is (a short „o” and a long „grădiniță” wait in equal
 * boxes). Wide enough for the longest word of that sentence, and at least 3ch so a box reads as one.
 */
export function slotChars(words: readonly string[]): number {
  return Math.max(3, ...words.map((w) => [...w].length));
}

function scramble(words: string[], rng: Rng): string[] {
  for (let i = 0; i < 20; i++) {
    const t = shuffle(words, rng);
    if (t.join(' ') !== words.join(' ')) return t;
  }
  return [...words].reverse();
}

export function sentenceRound(level: Level, seed: number, size = SENTENCE_ROUND): SentenceItem[] {
  const rng = makeRng(seed);
  return sample(SENTENCES[level], size, rng).map((sentence) => {
    const { words, end } = splitSentence(sentence);
    return { sentence, words, end, tiles: scramble(words, rng) };
  });
}
