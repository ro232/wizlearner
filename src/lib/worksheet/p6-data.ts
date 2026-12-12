import type { MissingLine, OrderItem } from './mate4-data';
import { shuffle } from './page-kit';
import { times } from './mul-sign';
import { MINUS, cnt, int, m4, pick, range, unique, type FillItem, type M5Task, type ProblemItem, type Rand } from './mate5-data';
import { numberWords } from './number-words';

/**
 * The task types and the mathematics of the sixth lot (p6-sets.ts lists the items, p6-pages.ts draws them): the number line
 * of clasa pregătitoare (0–10, 0–31), repeated additions and subtractions, and the numbers up to 1000, multiplication,
 * division and their problems of clasa a II-a. The environment and the time are in p6-env.ts, Comunicare in p6-clr.ts.
 * Every sheet is made from its item and its variant by a seeded generator, so the page, its answers and the tests always
 * agree. The exercises are our own: kinds of exercise a workbook uses, never its texts or its numbers. Every number stays
 * in the range of its class (CP 0–31; clasa a II-a: 0–1000, multiplication and division in 0–100) and no result is negative.
 */

// ───────────────────────── the tasks of the lot ─────────────────────────

/** A picture card: `pills` to circle one, `boxes` to write in (their small labels), or a `dot` to colour. */
export interface CardCell { pic: string; name: string; answer: string }
/** A row of the faces task: a picture, a sentence; `answer` the face that fits (null: the child's own feeling). */
export interface FaceRow { pic?: string; text: string; answer: number | null }
/** A sentence and its picture: shown to the child (`show`), or read by the adult; `words` how many words it has. */
export interface SentenceRow { pic: string; sentence: string; show: boolean; words: number }
/** Pictures in equal groups: added („3 + 3 + 3”) or taken away from all of them („12 − 3 − 3”). */
export interface GroupItem { pic: string; name: string; op: '+' | '−'; each: number; times: number; total: number }

export type P6Own =
  | { t: 'cards'; heading: string; cells: CardCell[]; cols: number; mode: 'pills' | 'boxes' | 'dot'; choices?: string[][]; labels?: string[] }
  | { t: 'faces'; heading: string; rows: FaceRow[]; faces: { pic: string; name: string }[] }
  | { t: 'sentences'; heading: string; rows: SentenceRow[]; free?: boolean }
  | { t: 'groups'; heading: string; items: GroupItem[] };

export type P6Task = M5Task | P6Own;

export interface P6Body {
  instruction: string;
  help?: string;
  note: string;
  tasks: P6Task[];
}

// ───────────────────────── small helpers ─────────────────────────

/** `count` ticks, `k` of them hidden (never the first): the `shown` of a number line. */
function hiddenTicks(r: Rand, count: number, k: number): boolean[] {
  const hide = new Set(shuffle(range(1, count - 1), r).slice(0, k));
  return range(0, count - 1).map((i) => !hide.has(i));
}

/** `k` numbers from `pool`, at least `gap` apart, in a random order. */
function spread(r: Rand, pool: number[], k: number, gap: number): number[] {
  for (let t = 0; t < 500; t++) {
    const v = shuffle(pool, r).slice(0, k).sort((a, b) => a - b);
    if (v.every((x, i) => !i || x - v[i - 1] >= gap)) return shuffle(v, r);
  }
  return shuffle(pool, r).slice(0, k);
}

/** Numbers to order, never already in order (either way). */
function toOrder(r: Rand, pool: number[], k: number): number[] {
  for (;;) {
    const s = shuffle(pool, r).slice(0, k);
    const asc = [...s].sort((a, b) => a - b).join();
    if (s.join() !== asc && [...s].reverse().join() !== asc) return s;
  }
}

/** A jump on the number line from `start` by ± 1–5 (one hop at a time), inside lo…hi. */
function jump(r: Rand, lo: number, hi: number, sign: 1 | -1): { lo: number; hi: number; tick: number; label: number; start: number; jump: number; hop: number } {
  for (;;) {
    const k = int(r, 2, 5);
    const start = int(r, lo, hi);
    const end = start + sign * k;
    if (end >= lo && end <= hi) return { lo, hi, tick: 1, label: 1, start, jump: sign * k, hop: 1 };
  }
}

// ───────────────────────── p6axa — the number line (clasa pregătitoare) ─────────────────────────

export function axaSheet(n: number, r: Rand): P6Body {
  if (n === 1) {
    const lines: MissingLine[] = [{ start: 0, step: 1, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) }];
    const signs = shuffle([1, -1] as const, r);
    const values = spread(r, [1, 2, 3, 4, 6, 7, 8, 9], 3, 2);
    const order: OrderItem[] = [{ nums: toOrder(r, range(0, 10), 5), dir: 'asc' }];
    return {
      instruction: 'Axa numerelor de la 0 la 10: numerele stau în ordine, de la stânga la dreapta.',
      help: 'Spre dreapta numerele cresc. O săritură spre dreapta înseamnă adunare, spre stânga înseamnă scădere.',
      note: 'Pentru adult: copilul poate pune degetul pe axă și număra liniuțele; arătați-i întâi 0, 5 și 10.',
      tasks: [
        m4({ t: 'missing', heading: 'Scrie numerele care lipsesc.', lines }),
        m4({ t: 'points', heading: 'Ce număr arată fiecare literă?', line: { lo: 0, hi: 10, tick: 1, label: 5, points: values.map((value, i) => ({ letter: 'ABC'[i], value })) } }),
        m4({ t: 'jumps', heading: 'Privește săriturile și scrie operația.', lines: [jump(r, 0, 10, signs[0]), jump(r, 0, 10, signs[1])], example: true }),
        m4({ t: 'order', heading: 'Scrie numerele în ordine, de la cel mai mic la cel mai mare.', items: order, example: true }),
      ],
    };
  }
  const lines: MissingLine[] = [{ start: int(r, 10, 21), step: 1, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) }];
  const values = spread(r, range(1, 29).filter((x) => x % 5 !== 0), 4, 4);
  const lo = pick(r, [0, 10, 11]);
  const signs = shuffle([1, -1] as const, r);
  const pool = range(0, 31);
  const nums = toOrder(r, pool.filter((x) => x >= 8), 5);
  const dir = r() < 0.5 ? 'asc' : 'desc';
  return {
    instruction: 'Axa numerelor până la 31: numerele stau în ordine, de la stânga la dreapta.',
    help: 'După 19 vine 20, după 29 vine 30. Spre dreapta adunăm, spre stânga scădem.',
    note: 'Pentru adult: întrebați „ce număr vine după…?” și „ce număr este înainte de…?”; numerele 10, 20, 30 sunt repere.',
    tasks: [
      m4({ t: 'missing', heading: 'Scrie numerele care lipsesc.', lines }),
      m4({ t: 'points', heading: 'Ce număr arată fiecare literă?', line: { lo: 0, hi: 30, tick: 1, label: 5, points: values.map((value, i) => ({ letter: 'ABCD'[i], value })) } }),
      m4({ t: 'jumps', heading: 'Privește săriturile și scrie operația.', lines: [jump(r, lo, lo + 20, signs[0]), jump(r, lo, lo + 20, signs[1])], example: true }),
      m4({ t: 'order', heading: dir === 'asc' ? 'Scrie numerele în ordine, de la cel mai mic la cel mai mare.' : 'Scrie numerele în ordine, de la cel mai mare la cel mai mic.', items: [{ nums, dir }] }),
    ],
  };
}

// ───────────────────────── p6rep — repeated additions and subtractions (clasa pregătitoare) ─────────────────────────

const GROUP_PICS: [string, string][] = [
  ['🍎', 'mere'], ['🍐', 'pere'], ['🎈', 'baloane'], ['⭐', 'stele'], ['🐟', 'pești'], ['🌼', 'flori'], ['🍓', 'căpșuni'],
  ['🧦', 'șosete'], ['🍪', 'biscuiți'], ['🐞', 'buburuze'], ['🥕', 'morcovi'], ['🐣', 'puișori'], ['🍬', 'bomboane'], ['⚽', 'mingi'],
];

export function repSheet(r: Rand): P6Body {
  const pics = shuffle(GROUP_PICS, r);
  const adds = unique(r, 3, (rr) => {
    const each = int(rr, 2, 5);
    const t = int(rr, 2, each >= 4 ? 4 : 5);
    return each * t <= 20 ? { each, times: t } : null;
  }, (g) => `${g.each}x${g.times}`).map((g, i): GroupItem => ({ pic: pics[i][0], name: pics[i][1], op: '+', each: g.each, times: g.times, total: g.each * g.times }));
  const subs = unique(r, 2, (rr) => {
    const each = int(rr, 2, 4);
    const t = int(rr, 2, 3);
    const total = each * t + int(rr, 0, 4);
    return total <= 12 && total > each * t - 1 ? { each, times: t, total } : null;
  }, (g) => `${g.each}x${g.times}/${g.total}`).map((g, i): GroupItem => ({ pic: pics[3 + i][0], name: pics[3 + i][1], op: '−', each: g.each, times: g.times, total: g.total }));
  const sums = unique(r, 4, (rr) => {
    const each = int(rr, 2, 6);
    const t = int(rr, 2, 5);
    return each * t <= 25 ? { text: `${Array.from({ length: t }, () => each).join(' + ')} = {}`, answers: [String(each * t)] } : null;
  }, (f) => f.text);
  return {
    instruction: 'Adunăm de mai multe ori același număr; scădem de mai multe ori același număr.',
    help: 'Numără imaginile din fiecare grupă. La scădere, taie câte o grupă, apoi numără ce a rămas.',
    note: 'Pentru adult: lăsați copilul să numere cu degetul; la scădere, el taie cu o linie fiecare grupă luată.',
    tasks: [
      { t: 'groups', heading: 'Câte sunt în total? Scrie adunarea.', items: adds },
      { t: 'groups', heading: 'Taie grupele care pleacă. Câte rămân? Scrie scăderea.', items: subs },
      { t: 'fill', heading: 'Calculează.', items: sums, cols: 2 },
    ],
  };
}

// ───────────────────────── p6mie — the numbers up to 1000 (clasa a II-a) ─────────────────────────

/** A three-digit number, with a zero among its digits about one time in three. */
function threeDigits(r: Rand): number {
  const h = int(r, 1, 9);
  const z = r() < 0.2 ? 0 : int(r, 1, 9);
  const u = r() < 0.15 && z ? 0 : int(r, 1, 9);
  return h * 100 + z * 10 + u;
}

export function mieSheet(n: number, r: Rand): P6Body {
  if (n === 1) {
    const nums = unique(r, 10, threeDigits, String);
    const parts = nums.slice(0, 3).map((v) => ({ text: `${v} = {} sute, {} zeci și {} unități`, answers: [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10] }));
    const compose: FillItem[] = nums.slice(3, 6).map((v, i) => {
      const h = Math.floor(v / 100) * 100, z = (Math.floor(v / 10) % 10) * 10, u = v % 10;
      const terms = [h, z, u].filter((x) => x > 0);
      return i === 2 ? { text: `{} = ${terms.join(' + ')}`, answers: [String(v)] } : { text: `${terms.join(' + ')} = {}`, answers: [String(v)] };
    });
    const toDigits: FillItem[] = nums.slice(6, 8).map((v) => ({ text: `${numberWords(v)}: {}`, answers: [String(v)] }));
    const toWords: FillItem[] = nums.slice(8, 10).map((v) => ({ text: `${v}: {_}`, answers: [numberWords(v)] }));
    return {
      instruction: 'Numerele până la 1000: sute, zeci și unități; cu cifre și cu litere.',
      help: 'În 352: cifra 3 arată sutele, cifra 5 arată zecile, cifra 2 arată unitățile. 10 zeci = 1 sută.',
      note: 'Pentru adult: un zero ține locul unui ordin gol (405 = 4 sute, 0 zeci și 5 unități); sutele se scriu „o sută”, „două sute”.',
      tasks: [
        m4({ t: 'eq', heading: 'Scrie câte sute, zeci și unități are fiecare număr.', items: parts, cols: 1, example: true }),
        { t: 'fill', heading: 'Formează numărul.', items: compose, cols: 3 },
        { t: 'fill', heading: 'Scrie numerele cu cifre.', items: toDigits, cols: 2 },
        { t: 'fill', heading: 'Scrie numerele cu litere.', items: toWords },
      ],
    };
  }
  // compare: close numbers, the same digits in another order, equal ones
  const pairs = unique(r, 6, (rr) => {
    const a = threeDigits(rr);
    const kind = int(rr, 0, 3);
    const s = String(a);
    let b = a;
    if (kind === 0) b = Number(s[0] + s[2] + s[1]);
    else if (kind === 1) b = a + pick(rr, [-10, 10, -1, 1, -100, 100]);
    else if (kind === 2) b = Number(s[1] + s[0] + s[2]);
    else b = int(rr, 0, 3) === 0 ? a : threeDigits(rr);
    return b >= 100 && b <= 999 ? [a, b] as [number, number] : null;
  }, (p) => p.join());
  const signOf = (a: number, b: number) => (a < b ? '<' : a > b ? '>' : '=');
  const cmp: FillItem[] = pairs.map(([a, b]) => ({ text: `${a} {} ${b}`, answers: [signOf(a, b)] }));
  const lines: MissingLine[] = [
    { start: 0, step: 100, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
    { start: int(r, 10, 89) * 10, step: 10, count: 11, shown: hiddenTicks(r, 11, int(r, 4, 5)) },
  ].filter((l) => l.start + l.step * 10 <= 1000);
  const asc = toOrder(r, unique(r, 5, threeDigits, String), 5);
  const near = unique(r, 4, (rr) => {
    const v = threeDigits(rr);
    return v % 10 !== 5 && v % 10 !== 0 && Math.floor(v / 10) % 10 !== 5 ? v : null;
  }, String);
  const round: FillItem[] = near.map((v, i) => (i < 2
    ? { text: `Zecea cea mai apropiată de ${v} este {}.`, answers: [String(Math.round(v / 10) * 10)] }
    : { text: `Suta cea mai apropiată de ${v} este {}.`, answers: [String(Math.round(v / 100) * 100)] }));
  return {
    instruction: 'Compară, ordonează și așază pe axă numerele până la 1000.',
    help: 'Comparăm întâi sutele; dacă sutele sunt egale, zecile; dacă și zecile sunt egale, unitățile.',
    note: 'Pentru adult: la „cea mai apropiată”, copilul se gândește între ce zeci (sute) stă numărul și la care e mai aproape.',
    tasks: [
      { t: 'fill', heading: 'Scrie semnul potrivit: <, > sau =.', items: cmp, cols: 3 },
      m4({ t: 'missing', heading: 'Scrie numerele care lipsesc pe axă.', lines }),
      m4({ t: 'order', heading: 'Scrie numerele în ordine crescătoare.', items: [{ nums: asc, dir: 'asc' }] }),
      { t: 'fill', heading: 'Rotunjește: scrie numărul cel mai apropiat.', items: round },
    ],
  };
}

// ───────────────────────── p6inm — multiplication and division (clasa a II-a) ─────────────────────────

export function inmSheet(n: number, r: Rand): P6Body {
  const x = times();
  if (n === 1) {
    const reps = unique(r, 3, (rr) => {
      const a = int(rr, 2, 9), k = int(rr, 3, 5);
      return { text: `${Array.from({ length: k }, () => a).join(' + ')} = {} ${x} {} = {}`, answers: [k, a, a * k] };
    }, (f) => f.text);
    const props = shuffle(unique(r, 6, (rr) => {
      const a = int(rr, 2, 9), b = int(rr, 2, 9);
      const kind = int(rr, 0, 3);
      if (kind === 0 && a !== b) return { text: `${a} ${x} ${b} = ${b} ${x} {}`, answers: [String(a)] };
      if (kind === 1) return rr() < 0.5 ? { text: `${a} ${x} 1 = {}`, answers: [String(a)] } : { text: `1 ${x} ${b} = {}`, answers: [String(b)] };
      if (kind === 2) return rr() < 0.5 ? { text: `${a} ${x} 0 = {}`, answers: ['0'] } : { text: `0 ${x} ${b} = {}`, answers: ['0'] };
      return a !== b && a * b <= 100 ? { text: `${a} ${x} {} = ${b} ${x} ${a}`, answers: [String(b)] } : null;
    }, (f) => f.text), r);
    const three = unique(r, 2, (rr) => {
      const a = int(rr, 2, 5), b = int(rr, 2, 5), c = int(rr, 2, 5);
      return a * b * c <= 100 ? { text: `${a} ${x} ${b} ${x} ${c} = {} ${x} ${c} = {}`, answers: [String(a * b), String(a * b * c)] } : null;
    }, (f) => f.text);
    const words = unique(r, 4, (rr) => {
      const a = int(rr, 2, 9), b = int(rr, 2, 9);
      const kind = int(rr, 0, 3);
      if (kind === 0) return { text: `Factorii sunt ${a} și ${b}. Produsul este {}.`, answers: [String(a * b)] };
      if (kind === 1) return { text: `Produsul este ${a * b}, un factor este ${a}. Celălalt factor este {}.`, answers: [String(b)] };
      if (kind === 2) return { text: `Dublul lui ${a} este {}; triplul lui ${b} este {}.`, answers: [String(2 * a), String(3 * b)] };
      return { text: `De ${b} ori mai mult decât ${a} înseamnă {}.`, answers: [String(a * b)] };
    }, (f) => f.text.replace(/\d+/g, '#'));
    return {
      instruction: 'Înmulțirea: o adunare repetată, scrisă mai scurt.',
      help: `4 + 4 + 4 = 3 ${x} 4. Ordinea factorilor nu schimbă produsul. Ori 1: același număr; ori 0: zero.`,
      note: 'Pentru adult: la înmulțirea cu trei factori, copilul înmulțește întâi primii doi, apoi rezultatul cu al treilea.',
      tasks: [
        m4({ t: 'eq', heading: 'Scrie adunarea ca înmulțire și calculează.', items: reps, cols: 1, example: true }),
        { t: 'fill', heading: 'Completează.', items: props.slice(0, 6), cols: 3 },
        { t: 'fill', heading: 'Calculează în ordine, de la stânga la dreapta.', items: three, cols: 2 },
        { t: 'fill', heading: 'Factori și produs.', items: words },
      ],
    };
  }
  const checks = unique(r, 4, (rr) => {
    const b = int(rr, 2, 9), q = int(rr, 2, 10);
    return { text: `${b * q} : ${b} = {}, pentru că {} ${x} ${b} = ${b * q}`, answers: [q, q] };
  }, (f) => f.text);
  const terms = unique(r, 4, (rr) => {
    const b = int(rr, 2, 9), q = int(rr, 2, 10);
    const kind = int(rr, 0, 3);
    if (kind === 0) return { text: `Deîmpărțitul este ${b * q}, împărțitorul este ${b}. Câtul este {}.`, answers: [String(q)] };
    if (kind === 1) return { text: `De ${b} ori mai puțin decât ${b * q} înseamnă {}.`, answers: [String(q)] };
    if (kind === 2) return { text: `Câtul este ${q}, împărțitorul este ${b}. Deîmpărțitul este {}.`, answers: [String(b * q)] };
    const h = int(rr, 2, 20) * 2;
    return { text: `Jumătatea lui ${h} este {}; sfertul lui ${h * 2} este {}.`, answers: [String(h / 2), String(h / 2)] };
  }, (f) => f.text.replace(/\d+/g, '#'));
  const special = shuffle(unique(r, 6, (rr) => {
    const a = int(rr, 2, 9);
    const kind = int(rr, 0, 2);
    if (kind === 0) return { text: `${a} : 1 = {}`, answers: [String(a)] };
    if (kind === 1) return { text: `${a} : ${a} = {}`, answers: ['1'] };
    return { text: `0 : ${a} = {}`, answers: ['0'] };
  }, (f) => f.text), r);
  return {
    instruction: 'Împărțirea: împărțim în părți egale; verificăm prin înmulțire.',
    help: `Proba împărțirii: cât ${x} împărțitor = deîmpărțit. Jumătatea: împărțim la 2; sfertul: la 4.`,
    note: 'Pentru adult: nu se împarte niciodată la 0; 0 împărțit la orice număr (diferit de 0) dă 0.',
    tasks: [
      m4({ t: 'eq', heading: 'Împarte și fă proba.', items: checks, cols: 1, example: true }),
      { t: 'fill', heading: 'Deîmpărțit, împărțitor, cât.', items: terms },
      { t: 'fill', heading: 'Calculează.', items: special, cols: 3 },
    ],
  };
}

// ───────────────────────── p6prob — problems with multiplication and division (clasa a II-a) ─────────────────────────

type Q = ProblemItem['qs'][number];
/** An operation of a problem (the multiplication and the division sign as on the page). */
const q = (text: string, a: number, op: string, b: number, r: number, unit: string): Q => ({ q: text, a, op: op as Q['op'], b, r, unit });

/** Our problems: one or two steps; the second step uses the answer of the first. */
const PROBLEMS: ((r: Rand, x: string) => ProblemItem | null)[] = [
  (r, x) => {
    const k = int(r, 3, 9), e = int(r, 3, 8);
    return { text: `Într-o cutie sunt ${cnt(e, 'creioane')}. Un copil are ${k} cutii la fel.`, qs: [q('Câte creioane are copilul?', k, x, e, k * e, 'creioane')] };
  },
  (r) => {
    const k = int(r, 2, 6), e = int(r, 3, 9);
    return { text: `${k * e} elevi se așază câte ${e} la o masă.`, qs: [q('Câte mese ocupă?', k * e, ':', e, k, 'mese')] };
  },
  (r) => {
    const k = int(r, 2, 5), e = int(r, 2, 10);
    return { text: `Bunica împarte în mod egal ${cnt(k * e, 'nuci')} la ${k} nepoți.`, qs: [q('Câte nuci primește fiecare nepot?', k * e, ':', k, e, 'nuci')] };
  },
  (r, x) => {
    const k = int(r, 3, 6), e = int(r, 4, 9), extra = int(r, 5, 30);
    return k * e + extra <= 100 ? {
      text: `Pe ${k} rafturi sunt câte ${cnt(e, 'cărți')}. Pe masă mai sunt ${cnt(extra, 'cărți')}.`,
      qs: [q('Câte cărți sunt pe rafturi?', k, x, e, k * e, 'cărți'), q('Câte cărți sunt în total?', k * e, '+', extra, k * e + extra, 'cărți')],
    } : null;
  },
  (r, x) => {
    const k = int(r, 2, 5), e = int(r, 5, 10), have = int(r, 60, 100);
    return k * e <= have ? {
      text: `Un elev are ${have} de lei. Cumpără ${k} caiete, fiecare cu ${cnt(e, 'lei')}.`,
      qs: [q('Cât costă caietele?', k, x, e, k * e, 'lei'), q('Câți lei îi rămân elevului?', have, MINUS, k * e, have - k * e, 'lei')],
    } : null;
  },
  (r, x) => {
    const a = int(r, 3, 9), k = int(r, 2, 4);
    return a * k + a <= 100 ? {
      text: `Într-un coș sunt ${cnt(a, 'mere')}. În alt coș sunt de ${k} ori mai multe mere.`,
      qs: [q('Câte mere sunt în al doilea coș?', a, x, k, a * k, 'mere'), q('Câte mere sunt în ambele coșuri?', a * k, '+', a, a * k + a, 'mere')],
    } : null;
  },
  (r) => {
    const k = int(r, 2, 5), b = int(r, 3, 9);
    return {
      text: `Un copil are ${cnt(b * k, 'timbre')}. Sora lui are de ${k} ori mai puține timbre.`,
      qs: [q('Câte timbre are sora lui?', b * k, ':', k, b, 'timbre'), q('Câte timbre au împreună?', b * k, '+', b, b * k + b, 'timbre')],
    };
  },
  (r, x) => {
    const k = int(r, 3, 6), e = int(r, 3, 8), gone = int(r, 2, 9);
    return gone < k * e ? {
      text: `Într-o livadă sunt ${k} rânduri a câte ${cnt(e, 'pomi')}. ${gone === 1 ? 'Un pom s-a uscat' : `${gone} pomi s-au uscat`}.`,
      qs: [q('Câți pomi erau în livadă?', k, x, e, k * e, 'pomi'), q('Câți pomi au rămas?', k * e, MINUS, gone, k * e - gone, 'pomi')],
    } : null;
  },
  (r) => {
    const k = int(r, 2, 4), e = int(r, 3, 8), left = int(r, 1, 9);
    const total = k * e + left;
    return total <= 100 ? {
      text: `O fetiță avea ${cnt(total, 'flori')}. A păstrat ${left === 1 ? 'o floare' : `${left} flori`}, iar pe celelalte le-a pus în mod egal în ${k} vaze.`,
      qs: [q('Câte flori a pus în vaze?', total, MINUS, left, k * e, 'flori'), q('Câte flori sunt într-o vază?', k * e, ':', k, e, 'flori')],
    } : null;
  },
  (r, x) => {
    const e = int(r, 2, 6), k = int(r, 3, 8);
    return { text: `Un bilet la teatru de păpuși costă ${cnt(e, 'lei')}. Merg ${k} copii.`, qs: [q('Cât plătesc copiii pentru bilete?', k, x, e, k * e, 'lei')] };
  },
];

export function probSheet(r: Rand): P6Body {
  const x = times();
  const order = shuffle(range(0, PROBLEMS.length - 1), r);
  const items: ProblemItem[] = [];
  for (const k of order) {
    if (items.length === 4) break;
    for (let t = 0; t < 50; t++) {
      const p = PROBLEMS[k](r, x);
      if (p) {
        items.push(p);
        break;
      }
    }
  }
  // at least two two-step problems: the one-step ones at the end give their place to one
  for (let k = items.length - 1; k >= 0 && items.filter((p) => p.qs.length > 1).length < 2; k--) {
    if (items[k].qs.length > 1) continue;
    for (let t = 0; t < 50; t++) {
      const p = PROBLEMS[pick(r, [3, 4, 5, 6, 7, 8])](r, x);
      if (p && !items.some((o) => o.text === p.text)) {
        items[k] = p;
        break;
      }
    }
  }
  return {
    instruction: 'Citește problema. Scrie operația în căsuțe: numărul, semnul, numărul și rezultatul.',
    help: `„De mai multe ori câte…”: înmulțire (${x}). „În mod egal”, „de n ori mai puțin”: împărțire (:).`,
    note: 'Pentru adult: la problemele cu a) și b), răspunsul de la a) se folosește la b).',
    tasks: [{ t: 'problem', heading: 'Rezolvă problemele.', items }],
  };
}
