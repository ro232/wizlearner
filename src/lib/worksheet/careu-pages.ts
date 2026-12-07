import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, MUTED, PAPER } from './rows';
import type { KeyExtra, KeySection } from './answer-key';
import { CELL_STROKE, H, M, SOFT, W, adultNote, fitSize, footer, frame, textRoom } from './page-kit';
import { FISE2_LEVELS, careuLetterOf, fise2KindOf } from './fise2-sets';
import { CAREU_THEMES, DIR_STEP, careuLetterSheet, careuSheet, type Careu, type CareuDir } from './careu';
import { currentVariant } from './variant';

/**
 * The page of „Careul de litere” (careu.ts makes the grid): the grid large in the middle, the words under it, each with
 * its picture and a box to tick when it is found; how the words are read (the arrows) over the list. The answers page
 * lists where each word is and draws the grid again with the words marked in colour.
 */

const LEVEL_LONG: Record<string, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };
const LEVEL_SHORT: Record<string, string> = { CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };

/** The name of an item: „Careul de litere: animale (clasa pregătitoare)”, „Careul de litere: litera M”. */
export function careuLabel(item: string): string {
  const letter = careuLetterOf(item);
  if (letter) return `Careul de litere: litera ${letter}`;
  const n = Number(item.split(':')[1]);
  return `Careul de litere: ${CAREU_THEMES[n - 1].title} (${LEVEL_LONG[FISE2_LEVELS.careu[n - 1]]})`;
}

/** The button of an item in the picker: „CP: animale”, „M”. */
export function careuShortLabel(item: string): string {
  const letter = careuLetterOf(item);
  if (letter) return letter;
  const n = Number(item.split(':')[1]);
  return `${LEVEL_SHORT[FISE2_LEVELS.careu[n - 1]]}: ${CAREU_THEMES[n - 1].title}`;
}

/** The grid of an item for the sheet's class (the letter's word search follows the class). */
export function careuSheetOf(config: Pick<WorksheetConfig, 'curriculumLevel'>, item: string, variant = currentVariant()): Careu | null {
  const letter = careuLetterOf(item);
  if (letter) return careuLetterSheet(letter, config.curriculumLevel, variant);
  if (fise2KindOf(item) !== 'careu') return null;
  return careuSheet(Number(item.split(':')[1]), variant);
}

/** The letters as the sheet shows them: capitals, or small letters when the sheet is set to small letters. */
const caseOf = (config: Pick<WorksheetConfig, 'letterMode'>, text: string) => (config.letterMode === 'lowercase' ? text.toLocaleLowerCase('ro') : text);

const DIR_WORDS: Record<CareuDir, string> = { right: 'de la stânga la dreapta', down: 'de sus în jos', diag: 'pe diagonală, în jos spre dreapta' };

export function careuHelp(c: Careu): string {
  return c.dirs.includes('diag') ? 'Cuvintele se citesc de la stânga la dreapta, de sus în jos sau pe diagonală, în jos spre dreapta.' : 'Cuvintele se citesc de la stânga la dreapta sau de sus în jos.';
}

/** The pastel colours of the words marked on the answers page. */
const MARKS = ['#FDE68A', '#BBF7D0', '#BFDBFE', '#FBCFE8', '#DDD6FE', '#FED7AA', '#A5F3FC', '#FECACA'];

/** The grid at (x, y), `side` mm wide; `marked`: the words drawn under their letters in colour (the answers page). */
export function careuGridOps(c: Careu, config: Pick<WorksheetConfig, 'letterMode'>, x: number, y: number, side: number, marked = false): DrawOp[] {
  const ops: DrawOp[] = [];
  const cell = side / c.size;
  ops.push({ t: 'rect', x, y, w: side, h: side, rx: 2.5, fill: SOFT, stroke: INK, strokeWidth: 0.6 });
  for (let k = 1; k < c.size; k++) {
    ops.push({ t: 'line', x1: x + k * cell, y1: y + 0.3, x2: x + k * cell, y2: y + side - 0.3, stroke: CELL_STROKE, strokeWidth: 0.4 });
    ops.push({ t: 'line', x1: x + 0.3, y1: y + k * cell, x2: x + side - 0.3, y2: y + k * cell, stroke: CELL_STROKE, strokeWidth: 0.4 });
  }
  if (marked) {
    c.words.forEach((w, i) => {
      const [dr, dc] = DIR_STEP[w.dir];
      const n = [...w.word].length - 1;
      const a = { x: x + (w.col + 0.5) * cell, y: y + (w.row + 0.5) * cell };
      const b = { x: x + (w.col + dc * n + 0.5) * cell, y: y + (w.row + dr * n + 0.5) * cell };
      ops.push({ t: 'path', subpaths: [{ start: a, segs: [{ kind: 'L', p: b }] }], stroke: MARKS[i % MARKS.length], strokeWidth: cell * 0.66, cap: 'round' });
    });
  }
  const size = cell * 0.52;
  c.grid.forEach((ch, i) => {
    const r = Math.floor(i / c.size);
    const col = i % c.size;
    // the baseline a little under the middle: capitals (and their marks) sit in the middle of the cell
    ops.push({ t: 'text', x: x + (col + 0.5) * cell, y: y + (r + 0.5) * cell + size * 0.36, text: caseOf(config, ch), size, fill: INK, weight: 'bold', align: 'center' });
  });
  return ops;
}

/** A small arrow, drawn (the PDF font has no arrows), from (x, y) in a direction, `len` mm long. */
function dirArrow(x: number, y: number, dir: CareuDir, len: number): DrawOp[] {
  const [dr, dc] = DIR_STEP[dir];
  const k = 1 / Math.hypot(dr, dc);
  const ex = x + dc * k * len;
  const ey = y + dr * k * len;
  const ang = Math.atan2(ey - y, ex - x);
  const hl = 1.8;
  return [
    { t: 'line', x1: x, y1: y, x2: ex - Math.cos(ang) * 0.8, y2: ey - Math.sin(ang) * 0.8, stroke: INK, strokeWidth: 0.7 },
    { t: 'polygon', points: [{ x: ex, y: ey }, { x: ex - hl * Math.cos(ang - 0.5), y: ey - hl * Math.sin(ang - 0.5) }, { x: ex - hl * Math.cos(ang + 0.5), y: ey - hl * Math.sin(ang + 0.5) }], fill: INK },
  ];
}

/** A drawn tick box (the PDF font has no ✓). */
function tickBox(ops: DrawOp[], x: number, cy: number, s: number): void {
  ops.push({ t: 'rect', x, y: cy - s / 2, w: s, h: s, rx: 0.9, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
}

/** The words under the grid: picture, word, a box to tick; in three or four columns. */
function wordListOps(c: Careu, config: WorksheetConfig, x0: number, x1: number, top: number): { ops: DrawOp[]; height: number } {
  const ops: DrawOp[] = [];
  const cols = 3;
  const rows = Math.ceil(c.words.length / cols);
  const gap = 3;
  const cw = (x1 - x0 - gap * (cols - 1)) / cols;
  const ch = rows > 2 ? 15 : 17;
  const pic = 11;
  // the words of the list in the order of the alphabet (not in the order they were placed)
  const words = [...c.words].sort((a, b) => a.word.localeCompare(b.word, 'ro'));
  const room = cw - pic - 3 - 3 - 6 - 3;
  const size = Math.min(5.4, ...words.map((w) => fitSize(caseOf(config, w.word), 5.4, room)));
  words.forEach((w, i) => {
    // the last row, when it is not full, in the middle
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, words.length - row * cols);
    const cx = x0 + (cols - inRow) * (cw + gap) / 2 + (i % cols) * (cw + gap);
    const cy = top + row * (ch + gap);
    ops.push({ t: 'rect', x: cx, y: cy, w: cw, h: ch, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
    ops.push(...iconOps(w.picture, cx + 3 + pic / 2, cy + ch / 2, pic));
    ops.push({ t: 'text', x: cx + 3 + pic + 3, y: cy + ch / 2 + size * 0.36, text: caseOf(config, w.word), size, fill: INK, weight: 'bold' });
    tickBox(ops, cx + cw - 3 - 6, cy + ch / 2, 6);
  });
  return { ops, height: rows * ch + (rows - 1) * gap };
}

function careuPage(config: WorksheetConfig, item: string, c: Careu, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const title = careuLabel(item).replace(/ \(.*\)$/, '');
  const top = frame(ops, config, title, 'Găsește cuvintele în careu și încercuiește-le.', careuHelp(c));
  const side = c.size === 6 ? 150 : 144;
  const gx = (W - side) / 2;
  const gy = top + 3;
  ops.push(...careuGridOps(c, config, gx, gy, side));
  // how the words are read: the arrows, over the list
  const ly = gy + side + 8;
  const legend = 'Așa se citesc cuvintele:';
  ops.push({ t: 'text', x: M, y: ly, text: legend, size: 3.8, fill: INK, weight: 'bold' });
  let ax = M + textRoom(legend, 3.8) + 4;
  for (const d of c.dirs) {
    ops.push(...dirArrow(ax, ly - 1.4 - (d === 'right' ? 0 : 2.2), d, d === 'right' ? 8 : 5.5));
    ax += d === 'right' ? 13 : 9;
  }
  ops.push({ t: 'text', x: W - M, y: ly, text: 'Bifează cuvântul găsit.', size: 3.4, fill: MUTED, align: 'right' });
  const list = wordListOps(c, config, M, W - M, ly + 4);
  ops.push(...list.ops);
  const note = c.level === 'CP'
    ? 'Pentru adult: lângă fiecare cuvânt este imaginea lui: copilul care nu citește încă îl caută literă cu literă.'
    : c.level === 'I' ? 'Pentru adult: cuvintele se citesc doar de la stânga la dreapta și de sus în jos; fiecare apare o singură dată.' : 'Pentru adult: cuvintele se citesc de la stânga la dreapta, de sus în jos și pe diagonală; fiecare apare o singură dată.';
  adultNote(ops, note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a word search, or null when the item is not one. */
export function buildCareuPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  const c = careuSheetOf(config, item);
  return c ? careuPage(config, item, c, tier) : null;
}

/** Where a word is, for the answers page: „PISICĂ – rândul 2, de la stânga la dreapta”. */
export function wordPlace(w: Careu['words'][number]): string {
  const at = w.dir === 'down' ? `coloana ${w.col + 1}, ${DIR_WORDS.down}` : w.dir === 'right' ? `rândul ${w.row + 1}, ${DIR_WORDS.right}` : `${DIR_WORDS.diag}, de la rândul ${w.row + 1}, coloana ${w.col + 1}`;
  return `${w.word} – ${at}`;
}

export function careuKeySection(config: Pick<WorksheetConfig, 'curriculumLevel' | 'letterMode'>, item: string): KeySection | null {
  const c = careuSheetOf(config, item);
  if (!c) return null;
  const words = [...c.words].sort((a, b) => a.word.localeCompare(b.word, 'ro'));
  return { title: careuLabel(item), entries: words.map((w) => wordPlace({ ...w, word: caseOf(config, w.word) })), perLine: c.size === 8 ? 1 : 2 };
}

/** The grids of the sheet's word searches with their words marked, two side by side, under the answers. */
export function careuKeyExtras(config: WorksheetConfig, items: string[]): KeyExtra[] {
  const grids = items.map((item) => ({ item, c: careuSheetOf(config, item) })).filter((g): g is { item: string; c: Careu } => !!g.c);
  const extras: KeyExtra[] = [];
  const side = 84;
  for (let i = 0; i < grids.length; i += 2) {
    const pair = grids.slice(i, i + 2);
    extras.push({
      height: side + 12,
      draw: (ops, top) => pair.forEach(({ item, c }, k) => {
        const x = M + k * (side + 18);
        const title = careuLabel(item).replace(/ \(.*\)$/, '');
        ops.push({ t: 'text', x, y: top + 3, text: title, size: fitSize(title, 3.6, side + 14), fill: INK, weight: 'bold' });
        ops.push(...careuGridOps(c, config, x, top + 6, side, true));
      }),
    });
  }
  return extras;
}
