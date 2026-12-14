import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { BRAND_NAME } from '@/lib/brand';
import type { KeySection } from './answer-key';
import { BOTTOM, H, M, SOFT, CELL_STROKE, W, adultNote, fitSize, footer, rng, seedOf, shuffle, textRoom } from './page-kit';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import { picOps } from './stiinte-draw';
import { textW } from './reading-pages';
import { currentVariant, vkey } from './variant';
import { MINUS, cnt, int, pick, range, unique, type Rand } from './mate5-data';
import { LOOK_ALIKE, OTHER_LETTERS, PROBLEMS, SOUND_WORDS, STEPS, SYL_WORDS, fixDe, lowOf } from './mix-pages';
import { FINAL_WORDS, P6_SENTENCES, lastOf, wordCount } from './p6-clr';
import { MIX_TEST_MAX, MIX_TYPES, isMathMix, isMixItem, isMixType, levelRange, relatedMixTypes, sanitizeMixTopics, type MixSubject, type MixTopic } from './mix-sets';
import { arrangeRepro, balancedLetters, cleanReproTest, placeAnswer, reproMissing, reproTotal, type ReproTest } from './repro-test';
import { ENV_QUESTIONS, POOL_STORIES, type PoolStory } from './test-data';
import { cleanTestText, noBorrow, noCarry, plainOps, storyFits, storyNumbers, storyResult, type TestText } from './test-text';

/**
 * „Test asemănător” (the test of „Fișă din poză”): the same topics as „Fișă recapitulativă” (config.mixTopics), drawn as
 * a TEST in the format of the photographed one — a header with Nume / Clasa / Data and a PUNCTAJ box (1p oficiu, 10p in
 * all), an optional short story of our own (test-data.ts) or one written for the photo (test-text.ts, config.testText),
 * then 6–10 items, each a question with three answers A, B, C to circle, exactly one right; the distractors are the
 * usual mistakes (one more or one less, the other sign, the digits swapped, the step of the sequence missed), never two
 * alike. The answers page is the key (item → letter) and the scheme of the points („Barem”).
 *
 * The sheet is the item "mix:1" with config.mixFormat = 'test'. Every item is made from its topic, its place among the
 * topic's items and the variant, so „Altă variantă” and „Variante pentru clasă” give other tests; a story written for
 * the photo keeps its numbers in every variant (its problem stays, the other items change). The numbers keep to one
 * range (the most common one of the mathematics topics) and to the programme (passing over ten only where it is taught).
 */

export const TEST_TARGET = 8;
export const TEST_MIN = 6;
export const TEST_MAX = 10;
/** Points of the items, in halves: 9 points (the tenth is „din oficiu”). */
const HALVES = 18;

export interface TestItem {
  /** The topic it practises (its type) or 'story'. */
  topic: string;
  q: string;
  pic?: string;
  options: string[];
  answer: number;
  /** How hard: 1 easy, 2 middle, 3 a problem. */
  weight: 1 | 2 | 3;
  /** Its points, in halves of a point (filled in by the plan). */
  halves: number;
  /** Its points as printed („5p”); absent: from `halves`. */
  label?: string;
  /** The title of its section, printed above it (the first item of a section of a reproduced test). */
  head?: string;
  /** The answer was not solved by our code (a reproduced test's Comunicare or environment item): the key says so. */
  unchecked?: boolean;
}

export interface TestStory {
  title: string;
  text: string;
  /** 'ai': written for the photo (config.testText); 'pool': ours. */
  source: 'ai' | 'pool';
  id?: string;
}

export interface TestPlan {
  title: string;
  story?: TestStory;
  items: TestItem[];
  /** How many items on each page. */
  pages: number[];
  /** The letters of the answers: A B C (D), or a b c (d). */
  letters: string[];
  /** The points of the whole test and the ones „din oficiu”. */
  total: number;
  oficiu: number;
  /** A reproduced test (repro-test.ts), not one from our topics. */
  repro?: boolean;
  /** Under the PUNCTAJ: how many items of the photo's test this one has, when some could not be made („9 din 10”). */
  boxNote?: string;
  /** On the answers page: the photo's items, the ones written again, the ones missing (the total is the real one). */
  keyNote?: string;
}

// ───────────────────────── choosing the answers ─────────────────────────

type Raw = Omit<TestItem, 'halves'>;
const LETTERS = ['A', 'B', 'C'];
const UPPER = ['A', 'B', 'C', 'D'];
const LOWER = ['a', 'b', 'c', 'd'];

/** Three answers, shuffled: the right one and the first two different wrong ones; null when there are not two. */
function choose(r: Rand, topic: string, q: string, right: string, wrongs: (string | null | undefined)[], weight: 1 | 2 | 3, pic?: string): Raw | null {
  const seen = new Set([right]);
  const w: string[] = [];
  for (const x of wrongs) {
    if (x === null || x === undefined || seen.has(x)) continue;
    seen.add(x);
    w.push(x);
    if (w.length === 2) break;
  }
  if (w.length < 2) return null;
  const options = shuffle([right, ...w], r);
  return { topic, q, options, answer: options.indexOf(right), weight, ...(pic ? { pic } : {}) };
}
/** Numbers as wrong answers: only those in 0…hi. */
const nw = (xs: number[], hi: number) => xs.map((x) => (Number.isInteger(x) && x >= 0 && x <= hi ? String(x) : null));
const pair = (x: number, y: number, hi: number) => (x >= 0 && y >= 0 && x <= hi && y <= hi ? `${x} și ${y}` : null);

// ───────────────────────── Matematică ─────────────────────────

type Maker = (m: MixTopic, r: Rand, level?: string) => Raw | null;

const vecini: Maker = (m, r) => {
  const R = m.range!;
  const n = int(r, 2, R - 2);
  const wrongs = shuffle([pair(n - 2, n + 2, R), pair(n, n + 1, R), pair(n - 1, n, R), R >= 100 ? pair(n - 10, n + 10, R) : null], r);
  return choose(r, 'vecini', `Vecinii numărului ${n} sunt:`, `${n - 1} și ${n + 1}`, wrongs, 1);
};

const sir: Maker = (m, r) => {
  const R = m.range!;
  const step = pick(r, STEPS[R]);
  const count = 6;
  const hi = Math.min(R, 999) - step * (count - 1);
  if (hi < 0) return null;
  const start = int(r, 0, hi);
  let terms = range(0, count - 1).map((k) => start + k * step);
  if (r() < 0.3) terms = [...terms].reverse();
  const i = int(r, 1, 3);
  const j = int(r, i + 2, count - 1);
  const [x, y] = [terms[i], terms[j]];
  const d = terms[1] - terms[0];
  const seq = terms.map((v, k) => (k === i || k === j ? '?' : String(v))).join(',  ');
  const wrongs = shuffle([pair(x - 1, y - 1, R), pair(x + 1, y + 1, R), pair(x, y + d, R), pair(x + d, y + d, R)], r);
  return choose(r, 'sir', `Ce numere lipsesc din șir?   ${seq}`, `${x} și ${y}`, wrongs, 2);
};

const lipsa: Maker = (m, r) => {
  const R = m.range!;
  const step = R >= 1000 ? 10 : 1;
  // bigger ranges ask for bigger numbers (not 1, 2, 3, ?, 5 in a test up to 100)
  const start = int(r, R >= 31 ? Math.floor(R / 10) : 0, Math.min(R, 999) - 4 * step);
  const terms = range(0, 4).map((k) => start + k * step);
  const i = int(r, 1, 3);
  const ans = terms[i];
  const far = R >= 100 ? (step === 10 ? 100 : 10) : 2;
  const wrongs = [...shuffle([ans + far, ans - far], r), ...shuffle([ans + 2 * step, ans - 2 * step, ans + 3 * step], r)];
  return choose(r, 'lipsa', `Ce număr lipsește?   ${terms.map((v, k) => (k === i ? '?' : String(v))).join(',  ')}`, String(ans), nw(wrongs, R), 1);
};

const pare: Maker = (m, r) => {
  const R = m.range!;
  const even = r() < 0.5;
  const ns = shuffle(range(1, R), r);
  const right = ns.find((x) => (x % 2 === 0) === even)!;
  const wrong = ns.filter((x) => (x % 2 === 0) !== even).slice(0, 2).map(String);
  return choose(r, 'pare', `Care număr este ${even ? 'par' : 'impar'}?`, String(right), wrong, 1);
};

const compara: Maker = (m, r) => {
  const R = m.range!;
  const a = int(r, 0, R);
  let b = r() < 0.2 ? a : r() < 0.5 ? a + int(r, -9, 9) : int(r, 0, R);
  if (b < 0 || b > R) b = int(r, 0, R);
  const right = a < b ? '<' : a > b ? '>' : '=';
  const options = ['<', '>', '='];
  return { topic: 'compara', q: `Ce semn pui în locul punctelor?   ${a}  …  ${b}`, options, answer: options.indexOf(right), weight: 1 };
};

const ordoneaza: Maker = (m, r) => {
  const R = m.range!;
  const asc = r() < 0.6;
  const v = unique(r, 4, (rr) => int(rr, 0, R), String).sort((x, y) => (asc ? x - y : y - x));
  const show = (xs: number[]) => xs.join(', ');
  const swap = (k: number) => {
    const c = [...v];
    [c[k], c[k + 1]] = [c[k + 1], c[k]];
    return show(c);
  };
  return choose(r, 'ordoneaza', `Care numere sunt ordonate ${asc ? 'crescător' : 'descrescător'}?`, show(v), shuffle([swap(1), swap(0), swap(2), show([...v].reverse())], r), 2);
};

const interval: Maker = (m, r) => {
  const R = m.range!;
  const k = int(r, 3, Math.min(6, R - 2));
  const a = int(r, 0, R - k - 1);
  const b = a + k + 1;
  return choose(r, 'interval', `Câte numere sunt mai mari decât ${a} și mai mici decât ${b}?`, String(k), shuffle(nw([k + 1, k + 2, k - 1], 99), r), 2);
};

/**
 * The usual mistakes of a sum or a difference: one more or one less first, then two, or ten for a result of two digits;
 * only answers that could be right at first sight (between `lo` and `hi`: a sum never smaller than its terms, a missing
 * term never larger than the sum).
 */
const near = (res: number, lo: number, hi: number, r: Rand) => {
  const ok = (x: number) => (Number.isInteger(x) && x >= lo && x <= hi && x !== res ? String(x) : null);
  return [...shuffle([res + 1, res - 1], r), ...shuffle([res + 2, res - 2, ...(res >= 20 ? [res + 10, res - 10] : [])], r)].map(ok);
};

const adunari: Maker = (m, r, level) => {
  const R = m.range!;
  const lo = lowOf(R);
  const plain = plainOps(R, level);
  for (let t = 0; t < 500; t++) {
    const s = int(r, Math.max(2 * lo, Math.ceil(R / 3)), R);
    const a = int(r, lo, s - lo);
    const b = s - a;
    if (plain && !noCarry(a, b)) continue;
    if (r() < 0.3) return choose(r, 'adunari', `Ce număr lipsește?   ${a} + ? = ${s}`, String(b), near(b, 0, s, r), 1);
    return choose(r, 'adunari', `Cât face?   ${a} + ${b} = ?`, String(s), near(s, Math.max(a, b), R, r), 1);
  }
  return null;
};

const scaderi: Maker = (m, r, level) => {
  const R = m.range!;
  const lo = lowOf(R);
  const plain = plainOps(R, level);
  for (let t = 0; t < 500; t++) {
    const a = int(r, Math.max(2 * lo, Math.ceil(R / 3)), R);
    const b = int(r, lo, a - lo);
    if (plain && !noBorrow(a, b)) continue;
    return choose(r, 'scaderi', `Cât face?   ${a} ${MINUS} ${b} = ?`, String(a - b), [...near(a - b, 0, a, r), String(a + b <= R ? a + b : -1)].filter((x) => x !== '-1'), 1);
  }
  return null;
};

const descompunere: Maker = (m, r) => {
  const R = m.range!;
  const n = R === 10 ? int(r, 3, 10) : int(r, 11, 20);
  const a = int(r, 1, n - 1);
  const ans = n - a;
  return choose(r, 'descompunere', `Ce număr lipsește?   ${n} = ${a} + ?`, String(ans), nw(shuffle([ans + 1, ans - 1, ans + 2, ans - 2], r), n - 1), 1);
};

const zeciunitati: Maker = (m, r) => {
  const R = m.range!;
  if (R === 20) {
    const u = int(r, 2, 9);
    const n = 10 + u;
    return choose(r, 'zeciunitati', `Numărul care are 1 zece și ${u} unități este:`, String(n), shuffle([String(u), String(10 * u + 1), String(n + 1), String(n - 1)], r), 1);
  }
  if (R === 1000) {
    const [s, z, u] = unique(r, 3, (rr) => int(rr, 1, 9), String);
    const n = 100 * s + 10 * z + u;
    return choose(r, 'zeciunitati', `Numărul care are ${s} sute, ${z} zeci și ${u} unități este:`, String(n), shuffle([String(100 * s + 10 * u + z), String(100 * z + 10 * s + u), String(100 * u + 10 * z + s)], r), 1);
  }
  const zMax = R === 31 ? 2 : 9;
  const z = int(r, 2, zMax);
  const u = int(r, 2, 9);
  const n = 10 * z + u;
  const swapped = 10 * u + z;
  return choose(r, 'zeciunitati', `Numărul care are ${z} zeci și ${u} unități este:`, String(n), [u !== z ? String(swapped) : null, ...shuffle([String(n + 10), String(n - 10), String(z + u)], r)], 1);
};

const axa: Maker = (m, r) => {
  const R = m.range!;
  const n = int(r, 2, R - 2);
  const right = r() < 0.5;
  const ans = right ? n + 1 : n - 1;
  return choose(r, 'axa', `Pe axa numerelor, ce număr este imediat la ${right ? 'dreapta' : 'stânga'} lui ${n}?`, String(ans), nw([right ? n - 1 : n + 1, ...shuffle([right ? n + 2 : n - 2, right ? n + 10 : n - 10], r)], R), 1);
};

/** A problem of one operation: the result, one more or less, and the other operation's result (the sign mistaken). */
function problemItem(r: Rand, topic: string, q: string, a: number, b: number, op: '+' | '−', R: number): Raw | null {
  const res = op === '+' ? a + b : a - b;
  const other = op === '+' ? a - b : a + b;
  return choose(r, topic, q, String(res), [...nw([other], Math.max(R, other)), ...nw(shuffle([res + 1, res - 1, res + 10, res - 10], r), Math.max(R, res + 1))], 3);
}

const probleme: Maker = (m, r, level) => {
  const R = m.range!;
  const lo = lowOf(R);
  const plain = plainOps(R, level);
  const pool = PROBLEMS.filter((p) => (R >= 1000 ? p.big : true));
  const p = pick(r, pool);
  for (let t = 0; t < 1000; t++) {
    let a: number, b: number;
    if (p.op === '+') {
      const s = int(r, Math.max(2 * lo, 5), R);
      a = int(r, Math.max(lo, 2), s - Math.max(lo, 2));
      b = s - a;
      if (plain && !noCarry(a, b)) continue;
    } else {
      a = int(r, Math.max(2 * lo, 5), R);
      b = int(r, Math.max(lo, 2), a - 2);
      if (plain && !noBorrow(a, b)) continue;
    }
    if (a === b) continue;
    const text = fixDe(p.text.replace('{a}', String(a)).replace('{b}', String(b)), a, b);
    return problemItem(r, 'probleme', `${text} ${p.q}`, a, b, p.op === '+' ? '+' : '−', R);
  }
  return null;
};

// ───────────────────────── Comunicare ─────────────────────────

const lower = (s: string) => s.toLocaleLowerCase('ro');
const others = (r: Rand, not: string[], k: number) => shuffle(OTHER_LETTERS.filter((l) => !not.includes(l)), r).slice(0, k);
/** Three numbers in a row with `n` among them, from 1. */
const around = (r: Rand, n: number) => {
  const first = Math.max(1, n - int(r, 0, 2));
  return range(first, first + 2).filter((x) => x !== n).map(String);
};
/** The word that starts with L and two that do not. */
function wordWith(r: Rand, topic: string, L: string, kind: 'sunetul' | 'litera'): Raw | null {
  const yes = SOUND_WORDS.filter((w) => w.initial === L);
  if (!yes.length) return null;
  const w = pick(r, yes);
  const no = shuffle(SOUND_WORDS.filter((x) => x.initial !== L && x.word.length <= 9), r).map((x) => x.word);
  return choose(r, topic, `Care cuvânt începe cu ${kind} ${L}?`, w.word, no, 1);
}

const sunetinitial: Maker = (m, r) => {
  if (m.letter && r() < 0.6) {
    const it = wordWith(r, 'sunetinitial', m.letter, 'sunetul');
    if (it) return it;
  }
  const w = pick(r, SOUND_WORDS);
  return choose(r, 'sunetinitial', `Cu ce sunet începe cuvântul „${w.word}”?`, w.initial, others(r, [w.initial], 2), 1, w.picture);
};

const sunetfinal: Maker = (_m, r) => {
  const w = pick(r, FINAL_WORDS);
  const last = lastOf(w);
  return choose(r, 'sunetfinal', `Cu ce sunet se termină cuvântul „${w.word}”?`, last, [w.initial !== last ? w.initial : null, ...others(r, [last, w.initial], 2)], 1, w.picture);
};

const silabe: Maker = (_m, r) => {
  const w = pick(r, SYL_WORDS);
  const n = w.syllables.length;
  return choose(r, 'silabe', `Câte silabe are cuvântul „${w.word}”?`, String(n), around(r, n), 1, w.picture);
};

const litera: Maker = (m, r) => {
  const L = m.letter!;
  if (r() < 0.5) {
    const it = wordWith(r, 'litera', L, 'litera');
    if (it) return it;
  }
  const look = Array.from(new Set([...(LOOK_ALIKE[L] ?? '')].filter((c) => c !== L)));
  const wrong = [...shuffle(look, r), ...others(r, [L, ...look], 2)].map(lower);
  return choose(r, 'litera', `Care este litera ${L} mică de tipar?`, lower(L), wrong, 1);
};

const propozitie: Maker = (_m, r) => {
  const [, s] = pick(r, P6_SENTENCES);
  const n = wordCount(s);
  return choose(r, 'propozitie', `Câte cuvinte are propoziția „${s}”?`, String(n), around(r, n), 1);
};

// ───────────────────────── Explorarea mediului ─────────────────────────

/** The k-th question of the topic's list, in the variant's order (no question twice on a test). */
function env(topic: keyof typeof ENV_QUESTIONS, k: number, variant: number, r: Rand): Raw | null {
  const list = shuffle(ENV_QUESTIONS[topic], rng(seedOf(vkey(`test:${topic}:order`, variant))));
  if (k >= list.length) return null;
  const qn = list[k];
  return choose(r, topic, qn[0], qn[1], [qn[2], qn[3]], 1);
}

const MAKERS: Record<string, Maker> = {
  vecini, sir, lipsa, pare, compara, ordoneaza, interval, adunari, scaderi, descompunere, zeciunitati, axa, probleme,
  sunetinitial, sunetfinal, silabe, litera, propozitie,
};

/** The k-th item of a topic in a variant (null when the topic has no more). */
export function topicItem(m: MixTopic, k: number, variant: number, level?: string): Raw | null {
  const r = rng(seedOf(vkey(`test:${m.t}:${m.range ?? ''}:${m.letter ?? ''}:${k}`, variant)));
  if (m.t in ENV_QUESTIONS) return env(m.t as keyof typeof ENV_QUESTIONS, k, variant, r);
  const make = MAKERS[m.t];
  if (!make) return null;
  for (let t = 0; t < 20; t++) {
    const it = make(m, r, level);
    if (it) return it;
  }
  return null;
}

// ───────────────────────── the story ─────────────────────────

/** The range of the mathematics topics: the most common one (a tie: the smaller), or none without them. */
export function testRange(topics: MixTopic[]): number | undefined {
  const ranges = topics.filter((m) => isMathMix(m.t) && m.range).map((m) => m.range!);
  if (!ranges.length) return undefined;
  const count = new Map<number, number>();
  for (const x of ranges) count.set(x, (count.get(x) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
}

/** A story of the pool with its numbers, for a variant. */
export function poolStory(variant: number, R: number | undefined, level?: string): { story: PoolStory; a: number; b: number; text: string } {
  const r = rng(seedOf(vkey('test:story', variant)));
  const story = pick(r, POOL_STORIES);
  const { a, b } = storyNumbers(r, R ?? Math.min(20, levelRange(level)), story.op, level, story.max ?? 100);
  const text = story.text.replace('{a}', cnt(a, story.nounA)).replace('{b}', cnt(b, story.nounB ?? story.nounA));
  return { story, a, b, text };
}

/** The story of the test and its items: the photo's story when it fits the range, else one of ours; none when unticked. */
function storyPart(config: Pick<WorksheetConfig, 'testText' | 'mixStory' | 'curriculumLevel'>, R: number | undefined, variant: number): { story?: TestStory; items: Raw[] } {
  if (config.mixStory === false) return { items: [] };
  const level = config.curriculumLevel;
  const r = rng(seedOf(vkey('test:story-items', variant)));
  const own: TestText | null = cleanTestText(config.testText);
  if (own && R && storyFits(own, R, level)) {
    const item = problemItem(r, 'story', own.question, own.a, own.b, own.op, R);
    if (item && storyResult(own) >= 0) return { story: { title: own.title, text: own.text, source: 'ai' }, items: [item] };
  }
  const { story, a, b, text } = poolStory(variant, R, level);
  const [q, right, w1, w2] = story.about;
  const items: Raw[] = [choose(r, 'story', q, right, [w1, w2], 1)!];
  if (R) {
    const it = problemItem(r, 'story', story.q, a, b, story.op, R);
    if (it) items.push(it);
  }
  return { story: { title: story.title, text, source: 'pool', id: story.id }, items };
}

// ───────────────────────── the points ─────────────────────────

/** 9 points in halves over the items, each 0,5p–1,5p: the harder ones more. */
export function spreadPoints(weights: number[]): number[] {
  const h = weights.map(() => 2);
  const order = weights.map((w, i) => ({ w, i }));
  const hardFirst = [...order].sort((x, y) => y.w - x.w || x.i - y.i);
  const easyFirst = [...order].sort((x, y) => x.w - y.w || y.i - x.i);
  let total = 2 * h.length;
  for (let pass = 0; total < HALVES && pass < 3; pass++) {
    for (const { w, i } of hardFirst) {
      if (total >= HALVES) break;
      if (h[i] < 3 && (pass > 0 || w > 1)) {
        h[i]++;
        total++;
      }
    }
  }
  for (let pass = 0; total > HALVES && pass < 3; pass++) {
    for (const { w, i } of easyFirst) {
      if (total <= HALVES) break;
      if (h[i] > 1 && (pass > 0 || w < 3)) {
        h[i]--;
        total--;
      }
    }
  }
  return h;
}

/** „0,5p”, „1p”, „1,5p”. */
export const points = (halves: number) => `${Math.floor(halves / 2)}${halves % 2 ? ',5' : ''}p`;

// ───────────────────────── drawing ─────────────────────────

const X0 = M;
const WIDTH = W - 2 * M;
const Q = 4.2;
const OPT = 4.4;
const PILL = 10;
const LINE = 6;
const STORY_SIZE = 4.2;
const STORY_LINE = 6.3;
const PIC = 15;
const TOP1 = M + 41;
const TOP2 = M + 24;
const GAP = 4;
const NUM_W = 7;
const PTS_W = 15;
/** The title of a section („Standard”, „Excelență”) above its first item. */
const HEAD = 10;

/** The drawings of an equality (■ ▲ ●): the font has none, so they are drawn as shapes, as wide as a capital letter. */
const SYMBOL = /[■▲●]/;
const measured = (text: string) => text.replace(/[■▲●]/g, 'M');
const room = (text: string, size: number) => textRoom(measured(text), size);

/** A line of text with the drawings in it: the words as text, each ■ ▲ ● as a shape on the baseline. */
function richText(ops: DrawOp[], text: string, x: number, y: number, size: number): void {
  if (!SYMBOL.test(text)) {
    ops.push({ t: 'text', x, y, text, size, fill: INK, weight: 'bold' });
    return;
  }
  const s = size * 0.72;
  for (const part of text.split(/([■▲●])/)) {
    if (!part) continue;
    if (part === '■') ops.push({ t: 'rect', x: x + size * 0.08, y: y - s, w: s, h: s, fill: INK });
    else if (part === '▲') ops.push({ t: 'polygon', points: [{ x: x + size * 0.05, y }, { x: x + size * 0.05 + s, y }, { x: x + size * 0.05 + s / 2, y: y - s }], fill: INK });
    else if (part === '●') ops.push({ t: 'circle', cx: x + size * 0.08 + s / 2, cy: y - s / 2, r: s / 2, fill: INK });
    else ops.push({ t: 'text', x, y, text: part, size, fill: INK, weight: 'bold' });
    // the measured width of Nunito Bold (textRoom's estimate is wider: gaps around the drawings)
    x += SYMBOL.test(part) ? size * 0.88 : textW(part, size);
  }
}

/** Words in lines no wider than `room` at `size` (never smaller: as many lines as needed). */
function lines(text: string, size: number, width: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || room(next, size) <= width) cur = next;
    else {
      out.push(cur);
      cur = word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

interface OptionShape {
  /** Answers on a row (all of them, or two by two). */
  cols: number;
  pillW: number;
}
/** The answers in one row, or two by two (four answers), or one under another when they are too long. */
function optionShape(it: Pick<TestItem, 'options' | 'pic'>): OptionShape {
  const n = it.options.length;
  const width = WIDTH - NUM_W - (it.pic ? PIC + 4 : 0);
  const need = Math.max(...it.options.map((o) => room(o, OPT))) + 15;
  const cell = (cols: number) => (width - (cols - 1) * 5) / cols;
  if (need <= cell(n)) return { cols: n, pillW: Math.min(cell(n), Math.max(34, need + 6)) };
  if (n === 4 && need <= cell(2)) return { cols: 2, pillW: Math.min(cell(2), Math.max(34, need + 6)) };
  return { cols: 1, pillW: Math.min(width, need + 6) };
}
const shapeHeight = (shape: OptionShape, n: number) => {
  const rows = Math.ceil(n / shape.cols);
  return rows * PILL + (rows - 1) * 2.5;
};

function itemHeight(it: TestItem): number {
  const qLines = lines(it.q, Q, WIDTH - NUM_W - PTS_W).length;
  const opts = shapeHeight(optionShape(it), it.options.length);
  return (it.head ? HEAD : 0) + qLines * LINE + 2 + Math.max(opts, it.pic ? PIC : 0);
}

function storyHeight(story: TestStory): number {
  return 4 + 6.5 + lines(story.text, STORY_SIZE, WIDTH - 10).length * STORY_LINE + 2.5;
}

const stack = (hs: number[]) => hs.reduce((a, b) => a + b, 0) + GAP * Math.max(0, hs.length - 1);

/** How many items on each page: one page if they fit, else two (cut where page 1 is full). */
function split(items: TestItem[], story?: TestStory): number[] | null {
  const hs = items.map(itemHeight);
  const room1 = BOTTOM - TOP1 - (story ? storyHeight(story) + GAP + 2 : 0);
  if (stack(hs) <= room1) return [items.length];
  let k = 0;
  while (k < hs.length && stack(hs.slice(0, k + 1)) <= room1) k++;
  if (k === 0 || stack(hs.slice(k)) > BOTTOM - TOP2) return null;
  return [k, items.length - k];
}

/** A reproduced test keeps every item: as many pages as it takes, each filled in order. */
function splitMany(items: TestItem[], story?: TestStory): number[] {
  const hs = items.map(itemHeight);
  const pages: number[] = [];
  let room = BOTTOM - TOP1 - (story ? storyHeight(story) + GAP + 2 : 0);
  let k = 0;
  while (k < hs.length) {
    let n = 0;
    while (k + n < hs.length && stack(hs.slice(k, k + n + 1)) <= room) n++;
    // an item taller than a page still gets one
    n = Math.max(1, n);
    pages.push(n);
    k += n;
    room = BOTTOM - TOP2;
  }
  return pages;
}

// ───────────────────────── the plan ─────────────────────────

const LEVEL_LONG: Record<string, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a', III: 'clasa a III-a', IV: 'clasa a IV-a' };

/** The subject of the test from the subjects of its questions: only what is really on it. */
export function subjectTitle(subjects: Set<MixSubject>): string {
  const has = (x: MixSubject) => subjects.has(x);
  if (!subjects.size) return '';
  if (has('clr')) return subjects.size === 1 ? 'Comunicare în limba română' : '';
  if (has('mate') && has('mem')) return 'Matematică și explorarea mediului';
  return has('mate') ? 'Matematică' : 'Explorarea mediului';
}

/** „Test — Matematică, clasa I”: the subject of the topics given (the items' topics when the plan is known). */
export function testTitle(topics: Pick<MixTopic, 't'>[], level?: string, subject?: string): string {
  const name = subject ?? subjectTitle(new Set(topics.filter((m) => isMixType(m.t)).map((m) => MIX_TYPES[m.t].subject)));
  const parts = [name, level && LEVEL_LONG[level]].filter(Boolean);
  return parts.length ? `Test — ${parts.join(', ')}` : 'Test';
}

export const isTestConfig = (config: Pick<WorksheetConfig, 'mixFormat'>) => config.mixFormat === 'test';

type PlanConfig = Pick<WorksheetConfig, 'mixTopics' | 'curriculumLevel' | 'mixFormat' | 'mixStory' | 'testText'> & Partial<Pick<WorksheetConfig, 'reproTest'>>;

/** The types that can fill a test beside the chosen ones: the same subjects, with the test's range, made by our code. */
function fillers(topics: MixTopic[], R: number | undefined): MixTopic[] {
  return relatedMixTypes(topics)
    .filter((t) => t !== 'litera' && !topics.some((m) => m.t === t))
    .map((t): MixTopic | null => {
      const ranges = MIX_TYPES[t].ranges;
      if (!ranges) return { t };
      return R && ranges.includes(R) ? { t, range: R } : null;
    })
    .filter((m): m is MixTopic => !!m);
}

/**
 * The items of the test before the points: the story's, then one for each topic in their order, then — while the test
 * is short — one of each related type of the same subjects (a test does not ask the same thing twice while it has
 * something else to ask), and only then more of the topics; `n` in all (or fewer).
 */
function itemsOf(config: PlanConfig, n: number, variant: number): { story?: TestStory; items: Raw[]; title: string } {
  const level = config.curriculumLevel;
  // one range for every mathematics topic (the sheet never mixes ranges)
  const raw = sanitizeMixTopics(config.mixTopics, level, MIX_TEST_MAX);
  const R = testRange(raw);
  const topics = raw.map((m) => (isMathMix(m.t) && R ? { ...m, range: MIX_TYPES[m.t].ranges!.find((x) => x >= R) ?? m.range } : m));
  const { story, items: storyItems } = storyPart(config, R, variant);
  const seen = new Set(storyItems.map((i) => i.q));
  let total = storyItems.length;
  /** The k-th item of a topic not asked yet, or null. */
  const take = (m: MixTopic, k: number): Raw | null => {
    for (let t = 0; t < 6; t++) {
      const it = topicItem(m, k + 10 * t, variant, level);
      if (!it) return null;
      // no question twice, no picture (word) twice, no problem told twice with other numbers
      const keys = [it.q, it.pic ? `pic:${it.pic}` : '', it.topic === 'probleme' ? it.q.replace(/\d+/g, '#') : ''].filter(Boolean);
      if (keys.some((x) => seen.has(x))) continue;
      keys.forEach((x) => seen.add(x));
      total++;
      return it;
    }
    return null;
  };
  const per: Raw[][] = topics.map(() => []);
  // every topic gets its question first (the story's questions do not push one out)
  topics.forEach((m, ti) => {
    const it = take(m, 0);
    if (it) per[ti].push(it);
  });
  // then other types of the same subjects, in a seeded order, one each
  const extra: Raw[] = [];
  const pool = shuffle(fillers(topics, R), rng(seedOf(vkey('test:fill', variant))));
  for (const m of pool) {
    if (total >= n) break;
    const it = take(m, 0);
    if (it) extra.push(it);
  }
  // only then more of the topics
  for (let k = 1; total < n && k < 5; k++) {
    topics.forEach((m, ti) => {
      if (total >= n) return;
      const it = take(m, k);
      if (it) per[ti].push(it);
    });
  }
  const items = [...storyItems, ...per.flat(), ...extra];
  // the title from what is on the test: a story's problem is mathematics
  const subjects = new Set<MixSubject>(items.filter((i) => isMixType(i.topic)).map((i) => MIX_TYPES[i.topic as MixTopic['t']].subject));
  if (R && storyItems.length > 1) subjects.add('mate');
  return { story, items, title: testTitle([], level, subjectTitle(subjects)) };
}

/** The right answers spread over the letters: as even as can be, never three alike in a row (seeded by the variant). */
function balance(items: Raw[], variant: number): Raw[] {
  const r = rng(seedOf(vkey('test:letters', variant)));
  const at = balancedLetters(items.map((it) => it.options.length), Math.floor(r() * 2 ** 31));
  return items.map((it, i) => {
    const placed = placeAnswer({ options: it.options, correct: it.answer }, at[i], r);
    return { ...it, options: placed.options, answer: placed.correct };
  });
}

/**
 * What the sheet says when the photo's test could not be made whole: the total stays the real sum of the points, and
 * the PUNCTAJ says of how many items („9 din 10 itemi ai probei”); the answers page says how many were written again.
 */
export function reproNotes(test: ReproTest): Pick<TestPlan, 'boxNote' | 'keyNote'> {
  const N = test.sourceCount;
  if (!N) return {};
  const K = test.items.length, R = test.repaired ?? 0, missing = reproMissing(test);
  if (!missing && !R) return {};
  const keyNote = `Proba din poză are ${N} itemi; aici sunt ${K}${R ? `, dintre care ${R} refăcuți la verificare` : ''}${missing ? `; ${missing === 1 ? 'unul nu a putut fi refăcut' : `${missing} nu au putut fi refăcuți`}, deci totalul este ${reproTotal(test)}p` : ''}.`;
  return { ...(missing ? { boxNote: `(${K} din ${N} itemi ai probei)` } : {}), keyNote };
}

/** The plan of a reproduced test: its sections, its points and letters as on the photo, the answers in our order. */
export function reproPlan(test: ReproTest, variant: number): TestPlan {
  const items = arrangeRepro(test, variant);
  const full: TestItem[] = items.map((it, i) => {
    const sec = test.sections[it.section];
    const first = i === 0 || items[i - 1].section !== it.section;
    const head = first && sec.title ? `${sec.title}` : undefined;
    return {
      topic: it.type || 'repro', q: it.question, options: it.options, answer: it.correct, weight: 1, halves: 2 * it.points, label: `${it.points}p`,
      ...(head ? { head } : {}), ...(it.check !== 'code' ? { unchecked: true } : {}),
    };
  });
  const story = test.story ? { title: test.story.title, text: test.story.text, source: 'ai' as const } : undefined;
  const pages = splitMany(full, story);
  return {
    title: testTitle([], test.level, test.subject), ...(story ? { story } : {}), items: full, pages,
    letters: test.letterStyle === 'lower' ? LOWER : UPPER, total: reproTotal(test), oficiu: test.oficiu, repro: true, ...reproNotes(test),
  };
}

/** The test of a configuration in a variant: its story, its items with their points and its pages. */
export function testPlan(config: PlanConfig, variant = currentVariant()): TestPlan {
  // „Test reprodus”: the photographed test written new and checked (repro-test.ts), checked again here
  const repro = config.reproTest ? cleanReproTest(config.reproTest, config.curriculumLevel) : null;
  if (repro) return reproPlan(repro, variant);
  // as many items as fit on one page (at least six, eight if they fit); else eight on two pages
  let best: TestPlan | null = null;
  // one item per topic at least: a test of nine or ten topics keeps them all, on two pages
  const topics = Math.min(MIX_TEST_MAX, config.mixTopics?.length ?? 0);
  const floor = Math.max(TEST_MIN, topics);
  const planOf = (n: number): { plan: TestPlan; fits: boolean; asked: boolean } => {
    const { story, items: raw, title } = itemsOf(config, n, variant);
    const items = balance(raw, variant);
    const halves = spreadPoints(items.map((i) => i.weight));
    const full = items.map((it, i) => ({ ...it, halves: halves[i] }));
    const pages = split(full, story);
    return { plan: { title, story, items: full, pages: pages ?? [full.length], letters: LETTERS, total: 10, oficiu: 1 }, fits: !!pages, asked: items.length >= n };
  };
  for (let n = Math.max(TEST_TARGET, topics); n >= floor; n--) {
    const { plan, fits, asked } = planOf(n);
    if (!best) best = plan;
    if (fits && plan.pages.length === 1) {
      best = plan;
      break;
    }
    if (!asked) break;
  }
  // then fill the pages it takes: more questions while they still fit on as many pages (a test, not half a page of air);
  // at most TEST_FILL_MAX, so every question keeps at least half a point
  const pagesUsed = best!.pages.length;
  for (let n = best!.items.length + 1; n <= TEST_FILL_MAX; n++) {
    const { plan, fits, asked } = planOf(n);
    if (!asked || !fits || plan.pages.length > pagesUsed) break;
    best = plan;
  }
  return best!;
}

/** The most questions on a test: 18 half points share the 9 points (1 is „oficiu”). */
export const TEST_FILL_MAX = 14;

function header(ops: DrawOp[], config: WorksheetConfig, plan: TestPlan, title: string, first: boolean): void {
  const room = WIDTH - 30;
  const size = Math.max(4, Math.min(6.5, (6.5 * room) / Math.max(1, textRoom(title, 6.5) * 1.04)));
  ops.push({ t: 'text', x: X0, y: M + 6.5, text: title, size, fill: INK, weight: 'bold' });
  ops.push({ t: 'text', x: W - M, y: M + 6, text: BRAND_NAME, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
  if (!first) {
    ops.push({ t: 'line', x1: M, y1: M + 11, x2: W - M, y2: M + 11, stroke: ACCENT, strokeWidth: 0.6 });
    ops.push({ t: 'text', x: X0, y: M + 18, text: 'Continuare: încercuiește litera răspunsului corect.', size: 4.2, fill: INK, weight: 'bold' });
    return;
  }
  const name = config.childName?.trim() || '____________________';
  ops.push({ t: 'text', x: X0, y: M + 14.5, text: `Nume: ${name}      Clasa: ________      Data: ____________`, size: 3.8, fill: '#334155' });
  ops.push({ t: 'line', x1: M, y1: M + 18.5, x2: W - M, y2: M + 18.5, stroke: ACCENT, strokeWidth: 0.6 });
  // PUNCTAJ: the box the teacher fills in (the points „din oficiu” only when the test has them)
  const notes = [plan.oficiu ? `(${plan.oficiu}p oficiu)` : '', plan.boxNote ?? ''].filter(Boolean);
  const bw = 44, bh = 13 + 4 * Math.max(1, notes.length), bx = W - M - bw, by = M + 21;
  ops.push({ t: 'rect', x: bx, y: by, w: bw, h: bh, rx: 2, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: bx + bw / 2, y: by + 5, text: 'PUNCTAJ', size: 3.6, fill: INK, weight: 'bold', align: 'center' });
  ops.push({ t: 'text', x: bx + bw / 2, y: by + (notes.length ? 11 : 12), text: `______ / ${plan.total}p`, size: 4, fill: INK, weight: 'bold', align: 'center' });
  notes.forEach((t, i) => ops.push({ t: 'text', x: bx + bw / 2, y: by + 15.2 + 4 * i, text: t, size: fitSize(t, 3, bw - 3), fill: MUTED, align: 'center' }));
  const n = Math.max(...plan.items.map((it) => it.options.length));
  const letters = plan.letters.slice(0, n);
  const ins = lines(`Citește cu atenție fiecare cerință. Încercuiește litera răspunsului corect: ${letters.slice(0, -1).join(', ')} sau ${letters[letters.length - 1]}.`, 4.4, WIDTH - bw - 6);
  ins.forEach((l, i) => ops.push({ t: 'text', x: X0, y: M + 26.5 + i * 6, text: l, size: 4.4, fill: INK, weight: 'bold' }));
}

function drawStory(ops: DrawOp[], story: TestStory, y: number): number {
  const h = storyHeight(story);
  ops.push({ t: 'rect', x: X0, y, w: WIDTH, h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
  ops.push({ t: 'text', x: W / 2, y: y + 8, text: story.title, size: fitSize(story.title, 4.8, WIDTH - 10), fill: INK, weight: 'bold', align: 'center' });
  lines(story.text, STORY_SIZE, WIDTH - 10).forEach((l, i) => ops.push({ t: 'text', x: X0 + 5, y: y + 10.5 + 4.6 + i * STORY_LINE, text: l, size: STORY_SIZE, fill: INK }));
  return h;
}

function pill(ops: DrawOp[], letter: string, text: string, x: number, y: number, w: number): void {
  ops.push({ t: 'rect', x, y, w, h: PILL, rx: PILL / 2, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.45 });
  ops.push({ t: 'circle', cx: x + 5.2, cy: y + PILL / 2, r: 3.7, fill: '#FFF7ED', stroke: ACCENT, strokeWidth: 0.45 });
  ops.push({ t: 'text', x: x + 5.2, y: y + PILL / 2 + 1.5, text: letter, size: 4.2, fill: INK, weight: 'bold', align: 'center' });
  richText(ops, text, x + 11, y + PILL / 2 + 1.55, OPT);
}

function drawItem(ops: DrawOp[], it: TestItem, n: number, y: number, letters: string[]): void {
  if (it.head) {
    ops.push({ t: 'text', x: X0, y: y + 5, text: it.head, size: 4.6, fill: ACCENT, weight: 'bold' });
    ops.push({ t: 'line', x1: X0, y1: y + 7, x2: W - M, y2: y + 7, stroke: ACCENT, strokeWidth: 0.4 });
    y += HEAD;
  }
  const qs = lines(it.q, Q, WIDTH - NUM_W - PTS_W);
  ops.push({ t: 'text', x: X0, y: y + 4.4, text: `${n}.`, size: Q, fill: INK, weight: 'bold' });
  qs.forEach((l, i) => richText(ops, l, X0 + NUM_W, y + 4.4 + i * LINE, Q));
  ops.push({ t: 'text', x: W - M, y: y + 4.4, text: `(${it.label ?? points(it.halves)})`, size: 3.6, fill: MUTED, weight: 'bold', align: 'right' });
  const top = y + qs.length * LINE + 2;
  let x = X0 + NUM_W;
  const shape = optionShape(it);
  const optsH = shapeHeight(shape, it.options.length);
  if (it.pic) {
    const s = Math.min(PIC, Math.max(optsH, 12));
    ops.push(...picOps(it.pic, x + PIC / 2, top + Math.max(optsH, PIC) / 2, s));
    x += PIC + 4;
  }
  const oy = top + (it.pic ? Math.max(0, (PIC - optsH) / 2) : 0);
  it.options.forEach((o, k) => {
    const col = k % shape.cols, row = Math.floor(k / shape.cols);
    pill(ops, letters[k], o, x + col * (shape.pillW + 5), oy + row * (PILL + 2.5), shape.pillW);
  });
}

const NOTE = 'Pentru adult: citiți textul împreună dacă elevul nu citește încă singur. Răspunsurile și baremul sunt pe pagina de răspunsuri.';

/** The pages of the test (null for another item or format; none without topics). */
export function buildTestPages(config: WorksheetConfig, item: string, tier: Tier): PageOps[] | null {
  if (!isMixItem(item) || !isTestConfig(config)) return null;
  const plan = testPlan(config);
  if (!plan.items.length) return [];
  let at = 0;
  return plan.pages.map((count, p) => {
    const ops: DrawOp[] = [];
    header(ops, config, plan, p ? `${plan.title}, continuare` : plan.title, p === 0);
    let y = p === 0 ? TOP1 : TOP2;
    if (p === 0 && plan.story) y += drawStory(ops, plan.story, y) + GAP + 2;
    const items = plan.items.slice(at, at + count);
    const hs = items.map(itemHeight);
    const spare = Math.max(0, BOTTOM - y - stack(hs));
    const gap = GAP + Math.min(9, spare / Math.max(1, items.length));
    items.forEach((it, i) => {
      if ((i || p === 0) && !it.head) ops.push({ t: 'line', x1: M, y1: y - gap / 2 + 0.5, x2: W - M, y2: y - gap / 2 + 0.5, stroke: CELL_STROKE, strokeWidth: 0.3 });
      drawItem(ops, it, at + i + 1, y, plan.letters);
      y += hs[i] + gap;
    });
    at += count;
    adultNote(ops, NOTE);
    if (plan.pages.length > 1) ops.push({ t: 'text', x: W / 2, y: H - M + 2, text: `Pagina ${p + 1} din ${plan.pages.length}`, size: 3, fill: MUTED, align: 'center' });
    footer(ops, tier);
    return { width: W, height: H, ops };
  });
}

/** What the answers page says of the answers our code did not solve (a reproduced test's items without a calculation). */
export const CHECK_NOTE = 'Verificați răspunsurile înainte de notare.';

/**
 * The answers page: item → letter (and the answer), its points; then the points „din oficiu” (when the test has them)
 * and the total. The items our code could not solve are marked with * and the note asks the teacher to check them.
 */
export function testKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isMixItem(item) || !isTestConfig(config)) return null;
  const plan = testPlan(config);
  if (!plan.items.length) return null;
  const entries = plan.items.map((it, i) => `${i + 1}. ${plan.letters[it.answer]} (${it.options[it.answer]}) — ${it.label ?? points(it.halves)}${it.unchecked ? ' *' : ''}`);
  if (plan.repro) {
    if (plan.oficiu) entries.push(`Barem: ${plan.oficiu}p oficiu`);
    entries.push(`Total: ${plan.total}p`);
  } else entries.push('Barem: 1p oficiu', `Total: ${points(HALVES + 2)}`);
  const unchecked = plan.items.some((it) => it.unchecked);
  if (plan.keyNote) entries.push(plan.keyNote);
  if (unchecked) entries.push(`* ${CHECK_NOTE}`);
  return { title: `${plan.title}: răspunsuri și barem`, entries, perLine: unchecked || plan.keyNote ? 1 : 2 };
}
