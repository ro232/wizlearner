/**
 * „Toate capitolele” (/capitole): every sheet of the library (/cauta, ./library.ts) in its chapter, the chapters grouped by
 * subject, then by class. A chapter is a topic as a teacher looks for it („Adunarea și scăderea”, „Anotimpurile și vremea”,
 * „Sunetul de început”), a little wider than one kind of sheet of the generator and narrower than its groups (the group
 * „Matematică și explorarea mediului” of the picker holds more than a hundred sheets). Every kind of sheet is placed by hand
 * in CHAPTER_OF (a test checks that none is left out); a sheet is counted in every class it is listed in, as on /cauta.
 * Server side only: computed at build time.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { isLiveLevel } from '@/lib/features';
import { libraryEntries } from './library';
import { CHAPTERS, chapterOf, chapterSlug } from './chapter-list';
import { CLASSES, SUBJECTS, entryHref, type CatalogEntry, type SubjectId } from './search';

export { CHAPTERS, chapterKey, chapterOf } from './chapter-list';

export const CHAPTERS_PATH = '/capitole';

export interface ChapterSheet {
  id: string;
  title: string;
  /** The sheet opened in the generator, in this class. */
  href: string;
}
export interface Chapter {
  title: string;
  /** Unique on the page: „matematica-I-adunarea-si-scaderea”. */
  id: string;
  sheets: ChapterSheet[];
}
export interface ChapterClass {
  level: SchoolLevel;
  label: string;
  id: string;
  chapters: Chapter[];
  count: number;
}
export interface ChapterSubject {
  id: SubjectId;
  label: string;
  classes: ChapterClass[];
  count: number;
}

/** The subjects, each with its classes on offer, each with its chapters and their sheets (in the library's order). */
export function chapterTree(entries: CatalogEntry[] = libraryEntries()): ChapterSubject[] {
  const out: ChapterSubject[] = [];
  for (const s of SUBJECTS) {
    const classes: ChapterClass[] = [];
    for (const c of CLASSES.filter((x) => isLiveLevel(x.id))) {
      const here = entries.filter((e) => e.subject === s.id && e.levels.includes(c.id));
      const chapters: Chapter[] = [];
      const titles = [...CHAPTERS[s.id], ...Array.from(new Set(here.map((e) => chapterOf(e) ?? e.family))).filter((t) => !CHAPTERS[s.id].includes(t))];
      for (const title of titles) {
        const sheets = here.filter((e) => (chapterOf(e) ?? e.family) === title).map((e) => ({ id: e.id, title: e.title, href: entryHref(e, c.id) }));
        if (sheets.length) chapters.push({ title, id: `${s.id}-${c.id}-${chapterSlug(title)}`, sheets });
      }
      if (chapters.length) classes.push({ level: c.id, label: c.label, id: `${s.id}-${c.id}`, chapters, count: chapters.reduce((n, ch) => n + ch.sheets.length, 0) });
    }
    if (classes.length) out.push({ id: s.id, label: s.label, classes, count: classes.reduce((n, cl) => n + cl.count, 0) });
  }
  return out;
}
