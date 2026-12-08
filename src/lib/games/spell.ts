import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { shuffle, type Rng } from './rng';
import { NO_RECENT, pickFresh, unlike, wordKeys, type Recent } from './recent';
import { GAME_WORDS } from './words';

/**
 * „Scrie cuvântul”: a picture, one box per letter and a small keyboard of the word's letters with a
 * few others among them. The words and pictures are those of the phonological sheets
 * (worksheet/phonology.ts): one usual name for each picture, the first letter is the first sound.
 * Pure, no DOM.
 */

export interface SpellItem {
  word: string;
  picture: string;
  letters: string[];
  /** Letters already written for the child (level 1 and 2: the first one). */
  given: number;
  /** The keys, each letter once, shuffled: the word's letters and the distractors. */
  keys: string[];
}

export interface SpellSettings {
  /** Word length, letters (inclusive). */
  min: number;
  max: number;
  given: number;
  distractors: number;
  /** Letters that look alike (a ă â, i î, s ș, t ț) are among the distractors. */
  lookAlike: boolean;
}

export const SPELL_LEVELS: Record<Level, SpellSettings> = {
  1: { min: 3, max: 4, given: 1, distractors: 2, lookAlike: false },
  2: { min: 5, max: 6, given: 1, distractors: 3, lookAlike: false },
  3: { min: 7, max: 9, given: 0, distractors: 5, lookAlike: true },
};

export const SPELL_ROUND = 6;

export const ALPHABET = 'a ă â b c d e f g h i î j l m n o p r s ș t ț u v z'.split(' ');

/** The letters a child mixes up with a letter: the same letter with or without its mark. */
export const LOOK_ALIKE: Record<string, string[]> = {
  a: ['ă', 'â'], ă: ['a', 'â'], â: ['a', 'ă', 'î'], i: ['î'], î: ['i', 'â'], s: ['ș'], ș: ['s'], t: ['ț'], ț: ['t'],
};

const MARKED = ['ă', 'â', 'î', 'ș', 'ț'];

const length = (w: PhonoWord) => [...w.word].length;

export const SPELL_WORDS: Record<Level, PhonoWord[]> = {
  1: GAME_WORDS.filter((w) => length(w) >= SPELL_LEVELS[1].min && length(w) <= SPELL_LEVELS[1].max),
  2: GAME_WORDS.filter((w) => length(w) >= SPELL_LEVELS[2].min && length(w) <= SPELL_LEVELS[2].max),
  3: GAME_WORDS.filter((w) => length(w) >= SPELL_LEVELS[3].min && length(w) <= SPELL_LEVELS[3].max),
};

function distractorsFor(letters: string[], s: SpellSettings, rng: Rng): string[] {
  const inWord = new Set(letters);
  const out: string[] = [];
  if (s.lookAlike) {
    const close = shuffle([...new Set(letters.flatMap((l) => LOOK_ALIKE[l] ?? []))].filter((l) => !inWord.has(l)), rng);
    out.push(...close.slice(0, Math.min(3, s.distractors)));
  }
  // the others: below level 3 no letter with a mark and none that looks like a letter of the word,
  // so „a” for „ă” or „s” for „ș” is never a trap there
  const near = new Set(letters.flatMap((l) => LOOK_ALIKE[l] ?? []));
  const pool = shuffle(ALPHABET.filter((l) => !inWord.has(l) && !out.includes(l) && (s.lookAlike || (!MARKED.includes(l) && !near.has(l)))), rng);
  out.push(...pool.slice(0, s.distractors - out.length));
  return out;
}

/** A session: words not seen in the last sessions of the level first, and none of the last sessions again (games/recent.ts). */
export function spellRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = SPELL_ROUND): SpellItem[] {
  const s = SPELL_LEVELS[level];
  return unlike(seed, recent, wordKeys, (rng, noise) =>
    pickFresh(SPELL_WORDS[level], size, (w) => w.word, recent, rng, noise).map((w) => {
      const letters = [...w.word];
      const keys = shuffle([...new Set(letters.slice(s.given)), ...distractorsFor(letters, s, rng)], rng);
      return { word: w.word, picture: w.picture, letters, given: s.given, keys };
    }),
  );
}
