import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { namedAlone } from '@/lib/hints/picture-words';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, W, adultNote, footer, frame, rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { MINUS, cnt, int, m4, pick, range, sti, unique, type FillItem, type M5Task, type PickItem, type ProblemItem, type Rand } from './mate5-data';
import type { Eq, MissingLine, OrderItem, WriteItem } from './mate4-data';
import type { Row, StiTask } from './stiinte-pages';
import type { M4Task } from './mate4-data';
import type { CardCell, P6Task } from './p6-data';
import { p6LayTask, p6TaskAnswers } from './p6-pages';
import { P6_SENTENCES, finSheet, wordCount } from './p6-clr';
import { animSheet, timpSheet, viiSheet } from './p6-env';
import { evmedSheet } from './mate5-env';
import { PHONO_WORDS, type PhonoWord } from './phonology';
import { MIX_ITEM, isMixItem, sanitizeMixTopics, type MixTopic, type MixType } from './mix-sets';

export { isMixItem };

/**
 * „Fișă recapitulativă” (mix-sets.ts lists the topics): one short section per topic — a heading and three to six items —
 * made by OUR generators, in the order the teacher chose, on one page (two when the sections do not fit; the text is never
 * made smaller to squeeze them in). The sections are the task types of the newer sets (P6Task: the tasks of mate4, mate5,
 * the science sheets and p6), so they are drawn and answered by the code that draws and answers those sets
 * (p6LayTask, p6TaskAnswers): one adapter per topic type turns a topic and a seeded random source into one task.
 *
 * Every section is made from its topic and the sheet's variant („Altă variantă”, „Variante pentru clasă”): the same topic
 * gives the same section wherever it stands, so moving a topic up or down does not change its numbers. Numbers stay in
 * the topic's range, no result is negative; the words and pictures are those of our checked lists (phonology.ts with the
 * pictures a child names alone; p6-clr.ts sentences; p6-env.ts and mate5-env.ts for the environment).
 */

// ───────────────────────── small helpers ─────────────────────────

const LEVEL_LONG: Record<string, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a', III: 'clasa a III-a', IV: 'clasa a IV-a' };
const heading = <T extends P6Task>(task: T): string => (task.t === 'm4' || task.t === 'sti' ? task.task.heading : (task as { heading: string }).heading);
/** The task with its heading changed (a task wrapped for mate4 or the science sheets keeps its wrapper). */
function withHeading(task: P6Task, h: string): P6Task {
  if (task.t === 'm4') return { t: 'm4', task: { ...task.task, heading: h } as M4Task };
  if (task.t === 'sti') return { t: 'sti', task: { ...task.task, heading: h } as StiTask };
  return { ...task, heading: h } as P6Task;
}
/** A heading of a set without its number („1. Scrie…” → „Scrie…”). */
const plain = (task: P6Task) => withHeading(task, heading(task).replace(/^\d+\.\s*/, ''));
/** `k` different whole numbers lo…hi. */
const nums = (r: Rand, k: number, lo: number, hi: number) => unique(r, k, (rr) => int(rr, lo, hi), String);

// ───────────────────────── Matematică ─────────────────────────

function vecini(m: MixTopic, r: Rand): P6Task {
  const R = m.range!;
  const items: Eq[] = nums(r, 4, 1, Math.min(R - 1, 998)).map((n) => ({ text: `{} ${n} {}`, answers: [n - 1, n + 1] }));
  return m4({ t: 'eq', heading: 'Scrie vecinii numerelor: numărul dinainte și numărul de după.', items, cols: 2 });
}

export const STEPS: Record<number, number[]> = { 10: [1], 20: [1, 2], 31: [1, 2, 5], 100: [1, 2, 5, 10], 1000: [1, 10, 100, 5] };
function sir(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const count = 6;
  const items = unique(r, short ? 2 : 3, (rr) => {
    const step = pick(rr, STEPS[R]);
    const hi = R - step * (count - 1);
    if (hi < 0) return null;
    const start = int(rr, 0, Math.min(hi, R >= 1000 ? 999 : hi));
    const terms = range(0, count - 1).map((k) => start + k * step);
    if (terms[count - 1] > 999 && R === 1000) return null;
    return terms;
  }, (t) => t.join()).map((terms, i): FillItem => {
    const seq = i === 1 ? [...terms].reverse() : terms;
    const hidden = new Set(shuffle(range(1, count - 1), r).slice(0, 2));
    return { text: seq.map((v, k) => (hidden.has(k) ? '{}' : String(v))).join(',  '), answers: seq.filter((_, k) => hidden.has(k)).map(String) };
  });
  return { t: 'fill', heading: 'Află regula și completează șirurile.', items, cols: 1 };
}

function lipsa(m: MixTopic, r: Rand): P6Task {
  const R = m.range!;
  const [from, rows, hide] = R === 10 ? [1, 1, 4] : R === 20 ? [1, 2, 7] : R === 31 ? [1, 3, 9] : R === 100 ? [10 * int(r, 0, 7) + 1, 3, 9] : [100 * int(r, 1, 9) + 10 * int(r, 0, 8) + 1, 2, 7];
  const count = rows * 10;
  const idx = new Set(shuffle(range(1, count - 1), r).slice(0, hide));
  return { t: 'hundred', heading: 'Scrie numerele care lipsesc din tabel.', from, rows, hidden: range(0, count - 1).map((i) => idx.has(i)) };
}

function pare(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const k = 6;
  const set = (): number[] => {
    for (;;) {
      const v = nums(r, k, 1, R);
      const even = v.filter((x) => x % 2 === 0).length;
      if (even >= 2 && k - even >= 2) return v;
    }
  };
  const which2: ('pare' | 'impare')[] = short ? [r() < 0.5 ? 'pare' : 'impare'] : ['pare', 'impare'];
  const items: PickItem[] = which2.map((which) => {
    const v = set();
    return { text: `Încercuiește numerele ${which}.`, nums: v, answer: v.map((x, i) => (x % 2 === (which === 'pare' ? 0 : 1) ? i : -1)).filter((i) => i >= 0) };
  });
  return { t: 'pick', heading: short ? 'Numere pare și impare.' : 'Numere pare și numere impare.', items, mark: 'încercuiește' };
}

const SIGNS = ['<', '>', '='];
function compara(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const equal = r() < 0.5 ? int(r, 0, short ? 2 : 3) : -1;
  const pairs = unique(r, short ? 3 : 4, (rr) => {
    const a = int(rr, 0, R);
    const kind = int(rr, 0, 2);
    const swapped = (a % 10) * 10 + Math.floor(a / 10);
    if (kind === 0 && a >= 10 && a <= 99 && a % 10 !== Math.floor(a / 10) && a % 10 !== 0 && swapped <= R) return [a, swapped];
    const b = kind === 1 ? a + int(rr, -3, 3) : int(rr, 0, R);
    return b < 0 || b > R || b === a ? null : [a, b];
  }, (p) => p.join()).map(([a, b], i) => (i === equal ? [a, a] : [a, b]));
  const rows: Row[] = pairs.map(([a, b]) => ({ text: `${a}   …   ${b}`, options: SIGNS, answer: a < b ? 0 : a > b ? 1 : 2 }));
  return sti({ t: 'rows', heading: 'Compară numerele: încercuiește semnul potrivit, <, > sau =.', rows });
}

function ordoneaza(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const k = 5;
  const dirs: ('asc' | 'desc')[] = short ? [r() < 0.5 ? 'asc' : 'desc'] : ['asc', 'desc'];
  const items: OrderItem[] = dirs.map((dir) => {
    for (;;) {
      const v = nums(r, k, 0, R);
      const asc = [...v].sort((a, b) => a - b).join();
      if (v.join() !== asc && [...v].reverse().join() !== asc) return { nums: v, dir };
    }
  });
  const head = !short ? 'Ordonează numerele: a) crescător (<), b) descrescător (>).' : items[0].dir === 'asc' ? 'Ordonează numerele crescător (<).' : 'Ordonează numerele descrescător (>).';
  return m4({ t: 'order', heading: head, items });
}

function interval(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const between = (): WriteItem => {
    const k = int(r, 3, 4);
    const a = int(r, 0, R - k - 1);
    return { text: `Scrie numerele mai mari decât ${a} și mai mici decât ${a + k + 1}.`, answers: range(a + 1, a + k) };
  };
  const fromTo = (): WriteItem => {
    const k = int(r, 4, 5);
    const a = int(r, 0, R - k + 1);
    return { text: `Scrie numerele de la ${a} până la ${a + k - 1}.`, answers: range(a, a + k - 1) };
  };
  const items = r() < 0.5 ? [between(), fromTo()] : [fromTo(), between()];
  if (short) items.pop();
  return m4({ t: 'write', heading: 'Scrie numerele cerute, în ordine.', items });
}

/** The smallest numbers of an operation: bigger ranges ask for bigger numbers. */
export const lowOf = (R: number) => (R >= 1000 ? 20 : R >= 100 ? 5 : 2);
const digitsOf = (n: number) => [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10];
/**
 * The programme: clasa I adds and subtracts in 0–100 without passing over ten, clasa a II-a in 0–1000 without passing over
 * ten or hundred (in 0–100 it does pass over ten). So: up to 1000 never, up to 100 only in clasa a II-a.
 */
const plainOps = (R: number, level?: string) => R >= 1000 || (R >= 100 && level !== 'II');
const noCarry = (a: number, b: number) => digitsOf(a).every((d, i) => d + digitsOf(b)[i] < 10);
const noBorrow = (a: number, b: number) => digitsOf(a).every((d, i) => d >= digitsOf(b)[i]);

/** Six operations in two columns; shorter: three columns (up to 100) or four operations (up to 1000), keeping the last one. */
function eqShape(items: Eq[], R: number, short: boolean): { items: Eq[]; cols: number } {
  if (!short) return { items, cols: 2 };
  return R >= 1000 ? { items: [...items.slice(0, 3), items[5]], cols: 2 } : { items, cols: 3 };
}

function adunari(m: MixTopic, r: Rand, short = false, level?: string): P6Task {
  const R = m.range!;
  const lo = lowOf(R);
  const plainOnly = plainOps(R, level);
  const items = unique(r, 6, (rr) => {
    const s = int(rr, Math.max(2 * lo, Math.ceil(R / 3)), R);
    const a = int(rr, lo, s - lo);
    return plainOnly && !noCarry(a, s - a) ? null : { a, b: s - a, s };
  }, (x) => `${x.a}+${x.b}`).map(({ a, b, s }, i): Eq => (i === 5 ? { text: `${a} + {} = ${s}`, answers: [b] } : { text: `${a} + ${b} = {}`, answers: [s] }));
  return m4({ t: 'eq', heading: 'Calculează adunările.', ...eqShape(items, R, short) });
}

function scaderi(m: MixTopic, r: Rand, short = false, level?: string): P6Task {
  const R = m.range!;
  const lo = lowOf(R);
  const plainOnly = plainOps(R, level);
  const items = unique(r, 6, (rr) => {
    const a = int(rr, Math.max(2 * lo, Math.ceil(R / 3)), R);
    const b = int(rr, lo, a - lo);
    return plainOnly && !noBorrow(a, b) ? null : { a, b, d: a - b };
  }, (x) => `${x.a}-${x.b}`).map(({ a, b, d }, i): Eq => (i === 5 ? { text: `${a} ${MINUS} {} = ${d}`, answers: [b] } : { text: `${a} ${MINUS} ${b} = {}`, answers: [d] }));
  return m4({ t: 'eq', heading: 'Calculează scăderile.', ...eqShape(items, R, short) });
}

function descompunere(m: MixTopic, r: Rand): P6Task {
  const R = m.range!;
  const items = unique(r, 4, (rr) => {
    const n = R === 10 ? int(rr, 3, 10) : int(rr, 11, 20);
    const a = int(rr, 1, n - 1);
    return { n, a };
  }, (x) => `${x.n}=${x.a}`).map(({ n, a }): FillItem => ({ text: `${n} = ${a} + {}`, answers: [String(n - a)] }));
  return { t: 'fill', heading: 'Descompune numerele: scrie numărul care lipsește.', items, cols: 2 };
}

function zeciunitati(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  // no digit 0 or 1 in the boxes, so „zeci” and „unități” are always right (never „1 zeci”, „0 unități”)
  const make = (rr: Rand): number => (R === 20 ? int(rr, 12, 19) : R === 31 ? int(rr, 22, 29) : R === 100 ? 10 * int(rr, 2, 9) + int(rr, 2, 9) : 100 * int(rr, 2, 9) + 10 * int(rr, 2, 9) + int(rr, 2, 9));
  const ns = unique(r, 3, make, String);
  if (short) ns.splice(1, 1);
  const items = ns.map((n, i): FillItem => {
    const s = Math.floor(n / 100), z = Math.floor(n / 10) % 10, u = n % 10;
    const back = i === ns.length - 1;
    if (R === 1000) return back ? { text: `{} = ${s} sute, ${z} zeci și ${u} unități`, answers: [String(n)] } : { text: `${n} = {} sute, {} zeci și {} unități`, answers: [String(s), String(z), String(u)] };
    if (R === 20) return back ? { text: `{} = 1 zece și ${u} unități`, answers: [String(n)] } : { text: `${n} = 1 zece și {} unități`, answers: [String(u)] };
    return back ? { text: `{} = ${z} zeci și ${u} unități`, answers: [String(n)] } : { text: `${n} = {} zeci și {} unități`, answers: [String(z), String(u)] };
  });
  return { t: 'fill', heading: R === 1000 ? 'Sute, zeci și unități: completează.' : 'Zeci și unități: completează.', items, cols: 1 };
}

function axa(m: MixTopic, r: Rand, short = false): P6Task {
  const R = m.range!;
  const line = (start: number, step: number, count: number): MissingLine => {
    const hide = new Set(shuffle(range(1, count - 1), r).slice(0, Math.min(4, Math.floor((count - 1) / 2))));
    return { start, step, count, shown: range(0, count - 1).map((i) => !hide.has(i)) };
  };
  const lines: MissingLine[] =
    R === 10 ? [line(0, 1, 11), line(0, 2, 6)]
      : R === 20 ? [line(int(r, 0, 10), 1, 11), line(0, 2, 11)]
        : R === 31 ? [line(int(r, 0, 20), 1, 11), line(10, 2, 11)]
          : R === 100 ? [line(0, 10, 11), line(10 * int(r, 0, 9), 1, 11)]
            : [line(0, 100, 11), line(100 * int(r, 0, 9), 10, 11)];
  return m4({ t: 'missing', heading: 'Scrie numerele care lipsesc pe axa numerelor.', lines: short ? lines.slice(0, 1) : lines });
}

/** Problems of one operation, our own: the text with {a} and {b}, the question, the unit; `big` fits numbers up to 1000. */
export const PROBLEMS: { op: '+' | '−'; text: string; q: string; unit: string; big?: boolean }[] = [
  { op: '+', text: 'Pe o creangă sunt {a} vrăbii. Mai vin {b} vrăbii.', q: 'Câte vrăbii sunt acum pe creangă?', unit: 'vrăbii' },
  { op: '+', text: 'Maria are {a} creioane colorate. Bunica îi mai dă {b} creioane.', q: 'Câte creioane are acum Maria?', unit: 'creioane' },
  { op: '+', text: 'În coș sunt {a} mere roșii și {b} mere verzi.', q: 'Câte mere sunt în coș?', unit: 'mere' },
  { op: '+', text: 'Într-un tren sunt {a} călători. La stație mai urcă {b} călători.', q: 'Câți călători sunt acum în tren?', unit: 'călători', big: true },
  { op: '+', text: 'O bibliotecă are {a} cărți. Primește în dar încă {b} cărți.', q: 'Câte cărți are acum biblioteca?', unit: 'cărți', big: true },
  { op: '−', text: 'Pe masă sunt {a} prăjituri. Copiii mănâncă {b} prăjituri.', q: 'Câte prăjituri au rămas?', unit: 'prăjituri' },
  { op: '−', text: 'Într-un acvariu sunt {a} pești. Tata mută {b} pești în alt acvariu.', q: 'Câți pești au rămas în primul acvariu?', unit: 'pești' },
  { op: '−', text: 'Un fermier are {a} ouă. Vinde {b} ouă la piață.', q: 'Câte ouă i-au rămas?', unit: 'ouă', big: true },
  { op: '−', text: 'Într-o sală de spectacol sunt {a} locuri. Copiii ocupă {b} locuri.', q: 'Câte locuri au rămas libere?', unit: 'locuri', big: true },
];
function probleme(m: MixTopic, r: Rand, short = false, level?: string): P6Task {
  const R = m.range!;
  const lo = lowOf(R);
  const plainOnly = plainOps(R, level);
  const pool = PROBLEMS.filter((p) => (R >= 1000 ? p.big : true));
  const add = pick(r, pool.filter((p) => p.op === '+'));
  const sub = pick(r, pool.filter((p) => p.op === '−'));
  const items: ProblemItem[] = [add, sub].map((p) => {
    let a = 0, b = 0;
    for (let t = 0; t < 1000; t++) {
      if (p.op === '+') {
        const s = int(r, Math.max(2 * lo, 4), R);
        a = int(r, Math.max(lo, 2), s - Math.max(lo, 2));
        b = s - a;
        if (!plainOnly || noCarry(a, b)) break;
      } else {
        a = int(r, Math.max(2 * lo, 4), R);
        b = int(r, Math.max(lo, 2), a - 1);
        if (!plainOnly || noBorrow(a, b)) break;
      }
    }
    const text = p.text.replace('{a}', String(a)).replace('{b}', String(b));
    return { text: fixDe(text, a, b), qs: [{ q: p.q, a, op: p.op === '+' ? '+' : MINUS, b, r: p.op === '+' ? a + b : a - b, unit: p.unit }] };
  });
  if (short) return { t: 'problem', heading: 'Rezolvă problema: scrie operația și rezultatul.', items: [items[r() < 0.5 ? 0 : 1]] };
  return { t: 'problem', heading: 'Rezolvă problemele: scrie operația și rezultatul.', items };
}
/** „25 vrăbii” → „25 de vrăbii” (the numbers that ask for „de”), for both numbers of a problem. */
export function fixDe(text: string, a: number, b: number): string {
  let out = text;
  for (const n of Array.from(new Set([a, b]))) {
    const withDe = cnt(n, 'X').replace(/ X$/, '');
    if (withDe !== String(n)) out = out.replace(new RegExp(`(^|\\s)${n} (?!de )`, 'g'), `$1${withDe} `);
  }
  return out;
}

// ───────────────────────── Comunicare ─────────────────────────

/** The pictured words a child names alone, whose first letter is plainly their first sound (no ce/ci/ge/gi/che/ghi, no diphthong). */
export const SOUND_WORDS: PhonoWord[] = PHONO_WORDS.filter((w) => namedAlone(w.word) && !/^(c|g)(e|i|h)/i.test(w.word) && !/^(ea|ia|ie|io|iu|oa)/i.test(w.word) && w.word[0].toLocaleUpperCase('ro') === w.initial);
export const OTHER_LETTERS = ['A', 'Ă', 'B', 'C', 'D', 'E', 'F', 'G', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'U', 'V'];

function sunetinitial(m: MixTopic, r: Rand, short = false): P6Task {
  const L = m.letter;
  const yesPool = L ? SOUND_WORDS.filter((w) => w.initial === L) : [];
  if (L && yesPool.length >= 2) {
    const yes = shuffle(yesPool, r).slice(0, Math.min(3, yesPool.length));
    const no = shuffle(SOUND_WORDS.filter((w) => w.initial !== L), r).slice(0, 6 - yes.length);
    const cells: CardCell[] = shuffle([...yes, ...no], r).map((w) => ({ pic: w.picture, name: w.word, answer: w.initial === L ? 'da' : 'nu' }));
    return { t: 'cards', heading: `Colorează cercul imaginilor care încep cu sunetul ${L}.`, cells, cols: 6, mode: 'dot' };
  }
  const words = shuffle(SOUND_WORDS, r).slice(0, short ? 3 : 6);
  const choices = words.map((w) => shuffle([w.initial, ...shuffle(OTHER_LETTERS.filter((l) => l !== w.initial), r).slice(0, 2)], r));
  return { t: 'cards', heading: 'Cu ce sunet începe cuvântul? Încercuiește litera.', cells: words.map((w) => ({ pic: w.picture, name: w.word, answer: w.initial })), cols: 3, mode: 'pills', choices };
}

function sunetfinal(_m: MixTopic, r: Rand, short = false): P6Task {
  const task = finSheet(1, r).tasks[0];
  if (task.t !== 'cards') return task;
  const k = short ? 3 : 6;
  return { ...task, cells: task.cells.slice(0, k), choices: task.choices?.slice(0, k) };
}

export const SYL_WORDS: PhonoWord[] = PHONO_WORDS.filter((w) => namedAlone(w.word) && w.syllables.length <= 4);
function silabe(_m: MixTopic, r: Rand, short = false): P6Task {
  let words: PhonoWord[] = [];
  for (let t = 0; t < 200; t++) {
    words = shuffle(SYL_WORDS, r).slice(0, short ? 3 : 6);
    if (new Set(words.map((w) => w.syllables.length)).size >= 3) break;
  }
  return {
    t: 'cards', heading: 'Câte silabe are cuvântul? Bate din palme și încercuiește numărul.', cols: 3, mode: 'pills',
    cells: words.map((w) => ({ pic: w.picture, name: `${w.word} (${w.syllables.join('-')})`, answer: String(w.syllables.length) })),
    choices: words.map(() => ['1', '2', '3', '4']),
  };
}

/** Letters easy to take for one another, to choose among. */
export const LOOK_ALIKE: Record<string, string> = {
  A: 'ĂÂHV', Ă: 'AÂ', Â: 'AĂÎ', B: 'PRDE', C: 'OGD', D: 'OBP', E: 'FBL', F: 'EPT', G: 'COC', H: 'NMA', I: 'ÎLT', Î: 'IÂ', J: 'IUL',
  K: 'RXH', L: 'IET', M: 'NHV', N: 'MHZ', O: 'CDG', P: 'RBF', R: 'PBK', S: 'ȘZC', Ș: 'SȚ', T: 'ȚFI', Ț: 'TȘ', U: 'VOJ', V: 'UAM', X: 'KZV', Z: 'SNX',
};
const look = (L: string): string[] => Array.from(new Set([...(LOOK_ALIKE[L] ?? '')].filter((c) => c !== L)));
const lower = (s: string) => s.toLocaleLowerCase('ro');

function litera(m: MixTopic, r: Rand): P6Task {
  const L = m.letter!;
  const others = (pool: string[], k: number) => {
    const extra = shuffle(OTHER_LETTERS.filter((c) => c !== L && !pool.includes(c)), r);
    return [...shuffle(pool, r), ...extra].slice(0, k);
  };
  const options = (right: string, wrong: string[]) => {
    const o = shuffle([right, ...wrong], r);
    return { options: o, answer: o.indexOf(right) };
  };
  const rows: Row[] = [
    { text: `Litera ${L} mare de tipar:`, ...options(L, others(look(L), 3)) },
    { text: `Litera ${lower(L)} mică de tipar:`, ...options(lower(L), others(look(L), 3).map(lower)) },
  ];
  const yes = SOUND_WORDS.filter((w) => w.initial === L);
  if (yes.length) {
    const w = pick(r, yes);
    const no = shuffle(SOUND_WORDS.filter((x) => x.initial !== L && x.word.length <= 8), r).slice(0, 2).map((x) => x.word);
    rows.push({ pic: w.picture, text: `Care cuvânt începe cu ${L}?`, ...options(w.word, no) });
  }
  return sti({ t: 'rows', heading: `Litera ${L}: încercuiește ce se cere.`, rows });
}

function propozitie(_m: MixTopic, r: Rand, short = false): P6Task {
  let picked: (readonly [string, string])[] = [];
  for (let t = 0; t < 200; t++) {
    picked = shuffle(P6_SENTENCES, r).slice(0, short ? 2 : 3);
    if (new Set(picked.map(([, s]) => wordCount(s))).size >= 2) break;
  }
  return { t: 'sentences', heading: 'Câte cuvinte are propoziția? Colorează o căsuță pentru fiecare cuvânt.', rows: picked.map(([pic, sentence]) => ({ pic, sentence, show: true, words: wordCount(sentence) })) };
}

// ───────────────────────── Explorarea mediului ─────────────────────────

/** A science task of a set, its rows or cells cut to `k`. */
function cut(task: M5Task | P6Task, k: number): P6Task {
  if (task.t !== 'sti') return plain(task);
  const t = task.task;
  if (t.t === 'rows') return plain({ t: 'sti', task: { ...t, rows: t.rows.slice(0, k) } });
  if (t.t === 'grid') return plain({ t: 'sti', task: { ...t, cells: t.cells.slice(0, k) } });
  return plain(task);
}

const anotimpuri = (_m: MixTopic, r: Rand, short = false) => cut(timpSheet(2, r).tasks[1], short ? 3 : 4);
const animale = (_m: MixTopic, r: Rand, short = false) => cut(animSheet(r).tasks[0], short ? 3 : 4);
const plante = (_m: MixTopic, r: Rand) => cut(evmedSheet(1, r).tasks[0], 4);
const vietuitoare = (_m: MixTopic, r: Rand, short = false) => cut(viiSheet(r).tasks[0], short ? 4 : 8);

// ───────────────────────── the sheet ─────────────────────────

const ADAPTERS: Record<MixType, (m: MixTopic, r: Rand, short?: boolean, level?: string) => P6Task> = {
  vecini, sir, lipsa, pare, compara, ordoneaza, interval, adunari, scaderi, descompunere, zeciunitati, axa, probleme,
  sunetinitial, sunetfinal, silabe, litera, propozitie,
  anotimpuri, animale, plante, vietuitoare,
};

export interface MixSection { topic: MixTopic; task: P6Task }

/**
 * The section of one topic in a variant: the same topic, the same section, wherever it stands on the sheet. `short`: fewer
 * items (the sheet that would not fit on one page tries this first).
 */
export function mixSection(topic: MixTopic, variant = currentVariant(), short = false, level?: string): MixSection {
  const key = `mix:${topic.t}:${topic.range ?? ''}:${topic.letter ?? ''}`;
  return { topic, task: ADAPTERS[topic.t](topic, rng(seedOf(vkey(key, variant))), short, level) };
}

/** The topics of a configuration (cleaned again: a sheet may come from anywhere). */
export function mixTopicsOf(config: Pick<WorksheetConfig, 'mixTopics' | 'curriculumLevel'>): MixTopic[] {
  return sanitizeMixTopics(config.mixTopics, config.curriculumLevel);
}

export function mixTitle(level?: string): string {
  return level && LEVEL_LONG[level] ? `Fișă recapitulativă (${LEVEL_LONG[level]})` : 'Fișă recapitulativă';
}
export const mixLabel = () => 'Fișă recapitulativă';

const INSTRUCTION = 'Recapitulare: rezolvă exercițiile pe rând.';
const NOTE = 'Pentru adult: câte un exercițiu scurt din fiecare temă; citiți cerințele împreună dacă este nevoie.';
const GAP = 5;
const TOP = M + 34 + 2;
const ROOM = BOTTOM - TOP;
const WIDTH = W - 2 * M;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The sections numbered „1. …”, across the pages. */
function numbered(sections: MixSection[]): P6Task[] {
  return sections.map((s, i) => withHeading(s.task, `${i + 1}. ${heading(s.task)}`));
}

const heightOf = (t: P6Task) => p6LayTask(t, WIDTH, 0).height;
const stack = (hs: number[]) => sum(hs) + GAP * Math.max(0, hs.length - 1);

/**
 * The tasks split in pages: [n] when they fit on one page, else two pages split where they are most even (a section is
 * never split), else as many pages as they fill one after the other. Lengths of each page.
 */
export function splitPages(tasks: P6Task[]): number[] {
  const hs = tasks.map(heightOf);
  if (stack(hs) <= ROOM) return [tasks.length];
  let best: number | null = null;
  for (let k = 1; k < hs.length; k++) {
    const a = stack(hs.slice(0, k)), b = stack(hs.slice(k));
    if (a > ROOM || b > ROOM) continue;
    if (best === null || Math.max(a, b) < Math.max(stack(hs.slice(0, best)), stack(hs.slice(best)))) best = k;
  }
  if (best !== null) return [best, hs.length - best];
  const out: number[] = [];
  let used = -1;
  for (const h of hs) {
    if (used >= 0 && used + GAP + h <= ROOM) {
      out[out.length - 1]++;
      used += GAP + h;
    } else {
      out.push(1);
      used = h;
    }
  }
  return out;
}

/**
 * The sections of the sheet and its pages: the full sections when they fit on one page, else the shorter ones when THEY
 * fit on one page, else two pages: the full sections, or the shorter ones made full again one by one while two pages
 * still hold them.
 */
export function mixPlan(config: Pick<WorksheetConfig, 'mixTopics' | 'curriculumLevel'>, variant = currentVariant()): { sections: MixSection[]; pages: number[] } {
  const topics = mixTopicsOf(config);
  const level = config.curriculumLevel;
  const full = topics.map((t) => mixSection(t, variant, false, level));
  const fullPages = splitPages(numbered(full));
  if (fullPages.length <= 1) return { sections: full, pages: fullPages };
  const short = topics.map((t) => mixSection(t, variant, true, level));
  const shortPages = splitPages(numbered(short));
  if (shortPages.length === 1) return { sections: short, pages: shortPages };
  if (fullPages.length === 2) return { sections: full, pages: fullPages };
  if (shortPages.length !== 2) return { sections: short, pages: shortPages };
  // two pages of shorter sections: each section back to its full length, in order, while two pages still hold them
  const mixed = [...short];
  let pages = shortPages;
  for (let i = 0; i < mixed.length; i++) {
    const tryIt = [...mixed];
    tryIt[i] = full[i];
    const p = splitPages(numbered(tryIt));
    if (p.length <= 2) {
      mixed[i] = full[i];
      pages = p;
    }
  }
  return { sections: mixed, pages };
}

/** One page of sections: the spare room spread between their rows and between them (as p6Layout). */
function drawPage(config: WorksheetConfig, tasks: P6Task[], tier: Tier, title: string): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, title, INSTRUCTION);
  const first = tasks.map((t) => p6LayTask(t, WIDTH, 0));
  const free = Math.max(0, ROOM - sum(first.map((l) => l.height)) - GAP * (first.length - 1));
  const rows = sum(first.map((l) => l.rows));
  const extra = rows ? Math.min(8, (free * 0.6) / rows) : 0;
  const laid = tasks.map((t) => p6LayTask(t, WIDTH, extra));
  const spare = Math.max(0, ROOM - sum(laid.map((l) => l.height)) - GAP * (laid.length - 1));
  const gap = GAP + Math.min(14, spare / Math.max(1, laid.length));
  let y = TOP;
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: y - 3, x2: W - M, y2: y - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, y);
    y += l.height + gap;
  });
  adultNote(ops, NOTE);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The sections of the sheet in its variant, as printed. */
export function mixSections(config: Pick<WorksheetConfig, 'mixTopics' | 'curriculumLevel'>, variant = currentVariant()): MixSection[] {
  return mixPlan(config, variant).sections;
}

/** The pages of the combined sheet (null for another item; none without topics). */
export function buildMixPages(config: WorksheetConfig, item: string, tier: Tier): PageOps[] | null {
  if (!isMixItem(item)) return null;
  const { sections, pages } = mixPlan(config);
  if (!sections.length) return [];
  const tasks = numbered(sections);
  const title = mixTitle(config.curriculumLevel);
  let at = 0;
  return pages.map((n, i) => {
    const page = drawPage(config, tasks.slice(at, at + n), tier, i ? `${title}, continuare` : title);
    at += n;
    return page;
  });
}

/** The answers, section by section, numbered as on the sheet. */
export function mixKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isMixItem(item)) return null;
  const sections = mixSections(config);
  if (!sections.length) return null;
  const entries = sections.flatMap((s, i) => p6TaskAnswers(s.task).map((a) => `${i + 1}. ${a}`));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: mixTitle(config.curriculumLevel), entries, perLine: longest > 40 ? 1 : longest > 24 ? 2 : 3 };
}

export { MIX_ITEM };
