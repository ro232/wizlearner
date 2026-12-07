/**
 * Word work of „Citire și scriere” (see words-pages.ts): three classic exercises of clasa
 * pregătitoare, clasa I and a II-a, drawn from the app's own word lists:
 *
 * - "miss:<set>"  Completează literele care lipsesc — a picture and its word in letter boxes, one, two or
 *                 three boxes empty (or a letter group ce, ci, ge, gi, che, chi, ghe, ghi missing as one);
 * - "anag:<set>"  Ordonează literele — the letters of a pictured word shuffled, the child writes the word;
 * - "sent:<set>"  Alcătuiește propoziția — the words of a sentence shuffled, in small letters and without
 *                 the full stop: the child writes the sentence with its capital and its full stop.
 *
 * The words with a picture are the words both of the word lists of the generator
 * (curriculum/data/cuvinte.ts) and of the curated pictures of the reading sheets (reading.ts READ_PICTURES:
 * one usual name each); a few with a picture that has another usual name too are left out (✋ mână or
 * palmă, 🚢 vapor or navă, 🎩 pălărie or joben, 🍆 vânătă, 🥛 lapte or pahar), and so are the words of
 * hints/picture-words.ts (cocoș, oglindă, portocală …), as in the games. Since the letters are
 * always given — the frame of the word, or the letters to put in order — the picture only has to tell
 * which word it is.
 *
 * Clasa pregătitoare reads short words without diphthongs, hiatus or letter groups (CLR CP contents), in the
 * letter mode of the sheet; the letter groups and the diphthongs come in clasa I, the long words in clasa a II-a.
 *
 * Every draw is seeded by the item and by the variant of the sheet („Altă variantă”, variant.ts): variant 1
 * is always the same sheet, every other number another sheet of the same kind, with its own answers.
 * Checked by src/lib/__tests__/words.test.ts.
 */
import { GROUP_LISTS, LETTER_LISTS, THEME_LISTS } from '@/lib/curriculum/data/cuvinte';
import { READ_PICTURES } from './reading';
import { currentVariant, vkey } from './variant';

export { WORD_KINDS, WORD_LEVELS, isWordItem, wordParts, wordSetLevel, isFreeWordItem, type WordKind, type WordLevel } from './word-sets';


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

function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A shuffled order of 0…n−1 in which no index stays in its place (n ≥ 2). */
function derangement(n: number, rand: () => number): number[] {
  for (;;) {
    const p = shuffle(Array.from({ length: n }, (_, i) => i), rand);
    if (p.every((v, i) => v !== i)) return p;
  }
}

// ───────────────────────── the words with a picture ─────────────────────────

/** Clasa pregătitoare: one or two syllables, no diphthong, no hiatus, no letter group. */
export const CP_WORDS: readonly string[] = [
  'os', 'bec', 'cal', 'lup', 'măr', 'nor', 'pat', 'urs', 'nas', 'pom', 'ușă', 'zar',
  'casă', 'cort', 'lună', 'melc', 'tort', 'tren', 'vacă', 'brad', 'fulg', 'inel', 'pară', 'porc', 'rață', 'tobă',
  'balon', 'dinte', 'pește', 'barcă', 'capră', 'carte', 'riglă', 'fular', 'hartă', 'munte', 'robot', 'săpun',
  'tigru', 'vulpe', 'zebră', 'șarpe', 'delfin', 'frunză', 'pantof', 'tractor',
];

/** Clasa I: two to four syllables, with the letter groups and the diphthongs. */
export const I_WORDS: readonly string[] = [
  'leu', 'ceas', 'oaie', 'stea', 'zmeu', 'ceapă', 'minge', 'arici', 'avion', 'câine', 'găină', 'pâine', 'roșie', 'sanie', 'soare',
  'albină', 'cartof', 'floare', 'girafă', 'lebădă', 'morcov', 'pisică', 'ureche', 'vioară', 'ananas', 'banană', 'creion', 'iepure',
  'lămâie', 'mașină', 'mănuși', 'mătură', 'pepene', 'rochie', 'scoică', 'broască', 'chitară', 'fluture', 'lingură', 'burete', 'umbrelă',
];

/** Clasa a II-a: long words. */
export const II_WORDS: readonly string[] = [
  'autobuz', 'bufniță', 'căpșună', 'dovleac', 'elefant', 'maimuță', 'pensulă', 'rachetă', 'rinocer', 'semafor', 'telefon', 'unicorn',
  'usturoi', 'șoarece', 'crocodil', 'ghiozdan', 'veveriță', 'ciupercă', 'foarfecă', 'ochelari', 'piersică', 'struguri', 'țestoasă',
  'bicicletă', 'ciocolată', 'elicopter', 'hipopotam', 'înghețată', 'trandafir', 'trotinetă', 'castravete',
];

export const LETTER_GROUPS = ['ce', 'ci', 'ge', 'gi', 'che', 'chi', 'ghe', 'ghi'] as const;

/** The words of „grupuri de litere” (clasa I): the word and where its group starts (the group read as one sound). */
export const GROUP_WORDS: readonly (readonly [string, number])[] = [
  ['ceas', 0], ['ceapă', 0], ['rinocer', 4], ['șoarece', 5],
  ['arici', 3], ['ciupercă', 0], ['ciocolată', 0], ['bicicletă', 2],
  ['minge', 3], ['girafă', 0], ['ureche', 3], ['ochelari', 1],
  ['chitară', 0], ['rochie', 2], ['înghețată', 2], ['ghiozdan', 0],
];

/** The letter group of a word at `at` (the longest that fits: „che” before „ce”). */
export function groupAt(word: string, at: number): string | null {
  const rest = [...word].slice(at).join('');
  return [...LETTER_GROUPS].sort((a, b) => b.length - a.length).find((g) => rest.startsWith(g)) ?? null;
}

/** Every word the app knows (the lists, the pictures): no shuffled word may be one of them. */
export const KNOWN_WORDS: ReadonlySet<string> = new Set([
  ...[...LETTER_LISTS, ...GROUP_LISTS, ...THEME_LISTS].flatMap((l) => l.words),
  ...Object.keys(READ_PICTURES),
  ...CP_WORDS, ...I_WORDS, ...II_WORDS,
]);

// ───────────────────────── „Completează literele care lipsesc” ─────────────────────────

type MissMode = 'vowel' | 'any' | 'group';

interface MissSpec {
  pool: readonly string[];
  mode: MissMode;
  /** Letters missing per word (a group counts as one gap). */
  gaps: number;
  /** The words shorter than this are left out (room for the gaps apart). */
  minLength: number;
  /** The missing letters at the top of the page, to choose from (the easier sets). */
  bank: boolean;
}

export const MISS_SPECS: MissSpec[] = [
  { pool: CP_WORDS, mode: 'vowel', gaps: 1, minLength: 3, bank: true },
  { pool: CP_WORDS, mode: 'any', gaps: 1, minLength: 3, bank: true },
  { pool: I_WORDS, mode: 'any', gaps: 1, minLength: 4, bank: false },
  { pool: [...I_WORDS, ...CP_WORDS.filter((w) => [...w].length >= 6)], mode: 'any', gaps: 2, minLength: 5, bank: false },
  { pool: GROUP_WORDS.map(([w]) => w), mode: 'group', gaps: 1, minLength: 4, bank: false },
  { pool: II_WORDS, mode: 'any', gaps: 3, minLength: 7, bank: false },
];

/** Words per page. */
export const MISS_COUNT = 8;

export interface MissGap {
  /** Index of the first missing letter (in letters, not code units). */
  at: number;
  /** How many letters are missing there: 1, or 2–3 for a letter group. */
  len: number;
}

export interface MissItem {
  word: string;
  /** The gaps, left to right. */
  gaps: MissGap[];
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'ă']);

/**
 * The letters that may be left out of a word: never â or î (the rule of â inside and î at the start
 * comes later), never a final ă („lun_” could be „luna”), never a final i (often not a vowel there: „arici”).
 * For the vowel set, only the vowels a e i o u ă.
 */
export function missCandidates(word: string, mode: MissMode): number[] {
  const letters = [...word];
  const last = letters.length - 1;
  return letters.flatMap((ch, i) => {
    if (ch === 'â' || ch === 'î') return [];
    if (i === last && (ch === 'ă' || ch === 'i')) return [];
    if (mode === 'vowel' && !VOWELS.has(ch)) return [];
    return [i];
  });
}

/** `k` positions of `candidates`, no two next to each other; null when there are not enough. */
function spreadPositions(candidates: number[], k: number, rand: () => number): number[] | null {
  for (let tries = 0; tries < 60; tries++) {
    const picked: number[] = [];
    for (const c of shuffle(candidates, rand)) {
      if (picked.every((p) => Math.abs(p - c) >= 2)) picked.push(c);
      if (picked.length === k) return picked.sort((a, b) => a - b);
    }
  }
  return null;
}

/** The words of a „missing letters” set and their gaps, for the sheet's variant. */
export function missLayout(n: number, variant = currentVariant()): MissItem[] {
  const spec = MISS_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`miss:${n}`, variant)));
  const items: MissItem[] = [];
  for (const word of shuffle(spec.pool, rand)) {
    if (items.length === MISS_COUNT) break;
    if ([...word].length < spec.minLength) continue;
    if (spec.mode === 'group') {
      const at = GROUP_WORDS.find(([w]) => w === word)![1];
      items.push({ word, gaps: [{ at, len: [...groupAt(word, at)!].length }] });
      continue;
    }
    const at = spreadPositions(missCandidates(word, spec.mode), spec.gaps, rand);
    if (at) items.push({ word, gaps: at.map((a) => ({ at: a, len: 1 })) });
  }
  return items;
}

/** What goes in each gap of an item, left to right („o”, „che”). */
export function missAnswers(item: MissItem): string[] {
  const letters = [...item.word];
  return item.gaps.map((g) => letters.slice(g.at, g.at + g.len).join(''));
}

/** The word with its gaps as lines: „p_s_că”, „__itară” (for the tests and the notes). */
export function missPattern(item: MissItem): string {
  const letters = [...item.word];
  for (const g of item.gaps) for (let i = g.at; i < g.at + g.len; i++) letters[i] = '_';
  return letters.join('');
}

/** The letters of the bank of a set (the gaps of every word but the example), shuffled; empty when the set has none. */
export function missBank(n: number, variant = currentVariant()): string[] {
  if (!MISS_SPECS[n - 1].bank) return [];
  const answers = missLayout(n, variant).slice(1).flatMap(missAnswers);
  return shuffle(answers, rng(seedOf(vkey(`miss:${n}:bank`, variant))));
}

// ───────────────────────── „Ordonează literele” ─────────────────────────

interface AnagSpec {
  pool: readonly string[];
  min: number;
  max: number;
}

export const ANAG_SPECS: AnagSpec[] = [
  { pool: CP_WORDS, min: 3, max: 4 },
  { pool: [...I_WORDS, ...CP_WORDS], min: 4, max: 5 },
  { pool: I_WORDS, min: 5, max: 6 },
  { pool: [...II_WORDS, ...I_WORDS], min: 6, max: 7 },
];

/** Words per page. */
export const ANAG_COUNT = 6;

export interface AnagItem {
  word: string;
  /** The letters as printed, left to right: never the word itself, never another word the app knows. */
  letters: string[];
}

/**
 * The letters of a word in another order: not the word, not a word of the lists, and with few letters
 * left in their place (none in a word of three or four letters), so the word does not read at a glance.
 */
export function scramble(word: string, rand: () => number): string[] {
  const letters = [...word];
  const keep = Math.floor((letters.length - 1) / 3);
  const fits = (s: string[]) => {
    const text = s.join('');
    return text !== word && !KNOWN_WORDS.has(text) && s.filter((ch, i) => ch === letters[i]).length <= keep;
  };
  for (let tries = 0; tries < 400; tries++) {
    const s = shuffle(letters, rand);
    if (fits(s)) return s;
  }
  // a rotation by one is never the word (unless all letters are the same, which no word here is)
  return [...letters.slice(1), letters[0]];
}

/** The words of an „Ordonează literele” set and their shuffled letters, for the sheet's variant. */
export function anagLayout(n: number, variant = currentVariant()): AnagItem[] {
  const spec = ANAG_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`anag:${n}`, variant)));
  const fit = Array.from(new Set(spec.pool)).filter((w) => [...w].length >= spec.min && [...w].length <= spec.max);
  return shuffle(fit, rand).slice(0, ANAG_COUNT).map((word) => ({ word, letters: scramble(word, rand) }));
}

// ───────────────────────── „Alcătuiește propoziția” ─────────────────────────

/**
 * The sentences, ten per set, written for this sheet: simple sentences of the child's world, one subject
 * and one verb, no names (a capital in the middle of the cards would tell the first word), no commas, one
 * full stop. Their order of words is the usual one; where Romanian allows another order of the same words
 * („Pe flori zboară albina”), the note for the adult says it is right too.
 * Clasa pregătitoare: three words without diphthongs or letter groups; clasa I: four, then five words;
 * clasa a II-a: six words.
 */
export const SENT_SETS: readonly (readonly string[])[] = [
  // clasa pregătitoare: three words
  [
    'Mama are mere.', 'Tata repară mașina.', 'Fata udă florile.', 'Calul este maro.', 'Lupul urlă tare.',
    'Ursul mănâncă mure.', 'Bunicul sapă grădina.', 'Bunica spală vase.', 'Copacul are frunze.', 'Pisica sare sus.',
  ],
  // clasa I: four words
  [
    'Pisica bea lapte cald.', 'Câinele roade un os.', 'Bunica face o plăcintă.', 'Copiii merg la școală.', 'Albina zboară pe flori.',
    'Iarna ninge foarte mult.', 'Mama citește o poveste.', 'Peștele înoată în lac.', 'Ursul doarme în bârlog.', 'Elevul scrie cu creionul.',
  ],
  // clasa I: five words
  [
    'Veverița adună alune pentru iarnă.', 'Tata a reparat roata bicicletei.', 'Fetița are o rochie nouă.', 'Noi plantăm flori în grădină.',
    'Iepurele mănâncă un morcov portocaliu.', 'Bunicul citește ziarul în grădină.', 'Fluturele stă pe o floare.', 'Copiii se joacă în parc.',
    'Mama a gătit o supă.', 'Trenul pleacă din gară dimineața.',
  ],
  // clasa a II-a: six words
  [
    'Copiii construiesc un castel de nisip.', 'Veverița își ascunde alunele în scorbură.', 'Vântul rece scutură frunzele din copaci.',
    'Elevii udă florile din curtea școlii.', 'Bunicul și nepotul pescuiesc la lac.', 'Pisica doarme liniștită pe pervazul ferestrei.',
    'Mama a copt o prăjitură gustoasă.', 'Albinele harnice adună nectar din flori.', 'Noi mergem cu trenul la munte.',
    'Rândunelele se întorc primăvara în cuiburi.',
  ],
];

/** The number of words of the sentences of each set. */
export const SENT_WORDS = [3, 4, 5, 6];

/** Sentences per page: four when the sentences are long enough to take two writing rows each. */
export const SENT_COUNTS = [5, 5, 4, 4];

export interface SentItem {
  sentence: string;
  /** The words as printed on the cards, left to right: small letters, no full stop, never in the sentence's order. */
  cards: string[];
}

/** The words of a sentence as they go on the cards: the first in small letters, the full stop left out. */
export function sentenceWords(sentence: string): string[] {
  const words = sentence.replace(/\.$/, '').split(' ');
  return words.map((w, i) => (i === 0 ? w.toLocaleLowerCase('ro') : w));
}

/** The sentences of an „Alcătuiește propoziția” set and their cards, for the sheet's variant. */
export function sentLayout(n: number, variant = currentVariant()): SentItem[] {
  const rand = rng(seedOf(vkey(`sent:${n}`, variant)));
  return shuffle(SENT_SETS[n - 1], rand).slice(0, SENT_COUNTS[n - 1]).map((sentence) => {
    const words = sentenceWords(sentence);
    return { sentence, cards: derangement(words.length, rand).map((k) => words[k]) };
  });
}
