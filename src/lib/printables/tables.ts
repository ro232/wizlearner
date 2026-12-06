import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier } from '@/types';
import { tableColumnOps, tableRows, tableSize, type NumberTable } from '@/lib/worksheet/number-tables';
import { CROSS, DOT, type MulSign } from '@/lib/worksheet/mul-sign';
import { A4, INK, MUTED, colorAt, fitText, freeMark, page, pageBorder, type BorderStyle } from './common';

/**
 * „Tabla înmulțirii” / „Tabla adunării” for the classroom wall, A4 portrait:
 *  - list   the ten tables 1–10, complete, five columns in two rows;
 *  - grid   the table as a 10 × 10 square (Pitagora): the row number times (plus) the column number;
 *           the diagonal (3 · 3, 7 + 7) picked out;
 *  - blank  the same square with only the numbers on its edges, for the children to fill in.
 * The multiplication is printed with „·” (unset) or „×” (`mulSign: 'x'`), as on the math sheets (mul-sign.ts).
 */

export type PosterOp = 'mul' | 'add';
export type PosterStyle = 'list' | 'grid' | 'blank';
export const POSTER_OPS: PosterOp[] = ['mul', 'add'];
export const POSTER_STYLES: PosterStyle[] = ['list', 'grid', 'blank'];

export interface TablePosterOptions {
  op: PosterOp;
  style: PosterStyle;
  border: BorderStyle;
  /** „Semnul înmulțirii”: 'x' for „×”; unset, the dot „·”. */
  mulSign?: 'x';
}

const P = A4;
export const POSTER_TITLE: Record<PosterOp, string> = { mul: 'Tabla înmulțirii', add: 'Tabla adunării' };
/** The sign of the poster: „+”, or the multiplication sign chosen. */
const signOf = (op: PosterOp, mul: MulSign) => (op === 'mul' ? mul : '+');
const value = (op: PosterOp, a: number, b: number) => (op === 'mul' ? a * b : a + b);

/** A soft tint of a palette colour. */
function tint(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0');
  return `#${mix(n >> 16)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
}

/** The ten tables, complete, in two rows of five columns. */
function listOps(ops: DrawOp[], op: PosterOp, sign: MulSign, top: number, bottom: number): void {
  const x0 = 16, x1 = P.w - 16, gap = 3.5, bandGap = 7;
  const colW = (x1 - x0 - 4 * gap) / 5;
  const bandH = (bottom - top - bandGap) / 2;
  const headH = 9;
  // every table as big as the widest one (10 · 10 = 100), so the poster reads as one table
  const maxSize = tableSize({ rows: tableRows(op, 10) }, colW, (bandH - headH - 2.25) / 10);
  for (let n = 1; n <= 10; n++) {
    const col = (n - 1) % 5, band = Math.floor((n - 1) / 5);
    const t: NumberTable = { op, n, rows: tableRows(op, n), hidden: Array(10).fill(false), sign };
    const y = top + band * (bandH + bandGap);
    ops.push(...tableColumnOps(t, x0 + col * (colW + gap), colW, y, y + bandH, { color: n - 1, title: `${op === 'mul' ? 'Înmulțirea' : 'Adunarea'} cu ${n}`, headH, maxSize }));
  }
}

/** The 10 × 10 square: the numbers on the top and left edges, the results (or empty cells) inside. */
function gridOps(ops: DrawOp[], op: PosterOp, sign: MulSign, filled: boolean, top: number, bottom: number): void {
  const side = Math.min(P.w - 30, bottom - top);
  const cell = side / 11;
  // the square in the middle of the room under the title
  const x0 = (P.w - side) / 2, y0 = top + (bottom - top - side) / 2;
  const head = colorAt(1);
  const size = cell * (filled ? 0.42 : 0.46);
  const at = (c: number, r: number) => ({ x: x0 + c * cell, y: y0 + r * cell });
  // the corner: the sign (the small „·” of the font drawn larger; „×” as big as „+”)
  const dot = op === 'mul' && sign === DOT;
  ops.push({ t: 'rect', x: x0, y: y0, w: cell, h: cell, fill: INK });
  ops.push({ t: 'text', x: x0 + cell / 2, y: y0 + cell / 2 + cell * (dot ? 0.3 : 0.2), text: signOf(op, sign), size: cell * (dot ? 0.95 : 0.6), fill: '#FFFFFF', weight: 'bold', align: 'center' });
  for (let k = 1; k <= 10; k++) {
    const color = colorAt(k - 1);
    for (const p of [at(k, 0), at(0, k)]) {
      ops.push({ t: 'rect', x: p.x, y: p.y, w: cell, h: cell, fill: tint(color, 0.78) });
      ops.push({ t: 'text', x: p.x + cell / 2, y: p.y + cell / 2 + size * 0.4, text: String(k), size: size * 1.1, fill: color, weight: 'bold', align: 'center' });
    }
  }
  for (let r = 1; r <= 10; r++)
    for (let c = 1; c <= 10; c++) {
      const p = at(c, r);
      // the diagonal (3 · 3, 7 + 7) and every other row lightly shaded, to follow a row with the eye
      const fill = r === c ? tint(head, 0.82) : r % 2 === 0 ? '#F6F8FB' : undefined;
      if (fill) ops.push({ t: 'rect', x: p.x, y: p.y, w: cell, h: cell, fill });
      if (filled) ops.push({ t: 'text', x: p.x + cell / 2, y: p.y + cell / 2 + size * 0.36, text: String(value(op, r, c)), size, fill: INK, weight: 'bold', align: 'center' });
    }
  // the lines of the square, the edges thicker
  for (let k = 0; k <= 11; k++) {
    const w = k === 0 || k === 1 || k === 11 ? 0.7 : 0.3;
    ops.push({ t: 'line', x1: x0, y1: y0 + k * cell, x2: x0 + side, y2: y0 + k * cell, stroke: INK, strokeWidth: w });
    ops.push({ t: 'line', x1: x0 + k * cell, y1: y0, x2: x0 + k * cell, y2: y0 + side, stroke: INK, strokeWidth: w });
  }
}

export function buildTablePosterPages(o: TablePosterOptions, tier: Tier): PageOps[] {
  const ops: DrawOp[] = [];
  const sign: MulSign = o.mulSign === 'x' ? CROSS : DOT;
  pageBorder(ops, o.border, P, colorAt(o.op === 'mul' ? 1 : 2));
  const title = POSTER_TITLE[o.op];
  ops.push({ t: 'text', x: P.w / 2, y: 32, text: title, size: fitText(title, 12, P.w - 40), fill: INK, weight: 'bold', align: 'center' });
  const sub =
    o.style === 'list' ? (o.op === 'mul' ? `Tablele de la 1 la 10: 3 ${sign} 4 = 12` : 'Tablele de la 1 la 10: 3 + 4 = 7')
    : o.style === 'grid' ? (o.op === 'mul' ? `Rezultatul este unde se întâlnesc rândul și coloana: 3 ${sign} 4 = 12` : 'Rezultatul este unde se întâlnesc rândul și coloana: 3 + 4 = 7')
    : 'Completează fiecare căsuță: numărul rândului ' + (o.op === 'mul' ? 'înmulțit cu' : 'adunat cu') + ' numărul coloanei.';
  ops.push({ t: 'text', x: P.w / 2, y: 41, text: sub, size: fitText(sub, 4.4, P.w - 40), fill: MUTED, weight: 'bold', align: 'center' });
  if (o.style === 'list') listOps(ops, o.op, sign, 50, P.h - 22);
  else gridOps(ops, o.op, sign, o.style === 'grid', 52, P.h - 24);
  freeMark(ops, tier, P, P.w - 16, P.h - 14);
  return [page(P, ops)];
}
