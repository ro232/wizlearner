import type { PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { sanitizeConfig } from '@/stores/sanitize-config';

/**
 * „Pachetul meu” as pages: each sheet of the pack built exactly as the generator builds it alone
 * (same page builder, same paper, its own answer pages), one after another, in the pack's order.
 *
 * Paper: every page keeps its own size and orientation (jsPDF sizes each page on its own, see
 * createPagesPdf), so a sheet in the pack is the very sheet the generator downloads.
 *
 * A group: the whole pack once per child, child after child, with that child's name on every sheet.
 */

/** One sheet of the pack, with the name to print on it (the item itself never holds one). */
export function packSheetConfig(config: WorksheetConfig, childName: string): WorksheetConfig {
  return sanitizeConfig({ ...config, childName: childName.replace(/\s+/g, ' ').trim() });
}

export interface PackPages {
  pages: PageOps[];
  /** Pages of each child's copy (one entry when there is no group). */
  perChild: number[];
  /** Pages of each item, in the pack's order (for one copy). */
  perItem: number[];
}

/**
 * Every page of the pack. `names`: the children, one copy of the whole pack each; none (or one)
 * is a single copy, with that name (or no name) on every sheet.
 */
export function buildPackPages(configs: WorksheetConfig[], tier: Tier, names: string[] = []): PackPages {
  const children = names.length ? names : [''];
  const pages: PageOps[] = [];
  const perChild: number[] = [];
  let perItem: number[] = [];
  children.forEach((name, c) => {
    let count = 0;
    const items: number[] = [];
    for (const config of configs) {
      const sheet = buildWorksheetPages(packSheetConfig(config, name), tier);
      items.push(sheet.length);
      count += sheet.length;
      pages.push(...sheet);
    }
    if (c === 0) perItem = items;
    perChild.push(count);
  });
  return { pages, perChild, perItem };
}
