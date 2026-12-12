/**
 * „Fișe gata făcute” as a library (/cauta, /fise-de-sezon, the „Fișe asemănătoare” of the sheet
 * pages): the catalogue (./index.ts, the classes on offer) plus the free theme sheets with their own
 * page (seo/catalog.ts), each with the page that tells about it, where the site has one. Server side
 * only: computed at build time, the pages send the result to the browser.
 */
import type { WorksheetConfig } from '@/types';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { SEO_SHEETS, letterSlug, seoSheetBySlug, type SeoKind, type SeoSheet } from '@/lib/seo/catalog';
import { LIVE_LANDING_PAGES, type LandingPage } from '@/lib/seo/landing';
import { liveCatalog } from './count';
import { entryConfig } from './entry-config';
import { parseItemParam } from './item-link';
import { sheetSlugs } from './sheet-page';
import type { Season } from './seasons';
import { fold, onShelf, thumbName, words, SHELVES, type CatalogEntry } from './search';

/** The classes a free sheet with its own page is for (its page says so). */
const SEO_LEVELS: Record<SeoKind, SchoolLevel[]> = { litere: ['presc', 'CP'], mana: ['I'], cifre: ['presc', 'CP'], teme: ['presc', 'CP'], jocuri: ['presc', 'CP'] };
const SEO_FAMILY: Record<SeoKind, string> = { litere: 'Litere de trasat', mana: 'Litere de trasat', cifre: 'Cifre de trasat', teme: 'Fișe pe teme', jocuri: 'Jocuri pe hârtie' };

/** A free sheet with its own page, as a card of the library. */
export function seoEntry(s: SeoSheet): CatalogEntry {
  const levels = SEO_LEVELS[s.kind];
  return {
    id: `seo:${s.slug}`,
    title: s.label,
    text: s.intro[0],
    family: SEO_FAMILY[s.kind],
    subject: s.kind === 'cifre' ? 'matematica' : s.kind === 'jocuri' ? 'jocuri' : 'romana',
    kind: 'fisa',
    levels,
    codes: {},
    free: true,
    answers: false,
    seo: s.slug,
    detail: Object.fromEntries(levels.map((l) => [l, `/fise/${s.slug}`])),
    words: Array.from(new Set(words(`${s.h1} ${s.description}`))).map(fold).join(' '),
  };
}

const HANDWRITING = new Set<SchoolLevel>(['I', 'II', 'III', 'IV']);

/** The page of a sheet in a class: a „Fișe de lucru” page with its ready-made sheet, else its free page (/fise/litera-a). */
export function detailPath(e: CatalogEntry, level: SchoolLevel, pages: LandingPage[] = LIVE_LANDING_PAGES): string | undefined {
  const ids = new Set([e.preset, e.via?.[level], ...(e.presets ?? [])].filter((x): x is string => !!x));
  if (ids.size) {
    const here = pages.filter((p) => p.level === level);
    const page = here.find((p) => ids.has(p.cta.preset.id)) ?? here.find((p) => p.variants.some((v) => ids.has(v.preset.id)));
    if (page) return page.path;
  }
  const ref = parseItemParam(e.item);
  if (!ref) return undefined;
  let slug: string | undefined;
  if (ref.category === 'letters') slug = `${letterSlug(ref.item)}${HANDWRITING.has(level) ? '-de-mana' : ''}`;
  else if (ref.category === 'numbers') slug = Number(ref.item) < 10 ? `cifra-${ref.item}` : `numarul-${ref.item}`;
  else if (ref.category === 'games' && ref.item.startsWith('dots:')) slug = `uneste-punctele-${ref.item.slice(5)}`;
  return slug && seoSheetBySlug(slug) ? `/fise/${slug}` : undefined;
}

let cached: CatalogEntry[] | null = null;
/** Every card of the library: the catalogue's sheets with their pages, then the theme sheets. */
export function libraryEntries(): CatalogEntry[] {
  if (cached) return cached;
  const sheets = liveCatalog().map((e) => {
    const detail: Partial<Record<SchoolLevel, string>> = {};
    for (const l of e.levels) {
      const path = detailPath(e, l);
      if (path) detail[l] = path;
    }
    return Object.keys(detail).length ? { ...e, detail } : e;
  });
  // a sheet without a page in one of its classes gets its own (/fisa/<page>)
  const pages = sheetSlugs(sheets);
  for (const [i, e] of sheets.entries()) if (pages.has(e.id)) sheets[i] = { ...e, page: pages.get(e.id) };
  const themes = SEO_SHEETS.filter((s) => s.kind === 'teme').map(seoEntry);
  return (cached = [...sheets, ...themes]);
}

/** The cards of a season, in its own order (an id that is not in the library is skipped). */
export function seasonEntries(season: Season, entries: CatalogEntry[] = libraryEntries()): CatalogEntry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return season.items.map((id) => byId.get(id) ?? (id.startsWith('seo:') && seoSheetBySlug(id.slice(4)) ? seoEntry(seoSheetBySlug(id.slice(4))!) : undefined)).filter((e): e is CatalogEntry => !!e);
}

/**
 * „Fișe asemănătoare” of a „Fișe de lucru” page: other sheets of the class from the same group of the
 * generator as the page's own sheets, then from the same shelf; never the page's own sheets.
 */
export function relatedToLanding(page: LandingPage, count = 8): CatalogEntry[] {
  const all = libraryEntries().filter((e) => e.levels.includes(page.level) && !e.seo);
  const own = all.filter((e) => e.detail?.[page.level] === page.path);
  const ownIds = new Set(own.map((e) => e.id));
  const families = new Set(own.map((e) => e.family));
  const shelves = SHELVES.filter((s) => own.some((e) => onShelf(e, s.id))).map((s) => s.id);
  const rest = all.filter((e) => !ownIds.has(e.id));
  const sameFamily = rest.filter((e) => families.has(e.family));
  const sameShelf = rest.filter((e) => !families.has(e.family) && shelves.some((s) => onShelf(e, s)));
  // a page of its own first (the visitor can read about it), then the order of the catalogue
  const ranked = [...sameFamily, ...sameShelf].sort((a, b) => Number(!!b.detail?.[page.level]) - Number(!!a.detail?.[page.level]));
  return ranked.slice(0, count);
}

/** The settings each small picture is drawn from: every card in every class (/miniaturi/<name>). */
export function thumbConfigs(): Map<string, WorksheetConfig> {
  const out = new Map<string, WorksheetConfig>();
  for (const e of liveCatalog()) {
    for (const l of e.levels) {
      const config = entryConfig(e, l);
      if (config) out.set(thumbName(e.id, l), config);
    }
  }
  // a free sheet with its own page is the same in every class: one picture, under its first class
  for (const s of SEO_SHEETS) out.set(thumbName(`seo:${s.slug}`, SEO_LEVELS[s.kind][0]), s.config);
  return out;
}
