import type { DrawOp, Glyph, Pt, Seg } from '@/lib/glyphs/types';
import type { WorksheetConfig } from '@/types';
import { renderGlyph, dashPeriod, type GlyphStyle } from '@/lib/glyphs/render';
import { copyStyle, modelStyle, type RowStyle } from './rows';

/**
 * „Unde scrie copilul cifrele”: the digits on the squares of the math notebook (caiet de matematică), as a child
 * is taught to write them there: each digit in one 5 mm square (`digitSquares: 1`) or two squares tall
 * (`digitSquares: 2`), a digit, then an empty square, then the next one. A number takes one square for each of its
 * digits, with no gap inside it. The rows sit on the lines of the page's grid and have no ruling of their own:
 * the squares are the ruling.
 *
 * Everything here is in millimetres, measured from the grid's origin, the top left corner of the „Pătrățele”
 * background (rows.ts backgroundOps): every row top, row bottom and digit square is a whole number of squares
 * away from it.
 */

/** One square of the math notebook, mm. */
export const SQUARE = 5;

export type DigitSquares = 1 | 2;

/** The sheet writes its digits on the squares: one square or two (null: on their own ruling, as always). */
export function digitSquaresOf(config: Pick<WorksheetConfig, 'category' | 'backgroundPattern' | 'digitSquares'>): DigitSquares | null {
  if (config.category !== 'numbers' || config.backgroundPattern !== 'patratele') return null;
  return config.digitSquares === 1 || config.digitSquares === 2 ? config.digitSquares : null;
}

export interface SquareMode {
  /** Grid rows a digit takes. */
  rows: number;
  /** Height of the digit from its top line to its baseline (centre line of the pen), mm. */
  height: number;
  /** Pen width, mm. */
  pen: number;
  /** Horizontal share of the drawn glyph kept (1 = as drawn): a digit two squares tall stays about one square wide. */
  condense: number;
  /**
   * Stroke-order numbers and arrows on the model (of a single digit, see buildSquareRow). Not in one square: a digit
   * 4 mm tall would get numbers about 1 mm high and arrows as long as a dash, unreadable, and drawn outside the square
   * they would no longer point at the start of the stroke. The child learns the order on two squares (or on the
   * ruling) first.
   */
  marks: boolean;
}

export const SQUARE_MODES: Record<DigitSquares, SquareMode> = {
  // ≈ 4 mm of ink, centred in the square: about half a millimetre of paper left above and below it
  1: { rows: 1, height: 3.6, pen: 0.42, condense: 1, marks: false },
  // top and bottom on the grid lines; the widest digits (0, 4) about one square wide at the centre of the pen
  2: { rows: 2, height: 10, pen: 0.9, condense: 0.72, marks: true },
};

/** Empty grid rows between two rows of digits. */
export const GAP_ROWS = 2;
/** Empty grid rows above the first row of digits (the arrows of the model go there) and under the last one. */
export const TOP_ROWS = 1;
export const BOTTOM_ROWS = 1;
/** Empty squares left of the first digit of a row (the start numbers of the model go there). */
export const LEAD = 1;

export interface SquareGrid {
  /** The grid's origin: its left edge and its top line (mm). */
  x: number;
  y: number;
  /** Whole squares across the row. */
  cols: number;
  /** Top line of the first row of digits and the lowest line a row of digits may end on (mm). */
  top: number;
  bottom: number;
  /** Height of a row of digits and the empty room between two of them (mm, whole squares). */
  rowH: number;
  gap: number;
}

/** The grid of the page area: `y` is the background's top line, `bottom` the lowest y it may reach. */
export function squareGrid(mode: DigitSquares, area: { x: number; width: number; y: number; bottom: number }): SquareGrid {
  const cols = Math.floor(area.width / SQUARE + 1e-6);
  const lines = Math.floor((area.bottom - area.y) / SQUARE + 1e-6);
  return {
    x: area.x,
    y: area.y,
    cols,
    top: area.y + TOP_ROWS * SQUARE,
    bottom: area.y + Math.max(TOP_ROWS + SQUARE_MODES[mode].rows, lines - BOTTOM_ROWS) * SQUARE,
    rowH: SQUARE_MODES[mode].rows * SQUARE,
    gap: GAP_ROWS * SQUARE,
  };
}

/** How many rows of digits a page holds (at least one). */
export function squareCapacity(g: SquareGrid): number {
  return Math.max(1, Math.floor((g.bottom - g.top + g.gap) / (g.rowH + g.gap) + 1e-6));
}

/**
 * The top lines of `n` rows of digits, GAP_ROWS empty grid rows apart. A full page is centred by whole squares;
 * a page with room for more rows (a short sheet without „Umple pagina”) starts at the top, as in a notebook.
 */
export function squareRowTops(g: SquareGrid, n: number): number[] {
  const used = n * g.rowH + Math.max(0, n - 1) * g.gap;
  const spare = Math.max(0, Math.floor((g.bottom - g.top - used) / SQUARE + 1e-6));
  const shift = spare * SQUARE < g.rowH + g.gap ? Math.floor(spare / 2) * SQUARE : 0;
  return Array.from({ length: n }, (_, i) => g.top + shift + i * (g.rowH + g.gap));
}

export interface SquareSlots {
  /** Column of the model's first digit (squares from the grid's left edge). */
  model: number;
  /** Columns of the copies' first digits, in writing order (left to right). */
  copies: number[];
}

/**
 * Where the model and the copies of a number of `digits` digits go: one square for each digit, one empty square
 * after each number. Right-handed: the model first, after LEAD empty squares; left-handed: the copies first and the
 * model last, on the right, where the writing hand does not cover it (as rows.ts buildTraceRow).
 */
export function squareSlots(digits: number, cols: number, leftHanded: boolean, maxCopies = 0): SquareSlots {
  const lead = cols >= LEAD + digits ? LEAD : 0;
  const step = digits + 1;
  let n = Math.max(0, Math.floor((cols - lead - digits) / step));
  if (maxCopies > 0) n = Math.min(n, maxCopies);
  const slot = (k: number) => lead + k * step;
  const ks = Array.from({ length: n }, (_, k) => k);
  return leftHanded ? { model: slot(n), copies: ks.map(slot) } : { model: slot(0), copies: ks.map((k) => slot(k + 1)) };
}

/** The glyph narrowed to `k` of its width (x only), so a tall digit fits its square; the pen is not changed. */
export function condenseGlyph(g: Glyph, k: number): Glyph {
  if (k === 1) return g;
  const p = (q: Pt): Pt => ({ x: q.x * k, y: q.y });
  const seg = (sg: Seg): Seg => (sg.kind === 'L' ? { kind: 'L', p: p(sg.p) } : { kind: 'C', c1: p(sg.c1), c2: p(sg.c2), p: p(sg.p) });
  return {
    ...g,
    strokes: g.strokes.map((st) => ({ ...st, subpaths: st.subpaths.map((sp) => ({ start: p(sp.start), segs: sp.segs.map(seg) })) })),
    width: g.width * k,
    bbox: { minX: g.bbox.minX * k, minY: g.bbox.minY, maxX: g.bbox.maxX * k, maxY: g.bbox.maxY },
  };
}

/**
 * One row of digits on the squares, its top on the grid line `top`: the model (solid; with its stroke-order marks
 * on two squares), then the traced copies fading, then empty squares to write alone, as many as the level leaves
 * (rows.ts buildTraceRow counts them the same way). No ruling is drawn. Returns the number of traced copies.
 */
export function buildSquareRow(ops: DrawOp[], glyphs: Glyph[], grid: SquareGrid, top: number, st: RowStyle, mode: DigitSquares): number {
  if (glyphs.length === 0) return 0;
  const m = SQUARE_MODES[mode];
  const s = m.height / 100;
  const style: RowStyle = { ...st, s, stroke: m.pen / s };
  const shown = glyphs.map((g) => condenseGlyph(g, m.condense));
  const slots = squareSlots(shown.length, grid.cols, st.leftHanded, st.maxCopies);
  const copies = slots.copies.length;
  let traced = copies === 0 ? 0 : Math.max(1, copies - (copies >= 4 ? st.blankCells : 0));
  if (copies > 0 && st.tracedShare !== undefined) traced = Math.max(1, Math.min(traced, Math.floor(copies * st.tracedShare)));
  if (copies > 0 && st.maxTraced) traced = Math.min(traced, st.maxTraced);
  const inset = (m.rows * SQUARE - m.height) / 2;
  // one dash (or dot) size for the whole number, set by its tightest digit (as rows.ts itemOps)
  const drawn = shown.filter((g) => g.strokes.length);
  const put = (col: number, gs: GlyphStyle) => {
    const one = (gs.variant === 'dashed' || gs.variant === 'dotted') && drawn.length > 1 && gs.dashPeriod === undefined
      ? { ...gs, dashPeriod: Math.min(...drawn.map((g) => dashPeriod(g, gs))) }
      : gs;
    shown.forEach((g, j) => {
      // each digit centred in its own square
      const cx = grid.x + (col + j + 0.5) * SQUARE;
      ops.push({ t: 'group', tx: cx - ((g.bbox.minX + g.bbox.maxX) / 2) * s, ty: top + inset, scale: s, ops: renderGlyph(g, one) });
    });
  };
  if (st.showModel) {
    // With no room for a copy, the model itself is traced (as on the ruling). The stroke-order marks only on a
    // single digit: the digits of a number touch (one square each, no gap), so the arrow beside the 1 of 12 would
    // run over the 2 and the 2's start number over the 1; the child has learnt each digit's order on its own row.
    const marks = m.marks && drawn.length === 1;
    const model = copies === 0
      ? { ...copyStyle(style, 1), startDots: false, arrows: false }
      : marks ? modelStyle(style) : { ...modelStyle(style), startDots: false, arrows: false };
    put(slots.model, model);
  }
  for (let k = 0; k < traced; k++) {
    const fade = traced > 1 ? 1 - (1 - st.fadeTo) * (k / (traced - 1)) : 1;
    put(slots.copies[k], copyStyle(style, fade));
  }
  return traced;
}
