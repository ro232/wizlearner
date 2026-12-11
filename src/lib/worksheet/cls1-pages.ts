import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, MUTED, PAPER } from './rows';
import type { KeySection } from './answer-key';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, derangement, fitSize, footer, frame, rng, seedOf, shuffle } from './page-kit';
import { rulingOps } from './reading-pages';
import { rw, tw, wrap } from './blocks34';
import { currentVariant, vkey } from './variant';
import { CLS1_MEDIU, cls1Arg, cls1Items, cls1KindOf, cls1Letter, isCls1Item, type Cls1Kind } from './cls1-sets';
import { POS_NAMES, cls1Sheet, letters, type Cls1Sheet, type Cls1Task, type Scheme } from './cls1-data';
import { STI_TOP, stiLayout, stiTaskAnswers, type GridCell, type Row, type StiSheet, type StiTask } from './stiinte-pages';
import { DAY_POOL, PLANT_NEEDS_POOL } from './explore-sets';
import { isEmptyTask, tooFewOps } from './cls1b-empty';

export { isCls1Item, cls1Items };

/**
 * The pages of the clasa I sheets of the fourth lot (cls1-sets.ts lists the items, cls1-data.ts draws the Romanian ones):
 * the header of every game, then the numbered tasks one under the other, the spare room spread between them, one line for
 * the adult at the foot. The writing rows are those of the clasa I notebook (tip I, as on the other „Comunicare” sheets of
 * clasa I: reading-pages.ts rulingOps). The environment sheets (plantei, zinoapte) are made of the tasks of the science
 * sheets (stiinte-pages.ts) and laid out by them, with pools written here. The answers page lists the answers of every task,
 * numbered as on the page.
 */

// ───────────────────────── names ─────────────────────────

/** The groups of the picker: a title, a text and the kinds in it. */
export const CLS1_GROUPS: { sec: 'citire' | 'ortografie' | 'mediu'; title: string; text: string; kinds: Cls1Kind[]; fold?: boolean }[] = [
  { sec: 'citire', title: 'Clasa I: locul sunetului în cuvânt', text: 'Sub fiecare imagine, trei căsuțe (început, mijloc, sfârșit): copilul colorează căsuța unde aude sunetul. Pe litere.', kinds: ['locsun'], fold: true },
  { sec: 'citire', title: 'Clasa I: silaba care lipsește, scrie cuvântul', text: 'Silaba lipsă de încercuit sau de scris; numele imaginii în căsuțe, câte o literă, sau scris de mână și despărțit în silabe.', kinds: ['silab', 'scrimg'] },
  { sec: 'citire', title: 'Clasa I: cuvântul potrivit imaginii', text: 'Două cuvinte care diferă printr-o literă (casă – masă, rac – sac): copilul încercuiește cuvântul imaginii.', kinds: ['asem'] },
  { sec: 'citire', title: 'Clasa I: găsește litera în cuvinte', text: 'Litera de încercuit și de numărat în cuvinte tipărite; litera mare și litera mică în nume și în cuvinte; două cuvinte de scris de mână. Pe litere.', kinds: ['litcuv'], fold: true },
  { sec: 'citire', title: 'Clasa I: propoziția', text: 'Câte cuvinte are propoziția, schema ei; cuvinte lipite de despărțit; cuvinte de ordonat după schemă, propoziții proprii după schemă.', kinds: ['propoz'] },
  { sec: 'citire', title: 'Clasa I: biletul, invitația, felicitarea', text: 'Părțile unui model de ordonat, apoi mesajul copilului, de mână, pe liniatura tip I, cu fiecare parte numită.', kinds: ['mesaj'] },
  { sec: 'mediu', title: 'Explorarea mediului (clasa I): plantele, ziua și noaptea', text: 'Părțile plantei și rolul lor, ce parte mâncăm; ce îi trebuie plantei, cum crește din sămânță; ziua și noaptea, Soarele, părțile zilei.', kinds: ['plantei', 'zinoapte'] },
];

const SET_TITLES: Partial<Record<Cls1Kind, string[]>> = {
  silab: ['Silaba care lipsește', 'Scrie silaba care lipsește'],
  scrimg: ['Scrie cuvântul', 'Scrie cuvântul și desparte-l în silabe'],
  asem: ['Cuvântul potrivit imaginii'],
  propoz: ['Propoziția și cuvintele', 'Desparte cuvintele', 'Propoziții după schemă'],
  mesaj: ['Biletul', 'Invitația', 'Felicitarea'],
  plantei: ['Părțile plantei și rolul lor', 'Ce îi trebuie plantei ca să crească'],
  zinoapte: ['Ziua și noaptea'],
};
const SHORT: Partial<Record<Cls1Kind, string[]>> = {
  silab: ['încercuiește silaba', 'scrie silaba'],
  scrimg: ['în căsuțe', 'și desparte-l în silabe'],
  asem: ['două cuvinte asemănătoare'],
  propoz: ['câte cuvinte, schema', 'cuvinte lipite', 'după schemă'],
  mesaj: ['biletul', 'invitația', 'felicitarea'],
  plantei: ['părțile plantei', 'ce îi trebuie plantei'],
  zinoapte: ['ziua și noaptea'],
};

/** The title of an item: „Locul sunetului „m” în cuvânt”, „Biletul”. */
export function cls1Title(item: string): string {
  const kind = cls1KindOf(item)!;
  const letter = cls1Letter(item);
  if (letter) {
    const l = letter.toLocaleLowerCase('ro');
    return kind === 'locsun' ? `Locul sunetului „${l}” în cuvânt` : `Găsește litera „${l}” în cuvinte`;
  }
  return SET_TITLES[kind]![Number(cls1Arg(item)) - 1];
}

/** „Biletul (clasa I)”. */
export function cls1Label(item: string): string {
  return `${cls1Title(item)} (clasa I)`;
}

/** The button of an item in the picker: the letter of a letter sheet, „Clasa I: biletul” for a set. */
export function cls1ShortLabel(item: string): string {
  const letter = cls1Letter(item);
  if (letter) return letter;
  return `Clasa I: ${SHORT[cls1KindOf(item)!]![Number(cls1Arg(item)) - 1]}`;
}

/** The sheet's own instruction (the suggestion of „Aranjarea paginii”). */
export function cls1Instruction(item: string): string {
  return isMediu(item) ? envSheet(item, 1).instruction : cls1Sheet(item, 1).instruction;
}

const isMediu = (item: string) => CLS1_MEDIU.includes(cls1KindOf(item)!);

// ───────────────────────── the environment sheets ─────────────────────────

type Rand = () => number;
type Named = readonly [string, string, string?];

/** The parts of the plant (the words of explore-pages.ts PLANT) as written on the sheet. */
const PART_WORD: Record<string, string> = { RĂDĂCINĂ: 'rădăcina', TULPINĂ: 'tulpina', FRUNZĂ: 'frunza', FLOARE: 'floarea', FRUCT: 'fructul' };
/** What each part does, in the words of clasa I. */
export const PART_ROLE: Record<string, string> = {
  rădăcina: 'Ține planta în pământ și ia apa din sol.',
  tulpina: 'Susține planta și duce apa spre frunze.',
  frunza: 'Face hrana plantei, cu ajutorul luminii.',
  floarea: 'Din ea se formează fructul.',
  fructul: 'Păstrează în el semințele.',
};
/** The part we eat: the picture, the plant, the part, a wrong part (both printed, in either order). */
export const EATEN: [string, string, string, string][] = [
  ['🥕', 'La morcov mâncăm …', 'rădăcina', 'frunza'],
  ['🥬', 'La salată mâncăm …', 'frunzele', 'rădăcina'],
  ['🍎', 'La măr mâncăm …', 'fructul', 'tulpina'],
  ['🍅', 'La roșie mâncăm …', 'fructul', 'frunzele'],
  ['🍓', 'La căpșun mâncăm …', 'fructul', 'rădăcina'],
  ['🫑', 'La ardei mâncăm …', 'fructul', 'frunzele'],
  ['🥒', 'La castravete mâncăm …', 'fructul', 'rădăcina'],
  ['🌽', 'La porumb mâncăm …', 'semințele', 'frunzele'],
  ['🫛', 'La mazăre mâncăm …', 'semințele', 'rădăcina'],
  ['🫘', 'La fasole mâncăm …', 'semințele', 'tulpina'],
  ['🥦', 'La broccoli mâncăm …', 'florile', 'rădăcina'],
];
/** How a plant grows: four steps in order (the pictures of each set different). */
export const GROW_STEPS: Named[][] = [
  [['🫘', 'Pun sămânța de fasole în pământ.'], ['💧', 'Ud pământul din ghiveci.'], ['🌱', 'Din sămânță iese o plantă mică.'], ['🌿', 'Planta crește și face multe frunze.']],
  [['🌱', 'Plantăm un pom mic.'], ['🌳', 'Pomul crește mare.'], ['🌸', 'Primăvara, pomul înflorește.'], ['🍎', 'Din flori se formează merele.']],
  [['🌱', 'Răsadul de roșii este pus în grădină.'], ['🌿', 'Planta crește și face frunze.'], ['🌼', 'Pe plantă apar flori galbene.'], ['🍅', 'Din flori cresc roșiile.']],
];
/** True and false sentences about what a plant needs. */
export const PLANT_FACTS: [string, boolean][] = [
  ['Fără apă, planta se ofilește.', true], ['Planta ținută mult în întuneric se îngălbenește.', true], ['Rădăcina ia apa din pământ.', true],
  ['Frunzele au nevoie de lumină.', true], ['Plantele au nevoie de aer.', true], ['Prea multă apă poate strica rădăcinile.', true],
  ['Sămânța are nevoie de apă ca să încolțească.', true],
  ['Plantele cresc mai bine în întuneric.', false], ['Planta nu are nevoie de apă dacă stă la soare.', false], ['Rădăcina crește în aer, deasupra pământului.', false],
  ['Frunzele unei plante sănătoase sunt uscate și maro.', false], ['Plantele au nevoie de dulciuri ca să crească.', false], ['Sămânța încolțește mai repede într-o cutie uscată.', false],
];
/** True and false sentences about day and night, the Sun and the Earth. */
export const DAY_FACTS: [string, boolean][] = [
  ['Soarele ne dă lumină și căldură.', true], ['Pământul se învârte, de aceea avem zi și noapte.', true], ['Ziua, Soarele luminează partea de Pământ unde locuim.', true],
  ['Noaptea vedem pe cer luna și stelele.', true], ['Dimineața Soarele răsare, iar seara apune.', true], ['Plantele au nevoie de lumina Soarelui.', true],
  ['Vara, ziua este mai lungă decât noaptea.', true],
  ['Noaptea, Soarele se stinge.', false], ['Soarele răsare seara.', false], ['Iarna, ziua este mai lungă decât noaptea.', false], ['Pământul stă mereu pe loc.', false],
  ['Ziua vedem stelele mai bine decât noaptea.', false], ['Luna este mai mare decât Pământul.', false],
];
/** The parts of the day: the picture and three things that happen then (one drawn). */
export const DAY_PARTS: [string, string[]][] = [
  ['🌅', ['Dimineața Soarele răsare.', 'Dimineața mă trezesc și mă spăl pe față.', 'Dimineața plec la școală.']],
  ['☀️', ['La prânz Soarele este sus pe cer.', 'La prânz mănânc masa de prânz.', 'La prânz umbrele sunt cele mai scurte.']],
  ['🌇', ['Seara Soarele apune.', 'Seara mă spăl pe dinți.', 'Seara citim o poveste înainte de culcare.']],
  ['🌙', ['Noaptea pe cer se văd luna și stelele.', 'Noaptea dorm în patul meu.', 'Noaptea bufnița iese la vânătoare.']],
];

const AF: [string, string] = ['A', 'F'];
const TF_HEAD = 'Încercuiește A (adevărat) sau F (fals).';

/** True and false sentences, both kinds there. */
function facts(r: Rand, pool: readonly [string, boolean][], n: number): Row[] {
  const t = shuffle(pool.filter((f) => f[1]), r);
  const f = shuffle(pool.filter((x) => !x[1]), r);
  const nt = Math.ceil(n / 2) - (r() < 0.5 ? 1 : 0);
  return shuffle([...t.slice(0, Math.max(1, nt)), ...f.slice(0, n - Math.max(1, nt))], r).map(([text, truth]) => ({ text, options: AF, answer: truth ? 0 : 1 }));
}

/** Steps shown in another order (never their own): answer[k] = the place of the k-th shown step. */
function ordered(r: Rand, steps: readonly Named[]): { steps: { pic: string; text: string }[]; answer: number[] } {
  const p = derangement(steps.length, r);
  return { steps: p.map((i) => ({ pic: steps[i][0], text: steps[i][1] })), answer: p.map((i) => i + 1) };
}

/** A grid of two answers: from A (answer 0) and B (answer 1), lo…hi of A, a picture once (the tag once: water and rain). */
function twoWay(r: Rand, A: readonly Named[], B: readonly Named[], n: number, lo: number, hi: number): GridCell[] {
  const a = lo + Math.floor(r() * (hi - lo + 1));
  const tags = new Set<string>();
  const from = (pool: readonly Named[], k: number, answer: number) => {
    const out: GridCell[] = [];
    for (const x of shuffle(pool, r)) {
      if (out.length === k) break;
      if (x[2] && tags.has(x[2])) continue;
      if (x[2]) tags.add(x[2]);
      out.push({ pic: { art: x[0], name: x[1] }, answer });
    }
    return out;
  };
  return shuffle([...from(A, a, 0), ...from(B, n - a, 1)], r);
}

function plantei1(r: Rand): Omit<StiSheet, 'item' | 'title'> {
  const marks = shuffle(Object.keys(PART_WORD), r);
  const roles = shuffle(Object.keys(PART_ROLE), r).slice(0, 4);
  const perm = derangement(4, r);
  const eat = shuffle(EATEN, r).slice(0, 3).map(([pic, text, right, wrong]) => {
    const flip = r() < 0.5;
    return { pic, text, options: flip ? [wrong, right] : [right, wrong], answer: flip ? 1 : 0 };
  });
  return {
    instruction: 'Părțile plantei: scrie, unește, încercuiește.',
    help: 'Planta are rădăcină, tulpină, frunze, flori și fructe; fiecare parte are rolul ei.',
    note: 'Pentru adult: priviți împreună o plantă adevărată (un ghiveci din clasă) și arătați fiecare parte.',
    tasks: [
      { t: 'label', heading: '1. Scrie lângă fiecare număr numele părții plantei.', scene: { k: 'plant', marks }, bank: marks.map((m) => PART_WORD[m]).sort((a, b) => a.localeCompare(b, 'ro')), answer: marks.map((m) => PART_WORD[m]) },
      { t: 'match', heading: '2. Unește partea plantei cu ce face ea.', left: roles.map((p) => ({ art: '', name: p })), right: perm.map((i) => PART_ROLE[roles[i]]), answer: roles.map((_, i) => perm.indexOf(i)) },
      { t: 'rows', heading: '3. Ce parte a plantei mâncăm? Încercuiește.', rows: eat },
    ],
  };
}

function plantei2(r: Rand): Omit<StiSheet, 'item' | 'title'> {
  const steps = GROW_STEPS[Math.floor(r() * GROW_STEPS.length)];
  return {
    instruction: 'Ce îi trebuie plantei: încercuiește, numerotează, alege.',
    help: 'Planta are nevoie de apă, lumină, aer și pământ (sol) ca să crească.',
    note: 'Pentru adult: puneți o boabă de fasole pe vată umedă și observați împreună, zi de zi, cum încolțește.',
    tasks: [
      { t: 'grid', heading: '1. De ce are nevoie planta ca să crească? Încercuiește.', choices: ['ARE NEVOIE', 'NU ARE NEVOIE'], cells: twoWay(r, PLANT_NEEDS_POOL[0], PLANT_NEEDS_POOL[1], 6, 2, 4), cols: 3 },
      { t: 'order', heading: '2. Cum crește planta? Scrie 1, 2, 3, 4 în ordine.', ...ordered(r, steps) },
      { t: 'rows', heading: `3. ${TF_HEAD}`, rows: facts(r, PLANT_FACTS, 4), truth: true },
    ],
  };
}

function zinoapte1(r: Rand): Omit<StiSheet, 'item' | 'title'> {
  const parts: Named[] = DAY_PARTS.map(([pic, texts]) => [pic, texts[Math.floor(r() * texts.length)]]);
  return {
    instruction: 'Ziua și noaptea: încercuiește, alege, numerotează.',
    help: 'Soarele ne dă lumină și căldură. Pământul se învârte: partea luminată are zi, cealaltă are noapte.',
    note: 'Pentru adult: luminați cu o lanternă o minge care se rotește: partea luminată are zi, cealaltă are noapte.',
    tasks: [
      { t: 'grid', heading: '1. Ziua sau noaptea? Încercuiește.', choices: ['ZIUA', 'NOAPTEA'], cells: twoWay(r, DAY_POOL[0], DAY_POOL[1], 6, 2, 4), cols: 3 },
      { t: 'rows', heading: `2. ${TF_HEAD}`, rows: facts(r, DAY_FACTS, 4), truth: true },
      { t: 'order', heading: '3. Scrie 1, 2, 3, 4 în ordinea părților zilei.', ...ordered(r, parts) },
    ],
  };
}

const ENV_MAKERS: Partial<Record<Cls1Kind, ((r: Rand) => Omit<StiSheet, 'item' | 'title'>)[]>> = { plantei: [plantei1, plantei2], zinoapte: [zinoapte1] };

/** The sheet of an environment item in a variant. */
export function envSheet(item: string, variant = currentVariant()): StiSheet {
  const kind = cls1KindOf(item)!;
  const n = Number(cls1Arg(item));
  const r = rng(seedOf(vkey(`cls1|${item}`, variant)));
  return { item, title: cls1Title(item), ...ENV_MAKERS[kind]![n - 1](r) };
}

// ───────────────────────── sizes ─────────────────────────

const BODY = 5;
/** mm per glyph unit of the writing rows of clasa I (tip I), as on the reading sheets. */
export const RULE_S = 0.11;
export const ROW_PITCH = 150 * RULE_S + 2.6;
const HEAD = 4.3;
const LIGHT = '#94A3B8';
const RED = '#E11D48';
const GAP = 5;
const letterOf = (i: number) => `${String.fromCharCode(97 + i)})`;

/** A tip I writing row whose top line is at `y`. */
export function writeRow(ops: DrawOp[], x: number, y: number, w: number): void {
  ops.push(...rulingOps('I', x, w, y + 100 * RULE_S, RULE_S));
}
export function box(ops: DrawOp[], x: number, y: number, w: number, h: number): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
}
export function card(ops: DrawOp[], x: number, y: number, w: number, h: number, fill = PAPER): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 3, fill, stroke: CELL_STROKE, strokeWidth: 0.55 });
}
export function tag(ops: DrawOp[], i: number, x: number, y: number): void {
  ops.push({ t: 'text', x, y, text: letterOf(i), size: 3.4, fill: MUTED, weight: 'bold' });
}
/** A word in a pill, `h` tall, left at x; returns its width. */
export function pill(ops: DrawOp[], text: string, x: number, cy: number, size: number, h = 8, fill = PAPER): number {
  const w = rw(text, size) + 6;
  ops.push({ t: 'rect', x, y: cy - h / 2, w, h, rx: h / 2, fill, stroke: LIGHT, strokeWidth: 0.45 });
  ops.push({ t: 'text', x: x + w / 2, y: cy + size * 0.36, text, size, fill: INK, weight: 'bold', align: 'center' });
  return w;
}
export const pillW = (text: string, size: number) => rw(text, size) + 6;

/** The scheme of a sentence: a line for each word, a tick where the capital goes, the sign at the end; returns its width. */
export function schemeOps(ops: DrawOp[], sc: Scheme, x: number, baseY: number, seg = 9, gap = 3): number {
  for (let k = 0; k < sc.words; k++) {
    const sx = x + k * (seg + gap);
    ops.push({ t: 'line', x1: sx, y1: baseY, x2: sx + seg, y2: baseY, stroke: INK, strokeWidth: 0.7 });
  }
  ops.push({ t: 'line', x1: x, y1: baseY, x2: x, y2: baseY - 3.2, stroke: INK, strokeWidth: 0.7 });
  const end = x + sc.words * (seg + gap) - gap;
  ops.push({ t: 'text', x: end + 1.2, y: baseY, text: sc.mark, size: 5, fill: INK, weight: 'bold' });
  return end + 4 - x;
}
const schemeW = (sc: Scheme, seg = 9, gap = 3) => sc.words * (seg + gap) - gap + 4;

function headingLines(text: string, w: number): string[] {
  return wrap(text, HEAD, w - 2, w - 2);
}
export const headingHeight = (text: string, w: number) => headingLines(text, w).length * 5.4 + 2.4;
export function headingOps(ops: DrawOp[], text: string, x: number, y: number, w: number): void {
  headingLines(text, w).forEach((l, k) => ops.push({ t: 'text', x, y: y + 4.4 + k * 5.4, text: l, size: HEAD, fill: INK, weight: 'bold' }));
}

// ───────────────────────── the Romanian tasks ─────────────────────────

export interface Laid {
  height: number;
  draw: (ops: DrawOp[], x: number, y: number) => void;
}

/** A grid of cards, `cols` across, each `h` tall; `draw` gets the card's box. */
export function cards<T>(items: T[], cols: number, h: number, w: number, draw: (ops: DrawOp[], it: T, i: number, x: number, y: number, cw: number) => void): { height: number; draw: (ops: DrawOp[], x: number, y: number) => void } {
  const gap = 3;
  const cw = (w - (cols - 1) * gap) / cols;
  const rows = Math.ceil(items.length / cols);
  return {
    height: rows * (h + gap) - gap,
    draw: (ops, x, y) => items.forEach((it, i) => {
      const cx = x + (i % cols) * (cw + gap);
      const cy = y + Math.floor(i / cols) * (h + gap);
      card(ops, cx, cy, cw, h);
      tag(ops, i, cx + 2.4, cy + 4.6);
      draw(ops, it, i, cx, cy, cw);
    }),
  };
}

/** The word with one syllable a box, centred on cx; the box `bw` wide. */
export function gapWordOps(ops: DrawOp[], syllables: string[], gap: number, cx: number, base: number, size: number, bw: number, bh: number): void {
  const before = syllables.slice(0, gap).join('');
  const after = syllables.slice(gap + 1).join('');
  const total = (before ? rw(before, size) + 1 : 0) + bw + (after ? rw(after, size) + 1 : 0);
  let x = cx - total / 2;
  if (before) {
    ops.push({ t: 'text', x, y: base, text: before, size, fill: INK, weight: 'bold' });
    x += rw(before, size) + 1;
  }
  box(ops, x, base - bh + 1.8, bw, bh);
  x += bw + 1;
  if (after) ops.push({ t: 'text', x, y: base, text: after, size, fill: INK, weight: 'bold' });
}

export function layTask(task: Cls1Task, w: number): Laid {
  const head = headingHeight(task.heading, w);
  const withHead = (l: { height: number; draw: (ops: DrawOp[], x: number, y: number) => void }): Laid => ({
    height: head + l.height,
    draw: (ops, x, y) => {
      headingOps(ops, task.heading, x, y, w);
      l.draw(ops, x, y + head);
    },
  });
  switch (task.t) {
    case 'pos':
      return withHead(cards(task.cards, 3, 44, w, (ops, c, _i, x, y, cw) => {
        ops.push(...iconOps(c.pic, x + cw / 2, y + 14, 22));
        const bw = 14;
        const bx = x + (cw - 3 * bw - 4) / 2;
        for (let k = 0; k < 3; k++) {
          box(ops, bx + k * (bw + 2), y + 28, bw, 8);
          ops.push({ t: 'text', x: bx + k * (bw + 2) + bw / 2, y: y + 40.5, text: POS_NAMES[k], size: 2.5, fill: MUTED, align: 'center' });
        }
      }));
    case 'gapsyl': {
      const write = !task.cards[0].options;
      return withHead(cards(task.cards, 3, write ? 42 : 50, w, (ops, c, _i, x, y, cw) => {
        ops.push(...iconOps(c.pic, x + cw / 2, y + 13, 21));
        const size = 6;
        const bw = write ? 21 : 12;
        gapWordOps(ops, c.syllables, c.gap, x + cw / 2, y + 33, fitSize(c.word, size, cw - bw - 8), bw, write ? 11.5 : 8.5);
        if (c.options) {
          const s = 4.8;
          const total = c.options.reduce((a, o) => a + pillW(o, s), 0) + 2.5 * (c.options.length - 1);
          let px = x + (cw - total) / 2;
          for (const o of c.options) px += pill(ops, o, px, y + 43.5, s, 7.5) + 2.5;
        }
      }));
    }
    case 'boxes':
      return withHead(cards(task.cards, 3, 44, w, (ops, c, _i, x, y, cw) => {
        ops.push(...iconOps(c.pic, x + cw / 2, y + 15, 22));
        const n = letters(c.word).length;
        const side = Math.min(8.5, (cw - 5) / n);
        const bx = x + (cw - n * side) / 2;
        for (let k = 0; k < n; k++) box(ops, bx + k * side, y + 30, side, 10.5);
      }));
    case 'wsplit': {
      const rowH = 27;
      return withHead({
        height: task.rows.length * rowH - 3,
        draw: (ops, x, y) => task.rows.forEach((r, i) => {
          const top = y + i * rowH;
          tag(ops, i, x, top + 12.6);
          card(ops, x + 7, top, 24, 24, SOFT);
          ops.push(...iconOps(r.pic, x + 19, top + 12, 19));
          const half = (w - 37 - 6) / 2;
          ['cuvântul', 'despărțit în silabe'].forEach((label, k) => {
            const rx = x + 37 + k * (half + 6);
            ops.push({ t: 'text', x: rx, y: top + 3.2, text: label, size: 2.9, fill: MUTED, weight: 'bold' });
            writeRow(ops, rx, top + 5, half);
          });
        }),
      });
    }
    case 'pair': {
      const rowH = 25;
      const colW = (w - 6) / 2;
      const rows = Math.ceil(task.rows.length / 2);
      return withHead({
        height: rows * rowH - 2,
        draw: (ops, x, y) => task.rows.forEach((r, i) => {
          const cx = x + Math.floor(i / rows) * (colW + 6);
          const top = y + (i % rows) * rowH;
          card(ops, cx, top, colW, rowH - 2);
          tag(ops, i, cx + 2.2, top + 4.6);
          ops.push(...iconOps(r.pic, cx + 18, top + (rowH - 2) / 2, 18));
          const s = 5.6;
          let px = cx + 34;
          const cy = top + (rowH - 2) / 2;
          for (const o of r.options) px += pill(ops, o, px, cy, s, 10) + 5;
        }),
      });
    }
    case 'count': {
      const pitch = 13;
      return withHead({
        height: task.items.length * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const cy = y + i * pitch + pitch / 2;
          tag(ops, i, x, cy + 1.2);
          ops.push({ t: 'text', x: x + 8, y: cy + BODY * 0.36, text: it.sentence, size: fitSize(it.sentence, BODY + 0.4, w - 40), fill: INK, weight: 'bold' });
          box(ops, x + w - 14, cy - 5, 11, 10);
        }),
      });
    }
    case 'scheme': {
      const pitch = 14;
      const leftW = 92;
      return withHead({
        height: task.sentences.length * pitch,
        draw: (ops, x, y) => {
          task.sentences.forEach((s, i) => {
            const cy = y + i * pitch + pitch / 2;
            card(ops, x, cy - pitch / 2 + 1, leftW, pitch - 2, SOFT);
            tag(ops, i, x + 2.2, cy + 1.2);
            ops.push({ t: 'text', x: x + 8, y: cy + 1.6, text: s, size: fitSize(s, 4.6, leftW - 11), fill: INK, weight: 'bold' });
            ops.push({ t: 'circle', cx: x + leftW + 3, cy, r: 1.3, fill: INK });
          });
          const rx = x + leftW + 26;
          task.schemes.forEach((sc, j) => {
            const cy = y + j * pitch + pitch / 2;
            ops.push({ t: 'circle', cx: rx - 3, cy, r: 1.3, fill: INK });
            card(ops, rx, cy - pitch / 2 + 1, x + w - rx, pitch - 2);
            ops.push({ t: 'text', x: rx + 2, y: cy + 1.2, text: `${j + 1}.`, size: 3.4, fill: MUTED, weight: 'bold' });
            schemeOps(ops, sc, rx + 9, cy + 2.4, 6, 2.2);
          });
        },
      });
    }
    case 'glued': {
      const itemH = 8.5 + ROW_PITCH + 2;
      return withHead({
        height: task.items.length * itemH,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const top = y + i * itemH;
          tag(ops, i, x, top + 5.6);
          ops.push({ t: 'text', x: x + 8, y: top + 6, text: it.glued, size: fitSize(it.glued, 6.2, w - 12), fill: INK, weight: 'bold' });
          writeRow(ops, x + 8, top + 9, w - 8);
        }),
      });
    }
    case 'order': {
      const itemH = 10 + ROW_PITCH + 3;
      return withHead({
        height: task.items.length * itemH,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const top = y + i * itemH;
          tag(ops, i, x, top + 5.6);
          let px = x + 8;
          for (const c of it.cards) px += pill(ops, c, px, top + 4.5, 4.6, 8, SOFT) + 3;
          const sc = { words: it.cards.length, mark: it.sentence.endsWith('?') ? '?' : '.' } as Scheme;
          schemeOps(ops, sc, x + w - schemeW(sc), top + 7);
          writeRow(ops, x + 8, top + 10.5, w - 8);
        }),
      });
    }
    case 'free': {
      const itemH = 8 + ROW_PITCH + 2;
      return withHead({
        height: task.schemes.length * itemH,
        draw: (ops, x, y) => task.schemes.forEach((sc, i) => {
          const top = y + i * itemH;
          tag(ops, i, x, top + 5);
          schemeOps(ops, sc, x + 10, top + 5.5);
          writeRow(ops, x + 8, top + 8.5, w - 8);
        }),
      });
    }
    case 'letters': {
      const pitch = 13;
      const colW = (w - 8) / 2;
      const rows = Math.ceil(task.words.length / 2);
      return withHead({
        height: rows * pitch,
        draw: (ops, x, y) => task.words.forEach((wd, i) => {
          const cx = x + Math.floor(i / rows) * (colW + 8);
          const cy = y + (i % rows) * pitch + pitch / 2;
          tag(ops, i, cx, cy + 1.2);
          // the letters spaced out a little, so that one can be circled alone
          const size = 6.4;
          let lx = cx + 8;
          for (const ch of letters(wd.word)) {
            ops.push({ t: 'text', x: lx, y: cy + size * 0.36, text: ch, size, fill: INK });
            lx += tw(ch, size) + 1.3;
          }
          box(ops, cx + colW - 12, cy - 5, 10, 10);
        }),
      });
    }
    case 'case': {
      const pitch = 14;
      const cols = 3;
      const colW = w / cols;
      const rows = Math.ceil(task.items.length / cols);
      return withHead({
        height: rows * pitch,
        draw: (ops, x, y) => task.items.forEach((it, i) => {
          const cx = x + (i % cols) * colW;
          const cy = y + Math.floor(i / cols) * pitch + pitch / 2;
          card(ops, cx + 1, cy - pitch / 2 + 1, colW - 2, pitch - 2, SOFT);
          tag(ops, i, cx + 3, cy + 1.2);
          const size = fitSize(it.text, 6.2, colW - 14);
          let lx = cx + 10;
          for (const ch of letters(it.text)) {
            ops.push({ t: 'text', x: lx, y: cy + size * 0.36, text: ch, size, fill: INK });
            lx += tw(ch, size) + 1.1;
          }
        }),
      });
    }
    case 'write':
      return withHead({ height: task.rows * ROW_PITCH, draw: (ops, x, y) => { for (let k = 0; k < task.rows; k++) writeRow(ops, x, y + k * ROW_PITCH, w); } });
    case 'parts': {
      const size = 4.6;
      const textW = w - 22 - 34;
      const laid = task.parts.map((p) => wrap(p.text, size, textW));
      const hs = laid.map((ls) => Math.max(11, ls.length * 5.4 + 4.6));
      return withHead({
        height: hs.reduce((a, b) => a + b + 2, -2),
        draw: (ops, x, y) => {
          let top = y;
          task.parts.forEach((p, i) => {
            const h = hs[i];
            card(ops, x, top, w, h, SOFT);
            tag(ops, i, x + 2.2, top + h / 2 + 1.2);
            box(ops, x + 9, top + h / 2 - 4.5, 9, 9);
            laid[i].forEach((l, k) => ops.push({ t: 'text', x: x + 22, y: top + h / 2 + 1.6 + (k - (laid[i].length - 1) / 2) * 5.6, text: l, size, fill: INK }));
            ops.push({ t: 'text', x: x + w - 3, y: top + h / 2 + 1.2, text: p.label, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
            top += h + 2;
          });
        },
      });
    }
    case 'card': {
      const s = 4.2;
      // the bank of words in chips, then the message: a label and its rows for each part
      const chipRows: string[][] = [[]];
      let used = 0;
      for (const b of task.bank) {
        const bw = pillW(b, s) + 3;
        if (used + bw > w - 4 && chipRows[chipRows.length - 1].length) {
          chipRows.push([]);
          used = 0;
        }
        chipRows[chipRows.length - 1].push(b);
        used += bw;
      }
      const bankH = chipRows.length * 10 + 2;
      const labelW = 30;
      const fieldsH = task.fields.reduce((a, f) => a + f.rows * ROW_PITCH + 0.6, 0);
      return withHead({
        height: bankH + fieldsH + 5,
        draw: (ops, x, y) => {
          chipRows.forEach((row, k) => {
            let px = x;
            for (const b of row) px += pill(ops, b, px, y + 4.5 + k * 10, s, 8, SOFT) + 3;
          });
          const top = y + bankH;
          ops.push({ t: 'rect', x, y: top, w, h: fieldsH + 4, rx: 4, fill: PAPER, stroke: '#F2A7A7', strokeWidth: 0.8 });
          let fy = top + 2.2;
          for (const f of task.fields) {
            ops.push({ t: 'text', x: x + 3, y: fy + 100 * RULE_S + 0.6, text: f.label, size: fitSize(f.label, 3.7, labelW - 4), fill: RED, weight: 'bold' });
            for (let k = 0; k < f.rows; k++) writeRow(ops, x + labelW, fy + k * ROW_PITCH, w - labelW - 3);
            fy += f.rows * ROW_PITCH + 0.6;
          }
        },
      });
    }
  }
}

/** Numbers the headings („1. …”). */
function numbered(tasks: Cls1Task[]): Cls1Task[] {
  return tasks.map((t, i) => ({ ...t, heading: `${i + 1}. ${t.heading}` }) as Cls1Task);
}

/** The tasks of a sheet laid out from `top` to BOTTOM: their places (the spare room spread between them). */
export function cls1Layout(sheet: Cls1Sheet, top: number): { laid: Laid[]; ys: number[]; bottom: number } {
  const w = W - 2 * M;
  const laid = numbered(sheet.tasks).map((t) => layTask(t, w));
  const used = laid.reduce((s, l) => s + l.height, 0) + GAP * (laid.length - 1);
  const spare = Math.max(0, BOTTOM - top - used);
  const gap = GAP + Math.min(10, spare / Math.max(1, laid.length));
  const ys: number[] = [];
  let y = top;
  for (const l of laid) {
    ys.push(y);
    y += l.height + gap;
  }
  return { laid, ys, bottom: y - gap };
}

function romPage(config: WorksheetConfig, full: Cls1Sheet, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  // „doar literele învățate” (cls1b-empty.ts): a task left without words is left off
  const sheet = { ...full, tasks: full.tasks.filter((t) => !isEmptyTask(t as never)) };
  const top = frame(ops, config, sheet.title, sheet.instruction, sheet.help);
  if (!sheet.tasks.length) tooFewOps(ops, top);
  const { laid, ys } = cls1Layout(sheet, top + 2);
  laid.forEach((l, i) => {
    if (i) ops.push({ t: 'line', x1: M, y1: ys[i] - 3, x2: W - M, y2: ys[i] - 3, stroke: CELL_STROKE, strokeWidth: 0.35 });
    l.draw(ops, M, ys[i]);
  });
  adultNote(ops, sheet.note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function envPage(config: WorksheetConfig, sheet: StiSheet, tier: Tier): PageOps {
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

/** The page of an item, or null when the item is not one of these sheets. */
export function buildCls1Page(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isCls1Item(item)) return null;
  return isMediu(item) ? envPage(config, envSheet(item), tier) : romPage(config, cls1Sheet(item), tier);
}

// ───────────────────────── the answers ─────────────────────────

/** The answers of one Romanian task, each a short text. */
export function cls1TaskAnswers(task: Cls1Task): string[] {
  switch (task.t) {
    case 'pos':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word} – ${POS_NAMES[c.at]}`);
    case 'gapsyl':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.syllables.join('-')}: ${c.syllables[c.gap]}`);
    case 'boxes':
      return task.cards.map((c, i) => `${letterOf(i)} ${c.word}`);
    case 'wsplit':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.word} – ${r.syllables.join('-')}`);
    case 'pair':
      return task.rows.map((r, i) => `${letterOf(i)} ${r.word}`);
    case 'count':
      return task.items.map((it, i) => `${letterOf(i)} ${it.n} cuvinte`);
    case 'scheme':
      return task.sentences.map((_, i) => `${letterOf(i)} schema ${task.answer[i] + 1}`);
    case 'glued':
      return task.items.map((it, i) => `${letterOf(i)} ${it.sentence}`);
    case 'order':
      return task.items.map((it, i) => `${letterOf(i)} ${it.sentence}`);
    case 'free':
      return task.schemes.map((sc, i) => `${letterOf(i)} răspuns liber, ${sc.words} cuvinte și „${sc.mark}” (de exemplu: ${sc.example})`);
    case 'letters':
      return task.words.map((wd, i) => `${letterOf(i)} ${wd.word} – ${wd.n}`);
    case 'case': {
      const L = task.letter.toLocaleUpperCase('ro');
      return task.items.map((it, i) => `${letterOf(i)} ${it.text}: ${L} – ${it.caps}, ${task.letter} – ${it.small}`);
    }
    case 'write':
      return [`răspuns liber (de exemplu: ${task.example})`];
    case 'parts':
      return task.parts.map((p, i) => `${letterOf(i)} ${task.answer[i]} (${p.label})`);
    case 'card':
      return [`răspuns liber, de exemplu: ${task.example.join(' / ')}`];
  }
}

/** The answers of an item, task by task, numbered as on the page. */
export function cls1KeySection(item: string): KeySection | null {
  if (!isCls1Item(item)) return null;
  if (isMediu(item)) {
    const sheet = envSheet(item);
    return { title: cls1Label(item), entries: sheet.tasks.flatMap((t, i) => stiTaskAnswers(t as StiTask).map((a) => `${i + 1}. ${a}`)), perLine: 2 };
  }
  const sheet = cls1Sheet(item);
  const entries = sheet.tasks.flatMap((t, i) => cls1TaskAnswers(t).map((a) => `${i + 1}. ${a}`));
  const longest = Math.max(...entries.map((e) => e.length));
  return { title: cls1Label(item), entries, perLine: longest > 44 ? 1 : longest > 28 ? 2 : 3 };
}

