import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, fitSize, footer, frame } from './page-kit';
import { cursiveLine, rulingOps } from './reading-pages';
import { rw, tw, wrap } from './blocks34';
import { ORT_LEVELS, isOrtItem, ortItems, ortParts, type OrtKind, type OrtLevel } from './orto-sets';
import { ALPHABET, ORT_SETS, letters, ortName, ortSheet, type OrtSheet, type OrtTask, type Side } from './orto-data';

export { isOrtItem, ortItems };

/**
 * The page of a spelling, punctuation or vocabulary sheet (orto-data.ts draws its tasks): the header of every game, then two
 * or three numbered tasks one under the other, each sized for its class — the body text a little bigger in clasa
 * pregătitoare and clasa I, the writing rows those of the pupils' notebooks (tip I in clasa I, tip II in clasa a II-a, as on
 * the other „Comunicare” sheets: reading-pages.ts rulingOps), one line for the adult at the foot. The answers page lists the
 * answers of every task, numbered as on the page.
 */

const LEVEL_LONG: Record<OrtLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };
const LEVEL_SHORT: Record<OrtLevel, string> = { CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };

/** The groups of the picker: a title and the kinds (or sets) in it. */
export const ORT_KIND_TITLES: Record<OrtKind, string> = {
  scr: 'Ortografie și punctuație',
  grl: 'Grupurile de litere ce, ci, ge, gi, che, chi, ghe, ghi',
  dif: 'Grupurile de vocale oa, ea, ia, ie, ua, uă',
  abc: 'Alfabetul și ordinea alfabetică',
  sens: 'Vocabular: sens asemănător, sens opus, aceeași formă',
  desp: 'Despărțirea în silabe la capăt de rând',
};

/** „Majuscula (clasa I)”. */
export function ortLabel(item: string): string {
  return ortName(item);
}

/** The button of an item in the picker: „Clasa I: majuscula”. */
export function ortShortLabel(item: string): string {
  const [kind, n] = ortParts(item)!;
  return `${LEVEL_SHORT[(ORT_LEVELS[kind] as OrtLevel[])[n - 1]]}: ${ORT_SETS[kind][n - 1].short}`;
}

/** The sheet's own instruction of an item (the suggestion of „Aranjarea paginii”). */
export function ortInstruction(item: string): string {
  const [kind, n] = ortParts(item)!;
  return ORT_SETS[kind][n - 1].instruction;
}

// ───────────────────────── sizes ─────────────────────────

const BODY: Record<OrtLevel, number> = { CP: 5.2, I: 5, II: 4.6 };
/** mm per glyph unit of the writing rows (the body of the small letters is 50 units), as on the reading sheets. */
const RULE_S: Record<OrtLevel, number> = { CP: 0.11, I: 0.11, II: 0.1 };
const HEAD = 4.3;
const LIGHT = '#94A3B8';
const MARGIN_RED = '#F2A7A7';
const GAP = 5;
/** One writing row of the class, from the top line to the bottom line, and the room to the next. */
const rowPitch = (lv: OrtLevel) => 150 * RULE_S[lv] + 2.6;
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;

/** Writing rows of the class from `y` (the top of the first row), `n` of them. */
function writeRows(ops: DrawOp[], lv: OrtLevel, x: number, y: number, w: number, n: number): void {
  const s = RULE_S[lv];
  for (let r = 0; r < n; r++) ops.push(...rulingOps(lv === 'II' ? 'II' : 'I', x, w, y + 100 * s + r * rowPitch(lv), s));
}

/** How many rows a sentence takes written by hand on the rows of the class, `w` mm wide. */
function rowsFor(lv: OrtLevel, text: string, w: number): number {
  return Math.max(1, Math.ceil(cursiveLine(text, 0, 0, RULE_S[lv]).width / (w - 4)));
}

function box(ops: DrawOp[], x: number, y: number, w: number, h: number): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
}

/** A word in a soft chip, `h` tall; returns its width. */
function chip(ops: DrawOp[], text: string, x: number, y: number, size: number, h = 8): number {
  const w = rw(text, size) + 7;
  ops.push({ t: 'rect', x, y, w, h, rx: h / 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text, size, fill: INK, weight: 'bold', align: 'center' });
  return w;
}

/** The rows of chips of a bank, `w` mm wide. */
function chipRows(bank: string[], size: number, w: number): string[][] {
  const rows: string[][] = [[]];
  let used = 0;
  for (const word of bank) {
    const cw = rw(word, size) + 7;
    if (used + cw > w && rows[rows.length - 1].length) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(word);
    used += cw + 3;
  }
  return bank.length ? rows : [];
}

function bankOps(ops: DrawOp[], bank: string[], size: number, x: number, y: number, w: number): number {
  let cy = y;
  for (const row of chipRows(bank, size, w)) {
    let cx = x;
    for (const word of row) cx += chip(ops, word, cx, cy, size) + 3;
    cy += 10;
  }
  return cy - y;
}
const bankHeight = (bank: string[] | undefined, size: number, w: number) => (bank?.length ? chipRows(bank, size, w).length * 10 + 1 : 0);

function headingLines(text: string, w: number): string[] {
  return wrap(text, HEAD, w - 2, w - 2);
}
const headingHeight = (text: string, w: number) => headingLines(text, w).length * 5.4 + 2.2;
function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  headingLines(text, w).forEach((l, k) => ops.push({ t: 'text', x, y: y + 4.4 + k * 5.4, text: l, size: HEAD, fill: INK, weight: 'bold' }));
}

// ───────────────────────── text with boxes and options ─────────────────────────

type Part = { kind: 'text'; text: string } | { kind: 'slot'; line: boolean };
function parts(text: string): Part[] {
  const out: Part[] = [];
  for (const piece of text.split(/(\{\}|\{_\})/)) {
    if (piece === '{}') out.push({ kind: 'slot', line: false });
    else if (piece === '{_}') out.push({ kind: 'slot', line: true });
    else if (piece) out.push({ kind: 'text', text: piece });
  }
  return out;
}

/** The x of every part of a fill line at `size` (scale `k` for the slots), and its width. */
function fillPass(ps: Part[], size: number, slot: number, k: number): { xs: number[]; width: number } {
  // the pen moves by the measured width; a text never starts before the estimated end of the text before it (fence), so
  // the layout checks, which measure with the estimate, never find two texts on each other
  let cx = 0;
  let fence = 0;
  const xs: number[] = [];
  ps.forEach((p, i) => {
    if (p.kind === 'text') {
      const t = p.text.trim();
      const lead = /^\s/.test(p.text) ? tw(' ', size) : i > 0 ? 2 : 0;
      const x = Math.max(cx + lead, fence);
      xs.push(x);
      fence = x + rw(t, size) + 0.3;
      cx = x + tw(t, size) + (/\s$/.test(p.text) ? tw(' ', size) : 1);
    } else {
      xs.push(cx);
      cx += (slot + 0.4) * k;
    }
  });
  return { xs, width: Math.max(cx, fence) };
}

const SLOT_H = 8;
/** A line of text with boxes and writing lines, left at x, centred on cy, shrunk to `maxW`. */
function fillLine(ops: DrawOp[], text: string, x: number, cy: number, maxW: number, size0: number, slot: number): void {
  const ps = parts(text);
  const k = Math.min(1, maxW / fillPass(ps, size0, slot, 1).width);
  const size = size0 * k;
  const { xs } = fillPass(ps, size, slot, k);
  ps.forEach((p, i) => {
    const px = x + xs[i];
    if (p.kind === 'text') {
      if (p.text.trim()) ops.push({ t: 'text', x: px, y: cy + size * 0.36, text: p.text.trim(), size, fill: INK });
    } else if (p.line) ops.push({ t: 'line', x1: px, y1: cy + size * 0.5, x2: px + slot * k, y2: cy + size * 0.5, stroke: INK, strokeWidth: 0.35 });
    else box(ops, px, cy - (SLOT_H * k) / 2, slot * k, SLOT_H * k);
  });
}

function pill(ops: DrawOp[], text: string, x: number, cy: number, size: number): number {
  const w = rw(text, size);
  ops.push({ t: 'rect', x, y: cy - size * 0.8, w: w + 4, h: size * 1.6, rx: size * 0.75, fill: PAPER, stroke: LIGHT, strokeWidth: 0.45 });
  ops.push({ t: 'text', x: x + 2, y: cy + size * 0.36, text, size, fill: INK, weight: 'bold' });
  return w + 4;
}

function choiceWidth(text: string, opts: string[], size: number): number {
  const [before, after = ''] = text.split('{}');
  const o = opts.reduce((s, x) => s + rw(x, size) + 4, 0) + (opts.length - 1) * (rw('/', size) + 3);
  return (before.trim() ? rw(before.trim(), size) + 2 : 0) + o + (after.trim() ? rw(after.trim(), size) + 2 : 0);
}

function choiceLine(ops: DrawOp[], text: string, opts: string[], x: number, cy: number, maxW: number, size0: number): void {
  // the pills' padding and the gaps do not shrink with the text
  const [b0, a0 = ''] = text.split('{}');
  const fixed = opts.length * 4 + (opts.length - 1) * 3 + (b0.trim() ? 2 : 0) + (a0.trim() ? 2 : 0);
  const size = Math.min(size0, (size0 * (maxW - fixed)) / (choiceWidth(text, opts, size0) - fixed));
  const [before, after = ''] = text.split('{}');
  let cx = x;
  if (before.trim()) {
    ops.push({ t: 'text', x: cx, y: cy + size * 0.36, text: before.trim(), size, fill: INK });
    cx += rw(before.trim(), size) + 2;
  }
  opts.forEach((o, k) => {
    if (k) {
      ops.push({ t: 'text', x: cx + 1.2, y: cy + size * 0.36, text: '/', size, fill: LIGHT });
      cx += rw('/', size) + 3;
    }
    cx += pill(ops, o, cx, cy, size);
  });
  if (after.trim()) ops.push({ t: 'text', x: cx + 2, y: cy + size * 0.36, text: after.trim(), size, fill: INK });
}

// ───────────────────────── the tasks ─────────────────────────

interface Laid {
  height: number;
  draw: (ops: DrawOp[], x: number, y: number) => void;
}

const LINE = 11.5;

/** A task's height and drawing, `w` mm wide, for the class `lv` (the heading drawn first). */
function layTask(task: OrtTask, lv: OrtLevel, w: number): Laid {
  const size = BODY[lv];
  const head = headingHeight(task.heading, w);
  const withHead = (h: number, draw: (ops: DrawOp[], x: number, y: number) => void): Laid => ({
    height: head + h,
    draw: (ops, x, y) => {
      headingOps(ops, task.heading, x, y, w);
      draw(ops, x, y + head);
    },
  });
  switch (task.t) {
    case 'circle': {
      // the words of each line spaced out, wrapped when a line is too long
      const gap = rw('  ', size) + 3;
      const placed = task.lines.map((line) => {
        const out: { word: string; x: number; row: number }[] = [];
        let cx = 0;
        let row = 0;
        for (const word of line.words) {
          const ww = rw(word, size);
          if (cx > 0 && cx + ww > w - 9) {
            row++;
            cx = 0;
          }
          out.push({ word, x: cx, row });
          cx += ww + gap;
        }
        return out;
      });
      const h = placed.reduce((s, p) => s + (p[p.length - 1].row + 1) * LINE, 0);
      return withHead(h, (ops, x, y) => {
        let cy = y;
        placed.forEach((p, i) => {
          if (task.lines.length > 1) ops.push({ t: 'text', x, y: cy + LINE / 2 + 1.3, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          for (const it of p) ops.push({ t: 'text', x: x + 8 + it.x, y: cy + it.row * LINE + LINE / 2 + size * 0.36, text: it.word, size, fill: INK });
          cy += (p[p.length - 1].row + 1) * LINE;
        });
      });
    }
    case 'rewrite': {
      const items = task.items.map((it) => ({ ...it, rows: rowsFor(lv, it.answer, w - 8) }));
      const pitch = rowPitch(lv);
      const h = items.reduce((s, it) => s + 8 + it.rows * pitch + 1, 0);
      return withHead(h, (ops, x, y) => {
        let cy = y;
        items.forEach((it, i) => {
          const hint = it.hint ? `  ${it.hint}` : '';
          const room = w - 8 - (hint ? rw(hint, size) + 2 : 0);
          const s = fitSize(it.shown, size, room);
          ops.push({ t: 'text', x, y: cy + 5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          ops.push({ t: 'text', x: x + 8, y: cy + 5.2, text: it.shown, size: s, fill: INK });
          if (hint) ops.push({ t: 'text', x: x + 8 + rw(it.shown, s) + 3, y: cy + 5.2, text: it.hint!, size: s, fill: MUTED, weight: 'bold' });
          writeRows(ops, lv, x + 8, cy + 7.5, w - 8, it.rows);
          cy += 8 + it.rows * pitch + 1;
        });
      });
    }
    case 'sort': {
      const bankH = bankHeight(task.bank, size, w);
      const n = task.columns.length;
      const colW = (w - (n - 1) * 4) / n;
      const pitch = rowPitch(lv);
      return withHead(bankH + 2 + 8 + 1.5 + task.rows * pitch, (ops, x, y) => {
        bankOps(ops, task.bank, size, x, y, w);
        const top = y + bankH + 2;
        task.columns.forEach((c, k) => {
          const cx = x + k * (colW + 4);
          ops.push({ t: 'rect', x: cx, y: top, w: colW, h: 8, rx: 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
          ops.push({ t: 'text', x: cx + colW / 2, y: top + 5.6, text: c, size: fitSize(c, 4.4, colW - 4), fill: INK, weight: 'bold', align: 'center' });
          writeRows(ops, lv, cx, top + 9.5, colW, task.rows);
        });
      });
    }
    case 'choice': {
      const cols = task.cols ?? 1;
      const rows = Math.ceil(task.items.length / cols);
      const colW = w / cols;
      return withHead(rows * LINE, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const cx = x + Math.floor(i / rows) * colW;
          const cy = y + (i % rows) * LINE + LINE / 2;
          ops.push({ t: 'text', x: cx, y: cy + 1.3, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          choiceLine(ops, it.text, it.options, cx + 8, cy, colW - 12, size);
        });
      });
    }
    case 'fill': {
      const cols = task.cols ?? 1;
      const rows = Math.ceil(task.items.length / cols);
      const colW = w / cols;
      const bankH = bankHeight(task.bank, size, w);
      const leadLines = (task.lead ?? []).flatMap((l) => wrap(l, size - 0.6, w - 2));
      const leadH = leadLines.length ? leadLines.length * 5.6 + 1.5 : 0;
      return withHead(bankH + leadH + rows * LINE, (ops, x, y) => {
        if (task.bank) bankOps(ops, task.bank, size, x, y, w);
        leadLines.forEach((l, k) => ops.push({ t: 'text', x, y: y + bankH + 4.4 + k * 5.6, text: l, size: size - 0.6, fill: '#334155', weight: 'bold' }));
        const top = y + bankH + leadH;
        task.items.forEach((it, i) => {
          const cx = x + Math.floor(i / rows) * colW;
          const cy = top + (i % rows) * LINE + LINE / 2;
          ops.push({ t: 'text', x: cx, y: cy + 1.3, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          fillLine(ops, it.text, cx + 8, cy, colW - 12, size, task.box);
        });
      });
    }
    case 'cards': {
      const bankH = 10;
      const cols = 3;
      const rows = Math.ceil(task.cards.length / cols);
      const cw = (w - (cols - 1) * 4) / cols;
      const ch = 30;
      return withHead(bankH + rows * (ch + 3), (ops, x, y) => {
        // the groups to choose from, centred
        const bw = task.bank.reduce((s, b) => s + rw(b, size) + 10, 0) - 3;
        let bx = x + (w - bw) / 2;
        for (const b of task.bank) bx += chip(ops, b, bx, y, size) + 3;
        task.cards.forEach((c, i) => {
          const cx = x + (i % cols) * (cw + 4);
          const cy = y + bankH + Math.floor(i / cols) * (ch + 3);
          ops.push({ t: 'rect', x: cx, y: cy, w: cw, h: ch, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.6 });
          ops.push(...iconOps(c.pic, cx + cw / 2, cy + 10, 15));
          const l = letters(c.word);
          const before = l.slice(0, c.at).join('');
          const after = l.slice(c.at + c.len).join('');
          const ts = 6;
          const bwid = c.len * 3.6 + 3;
          const total = (before ? rw(before, ts) + 1 : 0) + bwid + (after ? rw(after, ts) + 1 : 0);
          let tx = cx + (cw - total) / 2;
          const base = cy + ch - 5;
          if (before) {
            ops.push({ t: 'text', x: tx, y: base, text: before, size: ts, fill: INK, weight: 'bold' });
            tx += rw(before, ts) + 1;
          }
          box(ops, tx, base - 6.4, bwid, 8.2);
          tx += bwid + 1;
          if (after) ops.push({ t: 'text', x: tx, y: base, text: after, size: ts, fill: INK, weight: 'bold' });
          ops.push({ t: 'text', x: cx + 2.5, y: cy + 4.6, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
        });
      });
    }
    case 'match': {
      const pics = task.left.some((s) => s.pic);
      const rowH = pics ? 23 : 12;
      const side = (ops: DrawOp[], s: Side, cx: number, cy: number, align: 'left' | 'right', edge: number) => {
        if (s.pic) {
          ops.push({ t: 'rect', x: cx - 10.5, y: cy - 10, w: 21, h: 20, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
          ops.push(...iconOps(s.pic, cx, cy, 16));
        } else {
          const tw = rw(s.text!, size) + 8;
          const bx = align === 'right' ? edge - tw : edge;
          ops.push({ t: 'rect', x: bx, y: cy - 4.5, w: tw, h: 9, rx: 4.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
          ops.push({ t: 'text', x: bx + tw / 2, y: cy + size * 0.36, text: s.text!, size, fill: INK, weight: 'bold', align: 'center' });
        }
      };
      return withHead(task.left.length * rowH, (ops, x, y) => {
        const lx = x + w * (pics ? 0.27 : 0.4);
        const rx = x + w * (pics ? 0.73 : 0.6);
        task.left.forEach((s, i) => {
          const cy = y + i * rowH + rowH / 2;
          side(ops, s, pics ? lx - 6 : lx, cy, 'right', lx - 4);
          ops.push({ t: 'circle', cx: pics ? lx + 7 : lx, cy, r: 1.3, fill: INK });
        });
        task.right.forEach((s, i) => {
          const cy = y + i * rowH + rowH / 2;
          side(ops, s, pics ? rx + 6 : rx, cy, 'left', rx + 4);
          ops.push({ t: 'circle', cx: pics ? rx - 7 : rx, cy, r: 1.3, fill: INK });
        });
      });
    }
    case 'pick': {
      const rowH = 22;
      return withHead(task.rows.length * rowH, (ops, x, y) => {
        task.rows.forEach((r, i) => {
          const cy = y + i * rowH + rowH / 2;
          ops.push({ t: 'text', x, y: cy + 1.3, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          if (r.pic) {
            ops.push({ t: 'rect', x: x + 8, y: cy - 10.5, w: 22, h: 21, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
            ops.push(...iconOps(r.pic, x + 19, cy, 16));
            ops.push({ t: 'line', x1: x + 36, y1: cy, x2: x + 56, y2: cy, stroke: LIGHT, strokeWidth: 0.4, dash: [1.2, 1] });
          } else if (r.text) {
            const lines = wrap(r.text, size, w * 0.58);
            lines.forEach((l, k) => ops.push({ t: 'text', x: x + 8, y: cy + size * 0.36 + (k - (lines.length - 1) / 2) * (size * 1.4), text: l, size, fill: INK }));
          }
          const ox = r.pic ? x + 62 : x + w - 2 * 26;
          r.options.forEach((o, k) => {
            const bx = ox + k * 26;
            ops.push({ t: 'rect', x: bx, y: cy - 10.5, w: 22, h: 21, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
            ops.push(...iconOps(o, bx + 11, cy, 16));
          });
        });
      });
    }
    case 'alpha': {
      const per = 16;
      const side = Math.min(11, (w - (per - 1) * 0.8) / per);
      return withHead(2 * (side + 2) + 1, (ops, x, y) => {
        task.letters.forEach((l, i) => {
          const row = Math.floor(i / per);
          const col = i % per;
          const bx = x + col * (side + 0.8);
          const by = y + row * (side + 2);
          ops.push({ t: 'rect', x: bx, y: by, w: side, h: side, rx: 1.4, fill: l ? SOFT : PAPER, stroke: l ? CELL_STROKE : INK, strokeWidth: l ? 0.45 : 0.55 });
          if (l) ops.push({ t: 'text', x: bx + side / 2, y: by + side / 2 + 2.2, text: l, size: 6, fill: INK, weight: 'bold', align: 'center' });
        });
      });
    }
    case 'order': {
      const gh = 23;
      return withHead(task.groups.length * gh, (ops, x, y) => {
        task.groups.forEach((g, gi) => {
          const top = y + gi * gh;
          if (task.groups.length > 1) ops.push({ t: 'text', x, y: top + 5.6, text: letterOf(gi), size: 3.5, fill: MUTED, weight: 'bold' });
          const n = g.words.length;
          const slot = (w - 8) / n;
          g.words.forEach((word, k) => {
            const cx = x + 8 + (k + 0.5) * slot;
            const cw = rw(word, size) + 7;
            ops.push({ t: 'rect', x: cx - cw / 2, y: top + 1, w: cw, h: 8, rx: 4, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
            ops.push({ t: 'text', x: cx, y: top + 5 + size * 0.36, text: word, size, fill: INK, weight: 'bold', align: 'center' });
            box(ops, cx - 4.5, top + 11, 9, 9);
          });
        });
      });
    }
    case 'name': {
      const n = task.cards.length;
      const cw = (w - (n - 1) * 5) / n;
      const pitch = rowPitch(lv);
      return withHead(24 + pitch + 2, (ops, x, y) => {
        task.cards.forEach((c, i) => {
          const cx = x + i * (cw + 5);
          ops.push({ t: 'rect', x: cx, y, w: cw, h: 24 + pitch + 1, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
          ops.push(...iconOps(c.pic, cx + cw / 2, y + 12, 18));
          ops.push({ t: 'text', x: cx + 2.5, y: y + 4.6, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
          writeRows(ops, lv, cx + 3, y + 23, cw - 6, 1);
        });
      });
    }
    case 'write': {
      const pitch = rowPitch(lv);
      const lines = task.half ? 1 : task.prompts.length;
      return withHead(lines * (pitch + 1), (ops, x, y) => {
        task.prompts.forEach((p, i) => {
          const colW = task.half ? (w - 6) / task.prompts.length : w;
          const cx = task.half ? x + i * (colW + 6) : x;
          const cy = task.half ? y : y + i * (pitch + 1);
          const lw = p ? rw(p, size) + 3 : 0;
          if (p) ops.push({ t: 'text', x: cx, y: cy + 100 * RULE_S[lv], text: p, size, fill: INK, weight: 'bold' });
          writeRows(ops, lv, cx + lw, cy, colW - lw, 1);
        });
      });
    }
    case 'split': {
      const pitch = rowPitch(lv);
      const s = RULE_S[lv];
      const itemH = 8 + 2 * pitch + 2;
      return withHead(task.items.length * itemH, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const top = y + i * itemH;
          ops.push({ t: 'text', x, y: top + 5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
          ops.push({ t: 'text', x: x + 8, y: top + 5.2, text: `(${it.word})`, size, fill: INK, weight: 'bold' });
          const start = cursiveLine(it.start, x + 10, top + 8 + 100 * s, s, INK);
          // the row ends where a left part of the word and its hyphen fit, never the whole word: room for the shortest left
          // part at least, for the longest at most, and never more than seven tenths of the word
          const wid = (t: string) => cursiveLine(t, 0, 0, s).width;
          const lefts = it.answers.map((a) => wid(`${a.split('-')[0]}-`));
          const room = Math.max(Math.min(...lefts) + 4, Math.min(Math.max(...lefts) + 4, 0.7 * wid(it.word)));
          const end = Math.min(x + w - 2, x + 10 + start.width + 4 + room);
          writeRows(ops, lv, x + 8, top + 8, end - x - 8, 2);
          ops.push(...start.ops);
          ops.push({ t: 'line', x1: end, y1: top + 7, x2: end, y2: top + 8 + 2 * pitch, stroke: MARGIN_RED, strokeWidth: 0.6 });
        });
      });
    }
  }
}

/** Numbers the headings („1. …”). */
function numbered(tasks: OrtTask[]): OrtTask[] {
  return tasks.map((t, i) => ({ ...t, heading: `${i + 1}. ${t.heading}` }) as OrtTask);
}

/** The tasks of a sheet laid out from `top` to BOTTOM: their places (the spare room spread between them). */
export function ortLayout(sheet: OrtSheet, top: number): { tasks: OrtTask[]; laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const tasks = numbered(sheet.tasks);
  const laid = tasks.map((t) => layTask(t, sheet.level, w));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, BOTTOM - top - used);
  const gap = GAP + Math.min(10, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { tasks, laid, ys, bottom: y - gap };
}

function ortPage(config: WorksheetConfig, sheet: OrtSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = ortLayout(sheet, top + 2);
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildOrtPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isOrtItem(item)) return null;
  return ortPage(config, ortSheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

const sideName = (s: Side) => s.text ?? s.name ?? '';

/** The answers of one task, each a short text („a) s-a”). */
export function ortTaskAnswers(task: OrtTask): string[] {
  switch (task.t) {
    case 'circle':
      return task.answers.map((a, i) => (task.answers.length > 1 ? `${letterOf(i)} ${a}` : a));
    case 'rewrite':
      return task.items.map((it, i) => `${letterOf(i)} ${it.answer}`);
    case 'sort':
      return task.columns.map((c, k) => `${c}: ${task.answers[k].join(', ')}`);
    case 'choice':
      return task.items.map((it, i) => `${letterOf(i)} ${it.options[it.answer]}`);
    case 'fill':
      return task.items.map((it, i) => {
        if (it.answers[0] === '(nimic)') return `${letterOf(i)} fără linie de dialog`;
        let k = 0;
        const filled = it.text.replace(/\{_?\}/g, () => it.answers[k++] ?? '').replace(/\s+/g, ' ').trim();
        // a letter, a sign or a group in a word: the word and what goes in the box; a sentence: the sentence filled
        const short = it.answers.every((a) => letters(a).length <= 3) && letters(filled).length <= 16;
        return `${letterOf(i)} ${short ? `${filled} (${it.answers.join(', ')})` : filled}`;
      });
    case 'cards':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word} (${letters(c.word).slice(c.at, c.at + c.len).join('')})`);
    case 'match':
      return task.left.map((s, i) => `${sideName(s)} – ${sideName(task.right[task.answer[i]])}`);
    case 'pick':
      return task.rows.map((r, i) => `${letterOf(i)} imaginea ${r.answer + 1} (${r.say})`);
    case 'alpha':
      return [`Literele care lipsesc: ${task.letters.flatMap((l, i) => (l ? [] : [ALPHABET[i]])).join(', ')}`];
    case 'order':
      return task.groups.map((g, i) => `${task.groups.length > 1 ? `${letterOf(i)} ` : ''}${g.words.map((wd) => `${wd} ${g.answer.indexOf(wd) + 1}`).join(', ')} (${g.answer.join(', ')})`);
    case 'name':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word}`);
    case 'write':
      return [task.answer];
    case 'split':
      return task.items.map((it, i) => `${letterOf(i)} ${it.answers.join(' sau ')}`);
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function ortKeySection(item: string): KeySection | null {
  if (!isOrtItem(item)) return null;
  const sheet = ortSheet(item);
  const entries = sheet.tasks.flatMap((t, i) => ortTaskAnswers(t).map((a) => `${i + 1}. ${a}`));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: ortLabel(item), entries, perLine: longest > 44 ? 1 : longest > 28 ? 2 : 3 };
}

export { LEVEL_LONG as ORT_LEVEL_LONG };
