import type { ContentCategory, PageLayout, PageRest, PageShare, WorksheetConfig } from '@/types';
import type { DrawOp } from '@/lib/glyphs/types';
import { textWidthMm } from '@/lib/book/text';
import { normalizeKey } from '@/lib/glyphs/data';
import { isPicMathItem } from './fise2-sets';

/**
 * „Aranjarea paginii” — the composed page, in a simple, template-based form (the owner's request: teachers
 * could not personalise ready-made sheets, so they copied them into Word to mix them):
 *
 *   1. Instrucțiune: the teacher's own instruction under the header, in the sheet's style (1–3 lines, ≤ 200
 *      characters). On a sheet that prints its own instruction it takes that one's place; on the traced rows it
 *      goes under the header. Empty: the sheet as it always was.
 *   2. Coloane: the exercise items in 1–4 columns, where the sheet is made of items (the math grids). The traced
 *      rows stay full width.
 *   3. Ocupă: the exercise takes the whole page, 3/4 or 1/2; the rest is free (writing lines or an empty box)
 *      or a second exercise of the same picker (adunări on the top half, compară numerele under it). How many
 *      rows fit is computed from the room, never under the sheets' minimum sizes.
 *
 * Kept light (no glyph drawing, no sheet builders): the store, sanitizeConfig and the controls read it; the
 * builders (layout.ts, math.ts, words-pages.ts) draw with it.
 */

export const MAX_INSTRUCTION = 200;
export const MAX_INSTRUCTION_LINES = 3;
export const PAGE_SHARES: readonly PageShare[] = ['full', '3/4', '1/2'];
export const PAGE_RESTS: readonly PageRest[] = ['lines', 'blank', 'other'];
export const MAX_COLS = 4;

/**
 * The math sheets made of a grid of exercise items (math.ts: not drawn, not the picture sums): they take
 * columns, a share of the page and a second exercise. Kept here (not imported from math.ts) so the store
 * stays light; a test checks they are the grid types of math.ts.
 */
export const GRID_MATH_TYPES: readonly string[] = ['cmp', 'add', 'sub', 'mix', 'missing', 'seq', 'nbr', 'mul', 'div', 'mulmiss', 'three'];
/** „Completează literele care lipsesc” (words-pages.ts): eight word cards, in one or two columns. */
const MISS_ITEM = /^miss:[1-6]$/;

/** Whether an item is laid out as items in a block (columns, a share of the page, a second exercise). */
export function isComposableItem(category: ContentCategory, item: string): boolean {
  if (category === 'math') return GRID_MATH_TYPES.includes(item);
  // … and the scenes of „Socotim cu imagini” and the rows of „Compară grupurile” (fise2-sets.ts, socotim-pages.ts)
  if (category === 'games') return MISS_ITEM.test(item) || isPicMathItem(item);
  return false;
}

/** The columns an item can take: the math grids 1–4, the word cards 1–2. */
export function maxColsOf(category: ContentCategory, item: string): number {
  if (category === 'math' && GRID_MATH_TYPES.includes(item)) return MAX_COLS;
  if (category === 'games' && (MISS_ITEM.test(item) || isPicMathItem(item))) return 2;
  return 1;
}

/** The categories traced in rows (letters, numbers, shapes, patterns): instruction and share, no columns. */
const ROW_CATEGORIES: readonly ContentCategory[] = ['letters', 'numbers', 'shapes', 'prewrite'];

/** A teacher's instruction as it is kept: one form for ş/ș, no control characters, at most 3 lines and 200 characters. */
export function cleanInstruction(text: unknown): string {
  if (typeof text !== 'string') return '';
  const lines = normalizeKey(text)
    // eslint-disable-next-line no-control-regex -- the control characters are what is removed
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim());
  // empty lines at the ends go; at most three lines are kept (the rest joins the third)
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  const kept = lines.length > MAX_INSTRUCTION_LINES ? [...lines.slice(0, MAX_INSTRUCTION_LINES - 1), lines.slice(MAX_INSTRUCTION_LINES - 1).filter(Boolean).join(' ')] : lines;
  return kept.join('\n').slice(0, MAX_INSTRUCTION).trim();
}

/**
 * „Aranjarea paginii” from outside (storage, a link, a saved sheet): only known values, only what the category
 * can use; undefined when nothing is left (the sheet as it always was).
 */
export function sanitizePageLayout(raw: unknown, category: ContentCategory, fits: (item: string) => boolean = () => true): PageLayout | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const out: PageLayout = {};
  const instruction = cleanInstruction(r.instruction);
  if (instruction) out.instruction = instruction;
  if (typeof r.cols === 'number' && Number.isInteger(r.cols) && r.cols >= 1 && r.cols <= MAX_COLS && !ROW_CATEGORIES.includes(category)) out.cols = r.cols;
  if (r.share === '3/4' || r.share === '1/2') out.share = r.share;
  if (out.share && (r.rest === 'lines' || r.rest === 'blank' || r.rest === 'other')) out.rest = r.rest;
  if (out.rest === 'other') {
    const second = typeof r.second === 'string' && isComposableItem(category, r.second) && fits(r.second) ? r.second : undefined;
    if (second) out.second = second;
    // no second exercise that this category draws: the rest is writing lines
    else out.rest = 'lines';
  }
  return Object.keys(out).length ? out : undefined;
}

/** The page layout of a sheet, read the same way everywhere (unset fields: the sheet as it always was). */
export interface ComposeSettings {
  instruction: string;
  cols: number | null;
  /** The share of the page the (first) exercise takes: 1, 0.75 or 0.5. */
  share: number;
  rest: PageRest;
  second: string | null;
}

export function composeOf(config: Pick<WorksheetConfig, 'pageLayout'>): ComposeSettings {
  const l = config.pageLayout;
  const share = l?.share === '1/2' ? 0.5 : l?.share === '3/4' ? 0.75 : 1;
  const rest: PageRest = share < 1 && l?.rest ? l.rest : 'lines';
  return {
    instruction: cleanInstruction(l?.instruction),
    cols: typeof l?.cols === 'number' && l.cols >= 1 && l.cols <= MAX_COLS ? Math.round(l.cols) : null,
    share,
    rest: rest === 'other' && !l?.second ? 'lines' : rest,
    second: share < 1 && rest === 'other' && l?.second ? l.second : null,
  };
}

/** Whether a sheet asks for anything but its usual page (columns, a share, a second exercise). */
export function hasBlockLayout(c: ComposeSettings): boolean {
  return c.cols !== null || c.share < 1;
}

// ───────────────────────── what the controls offer ─────────────────────────

export interface LayoutOptions {
  /** The instruction field. */
  instruction: boolean;
  /** „Coloane” (1–4): the sheet has exercise items. */
  cols: boolean;
  /** The most columns its items take. */
  maxCols: number;
  /** The columns the sheet has when none are chosen. */
  defaultCols: number;
  /** „Ocupă”. */
  share: boolean;
  /** „Alt exercițiu” as the rest of the page. */
  second: boolean;
}

/** The sheets the layout is for: one activity a page (not an evaluation, a letter test or the lesson's own parts). */
export function layoutOptions(config: WorksheetConfig, defaultCols: (item: string) => number = () => 2): LayoutOptions {
  const none: LayoutOptions = { instruction: false, cols: false, maxCols: 1, defaultCols: 1, share: false, second: false };
  if (config.evaluation && (config.category === 'math' || config.category === 'games')) return none;
  if (config.category === 'letters' && config.lesson?.test) return none;
  if (config.category === 'letters' && config.lesson) return { ...none, instruction: true };
  if (ROW_CATEGORIES.includes(config.category)) return { ...none, instruction: true, share: !config.pagePerItem };
  if (config.category !== 'math' && config.category !== 'games') return none;
  const items = config.selectedItems.filter((i) => isComposableItem(config.category, i));
  const maxCols = items.length ? Math.min(...items.map((i) => maxColsOf(config.category, i))) : 1;
  return {
    instruction: true,
    cols: items.length > 0,
    maxCols,
    defaultCols: items.length ? defaultCols(items[0]) : 1,
    share: items.length > 0,
    second: items.length > 0,
  };
}

/** A suggestion for the instruction, by what the sheet practises (shown as a placeholder, inserted on a click). */
export function instructionSuggestion(config: WorksheetConfig, own?: (item: string) => string | undefined): string {
  const first = config.selectedItems[0];
  const fromSheet = first && own ? own(first) : undefined;
  if (fromSheet) return fromSheet;
  switch (config.category) {
    case 'letters':
      return config.lesson ? 'Citește și scrie frumos fiecare rând.' : 'Scrie de 3 ori fiecare literă.';
    case 'numbers':
      return 'Scrie fiecare cifră până la capătul rândului.';
    case 'shapes':
      return 'Trasează formele, apoi desenează-le singur.';
    case 'prewrite':
      return 'Trasează liniile fără să ridici creionul.';
    default:
      return 'Citește cu atenție și rezolvă.';
  }
}

// ───────────────────────── drawing ─────────────────────────

const INK = '#1e3a5f';
const RULE = '#cbd5e1';
const SOFT_EDGE = '#94a3b8';

/** The instruction in lines: the given size for one line, smaller for two or three, never past three lines. */
export function instructionLayout(text: string, maxW: number, size = 4.6): { lines: string[]; size: number } {
  const clean = cleanInstruction(text);
  if (!clean) return { lines: [], size };
  const wrap = (sz: number) => clean.split('\n').flatMap((para) => wrapWords(para, maxW, sz));
  // one line at the sheet's size; two a little smaller; three smaller again; then shrink until three lines hold it
  for (const sz of [size, size * 0.9, size * 0.8, size * 0.72, size * 0.65]) {
    const lines = wrap(sz);
    if (lines.length === 1 && sz === size) return { lines, size: sz };
    if (lines.length === 2 && sz <= size * 0.9) return { lines, size: sz };
    if (lines.length <= MAX_INSTRUCTION_LINES && sz <= size * 0.8) return { lines, size: sz };
  }
  const sz = size * 0.65;
  const lines = wrap(sz);
  return { lines: lines.slice(0, MAX_INSTRUCTION_LINES), size: sz };
}

/** Words to lines no wider than maxW (a word longer than a line stays whole on its own line). */
function wrapWords(text: string, maxW: number, size: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  // the app's width estimate is a little short for bold text: 6 % more, as the titles do
  const width = (t: string) => textWidthMm(t, size) * 1.06;
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || width(next) <= maxW) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The baseline of each line of an instruction whose band is centred on `centre` (the sheets' one line sits at y = 40). */
export function instructionBaselines(n: number, size: number, centre: number): number[] {
  const step = size * 1.18;
  const first = centre - ((n - 1) * step) / 2;
  return Array.from({ length: n }, (_, i) => first + i * step);
}

/**
 * The teacher's instruction in place of the sheet's own (a bold line at x = M, y = M + 28 on the math and game
 * pages): the same place and style, in up to three lines of the band between the header and the exercises.
 * A page without that line is left as it is. Returns the ops (the same array when nothing was replaced).
 */
export function replaceInstruction(ops: DrawOp[], text: string, x = 12, y = 40, maxW = 186): DrawOp[] {
  const at = ops.findIndex((o) => o.t === 'text' && o.weight === 'bold' && Math.abs(o.x - x) < 0.01 && Math.abs(o.y - y) < 0.01);
  if (at < 0) return ops;
  const own = ops[at] as Extract<DrawOp, { t: 'text' }>;
  const lines = instructionOps(text, x, y, maxW, own.size);
  if (!lines.length) return ops;
  return [...ops.slice(0, at), ...lines, ...ops.slice(at + 1)];
}

/** The instruction as text ops, its band centred on the baseline `y` of the sheet's one-line instruction (lines a little above). */
export function instructionOps(text: string, x: number, y: number, maxW: number, size = 4.6): DrawOp[] {
  const { lines, size: sz } = instructionLayout(text, maxW, size);
  // one line on the sheet's own baseline; two or three centred on it, a little higher (clear of the exercises under it)
  const lift = lines.length === 3 ? 1.5 : lines.length === 2 ? 0.5 : 0;
  return instructionBaselines(lines.length, sz, y - lift).map((by, i): DrawOp => ({ t: 'text', x, y: by, text: lines[i], size: sz, fill: INK, weight: 'bold' }));
}

/** The height an instruction takes above the rows of a traced sheet (layout.ts), with the room under it. */
export function instructionHeight(text: string, maxW: number, size = 4.6): number {
  const { lines, size: sz } = instructionLayout(text, maxW, size);
  return lines.length ? lines.length * sz * 1.18 + 3 : 0;
}

/** Where the exercise ends and the rest of the page starts: the share of the room, with a gap for the dividing line. */
export function splitRoom(top: number, bottom: number, share: number, gap = 6): { first: [number, number]; rest: [number, number]; line: number } {
  const y = top + (bottom - top) * share;
  return { first: [top, y - gap / 2], rest: [y + gap / 2, bottom], line: y };
}

/** The light dashed line between the exercise and the rest of the page. */
export function dividerOp(x0: number, x1: number, y: number): DrawOp {
  return { t: 'line', x1: x0, y1: y, x2: x1, y2: y, stroke: RULE, strokeWidth: 0.5, dash: [2, 1.6] };
}

/** Writing lines are this far apart (mm): the height of a line of a pupil's notebook with room for the descenders. */
export const FREE_LINE_STEP = 10;

/**
 * The free rest of the page: writing lines (light, 10 mm apart, the first a line under the top) or an empty box
 * with rounded corners, for a drawing or the teacher's own task.
 */
export function freeAreaOps(kind: PageRest, x0: number, x1: number, top: number, bottom: number): DrawOp[] {
  if (bottom - top < 8) return [];
  if (kind === 'blank') return [{ t: 'rect', x: x0, y: top + 1, w: x1 - x0, h: bottom - top - 2, rx: 3, stroke: SOFT_EDGE, strokeWidth: 0.5 }];
  const ops: DrawOp[] = [];
  for (let y = top + FREE_LINE_STEP; y <= bottom - 1; y += FREE_LINE_STEP) ops.push({ t: 'line', x1: x0, y1: y, x2: x1, y2: y, stroke: SOFT_EDGE, strokeWidth: 0.35 });
  return ops;
}

/** The heading of the second exercise: its instruction, bold, as the sheet's own instruction under the header. */
export function secondHeadingOps(text: string, x: number, top: number, maxW: number): { ops: DrawOp[]; height: number } {
  const { lines, size } = instructionLayout(text, maxW, 4.6);
  const ops = lines.map((line, i): DrawOp => ({ t: 'text', x, y: top + 5 + i * size * 1.18, text: line, size, fill: INK, weight: 'bold' }));
  return { ops, height: lines.length ? 5 + (lines.length - 1) * size * 1.18 + 4 : 0 };
}
