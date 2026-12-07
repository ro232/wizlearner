/**
 * „Pare și impare” (more-pages.ts draws it), by set:
 *
 * - par:1  CP   Perechi: rows of 3–10 objects; the child joins them two by two and circles DA or NU:
 *               is one left without a pair? (the even and odd numbers before their names);
 * - par:2  I    Șiruri: sequences of even or odd numbers up to 20, two by two, with gaps;
 * - par:3  I    Încercuiește numerele pare: 1–10 …
 * - par:4  I    … 1–20 …
 * - par:5  I    Sortează: numbers up to 20 written into the box „PARE” or „IMPARE”;
 * - par:6  II   Șiruri up to 100;
 * - par:7  II   Încercuiește numerele pare: 30 numbers of 1–100;
 * - par:8  II   Sortează: numbers up to 100.
 *
 * Every draw is seeded by the item and the sheet's variant („Altă variantă”, variant.ts).
 */
import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';

export type ParityMode = 'pairs' | 'seq' | 'circle' | 'sort';

export interface ParitySpec {
  mode: ParityMode;
  /** The largest number of the set. */
  max: number;
}

export const PARITY_SPECS: ParitySpec[] = [
  { mode: 'pairs', max: 10 },
  { mode: 'seq', max: 20 },
  { mode: 'circle', max: 10 },
  { mode: 'circle', max: 20 },
  { mode: 'sort', max: 20 },
  { mode: 'seq', max: 100 },
  { mode: 'circle', max: 100 },
  { mode: 'sort', max: 100 },
];

export const isEven = (n: number) => n % 2 === 0;

const int = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

// ───────────────────────── Perechi (CP) ─────────────────────────

/** The pictures of the pairs, one kind per row. */
export const PAIR_PICTURES = ['🍎', '🍓', '🐟', '⭐', '🌷', '🐝', '🎈', '🦋', '🐱', '🥕', '🍐', '🐞'] as const;

export interface PairRow {
  count: number;
  picture: string;
  /** One left without a pair: the count is odd. */
  leftOver: boolean;
}

/** Six rows of 3–10 objects, three odd and three even counts, all counts different. */
export function pairRows(variant = currentVariant()): PairRow[] {
  const rand = rng(seedOf(vkey('par:1', variant)));
  const odd = shuffle([3, 5, 7, 9], rand).slice(0, 3);
  const even = shuffle([4, 6, 8, 10], rand).slice(0, 3);
  const counts = shuffle([...odd, ...even], rand);
  const pics = shuffle(PAIR_PICTURES, rand);
  return counts.map((count, i) => ({ count, picture: pics[i], leftOver: !isEven(count) }));
}

// ───────────────────────── Șiruri ─────────────────────────

export interface ParitySeq {
  /** The numbers, `null` where the child writes. */
  cells: (number | null)[];
  values: number[];
  even: boolean;
}

/** Eight sequences of six numbers going two by two (half even, half odd, two going down), two or three gaps, never the first. */
export function paritySeqs(n: number, variant = currentVariant()): ParitySeq[] {
  const { max } = PARITY_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`par:${n}`, variant)));
  const len = 6;
  const kinds = shuffle([true, true, true, true, false, false, false, false], rand);
  const down = new Set(shuffle([0, 1, 2, 3, 4, 5, 6, 7], rand).slice(0, 2));
  const starts = new Set<string>();
  return kinds.map((even, i) => {
    for (let tries = 0; ; tries++) {
      // the smallest number: even from 0, odd from 1; the largest at most max
      // up to 100 the sequences start from 20, so the sheet is not the one of clasa I again
      const lo = (even ? 0 : 1) + (max > 20 ? 20 : 0);
      const first = lo + 2 * int(rand, 0, Math.floor((max - 2 * (len - 1) - lo) / 2));
      const up = Array.from({ length: len }, (_, k) => first + 2 * k);
      const values = down.has(i) ? [...up].reverse() : up;
      if (starts.has(values.join()) && tries < 30) continue;
      starts.add(values.join());
      const gaps = new Set(shuffle([1, 2, 3, 4, 5], rand).slice(0, rand() < 0.5 ? 2 : 3));
      return { cells: values.map((v, k) => (gaps.has(k) ? null : v)), values, even };
    }
  });
}

// ───────────────────────── Încercuiește / Sortează ─────────────────────────

/** The numbers to circle: 1–10 or 1–20 in order; from 1–100, 30 numbers in no order, 13–17 of them even. */
export function circleNumbers(n: number, variant = currentVariant()): number[] {
  const { max } = PARITY_SPECS[n - 1];
  if (max <= 20) return Array.from({ length: max }, (_, i) => i + 1);
  const rand = rng(seedOf(vkey(`par:${n}`, variant)));
  const evens = int(rand, 13, 17);
  const pool = (even: boolean) => shuffle(Array.from({ length: 50 }, (_, i) => 2 * i + (even ? 2 : 1)), rand);
  return shuffle([...pool(true).slice(0, evens), ...pool(false).slice(0, 30 - evens)], rand);
}

/** The numbers to sort: 14 different numbers (7 even, 7 odd), up to 20 or 10–100. */
export function sortNumbers(n: number, variant = currentVariant()): number[] {
  const { max } = PARITY_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`par:${n}`, variant)));
  const lo = max > 20 ? 10 : 1;
  const all = Array.from({ length: max - lo + 1 }, (_, i) => lo + i);
  return shuffle([...shuffle(all.filter(isEven), rand).slice(0, 7), ...shuffle(all.filter((v) => !isEven(v)), rand).slice(0, 7)], rand);
}

/** „Numără obiectele: par sau impar?” under the numbers to circle (1–10, 1–20): four rows of 3–10 pictures, two odd and two even. */
export function countGroups(n: number, variant = currentVariant()): PairRow[] {
  const rand = rng(seedOf(vkey(`par:${n}:count`, variant)));
  const counts = shuffle([...shuffle([3, 5, 7, 9], rand).slice(0, 2), ...shuffle([4, 6, 8, 10], rand).slice(0, 2)], rand);
  const pics = shuffle(PAIR_PICTURES, rand);
  return counts.map((count, i) => ({ count, picture: pics[i], leftOver: !isEven(count) }));
}
