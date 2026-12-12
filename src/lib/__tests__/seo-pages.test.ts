import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { libraryEntries, thumbConfigs } from '@/lib/catalog/library';
import { cardHref, thumbName } from '@/lib/catalog/search';
import { titleSlug } from '@/lib/catalog/sheet-page';
import { chapterTree } from '@/lib/catalog/chapters';
import { chapterSlug } from '@/lib/catalog/chapter-list';
import { SEO_SHEETS } from '@/lib/seo/catalog';
import { LANDING_CLASSES, LANDING_PAGES } from '@/lib/seo/landing';
import { ROUTE_META, SITE_NAME } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/site';
import { chapterOfSheet, chapterPages, relatedSheets, sheetPages } from '@/lib/seo/sheet-pages';
import { isLiveLevel } from '@/lib/features';

/**
 * Every sheet of the library can be found by a search engine: a page of its own in every class (/fisa/…, a „Fișe de
 * lucru” page or a free sheet of /fise), in the sitemap, with a unique title and description, and so is every chapter of
 * a class (/capitole/<clasa>/<capitol>). Nothing indexable is hidden from robots.
 */

const entries = libraryEntries();
const urls = new Set(sitemap().map((e) => e.url));
const sheets = sheetPages();
const chapters = chapterPages();

describe('a page for every sheet and every chapter', () => {
  it('every sheet, in every class, leads to an indexable page that is in the sitemap', () => {
    for (const e of entries) {
      for (const l of e.levels) {
        const href = cardHref(e, l);
        expect(href, `${e.id} ${l}`).not.toMatch(/^\/generator/);
        expect(urls.has(absoluteUrl(href)), `${e.id} ${l}: ${href}`).toBe(true);
      }
    }
    // the sets of lots 4 and 5 among them
    for (const id of ['fisa:mate-trei-termeni-10', 'games:c2txt:6', 'games:necun:1', 'games:o31:1', 'games:citlit:g', 'games:energ:1']) {
      const e = entries.find((x) => x.id === id || x.id.startsWith(`${id}`));
      if (id === 'games:energ:1' && !e) continue;
      expect(e, id).toBeDefined();
      expect(cardHref(e!, e!.levels[0]), id).toMatch(/^\/(fisa|fise|fise-de-lucru)\//);
    }
  });

  it('readable, unique addresses: the title, a letter with diacritics by its name', () => {
    const slugs = sheets.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(titleSlug('Fișa textului: poezia (clasa a II-a)')).toBe('fisa-textului-poezia-clasa-a-ii-a');
    expect(titleSlug('Careul de litere: litera Ș')).toBe('careul-de-litere-litera-s-virgula');
    expect(titleSlug('Locul sunetului „ă” în cuvânt (clasa I)')).toBe('locul-sunetului-a-breve-in-cuvant-clasa-i');
    expect(titleSlug('Adunări 0–31')).toBe('adunari-0-31');
  });

  it('every chapter of every class has its page, in the sitemap, linked from each of its sheets', () => {
    const paths = chapters.map((c) => c.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) {
      expect(p).toMatch(/^\/capitole\/[a-z0-9-]+\/[a-z0-9-]+$/);
      expect(urls.has(absoluteUrl(p)), p).toBe(true);
    }
    const ids = new Set(chapters.map((c) => `${c.subject}-${c.level}-${chapterSlug(c.chapter)}`));
    for (const s of chapterTree()) for (const c of s.classes) for (const ch of c.chapters) expect(ids.has(ch.id), ch.id).toBe(true);
    for (const s of sheets) for (const l of s.entry.levels) expect(chapterOfSheet(s.entry, l), `${s.slug} ${l}`).toBeDefined();
  });

  it('a sheet page links to other sheets of its chapter and class, never to itself', () => {
    let alone = 0;
    for (const s of sheets) {
      const r = relatedSheets(s.entry, s.level);
      const ids = [...r.chapter, ...r.subject].map((x) => x.id);
      expect(ids, s.slug).not.toContain(s.entry.id);
      for (const x of r.chapter) expect(x.levels, s.slug).toContain(s.level);
      if (!r.chapter.length) alone++;
    }
    expect(alone).toBeLessThan(sheets.length / 50);
  });

  it('every sheet page has its small picture (app/miniaturi)', () => {
    const thumbs = thumbConfigs();
    for (const s of sheets) expect(thumbs.has(thumbName(s.entry.id, s.level)), s.slug).toBe(true);
  });
});

describe('titles and descriptions', () => {
  // every indexable page with its own wording (the static routes take „ · <brand>” unless absolute)
  const pages: { path: string; title: string; description: string }[] = [
    ...Object.entries(ROUTE_META)
      .filter(([, m]) => !('noindex' in m && m.noindex))
      .map(([path, m]) => ({ path, title: 'absoluteTitle' in m && m.absoluteTitle ? m.title : `${m.title} · ${SITE_NAME}`, description: m.description })),
    ...SEO_SHEETS.map((s) => ({ path: `/fise/${s.slug}`, title: s.title, description: s.description })),
    ...LANDING_CLASSES.filter((c) => isLiveLevel(c.cls.level)).map((c) => ({ path: c.path, title: c.title, description: c.description })),
    ...LANDING_PAGES.filter((p) => isLiveLevel(p.cls.level)).map((p) => ({ path: p.path, title: p.title, description: p.description })),
    ...chapters.map((c) => ({ path: c.path, title: c.title, description: c.description })),
    ...sheets.map((s) => ({ path: s.path, title: s.title, description: s.description })),
  ];

  it('no two pages share a title or a description', () => {
    const dupes = (key: 'title' | 'description') => {
      const seen = new Map<string, string>();
      const out: string[] = [];
      for (const p of pages) {
        const k = p[key].trim().toLocaleLowerCase('ro');
        if (seen.has(k)) out.push(`${seen.get(k)} = ${p.path}: ${p[key]}`);
        else seen.set(k, p.path);
      }
      return out;
    };
    expect(dupes('title')).toEqual([]);
    expect(dupes('description')).toEqual([]);
  });

  it('the new pages: natural Romanian, short enough for the results, comma-below ș and ț', () => {
    for (const p of [...chapters, ...sheets]) {
      expect(p.title.length, p.path).toBeLessThanOrEqual(110);
      expect(p.description.length, p.path).toBeLessThanOrEqual(200);
      expect(p.description.length, p.path).toBeGreaterThanOrEqual(50);
      expect(`${p.title} ${p.description}`, p.path).not.toMatch(/[şţŞŢ]|undefined|null|\.\.|  |iteme/);
      expect(p.description, p.path).toMatch(/[.!?]$/);
    }
    // most titles fit the 60 characters of a search result
    expect(sheets.filter((s) => s.title.length <= 70).length).toBeGreaterThan(sheets.length * 0.7);
  });
});

describe('robots', () => {
  it('lets the sheet, chapter and landing pages be indexed: nothing disallowed, no noindex in their routes', () => {
    const rules = robots().rules;
    const disallow = (Array.isArray(rules) ? rules : [rules]).flatMap((r) => (Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []));
    for (const path of ['/fisa/', '/fise/', '/capitole/', '/fise-de-lucru/', '/cauta']) for (const d of disallow) expect(path.startsWith(d), `${d} blocks ${path}`).toBe(false);
    for (const file of ['src/app/fisa/[slug]/page.tsx', 'src/app/capitole/[clasa]/[capitol]/page.tsx', 'src/app/fise/[slug]/page.tsx', 'src/app/capitole/page.tsx']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/noindex/);
    }
    expect(readFileSync('next.config.mjs', 'utf8')).not.toMatch(/source: '\/(fisa|capitole)/);
  });
});
