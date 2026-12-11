/**
 * „Citire și scriere”, „Altă variantă” (variant.ts): the content of every reading set for a variant of the sheet.
 * The first variant is the set as written in reading.ts, so old links, saved sheets and presets print as before; every
 * other variant is drawn, seeded by the item and the variant, from the pools of the set's class:
 *
 * - the words with pictures (match, gap, the words to copy in clasa pregătitoare): the words of every set of the class
 *   of that kind (and, for match and copy, the pictured words of the other kinds of the same class), each with its one
 *   picture, never two words whose pictures could be taken one for the other (CLASH: „pom” and „brad”);
 * - the phrases to draw: each phrase of the set gives way to one of the same length (two words, three, four or more);
 * - the sentences to complete and to put in order: those of every set of the class and those of reading-more.ts;
 * - the sentences to copy (clasa I, a II-a) and the texts with questions: a whole other set or text, first the ones
 *   written for the variants (reading-more.ts), then the other sets of the class, so variants 1–10 are ten different ones.
 *
 * A draw keeps the rules of its kind (reading.ts): the class's words, one right answer, the pictures told apart.
 */

import { namedAlone, shownWithWord } from '@/lib/hints/picture-words';
import { currentVariant, vkey, VARIANT_DEFAULT } from './variant';
import {
  COPY_SETS, DRAW_SETS, FILL_SETS, GAP_SETS, MATCH_SETS, ORDER_SETS, READING_LEVELS, READ_PICTURES, TEXT_SETS,
  type FillSentence, type GapWord, type ReadKind, type ReadLevel, type ReadingText,
} from './reading';
import { MORE_COPY, MORE_DRAW, MORE_FILL, MORE_ORDER, MORE_TEXTS } from './reading-more';
import { currentTaught, taughtKey, taughtOk } from './taught';
import { READ_SENTENCES } from './cls1b-words';

/**
 * „Doar literele învățate” (taught.ts), for the sets of clasa I: with the setting on, every variant (the first too) is
 * drawn from the pools of the class, keeping only what is made of the letters taught (the word, the letters or words to
 * choose from, the whole sentence); a sheet may then have fewer items than usual. Off, nothing changes.
 */
const taughtOn = (level: ReadLevel) => level === 'I' && !!currentTaught();
const taughtRand = (item: string, v: number) => rng(seedOf(vkey(`${item}:taught${taughtKey()}`, v)));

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

const randOf = (item: string, v: number, part = '') => rng(seedOf(vkey(`${item}:pool${part}`, v)));

/** The sets of a kind written for a class, in their order. */
const setsOf = <T>(kind: ReadKind, sets: T[], level: ReadLevel): T[] => sets.filter((_, i) => READING_LEVELS[kind][i] === level);

/** The items without repeats (the first of each key kept). */
function unique<T>(xs: T[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  return xs.filter((x) => !seen.has(key(x)) && !!seen.add(key(x)));
}

// ───────────────────────── the pictures ─────────────────────────

/**
 * Words whose pictures are never on the same task: one could be taken for the other (🌳 and 🎄 are both „pom”, 🦈 is a
 * „pește” too, 🧅 and 🧄 look alike), or a child names one by the other (🧸 „urs”, 🏰 „casă”).
 */
export const CLASH: string[][] = [
  ['pom', 'brad'],
  ['floare', 'trandafir'],
  ['lup', 'câine', 'vulpe'],
  ['pisică', 'tigru', 'leu', 'leopard'],
  ['măr', 'roșie'],
  ['barcă', 'vapor'],
  ['pește', 'rechin', 'delfin', 'balenă'],
  ['rață', 'lebădă', 'găină'],
  ['mașină', 'ambulanță', 'autobuz'],
  ['urs', 'ursuleț'],
  ['casă', 'castel'],
  ['ceapă', 'usturoi'],
  ['capră', 'oaie'],
  ['cal', 'zebră'],
  ['chitară', 'vioară'],
  ['hipopotam', 'rinocer', 'elefant'],
  ['crocodil', 'dinozaur'],
  ['cort', 'munte'],
  ['scoică', 'melc'],
  ['coș', 'găleată'],
  ['lupă', 'ochelari'],
];

const CLASH_OF = new Map<string, number>();
CLASH.forEach((g, i) => g.forEach((w) => CLASH_OF.set(w, i)));

/** Whether two words may be pictured on the same task. */
export const apart = (a: string, b: string): boolean => a !== b && READ_PICTURES[a] !== READ_PICTURES[b] && (CLASH_OF.get(a) === undefined || CLASH_OF.get(a) !== CLASH_OF.get(b));

/** The first `count` of `xs` (already shuffled) whose words differ and whose pictures are told apart. */
function pickApart<T>(xs: T[], count: number, word: (x: T) => string): T[] {
  const out: T[] = [];
  for (const x of xs) {
    if (out.length === count) break;
    if (out.every((y) => apart(word(x), word(y)))) out.push(x);
  }
  return out;
}

// ───────────────────────── the pools ─────────────────────────

const flatWords = (kind: ReadKind, sets: string[][], level: ReadLevel) => setsOf(kind, sets, level).flat();
const gapWords = (level: ReadLevel) => setsOf('gap', GAP_SETS, level).flat().map((g) => g.word);
const copyWords = (level: ReadLevel) => (level === 'CP' ? flatWords('copy', COPY_SETS, level) : []);

/** „Unește cuvântul cu imaginea”: the pictured words of the class that a child names from the picture alone. */
export const MATCH_POOL: Record<'CP' | 'I', string[]> = {
  CP: unique([...flatWords('match', MATCH_SETS, 'CP'), ...gapWords('CP'), ...copyWords('CP')], (w) => w).filter(namedAlone),
  // clasa I: two or three syllables (the long words of the gap sets of clasa I stay there)
  I: unique([...flatWords('match', MATCH_SETS, 'I'), ...gapWords('I').filter((w) => !['caracatiță', 'țestoasă'].includes(w))], (w) => w).filter(namedAlone),
};

/** „Ce literă lipsește?”: every word of the sets of the class, with its gap and its letters (a word may come twice, with two gaps). */
export const GAP_POOL: Record<ReadLevel, GapWord[]> = {
  CP: setsOf('gap', GAP_SETS, 'CP').flat(),
  I: setsOf('gap', GAP_SETS, 'I').flat(),
  II: setsOf('gap', GAP_SETS, 'II').flat(),
};

/** „Citește și desenează”: the phrases of the sets of the class and the new ones. */
export const DRAW_POOL: Record<'CP' | 'I', string[]> = {
  CP: unique([...flatWords('draw', DRAW_SETS, 'CP'), ...MORE_DRAW.CP], (p) => p),
  I: unique([...flatWords('draw', DRAW_SETS, 'I'), ...MORE_DRAW.I], (p) => p),
};

/** „Completează propoziția”. */
export const FILL_POOL: Record<'I' | 'II', FillSentence[]> = {
  I: [...setsOf('fill', FILL_SETS, 'I').flat(), ...MORE_FILL.I],
  II: [...setsOf('fill', FILL_SETS, 'II').flat(), ...MORE_FILL.II],
};

/** „Ordonează cuvintele”. */
export const ORDER_POOL: Record<'I' | 'II', string[]> = {
  I: [...flatWords('order', ORDER_SETS, 'I'), ...MORE_ORDER.I],
  II: [...flatWords('order', ORDER_SETS, 'II'), ...MORE_ORDER.II],
};

/** „Copiază” in clasa pregătitoare: the words of the class with a picture that shows them (the word is printed next to it). */
export const COPY_WORD_POOL: string[] = unique([...flatWords('copy', COPY_SETS, 'CP'), ...flatWords('match', MATCH_SETS, 'CP'), ...gapWords('CP')], (w) => w).filter(shownWithWord);

/** The draw sizes the pages are laid out for. */
const MATCH_COUNT = 6;
const GAP_COUNT = 8;
const FILL_COUNT = 6;
const ORDER_COUNT = 5;
const COPY_WORD_COUNT = 6;

const first = (v: number) => v === VARIANT_DEFAULT;

// ───────────────────────── the draws ─────────────────────────

/** The six words of „Unește cuvântul cu imaginea” (in the order of the set; the page shuffles them). */
export function matchWords(n: number, v = currentVariant()): string[] {
  const level = READING_LEVELS.match[n - 1] as 'CP' | 'I';
  if (taughtOn(level)) return pickApart(shuffle(MATCH_POOL.I.filter(taughtOk), taughtRand(`read:match:${n}`, v)), MATCH_COUNT, (w) => w);
  if (first(v)) return MATCH_SETS[n - 1];
  return pickApart(shuffle(MATCH_POOL[level], randOf(`read:match:${n}`, v)), MATCH_COUNT, (w) => w);
}

/** The eight words of „Ce literă lipsește?”, each with its gap. */
export function gapWordsOf(n: number, v = currentVariant()): GapWord[] {
  const level = READING_LEVELS.gap[n - 1];
  if (taughtOn(level)) return pickApart(shuffle(GAP_POOL.I.filter((g) => taughtOk(g.word) && taughtOk(g.others.join(''))), taughtRand(`read:gap:${n}`, v)), GAP_COUNT, (g) => g.word);
  if (first(v)) return GAP_SETS[n - 1];
  return pickApart(shuffle(GAP_POOL[level], randOf(`read:gap:${n}`, v)), GAP_COUNT, (g) => g.word);
}

/** How long a phrase to draw is: two words, three, four or more. */
const drawLength = (p: string) => Math.min(4, p.split(' ').length);

/** The six phrases of „Citește și desenează”: in place of each phrase of the set, one as long. */
export function drawPhrases(n: number, v = currentVariant()): string[] {
  const base = DRAW_SETS[n - 1];
  if (first(v)) return base;
  const level = READING_LEVELS.draw[n - 1] as 'CP' | 'I';
  const pool = shuffle(DRAW_POOL[level], randOf(`read:draw:${n}`, v));
  const out: string[] = [];
  for (const p of base) {
    const next = pool.find((q) => !out.includes(q) && drawLength(q) === drawLength(p)) ?? pool.find((q) => !out.includes(q))!;
    out.push(next);
  }
  return out;
}

/** The six sentences of „Completează propoziția”: never twice the same word to write. */
export function fillSentences(n: number, v = currentVariant()): FillSentence[] {
  const level = READING_LEVELS.fill[n - 1] as 'I' | 'II';
  if (taughtOn(level)) return unique(shuffle(FILL_POOL.I.filter((f) => taughtOk(f.text.replace(/_+/g, ' ')) && taughtOk(`${f.answer} ${f.others.join(' ')}`)), taughtRand(`read:fill:${n}`, v)), (f) => f.answer).slice(0, FILL_COUNT);
  if (first(v)) return FILL_SETS[n - 1];
  return unique(shuffle(FILL_POOL[level], randOf(`read:fill:${n}`, v)), (f) => f.answer).slice(0, FILL_COUNT);
}

/** The five sentences of „Ordonează cuvintele”. */
export function orderSentences(n: number, v = currentVariant()): string[] {
  const level = READING_LEVELS.order[n - 1] as 'I' | 'II';
  if (taughtOn(level)) return shuffle(ORDER_POOL.I.filter(taughtOk), taughtRand(`read:order:${n}`, v)).slice(0, ORDER_COUNT);
  if (first(v)) return ORDER_SETS[n - 1];
  return shuffle(ORDER_POOL[level], randOf(`read:order:${n}`, v)).slice(0, ORDER_COUNT);
}

/**
 * A whole set or text for the variant: the variants 2, 3, … take in turn the new ones (in an order of their own for each
 * set), then the other sets of the class; after the last, they start again.
 */
function whole<T>(item: string, base: T, fresh: T[], others: T[], v: number): T {
  if (first(v)) return base;
  const rand = rng(seedOf(`${item}:whole`));
  const order = [...shuffle(fresh, rand), ...shuffle(others.filter((x) => x !== base), rand)];
  return order[(v - 2) % order.length];
}

/** „Copiază”: six words with their pictures (clasa pregătitoare), or the sentences of a set (clasa I, a II-a). */
export function copySet(n: number, v = currentVariant()): string[] {
  const level = READING_LEVELS.copy[n - 1];
  if (taughtOn(level)) {
    // the sentences of every set of the class and the reading sentences, each made of the letters taught
    const pool = unique([...setsOf('copy', COPY_SETS, 'I').flat(), ...MORE_COPY.I.flat(), ...READ_SENTENCES], (x) => x).filter(taughtOk);
    return shuffle(pool, taughtRand(`read:copy:${n}`, v)).slice(0, COPY_SETS[n - 1].length);
  }
  if (first(v)) return COPY_SETS[n - 1];
  if (level === 'CP') return pickApart(shuffle(COPY_WORD_POOL, randOf(`read:copy:${n}`, v)), COPY_WORD_COUNT, (w) => w);
  return whole(`read:copy:${n}`, COPY_SETS[n - 1], MORE_COPY[level], setsOf('copy', COPY_SETS, level), v);
}

/** „Citește și răspunde”: the text with its questions. */
export function readingText(n: number, v = currentVariant()): ReadingText {
  const level = READING_LEVELS.text[n - 1] as 'I' | 'II';
  return whole(`read:text:${n}`, TEXT_SETS[n - 1], MORE_TEXTS[level], setsOf('text', TEXT_SETS, level), v);
}
