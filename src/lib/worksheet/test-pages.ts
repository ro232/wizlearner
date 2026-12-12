import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { BRAND_NAME } from '@/lib/brand';
import type { KeySection } from './answer-key';
import { BOTTOM, H, M, SOFT, CELL_STROKE, W, adultNote, fitSize, footer, rng, seedOf, shuffle, textRoom } from './page-kit';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import { picOps } from './stiinte-draw';
import { currentVariant, vkey } from './variant';
import { MINUS, cnt, int, pick, range, unique, type Rand } from './mate5-data';
import { LOOK_ALIKE, OTHER_LETTERS, PROBLEMS, SOUND_WORDS, STEPS, SYL_WORDS, fixDe, lowOf } from './mix-pages';
import { FINAL_WORDS, P6_SENTENCES, lastOf, wordCount } from './p6-clr';
import { MIX_TEST_MAX, MIX_TYPES, isMathMix, isMixItem, levelRange, sanitizeMixTopics, type MixTopic } from './mix-sets';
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
}

// ───────────────────────── choosing the answers ─────────────────────────

type Raw = Omit<TestItem, 'halves'>;
const LETTERS = ['A', 'B', 'C'];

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

/** One more, one less, ten more, ten less: the usual mistakes of a sum or a difference. */
const near = (res: number, R: number, r: Rand) => nw(shuffle([res + 1, res - 1, ...(res >= 10 || R >= 20 ? [res + 10, res - 10] : [res + 2, res - 2])], r), R);

const adunari: Maker = (m, r, level) => {
  const R = m.range!;
  const lo = lowOf(R);
  const plain = plainOps(R, level);
  for (let t = 0; t < 500; t++) {
    const s = int(r, Math.max(2 * lo, Math.ceil(R / 3)), R);
    const a = int(r, lo, s - lo);
    const b = s - a;
    if (plain && !noCarry(a, b)) continue;
    if (r() < 0.3) return choose(r, 'adunari', `Ce număr lipsește?   ${a} + ? = ${s}`, String(b), near(b, R, r), 1);
    return choose(r, 'adunari', `Cât face?   ${a} + ${b} = ?`, String(s), near(s, R, r), 1);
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
    return choose(r, 'scaderi', `Cât face?   ${a} ${MINUS} ${b} = ?`, String(a - b), [...near(a - b, R, r), String(a + b <= R ? a + b : -1)].filter((x) => x !== '-1'), 1);
  }
  return null;
};

const descompunere: Maker = (m, r) => {
  const R = m.range!;
  const n = R === 10 ? int(r, 3, 10) : int(r, 11, 20);
  const a = int(r, 1, n - 1);
  const ans = n - a;
  return choose(r, 'descompunere', `Ce număr lipsește?   ${n} = ${a} + ?`, String(ans), nw(shuffle([ans + 1, ans - 1, n], r), R), 1);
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

// ───────────────────────── the plan ─────────────────────────

const LEVEL_LONG: Record<string, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a', III: 'clasa a III-a', IV: 'clasa a IV-a' };

export function testTitle(topics: MixTopic[], level?: string): string {
  const subjects = new Set(topics.map((m) => MIX_TYPES[m.t].subject));
  const subject = subjects.size && !subjects.has('clr') ? 'Matematică și explorarea mediului' : subjects.size === 1 && subjects.has('clr') ? 'Comunicare în limba română' : '';
  const parts = [subject, level && LEVEL_LONG[level]].filter(Boolean);
  return parts.length ? `Test — ${parts.join(', ')}` : 'Test';
}

export const isTestConfig = (config: Pick<WorksheetConfig, 'mixFormat'>) => config.mixFormat === 'test';

type PlanConfig = Pick<WorksheetConfig, 'mixTopics' | 'curriculumLevel' | 'mixFormat' | 'mixStory' | 'testText'>;

/** The items of the test before the points: the story's, then the topics' in their order, `n` in all (or fewer). */
function itemsOf(config: PlanConfig, n: number, variant: number): { story?: TestStory; items: Raw[]; title: string } {
  const level = config.curriculumLevel;
  // one range for every mathematics topic (the sheet never mixes ranges)
  const raw = sanitizeMixTopics(config.mixTopics, level, MIX_TEST_MAX);
  const R = testRange(raw);
  const topics = raw.map((m) => (isMathMix(m.t) && R ? { ...m, range: MIX_TYPES[m.t].ranges!.find((x) => x >= R) ?? m.range } : m));
  const { story, items: storyItems } = storyPart(config, R, variant);
  const per: Raw[][] = topics.map(() => []);
  const seen = new Set(storyItems.map((i) => i.q));
  let total = storyItems.length;
  // every topic gets its question first (the story's questions do not push one out), then more up to n
  for (let k = 0; (k === 0 || total < n) && k < 5; k++) {
    topics.forEach((m, ti) => {
      if (k > 0 && total >= n) return;
      for (let t = 0; t < 6; t++) {
        const it = topicItem(m, k + 10 * t, variant, level);
        if (!it) break;
        // no question twice, no picture (word) twice, no problem told twice with other numbers
        const keys = [it.q, it.pic ? `pic:${it.pic}` : '', it.topic === 'probleme' ? it.q.replace(/\d+/g, '#') : ''].filter(Boolean);
        if (keys.some((x) => seen.has(x))) continue;
        keys.forEach((x) => seen.add(x));
        per[ti].push(it);
        total++;
        return;
      }
    });
  }
  return { story, items: [...storyItems, ...per.flat()], title: testTitle(topics, level) };
}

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

/** Words in lines no wider than `room` at `size` (never smaller: as many lines as needed). */
function lines(text: string, size: number, room: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || textRoom(next, size) <= room) cur = next;
    else {
      out.push(cur);
      cur = word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

const optText = (it: Pick<TestItem, 'options'>, k: number) => it.options[k];
/** The answers in a row of three, or one under another when one is too long for a third of the row. */
function optionShape(it: Pick<TestItem, 'options' | 'pic'>): { row: boolean; pillW: number } {
  const room = WIDTH - NUM_W - (it.pic ? PIC + 4 : 0);
  const third = (room - 2 * 5) / 3;
  const need = Math.max(...it.options.map((o) => textRoom(o, OPT))) + 15;
  if (need <= third) return { row: true, pillW: Math.min(third, Math.max(34, need + 6)) };
  return { row: false, pillW: Math.min(room, need + 6) };
}

function itemHeight(it: TestItem): number {
  const qLines = lines(it.q, Q, WIDTH - NUM_W - PTS_W).length;
  const { row } = optionShape(it);
  const opts = row ? PILL : 3 * PILL + 2 * 2.5;
  return qLines * LINE + 2 + Math.max(opts, it.pic ? PIC : 0);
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

/** The test of a configuration in a variant: its story, its items with their points and its pages. */
export function testPlan(config: PlanConfig, variant = currentVariant()): TestPlan {
  // as many items as fit on one page (at least six, eight if they fit); else eight on two pages
  let best: TestPlan | null = null;
  // one item per topic at least: a test of nine or ten topics keeps them all, on two pages
  const topics = Math.min(MIX_TEST_MAX, config.mixTopics?.length ?? 0);
  const floor = Math.max(TEST_MIN, topics);
  const planOf = (n: number): { plan: TestPlan; fits: boolean; asked: boolean } => {
    const { story, items, title } = itemsOf(config, n, variant);
    const halves = spreadPoints(items.map((i) => i.weight));
    const full = items.map((it, i) => ({ ...it, halves: halves[i] }));
    const pages = split(full, story);
    return { plan: { title, story, items: full, pages: pages ?? [full.length] }, fits: !!pages, asked: items.length >= n };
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

function header(ops: DrawOp[], config: WorksheetConfig, title: string, first: boolean): void {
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
  // PUNCTAJ: the box the teacher fills in
  const bw = 44, bh = 17, bx = W - M - bw, by = M + 21;
  ops.push({ t: 'rect', x: bx, y: by, w: bw, h: bh, rx: 2, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: bx + bw / 2, y: by + 5, text: 'PUNCTAJ', size: 3.6, fill: INK, weight: 'bold', align: 'center' });
  ops.push({ t: 'text', x: bx + bw / 2, y: by + 11, text: '______ / 10p', size: 4, fill: INK, weight: 'bold', align: 'center' });
  ops.push({ t: 'text', x: bx + bw / 2, y: by + 15.2, text: '(1p oficiu)', size: 3, fill: MUTED, align: 'center' });
  const ins = lines('Citește cu atenție fiecare cerință. Încercuiește litera răspunsului corect: A, B sau C.', 4.4, WIDTH - bw - 6);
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
  ops.push({ t: 'text', x: x + 11, y: y + PILL / 2 + 1.55, text: `${text}`, size: OPT, fill: INK, weight: 'bold' });
}

function drawItem(ops: DrawOp[], it: TestItem, n: number, y: number): void {
  const qs = lines(it.q, Q, WIDTH - NUM_W - PTS_W);
  ops.push({ t: 'text', x: X0, y: y + 4.4, text: `${n}.`, size: Q, fill: INK, weight: 'bold' });
  qs.forEach((l, i) => ops.push({ t: 'text', x: X0 + NUM_W, y: y + 4.4 + i * LINE, text: l, size: Q, fill: INK, weight: 'bold' }));
  ops.push({ t: 'text', x: W - M, y: y + 4.4, text: `(${points(it.halves)})`, size: 3.6, fill: MUTED, weight: 'bold', align: 'right' });
  const top = y + qs.length * LINE + 2;
  let x = X0 + NUM_W;
  const { row, pillW } = optionShape(it);
  const optsH = row ? PILL : 3 * PILL + 5;
  if (it.pic) {
    const s = Math.min(PIC, Math.max(optsH, 12));
    ops.push(...picOps(it.pic, x + PIC / 2, top + Math.max(optsH, PIC) / 2, s));
    x += PIC + 4;
  }
  const oy = top + (it.pic ? Math.max(0, (PIC - optsH) / 2) : 0);
  it.options.forEach((_, k) => {
    if (row) pill(ops, LETTERS[k], optText(it, k), x + k * (pillW + 5), oy, pillW);
    else pill(ops, LETTERS[k], optText(it, k), x, oy + k * (PILL + 2.5), pillW);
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
    header(ops, config, p ? `${plan.title}, continuare` : plan.title, p === 0);
    let y = p === 0 ? TOP1 : TOP2;
    if (p === 0 && plan.story) y += drawStory(ops, plan.story, y) + GAP + 2;
    const items = plan.items.slice(at, at + count);
    const hs = items.map(itemHeight);
    const spare = Math.max(0, BOTTOM - y - stack(hs));
    const gap = GAP + Math.min(9, spare / Math.max(1, items.length));
    items.forEach((it, i) => {
      if (i || p === 0) ops.push({ t: 'line', x1: M, y1: y - gap / 2 + 0.5, x2: W - M, y2: y - gap / 2 + 0.5, stroke: CELL_STROKE, strokeWidth: 0.3 });
      drawItem(ops, it, at + i + 1, y);
      y += hs[i] + gap;
    });
    at += count;
    adultNote(ops, NOTE);
    if (plan.pages.length > 1) ops.push({ t: 'text', x: W / 2, y: H - M + 2, text: `Pagina ${p + 1} din ${plan.pages.length}`, size: 3, fill: MUTED, align: 'center' });
    footer(ops, tier);
    return { width: W, height: H, ops };
  });
}

/** The answers page: item → letter (and the answer), its points; then „1p oficiu” and the total. */
export function testKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isMixItem(item) || !isTestConfig(config)) return null;
  const plan = testPlan(config);
  if (!plan.items.length) return null;
  const entries = plan.items.map((it, i) => `${i + 1}. ${LETTERS[it.answer]} (${it.options[it.answer]}) — ${points(it.halves)}`);
  entries.push('Barem: 1p oficiu', `Total: ${points(HALVES + 2)}`);
  return { title: `${plan.title}: răspunsuri și barem`, entries, perLine: 2 };
}
