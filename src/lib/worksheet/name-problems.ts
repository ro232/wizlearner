/**
 * „Probleme cu numele copiilor” and „Săptămâna lui…” (more-pages.ts draws them): word problems in which the
 * children of the class are the ones who have, get, give and share — „Tudor are 5 baloane. Se sparg 2
 * baloane. Câte baloane mai are Tudor?”.
 *
 * The names are the ones the teacher typed (config.problemNames, more-sets.ts cleanProblemNames), else a
 * list of usual Romanian children's names. They never leave the browser: the sheet is drawn here, and a
 * saved or shared sheet leaves them out (saved.ts configForSaving).
 *
 * Romanian grammar without knowing who is a boy and who is a girl: a name only ever stands where its form
 * does not change — at the start of a sentence (the subject), or after a preposition („de la Ana”, „cu
 * Ana”) — never in the genitive or the dative („lui Tudor”, „Mariei”), and no adjective or participle
 * agrees with a child („Ana este bucuroasă”). The verbs are in the present or the perfect compus, which
 * do not change either („a citit”). The nouns agree with their numbers („1 balon”, „3 baloane”, „20 de
 * baloane”), and „câți / câte”, „mai mulți / mai multe” with the noun (problems.ts).
 *
 * Sets: clasa pregătitoare 0–10 (adding or taking away 2–5, CP 5.2), clasa I 0–20 and 0–100 (also
 * „cu … mai mult / mai puțin”), clasa a II-a 0–100 with equal groups and equal sharing (II 5.2: a · b, a : b
 * in 0–100). Every number in a problem is at least 2, every answer at least 1: no negative result, no
 * „0 baloane”.
 *
 * „Săptămâna lui…”: one or two children (the first names of the list) in every problem, one problem a day
 * from Monday to Friday; with two, the other child of each problem is the second one.
 */
import { countOf } from '@/components/worksheet/plural';
import { NOUNS, cate, maiMulte, type Noun } from './problems';
import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { MORE_LEVELS, type MoreLevel } from './more-sets';

/** Usual names of children in Romania, girls and boys, for a sheet without names. */
export const DEFAULT_NAMES: readonly string[] = [
  'Ana', 'Maria', 'Ioana', 'Elena', 'Sofia', 'Daria', 'Irina', 'Alexia', 'Bianca', 'Eva',
  'Andrei', 'Luca', 'David', 'Matei', 'Tudor', 'Ștefan', 'Mihai', 'Radu', 'Vlad', 'Rareș',
];

export const WEEKDAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri'] as const;

const noun = (one: string, many: string, g: Noun['g'], emoji = ''): Noun => ({ one, many, g, emoji });
const N = {
  ...NOUNS,
  creion: noun('creion', 'creioane', 'n'),
  pagina: noun('pagină', 'pagini', 'f'),
  timbru: noun('timbru', 'timbre', 'n'),
  abtibild: noun('abțibild', 'abțibilduri', 'n'),
  nasture: noun('nasture', 'nasturi', 'm'),
  bila: noun('bilă', 'bile', 'f'),
  scoica: noun('scoică', 'scoici', 'f'),
  biscuit: noun('biscuit', 'biscuiți', 'm'),
  cutie: noun('cutie', 'cutii', 'f'),
  floare: noun('floare', 'flori', 'f'),
  vaza: noun('vază', 'vaze', 'f'),
  scaun: noun('scaun', 'scaune', 'n'),
  rand: noun('rând', 'rânduri', 'n'),
  cireasa: noun('cireașă', 'cireșe', 'f'),
  prieten: noun('prieten', 'prieteni', 'm'),
  punga: noun('pungă', 'pungi', 'f'),
  piesa: noun('piesă', 'piese', 'f'),
};

/** „5 baloane”, „1 balon”, „20 de baloane”. */
const c = (n: number, x: Noun) => countOf(n, x.one, x.many);

export type NameKind = 'add' | 'sub' | 'more' | 'less' | 'mul' | 'div';

interface Template {
  kind: NameKind;
  /** Needs a second child. */
  two: boolean;
  nouns: Noun[];
  /** The largest first number that makes sense (no 90 balloons in a hand). */
  max: number;
  /** A and B the names; a, b the numbers; x the noun. */
  text: (A: string, B: string, a: number, b: number, x: Noun) => string;
}

const toys = [N.balon, N.creion, N.timbru, N.abtibild, N.bila, N.nasture];
const food = [N.mar, N.para, N.bomboana, N.biscuit, N.cireasa, N.capsuna];
const found = [N.castana, N.scoica, N.frunza];

const TEMPLATES: Template[] = [
  // adding
  { kind: 'add', two: true, nouns: toys, max: 100, text: (A, B, a, b, x) => `${A} are ${c(a, x)}. ${B} îi mai dă ${c(b, x)}. ${cate(x)} ${x.many} are acum ${A}?` },
  { kind: 'add', two: false, nouns: [...toys, ...food], max: 100, text: (A, _B, a, b, x) => `${A} are ${c(a, x)}. Mai primește ${c(b, x)} de la bunici. ${cate(x)} ${x.many} are acum ${A}?` },
  { kind: 'add', two: true, nouns: [...toys, ...found], max: 100, text: (A, B, a, b, x) => `${A} are ${c(a, x)}, iar ${B} are ${c(b, x)}. ${cate(x)} ${x.many} au împreună?` },
  { kind: 'add', two: false, nouns: [N.pagina], max: 100, text: (A, _B, a, b, x) => `${A} a citit ${c(a, x)} dimineața și ${c(b, x)} seara. ${cate(x)} ${x.many} a citit ${A} în total?` },
  { kind: 'add', two: true, nouns: found, max: 100, text: (A, B, a, b, x) => `${A} a adunat ${c(a, x)}. ${B} a mai adunat ${c(b, x)}. ${cate(x)} ${x.many} au adunat împreună?` },
  { kind: 'add', two: false, nouns: [N.creion, N.piesa, N.nasture], max: 100, text: (A, _B, a, b, x) => `${A} pune în cutie ${c(a, x)}. Apoi mai pune ${c(b, x)}. ${cate(x)} ${x.many} sunt acum în cutie?` },
  // taking away
  { kind: 'sub', two: false, nouns: [N.balon], max: 31, text: (A, _B, a, b, x) => `${A} are ${c(a, x)}. Se sparg ${c(b, x)}. ${cate(x)} ${x.many} mai are ${A}?` },
  { kind: 'sub', two: true, nouns: [...toys, ...food], max: 100, text: (A, B, a, b, x) => `${A} are ${c(a, x)}. ${B} primește ${c(b, x)} de la ${A}. ${cate(x)} ${x.many} mai are ${A}?` },
  { kind: 'sub', two: false, nouns: [N.pagina], max: 100, text: (A, _B, a, b, x) => `${A} are de citit ${c(a, x)}. A citit deja ${c(b, x)}. ${cate(x)} ${x.many} mai are de citit ${A}?` },
  { kind: 'sub', two: false, nouns: food, max: 100, text: (A, _B, a, b, x) => `${A} are ${c(a, x)}. Dă colegilor ${c(b, x)}. ${cate(x)} ${x.many} mai are ${A}?` },
  // „cu … mai mult / mai puțin” (from clasa I)
  { kind: 'more', two: true, nouns: [...toys, ...found], max: 100, text: (A, B, a, b, x) => `${A} are ${c(a, x)}. ${B} are cu ${c(b, x)} ${maiMulte(x, true)}. ${cate(x)} ${x.many} are ${B}?` },
  { kind: 'less', two: true, nouns: [...toys, ...found], max: 100, text: (A, B, a, b, x) => `${A} are ${c(a, x)}. ${B} are cu ${c(b, x)} ${maiMulte(x, false)}. ${cate(x)} ${x.many} are ${B}?` },
  { kind: 'more', two: false, nouns: [N.pagina], max: 100, text: (A, _B, a, b, x) => `${A} a citit ieri ${c(a, x)}, iar azi cu ${c(b, x)} ${maiMulte(x, true)}. ${cate(x)} ${x.many} a citit ${A} azi?` },
  { kind: 'less', two: false, nouns: [N.pagina], max: 100, text: (A, _B, a, b, x) => `${A} a citit ieri ${c(a, x)}, iar azi cu ${c(b, x)} ${maiMulte(x, false)}. ${cate(x)} ${x.many} a citit ${A} azi?` },
  // equal groups and equal sharing (clasa a II-a): a the groups, b in each
  { kind: 'mul', two: false, nouns: [N.creion], max: 10, text: (A, _B, a, b, x) => `${A} are ${c(a, N.cutie)}. În fiecare cutie sunt ${c(b, x)}. ${cate(x)} ${x.many} are ${A} în total?` },
  { kind: 'mul', two: false, nouns: [N.floare], max: 10, text: (A, _B, a, b, x) => `${A} pune flori în ${c(a, N.vaza)}, câte ${c(b, x)} în fiecare vază. ${cate(x)} ${x.many} a pus ${A}?` },
  { kind: 'mul', two: true, nouns: [N.nasture, N.biscuit, N.bomboana], max: 10, text: (A, B, a, b, x) => `${A} și ${B} umplu ${c(a, N.punga)} cu câte ${c(b, x)}. ${cate(x)} ${x.many} au pus în pungi?` },
  // a the total, b the parts
  { kind: 'div', two: false, nouns: [N.bomboana, N.biscuit, N.cireasa], max: 100, text: (A, _B, a, b, x) => `${A} are ${c(a, x)} și le împarte în mod egal la ${c(b, N.prieten)}. ${cate(x)} ${x.many} primește fiecare prieten?` },
  { kind: 'div', two: false, nouns: [N.scaun], max: 100, text: (A, _B, a, b, x) => `${A} așază ${c(a, x)} în rânduri de câte ${b}. Câte rânduri face ${A}?` },
];

/** For the tests: every template, so each reads well with every noun. */
export const NAME_TEMPLATES = TEMPLATES;

interface NameSpec {
  range: number;
  kinds: NameKind[];
}

/** The problems of a page, by set: four in clasa pregătitoare, five from clasa I (one a day for „Săptămâna lui…”). */
export const NAME_SPECS: NameSpec[] = [
  { range: 10, kinds: ['add', 'sub', 'add', 'sub'] },
  { range: 20, kinds: ['add', 'sub', 'add', 'more', 'less'] },
  { range: 100, kinds: ['add', 'sub', 'sub', 'more', 'less'] },
  { range: 100, kinds: ['add', 'sub', 'mul', 'div', 'mul'] },
];

export interface NameProblem {
  kind: NameKind;
  text: string;
  /** The names in it, in order. */
  names: string[];
  a: number;
  b: number;
  result: number;
  /** „5 − 2 = 3 (3 baloane)” for the answers page. */
  answer: string;
}

const int = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/** a and b for one problem: every number ≥ 2, every result 1…range. */
function numbersFor(kind: NameKind, range: number, level: MoreLevel, max: number, rand: () => number): { a: number; b: number; result: number } {
  const top = Math.min(range, max);
  const small = level === 'CP';
  switch (kind) {
    case 'add': {
      // CP: adding 2–5 (CP 5.2: „…cu 1-5 unități”)
      const b = small ? int(rand, 2, 5) : int(rand, 2, Math.max(2, Math.floor(top / 2)));
      const a = int(rand, 2, top - b);
      return { a, b, result: a + b };
    }
    case 'sub': {
      const b = small ? int(rand, 2, 5) : int(rand, 2, Math.max(2, Math.floor(top / 2)));
      const a = int(rand, b + 1, top);
      return { a, b, result: a - b };
    }
    case 'more': {
      const b = int(rand, 2, range >= 100 ? 30 : 6);
      const a = int(rand, 2, top - b);
      return { a, b, result: a + b };
    }
    case 'less': {
      const b = int(rand, 2, range >= 100 ? 30 : 6);
      const a = int(rand, b + 1, top);
      return { a, b, result: a - b };
    }
    case 'mul': {
      const a = int(rand, 2, Math.min(max, 6));
      const b = int(rand, 2, 10);
      return { a, b, result: a * b };
    }
    case 'div': {
      const b = int(rand, 2, 6);
      const result = int(rand, 2, Math.min(10, Math.floor(top / b)));
      return { a: b * result, b, result };
    }
  }
}

const SIGN: Record<NameKind, string> = { add: '+', more: '+', sub: '−', less: '−', mul: '·', div: ':' };

/** The noun the answer counts: rows for the chairs, the noun of the problem for the rest. */
const answerNoun = (t: Template, x: Noun) => (t.kind === 'div' && x === N.scaun ? N.rand : x);

/** The names a sheet uses: the teacher's, else the usual ones. */
export function namesFor(typed: readonly string[] | undefined): string[] {
  return typed && typed.length ? [...typed] : [...DEFAULT_NAMES];
}

/**
 * The problems of a set. `heroes` (Săptămâna lui…): the one or two children of every problem; without them,
 * the children of each problem are drawn from `names`, a different first child each time while there are names.
 */
export function nameProblems(n: number, names: readonly string[], heroes: readonly string[] | null, variant = currentVariant()): NameProblem[] {
  const spec = NAME_SPECS[n - 1];
  const level = (MORE_LEVELS.kids[n - 1] ?? 'I') as MoreLevel;
  const rand = rng(seedOf(vkey(`${heroes ? 'kidw' : 'kids'}:${n}`, variant)));
  const order = shuffle(names, rand);
  const usedTemplates = new Set<Template>();
  const usedNouns = new Set<Noun>();
  // „Săptămâna lui…”: a problem for every school day
  const kinds: NameKind[] = heroes && spec.kinds.length < WEEKDAYS.length ? [...spec.kinds, 'add'] : spec.kinds;
  return kinds.map((kind, i) => {
    // the children of this problem
    let A: string, B: string | null;
    if (heroes) {
      A = heroes[0];
      B = heroes[1] ?? null;
      // with two children, they take turns being first
      if (B && i % 2 === 1) [A, B] = [B, A];
    } else {
      A = order[i % order.length];
      B = order.length > 1 ? order[(i + 1 + Math.floor(rand() * (order.length - 1))) % order.length] : null;
    }
    const fits = TEMPLATES.filter((t) => t.kind === kind && (!t.two || !!B));
    const fresh = fits.filter((t) => !usedTemplates.has(t));
    const pool = fresh.length ? fresh : fits;
    const t = pool[Math.floor(rand() * pool.length)];
    usedTemplates.add(t);
    const nouns = t.nouns.filter((x) => !usedNouns.has(x));
    const x = (nouns.length ? nouns : t.nouns)[Math.floor(rand() * (nouns.length ? nouns : t.nouns).length)];
    usedNouns.add(x);
    const { a, b, result } = numbersFor(kind, spec.range, level, t.max, rand);
    const second = B ?? A;
    const text = t.text(A, second, a, b, x);
    const sign = SIGN[kind];
    return { kind, text, names: t.two ? [A, second] : [A], a, b, result, answer: `${a} ${sign} ${b} = ${result} (${c(result, answerNoun(t, x))})` };
  });
}

/** The one or two children of „Săptămâna lui…”: the first two names typed, else one usual name drawn by the variant. */
export function weekHeroes(typed: readonly string[] | undefined, variant = currentVariant()): string[] {
  if (typed && typed.length) return typed.slice(0, 2);
  const rand = rng(seedOf(vkey('kidw:hero', variant)));
  return [DEFAULT_NAMES[Math.floor(rand() * DEFAULT_NAMES.length)]];
}

/** „O săptămână cu Tudor”, „O săptămână cu Tudor și Ana” (no genitive: no need to know who is a girl). */
export function weekTitle(heroes: readonly string[]): string {
  return `O săptămână cu ${heroes.join(' și ')}`;
}
