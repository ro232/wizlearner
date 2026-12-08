import { ORDER_SETS, READING_LEVELS } from '@/lib/worksheet/reading';
import type { Level } from './catalog';
import { shuffle, type Rng } from './rng';
import { NO_RECENT, pickFresh, unlike, type Recent } from './recent';

/**
 * „Construiește propoziția”: the words of a sentence shuffled; the child taps them in order. The
 * sentences are those of the sheet „Ordonează cuvintele” (worksheet/reading.ts ORDER_SETS), and for
 * the first level some more of the game's own (GAME_SENTENCES), all written so that the only capital
 * is at the start, the only full stop at the end, and no other order of the words is a Romanian
 * sentence. The full stop is shown in place, never a tile. Pure, no DOM.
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

/**
 * The game's own sentences of three words (clasa I), so that the first level, which the sheet gives twelve,
 * has enough for many sessions without repeats; not on the sheet, whose sets stay as they are. Subject,
 * verb and one more word, the words of a first reader; the capital word goes first, and the two others
 * have one order only („se joacă”, „Fratele meu”, a verb before its object).
 */
export const GAME_SENTENCES: readonly string[] = [
  'Bunicul citește ziarul.',
  'Fetița desenează flori.',
  'Iepurele mănâncă varză.',
  'Albina face miere.',
  'Melcul merge încet.',
  'Pisoiul se joacă.',
  'Fratele meu cântă.',
  'Mama face clătite.',
  'Ursul prinde pești.',
  'Vaca dă lapte.',
  'Sora mea citește.',
  'Vântul scutură pomii.',
  'Bunica coase nasturi.',
  'Ariciul adună mere.',
];

const all = ORDER_SETS.flatMap((set, i) => set.map((sentence) => ({ sentence, cls: READING_LEVELS.order[i] })));
const count = (s: string) => s.split(' ').length;

/** 1 = clasa I, three words; 2 = clasa I, four or five; 3 = clasa a II-a (five to seven). */
export const SENTENCES: Record<Level, string[]> = {
  1: [...all.filter((s) => s.cls === 'I' && count(s.sentence) === 3).map((s) => s.sentence), ...GAME_SENTENCES],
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

/** The items of a session, for its memory (games/recent.ts): the sentences. */
export const sentenceKeys = (items: readonly SentenceItem[]): string[] => items.map((i) => i.sentence);

/** A session: sentences not seen in the last sessions of the level first, and none of the last sessions again (games/recent.ts). */
export function sentenceRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = SENTENCE_ROUND): SentenceItem[] {
  return unlike(seed, recent, sentenceKeys, (rng, noise) =>
    pickFresh(SENTENCES[level], size, (s) => s, recent, rng, noise).map((sentence) => {
      const { words, end } = splitSentence(sentence);
      return { sentence, words, end, tiles: scramble(words, rng) };
    }),
  );
}
