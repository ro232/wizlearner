import type { ContentCategory, Tier, WorksheetConfig } from '@/types';
import { isItemAllowed } from '@/lib/access';
import { itemInMode } from './letter-groups';

/**
 * What a category starts with when the teacher switches to it in the generator („Litere”,
 * „Cifre”, „Forme”, „Exerciții grafice”, „Matematică”, „Jocuri”), instead of an empty sheet whose
 * download button is grey for no visible reason. A few free items that suit the class chosen
 * („Competența din programă” / „Clasa copilului”), so the preview and the PDF work at once.
 *
 * Only for a switch made by hand: a sheet restored from the browser, a saved sheet or a link
 * (?fisa=, ?item=) is handed over whole and keeps exactly what it has.
 */

type Level = WorksheetConfig['curriculumLevel'];

/** „Jocuri”: one page each, three pages of the class (all free on every plan). */
const GAMES: Record<NonNullable<Level> | 'none', string[]> = {
  none: ['find:A', 'count:5', 'dots:star'],
  presc: ['find:A', 'count:5', 'dots:star'],
  CP: ['find:A', 'read:match:1', 'syl:1'],
  I: ['read:match:4', 'read:fill:1', 'read:text:1'],
  II: ['read:gap:5', 'read:fill:4', 'read:text:4'],
  III: ['lect:1', 'orto:1', 'nr:1'],
  IV: ['lect:4', 'orto:3', 'nr:3'],
};

/** „Matematică”: three exercises, one page each (numbers up to the range of the sheet). */
const MATH: Record<NonNullable<Level> | 'none', string[]> = {
  none: ['cmp', 'add', 'sub'],
  presc: ['cmp', 'add', 'sub'],
  CP: ['cmp', 'add', 'sub'],
  I: ['cmp', 'add', 'sub'],
  II: ['add', 'sub', 'mul'],
  III: ['add', 'sub', 'mul'],
  IV: ['add', 'sub', 'mul'],
};

/**
 * Traced categories: one row per item on the first page (as many as „Rânduri pe pagină”, at most
 * four), so the example page is tidy — no row coming back with other spacing to fill the page.
 */
const TRACED: Partial<Record<ContentCategory, string[]>> = {
  letters: ['A', 'B', 'C', 'D'],
  numbers: ['1', '2', '3', '4'],
  shapes: ['circle', 'square', 'triangle', 'star'],
  prewrite: ['vertical', 'horizontal', 'zigzag', 'slant'],
};

export function starterItems(category: ContentCategory, config: Pick<WorksheetConfig, 'letterMode' | 'curriculumLevel' | 'rowsPerPage'>, tier: Tier): string[] {
  const level = config.curriculumLevel ?? 'none';
  const free = (i: string) => isItemAllowed(i, category, tier);
  if (category === 'games') return GAMES[level].filter(free);
  if (category === 'math') return MATH[level].filter(free);
  const base = TRACED[category];
  if (!base) return [];
  const items = category === 'letters' ? base.map((l) => itemInMode(l, config.letterMode)) : base;
  const rows = Math.max(1, Math.min(4, config.rowsPerPage || 4));
  return items.filter(free).slice(0, rows);
}
