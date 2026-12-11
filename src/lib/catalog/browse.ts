/**
 * „Fișe” (/cauta) as the one library of the site: what the filters show. The chips („Clasă”, „Materie”, „Capitol”, „Arată”)
 * and the search box narrow the catalogue (./search.ts); the result is grouped by chapter (./chapter-list.ts). With nothing
 * chosen, or only a class, the page lists the chapters with their number of sheets; a subject, a chapter, a season or a word
 * shows the cards, chapter by chapter. Pure and light: it runs in the browser on every tap.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { CHAPTERS, chapterSlug, chapterTitle } from './chapter-list';
import { SUBJECTS, filtersToQuery, type CatalogEntry, type Filters, type SubjectId } from './search';

export const LIBRARY_PATH = '/cauta';

/** The chips of „Materie”: the subjects of the catalogue, by the short names teachers use. */
export const SUBJECT_CHIPS: { id: SubjectId; label: string }[] = [
  { id: 'romana', label: 'Română' },
  { id: 'matematica', label: 'Matematică' },
  { id: 'mediu', label: 'Explorarea mediului' },
  { id: 'arte', label: 'Arte' },
  { id: 'dezvoltare', label: 'Dezvoltare personală' },
  { id: 'engleza', label: 'Engleză' },
  // „Jocuri” alone is the menu's entry for the games on the screen (/joaca)
  { id: 'jocuri', label: 'Jocuri pe hârtie' },
];

/** The subjects as headings (the list of chapters, the line above a chapter): their full names. */
export const SUBJECT_NAMES = Object.fromEntries(SUBJECTS.map((s) => [s.id, s.id === 'jocuri' ? 'Jocuri pe hârtie' : s.label])) as Record<SubjectId, string>;

/** The address of the library with some filters on: /cauta?clasa=I&materie=matematica. */
export function libraryHref(filters: Partial<Filters> = {}): string {
  const query = filtersToQuery({ q: '', ...filters });
  return query ? `${LIBRARY_PATH}?${query}` : LIBRARY_PATH;
}

/** Whether anything is chosen or typed („Șterge filtrele” shows then). */
export function hasFilters(f: Filters): boolean {
  return !!(f.q.trim() || f.level || f.subject || f.kind || f.free || f.answers || f.shelf || f.season || f.chapter);
}

/**
 * The filters after a change. A chapter belongs to its subject: another subject drops a chapter it does not have
 * („Evaluări” is in two subjects and stays), and no subject at all drops it too.
 */
export function withFilters(f: Filters, patch: Partial<Filters>): Filters {
  const next: Filters = { ...f, ...patch };
  if ('subject' in patch && next.chapter && !(next.subject && CHAPTERS[next.subject].some((t) => chapterSlug(t) === next.chapter))) delete next.chapter;
  for (const key of Object.keys(next) as (keyof Filters)[]) if (key !== 'q' && !next[key]) delete next[key];
  return next;
}

/**
 * Cards or the list of chapters? Cards once the choice is narrow enough to look at: a subject, a chapter, a season, a
 * word typed (or a link with „tip” or „raft”), or few sheets left. Else (nothing chosen, only a class, only „Doar gratuite”)
 * the chapters with their counts: hundreds of cards help nobody.
 */
export const FEW_SHEETS = 24;
export function showsCards(f: Filters, found: number): boolean {
  if (f.q.trim() || f.subject || f.chapter || f.season || f.kind || f.shelf) return true;
  return hasFilters(f) && found <= FEW_SHEETS;
}

export interface ChapterGroup {
  subject: SubjectId;
  title: string;
  slug: string;
  /** Unique on the page: „matematica:adunarea-si-scaderea”. */
  key: string;
  entries: CatalogEntry[];
}

/**
 * The sheets by chapter. `programme`: the subjects in their order, each with its chapters in the order of the programme
 * (a chapter that is in no list comes after them); `found`: the chapter of the best result first (a search).
 * Inside a chapter the sheets keep the order they came in.
 */
export function groupByChapter(entries: CatalogEntry[], order: 'programme' | 'found' = 'programme'): ChapterGroup[] {
  const groups = new Map<string, ChapterGroup>();
  for (const e of entries) {
    const title = chapterTitle(e);
    const slug = chapterSlug(title);
    const key = `${e.subject}:${slug}`;
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { subject: e.subject, title, slug, key, entries: [] }));
    group.entries.push(e);
  }
  const list = Array.from(groups.values());
  if (order === 'found') return list;
  const subjectAt = (id: SubjectId) => SUBJECTS.findIndex((s) => s.id === id);
  const chapterAt = (g: ChapterGroup) => {
    const at = CHAPTERS[g.subject].indexOf(g.title);
    return at < 0 ? Number.MAX_SAFE_INTEGER : at;
  };
  // equal places (two chapters outside the lists) keep the order they were found in: the sort is stable
  return list.sort((a, b) => subjectAt(a.subject) - subjectAt(b.subject) || chapterAt(a) - chapterAt(b));
}

export interface SubjectChapters {
  id: SubjectId;
  label: string;
  count: number;
  chapters: { title: string; slug: string; count: number }[];
}

/** The list of chapters: every subject that has sheets, with its chapters and how many sheets each has. */
export function chaptersBySubject(entries: CatalogEntry[]): SubjectChapters[] {
  const groups = groupByChapter(entries);
  return SUBJECTS.map((s) => {
    const chapters = groups.filter((g) => g.subject === s.id).map((g) => ({ title: g.title, slug: g.slug, count: g.entries.length }));
    return { id: s.id, label: SUBJECT_NAMES[s.id], count: chapters.reduce((n, c) => n + c.count, 0), chapters };
  }).filter((s) => s.count > 0);
}

/**
 * The order of the cards inside a chapter: the ready-made sheets, then the ones with a page of their own, then the
 * catalogue's order; and one sheet of each group of the generator in turn, so the first cards are not four letters in a row.
 */
export function chapterOrder(list: CatalogEntry[], level?: SchoolLevel): CatalogEntry[] {
  const score = (e: CatalogEntry) => (e.id.startsWith('fisa:') ? 0 : e.seo || (level && e.detail?.[level]) ? 1 : 2);
  const sorted = list.map((e, i) => ({ e, i })).sort((a, b) => score(a.e) - score(b.e) || a.i - b.i).map((x) => x.e);
  const turns = new Map<string, CatalogEntry[]>();
  for (const e of sorted) {
    // a ready-made sheet is its own group: they all go first
    const key = e.id.startsWith('fisa:') ? e.id : e.family;
    turns.set(key, [...(turns.get(key) ?? []), e]);
  }
  const lists = Array.from(turns.values());
  const out: CatalogEntry[] = [];
  for (let i = 0; out.length < sorted.length; i++) for (const g of lists) if (g[i]) out.push(g[i]);
  return out;
}
