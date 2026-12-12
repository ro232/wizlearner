import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { M2_LEVELS, m2Parts, type M2Kind, type M2Level } from './mate2-sets';

/**
 * The numbers of the second lot of mathematics sheets (mate2-sets.ts lists the items, mate2-pages.ts draws them): every
 * sheet is made from its item and its variant by a seeded generator, so the page, its answers and the tests always agree.
 * The first variant is the sheet the item always prints; „Altă variantă” draws the others under the same rules.
 *
 * The method of the decompositions is the one taught in class:
 * - casa numerelor: the number on the roof, each floor two numbers that make it;
 * - the branches („descompune”): the number on top, two branches down to its two parts;
 * - trecerea peste 10: the first term stays; the second is split under it so that the first part makes ten with the first
 *   term („zece rotund”): 4 + 8 = 4 + 6 + 2 = 10 + 2 = 12; in a subtraction the first part is the units of the minuend:
 *   14 − 7 = 14 − 4 − 3 = 10 − 3 = 7;
 * - până la 100: the second term split into tens and units, 36 + 27 = 36 + 20 + 7 = 56 + 7 = 63, 63 − 28 = 63 − 20 − 8 =
 *   43 − 8 = 35 (in clasa I a number of one digit, to the next ten: 38 + 5 = 38 + 2 + 3 = 40 + 3 = 43).
 */

export const MINUS = '−';
/** The multiplication as the generators write it; printed with the sheet's sign (mul-sign.ts). */
export const DOT = '·';

/** A house of numbers: the number on the roof, the floors (two numbers each), the side of each floor that is printed. */
export interface House { n: number; rows: [number, number][]; given: (0 | 1)[] }
/** A number with two branches: `hide` is what the child writes (the top, a part, or both parts in a way of their own). */
export interface Branch { top: number; parts: [number, number]; hide: 'top' | 0 | 1 | 'both' }
/** `n` pictures in two groups of `a` and `b`. */
export interface PicSplit { n: number; a: number; b: number; icon: string }
/** A line with boxes: „{}” is a box; `answers` in the order of the boxes; `alt` another right way, for the answers page. */
export interface Eq { text: string; answers: number[]; alt?: string }
/**
 * An operation done by decomposition: a op b = a op x op y = mid op y = r, the branches under b (x and y).
 * `mode`: the example (everything written), the split given (the branches written), or every box empty; `midShown`: the
 * ten (or the round ten) printed, not a box; `frames`: two ten-frames with dots beside it (clasa pregătitoare).
 */
export interface Chain { a: number; op: '+' | '−'; b: number; x: number; y: number; mid: number; r: number; mode: 'example' | 'given' | 'empty'; midShown: boolean; frames?: boolean }
/** A finished operation to check by its proof: right or wrong. */
export interface Check { text: string; right: boolean; correct: number }
/** A kind of thing counted on a data sheet. */
export interface DataKind { icon: string; name: string; many: 'mulți' | 'multe'; count: number }
/** A question about the data: a box for a number, or the pictures to circle one of. */
export interface Ask { text: string; answer: number | string; pick?: boolean }

export type M2Task =
  | { t: 'houses'; heading: string; houses: House[] }
  | { t: 'branches'; heading: string; items: Branch[]; example?: boolean; perRow?: number }
  | { t: 'pics'; heading: string; items: PicSplit[]; example?: boolean }
  | { t: 'eq'; heading: string; items: Eq[]; cols: number; example?: boolean }
  | { t: 'sticks'; heading: string; items: number[]; example?: boolean }
  | { t: 'draw'; heading: string; items: number[] }
  | { t: 'chain'; heading: string; items: Chain[] }
  | { t: 'check'; heading: string; items: Check[] }
  | { t: 'count'; heading: string; kinds: DataKind[]; scene: { k: number; col: number; row: number }[]; cols: number; rows: number }
  | { t: 'bars'; heading: string; kinds: DataKind[]; inTable: boolean[]; max: number; cells?: boolean }
  | { t: 'ask'; heading: string; items: Ask[]; kinds: DataKind[] }
  | { t: 'solids'; heading: string; rows: { solid: Solid; objects: SolidObject[] }[] };

export type Solid = 'cub' | 'cuboid' | 'cilindru' | 'sferă';
/** A thing of everyday life with the shape of a solid. */
export interface SolidObject { icon: string; name: string; solid: Solid }

export interface M2Sheet { item: string; level: M2Level; title: string; instruction: string; help?: string; note: string; tasks: M2Task[] }

// ───────────────────────── the names of the sets ─────────────────────────

/**
 * The title of each set in the catalogue and on the answers page (the class is added: „Casa numerelor până la 6 (clasa
 * pregătitoare)”). „Adunări”, not „Adunarea”: a search for „adunare” finds the sheet of additions (math:add) first.
 */
export const M2_TITLES: Record<M2Kind, string[]> = {
  casa: ['Casa numerelor până la 6', 'Casa numerelor până la 10', 'Casa numerelor până la 10', 'Casa numerelor până la 20'],
  desc: ['Descompunerea numerelor cu imagini', 'Descompunerea numerelor până la 10', 'Descompunerea numerelor până la 10', 'Descompunerea numerelor până la 20'],
  zu: ['Zeci și unități: numără bețișoarele', 'Zeci și unități: formează numărul'],
  p10: ['Trecerea peste 10: adunări cu buline', 'Trecerea peste 10: scăderi cu buline', 'Trecerea peste 10: adunări', 'Trecerea peste 10: scăderi', 'Trecerea peste 10: adunări și scăderi'],
  dc: ['Adunări și scăderi prin descompunere până la 100', 'Adunări prin descompunere', 'Scăderi prin descompunere', 'Adunări și scăderi prin descompunere'],
  proba: ['Proba adunării și a scăderii', 'Proba operațiilor'],
  dtab: ['Date: numără și înregistrează', 'Tabele și diagrame cu bare', 'Diagrama cu bare'],
  corp: ['Corpuri geometrice în jurul nostru', 'Corpuri geometrice în jurul nostru'],
};

/** The button of a set in the picker (after the class). */
export const M2_SHORT: Record<M2Kind, string[]> = {
  casa: ['până la 6', 'până la 10', 'până la 10, cu 0', 'până la 20'],
  desc: ['cu imagini', 'până la 10', 'până la 10, în mai multe feluri', 'până la 20 (10 + 4)'],
  zu: ['bețișoare', 'formează numărul'],
  p10: ['adunarea cu buline', 'scăderea cu buline', 'adunarea', 'scăderea', 'adunări și scăderi'],
  dc: ['până la 100, la zeci', 'adunarea', 'scăderea', 'adunări și scăderi'],
  proba: ['adunarea și scăderea', 'toate operațiile'],
  dtab: ['numără și înregistrează', 'tabel și diagramă cu bare', 'diagrama cu bare'],
  corp: ['cub, cuboid, sferă', 'și cilindrul; fețele'],
};

export const M2_LEVEL_LONG: Record<M2Level, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

export function m2Name(item: string): string {
  const [kind, n] = m2Parts(item)!;
  return `${M2_TITLES[kind][n - 1]} (${M2_LEVEL_LONG[(M2_LEVELS[kind] as M2Level[])[n - 1]]})`;
}

// ───────────────────────── seeded helpers ─────────────────────────

type Rand = () => number;
const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
/** `k` different numbers of lo…hi, in increasing order. */
function distinctSorted(r: Rand, lo: number, hi: number, k: number): number[] {
  return shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), r).slice(0, k).sort((a, b) => a - b);
}
/** `k` items made by `make`, none twice (by its key). */
function unique<T>(r: Rand, k: number, make: (r: Rand) => T, key: (t: T) => string = (t) => JSON.stringify(t)): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < k && tries < 5000; tries++) {
    const t = make(r);
    if (seen.has(key(t))) continue;
    seen.add(key(t));
    out.push(t);
  }
  return out;
}

/** Pictures to count, each clearly one thing (icons.json; none of hints/picture-words.ts). */
export const COUNT_ICONS = ['🍎', '🍓', '🐟', '⭐', '🌷', '🐝', '🎈', '🦋', '🥕', '🍐', '🐢', '🍄', '🍒', '🐌'];

// ───────────────────────── Casa numerelor ─────────────────────────

/** The house of `n`: floors (a, n − a) for a from `from` to `to` (down when `from` > `to`), a printed side for each. */
function house(r: Rand, n: number, from: number, to: number, mixed: boolean): House {
  const rows: [number, number][] = [];
  const step = from <= to ? 1 : -1;
  for (let a = from; a !== to + step; a += step) rows.push([a, n - a]);
  const order = mixed ? shuffle(rows, r) : rows;
  // one side printed on every floor, never the same side on all floors
  for (;;) {
    const given = order.map(() => (r() < 0.5 ? 0 : 1) as 0 | 1);
    if (given.length < 2 || new Set(given).size === 2) return { n, rows: order, given };
  }
}

/** Rows of operations, one for each sign of `ops`, made by `make`, none twice. */
function opRows(r: Rand, ops: string[], make: (op: string, r: Rand) => number[]): [string, number, number][] {
  const seen = new Set<string>();
  return ops.map((op) => {
    for (;;) {
      const [a, b] = make(op, r);
      if (seen.has(`${op}${a},${b}`)) continue;
      seen.add(`${op}${a},${b}`);
      return [op, a, b];
    }
  });
}

/** „n = a + {}”, „n = {} + b”, „a + {} = n”, „{} + b = n” for numbers of `ns`. */
function splitEqs(r: Rand, ns: number[], k: number, zero = false): Eq[] {
  return unique(r, k, (rr) => {
    const n = pick(rr, ns);
    const a = int(rr, zero ? 0 : 1, zero ? n : n - 1);
    const b = n - a;
    switch (int(rr, 0, 3)) {
      case 0: return { text: `${n} = ${a} + {}`, answers: [b] };
      case 1: return { text: `${n} = {} + ${b}`, answers: [a] };
      case 2: return { text: `${a} + {} = ${n}`, answers: [b] };
      default: return { text: `{} + ${b} = ${n}`, answers: [a] };
    }
  }, (e) => e.text);
}

/** The forms of a number of 11–20 with its ten: „14 = 10 + {}”, „{} = 10 + 7”, „10 + 5 = {}”, „13 = {} + 3”. */
function tenEqs(r: Rand, k: number): Eq[] {
  return unique(r, k, (rr) => {
    const n = int(rr, 11, 19);
    const u = n - 10;
    switch (int(rr, 0, 3)) {
      case 0: return { text: `${n} = 10 + {}`, answers: [u] };
      case 1: return { text: `{} = 10 + ${u}`, answers: [n] };
      case 2: return { text: `10 + ${u} = {}`, answers: [n] };
      default: return { text: `${n} = {} + ${u}`, answers: [10] };
    }
  }, (e) => e.text);
}

function casaSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  switch (n) {
    case 1:
      return {
        title: 'Casa numerelor',
        instruction: 'Pe fiecare etaj, două numere care împreună fac numărul de pe acoperiș.',
        help: 'Pe acoperiș este numărul. Pe fiecare etaj scrie numărul care lipsește.',
        note: 'Pentru adult: copilul poate număra pe degete sau cu jetoane; numerele de pe etaje fac împreună numărul de pe acoperiș.',
        tasks: [
          { t: 'houses', heading: 'Completează casele.', houses: [3, 4, 5, 6].map((k) => house(r, k, 1, k - 1, false)) },
          { t: 'eq', heading: 'Scrie numărul care lipsește.', items: splitEqs(r, [3, 4, 5, 6], 6), cols: 3 },
        ],
      };
    case 2:
      return {
        title: 'Casa numerelor',
        instruction: 'Pe fiecare etaj, două numere care împreună fac numărul de pe acoperiș.',
        help: 'Pe acoperiș este numărul. Pe fiecare etaj scrie numărul care lipsește.',
        note: 'Pentru adult: casele se completează de sus în jos; copilul observă că primul număr crește cu 1, iar al doilea scade cu 1.',
        tasks: [
          { t: 'houses', heading: 'Completează casele.', houses: [7, 8, 9, 10].map((k) => house(r, k, 1, k - 1, false)) },
          { t: 'eq', heading: 'Scrie numărul care lipsește.', items: splitEqs(r, [7, 8, 9, 10], 6), cols: 3 },
        ],
      };
    case 3: {
      const ns = distinctSorted(r, 6, 10, 3);
      return {
        title: 'Casa numerelor',
        instruction: 'Completează casele. Etajele nu sunt în ordine.',
        help: 'Pe fiecare etaj, cele două numere adunate fac numărul de pe acoperiș. Și 0 poate locui în casă.',
        note: 'Pentru adult: în fiecare casă apar toate descompunerile, cu 0 cu tot (0 + 7 și 7 + 0).',
        tasks: [
          { t: 'houses', heading: 'Completează casele.', houses: ns.map((k) => house(r, k, 0, k, true)) },
          { t: 'eq', heading: 'Scrie numărul care lipsește.', items: splitEqs(r, [6, 7, 8, 9, 10], 8, true), cols: 2 },
        ],
      };
    }
    default: {
      const ns = distinctSorted(r, 12, 16, 3);
      return {
        title: 'Casa numerelor',
        instruction: 'Pe fiecare etaj, două numere până la 10 care fac numărul de pe acoperiș.',
        help: 'Primul etaj are mereu un 10: 14 = 10 + 4.',
        note: 'Pentru adult: numerele de pe etaje sunt cel mult 10; descompunerile pregătesc trecerea peste 10.',
        tasks: [
          { t: 'houses', heading: 'Completează casele.', houses: ns.map((k) => house(r, k, 10, k - 10, false)) },
          { t: 'eq', heading: 'Scrie numărul care lipsește.', items: tenEqs(r, 8), cols: 2 },
        ],
      };
    }
  }
}

// ───────────────────────── Descompunerea numerelor ─────────────────────────

function branch(r: Rand, n: number, lo: number, hide: Branch['hide']): Branch {
  const a = int(r, lo, n - lo);
  return { top: n, parts: [a, n - a], hide };
}

function descSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  switch (n) {
    case 1: {
      const ns = distinctSorted(r, 3, 10, 6);
      const icons = shuffle(COUNT_ICONS, r).slice(0, 6);
      return {
        title: 'Descompunerea numerelor',
        instruction: 'Numără imaginile din fiecare grup și scrie câte sunt.',
        help: 'Primul exercițiu este exemplul.',
        note: 'Pentru adult: copilul numără imaginile din stânga, apoi pe cele din dreapta; împreună fac numărul scris.',
        tasks: [
          { t: 'pics', heading: 'Câte sunt în fiecare grup?', items: ns.map((k, i) => { const a = int(r, 1, k - 1); return { n: k, a, b: k - a, icon: icons[i] }; }), example: true },
          { t: 'branches', heading: 'Descompune numărul: scrie numărul care lipsește.', items: unique(r, 8, (rr) => branch(rr, int(rr, 3, 7), 1, rr() < 0.5 ? 0 : 1)) },
        ],
      };
    }
    case 2:
      return {
        title: 'Descompunerea numerelor',
        instruction: 'Cele două numere de jos fac împreună numărul de sus.',
        help: 'Primul exercițiu este exemplul. Unde lipsește numărul de sus, adună cele două numere de jos.',
        note: 'Pentru adult: copilul poate folosi degetele sau jetoane; de sus în jos descompune, de jos în sus compune.',
        tasks: [
          {
            t: 'branches', heading: 'Completează.', example: true, perRow: 4,
            items: unique(r, 12, (rr) => branch(rr, int(rr, 4, 10), 1, 0), (b) => `${b.top}/${b.parts}`).map((b, i) => ({ ...b, hide: i % 4 === 3 ? 'top' : ((i * 7 + int(r, 0, 1)) % 2) as 0 | 1 })),
          },
        ],
      };
    case 3: {
      const twice = distinctSorted(r, 6, 10, 2);
      return {
        title: 'Descompunerea numerelor',
        instruction: 'Cele două numere de jos fac împreună numărul de sus.',
        help: 'La exercițiul 2 sunt mai multe răspunsuri bune: scrie de fiecare dată alte două numere.',
        note: 'Pentru adult: la exercițiul 2 orice descompunere corectă este bună, dacă cele trei sunt diferite.',
        tasks: [
          { t: 'branches', heading: 'Scrie numărul care lipsește.', perRow: 4, items: unique(r, 8, (rr) => branch(rr, int(rr, 5, 10), 1, pick(rr, ['top', 0, 1] as const)), (b) => `${b.top}/${b.parts}`) },
          { t: 'branches', heading: 'Descompune fiecare număr în trei feluri diferite.', perRow: 3, items: twice.flatMap((k) => [0, 1, 2].map(() => ({ top: k, parts: [1, k - 1] as [number, number], hide: 'both' as const }))) },
        ],
      };
    }
    default:
      return {
        title: 'Descompunerea numerelor',
        instruction: 'Descompune numerele până la 20.',
        help: '14 are 1 zece și 4 unități: 14 = 10 + 4.',
        note: 'Pentru adult: descompunerea în 10 și unități, și în alte două numere, pregătește trecerea peste 10.',
        tasks: [
          { t: 'branches', heading: 'Descompune în 10 și unități.', perRow: 4, items: unique(r, 8, (rr) => { const k = int(rr, 11, 20); return { top: k, parts: [10, k - 10] as [number, number], hide: pick(rr, ['top', 0, 1, 1] as const) }; }, (b) => String(b.top)) },
          { t: 'branches', heading: 'Scrie numărul care lipsește.', perRow: 4, items: unique(r, 4, (rr) => { const k = int(rr, 11, 18); const a = int(rr, k - 9, 9); return { top: k, parts: [a, k - a] as [number, number], hide: (rr() < 0.5 ? 0 : 1) as 0 | 1 }; }, (b) => String(b.top)) },
          { t: 'eq', heading: 'Scrie numărul care lipsește.', items: tenEqs(r, 6), cols: 3 },
        ],
      };
  }
}

// ───────────────────────── Zeci și unități ─────────────────────────

const twoDigit = (r: Rand) => int(r, 1, 9) * 10 + int(r, 0, 9);

function zuSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  if (n === 1) {
    const sticks = unique(r, 4, (rr) => int(rr, 1, 9) * 10 + int(rr, 1, 9), String);
    return {
      title: 'Zeci și unități',
      instruction: 'Numără zecile (mănunchiurile) și unitățile (bețișoarele singure).',
      help: 'Un mănunchi legat are 10 bețișoare: o zece. Primul exercițiu este exemplul.',
      note: 'Pentru adult: zecile se scriu primele, unitățile după ele: 3 zeci și 4 unități = 34.',
      tasks: [
        { t: 'sticks', heading: 'Câte zeci și câte unități? Ce număr este?', items: sticks, example: true },
        { t: 'eq', heading: 'Scrie zecile și unitățile.', cols: 1, items: unique(r, 3, (rr) => { const k = twoDigit(rr); const t = Math.floor(k / 10); const u = k % 10; return { text: `${k} = {} zeci și {} unități = {} + {}`, answers: [t, u, t * 10, u] }; }, (e) => e.text) },
      ],
    };
  }
  return {
    title: 'Zeci și unități',
    instruction: 'Formează numerele din zeci și unități.',
    note: 'Pentru adult: la exercițiul 3, un mănunchi de 10 bețișoare poate fi desenat ca o liniuță mai groasă sau ca un dreptunghi.',
    tasks: [
      { t: 'eq', heading: 'Ce număr este?', cols: 2, items: unique(r, 6, (rr) => { const t = int(rr, 1, 9); const u = int(rr, 0, 9); return { text: `${t} ${t === 1 ? 'zece' : 'zeci'} și ${u} ${u === 1 ? 'unitate' : 'unități'} = {}`, answers: [t * 10 + u] }; }, (e) => e.text) },
      {
        t: 'eq', heading: 'Scrie numărul care lipsește.', cols: 3,
        items: unique(r, 6, (rr) => {
          const t = int(rr, 1, 9) * 10;
          const u = int(rr, 1, 9);
          switch (int(rr, 0, 2)) {
            case 0: return { text: `{} = ${t} + ${u}`, answers: [t + u] };
            case 1: return { text: `${t} + ${u} = {}`, answers: [t + u] };
            default: return { text: `${t + u} = {} + ${u}`, answers: [t] };
          }
        }, (e) => e.text),
      },
      { t: 'draw', heading: 'Desenează mănunchiurile și bețișoarele.', items: unique(r, 3, (rr) => int(rr, 2, 5) * 10 + int(rr, 1, 9), String) },
    ],
  };
}

// ───────────────────────── Trecerea peste 10 ─────────────────────────

/** a + b with the sum 11–18: b split into 10 − a and the rest. */
export function addChain(a: number, b: number, mode: Chain['mode'], midShown: boolean, frames = false): Chain {
  const x = 10 - (a % 10);
  return { a, op: '+', b, x, y: b - x, mid: a + x, r: a + b, mode, midShown, frames };
}
/** a − b with a − b crossing the ten: b split into the units of a and the rest. */
export function subChain(a: number, b: number, mode: Chain['mode'], midShown: boolean, frames = false): Chain {
  const x = a % 10;
  return { a, op: '−', b, x, y: b - x, mid: a - x, r: a - b, mode, midShown, frames };
}
/** a + b or a − b by tens and units of b (clasa a II-a): 36 + 27 = 36 + 20 + 7. */
export function tensChain(a: number, op: '+' | '−', b: number, mode: Chain['mode']): Chain {
  const x = b - (b % 10);
  const y = b % 10;
  const mid = op === '+' ? a + x : a - x;
  return { a, op, b, x, y, mid, r: op === '+' ? mid + y : mid - y, mode, midShown: false };
}

const add10 = (r: Rand, minA = 2): number[] => { for (;;) { const a = int(r, minA, 9); const b = int(r, 2, 9); if (a + b >= 11) return [a, b]; } };
const sub10 = (r: Rand): number[] => { for (;;) { const a = int(r, 11, 18); const b = int(r, 2, 9); if (b > a % 10) return [a, b]; } };

/** The rows of a sheet: the example first, then `given` rows with the split written, the rest empty. */
function chainRows(r: Rand, k: number, given: number, make: (r: Rand) => number[], build: (ab: number[], mode: Chain['mode']) => Chain): Chain[] {
  const pairs = unique(r, k, make, (p) => p.join());
  return pairs.map((p, i) => build(p, i === 0 ? 'example' : i <= given ? 'given' : 'empty'));
}

function p10Sheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  const ADD_I = 'Primul număr rămâne. Pe al doilea îl descompui, ca să faci 10 cu primul.';
  const SUB_I = 'Descompui al doilea număr: scazi întâi unitățile primului, până la 10.';
  switch (n) {
    case 1:
      return {
        title: 'Trecerea peste 10',
        instruction: 'Adună trecând peste 10. Umple întâi primul cadran până la 10.',
        help: 'Bulinele goale din primul cadran și cele din al doilea sunt cele două părți ale celui de-al doilea număr.',
        note: 'Pentru adult: primul rând este exemplul. Copilul colorează bulinele goale și numără câte au intrat până la 10.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: chainRows(r, 6, 0, (rr) => add10(rr, 5), ([a, b], m) => addChain(a, b, m, true, true)) }],
      };
    case 2:
      return {
        title: 'Trecerea peste 10',
        instruction: 'Scade trecând prin 10. Taie întâi bulinele din al doilea cadran.',
        help: 'Câte buline tai din al doilea cadran? Atâtea unități are primul număr. Restul le tai din cele 10.',
        note: 'Pentru adult: primul rând este exemplul. Copilul taie bulinele cu o linie și numără câte au rămas.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: chainRows(r, 6, 0, sub10, ([a, b], m) => subChain(a, b, m, true, true)) }],
      };
    case 3:
      return {
        title: 'Trecerea peste 10',
        instruction: ADD_I,
        help: '4 + 8 = 4 + 6 + 2 = 10 + 2 = 12. Primul rând este exemplul; la următoarele trei, descompunerea este scrisă.',
        note: 'Pentru adult: întrebarea-cheie este „Cât îi trebuie primului număr până la 10?”.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: chainRows(r, 7, 3, (rr) => add10(rr), ([a, b], m) => addChain(a, b, m, m !== 'empty')) }],
      };
    case 4:
      return {
        title: 'Trecerea peste 10',
        instruction: SUB_I,
        help: '14 − 7 = 14 − 4 − 3 = 10 − 3 = 7. Primul rând este exemplul; la următoarele trei, descompunerea este scrisă.',
        note: 'Pentru adult: întrebarea-cheie este „Câte unități are primul număr?”: pe acelea le scazi întâi.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: chainRows(r, 7, 3, sub10, ([a, b], m) => subChain(a, b, m, m !== 'empty')) }],
      };
    default: {
      const ops = [r() < 0.5 ? '+' : MINUS, ...shuffle(['+', '+', '+', MINUS, MINUS, MINUS], r)];
      const items = opRows(r, ops, (op, rr) => (op === '+' ? add10(rr) : sub10(rr))).map(([op, a, b], i) => {
        const mode = i === 0 ? 'example' : 'empty';
        return op === '+' ? addChain(a, b, mode, false) : subChain(a, b, mode, false);
      });
      return {
        title: 'Trecerea peste 10',
        instruction: 'Calculează prin descompunere, trecând prin 10. Atenție la semn!',
        help: 'La adunare faci 10 cu primul număr; la scădere scazi întâi unitățile primului număr.',
        note: 'Pentru adult: primul rând este exemplul; în celelalte copilul scrie singur și numărul 10.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items }],
      };
    }
  }
}

// ───────────────────────── Descompunere până la 100 ─────────────────────────

const addTen1 = (r: Rand) => { for (;;) { const a = int(r, 21, 88); const b = int(r, 2, 9); if (a % 10 >= 2 && (a % 10) + b > 10) return ['+', a, b]; } };
const subTen1 = (r: Rand) => { for (;;) { const a = int(r, 21, 98); const b = int(r, 2, 9); if (a % 10 >= 1 && b > a % 10) return ['−', a, b]; } };
/** 2 digits + 2 digits under 100, the units of b not 0; most cross the ten (36 + 27). */
const addTens = (r: Rand) => { for (;;) { const a = int(r, 12, 79); if (a % 10 === 0) continue; const b = int(r, 12, 69); const cross = (a % 10) + (b % 10) >= 10; if (b % 10 && a + b <= 99 && (cross || r() < 0.25)) return ['+', a, b]; } };
const subTens = (r: Rand) => { for (;;) { const a = int(r, 31, 98); const b = int(r, 12, a - 10); const cross = a % 10 < b % 10; if (b % 10 && b >= 11 && (cross || r() < 0.25)) return ['−', a, b]; } };

function dcRows(r: Rand, k: number, given: number, makers: ((r: Rand) => (string | number)[])[], build: (op: '+' | '−', a: number, b: number, m: Chain['mode']) => Chain): Chain[] {
  const order = Array.from({ length: k }, (_, i) => makers[i % makers.length]);
  const seen = new Set<string>();
  return order.map((make, i) => {
    let p = make(r);
    while (seen.has(p.join())) p = make(r);
    seen.add(p.join());
    return build(p[0] as '+' | '−', p[1] as number, p[2] as number, i === 0 ? 'example' : i <= given ? 'given' : 'empty');
  });
}

function dcSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  switch (n) {
    case 1:
      return {
        title: 'Adunarea și scăderea prin descompunere',
        instruction: 'Ajungi întâi la zecea întreagă, apoi adaugi sau scazi restul.',
        help: '38 + 5 = 38 + 2 + 3 = 40 + 3 = 43;   43 − 5 = 43 − 3 − 2 = 40 − 2 = 38. Primul rând este exemplul.',
        note: 'Pentru adult: la adunare, cât îi trebuie numărului până la zecea următoare; la scădere, câte unități are.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: dcRows(r, 7, 2, [addTen1, subTen1], (op, a, b, m) => (op === '+' ? addChain(a, b, m, m !== 'empty') : subChain(a, b, m, m !== 'empty'))) }],
      };
    case 2:
      return {
        title: 'Adunarea prin descompunere',
        instruction: 'Al doilea număr în zeci și unități: adună întâi zecile, apoi unitățile.',
        help: '36 + 27 = 36 + 20 + 7 = 56 + 7 = 63. Primul rând este exemplul.',
        note: 'Pentru adult: la unele rânduri descompunerea este scrisă; copilul o copiază în rând și calculează.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: dcRows(r, 7, 2, [addTens], (op, a, b, m) => tensChain(a, op, b, m)) }],
      };
    case 3:
      return {
        title: 'Scăderea prin descompunere',
        instruction: 'Al doilea număr în zeci și unități: scade întâi zecile, apoi unitățile.',
        help: '63 − 28 = 63 − 20 − 8 = 43 − 8 = 35. Primul rând este exemplul.',
        note: 'Pentru adult: la unele rânduri descompunerea este scrisă; copilul o copiază în rând și calculează.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: dcRows(r, 7, 2, [subTens], (op, a, b, m) => tensChain(a, op, b, m)) }],
      };
    default:
      return {
        title: 'Adunarea și scăderea prin descompunere',
        instruction: 'Al doilea număr în zeci și unități. Atenție la semn!',
        help: '36 + 27 = 36 + 20 + 7 = 56 + 7 = 63;   63 − 28 = 63 − 20 − 8 = 43 − 8 = 35.',
        note: 'Pentru adult: primul rând este exemplul; în celelalte copilul descompune singur.',
        tasks: [{ t: 'chain', heading: 'Descompune al doilea număr și calculează.', items: dcRows(r, 7, 0, shuffle([addTens, subTens], r), (op, a, b, m) => tensChain(a, op, b, m)) }],
      };
  }
}

// ───────────────────────── Proba operațiilor ─────────────────────────

/** „a + b = {}   proba: {} − {} = {}”: the sum, then the sum minus the second term gives the first. */
function addProof(a: number, b: number): Eq {
  return { text: `${a} + ${b} = {}   Proba: {} ${MINUS} {} = {}`, answers: [a + b, a + b, b, a], alt: `${a + b} ${MINUS} ${a} = ${b}` };
}
/** „a − b = {}   proba: {} + {} = {}”: the difference plus the subtrahend gives the minuend. */
function subProof(a: number, b: number): Eq {
  return { text: `${a} ${MINUS} ${b} = {}   Proba: {} + {} = {}`, answers: [a - b, a - b, b, a], alt: `${b} + ${a - b} = ${a}` };
}
/** „a · b = {}   proba: {} : {} = {}”: the product divided by one factor gives the other. */
function mulProof(a: number, b: number): Eq {
  return { text: `${a} ${DOT} ${b} = {}   Proba: {} : {} = {}`, answers: [a * b, a * b, b, a], alt: `${a * b} : ${a} = ${b}` };
}
/** „p : b = {}   proba: {} · {} = {}”: the quotient times the divisor gives the dividend. */
function divProof(p: number, b: number): Eq {
  return { text: `${p} : ${b} = {}   Proba: {} ${DOT} {} = {}`, answers: [p / b, p / b, b, p], alt: `${b} ${DOT} ${p / b} = ${p}` };
}

const addI = (r: Rand) => { const a = int(r, 11, 69); return [a, int(r, 11, Math.min(29, 99 - a))]; };
const subI = (r: Rand) => { const a = int(r, 30, 99); return [a, int(r, 11, a - 10)]; };
/** Three digits, no column over 9 (clasa a II-a: „fără trecere peste ordin”). */
const addII = (r: Rand) => { for (;;) { const a = int(r, 120, 680); const b = int(r, 110, 320); const ok = [1, 10, 100].every((p) => Math.floor(a / p) % 10 + Math.floor(b / p) % 10 <= 9); if (ok) return [a, b]; } };
const subII = (r: Rand) => { for (;;) { const a = int(r, 350, 989); const b = int(r, 110, a - 100); const ok = [1, 10, 100].every((p) => Math.floor(a / p) % 10 >= Math.floor(b / p) % 10); if (ok) return [a, b]; } };
const mulII = (r: Rand) => [int(r, 2, 10), int(r, 2, 10)];

/** A finished operation, right or wrong by 1 or by 10 (a wrong result is never negative). */
function check(r: Rand, op: string, a: number, b: number, right: boolean): Check {
  const correct = op === '+' ? a + b : op === MINUS ? a - b : op === DOT ? a * b : a / b;
  const offs = (correct > 20 ? [10, -10, 1, -1] : [1, -1, 2]).filter((o) => correct + o >= 0);
  const shown = right ? correct : correct + pick(r, offs);
  return { text: `${a} ${op} ${b} = ${shown}`, right, correct };
}

function probaSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  if (n === 1) {
    const ops = shuffle(['+', '+', '+', MINUS, MINUS, MINUS], r);
    const items = opRows(r, ops, (op, rr) => (op === '+' ? addI(rr) : subI(rr))).map(([op, a, b]) => (op === '+' ? addProof(a, b) : subProof(a, b)));
    const rights = shuffle([true, true, false, false], r);
    return {
      title: 'Proba operațiilor',
      instruction: 'Calculează, apoi fă proba: adunarea prin scădere, scăderea prin adunare.',
      help: 'Din sumă scazi un termen: obții celălalt termen. La diferență aduni scăzătorul: obții descăzutul.',
      note: 'Pentru adult: primul rând este exemplul. Dacă proba nu dă numărul de la început, calculul trebuie refăcut.',
      tasks: [
        { t: 'eq', heading: 'Calculează și fă proba.', items, cols: 1, example: true },
        { t: 'check', heading: 'Fă proba și scrie A (adevărat) sau F (fals).', items: rights.map((ok) => (r() < 0.5 ? check(r, '+', ...(addI(r) as [number, number]), ok) : check(r, MINUS, ...(subI(r) as [number, number]), ok))) },
      ],
    };
  }
  const items1 = opRows(r, shuffle(['+', '+', MINUS, MINUS], r), (op, rr) => (op === '+' ? addII(rr) : subII(rr))).map(([op, a, b]) => (op === '+' ? addProof(a, b) : subProof(a, b)));
  const items2 = opRows(r, shuffle([DOT, DOT, ':', ':'], r), (_, rr) => mulII(rr)).map(([op, a, b]) => (op === DOT ? mulProof(a, b) : divProof(a * b, b)));
  const rights = shuffle([true, true, false, false], r);
  return {
    title: 'Proba operațiilor',
    instruction: 'Calculează, apoi fă proba fiecărei operații.',
    help: 'Produsul împărțit la un factor dă celălalt factor. Câtul înmulțit cu împărțitorul dă deîmpărțitul.',
    note: 'Pentru adult: primul rând al fiecărui exercițiu este exemplul. Adunările și scăderile sunt fără trecere peste ordin.',
    tasks: [
      { t: 'eq', heading: 'Calculează și fă proba.', items: items1, cols: 1, example: true },
      { t: 'eq', heading: 'Calculează și fă proba.', items: items2, cols: 1, example: true },
      { t: 'check', heading: 'Fă proba și scrie A (adevărat) sau F (fals).', items: rights.map((ok, i) => { const [a, b] = mulII(r); return i % 2 ? check(r, ':', a * b, b, ok) : check(r, DOT, a, b, ok); }) },
    ],
  };
}

// ───────────────────────── Date ─────────────────────────

interface Theme { scene: string; kinds: [string, string, 'mulți' | 'multe'][] }
/** Things to count, by theme: the picture, the plural, the agreement of „mai mulți / mai multe”. */
export const DATA_THEMES: Theme[] = [
  { scene: 'În coșul cu fructe', kinds: [['🍎', 'mere', 'multe'], ['🍐', 'pere', 'multe'], ['🍓', 'căpșuni', 'multe'], ['🍌', 'banane', 'multe'], ['🍒', 'cireșe', 'multe']] },
  { scene: 'La fermă', kinds: [['🐔', 'găini', 'multe'], ['🐐', 'capre', 'multe'], ['🐄', 'vaci', 'multe'], ['🐖', 'porci', 'mulți'], ['🦆', 'rațe', 'multe']] },
  { scene: 'În cutia cu jucării', kinds: [['🧸', 'ursuleți', 'mulți'], ['⚽', 'mingi', 'multe'], ['🪁', 'zmeie', 'multe'], ['🚗', 'mașinuțe', 'multe'], ['🎲', 'zaruri', 'multe']] },
  { scene: 'În parcarea școlii', kinds: [['🚗', 'mașini', 'multe'], ['🚌', 'autobuze', 'multe'], ['🚲', 'biciclete', 'multe'], ['🛴', 'trotinete', 'multe'], ['🚜', 'tractoare', 'multe']] },
  { scene: 'În grădină', kinds: [['🦋', 'fluturi', 'mulți'], ['🐝', 'albine', 'multe'], ['🐌', 'melci', 'mulți'], ['🐜', 'furnici', 'multe'], ['🌷', 'lalele', 'multe']] },
  { scene: 'Pe masa de lucru a clasei', kinds: [['✏️', 'creioane', 'multe'], ['📕', 'cărți', 'multe'], ['✂️', 'foarfece', 'multe'], ['📏', 'rigle', 'multe'], ['🖌️', 'pensule', 'multe']] },
];

/** `k` kinds of a theme with different counts lo…hi. */
function dataKinds(r: Rand, k: number, lo: number, hi: number): { theme: Theme; kinds: DataKind[] } {
  const theme = pick(r, DATA_THEMES);
  const counts = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), r).slice(0, k);
  const kinds = shuffle(theme.kinds, r).slice(0, k).map(([icon, name, many], i) => ({ icon, name, many, count: counts[i] }));
  return { theme, kinds };
}

function dataAsks(r: Rand, kinds: DataKind[], total: boolean): Ask[] {
  const most = kinds.reduce((m, k) => (k.count > m.count ? k : m));
  const least = kinds.reduce((m, k) => (k.count < m.count ? k : m));
  const [p, q] = shuffle(kinds, r).slice(0, 2);
  const [hi, lo] = p.count > q.count ? [p, q] : [q, p];
  const asks: Ask[] = [
    { text: 'Din care sunt cele mai multe? Încercuiește.', answer: most.name, pick: true },
    { text: 'Din care sunt cele mai puține? Încercuiește.', answer: least.name, pick: true },
    { text: `Cu cât sunt mai ${hi.many} ${hi.name} decât ${lo.name}?`, answer: hi.count - lo.count },
  ];
  if (total) asks.push({ text: 'Câte sunt în total?', answer: kinds.reduce((s, k) => s + k.count, 0) });
  return asks;
}

function dtabSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  if (n === 1) {
    const { theme, kinds } = dataKinds(r, 3, 2, 7);
    const cols = 9;
    const rows = 3;
    const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i), r);
    const scene = kinds.flatMap((k, ki) => Array.from({ length: k.count }, () => ki)).map((k, i) => ({ k, col: cells[i] % cols, row: Math.floor(cells[i] / cols) }));
    return {
      title: 'Date: numără și înregistrează',
      instruction: `${theme.scene}. Numără și completează tabelul.`,
      help: 'Pentru fiecare imagine numărată fă o liniuță în tabel, apoi scrie câte sunt.',
      note: 'Pentru adult: copilul poate tăia ușor fiecare imagine numărată, ca să nu o numere de două ori.',
      tasks: [
        { t: 'count', heading: 'Numără și completează tabelul.', kinds, scene, cols, rows },
        { t: 'ask', heading: 'Răspunde.', items: dataAsks(r, kinds, true), kinds },
      ],
    };
  }
  if (n === 3) {
    // clasa I („Colectarea, citirea și înregistrarea datelor”): counts up to 8; two bars to colour after the table, two
    // numbers to read on the chart
    const { theme, kinds } = dataKinds(r, 4, 1, 8);
    const inTable = shuffle([true, true, false, false], r);
    return {
      title: 'Diagrama cu bare',
      instruction: `${theme.scene}: câte sunt din fiecare?`,
      help: 'Fiecare pătrățel al barei înseamnă 1. Colorează bara după tabel sau citește numărul pe diagramă.',
      note: 'Pentru adult: copilul numără pătrățelele de jos în sus; unde bara lipsește, colorează atâtea pătrățele câte arată tabelul.',
      tasks: [
        { t: 'bars', heading: 'Completează tabelul și colorează barele care lipsesc.', kinds, inTable, max: 8, cells: true },
        { t: 'ask', heading: 'Răspunde.', items: dataAsks(r, kinds, false), kinds },
      ],
    };
  }
  const { theme, kinds } = dataKinds(r, 4, 2, 10);
  const inTable = shuffle([true, true, false, false], r);
  return {
    title: 'Tabele și diagrame cu bare',
    instruction: `${theme.scene}: câte sunt din fiecare?`,
    help: 'Completează tabelul după diagramă și diagrama după tabel. Fiecare pătrățel al barei înseamnă 1.',
    note: 'Pentru adult: unde lipsește numărul din tabel, copilul îl citește pe diagramă; unde lipsește bara, o desenează.',
    tasks: [
      { t: 'bars', heading: 'Completează tabelul și diagrama cu bare (colorează bara până la număr).', kinds, inTable, max: 10 },
      { t: 'ask', heading: 'Răspunde.', items: dataAsks(r, kinds, true), kinds },
    ],
  };
}

// ───────────────────────── Corpuri geometrice ─────────────────────────

/** Things with the shape of a solid, each clearly that shape (no gift box: a cube or a cuboid; no fruit: never round enough). */
export const SOLID_THINGS: SolidObject[] = [
  { icon: '🎲', name: 'zarul', solid: 'cub' }, { icon: '🧊', name: 'cubul de gheață', solid: 'cub' },
  { icon: '📦', name: 'cutia', solid: 'cuboid' }, { icon: '🧱', name: 'cărămida', solid: 'cuboid' }, { icon: '📕', name: 'cartea', solid: 'cuboid' }, { icon: '🧃', name: 'cutia de suc', solid: 'cuboid' },
  { icon: '⚽', name: 'mingea', solid: 'sferă' }, { icon: '🌍', name: 'globul', solid: 'sferă' },
  { icon: '🥫', name: 'conserva', solid: 'cilindru' }, { icon: '🕯️', name: 'lumânarea', solid: 'cilindru' }, { icon: '🥁', name: 'toba', solid: 'cilindru' }, { icon: '🧻', name: 'rola de hârtie', solid: 'cilindru' },
];

/** The faces of the solids of clasa I („descriere: fețe – formă, număr”). */
const FACE_ASKS: Ask[] = [
  { text: 'Câte fețe are cubul?', answer: 6 },
  { text: 'Câte fețe are cuboidul?', answer: 6 },
  { text: 'Câte fețe plate are cilindrul?', answer: 2 },
  { text: 'Câte fețe plate are sfera?', answer: 0 },
];

function corpSheet(n: number, r: Rand): Omit<M2Sheet, 'item' | 'level'> {
  const solids: Solid[] = n === 1 ? ['cub', 'cuboid', 'sferă'] : ['cub', 'cuboid', 'cilindru', 'sferă'];
  const pool = SOLID_THINGS.filter((o) => solids.includes(o.solid));
  const rows = shuffle(solids, r).map((solid) => {
    const mine = shuffle(pool.filter((o) => o.solid === solid), r).slice(0, int(r, 1, 2));
    const others = shuffle(pool.filter((o) => o.solid !== solid), r).slice(0, 5 - mine.length);
    return { solid, objects: shuffle([...mine, ...others], r) };
  });
  const tasks: M2Task[] = [{ t: 'solids', heading: 'Încercuiește lucrurile care au forma corpului din stânga.', rows }];
  if (n === 2) tasks.push({ t: 'ask', heading: 'Privește corpurile și răspunde.', items: shuffle(FACE_ASKS, r).slice(0, 3), kinds: [] });
  return {
    title: 'Corpuri geometrice',
    instruction: n === 1 ? 'Cubul, cuboidul și sfera: găsește-le în jurul tău.' : 'Cubul, cuboidul, cilindrul și sfera: găsește-le în jurul tău.',
    help: 'Pe fiecare rând pot fi unul sau două lucruri potrivite.',
    note: 'Pentru adult: arătați copilului și obiecte adevărate (o cutie, o minge, un zar, o conservă) înainte de fișă.',
    tasks,
  };
}

// ───────────────────────── the sheet of an item ─────────────────────────

const SHEETS: Record<M2Kind, (n: number, r: Rand) => Omit<M2Sheet, 'item' | 'level'>> = {
  casa: casaSheet, desc: descSheet, zu: zuSheet, p10: p10Sheet, dc: dcSheet, proba: probaSheet, dtab: dtabSheet, corp: corpSheet,
};

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function m2Sheet(item: string, variant = currentVariant()): M2Sheet {
  const [kind, n] = m2Parts(item)!;
  const r = rng(seedOf(vkey(`mate2:${item}`, variant)));
  return { item, level: (M2_LEVELS[kind] as M2Level[])[n - 1], ...SHEETS[kind](n, r) };
}
