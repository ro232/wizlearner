import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { catalog } from '@/lib/catalog/index';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences, type SchoolLevel } from '@/lib/curriculum/sheet';
import { isM4Item } from '@/lib/worksheet/mate4-sets';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { isMemItem } from '@/lib/worksheet/mem';
import { isMoreItem } from '@/lib/worksheet/more-sets';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isExploreItem } from '@/lib/worksheet/explore';
import { isFreeM5Item, isM5Item, m5Items, m5SetLevel } from '@/lib/worksheet/mate5-sets';
import { m5Layout, m5Sheet, m5ShortLabel, m5Top } from '@/lib/worksheet/mate5-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * The fifth lot of MEM sheets (mate5-sets.ts, mate5-data.ts, mate5-geo.ts, mate5-env.ts, mate5-pages.ts): the registration,
 * ten different sheets in their class, every page on the paper. The arithmetic and the content are checked in
 * mate-lot5-content.test.ts.
 */

const ITEMS = m5Items();
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const levelOf = (item: string): SchoolLevel => m5SetLevel(item)!;
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { curriculumLevel: levelOf(item), mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));

describe('the items', () => {
  it('27 new sets, each for one class, keys of their own, parsed, kept by the store, drawn, labelled', () => {
    expect(ITEMS).toHaveLength(27);
    for (const item of ITEMS) {
      expect(isM5Item(item), item).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/\((clasa I|clasa a II-a)\)$/);
      expect(m5ShortLabel(item), item).toMatch(/^(Clasa I|Clasa a II-a): /);
      for (const other of [isM4Item, isStiItem, isCls1Item, isM2Item, isMemItem, isMoreItem, isFise2Item, isExploreItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['cmpa:0', 'cmpa:3', 'banim:4', 'liniio:2', 'energ:3', 'terra', 'sutaa:1']) expect(isM5Item(bad), bad).toBe(false);
    expect(ITEMS.filter((i) => m5SetLevel(i) === 'II')).toEqual(['banim:3']);
  });

  it('the free plan: the first set of each class of each kind', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    for (const i of ITEMS) expect(isFreeM5Item(i), i).toBe(free.includes(i));
    expect(free).toContain('cmpa:1');
    expect(free).toContain('banim:3');
    expect(free).not.toContain('cmpa:2');
    expect(free).not.toContain('banim:2');
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('the codes of the programme (Matematică și explorarea mediului), only in the class of the set', () => {
    const want: Record<string, string[]> = {
      cmpa: ['1.2', '1.6'], suta: ['1.1', '1.3'], famop: ['1.4', '1.6'], necun: ['1.4', '1.6'], prob2: ['5.2'], banim: ['6.3'], durata: ['6.2'],
      sageti: ['2.1'], liniio: ['2.1'], intext: ['2.1'], stdr: ['2.1'], figpct: ['2.2'], evor: ['2.1'], evfig: ['2.2'], evmed: ['4.1', '4.2'], terra: ['4.1', '4.2'],
      'energ:1': ['4.1'], 'energ:2': ['3.2', '4.2'],
    };
    for (const item of ITEMS) {
      const own = levelOf(item);
      const codes = want[item] ?? want[item.split(':')[0]];
      expect(sheetCompetences(games([item]), own).map((r) => `${r.programme} ${r.code}`), item).toEqual(codes.map((c) => `mem-p-ii ${c}`));
      for (const l of (['presc', 'CP', 'I', 'II', 'III', 'IV'] as const).filter((x) => x !== own)) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
    }
  });

  it('in the catalogue, in the class of the set, with answers, in a chapter, in its family', () => {
    const entries = catalog().filter((e) => e.item && ITEMS.includes(e.item.replace(/^games:/, '')));
    expect(entries).toHaveLength(ITEMS.length);
    for (const e of entries) {
      const item = e.item!.replace(/^games:/, '');
      expect(e.levels, item).toEqual([levelOf(item)]);
      expect(e.answers, item).toBe(true);
      expect(e.free, item).toBe(isItemAllowed(item, 'games', 'free'));
      expect(chapterOf(e), item).toBeTruthy();
      expect(e.family, item).toBe(/^(terra|energ|evmed):/.test(item) ? 'Explorarea mediului' : 'Matematică și explorarea mediului');
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets in the class of the set', () => {
  it.each(ITEMS)('%s: variants 1–10 build, ten different first pages, variant 1 is the default sheet, answers for each', (item) => {
    const seen = new Set<string>();
    const plain = JSON.stringify(build(item, 1));
    for (const v of VARIANTS) {
      const pages = build(item, v);
      if (v === 1) expect(JSON.stringify(build(item, 1, { variantSeed: 1 })), item).toBe(plain);
      seen.add(hash(pages[0]));
      const key = gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item);
      expect(key?.entries.length, `${item} ${v}`).toBeGreaterThan(0);
      expect(texts(pages[pages.length - 1]), `${item} ${v}`).toContain('Răspunsuri');
    }
    expect(seen.size, item).toBe(10);
    for (const v of [1, 2, 7]) expect(JSON.stringify(m5Sheet(item, v))).toBe(JSON.stringify(m5Sheet(item, v)));
  });
});

describe('every variant on the paper', () => {
  it.each(ITEMS)('%s: the tasks end above the foot; everything on the page; no texts on each other; ș ț with the comma; no banned words', (item) => {
    for (const v of Array.from({ length: 14 }, (_, i) => i + 1)) {
      const sheet = m5Sheet(item, v);
      const lay = m5Layout(sheet, m5Top(sheet));
      expect(lay.bottom, `${item} ${v}`).toBeLessThanOrEqual(lay.end);
      const pages = build(item, v);
      pages.forEach((p, i) => {
        expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
        if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
        for (const t of texts(p)) {
          expect(t, t).not.toMatch(/[şţŞŢ]/);
          expect(t, t).not.toMatch(/restaurant|hotel|cafe|ospătar|chelner|meniu|euro|€|\bbar\b|iteme/i);
          expect(t, t).not.toMatch(/[→←↑↓]/);
        }
      });
    }
  });
});
