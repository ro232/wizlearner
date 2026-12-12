import { needsDe } from '@/components/worksheet/plural';
import type { M4Task } from './mate4-data';
import type { StiTask } from './stiinte-pages';
import { shuffle } from './page-kit';
import type { M5Level } from './mate5-sets';

/**
 * The numbers and texts of the fifth lot of MEM sheets (mate5-sets.ts lists the items, mate5-pages.ts draws them): the task
 * types, the seeded helpers and the arithmetic sheets (comparisons with a choice, the table of numbers, the family of
 * operations, the unknown, two-step problems, durations, lei și bani). The orientation and geometry sheets are in
 * mate5-geo.ts, the environment sheets in mate5-env.ts. Every sheet is made from its item and its variant by a seeded
 * generator, so the page, its answers and the tests always agree. The exercises are our own: kinds of exercise a clasa I
 * workbook uses, never its texts or its numbers. Every number stays in the range of its set and no result is negative.
 */

export const MINUS = '−';
export type Op = '+' | '−';

// ───────────────────────── the tasks ─────────────────────────

/** A line of text with boxes „{}” (a number, one or two digits) and lines „{_}” (a word); `answers` in their order. */
export interface FillItem { text: string; answers: string[] }
/** Numbers in pills under a text: the child circles or crosses out those of `answer` (indices). */
export interface PickItem { text: string; nums: number[]; answer: number[] }
/** Three numbers a + b = c, written in a triangle; four operations to write. */
export interface FamilyItem { a: number; b: number; c: number }
/** A letter for a number: „a + 7 = 15”; `x` is the letter's value. */
export interface UnknownItem { letter: string; a: number | null; op: Op; b: number | null; r: number; x: number }
/** Equations with pictures: each picture a number; `pics` the pictures and their names and values. */
export interface SymbolsItem { eqs: { left: (string | number)[]; r: number }[]; pics: { pic: string; name: string; value: number }[] }
/** A problem in words and its questions; each answer an operation. */
export interface ProblemItem { text: string; qs: { q: string; a: number; op: Op; b: number; r: number; unit: string }[] }
/** Money in bani: coins (1, 5, 10, 50) and notes (100 = 1 leu, 500, 1000, 5000, 10000, 20000 bani). */
export type Money = number[];
export type CoinsItem =
  | { mode: 'count'; money: Money; lei: boolean }
  | { mode: 'compare'; left: Money; right: Money }
  | { mode: 'pay'; money: Money; target: number; answer: number[] };
/** A row of the timetable: what, from, to (whole hours, 0–24). */
export interface SchedRow { what: string; from: number; to: number }

export type M5Own =
  | { t: 'fill'; heading: string; items: FillItem[]; cols?: number; example?: boolean; bank?: string[] }
  | { t: 'pick'; heading: string; items: PickItem[]; mark: 'taie' | 'încercuiește' }
  | { t: 'family'; heading: string; items: FamilyItem[]; example?: boolean }
  | { t: 'table2'; heading: string; op: Op; rows: number[]; cols: number[]; hidden: boolean[][] }
  | { t: 'magic'; heading: string; items: { cells: number[]; shown: boolean[]; sum: number }[] }
  | { t: 'unknown'; heading: string; items: UnknownItem[]; example?: boolean }
  | { t: 'symbols'; heading: string; item: SymbolsItem }
  | { t: 'problem'; heading: string; items: ProblemItem[] }
  | { t: 'coins'; heading: string; items: CoinsItem[] }
  | { t: 'sched'; heading: string; rows: SchedRow[]; example?: boolean }
  | { t: 'hundred'; heading: string; from: number; rows: number; hidden: boolean[] }
  | { t: 'cross'; heading: string; centres: number[] };

/** The geometry and orientation tasks (mate5-geo.ts makes them). */
export type M5Geo =
  | { t: 'gridDraw'; heading: string; items: GridDrawItem[]; mode: 'code' | 'drawing' }
  | { t: 'rowcont'; heading: string; motifs: Motif[] }
  | { t: 'letters'; heading: string; letters: string[] }
  | { t: 'segs'; heading: string; segs: Seg[] }
  | { t: 'venn'; heading: string; venn: Venn }
  | { t: 'arrows'; heading: string; dirs: ('L' | 'R')[]; ask: 'L' | 'R' }
  | { t: 'lineup'; heading: string; pics: { pic: string; name: string }[] }
  | { t: 'dotgrid'; heading: string; items: DotItem[] }
  | { t: 'sqgrid'; heading: string; asks: { text: string; example: string }[] }
  | { t: 'figs'; heading: string; figs: Fig[]; ask: 'name' | 'sides' }
  | { t: 'sun'; heading: string; sun: SunScene };

/** A move on the squares: a direction and a number of squares. */
export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Move { d: Dir; n: number }
export interface GridDrawItem { name: string; start: { x: number; y: number }; moves: Move[]; cols: number; rows: number }
/** A motif of the row: polylines in squares (x right, y down), `w` squares wide, repeated. */
export interface Motif { w: number; lines: { x: number; y: number }[][]; dots?: { x: number; y: number }[] }
/** A segment on the page of the lines task (in a box of 0…1 units), its kind. */
export interface Seg { x1: number; y1: number; x2: number; y2: number; kind: 'v' | 'h' | 'o' }
/** A circle and a square (and maybe a triangle) overlapping; numbers placed in their regions. */
export interface Venn { square: { x: number; y: number; s: number }; circle: { cx: number; cy: number; r: number }; nums: { v: number; x: number; y: number; inC: boolean; inS: boolean }[] }
export interface DotItem { cols: number; rows: number; points: { label: string; x: number; y: number }[]; join: string[]; shape: string }
export type FigKind = 'pătrat' | 'dreptunghi' | 'triunghi' | 'cerc';
export interface Fig { kind: FigKind; w: number; h: number; tri?: 'right' | 'iso' | 'scalene'; flip?: boolean }
export interface SunScene { sunLeft: boolean; marks: ('Soarele' | 'ziua' | 'noaptea')[] }

export type M5Task = { t: 'm4'; task: M4Task } | { t: 'sti'; task: StiTask } | M5Own | M5Geo;

export interface M5Sheet {
  item: string;
  level: M5Level;
  title: string;
  instruction: string;
  help?: string;
  note: string;
  tasks: M5Task[];
  /** An evaluation: the answers counted for the calificativ (the line „Total / Calificativ” at the foot). */
  total?: number;
}
export type M5Body = Omit<M5Sheet, 'item' | 'level' | 'title'>;

export const m4 = (task: M4Task): M5Task => ({ t: 'm4', task });
export const sti = (task: StiTask): M5Task => ({ t: 'sti', task });

// ───────────────────────── seeded helpers ─────────────────────────

export type Rand = () => number;
export const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export const range = (lo: number, hi: number, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
/** `k` items made by `make`, none twice (by its key). */
export function unique<T>(r: Rand, k: number, make: (r: Rand) => T | null, key: (t: T) => string = (t) => JSON.stringify(t)): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < k && tries < 20000; tries++) {
    const t = make(r);
    if (t === null || seen.has(key(t))) continue;
    seen.add(key(t));
    out.push(t);
  }
  return out;
}
export const val = (a: number, op: Op, b: number) => (op === '+' ? a + b : a - b);
/** „7 mere”, „20 de mere”. */
export const cnt = (n: number, noun: string) => `${n} ${needsDe(n) ? 'de ' : ''}${noun}`;

// ───────────────────────── Comparări cu alegere ─────────────────────────

const SIGNS = ['<', '>', '='];
const sign = (a: number, b: number) => (a < b ? '<' : a > b ? '>' : '=');

/** Two numbers to compare: close, the same digits swapped (up to 100), or equal. */
function cmpPair(r: Rand, max: number, kind: number): [number, number] {
  if (kind === 0) {
    const a = int(r, 0, max);
    return [a, a];
  }
  if (max > 20 && kind === 1) {
    const z = int(r, 1, 9);
    let u = int(r, 1, 9);
    if (u === z) u = u === 9 ? 1 : u + 1;
    return [z * 10 + u, u * 10 + z];
  }
  const a = int(r, max > 20 ? 10 : 0, max);
  const d = int(r, 1, max > 20 ? 9 : 4);
  const b = r() < 0.5 ? a + d : a - d;
  return b < 0 || b > max ? cmpPair(r, max, 2) : [a, b];
}

type Cond = { text: string; fits: (n: number) => boolean };
function cmpCond(r: Rand, max: number): Cond {
  const lo = max > 20 ? 20 : 4;
  const k = int(r, 0, max > 20 ? 4 : 2);
  const x = int(r, lo, max - 6);
  if (k === 0) return { text: `sunt mai mici decât ${x}`, fits: (n) => n < x };
  if (k === 1) return { text: `sunt mai mari decât ${x}`, fits: (n) => n > x };
  if (k === 2) {
    const y = x + int(r, 4, 6);
    return { text: `sunt cuprinse între ${x} și ${y}`, fits: (n) => n > x && n < y };
  }
  if (k === 3) {
    const z = int(r, 2, 8);
    return { text: `au cifra zecilor ${z}`, fits: (n) => Math.floor(n / 10) === z && n >= 10 };
  }
  const u = int(r, 1, 9);
  return { text: `au cifra unităților ${u}`, fits: (n) => n % 10 === u };
}

function pickItem(r: Rand, max: number): PickItem | null {
  const c = cmpCond(r, max);
  const pool = shuffle(range(max > 20 ? 10 : 0, max), r);
  const yes = pool.filter(c.fits);
  const no = pool.filter((n) => !c.fits(n));
  if (yes.length < 2 || no.length < 2) return null;
  const ny = int(r, 2, Math.min(3, yes.length));
  const nums = shuffle([...yes.slice(0, ny), ...no.slice(0, 6 - ny)], r);
  return { text: `Taie numerele care NU ${c.text}.`, nums, answer: nums.map((n, i) => (c.fits(n) ? -1 : i)).filter((i) => i >= 0) };
}

/** A number that fits beside a sign: the answer is every fitting number written as a range. */
function fitItem(r: Rand, max: number): FillItem {
  const x = int(r, max > 20 ? 25 : 4, max > 20 ? 90 : 17);
  const less = r() < 0.5;
  const left = r() < 0.5;
  // „{} < 14” or „14 > {}”: every number smaller than 14; „{} > 14” or „14 < {}”: bigger
  const text = left ? `{} ${less ? '<' : '>'} ${x}` : `${x} ${less ? '>' : '<'} {}`;
  const lo = less ? 0 : x + 1;
  const hi = less ? x - 1 : max;
  return { text, answers: [`un număr de la ${lo} la ${hi}`] };
}

/** „4{} > 47”: the digits that fit. */
function digitItem(r: Rand): FillItem | null {
  const z = int(r, 1, 9);
  const other = int(r, 10, 99);
  const less = r() < 0.5;
  const fits = range(0, 9).filter((u) => (less ? z * 10 + u < other : z * 10 + u > other));
  if (!fits.length || fits.length === 10) return null;
  return { text: `${z}{} ${less ? '<' : '>'} ${other}`, answers: [fits.length === 1 ? `${fits[0]}` : `${fits[0]}…${fits[fits.length - 1]} (oricare)`] };
}

function bigSmall(r: Rand): FillItem {
  const k = int(r, 0, 3);
  const d = int(r, 1, 9);
  if (k === 0) return { text: `Cel mai mare număr de două cifre cu cifra zecilor ${d}: {}`, answers: [`${d * 10 + 9}`] };
  if (k === 1) return { text: `Cel mai mic număr de două cifre cu cifra zecilor ${d}: {}`, answers: [`${d * 10}`] };
  if (k === 2) return { text: `Cel mai mic număr de două cifre cu cifra unităților ${d}: {}`, answers: [`${10 + d}`] };
  return { text: `Cel mai mare număr de două cifre cu cifra unităților ${d}: {}`, answers: [`${90 + d}`] };
}

export function cmpaSheet(n: number, r: Rand): M5Body {
  const max = n === 1 ? 20 : 100;
  const kinds = shuffle([0, 1, 2], r);
  const signRows = unique(r, 3, (rr) => cmpPair(rr, max, kinds.pop() ?? 2), (p) => p.join()).map(([a, b]) => ({ text: `${a}   …   ${b}`, options: SIGNS, answer: SIGNS.indexOf(sign(a, b)) }));
  // two true and two false rows: a false row shows a wrong sign
  const truths = shuffle([true, false, r() < 0.5], r);
  const used = new Set(signRows.map((x) => x.text.replace(/\s+…\s+/, ' ')));
  const pairs = unique(r, 3, (rr) => {
    const p = cmpPair(rr, max, rr() < 0.2 ? 0 : 2);
    return used.has(`${p[0]} ${p[1]}`) ? null : p;
  }, (p) => p.join());
  const tfRows = pairs.map(([a, b], i) => {
    const real = sign(a, b);
    const shown = truths[i] ? real : pick(r, SIGNS.filter((x) => x !== real));
    return { text: `${a} ${shown} ${b}`, options: ['A', 'F'], answer: truths[i] ? 0 : 1 };
  });
  const picks = unique(r, 2, (rr) => pickItem(rr, max), (p) => p.text);
  const tasks: M5Task[] = [
    sti({ t: 'rows', heading: 'Încercuiește semnul potrivit: <, > sau =.', rows: signRows }),
    sti({ t: 'rows', heading: 'Este adevărat? Încercuiește A (adevărat) sau F (fals).', rows: tfRows, truth: true }),
    { t: 'pick', heading: 'Citește și taie numerele care nu se potrivesc.', items: picks, mark: 'taie' },
  ];
  if (n === 1) tasks.push({ t: 'fill', heading: 'Scrie în căsuță un număr potrivit.', items: unique(r, 4, (rr) => fitItem(rr, max), (f) => f.text), cols: 2 });
  else tasks.push({ t: 'fill', heading: 'Scrie cifra care lipsește și numărul cerut.', items: [...unique(r, 2, (rr) => digitItem(rr), (f) => f.text), bigSmall(r)], cols: 1 });
  return {
    instruction: `Compară numerele până la ${max}: alege, taie, scrie.`,
    help: n === 1 ? 'Semnul „<” arată spre numărul mai mic: 7 < 12.' : 'Compară întâi zecile; dacă zecile sunt egale, compară unitățile.',
    note: n === 1 ? 'Pentru adult: la exercițiul 4 sunt mai multe răspunsuri bune; orice număr potrivit este corect.' : 'Pentru adult: la cifra lipsă pot fi mai multe cifre bune; copilul poate scrie una sau pe toate.',
    tasks,
  };
}

// ───────────────────────── Tabelul numerelor ─────────────────────────

/** `k` cells of a table of `count` hidden, never two side by side on a row more than twice, never the first cell. */
function hiddenCells(r: Rand, count: number, k: number): boolean[] {
  const idx = shuffle(range(1, count - 1), r).slice(0, k);
  return range(0, count - 1).map((i) => idx.includes(i));
}

export function sutaSheet(n: number, r: Rand): M5Body {
  if (n === 1) {
    const hidden = hiddenCells(r, 30, 10);
    const nbrs = unique(r, 4, (rr) => int(rr, 2, 29), String).map((v) => ({ text: `{} ${v} {}`, answers: [v - 1, v + 1] }));
    const d = int(r, 1, 9);
    const two = int(r, 0, 2);
    return {
      instruction: 'Numerele de la 1 la 30: completează tabelul, apoi rezolvă.',
      help: 'Pe fiecare rând numerele cresc cu 1; în jos, pe aceeași coloană, cresc cu 10.',
      note: 'Pentru adult: întrebați copilul ce observă pe fiecare coloană (aceeași cifră a unităților).',
      tasks: [
        { t: 'hundred', heading: 'Scrie numerele care lipsesc din tabel.', from: 1, rows: 3, hidden },
        m4({ t: 'eq', heading: 'Scrie vecinii fiecărui număr.', items: nbrs, cols: 2 }),
        m4({ t: 'write', heading: 'Scrie numerele din tabel.', items: [
          { text: `Numerele care au cifra unităților ${d}:`, answers: [d, 10 + d, 20 + d] },
          [
            { text: 'Numerele de pe al doilea rând care sunt pare:', answers: [12, 14, 16, 18, 20] },
            { text: 'Numerele de pe al treilea rând care sunt impare:', answers: [21, 23, 25, 27, 29] },
            { text: 'Numerele de pe primul rând care sunt pare:', answers: [2, 4, 6, 8, 10] },
          ][two],
        ] }),
      ],
    };
  }
  const hidden = hiddenCells(r, 100, 16);
  const centres = unique(r, 3, (rr) => {
    const v = int(rr, 12, 89);
    return v % 10 === 0 || v % 10 === 1 ? null : v;
  }, String);
  const near = unique(r, 4, (rr) => {
    const v = int(rr, 11, 99);
    return v % 10 === 0 || v % 10 === 5 ? null : v;
  }, String).map((v) => ({ text: `${v} este între ${Math.floor(v / 10) * 10} și ${Math.floor(v / 10) * 10 + 10}. Este mai aproape de {}.`, answers: [String(Math.round(v / 10) * 10)] }));
  return {
    instruction: 'Tabla sutei: completează tabelul și bucățile din el, apoi rezolvă.',
    help: 'La dreapta numărul crește cu 1, la stânga scade cu 1; dedesubt crește cu 10, deasupra scade cu 10.',
    note: 'Pentru adult: la ultimul exercițiu copilul poate privi tabelul sau axa numerelor: 47 este la 3 pași de 50 și la 7 pași de 40.',
    tasks: [
      { t: 'hundred', heading: 'Scrie numerele care lipsesc din tabla sutei.', from: 1, rows: 10, hidden },
      { t: 'cross', heading: 'Completează bucățile din tabla sutei.', centres },
      { t: 'fill', heading: 'Mai aproape de… Scrie zecea cea mai apropiată.', items: near, cols: 1 },
    ],
  };
}

// ───────────────────────── Familia de operații ─────────────────────────

function family(r: Rand, max: number): FamilyItem | null {
  const c = max <= 20 ? int(r, 8, 20) : int(r, 25, 99);
  const a = max <= 20 ? int(r, 2, c - 2) : int(r, 10, c - 10);
  const b = c - a;
  if (a === b) return null;
  return { a, b, c };
}

/** A table with two entries: the sums (or differences) of the row and column numbers, some cells to fill. */
function table2(r: Rand, op: Op, max: number): { rows: number[]; cols: number[]; hidden: boolean[][] } {
  for (;;) {
    const rows = op === '+' ? unique(r, 4, (rr) => int(rr, max <= 20 ? 2 : 10, max <= 20 ? 10 : 50), String) : unique(r, 4, (rr) => int(rr, max <= 20 ? 11 : 50, max), String);
    const cols = op === '+' ? unique(r, 4, (rr) => int(rr, max <= 20 ? 1 : 10, max <= 20 ? 9 : 40), String) : unique(r, 4, (rr) => int(rr, max <= 20 ? 1 : 10, max <= 20 ? 9 : 40), String);
    if (rows.some((a) => cols.some((b) => val(a, op, b) < 0 || val(a, op, b) > max))) continue;
    const order = shuffle(range(0, 15), r).slice(0, 11);
    return { rows: rows.sort((a, b) => a - b), cols: cols.sort((a, b) => a - b), hidden: range(0, 3).map((i) => range(0, 3).map((j) => order.includes(i * 4 + j))) };
  }
}

const LO_SHU = [2, 7, 6, 9, 5, 1, 4, 3, 8];
const MAGIC_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** The square of Lo Shu turned or mirrored, `k` added to each cell: four cells hidden, found one line at a time. */
function magic(r: Rand, add: number): { cells: number[]; shown: boolean[]; sum: number } {
  const turn = (g: number[]) => [g[6], g[3], g[0], g[7], g[4], g[1], g[8], g[5], g[2]];
  let g = LO_SHU;
  for (let i = int(r, 0, 3); i > 0; i--) g = turn(g);
  if (r() < 0.5) g = [g[2], g[1], g[0], g[5], g[4], g[3], g[8], g[7], g[6]];
  const cells = g.map((v) => v + add);
  for (;;) {
    const hide = shuffle(range(0, 8), r).slice(0, 4);
    const known = new Set(range(0, 8).filter((i) => !hide.includes(i)));
    // solvable: again and again a line with only one cell to find
    let moved = true;
    while (moved) {
      moved = false;
      for (const line of MAGIC_LINES) {
        const miss = line.filter((i) => !known.has(i));
        if (miss.length === 1) {
          known.add(miss[0]);
          moved = true;
        }
      }
    }
    if (known.size === 9) return { cells, shown: range(0, 8).map((i) => !hide.includes(i)), sum: 15 + 3 * add };
  }
}

export function famopSheet(n: number, r: Rand): M5Body {
  const max = n === 1 ? 20 : 100;
  const fams = unique(r, 3, (rr) => family(rr, max), (f) => `${Math.min(f.a, f.b)}-${f.c}`);
  const op: Op = n === 1 ? '+' : r() < 0.5 ? '+' : MINUS;
  const t = table2(r, op, max);
  return {
    instruction: 'Cu trei numere scrii două adunări și două scăderi.',
    help: 'Dacă 8 + 5 = 13, atunci 5 + 8 = 13, 13 − 5 = 8 și 13 − 8 = 5.',
    note: `Pentru adult: familia de operații arată legătura dintre adunare și scădere (proba). Numere până la ${max}.`,
    tasks: [
      { t: 'family', heading: 'Scrie familia de operații a fiecărui triunghi.', items: fams, example: true },
      { t: 'table2', heading: op === '+' ? 'Completează tabelul adunării: numărul din rând + numărul din coloană.' : 'Completează tabelul scăderii: numărul din rând − numărul din coloană.', op, ...t },
      { t: 'magic', heading: 'Pătratul magic: pe fiecare rând, coloană și diagonală suma este aceeași.', items: [magic(r, n === 1 ? int(r, 0, 1) : int(r, 10, 28))] },
    ],
  };
}

// ───────────────────────── Numărul necunoscut ─────────────────────────

const LETTERS = ['a', 'b', 'c', 'm', 'n', 'x', 'y'];

function unknown(r: Rand, max: number, letter: string, kind: number): UnknownItem {
  const lo = max <= 20 ? 2 : 10;
  const a = int(r, lo, max <= 20 ? 12 : 60);
  const b = int(r, lo, max - a);
  // a + b = s; the letter in one of four places
  const s = a + b;
  if (kind === 0) return { letter, a: null, op: '+', b, r: s, x: a };
  if (kind === 1) return { letter, a, op: '+', b: null, r: s, x: b };
  if (kind === 2) return { letter, a: null, op: MINUS, b, r: a, x: s };
  return { letter, a: s, op: MINUS, b: null, r: a, x: b };
}

const SYM_PICS: [string, string][] = [['🍎', 'mărul'], ['🍐', 'para'], ['🍋', 'lămâia'], ['🍓', 'căpșuna'], ['⭐', 'steaua'], ['🌷', 'laleaua'], ['🐟', 'peștele'], ['🍄', 'ciuperca']];

/** Three pictures, three equations found in order: P + P = 2p, P + Q, Q − R (or R + R…). */
function symbols(r: Rand, max: number): SymbolsItem {
  const [p, q, s] = shuffle(SYM_PICS, r).slice(0, 3);
  const big = max > 20;
  const vp = big ? int(r, 2, 3) * 10 + (r() < 0.5 ? 0 : 5) : int(r, 2, 6);
  const vq = big ? vp + int(r, 1, 3) * 5 : vp + int(r, 1, 5);
  let vs = vp;
  while (vs === vp) vs = big ? int(r, 1, vq / 5 - 1) * 5 : int(r, 1, vq - 1);
  return {
    eqs: [{ left: [p[0], '+', p[0]], r: vp * 2 }, { left: [p[0], '+', q[0]], r: vp + vq }, { left: [q[0], MINUS, s[0]], r: vq - vs }],
    pics: [{ pic: p[0], name: p[1], value: vp }, { pic: q[0], name: q[1], value: vq }, { pic: s[0], name: s[1], value: vs }],
  };
}

export function necunSheet(n: number, r: Rand): M5Body {
  const max = n === 1 ? 20 : 100;
  const letters = shuffle(LETTERS, r);
  // the four places of the letter each once, in a shuffled order
  const kinds = shuffle([0, 1, 2, 3], r);
  const items = kinds.map((k, i) => unknown(r, max, letters[i], k));
  return {
    instruction: 'Litera ține locul unui număr. Află numărul și fă verificarea.',
    help: 'Un termen al adunării îl afli prin scădere; descăzutul îl afli prin adunare.',
    note: `Pentru adult: copilul scrie operația inversă, rezultatul, apoi înlocuiește litera în exercițiu (verificarea). Numere până la ${max}.`,
    tasks: [
      { t: 'unknown', heading: 'Află numărul ascuns de literă.', items, example: true },
      { t: 'symbols', heading: 'Fiecare desen ascunde un număr. Află-l.', item: symbols(r, max) },
    ],
  };
}

// ───────────────────────── Probleme în doi pași ─────────────────────────

type ProbMaker = (r: Rand, max: number) => ProblemItem | null;

/** The problems: each answer of a) is used at b). Numbers kept in range, no result below 2. */
const PROBLEMS: ProbMaker[] = [
  (r, max) => {
    const a = int(r, 3, max / 2 - 2), d = int(r, 2, max <= 20 ? 5 : 20);
    const b = a + d;
    if (a + b > max) return null;
    return { text: `Într-un coș sunt ${cnt(a, 'mere roșii')}. Mere galbene sunt cu ${d} mai multe decât mere roșii.`, qs: [
      { q: 'Câte mere galbene sunt în coș?', a, op: '+', b: d, r: b, unit: 'mere galbene' },
      { q: 'Câte mere sunt în coș în total?', a, op: '+', b, r: a + b, unit: 'mere' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 12 : 40, max), b = int(r, 2, max <= 20 ? 5 : 20), c = int(r, 2, max <= 20 ? 5 : 20);
    if (b + c > a - 2) return null;
    return { text: `Bunica are ${cnt(a, 'ouă')}. Folosește ${cnt(b, 'ouă')} pentru o prăjitură și ${cnt(c, 'ouă')} pentru clătite.`, qs: [
      { q: 'Câte ouă a folosit bunica?', a: b, op: '+', b: c, r: b + c, unit: 'ouă' },
      { q: 'Câte ouă i-au rămas bunicii?', a, op: MINUS, b: b + c, r: a - b - c, unit: 'ouă' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 9 : 30, max - 3), b = int(r, 2, max <= 20 ? 6 : 20), c = int(r, 2, max <= 20 ? 6 : 25);
    if (a - b < 2 || a - b + c > max) return null;
    return { text: `Într-un autobuz sunt ${cnt(a, 'călători')}. La prima stație coboară ${cnt(b, 'călători')}, iar la a doua stație urcă ${cnt(c, 'călători')}.`, qs: [
      { q: 'Câți călători rămân după prima stație?', a, op: MINUS, b, r: a - b, unit: 'călători' },
      { q: 'Câți călători sunt în autobuz după a doua stație?', a: a - b, op: '+', b: c, r: a - b + c, unit: 'călători' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 7 : 25, max <= 20 ? 12 : 60), d = int(r, 2, max <= 20 ? 5 : 20);
    if (a - d < 2 || a + a - d > max) return null;
    return { text: `Pe primul raft sunt ${cnt(a, 'cărți')}. Pe al doilea raft sunt cu ${cnt(d, 'cărți')} mai puține.`, qs: [
      { q: 'Câte cărți sunt pe al doilea raft?', a, op: MINUS, b: d, r: a - d, unit: 'cărți' },
      { q: 'Câte cărți sunt pe ambele rafturi?', a, op: '+', b: a - d, r: a + a - d, unit: 'cărți' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 10 : 30, max), b = int(r, 2, max <= 20 ? 6 : 25), c = int(r, 1, max <= 20 ? 5 : 20);
    if (b + c > a - 1 || c < 2) return null;
    return { text: `Un elev are ${cnt(a, 'lei')}. Cumpără un caiet de ${cnt(b, 'lei')} și un creion de ${cnt(c, 'lei')}.`, qs: [
      { q: 'Câți lei a cheltuit elevul?', a: b, op: '+', b: c, r: b + c, unit: 'lei' },
      { q: 'Câți lei i-au rămas?', a, op: MINUS, b: b + c, r: a - b - c, unit: 'lei' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 4 : 20, max <= 20 ? 10 : 50), b = int(r, 2, max <= 20 ? 5 : 20), c = int(r, 2, max <= 20 ? 5 : 20);
    if (a + b + c > max) return null;
    return { text: `În parcul școlii sunt ${cnt(a, 'copaci')}. Primăvara s-au mai plantat ${cnt(b, 'copaci')}, iar toamna încă ${cnt(c, 'copaci')}.`, qs: [
      { q: 'Câți copaci erau în parc după primăvară?', a, op: '+', b, r: a + b, unit: 'copaci' },
      { q: 'Câți copaci sunt acum în parc?', a: a + b, op: '+', b: c, r: a + b + c, unit: 'copaci' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 4 : 15, max <= 20 ? 9 : 40), b = int(r, max <= 20 ? 3 : 15, max <= 20 ? 9 : 40), c = int(r, 2, max <= 20 ? 6 : 25);
    if (a + b > max || c > a + b - 2) return null;
    return { text: `O florăreasă are ${cnt(a, 'lalele')} și ${cnt(b, 'trandafiri')}. Ea vinde ${cnt(c, 'flori')}.`, qs: [
      { q: 'Câte flori avea florăreasa la început?', a, op: '+', b, r: a + b, unit: 'flori' },
      { q: 'Câte flori i-au rămas?', a: a + b, op: MINUS, b: c, r: a + b - c, unit: 'flori' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 3 : 10, max <= 20 ? 7 : 30), b = int(r, max <= 20 ? 4 : 15, max <= 20 ? 8 : 35), d = int(r, 1, max <= 20 ? 3 : 12);
    const g = b - d;
    if (g < 2 || a + b + g > max) return null;
    return { text: `La o fermă sunt ${cnt(a, 'găini')} și ${cnt(b, 'rațe')}. Gâștele sunt cu ${d} mai puține decât rațele.`, qs: [
      { q: 'Câte gâște sunt la fermă?', a: b, op: MINUS, b: d, r: g, unit: 'gâște' },
      { q: 'Câte găini și rațe sunt la fermă?', a, op: '+', b, r: a + b, unit: 'găini și rațe' },
      { q: 'Câte păsări sunt la fermă în total?', a: a + b, op: '+', b: g, r: a + b + g, unit: 'păsări' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 2 : 10, max <= 20 ? 6 : 25), d = int(r, 1, max <= 20 ? 4 : 15), c = int(r, 2, max <= 20 ? 6 : 25);
    const b = a + d;
    if (a + b + c > max) return null;
    return { text: `Un copil a citit luni ${cnt(a, 'pagini')}, marți cu ${cnt(d, d === 1 ? 'pagină' : 'pagini')} mai mult decât luni, iar miercuri ${cnt(c, 'pagini')}.`, qs: [
      { q: 'Câte pagini a citit marți?', a, op: '+', b: d, r: b, unit: 'pagini' },
      { q: 'Câte pagini a citit luni și marți?', a, op: '+', b, r: a + b, unit: 'pagini' },
      { q: 'Câte pagini a citit în cele trei zile?', a: a + b, op: '+', b: c, r: a + b + c, unit: 'pagini' },
    ] };
  },
  (r, max) => {
    const a = int(r, max <= 20 ? 12 : 40, max), b = int(r, 2, max <= 20 ? 7 : 30);
    const c = int(r, 2, max <= 20 ? 6 : 25);
    if (a - b < 2 || c > a - b - 1) return null;
    return { text: `Într-o cutie sunt ${cnt(a, 'bomboane')}. Copiii mănâncă ${cnt(b, 'bomboane')} dimineața și ${cnt(c, 'bomboane')} după-amiaza.`, qs: [
      { q: 'Câte bomboane au rămas după dimineață?', a, op: MINUS, b, r: a - b, unit: 'bomboane' },
      { q: 'Câte bomboane au rămas la sfârșitul zilei?', a: a - b, op: MINUS, b: c, r: a - b - c, unit: 'bomboane' },
    ] };
  },
];

export const PROBLEM_COUNT = PROBLEMS.length;

/** A problem of maker `k` within `max` (the tests check every maker). */
export function problemOf(r: Rand, k: number, max: number): ProblemItem {
  for (;;) {
    const p = PROBLEMS[k](r, max);
    if (p) return p;
  }
}

export function prob2Sheet(n: number, r: Rand): M5Body {
  const max = n === 1 ? 20 : 100;
  // two problems of two questions and one of three; never the same kind twice
  const twoQ = shuffle(range(0, PROBLEMS.length - 1).filter((k) => k !== 7 && k !== 8), r).slice(0, 2);
  const threeQ = pick(r, [7, 8]);
  const order = shuffle([...twoQ, threeQ], r);
  return {
    instruction: 'Citește fiecare problemă. Rezultatul de la a) te ajută la b). Scrie operația și rezultatul.',
    note: `Pentru adult: problemele se rezolvă prin două operații (numere până la ${max}); citiți-le împreună și cereți copilului să spună ce află la fiecare întrebare.`,
    tasks: [{ t: 'problem', heading: 'Rezolvă problemele.', items: order.map((k) => problemOf(r, k, max)) }],
  };
}

// ───────────────────────── Durate ─────────────────────────

export const DAYS = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'];
export const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const DAYS_IN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const UNITS: [string, string][] = [
  ['1 săptămână = {} zile', '7'], ['2 săptămâni = {} zile', '14'], ['3 săptămâni = {} de zile', '21'], ['1 zi = {} de ore', '24'],
  ['1 an = {} luni', '12'], ['14 zile = {} săptămâni', '2'], ['21 de zile = {} săptămâni', '3'], ['1 anotimp = {} luni', '3'],
  ['1 an = {} anotimpuri', '4'], ['7 zile = {} săptămână', '1'], ['6 luni = {} anotimpuri', '2'], ['2 zile = {} de ore', '48'],
];

function dayItem(r: Rand, k: number): FillItem {
  const d = int(r, 0, 6);
  const m = int(r, 1, k === 0 ? 6 : 3);
  if (k === 0) return { text: `Azi este ${DAYS[d]}. Peste ${m === 1 ? 'o zi' : `${m} zile`} va fi {_}.`, answers: [DAYS[(d + m) % 7]] };
  if (k === 1) return { text: `Azi este ${DAYS[d]}. Acum ${m === 1 ? 'o zi' : `${m} zile`} a fost {_}.`, answers: [DAYS[(d - m + 7) % 7]] };
  if (k === 2) {
    const mo = int(r, 0, 11);
    return { text: `Acum este luna ${MONTHS[mo]}. Peste ${m === 1 ? 'o lună' : `${m} luni`} va fi luna {_}.`, answers: [MONTHS[(mo + m) % 12]] };
  }
  return { text: `Ieri a fost ${DAYS[d]}. Mâine va fi {_}.`, answers: [DAYS[(d + 2) % 7]] };
}

function dateItem(r: Rand, toDigits: boolean): FillItem {
  const mo = int(r, 0, 11);
  const d = int(r, 1, DAYS_IN[mo]);
  const num = `${d}.${String(mo + 1).padStart(2, '0')}`;
  return toDigits ? { text: `Scrie cu cifre data ${d} ${MONTHS[mo]}: {_}`, answers: [num] } : { text: `Scrie cu litere data ${num}: {_}`, answers: [`${d} ${MONTHS[mo]}`] };
}

/** The activities of a day and the hours they can fall in (the first and the last hour): school in the morning, the rest by day. */
export const ACTIVITIES: [string, number, number][] = [
  ['La școală', 8, 13], ['Antrenament de înot', 14, 19], ['Plimbare în parc', 10, 19], ['La bunici', 9, 20], ['Atelier de pictură', 14, 18],
  ['Excursie la munte', 8, 18], ['Teme și citit', 14, 19], ['Joacă afară', 10, 19], ['La bibliotecă', 10, 18], ['Repetiție la cor', 14, 19],
];

function hourItem(r: Rand): FillItem {
  const h = int(r, 13, 21);
  const part = h <= 17 ? 'după-amiaza' : 'seara';
  return r() < 0.5 ? { text: `Ora ${h} se mai spune ora {} ${part}.`, answers: [String(h - 12)] } : { text: `Ora ${h - 12} ${part} este ora {}.`, answers: [String(h)] };
}

function laterItem(r: Rand, k: number): FillItem {
  if (k === 0) {
    const h = int(r, 7, 17), n = int(r, 2, 5);
    return { text: `Acum este ora ${h}. Peste ${n} ore va fi ora {}.`, answers: [String(h + n)] };
  }
  if (k === 1) {
    const h = int(r, 14, 19), n = int(r, 1, 3);
    return { text: `Filmul începe la ora ${h} și durează ${n === 1 ? 'o oră' : `${n} ore`}. Se termină la ora {}.`, answers: [String(h + n)] };
  }
  const h = int(r, 8, 12), n = int(r, 2, 6);
  return { text: `Am plecat de acasă la ora ${h} și m-am întors la ora ${h + n}. Am lipsit {} ore.`, answers: [String(n)] };
}

export function durataSheet(n: number, r: Rand): M5Body {
  if (n === 1) {
    return {
      instruction: 'Zile, săptămâni, luni și ani: completează.',
      help: 'O săptămână are 7 zile. Un an are 12 luni și 4 anotimpuri. O zi are 24 de ore.',
      note: 'Pentru adult: țineți la îndemână un calendar; data cu cifre se scrie ziua, punct, luna (15.10).',
      tasks: [
        { t: 'fill', heading: 'Completează.', items: shuffle(UNITS, r).slice(0, 6).map(([text, a]) => ({ text, answers: [a] })), cols: 2 },
        { t: 'fill', heading: 'Ce zi sau ce lună va fi? Scrie.', items: shuffle([0, 1, 2, 3], r).map((k) => dayItem(r, k)), cols: 1 },
        { t: 'fill', heading: 'Scrie data în celălalt fel.', items: shuffle([true, true, false, false], r).map((d) => dateItem(r, d)), cols: 1 },
      ],
    };
  }
  const rows = unique(r, 4, (rr) => {
    const [what, first, last] = pick(rr, ACTIVITIES);
    const len = int(rr, 1, Math.min(4, last - first));
    const from = int(rr, first, last - len);
    return { what, from, to: from + len };
  }, (s) => s.what);
  return {
    instruction: 'Orele zilei: cât durează, ce oră va fi.',
    help: 'După ora 12 numărăm mai departe: ora 1 după-amiaza este ora 13, ora 8 seara este ora 20.',
    note: 'Pentru adult: orele sunt fixe; durata este diferența dintre ora de sfârșit și ora de început.',
    tasks: [
      { t: 'sched', heading: 'Cât durează fiecare activitate? Scrie numărul de ore.', rows, example: true },
      { t: 'fill', heading: 'Orele după-amiezii și ale serii. Completează.', items: unique(r, 4, hourItem, (f) => f.text), cols: 2 },
      { t: 'fill', heading: 'Rezolvă.', items: shuffle([0, 1, 2], r).map((k) => laterItem(r, k)), cols: 1 },
    ],
  };
}

// ───────────────────────── Lei și bani ─────────────────────────

export const COINS = [50, 10, 5, 1];
/** „35 de bani”, „1 ban”; with lei: „2 lei și 30 de bani”. */
export function baniText(b: number): string {
  if (b === 1) return '1 ban';
  return cnt(b, 'bani');
}
export function leiBani(total: number): string {
  const l = Math.floor(total / 100), b = total % 100;
  const lt = l === 1 ? '1 leu' : cnt(l, 'lei');
  if (!b) return lt;
  return l ? `${lt} și ${baniText(b)}` : baniText(b);
}

/** An amount in coins, not always the fewest (two of 5 for a 10), largest first, at most `max` coins. */
function coinsOf(r: Rand, amount: number, max: number): Money | null {
  const out: number[] = [];
  let left = amount;
  for (const c of COINS) while (left >= c) { out.push(c); left -= c; }
  if (out.length > max) return null;
  // now and then a coin of 10 changed for two of 5 (when there is room), so the child really counts
  for (let t = 0; t < 3 && r() < 0.5; t++) {
    const i = out.indexOf(10);
    if (i < 0 || out.length + 1 > max) break;
    out.splice(i, 1, 5, 5);
  }
  return out.sort((a, b) => b - a);
}

/** Notes (in bani) and coins for an amount of lei și bani. */
function notesOf(r: Rand, lei: number, bani: number, notes: number[], maxPieces: number): Money | null {
  const out: number[] = [];
  let left = lei * 100;
  for (const n of notes) while (left >= n) { out.push(n); left -= n; }
  const coins = coinsOf(r, bani, maxPieces - out.length);
  if (!coins) return null;
  return [...out, ...coins];
}

/** What a child buys with less than 1 leu, at its price in bani. */
export const BANI_THINGS: [string, number[]][] = [
  ['o bomboană', [20, 25, 30, 40, 50]],
  ['o pungă de hârtie', [30, 40, 50]],
  ['un abțibild', [50, 60, 70, 75, 80, 90]],
  ['o bucată de cretă colorată', [40, 50, 60]],
];

export function banimSheet(n: number, r: Rand): M5Body {
  if (n === 1) {
    const counts = unique(r, 3, (rr) => coinsOf(rr, int(rr, 7, 99), 6), (m) => m.join());
    const compares = unique(r, 2, (rr) => {
      const a = int(rr, 8, 95);
      const b = rr() < 0.25 ? a : int(rr, 8, 95);
      const left = coinsOf(rr, a, 5), right = coinsOf(rr, b, 5);
      return left && right && left.join() !== right.join() ? ({ mode: 'compare', left, right } as const) : null;
    }, (c) => `${c.left.join()}|${c.right.join()}`);
    // an amount paid with at most five coins (27 = 10 + 10 + 5 + 1 + 1)
    let target = int(r, 16, 75);
    let pay = coinsOf(r, target, 5);
    while (!pay) {
      target = int(r, 16, 75);
      pay = coinsOf(r, target, 5);
    }
    const extra = shuffle(COINS, r).slice(0, 7 - pay.length);
    const money = shuffle([...pay, ...extra], r);
    const answer: number[] = [];
    const want = [...pay];
    money.forEach((c, i) => {
      const k = want.indexOf(c);
      if (k >= 0) {
        want.splice(k, 1);
        answer.push(i);
      }
    });
    const xch: [string, string][] = shuffle([
      ['1 leu = {} de bani', '100'], ['10 bani = {} monede de 5 bani', '2'], ['50 de bani = {} monede de 10 bani', '5'],
      ['1 leu = {} monede de 50 de bani', '2'], ['1 leu = {} monede de 10 bani', '10'], ['5 bani = {} monede de 1 ban', '5'],
      ['50 de bani + 50 de bani = {} leu', '1'], ['10 bani = {} monede de 1 ban', '10'],
    ] as [string, string][], r).slice(0, 4);
    return {
      instruction: 'Monedele de 1, 5, 10 și 50 de bani: numără, compară, plătește.',
      help: '1 leu = 100 de bani. Numără întâi monedele mari, apoi pe cele mici.',
      note: 'Pentru adult: monedele sunt desenate simplu, cu valoarea scrisă pe ele; arătați-i copilului și monede adevărate.',
      tasks: [
        { t: 'coins', heading: 'Câți bani sunt? Scrie suma.', items: counts.map((m) => ({ mode: 'count', money: m, lei: false })) },
        { t: 'coins', heading: 'Unde sunt mai mulți bani? Scrie <, > sau =.', items: compares },
        { t: 'coins', heading: `Colorează monedele cu care plătești exact ${baniText(target)}.`, items: [{ mode: 'pay', money, target, answer }] },
        { t: 'fill', heading: 'Schimbă banii. Completează.', items: xch.map(([text, a]) => ({ text, answers: [a] })), cols: 2 },
      ],
    };
  }
  const second = n === 3;
  const notes = second ? [20000, 10000, 5000, 1000, 500, 100] : [5000, 1000, 500, 100];
  const counts = unique(r, 3, (rr) => {
    const lei = second ? int(rr, 12, 380) : int(rr, 2, 68);
    const bani = pick(rr, [5, 10, 20, 25, 30, 40, 50, 55, 60, 70, 75, 80, 90]);
    return notesOf(rr, lei, bani, notes, 8);
  }, (m) => m.join());
  const ITEMS: [string, number, number][] = second
    ? [['o pereche de pantofi sport', 120, 190], ['o bicicletă pentru copii', 250, 480], ['un ghiozdan', 90, 160], ['un joc de construcții', 70, 150], ['o trotinetă', 140, 260], ['un set de acuarele', 25, 60]]
    : [['o carte de colorat', 6, 12], ['un set de creioane colorate', 8, 18], ['o minge', 15, 35], ['un caiet', 3, 7], ['o jucărie de pluș', 20, 45], ['un puzzle', 12, 30]];
  const change = unique(r, 2, (rr) => {
    const [what, lo, hi] = pick(rr, ITEMS);
    const price = int(rr, lo, hi);
    const pay = (second ? [200, 500] : [10, 20, 50, 100]).find((p) => p > price);
    if (!pay) return null;
    return { text: `Ai ${cnt(pay, 'lei')}. Cumperi ${what} care costă ${cnt(price, 'lei')}. Cât rest primești?`, a: pay, op: MINUS as Op, b: price, r: pay - price };
  }, (s) => s.text);
  const baniChange = unique(r, 1, (rr) => {
    // things a child really buys for less than a leu (a pencil, an eraser or a lollipop cost more than 1 leu)
    const [what, prices] = pick(rr, BANI_THINGS);
    const price = pick(rr, prices);
    return { text: `Ai 1 leu. Cumperi ${what} care costă ${baniText(price)}. Câți bani primești rest?`, a: 100, op: MINUS as Op, b: price, r: 100 - price };
  }, (s) => s.text);
  const xch: FillItem[] = second
    ? shuffle([
      { text: '2 lei și 50 de bani = {} de bani', answers: ['250'] }, { text: '3 lei = {} de bani', answers: ['300'] }, { text: '150 de bani = {} leu și {} de bani', answers: ['1', '50'] },
      { text: '4 lei și 20 de bani = {} de bani', answers: ['420'] }, { text: '400 de bani = {} lei', answers: ['4'] }, { text: '1 leu și 75 de bani = {} de bani', answers: ['175'] },
    ], r).slice(0, 4)
    : shuffle([
      { text: '1 leu = {} de bani', answers: ['100'] }, { text: '2 monede de 50 de bani = {} leu', answers: ['1'] }, { text: '10 monede de 10 bani = {} leu', answers: ['1'] },
      { text: '10 lei = {} bancnote de 5 lei', answers: ['2'] }, { text: '5 bancnote de 1 leu = {} lei', answers: ['5'] }, { text: '2 bancnote de 5 lei = {} lei', answers: ['10'] },
    ], r).slice(0, 4);
  return {
    instruction: second ? 'Lei și bani: numără, transformă, calculează restul.' : 'Lei și bani: numără, schimbă, calculează restul.',
    help: '1 leu = 100 de bani. Restul este ce primești înapoi: dai mai mult și scazi prețul.',
    note: 'Pentru adult: bancnotele și monedele sunt desenate simplu, cu valoarea scrisă pe ele, nu ca banii adevărați.',
    tasks: [
      { t: 'coins', heading: 'Câți bani sunt? Scrie câți lei și câți bani.', items: counts.map((m) => ({ mode: 'count', money: m, lei: true })) },
      m4({ t: 'sent', heading: 'Cât rest primești? Scrie operația și rezultatul.', items: [...change, ...baniChange] }),
      { t: 'fill', heading: second ? 'Transformă. Completează.' : 'Completează.', items: xch, cols: 2 },
    ],
  };
}
