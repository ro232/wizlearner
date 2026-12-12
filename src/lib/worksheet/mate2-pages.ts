import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, exampleTag, fitSize, footer, frame, textRoom } from './page-kit';
import { times } from './mul-sign';
import { solidOps } from './mem-pages';
import { M2_LEVELS, isM2Item, m2Items, m2Parts, type M2Kind, type M2Level } from './mate2-sets';
import { DOT, M2_LEVEL_LONG, M2_SHORT, m2Name, m2Sheet, type Branch, type Chain, type Eq, type House, type M2Sheet, type M2Task } from './mate2-data';

export { isM2Item, m2Items };

/**
 * The pages of the second lot of mathematics sheets (mate2-data.ts draws their numbers): the header of every game, then one
 * to three numbered tasks one under the other, the spare room spread between them, one line for the adult at the foot. The
 * boxes a child writes a digit in are at least 11 × 10 mm (14 mm wide for two digits); the numbers are big for the little
 * ones. The answers page lists every answer, numbered as on the page.
 *
 * The decomposition is drawn as in class: two branches (a V) under the number that is split, down to two boxes.
 */

const LEVEL_SHORT: Record<M2Level, string> = { CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };

/** The groups of the picker: a title for each kind. */
export const M2_KIND_TITLES: Record<M2Kind, string> = {
  casa: 'Casa numerelor',
  desc: 'Descompunerea numerelor',
  zu: 'Zeci și unități',
  p10: 'Trecerea peste 10',
  dc: 'Adunarea și scăderea prin descompunere',
  proba: 'Proba operațiilor',
  dtab: 'Date: tabele și diagrame cu bare',
  corp: 'Corpuri geometrice',
};

/** „Casa numerelor până la 6 (clasa pregătitoare)”. */
export function m2Label(item: string): string {
  return m2Name(item);
}

/** The button of an item in the picker: „CP: până la 6”. */
export function m2ShortLabel(item: string): string {
  const [kind, n] = m2Parts(item)!;
  return `${LEVEL_SHORT[(M2_LEVELS[kind] as M2Level[])[n - 1]]}: ${M2_SHORT[kind][n - 1]}`;
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function m2Instruction(item: string): string {
  return m2Sheet(item, 1).instruction;
}

// ───────────────────────── sizes and small pieces ─────────────────────────

/** The numbers of the operations, mm. */
const NUM: Record<M2Level, number> = { CP: 6.6, I: 6.2, II: 5.8 };
/** The text of the lines with boxes. */
const BODY: Record<M2Level, number> = { CP: 6, I: 5.6, II: 5.2 };
const HEAD = 4.3;
const BOX_H = 10;
const GAP = 5;
const LIGHT = '#94A3B8';
const BAR_FILL = '#DCEBFA';
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const digits = (n: number) => String(n).length;
/**
 * A box for a number of `d` digits, in whole squares of the math notebook (5 mm): two squares tall, two wide for one digit,
 * three for two digits, four for three — the room a child of 6–7 takes for a digit, as on the squares of the notebook.
 */
const boxW = (d: number) => (d <= 1 ? 10 : d === 2 ? 15 : 20);

function box(ops: DrawOp[], x: number, y: number, w: number, h = BOX_H): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
}

/** A box with a number in it: printed (ink) or the example (orange); `value` null: empty. */
function numBox(ops: DrawOp[], x: number, y: number, w: number, value: number | string | null, color = INK, size = 6, h = BOX_H): void {
  box(ops, x, y, w, h);
  if (value !== null) ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text: String(value), size, fill: color, weight: 'bold', align: 'center' });
}

function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  ops.push({ t: 'text', x, y: y + 4.4, text, size: fitSize(text, HEAD, w), fill: INK, weight: 'bold' });
}
const HEAD_H = 8;

/** The multiplication sign of the sheet: the dot drawn (the font's „·” is too small), a chosen „×” printed. */
function dotOps(ops: DrawOp[], x: number, baseline: number, size: number, fill: string): number {
  const shown = times();
  if (shown === DOT) {
    ops.push({ t: 'circle', cx: x + size * 0.25, cy: baseline - size * 0.3, r: size * 0.12, fill });
    return size * 0.5;
  }
  ops.push({ t: 'text', x, y: baseline, text: shown, size, fill, weight: 'bold' });
  return textRoom(shown, size);
}

// ───────────────────────── a line of numbers, signs, words and boxes ─────────────────────────

type Tok = { k: 'text'; s: string; bold: boolean; color?: string } | { k: 'box'; w: number; value: number | string | null; color?: string } | { k: 'dot'; color?: string };

const TOK_GAP = 2.2;
const isNumberish = (s: string) => /^[\d+−=:<>]+$/.test(s);

function tokWidth(t: Tok, size: number): number {
  if (t.k === 'box') return t.w;
  if (t.k === 'dot') return times() === DOT ? size * 0.5 : textRoom(times(), size);
  return textRoom(t.s, size);
}

function lineWidth(toks: Tok[], size: number): number {
  return toks.reduce((s, t) => s + tokWidth(t, size), 0) + TOK_GAP * Math.max(0, toks.length - 1);
}

/** The tokens drawn from x on the baseline; returns the left edge and width of each. */
function lineOps(ops: DrawOp[], toks: Tok[], x: number, baseline: number, size: number): { x: number; w: number }[] {
  const out: { x: number; w: number }[] = [];
  let cx = x;
  for (const t of toks) {
    const w = tokWidth(t, size);
    if (t.k === 'box') numBox(ops, cx, baseline - BOX_H / 2 - size * 0.36, t.w, t.value, t.color ?? INK, Math.max(5, size * 0.95));
    else if (t.k === 'dot') dotOps(ops, cx, baseline, size, t.color ?? INK);
    else ops.push({ t: 'text', x: cx, y: baseline, text: t.s, size, fill: t.color ?? INK, weight: t.bold ? 'bold' : 'normal' });
    out.push({ x: cx, w });
    cx += w + TOK_GAP;
  }
  return out;
}

/** The tokens of a line „47 = {} zeci și {} unități”: the boxes sized by their answers, filled when `fill` (the example). */
function eqToks(eq: Eq, fill: boolean): Tok[] {
  let k = 0;
  const toks: Tok[] = [];
  for (const part of eq.text.split(/\s+/).filter(Boolean)) {
    if (part === '{}') {
      const a = eq.answers[k++];
      toks.push({ k: 'box', w: boxW(digits(a)), value: fill ? a : null, color: ACCENT });
    } else if (part === DOT) toks.push({ k: 'dot' });
    else {
      const last = toks[toks.length - 1];
      // the words of a phrase („zeci și”) stay together
      if (!isNumberish(part) && last?.k === 'text' && !last.bold) last.s += ` ${part}`;
      else toks.push({ k: 'text', s: part, bold: isNumberish(part) });
    }
  }
  return toks;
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

// — Casa numerelor —

const ROOF = 14;
function houseSize(h: House, lv: M2Level): { cellW: number; cellH: number; height: number } {
  const cellW = lv === 'CP' ? (h.rows.length <= 5 ? 15 : 13) : 12.5;
  const cellH = h.rows.length > 9 ? 8.5 : lv === 'CP' ? (h.rows.length <= 5 ? 12 : 10) : 9.5;
  return { cellW, cellH, height: ROOF + h.rows.length * cellH };
}

function houseOps(ops: DrawOp[], h: House, cx: number, y: number, lv: M2Level): void {
  const { cellW, cellH } = houseSize(h, lv);
  const left = cx - cellW;
  const body = y + ROOF;
  ops.push({ t: 'polygon', points: [{ x: left - 3, y: body }, { x: cx, y }, { x: left + 2 * cellW + 3, y: body }], fill: SOFT, stroke: INK, strokeWidth: 0.6 });
  ops.push({ t: 'text', x: cx, y: body - 2.6, text: String(h.n), size: 6.4, fill: INK, weight: 'bold', align: 'center' });
  ops.push({ t: 'rect', x: left, y: body, w: 2 * cellW, h: h.rows.length * cellH, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
  ops.push({ t: 'line', x1: cx, y1: body, x2: cx, y2: body + h.rows.length * cellH, stroke: INK, strokeWidth: 0.45 });
  const size = Math.min(5.6, cellH * 0.62);
  h.rows.forEach((row, i) => {
    const ry = body + i * cellH;
    if (i) ops.push({ t: 'line', x1: left, y1: ry, x2: left + 2 * cellW, y2: ry, stroke: INK, strokeWidth: 0.35 });
    const side = h.given[i];
    ops.push({ t: 'text', x: left + side * cellW + cellW / 2, y: ry + cellH / 2 + size * 0.36, text: String(row[side]), size, fill: INK, weight: 'bold', align: 'center' });
  });
}

// — the branches —

const TOP_R = 6.5;
const BRANCH_H = 2 * TOP_R + 7 + BOX_H;

/** A number on top (a circle) and two branches down to two boxes, centred on cx; `show` fills the hidden boxes (example). */
function branchOps(ops: DrawOp[], b: Branch, cx: number, y: number, show: boolean, size: number): void {
  const color = show ? ACCENT : INK;
  const cy = y + TOP_R;
  const topShown = b.hide !== 'top' || show;
  ops.push({ t: 'circle', cx, cy, r: TOP_R, fill: b.hide === 'top' ? PAPER : SOFT, stroke: INK, strokeWidth: 0.55 });
  if (topShown) ops.push({ t: 'text', x: cx, y: cy + size * 0.36, text: String(b.top), size, fill: b.hide === 'top' ? color : INK, weight: 'bold', align: 'center' });
  const by = y + 2 * TOP_R + 7;
  const ws = b.parts.map((p) => boxW(digits(p)));
  const dx = Math.max(...ws) / 2 + 3;
  [-1, 1].forEach((s, k) => {
    ops.push({ t: 'line', x1: cx + s * TOP_R * 0.45, y1: cy + TOP_R * 0.9, x2: cx + s * dx, y2: by, stroke: INK, strokeWidth: 0.55 });
    const hidden = b.hide === k || b.hide === 'both';
    const value = hidden ? (show && b.hide !== 'both' ? b.parts[k] : null) : b.parts[k];
    numBox(ops, cx + s * dx - ws[k] / 2, by, ws[k], value, hidden ? color : INK, size * 0.92);
  });
}

// — pictures in two groups —

const GROUP = 26;
function picGroupOps(ops: DrawOp[], icon: string, count: number, x: number, y: number): void {
  ops.push({ t: 'rect', x, y, w: GROUP, h: GROUP, rx: 6, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.7 });
  const cols = count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const pitch = 7.8;
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? count - r * cols : cols;
    const px = x + GROUP / 2 + (c - (inRow - 1) / 2) * pitch;
    const py = y + GROUP / 2 + (r - (rows - 1) / 2) * pitch;
    ops.push(...iconOps(icon, px, py, 7));
  }
}

// — sticks: bundles of ten and single sticks —

const STICK_H = 15;
const STICK = '#B45309';
function bundleOps(ops: DrawOp[], x: number, y: number): number {
  for (let i = 0; i < 10; i++) ops.push({ t: 'line', x1: x + i * 1.15, y1: y, x2: x + i * 1.15, y2: y + STICK_H, stroke: STICK, strokeWidth: 0.55 });
  ops.push({ t: 'rect', x: x - 1, y: y + STICK_H / 2 - 1.4, w: 12.4, h: 2.8, rx: 0.8, fill: '#FDE3C4', stroke: STICK, strokeWidth: 0.4 });
  return 10.4;
}
function sticksOps(ops: DrawOp[], n: number, x: number, y: number): number {
  let cx = x;
  for (let i = 0; i < Math.floor(n / 10); i++) cx += bundleOps(ops, cx, y) + 3.6;
  cx += 2.5;
  for (let i = 0; i < n % 10; i++) {
    ops.push({ t: 'line', x1: cx, y1: y, x2: cx, y2: y + STICK_H, stroke: STICK, strokeWidth: 0.55 });
    cx += 2.8;
  }
  return cx - x;
}

// — ten-frames (clasa pregătitoare) —

const FRAME_CELL = 6.2;
/** Two ten-frames: `filled` dots (the first number), then `open` dots (the part to add), or crossed dots (the example). */
function framesOps(ops: DrawOp[], c: Chain, x: number, y: number): void {
  const full = c.op === '+' ? c.a : c.a; // the first number in dots
  for (let f = 0; f < 2; f++) {
    const fx = x + f * (5 * FRAME_CELL + 4);
    ops.push({ t: 'rect', x: fx, y, w: 5 * FRAME_CELL, h: 2 * FRAME_CELL, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
    for (let k = 1; k < 5; k++) ops.push({ t: 'line', x1: fx + k * FRAME_CELL, y1: y, x2: fx + k * FRAME_CELL, y2: y + 2 * FRAME_CELL, stroke: LIGHT, strokeWidth: 0.3 });
    ops.push({ t: 'line', x1: fx, y1: y + FRAME_CELL, x2: fx + 5 * FRAME_CELL, y2: y + FRAME_CELL, stroke: LIGHT, strokeWidth: 0.3 });
    for (let i = 0; i < 10; i++) {
      const at = f * 10 + i;
      const cx = fx + (i % 5) * FRAME_CELL + FRAME_CELL / 2;
      const cy = y + Math.floor(i / 5) * FRAME_CELL + FRAME_CELL / 2;
      const r = FRAME_CELL * 0.32;
      if (c.op === '+') {
        if (at < full) ops.push({ t: 'circle', cx, cy, r, fill: INK });
        else if (at < c.a + c.b) ops.push({ t: 'circle', cx, cy, r, fill: c.mode === 'example' ? '#F6C99A' : PAPER, stroke: c.mode === 'example' ? ACCENT : INK, strokeWidth: 0.45 });
      } else if (at < c.a) {
        ops.push({ t: 'circle', cx, cy, r, fill: INK });
        // the example: the dots taken away crossed, the units of the second frame first
        const taken = at >= c.a - c.b;
        if (taken && c.mode === 'example') ops.push({ t: 'line', x1: cx - r - 0.6, y1: cy + r + 0.6, x2: cx + r + 0.6, y2: cy - r - 0.6, stroke: ACCENT, strokeWidth: 0.7 });
      }
    }
  }
}
const FRAMES_W = 2 * 5 * FRAME_CELL + 4;

// — a decomposition chain: a op b = a op x op y = mid op y = r —

/** The tokens of a chain; the index of b (the branches go under it). */
function chainToks(c: Chain, size: number): { toks: Tok[]; bAt: number } {
  void size;
  const ex = c.mode === 'example';
  const n = (v: number): Tok => ({ k: 'text', s: String(v), bold: true });
  const b = (v: number): Tok => ({ k: 'box', w: boxW(digits(v)), value: ex ? v : null, color: ACCENT });
  const op: Tok = { k: 'text', s: c.op, bold: true };
  const eq: Tok = { k: 'text', s: '=', bold: true };
  const mid: Tok = c.midShown ? n(c.mid) : b(c.mid);
  return { toks: [n(c.a), op, n(c.b), eq, n(c.a), op, b(c.x), op, b(c.y), eq, mid, op, b(c.y), eq, b(c.r)], bAt: 2 };
}

function chainOps(ops: DrawOp[], c: Chain, x: number, y: number, size: number, w: number): void {
  const baseline = y + 8;
  const { toks, bAt } = chainToks(c, size);
  const placed = lineOps(ops, toks, x, baseline, size);
  // the branches under b
  const bx = placed[bAt].x + placed[bAt].w / 2;
  const top = baseline + 1.6;
  const by = baseline + 8.5;
  const ws = [boxW(digits(c.x)), boxW(digits(c.y))];
  const dx = Math.max(...ws) / 2 + 2.6;
  const show = c.mode !== 'empty';
  const color = c.mode === 'example' ? ACCENT : INK;
  [-1, 1].forEach((s, k) => {
    ops.push({ t: 'line', x1: bx + s * 0.8, y1: top, x2: bx + s * dx, y2: by, stroke: INK, strokeWidth: 0.55 });
    numBox(ops, bx + s * dx - ws[k] / 2, by, ws[k], show ? (k ? c.y : c.x) : null, color, Math.max(5, size * 0.92));
  });
  const end = placed[placed.length - 1];
  if (c.mode === 'example') exampleTag(ops, Math.min(end.x + end.w + 2, x + w - 10), baseline - 1);
  if (c.frames) framesOps(ops, c, x + w - FRAMES_W, baseline + 5.5);
}
const CHAIN_H = 8 + 8.5 + BOX_H + 1;

// — a table cell —

function cell(ops: DrawOp[], x: number, y: number, w: number, h: number, fill = PAPER): void {
  ops.push({ t: 'rect', x, y, w, h, fill, stroke: INK, strokeWidth: 0.45 });
}

/** A task's height and drawing, `w` mm wide, for the class `lv` (the heading drawn first). */
function layTask(task: M2Task, lv: M2Level, w: number, room: number): Laid {
  const size = BODY[lv];
  switch (task.t) {
    case 'houses': {
      const slot = w / task.houses.length;
      const h = Math.max(...task.houses.map((hs) => houseSize(hs, lv).height));
      return withHead(task.heading, w, h, (ops, x, y) => task.houses.forEach((hs, i) => houseOps(ops, hs, x + slot * (i + 0.5), y, lv)));
    }
    case 'branches': {
      const per = task.perRow ?? 4;
      const rows = Math.ceil(task.items.length / per);
      const slot = w / per;
      const pitch = BRANCH_H + 5;
      return withHead(task.heading, w, rows * pitch - 5, (ops, x, y) => {
        task.items.forEach((b, i) => branchOps(ops, b, x + slot * ((i % per) + 0.5), y + Math.floor(i / per) * pitch, !!task.example && i === 0, NUM[lv]));
        if (task.example) exampleTag(ops, x + slot / 2, y + BRANCH_H + 3.4, 'center');
      });
    }
    case 'pics': {
      const per = 3;
      const slot = w / per;
      const itemH = GROUP + 3 + BOX_H + 1;
      const pitch = itemH + 7;
      const rows = Math.ceil(task.items.length / per);
      return withHead(task.heading, w, rows * pitch - 7, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const cx = x + slot * ((i % per) + 0.5);
          const iy = y + Math.floor(i / per) * pitch;
          picGroupOps(ops, it.icon, it.a, cx - GROUP - 2, iy);
          picGroupOps(ops, it.icon, it.b, cx + 2, iy);
          const ex = !!task.example && i === 0;
          const toks: Tok[] = [{ k: 'text', s: String(it.n), bold: true }, { k: 'text', s: '=', bold: true }, { k: 'box', w: boxW(1), value: ex ? it.a : null, color: ACCENT }, { k: 'text', s: '+', bold: true }, { k: 'box', w: boxW(1), value: ex ? it.b : null, color: ACCENT }];
          const lw = lineWidth(toks, NUM[lv]);
          const base = iy + GROUP + 3 + BOX_H / 2 + NUM[lv] * 0.36;
          lineOps(ops, toks, cx - lw / 2, base, NUM[lv]);
          if (ex) exampleTag(ops, cx + lw / 2 + 1.5, base);
        });
      });
    }
    case 'eq': {
      const cols = task.cols;
      const rows = Math.ceil(task.items.length / cols);
      const colW = w / cols;
      const pitch = BOX_H + 4.5;
      const toks = task.items.map((eq, i) => eqToks(eq, !!task.example && i === 0));
      const lab = task.items.length > 1 ? 7 : 0;
      const fit = Math.min(size, ...toks.map((t) => {
        const fixed = t.reduce((s, x) => s + (x.k === 'box' ? x.w : 0), 0) + TOK_GAP * (t.length - 1);
        const room = colW - lab - 4 - (task.example ? 10 : 0);
        return (size * (room - fixed)) / Math.max(1, lineWidth(t, size) - fixed);
      }));
      return withHead(task.heading, w, rows * pitch, (ops, x, y) => {
        toks.forEach((t, i) => {
          const cx = x + Math.floor(i / rows) * colW;
          const base = y + (i % rows) * pitch + BOX_H / 2 + 2 + fit * 0.36;
          if (lab) ops.push({ t: 'text', x: cx, y: base - 0.5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          const placed = lineOps(ops, t, cx + lab, base, fit);
          if (task.example && i === 0) {
            const end = placed[placed.length - 1];
            exampleTag(ops, end.x + end.w + 2, base - 1);
          }
        });
      });
    }
    case 'sticks': {
      const itemH = STICK_H + 4 + BOX_H + 1;
      const pitch = itemH + 5;
      return withHead(task.heading, w, task.items.length * pitch - 5, (ops, x, y) => {
        task.items.forEach((n, i) => {
          const iy = y + i * pitch;
          ops.push({ t: 'text', x, y: iy + 5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          sticksOps(ops, n, x + 8, iy);
          const ex = !!task.example && i === 0;
          const t = Math.floor(n / 10);
          const toks = eqToks({ text: '{} zeci și {} unități = {}', answers: [t, n % 10, n] }, ex);
          const base = iy + STICK_H + 4 + BOX_H / 2 + size * 0.36;
          const placed = lineOps(ops, toks, x + 8, base, size);
          if (ex) exampleTag(ops, placed[placed.length - 1].x + placed[placed.length - 1].w + 2, base - 1);
        });
      });
    }
    case 'draw': {
      const per = task.items.length;
      const slot = w / per;
      const bh = 32;
      return withHead(task.heading, w, 9 + bh, (ops, x, y) => {
        task.items.forEach((n, i) => {
          const bx = x + i * slot;
          ops.push({ t: 'text', x: bx + (slot - 4) / 2, y: y + 6, text: String(n), size: NUM[lv], fill: INK, weight: 'bold', align: 'center' });
          ops.push({ t: 'rect', x: bx, y: y + 9, w: slot - 4, h: bh, rx: 2, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.7 });
        });
      });
    }
    case 'chain': {
      const n = task.items.length;
      const head = HEAD_H;
      const pitch = Math.min(36, Math.max(CHAIN_H + 1.5, (room - head) / n));
      return withHead(task.heading, w, n * pitch - (pitch - CHAIN_H), (ops, x, y) => {
        task.items.forEach((c, i) => {
          if (i) ops.push({ t: 'line', x1: x, y1: y + i * pitch - (pitch - CHAIN_H) / 2 - 0.5, x2: x + w, y2: y + i * pitch - (pitch - CHAIN_H) / 2 - 0.5, stroke: CELL_STROKE, strokeWidth: 0.3 });
          chainOps(ops, c, x, y + i * pitch, NUM[lv], w);
        });
      });
    }
    case 'check': {
      const pitch = BOX_H + 5;
      return withHead(task.heading, w, task.items.length * pitch, (ops, x, y) => {
        task.items.forEach((c, i) => {
          const base = y + i * pitch + BOX_H / 2 + 2 + size * 0.36;
          ops.push({ t: 'text', x, y: base - 0.5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          const toks = c.text.split(' ').map((s): Tok => (s === DOT ? { k: 'dot' } : { k: 'text', s, bold: true }));
          lineOps(ops, toks, x + 7, base, NUM[lv]);
          const px = x + 70;
          ops.push({ t: 'text', x: px, y: base, text: 'Proba:', size: size * 0.8, fill: MUTED });
          ops.push({ t: 'line', x1: px + 16, y1: base + 1, x2: x + w - 22, y2: base + 1, stroke: LIGHT, strokeWidth: 0.4 });
          numBox(ops, x + w - 12, base - BOX_H / 2 - size * 0.36, boxW(1), null);
        });
      });
    }
    case 'count': {
      const cw = w / task.cols;
      const ch = 14;
      const sceneH = task.rows * ch + 4;
      const rowH = 12;
      const tableH = (task.kinds.length + 1) * rowH;
      return withHead(task.heading, w, sceneH + 5 + tableH, (ops, x, y) => {
        ops.push({ t: 'rect', x, y, w, h: sceneH, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.7 });
        task.scene.forEach((s) => {
          const jx = ((s.row * 7 + s.col * 3) % 5) - 2;
          ops.push(...iconOps(task.kinds[s.k].icon, x + (s.col + 0.5) * cw + jx, y + 2 + (s.row + 0.5) * ch, 10));
        });
        const ty = y + sceneH + 5;
        const c1 = 34;
        const c3 = 40;
        const c2 = w - c1 - c3;
        [['Imaginea', c1], ['Liniuțe', c2], ['Câte sunt?', c3]].forEach(([t, cwid], k) => {
          const cx = x + (k === 0 ? 0 : k === 1 ? c1 : c1 + c2);
          cell(ops, cx, ty, cwid as number, rowH, SOFT);
          ops.push({ t: 'text', x: cx + (cwid as number) / 2, y: ty + rowH / 2 + 1.5, text: t as string, size: 4.2, fill: INK, weight: 'bold', align: 'center' });
        });
        task.kinds.forEach((k, i) => {
          const ry = ty + (i + 1) * rowH;
          cell(ops, x, ry, c1, rowH);
          ops.push(...iconOps(k.icon, x + c1 / 2, ry + rowH / 2, 8.5));
          cell(ops, x + c1, ry, c2, rowH);
          cell(ops, x + c1 + c2, ry, c3, rowH);
          box(ops, x + c1 + c2 + (c3 - 15) / 2, ry + 1, 15, rowH - 2);
        });
      });
    }
    case 'bars': {
      // clasa I (cells): bigger squares, a square for each unit in the bars to colour
      const unit = task.cells ? 7.5 : 5.2;
      const chartH = task.max * unit;
      const tableW = 64;
      const rowH = 12;
      const labelsH = 16;
      const h = Math.max(chartH + 6 + labelsH, (task.kinds.length + 1) * rowH);
      return withHead(task.heading, w, h, (ops, x, y) => {
        // the table: the picture and the name, how many
        const c1 = 40;
        const c2 = tableW - c1;
        cell(ops, x, y, c1, rowH, SOFT);
        cell(ops, x + c1, y, c2, rowH, SOFT);
        ops.push({ t: 'text', x: x + c1 / 2, y: y + rowH / 2 + 1.5, text: 'Ce?', size: 4.2, fill: INK, weight: 'bold', align: 'center' });
        ops.push({ t: 'text', x: x + c1 + c2 / 2, y: y + rowH / 2 + 1.5, text: 'Câte?', size: 4.2, fill: INK, weight: 'bold', align: 'center' });
        task.kinds.forEach((k, i) => {
          const ry = y + (i + 1) * rowH;
          cell(ops, x, ry, c1, rowH);
          ops.push(...iconOps(k.icon, x + 6, ry + rowH / 2, 7.5));
          ops.push({ t: 'text', x: x + 12, y: ry + rowH / 2 + 1.5, text: k.name, size: fitSize(k.name, 4.2, c1 - 13), fill: INK });
          cell(ops, x + c1, ry, c2, rowH);
          if (task.inTable[i]) ops.push({ t: 'text', x: x + c1 + c2 / 2, y: ry + rowH / 2 + 2, text: String(k.count), size: 5.6, fill: INK, weight: 'bold', align: 'center' });
          else box(ops, x + c1 + (c2 - 15) / 2, ry + 1, 15, rowH - 2);
        });
        // the chart: an axis 0…max, one bar a column
        const gx = x + tableW + 16;
        const gw = x + w - gx;
        const base = y + 3 + chartH;
        for (let v = 0; v <= task.max; v++) {
          const ly = base - v * unit;
          ops.push({ t: 'line', x1: gx, y1: ly, x2: gx + gw, y2: ly, stroke: v === 0 ? INK : '#CBD5E1', strokeWidth: v === 0 ? 0.6 : 0.25 });
          ops.push({ t: 'text', x: gx - 2, y: ly + 1.2, text: String(v), size: 3.2, fill: MUTED, align: 'right' });
        }
        ops.push({ t: 'line', x1: gx, y1: base, x2: gx, y2: base - chartH - 2, stroke: INK, strokeWidth: 0.6 });
        const slot = gw / task.kinds.length;
        const bw = Math.min(14, slot * 0.55);
        task.kinds.forEach((k, i) => {
          const cx = gx + slot * (i + 0.5);
          if (!task.inTable[i]) ops.push({ t: 'rect', x: cx - bw / 2, y: base - k.count * unit, w: bw, h: k.count * unit, fill: BAR_FILL, stroke: INK, strokeWidth: 0.5 });
          else if (task.cells) for (let v = 0; v < task.max; v++) ops.push({ t: 'rect', x: cx - bw / 2, y: base - (v + 1) * unit, w: bw, h: unit, stroke: LIGHT, strokeWidth: 0.35 });
          else ops.push({ t: 'rect', x: cx - bw / 2, y: base - task.max * unit, w: bw, h: task.max * unit, stroke: LIGHT, strokeWidth: 0.25 });
          if (!task.inTable[i] && task.cells) for (let v = 1; v < k.count; v++) ops.push({ t: 'line', x1: cx - bw / 2, y1: base - v * unit, x2: cx + bw / 2, y2: base - v * unit, stroke: INK, strokeWidth: 0.3 });
          ops.push(...iconOps(k.icon, cx, base + 5, 6.5));
          ops.push({ t: 'text', x: cx, y: base + 13, text: k.name, size: fitSize(k.name, 3.8, slot - 1), fill: INK, align: 'center' });
        });
      });
    }
    case 'solids': {
      const pitch = 34;
      return withHead(task.heading, w, task.rows.length * pitch - 4, (ops, x, y) => {
        task.rows.forEach((row, i) => {
          const ry = y + i * pitch;
          ops.push({ t: 'rect', x, y: ry, w: 40, h: pitch - 4, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
          ops.push(...solidOps(row.solid, x + 20, ry + 12, 18));
          ops.push({ t: 'text', x: x + 20, y: ry + pitch - 7, text: row.solid, size: 4.4, fill: INK, weight: 'bold', align: 'center' });
          const slot = (w - 46) / row.objects.length;
          row.objects.forEach((o, k) => ops.push(...iconOps(o.icon, x + 46 + slot * (k + 0.5), ry + (pitch - 4) / 2, 17)));
        });
      });
    }
    case 'ask': {
      const pitch = BOX_H + 4;
      return withHead(task.heading, w, task.items.length * pitch, (ops, x, y) => {
        task.items.forEach((a, i) => {
          const cy = y + i * pitch + BOX_H / 2 + 1;
          ops.push({ t: 'text', x, y: cy + 1.3, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          const ts = fitSize(a.text, 4.6, w - (a.pick ? 70 : 24));
          ops.push({ t: 'text', x: x + 7, y: cy + ts * 0.36, text: a.text, size: ts, fill: INK });
          if (a.pick) task.kinds.forEach((k, j) => ops.push(...iconOps(k.icon, x + w - 6 - (task.kinds.length - 1 - j) * 15, cy, 8.5)));
          else box(ops, x + w - 15, cy - BOX_H / 2, 15, BOX_H);
        });
      });
    }
  }
}

/** Numbers the headings („1. …”). */
function numbered(tasks: M2Task[]): M2Task[] {
  return tasks.length > 1 ? tasks.map((t, i) => ({ ...t, heading: `${i + 1}. ${t.heading}` }) as M2Task) : tasks;
}

/** The tasks of a sheet laid out from `top` to BOTTOM: their places (the spare room spread between them). */
export function m2Layout(sheet: M2Sheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const tasks = numbered(sheet.tasks);
  const room = BOTTOM - top;
  // a page of one task of chains takes the room it has; the others their own height
  const laid = tasks.map((t) => layTask(t, sheet.level, w, tasks.length === 1 ? room : 0));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, room - used);
  const gap = GAP + Math.min(12, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

/** The top of the tasks under the header of a sheet. */
export const m2Top = (sheet: M2Sheet) => (sheet.help ? M + 39 : M + 34) + 2;

function m2Page(config: WorksheetConfig, sheet: M2Sheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = m2Layout(sheet, m2Top(sheet));
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildM2Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isM2Item(item)) return null;
  return m2Page(config, m2Sheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

const shownOp = (s: string) => s.replace(/·/g, times());

/** A line with its boxes filled. */
export function filled(eq: Eq): string {
  let k = 0;
  return shownOp(eq.text.replace(/\{\}/g, () => String(eq.answers[k++])).replace(/\s+/g, ' '));
}

/** A chain written out: „4 + 8 = 4 + 6 + 2 = 10 + 2 = 12”. */
export function chainText(c: Chain): string {
  return `${c.a} ${c.op} ${c.b} = ${c.a} ${c.op} ${c.x} ${c.op} ${c.y} = ${c.mid} ${c.op} ${c.y} = ${c.r}`;
}

const sticksWord = (u: number) => (u === 1 ? '1 bețișor' : `${u} bețișoare`);
const bundlesWord = (t: number) => (t === 1 ? '1 mănunchi' : `${t} mănunchiuri`);

/** The answers of one task, each a short text. */
export function m2TaskAnswers(task: M2Task): string[] {
  const lab = (i: number, n: number) => (n > 1 ? `${letterOf(i)} ` : '');
  switch (task.t) {
    case 'houses':
      return task.houses.map((h) => `casa lui ${h.n}: ${h.rows.map(([a, b]) => `${a} + ${b}`).join(', ')}`);
    case 'branches':
      return task.items.map((b, i) => {
        if (b.hide === 'both') return `${lab(i, task.items.length)}${b.top} = oricare două numere care fac ${b.top} (de exemplu ${1} + ${b.top - 1}, ${2} + ${b.top - 2}, ${3} + ${b.top - 3})`;
        return `${lab(i, task.items.length)}${b.top} = ${b.parts[0]} + ${b.parts[1]}`;
      });
    case 'pics':
      return task.items.map((p, i) => `${lab(i, task.items.length)}${p.n} = ${p.a} + ${p.b}`);
    case 'eq':
      return task.items.map((e, i) => `${lab(i, task.items.length)}${filled(e)}${e.alt ? ` (sau ${shownOp(e.alt)})` : ''}`);
    case 'sticks':
      return task.items.map((n, i) => `${lab(i, task.items.length)}${Math.floor(n / 10)} ${Math.floor(n / 10) === 1 ? 'zece' : 'zeci'} și ${n % 10} ${n % 10 === 1 ? 'unitate' : 'unități'} = ${n}`);
    case 'draw':
      return task.items.map((n, i) => `${lab(i, task.items.length)}${n}: ${bundlesWord(Math.floor(n / 10))} de câte 10 și ${sticksWord(n % 10)}`);
    case 'chain':
      return task.items.map((c, i) => `${lab(i, task.items.length)}${chainText(c)}`);
    case 'check':
      return task.items.map((c, i) => `${lab(i, task.items.length)}${shownOp(c.text)}: ${c.right ? 'A' : `F (corect: ${c.correct})`}`);
    case 'count':
      return task.kinds.map((k) => `${k.name}: ${k.count}`);
    case 'bars':
      return task.kinds.map((k, i) => `${k.name}: ${k.count}${task.inTable[i] ? ' (bara până la ' + k.count + ')' : ''}`);
    case 'ask':
      return task.items.map((a, i) => `${lab(i, task.items.length)}${a.answer}`);
    case 'solids':
      return task.rows.map((row) => `${row.solid}: ${row.objects.filter((o) => o.solid === row.solid).map((o) => o.name).join(', ')}`);
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function m2KeySection(item: string): KeySection | null {
  if (!isM2Item(item)) return null;
  const sheet = m2Sheet(item);
  const many = sheet.tasks.length > 1;
  const entries = sheet.tasks.flatMap((t, i) => m2TaskAnswers(t).map((a) => (many ? `${i + 1}. ${a}` : a)));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: m2Label(item), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}

export { M2_LEVEL_LONG };
