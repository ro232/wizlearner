import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps, Pt } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { hasIcon } from '@/lib/hints/icons';
import { DRAWN_STAGES, EXPLORE_SETS, SEASONS, SEASON_THINGS, hasMediuVariants } from '@/lib/worksheet/explore';
import {
  ALIVE_POOL, BABY_POOL, COVER_POOL, CYCLE_POOL, DAY_POOL, EAT_POOL, FOOD_POOLS, HABITAT_POOL, HABITAT_TABLES, HOME_POOL, MAT_POOL, MOVE_POOL, OBS_SEEDS, PLANT_NEEDS_POOL,
  RECYCLE_POOLS, SEASON_MORE, TAME_POOL, WARM_COLD_POOL, WATER_STATE_POOL, babySet, cycleSet, eatSet, habitatSet, obsVariant, spaceDescribe, wearSet,
} from '@/lib/worksheet/explore-sets';
import {
  choiceRows, circleGrid, cycleLayout, exploreItems, exploreKeySection, labelLayout, labelSheetOf, matchSet, seasonGrid,
} from '@/lib/worksheet/explore-pages';
import { CAUSE_COMPLETE, CAUSE_PAIRS, PLAN_POOLS, causeSet, planSet } from '@/lib/worksheet/plan-sets';
import { memKeySection, planLayout } from '@/lib/worksheet/mem-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Altă variantă” of the „Explorarea mediului” sheets, of „Plan de lucru” and of „Ce se întâmplă dacă…?”: every sheet of
 * the catalogue in every class gives ten different sheets, the first as it always was; every draw keeps the rules and
 * the facts of its set; the answers are those of the sheet's variant.
 */

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (items: string[], v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games(items, { ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const V30 = Array.from({ length: 30 }, (_, i) => i + 1);
const ITEMS = [...exploreItems(), 'plan:1', 'plan:2', 'cause:1', 'cause:2'];
const kindOf = (item: string) => item.split(':')[0];
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };
/** The pictures of the shared list (hints/picture-words.ts) and the whale given up for 🐳. */
const FLAGGED = ['🎹', '🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🐋'];

describe('the catalogue: ten different sheets in every class', () => {
  const entries = liveCatalog().filter((e) => {
    const config = entryConfig(e, e.levels[0]);
    return !!config && config.category === 'games' && config.selectedItems.length > 0 && config.selectedItems.every(hasMediuVariants);
  });

  it('every entry of the area and class: variants 1–10 differ, the first is the sheet as it was, each with its answers', () => {
    let combos = 0;
    for (const e of entries) for (const level of e.levels) {
      const config = entryConfig(e, level)!;
      for (const i of config.selectedItems) expect(hasVariants(i), i).toBe(true);
      const plain = JSON.stringify(buildWorksheetPages(config, 'full'));
      expect(JSON.stringify(buildWorksheetPages({ ...config, variantSeed: 1 }, 'full')), `${e.id} ${level}`).toBe(plain);
      const seen = new Set<string>();
      for (const v of V10) {
        const pages = buildWorksheetPages({ ...config, variantSeed: v, mathAnswers: true }, 'full');
        seen.add(hash(pages[0]));
        for (const item of config.selectedItems) {
          const key = gameKeySection({ ...config, variantSeed: v }, item);
          if (!e.answers) continue;
          expect(key, `${e.id} ${level} v${v}`).not.toBeNull();
          expect(pages.length, `${e.id} ${level} v${v}`).toBeGreaterThan(1);
          expect(pages.slice(1).flatMap(texts).join('\n')).toContain(key!.title);
        }
      }
      expect(seen.size, `${e.id} ${level}`).toBe(10);
      combos++;
    }
    // the 141 combinations that gave one sheet (137 of „Explorarea mediului”, the two plans and the two „Ce se întâmplă dacă…?”),
    // less two: „Planetele sistemului solar” is listed in clasa a II-a only now (it was in grădiniță, CP and clasa I)
    expect(combos).toBeGreaterThanOrEqual(139);
  }, 300_000);
});

describe('every item, variants 1–10', () => {
  it('builds on the paper, no text on another, the same sheet for the same seed, the answers from the same draw', () => {
    for (const item of ITEMS) {
      const seen = new Set<string>();
      for (const v of V10) {
        const pages = build([item], v, { mathAnswers: true, curriculumLevel: kindOf(item) === 'plan' || kindOf(item) === 'cause' ? 'II' : 'CP' });
        if (v === 4) expect(JSON.stringify(build([item], v, { mathAnswers: true, curriculumLevel: kindOf(item) === 'plan' || kindOf(item) === 'cause' ? 'II' : 'CP' }))).toBe(JSON.stringify(pages));
        seen.add(hash(pages[0]));
        pages.forEach((p, i) => {
          expect(opsOutside(p, AREA), `${item} v${v} page ${i + 1}`).toEqual([]);
          expect(textOverlaps(p), `${item} v${v} page ${i + 1}`).toEqual([]);
        });
        for (const t of pages.flatMap(texts)) {
          expect(t, `${item} v${v}`).not.toMatch(/[şţŞŢ]/);
          expect(t, `${item} v${v}`).not.toMatch(/\s{2}\S.*\s{2}\S.*\s{2}/);
        }
        const config = games([item], { variantSeed: v });
        const key = gameKeySection(config, item);
        expect(withVariant(v, () => gameKeySection(config, item))).toEqual(key);
      }
      expect(seen.size, item).toBe(10);
    }
  }, 300_000);

  it('the activity of every variant stays inside the margins (12 mm) and above the note line', () => {
    for (const item of ITEMS) for (const v of [2, 5, 10]) {
      const p = build([item], v)[0];
      expect(opsOutside(p, { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} v${v}`).toEqual([]);
    }
    // the sentences of „Ce se întâmplă dacă…?” and the experiments, every one of them on some page
    for (const item of ['plan:1', 'plan:2', 'cause:1', 'cause:2']) for (let v = 11; v <= 80; v++) {
      const p = build([item], v)[0];
      expect(opsOutside(p, { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} v${v}`).toEqual([]);
    }
  });
});

describe('the pools', () => {
  it('every picture is in the icon set, none of the shared list (hints/picture-words.ts)', () => {
    const pools = [HOME_POOL, MOVE_POOL, COVER_POOL, TAME_POOL, ALIVE_POOL, PLANT_NEEDS_POOL, MAT_POOL, DAY_POOL, WARM_COLD_POOL, WATER_STATE_POOL, ...FOOD_POOLS, ...RECYCLE_POOLS, Object.values(HABITAT_POOL)];
    const pictures = [
      ...pools.flat(2).map((r) => r[0]), ...BABY_POOL.map((b) => b[0]), ...EAT_POOL.map((e) => e[0]), ...SEASONS.flatMap((s) => SEASON_MORE[s].map((t) => t[0])),
      ...CYCLE_POOL.flatMap((c) => c.cycle.stages.map((s) => s[0])).filter((p) => !(DRAWN_STAGES as readonly string[]).includes(p)),
      ...PLAN_POOLS.flat().flatMap((p) => p.steps.map((s) => s[0])), ...CAUSE_PAIRS.map((c) => c[0]),
    ];
    for (const p of pictures) {
      expect(hasIcon(p), p).toBe(true);
      expect(FLAGGED, p).not.toContain(p);
    }
    // the sea is „marea”, never „valul”
    for (const r of pools.flat(2)) if (r[0] === '🌊') expect(r[1]).toMatch(/m(a|ă)r/);
  });

  it('a picture has one answer in its kind: it is in the pool of one choice only', () => {
    for (const pools of [HOME_POOL, MOVE_POOL, COVER_POOL, TAME_POOL, ALIVE_POOL, PLANT_NEEDS_POOL, MAT_POOL, DAY_POOL, WARM_COLD_POOL, WATER_STATE_POOL, ...FOOD_POOLS, ...RECYCLE_POOLS]) {
      const where = new Map<string, number>();
      pools.forEach((pool, c) => pool.forEach(([p]) => {
        expect(where.has(p) && where.get(p) !== c, p).toBe(false);
        where.set(p, c);
      }));
    }
    // the habitats: the pond and the delta share theirs, no other place shares an animal
    const owner = new Map<string, string>();
    for (const [place, pool] of Object.entries(HABITAT_POOL)) for (const [p] of pool) {
      const was = owner.get(p);
      expect(!was || [was, place].sort().join() === 'BALTA,DELTA DUNĂRII', `${p} ${place}`).toBe(true);
      owner.set(p, place);
    }
  });

  it('what was left out on purpose stays out (explore.ts)', () => {
    const names = (pools: readonly (readonly (readonly [string, string, string?])[])[]) => pools.flat().map((r) => r[1]);
    for (const no of ['oaia', 'calul', 'ariciul', 'țestoasa', 'rechinul', 'calul de mare']) expect(names(COVER_POOL), no).not.toContain(no);
    for (const no of ['rața', 'gâsca', 'iepurele', 'cămila']) expect(names(TAME_POOL), no).not.toContain(no);
    for (const no of ['fereastra', 'oglinda', 'ciocanul', 'scara', 'pixul', 'paharul cu pai', 'acul', 'găleata']) expect(names(MAT_POOL), no).not.toContain(no);
    for (const no of ['rața', 'pinguinul', 'liliacul', 'broasca', 'ursul', 'câinele', 'cangurul', 'iepurele']) expect(names(MOVE_POOL), no).not.toContain(no);
    for (const no of ['vulpea', 'lupul', 'bufnița', 'renul', 'foca', 'șarpele', 'șopârla']) expect(names(Object.values(HABITAT_POOL)), no).not.toContain(no);
    for (const no of ['umbrela', 'mărul', 'albina']) expect(SEASONS.flatMap((s) => SEASON_MORE[s].map((t) => t[1])), no).not.toContain(no);
    // no ice cream and no sunglasses among the warm things (both go with the cold too)
    expect(names([WARM_COLD_POOL[0]])).not.toContain('ochelarii de soare');
    expect(names([WARM_COLD_POOL[0]])).not.toContain('înghețata');
    // a plant needs water, light, air and soil, and nothing else of the list
    expect(PLANT_NEEDS_POOL[0].map((r) => r[1]).sort()).toEqual(['aerul', 'apa', 'lumina soarelui', 'ploaia', 'pământul din ghiveci']);
  });

  it('the seasons: no picture in two seasons, with the pictures added for the other variants', () => {
    const all = SEASONS.flatMap((s) => [...SEASON_THINGS[s], ...SEASON_MORE[s]].map((t) => t[0]));
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('the draws keep the rules of their sets', () => {
  const choiceItems = exploreItems().filter((i) => {
    const k = kindOf(i);
    const n = Number(i.split(':')[1]);
    return ['home', 'move', 'cover', 'tame', 'food', 'mat'].includes(k) || (k === 'season' && [1, 6, 7].includes(n)) || (k === 'water' && [1, 3].includes(n))
      || ['melt'].includes(k) || (k === 'senses' && n > 1) || (k === 'weather' && n > 1) || (k === 'alive' && n > 1) || k === 'recycle' || k === 'day' || (k === 'space' && [1, 3].includes(n));
  });

  it('circle the answer: one answer per row, every choice used, none on more than half the rows, nothing twice', () => {
    expect(choiceItems).toHaveLength(40);
    for (const item of choiceItems) for (const v of V30) {
      const { set, sentences, rowChoices } = choiceRows(item, v);
      const first = choiceRows(item, 1).set;
      expect(set.rows.length, item).toBe(first.rows.length);
      if (!rowChoices) expect(set.choices.map((c) => c.label), item).toEqual(first.choices.map((c) => c.label));
      for (const r of set.rows) expect(r.answer >= 0 && r.answer < set.choices.length, item).toBe(true);
      if (!rowChoices) {
        for (let c = 0; c < set.choices.length; c++) expect(set.rows.some((r) => r.answer === c), `${item} v${v} ${set.choices[c].label}`).toBe(true);
        expect(Math.max(...set.choices.map((_, c) => set.rows.filter((r) => r.answer === c).length)), `${item} v${v}`).toBeLessThanOrEqual(Math.ceil(set.rows.length / 2));
      } else expect(new Set(set.rows.map((r) => r.answer)).size, `${item} v${v}`).toBe(2);
      if (!sentences) {
        expect(new Set(set.rows.map((r) => r.picture)).size, `${item} v${v}`).toBe(set.rows.length);
        expect(new Set(set.rows.map((r) => r.name)).size, `${item} v${v}`).toBe(set.rows.length);
      } else {
        expect(new Set(sentences).size, `${item} v${v}`).toBe(sentences.length);
        for (const s of sentences) expect(s, s).toMatch(/^\p{Lu}/u);
      }
      for (const r of set.rows) expect(hasIcon(r.picture), r.picture).toBe(true);
    }
  });

  it('the seasons: two of each, never two of one season in a row', () => {
    for (const item of ['season:1', 'season:6', 'season:7']) for (const v of V30) {
      const { set } = choiceRows(item, v);
      for (let s = 0; s < 4; s++) expect(set.rows.filter((r) => r.answer === s), `${item} v${v}`).toHaveLength(2);
      set.rows.slice(1).forEach((r, i) => expect(r.answer, `${item} v${v}`).not.toBe(set.rows[i].answer));
      for (const r of set.rows) expect([...SEASON_THINGS[SEASONS[r.answer]], ...SEASON_MORE[SEASONS[r.answer]]].some((t) => t[0] === r.picture)).toBe(true);
    }
    for (const n of [2, 3, 4, 5]) for (const v of V30) {
      const grid = seasonGrid(n, 60, v);
      const season = SEASONS[n - 2];
      expect(new Set(grid.map((g) => g.picture)).size).toBe(12);
      expect(grid.filter((g) => g.season === season)).toHaveLength(5);
      for (const s of SEASONS.filter((x) => x !== season)) expect(grid.filter((g) => g.season === s).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('the matching sheets: one way to pair, the partner never on its row, the answers pair them', () => {
    const items = ['senses:1', 'baby:1', 'baby:2', 'baby:3', 'weather:1', 'wear:1', 'wear:2', 'wear:3', 'eat:1', 'eat:2', 'eat:3', 'space:2'];
    for (const item of items) for (const v of V30) {
      const { set, order } = matchSet(item, v);
      expect([...order].sort()).toEqual(set.left.map((_, i) => i));
      order.forEach((k, i) => expect(k, `${item} v${v}`).not.toBe(i));
      expect(withVariant(v, () => exploreKeySection(item))?.entries).toEqual(set.names);
      expect(new Set(set.left.map((l) => l.picture)).size, `${item} v${v}`).toBe(set.left.length);
      expect(new Set(set.right.map((r) => r.picture ?? r.word)).size, `${item} v${v}`).toBe(set.right.length);
    }
    for (const n of [1, 2, 3]) for (const v of V30) {
      // the young: none fits two animals; the goose and the duck, the hen and the duck never together
      const b = babySet(n, v);
      expect(new Set(b.map((x) => x[2])).size).toBe(6);
      const names = b.map((x) => x[1]);
      expect(names.includes('rața') && (names.includes('gâsca') || names.includes('găina'))).toBe(false);
      // what they eat: no animal eats another food of its page
      const e = eatSet(n, v);
      expect(new Set(e.map((x) => x[0])).size).toBe(6);
      expect(new Set(e.map((x) => x[3])).size).toBe(6);
      for (const [, animal] of e) {
        const eats = EAT_POOL.find((a) => a[1] === animal)?.[3] ?? [];
        const others = e.filter((x) => x[1] !== animal).map((x) => x[3]);
        const foodName: Record<string, string> = { carrot: 'morcovul', honey: 'mierea', bone: 'osul', cheese: 'cașcavalul', banana: 'banana', corn: 'porumbul', grain: 'grâul', fly: 'musca', mouse: 'șoarecele', grass: 'iarba', flower: 'floarea', fish: 'peștele', bamboo: 'bambusul', meat: 'carnea', worm: 'râma', leaves: 'frunzele', nuts: 'alunele', lettuce: 'salata', apple: 'mărul' };
        if (v > 1) for (const f of eats) expect(others, `${animal} v${v}`).not.toContain(foodName[f]);
      }
      // the rules of the first sets hold in all of them
      const foods = e.map((x) => x[3]);
      expect(e.some((x) => x[1] === 'pisica') && foods.filter((f) => f === 'peștele').length > 0 && !e.some((x) => x[1] === 'pisica' && x[3] === 'peștele')).toBe(false);
      expect(foods.includes('musca') && foods.includes('râma')).toBe(false);
      // an animal of the page is never the food of another (the mouse and the owl)
      expect(e.some((x) => foods.includes(x[1])), `eat:${n} v${v}`).toBe(false);
      expect(foods.filter((f) => ['iarba', 'frunzele', 'salata'].includes(f)).length).toBeLessThanOrEqual(1);
      // „dacă …, atunci …”: four weathers, four things; the help names the pair of the first row (set 2: the lightning of every page)
      const w = wearSet(n, v);
      expect(new Set(w.pairs.map((x) => x[0])).size).toBe(4);
      expect(new Set(w.pairs.map((x) => x[2])).size).toBe(4);
      if (v > 1 && n !== 2) expect(w.help.startsWith(`Dacă ${w.pairs[0][1]}, atunci `), w.help).toBe(true);
      if (n === 2) expect(w.pairs.some((x) => x[1] === 'fulgeră')).toBe(true);
      if (n === 3) {
        expect(w.pairs.some((x) => x[1] === 'ninge')).toBe(true);
        expect(w.pairs.some((x) => x[1] === 'plouă') && w.pairs.some((x) => x[1] === 'plouă cu soare')).toBe(false);
      }
    }
  });

  it('„Mediile de viață”: five places of the programme, eight animals, every column used, the example X in its column', () => {
    const programme = ['BALTA', 'PĂDUREA', 'DELTA DUNĂRII', 'MAREA NEAGRĂ', 'DEȘERTUL', 'POLUL NORD', 'POLUL SUD'];
    for (const t of HABITAT_TABLES) {
      expect(t.includes('BALTA') && (t.includes('DELTA DUNĂRII') || t.includes('MAREA NEAGRĂ'))).toBe(false);
      expect(new Set(t).size).toBe(5);
    }
    for (const n of [1, 2, 3]) for (const v of V30) {
      const set = habitatSet(n, v);
      expect([set.choices.length, set.rows.length]).toEqual([5, 8]);
      for (const c of set.choices) expect(programme).toContain(c.label);
      expect(new Set(set.rows.map((r) => r.answer)).size).toBe(5);
      expect(new Set(set.rows.map((r) => r.picture)).size).toBe(8);
      for (const r of set.rows) expect(HABITAT_POOL[set.choices[r.answer].label as keyof typeof HABITAT_POOL].some(([p]) => p === r.picture), r.name).toBe(true);
      // next to the delta, no wild boar, hedgehog or badger in the forest column
      if (set.choices.some((c) => c.label === 'DELTA DUNĂRII')) for (const no of ['mistrețul', 'ariciul', 'bursucul']) expect(set.rows.map((r) => r.name)).not.toContain(no);
      const key = withVariant(v, () => exploreKeySection(`habitat:${n}`))!.entries;
      set.rows.forEach((r, i) => expect(key[i].startsWith(`${r.name} – `)).toBe(true));
    }
  });

  it('the grids to circle in: twelve pictures, six to circle; the child is always among the living', () => {
    for (const item of ['water:2', 'alive:1']) for (const v of V30) {
      const grid = circleGrid(item, 60, v);
      expect(grid).toHaveLength(12);
      expect(new Set(grid.map((g) => g.picture)).size).toBe(12);
      expect(grid.filter((g) => g.yes)).toHaveLength(6);
      if (item === 'alive:1') {
        expect(grid.find((g) => g.picture === '🧒')?.yes).toBe(true);
        expect(grid.filter((g) => ['🧸', '🤖', '⛄'].includes(g.picture) && !g.yes).length).toBeGreaterThanOrEqual(1);
      }
      const key = withVariant(v, () => exploreKeySection(item))!.entries;
      expect(key[0]).toMatch(/^Se încercuiesc \(6\): /);
      for (const g of grid) expect(key[g.yes ? 0 : 1], g.name).toContain(g.name);
    }
  });

  it('„Cum cresc?”: three different lives, never two plants or two birds; „Ce urmează?” with one change at least', () => {
    for (const n of [1, 2, 3]) for (const v of V30) {
      const set = cycleSet(n, v);
      expect(set).toHaveLength(3);
      const of = set.map((c) => CYCLE_POOL.find((p) => p.cycle === c)!);
      expect(new Set(of.map((c) => c.group)).size).toBe(3);
      if (n < 3) expect(of.some((c) => c.change)).toBe(false);
      else expect(of.some((c) => c.change)).toBe(true);
      const rows = cycleLayout(n, 60, v);
      rows.forEach((r) => r.order.forEach((k, i) => expect(k).not.toBe(i)));
      expect(withVariant(v, () => exploreKeySection(`cycle:${n}`))!.entries[0]).toContain(`(${set[0].stages.map((s) => s[1]).join(', ')})`);
    }
  });

  it('„Cum sunt Pământul, Soarele și Luna?”: the right word on either side, the names of the sky with capitals', () => {
    for (const v of V30) {
      const s = spaceDescribe(v);
      expect(s.rows).toHaveLength(7);
      expect(new Set(s.rows.map((r) => r.answer)).size).toBe(2);
      for (const r of s.rows) expect(new Set(r.options).size).toBe(2);
      const key = withVariant(v, () => exploreKeySection('space:1'))!.entries;
      for (const k of key) expect(k).not.toMatch(/\b(soarelui|pământului|lunii|soare)\b/);
    }
    const pages = Array.from({ length: 40 }, (_, i) => withVariant(i + 1, () => exploreKeySection('space:1'))!.entries).flat();
    expect(pages).toContain('Pământul se învârte în jurul Soarelui');
  });
});

describe('the drawings to label', () => {
  const inside = (p: Pt, poly: Pt[]) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i].y > p.y !== poly[j].y > p.y && p.x < ((poly[j].x - poly[i].x) * (p.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x) c = !c;
    return c;
  };
  const labelItems = ['plant:1', 'plant:2', 'plant:3', 'body:1', 'body:2', 'body:3', 'water:4', 'space:4'];

  it('ten looks: every line ends on its part, the boxes on the page and apart, the bank the same words in another order', () => {
    for (const item of labelItems) {
      const looks = new Set<string>();
      for (const v of V10) {
        const { pic } = labelSheetOf(item, v);
        looks.add(JSON.stringify(pic) + labelSheetOf(item, v).draw);
        const near = (at: Pt) => pic.shapes.some((s) => ('fill' in s ? inside(at, s.pts) : s.pts.slice(1).some((q, i) => {
          const a = s.pts[i];
          const t = Math.max(0, Math.min(1, ((at.x - a.x) * (q.x - a.x) + (at.y - a.y) * (q.y - a.y)) / ((q.x - a.x) ** 2 + (q.y - a.y) ** 2)));
          return Math.hypot(at.x - (a.x + t * (q.x - a.x)), at.y - (a.y + t * (q.y - a.y))) <= s.w / 2 + 0.5;
        })));
        for (const t of pic.targets) for (const at of t.at) expect(near(at), `${item} v${v} ${t.word}`).toBe(true);
        const lay = labelLayout(item, 51, v);
        lay.boxes.forEach((a, i) => {
          expect(a.x >= 12 - 0.01 && a.x + a.w <= 198.01 && a.y > 51 + 20 && a.y + a.h <= 265.01, `${item} v${v} ${a.word}`).toBe(true);
          lay.boxes.slice(i + 1).forEach((b) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${item} v${v}: ${a.word} / ${b.word}`).toBe(true));
          for (const to of a.to) for (const b of lay.boxes) expect(to.x > b.x && to.x < b.x + b.w && to.y > b.y && to.y < b.y + b.h, `${item} v${v}: ${a.word} under ${b.word}`).toBe(false);
          // a box at the side of a narrow drawing is beside it, not on it
          if (!pic.wide) expect(a.x + a.w <= lay.ox + pic.x0 * lay.scale + 0.01 || a.x >= lay.ox + (pic.x0 + pic.w) * lay.scale - 0.01, `${item} v${v} ${a.word}`).toBe(true);
        });
        expect(lay.bank.map((b) => b.word).sort()).toEqual(lay.boxes.map((b) => b.word).sort());
        lay.bank.forEach((b, i) => expect(b.word).not.toBe(pic.targets[i].word));
        expect(withVariant(v, () => exploreKeySection(item))?.entries).toEqual(lay.boxes.map((b) => b.word));
      }
      expect(looks.size, item).toBe(10);
    }
  });

  it('the organs are never mirrored: the heart and the stomach stay on the left of the body (the right of the page)', () => {
    for (const v of V30) {
      const { pic } = labelSheetOf('body:3', v);
      for (const w of ['INIMĂ', 'STOMAC']) expect(pic.targets.find((t) => t.word === w)?.side).toBe('right');
      expect(pic.shapes).toHaveLength(labelSheetOf('body:3', 1).pic.shapes.length);
      expect(JSON.stringify(pic.shapes.map((s) => s.pts))).toBe(JSON.stringify(labelSheetOf('body:3', 1).pic.shapes.map((s) => s.pts)));
    }
  });
});

describe('the observation sheets', () => {
  it('other days to count, another question and drawing, the diary of another seed; still nothing to check', () => {
    for (const n of [1, 2, 3]) {
      const seen = new Set(V10.map((v) => JSON.stringify(n === 1 ? [obsVariant(n, v).counts, obsVariant(n, v).question, obsVariant(n, v).drawing] : n === 2 ? obsVariant(n, v).counts : obsVariant(n, v).seed)));
      expect(seen.size, `obs:${n}`).toBe(10);
      for (const v of V10) expect(withVariant(v, () => exploreKeySection(`obs:${n}`))).toBeNull();
    }
    expect(obsVariant(1, 1)).toMatchObject({ counts: ['Zile cu soare:', 'Zile cu ploaie:', 'Zile cu vânt:'], question: 'Cum a fost vremea cel mai des?', seed: null });
    for (const s of OBS_SEEDS) {
      expect(s.days[0]).toBe(1);
      expect([...s.days].sort((a, b) => a - b)).toEqual(s.days);
      expect(!!s.many, s.text).toBe(/câteva/.test(s.text));
    }
    const t = texts(build(['obs:3'], 3)[0]);
    expect(t).toContain(obsVariant(3, 3).seed!.text);
    expect(t).toContain('Ziua 1: am semănat');
  });
});

describe('„Plan de lucru” and „Ce se întâmplă dacă…?”', () => {
  it('the experiments: ten for each set, four steps in one order, two true and two false sentences with „și”, „sau”, „nu”, nothing dangerous', () => {
    const titles = [...PLAN_POOLS.flat().map((p) => p.title), planSet(1, 1).title, planSet(2, 1).title];
    expect(new Set(titles).size).toBe(titles.length);
    for (const pool of PLAN_POOLS) {
      expect(pool.length).toBeGreaterThanOrEqual(10);
      for (const p of pool) {
        expect(p.steps, p.title).toHaveLength(4);
        expect(p.statements, p.title).toHaveLength(4);
        expect(p.statements.filter(([, t]) => t), p.title).toHaveLength(2);
        const all = p.statements.map(([s]) => s).join(' ');
        for (const w of ['și', 'sau', 'nu']) expect(all, `${p.title} ${w}`).toMatch(new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'u'));
        for (const text of [p.title, ...p.steps.map((s) => s[1]), ...p.statements.map((s) => s[0]), p.draw]) {
          expect(text, text).not.toMatch(/(?<!\p{L})(foc|focul|cuțit\p{L}*|foarfec\p{L}*|chibrit\p{L}*|lumânar\p{L}*|brichet\p{L}*|oțet\p{L}*|fierbe|clor\p{L}*)(?!\p{L})/iu);
          expect(text, text).not.toMatch(/[şţŞŢ]|\s{2}/);
          expect(text, text).toMatch(/^\p{Lu}/u);
        }
      }
    }
    for (const n of [1, 2]) {
      expect(new Set(V10.map((v) => planSet(n, v).title)).size).toBe(10);
      for (const v of V10) {
        const key = withVariant(v, () => memKeySection(`plan:${n}`))!;
        const lay = planLayout(n, 0, v);
        expect(key.entries[0]).toBe(`De sus în jos: ${lay.order.map((k) => k + 1).join(', ')}`);
        lay.order.forEach((k, i) => expect(k).not.toBe(i));
      }
    }
    // the adult is named under every experiment of another variant
    expect(texts(build(['plan:1'], 2)[0]).some((t) => t.includes('împreună cu un adult'))).toBe(true);
    expect(texts(build(['plan:1'], 1)[0]).some((t) => t.includes('împreună cu un adult'))).toBe(false);
  });

  it('„Ce se întâmplă dacă…?”: five pairs and three sentences of different topics, a word of the bank that fits none of them', () => {
    expect(new Set(CAUSE_PAIRS.map((p) => p[1] + p[2])).size).toBe(CAUSE_PAIRS.length);
    for (const s of CAUSE_COMPLETE) expect(s.text.split('{}')).toHaveLength(2);
    for (const n of [1, 2]) {
      const seen = new Set<string>();
      for (const v of V30) {
        const set = causeSet(n, v);
        seen.add(JSON.stringify(set));
        expect(set.pairs).toHaveLength(5);
        expect(set.complete).toHaveLength(3);
        expect(set.bank).toHaveLength(4);
        expect(new Set(set.bank).size).toBe(4);
        for (const c of set.complete) expect(set.bank).toContain(c.answer);
        if (v > 1) {
          const tags = [...set.pairs.map((p) => CAUSE_PAIRS.find((x) => x[1] === p[1] && x[2] === p[2])![3]), ...set.complete.map((c) => CAUSE_COMPLETE.find((x) => x.text === c.text)!.tag)];
          expect(new Set(tags).size, `cause:${n} v${v}`).toBe(8);
          // no word of the bank fits a sentence but its own
          for (const c of set.complete) for (const w of set.bank) if (w !== c.answer) expect(CAUSE_COMPLETE.find((x) => x.text === c.text)!.alsoFits ?? [], `${c.text} ${w}`).not.toContain(w);
        }
        const key = withVariant(v, () => memKeySection(`cause:${n}`))!.entries;
        expect(key).toEqual([...set.pairs.map(([, a, b]) => `${a} ${b}`), ...set.complete.map((s) => s.text.replace('{}', s.answer))]);
      }
      expect(seen.size).toBe(30);
    }
  });
});

it('every set of the explore kinds is in the catalogue checks (the count of items did not change)', () => {
  expect(exploreItems()).toHaveLength(Object.values(EXPLORE_SETS).reduce((a, b) => a + b, 0));
  expect(exploreItems()).toHaveLength(75);
});
