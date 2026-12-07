import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { configForSaving } from '@/lib/worksheet/saved';
import { createHomeworkToken, homeworkKeys, verifyHomeworkToken } from '@/lib/homework/token';
import {
  LEAD, SQUARE, SQUARE_MODES, digitSquaresOf, squareCapacity, squareGrid, squareRowTops, squareSlots, type DigitSquares,
} from '@/lib/worksheet/digit-squares';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { opBox, type Box } from './bounds';

/** „Unde scrie copilul cifrele”: the digits on the squares of the math notebook (digit-squares.ts). */

const cfg = (over: Partial<WorksheetConfig>): WorksheetConfig => ({ ...DEFAULT_CONFIG, ...over });
const fp = (c: WorksheetConfig) => buildWorksheetPages(c, 'full').map((p) => createHash('sha256').update(pageToSvg(p)).digest('hex'));
const onSquares = (n: DigitSquares, over: Partial<WorksheetConfig> = {}) =>
  cfg({ category: 'numbers', selectedItems: ['1', '2', '3', '7', '12'], backgroundPattern: 'patratele', digitSquares: n, ...over });

const GRID = '#cbd5e1';
type Line = Extract<DrawOp, { t: 'line' }>;
type Group = Extract<DrawOp, { t: 'group' }>;
const near = (v: number, eps = 1e-6) => Math.abs(v - Math.round(v)) < eps;

/** The page's grid as drawn: its origin (first vertical and horizontal line) and all its lines. */
function gridOf(page: PageOps) {
  const lines = page.ops.filter((o): o is Line => o.t === 'line' && o.stroke === GRID && o.strokeWidth === 0.15);
  const v = lines.filter((l) => l.x1 === l.x2).map((l) => l.x1);
  const h = lines.filter((l) => l.y1 === l.y2).map((l) => l.y1);
  return { x: Math.min(...v), y: Math.min(...h), right: Math.max(...v), bottom: Math.max(...h), lines };
}

interface Digit {
  box: Box;
  /** Top of the glyph's cap box (its y = 0) and its scale. */
  ty: number;
  scale: number;
  solid: boolean;
  texts: number;
}

/** The drawn digits of a page: the glyph groups at the scale of the mode, with their ink box (strokes only). */
function digitsOf(page: PageOps, n: DigitSquares): Digit[] {
  const s = SQUARE_MODES[n].height / 100;
  return page.ops
    .filter((o): o is Group => o.t === 'group' && Math.abs(o.scale - s) < 1e-9)
    .map((g) => {
      const flat = flattenOps([g]);
      // the glyph's own ink: its strokes (paths in its colour) and dots, not the stroke-order arrows and numbers
      const strokes = flat.filter((o) => (o.t === 'path' && o.stroke !== '#2B2F38') || (o.t === 'circle' && o.fill !== '#ffffff'));
      const boxes = strokes.map(opBox).filter((b): b is Box => !!b);
      const box = boxes.reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
      const solid = g.ops.some((o) => o.t === 'path' && !o.dash && o.subpaths.length > 0 && o.stroke === '#1e3a5f');
      return { box, ty: g.ty, scale: g.scale, solid, texts: flat.filter((o) => o.t === 'text').length };
    });
}

describe('the setting', () => {
  it('sanitizeConfig keeps only 1 or 2, and only with the squares behind the digits', () => {
    expect(sanitizeConfig(onSquares(1)).digitSquares).toBe(1);
    expect(sanitizeConfig(onSquares(2)).digitSquares).toBe(2);
    for (const v of [0, 3, -1, 1.5, '1', '2', true, null, {}, [1], NaN]) expect('digitSquares' in sanitizeConfig({ ...onSquares(1), digitSquares: v })).toBe(false);
    for (const bg of ['guides', 'dictando', 'grid', 'lines', 'blank'] as const) expect('digitSquares' in sanitizeConfig(onSquares(2, { backgroundPattern: bg }))).toBe(false);
    expect('digitSquares' in DEFAULT_CONFIG).toBe(false);
    expect(sanitizeConfig(DEFAULT_CONFIG)).toEqual(DEFAULT_CONFIG);
    // a valid sheet on the squares comes out unchanged
    expect(sanitizeConfig(onSquares(1))).toEqual(onSquares(1));
  });

  it('digitSquaresOf: a sheet of digits with the squares behind it, nothing else', () => {
    expect(digitSquaresOf(onSquares(1))).toBe(1);
    expect(digitSquaresOf(onSquares(2))).toBe(2);
    expect(digitSquaresOf(onSquares(2, { category: 'letters' }))).toBeNull();
    expect(digitSquaresOf(onSquares(2, { backgroundPattern: 'guides' }))).toBeNull();
    expect(digitSquaresOf(cfg({ category: 'numbers', backgroundPattern: 'patratele' }))).toBeNull();
  });

  it('saving and the homework link keep it', () => {
    const c = sanitizeConfig(onSquares(1, { childName: 'Ana' }));
    expect(sanitizeConfig(JSON.parse(JSON.stringify(configForSaving(c)))).digitSquares).toBe(1);
    const key = homeworkKeys({ HOMEWORK_LINK_SECRET: 'test-secret-0123456789abcdef' })[0];
    const now = Date.UTC(2026, 11, 8, 12);
    const token = createHomeworkToken({ kind: 'sheet', config: configForSaving(c), tier: 'full', expiresAt: now + 86_400_000 } as never, key);
    const res = verifyHomeworkToken(token, [key], now);
    if (!res.ok || res.homework.kind !== 'sheet') throw new Error('link');
    expect(res.homework.config.digitSquares).toBe(1);
    expect(res.homework.config.backgroundPattern).toBe('patratele');
  });

  it('every other sheet is drawn exactly as without it', () => {
    const letters = cfg({ letterMode: 'paired', selectedItems: ['Aa'], backgroundPattern: 'patratele' });
    expect(fp({ ...letters, digitSquares: 2 })).toEqual(fp(letters));
    const digits = cfg({ category: 'numbers', selectedItems: ['1', '12'], backgroundPattern: 'guides' });
    expect(fp({ ...digits, digitSquares: 1 })).toEqual(fp(digits));
    const grid = cfg({ category: 'numbers', selectedItems: ['1', '12'], backgroundPattern: 'patratele' });
    expect(fp(grid)).not.toEqual(fp({ ...grid, digitSquares: 1 }));
  });
});

describe('the squares: pure geometry', () => {
  it('slots: one square per digit, one empty square between numbers, LEAD squares before the first', () => {
    for (const digits of [1, 2, 3]) {
      for (const cols of [24, 37, 54]) {
        const r = squareSlots(digits, cols, false);
        expect(r.model).toBe(LEAD);
        const all = [r.model, ...r.copies];
        all.forEach((c, i) => i && expect(c - all[i - 1]).toBe(digits + 1));
        expect(all[all.length - 1] + digits).toBeLessThanOrEqual(cols);
        // as many as fit: one more would not
        expect(all[all.length - 1] + 2 * digits + 1).toBeGreaterThan(cols);
        // left-handed: the same squares, the model in the last one
        const l = squareSlots(digits, cols, true);
        expect([...l.copies, l.model]).toEqual(all);
      }
    }
    expect(squareSlots(1, 37, false).copies).toHaveLength(17);
    expect(squareSlots(2, 37, false).copies).toHaveLength(11);
    expect(squareSlots(1, 37, false, 5).copies).toHaveLength(5);
  });

  it('rows: tops and bottoms on grid lines, GAP_ROWS empty rows apart, a full page centred by whole squares', () => {
    for (const mode of [1, 2] as const) {
      for (const area of [{ x: 12, width: 186, y: 32, bottom: 259 }, { x: 12, width: 124, y: 32.37, bottom: 180 }, { x: 12, width: 273, y: 45.8, bottom: 160.2 }]) {
        const g = squareGrid(mode, area);
        const n = squareCapacity(g);
        const tops = squareRowTops(g, n);
        expect(tops).toHaveLength(n);
        for (const t of tops) {
          expect(near((t - area.y) / SQUARE)).toBe(true);
          expect(near((t + g.rowH - area.y) / SQUARE)).toBe(true);
          expect(t).toBeGreaterThanOrEqual(g.top - 1e-9);
          expect(t + g.rowH).toBeLessThanOrEqual(g.bottom + 1e-9);
          expect(t + g.rowH).toBeLessThanOrEqual(area.bottom);
        }
        // one more row would not fit
        expect(g.top + n * g.rowH + n * g.gap + g.rowH).toBeGreaterThan(g.bottom);
      }
    }
  });
});

describe('the sheet on the squares', () => {
  for (const mode of [1, 2] as const) {
    for (const leftHandedMode of [false, true]) {
      it(`${mode === 1 ? 'one square' : 'two squares'}${leftHandedMode ? ', left-handed' : ''}: every digit on the grid, numbers a square apart, nothing past the margin`, () => {
        const pages = buildWorksheetPages(sanitizeConfig(onSquares(mode, { leftHandedMode })), 'full');
        expect(pages).toHaveLength(1);
        const page = pages[0];
        const g = gridOf(page);
        const digits = digitsOf(page, mode);
        const m = SQUARE_MODES[mode];
        const inset = (m.rows * SQUARE - m.height) / 2;
        expect(digits.length).toBeGreaterThan(100);
        const rowsSeen = new Set<number>();
        for (const d of digits) {
          // the cap line and the baseline on grid lines (two squares), or the digit centred in its square (one)
          const top = (d.ty - inset - g.y) / SQUARE;
          expect(near(top), `row top ${d.ty}`).toBe(true);
          rowsSeen.add(Math.round(top));
          if (mode === 2) expect(near((d.ty + m.height - g.y) / SQUARE)).toBe(true);
          // each digit centred on one column of squares
          const col = ((d.box.minX + d.box.maxX) / 2 - g.x) / SQUARE - 0.5;
          expect(Math.abs(col - Math.round(col)), `column ${col}`).toBeLessThan(0.12);
          if (mode === 1) {
            // inside its one square, with paper around it
            const cx = g.x + Math.round(col) * SQUARE, cy = g.y + Math.round(top) * SQUARE;
            expect(d.box.minX).toBeGreaterThan(cx + 0.3);
            expect(d.box.maxX).toBeLessThan(cx + SQUARE - 0.3);
            expect(d.box.minY).toBeGreaterThan(cy + 0.3);
            expect(d.box.maxY).toBeLessThan(cy + SQUARE - 0.3);
            expect(d.box.maxY - d.box.minY).toBeGreaterThan(3.8);
            expect(d.box.maxY - d.box.minY).toBeLessThan(4.3);
            // no stroke-order numbers at this size
            expect(d.texts).toBe(0);
          } else {
            // two squares tall, about one wide
            expect(d.box.maxX - d.box.minX).toBeLessThan(SQUARE * 1.15);
          }
          // nothing past the grid (the right margin)
          expect(d.box.maxX).toBeLessThan(g.right);
        }
        // the rows: a writing row, then GAP_ROWS empty grid rows
        const tops = [...rowsSeen].sort((a, b) => a - b);
        tops.forEach((t, i) => i && expect(t - tops[i - 1]).toBe(m.rows + 2));
        expect(tops.length).toBe(mode === 1 ? 15 : 11);
        // a row of 1s: the columns of its digits two apart; a row of 12s: the two digits side by side, three to the next number
        const cols = (row: number) => digits.filter((d) => Math.round((d.ty - inset - g.y) / SQUARE) === row).map((d) => Math.round(((d.box.minX + d.box.maxX) / 2 - g.x) / SQUARE - 0.5)).sort((a, b) => a - b);
        // (left-handed: the squares left to write alone come between the last copy and the model, still on the same rhythm)
        const ones = cols(tops[0]);
        ones.forEach((c, i) => i && expect(c - ones[i - 1]).toBe(leftHandedMode && i === ones.length - 1 ? 6 : 2));
        const twelves = cols(tops[4]);
        for (let i = 0; i < twelves.length; i += 2) {
          expect(twelves[i + 1] - twelves[i]).toBe(1);
          if (i) expect(twelves[i] - twelves[i - 1]).toBe(leftHandedMode && i === twelves.length - 2 ? 8 : 2);
        }
        // the model: solid, first (right-handed) or last (left-handed)
        const row0 = digits.filter((d) => Math.round((d.ty - inset - g.y) / SQUARE) === tops[0]);
        const model = row0.filter((d) => d.solid);
        expect(model).toHaveLength(1);
        const xs = row0.map((d) => d.box.minX);
        expect(model[0].box.minX).toBe(leftHandedMode ? Math.max(...xs) : Math.min(...xs));
        // the stroke-order numbers of the model only on two squares
        expect(model[0].texts > 0).toBe(mode === 2);
      });
    }
  }

  it('no ruling of the rows: the only lines in the content area are the grid lines', () => {
    for (const mode of [1, 2] as const) {
      const page = buildWorksheetPages(onSquares(mode), 'full')[0];
      const g = gridOf(page);
      const inside = page.ops.filter((o): o is Line => o.t === 'line' && o.y1 > g.y + 0.01 && o.y1 < g.bottom - 0.01);
      expect(inside.length).toBeGreaterThan(0);
      for (const l of inside) {
        expect(l.stroke).toBe(GRID);
        expect(l.dash).toBeUndefined();
        if (l.y1 === l.y2) expect(near((l.y1 - g.y) / SQUARE)).toBe(true);
        else expect(near((l.x1 - g.x) / SQUARE)).toBe(true);
      }
    }
  });

  it('every page size and the levels: still on the grid, the copies left blank by the level stay empty squares', () => {
    for (const over of [{ pageSize: 'a5' }, { orientation: 'landscape' }, { pageSize: 'letter' }, { fullPageMode: true }, { pageLayout: { instruction: 'Scrie cifrele frumos, în pătrățele.' } }] as Partial<WorksheetConfig>[]) {
      for (const mode of [1, 2] as const) {
        const page = buildWorksheetPages(sanitizeConfig(onSquares(mode, over)), 'full')[0];
        const g = gridOf(page);
        const inset = (SQUARE_MODES[mode].rows * SQUARE - SQUARE_MODES[mode].height) / 2;
        for (const d of digitsOf(page, mode)) {
          expect(near((d.ty - inset - g.y) / SQUARE), JSON.stringify(over)).toBe(true);
          expect(d.box.maxX).toBeLessThan(g.right);
          expect(d.box.maxY).toBeLessThan(g.bottom);
        }
      }
    }
    const per = (difficulty: WorksheetConfig['difficulty']) => digitsOf(buildWorksheetPages(onSquares(1, { selectedItems: ['1'], difficulty }), 'full')[0], 1).length / 15;
    expect(per('beginner')).toBe(1 + 15); // the model and 17 copies, the last two left to write alone
    expect(per('intermediate')).toBe(1 + 8);
    expect(per('advanced')).toBe(1 + 1);
  });

  it('a page for each digit and the rows asked one by one: the pages fill by the grid', () => {
    const each = buildWorksheetPages(onSquares(2, { pagePerItem: true }), 'full');
    expect(each).toHaveLength(5);
    for (const page of each) expect(new Set(digitsOf(page, 2).map((d) => d.ty)).size).toBe(11);
    const asked = buildWorksheetPages(onSquares(1, { selectedItems: ['4'], repetitionsPerItem: 20 }), 'full');
    expect(asked).toHaveLength(2);
    expect(new Set(digitsOf(asked[0], 1).map((d) => d.ty)).size).toBe(15);
    expect(new Set(digitsOf(asked[1], 1).map((d) => d.ty)).size).toBe(5);
    // without „Umple pagina”, the rows chosen, from the top of the grid
    const few = buildWorksheetPages(onSquares(1, { fillPage: false, selectedItems: ['5', '6'] }), 'full')[0];
    const tops = [...new Set(digitsOf(few, 1).map((d) => d.ty))].sort((a, b) => a - b);
    expect(tops).toHaveLength(2);
    expect(tops[0] - gridOf(few).y).toBeCloseTo(SQUARE + (SQUARE - SQUARE_MODES[1].height) / 2, 6);
  });
});

describe('the store', () => {
  const s = () => useWorksheetStore.getState();
  beforeEach(() => s().resetConfig());

  it('a choice of squares puts the squares behind the page; „Pe liniatură” gives the background back', () => {
    s().setCategory('numbers');
    s().setBackgroundPattern('dictando');
    s().setDigitSquares(1);
    expect(s().config.digitSquares).toBe(1);
    expect(s().config.backgroundPattern).toBe('patratele');
    s().setDigitSquares(2);
    expect(s().config.digitSquares).toBe(2);
    s().setDigitSquares(null);
    expect('digitSquares' in s().config).toBe(false);
    expect(s().config.backgroundPattern).toBe('dictando');
    // the squares chosen by hand before stay
    s().setBackgroundPattern('patratele');
    s().setDigitSquares(2);
    s().setDigitSquares(null);
    expect(s().config.backgroundPattern).toBe('patratele');
    expect('digitSquares' in s().config).toBe(false);
  });

  it('another background or another category takes the digits off the squares', () => {
    s().setCategory('numbers');
    s().setDigitSquares(1);
    s().setBackgroundPattern('lines');
    expect('digitSquares' in s().config).toBe(false);
    expect(s().config.backgroundPattern).toBe('lines');
    s().setDigitSquares(2);
    s().setCategory('letters');
    expect('digitSquares' in s().config).toBe(false);
    expect(s().config.backgroundPattern).toBe('lines');
    // not remembered (a sheet opened from elsewhere): the usual ruling
    useWorksheetStore.setState({ config: onSquares(1) });
    s().setDigitSquares(null);
    expect(s().config.backgroundPattern).toBe(DEFAULT_CONFIG.backgroundPattern);
  });
});
