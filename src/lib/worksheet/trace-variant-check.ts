import type { Tier, WorksheetConfig } from '@/types';
import { buildWorksheetPages } from './layout';
import { hasTraceVariants } from './trace-variant-items';
import { apartFromPictures } from '@/lib/hints/icons';

/**
 * „Altă variantă” on a tracing sheet, honestly: does this sheet, as it is set, have another variant?
 *
 * Most do (other rows of graphic elements, syllables, words, numbers to find, paths between pictures). Some have none:
 * a page where every letter has a single row and no picture beside it (the letter keeps its row, so nothing is left to
 * change), or a page so tight that no other row fits. There the button would print the same sheet again, so the
 * generator does not show it.
 *
 * Asked of the builder itself, so the answer is what the PDF would be: the first variants (every plan of every item
 * comes up among them, trace-variants.ts) are built until one differs from the sheet.
 */

/** Every plan of an item is shown once among its first variants (at most as many as the longest list of plans). */
const PROBED = 16;

const fingerprint = (config: WorksheetConfig, tier: Tier, variant: number): string =>
  JSON.stringify(buildWorksheetPages({ ...config, variantSeed: variant }, tier).map((p) => p.ops));

export function traceSheetVaries(config: WorksheetConfig, tier: Tier): boolean {
  if (!hasTraceVariants(config)) return false;
  // a picture not fetched yet is drawn as its emoji in every variant alike, so the comparison holds (hints/icons.ts)
  return apartFromPictures(() => {
    const first = fingerprint(config, tier, 1);
    for (let v = 2; v <= PROBED; v++) if (fingerprint(config, tier, v) !== first) return true;
    return false;
  });
}
