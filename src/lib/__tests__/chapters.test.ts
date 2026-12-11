import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { liveCatalog } from '@/lib/catalog/count';
import { libraryEntries } from '@/lib/catalog/library';
import { CHAPTERS, CHAPTERS_PATH, chapterKey, chapterOf, chapterTree } from '@/lib/catalog/chapters';
import { entryHref, SUBJECTS } from '@/lib/catalog/search';
import { isLiveLevel } from '@/lib/features';
import { FOOTER_LINKS } from '@/components/layout/footer';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import sitemap from '@/app/sitemap';

/**
 * „Toate capitolele” (/capitole, lib/catalog/chapters.ts): every sheet of the library in a chapter of its subject, in every
 * class it is listed in, and the numbers on the page are the numbers of sheets.
 */

describe('Toate capitolele', () => {
  const tree = chapterTree();
  const entries = libraryEntries();

  it('every kind of sheet of the catalogue has its chapter, of its own subject', () => {
    const missing = Array.from(new Set(liveCatalog().filter((e) => !chapterOf(e)).map((e) => chapterKey(e))));
    expect(missing, 'kinds of sheets without a chapter: add them to CHAPTER_OF').toEqual([]);
    for (const e of entries) {
      const ch = chapterOf(e);
      expect(ch, e.id).toBeDefined();
      expect(CHAPTERS[e.subject], `${e.id} → ${ch}`).toContain(ch);
    }
  }, 120_000);

  it('lists every live sheet in every class it is for, once, in its chapter: nothing missing, the counts match', () => {
    const listed = new Map<string, string>();
    for (const s of tree)
      for (const c of s.classes)
        for (const ch of c.chapters)
          for (const sh of ch.sheets) {
            const key = `${sh.id} ${c.level}`;
            expect(listed.has(key), `${key} twice`).toBe(false);
            listed.set(key, `${s.id} ${ch.title}`);
          }
    // the catalogue (and the free theme sheets of /cauta), class by class
    for (const e of liveCatalog()) for (const l of e.levels) expect(listed.get(`${e.id} ${l}`), `${e.id} ${l}`).toBe(`${e.subject} ${chapterOf(e)}`);
    const pairs = entries.flatMap((e) => e.levels.filter(isLiveLevel).map((l) => `${e.id} ${l}`));
    expect(new Set(listed.keys())).toEqual(new Set(pairs));
    // each chapter's number is the number of its sheets; each class and subject adds them up
    for (const s of tree) {
      for (const c of s.classes) {
        for (const ch of c.chapters) expect(ch.sheets.length, ch.id).toBe(entries.filter((e) => e.subject === s.id && e.levels.includes(c.level) && chapterOf(e) === ch.title).length);
        expect(c.count).toBe(c.chapters.reduce((n, ch) => n + ch.sheets.length, 0));
      }
      expect(s.count).toBe(s.classes.reduce((n, c) => n + c.count, 0));
    }
    expect(tree.reduce((n, s) => n + s.count, 0)).toBe(pairs.length);
  }, 120_000);

  it('in the order of the subjects and of the classes, the chapters of the list, every chapter used, each sheet opening in the generator', () => {
    expect(tree.map((s) => s.id)).toEqual(SUBJECTS.map((s) => s.id).filter((id) => tree.some((t) => t.id === id)));
    for (const s of tree) {
      expect(s.classes.map((c) => c.level).every(isLiveLevel)).toBe(true);
      for (const c of s.classes) {
        const order = c.chapters.map((ch) => CHAPTERS[s.id].indexOf(ch.title));
        expect(order.every((i) => i >= 0)).toBe(true);
        expect([...order].sort((a, b) => a - b)).toEqual(order);
      }
    }
    for (const [subject, titles] of Object.entries(CHAPTERS)) for (const t of titles) expect(tree.some((s) => s.id === subject && s.classes.some((c) => c.chapters.some((ch) => ch.title === t))), `${subject}: ${t}`).toBe(true);
    const byId = new Map(entries.map((e) => [e.id, e]));
    for (const s of tree) for (const c of s.classes) for (const ch of c.chapters) for (const sh of ch.sheets) expect(sh.href).toBe(entryHref(byId.get(sh.id)!, c.level));
    // the ids on the page are unique (anchors)
    const ids = tree.flatMap((s) => [s.id, ...s.classes.flatMap((c) => [c.id, ...c.chapters.map((ch) => ch.id)])]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('the planets are in clasa a II-a only; the litre in clasa I, with the measurements', () => {
    const where = (id: string) => tree.flatMap((s) => s.classes.flatMap((c) => c.chapters.filter((ch) => ch.sheets.some((sh) => sh.id === id)).map((ch) => `${c.level} ${ch.title}`)));
    expect(where('games:space:4')).toEqual(['II Ziua, noaptea și spațiul']);
    expect(where('games:litru:1')).toEqual(['I Măsurări: lungime, masă, capacitate']);
  });

  it('a page of its own: named once, in the footer, in the sitemap, linked from „Fișe pe clase și teme” and from /cauta', () => {
    expect(PAGE_NAMES[CHAPTERS_PATH]).toBe('Toate capitolele');
    expect(FOOTER_LINKS).toContain(CHAPTERS_PATH);
    expect(sitemap().some((e) => e.url.endsWith(CHAPTERS_PATH))).toBe(true);
    expect(readFileSync('src/app/fise-de-lucru/page.tsx', 'utf8')).toContain('href="/capitole"');
    expect(readFileSync('src/app/cauta/page.tsx', 'utf8')).toContain("'/capitole'");
    const page = readFileSync('src/app/capitole/page.tsx', 'utf8');
    expect(page).toContain('chapterTree()');
    expect(page).not.toMatch(/'use client'/);
  });
});
