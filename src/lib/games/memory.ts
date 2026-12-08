import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { shuffle } from './rng';
import { NO_RECENT, freshFirst, unlike, type Recent } from './recent';
import { GAME_WORDS } from './words';

/**
 * „Memorie literă–imagine”: face-down cards, a pair is a letter and a picture that starts with it.
 * The pictures are those of the games (games/words.ts: the phonological sheets' and a few of their
 * own), where the first letter of every word is its first sound („măr” → M). On a board every letter
 * is different, and letters that differ only by a mark (I and Î, S and Ș, T and Ț, A and Ă) are never
 * on the same board, so each picture has exactly one letter to go with. Pure, no DOM.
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

/** The items of a session, for its memory (games/recent.ts): the pictures (words). */
export const memoryKeys = (cards: readonly MemoryCard[]): string[] => cards.filter((c) => c.kind === 'picture').map((c) => c.text);

/** A board: pictures not seen in the last sessions of the level first, and none of the last boards again. */
export function memoryRound(level: Level, seed: number, recent: Recent = NO_RECENT): MemoryCard[] {
  return unlike(seed, recent, memoryKeys, (rng, noise) => {
    const n = MEMORY_PAIRS[level];
    const words: PhonoWord[] = [];
    const families = new Set<string>();
    for (const w of freshFirst(GAME_WORDS, (x) => x.word, recent, rng, noise)) {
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
  });
}
