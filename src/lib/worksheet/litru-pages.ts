import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, fitSize, footer, frame, rng, seedOf, shuffle, textRoom } from './page-kit';
import { textW } from './reading-pages';
import { currentVariant, vkey } from './variant';
import { isLitruItem, litruItems, litruSet } from './litru-sets';

export { isLitruItem, litruItems };

/**
 * „Litrul” of clasa I (litru-sets.ts lists the items): the capacity of vessels, as the programme of clasa I asks it — less
 * or more than a litre, which of two vessels holds more water, and the glasses (or mugs) a vessel fills, a unit that is not
 * standard. Every sheet is made from its item and its variant by a seeded generator, so the page, its answers and the tests
 * always agree; the first variant is the sheet the item always prints.
 *
 * What a vessel holds is never a matter of opinion: the things to compare with the one-litre bottle hold plainly less (a
 * spoon, a glass) or plainly more (a bucket, a bathtub); two vessels compared are at least two sizes apart; the glasses a
 * vessel fills grow with its size (the small bottle 2, the teapot 3, the one-litre bottle 4 or 5, the jug 6 or 7, the pot 8
 * or 9, the canister 10). No drinks but water, milk and juice; nothing of a café or a restaurant.
 */

export type LitruTier = 0 | 1 | 2 | 3 | 4;
/** A vessel the sheet draws itself (no picture of icons.json is clear enough): the bottles, the jug, the canister … */
export type Drawn = 'bottle' | 'small-bottle' | 'jug' | 'canister' | 'pot' | 'aquarium' | 'barrel' | 'glass' | 'mug';

/** A thing that holds water: its name (with the article, as the child reads it), its picture, how big it is. */
export interface Vessel {
  name: string;
  icon?: string;
  drawn?: Drawn;
  /** 0 a spoon, 1 less than a litre, 2 the litre, 3 a few litres, 4 a great many litres. */
  tier: LitruTier;
}

/** Plainly less than a litre. */
export const LESS: Vessel[] = [
  { name: 'lingura', icon: '🥄', tier: 0 },
  { name: 'eprubeta', icon: '🧪', tier: 0 },
  { name: 'paharul cu lapte', icon: '🥛', tier: 1 },
  { name: 'cutia de suc', icon: '🧃', tier: 1 },
  { name: 'flaconul cu săpun', icon: '🧴', tier: 1 },
  { name: 'borcanul cu miere', icon: '🍯', tier: 1 },
];
/** Plainly more than a litre. */
export const MORE: Vessel[] = [
  { name: 'găleata', icon: '🪣', tier: 3 },
  { name: 'oala mare', drawn: 'pot', tier: 3 },
  { name: 'acvariul', drawn: 'aquarium', tier: 3 },
  { name: 'cada', icon: '🛁', tier: 4 },
  { name: 'butoiul', drawn: 'barrel', tier: 4 },
  { name: 'fântâna arteziană', icon: '⛲', tier: 4 },
];
export const LITRE_BOTTLE: Vessel = { name: 'sticla de 1 litru', drawn: 'bottle', tier: 2 };

/** The vessels of „Câte pahare?”, smallest first, with the glasses each may fill (the one-litre bottle is always on the sheet). */
export const FILLED: { vessel: Vessel; counts: number[] }[] = [
  { vessel: { name: 'sticla mică', drawn: 'small-bottle', tier: 1 }, counts: [2] },
  { vessel: { name: 'ceainicul', icon: '🫖', tier: 2 }, counts: [3] },
  { vessel: LITRE_BOTTLE, counts: [4, 5] },
  { vessel: { name: 'carafa', drawn: 'jug', tier: 3 }, counts: [6, 7] },
  { vessel: { name: 'oala', drawn: 'pot', tier: 3 }, counts: [8, 9] },
  { vessel: { name: 'bidonul', drawn: 'canister', tier: 3 }, counts: [10] },
];

/** The small vessel that measures: a glass or a mug, with its words. */
export interface MeasureUnit { drawn: 'glass' | 'mug'; one: string; many: string }
export const UNITS: MeasureUnit[] = [
  { drawn: 'glass', one: 'pahar', many: 'pahare' },
  { drawn: 'mug', one: 'cană', many: 'căni' },
];

export interface MoreLess { vessel: Vessel; more: boolean }
export interface Pair { left: Vessel; right: Vessel; ask: 'more' | 'less' }
export interface Filled { vessel: Vessel; count: number }

export type LitruTask =
  | { t: 'sort'; heading: string; items: MoreLess[] }
  | { t: 'pairs'; heading: string; pairs: Pair[] }
  | { t: 'fill'; heading: string; unit: MeasureUnit; rows: Filled[] }
  | { t: 'ask'; heading: string; unit: MeasureUnit; most: number; least: number; diff: [number, number]; rows: Filled[] }
  | { t: 'litre'; heading: string; unit: MeasureUnit; perLitre: number; bottles: number[] };

export interface LitruSheet { item: string; title: string; instruction: string; help: string; note: string; tasks: LitruTask[] }

const TITLES = ['Litrul: mai mult sau mai puțin de un litru', 'Litrul: câte pahare umplu vasul?'];
const SHORT = ['mai mult sau mai puțin', 'câte pahare umplu vasul'];

/** „Litrul: câte pahare umplu vasul? (clasa I)”. */
export function litruLabel(item: string): string {
  return `${TITLES[litruSet(item)! - 1]} (clasa I)`;
}

/** The button of an item in the picker: „Clasa I: mai mult sau mai puțin”. */
export function litruShortLabel(item: string): string {
  return `Clasa I: ${SHORT[litruSet(item)! - 1]}`;
}

type Rand = () => number;
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;

// ───────────────────────── the sheets ─────────────────────────

function moreLessSheet(r: Rand): Omit<LitruSheet, 'item'> {
  const items = shuffle([...shuffle(LESS, r).slice(0, 3).map((vessel) => ({ vessel, more: false })), ...shuffle(MORE, r).slice(0, 3).map((vessel) => ({ vessel, more: true }))], r);
  // four pairs, two sizes apart at least, no vessel twice; twice „more water”, twice „less water”
  const all = [...LESS, LITRE_BOTTLE, ...MORE];
  const asks = shuffle(['more', 'more', 'less', 'less'] as const, r);
  const pairs: Pair[] = [];
  const used = new Set<string>();
  for (let tries = 0; pairs.length < 4 && tries < 2000; tries++) {
    const [a, b] = [pick(r, all), pick(r, all)];
    if (used.has(a.name) || used.has(b.name) || Math.abs(a.tier - b.tier) < 2) continue;
    used.add(a.name);
    used.add(b.name);
    pairs.push({ left: a, right: b, ask: asks[pairs.length] });
  }
  return {
    title: 'Litrul',
    instruction: 'Compară cu sticla de 1 litru: încape mai mult sau mai puțin?',
    help: 'Gândește-te câtă apă ar încăpea în fiecare lucru dacă l-ai umple până sus.',
    note: 'Pentru adult: umpleți împreună o sticlă de 1 litru cu apă și turnați-o într-o cană, într-un castron, într-o găleată.',
    tasks: [
      { t: 'sort', heading: '1. Încape mai mult sau mai puțin de un litru? Încercuiește.', items },
      { t: 'pairs', heading: '2. În care încape mai multă apă? Dar mai puțină? Încercuiește.', pairs },
    ],
  };
}

function glassesSheet(r: Rand, first: boolean): Omit<LitruSheet, 'item'> {
  // the sheet as it always prints counts glasses, as its title says; the other variants glasses or mugs
  const pickedUnit = pick(r, UNITS);
  const unit = first ? UNITS[0] : pickedUnit;
  const bottle = FILLED.find((f) => f.vessel === LITRE_BOTTLE)!;
  const others = shuffle(FILLED.filter((f) => f !== bottle), r).slice(0, 3);
  const rows = shuffle([bottle, ...others], r).map((f) => ({ vessel: f.vessel, count: pick(r, f.counts) }));
  const counts = rows.map((x) => x.count);
  const most = counts.indexOf(Math.max(...counts));
  const least = counts.indexOf(Math.min(...counts));
  // two vessels whose difference is neither the largest one nor 0
  const options: [number, number][] = [];
  for (let i = 0; i < rows.length; i++) for (let j = 0; j < rows.length; j++) if (counts[i] > counts[j] && !(i === most && j === least)) options.push([i, j]);
  const diff = pick(r, options);
  const perLitre = rows.find((x) => x.vessel === LITRE_BOTTLE)!.count;
  const bottles = shuffle([2, 3], r);
  const head = unit.drawn === 'glass' ? 'Câte pahare umplu vasul?' : 'Câte căni umplu vasul?';
  return {
    title: head,
    instruction: `Numără ${unit.drawn === 'glass' ? 'paharele' : 'cănile'} pe care le umple fiecare vas și scrie numărul.`,
    help: `${unit.drawn === 'glass' ? 'Paharele sunt la fel de mari' : 'Cănile sunt la fel de mari'}: ${unit.drawn === 'glass' ? 'paharul' : 'cana'} este unitatea de măsură.`,
    note: `Pentru adult: încercați acasă: câte ${unit.many} umple o sticlă de 1 litru? Dar o carafă?`,
    tasks: [
      { t: 'fill', heading: `1. Câte ${unit.many} umple fiecare vas?`, unit, rows },
      { t: 'ask', heading: '2. Privește vasele și răspunde.', unit, most, least, diff, rows },
      { t: 'litre', heading: `3. Sticla de 1 litru umple ${perLitre} ${unit.many}.`, unit, perLitre, bottles },
    ],
  };
}

const SHEETS: ((r: Rand, first: boolean) => Omit<LitruSheet, 'item'>)[] = [moreLessSheet, glassesSheet];

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function litruSheet(item: string, variant = currentVariant()): LitruSheet {
  const n = litruSet(item)!;
  const r = rng(seedOf(vkey(`litru:${item}`, variant)));
  return { item, ...SHEETS[n - 1](r, variant === 1) };
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function litruInstruction(item: string): string {
  return litruSheet(item, 1).instruction;
}

// ───────────────────────── the drawings ─────────────────────────

const WATER = '#BFDBFE';
const GLASS = '#F1F5F9';
const LINE = 0.5;

/** A vessel the sheet draws, standing on `base`, about `h` mm tall, centred on cx. */
export function drawnOps(kind: Drawn, cx: number, base: number, h: number): DrawOp[] {
  const ops: DrawOp[] = [];
  switch (kind) {
    case 'bottle':
    case 'small-bottle': {
      const w = h * (kind === 'bottle' ? 0.42 : 0.38);
      const body = h * 0.62;
      const neckW = w * 0.38;
      const neck = h * 0.16;
      const top = base - body;
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h: body, rx: w * 0.18, fill: WATER, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'polygon', points: [{ x: cx - w / 2 + w * 0.06, y: top + w * 0.12 }, { x: cx - neckW / 2, y: top - h * 0.12 }, { x: cx + neckW / 2, y: top - h * 0.12 }, { x: cx + w / 2 - w * 0.06, y: top + w * 0.12 }], fill: WATER, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'rect', x: cx - neckW / 2, y: top - h * 0.12 - neck, w: neckW, h: neck, fill: GLASS, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'rect', x: cx - neckW / 2 - 0.5, y: top - h * 0.12 - neck - h * 0.08, w: neckW + 1, h: h * 0.08, rx: 0.5, fill: '#3B82F6', stroke: INK, strokeWidth: LINE });
      if (kind === 'bottle') {
        const lh = Math.max(4.5, body * 0.32);
        ops.push({ t: 'rect', x: cx - w / 2, y: top + body * 0.34, w, h: lh, fill: PAPER, stroke: INK, strokeWidth: 0.35 });
        const size = Math.min(lh * 0.72, w * 0.42);
        ops.push({ t: 'text', x: cx, y: top + body * 0.34 + lh / 2 + size * 0.36, text: '1 l', size, fill: INK, weight: 'bold', align: 'center' });
      }
      return ops;
    }
    case 'jug': {
      const w = h * 0.62;
      const top = base - h;
      // the handle behind the body, then the body widening downwards, the spout at the left
      ops.push({ t: 'rect', x: cx + w * 0.28, y: top + h * 0.18, w: w * 0.42, h: h * 0.5, rx: w * 0.16, stroke: INK, strokeWidth: 1.1 });
      ops.push({ t: 'polygon', points: [{ x: cx - w * 0.32, y: top }, { x: cx + w * 0.32, y: top }, { x: cx + w * 0.42, y: base }, { x: cx - w * 0.42, y: base }], fill: GLASS, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'polygon', points: [{ x: cx - w * 0.3, y: top + h * 0.3 }, { x: cx + w * 0.34, y: top + h * 0.3 }, { x: cx + w * 0.42, y: base - 0.3 }, { x: cx - w * 0.42, y: base - 0.3 }], fill: WATER });
      ops.push({ t: 'polygon', points: [{ x: cx - w * 0.32, y: top }, { x: cx - w * 0.5, y: top - h * 0.06 }, { x: cx - w * 0.3, y: top + h * 0.1 }], fill: GLASS, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'line', x1: cx - w * 0.32, y1: top, x2: cx + w * 0.32, y2: top, stroke: INK, strokeWidth: LINE });
      return ops;
    }
    case 'canister': {
      const w = h * 0.72;
      const top = base - h * 0.86;
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h: h * 0.86, rx: 2, fill: '#BBF7D0', stroke: INK, strokeWidth: LINE });
      // the handle: a slot in the top right corner; the cap at the left
      ops.push({ t: 'rect', x: cx + w * 0.02, y: top + h * 0.07, w: w * 0.36, h: h * 0.12, rx: 1, fill: PAPER, stroke: INK, strokeWidth: 0.4 });
      ops.push({ t: 'rect', x: cx - w * 0.38, y: top - h * 0.1, w: w * 0.22, h: h * 0.1, rx: 0.6, fill: '#F97316', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'line', x1: cx - w / 2 + 2, y1: top + h * 0.34, x2: cx + w / 2 - 2, y2: top + h * 0.34, stroke: INK, strokeWidth: 0.3 });
      return ops;
    }
    case 'pot': {
      // a cooking pot seen from the side: the body, the lid with its knob, a handle on each side
      const w = h * 1.25;
      const body = h * 0.66;
      const top = base - body;
      for (const s of [-1, 1]) ops.push({ t: 'rect', x: s < 0 ? cx - w / 2 - h * 0.16 : cx + w / 2 - h * 0.04, y: top + body * 0.16, w: h * 0.2, h: body * 0.16, rx: 0.8, fill: '#475569', stroke: INK, strokeWidth: 0.4 });
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h: body, rx: h * 0.08, fill: '#CBD5E1', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'line', x1: cx - w / 2 + 1, y1: top + body * 0.62, x2: cx + w / 2 - 1, y2: top + body * 0.62, stroke: '#94A3B8', strokeWidth: 0.4 });
      ops.push({ t: 'polygon', points: [{ x: cx - w / 2 - 0.8, y: top }, { x: cx - w * 0.36, y: top - h * 0.16 }, { x: cx + w * 0.36, y: top - h * 0.16 }, { x: cx + w / 2 + 0.8, y: top }], fill: '#94A3B8', stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'rect', x: cx - h * 0.1, y: top - h * 0.26, w: h * 0.2, h: h * 0.1, rx: 0.8, fill: '#475569', stroke: INK, strokeWidth: 0.4 });
      return ops;
    }
    case 'aquarium': {
      const w = h * 1.3;
      const top = base - h;
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h, rx: 1, fill: GLASS, stroke: INK, strokeWidth: LINE });
      ops.push({ t: 'rect', x: cx - w / 2 + 0.4, y: top + h * 0.16, w: w - 0.8, h: h * 0.84 - 0.4, fill: WATER });
      ops.push({ t: 'rect', x: cx - w / 2 + 0.4, y: base - h * 0.14, w: w - 0.8, h: h * 0.14 - 0.4, fill: '#FDE68A' });
      ops.push(...iconOps('🐠', cx - w * 0.12, top + h * 0.5, h * 0.36));
      ops.push(...iconOps('🌿', cx + w * 0.3, base - h * 0.3, h * 0.3));
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h, rx: 1, stroke: INK, strokeWidth: LINE });
      return ops;
    }
    case 'barrel': {
      const w = h * 0.78;
      const top = base - h;
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w, h, rx: w * 0.22, fill: '#D6A46A', stroke: INK, strokeWidth: LINE });
      for (const k of [-0.22, 0.22]) ops.push({ t: 'line', x1: cx + w * k, y1: top + 0.6, x2: cx + w * k, y2: base - 0.6, stroke: '#8B5A2B', strokeWidth: 0.35 });
      for (const k of [0.2, 0.8]) ops.push({ t: 'rect', x: cx - w / 2 + 0.2, y: top + h * k - 1, w: w - 0.4, h: 2, fill: '#64748B', stroke: INK, strokeWidth: 0.3 });
      return ops;
    }
    case 'glass': {
      const w = h * 0.72;
      const top = base - h;
      ops.push({ t: 'polygon', points: [{ x: cx - w / 2, y: top }, { x: cx + w / 2, y: top }, { x: cx + w * 0.36, y: base }, { x: cx - w * 0.36, y: base }], fill: GLASS, stroke: INK, strokeWidth: 0.4 });
      ops.push({ t: 'polygon', points: [{ x: cx - w * 0.46, y: top + h * 0.22 }, { x: cx + w * 0.46, y: top + h * 0.22 }, { x: cx + w * 0.36, y: base - 0.2 }, { x: cx - w * 0.36, y: base - 0.2 }], fill: WATER });
      ops.push({ t: 'polygon', points: [{ x: cx - w / 2, y: top }, { x: cx + w / 2, y: top }, { x: cx + w * 0.36, y: base }, { x: cx - w * 0.36, y: base }], stroke: INK, strokeWidth: 0.4 });
      return ops;
    }
    case 'mug': {
      const w = h * 0.7;
      const top = base - h;
      ops.push({ t: 'rect', x: cx + w * 0.3, y: top + h * 0.2, w: w * 0.42, h: h * 0.5, rx: w * 0.18, stroke: INK, strokeWidth: 0.8 });
      ops.push({ t: 'rect', x: cx - w / 2, y: top, w: w * 0.86, h, rx: 1, fill: '#FDE68A', stroke: INK, strokeWidth: 0.4 });
      ops.push({ t: 'line', x1: cx - w / 2 + 0.8, y1: top + h * 0.28, x2: cx - w / 2 + w * 0.86 - 0.8, y2: top + h * 0.28, stroke: '#F97316', strokeWidth: 0.5 });
      return ops;
    }
  }
}

/** A vessel's picture: its icon or its drawing, about `size` mm, centred on (cx, cy). */
export function vesselOps(v: Vessel, cx: number, cy: number, size: number): DrawOp[] {
  if (v.icon) return iconOps(v.icon, cx, cy, size);
  const h = v.drawn === 'aquarium' || v.drawn === 'pot' ? size * 0.72 : size;
  return drawnOps(v.drawn!, cx, cy + h / 2, h);
}

// ───────────────────────── the tasks on the page ─────────────────────────

const HEAD = 4.4;
const HEAD_H = 8;
const BODY = 4.2;
const BOX_H = 10;

function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  ops.push({ t: 'text', x, y: y + 4.4, text, size: fitSize(text, HEAD, w), fill: INK, weight: 'bold' });
}
function box(ops: DrawOp[], x: number, y: number, w: number, h = BOX_H): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
}
/** A word to circle: a light pill with the word in it. */
function pill(ops: DrawOp[], text: string, x: number, cy: number, w: number): void {
  ops.push({ t: 'rect', x, y: cy - 4.5, w, h: 9, rx: 4.5, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.4 });
  ops.push({ t: 'text', x: x + w / 2, y: cy + 1.4, text, size: fitSize(text, 4, w - 3), fill: INK, weight: 'bold', align: 'center' });
}
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);

interface Laid { height: number; draw: (ops: DrawOp[], x: number, y: number) => void }

function layTask(task: LitruTask, w: number): Laid {
  switch (task.t) {
    case 'sort': {
      // the one-litre bottle at the left, the things in two columns beside it
      const refW = 38;
      const rowH = 34;
      const rows = Math.ceil(task.items.length / 2);
      const colW = (w - refW - 4) / 2;
      return {
        height: HEAD_H + rows * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          ops.push({ t: 'rect', x, y: top + 1, w: refW, h: rows * rowH - 2, rx: 3, fill: '#EFF6FF', stroke: '#93C5FD', strokeWidth: 0.5 });
          ops.push(...drawnOps('bottle', x + refW / 2, top + rows * rowH - 18, 52));
          ops.push({ t: 'text', x: x + refW / 2, y: top + rows * rowH - 8, text: 'sticla de 1 litru', size: fitSize('sticla de 1 litru', 3.8, refW - 3), fill: INK, weight: 'bold', align: 'center' });
          task.items.forEach((it, i) => {
            const cx0 = x + refW + 4 + (i % 2) * colW;
            const ry = top + Math.floor(i / 2) * rowH;
            ops.push({ t: 'rect', x: cx0 + 1, y: ry + 1, w: colW - 2, h: rowH - 2, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
            ops.push({ t: 'text', x: cx0 + 3.5, y: ry + 6.5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
            ops.push(...vesselOps(it.vessel, cx0 + 17, ry + rowH / 2, 19));
            const tx = cx0 + 31;
            const room = colW - 33;
            ops.push({ t: 'text', x: tx, y: ry + 11.5, text: cap(it.vessel.name), size: fitSize(cap(it.vessel.name), BODY, room), fill: INK, weight: 'bold' });
            const pw = (room - 3) / 2;
            pill(ops, 'mai puțin', tx, ry + 21, pw);
            pill(ops, 'mai mult', tx + pw + 3, ry + 21, pw);
          });
        },
      };
    }
    case 'pairs': {
      const rowH = 44;
      const rows = Math.ceil(task.pairs.length / 2);
      const colW = w / 2;
      return {
        height: HEAD_H + rows * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.pairs.forEach((p, i) => {
            const px = x + (i % 2) * colW;
            const py = top + Math.floor(i / 2) * rowH;
            ops.push({ t: 'rect', x: px + 1, y: py + 1, w: colW - 2, h: rowH - 2, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
            ops.push({ t: 'text', x: px + 3.5, y: py + 6.5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
            const ask = p.ask === 'more' ? 'mai multă apă' : 'mai puțină apă';
            ops.push({ t: 'text', x: px + colW / 2, y: py + 7, text: ask, size: 4, fill: INK, weight: 'bold', align: 'center' });
            [p.left, p.right].forEach((v, k) => {
              const cx = px + colW * (k ? 0.72 : 0.28);
              ops.push(...vesselOps(v, cx, py + 23, 20));
              ops.push({ t: 'text', x: cx, y: py + rowH - 4.5, text: v.name, size: fitSize(v.name, 3.8, colW * 0.44), fill: INK, align: 'center' });
            });
          });
        },
      };
    }
    case 'fill': {
      const rowH = 27;
      const vesselW = 40;
      const pitch = 10;
      return {
        height: HEAD_H + task.rows.length * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          const unitW = textRoom(task.unit.many, BODY);
          task.rows.forEach((row, i) => {
            const ry = top + i * rowH;
            ops.push({ t: 'rect', x, y: ry + 1, w, h: rowH - 2, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
            ops.push({ t: 'text', x: x + 2.5, y: ry + 6.5, text: letterOf(i), size: 3.5, fill: MUTED, weight: 'bold' });
            // the vessel grows with what it holds
            const h = 10 + row.count * 0.8;
            const v = row.vessel;
            if (v.icon) ops.push(...iconOps(v.icon, x + vesselW / 2 + 2, ry + 11, Math.min(17, h)));
            else ops.push(...drawnOps(v.drawn!, x + vesselW / 2 + 2, ry + 20, h));
            ops.push({ t: 'text', x: x + vesselW / 2 + 2, y: ry + rowH - 2.6, text: v.name, size: fitSize(v.name, 3.4, vesselW - 4), fill: INK, align: 'center' });
            // the glasses (mugs) it fills, in a row
            const gx = x + vesselW + 6;
            for (let k = 0; k < row.count; k++) ops.push(...drawnOps(task.unit.drawn, gx + k * pitch + 4, ry + rowH / 2 + 5, task.unit.drawn === 'mug' ? 9.5 : 10.5));
            const bx = x + w - 4 - unitW - 2 - 13;
            box(ops, bx, ry + rowH / 2 - BOX_H / 2, 13);
            ops.push({ t: 'text', x: bx + 15, y: ry + rowH / 2 + 1.5, text: task.unit.many, size: BODY, fill: INK, weight: 'bold' });
          });
        },
      };
    }
    case 'ask': {
      const pitch = 13;
      const lines = 3;
      return {
        height: HEAD_H + lines * pitch,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          const row = (k: number, before: string, after: string, bw: number) => {
            const cy = top + k * pitch + pitch / 2;
            ops.push({ t: 'text', x, y: cy + 1.4, text: letterOf(k), size: 3.5, fill: MUTED, weight: 'bold' });
            ops.push({ t: 'text', x: x + 7, y: cy + 1.5, text: before, size: BODY + 0.2, fill: INK, weight: 'bold' });
            const bx = x + 7 + textW(before, BODY + 0.2) + 2.5;
            box(ops, bx, cy - BOX_H / 2, bw);
            ops.push({ t: 'text', x: bx + bw + 2.5, y: cy + 1.5, text: after, size: BODY + 0.2, fill: INK, weight: 'bold' });
          };
          row(0, 'Cel mai mult încape în vasul', '.', 11);
          row(1, 'Cel mai puțin încape în vasul', '.', 11);
          const [a, b] = task.diff;
          row(2, `Vasul ${letterOf(a)} umple cu`, `${task.unit.many} mai mult decât vasul ${letterOf(b)}.`, 13);
        },
      };
    }
    case 'litre': {
      const pitch = 14;
      return {
        height: HEAD_H + task.bottles.length * pitch,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.bottles.forEach((n, k) => {
            const cy = top + k * pitch + pitch / 2;
            ops.push({ t: 'text', x, y: cy + 1.4, text: letterOf(k), size: 3.5, fill: MUTED, weight: 'bold' });
            for (let b = 0; b < n; b++) ops.push(...drawnOps('bottle', x + 11 + b * 7, cy + 6, 13));
            const text = `${n === 2 ? 'Două' : 'Trei'} sticle de 1 litru umplu`;
            const tx = x + 11 + 3 * 7 + 3;
            ops.push({ t: 'text', x: tx, y: cy + 1.5, text, size: BODY + 0.2, fill: INK, weight: 'bold' });
            const bx = tx + textW(text, BODY + 0.2) + 2.5;
            box(ops, bx, cy - BOX_H / 2, 13);
            ops.push({ t: 'text', x: bx + 15.5, y: cy + 1.5, text: `${task.unit.many}.`, size: BODY + 0.2, fill: INK, weight: 'bold' });
          });
        },
      };
    }
  }
}

const GAP = 5;

/** The tasks laid out from `top` to BOTTOM, the spare room spread between them. */
export function litruLayout(sheet: LitruSheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const laid = sheet.tasks.map((t) => layTask(t, w));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, BOTTOM - top - used);
  const gap = GAP + Math.min(14, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

/** The top of the tasks under the header. */
export const LITRU_TOP = M + 39 + 2;

function litruPage(config: WorksheetConfig, sheet: LitruSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = litruLayout(sheet, LITRU_TOP);
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildLitruPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isLitruItem(item)) return null;
  return litruPage(config, litruSheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

/** The answers of one task, each a short text. */
export function litruTaskAnswers(task: LitruTask): string[] {
  switch (task.t) {
    case 'sort':
      return task.items.map((it, i) => `${letterOf(i)} ${it.vessel.name}: mai ${it.more ? 'mult' : 'puțin'}`);
    case 'pairs':
      return task.pairs.map((p, i) => {
        const big = p.left.tier > p.right.tier ? p.left : p.right;
        const small = big === p.left ? p.right : p.left;
        return `${letterOf(i)} ${p.ask === 'more' ? big.name : small.name}`;
      });
    case 'fill':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.vessel.name}: ${r.count} ${r.count === 1 ? task.unit.one : task.unit.many}`);
    case 'ask': {
      const [a, b] = task.diff;
      return [
        `a) vasul ${letterOf(task.most)} (${task.rows[task.most].vessel.name})`,
        `b) vasul ${letterOf(task.least)} (${task.rows[task.least].vessel.name})`,
        `c) cu ${task.rows[a].count - task.rows[b].count} ${task.unit.many} (${task.rows[a].count} − ${task.rows[b].count})`,
      ];
    }
    case 'litre':
      return task.bottles.map((n, k) => `${letterOf(k)} ${n} sticle: ${n * task.perLitre} ${task.unit.many} (${Array(n).fill(task.perLitre).join(' + ')})`);
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function litruKeySection(item: string): KeySection | null {
  if (!isLitruItem(item)) return null;
  const sheet = litruSheet(item);
  const entries = sheet.tasks.flatMap((t, i) => litruTaskAnswers(t).map((a) => `${i + 1}. ${a}`));
  return { title: litruLabel(item), entries, perLine: 2 };
}
