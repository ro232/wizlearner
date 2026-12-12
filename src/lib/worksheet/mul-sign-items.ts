import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { buildWorksheetPages } from './layout';
import { mathRangeOf, typeRange } from './math';
import { isM34Item } from './m34';
import { isMemItem } from './mem';
import { groupsWithProduct } from './multiply';
import { tablesOf } from './number-tables';
import { CROSS } from './mul-sign';
import { variantOf } from './variant';
import { apartFromPictures } from '@/lib/hints/icons';

/**
 * Whether a sheet prints a multiplication, so the generator offers „Semnul înmulțirii” only when it matters:
 * - math: „Înmulțiri”, „Numărul lipsă (·, :)”, the table of multiplication, „Grupe egale” in 0–1000 (with the product);
 * - games: the sheets of clasa a III-a – a IV-a and „Termenii operațiilor”, „Șiruri cu regulă”… that hold one. These are
 *   found by building the item once with „×” (pages and answers) and looking for it: no list to keep in step by hand.
 */
export function hasMultiplication(config: WorksheetConfig): boolean {
  const items = config.selectedItems;
  if (config.category === 'math') {
    if (items.includes('mul') || items.includes('mulmiss')) return true;
    if (items.includes('tables') && tablesOf(config).op === 'mul') return true;
    return items.includes('groups') && groupsWithProduct(typeRange('groups', mathRangeOf(config)));
  }
  if (config.category === 'games') return items.some((item) => gameItemMultiplies(item, variantOf(config)));
  return false;
}

const known = new Map<string, boolean>();

/** Whether one game item prints „×” when the cross is chosen (built once per item and variant). */
export function gameItemMultiplies(item: string, variant = 1): boolean {
  if (!isM34Item(item) && !isMemItem(item)) return false;
  const key = `${item}~${variant}`;
  let yes = known.get(key);
  if (yes === undefined) {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'games', selectedItems: [item], mathAnswers: true, mulSign: 'x', ...(variant > 1 ? { variantSeed: variant } : {}) };
    yes = apartFromPictures(() => buildWorksheetPages(config, 'full').some((p) => flattenOps(p.ops).some((op) => op.t === 'text' && op.text.includes(CROSS))));
    known.set(key, yes);
  }
  return yes;
}
