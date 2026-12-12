import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { ACCENT, INK, PAPER } from './rows';
import type { KeyExtra, KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, fitSize, footer, frame } from './page-kit';
import { isRebusItem, rebusItems, rebusKindOf, rebusSetOf, type RebusKind } from './rebus-sets';
import { buildCrossword, buildVertRebus, type Crossword, type CwWord, type VertRebus } from './rebus';
import { currentVariant } from './variant';

/**
 * The pages of „Rebusuri” (rebus.ts builds the grids): the grid large at the top, the clues under it — pictures in
 * numbered cards, or short clues to read, across first, then down; the rows with a hidden word have their coloured column
 * and a line for the hidden word. The answers page lists the words and draws the grid filled in.
 *
 * The cells are at least 9 mm wide (a test checks every variant), for a child of 6–8 who writes a capital in each.
 */

const LEVEL_LONG: Record<string, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };
const LEVEL_SHORT: Record<string, string> = { CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };
export const REBUS_KIND_TITLES: Record<RebusKind, string> = { rebimg: 'Rebus cu imagini', rebdef: 'Rebus cu definiții', rebvert: 'Rebus cu cuvânt ascuns' };

/** The groups of the generator's picker. */
export const REBUS_GROUPS: { sec: 'citire'; title: string; text: string; kind: RebusKind }[] = [
  { sec: 'citire', kind: 'rebimg', title: 'Rebusuri: rebus cu imagini', text: 'Imaginile sunt indiciile: copilul scrie numele fiecăreia în rebus, câte o literă în căsuță (la clasa pregătitoare, prima literă este dată).' },
  { sec: 'citire', kind: 'rebdef', title: 'Rebusuri: rebus cu definiții', text: 'Definiții scurte de citit, pe teme: animale, școala, familia, corpul (clasa I); natură, plante, meserii (clasa a II-a).' },
  { sec: 'citire', kind: 'rebvert', title: 'Rebusuri: cuvântul ascuns', text: 'Rândurile rebusului clasic: pe coloana colorată se citește un cuvânt ascuns. Cu imagini (CP, clasa I) sau cu definiții (clasa I, a II-a).' },
];

/** The name of an item: „Rebus cu imagini: animale (clasa pregătitoare)”. */
export function rebusLabel(item: string): string {
  const set = rebusSetOf(item)!;
  return `${REBUS_KIND_TITLES[rebusKindOf(item)!]}: ${set.title} (${LEVEL_LONG[set.level]})`;
}

/** The button of an item in the picker: „CP: animale”. */
export function rebusShortLabel(item: string): string {
  const set = rebusSetOf(item)!;
  return `${LEVEL_SHORT[set.level]}: ${set.title}`;
}

/** The instruction of the sheet. */
export function rebusInstruction(item: string): string {
  const kind = rebusKindOf(item);
  const set = rebusSetOf(item);
  if (!kind || !set) return '';
  if (kind === 'rebimg') return 'Scrie numele fiecărei imagini în rebus, câte o literă în fiecare căsuță.';
  if (kind === 'rebdef') return 'Citește fiecare definiție și scrie cuvântul în rebus, câte o literă în fiecare căsuță.';
  return set.theme === 'imagini' ? 'Scrie numele fiecărei imagini pe rândul ei. Ce cuvânt se ascunde pe coloana colorată?' : 'Citește definițiile și completează rândurile. Ce cuvânt se ascunde pe coloana colorată?';
}

const ACROSS_HELP = 'Orizontal: de la stânga la dreapta. Vertical: de sus în jos. Numărul arată unde începe cuvântul.';

const KEY_FILL = '#FDE7CF';

/** One cell of the grid; `letter` printed (the answers), `hint` printed lightly (a given letter). */
function cellOps(ops: DrawOp[], x: number, y: number, s: number, opts: { n?: number; letter?: string; hint?: string; key?: boolean }): void {
  ops.push({ t: 'rect', x, y, w: s, h: s, fill: opts.key ? KEY_FILL : PAPER, stroke: opts.key ? ACCENT : INK, strokeWidth: opts.key ? 0.8 : 0.5 });
  if (opts.n) ops.push({ t: 'text', x: x + 0.8, y: y + Math.min(3, s * 0.26) + 0.5, text: String(opts.n), size: Math.min(3, s * 0.26), fill: INK, weight: 'bold' });
  const size = s * 0.5;
  const text = opts.letter ?? opts.hint;
  if (text) ops.push({ t: 'text', x: x + s / 2, y: y + s / 2 + size * 0.38 + (opts.n ? s * 0.06 : 0), text, size, fill: opts.letter ? INK : '#9AA5B4', weight: 'bold', align: 'center' });
}

/** The crossword at (x, y) with cells `s` mm wide; `filled`: the answers. */
export function crosswordOps(cw: Crossword, x: number, y: number, s: number, filled = false): DrawOp[] {
  const ops: DrawOp[] = [];
  const numbers = new Map(cw.words.map((w) => [w.row * cw.cols + w.col, w.n]));
  const firsts = new Set(cw.words.map((w) => w.row * cw.cols + w.col));
  cw.grid.forEach((ch, i) => {
    if (!ch) return;
    const r = Math.floor(i / cw.cols);
    const c = i % cw.cols;
    cellOps(ops, x + c * s, y + r * s, s, { n: numbers.get(i), letter: filled ? ch : undefined, hint: !filled && cw.given && firsts.has(i) ? ch : undefined });
  });
  return ops;
}

/** The rows with the hidden word at (x, y); the picture or the number in the `lead` mm left of the cells. */
export function vertOps(v: VertRebus, x: number, y: number, s: number, lead: number, filled = false): DrawOp[] {
  const ops: DrawOp[] = [];
  v.rows.forEach((row, i) => {
    const cy = y + i * s;
    const numX = x + (row.picture ? 0 : lead - 2);
    ops.push({ t: 'text', x: numX, y: cy + s / 2 + 1.5, text: `${i + 1}.`, size: Math.min(4.2, s * 0.36), fill: INK, weight: 'bold', align: row.picture ? 'left' : 'right' });
    if (row.picture && lead > 0) ops.push(...iconOps(row.picture, x + 7 + (lead - 9) / 2, cy + s / 2, Math.min(s * 0.92, lead - 9)));
    const x0 = x + lead + (v.keyCol - row.key) * s;
    // the coloured cell last, so its border stays whole
    const order = row.letters.map((_, k) => k).sort((a, b) => Number(a === row.key) - Number(b === row.key));
    for (const k of order) cellOps(ops, x0 + k * s, cy, s, { key: k === row.key, letter: filled ? row.letters[k] : undefined, hint: !filled && v.given && k === 0 ? row.letters[k] : undefined });
  });
  return ops;
}

/** The clue cards of the pictures: „Orizontal” and „Vertical”, each a row of numbered pictures. */
function pictureClues(ops: DrawOp[], words: CwWord[], top: number): number {
  const cw = 27;
  const ch = 25;
  const gap = 4;
  let y = top;
  for (const dir of ['across', 'down'] as const) {
    const list = words.filter((w) => w.dir === dir);
    if (!list.length) continue;
    ops.push({ t: 'text', x: M, y: y + 4, text: dir === 'across' ? 'Orizontal' : 'Vertical', size: 4.2, fill: INK, weight: 'bold' });
    y += 7;
    const perRow = Math.floor((W - 2 * M + gap) / (cw + gap));
    list.forEach((w, i) => {
      const cx = M + (i % perRow) * (cw + gap);
      const cy = y + Math.floor(i / perRow) * (ch + gap);
      ops.push({ t: 'rect', x: cx, y: cy, w: cw, h: ch, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
      ops.push({ t: 'text', x: cx + 2.5, y: cy + 5.5, text: String(w.n), size: 4.6, fill: INK, weight: 'bold' });
      ops.push(...iconOps(w.picture, cx + cw / 2 + 2.5, cy + ch / 2 + 1, 16));
    });
    y += Math.ceil(list.length / perRow) * (ch + gap) + 1;
  }
  return y - top;
}

/** The height the picture cards take. */
function pictureCluesHeight(words: CwWord[]): number {
  const perRow = Math.floor((W - 2 * M + 4) / 31);
  return (['across', 'down'] as const).reduce((h, dir) => {
    const n = words.filter((w) => w.dir === dir).length;
    return n ? h + 7 + Math.ceil(n / perRow) * 29 + 1 : h;
  }, 0);
}

const CLUE_SIZE = 4.2;
const CLUE_STEP = 6.6;

/** The clues to read, numbered: across, then down (or the rows of a hidden word, without a heading). */
function textClues(ops: DrawOp[], groups: { title?: string; lines: { n: number; clue: string }[] }[], top: number): number {
  let y = top;
  for (const g of groups) {
    if (g.title) {
      ops.push({ t: 'text', x: M, y: y + 4.5, text: g.title, size: 4.4, fill: INK, weight: 'bold' });
      y += 7.5;
    }
    for (const l of g.lines) {
      const text = l.clue;
      ops.push({ t: 'text', x: M + 7, y: y + 4.5, text: `${l.n}.`, size: CLUE_SIZE, fill: INK, weight: 'bold', align: 'right' });
      ops.push({ t: 'text', x: M + 9, y: y + 4.5, text, size: fitSize(text, CLUE_SIZE, W - 2 * M - 9), fill: INK });
      y += CLUE_STEP;
    }
    y += 1.5;
  }
  return y - top;
}

const textCluesHeight = (groups: { title?: string; lines: unknown[] }[]) => groups.reduce((h, g) => h + (g.title ? 7.5 : 0) + g.lines.length * CLUE_STEP + 1.5, 0);

const crossGroups = (cw: Crossword) => (['across', 'down'] as const)
  .map((dir) => ({ title: dir === 'across' ? 'Orizontal' : 'Vertical', lines: cw.words.filter((w) => w.dir === dir).map((w) => ({ n: w.n, clue: w.clue })) }))
  .filter((g) => g.lines.length);

/** The largest cell, mm, for each class: big for the youngest. */
const CELL_MAX: Record<string, number> = { CP: 18, I: 14, II: 12.5 };

/** Where the grid of a crossword goes and how large its cells are (the tests read it). */
export function crosswordLayout(item: string, cw: Crossword, top: number): { cell: number; x: number; y: number; cluesTop: number } {
  const set = rebusSetOf(item)!;
  const clues = rebusKindOf(item) === 'rebimg' ? pictureCluesHeight(cw.words) : textCluesHeight(crossGroups(cw));
  const room = BOTTOM - top - 4 - clues - 6;
  const cell = Math.min(CELL_MAX[set.level], (W - 2 * M) / cw.cols, room / cw.rows);
  const x = (W - cell * cw.cols) / 2;
  return { cell, x, y: top + 2, cluesTop: top + 2 + cell * cw.rows + 6 };
}

/** The lead (number and picture) and the cells of a hidden-word rebus (the tests read it). */
export function vertLayout(item: string, v: VertRebus, top: number): { cell: number; lead: number; x: number; y: number; cluesTop: number } {
  const set = rebusSetOf(item)!;
  const pictures = set.theme === 'imagini';
  const clues = pictures ? 0 : textCluesHeight([{ lines: v.rows }]);
  // the line for the hidden word under the grid
  const room = BOTTOM - top - 4 - clues - 22;
  const leadFor = (cell: number) => (pictures ? 9 + Math.min(cell * 1.1, 20) : 10);
  let cell = Math.min(set.level === 'CP' ? 19 : CELL_MAX[set.level], room / v.rows.length);
  cell = Math.min(cell, (W - 2 * M - leadFor(cell)) / v.cols);
  const lead = leadFor(cell);
  const x = (W - lead - cell * v.cols) / 2;
  return { cell, lead, x, y: top + 3, cluesTop: top + 3 + cell * v.rows.length + 20 };
}

function crosswordPage(config: WorksheetConfig, item: string, cw: Crossword, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const set = rebusSetOf(item)!;
  const title = rebusLabel(item).replace(/ \(.*\)$/, '');
  const help = cw.given ? 'Prima literă este scrisă. Orizontal: spre dreapta. Vertical: în jos.' : ACROSS_HELP;
  const top = frame(ops, config, title, rebusInstruction(item), help);
  const lay = crosswordLayout(item, cw, top);
  ops.push(...crosswordOps(cw, lay.x, lay.y, lay.cell));
  if (rebusKindOf(item) === 'rebimg') pictureClues(ops, cw.words, lay.cluesTop);
  else textClues(ops, crossGroups(cw), lay.cluesTop);
  const note = set.level === 'CP'
    ? 'Pentru adult: copilul spune numele imaginii, apoi scrie literele lui, una în fiecare căsuță; literele din căsuțele comune se potrivesc.'
    : 'Pentru adult: cuvintele se scriu cu majuscule, câte o literă în căsuță (Ă, Â, Î, Ș, Ț au căsuța lor); rezolvarea, pe pagina de răspunsuri.';
  adultNote(ops, note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function vertPage(config: WorksheetConfig, item: string, v: VertRebus, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const set = rebusSetOf(item)!;
  const title = rebusLabel(item).replace(/ \(.*\)$/, '');
  const help = v.given ? 'Prima literă este scrisă. Căsuțele colorate, de sus în jos, formează cuvântul ascuns.' : 'Literele din căsuțele colorate formează, de sus în jos, cuvântul ascuns.';
  const top = frame(ops, config, title, rebusInstruction(item), help);
  const lay = vertLayout(item, v, top);
  ops.push(...vertOps(v, lay.x, lay.y, lay.cell, lay.lead));
  // the line for the hidden word
  const ly = lay.y + lay.cell * v.rows.length + 13;
  const label = 'Cuvântul ascuns este:';
  ops.push({ t: 'text', x: M, y: ly, text: label, size: 4.6, fill: INK, weight: 'bold' });
  ops.push({ t: 'line', x1: M + 52, y1: ly + 1, x2: W - M - 30, y2: ly + 1, stroke: INK, strokeWidth: 0.5 });
  if (set.theme !== 'imagini') textClues(ops, [{ lines: v.rows.map((r, i) => ({ n: i + 1, clue: r.clue })) }], lay.cluesTop);
  else if (BOTTOM - 2 - (ly + 10) >= 40) {
    // the hidden word is a thing to draw (mamă, casă, iarnă …): a frame for the drawing
    const by = ly + 10;
    ops.push({ t: 'rect', x: M, y: by, w: W - 2 * M, h: BOTTOM - 2 - by, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: M + 4, y: by + 6, text: 'Desenează aici cuvântul ascuns.', size: 3.8, fill: INK, weight: 'bold' });
  }
  const note = set.level === 'CP'
    ? 'Pentru adult: copilul spune numele fiecărei imagini și scrie literele lui; cuvântul ascuns se citește pe coloana colorată.'
    : 'Pentru adult: un rând pentru fiecare cuvânt, câte o literă în căsuță; cuvântul ascuns se citește pe coloana colorată, de sus în jos.';
  adultNote(ops, note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of an item, or null when the item is not a rebus. */
export function buildRebusPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  const kind = rebusKindOf(item);
  if (!kind) return null;
  return kind === 'rebvert' ? vertPage(config, item, buildVertRebus(item), tier) : crosswordPage(config, item, buildCrossword(item), tier);
}

/** The answers of an item, in the sheet's variant (the caller runs it inside the build's variant). */
export function rebusKeySection(item: string): KeySection | null {
  const kind = rebusKindOf(item);
  if (!kind) return null;
  if (kind === 'rebvert') {
    const v = buildVertRebus(item, currentVariant());
    return { title: rebusLabel(item), entries: [...v.rows.map((r, i) => `${i + 1}. ${r.answer}`), `Cuvântul ascuns: ${v.hidden}`], perLine: 3 };
  }
  const cw = buildCrossword(item, currentVariant());
  return { title: rebusLabel(item), entries: cw.words.map((w) => `${w.n} ${w.dir === 'across' ? 'orizontal' : 'vertical'}: ${w.answer}`), perLine: 2 };
}

/** The grids filled in, under the answers, one after the other. */
export function rebusKeyExtras(items: string[]): KeyExtra[] {
  return items.filter(isRebusItem).map((item): KeyExtra => {
    const title = rebusLabel(item).replace(/ \(.*\)$/, '');
    if (rebusKindOf(item) === 'rebvert') {
      const v = buildVertRebus(item, currentVariant());
      const s = Math.min(7, (W - 2 * M - 10) / v.cols);
      return {
        height: v.rows.length * s + 10,
        draw: (ops, top) => {
          ops.push({ t: 'text', x: M, y: top + 3, text: title, size: fitSize(title, 3.6, W - 2 * M), fill: INK, weight: 'bold' });
          ops.push(...vertOps({ ...v, rows: v.rows.map((r) => ({ ...r, picture: '' })) }, M, top + 6, s, 10, true));
        },
      };
    }
    const cw = buildCrossword(item, currentVariant());
    const s = Math.min(7, (W - 2 * M) / cw.cols);
    return {
      height: cw.rows * s + 10,
      draw: (ops, top) => {
        ops.push({ t: 'text', x: M, y: top + 3, text: title, size: fitSize(title, 3.6, W - 2 * M), fill: INK, weight: 'bold' });
        ops.push(...crosswordOps(cw, M, top + 6, s, true));
      },
    };
  });
}

export { rebusItems };
