/**
 * How many sheets the site offers, said the same way on every page: computed from the catalogue
 * (./index.ts), only the classes on offer (features.ts LIVE_LEVELS), rounded down to the hundred
 * („peste 600 de fișe”). Server side only: the catalogue is built at build time.
 */
import { isLiveLevel } from '@/lib/features';
import type { CatalogEntry } from './search';
import { catalog } from './index';

/** The catalogue as /cauta shows it: clasa a III-a and a IV-a („în lucru”) left out of every entry. */
export function liveCatalog(entries: CatalogEntry[] = catalog()): CatalogEntry[] {
  const out: CatalogEntry[] = [];
  for (const e of entries) {
    const levels = e.levels.filter(isLiveLevel);
    if (!levels.length) continue;
    if (levels.length === e.levels.length) {
      out.push(e);
      continue;
    }
    const codes = Object.fromEntries(Object.entries(e.codes).filter(([l]) => levels.includes(l as never)));
    const via = e.via ? Object.fromEntries(Object.entries(e.via).filter(([l]) => levels.includes(l as never))) : undefined;
    out.push({ ...e, levels, codes, ...(via ? { via } : {}) });
  }
  return out;
}

/** The exact number of sheets on offer. */
export function sheetCount(): number {
  return liveCatalog().length;
}

/** The number rounded down to the hundred: 655 → 600. */
export function roundedSheetCount(n = sheetCount()): number {
  return Math.max(100, Math.floor(n / 100) * 100);
}

/** „peste 600 de fișe”. */
export function sheetCountText(n = sheetCount()): string {
  return `peste ${roundedSheetCount(n)} de fișe`;
}
