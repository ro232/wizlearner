import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, exampleTag, fitSize, footer, frame, textRoom } from './page-kit';
import { M4_LEVELS, isM4Item, m4Items, m4Parts, type M4Kind, type M4Level } from './mate4-sets';
import { M4_LEVEL_LONG, M4_SHORT, m4Name, m4Sheet, type ChainItem, type ColumnOp, type Eq, type JumpLine, type M4Sheet, type M4Task, type Machine, type MissingLine, type PointsLine, type Pyramid } from './mate4-data';

export { isM4Item, m4Items };

/**
 * The pages of the fourth lot of mathematics sheets (mate4-data.ts draws their numbers): the header of every game, then one to
 * three numbered tasks one under the other, the spare room spread between them, one line for the adult at the foot. A box
 * a child writes in is two squares of the notebook tall (10 mm) and two squares wide for a digit (10 mm, 15 mm for two
 * digits); the column operations are drawn on the squares, a digit in a square of two by two. The answers page lists
 * every answer, numbered as on the page.
 */

const LEVEL_SHORT: Record<M4Level, string> = { I: 'Clasa I', II: 'Clasa a II-a' };

/** The groups of the picker: a title for each kind. */
export const M4_KIND_TITLES: Record<M4Kind, string> = {
  o31: 'Adunări și scăderi 0–31 cu numere de două cifre',
  enunt: 'Enunțuri matematice',
  scrie: 'Scrie numerele care…',
  axa: 'Axa numerelor',
  ord: 'Ordonează numerele',
  lant: 'Lanțul operațiilor',
  pir: 'Piramida numerelor',
  masina: 'Mașina de adunat și de scăzut',
  colv: 'Adunări și scăderi în coloană',
};

/** „Axa numerelor până la 20 (clasa I)”. */
export function m4Label(item: string): string {
  return m4Name(item);
}

/** The button of an item in the picker: „Clasa I: până la 20”. */
export function m4ShortLabel(item: string): string {
  const [kind, n] = m4Parts(item)!;
  return `${LEVEL_SHORT[(M4_LEVELS[kind] as M4Level[])[n - 1]]}: ${M4_SHORT[kind][n - 1]}`;
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function m4Instruction(item: string): string {
  return m4Sheet(item, 1).instruction;
}

// ───────────────────────── sizes and small pieces ─────────────────────────

const NUM = 6.2;
const HEAD = 4.3;
const BOX_H = 10;
const GAP = 5;
const HEAD_H = 8;
const GRID = '#BFD7EE';
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const digits = (n: number) => String(n).length;
/** A box in whole squares of the notebook (5 mm): two wide for one digit, three for two, four for three. */
const boxW = (d: number) => (d <= 1 ? 10 : d === 2 ? 15 : 20);
const opText = (s: number) => (s >= 0 ? `+ ${s}` : `− ${-s}`);

function box(ops: DrawOp[], x: number, y: number, w: number, h = BOX_H, fill = PAPER): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill, stroke: INK, strokeWidth: 0.5 });
}

/** A box with a number in it (printed in ink, or the example in orange); `value` null: empty. */
function numBox(ops: DrawOp[], x: number, y: number, w: number, value: number | string | null, color = INK, size = 6, h = BOX_H, fill = PAPER): void {
  box(ops, x, y, w, h, fill);
  if (value !== null) ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text: String(value), size, fill: color, weight: 'bold', align: 'center' });
}

function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  ops.push({ t: 'text', x, y: y + 4.4, text, size: fitSize(text, HEAD, w), fill: INK, weight: 'bold' });
}

function labelOps(ops: DrawOp[], i: number, x: number, baseline: number): void {
  ops.push({ t: 'text', x, y: baseline, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
}

/** A small arrowhead at (x, y) pointing in the direction (dx, dy). */
function arrowHead(ops: DrawOp[], x: number, y: number, dx: number, dy: number, size = 1.8, fill = INK): void {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l;
  ops.push({ t: 'polygon', points: [{ x, y }, { x: x - ux * size - uy * size * 0.6, y: y - uy * size + ux * size * 0.6 }, { x: x - ux * size + uy * size * 0.6, y: y - uy * size - ux * size * 0.6 }], fill });
}

// ───────────────────────── a line of numbers, signs and boxes ─────────────────────────

type Tok = { k: 'text'; s: string } | { k: 'box'; w: number; value: number | string | null; color?: string };
const TOK_GAP = 2.2;

const tokWidth = (t: Tok, size: number) => (t.k === 'box' ? t.w : textRoom(t.s, size));

/** The tokens drawn from x on the baseline; returns the left edge and width of each. */
function lineOps(ops: DrawOp[], toks: Tok[], x: number, baseline: number, size: number): { x: number; w: number }[] {
  const out: { x: number; w: number }[] = [];
  let cx = x;
  for (const t of toks) {
    const w = tokWidth(t, size);
    if (t.k === 'box') numBox(ops, cx, baseline - BOX_H / 2 - size * 0.36, t.w, t.value, t.color ?? INK, Math.max(5, size * 0.95));
    else ops.push({ t: 'text', x: cx, y: baseline, text: t.s, size, fill: INK, weight: 'bold' });
    out.push({ x: cx, w });
    cx += w + TOK_GAP;
  }
  return out;
}

/** „12 + {} = 27”: the boxes sized by their answers, filled when `fill` (the example). */
function eqToks(eq: Eq, fill: boolean): Tok[] {
  let k = 0;
  return eq.text.split(/\s+/).filter(Boolean).map((part): Tok => {
    if (part !== '{}') return { k: 'text', s: part };
    const a = eq.answers[k++];
    return { k: 'box', w: Math.max(15, boxW(digits(a))), value: fill ? a : null, color: ACCENT };
  });
}

/** The boxes of an operation the child writes whole: [a] [sign] [b] = [r]; filled in orange for the example. */
function opToks(a: number, op: string, b: number, r: number, fill: boolean): Tok[] {
  const w = (n: number) => Math.max(15, boxW(digits(n)));
  const v = <T,>(x: T) => (fill ? x : null);
  return [
    { k: 'box', w: w(a), value: v(a), color: ACCENT }, { k: 'box', w: 10, value: v(op), color: ACCENT }, { k: 'box', w: w(b), value: v(b), color: ACCENT },
    { k: 'text', s: '=' }, { k: 'box', w: w(r), value: v(r), color: ACCENT },
  ];
}

// ───────────────────────── the number line ─────────────────────────

const LINE_L = 8;
const LINE_R = 10;
/** The x of a value on a line lo…hi drawn from x to x + w. */
const lineX = (v: number, lo: number, hi: number, x: number, w: number) => x + LINE_L + ((v - lo) / (hi - lo)) * (w - LINE_L - LINE_R);

/** The axis: a line with an arrow, a tick every `tick`, taller at every `label`; returns nothing. */
function axisOps(ops: DrawOp[], lo: number, hi: number, tick: number, label: number, x: number, w: number, y: number, numbers: boolean, size = 3.6): void {
  ops.push({ t: 'line', x1: x + 2, y1: y, x2: x + w - 2, y2: y, stroke: INK, strokeWidth: 0.6 });
  arrowHead(ops, x + w - 1.5, y, 1, 0, 2.4);
  for (let v = lo; v <= hi; v += tick) {
    const tx = lineX(v, lo, hi, x, w);
    const big = (v - lo) % label === 0 || v === hi;
    ops.push({ t: 'line', x1: tx, y1: y - (big ? 2.6 : 1.7), x2: tx, y2: y + (big ? 2.6 : 1.7), stroke: INK, strokeWidth: big ? 0.55 : 0.4 });
    if (numbers && big) ops.push({ t: 'text', x: tx, y: y + 3 + size, text: String(v), size, fill: INK, weight: 'bold', align: 'center' });
  }
}

const MISSING_H = 20;
function missingOps(ops: DrawOp[], ln: MissingLine, x: number, y: number, w: number): void {
  const hi = ln.start + ln.step * (ln.count - 1);
  const ly = y + 3;
  ops.push({ t: 'line', x1: x + 2, y1: ly, x2: x + w - 2, y2: ly, stroke: INK, strokeWidth: 0.6 });
  arrowHead(ops, x + w - 1.5, ly, 1, 0, 2.4);
  for (let i = 0; i < ln.count; i++) {
    const v = ln.start + i * ln.step;
    const tx = lineX(v, ln.start, hi, x, w);
    ops.push({ t: 'line', x1: tx, y1: ly - 2.6, x2: tx, y2: ly + 2.6, stroke: INK, strokeWidth: 0.55 });
    if (ln.shown[i]) ops.push({ t: 'text', x: tx, y: ly + 11.6, text: String(v), size: 5.4, fill: INK, weight: 'bold', align: 'center' });
    else box(ops, tx - 7.5, ly + 5, 15, BOX_H);
  }
}

const JUMP_H = 13 + 8 + BOX_H + 3;
/** A jump: hops drawn as arcs over the line from start; under it the operation to write. */
function jumpOps(ops: DrawOp[], ln: JumpLine, x: number, y: number, w: number, example: boolean): void {
  const ly = y + 13;
  axisOps(ops, ln.lo, ln.hi, ln.tick, ln.label, x, w, ly, true, ln.hi - ln.lo > 20 && ln.label === 1 ? 3.2 : 3.6);
  const n = Math.abs(ln.jump) / ln.hop;
  const dir = Math.sign(ln.jump);
  const color = '#C2410C';
  for (let i = 0; i < n; i++) {
    const a = ln.start + dir * i * ln.hop;
    const b = a + dir * ln.hop;
    const xa = lineX(a, ln.lo, ln.hi, x, w);
    const xb = lineX(b, ln.lo, ln.hi, x, w);
    const h = Math.min(9, Math.abs(xb - xa) * 0.7 + 2);
    ops.push({ t: 'path', stroke: color, strokeWidth: 0.6, cap: 'round', subpaths: [{ start: { x: xa, y: ly - 1 }, segs: [{ kind: 'C', c1: { x: xa, y: ly - 1 - h }, c2: { x: xb, y: ly - 1 - h }, p: { x: xb, y: ly - 1 } }] }] });
    if (i === n - 1) arrowHead(ops, xb, ly - 1, 0, 1, 1.8, color);
  }
  ops.push({ t: 'circle', cx: lineX(ln.start, ln.lo, ln.hi, x, w), cy: ly, r: 1.3, fill: color });
  const toks = opToks(ln.start, ln.jump > 0 ? '+' : '−', Math.abs(ln.jump), ln.start + ln.jump, example);
  const base = ly + 8 + BOX_H / 2 + NUM * 0.36;
  const placed = lineOps(ops, toks, x + LINE_L, base, NUM);
  if (example) exampleTag(ops, placed[placed.length - 1].x + placed[placed.length - 1].w + 2, base - 1);
}

const POINTS_H = 9 + 8 + BOX_H + 4;
function pointsOps(ops: DrawOp[], ln: PointsLine, x: number, y: number, w: number): void {
  const ly = y + 9;
  axisOps(ops, ln.lo, ln.hi, ln.tick, ln.label, x, w, ly, true);
  for (const p of ln.points) {
    const tx = lineX(p.value, ln.lo, ln.hi, x, w);
    ops.push({ t: 'text', x: tx, y: ly - 5.4, text: p.letter, size: 4.6, fill: '#C2410C', weight: 'bold', align: 'center' });
    ops.push({ t: 'line', x1: tx, y1: ly - 4.6, x2: tx, y2: ly - 1.4, stroke: '#C2410C', strokeWidth: 0.5 });
    arrowHead(ops, tx, ly - 0.9, 0, 1, 1.4, '#C2410C');
  }
  const slot = (w - LINE_L) / ln.points.length;
  const base = ly + 9 + BOX_H / 2 + NUM * 0.36;
  [...ln.points].sort((a, b) => a.letter.localeCompare(b.letter)).forEach((p, i) => {
    lineOps(ops, [{ k: 'text', s: `${p.letter} =` }, { k: 'box', w: 15, value: null }], x + LINE_L + i * slot, base, NUM);
  });
}

// ───────────────────────── the other drawings ─────────────────────────

const CHAIN_R = 7;
const CHAIN_H = 6 + BOX_H + 2;
function chainOps(ops: DrawOp[], c: ChainItem, x: number, y: number, w: number, example: boolean): void {
  const cy = y + 6 + BOX_H / 2;
  const cx = x + 7 + CHAIN_R;
  ops.push({ t: 'circle', cx, cy, r: CHAIN_R, fill: SOFT, stroke: INK, strokeWidth: 0.6 });
  ops.push({ t: 'text', x: cx, y: cy + NUM * 0.36, text: String(c.start), size: NUM, fill: INK, weight: 'bold', align: 'center' });
  const step = (x + w - (cx + CHAIN_R) - 1) / c.steps.length;
  const bw = 15;
  c.steps.forEach((s, i) => {
    const x0 = cx + CHAIN_R + i * step;
    const bx = x0 + step - bw;
    const ax1 = x0 + 1.5;
    const ax2 = bx - 1.5;
    ops.push({ t: 'line', x1: ax1, y1: cy, x2: ax2 - 1, y2: cy, stroke: INK, strokeWidth: 0.55 });
    arrowHead(ops, ax2, cy, 1, 0, 2);
    const label = opText(s);
    const lw = textRoom(label, 4.2) + 3;
    const mx = (ax1 + ax2) / 2;
    ops.push({ t: 'rect', x: mx - lw / 2, y: cy - 10.2, w: lw, h: 6.4, rx: 3, fill: '#FFF3E6', stroke: '#F3C59B', strokeWidth: 0.4 });
    ops.push({ t: 'text', x: mx, y: cy - 5.5, text: label, size: 4.2, fill: INK, weight: 'bold', align: 'center' });
    numBox(ops, bx, cy - BOX_H / 2, bw, example ? c.values[i] : null, ACCENT, 5.8);
  });
  if (example) exampleTag(ops, x, y + 2);
}

const BRICK_H = 12;
const brickW = (p: Pyramid) => (p.rows.length >= 4 ? 19 : 17);
function pyrOps(ops: DrawOp[], p: Pyramid, cx: number, y: number, example: boolean): void {
  const bw = brickW(p);
  const n = p.rows.length;
  p.rows.forEach((row, lv) => {
    const by = y + (n - 1 - lv) * BRICK_H;
    const left = cx - (row.length * bw) / 2;
    row.forEach((v, i) => {
      const shown = p.shown[lv][i];
      numBox(ops, left + i * bw, by, bw, shown ? v : example ? v : null, shown ? INK : ACCENT, 6, BRICK_H, shown ? '#FDECC8' : PAPER);
    });
  });
}

const MACHINE_W = 48;
const CELL_H = 11;
function machineOps(ops: DrawOp[], m: Machine, x: number, y: number, w: number): void {
  const my = y + 1;
  const mh = 2 * CELL_H - 2;
  // the machine: a body with two little wheels, the rule in it, an arrow in and an arrow out
  ops.push({ t: 'line', x1: x, y1: my + mh / 2, x2: x + 6, y2: my + mh / 2, stroke: INK, strokeWidth: 0.6 });
  arrowHead(ops, x + 7.5, my + mh / 2, 1, 0, 2);
  ops.push({ t: 'rect', x: x + 8, y: my, w: 32, h: mh, rx: 3, fill: '#E3EEFB', stroke: INK, strokeWidth: 0.6 });
  for (const gx of [x + 14, x + 34]) ops.push({ t: 'circle', cx: gx, cy: my, r: 2.2, fill: '#FDECC8', stroke: INK, strokeWidth: 0.4 });
  ops.push({ t: 'line', x1: x + 40, y1: my + mh / 2, x2: x + 46, y2: my + mh / 2, stroke: INK, strokeWidth: 0.6 });
  arrowHead(ops, x + 47.5, my + mh / 2, 1, 0, 2);
  if (m.hideRule) box(ops, x + 14, my + (mh - BOX_H) / 2, 20, BOX_H);
  else ops.push({ t: 'text', x: x + 24, y: my + mh / 2 + 7 * 0.36, text: opText(m.rule), size: 7, fill: INK, weight: 'bold', align: 'center' });
  // the table: „Intră” and „Iese”, a column for each number
  const tx = x + MACHINE_W + 4;
  const lw = 17;
  const cw = (x + w - tx - lw) / m.ins.length;
  (['Intră', 'Iese'] as const).forEach((label, row) => {
    const ry = y + row * CELL_H;
    ops.push({ t: 'rect', x: tx, y: ry, w: lw, h: CELL_H, fill: SOFT, stroke: INK, strokeWidth: 0.45 });
    ops.push({ t: 'text', x: tx + lw / 2, y: ry + CELL_H / 2 + 1.5, text: label, size: 4.2, fill: INK, weight: 'bold', align: 'center' });
    m.ins.forEach((v, i) => {
      const hidden = m.hide[i] === (row === 0 ? 'in' : 'out');
      const value = row === 0 ? v : m.outs[i];
      ops.push({ t: 'rect', x: tx + lw + i * cw, y: ry, w: cw, h: CELL_H, fill: hidden ? PAPER : '#FDECC8', stroke: INK, strokeWidth: 0.45 });
      if (!hidden) ops.push({ t: 'text', x: tx + lw + i * cw + cw / 2, y: ry + CELL_H / 2 + 5.6 * 0.36, text: String(value), size: 5.6, fill: INK, weight: 'bold', align: 'center' });
    });
  });
}

/** The squares of the column operations: 5 mm; an operation takes 9 squares across and 8 down. */
const SQ = 5;
const COL_W = 9 * SQ;
const COL_H = 8 * SQ;
const COL_PER_ROW = 4;
function gridOps(ops: DrawOp[], x: number, y: number, cols: number, rows: number): void {
  ops.push({ t: 'rect', x, y, w: cols * SQ, h: rows * SQ, fill: PAPER });
  for (let i = 0; i <= cols; i++) ops.push({ t: 'line', x1: x + i * SQ, y1: y, x2: x + i * SQ, y2: y + rows * SQ, stroke: GRID, strokeWidth: 0.2 });
  for (let j = 0; j <= rows; j++) ops.push({ t: 'line', x1: x, y1: y + j * SQ, x2: x + cols * SQ, y2: y + j * SQ, stroke: GRID, strokeWidth: 0.2 });
}

function columnOps(ops: DrawOp[], o: ColumnOp, bx: number, by: number, example: boolean, i: number): void {
  // a digit in a square of 2 × 2 squares: the sign, the tens, the units; the rows: a little row for the „1”, a, b, the result
  const xs = [bx + 2 * SQ, bx + 4 * SQ, bx + 6 * SQ];
  const rowY = { a: by + 2 * SQ, b: by + 4 * SQ, r: by + 6 * SQ };
  labelOps(ops, i, bx + 0.6, by + 3.6);
  const digit = (d: string, col: number, ry: number, color = INK) => ops.push({ t: 'text', x: xs[col] + SQ, y: ry + SQ + 7 * 0.36, text: d, size: 7, fill: color, weight: 'bold', align: 'center' });
  const place = (n: number, row: 'a' | 'b', ry: number) => {
    const z = Math.floor(n / 10);
    const u = n % 10;
    const hidden = (p: 'z' | 'u') => o.hide?.some((h) => h.row === row && h.place === p);
    if (z) {
      if (hidden('z')) box(ops, xs[1] + 0.6, ry + 0.6, 2 * SQ - 1.2, 2 * SQ - 1.2);
      else digit(String(z), 1, ry);
    }
    if (hidden('u')) box(ops, xs[2] + 0.6, ry + 0.6, 2 * SQ - 1.2, 2 * SQ - 1.2);
    else digit(String(u), 2, ry);
  };
  place(o.a, 'a', rowY.a);
  place(o.b, 'b', rowY.b);
  digit(o.op, 0, rowY.b);
  ops.push({ t: 'line', x1: xs[0] + 0.5, y1: rowY.r, x2: xs[2] + 2 * SQ - 0.5, y2: rowY.r, stroke: INK, strokeWidth: 0.7 });
  const shown = !!o.hide;
  const rd = String(o.r).padStart(2, ' ');
  [1, 2].forEach((col) => {
    const d = rd[col - 1];
    if (shown) {
      if (d.trim()) digit(d, col, rowY.r);
      return;
    }
    ops.push({ t: 'rect', x: xs[col] + 0.4, y: rowY.r + 0.6, w: 2 * SQ - 0.8, h: 2 * SQ - 1.2, rx: 0.8, stroke: INK, strokeWidth: 0.45 });
    if (example && d.trim()) digit(d, col, rowY.r, ACCENT);
  });
  // the example: the small „1” over the tens when the units pass ten
  if (example && o.op === '+' && (o.a % 10) + (o.b % 10) >= 10) ops.push({ t: 'text', x: xs[1] + SQ, y: by + 2 * SQ - 0.6, text: '1', size: 3.6, fill: ACCENT, weight: 'bold', align: 'center' });
  if (example && o.op !== '+' && o.a % 10 < o.b % 10) ops.push({ t: 'circle', cx: xs[1] + SQ, cy: by + 2 * SQ - 1.6, r: 0.8, fill: ACCENT });
  if (example) exampleTag(ops, bx + 2 * SQ + 1, by + 3.6);
}

// ───────────────────────── the tasks ─────────────────────────

interface Laid {
  height: number;
  draw: (ops: DrawOp[], x: number, y: number) => void;
}

const withHead = (heading: string, w: number, h: number, draw: (ops: DrawOp[], x: number, y: number) => void): Laid => ({
  height: HEAD_H + h,
  draw: (ops, x, y) => {
    headingOps(ops, heading, x, y, w);
    draw(ops, x, y + HEAD_H);
  },
});

/** A task's height and drawing, `w` mm wide (the heading drawn first). */
function layTask(task: M4Task, w: number, extra: number): Laid {
  switch (task.t) {
    case 'eq': {
      const cols = task.cols;
      const rows = Math.ceil(task.items.length / cols);
      const colW = w / cols;
      const pitch = BOX_H + 4.5 + extra;
      const toks = task.items.map((eq, i) => eqToks(eq, !!task.example && i === 0));
      return withHead(task.heading, w, rows * pitch, (ops, x, y) => {
        toks.forEach((t, i) => {
          const cx = x + Math.floor(i / rows) * colW;
          const base = y + (i % rows) * pitch + BOX_H / 2 + 2 + NUM * 0.36;
          labelOps(ops, i, cx, base - 0.5);
          const placed = lineOps(ops, t, cx + 8, base, NUM);
          if (task.example && i === 0) exampleTag(ops, placed[placed.length - 1].x + placed[placed.length - 1].w + 2, base - 1);
        });
      });
    }
    case 'sent': {
      const pitch = 7 + BOX_H + 5.5 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 4 - extra, (ops, x, y) => {
        task.items.forEach((s, i) => {
          const iy = y + i * pitch;
          labelOps(ops, i, x, iy + 4.6);
          ops.push({ t: 'text', x: x + 8, y: iy + 4.8, text: s.text, size: fitSize(s.text, 4.9, w - 10), fill: INK });
          const ex = !!task.example && i === 0;
          const base = iy + 7 + BOX_H / 2 + NUM * 0.36;
          const placed = lineOps(ops, opToks(s.a, s.op, s.b, s.r, ex), x + 8, base, NUM);
          if (ex) exampleTag(ops, placed[placed.length - 1].x + placed[placed.length - 1].w + 2, base - 1);
        });
      });
    }
    case 'write': {
      const pitch = 7 + BOX_H + 5.5 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 4 - extra, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const iy = y + i * pitch;
          labelOps(ops, i, x, iy + 4.6);
          ops.push({ t: 'text', x: x + 8, y: iy + 4.8, text: it.text, size: fitSize(it.text, 4.9, w - 10), fill: INK });
          const ex = !!task.example && i === 0;
          const bw = Math.max(15, ...it.answers.map((a) => boxW(digits(a))));
          const gap = Math.min(3, (w - 8 - it.answers.length * bw) / Math.max(1, it.answers.length - 1));
          it.answers.forEach((a, k) => numBox(ops, x + 8 + k * (bw + gap), iy + 7, bw, ex ? a : null, ACCENT, 5.6));
          if (ex) exampleTag(ops, x + 8 + it.answers.length * (bw + gap), iy + 7 + BOX_H / 2 + 1);
        });
      });
    }
    case 'missing': {
      const pitch = MISSING_H + 5 + extra;
      return withHead(task.heading, w, task.lines.length * pitch - 5 - extra, (ops, x, y) => task.lines.forEach((ln, i) => missingOps(ops, ln, x, y + i * pitch, w)));
    }
    case 'jumps': {
      const pitch = JUMP_H + 3 + extra;
      return withHead(task.heading, w, task.lines.length * pitch - 3 - extra, (ops, x, y) => task.lines.forEach((ln, i) => jumpOps(ops, ln, x, y + i * pitch, w, !!task.example && i === 0)));
    }
    case 'points':
      return withHead(task.heading, w, POINTS_H, (ops, x, y) => pointsOps(ops, task.line, x, y, w));
    case 'order': {
      const pitch = 9 + 3 + BOX_H + 6 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 6 - extra, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const iy = y + i * pitch;
          labelOps(ops, i, x, iy + 6);
          // the numbers to order, in a soft band
          const nw = 15;
          const bandW = it.nums.length * nw + 6;
          ops.push({ t: 'rect', x: x + 8, y: iy, w: bandW, h: 9, rx: 4.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
          it.nums.forEach((v, k) => ops.push({ t: 'text', x: x + 11 + k * nw + nw / 2, y: iy + 4.5 + 5.4 * 0.36, text: String(v), size: 5.4, fill: INK, weight: 'bold', align: 'center' }));
          const ex = !!task.example && i === 0;
          const sorted = [...it.nums].sort((a, b) => (it.dir === 'asc' ? a - b : b - a));
          const sign = it.dir === 'asc' ? '<' : '>';
          const toks: Tok[] = sorted.flatMap((v, k): Tok[] => [...(k ? [{ k: 'text', s: sign } as Tok] : []), { k: 'box', w: 15, value: ex ? v : null, color: ACCENT }]);
          const base = iy + 12 + BOX_H / 2 + NUM * 0.36;
          const placed = lineOps(ops, toks, x + 8, base, NUM);
          if (ex) exampleTag(ops, placed[placed.length - 1].x + placed[placed.length - 1].w + 2, base - 1);
        });
      });
    }
    case 'chain': {
      const pitch = CHAIN_H + 7 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 7 - extra, (ops, x, y) => task.items.forEach((c, i) => chainOps(ops, c, x, y + i * pitch, w, !!task.example && i === 0)));
    }
    case 'pyr': {
      const h = Math.max(...task.items.map((p) => p.rows.length)) * BRICK_H;
      // the label of each pyramid on its left: the pyramids a little to the right
      const slot = (w - 6) / task.items.length;
      return withHead(task.heading, w, h + (task.example ? 4 : 0), (ops, x, y) => {
        task.items.forEach((p, i) => {
          const cx = x + 6 + slot * (i + 0.5);
          const top = y + h - p.rows.length * BRICK_H;
          labelOps(ops, i, cx - (p.rows[0].length * brickW(p)) / 2 - 7, y + h - 3);
          pyrOps(ops, p, cx, top, !!task.example && i === 0);
        });
        if (task.example) exampleTag(ops, x + 6 + slot / 2, y + h + 3.4, 'center');
      });
    }
    case 'machine': {
      const pitch = 2 * CELL_H + 6 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 6 - extra, (ops, x, y) => task.items.forEach((m, i) => machineOps(ops, m, x, y + i * pitch, w)));
    }
    case 'column': {
      const rows = Math.ceil(task.items.length / COL_PER_ROW);
      const gx = x0(w);
      return withHead(task.heading, w, rows * COL_H, (ops, x, y) => {
        gridOps(ops, x + gx, y, COL_PER_ROW * 9, rows * 8);
        task.items.forEach((o, i) => columnOps(ops, o, x + gx + (i % COL_PER_ROW) * COL_W, y + Math.floor(i / COL_PER_ROW) * COL_H, !!task.example && i === 0, i));
      });
    }
  }
}
/** One task's height and drawing and its rows of items (the fifth lot mixes these tasks with its own: mate5-pages.ts). */
export function m4LayTask(task: M4Task, w: number, extra: number): { height: number; rows: number; draw: (ops: DrawOp[], x: number, y: number) => void } {
  return { ...layTask(task, w, extra), rows: rowsOf(task) };
}

/** How many rows of items a task has: the spare room of a page goes between them. */
function rowsOf(task: M4Task): number {
  switch (task.t) {
    case 'eq': return Math.ceil(task.items.length / task.cols) - 1;
    case 'sent': case 'write': case 'order': case 'chain': case 'machine': return task.items.length - 1;
    case 'missing': case 'jumps': return task.lines.length - 1;
    default: return 0;
  }
}

/** The left edge of the squares: the panel centred in the width. */
const x0 = (w: number) => Math.round((w - COL_PER_ROW * COL_W) / 2 / SQ) * SQ;

/** Numbers the headings („1. …”). */
function numbered(tasks: M4Task[]): M4Task[] {
  return tasks.length > 1 ? tasks.map((t, i) => ({ ...t, heading: `${i + 1}. ${t.heading}` }) as M4Task) : tasks;
}

/** The tasks of a sheet laid out from `top` to BOTTOM: their places (the spare room spread between them). */
export function m4Layout(sheet: M4Sheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const tasks = numbered(sheet.tasks);
  const room = BOTTOM - top;
  const first = tasks.map((t) => layTask(t, w, 0));
  const free = Math.max(0, room - first.reduce((s, l) => s + l.height, 0) - GAP * (first.length - 1));
  // the spare room: two thirds between the rows of items (at most 9 mm more each), the rest between the tasks
  const rows = tasks.reduce((s, t) => s + rowsOf(t), 0);
  const extra = rows ? Math.min(9, (free * 0.67) / rows) : 0;
  const laid = tasks.map((t) => layTask(t, w, extra));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, room - used);
  const gap = GAP + Math.min(14, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

/** The top of the tasks under the header of a sheet. */
export const m4Top = (sheet: M4Sheet) => (sheet.help ? M + 39 : M + 34) + 2;

function m4Page(config: WorksheetConfig, sheet: M4Sheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = m4Layout(sheet, m4Top(sheet));
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildM4Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isM4Item(item)) return null;
  return m4Page(config, m4Sheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

/** A line with its boxes filled. */
export function m4Filled(eq: Eq): string {
  let k = 0;
  return eq.text.replace(/\{\}/g, () => String(eq.answers[k++])).replace(/\s+/g, ' ');
}

/** The answers of one task, each a short text. */
export function m4TaskAnswers(task: M4Task): string[] {
  const lab = (i: number, n: number) => (n > 1 ? `${letterOf(i)} ` : '');
  switch (task.t) {
    case 'eq':
      return task.items.map((e, i) => `${lab(i, task.items.length)}${m4Filled(e)}`);
    case 'sent':
      return task.items.map((s, i) => `${lab(i, task.items.length)}${s.a} ${s.op} ${s.b} = ${s.r}`);
    case 'write':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${it.answers.join(', ')}`);
    case 'missing':
      return task.lines.map((ln, i) => `${lab(i, task.lines.length)}${ln.shown.map((s, k) => (s ? null : ln.start + k * ln.step)).filter((v) => v !== null).join(', ')}`);
    case 'jumps':
      return task.lines.map((ln, i) => `${lab(i, task.lines.length)}${ln.start} ${ln.jump > 0 ? '+' : '−'} ${Math.abs(ln.jump)} = ${ln.start + ln.jump}`);
    case 'points':
      return [[...task.line.points].sort((a, b) => a.letter.localeCompare(b.letter)).map((p) => `${p.letter} = ${p.value}`).join(', ')];
    case 'order':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${[...it.nums].sort((a, b) => (it.dir === 'asc' ? a - b : b - a)).join(it.dir === 'asc' ? ' < ' : ' > ')}`);
    case 'chain':
      return task.items.map((c, i) => `${lab(i, task.items.length)}${[c.start, ...c.values].join(' → ')}`);
    case 'pyr':
      return task.items.map((p, i) => `${lab(i, task.items.length)}${p.rows.map((row) => row.join(', ')).join(' / ')}`);
    case 'machine':
      return task.items.map((m, i) => `${lab(i, task.items.length)}${m.hideRule ? `regula ${opText(m.rule)}; ` : `${opText(m.rule)}: `}${m.ins.map((v, k) => `${v} → ${m.outs[k]}`).join(', ')}`);
    case 'column':
      return task.items.map((o, i) => `${lab(i, task.items.length)}${o.a} ${o.op} ${o.b} = ${o.r}${o.hide ? ` (cifra lipsă: ${o.hide.map((h) => String(Math.floor((h.row === 'a' ? o.a : o.b) / (h.place === 'z' ? 10 : 1)) % 10)).join(', ')})` : ''}`);
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function m4KeySection(item: string): KeySection | null {
  if (!isM4Item(item)) return null;
  const sheet = m4Sheet(item);
  const many = sheet.tasks.length > 1;
  const entries = sheet.tasks.flatMap((t, i) => m4TaskAnswers(t).map((a) => (many ? `${i + 1}. ${a}` : a)));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: m4Label(item), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}

export { M4_LEVEL_LONG };
