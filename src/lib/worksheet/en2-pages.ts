import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { BRAND_NAME } from '@/lib/brand';
import { iconOps } from '@/lib/hints/icons';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import { footer } from './page-kit';
import { gridOps, tw, writeRowsOps } from './blocks34';
import { clockFaceOps } from './clock';
import type { SheetPage } from './answer-key';
import { currentVariant } from './variant';
import {
  EN2_KINDS, EN2_LABELS, EN2_SCALE, EN2_SHORT, EN2_SUBJECTS, EN2_TIME, LETTERS, en2KindOf, en2Test, isEn2Item,
  type En2Body, type En2Item, type En2Kind, type En2Test,
} from './en2';

/**
 * The pages of the EN II practice tests (data in en2.ts): A4 pages laid out like the official tests — the header with the
 * pupil's name and class, each item with its instruction in a light blue box and its points, the answer space under it,
 * the small „Punctaj / Cod” table the pupil does not fill in, „Punctaj total obținut” at the end — and, after the test,
 * „Barem pentru adult”: the answers, how the points are given, the codes X0 / N0 and the result scale.
 *
 * The barem comes with „Pagină cu răspunsuri la final” (config.mathAnswers), as the answers of the other sheets; the
 * ready-made sheets have it on. The free plan prints the first variant of each test; „Altă variantă” draws another one on
 * the full plan.
 */

const W = 210;
const H = 297;
const X0 = 16;
const X1 = 194;
const CW = X1 - X0;
/** The lowest point the items may reach: under it, the footer. */
const BOTTOM = H - 18;
const BOX_FILL = '#E5F3F8';
const BOX_STROKE = '#9CCBDA';
const FRAME = '#E9A15B';
const LINE = '#64748B';
const BODY = 4.2;
const SCORE_H = 13;

export function en2Label(item: string): string {
  return EN2_LABELS[en2KindOf(item)];
}
export const en2ShortLabel = (item: string): string => EN2_SHORT[en2KindOf(item)];
export const en2Items = (): string[] => EN2_KINDS.map((k) => `en2:${k}`);

/** The variant a tier prints: the free plan, always the first. */
export function en2VariantFor(tier: Tier): number {
  return tier === 'free' ? 1 : currentVariant();
}

// ───────────────────────── text helpers ─────────────────────────

/** A text where „_word_” is underlined and bold; returns its width. */
function rich(ops: DrawOp[], text: string, x: number, y: number, size: number, fill = INK): number {
  let cx = x;
  text.split('_').forEach((part, i) => {
    if (!part) return;
    const bold = i % 2 === 1;
    ops.push({ t: 'text', x: cx, y, text: part, size, fill, ...(bold ? { weight: 'bold' as const } : {}) });
    const w = tw(part, size) * (bold ? 1 : 0.97);
    if (bold) ops.push({ t: 'line', x1: cx, y1: y + 0.9, x2: cx + w, y2: y + 0.9, stroke: fill, strokeWidth: 0.3 });
    cx += w;
  });
  return cx - x;
}
const richW = (text: string, size: number) => text.split('_').reduce((s, p) => s + tw(p, size), 0);

/**
 * The lines of a text no wider than `width`, measured with Nunito Bold (reading-pages.ts textW): exact for the bold texts, a
 * little generous for the regular ones, so a line never runs out of its room.
 */
function wrap(text: string, size: number, width: number, first = width): string[] {
  const lines: string[] = [];
  let line = '';
  // a non-breaking space keeps an exercise („229 + 223 = 452”) on one line; it prints as a space
  for (const w of text.split(/[ \t\n]+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (line && tw(next, size) > (lines.length ? width : first)) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.map((l) => l.replace(/\u00a0/g, ' '));
}
const rw = tw;

const writeLine = (ops: DrawOp[], x1: number, x2: number, y: number) => ops.push({ t: 'line', x1, y1: y, x2, y2: y, stroke: LINE, strokeWidth: 0.3 });

// ───────────────────────── the parts of an item ─────────────────────────

/** A piece of an item under its instruction: its height and how it draws itself at (x, y), `w` wide. */
interface Part {
  h: number;
  draw: (ops: DrawOp[], x: number, y: number, w: number) => void;
  /** The part leaves the right side free from this x offset on: the score table may sit there. */
  narrow?: number;
}

const ROW_II = 17;

function passagePart(b: Extract<En2Body, { t: 'passage' }>, w: number): Part {
  // the text to read is printed large, as in the official test; the text to copy and the story of the math test at body size
  const size = b.frame ? 5 : BODY;
  const lh = b.frame ? 7.4 : 6;
  const pad = b.frame ? 7 : 0;
  const inner = w - 2 * pad;
  const lines: { text: string; x: number }[] = [];
  for (const p of b.paragraphs) wrap(p, size, inner, inner - 7).forEach((l, i) => lines.push({ text: l, x: i === 0 ? 7 : 0 }));
  const head = (b.title ? 8 : 0) + (b.author ? 6 : 0) + (b.title || b.author ? 2 : 0);
  const h = pad + head + lines.length * lh + (b.frame ? pad - 2 : 1);
  return {
    h,
    draw: (ops, x, y) => {
      if (b.frame) ops.push({ t: 'rect', x, y, w, h, rx: 6, fill: PAPER, stroke: FRAME, strokeWidth: 0.8 });
      let cy = y + pad;
      if (b.title) {
        ops.push({ t: 'text', x: x + w / 2, y: cy + 5, text: b.title, size: b.frame ? 5.4 : 4.6, fill: INK, weight: 'bold', align: 'center' });
        cy += 8;
      }
      if (b.author) {
        ops.push({ t: 'text', x: x + w / 2, y: cy + 4, text: `de ${b.author}`, size: 3.6, fill: INK, align: 'center' });
        cy += 6;
      }
      if (b.title || b.author) cy += 2;
      for (const l of lines) {
        ops.push({ t: 'text', x: x + pad + l.x, y: cy + size * 0.95, text: l.text, size, fill: INK });
        cy += lh;
      }
    },
  };
}

/** The transcription: tip II rows in a dashed frame, the checklist „Verifică dacă” beside it. */
function framedRows(rows: number, checklist: string[] | null, w: number): Part {
  const side = checklist ? 46 : 0;
  const fw = w - side;
  const h = 8 + rows * ROW_II;
  return {
    h,
    draw: (ops, x, y) => {
      ops.push({ t: 'rect', x, y, w: fw, h, rx: 6, stroke: '#7FA7C9', strokeWidth: 0.5, dash: [1.6, 1.2] });
      writeRowsOps(ops, 'II', x + 5, y + 4, fw - 10, rows);
      if (!checklist) return;
      const cx = x + fw + 5;
      let cy = y + h - 6 - checklist.length * 13;
      ops.push({ t: 'rect', x: cx - 1, y: cy - 5.5, w: 30, h: 7.5, rx: 1.5, fill: '#EDE7F6', stroke: '#B39DDB', strokeWidth: 0.4 });
      ops.push({ t: 'text', x: cx + 1, y: cy, text: 'Verifică dacă:', size: 3.6, fill: INK, weight: 'bold' });
      cy += 7;
      for (const c of checklist) {
        ops.push({ t: 'path', subpaths: [{ start: { x: cx, y: cy - 1.4 }, segs: [{ kind: 'L', p: { x: cx + 1.1, y: cy - 0.2 } }, { kind: 'L', p: { x: cx + 2.8, y: cy - 3 } }] }], stroke: ACCENT, strokeWidth: 0.6, cap: 'round' });
        wrap(c, 3.3, side - 9).forEach((l, i) => ops.push({ t: 'text', x: cx + 4, y: cy + i * 4.2, text: l, size: 3.3, fill: INK, weight: 'bold' }));
        cy += 13;
      }
    },
  };
}

function punctPart(lines: string[]): Part {
  const size = 4.4;
  const box = 6.4;
  return {
    h: lines.length * 10 + 2,
    narrow: Math.max(...lines.map((l) => rw(l.replace(/\[\]/g, ''), size) + (l.match(/\[\]/g)?.length ?? 0) * (box + 2))) + 10,
    draw: (ops, x, y) => {
      lines.forEach((line, i) => {
        const base = y + 7 + i * 10;
        let cx = x + 8;
        line.split(/(\[\])/).forEach((piece) => {
          if (piece === '[]') {
            ops.push({ t: 'rect', x: cx + 0.6, y: base - box + 1.4, w: box, h: box, rx: 1.4, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.45 });
            cx += box + 1.8;
          } else if (piece) {
            const t = piece.replace(/^\s+/, '');
            if (piece !== t) cx += 1;
            ops.push({ t: 'text', x: cx, y: base, text: t, size, fill: INK });
            cx += tw(t, size) * 0.97;
          }
        });
      });
    },
  };
}

function mcPart(options: string[]): Part {
  const size = BODY;
  return {
    h: options.length * 6.4 + 2,
    narrow: Math.max(...options.map((o) => rw(`${o}`, size))) + 18,
    draw: (ops, x, y) => {
      options.forEach((o, i) => {
        const base = y + 5 + i * 6.4;
        ops.push({ t: 'text', x: x + 6, y: base, text: `${LETTERS[i]}.`, size, fill: INK, weight: 'bold' });
        ops.push({ t: 'text', x: x + 13, y: base, text: o, size, fill: INK });
      });
    },
  };
}

/** Options on the left, a picture on the right (the position, the clock, an object). */
function besidePart(left: Part, picture: Part, pictureW: number): Part {
  return {
    h: Math.max(left.h, picture.h),
    draw: (ops, x, y, w) => {
      left.draw(ops, x, y, w - pictureW - 4);
      picture.draw(ops, x + w - pictureW - 12, y, pictureW);
    },
  };
}

function pictureBox(icon: string): Part {
  return {
    h: 30,
    draw: (ops, x, y) => {
      ops.push({ t: 'rect', x, y: y + 1, w: 28, h: 28, rx: 3, fill: '#FFFFFF', stroke: '#CBD5E1', strokeWidth: 0.4 });
      ops.push(...iconOps(icon, x + 14, y + 15, 20));
    },
  };
}

function positionPart(icons: string[]): Part {
  const s = 40;
  return {
    h: s + 3,
    draw: (ops, x, y) => {
      ops.push({ t: 'rect', x, y: y + 1, w: s, h: s, rx: 1, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.9 });
      icons.forEach((ic, i) => ops.push(...iconOps(ic, x + (i % 2 ? 0.75 : 0.25) * s, y + 1 + (i < 2 ? 0.25 : 0.75) * s, 14)));
    },
  };
}

function clockPart(h: number, m: number): Part {
  return { h: 36, draw: (ops, x, y) => ops.push(...clockFaceOps(x + 17, y + 18, 16, { h, m })) };
}

function shapeOps(shape: string, cx: number, cy: number, s: number): DrawOp {
  const st = { fill: '#FFFFFF', stroke: INK, strokeWidth: 0.7 };
  if (shape === 'circle') return { t: 'circle', cx, cy, r: s / 2, ...st };
  if (shape === 'square') return { t: 'rect', x: cx - s * 0.42, y: cy - s * 0.42, w: s * 0.84, h: s * 0.84, ...st };
  if (shape === 'rect') return { t: 'rect', x: cx - s * 0.6, y: cy - s * 0.34, w: s * 1.2, h: s * 0.68, ...st };
  return { t: 'polygon', points: [{ x: cx, y: cy - s * 0.5 }, { x: cx + s * 0.58, y: cy + s * 0.45 }, { x: cx - s * 0.58, y: cy + s * 0.45 }], ...st };
}

function cardsPart(cards: { shape: string; icon: string }[]): Part {
  return {
    h: 38,
    draw: (ops, x, y, w) => {
      const step = w / cards.length;
      cards.forEach((c, i) => {
        const cx = x + step * (i + 0.5);
        ops.push(shapeOps(c.shape, cx, y + 19, 32));
        ops.push(...iconOps(c.icon, cx, y + 19 + (c.shape === 'triangle' ? 5 : 0), c.shape === 'triangle' ? 10 : 13));
      });
    },
  };
}

function groupsPart(icon: string, k: number, g: number, w: number): Part {
  const size = 7;
  const fw = k * (size + 1.4) + 4;
  const perRow = Math.max(1, Math.floor((w - 8) / (fw + 4)));
  const rows = Math.ceil(g / perRow);
  return {
    h: rows * (size + 9) + 1,
    draw: (ops, x, y) => {
      for (let i = 0; i < g; i++) {
        const r = Math.floor(i / perRow);
        const c = i % perRow;
        const bx = x + 6 + c * (fw + 4);
        const by = y + 1 + r * (size + 9);
        ops.push({ t: 'rect', x: bx, y: by, w: fw, h: size + 6, rx: 2.5, fill: '#FFFFFF', stroke: '#94A3B8', strokeWidth: 0.4 });
        for (let j = 0; j < k; j++) ops.push(...iconOps(icon, bx + 2 + size / 2 + j * (size + 1.4), by + 3 + size / 2, size));
      }
    },
  };
}

function patternPart(seq: string[], options: string[][]): Part {
  const size = 9;
  return {
    h: 16 + 2 * 12 + 2,
    draw: (ops, x, y, w) => {
      seq.forEach((ic, i) => ops.push(...iconOps(ic, x + 10 + i * (size + 3), y + 7, size)));
      ops.push({ t: 'text', x: x + 10 + seq.length * (size + 3) - 3, y: y + 9, text: '…', size: 5, fill: INK, weight: 'bold' });
      options.forEach((o, i) => {
        const ox = x + 6 + (i % 2) * (w / 2);
        const oy = y + 16 + Math.floor(i / 2) * 12;
        ops.push({ t: 'text', x: ox, y: oy + 7, text: `${LETTERS[i]}.`, size: BODY, fill: INK, weight: 'bold' });
        ops.push({ t: 'rect', x: ox + 7, y: oy, w: 2 * (size + 3) + 3, h: size + 2, rx: 2, fill: '#FFFFFF', stroke: '#CBD5E1', strokeWidth: 0.35 });
        o.forEach((ic, j) => ops.push(...iconOps(ic, ox + 7 + 2 + size / 2 + j * (size + 3), oy + 1 + size / 2, size)));
      });
    },
  };
}

function tablePart(head: string[], cells: string[], w: number, valueSize = 4.4): Part {
  const tw0 = Math.min(w - 8, 150);
  return {
    h: 22,
    draw: (ops, x, y) => {
      const tx = x + 6;
      const cw = tw0 / head.length;
      ops.push({ t: 'rect', x: tx, y, w: tw0, h: 20, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.45 });
      ops.push({ t: 'line', x1: tx, y1: y + 7, x2: tx + tw0, y2: y + 7, stroke: INK, strokeWidth: 0.4 });
      head.forEach((hd, i) => {
        if (i) ops.push({ t: 'line', x1: tx + i * cw, y1: y, x2: tx + i * cw, y2: y + 20, stroke: INK, strokeWidth: 0.4 });
        ops.push({ t: 'text', x: tx + (i + 0.5) * cw, y: y + 5, text: hd, size: 3.8, fill: INK, weight: 'bold', align: 'center' });
        if (cells[i]) ops.push({ t: 'text', x: tx + (i + 0.5) * cw, y: y + 15.5, text: cells[i], size: valueSize, fill: INK, align: 'center' });
        else writeLine(ops, tx + i * cw + 5, tx + (i + 1) * cw - 5, y + 16.5);
      });
    },
  };
}

function dataTablePart(head: { label: string; icon: string }[], values: string[], w: number): Part {
  return {
    h: 29,
    draw: (ops, x, y) => {
      const cw = w / head.length;
      ops.push({ t: 'rect', x, y, w, h: 27, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.45 });
      ops.push({ t: 'line', x1: x, y1: y + 18, x2: x + w, y2: y + 18, stroke: INK, strokeWidth: 0.4 });
      head.forEach((hd, i) => {
        const cx = x + (i + 0.5) * cw;
        if (i) ops.push({ t: 'line', x1: x + i * cw, y1: y, x2: x + i * cw, y2: y + 27, stroke: INK, strokeWidth: 0.4 });
        ops.push(...iconOps(hd.icon, cx, y + 6.5, 8.5));
        const size = Math.min(3.8, (3.8 * (cw - 3)) / Math.max(1, rw(hd.label, 3.8)));
        ops.push({ t: 'text', x: cx, y: y + 15.5, text: hd.label, size, fill: INK, weight: 'bold', align: 'center' });
        ops.push({ t: 'text', x: cx, y: y + 24.5, text: values[i], size: 4.6, fill: INK, align: 'center' });
      });
    },
  };
}

function pricesPart(rows: [string, string][]): Part {
  const c1 = 62, c2 = 28, rh = 6.4;
  return {
    h: (rows.length + 1) * rh + 3,
    narrow: c1 + c2 + 12,
    draw: (ops, x, y) => {
      const tx = x + 6;
      const all: [string, string][] = [['Obiectul', 'Prețul'], ...rows];
      ops.push({ t: 'rect', x: tx, y, w: c1 + c2, h: all.length * rh, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.45 });
      ops.push({ t: 'line', x1: tx + c1, y1: y, x2: tx + c1, y2: y + all.length * rh, stroke: INK, strokeWidth: 0.4 });
      all.forEach(([a, b], i) => {
        if (i) ops.push({ t: 'line', x1: tx, y1: y + i * rh, x2: tx + c1 + c2, y2: y + i * rh, stroke: i === 1 ? INK : '#94A3B8', strokeWidth: i === 1 ? 0.4 : 0.25 });
        const bold = i === 0 ? { weight: 'bold' as const } : {};
        ops.push({ t: 'text', x: tx + 2.5, y: y + i * rh + 4.6, text: a, size: 3.8, fill: INK, ...bold });
        ops.push({ t: 'text', x: tx + c1 + c2 / 2, y: y + i * rh + 4.6, text: b, size: 3.8, fill: INK, align: 'center', ...bold });
      });
    },
  };
}

/** A sentence with lines to fill in („{_}”), wrapped, in a rounded frame. */
function gapsPart(text: string, w: number): Part {
  const size = 4.4;
  const gap = 36;
  const inner = w - 20;
  type Tok = { word: string } | { gap: true };
  const toks: Tok[] = text.split(/(\{_\})/).flatMap((p): Tok[] => (p === '{_}' ? [{ gap: true }] : p.split(/\s+/).filter(Boolean).map((word) => ({ word }))));
  // each line: runs of words (one text) and gaps, with their x
  type Run = { text: string; x: number } | { gap: true; x: number };
  const lines: Run[][] = [[]];
  let cx = 0;
  let run: { text: string; x: number } | null = null;
  for (const t of toks) {
    const punct = 'word' in t && /^[.,!?;:]/.test(t.word);
    const glue: number = cx === 0 ? 0 : punct ? 0.4 : tw(' ', size) + ('gap' in t || !run ? 1 : 0);
    const width = 'gap' in t ? gap : tw(t.word, size);
    if (cx > 0 && cx + glue + width > inner && !punct) {
      lines.push([]);
      cx = 0;
      run = null;
    }
    const line = lines[lines.length - 1];
    if ('gap' in t) {
      const at: number = cx === 0 ? 0 : cx + glue;
      line.push({ gap: true, x: at });
      cx = at + gap;
      run = null;
    } else if (run && !punct) {
      run.text += ` ${t.word}`;
      cx = run.x + tw(run.text, size);
    } else if (run && punct) {
      run.text += t.word;
      cx = run.x + tw(run.text, size);
    } else {
      const at: number = cx === 0 ? 0 : cx + glue;
      run = { text: t.word, x: at };
      line.push(run);
      cx = at + tw(t.word, size);
    }
  }
  const h = lines.length * 10 + 8;
  return {
    h,
    draw: (ops, x, y) => {
      ops.push({ t: 'rect', x: x + 4, y, w: w - 8, h: h - 2, rx: 4, fill: '#FFFFFF', stroke: BOX_STROKE, strokeWidth: 0.5 });
      lines.forEach((line, i) => {
        const base = y + 9 + i * 10;
        for (const r of line) {
          if ('gap' in r) writeLine(ops, x + 10 + r.x, x + 10 + r.x + gap, base + 0.8);
          else ops.push({ t: 'text', x: x + 10 + r.x, y: base, text: r.text, size, fill: INK });
        }
      });
    },
  };
}

/** The parts of an item's body (a picture beside the options when there is one). */
function bodyParts(body: En2Body[], w: number): Part[] {
  const parts: Part[] = [];
  for (let i = 0; i < body.length; i++) {
    const b = body[i];
    const next = body[i + 1];
    switch (b.t) {
      case 'passage':
        parts.push(passagePart(b, w));
        break;
      case 'rows':
        if (b.frame) {
          const check = next?.t === 'checklist' ? next.lines : null;
          parts.push(framedRows(b.rows, check, w));
          if (check) i++;
        } else parts.push({ h: b.rows * ROW_II + 1, draw: (ops, x, y, pw) => writeRowsOps(ops, 'II', x + 6, y + 2, pw - 12, b.rows) });
        break;
      case 'checklist':
        break;
      case 'sentence':
        parts.push({ h: 9, narrow: richW(b.text, 4.4) + 14, draw: (ops, x, y) => void rich(ops, b.text, x + 10, y + 6, 4.4) });
        break;
      case 'line':
        parts.push({ h: 11, narrow: 104, draw: (ops, x, y) => writeLine(ops, x + 10, x + 100, y + 9) });
        break;
      case 'twolines':
        parts.push({ h: 12, narrow: 150, draw: (ops, x, y) => {
          writeLine(ops, x + 10, x + 75, y + 10);
          writeLine(ops, x + 85, x + 150, y + 10);
        } });
        break;
      case 'punct':
        parts.push(punctPart(b.lines));
        break;
      case 'mc': {
        const left = mcPart(b.options);
        if (next?.t === 'position') {
          parts.push(besidePart(left, positionPart(next.icons), 40));
          i++;
        } else if (next?.t === 'clock') {
          parts.push(besidePart(left, clockPart(next.h, next.m), 34));
          i++;
        } else if (next?.t === 'icon') {
          parts.push(besidePart(left, pictureBox(next.icon), 28));
          i++;
        } else parts.push(left);
        break;
      }
      case 'table':
        parts.push(tablePart(b.head, b.cells, w));
        break;
      case 'boxes':
        parts.push({ h: b.n * 11 + 1, narrow: 86, draw: (ops, x, y) => {
          for (let k = 0; k < b.n; k++) ops.push({ t: 'rect', x: x + 8, y: y + 1 + k * 11, w: 74, h: 9, rx: 2.5, fill: '#FFFFFF', stroke: '#7FA7C9', strokeWidth: 0.45 });
        } });
        break;
      case 'gaps':
        parts.push(gapsPart(b.text, w));
        break;
      case 'yesno':
        parts.push({ h: b.questions.length * 8.5 + 2, draw: (ops, x, y, pw) => {
          b.questions.forEach((q, k) => {
            const base = y + 6 + k * 8.5;
            ops.push({ t: 'text', x: x + 8, y: base, text: `•  ${q}`, size: BODY, fill: INK });
            writeLine(ops, x + pw - 70, x + pw - 46, base + 0.8);
          });
        } });
        break;
      case 'ab':
        parts.push({ h: 21, draw: (ops, x, y, pw) => {
          ['A.', 'B.'].forEach((l, k) => {
            const base = y + 8 + k * 10;
            ops.push({ t: 'text', x: x + 8, y: base, text: l, size: BODY, fill: INK, weight: 'bold' });
            writeLine(ops, x + 15, x + pw - 6, base + 0.8);
          });
        } });
        break;
      case 'because':
        parts.push({ h: 38, draw: (ops, x, y, pw) => {
          ['Da, pentru că', 'Nu, pentru că'].forEach((l, k) => {
            const base = y + 7 + k * 18;
            ops.push({ t: 'text', x: x + 8, y: base, text: l, size: BODY, fill: INK, weight: 'bold' });
            writeLine(ops, x + 10 + rw(l, BODY), x + pw - 6, base + 0.8);
            writeLine(ops, x + 8, x + pw - 6, base + 9.3);
          });
        } });
        break;
      case 'starter':
        parts.push({ h: 11 + b.rows * ROW_II, draw: (ops, x, y, pw) => {
          ops.push({ t: 'text', x: x + 8, y: y + 8, text: b.text, size: BODY, fill: INK });
          const sx = x + 10 + rw(b.text, BODY);
          writeLine(ops, sx, Math.max(sx + 30, x + pw - 8), y + 8.8);
          ops.push({ t: 'text', x: Math.max(sx + 30, x + pw - 8) + 0.6, y: y + 8, text: '.', size: BODY, fill: INK });
          if (b.rows) writeRowsOps(ops, 'II', x + 6, y + 12, pw - 12, b.rows);
        } });
        break;
      case 'grid':
        parts.push({ h: b.rows * 5 + 2, draw: (ops, x, y, pw) => gridOps(ops, x + 6, y + 1, pw - 12, b.rows * 5) });
        break;
      case 'compare':
        parts.push({ h: 14, narrow: 110, draw: (ops, x, y) => {
          const cx = x + 64;
          ops.push({ t: 'text', x: cx - 9, y: y + 9, text: String(b.a), size: 5.4, fill: INK, weight: 'bold', align: 'right' });
          ops.push({ t: 'rect', x: cx - 6, y: y + 2, w: 12, h: 10, rx: 1.2, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.5 });
          ops.push({ t: 'text', x: cx + 9, y: y + 9, text: String(b.b), size: 5.4, fill: INK, weight: 'bold' });
        } });
        break;
      case 'groups':
        parts.push(groupsPart(b.icon, b.k, b.g, w));
        break;
      case 'pattern':
        parts.push(patternPart(b.seq, b.options));
        break;
      case 'position':
        parts.push(positionPart(b.icons));
        break;
      case 'cards':
        parts.push(cardsPart(b.cards));
        break;
      case 'clock':
        parts.push(clockPart(b.h, b.m));
        break;
      case 'icon':
        parts.push(pictureBox(b.icon));
        break;
      case 'datatable':
        parts.push(dataTablePart(b.head, b.values, w));
        break;
      case 'prices':
        parts.push(pricesPart(b.rows));
        break;
    }
  }
  return parts;
}

// ───────────────────────── an item ─────────────────────────

const PROMPT = 4.1;
const PROMPT_LH = 5.3;

/** An item laid out: its height, and how it draws itself from `y` (returns the top of its score table). */
interface Laid { h: number; draw: (ops: DrawOp[], y: number) => number }

function itemLayout(item: En2Item): Laid {
  const pts = `(${item.points}p.)`;
  const num = `${item.n}. `;
  const numW = tw(num, PROMPT) + 0.6;
  const room = CW - 8 - numW - rw(pts, PROMPT) - 4;
  const lines: { text: string; bold: boolean }[] = [];
  if (item.context) for (const l of wrap(item.context, PROMPT, room)) lines.push({ text: l, bold: false });
  for (const t of item.task) for (const l of wrap(t, PROMPT, room)) lines.push({ text: l, bold: true });
  if (item.after) for (const l of wrap(item.after, PROMPT, room)) lines.push({ text: l, bold: false });
  const boxH = 3 + PROMPT * 0.9 + (lines.length - 1) * PROMPT_LH + 3;
  const parts = bodyParts(item.body, CW);
  const bodyH = parts.reduce((s, p) => s + p.h + 2, 0);
  const last = parts[parts.length - 1];
  // the score table beside the last part when it leaves room on the right, else under it
  const beside = !!last && last.narrow !== undefined && last.narrow < CW - 40 && last.h >= SCORE_H;
  const h = boxH + 4 + bodyH + (beside ? 0 : SCORE_H) + 4;
  return {
    h,
    draw: (ops, y) => {
      ops.push({ t: 'rect', x: X0, y, w: CW, h: boxH, rx: 3.5, fill: BOX_FILL, stroke: BOX_STROKE, strokeWidth: 0.5 });
      ops.push({ t: 'text', x: X0 + 4, y: y + 3 + PROMPT * 0.9, text: num.trim(), size: PROMPT, fill: INK, weight: 'bold' });
      ops.push({ t: 'text', x: X1 - 4, y: y + 3 + PROMPT * 0.9, text: pts, size: PROMPT, fill: INK, weight: 'bold', align: 'right' });
      lines.forEach((l, i) => ops.push({ t: 'text', x: X0 + 4 + numW, y: y + 3 + PROMPT * 0.9 + i * PROMPT_LH, text: l.text, size: PROMPT, fill: INK, ...(l.bold ? { weight: 'bold' as const } : {}) }));
      let cy = y + boxH + 4;
      for (const p of parts) {
        p.draw(ops, X0, cy, CW);
        cy += p.h + 2;
      }
      const sy = beside ? cy - 2 - SCORE_H : cy;
      scoreTable(ops, sy);
      return sy;
    },
  };
}

/** „Nu se completează de către elev”: Punctaj and Cod, bottom right. */
function scoreTable(ops: DrawOp[], y: number): void {
  const x = X1 - 32;
  ops.push({ t: 'text', x: X1, y: y + 2.6, text: 'Nu se completează de către elev', size: 2.5, fill: MUTED, align: 'right' });
  ['Punctaj', 'Cod'].forEach((l, i) => {
    const ry = y + 3.6 + i * 4.6;
    ops.push({ t: 'rect', x, y: ry, w: 18, h: 4.6, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.3 });
    ops.push({ t: 'rect', x: x + 18, y: ry, w: 14, h: 4.6, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.3 });
    ops.push({ t: 'text', x: x + 9, y: ry + 3.3, text: l, size: 2.8, fill: INK, align: 'center' });
  });
}

// ───────────────────────── the pages ─────────────────────────

function header(ops: DrawOp[], config: WorksheetConfig, test: En2Test, title: string): number {
  ops.push({ t: 'text', x: X1, y: 15, text: BRAND_NAME, size: 3, fill: MUTED, weight: 'bold', align: 'right' });
  ops.push({ t: 'text', x: X0, y: 15, text: 'Test de antrenament · Evaluarea Națională la finalul clasei a II-a', size: 3.4, fill: ACCENT, weight: 'bold' });
  ops.push({ t: 'text', x: X0, y: 24, text: title, size: Math.min(6.2, (6.2 * CW) / Math.max(1, rw(title, 6.2))), fill: INK, weight: 'bold' });
  const name = config.childName?.trim();
  ops.push({ t: 'text', x: X0, y: 32.5, text: `Numele și prenumele: ${name || '_________________________'}`, size: 3.8, fill: INK });
  ops.push({ t: 'text', x: X0 + 112, y: 32.5, text: 'Clasa a II-a ______', size: 3.8, fill: INK });
  ops.push({ t: 'text', x: X1, y: 32.5, text: 'Data: _________', size: 3.8, fill: INK, align: 'right' });
  ops.push({ t: 'text', x: X0, y: 39, text: `Timp de lucru: ${EN2_TIME} de minute · Punctaj maxim: 100 de puncte · Varianta ${test.variant}`, size: 3.2, fill: MUTED });
  ops.push({ t: 'line', x1: X0, y1: 42, x2: X1, y2: 42, stroke: ACCENT, strokeWidth: 0.6 });
  return 47;
}

function runningHead(ops: DrawOp[], kind: En2Kind): number {
  ops.push({ t: 'text', x: X0, y: 14, text: `Test de antrenament EN II · ${EN2_SUBJECTS[kind]}`, size: 2.9, fill: MUTED });
  ops.push({ t: 'text', x: X1, y: 14, text: BRAND_NAME, size: 3, fill: MUTED, weight: 'bold', align: 'right' });
  ops.push({ t: 'line', x1: X0, y1: 16, x2: X1, y2: 16, stroke: '#E2E8F0', strokeWidth: 0.3 });
  return 21;
}

function pageFooter(ops: DrawOp[], kind: En2Kind, page: number, pages: number, tier: Tier, barem = false): void {
  ops.push({ t: 'line', x1: X0, y1: H - 15, x2: X1, y2: H - 15, stroke: '#CBD5E1', strokeWidth: 0.3 });
  ops.push({ t: 'text', x: X0, y: H - 11, text: barem ? `Barem · ${EN2_SUBJECTS[kind]}` : `${EN2_SUBJECTS[kind]} · Test de antrenament EN II`, size: 2.8, fill: MUTED });
  ops.push({ t: 'text', x: W / 2 + 20, y: H - 11, text: `Pagina ${page} din ${pages}`, size: 2.8, fill: MUTED, align: 'center' });
  footer(ops, tier);
}

/** The pupil's pages of a test: the header, the intro, the items flowed over the pages, the total box. */
function testPages(config: WorksheetConfig, test: En2Test): DrawOp[][] {
  const pages: DrawOp[][] = [];
  let ops: DrawOp[] = [];
  const title = `${EN2_SUBJECTS[test.kind].toLocaleUpperCase('ro')}`;
  pages.push(ops);
  let y = header(ops, config, test, title);
  const newPage = () => {
    ops = [];
    pages.push(ops);
    y = runningHead(ops, test.kind);
  };
  for (const part of bodyParts(test.intro, CW)) {
    part.draw(ops, X0, y, CW);
    y += part.h + 4;
  }
  if (test.kind === 'citit') {
    ops.push({ t: 'rect', x: X0, y, w: CW, h: 9, rx: 3.5, fill: BOX_FILL, stroke: BOX_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: X0 + 4, y: y + 6, text: 'Citește cu atenție textul de mai sus, apoi răspunde la întrebările de pe paginile următoare.', size: 3.8, fill: INK, weight: 'bold' });
  }
  if (test.introOwnPage) newPage();
  let scoreY = y;
  for (const item of test.items) {
    const laid = itemLayout(item);
    if (y + laid.h > BOTTOM && y > 30) newPage();
    scoreY = laid.draw(ops, y);
    y += laid.h;
  }
  // „Punctaj total obținut”, left of the score table of the last item
  const bx = X1 - 32 - 8 - 66;
  ops.push({ t: 'rect', x: bx, y: scoreY + 3.6, w: 66, h: 9.2, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.5 });
  ops.push({ t: 'line', x1: bx + 46, y1: scoreY + 3.6, x2: bx + 46, y2: scoreY + 12.8, stroke: INK, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: bx + 3, y: scoreY + 9.6, text: 'Punctaj total obținut', size: 3.8, fill: INK, weight: 'bold' });
  return pages;
}

// ───────────────────────── the barem ─────────────────────────

const KEY = 3.4;
const KEY_LH = 4.2;

function baremPages(config: WorksheetConfig, test: En2Test, tier: Tier): DrawOp[][] {
  const pages: DrawOp[][] = [];
  let ops: DrawOp[] = [];
  const start = (first: boolean) => {
    ops = [];
    pages.push(ops);
    ops.push({ t: 'text', x: X1, y: 15, text: BRAND_NAME, size: 3, fill: MUTED, weight: 'bold', align: 'right' });
    ops.push({ t: 'text', x: X0, y: 15, text: 'Pentru adult · nu se dă elevului', size: 3.4, fill: ACCENT, weight: 'bold' });
    ops.push({ t: 'text', x: X0, y: 24, text: first ? `Barem: ${EN2_SUBJECTS[test.kind]}` : `Barem: ${EN2_SUBJECTS[test.kind]} (continuare)`, size: 5.6, fill: INK, weight: 'bold' });
    ops.push({ t: 'line', x1: X0, y1: 28, x2: X1, y2: 28, stroke: ACCENT, strokeWidth: 0.6 });
    return 34;
  };
  let y = start(true);
  const total = test.items.reduce((s, i) => s + i.points, 0);
  ops.push({ t: 'text', x: X1, y: 24, text: `Total: ${total} de puncte`, size: 3.8, fill: INK, weight: 'bold', align: 'right' });
  // the result scale, top right of the first page
  const sx = X1 - 66;
  ops.push({ t: 'text', x: sx, y: y + 2, text: 'Echivalarea punctajului în calificative', size: 3.1, fill: INK, weight: 'bold' });
  ops.push({ t: 'text', x: sx, y: y + 5.8, text: '(numai la cererea scrisă a părintelui)', size: 2.8, fill: MUTED });
  EN2_SCALE.forEach(([pts, cal], i) => {
    const ry = y + 8 + i * 6;
    ops.push({ t: 'rect', x: sx, y: ry, w: 36, h: 6, fill: '#FFFFFF', stroke: '#94A3B8', strokeWidth: 0.3 });
    ops.push({ t: 'rect', x: sx + 36, y: ry, w: 30, h: 6, fill: '#FFFFFF', stroke: '#94A3B8', strokeWidth: 0.3 });
    ops.push({ t: 'text', x: sx + 2, y: ry + 4.2, text: pts, size: 3.1, fill: INK });
    ops.push({ t: 'text', x: sx + 38, y: ry + 4.2, text: cal, size: 3.1, fill: INK, weight: 'bold' });
  });
  const scaleBottom = y + 8 + EN2_SCALE.length * 6 + 3;
  const noteW = sx - X0 - 6;
  const para = (text: string, size = KEY, bold = false, fill = INK) => {
    for (const l of wrap(text, size, noteW)) {
      ops.push({ t: 'text', x: X0, y: y + size * 0.9, text: l, size, fill, ...(bold ? { weight: 'bold' as const } : {}) });
      y += size * 1.3;
    }
  };
  para(`Varianta ${test.variant}. ${test.source}${tier === 'free' ? ' Planul gratuit tipărește varianta 1; alte variante sunt în planul complet.' : ''}`, KEY, true);
  y += 1;
  para('Test de antrenament neoficial, alcătuit după structura modelelor publicate de Ministerul Educației pentru 2026 (număr de itemi, tipuri de cerințe, punctaje). Textele și itemii sunt originali.', 3.1, false, MUTED);
  para('Se acordă numai punctajele din barem: punctajul maxim pentru răspunsul corect și complet, punctaje parțiale după cât din cerință este rezolvat, fără fracțiuni de punct. Codul unui item este punctajul acordat (8p. = codul 8); X0 = răspuns greșit, fără legătură cu cerința, șters sau tăiat; N0 = spațiu necompletat. Punctajele parțiale marcate „orientativ” sunt o propunere, după modelul baremului oficial.', 3.1, false, MUTED);
  y = Math.max(y, scaleBottom) + 3;

  // the table: item | answer and scoring | points
  const cN = 10, cP = 16, cA = CW - cN - cP;
  const head = () => {
    ops.push({ t: 'rect', x: X0, y, w: CW, h: 6, fill: '#F1F5F9', stroke: '#94A3B8', strokeWidth: 0.3 });
    ops.push({ t: 'text', x: X0 + cN / 2, y: y + 4.2, text: 'Item', size: 3, fill: INK, weight: 'bold', align: 'center' });
    ops.push({ t: 'text', x: X0 + cN + 2, y: y + 4.2, text: 'Răspuns corect și acordarea punctajului', size: 3, fill: INK, weight: 'bold' });
    ops.push({ t: 'text', x: X1 - cP / 2, y: y + 4.2, text: 'Punctaj', size: 3, fill: INK, weight: 'bold', align: 'center' });
    y += 6;
  };
  head();
  for (const item of test.items) {
    const ans = wrap(item.answer, KEY, cA - 4);
    const sc = wrap(item.scoring, 3, cA - 4);
    const rh = 1.6 + ans.length * KEY_LH + sc.length * 3.6 + 0.6;
    if (y + rh > BOTTOM) {
      y = start(false);
      head();
    }
    ops.push({ t: 'rect', x: X0, y, w: CW, h: rh, stroke: '#CBD5E1', strokeWidth: 0.3 });
    ops.push({ t: 'line', x1: X0 + cN, y1: y, x2: X0 + cN, y2: y + rh, stroke: '#CBD5E1', strokeWidth: 0.3 });
    ops.push({ t: 'line', x1: X1 - cP, y1: y, x2: X1 - cP, y2: y + rh, stroke: '#CBD5E1', strokeWidth: 0.3 });
    ops.push({ t: 'text', x: X0 + cN / 2, y: y + 1.6 + KEY * 0.9, text: String(item.n), size: KEY, fill: INK, weight: 'bold', align: 'center' });
    ops.push({ t: 'text', x: X1 - cP / 2, y: y + 1.6 + KEY * 0.9, text: `${item.points}p.`, size: KEY, fill: INK, weight: 'bold', align: 'center' });
    let ty = y + 1.6 + KEY * 0.9;
    for (const l of ans) {
      ops.push({ t: 'text', x: X0 + cN + 2, y: ty, text: l, size: KEY, fill: INK, weight: 'bold' });
      ty += KEY_LH;
    }
    for (const l of sc) {
      ops.push({ t: 'text', x: X0 + cN + 2, y: ty - 0.4, text: l, size: 3, fill: '#475569' });
      ty += 3.6;
    }
    y += rh;
  }
  return pages;
}

/** The test and its barem, as pages; null when the item is not an EN II test. */
export function buildEn2Pages(config: WorksheetConfig, item: string, tier: Tier): PageOps[] | null {
  if (!isEn2Item(item)) return null;
  const test = en2Test(en2KindOf(item), en2VariantFor(tier));
  const pupil = testPages(config, test);
  // „Pagină cu răspunsuri la final” (config.mathAnswers, the setting of every sheet; on in the ready-made sheets): the barem
  const key = config.mathAnswers ? baremPages(config, test, tier) : [];
  pupil.forEach((ops, i) => pageFooter(ops, test.kind, i + 1, pupil.length, tier));
  key.forEach((ops, i) => pageFooter(ops, test.kind, i + 1, key.length, tier, true));
  return [
    ...pupil.map((ops): SheetPage => ({ width: W, height: H, ops })),
    ...key.map((ops): SheetPage => ({ width: W, height: H, ops, answerKey: true })),
  ];
}

/** The test of an item for the tests and the catalogue (the variant of the build in progress). */
export function en2TestOf(item: string, tier: Tier = 'full'): En2Test | null {
  return isEn2Item(item) ? en2Test(en2KindOf(item), en2VariantFor(tier)) : null;
}
