/**
 * The pages a search engine finds for every sheet of the library and every chapter of a class:
 * - /fisa/<slug> (app/fisa): one sheet that has no „Fișe de lucru” or /fise page in one of its classes (catalog/sheet-page.ts);
 * - /capitole/<clasa>/<capitol> (app/capitole/[clasa]/[capitol]): the sheets of one chapter in one class („Adunarea și
 *   scăderea”, clasa I), each linking to its page.
 * Titles and descriptions are written from the catalogue (title, description line, classes, chapter), each one unique (a
 * test checks it, with every other page of the sitemap). Server side only: computed at build time.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { findCompetence } from '@/lib/curriculum';
import { CLASS_PAGES, type ClassPage } from '@/lib/curriculum/presets';
import { isLiveLevel } from '@/lib/features';
import { libraryEntries } from '@/lib/catalog/library';
import { entryConfig } from '@/lib/catalog/entry-config';
import { CHAPTERS, chapterSlug, chapterTitle } from '@/lib/catalog/chapter-list';
import { CHAPTERS_PATH } from '@/lib/catalog/chapters';
import { SUBJECT_NAMES } from '@/lib/catalog/browse';
import { SHEET_ROOT, sheetPath } from '@/lib/catalog/sheet-page';
import { SUBJECTS, cardHref, type CatalogEntry, type SubjectId } from '@/lib/catalog/search';
import { fise } from '@/components/worksheet/plural';
import { DESCRIPTION_MAX, SITE_NAME, TITLE_MAX } from './metadata';

export { SHEET_ROOT };

/** „clasa I”, „grădiniță”: after „pentru”. */
const NAME: Record<SchoolLevel, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a', III: 'clasa a III-a', IV: 'clasa a IV-a' };

/** „clasa I”, „grădiniță”, as after „pentru”. */
export function levelName(level: SchoolLevel): string {
  return NAME[level];
}

/** „a”, „a și b”, „a, b și c” */
function listRo(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} și ${items[items.length - 1]}` : items.join('');
}

/** „grădiniță și clasa pregătitoare”, „clasa pregătitoare, clasa I și clasa a II-a”. */
export function classesText(levels: SchoolLevel[]): string {
  return listRo(levels.map((l) => NAME[l]));
}

/** The classes in a short form, for a title: „clasa I”, „pregătitoare și clasa I”, „grădiniță – clasa I”. */
function classesShort(levels: SchoolLevel[]): string {
  const short = (l: SchoolLevel) => (l === 'CP' ? 'pregătitoare' : NAME[l]);
  if (levels.length === 1) return NAME[levels[0]];
  if (levels.length === 2) return `${short(levels[0])} și ${short(levels[1])}`;
  return `${short(levels[0])} – ${short(levels[levels.length - 1])}`;
}

/** The full title when it fits with the site's name, else without it. */
function withBrand(title: string): string {
  const full = `${title} · ${SITE_NAME}`;
  return full.length <= TITLE_MAX ? full : title;
}

/** The first wording that fits the limit. */
function firstFit(options: string[], max: number): string {
  return options.find((o) => o.length <= max) ?? options[options.length - 1];
}

/** A sentence ends with its point. */
function sentence(text: string): string {
  const t = text.trim();
  return /[.!?…]$/.test(t) ? t : `${t}.`;
}

// ───────────────────────── the chapters of a class ─────────────────────────

export interface ChapterPage {
  subject: SubjectId;
  level: SchoolLevel;
  cls: ClassPage;
  /** The chapter: „Adunarea și scăderea”. */
  chapter: string;
  path: string;
  title: string;
  description: string;
  h1: string;
  /** Its sheets, in the library's order. */
  entries: CatalogEntry[];
}

let chapterCache: ChapterPage[] | null = null;

/** Every chapter of every class on offer, in the order of /capitole (subjects, classes, the chapters' own order). */
export function chapterPages(): ChapterPage[] {
  if (chapterCache) return chapterCache;
  const entries = libraryEntries();
  const raw: Omit<ChapterPage, 'path' | 'title' | 'description' | 'h1'>[] = [];
  for (const cls of CLASS_PAGES.filter((c) => isLiveLevel(c.level))) {
    for (const { id: subject } of SUBJECTS) {
      const here = entries.filter((e) => e.subject === subject && e.levels.includes(cls.level));
      const titles = [...CHAPTERS[subject], ...Array.from(new Set(here.map(chapterTitle))).filter((t) => !CHAPTERS[subject].includes(t))];
      for (const chapter of titles) {
        const list = here.filter((e) => chapterTitle(e) === chapter);
        if (list.length) raw.push({ subject, level: cls.level, cls, chapter, entries: list });
      }
    }
  }
  // the same chapter name in two subjects of a class („Evaluări”): the subject goes into the address and the title
  const twice = new Set<string>();
  const seen = new Set<string>();
  for (const r of raw) {
    const key = `${r.level} ${chapterSlug(r.chapter)}`;
    if (seen.has(key)) twice.add(key);
    seen.add(key);
  }
  chapterCache = raw.map((r) => {
    const shared = twice.has(`${r.level} ${chapterSlug(r.chapter)}`);
    const subjectName = SUBJECT_NAMES[r.subject];
    const slug = shared ? `${chapterSlug(r.chapter)}-${chapterSlug(subjectName)}` : chapterSlug(r.chapter);
    const name = shared ? `${r.chapter} (${subjectName.toLocaleLowerCase('ro')})` : r.chapter;
    const count = r.entries.length === 1 ? 'O fișă' : fise(r.entries.length);
    const examples = r.entries.slice(0, 3).map((e) => `„${e.title}”`);
    const lead = `${count} de lucru pentru ${NAME[r.level]}, la ${subjectName.toLocaleLowerCase('ro')}, capitolul „${name}”`;
    return {
      ...r,
      path: `${CHAPTERS_PATH}/${r.cls.slug}/${slug}`,
      h1: `${name}: fișe pentru ${NAME[r.level]}`,
      title: withBrand(`${name} – fișe pentru ${NAME[r.level]}`),
      description: firstFit(
        [
          `${lead}: ${listRo(examples)}. PDF gata de printat.`,
          `${lead}: ${listRo(examples.slice(0, 2))}. PDF gata de printat.`,
          `${lead}: ${examples[0]} și altele. PDF gata de printat.`,
          `${lead}. PDF gata de printat.`,
        ],
        DESCRIPTION_MAX + 5,
      ),
    };
  });
  return chapterCache;
}

export function chapterPage(clasa: string, capitol: string): ChapterPage | undefined {
  return chapterPages().find((c) => c.path === `${CHAPTERS_PATH}/${clasa}/${capitol}`);
}

/** The chapter page a sheet is listed on in a class. */
export function chapterOfSheet(e: CatalogEntry, level: SchoolLevel): ChapterPage | undefined {
  return chapterPages().find((c) => c.level === level && c.subject === e.subject && c.chapter === chapterTitle(e));
}

// ───────────────────────── one sheet ─────────────────────────

export interface SheetCompetence {
  level: SchoolLevel;
  /** „Competența specifică 1.4” / „Comportamentul D.3.4”. */
  name: string;
  /** Verbatim from the programme. */
  text: string;
}

export interface SheetPage {
  entry: CatalogEntry;
  slug: string;
  path: string;
  title: string;
  description: string;
  /** What the page says about the sheet, in sentences. */
  intro: string[];
  /** The class the page shows first (its picture, its chapter): the first class of the sheet. */
  level: SchoolLevel;
  chapter: string;
}

let sheetCache: SheetPage[] | null = null;

/** Whether the title already names the class („(clasa I, 2)”, „(grădiniță)”). */
const NAMES_CLASS = /(^|[\s(,])(clasa|clasele|grădiniță|pregătitoare)(?=$|[\s),])/i;

function buildSheet(e: CatalogEntry): SheetPage {
  const level = e.levels[0];
  const chapter = chapterTitle(e);
  const classes = classesText(e.levels);
  const base = NAMES_CLASS.test(e.title) ? `${e.title} – fișă de lucru` : `${e.title} – fișă pentru ${classesShort(e.levels)}`;
  const kind = e.kind === 'evaluare' ? 'Evaluare' : 'Fișă de lucru';
  const tail = `PDF gata de printat${e.answers ? ', cu răspunsuri' : ''}.`;
  const description = firstFit(
    [
      ...(e.text ? [`„${e.title}”: ${sentence(e.text)} ${kind} pentru ${classes}. ${tail}`] : []),
      `${kind} „${e.title}” pentru ${classes}, capitolul „${chapter}”. ${tail}`,
      `${kind} „${e.title}” pentru ${classes}. ${tail}`,
      `„${e.title}”: ${kind.toLocaleLowerCase('ro')} PDF pentru ${classesShort(e.levels)}.`,
    ],
    DESCRIPTION_MAX + 5,
  );
  const subject = SUBJECT_NAMES[e.subject].toLocaleLowerCase('ro');
  const intro = [
    ...(e.text ? [sentence(e.text)] : []),
    `${kind} pentru ${classes}, la ${subject}, din capitolul „${chapter}”.${e.answers ? ' La final are o pagină cu răspunsuri, ca să verifici repede.' : ''}`,
    'O descarci ca PDF A4, gata de printat, sau o deschizi în generator ca să pui numele copilului și să alegi altă variantă.',
  ];
  return { entry: e, slug: e.page!, path: sheetPath(e.page!), title: withBrand(base), description, intro, level, chapter };
}

/** Every sheet with its own page, in the catalogue's order. */
export function sheetPages(): SheetPage[] {
  if (sheetCache) return sheetCache;
  return (sheetCache = libraryEntries().filter((e) => e.page).map(buildSheet));
}

export function sheetPageBySlug(slug: string): SheetPage | undefined {
  return sheetPages().find((s) => s.slug === slug);
}

/** The codes the sheet prints in each class, with the programme's own words. */
export function sheetCompetenceList(e: CatalogEntry): SheetCompetence[] {
  const out: SheetCompetence[] = [];
  for (const level of e.levels) {
    const config = entryConfig(e, level);
    if (!config) continue;
    for (const r of sheetCompetences(config, level)) {
      const c = findCompetence(r);
      if (!c) continue;
      const name = r.programme === 'et-presc' ? `Comportamentul ${r.domain}.${r.code}` : `Competența specifică ${r.code}`;
      if (!out.some((o) => o.level === level && o.name === name)) out.push({ level, name, text: c.text });
    }
  }
  return out;
}

let positions: Map<string, number> | null = null;
/** Where each sheet is in the catalogue. */
function position(): Map<string, number> {
  return (positions ??= new Map(libraryEntries().map((e, i) => [e.id, i])));
}

/**
 * The sheets to link from a sheet's page: first the others of its chapter in its class (the neighbours in the
 * catalogue's order first), then other chapters of the same subject in that class. Never the sheet itself.
 */
export function relatedSheets(e: CatalogEntry, level: SchoolLevel, count = 8): { chapter: CatalogEntry[]; subject: CatalogEntry[] } {
  const all = libraryEntries().filter((x) => x.levels.includes(level) && x.subject === e.subject && x.id !== e.id);
  const mine = chapterTitle(e);
  const same = all.filter((x) => chapterTitle(x) === mine);
  // the neighbours: the sheets right after it in the catalogue first, then the ones before
  const at = position().get(e.id) ?? 0;
  const near = [...same].sort((a, b) => {
    const da = (position().get(a.id) ?? 0) - at;
    const db = (position().get(b.id) ?? 0) - at;
    return (da > 0 ? da : 10000 - da) - (db > 0 ? db : 10000 - db);
  });
  // other chapters: one sheet of each, in the chapters' order
  const others: CatalogEntry[] = [];
  const chapters = new Set<string>();
  for (const x of all) {
    const ch = chapterTitle(x);
    if (ch === mine || chapters.has(ch)) continue;
    chapters.add(ch);
    others.push(x);
  }
  return { chapter: near.slice(0, count), subject: others.slice(0, Math.max(4, count / 2)) };
}

/** Where a sheet's link goes in a class: its own page (or its „Fișe de lucru” page). */
export function sheetHref(e: CatalogEntry, level: SchoolLevel): string {
  return cardHref(e, level);
}
