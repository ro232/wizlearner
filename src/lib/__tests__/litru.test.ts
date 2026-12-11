import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetenceLabel, sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM, M, W, fitSize } from '@/lib/worksheet/page-kit';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { isMemItem } from '@/lib/worksheet/mem';
import { isMoreItem } from '@/lib/worksheet/more-sets';
import { isLitruItem, litruItems, litruSetLevel } from '@/lib/worksheet/litru-sets';
import { FILLED, LESS, LITRE_BOTTLE, MORE, LITRU_TOP, litruLayout, litruSheet, litruShortLabel, type LitruTask } from '@/lib/worksheet/litru-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Litrul” of clasa I (litru-sets.ts, litru-pages.ts): less or more than a litre, the vessel that holds more water, the
 * glasses (mugs) a vessel fills. The items and their registration (free, with answers, „Altă variantă”, clasa I and its
 * codes 6.1 and 6.4), ten different sheets, every page on the paper, and the answers of every variant checked against
 * what the page shows.
 */

const ITEMS = litruItems();
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MANY = Array.from({ length: 40 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'I', ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const tasksOf = <T extends LitruTask['t']>(item: string, t: T, v: number) => litruSheet(item, v).tasks.filter((x): x is Extract<LitruTask, { t: T }> => x.t === t);
const key = (item: string, v: number) => gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!.entries;

describe('the items', () => {
  it('two sets of clasa I, keys of their own, kept by the store, drawn, labelled, free, with variants', () => {
    expect(ITEMS).toEqual(['litru:1', 'litru:2']);
    for (const item of ITEMS) {
      expect(isLitruItem(item)).toBe(true);
      expect(litruSetLevel(item)).toBe('I');
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/^Litrul: .+ \(clasa I\)$/);
      expect(litruShortLabel(item)).toMatch(/^Clasa I: /);
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(true);
      for (const other of [isM2Item, isMemItem, isMoreItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['litru:0', 'litru:3', 'litru', 'litru:1:2', 'litri:1']) expect(isLitruItem(bad), bad).toBe(false);
  });

  it('the codes of clasa I (6.1 the capacities with unconventional measures, 6.4 the litre), in no other class', () => {
    for (const item of ITEMS) {
      expect(sheetCompetences(games([item]), 'I').map((r) => `${r.programme} ${r.code}`), item).toEqual(['mem-p-ii 6.1', 'mem-p-ii 6.4']);
      for (const l of ['presc', 'CP', 'II', 'III', 'IV'] as const) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
    }
    expect(sheetCompetenceLabel(games(['litru:1']), 'I')).toBe('Competențele specifice 6.1, 6.4 · Matematică și explorarea mediului, clasa I');
    // the code is printed at the foot of the sheet
    expect(texts(build('litru:2', 1)[0]).some((t) => t.startsWith('Competențele specifice 6.1, 6.4'))).toBe(true);
  });

  it('in the catalogue: clasa I only, free, with answers, with the mathematics sheets', () => {
    const entries = liveCatalog().filter((e) => e.item && isLitruItem(e.item.replace(/^games:/, '')));
    expect(entries.map((e) => e.id)).toEqual(['games:litru:1', 'games:litru:2']);
    for (const e of entries) {
      expect(e.levels).toEqual(['I']);
      expect(e.codes).toEqual({ I: ['6.1', '6.4'] });
      expect(e.free).toBe(true);
      expect(e.answers).toBe(true);
      expect(e.subject).toBe('matematica');
      expect(e.family).toBe('Matematică și explorarea mediului');
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets', () => {
  it('variants 1–10 build, give ten different first pages, variant 1 is the default sheet, each with its answers page', () => {
    const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) }))).filter((x) => x.config?.selectedItems.every(isLitruItem));
    expect(entries.length).toBe(2);
    for (const { e, config } of entries) {
      const seen = new Set<string>();
      const plain = JSON.stringify(buildWorksheetPages(config!, 'full'));
      expect(JSON.stringify(buildWorksheetPages({ ...config!, variantSeed: 1 }, 'full')), e.id).toBe(plain);
      for (const v of VARIANTS) {
        const cfg = { ...config!, ...(v > 1 ? { variantSeed: v } : {}) };
        seen.add(hash(buildWorksheetPages(cfg, 'full')[0]));
        const withKey = buildWorksheetPages({ ...cfg, mathAnswers: true }, 'full');
        expect(texts(withKey[withKey.length - 1]), `${e.id} ${v}`).toContain('Răspunsuri');
      }
      expect(seen.size, e.id).toBe(10);
    }
  }, 120_000);

  it('the same sheet for the same seed', () => {
    for (const item of ITEMS) for (const v of [1, 2, 9]) expect(JSON.stringify(litruSheet(item, v))).toBe(JSON.stringify(litruSheet(item, v)));
  });
});

describe('the answers of every variant', () => {
  it('less or more than a litre: three of each, plainly so, and the key says which', () => {
    for (const v of MANY) {
      const [sort] = tasksOf('litru:1', 'sort', v);
      expect(sort.items.filter((i) => i.more)).toHaveLength(3);
      expect(new Set(sort.items.map((i) => i.vessel.name)).size).toBe(6);
      for (const it of sort.items) {
        expect(it.vessel.tier === 2, it.vessel.name).toBe(false);
        expect(it.more).toBe(it.vessel.tier > 2);
        expect(key('litru:1', v), `${v} ${it.vessel.name}`).toContain(`1. ${String.fromCharCode(97 + sort.items.indexOf(it))}) ${it.vessel.name}: mai ${it.more ? 'mult' : 'puțin'}`);
      }
    }
  });

  it('two vessels: at least two sizes apart, no vessel twice, twice „more”, twice „less”; the key names the right one', () => {
    for (const v of MANY) {
      const [pairs] = tasksOf('litru:1', 'pairs', v);
      expect(pairs.pairs).toHaveLength(4);
      const names = pairs.pairs.flatMap((p) => [p.left.name, p.right.name]);
      expect(new Set(names).size).toBe(8);
      expect(pairs.pairs.filter((p) => p.ask === 'more')).toHaveLength(2);
      pairs.pairs.forEach((p, i) => {
        expect(Math.abs(p.left.tier - p.right.tier), `${v} ${p.left.name} ${p.right.name}`).toBeGreaterThanOrEqual(2);
        const right = (p.left.tier > p.right.tier) === (p.ask === 'more') ? p.left : p.right;
        expect(key('litru:1', v)).toContain(`2. ${String.fromCharCode(97 + i)}) ${right.name}`);
      });
    }
  });

  it('the glasses: the one-litre bottle on every sheet, different counts growing with the vessel, the questions answered', () => {
    for (const v of MANY) {
      const [fill] = tasksOf('litru:2', 'fill', v);
      const [ask] = tasksOf('litru:2', 'ask', v);
      const [litre] = tasksOf('litru:2', 'litre', v);
      const counts = fill.rows.map((r) => r.count);
      expect(fill.rows).toHaveLength(4);
      expect(new Set(counts).size).toBe(4);
      expect(fill.rows.some((r) => r.vessel === LITRE_BOTTLE)).toBe(true);
      for (const r of fill.rows) expect(FILLED.find((f) => f.vessel === r.vessel)!.counts, r.vessel.name).toContain(r.count);
      // a bigger vessel never fills fewer glasses
      const order = FILLED.map((f) => f.vessel);
      for (const a of fill.rows) for (const b of fill.rows) if (order.indexOf(a.vessel) < order.indexOf(b.vessel)) expect(a.count).toBeLessThan(b.count);
      expect(counts[ask.most]).toBe(Math.max(...counts));
      expect(counts[ask.least]).toBe(Math.min(...counts));
      const [a, b] = ask.diff;
      expect(counts[a]).toBeGreaterThan(counts[b]);
      expect(litre.perLitre).toBe(fill.rows.find((r) => r.vessel === LITRE_BOTTLE)!.count);
      expect([...litre.bottles].sort()).toEqual([2, 3]);
      const k = key('litru:2', v);
      fill.rows.forEach((r, i) => expect(k).toContain(`1. ${String.fromCharCode(97 + i)}) ${r.vessel.name}: ${r.count} ${fill.unit.many}`));
      expect(k).toContain(`2. c) cu ${counts[a] - counts[b]} ${fill.unit.many} (${counts[a]} − ${counts[b]})`);
      for (const n of litre.bottles) expect(k.some((e) => e.includes(`${n} sticle: ${n * litre.perLitre} ${fill.unit.many}`))).toBe(true);
      // the page shows as many glasses (mugs) as the key says: the heading of task 3 agrees with the bottle
      expect(texts(build('litru:2', v)[0])).toContain(`3. Sticla de 1 litru umple ${litre.perLitre} ${fill.unit.many}.`);
    }
  });
});

describe('every variant on the paper', () => {
  it('the tasks end above the line for the adult; everything on the A4 page; no texts on each other; ș ț with the comma', () => {
    for (const item of ITEMS)
      for (const v of Array.from({ length: 14 }, (_, i) => i + 1)) {
        expect(litruLayout(litruSheet(item, v), LITRU_TOP).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
        const pages = build(item, v);
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
          for (const t of texts(p)) expect(t, t).not.toMatch(/[şţŞŢ]/);
        });
        // inside the margins, without the line of the competence at the foot (it sits under the margin on every sheet)
        expect(opsOutside(build(item, v, { curriculumLevel: undefined })[0], { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
      }
  }, 120_000);

  it('the instruction and the help line are readable', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3, 4]) {
        const s = litruSheet(item, v);
        expect(fitSize(s.instruction, 4.6, W - 2 * M), s.instruction).toBeGreaterThanOrEqual(4.3);
        expect(fitSize(s.help, 3.6, W - 2 * M), s.help).toBeGreaterThanOrEqual(3);
      }
  });

  it('no alcohol, no café or restaurant; the pictures are in icons.json and none of the doubtful ones', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3, 4, 5]) {
        const all = build(item, v).flatMap(texts).join(' ');
        expect(all).not.toMatch(/vin|bere|șampanie|alcool|cafea|cafenea|restaurant|hotel|ospătar|chelner|meniu|bar\b/i);
      }
    const vessels = [...LESS, ...MORE, LITRE_BOTTLE, ...FILLED.map((f) => f.vessel)];
    for (const x of vessels) {
      expect(!!x.icon !== !!x.drawn, x.name).toBe(true);
      if (x.icon) expect(hasIcon(x.icon), x.name).toBe(true);
      // never the champagne bottle, the coffee cup or the bowl of stew
      expect(['🍾', '☕', '🍲'].includes(x.icon ?? ''), x.name).toBe(false);
      for (const w of x.name.split(' ')) expect(LEFT_OUT[w], x.name).toBeUndefined();
    }
    expect(new Set([...LESS, ...MORE].map((x) => x.name)).size).toBe(LESS.length + MORE.length);
  });
});
