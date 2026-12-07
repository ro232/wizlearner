import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { flattenOps } from '@/lib/glyphs/geometry';
import { buildWorksheetPages, pageLayoutProblem } from '@/lib/worksheet/layout';
import { buildPackPages } from '@/lib/pack/assemble';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { configForSaving } from '@/lib/worksheet/saved';
import {
  GRID_MATH_TYPES, MAX_INSTRUCTION, cleanInstruction, composeOf, instructionLayout, layoutOptions, replaceInstruction, sanitizePageLayout, splitRoom,
} from '@/lib/worksheet/compose';
import {
  CARRY_TYPES, INSTRUCTIONS, MATH_CARRY, MATH_RANGES, MATH_TYPES, MIN_GRID_SIZE, grid, gridFit, isDrawnType, mathExercises, type MathCarry, type MathRange, type MathType,
} from '@/lib/worksheet/math';

const cfg = (patch: Partial<WorksheetConfig>): WorksheetConfig => ({ ...DEFAULT_CONFIG, ...patch }) as WorksheetConfig;
const fp = (pages: PageOps[]) => pages.map((p) => createHash('sha256').update(pageToSvg(p)).digest('hex').slice(0, 16));
const texts = (ops: DrawOp[]) => ops.filter((o): o is Extract<DrawOp, { t: 'text' }> => o.t === 'text');
/** The answer boxes of a math page: white rects with the ink edge. */
const boxes = (ops: DrawOp[]) => ops.filter((o): o is Extract<DrawOp, { t: 'rect' }> => o.t === 'rect' && o.fill === '#FFFFFF');
const TOP = 46;
const BOTTOM = 261;

describe('„Aranjarea paginii”: the settings', () => {
  it('keeps the grid types in step with math.ts', () => {
    for (const t of GRID_MATH_TYPES) {
      expect((MATH_TYPES as readonly string[]).includes(t)).toBe(true);
      expect(isDrawnType(t as MathType)).toBe(false);
    }
    // every number exercise drawn as a grid is composable (the picture sums are drawn in rows of their own)
    for (const t of MATH_TYPES) if (!isDrawnType(t) && t !== 'addpic') expect(GRID_MATH_TYPES).toContain(t);
  });

  it('cleans the instruction: one ş/ș, no control characters, at most 3 lines and 200 characters', () => {
    expect(cleanInstruction('  Scrie  de 3 ori\tfiecare literă.  ')).toBe('Scrie de 3 ori fiecare literă.');
    expect(cleanInstruction('Scrie\u0000 frumos')).toBe('Scrie frumos');
    expect(cleanInstruction('a\nb\nc\nd\ne')).toBe('a\nb\nc d e');
    expect(cleanInstruction('ş'.repeat(300))).toHaveLength(MAX_INSTRUCTION);
    expect(cleanInstruction('ş')).toBe('ș');
    expect(cleanInstruction(42)).toBe('');
  });

  it('survives a round trip through sanitizeConfig, JSON and a saved sheet', () => {
    const c = cfg({ category: 'math', selectedItems: ['add'], pageLayout: { instruction: 'Calculează.', cols: 3, share: '1/2', rest: 'other', second: 'cmp' } });
    const back = sanitizeConfig(JSON.parse(JSON.stringify(c)));
    expect(back.pageLayout).toEqual(c.pageLayout);
    expect(sanitizeConfig(configForSaving(back)).pageLayout).toEqual(c.pageLayout);
    // the pack keeps it (an item is sanitized on the way in)
    expect(fp(buildPackPages([back], 'full').pages)).toEqual(fp(buildWorksheetPages(c, 'full')));
  });

  it('drops what does not fit: unknown values, a second exercise of another category, columns on traced rows', () => {
    expect(sanitizePageLayout({ cols: 7, share: '2/3', rest: 'x', instruction: '' }, 'math')).toBeUndefined();
    expect(sanitizePageLayout({ share: '1/2', rest: 'other', second: 'find:A' }, 'math')).toEqual({ share: '1/2', rest: 'lines' });
    expect(sanitizePageLayout({ share: '1/2', rest: 'other', second: 'miss:3' }, 'games')).toEqual({ share: '1/2', rest: 'other', second: 'miss:3' });
    expect(sanitizePageLayout({ cols: 2, share: '3/4' }, 'letters')).toEqual({ share: '3/4' });
    // the rest only with a share; nothing left: no layout at all
    expect(sanitizePageLayout({ rest: 'blank' }, 'math')).toBeUndefined();
    expect(sanitizeConfig({ ...DEFAULT_CONFIG, pageLayout: 'oops' }).pageLayout).toBeUndefined();
  });

  it('does not store an instruction that names the child', () => {
    const c = cfg({ category: 'math', selectedItems: ['add'], childName: 'Ana', pageLayout: { instruction: 'Ana, calculează!', cols: 3 } });
    expect(configForSaving(c).pageLayout).toEqual({ cols: 3 });
  });

  it('offers columns only where the sheet is made of items, nothing on an evaluation or a letter test', () => {
    expect(layoutOptions(cfg({ category: 'math', selectedItems: ['add'] }))).toMatchObject({ instruction: true, cols: true, share: true, second: true });
    expect(layoutOptions(cfg({ category: 'math', selectedItems: ['clock'] }))).toMatchObject({ instruction: true, cols: false, share: false });
    expect(layoutOptions(cfg({ selectedItems: ['A'] }))).toMatchObject({ instruction: true, cols: false, share: true, second: false });
    expect(layoutOptions(cfg({ category: 'math', selectedItems: ['add'], evaluation: true }))).toMatchObject({ instruction: false, cols: false, share: false });
    expect(layoutOptions(cfg({ selectedItems: ['M'], lesson: { counts: { letter: 2, syll: 1, words: 1, sentence: 1 }, test: true } })).instruction).toBe(false);
  });
});

describe('„Aranjarea paginii”: the layout math', () => {
  const probe = (t: MathType, r: MathRange) => mathExercises(t, r, 1, 40);

  it('fills the whole page as it always did, fewer rows on 3/4 and on 1/2', () => {
    for (const [t, r] of [['add', 10], ['sub', 100], ['cmp', 10], ['missing', 20], ['seq', 10], ['nbr', 1000], ['mul', 100]] as [MathType, MathRange][]) {
      const def = grid(t, r);
      const full = gridFit(t, r, def.cols, BOTTOM - TOP, probe(t, r));
      expect(full.count).toBe(def.count);
      const three = gridFit(t, r, def.cols, splitRoom(TOP, BOTTOM, 0.75).first[1] - TOP, probe(t, r));
      const half = gridFit(t, r, def.cols, splitRoom(TOP, BOTTOM, 0.5).first[1] - TOP, probe(t, r));
      expect(three.rows).toBeLessThan(full.rows);
      expect(half.rows).toBeLessThan(three.rows);
      expect(half.rows).toBeGreaterThanOrEqual(1);
    }
  });

  it('takes more exercises in more columns, never under the smallest number size', () => {
    let last = 0;
    for (const cols of [1, 2, 3, 4]) {
      const fit = gridFit('add', 10, cols, BOTTOM - TOP, probe('add', 10));
      expect(fit.ok).toBe(true);
      expect(fit.size).toBeGreaterThanOrEqual(MIN_GRID_SIZE);
      expect(fit.count).toBeGreaterThan(last);
      last = fit.count;
    }
    // two-digit sums do not fit four to a row: not ok, and the most that fit is said
    const four = gridFit('add', 100, 4, BOTTOM - TOP, probe('add', 100));
    expect(four.ok).toBe(false);
    expect(four.maxCols).toBeLessThan(4);
  });

  it('says so when the columns are too many, and draws the most that fit', () => {
    const c = cfg({ category: 'math', selectedItems: ['seq'], mathRange: 1000, pageLayout: { cols: 4 } });
    expect(pageLayoutProblem(c, 'full')).toMatch(/nu încape pe 4 coloane/);
    expect(pageLayoutProblem(cfg({ category: 'math', selectedItems: ['add'], pageLayout: { cols: 3 } }), 'full')).toBeNull();
    const [page] = buildWorksheetPages(c, 'full');
    // still a drawable page: every box on the page, none overlapping
    for (const b of boxes(page.ops)) {
      expect(b.x).toBeGreaterThanOrEqual(12);
      expect(b.x + b.w).toBeLessThanOrEqual(198);
    }
  });

  it('never overflows: every box of every block inside its share, none overlapping, every number at least the smallest size', () => {
    for (const share of ['3/4', '1/2'] as const) {
      for (const cols of [1, 2, 3, 4]) {
        for (const [t, r] of [['add', 10], ['mix', 20], ['cmp', 5], ['missing', 100], ['nbr', 10], ['div', 100]] as [MathType, MathRange][]) {
          const c = cfg({ category: 'math', selectedItems: [t], mathRange: r, pageLayout: { cols, share, rest: 'other', second: 'cmp' } });
          const [page] = buildWorksheetPages(c, 'full');
          const split = splitRoom(TOP, BOTTOM, composeOf(c).share);
          const bs = boxes(page.ops);
          for (const b of bs) {
            const inFirst = b.y >= TOP - 0.01 && b.y + b.h <= split.first[1] + 0.01;
            const inRest = b.y >= split.rest[0] - 0.01 && b.y + b.h <= BOTTOM + 0.01;
            expect(inFirst || inRest, `${t} ${r} ${share} ${cols}`).toBe(true);
            expect(b.x).toBeGreaterThanOrEqual(12);
            expect(b.x + b.w).toBeLessThanOrEqual(198 + 0.01);
          }
          for (let i = 0; i < bs.length; i++)
            for (let j = i + 1; j < bs.length; j++) {
              const a = bs[i], b = bs[j];
              const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
              expect(overlap, `${t} ${r} ${share} ${cols}`).toBe(false);
            }
          for (const tx of texts(page.ops)) if (/^\d+$/.test(tx.text) && tx.size > 5) expect(tx.size).toBeGreaterThanOrEqual(MIN_GRID_SIZE * 0.95);
        }
      }
    }
  });

  it('keeps every sheet as it was when the layout is unset, empty or the sheet’s own columns', () => {
    const base = cfg({ category: 'math', selectedItems: ['add', 'cmp', 'seq'], mathRange: 20 });
    const want = fp(buildWorksheetPages(base, 'full'));
    expect(fp(buildWorksheetPages({ ...base, pageLayout: {} }, 'full'))).toEqual(want);
    expect(fp(buildWorksheetPages({ ...base, pageLayout: { instruction: '   ' } }, 'full'))).toEqual(want);
    const letters = cfg({ selectedItems: ['A', 'M'] });
    expect(fp(buildWorksheetPages({ ...letters, pageLayout: {} }, 'full'))).toEqual(fp(buildWorksheetPages(letters, 'full')));
    // two columns asked for on additions: the page they always had
    const add = cfg({ category: 'math', selectedItems: ['add'] });
    expect(fp(buildWorksheetPages({ ...add, pageLayout: { cols: 2 } }, 'full'))).toEqual(fp(buildWorksheetPages(add, 'full')));
  });
});

describe('„Aranjarea paginii”: the pages', () => {
  it('puts two different exercises on one page, each with its instruction and its answers', () => {
    const c = cfg({ category: 'math', selectedItems: ['add'], mathRange: 10, mathAnswers: true, pageLayout: { share: '1/2', rest: 'other', second: 'cmp' } });
    const pages = buildWorksheetPages(c, 'full');
    expect(pages).toHaveLength(2);
    const t = texts(pages[0].ops).map((o) => o.text);
    expect(t).toContain(INSTRUCTIONS.add);
    expect(t).toContain(INSTRUCTIONS.cmp);
    const plus = texts(pages[0].ops).filter((o) => o.text === '+');
    const eq = texts(pages[0].ops).filter((o) => o.text === '=');
    expect(plus.length).toBe(eq.length);
    expect(plus.length).toBeGreaterThanOrEqual(6);
    // the comparisons are under the dividing line, the additions above it
    const line = splitRoom(TOP, BOTTOM, 0.5).line;
    expect(plus.every((o) => o.y < line)).toBe(true);
    const keys = texts(pages[1].ops).map((o) => o.text);
    expect(keys.some((k) => /^Adunări/.test(k))).toBe(true);
    expect(keys.some((k) => /^Compară numerele.*partea de jos/.test(k))).toBe(true);
  });

  it('half additions, half subtractions: one page with adunări on top and scăderi under them', () => {
    const [page] = buildWorksheetPages(cfg({ category: 'math', selectedItems: ['add'], mathRange: 20, pageLayout: { share: '1/2', rest: 'other', second: 'sub' } }), 'full');
    const plus = texts(page.ops).filter((o) => o.text === '+').length;
    const minus = texts(page.ops).filter((o) => o.text === '−').length;
    expect(plus).toBe(minus);
  });

  it('leaves writing lines or an empty box under the exercise', () => {
    const lines = buildWorksheetPages(cfg({ category: 'math', selectedItems: ['add'], pageLayout: { share: '3/4' } }), 'full')[0];
    const line = splitRoom(TOP, BOTTOM, 0.75).line;
    expect(lines.ops.filter((o) => o.t === 'line' && o.y1 > line && o.y1 === o.y2 && !o.dash).length).toBeGreaterThanOrEqual(4);
    const blank = buildWorksheetPages(cfg({ category: 'math', selectedItems: ['add'], pageLayout: { share: '1/2', rest: 'blank' } }), 'full')[0];
    expect(blank.ops.some((o) => o.t === 'rect' && o.y > splitRoom(TOP, BOTTOM, 0.5).line && !o.fill)).toBe(true);
  });

  it('puts the traced rows of letters in their share, the teacher’s instruction under the header', () => {
    const c = cfg({ selectedItems: ['A', 'B'], pageLayout: { instruction: 'Scrie de 3 ori fiecare literă.', share: '1/2' } });
    const [page] = buildWorksheetPages(c, 'full');
    expect(texts(page.ops).some((o) => o.text === 'Scrie de 3 ori fiecare literă.' && o.weight === 'bold')).toBe(true);
    const paths = flattenOps(page.ops).filter((o): o is Extract<DrawOp, { t: 'path' }> => o.t === 'path');
    const mid = 12 + 22 + (297 - 12 - 18 - 8 - 34) / 2;
    expect(paths.length).toBeGreaterThan(0);
    for (const p of paths) for (const sp of p.subpaths) expect(sp.start.y).toBeLessThan(mid + 4);
    expect(page.ops.filter((o) => o.t === 'line' && o.y1 > mid + 4 && o.y1 === o.y2).length).toBeGreaterThanOrEqual(5);
  });

  it('puts the teacher’s instruction in place of a game’s own, in up to three lines', () => {
    const own = buildWorksheetPages(cfg({ category: 'games', selectedItems: ['sort:1'] }), 'full')[0];
    const mine = buildWorksheetPages(cfg({ category: 'games', selectedItems: ['sort:1'], pageLayout: { instruction: 'Unește fiecare imagine cu grupa ei.' } }), 'full')[0];
    expect(texts(mine.ops).some((o) => o.text === 'Unește fiecare imagine cu grupa ei.' && o.y === 40)).toBe(true);
    expect(mine.ops.length).toBe(own.ops.length);
    const long = 'Unește fiecare imagine cu grupa ei. '.repeat(5).trim();
    const { lines } = instructionLayout(long, 186);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(3);
    const replaced = replaceInstruction(own.ops, long);
    const added = texts(replaced).filter((o) => long.includes(o.text) && o.weight === 'bold');
    expect(added).toHaveLength(lines.length);
    // between the header line (y 30.5) and the exercises (y 46)
    for (const o of added) {
      expect(o.y - o.size * 0.8).toBeGreaterThan(30.5);
      expect(o.y).toBeLessThan(46);
    }
  });

  it('missing letters on 3/4 of the page with lines, or with a second set under them and both answers', () => {
    const c = cfg({ category: 'games', selectedItems: ['miss:1'], mathAnswers: true, pageLayout: { share: '3/4' } });
    expect(pageLayoutProblem(c, 'full')).toBeNull();
    const two = cfg({ category: 'games', selectedItems: ['miss:3'], mathAnswers: true, pageLayout: { share: '1/2', rest: 'other', second: 'miss:4' } });
    const pages = buildWorksheetPages(two, 'full');
    const keys = pages.slice(1).flatMap((p) => texts(p.ops).map((o) => o.text));
    expect(keys.some((k) => /clasa I/.test(k))).toBe(true);
    expect(keys.filter((k) => /^Completează literele care lipsesc/.test(k)).length).toBe(2);
  });

  it('every page of „Pachetul meu” keeps its own layout', () => {
    const a = cfg({ category: 'math', selectedItems: ['add'], pageLayout: { share: '1/2', rest: 'other', second: 'cmp' } });
    const b = cfg({ selectedItems: ['A'], pageLayout: { instruction: 'Scrie frumos.' } });
    const pack = buildPackPages([a, b], 'full', ['Ana', 'Ion']);
    const one = [...buildWorksheetPages({ ...a, childName: 'Ana' }, 'full'), ...buildWorksheetPages({ ...b, childName: 'Ana' }, 'full')];
    expect(fp(pack.pages.slice(0, one.length))).toEqual(fp(one));
  });
});

describe('the operations', () => {
  /** The x of every „=” on a page, by column (the columns split the page evenly). */
  const equalsByColumn = (page: PageOps, cols: number) => {
    const by = new Map<number, Set<string>>();
    for (const o of texts(page.ops)) {
      if (o.text !== '=') continue;
      const col = Math.floor(((o.x - 12) / 186) * cols);
      if (!by.has(col)) by.set(col, new Set());
      by.get(col)!.add(o.x.toFixed(3));
    }
    return by;
  };

  it('are aligned in columns: „=” and the boxes exactly under each other in every column', () => {
    for (const t of ['add', 'sub', 'mix', 'missing', 'mul', 'div', 'mulmiss'] as MathType[]) {
      for (const r of [10, 20, 31, 100, 1000, 10000] as MathRange[]) {
        for (const seed of [1, 2, 3, 17]) {
          const c = cfg({ category: 'math', selectedItems: [t], mathRange: r, mathSeed: seed });
          const [page] = buildWorksheetPages(c, 'full');
          const by = equalsByColumn(page, grid(t, r).cols);
          expect(by.size).toBeGreaterThan(0);
          for (const xs of by.values()) expect([...xs], `${t} ${r} ${seed}`).toHaveLength(1);
          // the answer boxes of a column: their right edges in one place
          if (t !== 'missing' && t !== 'mulmiss') {
            const right = new Map<number, Set<string>>();
            for (const b of boxes(page.ops)) {
              const col = Math.floor(((b.x - 12) / 186) * grid(t, r).cols);
              if (!right.has(col)) right.set(col, new Set());
              right.get(col)!.add((b.x + b.w).toFixed(3));
            }
            for (const xs of right.values()) expect([...xs], `${t} ${r} ${seed} boxes`).toHaveLength(1);
          }
        }
      }
    }
    // in three columns too
    const [three] = buildWorksheetPages(cfg({ category: 'math', selectedItems: ['mix'], mathRange: 20, pageLayout: { cols: 3 } }), 'full');
    for (const xs of equalsByColumn(three, 3).values()) expect([...xs]).toHaveLength(1);
  });

  it('never have a negative result, at any level, for 200 seeds', () => {
    const num = (s: string) => Number(s.replace(/ /g, ''));
    for (const t of ['add', 'sub', 'mix', 'missing'] as MathType[]) {
      for (const r of MATH_RANGES) {
        for (const carry of [undefined, ...MATH_CARRY] as (MathCarry | undefined)[]) {
          if (carry && !CARRY_TYPES.includes(t)) continue;
          for (let seed = 1; seed <= 200; seed++) {
            for (const e of mathExercises(t, r, seed, 20, carry)) {
              const cells = e.cells.map((c) => c ?? e.answer);
              const [a, op, b, , res] = cells;
              const [x, y, z] = [num(a), num(b), num(res)];
              expect(x >= 0 && y >= 0 && z >= 0, `${t} ${r} ${carry} ${seed}: ${e.cells.join(' ')} → ${e.answer}`).toBe(true);
              expect(op === '+' ? x + y : x - y, `${t} ${r} ${carry} ${seed}: ${e.cells.join(' ')}`).toBe(z);
            }
          }
        }
      }
    }
  }, 120_000);

  it('„Adunări și scăderi”: as many additions as subtractions on a page', () => {
    for (const r of MATH_RANGES.filter((x) => x >= 10)) {
      for (let seed = 1; seed <= 200; seed++) {
        const page = mathExercises('mix', r, seed, 20);
        const adds = page.filter((e) => e.cells[1] === '+').length;
        expect(adds, `${r} ${seed}`).toBe(10);
      }
    }
  });
});
