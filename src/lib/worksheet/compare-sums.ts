/**
 * „Compară o sumă cu un număr” (3 + 4 ☐ 6) and „Compară două sume” (5 + 4 ☐ 3 + 7), the comparisons that need
 * a calculation first (more-pages.ts draws them). The math sheet „Compară numerele” (math.ts cmp) compares two
 * numbers only; these are new items next to it, as games of „Matematică și explorare”, so the math sheets stay
 * as they are.
 *
 * - cmps:1  CP  0–10: a + b ☐ c, adding 1–5 (CP 1.4 „…prin adăugarea/extragerea a 1-5 elemente”);
 * - cmps:2  I   0–20: a ± b ☐ c;
 * - cmps:3  I   0–100: a ± b ☐ c;
 * - cmps:4  II  0–100: a ± b ☐ c ± d (two sums, two differences, or one of each);
 * - cmps:5  II  0–1000: the same with hundreds;
 * - cmps:6  I   0–20: a ± b ☐ c ± d (clasa I, „compară două sume”);
 * - cmps:7  I   0–100: the same up to 100.
 *
 * The number stands on the right, or on the left in about one exercise of three („6 ☐ 3 + 4”); about one
 * in four is equal, so „=” is practised too; the other two are close (the result differs by 1–3 from the
 * number, or the two results by 1–5), so the child has to calculate. No negative result.
 */
import { rng, seedOf } from './page-kit';
import { currentVariant, vkey } from './variant';

export const MINUS = '−';

export interface CmpsSpec {
  max: number;
  /** Subtractions too. */
  sub: boolean;
  /** Two operations, one on each side. */
  two: boolean;
}

export const CMPS_SPECS: CmpsSpec[] = [
  { max: 10, sub: false, two: false },
  { max: 20, sub: true, two: false },
  { max: 100, sub: true, two: false },
  { max: 100, sub: true, two: true },
  { max: 1000, sub: true, two: true },
  { max: 20, sub: true, two: true },
  { max: 100, sub: true, two: true },
];

/** Exercises per page. */
export const CMPS_COUNT = 16;

export interface Side {
  /** „3 + 4”, „6”. */
  text: string;
  value: number;
}

export interface CmpsItem {
  left: Side;
  right: Side;
  answer: '<' | '>' | '=';
}

const int = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/** An operation with the result `r` (0 ≤ r ≤ max), its numbers at least 1 (CP: adding 1–5). */
function operation(r: number, spec: CmpsSpec, rand: () => number): Side {
  const { max } = spec;
  const big = max >= 1000;
  if (big) return noCarry(r, spec, rand);
  const sub = spec.sub && r < max && (rand() < 0.45 || r < 2);
  if (sub) {
    // a − b = r, a ≤ max, b ≥ 1
    const b = int(rand, 1, Math.max(1, Math.min(max - r, big ? 400 : max >= 100 ? 40 : 9)));
    return { text: `${r + b} ${MINUS} ${b}`, value: r };
  }
  // a + b = r, both at least 1; CP: b is 1–5
  const b = max <= 10 ? int(rand, 1, Math.min(5, r - 1)) : int(rand, 1, r - 1);
  return { text: `${r - b} + ${b}`, value: r };
}

/**
 * 0–1000, clasa a II-a: „Adunarea și scăderea în concentrul 0 – 1000, fără trecere peste ordin” (II 1.4): the digits of the
 * two numbers never carry — for a sum, each digit of the result is split in two; for a difference, each digit of the second
 * number is at most what the first one has.
 */
function noCarry(r: number, spec: CmpsSpec, rand: () => number): Side {
  const digits = String(r).padStart(3, '0').split('').map(Number);
  for (let tries = 0; tries < 50; tries++) {
    const sub = spec.sub && rand() < 0.45;
    const b = Number(digits.map((d) => (sub ? int(rand, 0, 9 - d) : int(rand, 0, d))).join(''));
    const a = sub ? r + b : r - b;
    // both numbers of two or three digits, the result kept
    if (b >= 10 && a >= 10 && a <= spec.max) return { text: sub ? `${a} ${MINUS} ${b}` : `${a} + ${b}`, value: r };
  }
  // never reached for 100 ≤ r ≤ 999 (a difference with b = 10 or 11 always fits); kept as a safe answer
  return { text: `${r} + 0`, value: r };
}

const sign = (a: number, b: number): CmpsItem['answer'] => (a < b ? '<' : a > b ? '>' : '=');

/** The exercises of a set, for the sheet's variant. */
export function cmpsLayout(n: number, variant = currentVariant()): CmpsItem[] {
  const spec = CMPS_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`cmps:${n}`, variant)));
  const lo = spec.max >= 1000 ? 100 : spec.max >= 100 ? 10 : 2;
  // 0–1000: results up to 999 (1000 itself is reached only by carrying)
  const hi = spec.max >= 1000 ? 999 : spec.max;
  // four equal, the others close by
  const equal = new Set<number>();
  while (equal.size < 4) equal.add(int(rand, 0, CMPS_COUNT - 1));
  const out: CmpsItem[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < CMPS_COUNT; i++) {
    const k = out.length;
    const r = int(rand, lo, hi);
    const spread = spec.two ? int(rand, 1, spec.max >= 1000 ? 30 : 5) : int(rand, 1, 3);
    const other = equal.has(k) ? r : Math.max(spec.two ? lo : 1, Math.min(hi, r + (rand() < 0.5 ? -spread : spread)));
    if (!spec.two && other === r && !equal.has(k)) continue;
    const a = operation(r, spec, rand);
    const b: Side = spec.two ? operation(other, spec, rand) : { text: String(other), value: other };
    // the number on the left about one time in three
    const [left, right] = !spec.two && rand() < 0.33 ? [b, a] : [a, b];
    if (spec.two && left.text === right.text) continue;
    const key = `${left.text}|${right.text}`;
    if (seen.has(key) && i < 400) continue;
    seen.add(key);
    out.push({ left, right, answer: sign(left.value, right.value) });
  }
  return out;
}
