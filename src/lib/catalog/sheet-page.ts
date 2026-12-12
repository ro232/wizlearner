/**
 * The own page of a sheet of the catalogue (/fisa/<slug>, app/fisa): every sheet that has no page of its own in one of its
 * classes (a „Fișe de lucru” page, a free sheet of /fise) gets one, so each sheet of the library can be found by a search
 * engine and has an address to share. The address is the title, readable: „Fișa textului: poezia (clasa a II-a)” →
 * „fisa-textului-poezia-clasa-a-ii-a”. Pure: the browser can call it too.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { fold, type CatalogEntry } from './search';

export const SHEET_ROOT = '/fisa';

/** A letter with diacritics alone („litera ă”, „sunetul „ș””) keeps its name in the address, as on /fise (litera-a-breve). */
const LETTER: Record<string, string> = { ă: 'a-breve', â: 'a-circumflex', î: 'i-circumflex', ș: 's-virgula', ț: 't-virgula', ş: 's-virgula', ţ: 't-virgula' };

/** „Careul de litere: litera Ș” → „careul-de-litere-litera-s-virgula”; „Numărul lipsă” → „numarul-lipsa”. */
export function titleSlug(title: string): string {
  const named = title.toLocaleLowerCase('ro').replace(/(^|[^\p{L}])([ăâîșțşţ])(?=$|[^\p{L}])/gu, (_, before: string, ch: string) => `${before} ${LETTER[ch]} `);
  return fold(named).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Whether a sheet needs a page of its own: a class of it has no page (a free sheet of /fise has one already). */
export function needsSheetPage(e: Pick<CatalogEntry, 'seo' | 'levels' | 'detail'>): boolean {
  return !e.seo && e.levels.some((l) => !e.detail?.[l]);
}

/** The address of each sheet that needs a page, unique (a second „numarul-lipsa” is „numarul-lipsa-2”), in the catalogue's order. */
export function sheetSlugs(entries: readonly CatalogEntry[]): Map<string, string> {
  const out = new Map<string, string>();
  const taken = new Set<string>();
  for (const e of entries) {
    if (!needsSheetPage(e)) continue;
    const base = titleSlug(e.title) || 'fisa';
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    out.set(e.id, slug);
  }
  return out;
}

export function sheetPath(slug: string): string {
  return `${SHEET_ROOT}/${slug}`;
}

/** The page of a sheet in a class: its „Fișe de lucru” or /fise page where it has one, else its own page. */
export function pageOf(e: Pick<CatalogEntry, 'detail' | 'page'>, level: SchoolLevel): string | undefined {
  return e.detail?.[level] ?? (e.page ? sheetPath(e.page) : undefined);
}
