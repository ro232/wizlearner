import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { DOT_SHAPES, dotPoints } from '@/lib/worksheet/activities';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT } from '@/lib/hints/picture-words';
import {
  CUT_SETS, EMOTIONS, LINE_NAMES, LINES_SETS, MODEL_SETS, PIXEL_COLOURS, SYMMETRY_SETS, hasSubjectVariants, isSubjectItem, symmetryFull, type CutPiece,
} from '@/lib/worksheet/subjects';
import {
  ALL_LINE_KINDS, CUT_POOLS, EN_ANIMALS, EN_COLOURS, EN_COUNTED, FACE_POOL, HABIT_POOL, HYGIENE_NO, HYGIENE_YES, JOB_TOOL_POOL, JOB_USE_POOL, ME_PROMPTS, MODEL_POOLS,
  RULE_POOL, SITUATION_POOL, SYMMETRY_POOLS,
} from '@/lib/worksheet/subjects-pools';
import {
  CUT_BOX, choiceSheet, cutLayout, cutSet, hygieneGrid, joinSheet, linesLayout, linesSet, meLayout, mePrompts, modelLayout, modelSet, subjectItems, subjectKeyExtras,
  subjectKeySection, symmetryLayout, symmetrySet,
} from '@/lib/worksheet/subjects-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Altă variantă” of Arte vizuale, Dezvoltare personală, limba engleză and „Unește punctele” (subjects-pages.ts,
 * activities.ts): every catalogue sheet of these, in every class, gives ten different sheets with variants 1…10, the first
 * one as it always was, each with its own answers; the rules of every kind hold in every variant.
 */

const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const FRAME = 51;
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const withSeed = (config: WorksheetConfig, v: number): WorksheetConfig => (v > 1 ? { ...config, variantSeed: v } : config);
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const ITEMS = subjectItems();
const MINE = (item: string) => isSubjectItem(item) || item === 'dots:fish' || item === 'dots:boat';

/** Pictures of the words a child names otherwise or misreads (picture-words.ts): never drawn by the new pools. */
const FLAGGED_PICTURES = ['🎹', '🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🌊', '🧽', '🪮'];

describe('every catalogue sheet of this area, in every class: ten different sheets', () => {
  const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) })))
    .filter((x): x is typeof x & { config: WorksheetConfig } => !!x.config && x.config.category === 'games' && x.config.selectedItems.length > 0 && x.config.selectedItems.every(MINE));

  it('the area has its sheets (the 51 combinations of the audit but the two reading evaluations and the math table)', () => {
    expect(entries.length).toBeGreaterThanOrEqual(48);
    for (const { config } of entries) for (const item of config.selectedItems) expect(hasVariants(item), item).toBe(true);
  });

  for (const { e, level, config } of entries) {
    it(`${e.id} (${level})`, () => {
      const seen = new Set<string>();
      const first = buildWorksheetPages(config, 'full');
      for (const v of VARIANTS) {
        const cfg = withSeed({ ...config, mathAnswers: true }, v);
        const pages = buildWorksheetPages(cfg, 'full');
        expect(pages.length, `${e.id} ${v}`).toBeGreaterThan(0);
        if (v === 1) expect(JSON.stringify(buildWorksheetPages(withSeed(config, 1), 'full'))).toBe(JSON.stringify(first));
        seen.add(hash(pages[0]));
        pages.forEach((p, i) => {
          expect(opsOutside(p, AREA), `${e.id} ${level} v${v} page ${i + 1}`).toEqual([]);
          expect(textOverlaps(p), `${e.id} ${level} v${v} page ${i + 1}`).toEqual([]);
        });
        for (const t of pages.flatMap(texts)) expect(t).not.toMatch(/[şţŞŢ]/);
        // the answers of this variant, on the answers page
        for (const item of config.selectedItems) {
          const key = gameKeySection(cfg, item);
          if (!key) continue;
          const printed = pages.slice(1).flatMap(texts).join('\n');
          expect(printed, `${item} v${v}`).toContain(key.title);
          expect(withVariant(v, () => subjectKeySection(item, level === 'presc')) ?? key).toEqual(key);
        }
      }
      expect(seen.size, `${e.id} ${level}`).toBe(10);
    }, 60_000);
  }
});

describe('the items', () => {
  it('every subject item has variants; the first variant of every function is the sheet as it was', () => {
    for (const i of ITEMS) {
      expect(hasSubjectVariants(i), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
    }
    for (const no of ['sym:5', 'model:5', 'en:4', 'me:2', 'en:0', 'plan:1']) expect(hasSubjectVariants(no), no).toBe(false);
    for (let n = 1; n <= 4; n++) {
      expect(symmetrySet(n, 1)).toBe(SYMMETRY_SETS[n - 1]);
      expect(modelSet(n, 1)).toBe(MODEL_SETS[n - 1]);
    }
    for (let n = 1; n <= 2; n++) {
      expect(cutSet(n, 1)).toBe(CUT_SETS[n - 1]);
      expect(linesSet(n, 1)).toBe(LINES_SETS[n - 1]);
    }
    expect(mePrompts(1)).toEqual(['Culoarea mea preferată', 'Jucăria mea preferată', 'Mâncarea mea preferată', 'Animalul meu preferat']);
  });

  it('every item alone: ten different first pages, the same page for the same variant', () => {
    for (const item of ITEMS) {
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const a = buildWorksheetPages(withSeed(games([item]), v), 'full')[0];
        if (v % 4 === 2) expect(hash(buildWorksheetPages(withSeed(games([item]), v), 'full')[0])).toBe(hash(a));
        seen.add(hash(a));
      }
      expect(seen.size, item).toBe(10);
    }
  }, 120_000);
});

describe('Arte vizuale', () => {
  it('„Simetrie”: ten different pictures of each size, symmetric, in the palette; the page colours the left half only; the answers draw the whole picture', () => {
    SYMMETRY_POOLS.forEach((pool, k) => {
      const base = SYMMETRY_SETS[k];
      const names = [base.name, ...pool.map((s) => s.name)];
      expect(new Set(names).size, `set ${k + 1}`).toBe(names.length);
      expect(pool.length).toBeGreaterThanOrEqual(9);
      const drawn = new Set([base, ...pool].map((s) => s.half.join('/')));
      expect(drawn.size).toBe(pool.length + 1);
      for (const set of pool) {
        expect(set.half).toHaveLength(base.half.length);
        const full = symmetryFull(set);
        for (const row of full) {
          expect(row, set.name).toHaveLength(base.half[0].length * 2);
          expect(row).toBe([...row].reverse().join(''));
          for (const ch of row) expect(ch === '.' || ch in PIXEL_COLOURS, `${set.name} ${ch}`).toBe(true);
        }
        // every row and column has something to colour or is next to one: no empty band at the top or the bottom
        expect(full[0].replace(/\./g, '').length, set.name).toBeGreaterThan(0);
        expect(full[full.length - 1].replace(/\./g, '').length, set.name).toBeGreaterThan(0);
        const cells = set.half.join('').replace(/\./g, '').length;
        const baseCells = base.half.join('').replace(/\./g, '').length;
        expect(cells / baseCells, set.name).toBeGreaterThan(0.6);
        expect(cells / baseCells, set.name).toBeLessThan(1.5);
      }
    });
    for (let n = 1; n <= 4; n++) for (const v of VARIANTS) {
      const set = symmetrySet(n, v);
      const g = symmetryLayout(n, FRAME, v);
      const p = buildWorksheetPages(withSeed(games([`sym:${n}`]), v), 'full')[0];
      const cells = flattenOps(p.ops).filter((o) => o.t === 'rect' && o.w === g.cell && o.h === g.cell);
      const right = cells.filter((o) => o.t === 'rect' && o.x >= g.x0 + (g.cols / 2) * g.cell - 0.01 && o.fill !== '#ffffff');
      const left = cells.filter((o) => o.t === 'rect' && o.x < g.x0 + (g.cols / 2) * g.cell - 0.01 && o.fill !== '#ffffff');
      expect(right, `${n} ${v}`).toEqual([]);
      expect(left.length, `${n} ${v}`).toBe(set.half.join('').replace(/\./g, '').length);
      expect(texts(p)).toContain(`Simetrie: ${set.name}`);
      const key = gameKeySection(withSeed(games([`sym:${n}`]), v), `sym:${n}`)!;
      expect(key.entries).toEqual([`Desenul complet (${set.name}) este mai jos.`]);
      expect(withVariant(v, () => subjectKeyExtras([`sym:${n}`]))).toHaveLength(1);
    }
  });

  it('„Desenează după model”: the drawings stay on the dots, as many dots and about as many strokes as the first one', () => {
    MODEL_POOLS.forEach((pool, k) => {
      const base = MODEL_SETS[k];
      const strokes = (s: typeof base) => s.lines.reduce((t, pl) => t + pl.length - 1, 0);
      expect(new Set([base.name, ...pool.map((s) => s.name)]).size).toBe(pool.length + 1);
      expect(pool.length).toBeGreaterThanOrEqual(9);
      for (const set of pool) {
        expect(set.dots, set.name).toBe(base.dots);
        for (const pl of set.lines) {
          expect(pl.length, set.name).toBeGreaterThanOrEqual(2);
          for (const [c, r] of pl) expect(Number.isInteger(c) && Number.isInteger(r) && c >= 0 && c < set.dots && r >= 0 && r < set.dots, `${set.name} ${c},${r}`).toBe(true);
          for (let i = 1; i < pl.length; i++) expect(pl[i], set.name).not.toEqual(pl[i - 1]);
        }
        // grădiniță (model:4, lot 7): a square, a triangle — 3 long strokes at least
        expect(strokes(set), set.name).toBeGreaterThanOrEqual(k === 3 ? 3 : 5);
        expect(strokes(set), set.name).toBeLessThanOrEqual(strokes(base) + 3);
      }
    });
    for (let n = 1; n <= 4; n++) for (const v of VARIANTS) {
      const { model, copy } = modelLayout(n, FRAME, v);
      expect(model.y0 + (model.dots - 1) * model.step).toBeLessThan(copy.y0 - 8);
      expect(copy.y0 + (copy.dots - 1) * copy.step).toBeLessThanOrEqual(297 - 12 - 20 - 4);
    }
  });

  it('„Decupează și lipește”: each piece fits the picture, the pieces fit under the cut line without touching, every piece glued on another has its place inside it', () => {
    const inside = (q: CutPiece, p: CutPiece) => {
      const pts = q.shape === 'circle'
        ? Array.from({ length: 16 }, (_, i) => ({ x: q.x + (q.w / 2) * Math.cos((i / 16) * Math.PI * 2), y: q.y + (q.h / 2) * Math.sin((i / 16) * Math.PI * 2) }))
        : q.shape === 'tri' ? [{ x: q.x + q.w / 2, y: q.y }, { x: q.x, y: q.y + q.h }, { x: q.x + q.w, y: q.y + q.h }]
          : [{ x: q.x, y: q.y }, { x: q.x + q.w, y: q.y }, { x: q.x, y: q.y + q.h }, { x: q.x + q.w, y: q.y + q.h }];
      return pts.every(({ x, y }) => {
        if (p.shape === 'rect') return x >= p.x - 1e-6 && x <= p.x + p.w + 1e-6 && y >= p.y - 1e-6 && y <= p.y + p.h + 1e-6;
        if (p.shape === 'circle') return Math.hypot(x - p.x, y - p.y) <= p.w / 2 + 1e-6;
        const t = (y - p.y) / p.h;
        return t >= 0 && t <= 1 && Math.abs(x - (p.x + p.w / 2)) <= (t * p.w) / 2 + 1e-6;
      });
    };
    const box = (p: CutPiece) => (p.shape === 'circle' ? { x0: p.x - p.w / 2, y0: p.y - p.h / 2, x1: p.x + p.w / 2, y1: p.y + p.h / 2 } : { x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h });
    CUT_POOLS.forEach((pool, k) => {
      expect(new Set([CUT_SETS[k].name, ...pool.map((s) => s.name)]).size).toBe(pool.length + 1);
      expect(pool.length).toBeGreaterThanOrEqual(9);
      for (const set of pool) {
        expect(set.pieces, set.name).toHaveLength(CUT_SETS[k].pieces.length);
        expect(new Set(set.pieces.map((p) => p.name)).size, set.name).toBe(set.pieces.length);
        for (const p of set.pieces) {
          const b = box(p);
          expect(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= CUT_BOX.w && b.y1 <= CUT_BOX.h, `${set.name} ${p.name}`).toBe(true);
          expect(Math.min(p.w, p.h), `${set.name} ${p.name}`).toBeGreaterThanOrEqual(6);
          // a piece whose box is in another's box gets its place drawn on it: the place must be on the piece itself
          for (const q of set.pieces) {
            if (q === p) continue;
            const a = box(q);
            if (a.x0 >= b.x0 && a.y0 >= b.y0 && a.x1 <= b.x1 && a.y1 <= b.y1) expect(inside(q, p), `${set.name}: ${q.name} on ${p.name}`).toBe(true);
          }
        }
      }
    });
    for (let n = 1; n <= 2; n++) for (const v of VARIANTS) {
      const lay = cutLayout(n, FRAME, v);
      expect(lay.places.map((p) => p.piece)).toEqual(cutSet(n, v).pieces);
      const area = (pl: (typeof lay.places)[number]) => ({ x0: pl.x - 2 * 2.2, y0: pl.y - 2 * 2.2, x1: pl.x + pl.piece.w + 2 * 2.2, y1: pl.y + pl.piece.h + 2 });
      lay.places.forEach((a, i) => {
        const A = area(a);
        expect(A.y0, `${n} ${v} ${a.piece.name}`).toBeGreaterThan(lay.cutY + 6);
        expect(A.x0 >= 12 - 5 && A.x1 <= 210 - 12 + 5 && A.y1 <= 297 - 12 - 20, `${n} ${v} ${a.piece.name}`).toBe(true);
        lay.places.slice(i + 1).forEach((b) => {
          const B = area(b);
          expect(A.x1 <= B.x0 || B.x1 <= A.x0 || A.y1 <= B.y0 || B.y1 <= A.y0, `${n} ${v} ${a.piece.name} / ${b.piece.name}`).toBe(true);
        });
      });
    }
  });

  it('„Linii și puncte”: the same shape, as many stripes, all different kinds, each with its name', () => {
    expect(new Set(ALL_LINE_KINDS).size).toBe(ALL_LINE_KINDS.length);
    for (const k of ALL_LINE_KINDS) expect(LINE_NAMES[k], k).toBeTruthy();
    for (let n = 1; n <= 2; n++) {
      const sets = new Set<string>();
      for (const v of VARIANTS) {
        const set = linesSet(n, v);
        expect(set.shape).toBe(LINES_SETS[n - 1].shape);
        expect(set.stripes).toHaveLength(LINES_SETS[n - 1].stripes.length);
        expect(new Set(set.stripes).size).toBe(set.stripes.length);
        // the narrow tip of the fir tree: a fine pattern as its example
        if (set.shape === 'tree') expect(['circles', 'crosses', 'loops', 'grid']).not.toContain(set.stripes[0]);
        sets.add(set.stripes.join());
        const lay = linesLayout(n, FRAME, v);
        lay.bands.forEach((b, i) => {
          expect(b.y1 - b.y0).toBeGreaterThan(20);
          if (i > 0) expect(b.y0).toBeCloseTo(lay.bands[i - 1].y1, 6);
        });
        const p = buildWorksheetPages(withSeed(games([`lines:${n}`]), v), 'full')[0];
        for (const k of set.stripes) expect(texts(p)).toContain(LINE_NAMES[k]);
        // the first stripe has its example drawn: some orange marks inside the shape
        expect(flattenOps(p.ops).filter((o) => (o.t === 'path' && o.stroke === '#E8913A') || (o.t === 'circle' && (o.fill === '#E8913A' || o.stroke === '#E8913A'))).length, `${n} ${v}`).toBeGreaterThan(0);
      }
      expect(sets.size).toBe(10);
    }
  });
});

describe('Dezvoltare personală', () => {
  it('the rows: as many of each answer as the first sheet, different pictures, the example on the right box, the answers from the same rows', () => {
    const counts: Record<string, number[]> = { 'feel:1': [2, 2, 2, 2], 'feel:2': [2, 2, 2, 2], 'habit:1': [4, 4], 'rules:1': [5, 3] };
    for (const [item, want] of Object.entries(counts)) for (const v of VARIANTS) {
      const sheet = choiceSheet(item, v);
      expect(sheet.rows).toHaveLength(8);
      expect(want.map((_, a) => sheet.rows.filter((r) => r.answer === a).length), `${item} ${v}`).toEqual(want);
      expect(new Set(sheet.rows.map((r) => r.picture)).size, `${item} ${v}`).toBe(8);
      expect(new Set(sheet.rows.map((r) => r.sentence ?? r.picture)).size).toBe(8);
      // never three rows with the same answer one after the other
      sheet.rows.forEach((r, i) => i > 1 && expect(r.answer === sheet.rows[i - 1].answer && r.answer === sheet.rows[i - 2].answer, `${item} ${v}`).toBe(false));
      const key = gameKeySection(withSeed(games([item]), v), item)!;
      key.entries.forEach((e, i) => expect(e.endsWith(sheet.choices[sheet.rows[i].answer].label.toLocaleLowerCase('ro')), `${item} ${v} ${e}`).toBe(true));
    }
    for (const e of [0, 1, 2, 3]) {
      expect(FACE_POOL.filter((f) => f[1] === e).length).toBeGreaterThanOrEqual(2);
      expect(SITUATION_POOL.filter((s) => s[2] === e).length).toBeGreaterThanOrEqual(5);
    }
    expect(EMOTIONS).toHaveLength(4);
    expect(HABIT_POOL.filter((h) => h[2]).length).toBeGreaterThanOrEqual(10);
    expect(HABIT_POOL.filter((h) => !h[2]).length).toBeGreaterThanOrEqual(10);
    expect(RULE_POOL.filter((h) => h[2]).length).toBeGreaterThanOrEqual(10);
    expect(RULE_POOL.filter((h) => !h[2]).length).toBeGreaterThanOrEqual(6);
    // every picture once in its pool, every sentence ends with a full stop
    for (const pool of [SITUATION_POOL.map((s) => [s[0], s[1]]), HABIT_POOL.map((s) => [s[0], s[1]]), RULE_POOL.map((s) => [s[0], s[1]])]) {
      expect(new Set(pool.map((p) => p[0])).size).toBe(pool.length);
      for (const [, t] of pool) expect(t, t).toMatch(/^[A-ZĂÎÂȘȚ].*[.!]$/u);
    }
    // the names in the situations: one child each
    const names = SITUATION_POOL.map((s) => s[1].match(/(?<!\p{L})(Maria|Andrei|Victor|Sara|Mihai|Irina|Matei|Ioana|Luca|Sofia|David|Rareș|Ilinc|Dan|Elena|Alin|Bianca|Paul|Nicu|Radu|Anei|Ștefan|Cristi|Lia|Gabriel)/u)?.[1]);
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it('„Obiectele de igienă”: six to circle among six others, never the first picture, all different, the answers name them', () => {
    const seen = new Set<string>();
    for (const v of VARIANTS) {
      const grid = hygieneGrid(FRAME + 2, v);
      expect(grid).toHaveLength(12);
      expect(grid.filter((p) => p.yes)).toHaveLength(6);
      expect(grid[0].yes).toBe(false);
      expect(new Set(grid.map((p) => p.picture)).size).toBe(12);
      if (v > 1) for (const p of grid) expect(FLAGGED_PICTURES, p.picture).not.toContain(p.picture);
      const key = gameKeySection(withSeed(games(['hyg:1']), v), 'hyg:1')!;
      expect(key.entries[0]).toBe(`Se încercuiesc (6): ${grid.filter((p) => p.yes).map((p) => p.name).join(', ')}.`);
      seen.add(grid.map((p) => p.picture).join(''));
    }
    expect(seen.size).toBe(10);
    expect(new Set([...HYGIENE_YES, ...HYGIENE_NO].map((p) => p[0])).size).toBe(HYGIENE_YES.length + HYGIENE_NO.length);
  });

  it('„Despre mine”: four different prompts, the boxes never on each other', () => {
    const seen = new Set<string>();
    expect(new Set(ME_PROMPTS).size).toBe(ME_PROMPTS.length);
    for (const v of VARIANTS) {
      const prompts = mePrompts(v);
      expect(new Set(prompts).size).toBe(4);
      seen.add(prompts.join('|'));
      const lay = meLayout(FRAME, v);
      expect(lay.boxes.map((b) => b.label)).toEqual(prompts);
      const boxes = [lay.portrait, ...lay.facts, ...lay.boxes];
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)));
    }
    expect(seen.size).toBe(10);
  });

  it('the jobs: six jobs, each with one of its own tools or uses, no second person, no cook on the other variants', () => {
    for (const item of ['job:1', 'jobuse:1']) for (const v of VARIANTS) {
      const { sheet, order } = joinSheet(item, v);
      expect(sheet.left).toHaveLength(6);
      expect(new Set(sheet.left.map((l) => l.picture)).size).toBe(6);
      expect(new Set(sheet.right.map((r) => r.picture)).size).toBe(6);
      order.forEach((k, i) => expect(k).not.toBe(i));
      if (v > 1) {
        expect(sheet.left.map((l) => l.picture)).not.toContain('🧑‍🍳');
        const pool = item === 'job:1' ? JOB_TOOL_POOL.map((j) => ({ job: j.job, pics: j.tools.map((t) => t[0]) })) : JOB_USE_POOL.map((j) => ({ job: j.job, pics: j.uses.map((u) => u[1]) }));
        sheet.left.forEach((l, i) => expect(pool.find((j) => j.job === l.caption)!.pics, `${item} ${v}`).toContain(sheet.right[i].picture));
      }
      expect(gameKeySection(withSeed(games([item]), v), item)!.entries).toEqual(sheet.names);
    }
    // a tool or a use belongs to one job only
    for (const pics of [JOB_TOOL_POOL.flatMap((j) => j.tools.map((t) => t[0])), JOB_USE_POOL.flatMap((j) => j.uses.map((u) => u[1]))]) expect(new Set(pics).size).toBe(pics.length);
  });
});

describe('Limba engleză', () => {
  it('six pictures and six words, different every variant; the answers pair them', () => {
    for (const item of ['en:1', 'en:2', 'en:3']) {
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const { sheet, order } = joinSheet(item, v);
        expect(sheet.left).toHaveLength(6);
        expect(new Set(sheet.right.map((r) => r.word)).size).toBe(6);
        order.forEach((k, i) => expect(k).not.toBe(i));
        expect(gameKeySection(withSeed(games([item]), v), item)!.entries).toEqual(sheet.names);
        seen.add(sheet.right.map((r) => r.word).join() + order.join());
        if (item === 'en:3') {
          const counts = sheet.left.map((l) => l.count!);
          expect([...counts].sort((a, b) => a - b)).toEqual(counts);
          for (const c of counts) expect(c >= 1 && c <= 10).toBe(true);
          expect(new Set(counts).size).toBe(6);
        } else expect(new Set(sheet.left.map((l) => l.picture)).size).toBe(6);
      }
      expect(seen.size, item).toBe(10);
    }
    expect(new Set(EN_ANIMALS.map((a) => a[1])).size).toBe(EN_ANIMALS.length);
    expect(EN_ANIMALS.map((a) => a[1])).not.toContain('bird');
    for (const c of EN_COLOURS) expect(c.pictures.length, c.word).toBeGreaterThan(0);
    expect(new Set(EN_COLOURS.flatMap((c) => c.pictures)).size).toBe(EN_COLOURS.flatMap((c) => c.pictures).length);
  });
});

describe('the pictures and the words of the pools', () => {
  it('every picture is in the icon set, none of the flagged ones, the words written with ș ț', () => {
    const pictures = [
      ...FACE_POOL.map((f) => f[0]), ...SITUATION_POOL.map((s) => s[0]), ...HABIT_POOL.map((h) => h[0]), ...RULE_POOL.map((r) => r[0]), ...HYGIENE_YES.map((h) => h[0]), ...HYGIENE_NO.map((h) => h[0]),
      ...JOB_TOOL_POOL.flatMap((j) => [j.person, ...j.tools.map((t) => t[0])]), ...JOB_USE_POOL.flatMap((j) => [j.person, ...j.uses.map((u) => u[1])]),
      ...EN_ANIMALS.map((a) => a[0]), ...EN_COLOURS.flatMap((c) => c.pictures), ...EN_COUNTED,
    ];
    for (const p of pictures) {
      expect(hasIcon(p), p).toBe(true);
      expect(FLAGGED_PICTURES, p).not.toContain(p);
    }
    const words = [
      ...SITUATION_POOL.map((s) => s[1]), ...HABIT_POOL.map((h) => h[1]), ...RULE_POOL.map((r) => r[1]), ...ME_PROMPTS, ...HYGIENE_YES.map((h) => h[1]), ...HYGIENE_NO.map((h) => h[1]),
      ...JOB_TOOL_POOL.flatMap((j) => [j.job, ...j.tools.map((t) => t[1])]), ...JOB_USE_POOL.flatMap((j) => [j.job, ...j.uses.map((u) => u[0])]),
      ...EN_ANIMALS.map((a) => a[2]), ...EN_COLOURS.map((c) => c.ro),
      ...SYMMETRY_POOLS.flat().map((s) => s.name), ...MODEL_POOLS.flat().map((s) => s.name), ...CUT_POOLS.flat().flatMap((s) => [s.name, s.title, ...s.pieces.map((p) => p.name)]),
    ];
    for (const w of words) {
      expect(w).not.toMatch(/[şţŞŢ]/);
      for (const left of Object.keys(LEFT_OUT)) expect(w.split(/[\s,.]+/), `${w} / ${left}`).not.toContain(left);
    }
  });
});

describe('„Unește punctele”', () => {
  it('every shape: ten different numberings with variants 1…10, the same outline', () => {
    for (const shape of DOT_SHAPES) {
      const base = dotPoints(shape, 1).map((p) => `${p.x},${p.y}`).sort().join(' ');
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const pts = dotPoints(shape, v);
        expect(pts.map((p) => `${p.x},${p.y}`).sort().join(' '), `${shape} ${v}`).toBe(base);
        seen.add(pts.map((p) => `${p.x},${p.y}`).join(' '));
      }
      expect(seen.size, shape).toBe(10);
      // the variants past the first ten keep their own draw, and stay on the outline
      for (const v of [11, 25, 40, 1000]) expect(dotPoints(shape, v).map((p) => `${p.x},${p.y}`).sort().join(' ')).toBe(base);
    }
  });
});
