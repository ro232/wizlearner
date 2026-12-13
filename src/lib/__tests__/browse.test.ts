import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { libraryEntries } from '@/lib/catalog/library';
import { CHAPTERS, CHAPTER_SLUGS, chapterSlug, chapterTitle } from '@/lib/catalog/chapter-list';
import { chapterTree } from '@/lib/catalog/chapters';
import { FEW_SHEETS, LIBRARY_PATH, SUBJECT_CHIPS, SUBJECT_NAMES, chapterOrder, chaptersBySubject, groupByChapter, hasFilters, libraryHref, showsCards, withFilters } from '@/lib/catalog/browse';
import { CLASSES, SUBJECTS, filtersFromQuery, filtersToQuery, matchesFilters, prepare, search, type CatalogEntry, type Filters } from '@/lib/catalog/search';
import { SEASONS, SEASON_ITEMS } from '@/lib/catalog/seasons';
import { isLiveLevel } from '@/lib/features';
import { PAGE_NAMES } from '@/components/layout/nav-items';

/**
 * „Fișe” (/cauta) as the one library: the filters („Clasă”, „Materie”, „Capitol”, „Arată”), what they leave, how the
 * result is grouped by chapter, and the address that carries the choice (lib/catalog/browse.ts, search.ts).
 */
const entries = libraryEntries();
const prepared = prepare(entries);
const find = (f: Partial<Filters> = {}): CatalogEntry[] => search(prepared, { q: '', ...f });
const LIVE = CLASSES.filter((c) => isLiveLevel(c.id)).map((c) => c.id);

describe('the filters of the library', () => {
  it('the page is named „Fișe”, at the address it always had', () => {
    expect(PAGE_NAMES['/cauta']).toBe('Fișe');
    expect(LIBRARY_PATH).toBe('/cauta');
    const page = readFileSync('src/app/cauta/page.tsx', 'utf8');
    expect(page).toContain("{PAGE_NAMES['/cauta']}</h1>");
    // the row of chips to the other catalogue pages is gone
    expect(page).not.toContain('data-catalog-pages');
  });

  it('„Clasă”: the classes on offer; „Materie”: every subject of the catalogue, each with sheets', () => {
    expect(LIVE).toEqual(['presc', 'CP', 'I', 'II']);
    expect(SUBJECT_CHIPS.map((s) => s.id)).toEqual(SUBJECTS.map((s) => s.id));
    expect(SUBJECT_CHIPS.map((s) => s.label)).toEqual(['Română', 'Matematică', 'Explorarea mediului', 'Arte', 'Dezvoltare personală', 'Engleză', 'Jocuri pe hârtie']);
    for (const s of SUBJECT_CHIPS) expect(find({ subject: s.id }).length, s.id).toBeGreaterThan(0);
    for (const level of LIVE) expect(find({ level }).length, level).toBeGreaterThan(50);
    // „Jocuri” alone is the menu's entry for the games on the screen
    expect(SUBJECT_NAMES.jocuri).toBe('Jocuri pe hârtie');
    expect(PAGE_NAMES['/joaca']).toBe('Jocuri');
  });

  it('a class, a subject, „Doar gratuite”, „Cu răspunsuri”, a season and a chapter each keep exactly their sheets', () => {
    expect(find({ level: 'I' })).toEqual(entries.filter((e) => e.levels.includes('I')));
    expect(find({ subject: 'matematica' })).toEqual(entries.filter((e) => e.subject === 'matematica'));
    expect(find({ free: true })).toEqual(entries.filter((e) => e.free));
    expect(find({ answers: true })).toEqual(entries.filter((e) => e.answers));
    for (const s of SEASONS) {
      const found = find({ season: s.id });
      expect(found.length, s.id).toBeGreaterThan(0);
      for (const e of found) expect(SEASON_ITEMS[s.id].has(e.id), `${s.id} ${e.id}`).toBe(true);
    }
    const chapter = find({ chapter: 'adunarea-si-scaderea' });
    expect(chapter.length).toBeGreaterThan(20);
    for (const e of chapter) expect(chapterTitle(e), e.id).toBe('Adunarea și scăderea');
    expect(chapter).toEqual(entries.filter((e) => chapterTitle(e) === 'Adunarea și scăderea'));
  });

  it('the filters combine: each one only narrows, and together they are the sheets that pass them all', () => {
    const both = find({ level: 'I', subject: 'matematica' });
    expect(both.length).toBeGreaterThan(30);
    expect(both).toEqual(entries.filter((e) => e.levels.includes('I') && e.subject === 'matematica'));
    const all: Partial<Filters> = { level: 'I', subject: 'matematica', free: true, answers: true, chapter: 'adunarea-si-scaderea' };
    const narrow = find(all);
    expect(narrow.length).toBeGreaterThan(0);
    for (const e of narrow) expect(e.levels.includes('I') && e.subject === 'matematica' && e.free && e.answers && chapterTitle(e) === 'Adunarea și scăderea', e.id).toBe(true);
    let last = entries.length;
    const step: Partial<Filters> = {};
    for (const [key, value] of Object.entries(all)) {
      Object.assign(step, { [key]: value });
      const n = find(step).length;
      expect(n, key).toBeLessThanOrEqual(last);
      last = n;
    }
    // a word narrows the filtered sheets too
    const typed = search(prepared, { q: 'scaderi', level: 'I', subject: 'matematica' });
    expect(typed.length).toBeGreaterThan(0);
    for (const e of typed) expect(both, e.id).toContain(e);
    // a season of a class that has none of its sheets: nothing, without an error
    expect(find({ season: 'craciun', subject: 'engleza' })).toEqual([]);
    for (const e of find({ season: 'craciun', level: 'presc' })) expect(matchesFilters(e, { season: 'craciun', level: 'presc' })).toBe(true);
  });

  it('changing the subject drops a chapter it does not have; „Evaluări”, which is in two subjects, stays', () => {
    const f: Filters = { q: '', level: 'I', subject: 'matematica', chapter: 'adunarea-si-scaderea' };
    expect(withFilters(f, { subject: 'romana' })).toEqual({ q: '', level: 'I', subject: 'romana' });
    expect(withFilters(f, { subject: undefined })).toEqual({ q: '', level: 'I' });
    expect(withFilters(f, { level: 'II' })).toEqual({ ...f, level: 'II' });
    expect(withFilters(f, { level: undefined })).toEqual({ q: '', subject: 'matematica', chapter: 'adunarea-si-scaderea' });
    expect(withFilters({ q: '', subject: 'matematica', chapter: 'evaluari' }, { subject: 'romana' })).toEqual({ q: '', subject: 'romana', chapter: 'evaluari' });
    // a chapter of the list comes with its subject
    expect(withFilters({ q: '', level: 'I' }, { subject: 'mediu', chapter: 'animalele' })).toEqual({ q: '', level: 'I', subject: 'mediu', chapter: 'animalele' });
    // nothing switched off is left behind as a key
    expect(Object.keys(withFilters({ q: 'x', free: true }, { free: undefined }))).toEqual(['q']);
  });
});

describe('the address of a choice', () => {
  it('every filter is in the address and read back from it', () => {
    const f: Filters = { q: 'scăderi', level: 'I', subject: 'matematica', free: true, answers: true, season: 'craciun', chapter: 'adunarea-si-scaderea' };
    const query = filtersToQuery(f);
    expect(query).toBe('q=sc%C4%83deri&clasa=I&materie=matematica&gratuite=1&raspunsuri=1&sezon=craciun&capitol=adunarea-si-scaderea');
    expect(filtersFromQuery(new URLSearchParams(query))).toEqual(f);
    expect(libraryHref(f)).toBe(`/cauta?${query}`);
    // one filter at a time, there and back
    for (const one of [{ level: 'CP' }, { subject: 'jocuri' }, { free: true }, { answers: true }, { season: 'toamna' }, { chapter: 'silabe' }] as Partial<Filters>[]) {
      expect(filtersFromQuery(new URLSearchParams(libraryHref(one).split('?')[1])), JSON.stringify(one)).toEqual({ q: '', ...one });
    }
  });

  it('the links of the other pages: the library alone, the free sheets, a class, a season', () => {
    expect(libraryHref()).toBe('/cauta');
    expect(libraryHref({})).toBe('/cauta');
    expect(libraryHref({ free: true })).toBe('/cauta?gratuite=1');
    expect(libraryHref({ level: 'I' })).toBe('/cauta?clasa=I');
    expect(libraryHref({ season: 'craciun' })).toBe('/cauta?sezon=craciun');
    expect(libraryHref({ level: 'I', subject: 'matematica' })).toBe('/cauta?clasa=I&materie=matematica');
    // „gratuit=1” is read too
    expect(filtersFromQuery(new URLSearchParams('gratuit=1'))).toEqual({ q: '', free: true });
  });

  it('unknown values are ignored; every chapter has a slug an address may carry', () => {
    expect(filtersFromQuery(new URLSearchParams('clasa=9&materie=fizica&capitol=nimic&sezon=vara&gratuite=da'))).toEqual({ q: '' });
    const titles = Object.values(CHAPTERS).flat();
    for (const t of titles) {
      expect(chapterSlug(t), t).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(CHAPTER_SLUGS.has(chapterSlug(t)), t).toBe(true);
      expect(filtersFromQuery(new URLSearchParams(`capitol=${chapterSlug(t)}`)).chapter, t).toBe(chapterSlug(t));
    }
    // inside a subject no two chapters share a slug
    for (const [subject, list] of Object.entries(CHAPTERS)) expect(new Set(list.map(chapterSlug)).size, subject).toBe(list.length);
    expect(chapterSlug('Măsurări: lungime, masă, capacitate')).toBe('masurari-lungime-masa-capacitate');
    expect(chapterSlug('Înmulțirea și împărțirea')).toBe('inmultirea-si-impartirea');
  });

  it('„Șterge filtrele” shows when anything is chosen or typed', () => {
    expect(hasFilters({ q: '' })).toBe(false);
    expect(hasFilters({ q: '   ' })).toBe(false);
    for (const f of [{ q: 'a' }, { q: '', level: 'I' }, { q: '', subject: 'arte' }, { q: '', free: true }, { q: '', answers: true }, { q: '', season: 'paste' }, { q: '', chapter: 'silabe' }, { q: '', kind: 'evaluare' }, { q: '', shelf: 'grafisme' }] as Filters[]) {
      expect(hasFilters(f), JSON.stringify(f)).toBe(true);
    }
  });
});

describe('grouping by chapter', () => {
  it('every sheet is in exactly one chapter, of its own subject', () => {
    const groups = groupByChapter(entries);
    expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(entries.length);
    expect(new Set(groups.map((g) => g.key)).size).toBe(groups.length);
    for (const g of groups) {
      expect(CHAPTERS[g.subject], g.key).toContain(g.title);
      expect(g.key).toBe(`${g.subject}:${chapterSlug(g.title)}`);
      for (const e of g.entries) {
        expect(e.subject, e.id).toBe(g.subject);
        expect(chapterTitle(e), e.id).toBe(g.title);
      }
    }
  });

  it('the chapters come in the order of the programme: the subjects, then each subject’s own list', () => {
    const groups = groupByChapter(entries);
    const order = SUBJECTS.flatMap((s) => CHAPTERS[s.id].map((t) => `${s.id}:${chapterSlug(t)}`));
    expect(groups.map((g) => g.key)).toEqual(order.filter((k) => groups.some((g) => g.key === k)));
    // clasa I, matematică: the chapters of the mockup, numbers before operations before measures
    const titles = groupByChapter(find({ level: 'I', subject: 'matematica' })).map((g) => g.title);
    expect(titles.slice(0, 3)).toEqual(['Cifre de trasat', 'Numerele: numărare, comparare, șiruri', 'Adunarea și scăderea']);
    expect(titles).toContain('Măsurări: lungime, masă, capacitate');
    expect(titles.indexOf('Adunarea și scăderea')).toBeLessThan(titles.indexOf('Măsurări: lungime, masă, capacitate'));
    // inside a chapter the sheets keep the order they came in
    const sums = groupByChapter(find({ level: 'I', subject: 'matematica' })).find((g) => g.title === 'Adunarea și scăderea')!;
    expect(sums.entries).toEqual(find({ level: 'I', subject: 'matematica' }).filter((e) => chapterTitle(e) === 'Adunarea și scăderea'));
  });

  it('a search puts the chapter of the best result first', () => {
    const found = search(prepared, { q: 'litrul' });
    expect(found.length).toBeGreaterThan(0);
    const groups = groupByChapter(found, 'found');
    expect(groups[0].entries[0]).toBe(found[0]);
    expect(groups[0].title).toBe('Măsurări: lungime, masă, capacitate');
    expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(found.length);
    // the same sheets as in the order of the programme, only the chapters are arranged differently
    expect(new Set(groups.map((g) => g.key))).toEqual(new Set(groupByChapter(found).map((g) => g.key)));
  });

  it('the list of chapters counts the sheets as „Toate capitolele” does, class by class', () => {
    const all = chaptersBySubject(entries);
    expect(all.map((s) => s.id)).toEqual(SUBJECTS.map((s) => s.id));
    expect(all.reduce((n, s) => n + s.count, 0)).toBe(entries.length);
    for (const s of all) expect(s.count, s.id).toBe(s.chapters.reduce((n, c) => n + c.count, 0));
    const tree = chapterTree(entries);
    for (const level of LIVE) {
      const mine = chaptersBySubject(find({ level }));
      for (const s of mine) {
        const theirs = tree.find((t) => t.id === s.id)!.classes.find((c) => c.level === level)!;
        expect(s.chapters.map((c) => [c.title, c.count]), `${s.id} ${level}`).toEqual(theirs.chapters.map((c) => [c.title, c.sheets.length]));
      }
    }
    // a subject without sheets in a class is left out (no English sheets in the kindergarten; arts since lot 7)
    expect(chaptersBySubject(find({ level: 'presc' })).map((s) => s.id)).not.toContain('engleza');
    expect(chaptersBySubject(find({ level: 'presc' })).map((s) => s.id)).toContain('arte');
    expect(chaptersBySubject([])).toEqual([]);
  });

  it('the first cards of a chapter: the ready-made sheets, then one of each kind in turn', () => {
    const letters = find({ level: 'CP', chapter: 'litere-de-tipar-si-de-mana' });
    const ordered = chapterOrder(letters, 'CP');
    expect([...ordered].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...letters].sort((a, b) => a.id.localeCompare(b.id)));
    const ready = letters.filter((e) => e.id.startsWith('fisa:'));
    expect(ready.length).toBeGreaterThan(0);
    expect(ordered.slice(0, ready.length)).toEqual(ready);
  });
});

describe('cards or the list of chapters', () => {
  it('nothing chosen, only a class or only „Doar gratuite”: the chapters, not hundreds of cards', () => {
    expect(showsCards({ q: '' }, entries.length)).toBe(false);
    expect(showsCards({ q: '', level: 'I' }, find({ level: 'I' }).length)).toBe(false);
    expect(showsCards({ q: '', free: true }, find({ free: true }).length)).toBe(false);
    expect(showsCards({ q: '', level: 'II', answers: true }, find({ level: 'II', answers: true }).length)).toBe(false);
  });

  it('a subject, a chapter, a season or a word shows the cards; so does a choice that leaves few sheets', () => {
    for (const f of [{ q: '', subject: 'matematica' }, { q: '', level: 'I', subject: 'matematica' }, { q: '', chapter: 'silabe' }, { q: '', season: 'craciun' }, { q: 'adunări' }, { q: '', kind: 'evaluare' }, { q: '', shelf: 'grafisme' }] as Filters[]) {
      expect(showsCards(f, 500), JSON.stringify(f)).toBe(true);
    }
    expect(showsCards({ q: '', level: 'I' }, FEW_SHEETS)).toBe(true);
    expect(showsCards({ q: '', level: 'I' }, FEW_SHEETS + 1)).toBe(false);
    // the default view never shows cards, however few sheets there were
    expect(showsCards({ q: '' }, 3)).toBe(false);
  });

  it('the default view is short: the chapters of the whole catalogue are a few dozen links, not hundreds', () => {
    const chapters = chaptersBySubject(entries).reduce((n, s) => n + s.chapters.length, 0);
    expect(chapters).toBeGreaterThan(30);
    expect(chapters).toBeLessThanOrEqual(70);
    expect(entries.length).toBeGreaterThan(700);
  });
});
