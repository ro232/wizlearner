import type { WorksheetConfig } from '@/types';
import { defaultSheetName } from '@/lib/worksheet/saved';

/** The exercises whose numbers follow „Numere până la” (the clock, the calendar, shapes … do not). */
const RANGED = new Set(['cmp', 'add', 'sub', 'mix', 'addpic', 'missing', 'seq', 'nbr', 'money', 'problems', 'three']);

/**
 * The short title of a sheet in „Pachetul meu”: what it is, and what tells two sheets of the
 * same kind apart („Litere: A, B — tipar”, „Matematică: Adunări — 0–20”, „Joc: Labirint”).
 * Built from defaultSheetName, so the child's name never gets in.
 */
export function packItemTitle(config: WorksheetConfig): string {
  let title = defaultSheetName(config).replace(/^Jocuri: /, 'Joc: ');
  if (config.category === 'letters' && !config.lesson) {
    title += config.script === 'cursive' || config.fontStyle === 'cursive' ? ' — de mână' : ' — tipar';
  } else if (config.category === 'math' && !config.evaluation && config.selectedItems.some((i) => RANGED.has(i))) {
    // the generator's default range is 10 (math.ts)
    title += ` — 0–${(config.mathRange ?? 10).toLocaleString('ro-RO')}`;
  }
  return title.slice(0, 120);
}
