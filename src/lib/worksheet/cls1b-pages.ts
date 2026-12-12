import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { cursiveWord } from '@/lib/glyphs/cursive';
import { iconOps } from '@/lib/hints/icons';
import { ACCENT, INK, MUTED, PAPER, itemOps, itemWidth } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, fitSize, footer, frame } from './page-kit';
import { rw, wrap } from './blocks34';
import { faceOps } from './evaluation';
import { ROW_PITCH, box, card, cls1TaskAnswers, headingHeight, headingOps, layTask, pill, pillW, tag, writeRow, type Laid } from './cls1-pages';
import type { Cls1Task } from './cls1-data';
import { CITLIT_UNITS, cls1bArg, cls1bItems, cls1bKindOf, isCls1bItem, type Cls1bKind } from './cls1b-sets';
import { cls1bSheet, type Cls1bSheet, type Cls1bTask, type PicWord, type Side } from './cls1b-data';
import { isEmptyTask, tooFewOps } from './cls1b-empty';

export { isCls1bItem, cls1bItems };

/**
 * The pages of the clasa I sheets of the fifth lot (cls1b-sets.ts lists the items, cls1b-data.ts writes them): the header
 * of every game, the numbered tasks one under the other with the spare room spread between them, one line for the adult
 * at the foot, as the sheets of the fourth lot (cls1-pages.ts, whose tasks are drawn by it). The writing rows are those of
 * the clasa I notebook (tip I); the handwritten words are the app's joined handwriting (glyphs/cursive.ts). The answers
 * page lists the answers of every task, numbered as on the page.
 */

// ───────────────────────── names ─────────────────────────

/** The groups of the picker: a title, a text and the kinds in it. */
export const CLS1B_GROUPS: { sec: 'citire' | 'ortografie'; title: string; text: string; kinds: Cls1bKind[]; fold?: boolean }[] = [
  { sec: 'citire', title: 'Clasa I: fișă de citit, doar cu literele învățate', text: 'Silabe, cuvinte despărțite în silabe și întregi, propoziții: doar cu literele învățate până la litera fișei. Pe litere și grupuri, în ordinea manualului ales.', kinds: ['citlit'], fold: true },
  { sec: 'citire', title: 'Clasa I: dictare, litere de tipar și de mână', text: 'Cuvinte și propoziții dictate (textul pe pagina adultului); cuvântul de tipar unit cu cel de mână; cele patru forme ale literei.', kinds: ['dictat', 'tipmana'] },
  { sec: 'citire', title: 'Clasa I: schema cuvântului, silabele cuvântului', text: 'Schema cu linii pentru silabe și puncte pentru sunete; locul silabei; silabele care formează numele imaginii.', kinds: ['schema', 'silcol'] },
  { sec: 'ortografie', title: 'Clasa I: î sau â, b sau d, s sau ș, t sau ț', text: 'Cuvinte de completat cu litera potrivită: cealaltă literă nu face niciun cuvânt.', kinds: ['compl'] },
  { sec: 'citire', title: 'Clasa I: după model, însușiri, cuvinte cu două înțelesuri', text: 'Unul și mai multe, cuvântul „mic”, eu / tu / el; lucrul și însușirea lui, ghicitori; același cuvânt, alt înțeles; intrusul; jocuri cu litere și silabe.', kinds: ['transf', 'insus', 'omon', 'intrus', 'joccuv'] },
  { sec: 'citire', title: 'Clasa I: propoziția și imaginea, citește și scrie', text: 'Propoziția unită cu imaginea; imagini în loc de cuvinte; text cu răspunsuri scrise, întrebări proprii, steaua întrebărilor.', kinds: ['propimg', 'raspuns'] },
  { sec: 'citire', title: 'Clasa I: scriu propoziții, titlul și alineatul, dialogul', text: 'Propoziții după imagini, o întâmplare scurtă; titlul, autorul, alineatul; dialog cu bule de completat.', kinds: ['compun', 'alineat', 'dialog'] },
  { sec: 'citire', title: 'Clasa I: scrisoarea, jurnalul, cartea, investigația, proiectul', text: 'Scrisoarea și fila de jurnal după model; părțile cărții și fișa cititorului; tabelul unei investigații; cărticica mea cu animale.', kinds: ['scrisf', 'cpart', 'sondaj', 'proiect'] },
];

const SHORT: Partial<Record<Cls1bKind, string[]>> = {
  dictat: ['dictare: cuvinte', 'dictare: propoziții'], tipmana: ['tipar și de mână', 'cele patru forme'],
  schema: ['schema cuvântului', 'locul silabei'], silcol: ['silabele cuvântului'],
  compl: ['î sau â', 'b sau d', 's / ș, t / ț'], transf: ['unul, mai multe', 'cuvântul „mic”', 'eu, tu, el'],
  insus: ['însușiri', 'ghicește după descriere'], omon: ['două înțelesuri'], intrus: ['elimină intrusul'], joccuv: ['joc cu litere', 'joc cu silabe'],
  propimg: ['propoziția și imaginea', 'imagini în propoziții'], raspuns: ['răspunsuri scrise', 'întrebări despre text', 'steaua întrebărilor'],
  compun: ['scriu propoziții', 'scriu o întâmplare'], alineat: ['titlul, autorul, alineatul'], dialog: ['dialogul'],
  scrisf: ['scrisoarea', 'fila de jurnal'], cpart: ['părțile cărții'], sondaj: ['investigația'], proiect: ['proiect: cărticica'],
};

/** The title of an item. */
export function cls1bTitle(item: string): string {
  return cls1bSheet(item, 1).title;
}

/** „Scrisoarea (clasa I)”. */
export function cls1bLabel(item: string): string {
  const kind = cls1bKindOf(item)!;
  if (kind === 'citlit') {
    const u = cls1bArg(item)!;
    return `Fișă de citit: ${u.length > 1 ? `grupul ${u}` : `litera ${u}`} (clasa I)`;
  }
  return `${cls1bTitle(item)} (clasa I)`;
}

/** The button of an item in the picker: the letter of a reading sheet, „Clasa I: dictare: cuvinte” for a set. */
export function cls1bShortLabel(item: string): string {
  const kind = cls1bKindOf(item)!;
  if (kind === 'citlit') return cls1bArg(item)!;
  return `Clasa I: ${SHORT[kind]![Number(cls1bArg(item)) - 1]}`;
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function cls1bInstruction(item: string): string {
  return cls1bSheet(item, 1).instruction;
}

// ───────────────────────── drawing helpers ─────────────────────────

const RED = '#E11D48';
const LIGHT = '#94A3B8';
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const SOLID = { color: INK, strokeWidth: 7, variant: 'solid' as const, startDots: false, arrows: false, accent: ACCENT, dotText: PAPER, paper: PAPER };

/** A word in the joined handwriting, its baseline at `base`, `s` mm per glyph unit; centred on x (or from x). Returns its width. */
function cursiveOps(ops: DrawOp[], text: string, x: number, base: number, s: number, align: 'center' | 'left' = 'center', maxW = 200): number {
  const g = cursiveWord(text);
  if (!g) return 0;
  const k = Math.min(s, maxW / Math.max(1, itemWidth([g])));
  const width = itemWidth([g]) * k;
  ops.push({ t: 'group', tx: align === 'center' ? x - width / 2 : x, ty: base - 100 * k, scale: k, ops: itemOps([g], SOLID) });
  return width;
}

/** A small arrow → from x, on the line cy (the fonts have no arrow sign). */
function arrowOps(ops: DrawOp[], x: number, cy: number, len = 5, fill = MUTED): void {
  ops.push({ t: 'line', x1: x, y1: cy, x2: x + len - 1.4, y2: cy, stroke: fill, strokeWidth: 0.6 });
  ops.push({ t: 'polygon', points: [{ x: x + len - 1.8, y: cy - 1.4 }, { x: x + len, y: cy }, { x: x + len - 1.8, y: cy + 1.4 }], fill });
}

/** A text in bold, left at x, vertically centred on cy. */
function txt(ops: DrawOp[], text: string, x: number, cy: number, size: number, room: number, fill = INK, weight: 'bold' | undefined = 'bold'): void {
  ops.push({ t: 'text', x, y: cy + size * 0.36, text, size: fitSize(text, size, room), fill, weight });
}

/** A five-pointed star (outline), centre and outer radius. */
function starOps(cx: number, cy: number, r: number, fill = PAPER): DrawOp {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    return { x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) };
  });
  return { t: 'polygon', points: pts, fill, stroke: INK, strokeWidth: 0.45 };
}

/** The scheme of a word: a line over each syllable, a dot for each sound under it. Returns its width. */
function wordSchemeOps(ops: DrawOp[], scheme: number[], x: number, cy: number): number {
  const dot = 4.2;
  let px = x;
  for (const n of scheme) {
    const w = n * dot + 1.6;
    ops.push({ t: 'path', subpaths: [{ start: { x: px, y: cy }, segs: [{ kind: 'C', c1: { x: px + w * 0.2, y: cy - 4 }, c2: { x: px + w * 0.8, y: cy - 4 }, p: { x: px + w, y: cy } }] }], stroke: INK, strokeWidth: 0.6 });
    for (let k = 0; k < n; k++) ops.push({ t: 'circle', cx: px + 0.8 + dot / 2 + k * dot, cy: cy + 2.8, r: 1.1, fill: INK });
    px += w + 2.8;
  }
  return px - x - 2.8;
}
const wordSchemeW = (scheme: number[]) => scheme.reduce((a, n) => a + n * 4.2 + 1.6 + 2.8, -2.8);

/** Chips in rows that wrap at `w`: the rows of texts. */
function chipRows(texts: string[], size: number, w: number, gap = 3): string[][] {
  const rows: string[][] = [[]];
  let used = 0;
  for (const t of texts) {
    const tw = pillW(t, size) + gap;
    if (used + tw > w && rows[rows.length - 1].length) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(t);
    used += tw;
  }
  return rows.filter((r) => r.length);
}

/** A picture card with its picture centred at the top. */
function picCards<T extends { pic: string }>(items: T[], cols: number, h: number, w: number, pic: number, draw: (ops: DrawOp[], it: T, x: number, y: number, cw: number) => void): { height: number; draw: (ops: DrawOp[], x: number, y: number) => void } {
  const gap = 3;
  const cw = (w - (cols - 1) * gap) / cols;
  const rows = Math.ceil(items.length / cols);
  return {
    height: Math.max(0, rows * (h + gap) - gap),
    draw: (ops, x, y) => items.forEach((it, i) => {
      const cx = x + (i % cols) * (cw + gap);
      const cy = y + Math.floor(i / cols) * (h + gap);
      card(ops, cx, cy, cw, h);
      tag(ops, i, cx + 2.4, cy + 4.6);
      ops.push(...iconOps(it.pic, cx + cw / 2, cy + pic / 2 + 2, pic));
      draw(ops, it, cx, cy, cw);
    }),
  };
}

// ───────────────────────── the tasks ─────────────────────────

type Box = { height: number; draw: (ops: DrawOp[], x: number, y: number) => void };

function sideH(s: Side): number {
  return s.pic ? 17 : s.cursive ? 13 : 12;
}
function sideOps(ops: DrawOp[], s: Side, x: number, cy: number, w: number): void {
  if (s.pic) ops.push(...iconOps(s.pic, x + w / 2, cy, 13));
  else if (s.cursive) cursiveOps(ops, s.text ?? '', x + w / 2, cy + 3, 0.075, 'center', w - 6);
  else if (s.text) {
    const lines = wrap(s.text, 4.6, w - 8);
    lines.forEach((l, k) => ops.push({ t: 'text', x: x + 4, y: cy + 1.6 + (k - (lines.length - 1) / 2) * 5.2, text: l, size: 4.6, fill: INK, weight: 'bold' }));
  }
}

function layOwn(task: Cls1bTask, w: number): Box | null {
  switch (task.t) {
    case 'chips': {
      const s = 6.4;
      const rows = task.rows.flatMap((r) => chipRows(r, s, w - 4, 4));
      return {
        height: rows.length * 14,
        draw: (ops, x, y) => rows.forEach((row, k) => {
          let px = x + 2;
          for (const c of row) px += pill(ops, c, px, y + 6.5 + k * 14, s, 11, SOFT) + 4;
        }),
      };
    }
    case 'readcols': {
      const pitch = 11;
      const half = (w - 6) / 2;
      const rows = Math.ceil(task.items.length / 2);
      return {
        height: rows * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const cx = x + Math.floor(i / rows) * (half + 6);
          const cy = y + (i % rows) * pitch + pitch / 2;
          card(ops, cx, cy - pitch / 2 + 0.8, half, pitch - 1.6, SOFT);
          // a word of one syllable is read whole at once: written once, without „glob → glob”
          if (it.split === it.whole) return txt(ops, it.whole, cx + half / 2 + 5, cy, 6.4, half / 2 - 8);
          txt(ops, it.split, cx + 4, cy, 6, half / 2 - 6, INK, undefined);
          ops.push({ t: 'line', x1: cx + half / 2 - 2.5, y1: cy, x2: cx + half / 2 + 1.5, y2: cy, stroke: MUTED, strokeWidth: 0.5 });
          ops.push({ t: 'polygon', points: [{ x: cx + half / 2 + 1.5, y: cy - 1.2 }, { x: cx + half / 2 + 3, y: cy }, { x: cx + half / 2 + 1.5, y: cy + 1.2 }], fill: MUTED });
          txt(ops, it.whole, cx + half / 2 + 5, cy, 6.4, half / 2 - 8);
        }),
      };
    }
    case 'lines': {
      const pitch = 11;
      return {
        height: task.lines.length * pitch,
        draw: (ops, x, y) => task.lines.forEach((l, i) => {
          const cy = y + i * pitch + pitch / 2;
          txt(ops, l, x + 2, cy, 6.2, w - 14);
          box(ops, x + w - 8, cy - 3, 6, 6);
        }),
      };
    }
    case 'text': {
      const size = 4.7;
      const lines = task.paras.flatMap((p) => wrap(p, size, w - 12, w - 20).map((l, k) => ({ l, indent: k === 0 })));
      const head = task.author ? 15 : 10;
      const h = head + lines.length * 6.2 + 4;
      return {
        height: h,
        draw: (ops, x, y) => {
          card(ops, x, y, w, h, SOFT);
          if (task.pic) ops.push(...iconOps(task.pic, x + 10, y + 7, 10));
          ops.push({ t: 'text', x: x + w / 2, y: y + 7.5, text: task.title, size: 5.6, fill: INK, weight: 'bold', align: 'center' });
          if (task.author) ops.push({ t: 'text', x: x + w / 2, y: y + 12.6, text: `de ${task.author}`, size: 3.8, fill: MUTED, align: 'center' });
          lines.forEach(({ l, indent }, k) => ops.push({ t: 'text', x: x + 6 + (indent ? 8 : 0), y: y + head + 4 + k * 6.2, text: l, size, fill: INK }));
        },
      };
    }
    case 'qa': {
      const size = 4.4;
      const laid = task.items.map((it) => ({ it, lines: wrap(it.q, size, it.rows ? w - 8 : w - 24) }));
      const hs = laid.map(({ it, lines }) => lines.length * 5.4 + (it.rows ? it.rows * ROW_PITCH + 1 : 4));
      return {
        height: hs.reduce((a, b) => a + b, 0),
        draw: (ops, x, y) => {
          let top = y;
          laid.forEach(({ it, lines }, i) => {
            tag(ops, i, x, top + 4.4);
            lines.forEach((l, k) => ops.push({ t: 'text', x: x + 7, y: top + 4.4 + k * 5.4, text: l, size, fill: INK }));
            if (it.rows) for (let k = 0; k < it.rows; k++) writeRow(ops, x + 7, top + lines.length * 5.4 + 0.6 + k * ROW_PITCH, w - 7);
            else box(ops, x + w - 14, top, 11, 8);
            top += hs[i];
          });
        },
      };
    }
    case 'dict': {
      const pitch = ROW_PITCH + 1.4;
      const per = Math.ceil(task.rows / task.cols);
      const cw = (w - (task.cols - 1) * 8) / task.cols;
      return {
        height: per * pitch,
        draw: (ops, x, y) => {
          for (let i = 0; i < task.rows; i++) {
            const cx = x + Math.floor(i / per) * (cw + 8);
            const top = y + (i % per) * pitch;
            ops.push({ t: 'text', x: cx, y: top + 12.5, text: `${i + 1}.`, size: 3.8, fill: MUTED, weight: 'bold' });
            writeRow(ops, cx + 7, top, cw - 7);
          }
        },
      };
    }
    case 'join': {
      const pitch = Math.max(...task.left.map(sideH), ...task.right.map(sideH)) + 2;
      const lw = task.left.some((s) => s.text && !s.cursive && s.text.length > 14) ? w * 0.62 : w * 0.42;
      const rw0 = task.right.some((s) => s.pic) ? 30 : w * 0.36;
      return {
        height: task.left.length * pitch,
        draw: (ops, x, y) => {
          task.left.forEach((s, i) => {
            const top = y + i * pitch;
            card(ops, x, top + 0.8, lw, pitch - 1.6, SOFT);
            tag(ops, i, x + 2, top + pitch / 2 + 1.2);
            if (s.pic) {
              ops.push(...iconOps(s.pic, x + 15, top + pitch / 2, 11));
              txt(ops, s.text ?? '', x + 24, top + pitch / 2, 4.8, lw - 27);
            } else sideOps(ops, s, x + 6, top + pitch / 2, lw - 6);
            ops.push({ t: 'circle', cx: x + lw + 3, cy: top + pitch / 2, r: 1.3, fill: INK });
          });
          const rx = x + w - rw0;
          task.right.forEach((s, j) => {
            const top = y + j * pitch;
            ops.push({ t: 'circle', cx: rx - 3, cy: top + pitch / 2, r: 1.3, fill: INK });
            card(ops, rx, top + 0.8, rw0, pitch - 1.6);
            ops.push({ t: 'text', x: rx + 2, y: top + 4.6, text: `${j + 1}.`, size: 3, fill: MUTED, weight: 'bold' });
            sideOps(ops, s, rx + (s.pic ? 2 : 3), top + pitch / 2, rw0 - (s.pic ? 2 : 3));
          });
        },
      };
    }
    case 'arrow': {
      const size = 5.2;
      const fromW = Math.max(...task.items.map((it) => rw(it.from, size))) + 4;
      const cueW = task.items.some((it) => it.cue) ? Math.max(...task.items.map((it) => (it.cue ? pillW(it.cue, 4.4) : 0))) + 3 : 0;
      const two = fromW + cueW + 10 + 42 <= (w - 8) / 2 && task.items.every((it) => it.to.length <= 14);
      const cols = two ? 2 : 1;
      const cw = (w - (cols - 1) * 8) / cols;
      const pitch = ROW_PITCH + 2.4;
      const rows = Math.ceil(task.items.length / cols);
      const bank = task.bank ? 12 : 0;
      const model = task.model ? 11 : 0;
      return {
        height: bank + model + rows * pitch,
        draw: (ops, x, y) => {
          if (task.bank) {
            ops.push({ t: 'rect', x, y, w, h: 10, rx: 3, fill: PAPER, stroke: LIGHT, strokeWidth: 0.45 });
            let px = x + 4;
            for (const b of task.bank) px += pill(ops, b, px, y + 5, 4.6, 7.5, SOFT) + 4;
          }
          if (task.model) {
            const my = y + bank + 5.5;
            ops.push({ t: 'text', x, y: my + 1.6, text: 'Model:', size: 3.8, fill: MUTED, weight: 'bold' });
            ops.push({ t: 'text', x: x + 16, y: my + 1.8, text: task.model[0], size, fill: INK, weight: 'bold' });
            const mx = x + 16 + rw(task.model[0], size) + 3;
            arrowOps(ops, mx, my, 6, INK);
            ops.push({ t: 'text', x: mx + 9, y: my + 1.8, text: task.model[1], size, fill: RED, weight: 'bold' });
          }
          task.items.forEach((it, i) => {
            const cx = x + Math.floor(i / rows) * (cw + 8);
            const top = y + bank + model + (i % rows) * pitch;
            const base = top + 100 * 0.11;
            tag(ops, i, cx, base + 1);
            ops.push({ t: 'text', x: cx + 7, y: base + 1.2, text: it.from, size, fill: INK, weight: 'bold' });
            let px = cx + 7 + fromW;
            if (it.cue) pill(ops, it.cue, px, base - 0.6, 4.4, 7, '#FDECEC');
            px += cueW;
            arrowOps(ops, px + 1, base - 0.6);
            writeRow(ops, px + 7, top, cx + cw - px - 7);
          });
        },
      };
    }
    case 'gap': {
      const cols = 3;
      const cw = (w - (cols - 1) * 4) / cols;
      const pitch = 14;
      const rows = Math.ceil(task.items.length / cols);
      return {
        height: rows * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const cx = x + (i % cols) * (cw + 4);
          const cy = y + Math.floor(i / cols) * pitch + pitch / 2;
          card(ops, cx, cy - pitch / 2 + 1, cw, pitch - 2, SOFT);
          tag(ops, i, cx + 2, cy + 1.2);
          const [before, after] = it.text.split('_');
          const s = 6.2;
          let px = cx + 9;
          if (before) {
            ops.push({ t: 'text', x: px, y: cy + 2.2, text: before, size: s, fill: INK, weight: 'bold' });
            px += rw(before, s) + 0.8;
          }
          box(ops, px, cy - 4.2, 6.5, 8.4);
          px += 7.3;
          if (after) ops.push({ t: 'text', x: px, y: cy + 2.2, text: after, size: s, fill: INK, weight: 'bold' });
        }),
      };
    }
    case 'odd': {
      const pitch = 13;
      return {
        height: task.rows.length * pitch,
        draw: (ops, x, y) => task.rows.forEach((row, i) => {
          const cy = y + i * pitch + pitch / 2;
          tag(ops, i, x, cy + 1.2);
          const cw = (w - 10) / row.words.length;
          row.words.forEach((wd, k) => pill(ops, wd, x + 9 + k * cw, cy, fitSize(wd, 5, cw - 10), 9));
        }),
      };
    }
    case 'circle': {
      const pitch = 15;
      return {
        height: task.rows.length * pitch,
        draw: (ops, x, y) => task.rows.forEach((row, i) => {
          const cy = y + i * pitch + pitch / 2;
          card(ops, x, cy - pitch / 2 + 1, w, pitch - 2, SOFT);
          tag(ops, i, x + 2, cy + 1.2);
          let lx = x + 9;
          if (row.pic) {
            ops.push(...iconOps(row.pic, lx + 5, cy, 10));
            lx += 12;
          }
          // the leads as wide as the widest of the task (at most 50 mm), so the options keep their size
          const leadW = Math.min(50, Math.max(...task.rows.map((q) => rw(q.lead, 5) + (q.pic ? 12 : 0))) + 4);
          txt(ops, row.lead, lx, cy, 5, leadW - (lx - x - 9));
          let px = x + 9 + leadW + 4;
          const room = (x + w - 4 - px) / row.options.length;
          for (const o of row.options) {
            pill(ops, o, px, cy, fitSize(o, 5, room - 9), 9);
            px += room;
          }
        }),
      };
    }
    case 'conj': {
      const pitch = ROW_PITCH + 2.4;
      const ew = 46;
      const seg = (w - ew - 8) / 2;
      return {
        height: task.items.length * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const top = y + i * pitch;
          const base = top + 100 * 0.11;
          tag(ops, i, x, base + 1);
          ops.push({ t: 'text', x: x + 7, y: base + 1.2, text: `Eu ${it.eu}.`, size: 5.2, fill: INK, weight: 'bold' });
          ['Tu', 'El / Ea'].forEach((p, k) => {
            const sx = x + ew + k * (seg + 4);
            ops.push({ t: 'text', x: sx, y: base + 1.2, text: p, size: 4.6, fill: MUTED, weight: 'bold' });
            const pw = rw(p, 4.6) + 2;
            writeRow(ops, sx + pw, top, seg - pw);
          });
        }),
      };
    }
    case 'forms': {
      const pitch = 25;
      return {
        height: task.letters.length * pitch,
        draw: (ops, x, y) => task.letters.forEach((l, i) => {
          const top = y + i * pitch;
          const L = l.toLocaleUpperCase('ro');
          tag(ops, i, x, top + 12);
          card(ops, x + 7, top + 1, 34, pitch - 3, SOFT);
          ops.push({ t: 'text', x: x + 24, y: top + 16, text: `${L} ${l}`, size: 11, fill: INK, weight: 'bold', align: 'center' });
          card(ops, x + 44, top + 1, 34, pitch - 3);
          cursiveOps(ops, `${L} ${l}`, x + 61, top + 15.5, 0.075, 'center', 30);
          writeRow(ops, x + 82, top + 2, w - 82);
        }),
      };
    }
    case 'copyc': {
      const pitch = ROW_PITCH + 2.4;
      return {
        height: task.words.length * pitch,
        draw: (ops, x, y) => task.words.forEach((wd, i) => {
          const top = y + i * pitch;
          const base = top + 100 * 0.11;
          tag(ops, i, x, base + 1);
          ops.push({ t: 'text', x: x + 7, y: base + 1.5, text: wd, size: 6, fill: INK, weight: 'bold' });
          writeRow(ops, x + 44, top, w - 44);
        }),
      };
    }
    case 'wscheme': {
      const pitch = 20;
      return {
        height: task.cards.length * pitch,
        draw: (ops, x, y) => {
          task.cards.forEach((c, i) => {
            const top = y + i * pitch;
            card(ops, x, top + 1, 34, pitch - 2, SOFT);
            tag(ops, i, x + 2, top + 5.5);
            ops.push(...iconOps(c.pic, x + 20, top + pitch / 2, 15));
            ops.push({ t: 'circle', cx: x + 38, cy: top + pitch / 2, r: 1.3, fill: INK });
          });
          const rx = x + w - 80;
          task.schemes.forEach((sc, j) => {
            const top = y + j * pitch;
            ops.push({ t: 'circle', cx: rx - 3, cy: top + pitch / 2, r: 1.3, fill: INK });
            card(ops, rx, top + 1, 80, pitch - 2);
            ops.push({ t: 'text', x: rx + 3, y: top + pitch / 2 + 1.2, text: `${j + 1}.`, size: 3.4, fill: MUTED, weight: 'bold' });
            wordSchemeOps(ops, sc, rx + 40 - wordSchemeW(sc) / 2, top + pitch / 2);
          });
        },
      };
    }
    case 'piccards': {
      const cols = task.mode === 'draw' ? 3 : task.mode === 'pos' ? 3 : 4;
      const h = task.mode === 'draw' ? 44 : task.mode === 'pos' ? 42 : 40;
      return picCards(task.cards, cols, h, w, 18, (ops, c, x, y, cw) => {
        if (task.mode === 'draw') {
          ops.push({ t: 'rect', x: x + 4, y: y + 23, w: cw - 8, h: h - 26, rx: 2, fill: PAPER, stroke: LIGHT, strokeWidth: 0.4, dash: [1.4, 1.2] });
        } else if (task.mode === 'pos') {
          const target = c.syllables[c.target ?? 0];
          pill(ops, target, x + cw - pillW(target, 4.8) - 3, y + 6, 4.8, 7.5, '#FDECEC');
          const n = c.syllables.length;
          const bw = Math.min(13, (cw - 8 - (n - 1) * 2) / n);
          const bx = x + (cw - n * bw - (n - 1) * 2) / 2;
          for (let k = 0; k < n; k++) box(ops, bx + k * (bw + 2), y + 28, bw, 8);
        } else {
          ['silabe', 'sunete'].forEach((label, k) => {
            const bx = x + 4 + k * ((cw - 8) / 2);
            ops.push({ t: 'text', x: bx + (cw - 8) / 4, y: y + 37, text: label, size: 2.8, fill: MUTED, align: 'center' });
            box(ops, bx + (cw - 8) / 4 - 4.5, y + 24, 9, 9);
          });
        }
      });
    }
    case 'sylpick':
      return picCards(task.cards, 3, 48, w, 18, (ops, c, x, y, cw) => {
        const s = 4.8;
        const rows = chipRows(c.chips, s, cw - 6, 2.5);
        rows.forEach((row, k) => {
          const total = row.reduce((a, t) => a + pillW(t, s), 0) + 2.5 * (row.length - 1);
          let px = x + (cw - total) / 2;
          for (const t of row) px += pill(ops, t, px, y + 28 + k * 9.5, s, 7.8) + 2.5;
        });
      });
    case 'riddle': {
      const size = 4.5;
      const tw0 = w - 76;
      const laid = task.items.map((it) => wrap(it.text, size, tw0 - 10));
      const hs = laid.map((ls) => Math.max(20, ls.length * 5.6 + 6));
      return {
        height: hs.reduce((a, b) => a + b + 2, -2),
        draw: (ops, x, y) => {
          let top = y;
          task.items.forEach((it, i) => {
            const h = hs[i];
            card(ops, x, top, w, h, SOFT);
            tag(ops, i, x + 2.4, top + h / 2 + 1.2);
            laid[i].forEach((l, k) => ops.push({ t: 'text', x: x + 9, y: top + h / 2 + 1.6 + (k - (laid[i].length - 1) / 2) * 5.6, text: l, size, fill: INK }));
            it.pics.forEach((p, k) => {
              const cx = x + tw0 + 12 + k * 22;
              ops.push({ t: 'circle', cx, cy: top + h / 2, r: 9, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
              ops.push(...iconOps(p, cx, top + h / 2, 12));
            });
            top += h + 2;
          });
        },
      };
    }
    case 'twomean': {
      const h = 31;
      return {
        height: task.items.length * (h + 3) - 3,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const top = y + i * (h + 3);
          card(ops, x, top, w, h, SOFT);
          ops.push({ t: 'text', x: x + 4, y: top + 7, text: it.word, size: 6, fill: RED, weight: 'bold' });
          it.sentences.forEach((s, k) => {
            ops.push({ t: 'text', x: x + 4, y: top + 15.5 + k * 8, text: `${k ? 'b)' : 'a)'} ${s}`, size: fitSize(`b) ${s}`, 4.6, w - 70), fill: INK });
          });
          it.pics.forEach((p, k) => {
            const cx = x + w - 48 + k * 24;
            ops.push(...iconOps(p, cx, top + 11, 14));
            box(ops, cx - 4.5, top + 20.5, 9, 8);
          });
        }),
      };
    }
    case 'picsent': {
      const pitch = 9 + ROW_PITCH + 2;
      return {
        height: task.items.length * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const top = y + i * pitch;
          const s = 5.2;
          tag(ops, i, x, top + 6);
          let px = x + 7;
          ops.push({ t: 'text', x: px, y: top + 6.2, text: it.before, size: s, fill: INK, weight: 'bold' });
          px += rw(it.before, s) * 0.96 + 1.5;
          ops.push({ t: 'rect', x: px, y: top - 1.2, w: 13, h: 10.5, rx: 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
          ops.push(...iconOps(it.pic, px + 6.5, top + 4.1, 9.5));
          px += 14.5;
          ops.push({ t: 'text', x: px, y: top + 6.2, text: it.after === '.' ? '.' : it.after, size: s, fill: INK, weight: 'bold' });
          writeRow(ops, x + 7, top + 9, w - 7);
        }),
      };
    }
    case 'dialog': {
      const size = 4.6;
      const bw = w - 40;
      const laid = task.lines.map((l) => (l.text ? wrap(`– ${l.text}`, size, bw - 8) : []));
      const hs = laid.map((ls) => (ls.length ? ls.length * 5.6 + 6 : ROW_PITCH + 5));
      return {
        height: hs.reduce((a, b) => a + b + 4, -4),
        draw: (ops, x, y) => {
          let top = y;
          task.lines.forEach((l, i) => {
            const h = hs[i];
            const left = l.who === 0;
            const [pic, name] = task.who[l.who];
            const ix = left ? x + 14 : x + w - 14;
            ops.push(...iconOps(pic, ix, top + h / 2 - 2, 14));
            ops.push({ t: 'text', x: ix, y: top + h / 2 + 8.5, text: name, size: 2.8, fill: MUTED, align: 'center', weight: 'bold' });
            const bx = left ? x + 30 : x + 10;
            ops.push({ t: 'rect', x: bx, y: top, w: bw, h, rx: 4, fill: l.text ? SOFT : PAPER, stroke: l.text ? CELL_STROKE : RED, strokeWidth: l.text ? 0.5 : 0.7 });
            const tipX = left ? bx : bx + bw;
            ops.push({ t: 'polygon', points: [{ x: tipX, y: top + h / 2 - 2.5 }, { x: tipX + (left ? -4 : 4), y: top + h / 2 }, { x: tipX, y: top + h / 2 + 2.5 }], fill: l.text ? SOFT : PAPER, stroke: l.text ? CELL_STROKE : RED, strokeWidth: 0.5 });
            if (l.text) laid[i].forEach((ln, k) => ops.push({ t: 'text', x: bx + 4, y: top + 6.6 + k * 5.6, text: ln, size, fill: INK }));
            else {
              ops.push({ t: 'text', x: bx + 3, y: top + 12.6, text: '–', size: 5, fill: INK, weight: 'bold' });
              writeRow(ops, bx + 7, top + 2.4, bw - 10);
            }
            top += h + 4;
          });
        },
      };
    }
    case 'book': {
      const h = 84;
      const bankRows = chipRows(task.bank, 4.2, 70, 3);
      return {
        height: h,
        draw: (ops, x, y) => {
          // the cover
          const cx0 = x + 6;
          ops.push({ t: 'rect', x: cx0, y: y + 2, w: 54, h: 76, rx: 2.5, fill: '#FFF4E0', stroke: INK, strokeWidth: 0.7 });
          ops.push({ t: 'text', x: cx0 + 27, y: y + 13, text: task.title, size: fitSize(task.title, 4.6, 48), fill: INK, weight: 'bold', align: 'center' });
          ops.push(...iconOps(task.pic, cx0 + 27, y + 40, 26));
          ops.push({ t: 'text', x: cx0 + 27, y: y + 70, text: task.author, size: fitSize(task.author, 3.6, 48), fill: INK, align: 'center' });
          // the open page
          const px0 = x + 66;
          ops.push({ t: 'rect', x: px0, y: y + 2, w: 46, h: 76, rx: 1.5, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
          for (let k = 0; k < 6; k++) ops.push({ t: 'line', x1: px0 + 5, y1: y + 9 + k * 4, x2: px0 + 41, y2: y + 9 + k * 4, stroke: LIGHT, strokeWidth: 0.8 });
          ops.push(...iconOps(task.pic, px0 + 23, y + 50, 16));
          ops.push({ t: 'text', x: px0 + 23, y: y + 74, text: '12', size: 3.6, fill: INK, align: 'center', weight: 'bold' });
          // where each part is
          const at: Record<string, [number, number]> = {
            coperta: [cx0 - 3, y + 30], titlul: [cx0 + 51, y + 7], autorul: [cx0 + 51, y + 74], ilustrația: [cx0 + 45, y + 30],
            pagina: [px0 + 43, y + 24], 'numărul paginii': [px0 + 33, y + 73],
          };
          task.marks.forEach((m, i) => {
            const [mx, my] = at[m];
            ops.push({ t: 'circle', cx: mx, cy: my, r: 3, fill: ACCENT, stroke: PAPER, strokeWidth: 0.5 });
            ops.push({ t: 'text', x: mx, y: my + 1.3, text: String(i + 1), size: 3.6, fill: PAPER, weight: 'bold', align: 'center' });
          });
          // the bank and the rows
          const lx = x + 118;
          ops.push({ t: 'rect', x: lx, y: y + 1, w: w - 118, h: bankRows.length * 9 + 3, rx: 3, fill: PAPER, stroke: LIGHT, strokeWidth: 0.45 });
          bankRows.forEach((row, k) => {
            let bx = lx + 3;
            for (const b of row) bx += pill(ops, b, bx, y + 6 + k * 9, 4.2, 7, SOFT) + 3;
          });
          const top = y + bankRows.length * 9 + 7;
          task.marks.forEach((_, i) => {
            const ry = top + i * ((h - (top - y)) / task.marks.length);
            ops.push({ t: 'text', x: lx, y: ry + 6, text: `${i + 1}.`, size: 3.8, fill: MUTED, weight: 'bold' });
            ops.push({ t: 'line', x1: lx + 6, y1: ry + 7, x2: x + w, y2: ry + 7, stroke: INK, strokeWidth: 0.35 });
          });
        },
      };
    }
    case 'fields': {
      const labelW = 36;
      const hs = task.fields.map((f) => (f.stars ? 13 : f.rows * ROW_PITCH + 0.6));
      const total = hs.reduce((a, b) => a + b, 0) + 4;
      return {
        height: total,
        draw: (ops, x, y) => {
          ops.push({ t: 'rect', x, y, w, h: total, rx: 4, fill: PAPER, stroke: '#F2A7A7', strokeWidth: 0.8 });
          let fy = y + 2.2;
          task.fields.forEach((f, i) => {
            ops.push({ t: 'text', x: x + 3, y: fy + (f.stars ? 7.5 : 100 * 0.11 + 0.6), text: f.label, size: fitSize(f.label, 3.7, labelW - 4), fill: RED, weight: 'bold' });
            if (f.stars) for (let k = 0; k < 5; k++) ops.push(starOps(x + labelW + 8 + k * 14, fy + 5.5, 5));
            else for (let k = 0; k < f.rows; k++) writeRow(ops, x + labelW, fy + k * ROW_PITCH, w - labelW - 3);
            fy += hs[i];
          });
        },
      };
    }
    case 'survey': {
      const rowH = 20;
      const head = 8;
      const nameW = 48;
      const totW = 24;
      return {
        height: head + task.options.length * rowH,
        draw: (ops, x, y) => {
          ops.push({ t: 'rect', x, y, w, h: head + task.options.length * rowH, rx: 2, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
          ops.push({ t: 'rect', x, y, w, h: head, rx: 2, fill: SOFT, stroke: INK, strokeWidth: 0.5 });
          [['Răspunsul', x + nameW / 2], ['Bulinele', x + nameW + (w - nameW - totW) / 2], ['Total', x + w - totW / 2]].forEach(([t, cx]) =>
            ops.push({ t: 'text', x: cx as number, y: y + 5.5, text: t as string, size: 3.8, fill: INK, weight: 'bold', align: 'center' }));
          ops.push({ t: 'line', x1: x + nameW, y1: y, x2: x + nameW, y2: y + head + task.options.length * rowH, stroke: INK, strokeWidth: 0.4 });
          ops.push({ t: 'line', x1: x + w - totW, y1: y, x2: x + w - totW, y2: y + head + task.options.length * rowH, stroke: INK, strokeWidth: 0.4 });
          task.options.forEach(([pic, name], i) => {
            const top = y + head + i * rowH;
            if (i) ops.push({ t: 'line', x1: x, y1: top, x2: x + w, y2: top, stroke: INK, strokeWidth: 0.3 });
            ops.push(...iconOps(pic, x + 10, top + rowH / 2, 12));
            txt(ops, name, x + 19, top + rowH / 2, 4.4, nameW - 21);
            box(ops, x + w - totW / 2 - 5, top + rowH / 2 - 5, 10, 10);
          });
        },
      };
    }
    case 'steps': {
      const size = 4.4;
      const laid = task.steps.map((s) => wrap(s, size, w - 10));
      return {
        height: laid.reduce((a, ls) => a + ls.length * 5.6 + 1, 0),
        draw: (ops, x, y) => {
          let top = y;
          laid.forEach((ls, i) => {
            ops.push({ t: 'text', x, y: top + 4.4, text: `${i + 1}.`, size, fill: ACCENT, weight: 'bold' });
            ls.forEach((l, k) => ops.push({ t: 'text', x: x + 7, y: top + 4.4 + k * 5.6, text: l, size, fill: INK }));
            top += ls.length * 5.6 + 1;
          });
        },
      };
    }
    case 'self': {
      const pitch = 11;
      return {
        height: task.items.length * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const cy = y + i * pitch + pitch / 2;
          txt(ops, it, x + 2, cy, 4.4, w - 50, INK, undefined);
          [1, 0, -1].forEach((mood, k) => ops.push(...faceOps(x + w - 34 + k * 12, cy, 4.2, mood)));
        }),
      };
    }
    case 'drawbox':
      return {
        height: task.h,
        draw: (ops, x, y) => {
          ops.push({ t: 'rect', x, y, w, h: task.h, rx: 3, fill: PAPER, stroke: LIGHT, strokeWidth: 0.5, dash: [1.6, 1.2] });
          if (task.label) ops.push({ t: 'text', x: x + 3, y: y + 5, text: task.label, size: 3.2, fill: MUTED });
        },
      };
    case 'star': {
      const pitch = ROW_PITCH + 2.6;
      const sw = 54;
      return {
        height: Math.max(56, task.words.length * pitch),
        draw: (ops, x, y) => {
          const cx = x + sw / 2;
          const cy = y + 28;
          ops.push(starOps(cx, cy + 2, 17, '#FFF4E0'));
          task.words.forEach((wd, k) => {
            const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
            const c = Math.cos(a);
            const align = c > 0.3 ? 'left' : c < -0.3 ? 'right' : 'center';
            ops.push({ t: 'text', x: cx + 19 * c, y: cy + 2 + 19 * Math.sin(a) + (Math.sin(a) < -0.9 ? -1.5 : 1.6), text: wd, size: 3.4, fill: INK, weight: 'bold', align });
          });
          task.words.forEach((wd, i) => {
            const top = y + i * pitch;
            ops.push({ t: 'text', x: x + sw + 4, y: top + 100 * 0.11 + 1, text: wd.replace('?', ''), size: 4.6, fill: RED, weight: 'bold' });
            const lw = rw(wd, 4.6) + 2;
            writeRow(ops, x + sw + 4 + lw, top, w - sw - 4 - lw);
          });
        },
      };
    }
    case 'picbank': {
      const bank = task.bank.length ? chipRows(task.bank, 4.6, w - 70, 3) : [];
      const top = Math.max(26, bank.length * 10 + 4);
      return {
        height: top + task.rows * ROW_PITCH,
        draw: (ops, x, y) => {
          card(ops, x, y, 64, 24, SOFT);
          task.pics.forEach((p, k) => ops.push(...iconOps(p, x + 11 + k * 21, y + 12, 16)));
          if (bank.length) {
            ops.push({ t: 'rect', x: x + 68, y, w: w - 68, h: bank.length * 10 + 2, rx: 3, fill: PAPER, stroke: LIGHT, strokeWidth: 0.45 });
            bank.forEach((row, k) => {
              let px = x + 71;
              for (const b of row) px += pill(ops, b, px, y + 5.5 + k * 10, 4.6, 8, SOFT) + 3;
            });
          }
          for (let k = 0; k < task.rows; k++) writeRow(ops, x, y + top + k * ROW_PITCH, w);
        },
      };
    }
    default:
      return null;
  }
}

/** A task laid out with its heading: the tasks of the fourth lot by cls1-pages.ts, the others here. */
function lay(task: Cls1bTask, w: number): Laid {
  const own = layOwn(task, w);
  if (!own) return layTask(task as Cls1Task, w);
  const head = headingHeight(task.heading, w);
  return { height: head + own.height, draw: (ops, x, y) => { headingOps(ops, task.heading, x, y, w); own.draw(ops, x, y + head); } };
}

const GAP = 5;

/** The tasks of a sheet laid out from `top` to BOTTOM: their places (the spare room spread between them). */
export function cls1bLayout(sheet: Cls1bSheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const laid = sheet.tasks.map((t, i) => lay({ ...t, heading: `${i + 1}. ${t.heading}` } as Cls1bTask, w));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, BOTTOM - top - used);
  const gap = GAP + Math.min(10, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

/**
 * „Dictare”: the adult's page, before the pupil's — what to read aloud, numbered as the pupil's rows (printed once; the
 * pupil's page is the one printed for the class).
 */
function adultPage(sheet: Cls1bSheet, tier: Tier): PageOps | null {
  const texts = sheet.tasks.flatMap((t) => (t.t === 'dict' ? [t] : []));
  if (!texts.length) return null;
  const ops: DrawOp[] = [];
  ops.push({ t: 'text', x: M, y: M + 6.5, text: `${sheet.title} — pagina adultului`, size: 6.5, fill: INK, weight: 'bold' });
  ops.push({ t: 'line', x1: M, y1: M + 10.5, x2: W - M, y2: M + 10.5, stroke: ACCENT, strokeWidth: 0.6 });
  const help = 'Citiți rar, de două ori, fiecare rând. Copilul scrie pe pagina următoare, pe rândul cu același număr.';
  ops.push({ t: 'text', x: M, y: M + 19, text: help, size: fitSize(help, 4, W - 2 * M), fill: '#334155' });
  let y = M + 32;
  texts.forEach((t, k) => {
    ops.push({ t: 'text', x: M, y, text: `${k + 1}. ${t.heading}`, size: 4.4, fill: INK, weight: 'bold' });
    y += 9;
    const list = t.text.length ? t.text : ['(Nu sunt destule cuvinte doar cu literele învățate: dictați cuvinte alese de dumneavoastră.)'];
    list.forEach((line, i) => {
      ops.push({ t: 'text', x: M + 6, y, text: `${t.text.length ? `${i + 1}. ` : ''}${line}`, size: fitSize(line, 6, W - 2 * M - 14), fill: INK, weight: 'bold' });
      y += 10.5;
    });
    y += 5;
  });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The pages of an item (the adult's page first for a dictation), or null when the item is not one of these sheets. */
export function buildCls1bPages(config: WorksheetConfig, item: string, tier: Tier): PageOps[] | null {
  if (!isCls1bItem(item)) return null;
  const sheet = cls1bSheet(item);
  const adult = adultPage(sheet, tier);
  return adult ? [adult, pupilPage(config, sheet, tier)] : [pupilPage(config, sheet, tier)];
}

function pupilPage(config: WorksheetConfig, full: Cls1bSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const sheet = { ...full, tasks: full.tasks.filter((t) => !isEmptyTask(t as never)) };
  const top = frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  if (!sheet.tasks.length) tooFewOps(ops, top);
  const { laid, ys } = cls1bLayout(sheet, top + 2);
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── the answers ─────────────────────────

const schemeText = (w: PicWord) => `${w.syllables.length} ${w.syllables.length === 1 ? 'silabă' : 'silabe'}, ${[...w.word].length} sunete (${w.syllables.join('-')})`;
const sideText = (s: Side, k: number) => (s.pic ? `imaginea ${k + 1}` : `${s.text ?? ''}`);

/** The answers of one task, each a short text. */
export function cls1bTaskAnswers(task: Cls1bTask): string[] {
  switch (task.t) {
    case 'chips': case 'readcols': case 'lines': case 'text': case 'steps': case 'drawbox': case 'survey': case 'forms': case 'copyc': case 'self':
      return [];
    case 'qa':
      return task.items.map((it, i) => `${letterOf(i)} ${it.example}`);
    case 'dict':
      // the text is on the adult's page
      return [];
    case 'join':
      return task.left.map((s, i) => `${letterOf(i)} ${s.text ?? ''} – ${task.answer[i] + 1}${task.right[task.answer[i]].pic ? '' : ` (${sideText(task.right[task.answer[i]], task.answer[i])})`}`);
    case 'arrow':
      return task.items.map((it, i) => `${letterOf(i)} ${it.to}`);
    case 'gap':
      return task.items.map((it, i) => `${letterOf(i)} ${it.text.replace('_', it.answer)}`);
    case 'odd':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.why}`);
    case 'circle':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.lead}: ${r.answers.map((k) => r.options[k]).join(', ')}`);
    case 'conj':
      return task.items.map((it, i) => `${letterOf(i)} tu ${it.tu}, el / ea ${it.el}`);
    case 'wscheme':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word} – schema ${task.answer[i] + 1}`);
    case 'piccards':
      if (task.mode === 'pos') return task.cards.map((c, i) => `${letterOf(i)} ${c.syllables.join('-')}: căsuța ${(c.target ?? 0) + 1}`);
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word}: ${schemeText(c)}`);
    case 'sylpick':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.syllables.join('-')}`);
    case 'riddle':
      return task.items.map((it, i) => `${letterOf(i)} ${it.name} (imaginea ${it.answer + 1})`);
    case 'twomean':
      return task.items.map((it) => `${it.word}: prima imagine – ${it.answer[0]}, a doua – ${it.answer[1]}`);
    case 'picsent':
      return task.items.map((it, i) => `${letterOf(i)} ${it.word}`);
    case 'dialog':
      return task.lines.filter((l) => l.text === null).map((l, i) => `${letterOf(i)} de exemplu: ${l.example}`);
    case 'book':
      return task.marks.map((m, i) => `${i + 1}. ${m}`);
    case 'fields':
      return [`de exemplu: ${task.example.join(' / ')}`];
    case 'star':
      return ['răspuns liber: câte o întrebare care începe cu fiecare cuvânt al stelei'];
    case 'picbank':
      return task.example ? [`răspuns liber, de exemplu: ${task.example}`] : [];
    default:
      return cls1TaskAnswers(task as Cls1Task);
  }
}

/** The answers of an item, task by task, numbered as on the page; null when the sheet has nothing to check. */
export function cls1bKeySection(item: string): KeySection | null {
  if (!isCls1bItem(item)) return null;
  const sheet = cls1bSheet(item);
  const entries = sheet.tasks.flatMap((t, i) => cls1bTaskAnswers(t).map((a) => `${i + 1}. ${a}`));
  if (!entries.length) return null;
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: cls1bLabel(item), entries, perLine: longest > 44 ? 1 : longest > 28 ? 2 : 3 };
}

export { CITLIT_UNITS };
