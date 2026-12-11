import type { WorksheetConfig } from '@/types';
import { READING_LEVELS, isReadingItem, readingParts } from './reading';
import { isCls1Item } from './cls1-sets';
import { cls1bHonoursTaught, isCls1bItem } from './cls1b-sets';

/**
 * Which sheets keep to „doar literele învățate” (taught.ts), for the generator's controls and the tests:
 * - „Lecția literei” and „Test scurt” (the syllables, words and sentences; the pictures are named aloud);
 * - the reading sets of clasa I: „Unește cuvântul cu imaginea”, „Ce literă lipsește?”, „Completează propoziția”,
 *   „Ordonează cuvintele”, „Copiază” (the texts of „Citește și răspunde” are written whole: they are not filtered);
 * - the clasa I sheets of the fourth lot with printed words: the letter in words, the missing syllable, the word under the
 *   picture, the look-alike words, the sentence (the place of a sound prints no word);
 * - the fifth lot: dictation, the syllables of the word, the schemes, the sentences with pictures (cls1b-sets.ts);
 * - „Fișă de citit” takes only the order of the letters ('order').
 */
export const TAUGHT_READ_KINDS = ['match', 'gap', 'fill', 'order', 'copy'] as const;

export function honoursTaught(config: Pick<WorksheetConfig, 'category' | 'lesson'>, item: string): boolean {
  if (config.category === 'letters') return !!config.lesson;
  if (config.category !== 'games') return false;
  if (isReadingItem(item)) {
    const [kind, n] = readingParts(item);
    return (TAUGHT_READ_KINDS as readonly string[]).includes(kind) && READING_LEVELS[kind][n - 1] === 'I';
  }
  if (isCls1Item(item)) return /^(litcuv|silab|scrimg|asem|propoz):/.test(item);
  return cls1bHonoursTaught(item);
}

/** 'all': the order and the last letter; 'order': the order only („Fișă de citit”); null: the setting does not apply. */
export function taughtScope(config: Pick<WorksheetConfig, 'category' | 'lesson' | 'selectedItems'>): 'all' | 'order' | null {
  if (config.category === 'letters') return config.lesson ? 'all' : null;
  const items = config.selectedItems;
  if (items.some((i) => honoursTaught(config, i))) return 'all';
  return config.category === 'games' && items.some((i) => i.startsWith('citlit:') && isCls1bItem(i)) ? 'order' : null;
}
