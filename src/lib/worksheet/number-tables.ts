import type { DrawOp } from '@/lib/glyphs/types';
import type { WorksheetConfig } from '@/types';
import { fitSize } from './page-kit';
import { INK } from './rows';
import { DOT, times, type MulSign } from './mul-sign';

/**
 * „Tabla adunării / înmulțirii”: the tables of the numbers 1–10, one table per column,
 * three on a page, in three versions:
 *   full     the whole table, to read and learn (3 + 1 = 4 … 3 + 10 = 13; 3 · 1 = 3 … 3 · 10 = 30)
 *   empty    nothing after „=”, a box for every result
 *   partial  some results missing (how many: `missing` of the 10), drawn per table from the seed,
 *            so „Alte exerciții” hides other ones
 * Subtraction and division are the tables read backwards: 4 − 3 = 1 … 13 − 3 = 10; 3 : 3 = 1 …
 * 30 : 3 = 10 (every division exact).
 *
 * Programme: addition and subtraction, „Adunarea și scăderea în concentrul 0-31 / 0-100” (CP, clasa I);
 * multiplication and division, „Înmulțirea în concentrul 0-100”, „Împărțirea cu rest 0 în concentrul
 * 0-100” (clasa a II-a). The multiplication sign is the sheet's: „·” as on the other sheets of the site (multiply.ts)
 * or „×” (mul-sign.ts).
 */

export const TABLE_OPS = ['add', 'sub', 'mul', 'div'] as const;
export type TableOp = (typeof TABLE_OPS)[number];
export const TABLE_VERSIONS = ['full', 'empty', 'partial'] as const;
export type TableVersion = (typeof TABLE_VERSIONS)[number];
export const TABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** How many results a partial table hides, of its 10: the choices of the picker (5 = „jumătate”). */
export const TABLE_MISSING = [3, 5, 7] as const;

export interface TablesConfig {
  op: TableOp;
  /** The tables, 1–10, in order (all ten: „toate”). */
  numbers: number[];
  version: TableVersion;
  /** Partial: how many results are missing in each table, 1–9 (never all ten). */
  missing: number;
}

export const DEFAULT_TABLES: TablesConfig = { op: 'mul', numbers: [2], version: 'full', missing: 5 };
/** The free plan: the table of 2, as for the multiplication sheets (multiply.ts FREE_MATH_TABLE). */
export const FREE_TABLE_NUMBER = 2;

export const TABLE_OP_LABELS: Record<TableOp, string> = { add: 'Adunare', sub: 'Scădere', mul: 'Înmulțire', div: 'Împărțire' };
export const TABLE_VERSION_LABELS: Record<TableVersion, string> = { full: 'Completă', empty: 'Goală', partial: 'Parțială' };
const SIGN: Record<Exclude<TableOp, 'mul'>, string> = { add: '+', sub: '−', div: ':' };
/** The sign of an operation; the multiplication's is the sheet's („·” or „×”). */
const signOf = (op: TableOp, sign: MulSign) => (op === 'mul' ? sign : SIGN[op]);
/** „Tabla înmulțirii cu 3”, „Tabla împărțirii la 3”. */
const TABLE_NAME: Record<TableOp, string> = { add: 'adunării', sub: 'scăderii', mul: 'înmulțirii', div: 'împărțirii' };
const TABLE_PREP: Record<TableOp, string> = { add: 'cu', sub: 'cu', mul: 'cu', div: 'la' };

/** The settings of the sheet, every value checked (a saved sheet may hold anything). */
export function tablesOf(config: Pick<WorksheetConfig, 'mathTables'>): TablesConfig {
  const t = config.mathTables;
  const d = DEFAULT_TABLES;
  if (!t || typeof t !== 'object') return d;
  const op = (TABLE_OPS as readonly unknown[]).includes(t.op) ? t.op : d.op;
  const numbers = Array.isArray(t.numbers) ? TABLE_NUMBERS.filter((n) => t.numbers.includes(n)) : [];
  const version = (TABLE_VERSIONS as readonly unknown[]).includes(t.version) ? t.version : d.version;
  const missing = typeof t.missing === 'number' && Number.isFinite(t.missing) ? Math.min(9, Math.max(1, Math.round(t.missing))) : d.missing;
  return { op, numbers: numbers.length ? numbers : d.numbers, version, missing };
}

export interface TableRow {
  a: number;
  b: number;
  result: number;
}

/** The ten rows of the table of n: n + 1 … n + 10; (n + 1) − n … (n + 10) − n; n · 1 … n · 10; n : n … 10n : n. */
export function tableRows(op: TableOp, n: number): TableRow[] {
  return Array.from({ length: 10 }, (_, i) => {
    const k = i + 1;
    switch (op) {
      case 'add': return { a: n, b: k, result: n + k };
      case 'sub': return { a: n + k, b: n, result: k };
      case 'mul': return { a: n, b: k, result: n * k };
      default: return { a: n * k, b: n, result: k };
    }
  });
}

export interface NumberTable {
  op: TableOp;
  /** The multiplication sign of the table (unset: the sign of the build in progress, mul-sign.ts). */
  sign?: MulSign;
  n: number;
  rows: TableRow[];
  /** Which results the child writes (true: an empty box). */
  hidden: boolean[];
}

/**
 * The results a table hides: none, all, or `missing` of them (1–9) drawn with `rand`. Never all
 * ten in the partial version, never none either.
 */
export function hiddenRows(version: TableVersion, missing: number, rand: () => number): boolean[] {
  if (version === 'full') return Array(10).fill(false);
  if (version === 'empty') return Array(10).fill(true);
  const count = Math.min(9, Math.max(1, Math.round(missing)));
  const order = Array.from({ length: 10 }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const hide = new Set(order.slice(0, count));
  return order.map((_, i) => hide.has(i));
}

/** „Tabla înmulțirii cu 3”. */
export function tableName(op: TableOp, n: number): string {
  return `Tabla ${TABLE_NAME[op]} ${TABLE_PREP[op]} ${n}`;
}

/** The title of the sheet: „Tabla înmulțirii cu 3”, „Tabla adunării: 4, 5, 6”, „Tabla împărțirii (1–10)”. */
export function tablesTitle(t: Pick<TablesConfig, 'op' | 'numbers'>): string {
  if (t.numbers.length === 1) return tableName(t.op, t.numbers[0]);
  if (t.numbers.length === TABLE_NUMBERS.length) return `Tabla ${TABLE_NAME[t.op]} (1–10)`;
  return `Tabla ${TABLE_NAME[t.op]}: ${t.numbers.join(', ')}`;
}

export function tablesInstruction(version: TableVersion): string {
  if (version === 'full') return 'Citește tabla cu voce tare, apoi spune-o pe de rost.';
  if (version === 'empty') return 'Calculează și scrie fiecare rezultat în căsuță.';
  return 'Completează rezultatele care lipsesc.';
}

/** A row as text, for the answers page: „3 · 4 = 12”. */
export function rowText(op: TableOp, r: TableRow, sign: MulSign = times()): string {
  return `${r.a} ${signOf(op, sign)} ${r.b} = ${r.result}`;
}

/** Three tables on a page, one per column. */
export const TABLES_PER_PAGE = 3;

/** The tables of the sheet, a page each three of them. */
export function tablePages(tables: NumberTable[]): NumberTable[][] {
  const out: NumberTable[][] = [];
  for (let i = 0; i < tables.length; i += TABLES_PER_PAGE) out.push(tables.slice(i, i + TABLES_PER_PAGE));
  return out;
}

/** Soft colours for the header of each table (printable on an office printer). */
const HEAD_FILL = ['#FDEBD7', '#DCEBF7', '#DDF1E4', '#EFE3F4', '#D8EFEF'];
const HEAD_INK = ['#9A4A0B', '#1B5A8C', '#22774A', '#653A7C', '#0E6E6E'];
const STRIPE = '#F6F8FB';
const DIGIT = 0.6; // the width of a digit, in em (Nunito's figures are about 0.57 em)

/**
 * One table as a column: a coloured header, then ten rows with the numbers right aligned (units
 * under units), the signs and „=” on one line down the column, and the result or the box.
 */
export interface ColumnStyle {
  /** Which header colour (0…). */
  color?: number;
  /** The header text (unset: „Tabla înmulțirii cu 3”). */
  title?: string;
  headH?: number;
  /** At most this size for the numbers (a poster gives all its tables the size of the widest one). */
  maxSize?: number;
}

/** The em widths of a table's row: the numbers, the signs, the result or its box. */
function rowEms(t: Pick<NumberTable, 'rows'> & { hidden?: boolean[] }) {
  const len = (k: 'a' | 'b' | 'result') => Math.max(...t.rows.map((r) => String(r[k]).length));
  const gap = 0.45, signW = 0.75;
  // a box has room for the handwritten digits; a complete table only needs its printed result
  const boxEm = t.hidden?.some(Boolean) ? Math.max(1.9, len('result') * DIGIT + 0.9) : len('result') * DIGIT + 0.45;
  const totalEm = len('a') * DIGIT + gap + signW + gap + len('b') * DIGIT + gap + signW + gap + boxEm;
  return { len, gap, signW, boxEm, totalEm };
}

/** The size of the numbers of a table in a column `w` mm wide with rows `rowH` mm tall. */
export function tableSize(t: Pick<NumberTable, 'rows'> & { hidden?: boolean[] }, w: number, rowH: number): number {
  return Math.min(11, rowH * 0.5, (w - Math.min(8, w * 0.08)) / rowEms(t).totalEm);
}

export function tableColumnOps(t: NumberTable, x: number, w: number, top: number, bottom: number, style: ColumnStyle = {}): DrawOp[] {
  const ops: DrawOp[] = [];
  const { color = 0, title: name = tableName(t.op, t.n), headH = 12 } = style;
  ops.push({ t: 'rect', x, y: top, w, h: headH, rx: 3, fill: HEAD_FILL[color % HEAD_FILL.length] });
  const headSize = fitSize(name, Math.min(4.8, headH * 0.4), w - 6);
  ops.push({ t: 'text', x: x + w / 2, y: top + headH / 2 + headSize * 0.36, text: name, size: headSize, fill: HEAD_INK[color % HEAD_INK.length], weight: 'bold', align: 'center' });
  const y0 = top + headH + Math.min(3, headH * 0.25);
  const rowH = (bottom - y0) / t.rows.length;
  // the widths in em: the numbers, the sign, „=”, the box; the size fits the column and the row
  const { len, gap, signW, boxEm, totalEm } = rowEms(t);
  const size = Math.min(style.maxSize ?? Infinity, tableSize(t, w, rowH));
  const em = (k: number) => k * size;
  const left = x + (w - em(totalEm)) / 2;
  const aEnd = left + em(len('a') * DIGIT);
  const signX = aEnd + em(gap + signW / 2);
  const bX = aEnd + em(gap + signW + gap);
  const bEnd = bX + em(len('b') * DIGIT);
  const eqX = bEnd + em(gap + signW / 2);
  const boxX = bEnd + em(gap + signW + gap);
  const boxW = em(boxEm);
  const boxH = Math.min(size * 1.5, rowH - 2);
  const sign = t.sign ?? times();
  t.rows.forEach((r, i) => {
    const cy = y0 + i * rowH + rowH / 2;
    if (i % 2 === 1) ops.push({ t: 'rect', x, y: cy - rowH / 2, w, h: rowH, rx: 2, fill: STRIPE });
    const base = cy + size * 0.36;
    const text = (s: string, tx: number, align: 'left' | 'center' | 'right', fill = INK) => ops.push({ t: 'text', x: tx, y: base, text: s, size, fill, weight: 'bold', align });
    text(String(r.a), aEnd, 'right');
    // „·” is small in the font: a little larger, so it reads at a glance („×” is as big as „+”)
    if (t.op === 'mul' && sign === DOT) ops.push({ t: 'text', x: signX, y: base + size * 0.08, text: DOT, size: size * 1.35, fill: INK, weight: 'bold', align: 'center' });
    else text(signOf(t.op, sign), signX, 'center');
    // the second number left aligned, close to its sign (3 · 1, 3 · 10); „=” stays on one line down the column
    text(String(r.b), bX, 'left');
    text('=', eqX, 'center');
    if (t.hidden[i]) ops.push({ t: 'rect', x: boxX, y: cy - boxH / 2, w: boxW, h: boxH, rx: 1.6, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.5 });
    // the result right aligned where the box would be, so the units stay under one another
    else text(String(r.result), boxX + boxW - em(0.45), 'right', '#1B5A8C');
  });
  return ops;
}

/** A page of tables: up to three columns, side by side, from `top` to `bottom`. */
export function tablesPageOps(tables: NumberTable[], x0: number, x1: number, top: number, bottom: number, first = 0): DrawOp[] {
  const ops: DrawOp[] = [];
  const gap = 6;
  // fewer than three: wider columns (bigger digits), centred
  const colW = Math.min(100, (x1 - x0 - gap * (tables.length - 1)) / tables.length);
  const used = tables.length * colW + (tables.length - 1) * gap;
  const start = x0 + (x1 - x0 - used) / 2;
  tables.forEach((t, i) => ops.push(...tableColumnOps(t, start + i * (colW + gap), colW, top, bottom, { color: first + i })));
  return ops;
}

/** The count of results to write on a page (for the stars of the reward box). */
export const hiddenCount = (tables: NumberTable[]) => tables.reduce((s, t) => s + t.hidden.filter(Boolean).length, 0);

