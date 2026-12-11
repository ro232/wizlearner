import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, fitSize, footer, frame, rng, seedOf, shuffle, textRoom } from './page-kit';
import { currentVariant, vkey } from './variant';
import { isStiItem, stiItems, stiParts, stiSetLevel, type StiKind, type StiLevel } from './stiinte-sets';
import * as D from './stiinte-data';
import type { Ask, Fact, Judged, Named, Pair, ReliefForm } from './stiinte-data';
import { PLANT, drawn } from './explore-pages';
import { LIGHTS, circuitOps, landscapeOps, magnetOps, picOps, reliefOps, skeletonOps, type Circuit, type CircuitKind, type Landscape, type Pole } from './stiinte-draw';

export { isStiItem, stiItems };

/**
 * The science sheets of CP–II (stiinte-sets.ts lists the items, stiinte-data.ts holds the pools, stiinte-draw.ts the drawings):
 * forces, magnets, electricity, sounds, relief, health, the skeleton and the bodies of animals. Every sheet is made from its
 * item and its variant by a seeded generator, so the page, its answers and the tests always agree; the first variant is the
 * sheet the item always prints. A page has two or three numbered tasks for a child of 6–8: big pictures, a word to circle,
 * a line to draw, a number or a short word to write, a box to draw in.
 *
 * The rules of the draw: no picture twice on a page; in a task with two answers each answer is there at least twice (once
 * in a short task); the true and the false sentences mixed, never all of one kind; an order to put back is never already in
 * order; the electricity sheets always have a rule of safety.
 */

// ───────────────────────── the tasks ─────────────────────────

/** A picture: an emoji or „#drawing” (a string), a circuit, two bar magnets, a form of relief. */
export type Art = string | { circuit: Circuit } | { magnets: [[Pole, Pole], [Pole, Pole]] } | { relief: ReliefForm; style: number };
export interface Pic { art: Art; name: string }

export interface GridCell { pic: Pic; answer: number }
export interface Row { pic?: string; text: string; options: string[]; answer: number }
export interface PairCell { a: Pic; b: Pic; ask: string; answer: 0 | 1 }
export interface Step { pic: string; text: string }
export interface PoleItem { left: [Pole, Pole]; want: 'atrag' | 'resping'; answer: [Pole, Pole] }

export type StiTask =
  | { t: 'grid'; heading: string; choices: string[]; cells: GridCell[]; cols: number; size?: number; ref?: Circuit }
  | { t: 'rows'; heading: string; rows: Row[]; truth?: boolean }
  | { t: 'pairs'; heading: string; pairs: PairCell[] }
  | { t: 'match'; heading: string; left: Pic[]; right: string[]; answer: number[] }
  | { t: 'order'; heading: string; steps: Step[]; answer: number[] }
  | { t: 'count'; heading: string; cells: { pic: Pic; n: number }[]; unit: string }
  | { t: 'label'; heading: string; scene: Scene; bank: string[]; answer: string[] }
  | { t: 'poles'; heading: string; items: PoleItem[] }
  | { t: 'rank'; heading: string; groups: { pics: Pic[]; rank: number[] }[] }
  | { t: 'colour'; heading: string; land: Landscape; legend: { word: string; colour: string; name: string }[] }
  | { t: 'draw'; heading: string; example: string; h: number }
  | { t: 'write'; heading: string; lines: number; example: string };

/** A labelled drawing: the landscape of relief, the skeleton, a circuit; `marks` the parts numbered on it, in order. */
export type Scene =
  | { k: 'land'; land: Landscape; marks: ReliefForm[] }
  | { k: 'skeleton'; marks: D.Bone[]; right: boolean }
  | { k: 'circuit'; circuit: Circuit; marks: ('battery' | 'bulb' | 'wire' | 'switch')[] }
  /** The plant of „Părțile plantei” (explore-pages.ts PLANT), the parts numbered by their words there (FLOARE, FRUCT …). */
  | { k: 'plant'; marks: string[] };

export interface StiSheet { item: string; title: string; instruction: string; help: string; note: string; tasks: StiTask[] }

const TITLES: Record<StiKind, string[]> = {
  forta: ['Împingere sau tragere?', 'Forța schimbă mișcarea și forma', 'Căderea corpurilor'],
  magnet: ['Ce atrage magnetul?', 'Polii magnetului'],
  elec: ['Cu electricitate sau fără?', 'Baterie sau priză?', 'Circuitul electric: se aprinde becul?', 'Ce conduce electricitatea?'],
  sunet: ['Sunetele din jurul nostru', 'Sunete tari și încete, înalte și joase', 'Tăria sunetelor și grija pentru auz'],
  relief: ['Formele de relief', 'Formele de relief: colorează desenul'],
  sanat: ['Spălatul mâinilor și igiena', 'Obiceiuri sănătoase', 'Microbii și virusurile: cum ne ferim de boli'],
  schelet: ['Scheletul omului'],
  corpan: ['Animale cu oase și fără oase', 'Părțile corpului la animale'],
};
const SHORT: Record<StiKind, string[]> = {
  forta: ['împingere sau tragere', 'pornește, se oprește, se rupe', 'căderea corpurilor'],
  magnet: ['ce atrage magnetul', 'polii magnetului'],
  elec: ['aparate și siguranță', 'baterie sau priză', 'circuitul electric', 'ce conduce electricitatea'],
  sunet: ['sursele de sunet', 'tare, încet, înalt, jos', 'tăria sunetelor, auzul'],
  relief: ['munte, deal, câmpie, ape', 'colorează desenul'],
  sanat: ['spălatul mâinilor', 'obiceiuri sănătoase', 'microbi și virusuri'],
  schelet: ['scheletul omului'],
  corpan: ['cu oase, fără oase', 'părțile corpului'],
};
const CLASS_NAME: Record<StiLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };
const CLASS_SHORT: Record<StiLevel, string> = { CP: 'CP', I: 'Clasa I', II: 'Clasa a II-a' };

/** The title of a set („Polii magnetului”). */
export function stiTitle(item: string): string {
  const [k, n] = stiParts(item)!;
  return TITLES[k][n - 1];
}

/** „Polii magnetului (clasa a II-a)”. */
export function stiLabel(item: string): string {
  return `${stiTitle(item)} (${CLASS_NAME[stiSetLevel(item)!]})`;
}

/** The button of an item in the picker: „Clasa a II-a: polii magnetului”. */
export function stiShortLabel(item: string): string {
  const [k, n] = stiParts(item)!;
  return `${CLASS_SHORT[stiSetLevel(item)!]}: ${SHORT[k][n - 1]}`;
}

/** The groups of the picker: a title, its text, its kinds. */
export const STI_GROUPS: { title: string; text: string; kinds: StiKind[] }[] = [
  { title: 'forțe, mișcare și magneți', text: 'Împingere sau tragere, ce face forța (pornește, se oprește, se deformează, se rupe) (CP); căderea corpurilor (clasa I); ce atrage magnetul, polii (clasa a II-a).', kinds: ['forta', 'magnet'] },
  { title: 'electricitatea', text: 'Aparate cu electricitate și reguli de siguranță (CP); baterie sau priză, surse de energie (clasa I); circuitul simplu, ce conduce electricitatea (clasa a II-a). Experimente doar cu baterii, cu un adult.', kinds: ['elec'] },
  { title: 'sunetele', text: 'De unde vin sunetele și cum le facem (CP); tare sau încet, înalt sau jos, cum se aud (clasa I); tăria sunetelor și grija pentru auz (clasa a II-a).', kinds: ['sunet'] },
  { title: 'formele de relief', text: 'Munte, deal, câmpie, râu, lac, mare: cuvinte de scris pe desen, descrieri de unit, desenul de colorat după cod (clasa a II-a).', kinds: ['relief'] },
  { title: 'sănătatea, scheletul, corpul animalelor', text: 'Spălatul mâinilor (CP); obiceiuri sănătoase, microbii și virusurile (clasa a II-a); scheletul omului, animale cu oase și fără oase, părțile corpului la animale (clasa I).', kinds: ['sanat', 'schelet', 'corpan'] },
];

type Rand = () => number;
const pickOne = <T,>(r: Rand, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;
const named = (n: Named): Pic => ({ art: n[0], name: n[1] });

/** The pictures (and tags) already on the page. */
class Used {
  private keys = new Set<string>();
  has(pic: string, tag?: string): boolean {
    return (!!pic && this.keys.has(`p:${pic}`)) || (!!tag && this.keys.has(`t:${tag}`));
  }
  add(pic: string, tag?: string): void {
    if (pic) this.keys.add(`p:${pic}`);
    if (tag) this.keys.add(`t:${tag}`);
  }
}
/** The tag of a named picture („siren”: the two sirens never share a page). */
const tagOf = (x: Named) => x[2];

/** `n` entries of a pool whose picture (and tag) is not on the page yet; they are put on it. */
function take<T extends readonly [string, ...unknown[]]>(r: Rand, pool: readonly T[], n: number, used: Used, tag?: (x: T) => string | undefined): T[] {
  const out: T[] = [];
  for (const x of shuffle(pool, r)) {
    if (out.length === n) break;
    const t = tag?.(x);
    if (used.has(x[0], t)) continue;
    used.add(x[0], t);
    out.push(x);
  }
  if (out.length < n) throw new Error('stiinte: a pool is too small');
  return out;
}

/** How many of `n` cells get the first answer: lo…hi. */
const split = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/** A grid of two answers: `a` cells from pool A (answer 0) and the rest from B (answer 1), shuffled. */
function twoWay(r: Rand, A: readonly Named[], B: readonly Named[], n: number, lo: number, hi: number, used: Used): GridCell[] {
  const a = split(r, lo, hi);
  return shuffle([...take(r, A, a, used, tagOf).map((x) => ({ pic: named(x), answer: 0 })), ...take(r, B, n - a, used, tagOf).map((x) => ({ pic: named(x), answer: 1 }))], r);
}

/** True and false sentences, both kinds there; `rights` true ones out of n. */
function facts(r: Rand, pool: readonly Fact[], n: number, labels: [string, string]): Row[] {
  const t = shuffle(pool.filter((f) => f[1]), r);
  const f = shuffle(pool.filter((x) => !x[1]), r);
  const nt = Math.max(1, Math.min(n - 1, split(r, Math.ceil(n / 2) - 1, Math.ceil(n / 2))));
  return shuffle([...t.slice(0, nt), ...f.slice(0, n - nt)], r).map(([text, truth]) => ({ text, options: labels, answer: truth ? 0 : 1 }));
}

/** Sentences with a picture, right or wrong, both kinds there. */
function judged(r: Rand, pool: readonly Judged[], n: number, used: Used): Row[] {
  for (let tries = 0; ; tries++) {
    const local = new Used();
    const rows = take(r, pool, n, local);
    const right = rows.filter((x) => x[2]).length;
    if ((right === 0 || right === n) && tries < 200) continue;
    if (rows.some((x) => used.has(x[0])) && tries < 200) continue;
    rows.forEach((x) => used.add(x[0]));
    return rows.map(([pic, text, ok]) => ({ pic, text, options: ['CORECT', 'GREȘIT'], answer: ok ? 0 : 1 }));
  }
}

/** Sentences to complete with one of two words (the right one first in the pool). */
function asks(r: Rand, pool: readonly Ask[], n: number, used: Used): Row[] {
  return take(r, pool, n, used).map(([pic, text, right, wrong]) => {
    const flip = r() < 0.5;
    return { ...(pic ? { pic } : {}), text, options: flip ? [wrong, right] : [right, wrong], answer: flip ? 1 : 0 };
  });
}

/** Pairs of pictures (the answer of the pool first), each asked one way or the other (the first way only, with one ask). */
function pairs(r: Rand, pool: readonly Pair[], n: number, asksOf: readonly [string, string?], used: Used): PairCell[] {
  const out: PairCell[] = [];
  const order = (asksOf[1] ? shuffle([0, 0, 1, 1, ...Array(Math.max(0, n - 4)).fill(0)].slice(0, n), r) : Array(n).fill(0)) as (0 | 1)[];
  for (const [first, second] of shuffle(pool, r)) {
    if (out.length === n) break;
    if (used.has(first[0]) || used.has(second[0])) continue;
    used.add(first[0]);
    used.add(second[0]);
    const ask = order[out.length];
    const swap = r() < 0.5;
    // ask 0: the first of the pool is the answer; ask 1: the second is
    const right: 0 | 1 = ask === 0 ? (swap ? 1 : 0) : swap ? 0 : 1;
    out.push({ a: named(swap ? second : first), b: named(swap ? first : second), ask: asksOf[ask]!, answer: right });
  }
  if (out.length < n) throw new Error('stiinte: not enough pairs');
  return out;
}

/** Steps shown in another order (never their own): answer[k] = the place of the k-th shown step. */
function order(r: Rand, steps: readonly Named[]): { steps: Step[]; answer: number[] } {
  for (;;) {
    const p = shuffle(steps.map((_, i) => i), r);
    if (p.some((v, i) => v !== i)) return { steps: p.map((i) => ({ pic: steps[i][0], text: steps[i][1] })), answer: p.map((i) => i + 1) };
  }
}

// ───────────────────────── the sheets ─────────────────────────

const AF: [string, string] = ['A', 'F'];
const TF_HEAD = 'Încercuiește A (adevărat) sau F (fals).';
type Made = Omit<StiSheet, 'item' | 'title'>;

function forta1(r: Rand): Made {
  const used = new Used();
  const n = 6;
  const a = split(r, 2, 4);
  const rows = shuffle([...take(r, D.PUSH, a, used).map((x) => ({ pic: x[0], text: x[1], answer: 0 })), ...take(r, D.PULL, n - a, used).map((x) => ({ pic: x[0], text: x[1], answer: 1 }))], r).map((x) => ({ ...x, options: ['împingere', 'tragere'] }));
  const what = r() < 0.5 ? 'tragi' : 'împingi';
  return {
    instruction: 'Citește (sau ascultă) și încercuiește: împingere sau tragere?',
    help: 'Împingem când ducem un lucru departe de noi; tragem când îl aducem spre noi.',
    note: 'Pentru adult: citiți propozițiile cu copilul și faceți gestul împreună: împingeți și trageți un scaun.',
    tasks: [
      { t: 'rows', heading: '1. Este împingere sau tragere? Încercuiește.', rows },
      { t: 'rows', heading: `2. ${TF_HEAD}`, rows: facts(r, D.FORCE_FACTS, 4, AF), truth: true },
      { t: 'draw', heading: `3. Desenează un lucru pe care îl ${what}.`, example: what === 'tragi' ? 'sania, valiza pe roți, ușa spre tine' : 'căruciorul, mingea, trotineta', h: 38 },
    ],
  };
}

function forta2(r: Rand): Made {
  const used = new Used();
  const pick = (pool: readonly (readonly [string, string, 0 | 1])[], n: number, words: readonly string[]): Row[] => {
    const a = split(r, 2, n - 2);
    const zero = take(r, pool.filter((x) => x[2] === 0), a, used);
    const one = take(r, pool.filter((x) => x[2] === 1), n - a, used);
    return shuffle([...zero, ...one], r).map(([pic, text, ans]) => ({ pic, text, options: [...words], answer: ans }));
  };
  return {
    instruction: 'Citește (sau ascultă) ce se întâmplă și încercuiește.',
    help: 'Când împingem sau tragem, un lucru poate porni, se poate opri, își poate schimba forma sau se poate rupe.',
    note: 'Pentru adult: încercați împreună cu un burete, o bilă de plastilină și o foaie de hârtie veche.',
    tasks: [
      { t: 'rows', heading: '1. Ce se întâmplă cu lucrul? Încercuiește.', rows: pick(D.SHAPE_ROWS, 5, D.SHAPE_WORDS) },
      { t: 'rows', heading: '2. Pornește sau se oprește? Încercuiește.', rows: pick(D.MOTION_ROWS, 4, D.MOTION_WORDS) },
      { t: 'draw', heading: '3. Desenează un lucru care își schimbă forma când îl apeși.', example: 'plastilina, buretele, perna, balonul', h: 36 },
    ],
  };
}

function forta3(r: Rand): Made {
  const used = new Used();
  return {
    instruction: 'Privește perechile și citește propozițiile.',
    help: 'Toate lucrurile cad în jos, spre pământ; aerul le încetinește pe cele ușoare și întinse.',
    note: 'Pentru adult: faceți împreună experimentul de la sarcina 3, de la înălțimea mesei.',
    tasks: [
      { t: 'pairs', heading: '1. Care cade mai repede? Care cade mai încet? Încercuiește.', pairs: pairs(r, D.FALL_PAIRS, 4, ['mai repede', 'mai încet'], used) },
      { t: 'rows', heading: `2. ${TF_HEAD}`, rows: facts(r, D.FALL_FACTS, 4, AF), truth: true },
      { t: 'write', heading: '3. Cu un adult: lasă să cadă deodată o foaie întinsă și una mototolită. Care ajunge prima jos?', lines: 1, example: 'foaia mototolită (aerul frânează foaia întinsă)' },
    ],
  };
}

function magnet1(r: Rand): Made {
  const used = new Used();
  // the plan first: its pictures (the paper clip, the sheet of paper) are then kept out of the grid
  const plan = pickOne(r, D.MAGNET_PLANS);
  const o = order(r, plan.steps);
  plan.steps.forEach((x) => used.add(x[0]));
  const cells = twoWay(r, D.ATTRACTED, D.NOT_ATTRACTED, 6, 2, 4, used);
  return {
    instruction: 'Ce atrage magnetul? Încercuiește, apoi citește și numerotează.',
    help: 'Magnetul atrage obiectele din fier (și din oțel). Nu atrage hârtia, lemnul, plasticul, lâna.',
    note: 'Pentru adult: încercați cu un magnet de frigider; magneții mici nu se pun în gură și se țin departe de telefoane.',
    tasks: [
      { t: 'grid', heading: '1. Atrage magnetul acest obiect? Încercuiește.', choices: ['ATRAGE', 'NU ATRAGE'], cells, cols: 3 },
      { t: 'rows', heading: `2. ${TF_HEAD}`, rows: facts(r, D.MAGNET_FACTS, 4, AF), truth: true },
      { t: 'order', heading: `3. Plan de lucru: „${plan.title}” Scrie 1, 2, 3, 4 în ordine.`, ...o },
    ],
  };
}

function magnet2(r: Rand): Made {
  const used = new Used();
  const combos: [Pole, Pole][] = [['N', 'S'], ['S', 'N']];
  // six pairs of magnets, three that attract and three that repel, in another order each time
  const want = shuffle(['a', 'a', 'a', 'r', 'r', 'r'] as const, r);
  const cells: GridCell[] = want.map((w) => {
    const left = pickOne(r, combos);
    const facing = left[1];
    const rightFirst: Pole = w === 'a' ? (facing === 'N' ? 'S' : 'N') : facing;
    const right: [Pole, Pole] = [rightFirst, rightFirst === 'N' ? 'S' : 'N'];
    return { pic: { art: { magnets: [left, right] }, name: `${left.join('')} ${right.join('')}` }, answer: w === 'a' ? 0 : 1 };
  });
  const poles: PoleItem[] = shuffle(['atrag', 'resping', pickOne(r, ['atrag', 'resping'] as const)] as const, r).map((w) => {
    const left = pickOne(r, combos);
    const first: Pole = w === 'atrag' ? (left[1] === 'N' ? 'S' : 'N') : left[1];
    return { left, want: w, answer: [first, first === 'N' ? 'S' : 'N'] };
  });
  return {
    instruction: 'Privește polii magneților: N (nord) și S (sud).',
    help: 'Polii diferiți (N și S) se atrag; polii de același fel (N și N, S și S) se resping.',
    note: 'Pentru adult: încercați cu doi magneți în formă de bară; magneții mici nu se pun în gură.',
    tasks: [
      { t: 'grid', heading: '1. Se atrag sau se resping? Încercuiește.', choices: ['SE ATRAG', 'SE RESPING'], cells, cols: 3, size: 18 },
      { t: 'rows', heading: '2. Încercuiește cuvântul potrivit.', rows: asks(r, D.POLE_ROWS, 4, used) },
      { t: 'poles', heading: '3. Scrie N sau S pe magnetul din dreapta, ca să se întâmple ce scrie.', items: poles },
    ],
  };
}

function elec1(r: Rand): Made {
  const used = new Used();
  return {
    instruction: 'Care lucruri funcționează cu electricitate? Încercuiește DA sau NU.',
    help: 'Electricitatea ne ajută mult, dar este periculoasă: ne jucăm doar cu jucării, niciodată cu prizele.',
    note: 'Pentru adult: arătați copilului aparatele din casă și spuneți-i regulile: priza și firele nu sunt jucării.',
    tasks: [
      { t: 'grid', heading: '1. Funcționează cu electricitate? Încercuiește.', choices: ['DA', 'NU'], cells: twoWay(r, D.ELECTRIC, D.NOT_ELECTRIC, 6, 2, 4, used), cols: 3 },
      { t: 'rows', heading: '2. Reguli de siguranță: este corect sau greșit? Încercuiește.', rows: judged(r, D.SAFETY_CP, 4, used) },
      { t: 'draw', heading: '3. Desenează un aparat din casa ta care funcționează cu electricitate.', example: 'frigiderul, lampa, televizorul', h: 34 },
    ],
  };
}

function elec2(r: Rand): Made {
  const used = new Used();
  return {
    instruction: 'De unde primesc aparatele electricitate? Citește și încercuiește.',
    help: 'Unele aparate au baterii; altele se pun în priză. Electricitatea din priză este foarte periculoasă.',
    note: 'Pentru adult: căutați împreună bateriile din casă (telecomanda, ceasul); bateriile folosite se duc la colectare.',
    tasks: [
      { t: 'grid', heading: '1. Funcționează cu baterie sau din priză? Încercuiește.', choices: ['BATERIE', 'PRIZĂ'], cells: twoWay(r, D.BATTERY, D.SOCKET, 6, 2, 4, used), cols: 3 },
      { t: 'rows', heading: `2. Energia. ${TF_HEAD}`, rows: facts(r, D.ENERGY_FACTS, 4, AF), truth: true },
      { t: 'rows', heading: '3. Reguli de siguranță: este corect sau greșit? Încercuiește.', rows: judged(r, D.SAFETY_I, 3, used) },
    ],
  };
}

const CIRCUIT_KINDS: CircuitKind[] = ['closed', 'gap', 'same-end', 'switch-open', 'switch-closed'];

function elec3(r: Rand): Made {
  // six circuits: two or three that light, every kind at least once
  for (;;) {
    const kinds = shuffle([...CIRCUIT_KINDS, pickOne(r, CIRCUIT_KINDS)], r);
    const lit = kinds.filter((k) => LIGHTS[k]).length;
    if (lit < 2 || lit > 4) continue;
    const cells: GridCell[] = kinds.map((kind) => ({ pic: { art: { circuit: { kind, mirror: r() < 0.5, side: r() < 0.5 } }, name: kind }, answer: LIGHTS[kind] ? 0 : 1 }));
    const scene: Scene = { k: 'circuit', circuit: { kind: r() < 0.5 ? 'switch-closed' : 'switch-open', mirror: r() < 0.5, side: r() < 0.5 }, marks: shuffle(['battery', 'bulb', 'wire', 'switch'] as const, r) };
    const words = { battery: 'BATERIA', bulb: 'BECUL', wire: 'FIRUL', switch: 'ÎNTRERUPĂTORUL' };
    const safe = D.CIRCUIT_FACTS.filter((f) => f[2]);
    const other = D.CIRCUIT_FACTS.filter((f) => !f[2]);
    const rows = facts(r, other.map((f): Fact => [f[0], f[1]]), 2, AF);
    const s = pickOne(r, safe);
    const all = shuffle([...rows, { text: s[0], options: AF, answer: s[1] ? 0 : 1 }], r);
    return {
      instruction: 'Privește circuitele: se aprinde becul?',
      help: 'Becul se aprinde doar când circuitul este închis: bateria, firele și becul fac un drum fără întrerupere.',
      note: 'Pentru adult: circuitele se fac doar cu o baterie de 1,5 V, un bec mic și fire, împreună cu un adult; niciodată cu priza.',
      tasks: [
        { t: 'grid', heading: '1. Se aprinde becul? Încercuiește DA sau NU.', choices: ['DA', 'NU'], cells, cols: 3, size: 24 },
        { t: 'label', heading: '2. Scrie numele părților circuitului.', scene, bank: shuffle(Object.values(words), r), answer: scene.marks.map((m) => words[m]) },
        { t: 'rows', heading: `3. ${TF_HEAD}`, rows: all, truth: true },
      ],
    };
  }
}

function elec4(r: Rand): Made {
  const used = new Used();
  const cells = twoWay(r, D.CONDUCTORS, D.INSULATORS, 6, 2, 4, used);
  const safe = D.CONDUCT_ROWS.filter((x) => x[3]);
  const other = D.CONDUCT_ROWS.filter((x) => !x[3]);
  const chosen = [...shuffle(other, r).slice(0, 3), pickOne(r, safe)];
  const rows = shuffle(chosen, r).map(([text, right, wrong]) => {
    const flip = r() < 0.5;
    return { text, options: flip ? [wrong, right] : [right, wrong], answer: flip ? 1 : 0 };
  });
  return {
    instruction: 'Pui obiectul în locul cu semnul întrebării: se aprinde becul?',
    help: 'Metalele conduc electricitatea; lemnul uscat, plasticul, hârtia, lâna și cauciucul nu o conduc.',
    note: 'Pentru adult: încercați doar cu o baterie, un bec mic și două fire, împreună; niciodată cu priza.',
    tasks: [
      { t: 'grid', heading: '1. Conduce electricitatea? Se aprinde becul? Încercuiește.', choices: ['DA', 'NU'], cells, cols: 3, ref: { kind: 'test', mirror: r() < 0.5, side: false } },
      { t: 'rows', heading: '2. Încercuiește cuvântul potrivit.', rows },
      { t: 'write', heading: '3. Scrie o regulă de siguranță pentru electricitate.', lines: 2, example: 'Nu ating aparatele electrice cu mâinile ude.' },
    ],
  };
}

function sunet1(r: Rand): Made {
  const used = new Used();
  // the instruments of task 2 first, so that the grid takes other things
  const play = take(r, D.PLAY_ROWS, 4, used);
  const cells = twoWay(r, D.NATURE_SOUNDS, D.THING_SOUNDS, 6, 2, 4, used);
  const rows = play.map(([pic, text, way]) => {
    const others = D.PLAY_WAYS.filter((w) => w !== way && !D.PLAY_NOT_WITH[way].includes(w));
    const wrong = pickOne(r, others);
    const flip = r() < 0.5;
    return { pic, text, options: flip ? [wrong, way] : [way, wrong], answer: flip ? 1 : 0 };
  });
  return {
    instruction: 'De unde vin sunetele? Cum le facem? Încercuiește.',
    help: 'Sunetul apare când ceva tremură (vibrează): coarda chitarei, pielea tobei, aerul din trompetă.',
    note: 'Pentru adult: puneți mâna copilului pe gât când vorbește: simte cum vibrează. Citiți propozițiile împreună.',
    tasks: [
      { t: 'grid', heading: '1. Sunetul vine din natură sau de la un obiect? Încercuiește.', choices: ['din natură', 'de la obiect'], cells, cols: 3 },
      { t: 'rows', heading: '2. Ce faci ca să sune? Încercuiește.', rows },
      { t: 'draw', heading: '3. Stai un minut în liniște și ascultă. Desenează ce ai auzit.', example: 'mașini, păsări, vântul, vocile colegilor', h: 34 },
    ],
  };
}

function sunet2(r: Rand): Made {
  const used = new Used();
  return {
    instruction: 'Ascultă cu atenție sunetele din jur, apoi rezolvă.',
    help: 'Un sunet poate fi tare sau încet; poate fi înalt (subțire) sau jos (gros).',
    note: 'Pentru adult: cântați aceeași notă tare și încet, apoi subțire și gros; copilul spune ce s-a schimbat.',
    tasks: [
      { t: 'grid', heading: '1. Este un sunet tare sau încet? Încercuiește.', choices: ['TARE', 'ÎNCET'], cells: twoWay(r, D.LOUD, D.QUIET, 6, 2, 4, used), cols: 3 },
      { t: 'pairs', heading: '2. Care sunet este mai înalt (subțire)? Care este mai jos (gros)? Încercuiește.', pairs: pairs(r, D.PITCH_PAIRS, 4, ['mai înalt', 'mai jos'], used) },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, D.SOUND_FACTS_I, 3, AF), truth: true },
    ],
  };
}

function sunet3(r: Rand): Made {
  const used = new Used();
  const groups = [0, 1].map(() => {
    const picks = D.LOUDNESS.map((tier) => take(r, tier, 1, used, tagOf)[0]);
    const shown = shuffle([0, 1, 2], r);
    return { pics: shown.map((i) => named(picks[i])), rank: shown.map((i) => i + 1) };
  });
  return {
    instruction: 'Sunetele pot fi încete, potrivite sau foarte tari. Rezolvă.',
    help: 'Sunetele foarte tari ne pot răni urechile: avem grijă de auz.',
    note: 'Pentru adult: vorbiți despre zgomotul din clasă și din oraș; arătați cum se protejează urechile.',
    tasks: [
      { t: 'rank', heading: '1. Scrie 1 la sunetul cel mai încet, 2 la cel potrivit, 3 la cel mai tare.', groups },
      { t: 'rows', heading: '2. Avem grijă de auz: este corect sau greșit? Încercuiește.', rows: judged(r, D.EARS, 4, used) },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, D.LOUDNESS_FACTS, 3, AF), truth: true },
    ],
  };
}

function relief1(r: Rand): Made {
  const used = new Used();
  const land: Landscape = { mirror: r() < 0.5, peaks: r() < 0.5 ? 3 : 4, lakeNear: r() < 0.5 };
  const marks = shuffle(D.RELIEF_FORMS, r);
  const forms = shuffle(D.RELIEF_FORMS, r).slice(0, 4);
  const said = forms.map((f) => pickOne(r, D.RELIEF_SAY[f]));
  const perm = shuffle([0, 1, 2, 3], r);
  return {
    instruction: 'Formele de relief și apele: scrie, unește, încercuiește.',
    help: 'Muntele este cel mai înalt, cu vârfuri ascuțite; dealul este mai jos și rotunjit; câmpia este netedă.',
    note: 'Pentru adult: căutați pe harta României munții (maro), dealurile (galben) și câmpiile (verde).',
    tasks: [
      { t: 'label', heading: '1. Scrie lângă fiecare număr cuvântul potrivit.', scene: { k: 'land', land, marks }, bank: D.RELIEF_FORMS.map((f) => D.RELIEF_WORD[f]), answer: marks.map((f) => D.RELIEF_WORD[f]) },
      { t: 'match', heading: '2. Unește fiecare desen cu ce este.', left: forms.map((f, i) => ({ art: { relief: f, style: Math.floor(r() * 4) + i }, name: D.RELIEF_WORD[f] })), right: perm.map((i) => said[i]), answer: forms.map((_, i) => perm.indexOf(i)) },
      { t: 'rows', heading: '3. Încercuiește cuvântul potrivit.', rows: asks(r, D.RELIEF_WHERE, 2, used) },
    ],
  };
}

const LEGEND = [
  { word: 'munții', colour: '#A0522D', name: 'maro' },
  { word: 'dealurile', colour: '#F2C744', name: 'galben' },
  { word: 'câmpia', colour: '#5DAE4B', name: 'verde' },
  { word: 'apele', colour: '#3B82F6', name: 'albastru' },
];

function relief2(r: Rand): Made {
  const forms: ReliefForm[] = ['munte', 'deal', 'câmpie'];
  // six small drawings: each form twice, drawn in another way
  const cells: GridCell[] = shuffle([0, 1, 2, 0, 1, 2], r).map((f, i) => ({ pic: { art: { relief: forms[f], style: i + Math.floor(r() * 3) }, name: D.RELIEF_WORD[forms[f]] }, answer: f }));
  return {
    instruction: 'Colorează desenul ca pe hartă, apoi rezolvă.',
    help: 'Pe hartă, munții sunt maro, dealurile galbene, câmpiile verzi, iar apele albastre.',
    note: 'Pentru adult: comparați desenul colorat cu harta fizică a României.',
    tasks: [
      { t: 'colour', heading: '1. Colorează: munții maro, dealurile galben, câmpia verde, apele albastru.', land: { mirror: r() < 0.5, peaks: r() < 0.5 ? 3 : 4, lakeNear: r() < 0.5 }, legend: LEGEND },
      { t: 'grid', heading: '2. Ce formă de relief este? Încercuiește.', choices: ['MUNTE', 'DEAL', 'CÂMPIE'], cells, cols: 3, size: 18 },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, D.RELIEF_FACTS, 3, AF), truth: true },
    ],
  };
}

function sanat1(r: Rand): Made {
  const used = new Used();
  const cells = twoWay(r, D.WASH_YES, D.WASH_NO, 6, 4, 4, used);
  const steps = order(r, D.WASH_STEPS);
  D.WASH_STEPS.forEach((x) => used.add(x[0]));
  return {
    instruction: 'Mâinile curate ne feresc de boli. Încercuiește și numerotează.',
    help: 'Ne spălăm pe mâini cu apă și săpun, frecând bine, cât cântăm de două ori „La mulți ani”.',
    note: 'Pentru adult: spălați-vă pe mâini împreună cu copilul, pas cu pas, ca pe fișă.',
    tasks: [
      { t: 'grid', heading: '1. Te speli pe mâini? Încercuiește DA sau NU.', choices: ['DA', 'NU'], cells, cols: 3 },
      { t: 'order', heading: '2. Cum ne spălăm pe mâini? Scrie 1, 2, 3, 4, 5 în ordine.', ...steps },
      { t: 'rows', heading: '3. Este corect sau greșit? Încercuiește.', rows: judged(r, D.HYGIENE_CP, 3, used) },
    ],
  };
}

function sanat2(r: Rand): Made {
  const used = new Used();
  // the snacks first: their pictures are many of the habits too, and the habits have more to choose from
  const snacks = pairs(r, D.SNACKS, 4, ['mai sănătos'], used);
  const cells = twoWay(r, D.HEALTHY, D.UNHEALTHY, 6, 3, 4, used);
  return {
    instruction: 'Ce ne ține sănătoși? Încercuiește, apoi scrie.',
    help: 'Hrana sănătoasă, mișcarea, somnul și igiena ne ajută să creștem sănătoși.',
    note: 'Pentru adult: vorbiți despre gustările din ghiozdan și despre timpul petrecut afară, la joacă.',
    tasks: [
      { t: 'grid', heading: '1. Este un obicei sănătos sau nesănătos? Încercuiește.', choices: ['SĂNĂTOS', 'NESĂNĂTOS'], cells, cols: 3 },
      { t: 'pairs', heading: '2. Ce alegi pentru gustare? Încercuiește ce este mai sănătos.', pairs: snacks },
      { t: 'write', heading: '3. Scrie un obicei sănătos pe care îl ai.', lines: 2, example: 'Merg zilnic pe jos la școală. Mănânc fructe.' },
    ],
  };
}

function sanat3(r: Rand): Made {
  const used = new Used();
  return {
    instruction: 'Cum ne ferim de boli? Citește și încercuiește.',
    help: 'Microbii și virusurile sunt foarte mici; unii ne îmbolnăvesc. Igiena și odihna ne apără.',
    note: 'Pentru adult: medicamentele se dau doar de un adult, la sfatul medicului.',
    tasks: [
      { t: 'rows', heading: `1. ${TF_HEAD}`, rows: facts(r, D.VIRUS_FACTS, 4, AF), truth: true },
      { t: 'grid', heading: '2. Ne ajută să ne ferim de boli? Încercuiește.', choices: ['ajută', 'nu ajută'], cells: twoWay(r, D.PROTECT_YES, D.PROTECT_NO, 6, 3, 4, used), cols: 3 },
      { t: 'rows', heading: '3. Când ești bolnav: este corect sau greșit? Încercuiește.', rows: judged(r, D.WHEN_SICK, 3, used) },
    ],
  };
}

function schelet1(r: Rand): Made {
  const marks = shuffle(D.BONES, r).slice(0, 5);
  const roles = shuffle(Object.keys(D.BONE_ROLE) as D.Bone[], r).slice(0, 4);
  const perm = shuffle([0, 1, 2, 3], r);
  return {
    instruction: 'Scheletul omului: scrie, unește, încercuiește.',
    help: 'Scheletul este făcut din oase: susține corpul, îl ajută să se miște și apără organele.',
    note: 'Pentru adult: pipăiți împreună craniul, coastele, coloana vertebrală și oasele mâinii.',
    tasks: [
      { t: 'label', heading: '1. Scrie lângă fiecare număr numele oaselor.', scene: { k: 'skeleton', marks, right: r() < 0.5 }, bank: marks.map((b) => D.BONE_WORD[b]).sort((a, b) => a.localeCompare(b, 'ro')), answer: marks.map((b) => D.BONE_WORD[b]) },
      { t: 'match', heading: '2. Unește osul cu ce face.', left: roles.map((b) => ({ art: '', name: D.BONE_WORD[b] })), right: perm.map((i) => D.BONE_ROLE[roles[i]]!), answer: roles.map((_, i) => perm.indexOf(i)) },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, D.SKELETON_FACTS, 3, AF), truth: true },
    ],
  };
}

function corpan1(r: Rand): Made {
  const used = new Used();
  const cells = twoWay(r, D.WITH_BONES, D.NO_BONES, 6, 2, 4, used);
  const breath = (() => {
    for (;;) {
      const local = new Used();
      const rows = take(r, D.BREATH_ROWS, 4, local);
      const gills = rows.filter((x) => x[2] === 'branhii').length;
      if (gills === 0 || gills === 4 || rows.some((x) => used.has(x[0]))) continue;
      rows.forEach((x) => used.add(x[0]));
      return rows.map(([pic, text, ans]) => ({ pic, text, options: ['plămâni', 'branhii'], answer: ans === 'plămâni' ? 0 : 1 }));
    }
  })();
  return {
    instruction: 'Scheletul și organele animalelor: încercuiește.',
    help: 'Multe animale au schelet din oase, ca omul. Altele nu au oase: au corpul moale sau o coajă tare.',
    note: 'Pentru adult: priviți împreună un pește gătit: are oase (spini) și o coloană.',
    tasks: [
      { t: 'grid', heading: '1. Are oase? Încercuiește.', choices: ['ARE OASE', 'NU ARE OASE'], cells, cols: 3 },
      { t: 'rows', heading: '2. Cu ce respiră? Încercuiește.', rows: breath },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, D.ANIMAL_FACTS, 3, AF), truth: true },
    ],
  };
}

function corpan2(r: Rand): Made {
  const used = new Used();
  let counts: (readonly [string, string, number])[] = [];
  for (let tries = 0; ; tries++) {
    const local = new Used();
    counts = take(r, D.LEGS, 6, local);
    if (new Set(counts.map((c) => c[2])).size >= 4 || tries > 200) break;
  }
  counts.forEach((c) => used.add(c[0]));
  // four animals told apart by what they look like, never two of the same group
  const desc: (readonly [string, string, string, string])[] = [];
  for (const d of shuffle(D.BODY_DESC, r)) {
    if (desc.length === 4) break;
    if (used.has(d[0]) || desc.some((x) => x[3] === d[3])) continue;
    desc.push(d);
    used.add(d[0]);
  }
  const perm = shuffle([0, 1, 2, 3], r);
  return {
    instruction: 'Părțile corpului la animale: numără, unește, încercuiește.',
    help: 'Animalele au blană, pene, solzi sau piele și se mișcă cu picioare, aripi sau înotătoare.',
    note: 'Pentru adult: observați împreună o furnică sau un păianjen (fără să-i atingeți) și numărați-le picioarele.',
    tasks: [
      { t: 'count', heading: '1. Câte picioare are? Scrie numărul.', cells: counts.map(([pic, name, n]) => ({ pic: { art: pic, name }, n })), unit: 'picioare' },
      { t: 'match', heading: '2. Unește animalul cu descrierea lui.', left: desc.map((d) => ({ art: d[0], name: d[1] })), right: perm.map((i) => desc[i][2]), answer: desc.map((_, i) => perm.indexOf(i)) },
      { t: 'rows', heading: '3. Încercuiește cuvântul potrivit.', rows: asks(r, D.BODY_PARTS, 3, used) },
    ],
  };
}

const MAKERS: Record<StiKind, ((r: Rand) => Made)[]> = {
  forta: [forta1, forta2, forta3],
  magnet: [magnet1, magnet2],
  elec: [elec1, elec2, elec3, elec4],
  sunet: [sunet1, sunet2, sunet3],
  relief: [relief1, relief2],
  sanat: [sanat1, sanat2, sanat3],
  schelet: [schelet1],
  corpan: [corpan1, corpan2],
};

/** The sheet of an item in a variant (the variant of the build in progress by default). */
export function stiSheet(item: string, variant = currentVariant()): StiSheet {
  const [k, n] = stiParts(item)!;
  const r = rng(seedOf(vkey(`sti:${item}`, variant)));
  return { item, title: TITLES[k][n - 1], ...MAKERS[k][n - 1](r) };
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function stiInstruction(item: string): string {
  return stiSheet(item, 1).instruction;
}

// ───────────────────────── drawing the tasks ─────────────────────────

const HEAD = 4.4;
const HEAD_H = 8;
const BODY = 4.2;
const PILL_H = 8;

function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  ops.push({ t: 'text', x, y: y + 4.4, text, size: fitSize(text, HEAD, w), fill: INK, weight: 'bold' });
}
function pill(ops: DrawOp[], text: string, x: number, cy: number, w: number): void {
  ops.push({ t: 'rect', x, y: cy - PILL_H / 2, w, h: PILL_H, rx: PILL_H / 2, fill: PAPER, stroke: '#94A3B8', strokeWidth: 0.4 });
  ops.push({ t: 'text', x: x + w / 2, y: cy + 1.3, text, size: fitSize(text, 3.8, w - 2.4), fill: INK, weight: 'bold', align: 'center' });
}
function card(ops: DrawOp[], x: number, y: number, w: number, h: number): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.4 });
}
function writeBox(ops: DrawOp[], x: number, y: number, w: number, h: number): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
}
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);

/** A text in lines no wider than `room` at `size` (two lines at most; smaller if it must). */
export function wrapLines(text: string, size: number, room: number, maxLines = 2): { lines: string[]; size: number } {
  // one line, a little smaller, before two lines
  for (let s = size; s >= size - 0.45; s -= 0.05) if (textRoom(text, s) <= room) return { lines: [text], size: s };
  for (let s = size; s >= 3.2; s -= 0.1) {
    const lines: string[] = [];
    let cur = '';
    for (const word of text.split(' ')) {
      const next = cur ? `${cur} ${word}` : word;
      if (textRoom(next, s) <= room) cur = next;
      else {
        if (cur) lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length <= maxLines && lines.every((l) => textRoom(l, s) <= room)) return { lines, size: s };
  }
  return { lines: [text], size: fitSize(text, 3.2, room) };
}

/** A picture of the sheets in a box of `size` mm centred on (cx, cy). */
function artOps(art: Art, cx: number, cy: number, size: number): DrawOp[] {
  if (typeof art === 'string') return art ? picOps(art, cx, cy, size) : [];
  if ('circuit' in art) return circuitOps(art.circuit, cx - size * 1.05, cy - size / 2, size * 2.1, size).ops;
  if ('magnets' in art) {
    const mw = size * 1.15, mh = size * 0.36, gap = size * 0.28;
    const total = mw * 2 + gap;
    return [...magnetOps(cx - total / 2, cy - mh / 2, mw, mh, art.magnets[0]), ...magnetOps(cx + gap / 2, cy - mh / 2, mw, mh, art.magnets[1])];
  }
  return reliefOps(art.relief, cx - size * 0.8, cy - size / 2, size * 1.6, size, art.style);
}

interface Laid { height: number; draw: (ops: DrawOp[], x: number, y: number) => void }

function layTask(task: StiTask, w: number): Laid {
  switch (task.t) {
    case 'grid': {
      const size = task.size ?? 18;
      const refW = task.ref ? 50 : 0;
      const cols = task.cols;
      const colW = (w - refW - (refW ? 3 : 0)) / cols;
      const rows = Math.ceil(task.cells.length / cols);
      const named = typeof task.cells[0].pic.art === 'string';
      const cellH = size + (named ? 5.5 : 2) + PILL_H + 5;
      return {
        height: HEAD_H + rows * cellH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          if (task.ref) {
            card(ops, x, top + 1, refW, rows * cellH - 2);
            ops.push(...circuitOps(task.ref, x + 2, top + 6, refW - 4, Math.min(42, rows * cellH - 22)).ops);
            const t1 = 'Pune obiectul aici:';
            ops.push({ t: 'text', x: x + refW / 2, y: top + rows * cellH - 9, text: t1, size: fitSize(t1, 3.4, refW - 4), fill: INK, align: 'center' });
            ops.push({ t: 'text', x: x + refW / 2, y: top + rows * cellH - 4.6, text: 'în locul semnului ?', size: fitSize('în locul semnului ?', 3.4, refW - 4), fill: INK, align: 'center' });
          }
          task.cells.forEach((c, i) => {
            const cx0 = x + refW + (refW ? 3 : 0) + (i % cols) * colW;
            const cy0 = top + Math.floor(i / cols) * cellH;
            card(ops, cx0 + 1, cy0 + 1, colW - 2, cellH - 2);
            ops.push({ t: 'text', x: cx0 + 3.2, y: cy0 + 6, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            ops.push(...artOps(c.pic.art, cx0 + colW / 2, cy0 + 3 + size / 2, size));
            let py = cy0 + size + 4 + PILL_H / 2;
            if (named) {
              const name = cap(c.pic.name);
              ops.push({ t: 'text', x: cx0 + colW / 2, y: cy0 + size + 7, text: name, size: fitSize(name, 3.9, colW - 5), fill: INK, weight: 'bold', align: 'center' });
              py += 4.2;
            }
            const n = task.choices.length;
            const gap = 2;
            const pw = (colW - 6 - gap * (n - 1)) / n;
            task.choices.forEach((ch, k) => pill(ops, ch, cx0 + 3 + k * (pw + gap), py, pw));
          });
        },
      };
    }
    case 'rows': {
      const pitch = 13;
      const picW = task.rows.some((r) => r.pic) ? 13 : 0;
      return {
        height: HEAD_H + task.rows.length * pitch,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.rows.forEach((row, i) => {
            const ry = top + i * pitch;
            const cy = ry + pitch / 2;
            card(ops, x, ry + 0.8, w, pitch - 1.6);
            ops.push({ t: 'text', x: x + 2.2, y: cy + 1.2, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            if (row.pic) ops.push(...picOps(row.pic, x + 8 + picW / 2 - 1, cy, 10.5));
            const pws = row.options.map((o) => Math.max(task.truth ? 9 : 14, textRoom(o, 3.8) + 5));
            const pillsW = pws.reduce((a, b) => a + b, 0) + 2.5 * (pws.length - 1);
            const tx = x + 8 + (picW ? picW + 1 : 0);
            const room = w - (tx - x) - pillsW - 5;
            const { lines, size } = wrapLines(row.text, BODY, room);
            lines.forEach((l, k) => ops.push({ t: 'text', x: tx, y: cy + 1.4 + (k - (lines.length - 1) / 2) * size * 1.15, text: l, size, fill: INK, weight: 'bold' }));
            let px = x + w - 2 - pillsW;
            row.options.forEach((o, k) => {
              pill(ops, o, px, cy, pws[k]);
              px += pws[k] + 2.5;
            });
          });
        },
      };
    }
    case 'pairs': {
      const rowH = 32;
      const rows = Math.ceil(task.pairs.length / 2);
      const colW = w / 2;
      return {
        height: HEAD_H + rows * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.pairs.forEach((p, i) => {
            const px = x + (i % 2) * colW;
            const py = top + Math.floor(i / 2) * rowH;
            card(ops, px + 1, py + 1, colW - 2, rowH - 2);
            ops.push({ t: 'text', x: px + 3.5, y: py + 6.5, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            ops.push({ t: 'text', x: px + colW / 2, y: py + 7, text: p.ask, size: 4, fill: INK, weight: 'bold', align: 'center' });
            [p.a, p.b].forEach((pic, k) => {
              const cx = px + colW * (k ? 0.72 : 0.28);
              ops.push(...artOps(pic.art, cx, py + 18.5, 15));
              ops.push({ t: 'text', x: cx, y: py + rowH - 3.4, text: pic.name, size: fitSize(pic.name, 3.7, colW * 0.44), fill: INK, align: 'center' });
            });
          });
        },
      };
    }
    case 'match': {
      const pics = task.left.some((p) => p.art !== '');
      const pitch = pics ? 16 : 12;
      const leftW = pics ? 56 : 58;
      return {
        height: HEAD_H + task.left.length * pitch,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          const rx = x + leftW + 24;
          task.left.forEach((p, i) => {
            const cy = top + i * pitch + pitch / 2;
            card(ops, x, cy - pitch / 2 + 1, leftW, pitch - 2);
            ops.push({ t: 'text', x: x + 2.2, y: cy + 1.2, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            if (pics) {
              ops.push(...artOps(p.art, x + 17, cy, 13));
              const nx = typeof p.art === 'string' ? x + 27 : x + 31;
              ops.push({ t: 'text', x: nx, y: cy + 1.4, text: p.name, size: fitSize(p.name, 3.9, x + leftW - nx - 1.5), fill: INK, weight: 'bold' });
            } else ops.push({ t: 'text', x: x + 8, y: cy + 1.4, text: p.name, size: fitSize(p.name, 4, leftW - 10), fill: INK, weight: 'bold' });
            ops.push({ t: 'circle', cx: x + leftW + 3, cy, r: 1.3, fill: INK });
          });
          task.right.forEach((t, j) => {
            const cy = top + j * pitch + pitch / 2;
            ops.push({ t: 'circle', cx: rx - 3, cy, r: 1.3, fill: INK });
            card(ops, rx, cy - pitch / 2 + 1, x + w - rx, pitch - 2);
            ops.push({ t: 'text', x: rx + 2, y: cy + 1.2, text: `${j + 1}.`, size: 3.4, fill: MUTED, weight: 'bold' });
            const { lines, size } = wrapLines(t, 4, x + w - rx - 10);
            lines.forEach((l, k) => ops.push({ t: 'text', x: rx + 7.5, y: cy + 1.4 + (k - (lines.length - 1) / 2) * size * 1.15, text: l, size, fill: INK }));
          });
        },
      };
    }
    case 'order': {
      const pitch = 12;
      return {
        height: HEAD_H + task.steps.length * pitch,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.steps.forEach((s, i) => {
            const ry = top + i * pitch;
            const cy = ry + pitch / 2;
            card(ops, x, ry + 0.8, w, pitch - 1.6);
            ops.push({ t: 'text', x: x + 2.2, y: cy + 1.2, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            writeBox(ops, x + 8, cy - 4.5, 10, 9);
            ops.push(...picOps(s.pic, x + 26, cy, 10));
            ops.push({ t: 'text', x: x + 34, y: cy + 1.5, text: s.text, size: fitSize(s.text, BODY, w - 37), fill: INK, weight: 'bold' });
          });
        },
      };
    }
    case 'count': {
      const cols = 3;
      const colW = w / cols;
      const cellH = 34;
      const rows = Math.ceil(task.cells.length / cols);
      return {
        height: HEAD_H + rows * cellH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.cells.forEach((c, i) => {
            const cx0 = x + (i % cols) * colW;
            const cy0 = top + Math.floor(i / cols) * cellH;
            card(ops, cx0 + 1, cy0 + 1, colW - 2, cellH - 2);
            ops.push({ t: 'text', x: cx0 + 3.2, y: cy0 + 6, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            ops.push(...artOps(c.pic.art, cx0 + colW / 2, cy0 + 11.5, 15));
            const name = cap(c.pic.name);
            ops.push({ t: 'text', x: cx0 + colW / 2, y: cy0 + 23.2, text: name, size: fitSize(name, 3.9, colW - 5), fill: INK, weight: 'bold', align: 'center' });
            const uw = textRoom(task.unit, 3.8);
            const bx = cx0 + colW / 2 - (11 + 2 + uw) / 2;
            writeBox(ops, bx, cy0 + 24.8, 11, 7.6);
            ops.push({ t: 'text', x: bx + 13, y: cy0 + 30, text: task.unit, size: 3.8, fill: INK });
          });
        },
      };
    }
    case 'label': {
      const s = task.scene;
      const sceneH = s.k === 'land' ? 58 : s.k === 'skeleton' ? 86 : s.k === 'plant' ? 80 : 50;
      const bankH = 7;
      const lineH = 10;
      const n = task.answer.length;
      const sideways = s.k !== 'land';
      const listH = sideways ? 0 : bankH + Math.ceil(n / 3) * lineH;
      // beside the drawing: the word bank (two lines at most) and a line for each number
      const sideH = sideways ? 18 + n * lineH : 0;
      return {
        height: HEAD_H + Math.max(sceneH + listH, sideH) + 2,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H + 1;
          const num = (k: number, p: { x: number; y: number }) => {
            ops.push({ t: 'circle', cx: p.x, cy: p.y, r: 3, fill: '#FDE68A', stroke: INK, strokeWidth: 0.45 });
            ops.push({ t: 'text', x: p.x, y: p.y + 1.35, text: String(k + 1), size: 3.8, fill: INK, weight: 'bold', align: 'center' });
          };
          const lines = (lx: number, ly: number, lw: number, perRow: number) => {
            // the word bank, then a line to write on for each number
            const bank = `Cuvinte: ${task.bank.join(', ')}`;
            const b = wrapLines(bank, 3.8, lw, 3);
            b.lines.forEach((l, k) => ops.push({ t: 'text', x: lx, y: ly + 4 + k * b.size * 1.2, text: l, size: b.size, fill: INK, weight: 'bold' }));
            const ly0 = ly + 4 + (b.lines.length - 1) * b.size * 1.2 + 4;
            const cw = lw / perRow;
            for (let k = 0; k < n; k++) {
              const cx = lx + (k % perRow) * cw;
              const cy = ly0 + Math.floor(k / perRow) * lineH + lineH / 2;
              num(k, { x: cx + 3.2, y: cy });
              ops.push({ t: 'line', x1: cx + 8, y1: cy + 3, x2: cx + cw - 3, y2: cy + 3, stroke: INK, strokeWidth: 0.4 });
            }
          };
          if (s.k === 'land') {
            const { ops: land, at } = landscapeOps(s.land, x, top, w, sceneH, false);
            ops.push(...land);
            s.marks.forEach((f, k) => num(k, at[f]));
            lines(x, top + sceneH, w, 3);
          } else if (s.k === 'skeleton') {
            const sx = s.right ? x + w - 45 : x + 45;
            const { ops: sk, at } = skeletonOps(sx, top + 2, sceneH - 4);
            ops.push(...sk);
            s.marks.forEach((b, k) => {
              const p = at[b];
              // the number beside the bone, on the outer side, with a short line to it
              const side = p.x >= sx ? 1 : -1;
              const nx = sx + side * 34;
              ops.push({ t: 'line', x1: p.x, y1: p.y, x2: nx - side * 3, y2: p.y, stroke: INK, strokeWidth: 0.35 });
              ops.push({ t: 'circle', cx: p.x, cy: p.y, r: 0.8, fill: INK });
              num(k, { x: nx, y: p.y });
            });
            const lx = s.right ? x : x + 95;
            lines(lx, top + 6, w - 95, 1);
          } else if (s.k === 'plant') {
            // the plant on the left, each number beyond the side of its part, with a short line to it
            const scale = (sceneH - 2) / PLANT.h;
            const ox = x + 34 - PLANT.x0 * scale;
            ops.push(...drawn(PLANT.shapes, ox, top + 1, scale));
            s.marks.forEach((word, k) => {
              const target = PLANT.targets.find((t) => t.word === word)!;
              const p = { x: ox + target.at[0].x * scale, y: top + 1 + target.at[0].y * scale };
              const nx = target.side === 'left' ? x + 6 : x + 34 + PLANT.w * scale + 6;
              ops.push({ t: 'line', x1: p.x, y1: p.y, x2: nx + (target.side === 'left' ? 3 : -3), y2: p.y, stroke: INK, strokeWidth: 0.35 });
              ops.push({ t: 'circle', cx: p.x, cy: p.y, r: 0.8, fill: INK });
              num(k, { x: nx, y: p.y });
            });
            lines(x + 100, top + 6, w - 100, 1);
          } else {
            const cw = 96;
            const cx0 = x;
            const { ops: c, at } = circuitOps(s.circuit, cx0, top, cw, sceneH);
            ops.push(...c);
            const where = { battery: { x: at.battery.x, y: at.battery.y - 9 }, bulb: { x: at.bulb.x + 14, y: at.bulb.y - 3 }, wire: at.wire, switch: at.switch ?? at.wire };
            s.marks.forEach((m, k) => {
              const p = where[m];
              const off = m === 'wire' || m === 'switch' ? (p.x < cx0 + cw / 2 ? -6 : 6) : 0;
              if (off) ops.push({ t: 'line', x1: p.x, y1: p.y, x2: p.x + off * 0.5, y2: p.y, stroke: INK, strokeWidth: 0.35 });
              num(k, { x: p.x + off, y: p.y });
            });
            lines(x + cw + 6, top + 4, w - cw - 6, 1);
          }
        },
      };
    }
    case 'poles': {
      const rowH = 17;
      return {
        height: HEAD_H + task.items.length * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.items.forEach((it, i) => {
            const ry = top + i * rowH;
            const cy = ry + rowH / 2;
            card(ops, x, ry + 0.8, w, rowH - 1.6);
            ops.push({ t: 'text', x: x + 2.2, y: cy + 1.2, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            const mw = 36, mh = 9;
            ops.push(...magnetOps(x + 9, cy - mh / 2, mw, mh, it.left));
            ops.push(...magnetOps(x + 9 + mw + 8, cy - mh / 2, mw, mh, ['', '']));
            const say = `Magneții se ${it.want}.`;
            ops.push({ t: 'text', x: x + 9 + 2 * mw + 16, y: cy + 1.5, text: say, size: fitSize(say, BODY + 0.2, w - (2 * mw + 28)), fill: INK, weight: 'bold' });
          });
        },
      };
    }
    case 'rank': {
      const rowH = 34;
      return {
        height: HEAD_H + task.groups.length * rowH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          task.groups.forEach((g, i) => {
            const ry = top + i * rowH;
            ops.push({ t: 'text', x: x + 1, y: ry + 6, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
            const colW = (w - 8) / g.pics.length;
            g.pics.forEach((p, k) => {
              const cx0 = x + 8 + k * colW;
              card(ops, cx0 + 1, ry + 1, colW - 2, rowH - 2);
              ops.push(...artOps(p.art, cx0 + colW / 2 - 7, ry + 13, 16));
              writeBox(ops, cx0 + colW - 17, ry + 8, 11, 10);
              const name = cap(p.name);
              ops.push({ t: 'text', x: cx0 + colW / 2, y: ry + rowH - 4.5, text: name, size: fitSize(name, 3.9, colW - 5), fill: INK, weight: 'bold', align: 'center' });
            });
          });
        },
      };
    }
    case 'colour': {
      const sceneH = 60;
      return {
        height: HEAD_H + 10 + sceneH,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          const top = y + HEAD_H;
          const cw = w / task.legend.length;
          task.legend.forEach((l, k) => {
            const lx = x + k * cw;
            ops.push({ t: 'rect', x: lx + 1, y: top + 1.2, w: 9, h: 6, rx: 1, fill: l.colour, stroke: INK, strokeWidth: 0.35 });
            const t = `${l.word}: ${l.name}`;
            ops.push({ t: 'text', x: lx + 12, y: top + 5.6, text: t, size: fitSize(t, 3.9, cw - 13), fill: INK, weight: 'bold' });
          });
          ops.push(...landscapeOps(task.land, x, top + 10, w, sceneH, true).ops);
        },
      };
    }
    case 'draw':
      return {
        height: HEAD_H + task.h,
        draw: (ops, x, y) => {
          headingOps(ops, task.heading, x, y, w);
          ops.push({ t: 'rect', x, y: y + HEAD_H + 1, w, h: task.h - 2, rx: 3, fill: PAPER, stroke: INK, strokeWidth: 0.5, dash: [1.6, 1.2] });
        },
      };
    case 'write': {
      const head = wrapLines(task.heading, HEAD, w);
      const hh = head.lines.length * head.size * 1.25 + 3.5;
      const lineH = 12;
      return {
        height: hh + task.lines * lineH,
        draw: (ops, x, y) => {
          head.lines.forEach((l, k) => ops.push({ t: 'text', x, y: y + 4.4 + k * head.size * 1.25, text: l, size: head.size, fill: INK, weight: 'bold' }));
          for (let k = 0; k < task.lines; k++) {
            const ly = y + hh + (k + 1) * lineH - 2;
            ops.push({ t: 'line', x1: x, y1: ly, x2: x + w, y2: ly, stroke: INK, strokeWidth: 0.4 });
          }
        },
      };
    }
  }
}

const GAP = 5;

/** One task's height and drawing, `w` mm wide (the fifth lot of MEM sheets mixes these tasks with its own: mate5-pages.ts). */
export function stiLayTask(task: StiTask, w: number): { height: number; draw: (ops: DrawOp[], x: number, y: number) => void } {
  return layTask(task, w);
}

/** The tasks laid out from `top` to BOTTOM, the spare room spread between them. */
export function stiLayout(sheet: StiSheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const laid = sheet.tasks.map((t) => layTask(t, w));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, BOTTOM - top - used);
  const gap = GAP + Math.min(12, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

/** The top of the tasks under the header. */
export const STI_TOP = M + 39 + 2;

function stiPage(config: WorksheetConfig, sheet: StiSheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  const { laid, ys } = stiLayout(sheet, STI_TOP);
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The page of a set, or null when the item is not one of these sheets. */
export function buildStiPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isStiItem(item)) return null;
  return stiPage(config, stiSheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

/** The answers of one task, each a short text. */
export function stiTaskAnswers(task: StiTask): string[] {
  switch (task.t) {
    case 'grid':
      return task.cells.map((c, i) => {
        const what = typeof c.pic.art === 'string' ? `${c.pic.name}: ` : '';
        return `${letterOf(i)} ${what}${task.choices[c.answer]}`;
      });
    case 'rows':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.options[r.answer]}`);
    case 'pairs':
      return task.pairs.map((p, i) => `${letterOf(i)} ${(p.answer ? p.b : p.a).name}`);
    case 'match':
      return task.left.map((p, i) => `${letterOf(i)} ${p.name} – ${task.answer[i] + 1}`);
    case 'order':
      return task.steps.map((s, i) => `${letterOf(i)} ${task.answer[i]} (${s.text.replace(/\.$/, '')})`);
    case 'count':
      return task.cells.map((c, i) => `${letterOf(i)} ${c.pic.name}: ${c.n}`);
    case 'label':
      return task.answer.map((a, i) => `${i + 1} – ${a}`);
    case 'poles':
      return task.items.map((it, i) => `${letterOf(i)} ${it.answer[0]} ${it.answer[1]}`);
    case 'rank':
      return task.groups.map((g, i) => `${letterOf(i)} ${g.pics.map((p, k) => `${p.name} ${g.rank[k]}`).join(', ')}`);
    case 'colour':
      return [task.legend.map((l) => `${l.word} – ${l.name}`).join('; ')];
    case 'draw':
    case 'write':
      return [`răspuns liber (de exemplu: ${task.example})`];
  }
}

/** The answers of a set, task by task, numbered as on the page. */
export function stiKeySection(item: string): KeySection | null {
  if (!isStiItem(item)) return null;
  const sheet = stiSheet(item);
  const entries = sheet.tasks.flatMap((t, i) => stiTaskAnswers(t).map((a) => `${i + 1}. ${a}`));
  return { title: stiLabel(item), entries, perLine: 2 };
}
