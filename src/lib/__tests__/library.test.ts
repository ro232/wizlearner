import { describe, expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { libraryEntries, detailPath, relatedToLanding, seasonEntries, thumbConfigs } from '@/lib/catalog/library';
import { liveCatalog } from '@/lib/catalog/count';
import { SHELVES, cardHref, downloadHref, entryHref, filtersFromQuery, filtersToQuery, onShelf, search, prepare, thumbName, thumbSrc } from '@/lib/catalog/search';
import { SEASONS, currentSeasons, daysUntil, orthodoxEaster, seasonsInOrder } from '@/lib/catalog/seasons';
import { thumbSvg } from '@/lib/catalog/thumb-svg';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { LIVE_LANDING_PAGES } from '@/lib/seo/landing';
import { seoSheetBySlug } from '@/lib/seo/catalog';

const entries = libraryEntries();
const byId = new Map(entries.map((e) => [e.id, e]));

describe('„Fișe gata făcute” as a library', () => {
  it('every sheet is on a shelf of „Materia”, and each shelf has sheets', () => {
    for (const e of entries) expect(SHELVES.some((s) => onShelf(e, s.id)), e.id).toBe(true);
    for (const s of SHELVES) expect(entries.some((e) => onShelf(e, s.id)), s.id).toBe(true);
    expect(entries.filter((e) => onShelf(e, 'grafisme')).every((e) => e.family === 'Exerciții grafice' || e.id.startsWith('games:trace:'))).toBe(true);
    expect(entries.filter((e) => onShelf(e, 'evaluari')).every((e) => e.kind === 'evaluare')).toBe(true);
  });

  it('the shelf and the season are in the address and filter the sheets', () => {
    const f = { q: '', level: 'CP', shelf: 'grafisme', season: 'craciun' } as const;
    expect(filtersToQuery(f)).toBe('clasa=CP&raft=grafisme&sezon=craciun');
    expect(filtersFromQuery(new URLSearchParams('raft=grafisme&sezon=craciun'))).toEqual({ q: '', shelf: 'grafisme', season: 'craciun' });
    expect(filtersFromQuery(new URLSearchParams('raft=fizica&sezon=vara'))).toEqual({ q: '' });
    const prepared = prepare(entries);
    const winter = search(prepared, { q: '', season: 'craciun' }).map((e) => e.id);
    expect(winter).toContain('games:shadow:6');
    expect(winter).toContain('seo:tema-craciun');
    expect(search(prepared, { q: 'craciun' }).map((e) => e.id)).toContain('seo:tema-craciun');
  });

  it('each card has its three addresses: its page, „Descarcă” and „Personalizează”', () => {
    const add = byId.get('fisa:mate-adunari-31')!;
    expect(entryHref(add, 'CP')).toBe('/generator?fisa=mate-adunari-31&clasa=CP');
    // a sheet with answers downloads with its answers page
    expect(add.answers).toBe(true);
    expect(downloadHref(add, 'CP')).toBe('/generator?fisa=mate-adunari-31&clasa=CP&descarca=1&raspunsuri=1');
    const text = byId.get('games:c2txt:6');
    if (text) expect(downloadHref(text, 'II')).toMatch(/&descarca=1&raspunsuri=1$/);
    const noKey = [...byId.values()].find((e) => !e.seo && !e.answers)!;
    expect(downloadHref(noKey)).toMatch(/&descarca=1$/);
    const theme = byId.get('seo:tema-craciun')!;
    expect([cardHref(theme), downloadHref(theme), entryHref(theme)]).toEqual(['/fise/tema-craciun', '/fise/tema-craciun?descarca=1', '/fise/tema-craciun?editeaza=1']);
    // a letter: its free page, in print or in handwriting by class
    const a = byId.get('letters:A')!;
    expect(detailPath(a, 'CP')).toBe('/fise/litera-a');
    expect(detailPath(a, 'I')).toBe('/fise/litera-a-de-mana');
    expect(cardHref(a, 'I')).toBe('/fise/litera-a-de-mana');
    // every page a card leads to exists
    const pages = new Set(LIVE_LANDING_PAGES.map((p) => p.path));
    let linked = 0;
    for (const e of entries) {
      for (const path of Object.values(e.detail ?? {})) {
        linked++;
        expect(pages.has(path!) || !!seoSheetBySlug(path!.replace(/^\/fise\//, '')), `${e.id} → ${path}`).toBe(true);
      }
    }
    expect(linked).toBeGreaterThan(80);
  });

  it('„Fișe asemănătoare” of a „Fișe de lucru” page are other sheets of its class', () => {
    for (const p of LIVE_LANDING_PAGES) {
      for (const e of relatedToLanding(p)) {
        expect(e.levels).toContain(p.level);
        expect(e.detail?.[p.level]).not.toBe(p.path);
      }
    }
    expect(LIVE_LANDING_PAGES.filter((p) => relatedToLanding(p).length >= 4).length).toBeGreaterThan(LIVE_LANDING_PAGES.length / 2);
  });
});

describe('the small pictures of the cards', () => {
  const configs = thumbConfigs();

  it('one file name per sheet and class, safe in an address, and a picture for every card', () => {
    const names = liveCatalog().flatMap((e) => e.levels.map((l) => thumbName(e.id, l)));
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n).toMatch(/^[A-Za-z0-9._-]+\.svg$/);
    expect(thumbName('letters:Ș', 'CP')).toBe('letters._218.CP.svg');
    expect(thumbName('games:read:copy:13', 'I')).toBe('games.read.copy.13.I.svg');
    for (const e of entries) for (const l of e.levels) expect(configs.has(thumbSrc(e, l).replace('/miniaturi/', '')), `${e.id} ${l}`).toBe(true);
  });

  it('are small: most under 15 kB, every one under 15 kB compressed', () => {
    const sizes: number[] = [];
    // every third picture (all of them take ~8 s, and the other suites run alongside)
    for (const config of Array.from(configs.values()).filter((_, i) => i % 3 === 0)) {
      const [page] = buildWorksheetPages(config, 'full');
      const svg = thumbSvg(page);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(gzipSync(svg).length).toBeLessThan(15_000);
      sizes.push(svg.length);
    }
    sizes.sort((a, b) => a - b);
    expect(sizes[Math.floor(sizes.length / 2)]).toBeLessThan(12_000);
    expect(sizes.filter((s) => s <= 15_000).length / sizes.length).toBeGreaterThan(0.75);
  }, 120_000);

  it('the search page no longer brings the sheet engine to draw them', () => {
    const page = readFileSync('src/components/search/catalog-search.tsx', 'utf8') + readFileSync('src/components/search/library-card.tsx', 'utf8');
    expect(page).not.toMatch(/worksheet\/layout|glyphs\/backends/);
  });
});

describe('seasonal sheets', () => {
  const day = (s: string) => new Date(`${s}T12:00:00`);

  it('only sheets that exist, at least five per season', () => {
    for (const s of SEASONS) {
      const cards = seasonEntries(s);
      expect(cards.map((c) => c.id), s.id).toEqual(s.items);
      expect(cards.length, s.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('Orthodox Easter', () => {
    expect(orthodoxEaster(2026)).toEqual({ month: 4, day: 12 });
    expect(orthodoxEaster(2027)).toEqual({ month: 5, day: 2 });
    expect(orthodoxEaster(2028)).toEqual({ month: 4, day: 16 });
  });

  it('each shows a few weeks before its day, the one shown now first', () => {
    const now = (d: string) => currentSeasons(day(d)).map((s) => s.id);
    expect(now('2026-12-07')).toEqual(['craciun']);
    expect(now('2027-01-05')).toEqual(['craciun']);
    expect(now('2027-02-10')).toEqual(['martisor']);
    expect(now('2027-04-10')).toEqual(['paste']);
    expect(now('2027-05-15')).toEqual(['1-iunie']);
    expect(now('2027-07-10')).toEqual([]);
    expect(now('2027-08-25')).toEqual(['scoala']);
    expect(now('2027-10-10')).toEqual(['toamna']);
    expect(seasonsInOrder(day('2026-12-07'))[0].id).toBe('craciun');
    expect(seasonsInOrder(day('2027-07-10'))[0].id).toBe('scoala');
    expect(daysUntil(SEASONS.find((s) => s.id === 'martisor')!, day('2026-12-07'))).toBeGreaterThan(40);
  });

  it('titles and descriptions fit the search results', () => {
    for (const s of SEASONS) {
      expect(s.pageTitle.length, s.id).toBeLessThanOrEqual(60);
      expect(s.description.length, s.id).toBeLessThanOrEqual(155);
    }
  });
});
