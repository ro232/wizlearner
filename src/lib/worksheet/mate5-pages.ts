import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, exampleTag, fitSize, footer, frame, rng, seedOf, textRoom } from './page-kit';
import { currentVariant, vkey } from './variant';
import { noteOps, type Note } from './money';
import { picOps } from './stiinte-draw';
import { textW } from './reading-pages';
import { stiLayTask, stiTaskAnswers, wrapLines, type StiTask } from './stiinte-pages';
import { m4LayTask, m4TaskAnswers } from './mate4-pages';
import type { M4Task } from './mate4-data';
import { M5_LEVELS, M5_MEDIU, isM5Item, m5Items, m5KindOf, m5Parts, type M5Kind, type M5Level } from './mate5-sets';
import {
  COINS, baniText, banimSheet, cmpaSheet, durataSheet, famopSheet, leiBani, necunSheet, prob2Sheet, sutaSheet, val,
  type CoinsItem, type Dir, type Fig, type GridDrawItem, type M5Body, type M5Sheet, type M5Task, type Money, type Motif, type Rand, type Venn,
} from './mate5-data';
import { FIG_NAMES, LETTER_LINES, VENN_H, VENN_W, corners, evfigSheet, evorSheet, figpctSheet, intextSheet, letterCounts, liniioSheet, sagetiSheet, stdrSheet } from './mate5-geo';
import { energSheet, evmedSheet, terraSheet } from './mate5-env';

export { isM5Item, m5Items };

/**
 * The pages of the fifth lot of MEM sheets (mate5-data.ts, mate5-geo.ts and mate5-env.ts make their content): the header of
 * every game, then two to four numbered tasks one under the other, the spare room spread between them, one line for the
 * adult at the foot (an evaluation also has the line „Total / Calificativ”). The tasks of the fourth lot of mathematics
 * (mate4-pages.ts) and of the science sheets (stiinte-pages.ts) are drawn by their own code; the others here. A box a child
 * writes a number in is two squares of the notebook tall (10 mm). The answers page lists every answer, numbered as on the page.
 */

// ───────────────────────── names ─────────────────────────

const LEVEL_SHORT: Record<M5Level, string> = { I: 'Clasa I', II: 'Clasa a II-a' };
const LEVEL_LONG: Record<M5Level, string> = { I: 'clasa I', II: 'clasa a II-a' };

export const M5_TITLES: Record<M5Kind, string[]> = {
  cmpa: ['Comparări cu alegere până la 20', 'Comparări cu alegere până la 100'],
  suta: ['Tabelul numerelor de la 1 la 30', 'Tabla sutei'],
  famop: ['Familia de operații până la 20', 'Familia de operații până la 100'],
  necun: ['Numărul necunoscut până la 20', 'Numărul necunoscut până la 100'],
  prob2: ['Probleme în doi pași până la 20', 'Probleme în doi pași până la 100'],
  banim: ['Monedele: bani', 'Lei și bani: restul', 'Lei și bani: restul'],
  durata: ['Zile, săptămâni, luni: durate și date', 'Orele zilei: durate'],
  sageti: ['Dictare grafică: desenează după cod', 'Dictare grafică: scrie codul'],
  liniio: ['Linii verticale, orizontale și oblice'],
  intext: ['Interior și exterior'],
  stdr: ['Stânga și dreapta'],
  figpct: ['Figuri cu rigla și pe pătrățele'],
  evor: ['Evaluare: orientare spațială'],
  evfig: ['Evaluare: figuri și corpuri geometrice'],
  evmed: ['Evaluare: explorarea mediului'],
  terra: ['Soarele și Pământul: ziua, noaptea, anotimpurile'],
  energ: ['Formele și sursele de energie', 'Surse de energie care se termină'],
};
const M5_SHORT: Record<M5Kind, string[]> = {
  cmpa: ['până la 20', 'până la 100'],
  suta: ['de la 1 la 30', 'tabla sutei'],
  famop: ['până la 20', 'până la 100'],
  necun: ['până la 20', 'până la 100'],
  prob2: ['până la 20', 'până la 100'],
  banim: ['monedele', 'lei și bani, restul', 'lei și bani, restul'],
  durata: ['zile, luni, date', 'orele zilei'],
  sageti: ['desenează după cod', 'scrie codul'],
  liniio: ['linii'],
  intext: ['interior, exterior'],
  stdr: ['stânga, dreapta'],
  figpct: ['figuri cu rigla'],
  evor: ['orientare spațială'],
  evfig: ['figuri și corpuri'],
  evmed: ['explorarea mediului'],
  terra: ['Soarele și Pământul'],
  energ: ['forme și surse', 'se termină sau nu'],
};

/** The groups of the picker: a section, a title, a text and the kinds in it. */
export const M5_GROUPS: { sec: 'calcul' | 'mediu'; title: string; text: string; kinds: M5Kind[] }[] = [
  { sec: 'calcul', title: 'Comparări cu alegere, tabla sutei', text: 'Alege semnul, adevărat sau fals, taie numerele care nu se potrivesc, cifra lipsă; tabelul 1–30 și tabla sutei cu goluri, bucăți din tabel, zecea cea mai apropiată.', kinds: ['cmpa', 'suta'] },
  { sec: 'calcul', title: 'Familia de operații, numărul necunoscut', text: 'Trei numere: două adunări și două scăderi; tabelul cu două intrări, pătratul magic; litera în locul numărului, cu verificare; desene care ascund numere.', kinds: ['famop', 'necun'] },
  { sec: 'calcul', title: 'Probleme în doi pași', text: 'Probleme cu întrebările a), b), c): răspunsul de la a) se folosește la b) (până la 20 și 100).', kinds: ['prob2'] },
  { sec: 'calcul', title: 'Lei și bani, durate', text: 'Monedele de 1, 5, 10, 50 de bani, sume în lei și bani, restul; zile, săptămâni, luni, data scrisă în două feluri; orele 13–21, cât durează.', kinds: ['banim', 'durata'] },
  { sec: 'calcul', title: 'Orientare spațială și figuri (clasa I)', text: 'Dictare grafică pe pătrățele, linii verticale, orizontale și oblice, interior și exterior, stânga și dreapta, figuri unind puncte cu rigla.', kinds: ['sageti', 'liniio', 'intext', 'stdr', 'figpct'] },
  { sec: 'calcul', title: 'Evaluări: orientare, figuri, explorarea mediului (clasa I)', text: 'O pagină de evaluare cu punctaj și calificativ; pe pagina de răspunsuri, calificativele orientative.', kinds: ['evor', 'evfig', 'evmed'] },
  { sec: 'mediu', title: 'Explorarea mediului (clasa I): Soarele, energia', text: 'Ziua și noaptea, anul și anotimpurile prin mișcările Pământului; lumina, căldura, electricitatea, sursele de energie care se termină și care nu se termină.', kinds: ['terra', 'energ'] },
];

export function m5Name(item: string): string {
  const [kind, n] = m5Parts(item)!;
  return `${M5_TITLES[kind][n - 1]} (${LEVEL_LONG[(M5_LEVELS[kind] as M5Level[])[n - 1]]})`;
}
export const m5Label = m5Name;

/** The button of an item in the picker: „Clasa I: până la 20”. */
export function m5ShortLabel(item: string): string {
  const [kind, n] = m5Parts(item)!;
  return `${LEVEL_SHORT[(M5_LEVELS[kind] as M5Level[])[n - 1]]}: ${M5_SHORT[kind][n - 1]}`;
}

export const isM5Mediu = (item: string) => M5_MEDIU.includes(m5KindOf(item)!);

// ───────────────────────── the sheet of an item ─────────────────────────

const SHEETS: Record<M5Kind, (n: number, r: Rand) => M5Body> = {
  cmpa: cmpaSheet, suta: sutaSheet, famop: famopSheet, necun: necunSheet, prob2: prob2Sheet, banim: banimSheet, durata: durataSheet,
  sageti: sagetiSheet, liniio: liniioSheet, intext: intextSheet, stdr: stdrSheet, figpct: figpctSheet,
  evor: evorSheet, evfig: evfigSheet, evmed: evmedSheet, terra: terraSheet, energ: energSheet,
};

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function m5Sheet(item: string, variant = currentVariant()): M5Sheet {
  const [kind, n] = m5Parts(item)!;
  const r = rng(seedOf(vkey(`mate5:${item}`, variant)));
  return { item, level: (M5_LEVELS[kind] as M5Level[])[n - 1], title: M5_TITLES[kind][n - 1], ...SHEETS[kind](n, r) };
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function m5Instruction(item: string): string {
  return m5Sheet(item, 1).instruction;
}

// ───────────────────────── sizes and small pieces ─────────────────────────

const HEAD = 4.4;
const BODY = 4.6;
const BOX_H = 10;
const GAP = 5;
const SQ = 5;
const GRID = '#BFD7EE';
const RED = '#DC2626';
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const boxW = (s: string) => (s.length <= 1 ? 12 : s.length === 2 ? 15 : 20);

function box(ops: DrawOp[], x: number, y: number, w: number, h = BOX_H, fill = PAPER): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill, stroke: INK, strokeWidth: 0.5 });
}
function numBox(ops: DrawOp[], x: number, y: number, w: number, value: string | number | null, color = INK, size = 5.8, h = BOX_H, fill = PAPER): void {
  box(ops, x, y, w, h, fill);
  if (value !== null && value !== '') ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text: String(value), size: fitSize(String(value), size, w - 1.5), fill: color, weight: 'bold', align: 'center' });
}
function text(ops: DrawOp[], s: string, x: number, y: number, size = BODY, color = INK, bold = false, align: 'left' | 'center' | 'right' = 'left'): void {
  ops.push({ t: 'text', x, y, text: s, size, fill: color, ...(bold ? { weight: 'bold' as const } : {}), align });
}
function label(ops: DrawOp[], i: number, x: number, y: number): void {
  text(ops, letterOf(i), x, y, 3.5, MUTED, true);
}
function card(ops: DrawOp[], x: number, y: number, w: number, h: number, fill = SOFT): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 3, fill, stroke: CELL_STROKE, strokeWidth: 0.5 });
}
function pill(ops: DrawOp[], s: string, x: number, cy: number, w: number, h = 7.5, size = 3.6): void {
  ops.push({ t: 'rect', x, y: cy - h / 2, w, h, rx: h / 2, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.4 });
  text(ops, s, x + w / 2, cy + size * 0.36, fitSize(s, size, w - 2), INK, true, 'center');
}
function arrowHead(ops: DrawOp[], x: number, y: number, dx: number, dy: number, size = 1.8, fill = INK): void {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l;
  ops.push({ t: 'polygon', points: [{ x, y }, { x: x - ux * size - uy * size * 0.6, y: y - uy * size + ux * size * 0.6 }, { x: x - ux * size + uy * size * 0.6, y: y - uy * size - ux * size * 0.6 }], fill });
}
function polyline(pts: { x: number; y: number }[], stroke: string, strokeWidth: number): DrawOp {
  return { t: 'path', subpaths: [{ start: pts[0], segs: pts.slice(1).map((p) => ({ kind: 'L' as const, p })) }], stroke, strokeWidth, cap: 'round' };
}
function gridOps(ops: DrawOp[], x: number, y: number, cols: number, rows: number, sq = SQ): void {
  ops.push({ t: 'rect', x, y, w: cols * sq, h: rows * sq, fill: PAPER });
  for (let i = 0; i <= cols; i++) ops.push({ t: 'line', x1: x + i * sq, y1: y, x2: x + i * sq, y2: y + rows * sq, stroke: GRID, strokeWidth: 0.22 });
  for (let j = 0; j <= rows; j++) ops.push({ t: 'line', x1: x, y1: y + j * sq, x2: x + cols * sq, y2: y + j * sq, stroke: GRID, strokeWidth: 0.22 });
}
/** A small arrow for a code: → ← ↑ ↓, centred on (cx, cy). */
function dirArrow(ops: DrawOp[], d: Dir, cx: number, cy: number, len = 5, color = INK): void {
  const [dx, dy] = d === 'right' ? [1, 0] : d === 'left' ? [-1, 0] : d === 'up' ? [0, -1] : [0, 1];
  ops.push({ t: 'line', x1: cx - (dx * len) / 2, y1: cy - (dy * len) / 2, x2: cx + (dx * len) / 2 - dx * 1.2, y2: cy + (dy * len) / 2 - dy * 1.2, stroke: color, strokeWidth: 0.6 });
  arrowHead(ops, cx + (dx * len) / 2, cy + (dy * len) / 2, dx, dy, 1.8, color);
}
const DIR_WORD: Record<Dir, string> = { right: 'dreapta', left: 'stânga', up: 'sus', down: 'jos' };

function headLines(heading: string, w: number): { lines: string[]; size: number } {
  return wrapLines(heading, HEAD, w, 2);
}
const headH = (heading: string, w: number) => {
  const h = headLines(heading, w);
  return h.lines.length * h.size * 1.25 + 3.6;
};
function headingOps(ops: DrawOp[], heading: string, x: number, y: number, w: number): void {
  const h = headLines(heading, w);
  h.lines.forEach((l, k) => text(ops, l, x, y + 4.4 + k * h.size * 1.25, h.size, INK, true));
}

// ───────────────────────── a line of text, boxes and lines ─────────────────────────

type Tok = { k: 'text'; s: string } | { k: 'box'; w: number; v: string | null } | { k: 'line'; w: number; v: string | null };

/** „Azi este luni. Peste 3 zile va fi {_}.” → tokens; `fill` puts the answers in (the example). */
function fillToks(s: string, answers: string[], fill: boolean): Tok[] {
  const out: Tok[] = [];
  let k = 0;
  for (const part of s.split(/(\{\}|\{_\})/)) {
    if (!part) continue;
    if (part === '{}') {
      const a = answers[k++] ?? '';
      out.push({ k: 'box', w: Math.max(12, boxW(a.length > 3 ? '00' : a)), v: fill ? a : null });
    } else if (part === '{_}') {
      const a = answers[k++] ?? '';
      out.push({ k: 'line', w: Math.max(28, textRoom(a, BODY) + 10), v: fill ? a : null });
    } else out.push({ k: 'text', s: part });
  }
  return out;
}
/** The room of a token when fitting a line (the wider measure of the text, as the overlap checks use). */
const tokW = (t: Tok, size: number) => (t.k === 'text' ? textRoom(t.s, size) : t.w);
const toksW = (ts: Tok[], size: number) => ts.reduce((s, t) => s + tokW(t, size) + (t.k === 'text' ? 0.6 : 1.6), 0);

/** The tokens on a baseline from x at `size`; returns the right edge. */
function drawToks(ops: DrawOp[], ts: Tok[], x: number, base: number, size: number): number {
  let cx = x;
  // a text never starts inside the room the text before it may take (the wider measure), so two texts never touch
  let guard = x;
  for (const t of ts) {
    if (t.k === 'text') {
      cx = Math.max(cx, guard);
      text(ops, t.s, cx, base, size, INK, true);
      guard = cx + textRoom(t.s, size) + 0.5;
      cx += textW(t.s, size) + 0.6;
    } else if (t.k === 'box') {
      numBox(ops, cx + 0.8, base - BOX_H / 2 - size * 0.36, t.w, t.v, ACCENT, 5.4);
      cx += t.w + 1.6;
    } else {
      ops.push({ t: 'line', x1: cx + 0.8, y1: base + 1, x2: cx + t.w, y2: base + 1, stroke: INK, strokeWidth: 0.45 });
      if (t.v) text(ops, t.v, cx + 2, base - 0.4, size, ACCENT, true);
      cx += t.w + 1.6;
    }
  }
  return cx;
}

// ───────────────────────── money ─────────────────────────

const COIN_R: Record<number, number> = { 1: 5.4, 5: 5.9, 10: 6.4, 50: 7.2 };
const COIN_FILL: Record<number, [string, string]> = { 1: ['#FDE68A', '#B45309'], 5: ['#FDBA74', '#9A3412'], 10: ['#E5E7EB', '#4B5563'], 50: ['#FCD34D', '#92400E'] };
const NOTE_W = 23;
const NOTE_H = 11.5;

/** A coin of `b` bani: a disc with its value (never the picture of a real coin). */
function coinOps(ops: DrawOp[], b: number, cx: number, cy: number, scale = 1, painted = true): void {
  const r = COIN_R[b] * scale;
  const [fill, ink] = COIN_FILL[b];
  ops.push({ t: 'circle', cx, cy, r, fill: painted ? fill : PAPER, stroke: ink, strokeWidth: 0.5 });
  ops.push({ t: 'circle', cx, cy, r: r - 1, stroke: ink, strokeWidth: 0.2 });
  text(ops, String(b), cx, cy + 0.6 * scale, 4.4 * scale, INK, true, 'center');
  text(ops, b === 1 ? 'BAN' : 'BANI', cx, cy + 3.6 * scale, 1.9 * scale, INK, true, 'center');
}
const pieceW = (v: number, scale = 1) => (v >= 100 ? NOTE_W * 0.82 * scale : COIN_R[v] * 2 * scale);
/** Coins and notes in a row from x, centred on cy; returns the right edge. */
function moneyRow(ops: DrawOp[], money: Money, x: number, cy: number, scale = 1, painted = true): number {
  let cx = x;
  for (const v of money) {
    if (v >= 100) {
      const s = 0.82 * scale;
      ops.push(...noteOps((v / 100) as Note, cx, cy - (NOTE_H * s) / 2, s));
      cx += NOTE_W * s + 1.8;
    } else {
      coinOps(ops, v, cx + COIN_R[v] * scale, cy, scale, painted);
      cx += COIN_R[v] * 2 * scale + 1.6;
    }
  }
  return cx;
}
const moneyW = (money: Money, scale = 1) => money.reduce((s, v) => s + pieceW(v, scale) + 1.7, 0);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// ───────────────────────── figures ─────────────────────────

const FIG_FILL: Record<string, string> = { pătrat: '#DBEAFE', dreptunghi: '#DCFCE7', triunghi: '#FEF3C7', cerc: '#FCE7F3' };
function figOps(ops: DrawOp[], f: Fig, cx: number, cy: number, k = 1): void {
  const w = f.w * k, h = f.h * k;
  const fill = FIG_FILL[f.kind];
  if (f.kind === 'cerc') ops.push({ t: 'circle', cx, cy, r: w / 2, fill, stroke: INK, strokeWidth: 0.6 });
  else if (f.kind !== 'triunghi') ops.push({ t: 'rect', x: cx - w / 2, y: cy - h / 2, w, h, fill, stroke: INK, strokeWidth: 0.6 });
  else {
    const at = f.tri === 'right' ? 0 : f.tri === 'iso' ? 0.5 : 0.25;
    const ax = f.flip ? cx + w / 2 - at * w : cx - w / 2 + at * w;
    ops.push({ t: 'polygon', points: [{ x: ax, y: cy - h / 2 }, { x: cx + w / 2, y: cy + h / 2 }, { x: cx - w / 2, y: cy + h / 2 }], fill, stroke: INK, strokeWidth: 0.6 });
  }
}
const SIDES: Record<string, number> = { pătrat: 4, dreptunghi: 4, triunghi: 3, cerc: 0 };

// ───────────────────────── the sun, the earth ─────────────────────────

function sunScene(ops: DrawOp[], s: { sunLeft: boolean; marks: string[] }, x: number, y: number, w: number): void {
  const h = 46;
  card(ops, x, y, w, h, '#0F172A');
  const sx = s.sunLeft ? x + 30 : x + w - 30;
  const ex = s.sunLeft ? x + w - 52 : x + 52;
  const cy = y + h / 2;
  // the Sun with its rays
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ops.push({ t: 'line', x1: sx + Math.cos(a) * 13, y1: cy + Math.sin(a) * 13, x2: sx + Math.cos(a) * 18, y2: cy + Math.sin(a) * 18, stroke: '#FACC15', strokeWidth: 0.9 });
  }
  ops.push({ t: 'circle', cx: sx, cy, r: 11, fill: '#FDE047', stroke: '#EAB308', strokeWidth: 0.6 });
  // the light going to the Earth
  for (const dy of [-8, 0, 8]) ops.push({ t: 'line', x1: s.sunLeft ? sx + 21 : sx - 21, y1: cy + dy, x2: s.sunLeft ? ex - 19 : ex + 19, y2: cy + dy * 0.9, stroke: '#FDE68A', strokeWidth: 0.35, dash: [1.4, 1.4] });
  // the Earth: the half towards the Sun lit, the other dark; a little arrow of its turning
  const R = 14;
  ops.push({ t: 'circle', cx: ex, cy, r: R, fill: '#1E3A8A', stroke: '#93C5FD', strokeWidth: 0.5 });
  const dir = s.sunLeft ? -1 : 1;
  ops.push({ t: 'path', subpaths: [{ start: { x: ex, y: cy - R }, segs: [{ kind: 'C', c1: { x: ex + dir * R * 1.33, y: cy - R }, c2: { x: ex + dir * R * 1.33, y: cy + R }, p: { x: ex, y: cy + R } }, { kind: 'L', p: { x: ex, y: cy - R } }] }], fill: '#7DD3FC', closed: true });
  ops.push({ t: 'circle', cx: ex, cy, r: R, stroke: '#93C5FD', strokeWidth: 0.5 });
  ops.push({ t: 'path', subpaths: [{ start: { x: ex - R - 3, y: cy + 5 }, segs: [{ kind: 'C', c1: { x: ex - R, y: cy + R + 6 }, c2: { x: ex + R, y: cy + R + 6 }, p: { x: ex + R + 3, y: cy + 5 } }] }], stroke: '#F8FAFC', strokeWidth: 0.5 });
  arrowHead(ops, ex + R + 3, cy + 5, 0.5, -1, 1.8, '#F8FAFC');
  // the numbers: by the Sun, on the lit half, on the dark half
  const at: Record<string, { x: number; y: number }> = {
    Soarele: { x: sx, y: y + 6.5 },
    ziua: { x: ex + dir * 7, y: cy - R - 3.5 },
    noaptea: { x: ex - dir * 7, y: cy - R - 3.5 },
  };
  s.marks.forEach((m, i) => {
    const p = at[m];
    ops.push({ t: 'circle', cx: p.x, cy: p.y, r: 2.8, fill: PAPER, stroke: ACCENT, strokeWidth: 0.6 });
    text(ops, String(i + 1), p.x, p.y + 1.3, 3.6, INK, true, 'center');
  });
  // the lines to write on, under the drawing
  const ly = y + h + 9;
  const lw = (w - 10) / 3;
  s.marks.forEach((_, i) => {
    text(ops, `${i + 1}.`, x + i * (lw + 5), ly, 4, INK, true);
    ops.push({ t: 'line', x1: x + i * (lw + 5) + 6, y1: ly + 0.8, x2: x + i * (lw + 5) + lw, y2: ly + 0.8, stroke: INK, strokeWidth: 0.45 });
  });
}

// ───────────────────────── the venn ─────────────────────────

function vennOps(ops: DrawOp[], v: Venn, x: number, y: number): void {
  card(ops, x, y, VENN_W, VENN_H, PAPER);
  ops.push({ t: 'rect', x: x + v.square.x, y: y + v.square.y, w: v.square.s, h: v.square.s, stroke: '#2563EB', strokeWidth: 0.8 });
  ops.push({ t: 'circle', cx: x + v.circle.cx, cy: y + v.circle.cy, r: v.circle.r, stroke: '#EA580C', strokeWidth: 0.8 });
  for (const p of v.nums) text(ops, String(p.v), x + p.x, y + p.y + 1.8, 5, INK, true, 'center');
}

// ───────────────────────── the tasks ─────────────────────────

interface Laid {
  height: number;
  rows: number;
  draw: (ops: DrawOp[], x: number, y: number) => void;
}

function withHead(heading: string, w: number, h: number, rows: number, draw: (ops: DrawOp[], x: number, y: number) => void): Laid {
  const hh = headH(heading, w);
  return {
    height: hh + h,
    rows,
    draw: (ops, x, y) => {
      headingOps(ops, heading, x, y, w);
      draw(ops, x, y + hh);
    },
  };
}

/** A task's height and drawing, `w` mm wide; `extra` the room added between its rows of items. */
function layTask(task: M5Task, w: number, extra: number): Laid {
  switch (task.t) {
    case 'm4':
      return m4LayTask(task.task, w, extra);
    case 'sti':
      return { ...stiLayTask(task.task, w), rows: 0 };
    case 'fill': {
      const cols = task.cols ?? 1;
      const colW = w / cols;
      const rows = Math.ceil(task.items.length / cols);
      const pitch = BOX_H + 3.5 + extra;
      const toks = task.items.map((it, i) => fillToks(it.text, it.answers, !!task.example && i === 0));
      // the text smaller when a line does not fit its column (the boxes keep their size)
      const sizes = toks.map((t) => {
        const words = toksW(t.filter((k) => k.k === 'text'), BODY);
        const fixed = toksW(t, BODY) - words;
        return Math.max(3.3, Math.min(BODY, words ? (BODY * (colW - 9 - fixed)) / words : BODY));
      });
      const bankH = task.bank ? 12 : 0;
      return withHead(task.heading, w, bankH + rows * pitch, rows - 1, (ops, x, y) => {
        if (task.bank) {
          const ws = task.bank.map((b) => textRoom(b, 3.8) + 7);
          const total = sum(ws) + 3 * (ws.length - 1) + 6;
          card(ops, x, y, Math.min(w, total), 10, '#FFF7ED');
          let bx = x + 3;
          task.bank.forEach((b, k) => {
            pill(ops, b, bx, y + 5, ws[k], 7, 3.8);
            bx += ws[k] + 3;
          });
        }
        toks.forEach((t, i) => {
          const cx = x + Math.floor(i / rows) * colW;
          const base = y + bankH + (i % rows) * pitch + BOX_H / 2 + 1.5 + sizes[i] * 0.36;
          if (task.items.length > 1) label(ops, i, cx, base);
          const end = drawToks(ops, t, cx + 7, base, sizes[i]);
          if (task.example && i === 0) exampleTag(ops, end + 1, base - 1);
        });
      });
    }
    case 'pick': {
      const pitch = 7 + 10 + 4 + extra;
      return withHead(task.heading, w, task.items.length * pitch - 4 - extra, task.items.length - 1, (ops, x, y) => {
        task.items.forEach((it, i) => {
          const iy = y + i * pitch;
          label(ops, i, x, iy + 4.6);
          text(ops, it.text, x + 7, iy + 4.8, fitSize(it.text, BODY, w - 9));
          it.nums.forEach((v, k) => {
            const px = x + 7 + k * 19;
            card(ops, px, iy + 7.5, 15, 9.5, PAPER);
            text(ops, String(v), px + 7.5, iy + 12.25 + 5.4 * 0.36, 5.4, INK, true, 'center');
          });
        });
      });
    }
    case 'family': {
      const n = task.items.length;
      const bw = w / n;
      const lineH = 12;
      const triH = 24;
      const h = triH + 4 + 4 * lineH;
      return withHead(task.heading, w, h, 0, (ops, x, y) => {
        task.items.forEach((f, i) => {
          const bx = x + i * bw;
          const ex = !!task.example && i === 0;
          const tcx = bx + bw / 2;
          label(ops, i, bx, y + 4);
          ops.push({ t: 'polygon', points: [{ x: tcx, y: y + 1 }, { x: tcx + 17, y: y + triH }, { x: tcx - 17, y: y + triH }], fill: '#FEF3C7', stroke: INK, strokeWidth: 0.5 });
          text(ops, String(f.c), tcx, y + 11, 5.2, INK, true, 'center');
          text(ops, String(f.a), tcx - 8.5, y + triH - 3, 5.2, INK, true, 'center');
          text(ops, String(f.b), tcx + 8.5, y + triH - 3, 5.2, INK, true, 'center');
          const lines: [number, string, number, number][] = [[f.a, '+', f.b, f.c], [f.b, '+', f.a, f.c], [f.c, '−', f.a, f.b], [f.c, '−', f.b, f.a]];
          const bwid = 13;
          const total = bwid * 3 + 2 * 6 + 4;
          lines.forEach(([a, op, b, c], k) => {
            const ly = y + triH + 4 + k * lineH;
            let lx = tcx - total / 2;
            numBox(ops, lx, ly, bwid, ex ? a : null, ACCENT, 5.2);
            lx += bwid;
            text(ops, op, lx + 3, ly + BOX_H / 2 + 2, 5.4, INK, true, 'center');
            lx += 6;
            numBox(ops, lx, ly, bwid, ex ? b : null, ACCENT, 5.2);
            lx += bwid;
            text(ops, '=', lx + 3, ly + BOX_H / 2 + 2, 5.4, INK, true, 'center');
            lx += 6;
            numBox(ops, lx, ly, bwid, ex ? c : null, ACCENT, 5.2);
          });
          if (ex) exampleTag(ops, tcx + 19, y + 8);
        });
      });
    }
    case 'table2': {
      const cw = 20, ch = 10;
      const tw = cw * (task.cols.length + 1);
      return withHead(task.heading, w, ch * (task.rows.length + 1), 0, (ops, x, y) => {
        const tx = x + (w - tw) / 2;
        const cell = (i: number, j: number, v: string | null, fill: string) => {
          ops.push({ t: 'rect', x: tx + j * cw, y: y + i * ch, w: cw, h: ch, fill, stroke: INK, strokeWidth: 0.45 });
          if (v !== null) text(ops, v, tx + j * cw + cw / 2, y + i * ch + ch / 2 + 1.9, 5.2, INK, true, 'center');
        };
        cell(0, 0, task.op, '#FDE68A');
        task.cols.forEach((c, j) => cell(0, j + 1, String(c), SOFT));
        task.rows.forEach((rv, i) => {
          cell(i + 1, 0, String(rv), SOFT);
          task.cols.forEach((c, j) => cell(i + 1, j + 1, task.hidden[i][j] ? null : String(val(rv, task.op, c)), PAPER));
        });
      });
    }
    case 'magic': {
      const cs = 14;
      return withHead(task.heading, w, cs * 3, 0, (ops, x, y) => {
        task.items.forEach((m, k) => {
          const mx = x + 20 + k * 90;
          m.cells.forEach((v, i) => numBox(ops, mx + (i % 3) * cs, y + Math.floor(i / 3) * cs, cs, m.shown[i] ? v : null, INK, 5.6, cs, m.shown[i] ? '#FDECC8' : PAPER));
          text(ops, `Suma: ${m.sum}`, mx + cs * 3 + 8, y + cs * 1.5 + 2, 5.2, INK, true);
        });
      });
    }
    case 'unknown': {
      const cols = 2;
      const rows = Math.ceil(task.items.length / cols);
      const colW = w / cols;
      const lineH = 12;
      const blockH = 10 + 3 * lineH;
      const pitch = blockH + 5 + extra;
      return withHead(task.heading, w, rows * pitch - 5 - extra, rows - 1, (ops, x, y) => {
        task.items.forEach((u, i) => {
          const bx = x + (i % cols) * colW;
          const by = y + Math.floor(i / cols) * pitch;
          const ex = !!task.example && i === 0;
          card(ops, bx, by, colW - 4, blockH + 2);
          label(ops, i, bx + 2, by + 6);
          const a = u.a === null ? u.letter : String(u.a);
          const b = u.b === null ? u.letter : String(u.b);
          text(ops, `${a} ${u.op} ${b} = ${u.r}`, bx + 10, by + 7.5, 6, INK, true);
          // the inverse operation
          const inv = u.op === '+' ? [u.r, '−', u.a ?? u.b!] : u.a === null ? [u.r, '+', u.b!] : [u.a, '−', u.r];
          const base = (k: number) => by + 10 + k * lineH + BOX_H / 2 + 2;
          let lx = bx + 10;
          text(ops, `${u.letter} =`, lx, base(0), 5.4, INK, true);
          lx += textRoom(`${u.letter} =`, 5.4) + 2;
          numBox(ops, lx, base(0) - BOX_H / 2 - 2, 15, ex ? inv[0] : null, ACCENT, 5.2);
          numBox(ops, lx + 17, base(0) - BOX_H / 2 - 2, 10, ex ? inv[1] : null, ACCENT, 5.2);
          numBox(ops, lx + 29, base(0) - BOX_H / 2 - 2, 15, ex ? inv[2] : null, ACCENT, 5.2);
          lx = bx + 10;
          text(ops, `${u.letter} =`, lx, base(1), 5.4, INK, true);
          numBox(ops, lx + textRoom(`${u.letter} =`, 5.4) + 2, base(1) - BOX_H / 2 - 2, 15, ex ? u.x : null, ACCENT, 5.2);
          // the check: the letter's place a box
          lx = bx + 10;
          text(ops, 'Verificare:', lx, base(2), 3.8, MUTED, true);
          lx += textRoom('Verificare:', 3.8) + 2;
          const parts: (string | null)[] = [u.a === null ? null : String(u.a), u.op, u.b === null ? null : String(u.b), '=', String(u.r)];
          for (const p of parts) {
            if (p === null) {
              numBox(ops, lx, base(2) - BOX_H / 2 - 2, 15, ex ? u.x : null, ACCENT, 5.2);
              lx += 17;
            } else {
              text(ops, p, lx, base(2), 5.4, INK, true);
              lx += textRoom(p, 5.4) + 2;
            }
          }
          if (ex) exampleTag(ops, bx + colW - 6, by + 6, 'right');
        });
      });
    }
    case 'symbols': {
      const lineH = 13;
      const it = task.item;
      return withHead(task.heading, w, it.eqs.length * lineH + 16, 0, (ops, x, y) => {
        it.eqs.forEach((e, k) => {
          const base = y + k * lineH + 8;
          let lx = x + 10;
          label(ops, k, x, base);
          for (const p of e.left) {
            if (typeof p === 'string' && p.length > 1 && p !== '+' && p !== '−') {
              ops.push(...picOps(p, lx + 5, base - 2, 10));
              lx += 12;
            } else {
              text(ops, String(p), lx + 1, base, 6, INK, true);
              lx += 8;
            }
          }
          text(ops, `= ${e.r}`, lx + 1, base, 6, INK, true);
        });
        const by = y + it.eqs.length * lineH + 3;
        it.pics.forEach((p, k) => {
          const px = x + 10 + k * 55;
          ops.push(...picOps(p.pic, px + 5, by + 5, 10));
          text(ops, '=', px + 13, by + 7, 6, INK, true);
          numBox(ops, px + 20, by, 15, null);
        });
      });
    }
    case 'problem': {
      const qH = 6.5 + BOX_H + 2;
      const lay = task.items.map((p) => ({ p, lines: wrapLines(p.text, BODY, w - 9, 3) }));
      const hs = lay.map(({ p, lines }) => lines.lines.length * lines.size * 1.3 + 2 + p.qs.length * (qH + extra * 0.5));
      const gap = 5;
      // the spare room goes under every question (half of `extra` each)
      const rows = sum(task.items.map((p) => p.qs.length)) * 0.5;
      return withHead(task.heading, w, sum(hs) + gap * (hs.length - 1), rows, (ops, x, y) => {
        let py = y;
        lay.forEach(({ p, lines }, i) => {
          if (i) ops.push({ t: 'line', x1: x + 8, y1: py - gap / 2 - 0.5, x2: x + w, y2: py - gap / 2 - 0.5, stroke: CELL_STROKE, strokeWidth: 0.3 });
          text(ops, `${i + 1}`, x, py + 4.6, 4.2, MUTED, true);
          lines.lines.forEach((l, k) => text(ops, l, x + 8, py + 4.6 + k * lines.size * 1.3, lines.size));
          let qy = py + lines.lines.length * lines.size * 1.3 + 2;
          p.qs.forEach((q, k) => {
            label(ops, k, x + 8, qy + 4.4);
            text(ops, q.q, x + 15, qy + 4.4, fitSize(q.q, 4.3, w - 17), INK, true);
            const by = qy + 6.5;
            let bx = x + 15;
            for (const [wd] of [[15], [10], [15]] as const) {
              box(ops, bx, by, wd);
              bx += wd + 2;
            }
            text(ops, '=', bx + 1, by + BOX_H / 2 + 2, 5.4, INK, true);
            box(ops, bx + 6, by, 15);
            text(ops, `(${q.unit})`, bx + 24, by + BOX_H / 2 + 1.4, 3.6, MUTED);
            qy += qH + extra * 0.5;
          });
          py = qy + gap;
        });
      });
    }
    case 'coins': {
      const itemH = (it: CoinsItem) => (it.mode === 'compare' ? 24 : 18);
      const hs = task.items.map(itemH);
      const pitch = 3 + extra * 0.6;
      return withHead(task.heading, w, sum(hs) + pitch * (hs.length - 1), task.items.length - 1, (ops, x, y) => {
        let iy = y;
        task.items.forEach((it, i) => {
          const h = itemH(it);
          card(ops, x, iy, w, h);
          if (task.items.length > 1) label(ops, i, x + 2, iy + 5.5);
          const cy = iy + h / 2;
          if (it.mode === 'count') {
            const ax = x + w - (it.lei ? 68 : 40);
            const scale = Math.min(1, (ax - x - 13) / moneyW(it.money));
            moneyRow(ops, it.money, x + 9, cy, scale);
            text(ops, '=', ax, cy + 2.2, 6, INK, true);
            if (it.lei) {
              box(ops, ax + 6, cy - BOX_H / 2, 15);
              text(ops, 'lei și', ax + 23, cy + 1.6, 4.4, INK, true);
              box(ops, ax + 37, cy - BOX_H / 2, 15);
              text(ops, 'bani', ax + 54, cy + 1.6, 4.4, INK, true);
            } else {
              box(ops, ax + 6, cy - BOX_H / 2, 15);
              text(ops, 'bani', ax + 23, cy + 1.6, 4.4, INK, true);
            }
          } else if (it.mode === 'compare') {
            const half = (w - 30) / 2;
            const purse = (px: number, m: Money) => {
              ops.push({ t: 'rect', x: px, y: iy + 3, w: half, h: h - 6, rx: 3, stroke: '#CBBFA6', strokeWidth: 0.35, dash: [1.4, 1.2] });
              const s = Math.min(1, (half - 6) / moneyW(m));
              moneyRow(ops, m, px + (half - moneyW(m, s)) / 2, cy, s);
            };
            purse(x + 8, it.left);
            box(ops, x + 8 + half + 4.5, cy - 6, 12, 12);
            purse(x + 8 + half + 21, it.right);
          } else {
            moneyRow(ops, it.money, x + 9, cy, 1.15, false);
          }
          iy += h + pitch;
        });
      });
    }
    case 'sched': {
      const colsW = [w - 3 * 34, 34, 34, 34];
      const heads = ['Activitatea', 'De la ora', 'Până la ora', 'Cât durează'];
      const ch = 10 + Math.min(3, extra);
      return withHead(task.heading, w, ch * (task.rows.length + 1), task.rows.length, (ops, x, y) => {
        const cell = (i: number, j: number, v: string | null, fill: string, color = INK, size = 4.4) => {
          const cx = x + sum(colsW.slice(0, j));
          ops.push({ t: 'rect', x: cx, y: y + i * ch, w: colsW[j], h: ch, fill, stroke: INK, strokeWidth: 0.4 });
          if (v) text(ops, v, j ? cx + colsW[j] / 2 : cx + 3, y + i * ch + ch / 2 + size * 0.36, fitSize(v, size, colsW[j] - 4), color, true, j ? 'center' : 'left');
        };
        heads.forEach((hd, j) => cell(0, j, hd, '#FDE68A', INK, 3.8));
        task.rows.forEach((row, i) => {
          cell(i + 1, 0, row.what, PAPER);
          cell(i + 1, 1, `ora ${row.from}`, PAPER);
          cell(i + 1, 2, `ora ${row.to}`, PAPER);
          const ex = !!task.example && i === 0;
          cell(i + 1, 3, ex ? `${row.to - row.from} ${row.to - row.from === 1 ? 'oră' : 'ore'}` : null, PAPER, ACCENT);
          if (!ex) text(ops, 'ore', x + w - 8, y + (i + 1) * ch + ch / 2 + 1.5, 3.6, MUTED, false, 'right');
        });
      });
    }
    case 'hundred': {
      const cw = w / 10;
      const ch = task.rows > 3 ? 7.6 : 10;
      return withHead(task.heading, w, ch * task.rows, 0, (ops, x, y) => {
        for (let i = 0; i < task.rows * 10; i++) {
          const cx = x + (i % 10) * cw, cy = y + Math.floor(i / 10) * ch;
          ops.push({ t: 'rect', x: cx, y: cy, w: cw, h: ch, fill: task.hidden[i] ? PAPER : SOFT, stroke: INK, strokeWidth: 0.35 });
          if (!task.hidden[i]) text(ops, String(task.from + i), cx + cw / 2, cy + ch / 2 + 1.6, 4.4, INK, true, 'center');
        }
      });
    }
    case 'cross': {
      const cw = 15, ch = 10;
      const slot = w / task.centres.length;
      return withHead(task.heading, w, ch * 3, 0, (ops, x, y) => {
        task.centres.forEach((c, k) => {
          const ox = x + k * slot + (slot - 3 * cw) / 2;
          label(ops, k, ox - 7, y + 4);
          for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) {
            const centre = dx === 1 && dy === 1;
            numBox(ops, ox + dx * cw, y + dy * ch, cw, centre ? c : null, INK, 5, ch, centre ? '#FDECC8' : PAPER);
          }
        });
      });
    }
    case 'gridDraw': {
      const n = task.items.length;
      const slot = (w - (n - 1) * 6) / n;
      const codeLines = (it: GridDrawItem) => Math.ceil(it.moves.length / Math.max(1, Math.floor(slot / 14)));
      const codeH = task.mode === 'code' ? Math.max(...task.items.map(codeLines)) * 8 + 2 : 0;
      const ansRows = task.mode === 'drawing' ? Math.max(...task.items.map((it) => Math.ceil(it.moves.length / 4))) : 0;
      const gridH = Math.max(...task.items.map((it) => it.rows)) * SQ;
      const h = codeH + gridH + (task.mode === 'drawing' ? 4 + ansRows * 12 : task.items.length > 1 ? 9 : 2);
      return withHead(task.heading, w, h, 0, (ops, x, y) => {
        task.items.forEach((it, k) => {
          const ix = x + k * (slot + 6);
          const gx = ix + Math.round((slot - it.cols * SQ) / 2);
          if (task.mode === 'code') {
            const per = Math.max(1, Math.floor(slot / 14));
            it.moves.forEach((m, i) => {
              const cx = ix + (i % per) * 14;
              const cy = y + Math.floor(i / per) * 8 + 4;
              text(ops, String(m.n), cx + 2, cy + 1.8, 5, INK, true);
              dirArrow(ops, m.d, cx + 8, cy, 5);
            });
          }
          const gy = y + codeH;
          gridOps(ops, gx, gy, it.cols, it.rows);
          const pts = corners(it.moves).map((p) => ({ x: gx + (it.start.x + p.x) * SQ, y: gy + (it.start.y + p.y) * SQ }));
          if (task.mode === 'drawing') ops.push(polyline(pts, INK, 0.9));
          ops.push({ t: 'circle', cx: pts[0].x, cy: pts[0].y, r: 1.3, fill: RED });
          if (task.items.length > 1 && task.mode === 'code') {
            text(ops, `${letterOf(k)} Am desenat:`, ix, gy + it.rows * SQ + 6.5, 3.8, INK, true);
            ops.push({ t: 'line', x1: ix + 27, y1: gy + it.rows * SQ + 7, x2: ix + slot, y2: gy + it.rows * SQ + 7, stroke: INK, strokeWidth: 0.4 });
          }
          if (task.mode === 'drawing') {
            const ay = gy + it.rows * SQ + 4;
            const bw = (slot - 3 * 2) / 4;
            it.moves.forEach((m, i) => {
              const bx = ix + (i % 4) * (bw + 2), by = ay + Math.floor(i / 4) * 12;
              box(ops, bx, by, bw, BOX_H);
              if (i === 0) {
                text(ops, String(m.n), bx + bw / 2 - 4, by + 7, 5.4, ACCENT, true, 'center');
                dirArrow(ops, m.d, bx + bw / 2 + 3, by + 5, 5, ACCENT);
              }
            });
          }
        });
      });
    }
    case 'rowcont': {
      const cols = Math.floor(w / SQ);
      const stripH = 4 * SQ;
      const pitch = stripH + 4 + extra * 0.5;
      return withHead(task.heading, w, task.motifs.length * pitch - 4, task.motifs.length - 1, (ops, x, y) => {
        task.motifs.forEach((m: Motif, k) => {
          const gy = y + k * pitch;
          gridOps(ops, x, gy, cols, 4);
          for (let rep = 0; rep < 2; rep++) {
            const ox = x + (1 + rep * (m.w + 1)) * SQ;
            for (const line of m.lines) ops.push(polyline(line.map((p) => ({ x: ox + p.x * SQ, y: gy + SQ + p.y * SQ })), INK, 0.8));
            for (const d of m.dots ?? []) ops.push({ t: 'circle', cx: ox + d.x * SQ, cy: gy + SQ + d.y * SQ, r: 0.7, fill: INK });
          }
        });
      });
    }
    case 'letters': {
      const n = task.letters.length;
      const cw = Math.min(31, w / n);
      const h = 7 + 20 + 7 + 5 + BOX_H;
      return withHead(task.heading, w, h, 0, (ops, x, y) => {
        // the legend of the three kinds
        const legend: [string, number][] = [['verticale', 0], ['orizontale', 1], ['oblice', 2]];
        legend.forEach(([word, kk], i) => {
          const lx = x + i * 46;
          kindIcon(ops, kk, lx + 2.5, y + 2.5);
          text(ops, word, lx + 7, y + 4, 3.6, MUTED, true);
        });
        task.letters.forEach((ch, i) => {
          const cx = x + i * cw;
          card(ops, cx + 1, y + 7, cw - 2, h - 7, PAPER);
          const lw = 12, lh = 16;
          const lx = cx + cw / 2 - lw / 2, ly = y + 9.5;
          for (const s of LETTER_LINES[ch]) ops.push({ t: 'line', x1: lx + s[0] * lw, y1: ly + s[1] * lh, x2: lx + s[2] * lw, y2: ly + s[3] * lh, stroke: INK, strokeWidth: 1.1 });
          const bw = (cw - 6) / 3;
          [0, 1, 2].forEach((kk) => {
            const bx = cx + 2 + kk * (bw + 1);
            kindIcon(ops, kk, bx + bw / 2, y + 9.5 + lh + 6.5);
            box(ops, bx, y + 9.5 + lh + 10.5, bw, BOX_H - 1);
          });
        });
      });
    }
    case 'segs': {
      const gw = w, gh = 46;
      const cw = gw / 6, ch = gh / 2;
      return withHead(task.heading, w, gh + 4 + BOX_H, 0, (ops, x, y) => {
        card(ops, x, y, gw, gh, PAPER);
        for (const s of task.segs) ops.push({ t: 'line', x1: x + s.x1 * cw, y1: y + s.y1 * ch, x2: x + s.x2 * cw, y2: y + s.y2 * ch, stroke: INK, strokeWidth: 1.2 });
        const by = y + gh + 4;
        (['verticale', 'orizontale', 'oblice'] as const).forEach((word, k) => {
          const bx = x + k * 62;
          kindIcon(ops, k, bx + 3, by + BOX_H / 2);
          text(ops, `${word}:`, bx + 8, by + BOX_H / 2 + 1.6, 4.4, INK, true);
          box(ops, bx + 10 + textRoom(`${word}:`, 4.4), by, 15);
        });
      });
    }
    case 'venn':
      return withHead(task.heading, w, VENN_H, 0, (ops, x, y) => vennOps(ops, task.venn, x + (w - VENN_W) / 2, y));
    case 'arrows': {
      const n = task.dirs.length;
      const aw = Math.min(14, w / n);
      return withHead(task.heading, w, 12 + 4 + BOX_H, 0, (ops, x, y) => {
        task.dirs.forEach((d, i) => {
          const cx = x + i * aw + aw / 2;
          const s = d === 'R' ? 1 : -1;
          ops.push({ t: 'polygon', points: [
            { x: cx - s * 5, y: y + 4.2 }, { x: cx + s * 1, y: y + 4.2 }, { x: cx + s * 1, y: y + 1.5 }, { x: cx + s * 5.5, y: y + 6 },
            { x: cx + s * 1, y: y + 10.5 }, { x: cx + s * 1, y: y + 7.8 }, { x: cx - s * 5, y: y + 7.8 },
          ], fill: PAPER, stroke: INK, strokeWidth: 0.5 });
        });
        const by = y + 16;
        const say = `Sunt`;
        text(ops, say, x, by + BOX_H / 2 + 1.6, 4.6, INK, true);
        box(ops, x + textRoom(say, 4.6) + 2, by, 15);
        text(ops, `săgeți spre ${task.ask === 'L' ? 'stânga' : 'dreapta'}.`, x + textRoom(say, 4.6) + 19, by + BOX_H / 2 + 1.6, 4.6, INK, true);
      });
    }
    case 'lineup': {
      const n = task.pics.length;
      const cw = w / n;
      return withHead(task.heading, w, 30, 0, (ops, x, y) => {
        ops.push({ t: 'line', x1: x, y1: y + 30, x2: x + w - 4, y2: y + 30, stroke: MUTED, strokeWidth: 0.4 });
        arrowHead(ops, x + w, y + 30, 1, 0, 2.2, MUTED);
        task.pics.forEach((p, i) => {
          const cx = x + i * cw;
          card(ops, cx + 1.5, y, cw - 3, 27, PAPER);
          ops.push(...picOps(p.pic, cx + cw / 2, y + 10.5, 16));
          text(ops, p.name, cx + cw / 2, y + 24, fitSize(p.name, 3.8, cw - 5), INK, true, 'center');
        });
      });
    }
    case 'dotgrid': {
      const n = task.items.length;
      const slot = (w - (n - 1) * 8) / n;
      const sp = 9;
      const it0 = task.items[0];
      const gh = (it0.rows - 1) * sp;
      return withHead(task.heading, w, gh + 8 + 10, 0, (ops, x, y) => {
        task.items.forEach((it, k) => {
          const ix = x + k * (slot + 8);
          const gx = ix + (slot - (it.cols - 1) * sp) / 2;
          const gy = y + 3;
          label(ops, k, ix, y + 4);
          for (let i = 0; i < it.cols; i++) for (let j = 0; j < it.rows; j++) ops.push({ t: 'circle', cx: gx + i * sp, cy: gy + j * sp, r: 0.6, fill: '#94A3B8' });
          for (const p of it.points) {
            ops.push({ t: 'circle', cx: gx + p.x * sp, cy: gy + p.y * sp, r: 1.1, fill: INK });
            const lx = gx + p.x * sp + (p.x === it.cols - 1 ? -3.2 : 2.2);
            const ly = gy + p.y * sp + (p.y === 0 ? 4.2 : -1.4);
            text(ops, p.label, lx, ly, 3.8, ACCENT, true, p.x === it.cols - 1 ? 'right' : 'left');
          }
          text(ops, `${it.join.join(' – ')} – ${it.join[0]}`, ix + slot / 2, gy + gh + 6, 3.6, MUTED, true, 'center');
          const pw = (slot - 8) / 3;
          ['PĂTRAT', 'DREPTUNGHI', 'TRIUNGHI'].forEach((nm, c) => pill(ops, nm, ix + 2 + c * (pw + 2), gy + gh + 13, pw, 7, 3.4));
        });
      });
    }
    case 'sqgrid': {
      const cols = Math.floor(w / SQ);
      const pitch = 6 + 4 * SQ + 4 + extra * 0.5;
      return withHead(task.heading, w, task.asks.length * pitch - 4, task.asks.length - 1, (ops, x, y) => {
        task.asks.forEach((a, k) => {
          const ay = y + k * pitch;
          label(ops, k, x, ay + 4);
          text(ops, a.text, x + 7, ay + 4.2, fitSize(a.text, 4.4, w - 8));
          gridOps(ops, x, ay + 6, cols, 4);
        });
      });
    }
    case 'figs': {
      const n = task.figs.length;
      if (task.ask === 'name') {
        const cols = 3;
        const rows = Math.ceil(n / cols);
        const cw = w / cols, ch = 34;
        return withHead(task.heading, w, rows * (ch + 3) - 3, rows - 1, (ops, x, y) => {
          task.figs.forEach((f, i) => {
            const cx = x + (i % cols) * cw, cy = y + Math.floor(i / cols) * (ch + 3);
            card(ops, cx + 1, cy, cw - 2, ch);
            label(ops, i, cx + 3, cy + 5);
            const k = Math.min(1, 24 / Math.max(f.w, f.h));
            figOps(ops, f, cx + 18, cy + ch / 2 + 1, k);
            FIG_NAMES.forEach((nm, j) => pill(ops, nm, cx + cw - 30, cy + 5 + j * 7.8, 26, 6.6, 3.2));
          });
        });
      }
      const cw = w / n, ch = 34;
      return withHead(task.heading, w, ch, 0, (ops, x, y) => {
        task.figs.forEach((f, i) => {
          const cx = x + i * cw;
          card(ops, cx + 1, y, cw - 2, ch);
          label(ops, i, cx + 3, y + 5);
          const k = Math.min(1, 24 / Math.max(f.w, f.h));
          figOps(ops, f, cx + 16, y + ch / 2 + 1, k);
          text(ops, 'laturi:', cx + 30, y + 12, 3.6, INK, true);
          box(ops, cx + cw - 15, y + 5.5, 12, 9);
          text(ops, 'vârfuri:', cx + 30, y + 25, 3.6, INK, true);
          box(ops, cx + cw - 15, y + 18.5, 12, 9);
        });
      });
    }
    case 'sun':
      return withHead(task.heading, w, 46 + 12, 0, (ops, x, y) => sunScene(ops, task.sun, x, y, w));
  }
}

/** One task's height, its rows and its drawing (the sixth lot mixes these tasks with its own: p6-pages.ts). */
export function m5LayTask(task: M5Task, w: number, extra: number): { height: number; rows: number; draw: (ops: DrawOp[], x: number, y: number) => void } {
  return layTask(task, w, extra);
}

/** The little sign of a kind of line: | — /. */
function kindIcon(ops: DrawOp[], k: number, cx: number, cy: number): void {
  const l = 2.4;
  const [x1, y1, x2, y2] = k === 0 ? [cx, cy - l, cx, cy + l] : k === 1 ? [cx - l, cy, cx + l, cy] : [cx - l * 0.8, cy + l * 0.8, cx + l * 0.8, cy - l * 0.8];
  ops.push({ t: 'line', x1, y1, x2, y2, stroke: INK, strokeWidth: 0.8 });
}

/** Numbers the headings („1. …”) of a sheet with more than one task, unless the sheet numbered them. */
function numbered(tasks: M5Task[]): M5Task[] {
  if (tasks.length < 2) return tasks;
  const head = (t: M5Task) => (t.t === 'm4' || t.t === 'sti' ? t.task.heading : t.heading);
  if (tasks.every((t) => /^\d+\./.test(head(t)))) return tasks;
  return tasks.map((t, i) => {
    const h = `${i + 1}. ${head(t)}`;
    if (t.t === 'm4') return { t: 'm4', task: { ...t.task, heading: h } as M4Task };
    if (t.t === 'sti') return { t: 'sti', task: { ...t.task, heading: h } as StiTask };
    return { ...t, heading: h } as M5Task;
  });
}

const TOTAL_H = 9;

/** The tasks laid out from `top` to the bottom of the page: their places (the spare room spread between them). */
export function m5Layout(sheet: M5Sheet, top: number): { laid: Laid[]; ys: number[]; bottom: number; end: number } {
  const w = W - 2 * M;
  const tasks = numbered(sheet.tasks);
  const end = BOTTOM - (sheet.total ? TOTAL_H : 0);
  const room = end - top;
  const first = tasks.map((t) => layTask(t, w, 0));
  const free = Math.max(0, room - sum(first.map((l) => l.height)) - GAP * (first.length - 1));
  const rows = sum(first.map((l) => l.rows));
  const extra = rows ? Math.min(8, (free * 0.6) / rows) : 0;
  const laid = tasks.map((t) => layTask(t, w, extra));
  const used = sum(laid.map((l) => l.height)) + GAP * (laid.length - 1);
  const spare = Math.max(0, room - used);
  const gap = GAP + Math.min(14, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap, end };
}

/** The top of the tasks under the header of a sheet. */
export const m5Top = (sheet: M5Sheet) => (sheet.help ? M + 39 : M + 34) + 2;

function m5Page(config: WorksheetConfig, sheet: M5Sheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, `${sheet.title}`, sheet.instruction, sheet.help);
  const { laid, ys, end } = m5Layout(sheet, m5Top(sheet));
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  if (sheet.total) {
    const grade = 'Calificativ: ________';
    const ty = end + 6.5;
    text(ops, grade, W - M, ty, 4, INK, true, 'right');
    text(ops, `Total: ____ / ${sheet.total}`, W - M - textRoom(grade, 4) - 10, ty, 4, INK, true, 'right');
  }
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildM5Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isM5Item(item)) return null;
  return m5Page(config, m5Sheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

const lab = (i: number, n: number) => (n > 1 ? `${letterOf(i)} ` : '');
const moneyName = (m: Money) => m.map((v) => (v >= 100 ? leiBani(v) : baniText(v))).join(' + ');

/** The answers of one task, each a short text. */
export function m5TaskAnswers(task: M5Task): string[] {
  switch (task.t) {
    case 'm4':
      return m4TaskAnswers(task.task);
    case 'sti':
      return stiTaskAnswers(task.task);
    case 'fill':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${it.answers.join('; ')}`);
    case 'pick':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${task.mark === 'taie' ? 'se taie' : 'se încercuiește'}: ${it.answer.map((k) => it.nums[k]).join(', ')}`);
    case 'family':
      return task.items.map((f, i) => `${lab(i, task.items.length)}${f.a} + ${f.b} = ${f.c}; ${f.b} + ${f.a} = ${f.c}; ${f.c} − ${f.a} = ${f.b}; ${f.c} − ${f.b} = ${f.a}`);
    case 'table2':
      return task.rows.map((rv, i) => `${rv}: ${task.cols.map((c, j) => (task.hidden[i][j] ? String(val(rv, task.op, c)) : '·')).join(', ')}`);
    case 'magic':
      return task.items.map((m) => `${[0, 1, 2].map((rr) => m.cells.slice(rr * 3, rr * 3 + 3).join(' ')).join(' / ')} (suma ${m.sum})`);
    case 'unknown':
      return task.items.map((u, i) => {
        const inv = u.op === '+' ? `${u.r} − ${u.a ?? u.b}` : u.a === null ? `${u.r} + ${u.b}` : `${u.a} − ${u.r}`;
        const check = `${u.a ?? u.x} ${u.op} ${u.b ?? u.x} = ${u.r}`;
        return `${lab(i, task.items.length)}${u.letter} = ${inv} = ${u.x}; verificare: ${check}`;
      });
    case 'symbols':
      return [task.item.pics.map((p) => `${p.name} = ${p.value}`).join(', ')];
    case 'problem':
      return task.items.flatMap((p, i) => p.qs.map((q, k) => `${i + 1}${letterOf(k)} ${q.a} ${q.op} ${q.b} = ${q.r} (${q.unit})`));
    case 'coins':
      return task.items.map((it, i) => {
        const pre = lab(i, task.items.length);
        if (it.mode === 'count') return `${pre}${it.lei ? leiBani(sum(it.money)) : baniText(sum(it.money))}`;
        if (it.mode === 'compare') {
          const a = sum(it.left), b = sum(it.right);
          return `${pre}${baniText(a)} ${a < b ? '<' : a > b ? '>' : '='} ${baniText(b)}`;
        }
        return `${pre}de exemplu: ${moneyName(it.answer.map((k) => it.money[k]))} = ${baniText(it.target)}`;
      });
    case 'sched':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.what}: ${r.to} − ${r.from} = ${r.to - r.from} ${r.to - r.from === 1 ? 'oră' : 'ore'}`);
    case 'hundred':
      return [task.hidden.map((h, i) => (h ? task.from + i : null)).filter((v) => v !== null).join(', ')];
    case 'cross':
      return task.centres.map((c, i) => `${letterOf(i)} sus ${c - 10}, stânga ${c - 1}, dreapta ${c + 1}, jos ${c + 10}`);
    case 'gridDraw':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${task.mode === 'code' ? it.name : it.moves.map((m) => `${m.n} ${DIR_WORD[m.d]}`).join(', ')}`);
    case 'rowcont':
      return ['modelul continuat până la capătul fiecărui rând'];
    case 'letters':
      return task.letters.map((ch, i) => {
        const c = letterCounts(ch);
        return `${letterOf(i)} ${ch}: ${c.v} verticale, ${c.h} orizontale, ${c.o} oblice`;
      });
    case 'segs': {
      const c = { v: 0, h: 0, o: 0 };
      for (const s of task.segs) c[s.kind]++;
      return [`${c.v} verticale (roșu), ${c.h} orizontale (albastru), ${c.o} oblice (verde)`];
    }
    case 'venn':
      return [];
    case 'arrows':
      return [`${task.dirs.filter((d) => d === task.ask).length} săgeți spre ${task.ask === 'L' ? 'stânga' : 'dreapta'}`];
    case 'lineup':
      return [];
    case 'dotgrid':
      return task.items.map((it, i) => `${lab(i, task.items.length)}${it.shape}`);
    case 'sqgrid':
      return task.asks.map((a, i) => `${letterOf(i)} ${a.example}`);
    case 'figs':
      return task.figs.map((f, i) => (task.ask === 'name' ? `${letterOf(i)} ${f.kind}` : `${letterOf(i)} ${f.kind}: ${SIDES[f.kind]} laturi, ${SIDES[f.kind]} vârfuri`));
    case 'sun':
      return task.sun.marks.map((m, i) => `${i + 1} – ${m}`);
  }
}

/** The calificative of an evaluation of `total` answers: the fewest correct answers for FB, B and S. */
export function m5Grades(total: number): { FB: number; B: number; S: number } {
  return { FB: Math.ceil(total * 0.85), B: Math.ceil(total * 0.65), S: Math.ceil(total * 0.4) };
}

/** The answers of a set, task by task, numbered as on the page. */
export function m5KeySection(item: string): KeySection | null {
  if (!isM5Item(item)) return null;
  const sheet = m5Sheet(item);
  const many = sheet.tasks.length > 1;
  const entries = sheet.tasks.flatMap((t, i) => m5TaskAnswers(t).map((a) => (many ? `${i + 1}. ${a}` : a)));
  if (sheet.total) {
    const g = m5Grades(sheet.total);
    entries.push(`Calificative orientative (${sheet.total} răspunsuri): FB ${g.FB}–${sheet.total}, B ${g.B}–${g.FB - 1}, S ${g.S}–${g.B - 1}, I sub ${g.S}`);
  }
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: m5Label(item), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}

export { COINS };
