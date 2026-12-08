import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { currentPictureStyle } from '@/lib/hints/picture-style';
import { INK, MUTED, PAPER } from './rows';
import type { KeyExtra, KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, fitSize, footer, frame, textRoom } from './page-kit';
import { FISE2_LEVELS, fise2KindOf } from './fise2-sets';
import { SUDOKU_SPECS, sudokuRowText, sudokuSheet, type Sudoku, type SudokuSheet } from './sudoku';

/**
 * The page of „Sudoku pentru copii” (sudoku.ts makes the puzzles): four puzzles, two by two, the boxes marked with thick
 * lines (3 × 3 has no boxes: its cells, a third of the square each, are the biggest); with pictures, the pictures of the
 * set over them. The answers page writes the solution of each puzzle row by row and draws the four solved, the cells the
 * child fills in light orange.
 */

const LEVEL_LONG: Record<string, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };
const LEVEL_SHORT: Record<string, string> = { presc: 'Grădiniță', CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };
/** The name of each set, set 1 first (the 3 × 3 sets are 7 and 8: fise2-sets.ts SUDOKU_ORDER). */
const SET_NAMES = ['4 × 4 cu fructe', '4 × 4 cu animale', '4 × 4 cu numere, ușor', '4 × 4 cu numere, mai greu', '6 × 6, ușor', '6 × 6, mai greu', '3 × 3 cu fructe', '3 × 3 cu animale'];
const MODEL = '#E8913A';

export function sudokuLabel(item: string): string {
  const n = Number(item.split(':')[1]);
  return `Sudoku pentru copii: ${SET_NAMES[n - 1]} (${LEVEL_LONG[FISE2_LEVELS.sudoku[n - 1]]})`;
}

export function sudokuShortLabel(item: string): string {
  const n = Number(item.split(':')[1]);
  return `${LEVEL_SHORT[FISE2_LEVELS.sudoku[n - 1]]}: ${SET_NAMES[n - 1]}`;
}

function sudokuTitle(sheet: SudokuSheet): string {
  return sheet.spec.pictures ? 'Sudoku cu imagini' : `Sudoku ${sheet.spec.size} × ${sheet.spec.size}`;
}

/** One puzzle at (x, y), `side` mm wide; `solved`: every cell, the ones the child fills in orange (the answers page). */
export function sudokuGridOps(p: Sudoku, pictures: string[] | undefined, x: number, y: number, side: number, solved = false): DrawOp[] {
  const ops: DrawOp[] = [];
  const n = p.size;
  const cell = side / n;
  ops.push({ t: 'rect', x, y, w: side, h: side, rx: 1.5, fill: PAPER });
  // the given cells on a soft ground, so the empty ones stand out
  p.given.forEach((g, i) => {
    if (g) ops.push({ t: 'rect', x: x + (i % n) * cell, y: y + Math.floor(i / n) * cell, w: cell, h: cell, fill: SOFT });
  });
  for (let k = 1; k < n; k++) {
    if (!p.box) {
      // no boxes (3 × 3): every line the same, plain enough for small hands to see the cells
      ops.push({ t: 'line', x1: x + k * cell, y1: y, x2: x + k * cell, y2: y + side, stroke: INK, strokeWidth: 0.5 });
      ops.push({ t: 'line', x1: x, y1: y + k * cell, x2: x + side, y2: y + k * cell, stroke: INK, strokeWidth: 0.5 });
      continue;
    }
    const thickCol = k % p.box[1] === 0;
    const thickRow = k % p.box[0] === 0;
    ops.push({ t: 'line', x1: x + k * cell, y1: y, x2: x + k * cell, y2: y + side, stroke: thickCol ? INK : CELL_STROKE, strokeWidth: thickCol ? 0.9 : 0.45 });
    ops.push({ t: 'line', x1: x, y1: y + k * cell, x2: x + side, y2: y + k * cell, stroke: thickRow ? INK : CELL_STROKE, strokeWidth: thickRow ? 0.9 : 0.45 });
  }
  ops.push({ t: 'rect', x, y, w: side, h: side, rx: 1.5, stroke: INK, strokeWidth: 1 });
  p.solution.forEach((v, i) => {
    if (!p.given[i] && !solved) return;
    const cx = x + (i % n + 0.5) * cell;
    const cy = y + (Math.floor(i / n) + 0.5) * cell;
    if (pictures) {
      if (p.given[i]) ops.push(...iconOps(pictures[v - 1], cx, cy, cell * 0.68));
      // the answers page: the picture smaller, in an orange ring, where the child draws it
      else ops.push({ t: 'circle', cx, cy, r: cell * 0.4, stroke: MODEL, strokeWidth: 0.5 }, ...iconOps(pictures[v - 1], cx, cy, cell * 0.52));
    } else {
      const size = cell * 0.58;
      ops.push({ t: 'text', x: cx, y: cy + size * 0.36, text: String(v), size, fill: p.given[i] ? INK : MODEL, weight: 'bold', align: 'center' });
    }
  });
  return ops;
}

function sudokuPage(config: WorksheetConfig, sheet: SudokuSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const { spec } = sheet;
  const pictures = spec.pictures;
  const instruction = pictures ? 'Desenează în fiecare căsuță goală imaginea care lipsește.' : `Scrie în fiecare căsuță goală un număr de la 1 la ${spec.size}.`;
  const boxes = spec.size !== 3;
  const help = !boxes
    ? 'Fiecare imagine apare o singură dată pe fiecare rând și pe fiecare coloană.'
    : pictures
      ? 'Fiecare imagine apare o singură dată pe fiecare rând, pe fiecare coloană și în fiecare pătrat mare.'
      : 'Fiecare număr apare o singură dată pe fiecare rând, pe fiecare coloană și în fiecare chenar gros.';
  let top = frame(ops, config, sudokuTitle(sheet), instruction, help);
  if (pictures) {
    // the pictures of the puzzles (three or four), in a band over them
    const label = 'Imaginile:';
    ops.push({ t: 'rect', x: M, y: top + 1, w: W - 2 * M, h: 15, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
    ops.push({ t: 'text', x: M + 5, y: top + 10, text: label, size: 4.2, fill: INK, weight: 'bold' });
    const x0 = M + 5 + textRoom(label, 4.2) + 6;
    pictures.forEach((pic, i) => ops.push(...iconOps(pic, x0 + 5 + i * 16, top + 8.5, 11)));
    // on an outline sheet (picture-style.ts) the pictures have no colour yet: the child gives each one a colour first
    const tip = currentPictureStyle() === 'outline' ? 'Colorează imaginile, apoi căsuțele cu aceleași culori.' : 'Poți și să colorezi căsuța cu culoarea imaginii.';
    ops.push({ t: 'text', x: W - M - 5, y: top + 10, text: tip, size: fitSize(tip, 3.2, W - 2 * M - (x0 + pictures.length * 16 - M) - 8), fill: MUTED, align: 'right' });
    top += 19;
  }
  const gap = 16;
  const labelH = 8;
  const side = Math.min((W - 2 * M - gap) / 2, (BOTTOM - top - 2 * labelH - 6) / 2);
  const x0 = (W - (2 * side + gap)) / 2;
  const rowsH = 2 * (side + labelH) + 6;
  const y0 = top + (BOTTOM - top - rowsH) / 2;
  sheet.puzzles.forEach((p, i) => {
    const x = x0 + (i % 2) * (side + gap);
    const y = y0 + Math.floor(i / 2) * (side + labelH + 6);
    ops.push({ t: 'text', x, y: y + 5, text: `${i + 1}.`, size: 4, fill: MUTED, weight: 'bold' });
    ops.push(...sudokuGridOps(p, pictures, x, y + labelH, side));
  });
  adultNote(ops, !boxes
    ? 'Pentru adult: întrebați „Ce lipsește de pe rând? Dar de pe coloană?”; copilul desenează simplu imaginea (sau colorează căsuța).'
    : pictures
      ? 'Pentru adult: copilul desenează simplu imaginea care lipsește (sau colorează căsuța). Fiecare sudoku are o singură rezolvare.'
      : `Pentru adult: fiecare sudoku are o singură rezolvare; cu cât sunt mai puține căsuțe completate, cu atât e mai greu.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a sudoku set, or null when the item is not one. */
export function buildSudokuPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (fise2KindOf(item) !== 'sudoku') return null;
  return sudokuPage(config, sudokuSheet(Number(item.split(':')[1])), tier);
}

/** The solution of every puzzle, row by row. */
export function sudokuKeySection(item: string): KeySection | null {
  if (fise2KindOf(item) !== 'sudoku') return null;
  const n = Number(item.split(':')[1]);
  const sheet = sudokuSheet(n);
  const spec = SUDOKU_SPECS[n - 1];
  // with pictures: the solutions are drawn under the answers (the names of the pictures, row by row, would be a wall of words)
  if (spec.pictures) return { title: sudokuLabel(item), entries: ['Rezolvările sunt desenate mai jos: în cercurile portocalii, imaginile pe care le desenează copilul.'], perLine: 1 };
  const entries = sheet.puzzles.map((p) => Array.from({ length: p.size }, (_, r) => sudokuRowText(spec, p.solution.slice(r * p.size, (r + 1) * p.size))).join(' / '));
  return { title: sudokuLabel(item), entries, perLine: spec.size === 6 ? 1 : 2, numbered: true };
}

/** The solved puzzles of the sheet, four in a row, under the answers. */
export function sudokuKeyExtras(config: WorksheetConfig, items: string[]): KeyExtra[] {
  void config;
  return items.filter((i) => fise2KindOf(i) === 'sudoku').map((item): KeyExtra => {
    const sheet = sudokuSheet(Number(item.split(':')[1]));
    const side = 40;
    return {
      height: side + 12,
      draw: (ops, top) => {
        ops.push({ t: 'text', x: M, y: top + 3, text: `${sudokuLabel(item)}: rezolvările`, size: 3.6, fill: INK, weight: 'bold' });
        sheet.puzzles.forEach((p, k) => {
          const x = M + k * (side + 8.6);
          ops.push({ t: 'text', x: x - 0.5, y: top + 9, text: `${k + 1}.`, size: 3, fill: MUTED, weight: 'bold' });
          ops.push(...sudokuGridOps(p, sheet.spec.pictures, x + 4.5, top + 6, side - 4.5, true));
        });
      },
    };
  });
}
