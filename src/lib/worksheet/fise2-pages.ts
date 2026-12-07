import type { PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import type { KeyExtra, KeySection } from './answer-key';
import { fise2Items, fise2KindOf, isFise2Item, isPicMathItem } from './fise2-sets';
import { buildPicMathPage, picMathKeySection, picMathLabel, picMathShortLabel } from './socotim-pages';
import { buildCareuPage, careuKeyExtras, careuKeySection, careuLabel, careuShortLabel } from './careu-pages';
import { buildSudokuPage, sudokuKeyExtras, sudokuKeySection, sudokuLabel, sudokuShortLabel } from './sudoku-pages';

/**
 * Three sheets of „Jocuri” added together (fise2-sets.ts): „Socotim cu imagini” and „Compară grupurile”
 * (socotim-pages.ts), „Careul de litere” (careu-pages.ts), „Sudoku pentru copii” (sudoku-pages.ts). One entry point for
 * each thing the registries ask (activities.ts, game-keys.ts, the picker, the catalogue), so each of them changes by a line.
 */

export { fise2Items };

/** The name of an item (titles, the catalogue, the answers page). */
export function fise2Label(item: string): string {
  if (isPicMathItem(item)) return picMathLabel(item);
  return fise2KindOf(item) === 'sudoku' ? sudokuLabel(item) : careuLabel(item);
}

/** The button of an item in the picker. */
export function fise2ShortLabel(item: string): string {
  if (isPicMathItem(item)) return picMathShortLabel(item);
  return fise2KindOf(item) === 'sudoku' ? sudokuShortLabel(item) : careuShortLabel(item);
}

/** The page of an item, or null when the item is not one of these. */
export function buildFise2Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isFise2Item(item)) return null;
  if (isPicMathItem(item)) return buildPicMathPage(config, item, tier);
  return fise2KindOf(item) === 'sudoku' ? buildSudokuPage(config, item, tier) : buildCareuPage(config, item, tier);
}

/** The answers of an item (the sheet's variant: the caller runs it inside the build's variant). */
export function fise2KeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isFise2Item(item)) return null;
  if (isPicMathItem(item)) return picMathKeySection(config, item);
  return fise2KindOf(item) === 'sudoku' ? sudokuKeySection(item) : careuKeySection(config, item);
}

/** The drawings under the answers: the word searches with their words marked, the sudoku solved. */
export function fise2KeyExtras(config: WorksheetConfig, items: string[]): KeyExtra[] {
  return [...careuKeyExtras(config, items.filter(isFise2Item)), ...sudokuKeyExtras(config, items.filter(isFise2Item))];
}
