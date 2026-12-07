import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { makeRng, shuffle } from './rng';
import { GAME_WORDS } from './words';

/**
 * „Memorie literă–imagine”: face-down cards, a pair is a letter and a picture that starts with it.
 * The pictures are those of the phonological sheets (worksheet/phonology.ts), where the first letter
 * of every word is its first sound („măr” → M). On a board every letter is different, and letters
 * that differ only by a mark (I and Î, S and Ș, T and Ț, A and Ă) are never on the same board, so
 * each picture has exactly one letter to go with. Pure, no DOM.
 */

export interface MemoryCard {
  id: number;
  /** The pair: the letter card and the picture card of a pair have the same one. */
  pair: number;
  kind: 'letter' | 'picture';
  /** The capital letter (letter card) or the word (picture card). */
  text: string;
  picture?: string;
}

export const MEMORY_PAIRS: Record<Level, number> = { 1: 3, 2: 4, 3: 6 };

/** Letters that look like one another except for a mark: never two of a family on one board. */
const FAMILY: Record<string, string> = { Î: 'I', Ș: 'S', Ț: 'T', Ă: 'A', Â: 'A' };
const family = (l: string) => FAMILY[l] ?? l;

export function memoryRound(level: Level, seed: number): MemoryCard[] {
  const rng = makeRng(seed);
  const n = MEMORY_PAIRS[level];
  const words: PhonoWord[] = [];
  const families = new Set<string>();
  for (const w of shuffle(GAME_WORDS, rng)) {
    if (words.length === n) break;
    if (families.has(family(w.initial))) continue;
    families.add(family(w.initial));
    words.push(w);
  }
  let id = 0;
  const cards = words.flatMap((w, pair): MemoryCard[] => [
    { id: id++, pair, kind: 'letter', text: w.initial },
    { id: id++, pair, kind: 'picture', text: w.word, picture: w.picture },
  ]);
  return shuffle(cards, rng);
}
