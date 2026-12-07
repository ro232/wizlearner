/**
 * The words of „Vocalele”, „Cu ce sunet începe?” and „Lipește silabele” (lit-pages.ts draws them): all of them the
 * curated words of „Sunete și silabe” (phonology.ts PHONO_WORDS), with their pictures and their syllables split by hand
 * after DOOM 3 and checked against the dictionaries — never split here.
 *
 * - Vowels: only words where every vowel letter is a vowel sound of its own (no two vowels side by side — no diphthong,
 *   no hiatus — and no final non-syllabic i as in „arici”), so the vowels of a word are exactly as many as its syllables
 *   and no answer is open to discussion. Clasa pregătitoare reads words without the letter groups (CLR CP contents).
 * - „Completează vocalele”: words that end in a consonant (a final vowel could be read another way: „cas_” is „casă” and
 *   „casa”), each with its picture, so the picture says which word it is.
 * - „Cu ce sunet începe?”: the words whose first letter is a letter already taught (lit-sets.ts iniTaught).
 * - „Lipește silabele”: the syllables of the words; on the cards that are joined with lines, no other card joins into a
 *   word the app knows (KNOWN_WORDS), so only one way of joining them is right.
 *
 * Every draw is seeded by the item and the variant of the sheet („Altă variantă”, variant.ts). The child says the word of
 * every picture, so a draw skips the words a child names otherwise (hints/picture-words.ts): it runs over the whole pool,
 * then drops them, and a sheet that never showed one stays as it was.
 */
import { namedAlone } from '@/lib/hints/picture-words';
import { PHONO_WORDS, type PhonoWord } from './phonology';
import { KNOWN_WORDS } from './words';
import { currentVariant, vkey } from './variant';
import { iniTaught, type IniMode, type LitLevel } from './lit-sets';

// ───────────────────────── seeded randomness (as in the other games) ─────────────────────────

function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A shuffled order of 0…n−1 in which no index stays in its place (n ≥ 2). */
function derangement(n: number, rand: () => number): number[] {
  for (let tries = 0; tries < 200; tries++) {
    const p = shuffle(Array.from({ length: n }, (_, i) => i), rand);
    if (p.every((v, i) => v !== i)) return p;
  }
  return Array.from({ length: n }, (_, i) => (i + 1) % n);
}

/** The words of a draw, in their order, without those whose picture a child names otherwise. */
const clear = (drawn: PhonoWord[]): PhonoWord[] => drawn.filter((w) => namedAlone(w.word));

/** The items in groups by a key, in the order the keys first appear. */
function groupBy<T>(xs: readonly T[], key: (x: T) => string): T[][] {
  const m = new Map<string, T[]>();
  for (const x of xs) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m.values()];
}

/** `per` words of each group, in turn: the groups mixed, never two of the same kind side by side if it can be helped. */
function roundRobin<T>(groups: T[][], rand: () => number): T[] {
  const lists = shuffle(groups.filter((g) => g.length), rand).map((g) => shuffle(g, rand));
  const out: T[] = [];
  for (let i = 0; lists.some((l) => l[i]); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

// ───────────────────────── the words ─────────────────────────

export const VOWELS = ['a', 'ă', 'â', 'e', 'i', 'î', 'o', 'u'] as const;
const VOWEL_SET = new Set<string>(VOWELS);

export const isVowel = (ch: string): boolean => VOWEL_SET.has(ch.toLocaleLowerCase('ro'));

/** Diphthongs, hiatus and the letter groups that clasa pregătitoare does not read yet (as in words.test.ts). */
const NOT_CP = /(ea|ia|ie|io|iu|oa|ua|uă|ai|ei|oi|ui|au|eu|ou|âi|ii|ce|ci|ge|gi|ch|gh)/;
/** The letter groups of clasa I. */
const GROUP = /(ce|ci|ge|gi|che|chi|ghe|ghi)/;

/** Every vowel letter is a vowel sound of its own: no two vowels side by side, no final non-syllabic i after a consonant. */
export function oneVowelPerSound(word: string): boolean {
  const l = [...word];
  for (let i = 1; i < l.length; i++) if (isVowel(l[i]) && isVowel(l[i - 1])) return false;
  return !(l.length > 1 && l[l.length - 1] === 'i' && !isVowel(l[l.length - 2]));
}

/** The vowels of a word, left to right, as letters. */
export const vowelsOf = (word: string): string[] => [...word].filter(isVowel);

/** The words of the vowel sheets (one vowel letter per vowel sound). */
export const VOWEL_WORDS: PhonoWord[] = PHONO_WORDS.filter((w) => oneVowelPerSound(w.word));
const cpWord = (w: PhonoWord) => !NOT_CP.test(w.word);
const syl = (...n: number[]) => (w: PhonoWord) => n.includes(w.syllables.length);
const endsInConsonant = (w: PhonoWord) => !isVowel([...w.word].pop()!);
const hasÂÎ = (w: PhonoWord) => /[âî]/.test(w.word);

/** Two pools of a set: the words of the page, and those of them that must be on it (at least `least`). */
interface Pool {
  words: PhonoWord[];
  /** At least `least` of the page's words come from these (the letter groups, â and î). */
  must?: { words: PhonoWord[]; least: number };
}

/** „Încercuiește vocalele”: two syllables, then three (CP), the letter groups (I), long words with â and î (II). */
export const VOWC_POOLS: Pool[] = [
  { words: VOWEL_WORDS.filter((w) => cpWord(w) && syl(2)(w)) },
  { words: VOWEL_WORDS.filter((w) => cpWord(w) && syl(3)(w)) },
  { words: VOWEL_WORDS.filter(syl(2, 3)), must: { words: VOWEL_WORDS.filter((w) => syl(2, 3)(w) && GROUP.test(w.word)), least: 3 } },
  { words: VOWEL_WORDS.filter(syl(3, 4)), must: { words: VOWEL_WORDS.filter((w) => hasÂÎ(w) && syl(2, 3, 4)(w)), least: 2 } },
];
export const VOWC_COUNT = 8;

/** „Completează vocalele”: words that end in a consonant — one or two syllables (CP), two, three (I), three or four (II). */
export const VOWM_POOLS: Pool[] = [
  { words: VOWEL_WORDS.filter((w) => cpWord(w) && syl(1, 2)(w) && endsInConsonant(w)) },
  { words: VOWEL_WORDS.filter((w) => syl(2)(w) && endsInConsonant(w)) },
  { words: VOWEL_WORDS.filter((w) => syl(3)(w) && endsInConsonant(w)) },
  { words: VOWEL_WORDS.filter((w) => syl(3, 4)(w) && endsInConsonant(w)) },
];
export const VOWM_COUNT = 8;

/** „Numără vocalele”: one to three syllables (CP), two to four (I), three and four with â and î (II). */
export const VOWN_POOLS: Pool[] = [
  { words: VOWEL_WORDS.filter((w) => cpWord(w) && syl(1, 2, 3)(w)) },
  { words: VOWEL_WORDS.filter(syl(2, 3, 4)) },
  { words: VOWEL_WORDS.filter(syl(3, 4)), must: { words: VOWEL_WORDS.filter((w) => hasÂÎ(w) && syl(2, 3, 4)(w)), least: 2 } },
];
export const VOWN_COUNT = 8;

/** `count` words of a pool for the variant: the ones that must be there first, then the others, in a mixed order. */
function drawPool(pool: Pool, count: number, seed: string, variant: number, spreadBySyllables = false): PhonoWord[] {
  const rand = rng(seedOf(vkey(seed, variant)));
  const must = pool.must ? clear(shuffle(pool.must.words, rand)).slice(0, pool.must.least) : [];
  const rest = pool.words.filter((w) => !must.includes(w));
  // the counting sheet mixes the lengths (not eight words of two syllables)
  const ordered = clear(spreadBySyllables ? roundRobin(groupBy(rest, (w) => String(w.syllables.length)), rand) : shuffle(rest, rand));
  return shuffle([...must, ...ordered.slice(0, count - must.length)], rand);
}

export const vowcWords = (n: number, variant = currentVariant()) => drawPool(VOWC_POOLS[n - 1], VOWC_COUNT, `vowc:${n}`, variant);
export const vowmWords = (n: number, variant = currentVariant()) => drawPool(VOWM_POOLS[n - 1], VOWM_COUNT, `vowm:${n}`, variant);
export const vownWords = (n: number, variant = currentVariant()) => drawPool(VOWN_POOLS[n - 1], VOWN_COUNT, `vown:${n}`, variant, true);

// ───────────────────────── „Sortează” ─────────────────────────

/** The consonants of the alphabet (without the letters of other languages: K Q W X Y). */
export const CONSONANTS = ['b', 'c', 'd', 'f', 'g', 'h', 'j', 'l', 'm', 'n', 'p', 'r', 's', 'ș', 't', 'ț', 'v', 'z'] as const;

export interface SortSet {
  /** Letters (CP, I) or words (II), in the order printed. */
  things: string[];
  /** What the boxes sort by: the letter itself, the first or the last letter of the word. */
  by: 'letter' | 'first' | 'last';
  /** For the words: their pictures (emoji), in the same order. */
  pictures?: string[];
}

/** The letters or words of a sorting set: five or six vowels among the letters; four words that start (end) with a vowel, four with a consonant. */
export function sortSet(n: number, variant = currentVariant()): SortSet {
  const rand = rng(seedOf(vkey(`vows:${n}`, variant)));
  if (n <= 2) {
    const [v, c] = n === 1 ? [5, 7] : [6, 8];
    return { things: shuffle([...shuffle(VOWELS, rand).slice(0, v), ...shuffle(CONSONANTS, rand).slice(0, c)], rand), by: 'letter' };
  }
  const by = n === 3 ? 'first' : 'last';
  const at = (w: PhonoWord) => (by === 'first' ? [...w.word][0] : [...w.word].pop()!);
  const pool = VOWEL_WORDS.filter(syl(2, 3));
  const yes = clear(shuffle(pool.filter((w) => isVowel(at(w))), rand)).slice(0, 4);
  const no = clear(shuffle(pool.filter((w) => !isVowel(at(w))), rand)).slice(0, 4);
  const words = shuffle([...yes, ...no], rand);
  return { things: words.map((w) => w.word), by, pictures: words.map((w) => w.picture) };
}

/** The letter a sorting set looks at in a thing (the letter itself, the first or the last letter of the word). */
export function sortKey(s: SortSet, thing: string): string {
  return s.by === 'letter' ? thing : s.by === 'first' ? [...thing][0] : [...thing].pop()!;
}

// ───────────────────────── „Cu ce sunet începe?” ─────────────────────────

/** Never offered as a wrong choice: Ă and Â start almost no word; K Q W X Y are letters of other languages. */
const NOT_A_CHOICE = new Set(['Ă', 'Â', 'K', 'Q', 'W', 'X', 'Y']);
export const INI_COUNT = 8;

export interface IniCard {
  word: PhonoWord;
  /** Three capitals, left to right, one of them the first letter (mode c); empty in mode w. */
  choices: string[];
}

/** The pictured words whose first letter is taught at a stage. */
export function iniPool(mode: IniMode, stage: string): PhonoWord[] {
  const taught = new Set(iniTaught(mode, stage));
  return PHONO_WORDS.filter((w) => taught.has(w.initial));
}

/** The eight cards of a page: the first letters mixed, each with two other letters already taught (mode c). */
export function iniCards(mode: IniMode, stage: string, variant = currentVariant()): IniCard[] {
  const rand = rng(seedOf(vkey(`ini:${mode}:${stage}`, variant)));
  const taught = iniTaught(mode, stage).filter((l) => !NOT_A_CHOICE.has(l));
  const pool = iniPool(mode, stage);
  const words = clear(roundRobin(groupBy(pool, (w) => w.initial), rand)).slice(0, INI_COUNT);
  return shuffle(words, rand).map((word) => ({
    word,
    choices: mode === 'c' ? shuffle([word.initial, ...shuffle(taught.filter((l) => l !== word.initial), rand).slice(0, 2)], rand) : [],
  }));
}

// ───────────────────────── „Lipește silabele” ─────────────────────────

/** Every word the app knows, with the pictured ones: no other way of joining the cards may give one of them. */
const KNOWN = new Set([...KNOWN_WORDS, ...PHONO_WORDS.map((w) => w.word)]);

/** ca + să: pairs (CP), triples (CP, words of three syllables), triples with the letter groups, four syllables (I). */
export const JOIN_POOLS: PhonoWord[][] = [
  PHONO_WORDS.filter((w) => cpWord(w) && syl(2)(w)),
  PHONO_WORDS.filter((w) => cpWord(w) && syl(3)(w)),
  PHONO_WORDS.filter(syl(3)),
  PHONO_WORDS.filter(syl(4)),
];
export const JOIN_COUNT = 8;

export function joinWords(n: number, variant = currentVariant()): PhonoWord[] {
  return clear(shuffle(JOIN_POOLS[n - 1], rng(seedOf(vkey(`sjoin:${n}`, variant))))).slice(0, JOIN_COUNT);
}

interface MatchSpec {
  pool: PhonoWord[];
  /** How the syllables go on the cards: one column per syllable, or the first two and the last two (halves). */
  split: 'each' | 'halves';
  count: number;
}

/** Cards in columns: two syllables (CP), three (CP; I with the letter groups), four syllables in two halves (I). */
export const MATCH_SPECS: MatchSpec[] = [
  { pool: PHONO_WORDS.filter((w) => cpWord(w) && syl(2)(w)), split: 'each', count: 6 },
  { pool: PHONO_WORDS.filter((w) => cpWord(w) && syl(3)(w)), split: 'each', count: 5 },
  { pool: PHONO_WORDS.filter(syl(3)), split: 'each', count: 5 },
  { pool: PHONO_WORDS.filter(syl(4)), split: 'halves', count: 6 },
];

export interface MatchLayout {
  /** The words, in the order of their first card (top to bottom). */
  words: PhonoWord[];
  /** The cards of each column, top to bottom. */
  columns: string[][];
  /** For each word, the row of its card in each column. */
  rows: number[][];
}

/** The cards of a word, one per column. */
export function matchCards(w: PhonoWord, split: MatchSpec['split']): string[] {
  return split === 'halves' ? [w.syllables.slice(0, 2).join(''), w.syllables.slice(2).join('')] : w.syllables;
}

/** Whether a layout has only one right way of joining: every column without repeats, no other path a known word. */
function onlyOneWay(columns: string[][], rows: number[][]): boolean {
  if (columns.some((c) => new Set(c).size !== c.length)) return false;
  const right = new Set(rows.map((r) => r.join(',')));
  const paths = (k: number): number[][] => (k === columns.length ? [[]] : columns[k].flatMap((_, i) => paths(k + 1).map((p) => [i, ...p])));
  return paths(0).every((p) => right.has(p.join(',')) || !KNOWN.has(p.map((i, k) => columns[k][i]).join('')));
}

/** The cards of a set for the variant: the first column in the order of the words, the others shuffled, none in line. */
export function matchLayout(n: number, variant = currentVariant()): MatchLayout {
  const spec = MATCH_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`smatch:${n}`, variant)));
  for (let tries = 0; ; tries++) {
    const words = clear(shuffle(spec.pool, rand)).slice(0, spec.count);
    const cards = words.map((w) => matchCards(w, spec.split));
    const cols = cards[0].length;
    // column k: the cards in a shuffled order where no card is on the row of the word's first card
    const orders = Array.from({ length: cols }, (_, k) => (k === 0 ? words.map((_, i) => i) : derangement(words.length, rand)));
    const columns = orders.map((order, k) => order.map((wi) => cards[wi][k]));
    const rows = words.map((_, wi) => orders.map((order) => order.indexOf(wi)));
    if (onlyOneWay(columns, rows) || tries > 300) return { words, columns, rows };
  }
}

/** The level of a set's words in the CLR programme: CP reads without the letter groups (used by the tests). */
export const levelOfPool = (words: PhonoWord[]): LitLevel => (words.every(cpWord) ? 'CP' : 'I');
