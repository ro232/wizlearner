/**
 * The items of the word work of „Citire și scriere” (words.ts, words-pages.ts): "miss:<set>",
 * "anag:<set>", "sent:<set>" and the class of each set. Without imports, so the access rules, the
 * menu's store and the curriculum labels can ask about an item without loading the sheets.
 */
export type WordKind = 'miss' | 'anag' | 'sent';
export type WordLevel = 'CP' | 'I' | 'II';

export const WORD_KINDS: WordKind[] = ['miss', 'anag', 'sent'];

/** The class each set is written for, set 1 first. */
export const WORD_LEVELS: Record<WordKind, WordLevel[]> = {
  miss: ['CP', 'CP', 'I', 'I', 'I', 'II'],
  anag: ['CP', 'I', 'I', 'II'],
  sent: ['CP', 'I', 'I', 'II'],
};

const WORD_ITEM = /^(miss|anag|sent):([1-9])$/;

export function isWordItem(item: string): boolean {
  const m = WORD_ITEM.exec(item);
  return !!m && Number(m[2]) <= WORD_LEVELS[m[1] as WordKind].length;
}

/** "miss:3" → ['miss', 3]. */
export function wordParts(item: string): [WordKind, number] {
  const [kind, n] = item.split(':');
  return [kind as WordKind, Number(n)];
}

/** The class a set is written for (null for anything else). */
export function wordSetLevel(item: string): WordLevel | null {
  if (!isWordItem(item)) return null;
  const [kind, n] = wordParts(item);
  return WORD_LEVELS[kind][n - 1];
}

/** The free plan prints the first set of each class of each kind (as „Citire și scriere”, access.ts). */
export function isFreeWordItem(item: string): boolean {
  if (!isWordItem(item)) return false;
  const [kind, n] = wordParts(item);
  const levels = WORD_LEVELS[kind];
  return levels.indexOf(levels[n - 1]) === n - 1;
}
