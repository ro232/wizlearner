import type { DrawOp } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { hasIcon, iconOps } from '@/lib/hints/icons';
import { madeWith, BRAND_NAME } from '@/lib/brand';
import { isItemAllowed } from '@/lib/access';
import { textWidthMm } from '@/lib/book/text';
import { ACCENT, INK, MUTED, PAPER, starPoints } from './rows';
import { lei, moneyExercises, moneyPageOps } from './money';
import { counted, problemsInstruction, problemsPageOps, wordProblems, type WordProblem } from './problems';
import { answerKeyPages, type KeySection, type SheetPage } from './answer-key';
import { FREE_MATH_TABLE, groupsAnswer, groupsInstruction, groupsItems, groupsPageOps, groupsTitle, groupsWithProduct, isMulType, mathTableOf, mulExercises, mulTitle } from './multiply';
import { FREE_CLOCK_STEPS, clockStepOf, clockTimes, clockTitle, clocksOps, digital, handsWords, timeWords, type ClockStep } from './clock';
import { CALENDAR_TITLES, calendarAnswers, calendarOps, calmonthSheet, monthsSheet, weekSheet, type CalendarSheet } from './calendar-pages';
import { UNIT_NAMES, lengthAnswers, lengthOps, lengthSheet, lengthSheetII, massAnswers, massAnswersII, massItems, massOps, massOpsII, massSheetII, rulerAnswers, rulerSheet, rulerSheetOps, unitsAnswers, unitsOps, unitsSheet } from './measure';
import { fracAnswers, fracOps, fracSheet } from './fractions';
import { figuresAnswers, figuresOps, figuresSheet } from './figures';
import { GRID_MATH_TYPES, composeOf, dividerOp, freeAreaOps, instructionOps, secondHeadingOps, splitRoom, type ComposeSettings } from './compose';
import { FREE_TABLE_NUMBER, hiddenCount, hiddenRows, rowText, tableName, tablePages, tableRows, tablesInstruction, tablesOf, tablesPageOps, tablesTitle, type NumberTable, type TablesConfig } from './number-tables';

/**
 * Math sheets ("Matematică"), new every time on request: compare numbers, add, subtract,
 * add with pictures, missing number, number sequences, neighbours, money, word problems.
 *
 * Each chosen exercise type is one page; an optional last page has the answers for the
 * grown-up. The exercises are random but seeded (type + range + seed), so the preview and
 * the PDF match; „Alte exerciții” just changes the seed.
 *
 * Ranges follow the programme „Matematică și explorarea mediului”: 0–5 / 0–10 for preschool and
 * the start of clasa pregătitoare, 0–31 for clasa pregătitoare („Numerele naturale 0-31”), 0–20
 * and 0–100 for clasa I, 0–1000 for clasa a II-a („Numerele naturale 0-1000”). Additions and
 * subtractions from 0–20 up can be „fără” or „cu trecere peste ordin” („Adunarea și scăderea în
 * concentrul 0 – 31 / 0 – 100, fără și cu trecere peste ordin”), see MathCarry; clasa a II-a has
 * „Adunarea și scăderea în concentrul 0 – 1000, fără trecere peste ordin”, so 0–1000 starts
 * without. In 0–31 one term is always 1–5 (CP 1.4: „…prin adăugarea /extragerea a 1-5 elemente
 * dintr-o mulțime dată”).
 */

/** The sheets of numbers and operations with them (0–5 … 0–1000). */
export const NUMBER_MATH_TYPES = ['cmp', 'add', 'sub', 'mix', 'addpic', 'missing', 'seq', 'nbr', 'money', 'problems'] as const;
/**
 * The other topics of the programme: equal groups, multiplication and division (clasa a II-a), the
 * clock, the calendar, measuring, halves and quarters, shapes (multiply.ts, clock.ts,
 * calendar-pages.ts, measure.ts, fractions.ts, figures.ts), and the tables of 1–10 to learn and fill in
 * (number-tables.ts: „tables”, one or more pages). Only „groups” goes by the number range.
 */
export const TOPIC_MATH_TYPES = ['groups', 'mul', 'div', 'mulmiss', 'tables', 'clock', 'clockdraw', 'week', 'months', 'calmonth', 'length', 'mass', 'ruler', 'units', 'frac', 'figures'] as const;
/**
 * Additions and subtractions with three terms (5 + 3 − 2, 12 − 4 + 6, 30 + 25 + 17), CP to clasa a II-a. Kept out of
 * NUMBER_MATH_TYPES only so the sheets made of „every exercise with numbers” stay as they were; it is drawn, laid out
 * and answered as the other grids of numbers (threeTerms).
 */
export const THREE_TERM_TYPES = ['three'] as const;
export const MATH_TYPES = [...NUMBER_MATH_TYPES, ...THREE_TERM_TYPES, ...TOPIC_MATH_TYPES] as const;
export type MathType = (typeof MATH_TYPES)[number];
export type TopicMathType = (typeof TOPIC_MATH_TYPES)[number];
export const MATH_RANGES = [5, 10, 20, 31, 100, 1000, 10000, 1000000] as const;
export type MathRange = (typeof MATH_RANGES)[number];
/**
 * Clasa a III-a „Numerele naturale cuprinse între 0 - 10 000” and clasa a IV-a „… între 0 - 1 000 000” (programme
 * Matematică, OMEN 5003/2014): the two large ranges. Only the exercises with numbers go by them (cmp, add, sub, mix,
 * missing, seq, nbr); money, the picture problems and the equal groups stay at most 0–1000 (see typeRange).
 */
export const BIG_RANGES: readonly MathRange[] = [10000, 1000000];
export const isBigRange = (range: number) => range >= 10000;
/** The types that work in 0–10 000 and 0–1 000 000. */
const BIG_TYPES: readonly MathType[] = ['cmp', 'add', 'sub', 'mix', 'missing', 'seq', 'nbr'];
/** The range a type is drawn in: the large ranges only for the exercises with numbers, the others at most 0–1000. */
export function typeRange(type: MathType, range: MathRange): MathRange {
  return isBigRange(range) && !BIG_TYPES.includes(type) ? 1000 : range;
}

/**
 * A number as written from 10 000 up, in groups of three digits with a space (thin no-break space would not print
 * in every PDF font): „10 000”, „456 789”, „1 000 000”. Smaller numbers are written as they are („4387”).
 */
export function fmtNum(n: number): string {
  const t = String(n);
  if (Math.abs(n) < 10000) return t;
  return t.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** `short`: the name on the generator's button when the title is too long for it. */
export const MATH_LABELS: Record<MathType, { title: string; text: string; icon: string; short?: string }> = {
  cmp: { title: 'Compară numerele', text: '<, > sau =', icon: '⚖️' },
  add: { title: 'Adunări', text: '3 + 4 = ?', icon: '➕' },
  sub: { title: 'Scăderi', text: '7 − 2 = ?', icon: '➖' },
  mix: { title: 'Adunări și scăderi', text: 'amestecate', icon: '🔀' },
  addpic: { title: 'Adunări cu imagini', text: 'numără și adună', icon: '🍎' },
  missing: { title: 'Numărul lipsă', text: '4 + ? = 9', icon: '❓' },
  seq: { title: 'Completează șirul', text: '3, 4, ?, 6', icon: '🔢' },
  nbr: { title: 'Vecinii numărului', text: '? 7 ?', icon: '🏠' },
  money: { title: 'Bani', text: '1 leu, 5 lei, 10 lei', icon: '💵' },
  problems: { title: 'Probleme cu imagini', text: 'citește și rezolvă', icon: '🧺' },
  three: { title: 'Adunări și scăderi cu trei termeni', short: 'Cu trei termeni', text: '5 + 3 − 2 = ?', icon: '🧮' },
  groups: { title: 'Grupe egale', text: '4 + 4 + 4 = ?', icon: '🍓' },
  mul: { title: 'Înmulțiri', text: '3 · 4 = ?', icon: '✖️' },
  div: { title: 'Împărțiri', text: '12 : 3 = ?', icon: '➗' },
  mulmiss: { title: 'Numărul lipsă (·, :)', text: '3 · ? = 12', icon: '🔍' },
  tables: { title: 'Tabla adunării / înmulțirii', text: 'completă, goală, parțială', icon: '📋' },
  clock: { title: 'Cât este ceasul?', text: 'citește ora', icon: '🕒' },
  clockdraw: { title: 'Desenează acele', text: 'pe ceas', icon: '🕘' },
  week: { title: 'Zilele săptămânii', text: 'luni, marți…', icon: '📅' },
  months: { title: 'Lunile și anotimpurile', text: 'ianuarie… iarna', icon: '🍂' },
  calmonth: { title: 'Calendarul lunii', text: 'citește calendarul', icon: '🗓️' },
  length: { title: 'Lungimi (cuburi, agrafe)', text: 'măsoară și compară', icon: '🧱' },
  mass: { title: 'Mai greu, mai ușor', text: 'balanța', icon: '🍉' },
  ruler: { title: 'Măsoară cu rigla', text: 'centimetri', icon: '📏' },
  units: { title: 'Unități de măsură', text: 'm, cm, l, kg', icon: '🧪' },
  frac: { title: 'Jumătate și sfert', text: '½ și ¼', icon: '🍕' },
  figures: { title: 'Figuri geometrice', text: 'numără formele', icon: '🔺' },
};

/**
 * Sheets of the full plan only (clasa a II-a topics); on the free plan the other topics come in their
 * easy form: the table of 2, clocks with ore fixe and half hours (see buildMathPages).
 */
export const PAID_MATH_TYPES: readonly MathType[] = ['calmonth', 'units', 'frac'];
/** The topics drawn on pages of their own, not as a grid of exercises. */
const DRAWN_TYPES: readonly MathType[] = ['money', 'problems', 'groups', 'tables', 'clock', 'clockdraw', 'week', 'months', 'calmonth', 'length', 'mass', 'ruler', 'units', 'frac', 'figures'];
export const isDrawnType = (t: MathType) => DRAWN_TYPES.includes(t);

/**
 * „Fără / cu trecere peste ordin” for additions and subtractions, from 0–20 up. Unset, a sheet
 * stays as it always was: 0–20 and 0–31 mixed, 0–100 (and 0–1000) without carrying.
 *   without: the units never pass 10 (14 + 5, 27 − 4); in 0–1000 no column does (324 + 152)
 *   with:    every exercise carries or borrows, past the ten (8 + 5, 23 − 7); 6 + 4 and 20 − 3
 *            are in neither, they only come in „mixed”. In 0–1000: at least one column carries
 *            or borrows (275 + 148, 503 − 127)
 */
export const MATH_CARRY = ['without', 'with', 'mixed'] as const;
export type MathCarry = (typeof MATH_CARRY)[number];
/** The types the carry option changes (the operations with two terms). */
export const CARRY_TYPES: readonly MathType[] = ['add', 'sub', 'mix', 'missing'];
/** …and the three-term sheets: „fără” no step passes a ten, „cu” at least one does (threeTerms). */
export const carryApplies = (type: string): boolean => (CARRY_TYPES as readonly string[]).includes(type) || type === 'three';

/** Three terms: additions only (2 + 3 + 4), or additions and subtractions mixed (5 + 3 − 2, 9 − 4 − 3). Unset: mixed. */
export const MATH_THREE = ['mix', 'add'] as const;
export type MathThree = (typeof MATH_THREE)[number];
export const mathThreeOf = (config: Pick<WorksheetConfig, 'mathThree'>): MathThree => (config.mathThree === 'add' ? 'add' : 'mix');

/**
 * The three-term sheets the free plan prints whole beyond 0–10, one a class as the other lots have: clasa I up to 20
 * without carrying, clasa a II-a up to 100 with carrying (the ready-made sheets of presets.ts). Only the sheet alone,
 * never an evaluation or a page with other exercises.
 */
export const FREE_THREE_SHEETS: readonly { range: MathRange; carry: MathCarry }[] = [{ range: 20, carry: 'without' }, { range: 100, carry: 'with' }];
export function isFreeThreeSheet(config: Pick<WorksheetConfig, 'selectedItems' | 'mathRange' | 'mathCarry' | 'evaluation'>): boolean {
  if (config.evaluation || config.selectedItems.length !== 1 || config.selectedItems[0] !== 'three') return false;
  const range = mathRangeOf(config);
  const carry = mathCarryOf(config);
  return FREE_THREE_SHEETS.some((f) => f.range === range && f.carry === carry);
}
/** The range a sheet is drawn in on a tier: on the free plan at most 0–10, except the free three-term sheets. */
export function tierMathRange(config: WorksheetConfig, tier: Tier): MathRange {
  const range = mathRangeOf(config);
  return tier === 'free' && range > FREE_MATH_RANGE && !isFreeThreeSheet(config) ? FREE_MATH_RANGE : range;
}
/**
 * Whether the free plan prints this math sheet as it is (the catalogue's „gratuit”): a three-term sheet beyond 0–10 only
 * when it is one of FREE_THREE_SHEETS. The other sheets: as access.ts decides by their items.
 */
export function isThreeSheetFree(config: WorksheetConfig): boolean {
  if (config.category !== 'math' || !config.selectedItems.includes('three')) return true;
  return mathRangeOf(config) <= FREE_MATH_RANGE || isFreeThreeSheet(config);
}

export function hasCarryChoice(range: MathRange): boolean {
  return range >= 20;
}

/**
 * What a range does when no carry is chosen: 0–100 and 0–1000 without, the others mixed. 0–10 000 and 0–1 000 000
 * mixed too: their contents are „Adunarea și scăderea … fără trecere și cu trecere peste ordin”.
 */
export function defaultCarry(range: MathRange): MathCarry {
  if (isBigRange(range)) return 'mixed';
  return range >= 100 ? 'without' : 'mixed';
}

export function mathCarryOf(config: Pick<WorksheetConfig, 'mathRange' | 'mathCarry'>): MathCarry {
  const range = mathRangeOf(config);
  if (!hasCarryChoice(range)) return 'mixed';
  const c = config.mathCarry;
  if (c && (MATH_CARRY as readonly string[]).includes(c)) return c;
  return defaultCarry(range);
}

export function isMathType(item: string): item is MathType {
  return (MATH_TYPES as readonly string[]).includes(item);
}

/** The free plan: every exercise type, numbers up to 10. */
export const FREE_MATH_RANGE: MathRange = 10;

export function mathRangeOf(config: Pick<WorksheetConfig, 'mathRange'>): MathRange {
  const r = config.mathRange ?? 10;
  return (MATH_RANGES as readonly number[]).includes(r) ? (r as MathRange) : 10;
}

// ───────────────────────── seeded randomness ─────────────────────────

export function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

// ───────────────────────── exercises ─────────────────────────

/** One exercise: cells shown left to right; `null` is the box the child fills in. */
export interface Exercise {
  cells: (string | null)[];
  answer: string;
  /** For picture sums: how many pictures on each side. */
  pictures?: [number, number];
}

const MINUS = '−';

/** Whether a + b carries (the units make a ten or more), and a − b borrows. */
export const carries = (a: number, b: number) => (a % 10) + (b % 10) >= 10;
export const borrows = (a: number, b: number) => a % 10 < b % 10;
/** Whether a + b carries in any column (units, tens, hundreds): 275 + 148 does, 324 + 152 does not. */
export function carriesAny(a: number, b: number): boolean {
  for (let p = 1; p <= Math.max(a, b); p *= 10) if (Math.floor(a / p) % 10 + (Math.floor(b / p) % 10) >= 10) return true;
  return false;
}
/** Whether a − b (a ≥ b) borrows in any column: 503 − 127 does, 768 − 435 does not. */
export function borrowsAny(a: number, b: number): boolean {
  for (let p = 1; p <= a; p *= 10) if (Math.floor(a / p) % 10 < Math.floor(b / p) % 10) return true;
  return false;
}

const PICKS = 400;

/** a + b within the range, with or without carrying. */
function sumPair(rand: () => number, range: MathRange, carry: MathCarry = defaultCarry(range)): [number, number] {
  if (isBigRange(range)) return sumPairBig(rand, range, carry);
  if (range === 1000) return sumPair1000(rand, carry);
  if (range === 31) {
    // CP 1.4: add 1–5 elements to a set of up to 30
    for (let i = 0; i < PICKS; i++) {
      const b = int(rand, 1, 5);
      const a = int(rand, 1, range - b);
      const ok = carry === 'mixed' || (carry === 'with' ? (a % 10) + b > 10 : a >= 10 && !carries(a, b));
      if (ok) return rand() < 0.25 ? [b, a] : [a, b];
    }
    return carry === 'with' ? [8, 5] : [21, 3];
  }
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      // 0–100: past 20, so the sheet is not 0–20 again
      const total = int(rand, range === 100 ? 21 : 11, range);
      const a = int(rand, 1, total - 1);
      if ((a % 10) + ((total - a) % 10) > 10) return [a, total - a];
    }
    return [8, 5];
  }
  if (carry === 'without' && range !== 100) {
    for (let i = 0; i < PICKS; i++) {
      const total = int(rand, 10, range);
      const a = int(rand, 1, total - 1);
      if (!carries(a, total - a)) return [a, total - a];
    }
    return [12, 5];
  }
  if (range === 100 && carry === 'mixed') return sumPair(rand, range, rand() < 0.5 ? 'with' : 'without');
  if (range === 100) {
    const ta = int(rand, 1, 8), tb = int(rand, 0, 9 - ta);
    const ua = int(rand, 0, 9), ub = int(rand, 0, 9 - ua);
    return [ta * 10 + ua, tb * 10 + ub];
  }
  const total = int(rand, 2, range);
  const a = int(rand, 1, total - 1);
  return [a, total - a];
}

/** a − b ≥ 0, with or without borrowing. */
function diffPair(rand: () => number, range: MathRange, carry: MathCarry = defaultCarry(range)): [number, number] {
  if (isBigRange(range)) return diffPairBig(rand, range, carry);
  if (range === 1000) return diffPair1000(rand, carry);
  if (range === 31) {
    // CP 1.4: take 1–5 elements away
    for (let i = 0; i < PICKS; i++) {
      const b = int(rand, 1, 5);
      const a = int(rand, b, range);
      const ok = carry === 'mixed' || (carry === 'with' ? a > 10 && a % 10 > 0 && borrows(a, b) : a >= 10 && !borrows(a, b));
      if (ok) return [a, b];
    }
    return carry === 'with' ? [13, 5] : [27, 4];
  }
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      const a = int(rand, range === 100 ? 21 : 11, range);
      const b = int(rand, 2, a - 1);
      if (a % 10 > 0 && borrows(a, b)) return [a, b];
    }
    return [13, 5];
  }
  if (carry === 'without' && range !== 100) {
    for (let i = 0; i < PICKS; i++) {
      const a = int(rand, 10, range);
      const b = int(rand, 1, a);
      if (!borrows(a, b)) return [a, b];
    }
    return [17, 4];
  }
  if (range === 100 && carry === 'mixed') return diffPair(rand, range, rand() < 0.5 ? 'with' : 'without');
  if (range === 100) {
    const ta = int(rand, 2, 9), tb = int(rand, 0, ta - 1);
    const ua = int(rand, 0, 9), ub = int(rand, 0, ua);
    return [ta * 10 + ua, tb * 10 + ub];
  }
  const a = int(rand, 2, range);
  return [a, int(rand, 1, a)];
}

/**
 * 0–1000 (clasa a II-a): the first number has hundreds, so the sheet is not 0–100 again.
 *   without: no column passes 10, the sum stays under 1000 (324 + 152, 40 + 517)
 *   with:    at least one column carries, both terms from 10, the sum 101…1000 (275 + 148, 650 + 350)
 */
function sumPair1000(rand: () => number, carry: MathCarry): [number, number] {
  if (carry === 'mixed') return sumPair1000(rand, rand() < 0.5 ? 'with' : 'without');
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      const total = int(rand, 101, 1000);
      const a = int(rand, 10, total - 10);
      if (carriesAny(a, total - a)) return [a, total - a];
    }
    return [275, 148];
  }
  for (let i = 0; i < PICKS; i++) {
    const ha = int(rand, 1, 8), hb = int(rand, 0, 9 - ha);
    const ta = int(rand, 0, 9), tb = int(rand, 0, 9 - ta);
    const ua = int(rand, 0, 9), ub = int(rand, 0, 9 - ua);
    const b = hb * 100 + tb * 10 + ub;
    if (b >= 10) return [ha * 100 + ta * 10 + ua, b];
  }
  return [324, 152];
}

/** a − b ≥ 0 in 0–1000, a from 101 up: without borrowing in any column (768 − 435), or with (503 − 127). */
function diffPair1000(rand: () => number, carry: MathCarry): [number, number] {
  if (carry === 'mixed') return diffPair1000(rand, rand() < 0.5 ? 'with' : 'without');
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      const a = int(rand, 101, 1000);
      const b = int(rand, 10, a - 1);
      if (borrowsAny(a, b)) return [a, b];
    }
    return [503, 127];
  }
  for (let i = 0; i < PICKS; i++) {
    const ha = int(rand, 1, 9), hb = int(rand, 0, ha);
    const ta = int(rand, 0, 9), tb = int(rand, 0, ta);
    const ua = int(rand, 0, 9), ub = int(rand, 0, ua);
    const a = ha * 100 + ta * 10 + ua, b = hb * 100 + tb * 10 + ub;
    if (a > 100 && b >= 10 && b < a) return [a, b];
  }
  return [768, 435];
}

/** The digits of a number, units first, padded to `len`. */
const digitsOf = (n: number, len: number) => Array.from({ length: len }, (_, i) => Math.floor(n / 10 ** i) % 10);
const fromDigits = (d: number[]) => d.reduce((s, x, i) => s + x * 10 ** i, 0);

/**
 * 0–10 000 (clasa a III-a) and 0–1 000 000 (clasa a IV-a): the first number has all the digits of the range minus one
 * (4387, 456 789), so the sheet is not the smaller range again.
 *   without: no column passes 10 (4325 + 3621)
 *   with:    at least one column carries (4387 + 2549), the sum at most the range
 */
function sumPairBig(rand: () => number, range: MathRange, carry: MathCarry): [number, number] {
  if (carry === 'mixed') return sumPairBig(rand, range, rand() < 0.5 ? 'with' : 'without');
  const len = range === 10000 ? 4 : 6;
  const lo = 10 ** (len - 1);
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      const total = int(rand, lo + lo / 10, range);
      const a = int(rand, lo, total - lo / 10);
      if (carriesAny(a, total - a)) return [a, total - a];
    }
    return range === 10000 ? [4387, 2549] : [456789, 234567];
  }
  for (let i = 0; i < PICKS; i++) {
    const da = digitsOf(int(rand, lo, range - 1), len);
    const db = da.map((d, k) => (k === len - 1 ? int(rand, 0, 9 - d) : int(rand, 0, 9 - d)));
    const a = fromDigits(da), b = fromDigits(db);
    if (b >= lo / 10 && a >= lo) return [a, b];
  }
  return range === 10000 ? [4325, 3621] : [452314, 336481];
}

/** a − b ≥ 0 in 0–10 000 / 0–1 000 000: without borrowing in any column (8765 − 3421), or with (7003 − 2568). */
function diffPairBig(rand: () => number, range: MathRange, carry: MathCarry): [number, number] {
  if (carry === 'mixed') return diffPairBig(rand, range, rand() < 0.5 ? 'with' : 'without');
  const len = range === 10000 ? 4 : 6;
  const lo = 10 ** (len - 1);
  if (carry === 'with') {
    for (let i = 0; i < PICKS; i++) {
      const a = int(rand, lo + lo / 10, range);
      const b = int(rand, lo / 10, a - 1);
      if (borrowsAny(a, b)) return [a, b];
    }
    return range === 10000 ? [7003, 2568] : [700300, 256841];
  }
  for (let i = 0; i < PICKS; i++) {
    const da = digitsOf(int(rand, lo, range - 1), len);
    const db = da.map((d) => int(rand, 0, d));
    const a = fromDigits(da), b = fromDigits(db);
    if (b >= lo / 10 && b < a) return [a, b];
  }
  return range === 10000 ? [8765, 3421] : [876543, 342121];
}

/** Two numbers to compare in a large range: often the same first digits, so the last ones decide (4387 ? 4378). */
function cmpBig(rand: () => number, range: MathRange): [number, number] {
  const lo = range === 10000 ? 1000 : 100000;
  const keep = range === 10000 ? 100 : 1000;
  const a = int(rand, lo, range);
  const r = rand();
  const b = r < 0.2 ? a : r < 0.6 ? Math.max(lo, Math.min(range, a - (a % keep) + int(rand, 0, keep - 1))) : int(rand, lo, range);
  return [a, b];
}

type Op = '+' | '-';
/** Whether one step of a calculation passes a ten (or a hundred): a carry in any column, or a borrow. */
export const stepCrosses = (op: Op, x: number, y: number) => (op === '+' ? carriesAny(x, y) : borrowsAny(x, y));
/**
 * A step that really passes over the ten (8 + 5, 23 − 7), not one that only lands on it (6 + 4, 20 − 3), which
 * „cu trecere” does not count up to 0–100, as for the two-term sheets.
 */
const realCross = (op: Op, x: number, y: number, range: MathRange) =>
  stepCrosses(op, x, y) && (range > 100 || (op === '+' ? (x + y) % 10 !== 0 : x % 10 !== 0));

/** The largest number of a three-term exercise (a term or a partial result) must reach this: not the smaller range again. */
const THREE_REACH: Partial<Record<MathRange, number>> = { 20: 11, 31: 11, 100: 21, 1000: 101 };
const THREE_PICKS = 600;
/** When nothing fits (never seen, but deterministic and right): one valid exercise per range and carry. */
function threeFallback(range: MathRange, carry: MathCarry): [number, Op, number, Op, number] {
  if (range <= 5) return [1, '+', 2, '+', 1];
  if (range === 10) return [2, '+', 3, '+', 4];
  if (carry === 'with') return range === 1000 ? [275, '+', 148, '+', 120] : range === 100 ? [38, '+', 25, '+', 17] : [8, '+', 5, '+', 3];
  return range === 1000 ? [321, '+', 152, '+', 214] : range === 100 ? [32, '+', 25, '+', 11] : range === 31 ? [21, '+', 3, '+', 2] : [12, '+', 3, '+', 2];
}

/**
 * „Exerciții cu trei termeni”: a + b + c, a + b − c, a − b + c, a − b − c (the form drawn first, the numbers after it), worked
 * left to right. Every term is at least 1 (10 in 0–1000); the first result and the last stay in 0…range, never negative.
 *   without: no step carries or borrows, in any column (12 + 5 − 3, 324 + 152 − 231)
 *   with:    at least one step passes over a ten (8 + 5 − 2, 45 − 18 + 20)
 *   mixed:   either (0–20 and 0–31 unset); up to 0–10 there is no ten to pass but 10 itself
 * In 0–31 the second and the third terms are 1–5 (CP 1.4, as the other sheets of 0–31); from 0–20 up something on the
 * exercise reaches the upper part of the range (THREE_REACH), so 0–100 is not 0–20 again.
 */
function threeTerms(rand: () => number, range: MathRange, carry: MathCarry, ops: MathThree): Exercise {
  const forms: [Op, Op][] = ops === 'add' ? [['+', '+']] : [['+', '+'], ['+', '-'], ['-', '+'], ['-', '-']];
  const minTerm = range === 1000 ? 10 : 1;
  const maxSmall = range === 31 ? 5 : range;
  const reach = THREE_REACH[range] ?? 0;
  const draw = (o1: Op, o2: Op): [number, Op, number, Op, number] | null => {
    const a = int(rand, minTerm, range - (o1 === '+' ? minTerm : 0));
    const b = o1 === '+' ? int(rand, minTerm, Math.min(maxSmall, range - a)) : int(rand, minTerm, Math.min(maxSmall, a));
    if (b < minTerm || (o1 === '+' ? a + b > range : b > a)) return null;
    const r1 = o1 === '+' ? a + b : a - b;
    const hi = o2 === '+' ? Math.min(maxSmall, range - r1) : Math.min(maxSmall, r1);
    if (hi < minTerm) return null;
    const c = int(rand, minTerm, hi);
    const r2 = o2 === '+' ? r1 + c : r1 - c;
    // 7 + 3 − 3: the last two cancel out, nothing to calculate
    if (o1 !== o2 && b === c) return null;
    if (Math.max(a, r1, r2) < reach) return null;
    const s1 = stepCrosses(o1, a, b), s2 = stepCrosses(o2, r1, c);
    if (carry === 'without' && (s1 || s2)) return null;
    if (carry === 'with' && !realCross(o1, a, b, range) && !realCross(o2, r1, c, range)) return null;
    return [a, o1, b, o2, c];
  };
  const pick = (form: () => [Op, Op]) => {
    for (let i = 0; i < THREE_PICKS; i++) {
      const [o1, o2] = form();
      const t = draw(o1, o2);
      if (t) return t;
    }
    return null;
  };
  const chosen = forms[int(rand, 0, forms.length - 1)];
  const [a, o1, b, o2, c] = pick(() => chosen) ?? pick(() => forms[int(rand, 0, forms.length - 1)]) ?? threeFallback(range, carry);
  const r1 = o1 === '+' ? a + b : a - b;
  const r2 = o2 === '+' ? r1 + c : r1 - c;
  const sign = (o: Op) => (o === '+' ? '+' : MINUS);
  return { cells: [String(a), sign(o1), String(b), sign(o2), String(c), '=', null], answer: String(r2) };
}

function makeExercise(type: MathType, rand: () => number, range: MathRange, carry?: MathCarry, three: MathThree = 'mix'): Exercise {
  if (isBigRange(range) && BIG_TYPES.includes(type)) return makeBigExercise(type, rand, range, carry);
  switch (type) {
    case 'cmp': {
      if (range === 1000) {
        // 0–1000: often the same hundreds, so the tens and units decide (473 ? 438)
        const a = int(rand, 0, range);
        const r = rand();
        const b = r < 0.2 ? a : r < 0.6 ? Math.min(range, a - (a % 100) + int(rand, 0, 99)) : int(rand, 0, range);
        return { cells: [String(a), null, String(b)], answer: a < b ? '<' : a > b ? '>' : '=' };
      }
      const a = int(rand, 0, range);
      // about one in five equal, so "=" is practised too
      const b = rand() < 0.2 ? a : int(rand, 0, range);
      return { cells: [String(a), null, String(b)], answer: a < b ? '<' : a > b ? '>' : '=' };
    }
    case 'add': {
      const [a, b] = sumPair(rand, range, carry);
      return { cells: [String(a), '+', String(b), '=', null], answer: String(a + b) };
    }
    case 'sub': {
      const [a, b] = diffPair(rand, range, carry);
      return { cells: [String(a), MINUS, String(b), '=', null], answer: String(a - b) };
    }
    case 'mix':
      return makeExercise(rand() < 0.5 ? 'add' : 'sub', rand, range, carry);
    case 'three':
      return threeTerms(rand, range, carry ?? defaultCarry(range), three);
    case 'addpic': {
      const max = Math.min(range, 10);
      const a = int(rand, 1, Math.max(1, Math.min(5, max - 1)));
      const b = int(rand, 1, Math.max(1, Math.min(5, max - a)));
      return { cells: [String(a), '+', String(b), '=', null], answer: String(a + b), pictures: [a, b] };
    }
    case 'missing': {
      if (rand() < 0.6) {
        const [a, b] = sumPair(rand, range, carry);
        return rand() < 0.5
          ? { cells: [String(a), '+', null, '=', String(a + b)], answer: String(b) }
          : { cells: [null, '+', String(b), '=', String(a + b)], answer: String(a) };
      }
      const [a, b] = diffPair(rand, range, carry);
      return { cells: [String(a), MINUS, null, '=', String(a - b)], answer: String(b) };
    }
    case 'seq': {
      // 0–1000: by ones (398, 399, 400), by tens or by hundreds
      const pick = range === 1000 ? rand() : 0;
      const step = range === 1000 ? (pick < 0.4 ? 1 : pick < 0.75 ? 10 : 100) : range === 100 && rand() < 0.5 ? 10 : 1;
      const len = 6;
      const down = rand() < 0.3;
      const span = step * (len - 1);
      // 0–1000: from 100 up, so the sheet is not 0–100 again
      const lo = range === 1000 ? 100 : 0;
      const start = down ? int(rand, lo + span, range) : int(rand, lo, range - span);
      const values = Array.from({ length: len }, (_, i) => start + (down ? -1 : 1) * step * i);
      // two holes, never both at the ends
      const holes = new Set<number>();
      while (holes.size < 2) holes.add(int(rand, 1, len - 1));
      return { cells: values.map((v, i) => (holes.has(i) ? null : String(v))), answer: values.filter((_, i) => holes.has(i)).join(', ') };
    }
    case 'nbr': {
      // 0–1000: numbers with hundreds (100 → 99 și 101)
      const n = int(rand, range === 1000 ? 100 : 1, range - 1);
      return { cells: [null, String(n), null], answer: `${n - 1}, ${n + 1}` };
    }
    default:
      // drawn by money.ts, problems.ts and the topics' own files; never asked for here
      return { cells: [], answer: '' };
  }
}

/** The exercises of 0–10 000 and 0–1 000 000, the numbers written in groups of three digits from 10 000 up. */
function makeBigExercise(type: MathType, rand: () => number, range: MathRange, carry?: MathCarry): Exercise {
  const f = fmtNum;
  switch (type) {
    case 'cmp': {
      const [a, b] = cmpBig(rand, range);
      return { cells: [f(a), null, f(b)], answer: a < b ? '<' : a > b ? '>' : '=' };
    }
    case 'add': {
      const [a, b] = sumPair(rand, range, carry);
      return { cells: [f(a), '+', f(b), '=', null], answer: f(a + b) };
    }
    case 'sub': {
      const [a, b] = diffPair(rand, range, carry);
      return { cells: [f(a), MINUS, f(b), '=', null], answer: f(a - b) };
    }
    case 'mix':
      return makeBigExercise(rand() < 0.5 ? 'add' : 'sub', rand, range, carry);
    case 'missing': {
      if (rand() < 0.6) {
        const [a, b] = sumPair(rand, range, carry);
        return rand() < 0.5
          ? { cells: [f(a), '+', null, '=', f(a + b)], answer: f(b) }
          : { cells: [null, '+', f(b), '=', f(a + b)], answer: f(a) };
      }
      const [a, b] = diffPair(rand, range, carry);
      return { cells: [f(a), MINUS, null, '=', f(a - b)], answer: f(b) };
    }
    case 'seq': {
      // by ones over a thousand (3998, 3999, 4000), by tens, hundreds, thousands (and ten thousands in 0–1 000 000)
      const steps = range === 10000 ? [1, 10, 100, 1000] : [1, 100, 1000, 10000];
      const step = steps[int(rand, 0, steps.length - 1)];
      const len = 5;
      const down = rand() < 0.3;
      const span = step * (len - 1);
      const lo = range === 10000 ? 1000 : 100000;
      let start = down ? int(rand, lo + span, range) : int(rand, lo, range - span);
      // a round number crossed now and then, the hard part („9 999, 10 000”)
      if (step === 1 && rand() < 0.5) start = Math.max(lo, Math.min(range - span, start - (start % 1000) + 1000 - int(rand, 1, 3)));
      const values = Array.from({ length: len }, (_, i) => start + (down ? -1 : 1) * step * i);
      const holes = new Set<number>();
      while (holes.size < 2) holes.add(int(rand, 1, len - 1));
      return { cells: values.map((v, i) => (holes.has(i) ? null : f(v))), answer: values.filter((_, i) => holes.has(i)).map(f).join(', ') };
    }
    case 'nbr': {
      const lo = range === 10000 ? 1000 : 100000;
      // often a round neighbour (4000 → 3999 și 4001; 10 000 → 9999 și 10 001)
      const n = rand() < 0.3 ? Math.min(range - 1, (int(rand, lo / 1000, range / 1000 - 1)) * 1000) : int(rand, lo, range - 1);
      return { cells: [null, f(n), null], answer: `${f(n - 1)}, ${f(n + 1)}` };
    }
    default:
      return { cells: [], answer: '' };
  }
}

/**
 * The exercises of one page: no exercise twice. A small range has fewer different exercises
 * than the page has room for ("Vecinii numărului" 0–5 has four): then the page is still filled,
 * with every exercise coming back in turn, in a new order each round, the same number of times
 * (give or take one) and never twice in a row.
 */
export function mathExercises(type: MathType, range: MathRange, seed: number, count: number, carry?: MathCarry, table = 0, three: MathThree = 'mix'): Exercise[] {
  // multiplication and division: the tables, whatever the range (multiply.ts)
  if (isMulType(type)) return mulExercises(type, table, rng(seedOf(`${type}:t${table}:${seed}`)), count);
  // an explicit carry choice that differs from what the range always did gets its own set
  if (isDrawnType(type)) return []; // see money.ts, problems.ts and the topics' own files
  // three terms: at most 0–1000, as money and the problems (typeRange)
  if (type === 'three') range = typeRange(type, range);
  if (!hasCarryChoice(range)) carry = undefined;
  const own = carry && carryApplies(type) && hasCarryChoice(range) && carry !== defaultCarry(range);
  // „doar adunări” of the three-term sheets: a set of its own (the mixed one keeps the plain seed)
  const ops = type === 'three' && three === 'add' ? ':add' : '';
  const rand = rng(seedOf(`${type}:${range}:${seed}${own ? `:${carry}` : ''}${ops}`));
  const out: Exercise[] = [];
  const seen = new Set<string>();
  const key = (e: Exercise) => e.cells.join(' ');
  // „Adunări și scăderi”: exactly as many additions as subtractions (one more addition when the count is odd), in a random order
  const adds = Math.ceil(count / 2);
  let nAdd = 0;
  let nSub = 0;
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const mixOp = type === 'mix' ? (nAdd >= adds ? 'sub' : nSub >= count - adds ? 'add' : rand() < 0.5 ? 'add' : 'sub') : null;
    const e = makeExercise(mixOp ?? type, rand, range, carry, three);
    if (seen.has(key(e))) continue;
    seen.add(key(e));
    out.push(e);
    if (mixOp === 'add') nAdd++;
    else if (mixOp === 'sub') nSub++;
  }
  const pool = out.slice();
  while (out.length < count && pool.length) {
    const round = pool.slice();
    for (let i = round.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [round[i], round[j]] = [round[j], round[i]];
    }
    // the round must not open with the exercise the last one closed with
    if (round.length > 1 && key(round[0]) === key(out[out.length - 1])) [round[0], round[1]] = [round[1], round[0]];
    out.push(...round.slice(0, count - out.length));
  }
  return out;
}

// ───────────────────────── pages ─────────────────────────

const W = 210;
const H = 297;
const M = 12;
export const PICTURES = ['🍎', '🍓', '🐟', '⭐', '🌷', '🐝', '🎈', '🦋', '🐱', '🥕'];

export const INSTRUCTIONS: Record<MathType, string> = {
  cmp: 'Scrie în căsuță semnul potrivit: <, > sau =.',
  add: 'Calculează și scrie rezultatul în căsuță.',
  sub: 'Calculează și scrie rezultatul în căsuță.',
  mix: 'Atenție la semn! Calculează și scrie rezultatul.',
  addpic: 'Numără imaginile, apoi scrie cât fac împreună.',
  missing: 'Ce număr lipsește? Scrie-l în căsuță.',
  seq: 'Completează numerele care lipsesc din șir.',
  nbr: 'Scrie vecinii numărului: cel dinainte și cel de după.',
  money: 'Numără banii, compară, plătește și schimbă.',
  problems: 'Citește problema. Scrie numerele, semnul în cerc și răspunsul.', // see problemsInstruction
  three: 'Calculează pe rând, de la stânga la dreapta. Scrie rezultatul.',
  groups: 'Numără grupele și imaginile din fiecare grupă. Scrie adunarea.', // see groupsInstruction
  mul: 'Calculează și scrie rezultatul în căsuță.',
  div: 'Calculează și scrie rezultatul în căsuță.',
  mulmiss: 'Ce număr lipsește? Scrie-l în căsuță.',
  tables: 'Completează rezultatele care lipsesc.', // see tablesInstruction
  clock: 'Cât este ceasul? Scrie ora în căsuțe.',
  clockdraw: 'Desenează acele: acul mic arată ora, acul mare minutele.',
  week: 'Citește cu atenție și completează.',
  months: 'Citește cu atenție și completează.',
  calmonth: 'Citește calendarul și răspunde.',
  length: 'Numără câte unități are fiecare obiect. Scrie numărul.',
  mass: 'Talerul care coboară are obiectul mai greu.',
  ruler: 'Citește pe riglă cât de lung este fiecare obiect.',
  units: 'Alege unitatea de măsură potrivită și completează.',
  frac: 'Toate figurile sunt împărțite în părți egale.',
  figures: 'Numără figurile din fiecare desen și scrie numărul.',
};

const CARRY_TEXT: Record<MathCarry, string> = { without: 'fără trecere peste ordin', with: 'cu trecere peste ordin', mixed: '' };

/**
 * Title of a sheet and of its answers: picture sums never go above 10, whatever the range;
 * additions and subtractions say whether they carry („Adunări (0–100), fără trecere peste ordin”).
 */
export function mathTitle(type: MathType, range: MathRange, carry: MathCarry = 'mixed', opts: { table?: number; clock?: ClockStep; tables?: TablesConfig; three?: MathThree } = {}): string {
  if (type === 'three') {
    // „Adunări și scăderi cu trei termeni (0–100), cu trecere peste ordin”; „Adunări cu trei termeni (0–10)”
    const r = typeRange(type, range);
    const name = opts.three === 'add' ? 'Adunări cu trei termeni' : MATH_LABELS.three.title;
    const c = hasCarryChoice(r) ? CARRY_TEXT[carry] : '';
    return `${name} (0–${fmtNum(r)})${c ? `, ${c}` : ''}`;
  }
  if (type === 'tables') return opts.tables ? tablesTitle(opts.tables) : MATH_LABELS.tables.title;
  if (type === 'money') return `Bani (până la ${lei(range)})`;
  if (isMulType(type)) return mulTitle(type, opts.table ?? 0);
  if (type === 'groups') return groupsTitle(range);
  if (type === 'clock' || type === 'clockdraw') return clockTitle(type, opts.clock ?? 'half');
  if (type === 'week' || type === 'months' || type === 'calmonth') return CALENDAR_TITLES[type];
  if ((TOPIC_MATH_TYPES as readonly string[]).includes(type)) return MATH_LABELS[type].title;
  const base = `${MATH_LABELS[type].title} (0–${type === 'addpic' ? Math.min(range, 10) : fmtNum(range)})`;
  return carryApplies(type) && CARRY_TEXT[carry] ? `${base}, ${CARRY_TEXT[carry]}` : base;
}

/** How many exercises fit on a page, and in how many columns. */
export function grid(type: MathType, range: MathRange): { count: number; cols: number } {
  if (type === 'addpic') return { count: 6, cols: 1 };
  // 0–1 000 000: one exercise a line, the six-digit numbers stay big enough to read; 0–10 000: two columns
  if (range === 1000000 && BIG_TYPES.includes(type)) return { count: type === 'seq' ? 8 : 12, cols: type === 'nbr' ? 2 : 1 };
  if (range === 10000 && BIG_TYPES.includes(type)) return type === 'seq' ? { count: 10, cols: 1 } : { count: 16, cols: 2 };
  if (type === 'seq') return { count: 10, cols: 1 };
  if (type === 'nbr') return { count: 16, cols: 2 };
  if (type === 'cmp') return { count: range <= 5 ? 8 : 16, cols: 2 };
  return { count: 20, cols: 2 };
}

function frame(ops: DrawOp[], config: WorksheetConfig, title: string, instruction: string): number {
  // a long title („Adunări și scăderi (0–100), fără trecere peste ordin”) gets smaller, clear of the brand
  const room = W - 2 * M - 26;
  const size = Math.max(4, Math.min(6.5, (6.5 * room) / Math.max(1, textWidthMm(title, 6.5) * 1.08)));
  ops.push({ t: 'text', x: M, y: M + 6.5, text: title, size, fill: INK, weight: 'bold' });
  ops.push({ t: 'text', x: M, y: M + 14.5, text: `Nume: ${config.childName?.trim() || '______________'}     Data: ____________`, size: 3.6, fill: '#334155' });
  ops.push({ t: 'text', x: W - M, y: M + 6, text: BRAND_NAME, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
  ops.push({ t: 'line', x1: M, y1: M + 18.5, x2: W - M, y2: M + 18.5, stroke: ACCENT, strokeWidth: 0.6 });
  // „Aranjarea paginii”: the teacher's own instruction in its place, in up to three lines (compose.ts)
  const own = composeOf(config).instruction;
  if (own) ops.push(...instructionOps(own, M, M + 28, W - 2 * M));
  else ops.push({ t: 'text', x: M, y: M + 28, text: instruction, size: 4.6, fill: INK, weight: 'bold' });
  return M + 34;
}

function rewardBox(ops: DrawOp[], stars: number): void {
  const by = H - M - 18;
  ops.push({ t: 'rect', x: M, y: by, w: W - 2 * M, h: 16, rx: 2.5, fill: '#FFFBEB', stroke: '#FBBF24', strokeWidth: 0.4 });
  ops.push({ t: 'text', x: M + 5, y: by + 6.5, text: 'Bravo!', size: 4.4, fill: '#92400E', weight: 'bold' });
  ops.push({ t: 'text', x: M + 5, y: by + 12, text: 'Colorează o stea pentru fiecare rând rezolvat.', size: 3, fill: '#B45309' });
  const step = Math.min(13, 100 / stars);
  for (let i = 0; i < stars; i++) {
    ops.push({ t: 'polygon', points: starPoints(W - M - 3 - step / 2 - i * step, by + 8, Math.min(5, step * 0.42)), stroke: '#D97706', strokeWidth: 0.5, fill: PAPER });
  }
}

function footer(ops: DrawOp[], tier: Tier, pageNo: number, pages: number): void {
  if (pages > 1) ops.push({ t: 'text', x: W / 2, y: H - M + 2, text: `Pagina ${pageNo} din ${pages}`, size: 3, fill: MUTED, align: 'center' });
  if (tier === 'free') ops.push({ t: 'text', x: W - M, y: H - M + 2, text: madeWith('ro'), size: 2.6, fill: '#94a3b8', align: 'right' });
}

/** The width of each cell of an exercise and the gap between them (mm), as exerciseOps draws them. */
function cellGeometry(e: Exercise, size: number, wide: boolean, boxChars: number): { widths: number[]; gap: number; box: number; boxW: number } {
  const box = size * 1.55;
  // `boxChars` (0–10 000, 0–1 000 000): a box as wide as the longest number of the exercise, room to write it by hand
  const boxW = boxChars && /\d/.test(e.answer) ? Math.max(box, size * 0.62 * boxChars + size * 0.9) : wide && /\d/.test(e.answer) ? size * 2.4 : box;
  // a sequence of three-digit numbers needs more air between them (621  620  619)
  const gap = size * (wide && e.cells.length > 5 ? 0.7 : 0.35);
  const widthOf = (c: string | null) => (c === null ? boxW : c.length > 1 && /\d/.test(c) ? size * 0.62 * c.length : size * 0.75);
  return { widths: e.cells.map(widthOf), gap, box, boxW };
}

/**
 * The cells of the exercises of one column, one slot per cell, as wide as its widest cell in the column: the
 * numbers right-aligned in their slot (units under units), the signs, „=” and the boxes exactly under each other
 * from row to row. Null when the exercises do not have the same cells (then each is laid out on its own).
 */
export interface ColumnSlots {
  slots: number[];
  gap: number;
  /** The scale of the whole column (≤ 1), so its widest row fits. */
  scale: number;
}

export function columnSlots(exercises: readonly Exercise[], size: number, maxW: number, wide = false, big = false): ColumnSlots | null {
  if (!exercises.length) return null;
  const n = exercises[0].cells.length;
  if (exercises.some((e) => e.cells.length !== n)) return null;
  const geo = exercises.map((e) => cellGeometry(e, size, wide, big ? bigBoxChars(e) : 0));
  const slots = Array.from({ length: n }, (_, k) => Math.max(...geo.map((g) => g.widths[k])));
  const gap = geo[0].gap;
  const total = slots.reduce((a, w) => a + w + gap, -gap);
  return { slots, gap, scale: Math.min(1, maxW / total) };
}

/** The natural width of a column of these exercises at size 1 (mm per mm of font size): how wide they need to be. */
export function columnWidthPerSize(exercises: readonly Exercise[], wide = false, big = false): number {
  const c = columnSlots(exercises, 1, Infinity, wide, big);
  if (c) return c.slots.reduce((a, w) => a + w + c.gap, -c.gap);
  return Math.max(...exercises.map((e) => {
    const g = cellGeometry(e, 1, wide, big ? bigBoxChars(e) : 0);
    return g.widths.reduce((a, w) => a + w + g.gap, -g.gap);
  }));
}

/**
 * One exercise as a line of cells (numbers, signs, boxes), left aligned at x, centred on cy.
 * `wide` (0–1000): the boxes for a number are wider, room for three handwritten digits.
 * `column`: the slots of its column (columnSlots), so its cells line up with the rows above and under it.
 * Returns the ops and where each cell starts (mm).
 */
export function exerciseOps(e: Exercise, x: number, cy: number, size: number, maxW: number, wide = false, boxChars = 0, column: ColumnSlots | null = null): DrawOp[] {
  return exerciseCells(e, x, cy, size, maxW, wide, boxChars, column).ops;
}

function exerciseCells(e: Exercise, x: number, cy: number, size: number, maxW: number, wide: boolean, boxChars: number, column: ColumnSlots | null): { ops: DrawOp[]; starts: number[] } {
  const ops: DrawOp[] = [];
  const starts: number[] = [];
  const { widths, gap, box, boxW } = cellGeometry(e, size, wide, boxChars);
  const total = widths.reduce((a, w) => a + w + gap, -gap);
  const scale = column ? column.scale : Math.min(1, maxW / total);
  let cx = x;
  // „6 □ 3” (compare): the number after the box starts right after it, as the one before ends right before it; aligned
  // to the right it would leave a hole („6 □   3” under „8 □ 10”)
  const compare = e.cells.length === 3 && e.cells[1] === null && e.cells[0] !== null && e.cells[2] !== null;
  e.cells.forEach((c, k) => {
    const w = widths[k] * scale;
    // the slot of this cell in its column: as wide as the widest cell under it (the cell's own width alone)
    const slot = column ? column.slots[k] * scale : w;
    const off = slot - w;
    starts.push(cx);
    if (c === null) {
      const b = box * scale;
      // a box right-aligned in its slot, as the numbers (the units of a written answer under the units above)
      ops.push({ t: 'rect', x: off > 1e-9 ? cx + off : cx, y: cy - b / 2, w: boxW * scale, h: b, rx: 1.6, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.5 });
    } else {
      // a number right-aligned in its slot; a sign („+”, „=”, „<”) centred in it
      const centre = off <= 1e-9 || (compare && k === 2) ? cx + w / 2 : /\d/.test(c) ? cx + off + w / 2 : cx + slot / 2;
      ops.push({ t: 'text', x: centre, y: cy + size * 0.36 * scale, text: c, size: size * scale, fill: INK, weight: 'bold', align: 'center' });
    }
    cx += slot + gap * scale;
  });
  return { ops, starts };
}

export function picturesOps(n: number, emoji: string, x: number, cy: number, size: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const perRow = 3;
  const rows = Math.ceil(n / perRow);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / perRow), c = i % perRow;
    ops.push(...iconOps(emoji, x + size / 2 + c * (size + 1.2), cy + (r - (rows - 1) / 2) * (size + 1.2), size));
  }
  return ops;
}

function exercisePage(config: WorksheetConfig, type: MathType, range: MathRange, exercises: Exercise[], carry: MathCarry, table = 0, three: MathThree = 'mix'): DrawOp[] {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, mathTitle(type, range, carry, { table, three }), INSTRUCTIONS[type]);
  const { cols } = grid(type, range);
  const bottom = H - M - 24;
  const rows = Math.ceil(exercises.length / cols);
  const rowH = (bottom - top) / rows;
  const colW = (W - 2 * M) / cols;

  if (type === 'addpic') {
    const pics = PICTURES.filter(hasIcon);
    exercises.forEach((e, i) => {
      const y = top + i * rowH;
      const cy = y + rowH / 2;
      const emoji = pics[i % pics.length];
      ops.push({ t: 'rect', x: M, y: y + 1.5, w: W - 2 * M, h: rowH - 3, rx: 4, fill: '#FBF7EE', stroke: '#E6DECD', strokeWidth: 0.4 });
      const s = Math.min(9, (rowH - 8) / 2 - 1.2);
      const [a, b] = e.pictures!;
      const groupW = 3 * (s + 1.2);
      ops.push(...picturesOps(a, emoji, M + 5, cy, s));
      ops.push({ t: 'text', x: M + 5 + groupW + 6, y: cy + 3.5, text: '+', size: 10, fill: INK, weight: 'bold', align: 'center' });
      ops.push(...picturesOps(b, emoji, M + 5 + groupW + 12, cy, s));
      ops.push(...exerciseOps(e, M + 5 + 2 * groupW + 22, cy, 9, W - 2 * M - (2 * groupW + 30)));
    });
  } else {
    gridOps(ops, type, range, exercises, { x0: M, x1: W - M, top, bottom, cols, size: gridSize(type, range) });
  }
  rewardBox(ops, Math.min(10, cols === 2 ? rows : exercises.length));
  return ops;
}

// ───────────────────────── „Aranjarea paginii” (compose.ts) ─────────────────────────

/** The smallest numbers of a grid (mm, about 17 pt): with more columns the numbers get smaller, never under this. */
export const MIN_GRID_SIZE = 6;

/** The room of the „1.” label and the air at each side of a column (mm): less in narrow columns. */
function gridSpacing(cols: number): { label: number; pad: number } {
  return cols >= 4 ? { label: 6, pad: 2 } : cols === 3 ? { label: 7, pad: 3 } : { label: 8, pad: 4 };
}

/** How a grid of exercises fits in a box: its columns, rows, number size and how many exercises that makes. */
export interface GridFit {
  ok: boolean;
  cols: number;
  rows: number;
  size: number;
  count: number;
  label: number;
  pad: number;
  /** The most columns these exercises take at their smallest size. */
  maxCols: number;
}

/** The exercises measured to size a grid: more than a page holds, so the widest of them is among them. */
function probeExercises(type: MathType, range: MathRange, seed: number, carry: MathCarry, table: number, three: MathThree = 'mix'): Exercise[] {
  return mathExercises(type, range, seed, 40, carry, table, three);
}

/**
 * How a grid of `type` fits in a box `height` mm tall, the page wide, in `cols` columns: the numbers as large as on
 * the full page, smaller when the columns are narrow (never under MIN_GRID_SIZE), the rows as tall as on the full
 * page for that number size (never under the box and its air), as many rows as fit. Not ok when the columns are
 * too narrow for the numbers or not one row fits.
 */
export function gridFit(type: MathType, range: MathRange, cols: number, height: number, probe: readonly Exercise[], width = W - 2 * M): GridFit {
  const base = gridSize(type, range);
  const big = isBigRange(range) && BIG_TYPES.includes(type);
  const wide = range === 1000 && !isMulType(type);
  const k = columnWidthPerSize(probe, wide, big);
  const sizeFor = (c: number) => {
    const { label, pad } = gridSpacing(c);
    return { label, size: Math.min(base, (width / c - 2 * pad - label) / k) };
  };
  let maxCols = 1;
  for (let c = 1; c <= 4; c++) if (sizeFor(c).size >= MIN_GRID_SIZE - 1e-9) maxCols = c;
  const { label, size } = sizeFor(cols);
  const pad = gridSpacing(cols).pad;
  const def = grid(type, range);
  const defaultRowH = (H - M - 24 - (M + 34)) / Math.ceil(def.count / def.cols);
  const minRowH = size * 1.55 * 1.25 + (type === 'cmp' && range <= 5 ? size * 0.9 : 0);
  const rowH = Math.max(minRowH, (defaultRowH * size) / base);
  const rows = Math.floor(height / rowH + 1e-6);
  const ok = size >= MIN_GRID_SIZE - 1e-9 && rows >= 1;
  return { ok, cols, rows: Math.max(rows, 0), size, count: Math.max(rows, 0) * cols, label, pad, maxCols };
}

/** The fit to draw with: the columns asked for, or the most that fit when they are too many (the controls say so). */
function usableFit(type: MathType, range: MathRange, cols: number, height: number, probe: readonly Exercise[]): GridFit {
  const fit = gridFit(type, range, cols, height, probe);
  if (fit.ok || cols <= 1) return fit.rows >= 1 ? fit : { ...fit, rows: 1, count: cols };
  return usableFit(type, range, Math.min(cols - 1, fit.maxCols), height, probe);
}

/** One block of a composed page: its exercises and the title of its answers. */
interface ComposedBlock {
  type: MathType;
  exercises: Exercise[];
  title: string;
}

/** Whether a page of `type` is drawn as composed (columns or a share asked for, other than what the page always had). */
function isComposedGrid(type: MathType, range: MathRange, c: ComposeSettings): boolean {
  if (!GRID_MATH_TYPES.includes(type)) return false;
  return c.share < 1 || (c.cols !== null && c.cols !== grid(type, typeRange(type, range)).cols);
}

/** The second exercise of a page, when it is one this tier and category draw. */
function secondType(c: ComposeSettings, tier: Tier): MathType | null {
  const t = c.second;
  return t && isMathType(t) && GRID_MATH_TYPES.includes(t) && isMathTypeAllowed(t, tier) ? t : null;
}

/**
 * A composed math page (compose.ts): the grid of `type` in its share of the page, in the columns asked for; under
 * it a second grid with its own instruction, writing lines or an empty box. Each block takes as many rows as fit.
 */
function composedGridPage(config: WorksheetConfig, tier: Tier, type: MathType, range: MathRange, carry: MathCarry, table: number, seed: number, page: number): { ops: DrawOp[]; blocks: ComposedBlock[] } {
  const c = composeOf(config);
  const ops: DrawOp[] = [];
  const three = mathThreeOf(config);
  const top = frame(ops, config, mathTitle(type, range, carry, { table, three }), INSTRUCTIONS[type]);
  const bottom = H - M - 24;
  const second = secondType(c, tier);
  const split = c.share < 1 ? splitRoom(top, bottom, c.share) : null;
  const [t1, b1] = split ? split.first : [top, bottom];
  const blocks: ComposedBlock[] = [];
  let stars = 0;
  const block = (t: MathType, y0: number, y1: number, blockSeed: number, first: boolean) => {
    const r = typeRange(t, range);
    const cols = c.cols ?? grid(t, r).cols;
    const fit = usableFit(t, r, cols, y1 - y0, probeExercises(t, r, blockSeed, carry, table, three));
    const exercises = mathExercises(t, r, blockSeed, fit.count, carry, table, three);
    gridOps(ops, t, r, exercises, { x0: M, x1: W - M, top: y0, bottom: y1, cols: fit.cols, size: fit.size, label: fit.label, pad: fit.pad });
    blocks.push({ type: t, exercises, title: first ? mathTitle(t, r, carry, { table, three }) : `${mathTitle(t, r, carry, { table, three })} (partea de jos)` });
    stars += fit.rows;
  };
  block(type, t1, b1, seed, true);
  if (split) {
    ops.push(dividerOp(M, W - M, split.line));
    const [t2, b2] = split.rest;
    if (second) {
      const heading = secondHeadingOps(INSTRUCTIONS[second], M, t2, W - 2 * M);
      ops.push(...heading.ops);
      // the same exercise twice on a page: another draw for the second block; on each page of the sheet another draw
      block(second, t2 + heading.height, b2, seed + 7919 * (page + (second === type ? 1 : 0)), false);
    } else ops.push(...freeAreaOps(c.rest, M, W - M, t2, b2));
  }
  rewardBox(ops, Math.min(10, Math.max(1, stars)));
  return { ops, blocks };
}

/**
 * „Aranjarea paginii”: what goes wrong with the columns asked for, in words for the controls (null: they fit).
 * The page then has the most columns that fit.
 */
export function mathLayoutProblem(config: WorksheetConfig, tier: Tier): string | null {
  const c = composeOf(config);
  if (c.cols === null && c.share === 1) return null;
  const range = tierMathRange(config, tier);
  const carry = mathCarryOf({ ...config, mathRange: range });
  const { table } = topicOptions(config, tier);
  const three = mathThreeOf(config);
  const seed = config.mathSeed ?? 1;
  const top = M + 34;
  const bottom = H - M - 24;
  const height = c.share < 1 ? splitRoom(top, bottom, c.share).first[1] - top : bottom - top;
  const types = [...config.selectedItems, ...(secondType(c, tier) ? [c.second!] : [])].filter(isMathType).filter((t) => GRID_MATH_TYPES.includes(t));
  for (const t of types) {
    const r = typeRange(t, range);
    const cols = c.cols ?? grid(t, r).cols;
    const fit = gridFit(t, r, cols, height, probeExercises(t, r, seed, carry, table, three));
    if (!fit.ok && fit.size < MIN_GRID_SIZE) {
      const n = fit.maxCols;
      return `„${MATH_LABELS[t].title}” nu încape pe ${cols} coloane fără să se micșoreze prea mult. Alege ${n === 1 ? 'o coloană' : `${n} coloane sau mai puține`}; până atunci, fișa are ${n === 1 ? 'o coloană' : `${n} coloane`}.`;
    }
  }
  return null;
}

/** The size of the numbers of a grid of exercises (mm), as the full page has them. */
export function gridSize(type: MathType, range: MathRange): number {
  const big = isBigRange(range) && BIG_TYPES.includes(type);
  return big ? (range === 10000 ? 7.5 : 8) : isMulType(type) ? 9 : type === 'seq' ? 9 : range === 1000 ? 8 : range === 100 ? 8.5 : 9.5;
}

/** Where a grid of exercises goes: its box on the page, its columns, the size of its numbers, the room for the „1.” labels. */
interface GridArea {
  x0: number;
  x1: number;
  top: number;
  bottom: number;
  cols: number;
  size: number;
  /** Room for the light number before each exercise (mm); 8 on the usual page. */
  label?: number;
  /** The number of the first exercise („1.”). */
  first?: number;
  /** The air at each side of a column (mm); 4 on the usual page. */
  pad?: number;
}

/**
 * A grid of exercises in its box, column after column (1–10 down the first column, then the next), each row a
 * light number and the exercise. The cells of a column line up: numbers right-aligned, „=” and the boxes under
 * each other (columnSlots).
 */
function gridOps(ops: DrawOp[], type: MathType, range: MathRange, exercises: Exercise[], area: GridArea): void {
  const { x0, x1, top, bottom, cols, size } = area;
  const label = area.label ?? 8;
  const pad = area.pad ?? 4;
  const rows = Math.ceil(exercises.length / cols);
  const rowH = (bottom - top) / rows;
  const colW = (x1 - x0) / cols;
  const big = isBigRange(range) && BIG_TYPES.includes(type);
  const wide = range === 1000 && !isMulType(type);
  const maxW = colW - 2 * pad - label;
  const columns = Array.from({ length: cols }, (_, c) => columnSlots(exercises.slice(c * rows, (c + 1) * rows), size, maxW, wide, big));
  exercises.forEach((e, i) => {
    const col = Math.floor(i / rows);
    const row = i % rows;
    const x = x0 + col * colW + pad;
    const cy = top + row * rowH + rowH / 2;
    // a light number before each exercise, to talk about them ("la 5 ai greșit")
    ops.push({ t: 'text', x, y: cy + 1.4, text: `${(area.first ?? 1) + i}.`, size: label < 8 ? 3 : 3.6, fill: MUTED, weight: 'bold' });
    const { ops: cells, starts } = exerciseCells(e, x + label, cy, size, maxW, wide, big ? bigBoxChars(e) : 0, columns[col]);
    ops.push(...cells);
    if (type === 'cmp' && range <= 5) {
      // small ranges: dots under the numbers, so the child can count
      const [a, , b] = e.cells;
      ops.push(...countDots(Number(a), starts[0], cy + size, size));
      ops.push(...countDots(Number(b), starts[2], cy + size, size));
    }
  });
}

/** The longest number of an exercise (the box is drawn that wide): „456 789” is 7 characters. */
export function bigBoxChars(e: Exercise): number {
  return Math.max(...e.cells.map((c) => (c && /\d/.test(c) ? c.length : 0)), ...e.answer.split(', ').map((a) => a.length));
}

function countDots(n: number, x: number, y: number, size: number): DrawOp[] {
  const ops: DrawOp[] = [];
  const r = size * 0.09;
  for (let i = 0; i < n; i++) ops.push({ t: 'circle', cx: x + r + i * r * 2.6, cy: y, r, fill: ACCENT });
  return ops;
}

/** How many answers fit on one line of the answers page. */
function answersPerLine(type: MathType): number {
  if (type === 'problems' || type === 'groups' || type === 'clockdraw' || type === 'frac' || type === 'figures') return 1;
  if (type === 'money' || type === 'clock' || type === 'week' || type === 'months' || type === 'calmonth' || type === 'length') return 2;
  if (type === 'mass' || type === 'ruler' || type === 'units') return 3;
  if (type === 'tables') return 4;
  return type === 'seq' || type === 'nbr' ? 4 : 8;
}

/** A problem's answer for the grown-up: „4 + 3 = 7 — Răspuns: 7 mașini” (up to 0–5 there is no „Răspuns” line). */
export function problemAnswer(p: WordProblem, range: MathRange): string {
  const ops = p.steps.map((s) => `${s.a} ${s.op} ${s.b} = ${s.r}`).join('; ');
  return range <= 5 ? `${ops} (${counted(p.result, p.noun)})` : `${ops} — Răspuns: ${counted(p.result, p.noun)}`;
}

/** The answers of the math sheets, as sections of the answers page (see answer-key.ts). */
function answerSections(range: MathRange, sets: { type: MathType; exercises: Exercise[]; title?: string }[], carry: MathCarry): KeySection[] {
  // the topics label their own items („a)”, „1. b)”): only the exercise grids, groups, money and problems are numbered
  const numbered = (t: MathType) => !isDrawnType(t) || t === 'money' || t === 'problems' || t === 'groups';
  // the long numbers of 0–10 000 and 0–1 000 000 take more room on a line
  const perLine = (t: MathType) => (isBigRange(range) && BIG_TYPES.includes(t) && t !== 'cmp' ? (t === 'seq' || t === 'nbr' ? 2 : range === 1000000 ? 4 : 6) : answersPerLine(t));
  return sets.map(({ type, exercises, title }) => ({ title: title ?? mathTitle(type, range, carry), entries: exercises.map((e) => e.answer), perLine: perLine(type), numbered: numbered(type) }));
}

function moneyPage(config: WorksheetConfig, range: MathRange, exercises: ReturnType<typeof moneyExercises>): DrawOp[] {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, mathTitle('money', range), INSTRUCTIONS.money);
  ops.push(...moneyPageOps(exercises, M, W - M, top, H - M - 24, undefined, range === 1000));
  rewardBox(ops, exercises.length);
  return ops;
}

function problemsPage(config: WorksheetConfig, range: MathRange, problems: WordProblem[]): DrawOp[] {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, mathTitle('problems', range), problemsInstruction(range));
  ops.push(...problemsPageOps(problems, range, M, W - M, top, H - M - 24));
  rewardBox(ops, problems.length);
  return ops;
}

/** Clasa a II-a: the same two sheets, harder (measure.ts). */
const INSTRUCTION_LENGTH_II = 'Numără câte unități are fiecare obiect, apoi compară obiectele.';
const INSTRUCTION_MASS_II = 'Balanța este în echilibru. Scrie cât cântărește fiecare obiect.';
export const MASS_TITLE_II = 'Cât cântărește? Kilograme și grame';

/** One topic page: its title, instruction, drawing and answers (multiply.ts, clock.ts …). */
interface TopicPage {
  title: string;
  instruction: string;
  stars: number;
  answers: string[];
  draw: (top: number, bottom: number) => DrawOp[];
}

/** The page of a topic sheet, seeded by the topic, its option and the seed (the range only for groups). */
function topicPage(type: MathType, range: MathRange, seed: number, opts: { table: number; clock: ClockStep; level?: WorksheetConfig['curriculumLevel'] }): TopicPage | null {
  const rand = rng(seedOf(type === 'groups' ? `${type}:${range}:${seed}` : type === 'clock' || type === 'clockdraw' ? `${type}:${opts.clock}:${seed}` : `${type}:${seed}`));
  const title = mathTitle(type, range, 'mixed', opts);
  const page = (instruction: string, stars: number, answers: string[], draw: TopicPage['draw']): TopicPage => ({ title, instruction, stars, answers, draw });
  const X0 = M, X1 = W - M;
  switch (type) {
    case 'groups': {
      const items = groupsItems(range, rand);
      const product = groupsWithProduct(range);
      return page(groupsInstruction(range), items.length, items.map((it) => groupsAnswer(it, product)), (t, b) => groupsPageOps(items, product, X0, X1, t, b));
    }
    case 'clock':
    case 'clockdraw': {
      const times = clockTimes(opts.clock, rand);
      const read = type === 'clock';
      const answers = times.map((t, i) => `${String.fromCharCode(97 + i)}) ${read ? `${digital(t)} – ${timeWords(t)}` : `${timeWords(t)} (${digital(t)}): ${handsWords(t)}`}`);
      return page(INSTRUCTIONS[type], times.length, answers, (t, b) => clocksOps(times, read, X0, X1, t, b));
    }
    case 'week':
    case 'months':
    case 'calmonth': {
      const sheet: CalendarSheet = type === 'week' ? weekSheet(rand) : type === 'months' ? monthsSheet(rand) : calmonthSheet(rand);
      return page(INSTRUCTIONS[type], sheet.sections.length, calendarAnswers(sheet), (t, b) => calendarOps(sheet, X0, X1, t, b));
    }
    case 'length': {
      // clasa a II-a: longer objects and two of them compared (measure.ts); the other classes as always
      const sheet = opts.level === 'II' ? lengthSheetII(rand) : lengthSheet(rand);
      // „Lungimi: măsoară cu cuburi” / „… cu agrafe”, the unit of this sheet
      return { ...page(sheet.compare ? INSTRUCTION_LENGTH_II : INSTRUCTIONS.length, sheet.items.length, lengthAnswers(sheet), (t, b) => lengthOps(sheet, X0, X1, t, b)), title: `Lungimi: măsoară cu ${UNIT_NAMES[sheet.unit].many}` };
    }
    case 'mass': {
      if (opts.level === 'II') {
        // clasa a II-a: kilograms and grams on a balance in equilibrium, masses compared (II 6.4)
        const sheet = massSheetII(rand);
        return { ...page(INSTRUCTION_MASS_II, sheet.items.length + sheet.compare.length, massAnswersII(sheet), (t, b) => massOpsII(sheet, X0, X1, t, b)), title: MASS_TITLE_II };
      }
      const items = massItems(rand);
      return page(INSTRUCTIONS.mass, items.length, massAnswers(items), (t, b) => massOps(items, X0, X1, t, b));
    }
    case 'ruler': {
      const sheet = rulerSheet(rand);
      return page(INSTRUCTIONS.ruler, sheet.measure.length + sheet.draw.length, rulerAnswers(sheet), (t, b) => rulerSheetOps(sheet, X0, X1, t, b));
    }
    case 'units': {
      const sheet = unitsSheet(rand);
      return page(INSTRUCTIONS.units, 3, unitsAnswers(sheet), (t, b) => unitsOps(sheet, X0, X1, t, b));
    }
    case 'frac': {
      const sheet = fracSheet(rand);
      return page(INSTRUCTIONS.frac, 4, fracAnswers(sheet), (t, b) => fracOps(sheet, X0, X1, t, b));
    }
    case 'figures': {
      const pics = figuresSheet(rand);
      return page(INSTRUCTIONS.figures, pics.length, figuresAnswers(pics), (t, b) => figuresOps(pics, X0, X1, t, b));
    }
    default:
      return null;
  }
}

function drawTopicPage(config: WorksheetConfig, p: TopicPage): DrawOp[] {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, p.title, p.instruction);
  ops.push(...p.draw(top, H - M - 24));
  rewardBox(ops, Math.min(10, p.stars));
  return ops;
}

/** The options of the topics on a tier: the free plan has the table of 2 and the clocks with ore fixe and half hours. */
export function topicOptions(config: WorksheetConfig, tier: Tier): { table: number; clock: ClockStep } {
  const table = mathTableOf(config);
  const clock = clockStepOf(config);
  if (tier !== 'free') return { table, clock };
  return { table: FREE_MATH_TABLE, clock: FREE_CLOCK_STEPS.includes(clock) ? clock : 'half' };
}

/**
 * „Tabla adunării / înmulțirii”: the chosen tables with the results each hides, drawn from the seed per table
 * (another seed hides other results). The free plan: the table of 2, as for the multiplication sheets.
 */
export function numberTables(config: WorksheetConfig, tier: Tier): { settings: TablesConfig; tables: NumberTable[] } {
  const t = tablesOf(config);
  const settings = tier === 'free' ? { ...t, numbers: [FREE_TABLE_NUMBER] } : t;
  const seed = config.mathSeed ?? 1;
  const tables = settings.numbers.map((n): NumberTable => {
    const rand = rng(seedOf(`tables:${settings.op}:${n}:${settings.missing}:${seed}`));
    return { op: settings.op, n, rows: tableRows(settings.op, n), hidden: hiddenRows(settings.version, settings.missing, rand) };
  });
  return { settings, tables };
}

/** The pages of the tables, three tables a page, the header of the math sheets on each. */
function tablesSheetPages(config: WorksheetConfig, settings: TablesConfig, tables: NumberTable[]): DrawOp[][] {
  return tablePages(tables).map((group, i) => {
    const ops: DrawOp[] = [];
    const top = frame(ops, config, tablesTitle(settings), tablesInstruction(settings.version));
    ops.push(...tablesPageOps(group, M, W - M, top, H - M - 13, i * 3));
    return ops;
  });
}

/** The answers of the tables: per table, the rows the child completes („3 · 4 = 12”); none for a complete table. */
function tablesSections(tables: NumberTable[]): KeySection[] {
  return tables
    .filter((t) => hiddenCount([t]) > 0)
    .map((t) => ({ title: tableName(t.op, t.n), entries: t.rows.filter((_, i) => t.hidden[i]).map((r) => rowText(t.op, r)), perLine: answersPerLine('tables'), numbered: false }));
}

/** Whether a math item is on the tier: the clasa a II-a topics (calendar, units, fractions) are full plan only. */
export function isMathTypeAllowed(type: MathType, tier: Tier): boolean {
  return isItemAllowed(type, 'math', tier);
}

/** The chosen math sheets, one page per exercise type, and the answers page if asked for. */
export function buildMathPages(config: WorksheetConfig, tier: Tier): SheetPage[] {
  // the free plan: at most 0–10, except the free three-term sheets (FREE_THREE_SHEETS)
  const range = tierMathRange(config, tier);
  const three = mathThreeOf(config);
  const seed = config.mathSeed ?? 1;
  const types = config.selectedItems.filter(isMathType).filter((t) => isMathTypeAllowed(t, tier));
  const carry = mathCarryOf({ ...config, mathRange: range });
  const opts = topicOptions(config, tier);
  // money, the picture problems and the equal groups stay at most 0–1000 in the large ranges (typeRange)
  const small = typeRange('money', range);
  const money = types.includes('money') ? moneyExercises(small, rng(seedOf(`money:${small}:${seed}`))) : [];
  const problems = types.includes('problems') ? wordProblems(small, rng(seedOf(`problems:${small}:${seed}`))) : [];
  const topics = new Map(types.map((t) => [t, topicPage(t, typeRange(t, range), seed, { ...opts, level: config.curriculumLevel })] as const));
  const tables = types.includes('tables') ? numberTables(config, tier) : null;
  const sets = types.map((type) => {
    const topic = topics.get(type);
    return {
      type,
      title: topic?.title ?? (isMulType(type) ? mathTitle(type, range, carry, opts) : type === 'money' || type === 'problems' ? mathTitle(type, small, carry) : type === 'three' ? mathTitle(type, range, carry, { three }) : undefined),
      exercises:
        type === 'money' ? money.map((m) => ({ cells: [], answer: m.answer }))
        : type === 'problems' ? problems.map((p) => ({ cells: [], answer: problemAnswer(p, small) }))
        : topic ? topic.answers.map((answer) => ({ cells: [], answer }))
        : mathExercises(type, range, seed, grid(type, range).count, carry, opts.table, three),
    };
  });
  // „Aranjarea paginii” (compose.ts): the grids in other columns, in a share of the page, with a second exercise under them
  const layout = composeOf(config);
  const composed = new Map<number, ReturnType<typeof composedGridPage>>();
  sets.forEach(({ type }, i) => {
    if (isComposedGrid(type, range, layout)) composed.set(i, composedGridPage(config, tier, type, range, carry, opts.table, seed, i));
  });
  const pages: DrawOp[][] = sets.flatMap(({ type, exercises }, i) => {
    const own = composed.get(i);
    if (own) return [own.ops];
    // the tables: one page for every three of them
    if (type === 'tables' && tables) return tablesSheetPages(config, tables.settings, tables.tables);
    const topic = topics.get(type);
    if (topic) return [drawTopicPage(config, topic)];
    return [type === 'money' ? moneyPage(config, small, money) : type === 'problems' ? problemsPage(config, small, problems) : exercisePage(config, type, type === 'three' ? typeRange(type, range) : range, exercises, carry, opts.table, three)];
  });
  const sheets = pages.length;
  const sections = sets.flatMap((set, i) => {
    const own = composed.get(i);
    if (own) return answerSections(range, own.blocks, carry);
    return set.type === 'tables' ? (tables ? tablesSections(tables.tables) : []) : answerSections(range, [set], carry);
  });
  if (config.mathAnswers && sections.length) pages.push(...answerKeyPages(config, sections));
  return pages.map((ops, i): SheetPage => {
    footer(ops, tier, i + 1, pages.length);
    return { width: W, height: H, ops, ...(i >= sheets ? { answerKey: true } : {}) };
  });
}

