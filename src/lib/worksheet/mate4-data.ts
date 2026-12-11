import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { M4_LEVELS, m4Parts, type M4Kind, type M4Level } from './mate4-sets';

/**
 * The numbers of the fourth lot of mathematics sheets (mate4-sets.ts lists the items, mate4-pages.ts draws them): every sheet
 * is made from its item and its variant by a seeded generator, so the page, its answers and the tests always agree. The
 * exercises are our own: kinds of exercise a clasa I workbook uses (the sum and the difference in words, „scrie numerele
 * care…”, the number line, ordering, chains of operations, pyramids, the „+n” machine, the column), never its texts or its
 * numbers. Every number stays in the range of its set and no result is negative.
 */

export const MINUS = '−';
export type Op = '+' | '−';

/** A line with boxes: „{}” is a box; `answers` in the order of the boxes. */
export interface Eq { text: string; answers: number[] }
/** A sentence in words; the child writes the operation „a op b = r” under it. */
export interface Sentence { text: string; a: number; op: Op; b: number; r: number }
/** „Scrie numerele care…”: the condition and every number that fits it, in the order to write them. */
export interface WriteItem { text: string; answers: number[] }
/** A number line of `count` ticks from `start`, `step` apart; `shown[i]` false: a box under the tick. */
export interface MissingLine { start: number; step: number; count: number; shown: boolean[] }
/** A number line lo…hi (a tick every `tick`, a number every `label`), with a jump from `start` by `jump`, in hops of `hop`. */
export interface JumpLine { lo: number; hi: number; tick: number; label: number; start: number; jump: number; hop: number }
/** A number line with letters over some ticks: the child writes the number of each letter. */
export interface PointsLine { lo: number; hi: number; tick: number; label: number; points: { letter: string; value: number }[] }
/** Numbers to put in order, crescător (asc) or descrescător (desc). */
export interface OrderItem { nums: number[]; dir: 'asc' | 'desc' }
/** A start number and steps (+3, −5…); `values` the numbers after each step. */
export interface ChainItem { start: number; steps: number[]; values: number[] }
/** A pyramid: rows[0] the bottom; each brick above is the sum of the two under it; `shown` the bricks printed. */
export interface Pyramid { rows: number[][]; shown: boolean[][] }
/** A machine: the rule (+n or −n), the numbers that go in and come out; `hide[i]` the box of column i (null: both printed). */
export interface Machine { rule: number; ins: number[]; outs: number[]; hide: ('in' | 'out' | null)[]; hideRule: boolean }
/** An operation written in columns; `hide` the digits of a and b that are boxes (clasa a II-a: „cifra lipsă”). */
export interface ColumnOp { a: number; op: Op; b: number; r: number; hide?: { row: 'a' | 'b'; place: 'z' | 'u' }[] }

export type M4Task =
  | { t: 'eq'; heading: string; items: Eq[]; cols: number; example?: boolean }
  | { t: 'sent'; heading: string; items: Sentence[]; example?: boolean }
  | { t: 'write'; heading: string; items: WriteItem[]; example?: boolean }
  | { t: 'missing'; heading: string; lines: MissingLine[] }
  | { t: 'jumps'; heading: string; lines: JumpLine[]; example?: boolean }
  | { t: 'points'; heading: string; line: PointsLine }
  | { t: 'order'; heading: string; items: OrderItem[]; example?: boolean }
  | { t: 'chain'; heading: string; items: ChainItem[]; example?: boolean }
  | { t: 'pyr'; heading: string; items: Pyramid[]; example?: boolean }
  | { t: 'machine'; heading: string; items: Machine[] }
  | { t: 'column'; heading: string; items: ColumnOp[]; example?: boolean };

export interface M4Sheet { item: string; level: M4Level; title: string; instruction: string; help?: string; note: string; tasks: M4Task[] }

// ───────────────────────── the names of the sets ─────────────────────────

/** The title of each set in the catalogue and on the answers page (the class is added). */
export const M4_TITLES: Record<M4Kind, string[]> = {
  o31: ['Adunări 0–31 fără trecere peste ordin', 'Scăderi 0–31 fără trecere peste ordin', 'Adunări 0–31 cu trecere peste ordin', 'Scăderi 0–31 cu trecere peste ordin', 'Adunări și scăderi 0–31'],
  enunt: ['Enunțuri matematice: suma și diferența până la 20', 'Enunțuri matematice: suma și diferența până la 100'],
  scrie: ['Scrie numerele care… (până la 20)', 'Scrie numerele care… (până la 31)', 'Scrie numerele care… (până la 100)'],
  axa: ['Axa numerelor până la 20', 'Axa numerelor până la 100'],
  ord: ['Ordonează numerele până la 20', 'Ordonează numerele până la 31', 'Ordonează numerele până la 100'],
  lant: ['Lanțul operațiilor până la 20', 'Lanțul operațiilor până la 100'],
  pir: ['Piramida numerelor până la 20', 'Piramida numerelor până la 100'],
  masina: ['Mașina de adunat și de scăzut până la 20', 'Mașina de adunat și de scăzut până la 100'],
  colv: ['Adunări și scăderi în coloană, fără trecere peste ordin', 'Adunări și scăderi în coloană, cu trecere peste ordin', 'Adunări și scăderi în coloană până la 100'],
};

/** The button of a set in the picker (after the class). */
export const M4_SHORT: Record<M4Kind, string[]> = {
  o31: ['adunări fără trecere', 'scăderi fără trecere', 'adunări cu trecere', 'scăderi cu trecere', 'amestecate'],
  enunt: ['până la 20', 'până la 100'],
  scrie: ['până la 20', 'până la 31', 'până la 100'],
  axa: ['până la 20', 'până la 100'],
  ord: ['până la 20', 'până la 31', 'până la 100'],
  lant: ['până la 20', 'până la 100'],
  pir: ['până la 20', 'până la 100'],
  masina: ['până la 20', 'până la 100'],
  colv: ['fără trecere', 'cu trecere', 'cu cifra lipsă'],
};

export const M4_LEVEL_LONG: Record<M4Level, string> = { I: 'clasa I', II: 'clasa a II-a' };

export function m4Name(item: string): string {
  const [kind, n] = m4Parts(item)!;
  return `${M4_TITLES[kind][n - 1]} (${M4_LEVEL_LONG[(M4_LEVELS[kind] as M4Level[])[n - 1]]})`;
}

// ───────────────────────── seeded helpers ─────────────────────────

type Rand = () => number;
const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const range = (lo: number, hi: number, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
/** `k` items made by `make`, none twice (by its key). */
function unique<T>(r: Rand, k: number, make: (r: Rand) => T | null, key: (t: T) => string = (t) => JSON.stringify(t)): T[] {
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
const val = (a: number, op: Op, b: number) => (op === '+' ? a + b : a - b);
export const carries = (a: number, b: number) => (a % 10) + (b % 10) >= 10;
export const borrows = (a: number, b: number) => a % 10 < b % 10;

// ───────────────────────── 0–31 with two-digit numbers ─────────────────────────

type Pair = [number, number];
/** Two numbers of two digits, the sum at most 31, the units not passing ten: 12 + 15, 20 + 11. */
const ADD31_NO: Pair[] = range(10, 21).flatMap((a) => range(10, 21).filter((b) => a + b <= 31 && !carries(a, b)).map((b): Pair => [a, b]));
/** Two numbers of two digits within 31, the units of the first at least those of the second: 28 − 15, 31 − 21. */
const SUB31_NO: Pair[] = range(11, 31).flatMap((a) => range(10, a - 1).filter((b) => !borrows(a, b)).map((b): Pair => [a, b]));
/** Crossing the ten: two numbers of two digits (16 + 15 = 31), or two digits and one (18 + 7). */
const ADD31_WITH2: Pair[] = range(11, 19).flatMap((a) => range(11, 19).filter((b) => a + b <= 31 && carries(a, b)).map((b): Pair => [a, b]));
const ADD31_WITH1: Pair[] = range(11, 29).flatMap((a) => range(2, 9).filter((b) => a + b <= 31 && carries(a, b)).map((b): Pair => [a, b]));
/** Borrowing: 31 − 17, 24 − 18; or 23 − 7. */
const SUB31_WITH2: Pair[] = range(20, 31).flatMap((a) => range(11, 19).filter((b) => b < a && borrows(a, b)).map((b): Pair => [a, b]));
const SUB31_WITH1: Pair[] = range(11, 31).flatMap((a) => range(2, 9).filter((b) => borrows(a, b)).map((b): Pair => [a, b]));

type Kind31 = 'addNo' | 'subNo' | 'addWith' | 'subWith';
function pair31(r: Rand, kind: Kind31): { a: number; op: Op; b: number } {
  switch (kind) {
    case 'addNo': {
      const [a, b] = pick(r, ADD31_NO);
      return { a, op: '+', b };
    }
    case 'subNo': {
      const [a, b] = pick(r, SUB31_NO);
      return { a, op: MINUS, b };
    }
    case 'addWith': {
      // one in three with two numbers of two digits (their sum is 30 or 31), the others with a number of one digit
      const [a, b] = r() < 0.34 ? pick(r, ADD31_WITH2) : pick(r, ADD31_WITH1);
      return r() < 0.2 && b < 10 ? { a: b, op: '+', b: a } : { a, op: '+', b };
    }
    default: {
      const [a, b] = r() < 0.67 ? pick(r, SUB31_WITH2) : pick(r, SUB31_WITH1);
      return { a, op: MINUS, b };
    }
  }
}

function o31Sheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const kinds: Kind31[][] = [['addNo'], ['subNo'], ['addWith'], ['subWith'], ['addNo', 'subNo', 'addWith', 'subWith']];
  const ks = kinds[n - 1];
  const ops = unique(r, 12, (rr) => pair31(rr, ks.length === 1 ? ks[0] : ks[Math.floor(rr() * ks.length)]), (o) => `${o.a}${o.op}${o.b}`);
  // the mixed set: three of each kind, in a shuffled order
  const mixed = n === 5 ? shuffle(ks.flatMap((k) => unique(r, 3, (rr) => pair31(rr, k), (o) => `${o.a}${o.op}${o.b}`)), r) : ops;
  const items: Eq[] = mixed.map((o) => ({ text: `${o.a} ${o.op} ${o.b} = {}`, answers: [val(o.a, o.op, o.b)] }));
  const used = new Set(mixed.map((o) => `${o.a}${o.op}${o.b}`));
  const missing = unique(r, 6, (rr) => {
    const o = pair31(rr, ks.length === 1 ? ks[0] : ks[Math.floor(rr() * ks.length)]);
    if (used.has(`${o.a}${o.op}${o.b}`)) return null;
    const res = val(o.a, o.op, o.b);
    return rr() < 0.5 ? { text: `${o.a} ${o.op} {} = ${res}`, answers: [o.b] } : { text: `{} ${o.op} ${o.b} = ${res}`, answers: [o.a] };
  }, (e) => e.text);
  const with_ = n === 3 || n === 4;
  const add = n === 1 || n === 3;
  const word = n === 5 ? 'Adunări și scăderi' : add ? 'Adunări' : 'Scăderi';
  return {
    title: M4_TITLES.o31[n - 1],
    instruction: `${word} până la 31${n === 5 ? ', fără și cu trecere peste ordin' : ''}. Calculează.`,
    help: with_
      ? (add ? 'Unitățile trec de 10: 18 + 7 = 18 + 2 + 5 = 25. Poți descompune numărul al doilea.' : 'Unitățile nu ajung: 23 − 7 = 23 − 3 − 4 = 16. Poți descompune numărul al doilea.')
      : n === 5 ? 'Uită-te bine la semn și la unități înainte să calculezi.' : add ? 'Adună unitățile cu unitățile și zecile cu zecile.' : 'Scade unitățile din unități și zecile din zeci.',
    note: 'Pentru adult: numerele rămân până la 31; copilul poate folosi bețișoare legate câte 10 sau axa numerelor.',
    tasks: [
      { t: 'eq', heading: 'Calculează.', items, cols: 2, example: true },
      { t: 'eq', heading: 'Scrie numărul care lipsește.', items: missing, cols: 2 },
    ],
  };
}

// ───────────────────────── Enunțuri matematice ─────────────────────────

type Tmpl = { op: Op; text: (a: number, b: number) => string };
/** The sentences: for „+” the result is a + b, for „−” it is a − b (a ≥ b). */
const SENT_TEMPLATES: Tmpl[] = [
  { op: '+', text: (a, b) => `Află suma numerelor ${a} și ${b}.` },
  { op: '+', text: (a, b) => `Adună ${a} cu ${b}.` },
  { op: '+', text: (a, b) => `Află numărul cu ${b} mai mare decât ${a}.` },
  { op: '+', text: (a, b) => `Mărește numărul ${a} cu ${b}.` },
  { op: '+', text: (a, b) => `Un termen este ${a}, iar celălalt termen este ${b}. Află suma.` },
  { op: '+', text: (a, b) => `Care este totalul, dacă la ${a} adăugăm ${b}?` },
  { op: MINUS, text: (a, b) => `Află diferența numerelor ${a} și ${b}.` },
  { op: MINUS, text: (a, b) => `Scade ${b} din ${a}.` },
  { op: MINUS, text: (a, b) => `Cu cât este mai mare ${a} decât ${b}?` },
  { op: MINUS, text: (a, b) => `Cu cât este mai mic ${b} decât ${a}?` },
  { op: MINUS, text: (a, b) => `Află numărul cu ${b} mai mic decât ${a}.` },
  { op: MINUS, text: (a, b) => `Micșorează numărul ${a} cu ${b}.` },
  { op: MINUS, text: (a, b) => `Suma a două numere este ${a}. Un termen este ${b}. Află celălalt termen.` },
];

function sentNumbers(r: Rand, op: Op, max: number): [number, number] {
  if (max <= 20) {
    if (op === '+') {
      const s = int(r, 6, 20);
      const a = int(r, 2, s - 2);
      return [a, s - a];
    }
    const a = int(r, 7, 20);
    return [a, int(r, 2, a - 2)];
  }
  if (op === '+') {
    const s = int(r, 25, 99);
    const b = r() < 0.35 ? int(r, 2, 9) : int(r, 10, s - 10);
    return [s - b, b];
  }
  const a = int(r, 25, 99);
  const b = r() < 0.35 ? int(r, 2, 9) : int(r, 10, a - 5);
  return [a, b];
}

function enuntSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const max = n === 1 ? 20 : 100;
  const adds = shuffle(SENT_TEMPLATES.filter((t) => t.op === '+'), r).slice(0, 4);
  const subs = shuffle(SENT_TEMPLATES.filter((t) => t.op === MINUS), r).slice(0, 4);
  const seen = new Set<string>();
  const items = shuffle([...adds, ...subs], r).map((t): Sentence => {
    for (;;) {
      const [a, b] = sentNumbers(r, t.op, max);
      const k = `${a}${t.op}${b}`;
      if (seen.has(k) || a === b) continue;
      seen.add(k);
      return { text: t.text(a, b), a, op: t.op, b, r: val(a, t.op, b) };
    }
  });
  return {
    title: M4_TITLES.enunt[n - 1],
    instruction: 'Citește fiecare enunț. Scrie operația în căsuțe și calculează.',
    help: 'Suma, „cu … mai mare”, „mărește”: adunare. Diferența, „cu cât”, „micșorează”, „scade”: scădere.',
    note: `Pentru adult: citiți împreună enunțurile; copilul scrie singur primul număr, semnul, al doilea număr și rezultatul (numere până la ${max}).`,
    tasks: [{ t: 'sent', heading: 'Scrie operația și rezultatul.', items, example: true }],
  };
}

// ───────────────────────── Scrie numerele care… ─────────────────────────

type Maker = (r: Rand) => WriteItem | null;
const asc = (lo: number, hi: number, f: (x: number) => boolean = () => true) => range(lo, hi).filter(f);

/** The conditions of a range, the first one („de la… la…”) the example. */
function writeMakers(max: number): Maker[] {
  const fromTo: Maker = (r) => {
    const len = int(r, 5, 7);
    const a = max <= 31 ? int(r, 0, max - len + 1) : int(r, 12, 99 - len);
    return { text: `Scrie numerele de la ${a} la ${a + len - 1}.`, answers: asc(a, a + len - 1) };
  };
  const between: Maker = (r) => {
    const len = int(r, 4, 6);
    const a = max <= 31 ? int(r, 0, max - len - 1) : int(r, 20, 98 - len);
    return { text: `Scrie numerele cuprinse între ${a} și ${a + len + 1}.`, answers: asc(a + 1, a + len) };
  };
  const evenFrom: Maker = (r) => {
    const a = 2 * int(r, 0, Math.floor((max <= 31 ? max - 10 : 88) / 2));
    const b = a + 2 * int(r, 3, 5);
    return b > max ? null : { text: `Scrie numerele pare de la ${a} la ${b}.`, answers: asc(a, b, (x) => x % 2 === 0) };
  };
  const oddBetween: Maker = (r) => {
    const a = int(r, max <= 31 ? 0 : 30, (max <= 31 ? max : 99) - 9);
    const b = a + int(r, 8, 11);
    return b > max ? null : { text: `Scrie numerele impare cuprinse între ${a} și ${b}.`, answers: asc(a + 1, b - 1, (x) => x % 2 === 1) };
  };
  const greaterLess: Maker = (r) => {
    const a = int(r, max <= 31 ? 2 : 40, (max <= 31 ? max : 99) - 6);
    const b = a + int(r, 4, 6);
    return b > max ? null : { text: `Scrie numerele mai mari decât ${a} și mai mici decât ${b}.`, answers: asc(a + 1, b - 1) };
  };
  const down: Maker = (r) => {
    const len = int(r, 5, 6);
    const b = max <= 31 ? int(r, len, max) : int(r, 30, 99);
    return { text: `Scrie numerele de la ${b} la ${b - len + 1}, în ordine descrescătoare.`, answers: asc(b - len + 1, b).reverse() };
  };
  if (max === 20) {
    return [
      fromTo, between, evenFrom, oddBetween, greaterLess, down,
      (r) => { const a = int(r, 2, 5); return { text: `Scrie numerele de o cifră mai mari decât ${a}.`, answers: asc(a + 1, 9) }; },
      (r) => { const a = int(r, 14, 17); return { text: `Scrie numerele de două cifre mai mici decât ${a}.`, answers: asc(10, a - 1) }; },
      (r) => { const a = int(r, 13, 15); return { text: `Scrie numerele mai mari decât ${a}, până la 20.`, answers: asc(a + 1, 20) }; },
    ];
  }
  if (max === 31) {
    return [
      fromTo, between, evenFrom, oddBetween, greaterLess, down,
      () => ({ text: 'Scrie numerele care au cifra zecilor 2.', answers: asc(20, 29) }),
      (r) => { const u = int(r, 1, 9); return { text: `Scrie numerele mai mici decât 31 care au cifra unităților ${u}.`, answers: asc(0, 30, (x) => x % 10 === u) }; },
      (r) => { const a = int(r, 19, 27); return { text: `Scrie numerele pare de două cifre mai mici decât ${a}.`, answers: asc(10, a - 1, (x) => x % 2 === 0) }; },
      (r) => { const a = int(r, 20, 23); return { text: `Scrie numerele impare mai mari decât ${a}, până la 31.`, answers: asc(a + 1, 31, (x) => x % 2 === 1) }; },
    ];
  }
  return [
    fromTo, between, evenFrom, oddBetween, greaterLess, down,
    (r) => { const t = int(r, 1, 9); const k = int(r, 3, 7); return { text: `Scrie numerele care au cifra zecilor ${t} și cifra unităților mai mică decât ${k}.`, answers: asc(t * 10, t * 10 + k - 1) }; },
    (r) => { const u = int(r, 1, 9); return { text: `Scrie numerele de două cifre care au cifra unităților ${u}.`, answers: asc(10, 99, (x) => x % 10 === u) }; },
    () => ({ text: 'Scrie numerele de două cifre care au cifrele egale.', answers: asc(10, 99, (x) => x % 11 === 0) }),
    (r) => { const a = 5 * int(r, 1, 6); const b = a + 10 * int(r, 4, 6) - 5 * (a % 10 === 0 ? 0 : 1); return b > 99 ? null : { text: `Scrie numerele cu cifra unităților 0 cuprinse între ${a} și ${b}.`, answers: asc(a + 1, b - 1, (x) => x % 10 === 0) }; },
    (r) => { const t = int(r, 2, 9); return { text: `Scrie numerele impare care au cifra zecilor ${t}.`, answers: asc(t * 10, t * 10 + 9, (x) => x % 2 === 1) }; },
    (r) => { const s = int(r, 4, 8); return { text: `Scrie numerele de două cifre care au suma cifrelor ${s}.`, answers: asc(10, 99, (x) => Math.floor(x / 10) + (x % 10) === s) }; },
  ];
}

function scrieSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const max = [20, 31, 100][n - 1];
  const makers = writeMakers(max);
  // the example is always „de la… la…”; then six other conditions, each of another kind
  const order = [0, ...shuffle(makers.map((_, i) => i).slice(1), r)];
  const items: WriteItem[] = [];
  const seen = new Set<string>();
  for (const i of order) {
    if (items.length >= 7) break;
    for (let tries = 0; tries < 50; tries++) {
      const it = makers[i](r);
      if (!it || it.answers.length < 2 || it.answers.length > 10 || seen.has(it.text)) continue;
      seen.add(it.text);
      items.push(it);
      break;
    }
  }
  return {
    title: M4_TITLES.scrie[n - 1],
    instruction: 'Citește și scrie în căsuțe numerele potrivite.',
    help: '„Cuprinse între 4 și 9” înseamnă fără 4 și fără 9. Numerele pare se termină cu 0, 2, 4, 6 sau 8.',
    note: `Pentru adult: câte o căsuță pentru fiecare număr; dacă rămân căsuțe goale, copilul caută numărul uitat (numere până la ${max}).`,
    tasks: [{ t: 'write', heading: 'Scrie numerele care se potrivesc.', items, example: true }],
  };
}

// ───────────────────────── Axa numerelor ─────────────────────────

/** Which ticks are boxes: 4 or 5 of 11, never the first two (so the step can be read), never two pairs side by side. */
function hiddenTicks(r: Rand, count: number, k: number): boolean[] {
  for (;;) {
    const hide = shuffle(range(2, count - 1), r).slice(0, k);
    const shown = range(0, count - 1).map((i) => !hide.includes(i));
    let run = 0;
    let ok = true;
    for (const s of shown) {
      run = s ? 0 : run + 1;
      if (run > 2) ok = false;
    }
    if (ok) return shown;
  }
}

function jumpLine(r: Rand, lo: number, hi: number, tick: number, label: number, hop: number, maxHops: number, sign: 1 | -1): JumpLine {
  for (;;) {
    const hops = int(r, 2, maxHops);
    const start = lo + tick * int(r, 0, (hi - lo) / tick);
    const end = start + sign * hops * hop;
    if (start % hop === 0 || hop === 1) if (end >= lo && end <= hi && start !== lo) return { lo, hi, tick, label, start, jump: sign * hops * hop, hop };
  }
}

/** Four numbers of `pool` at least `gap` apart (the letters over them do not touch), in increasing order. */
function spread(r: Rand, pool: number[], gap: number): number[] {
  for (;;) {
    const v = shuffle(pool, r).slice(0, 4).sort((a, b) => a - b);
    if (v.every((x, i) => !i || x - v[i - 1] >= gap)) return v;
  }
}

function axaSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  if (n === 1) {
    const s1 = int(r, 0, 10);
    const lines: MissingLine[] = [
      { start: s1, step: 1, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
      { start: 0, step: 2, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
    ];
    const signs = shuffle([1, -1] as const, r);
    const jumps = [jumpLine(r, 0, 20, 1, 1, 1, 7, signs[0]), jumpLine(r, 0, 20, 1, 1, 1, 7, signs[1])];
    const values = spread(r, range(1, 19).filter((x) => x % 5 !== 0), 2);
    return {
      title: M4_TITLES.axa[0],
      instruction: 'Axa numerelor: numerele în ordine, de la stânga la dreapta.',
      help: 'O săritură spre dreapta înseamnă adunare, una spre stânga înseamnă scădere. Numără săriturile.',
      note: 'Pentru adult: copilul poate pune degetul pe axă și sări din liniuță în liniuță.',
      tasks: [
        { t: 'missing', heading: 'Completează numerele care lipsesc pe axă.', lines },
        { t: 'jumps', heading: 'Privește săriturile și scrie operația.', lines: jumps, example: true },
        { t: 'points', heading: 'Ce număr arată fiecare literă?', line: { lo: 0, hi: 20, tick: 1, label: 5, points: shuffle(values, r).map((value, i) => ({ letter: 'ABCD'[i], value })) } },
      ],
    };
  }
  const s2 = int(r, 12, 88);
  const lines: MissingLine[] = [
    { start: 0, step: 10, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
    { start: s2, step: 1, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
  ];
  const signs = shuffle([1, -1] as const, r);
  const lo2 = 10 * int(r, 1, 7);
  const jumps = [jumpLine(r, 0, 100, 10, 10, 10, 5, signs[0]), jumpLine(r, lo2, lo2 + 20, 1, 1, 1, 7, signs[1])];
  const values = spread(r, range(5, 95, 5).filter((x) => x % 10 !== 0 || r() < 0.3), 10);
  return {
    title: M4_TITLES.axa[1],
    instruction: 'Axa numerelor până la 100: din 10 în 10 și din 1 în 1.',
    help: 'Fii atent din cât în cât cresc numerele pe fiecare axă. Spre dreapta adunăm, spre stânga scădem.',
    note: 'Pentru adult: pe axa din 10 în 10, fiecare săritură înseamnă o zece; liniuța din mijloc arată 5.',
    tasks: [
      { t: 'missing', heading: 'Completează numerele care lipsesc pe axă.', lines },
      { t: 'jumps', heading: 'Privește săriturile și scrie operația.', lines: jumps, example: true },
      { t: 'points', heading: 'Ce număr arată fiecare literă?', line: { lo: 0, hi: 100, tick: 5, label: 10, points: shuffle(values, r).map((value, i) => ({ letter: 'ABCD'[i], value })) } },
    ],
  };
}

// ───────────────────────── Ordonează numerele ─────────────────────────

function orderNums(r: Rand, max: number, k: number): number[] {
  for (;;) {
    let nums: number[];
    if (max === 100) {
      // two numbers with the same tens, and often two with their digits swapped (47 and 74)
      const t = int(r, 1, 9);
      const [u1, u2] = shuffle(range(0, 9), r);
      nums = [t * 10 + u1, t * 10 + u2];
      if (r() < 0.6) {
        const x = int(r, 1, 9) * 10 + int(r, 1, 9);
        const y = (x % 10) * 10 + Math.floor(x / 10);
        if (x !== y) nums.push(x, y);
      }
      while (nums.length < k) nums.push(int(r, 3, 99));
    } else {
      const lo = max === 31 ? 3 : 0;
      nums = shuffle(range(lo, max), r).slice(0, k);
      // up to 31: at least two numbers above 20
      if (max === 31 && nums.filter((x) => x > 20).length < 2) continue;
      if (max === 20 && nums.filter((x) => x >= 10).length < 2) continue;
    }
    nums = nums.slice(0, k);
    if (new Set(nums).size !== k) continue;
    const s = shuffle(nums, r);
    // not already in order
    const sorted = [...s].sort((a, b) => a - b);
    if (s.join() === sorted.join() || s.join() === [...sorted].reverse().join()) continue;
    return s;
  }
}

function ordSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const max = [20, 31, 100][n - 1];
  const k = max === 100 ? 6 : 5;
  const mk = (dir: 'asc' | 'desc'): OrderItem[] => [0, 1, 2].map(() => ({ nums: orderNums(r, max, k), dir }));
  return {
    title: M4_TITLES.ord[n - 1],
    instruction: 'Scrie numerele în ordine, în căsuțe.',
    help: 'Crescător: de la cel mai mic la cel mai mare (<). Descrescător: de la cel mai mare la cel mai mic (>).',
    note: max === 100 ? 'Pentru adult: întâi comparăm zecile; dacă zecile sunt egale, comparăm unitățile (47 < 74, 63 < 68).' : 'Pentru adult: copilul poate tăia ușor fiecare număr pe care l-a scris, ca să nu-l uite sau să-l scrie de două ori.',
    tasks: [
      { t: 'order', heading: 'Ordonează crescător.', items: mk('asc'), example: true },
      { t: 'order', heading: 'Ordonează descrescător.', items: mk('desc') },
    ],
  };
}

// ───────────────────────── Lanțul operațiilor ─────────────────────────

function chainOf(r: Rand, max: number, steps: number): ChainItem | null {
  const start = max <= 20 ? int(r, 2, 15) : int(r, 10, 80);
  const out: number[] = [];
  const st: number[] = [];
  let cur = start;
  for (let i = 0; i < steps; i++) {
    let s = 0;
    for (let t = 0; t < 40; t++) {
      const size = max <= 20 ? int(r, 2, 9) : pick(r, [int(r, 2, 9), int(r, 2, 9), 10, 20, int(r, 11, 25), int(r, 11, 30)]);
      const sign = (i % 2 === 0) === (r() < 0.75) ? 1 : -1;
      const next = cur + sign * size;
      if (next >= 0 && next <= max && (!st.length || sign * size !== -st[st.length - 1])) {
        s = sign * size;
        break;
      }
    }
    if (!s) return null;
    st.push(s);
    cur += s;
    out.push(cur);
  }
  // both signs in a chain
  if (!st.some((s) => s > 0) || !st.some((s) => s < 0)) return null;
  return { start, steps: st, values: out };
}

function lantSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const max = n === 1 ? 20 : 100;
  const items = unique(r, 6, (rr) => chainOf(rr, max, 5), (c) => `${c.start}:${c.steps.join()}`);
  return {
    title: M4_TITLES.lant[n - 1],
    instruction: 'Pornește de la numărul din cerc. Fă pe rând fiecare operație și scrie rezultatul în căsuță.',
    help: 'Rezultatul dintr-o căsuță este numărul de la care pornești la operația următoare.',
    note: `Pentru adult: dacă un rezultat este greșit, toate cele de după vor fi greșite; verificați căsuță cu căsuță (numere până la ${max}).`,
    tasks: [{ t: 'chain', heading: 'Calculează pe drum.', items, example: true }],
  };
}

// ───────────────────────── Piramide de adunare ─────────────────────────

/** The rows of a pyramid on a bottom row. */
function pyramidRows(bottom: number[]): number[][] {
  const rows = [bottom];
  while (rows[rows.length - 1].length > 1) {
    const last = rows[rows.length - 1];
    rows.push(last.slice(1).map((v, i) => last[i] + v));
  }
  return rows;
}

/** Whether the shown bricks give every other one, brick by brick (two of the three of a little triangle give the third). */
export function pyramidSolvable(rows: number[][], shown: boolean[][]): boolean {
  const known = shown.map((row) => [...row]);
  for (let changed = true; changed; ) {
    changed = false;
    for (let lv = 0; lv < rows.length - 1; lv++)
      for (let i = 0; i < rows[lv + 1].length; i++) {
        const trio = [known[lv][i], known[lv][i + 1], known[lv + 1][i]];
        if (trio.filter(Boolean).length === 2) {
          known[lv][i] = known[lv][i + 1] = known[lv + 1][i] = true;
          changed = true;
        }
      }
  }
  return known.every((row) => row.every(Boolean));
}

function pyramid(r: Rand, size: number, max: number, mode: 'bottom' | 'mixed'): Pyramid | null {
  const lo = max <= 20 ? 1 : size === 3 ? 5 : 2;
  const hi = max <= 20 ? (size === 3 ? 8 : 4) : size === 3 ? 35 : 20;
  const bottom = range(0, size - 1).map(() => int(r, lo, hi));
  const rows = pyramidRows(bottom);
  const top = rows[rows.length - 1][0];
  if (top > max || top < (max <= 20 ? 10 : 40)) return null;
  if (rows.some((row) => row.some((v) => v > max))) return null;
  if (mode === 'bottom') return { rows, shown: rows.map((row, lv) => row.map(() => lv === 0)) };
  // as many bricks shown as the pyramid has at its bottom, at least one of them above the bottom row, all found brick by brick
  for (let t = 0; t < 60; t++) {
    const cells = rows.flatMap((row, lv) => row.map((_, i) => [lv, i] as const));
    const pickd = shuffle(cells, r).slice(0, size);
    if (!pickd.some(([lv]) => lv > 0) || pickd.every(([lv]) => lv > 0)) continue;
    const shown = rows.map((row, lv) => row.map((_, i) => pickd.some(([a, b]) => a === lv && b === i)));
    if (pyramidSolvable(rows, shown)) return { rows, shown };
  }
  return null;
}

/** A pyramid of four rows (drawn until one fits). */
function pyramid4(r: Rand, max: number, mode: 'bottom' | 'mixed'): Pyramid {
  for (;;) {
    const p = pyramid(r, 4, max, mode);
    if (p) return p;
  }
}

function pirSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const key = (p: Pyramid) => JSON.stringify(p);
  if (n === 1) {
    return {
      title: M4_TITLES.pir[0],
      instruction: 'Fiecare cărămidă este suma celor două cărămizi de sub ea.',
      help: 'Când lipsește o cărămidă de jos, scade din cărămida de sus cărămida vecină.',
      note: 'Pentru adult: numerele rămân până la 20; la al doilea exercițiu copilul face și scăderi (sus 15, jos 7: 15 − 7 = 8).',
      tasks: [
        { t: 'pyr', heading: 'Adună și completează piramidele.', items: unique(r, 3, (rr) => pyramid(rr, 3, 20, 'bottom'), key), example: true },
        { t: 'pyr', heading: 'Completează piramidele. Adună sau scade.', items: unique(r, 3, (rr) => pyramid(rr, 3, 20, 'mixed'), key) },
        { t: 'pyr', heading: 'Completează piramidele mari.', items: [pyramid4(r, 20, 'bottom'), pyramid4(r, 20, 'mixed')] },
      ],
    };
  }
  return {
    title: M4_TITLES.pir[1],
    instruction: 'Fiecare cărămidă este suma celor două cărămizi de sub ea.',
    help: 'Când lipsește o cărămidă de jos, scade din cărămida de sus cărămida vecină.',
    note: 'Pentru adult: numerele rămân până la 100; la piramidele mari, copilul completează întâi rândul pe care îl poate calcula.',
    tasks: [
      { t: 'pyr', heading: 'Adună și completează piramidele.', items: unique(r, 3, (rr) => pyramid(rr, 3, 100, 'bottom'), key), example: true },
      { t: 'pyr', heading: 'Completează piramidele. Adună sau scade.', items: unique(r, 3, (rr) => pyramid(rr, 3, 100, 'mixed'), key) },
      { t: 'pyr', heading: 'Completează piramidele mari.', items: [pyramid4(r, 100, 'bottom'), pyramid4(r, 100, 'mixed')] },
    ],
  };
}

// ───────────────────────── Mașina de adunat și de scăzut ─────────────────────────

function machine(r: Rand, max: number, hideRule: boolean): Machine | null {
  const size = max <= 20 ? int(r, 2, 9) : pick(r, [int(r, 3, 9), 10, 20, int(r, 11, 30), int(r, 11, 30)]);
  const rule = r() < 0.5 ? size : -size;
  const lo = Math.max(0, -rule);
  const hi = Math.min(max, max - rule);
  if (hi - lo < 6) return null;
  const ins = shuffle(range(lo, hi), r).slice(0, 5);
  const outs = ins.map((x) => x + rule);
  // a known rule: the number out is the box, the number in in one or two columns (never the first);
  // the rule to find: the first two columns printed whole, the number out of the others the box
  if (hideRule) return { rule, ins, outs, hide: ins.map((_, i) => (i < 2 ? null : 'out')), hideRule };
  const cols = shuffle([1, 2, 3, 4], r).slice(0, int(r, 1, 2));
  return { rule, ins, outs, hide: ins.map((_, i) => (cols.includes(i) ? 'in' : 'out')), hideRule };
}

function masinaSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const max = n === 1 ? 20 : 100;
  const key = (m: Machine) => `${m.rule}`;
  const known = unique(r, 4, (rr) => machine(rr, max, false), key);
  const used = new Set(known.map(key));
  const [mystery] = unique(r, 1, (rr) => { const m = machine(rr, max, true); return m && !used.has(key(m)) ? m : null; }, key);
  return {
    title: M4_TITLES.masina[n - 1],
    instruction: 'Fiecare număr intră în mașină și iese schimbat după regula ei.',
    help: 'Pe rândul „Iese” calculezi după regulă. Unde lipsește numărul care intră, fă operația inversă.',
    note: `Pentru adult: regula „+ 4” adaugă 4 la fiecare număr; când știm ce iese, aflăm ce a intrat scăzând 4 (numere până la ${max}).`,
    tasks: [
      { t: 'machine', heading: 'Completează tabelele.', items: known },
      { t: 'machine', heading: 'Ce face mașina? Scrie regula ei.', items: [mystery] },
    ],
  };
}

// ───────────────────────── În coloană ─────────────────────────

function columnOp(r: Rand, op: Op, carry: boolean | null, oneDigit: boolean): ColumnOp | null {
  const c = carry === null ? r() < 0.5 : carry;
  if (op === '+') {
    const a = int(r, 10, 89);
    const b = oneDigit ? int(r, 2, 9) : int(r, 10, 89);
    if (a + b > 99 || carries(a, b) !== c) return null;
    return { a, op, b, r: a + b };
  }
  const a = int(r, 20, 99);
  const b = oneDigit ? int(r, 2, 9) : int(r, 10, a - 1);
  if (b >= a || borrows(a, b) !== c) return null;
  return { a, op, b, r: a - b };
}

function colvSheet(n: number, r: Rand): Omit<M4Sheet, 'item' | 'level'> {
  const key = (o: ColumnOp) => `${o.a}${o.op}${o.b}`;
  const carry = n === 1 ? false : n === 2 ? true : null;
  const ops = (count: number, op: Op, ones: number) => unique(r, count, (rr) => columnOp(rr, op, carry, false), key).concat(ones ? unique(r, ones, (rr) => columnOp(rr, op, carry, true), key) : []);
  // clasa I: 16 operations (with crossing, one of each with a number of one digit); clasa a II-a: 12 and four digits to find
  const adds = n === 2 ? ops(7, '+', 1) : ops(n === 1 ? 8 : 6, '+', 0);
  const subs = n === 2 ? ops(7, MINUS, 1) : ops(n === 1 ? 8 : 6, MINUS, 0);
  const items = [...adds, ...subs];
  const tasks: M4Task[] = [{ t: 'column', heading: 'Calculează în coloană: întâi unitățile, apoi zecile.', items, example: true }];
  if (n === 3) {
    const used = new Set(items.map(key));
    const miss = unique(r, 4, (rr) => {
      const o = columnOp(rr, rr() < 0.5 ? '+' : MINUS, null, false);
      if (!o || used.has(key(o))) return null;
      const hide: ColumnOp['hide'] = [{ row: rr() < 0.5 ? 'a' : 'b', place: rr() < 0.5 ? 'z' : 'u' }];
      return { ...o, hide };
    }, key);
    tasks.push({ t: 'column', heading: 'Scrie cifra care lipsește.', items: miss });
  }
  return {
    title: M4_TITLES.colv[n - 1],
    instruction: 'Unitățile sub unități, zecile sub zeci. Calculează pe pătrățele.',
    help: n === 1 ? 'Începe mereu cu unitățile, apoi treci la zeci.' : 'Când unitățile trec de 10, scrie 1 mic deasupra zecilor; când nu ajung, împrumută o zece.',
    note: n === 3 ? 'Pentru adult: la cifra lipsă, copilul încearcă cifra și verifică operația; o cifră se scrie într-o căsuță de două pătrățele.' : 'Pentru adult: o cifră se scrie într-un pătrat de două pe două pătrățele, ca în caietul de matematică.',
    tasks,
  };
}

// ───────────────────────── the sheet of an item ─────────────────────────

const SHEETS: Record<M4Kind, (n: number, r: Rand) => Omit<M4Sheet, 'item' | 'level'>> = {
  o31: o31Sheet, enunt: enuntSheet, scrie: scrieSheet, axa: axaSheet, ord: ordSheet, lant: lantSheet, pir: pirSheet, masina: masinaSheet, colv: colvSheet,
};

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function m4Sheet(item: string, variant = currentVariant()): M4Sheet {
  const [kind, n] = m4Parts(item)!;
  const r = rng(seedOf(vkey(`mate4:${item}`, variant)));
  return { item, level: (M4_LEVELS[kind] as M4Level[])[n - 1], ...SHEETS[kind](n, r) };
}

/** The value of an operation (the tests and the answers page). */
export const opValue = val;
