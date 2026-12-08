import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { currentPictureStyle } from '@/lib/hints/picture-style';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import type { KeyExtra, KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, exampleRing, exampleTag, footer, frame } from './page-kit';
import { shapeOps } from './sorting-pages';
import { SIR_LEVELS, isSirItem, sirItems, sirSetOf, type SirLevel } from './siruri-sets';
import { TRIANGLES, rowAnswer, sirName, sirSheet, type SirRow, type SirSheet, type SirTask } from './siruri';

export { isSirItem, sirItems };

/**
 * The page of „Șiruri cu imagini” (siruri.ts makes the rows): one row of pictures per band, big pictures and generous boxes,
 * the example first („exemplu”, its answer in orange), the rows numbered for the answers page. Circle what comes next among
 * two pictures stacked at the end of the row; draw it, or the next two, or the one missing; circle the wrong picture. The
 * sets of clasa pregătitoare end with „Inventează tu un șir”: empty boxes for a pattern of the child's own. One line for the
 * adult under the rows. The answers page names the pictures of every row and draws the rows solved, small.
 */

export const SIR_TITLE = 'Șiruri cu imagini';
const LEVEL_LONG: Record<SirLevel, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare' };
const LEVEL_SHORT: Record<SirLevel, string> = { presc: 'Grădiniță', CP: 'CP' };
/** What each set is, set 1 first: in the name of the sheet and on the picker's button. */
const SET_NAMES = ['AB, încercuiește ce urmează', 'AB, desenează ce urmează', 'AAB și ABB, încercuiește ce urmează', 'continuă cu două imagini', 'găsește greșeala', 'ce lipsește din mijloc'];
const SET_SHORT = ['AB, încercuiește', 'AB, desenează', 'AAB și ABB', 'continuă șirul', 'găsește greșeala', 'ce lipsește'];
const LIGHT = '#94A3B8';
/** The answers drawn on the answers page: the orange of the example rings. */
const MODEL = '#E8913A';

/** „Șiruri cu imagini: AB, încercuiește ce urmează (grădiniță)”. */
export function sirLabel(item: string): string {
  const n = sirSetOf(item);
  return `${SIR_TITLE}: ${SET_NAMES[n - 1]} (${LEVEL_LONG[SIR_LEVELS[n - 1]]})`;
}

/** The button of an item in the picker: „Grădiniță: AB, încercuiește”. */
export function sirShortLabel(item: string): string {
  const n = sirSetOf(item);
  return `${LEVEL_SHORT[SIR_LEVELS[n - 1]]}: ${SET_SHORT[n - 1]}`;
}

const INSTRUCTIONS: Record<SirTask, string> = {
  circle: 'Ce urmează? Încercuiește imaginea care continuă șirul.',
  draw: 'Ce urmează? Desenează imaginea care continuă șirul.',
  cont: 'Continuă șirul: desenează în căsuțe următoarele două imagini.',
  mistake: 'Găsește greșeala: încercuiește imaginea care nu se potrivește în șir.',
  middle: 'Ce lipsește? Desenează imaginea care lipsește din șir.',
};
const HELP: Record<SirTask, string> = {
  circle: 'Spune șirul cu voce tare și găsește ce se repetă. Primul rând este exemplul.',
  draw: 'Poți să și colorezi căsuța cu culoarea imaginii. Primul rând este exemplul.',
  cont: 'Găsește ce se repetă. Primul rând este exemplul; la sfârșit, inventează tu un șir.',
  mistake: 'Spune șirul cu voce tare și oprește-te unde nu se mai potrivește. Primul rând este exemplul.',
  middle: 'Găsește ce se repetă, apoi umple golul. Primul rând este exemplul; la sfârșit, inventează tu un șir.',
};
/**
 * On an outline sheet (picture-style.ts) the pictures have no colour to copy into the box: the child colours them
 * first, in colours of their own, then the box the same way.
 */
const HELP_OUTLINE: Partial<Record<SirTask, string>> = {
  draw: 'Poți colora imaginile și căsuța cu aceeași culoare. Primul rând este exemplul.',
};

/** The help line of a task, for the picture style of the sheet being built. */
export function sirHelp(task: SirTask): string {
  return (currentPictureStyle() === 'outline' && HELP_OUTLINE[task]) || HELP[task];
}

/** The line for the adult, set by set. */
const NOTES = [
  'Pentru adult: rugați copilul să spună șirul cu voce tare („măr, banană, măr, banană…”), apoi să arate ce urmează.',
  'Pentru adult: copilul spune șirul cu voce tare, apoi desenează simplu imaginea care urmează (sau colorează căsuța).',
  'Pentru adult: întrebați „Ce se repetă?”; copilul poate bate din palme la fiecare imagine, ca un ritm, înainte să aleagă.',
  'Pentru adult: întrebați „Ce bucată se repetă?”; copilul desenează simplu cele două imagini (sau colorează căsuțele).',
  'Pentru adult: întrebați „Unde se strică regula?”; copilul spune șirul cu voce tare și se oprește la imaginea greșită.',
  'Pentru adult: întrebați „Ce trebuie să fie aici ca șirul să meargă mai departe?”; la sfârșit, copilul își spune regula.',
];

/** The sheet's own instruction of an item. */
export function sirInstruction(item: string): string {
  return INSTRUCTIONS[sirSheet(sirSetOf(item)).spec.task];
}

/** A picture of a row: the icon, or a drawn triangle (TRIANGLES), centred on (cx, cy), `size` mm across. */
export function sirPicOps(pic: string, cx: number, cy: number, size: number): DrawOp[] {
  const tri = TRIANGLES[pic];
  if (tri) return [shapeOps('triangle', cx, cy + size * 0.06, size * 0.86, tri.fill, tri.fill, 0.3)];
  return iconOps(pic, cx, cy, size);
}

// ───────────────────────── the layout ─────────────────────────

export interface SirLayout {
  /** Every band: the pattern rows, then the row to invent. */
  bands: { top: number; h: number; cy: number }[];
  /** The left of the first cell, the distance between cells, the size of a picture and of a box. */
  x0: number;
  step: number;
  pic: number;
  box: number;
  /** The two pictures to circle (circle): their centre x, their size, the card around them, the line before them. */
  opt?: { cx: number; size: number; card: number; divider: number };
}

/** The bands and the grid of a sheet's page under the header (`top`). */
export function sirLayout(sheet: SirSheet, top: number): SirLayout {
  const { spec } = sheet;
  const n = sheet.rows.length + (spec.invent ? 1 : 0);
  const first = top + 1;
  const pitch = (BOTTOM - first) / n;
  const h = pitch - 2.6;
  const bands = Array.from({ length: n }, (_, i) => ({ top: first + i * pitch, h, cy: first + i * pitch + h / 2 }));
  const x0 = M + 10;
  let right = W - M - 3;
  let opt: SirLayout['opt'];
  if (spec.task === 'circle') {
    const size = Math.min(16, (h - 8) / 2);
    const card = size + 2.6;
    const cx = right - card / 2 - 1;
    opt = { cx, size, card, divider: cx - card / 2 - 4 };
    right = opt.divider - 3;
  }
  const step = Math.min(24, (right - x0) / spec.cells);
  const pic = Math.min(step * 0.8, h - 9);
  const box = Math.min(step - 1.6, h - 5);
  return { bands, x0, step, pic, box, opt };
}

/** The centre of cell i of a row. */
const cellX = (lay: Pick<SirLayout, 'x0' | 'step'>, i: number) => lay.x0 + (i + 0.5) * lay.step;

/**
 * One row at (x0, cy): its pictures and boxes. On the pupil's page the boxes are empty (a dashed box with „?” where the
 * child circles among the options, a plain one where the child draws) and the example has its answer in orange; on the
 * answers page (`solved`) every box holds its picture in an orange ring and the wrong picture is ringed.
 */
export function sirRowOps(ops: DrawOp[], row: SirRow, lay: Pick<SirLayout, 'x0' | 'step' | 'pic' | 'box'>, cy: number, solved = false): void {
  const { pic, box } = lay;
  // on the answers page the ring stays inside its cell
  const ring = Math.min(lay.step * 0.49, box * 0.62);
  row.shown.forEach((c, i) => {
    const cx = cellX(lay, i);
    if (c !== null) {
      if (row.wrong === i && solved) {
        ops.push(...sirPicOps(c, cx, cy, pic * 0.74), { t: 'circle', cx, cy, r: ring, stroke: MODEL, strokeWidth: 0.6 });
        return;
      }
      ops.push(...sirPicOps(c, cx, cy, pic));
      if (row.wrong === i && row.example) ops.push(exampleRing(cx - pic / 2 - 1.6, cy - pic / 2 - 1.6, pic + 3.2, pic + 3.2));
      return;
    }
    const x = cx - box / 2;
    const y = cy - box / 2;
    if (solved) {
      ops.push({ t: 'circle', cx, cy, r: ring, stroke: MODEL, strokeWidth: 0.45 });
      ops.push(...sirPicOps(row.seq[i], cx, cy, pic * 0.74));
      return;
    }
    if (row.task === 'circle') {
      ops.push({ t: 'rect', x, y, w: box, h: box, rx: 2.2, fill: PAPER, stroke: INK, strokeWidth: 0.5, dash: [1.4, 1] });
      ops.push({ t: 'text', x: cx, y: cy + box * 0.17, text: '?', size: box * 0.48, fill: LIGHT, weight: 'bold', align: 'center' });
      return;
    }
    // the example: its picture drawn in, the box in the dashed orange of the example answers (two boxes side by side
    // would make two rings run into each other)
    if (row.example) {
      ops.push({ t: 'rect', x, y, w: box, h: box, rx: 2.2, fill: PAPER, stroke: ACCENT, strokeWidth: 0.8, dash: [1.8, 1.2] });
      ops.push(...sirPicOps(row.seq[i], cx, cy, pic));
      return;
    }
    ops.push({ t: 'rect', x, y, w: box, h: box, rx: 2.2, fill: PAPER, stroke: INK, strokeWidth: 0.55 });
  });
}

function sirPage(config: WorksheetConfig, sheet: SirSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const { spec } = sheet;
  const top = frame(ops, config, SIR_TITLE, INSTRUCTIONS[spec.task], sirHelp(spec.task));
  const lay = sirLayout(sheet, top);
  sheet.rows.forEach((row, i) => {
    const band = lay.bands[i];
    ops.push({ t: 'rect', x: M, y: band.top, w: W - 2 * M, h: band.h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
    if (row.example) exampleTag(ops, M + 2.5, band.top + 3.6);
    else ops.push({ t: 'text', x: M + 5, y: band.cy + 1.5, text: `${i}.`, size: 4.2, fill: MUTED, weight: 'bold', align: 'center' });
    sirRowOps(ops, row, lay, band.cy);
    if (lay.opt && row.options) {
      const o = lay.opt;
      ops.push({ t: 'line', x1: o.divider, y1: band.top + 3, x2: o.divider, y2: band.top + band.h - 3, stroke: CELL_STROKE, strokeWidth: 0.6 });
      const right = rowAnswer(row)[0];
      row.options.forEach((pic, k) => {
        const cy = band.cy + (k === 0 ? -1 : 1) * (o.card / 2 + 0.7);
        ops.push({ t: 'rect', x: o.cx - o.card / 2, y: cy - o.card / 2, w: o.card, h: o.card, rx: 2, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.4 });
        ops.push(...sirPicOps(pic, o.cx, cy, o.size));
        if (row.example && pic === right) ops.push(exampleRing(o.cx - o.card / 2 - 1.1, cy - o.card / 2 - 1.1, o.card + 2.2, o.card + 2.2));
      });
    }
  });
  if (spec.invent) {
    // „Inventează tu un șir”: as many boxes as the grid, smaller than the pictures' cells, under the line that asks for it
    const band = lay.bands[lay.bands.length - 1];
    ops.push({ t: 'rect', x: M, y: band.top, w: W - 2 * M, h: band.h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
    // numbered as the rows: the answers page says what it expects of it
    ops.push({ t: 'text', x: M + 5, y: band.cy + 1.5, text: `${sheet.rows.length}.`, size: 4.2, fill: MUTED, weight: 'bold', align: 'center' });
    ops.push({ t: 'text', x: lay.x0 + 1, y: band.top + 5.2, text: 'Inventează tu un șir și spune regula.', size: 3.9, fill: INK, weight: 'bold' });
    const side = Math.min(lay.step - 2.4, band.h - 10);
    const cy = band.top + 6.5 + (band.h - 6.5) / 2;
    for (let i = 0; i < spec.cells; i++) {
      const cx = cellX(lay, i);
      ops.push({ t: 'rect', x: cx - side / 2, y: cy - side / 2, w: side, h: side, rx: 2, fill: PAPER, stroke: LIGHT, strokeWidth: 0.4, dash: [1.4, 1] });
    }
  }
  adultNote(ops, NOTES[sheet.set - 1]);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of „Șiruri cu imagini”. */
export function buildSirPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isSirItem(item)) return null;
  return sirPage(config, sirSheet(sirSetOf(item)), tier);
}

// ───────────────────────── the answers ─────────────────────────

const names = (pics: string[]) => pics.map(sirName).join(', ');

/** The answer of a row, with the pictures that repeat: „banană (se repetă: măr, banană)”. */
export function sirRowAnswerText(row: SirRow): string {
  const rule = `(se repetă: ${names(row.unit)})`;
  if (row.wrong !== undefined) return `imaginea ${row.wrong + 1}: ${sirName(row.shown[row.wrong]!)} în loc de ${sirName(row.seq[row.wrong])} ${rule}`;
  if (row.task === 'middle') return `imaginea ${row.gaps[0] + 1}: ${sirName(rowAnswer(row)[0])} ${rule}`;
  return `${names(rowAnswer(row))} ${rule}`;
}

/** The answers of a set, row by row (the example left out: its answer is on the page). */
export function sirKeySection(item: string): KeySection | null {
  if (!isSirItem(item)) return null;
  const sheet = sirSheet(sirSetOf(item));
  const entries = sheet.rows.filter((r) => !r.example).map(sirRowAnswerText);
  if (sheet.spec.invent) entries.push('Inventează tu un șir: orice șir care se repetă cel puțin de două ori; copilul își spune regula.');
  return { title: sirLabel(item), entries, perLine: 1, numbered: true };
}

/** The rows solved, small, two by two, under the answers (the sheet's variant: the caller runs this inside it). */
export function sirKeyExtras(items: string[]): KeyExtra[] {
  return items.filter(isSirItem).map((item): KeyExtra => {
    const sheet = sirSheet(sirSetOf(item));
    const rows = sheet.rows.filter((r) => !r.example);
    const colW = (W - 2 * M) / 2;
    const lay = { x0: 0, step: 8.6, pic: 6.8, box: 7.4 };
    const lineH = 11;
    const lines = Math.ceil(rows.length / 2);
    return {
      height: 8 + lines * lineH + 3,
      draw: (ops, top) => {
        ops.push({ t: 'text', x: M, y: top + 3, text: `${sirLabel(item)}: rândurile rezolvate`, size: 3.6, fill: INK, weight: 'bold' });
        rows.forEach((row, i) => {
          const x = M + (i % 2) * colW;
          const cy = top + 8 + Math.floor(i / 2) * lineH + lineH / 2;
          ops.push({ t: 'text', x: x + 2, y: cy + 1.1, text: `${i + 1}.`, size: 3, fill: MUTED, weight: 'bold', align: 'center' });
          sirRowOps(ops, row, { ...lay, x0: x + 6 }, cy, true);
        });
      },
    };
  });
}
