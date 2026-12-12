import { hasIcon } from '@/lib/hints/icons';
import { namedAlone, pictureFits } from '@/lib/hints/picture-words';
import { GROUP_LISTS, LETTER_LISTS, THEME_LISTS } from '@/lib/curriculum/data/cuvinte';
import { PHONO_WORDS } from './phonology';
import { TEST_PICTURES, heardAt } from './letter-test';
import { READ_PICTURES } from './reading';
import { CP_WORDS, II_WORDS, I_WORDS, KNOWN_WORDS } from './words';
import { CATS, DOGS, RIVERS, TOWNS, X_WORDS } from './orto-data';
import { derangement, rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { CLS1_LETTERS, cls1Arg, cls1KindOf, type Cls1Kind } from './cls1-sets';
// „Doar literele învățate” (taught.ts): with the setting on, only the words made of the letters taught
import { currentTaught, taughtOk } from './taught';
import { READ_SENTENCES } from './cls1b-words';

/**
 * The pools of the clasa I sheets of the fourth lot (cls1-sets.ts names the items, cls1-pages.ts draws them) and the draw of
 * every Romanian sheet (the environment sheets are drawn in cls1-pages.ts with the tasks of the science sheets). Only the
 * exercise types come from the textbooks; every word list, sentence and message is this app's own:
 *
 * - the pictures: only the words a child names from the picture alone (letter-test.ts TEST_PICTURES: the pictured words of
 *   „Sunete și silabe” and of the reading sheets, less hints/picture-words.ts LEFT_OUT and the second names), three words of
 *   the screen games with their pictures, and, for the look-alike words only, six pictures the other sheets already
 *   use for that word (ou, pană, muscă, miere, rac, geam). Never two pictures of one word, never one picture twice on a page;
 * - the syllables: those written by hand in phonology.ts (DOOM 3), never computed;
 * - the place of a sound: computed with heardAt (letter-test.ts): the letter heard as itself (not in ce, chi, ea …), and
 *   only words where the letter is written once, so the answer is never „two places”;
 * - the look-alike words (casă / masă): a list written here, both words real and known to a child of 6–7, the picture of
 *   one of them only;
 * - the sentences: written here, 3 to 6 words, no names of people, no hyphenated words, so the words are counted without
 *   doubt (a word = what stands between two spaces);
 * - the messages: the situations of „Scriu un mesaj” (clr-messages.ts) written again for clasa I in small letters, with
 *   more of them; the signatures are „(numele tău)”, never a name.
 *
 * Every draw is seeded by the item and the variant (vkey), so the page and its answers page always agree; variant 1 is
 * always the same sheet.
 */

type Rand = () => number;
export type Pos = 0 | 1 | 2;
export const POS_NAMES = ['început', 'mijloc', 'sfârșit'] as const;

export interface Scheme { words: number; mark: '.' | '?' }

export type Cls1Task =
  /** Pictures, three boxes under each: where the sound is heard. */
  | { t: 'pos'; heading: string; letter: string; cards: { word: string; pic: string; at: Pos }[] }
  /** Pictures with their word, one syllable a box: three syllables to circle (options) or the syllable to write. */
  | { t: 'gapsyl'; heading: string; cards: { word: string; pic: string; syllables: string[]; gap: number; options?: string[] }[] }
  /** Pictures with a box for each letter of the word. */
  | { t: 'boxes'; heading: string; cards: { word: string; pic: string }[] }
  /** Pictures with a writing row: the word, then the word split into syllables. */
  | { t: 'wsplit'; heading: string; rows: { word: string; pic: string; syllables: string[] }[] }
  /** A picture and two words that differ by one letter: the word of the picture to circle. */
  | { t: 'pair'; heading: string; rows: { word: string; pic: string; options: [string, string] }[] }
  /** Sentences with a box: how many words. */
  | { t: 'count'; heading: string; items: { sentence: string; n: number }[] }
  /** Sentences and schemes to join: `answer[i]` the scheme of the i-th sentence. */
  | { t: 'scheme'; heading: string; sentences: string[]; schemes: Scheme[]; answer: number[] }
  /** Sentences written without spaces: lines to draw between the words, the sentence written again on a row. */
  | { t: 'glued'; heading: string; items: { glued: string; sentence: string }[] }
  /** Words in chips, the scheme, a row: the sentence written in order. */
  | { t: 'order'; heading: string; items: { cards: string[]; sentence: string }[] }
  /** Schemes with a row: a sentence of the pupil's own; `example` for the answers page. */
  | { t: 'free'; heading: string; schemes: (Scheme & { example: string })[] }
  /** Printed words: the letter circled, how many times written in the box. */
  | { t: 'letters'; heading: string; letter: string; words: { word: string; n: number }[] }
  /** Names and words printed in capitals or small letters: the capital and the small letter, circled apart. */
  | { t: 'case'; heading: string; letter: string; items: { text: string; caps: number; small: number }[] }
  /** Free writing rows; `example` for the answers page. */
  | { t: 'write'; heading: string; rows: number; example: string }
  /** The parts of a model message in another order: a box for the number of each. */
  | { t: 'parts'; heading: string; parts: { text: string; label: string }[]; answer: number[] }
  /** The pupil's message: the situation, a bank of words, labelled writing rows. */
  | { t: 'card'; heading: string; situation: string; bank: string[]; fields: { label: string; rows: number }[]; example: string[] };

export interface Cls1Sheet {
  item: string;
  title: string;
  instruction: string;
  help: string;
  note: string;
  tasks: Cls1Task[];
}

const pick = <T>(xs: readonly T[], k: number, r: Rand): T[] => shuffle(xs, r).slice(0, k);
export const letters = (w: string) => [...w];
const lower = (s: string) => s.toLocaleLowerCase('ro');
const upper = (s: string) => s.toLocaleUpperCase('ro');
export const capFirst = (s: string) => upper(s.charAt(0)) + s.slice(1);

// ───────────────────────── the pictures ─────────────────────────

/** Three words of the screen games (games/words.ts OWN), with their split after DOOM 3, looked at one by one there. */
const GAME_PICTURED: [string, string, string][] = [
  ['șapcă', 'șap-că', '🧢'],
  ['meduză', 'me-du-ză', '🪼'],
  ['șopârlă', 'șo-pâr-lă', '🦎'],
];

/**
 * For the look-alike words only, pictures the environment sheets already use for the word (explore-sets.ts: 🦞 racul,
 * 🪰 musca, 🍯 mierea; stiinte-data.ts: 🪶 pana; clr-variants.ts: 🥚 OU; letter-test.ts: 🪟 geam).
 */
const PAIR_PICTURED: Record<string, string> = { ou: '🥚', pană: '🪶', muscă: '🪰', miere: '🍯', rac: '🦞', geam: '🪟' };

/**
 * Pictured words of the letter test left out here, where the child names the picture to find a sound or to write it: the
 * window is „fereastră” as often as „geam”, the boot „cizmă” or „bocanc” as often as „gheată”, the bell „clopoțel” as
 * often as „clopot”. (The window stays for the look-alike words, where „geam” is printed next to „gem”.) The picture of
 * „veveriță” is a chipmunk (striped, a squirrel of America) and that of „oaie” a ram with curled horns („berbec”): not the
 * animal a child is taught here.
 */
const NOT_NAMED_HERE = new Set(['geam', 'gheată', 'clopot', 'veveriță', 'oaie']);

/** Every word with a picture the child names alone, with its picture. */
export const PICTURED: ReadonlyMap<string, string> = (() => {
  const out = new Map<string, string>(TEST_PICTURES);
  for (const [w, , p] of GAME_PICTURED) if (!out.has(w)) out.set(w, p);
  for (const [w, p] of out) if (!namedAlone(w) || !pictureFits(w, p) || !hasIcon(p) || NOT_NAMED_HERE.has(w)) out.delete(w);
  return out;
})();

/** The pictured words with their syllables (phonology.ts and the games' words): the syllable sheets. */
export const SYLLABLED: readonly { word: string; pic: string; syllables: string[] }[] = [
  ...PHONO_WORDS.map((w) => ({ word: w.word, pic: w.picture, syllables: w.syllables })),
  ...GAME_PICTURED.map(([word, split, pic]) => ({ word, pic, syllables: split.split('-') })),
].filter((w) => PICTURED.get(w.word) === w.pic);

// ───────────────────────── locsun — the place of a sound ─────────────────────────

/** Where the letter `l` (small) is heard in `word`, when it is written once and heard there; null otherwise. */
export function soundPlace(word: string, l: string): Pos | null {
  const ch = letters(word);
  const ks = ch.map((_, k) => k).filter((k) => ch[k] === l);
  if (ks.length !== 1 || !heardAt(word, ks[0], l)) return null;
  const k = ks[0];
  return k === 0 ? 0 : k === ch.length - 1 ? 2 : 1;
}

/** The pictured words of a letter (small), with the place of its sound. */
export function locWords(l: string): { word: string; pic: string; at: Pos }[] {
  const out: { word: string; pic: string; at: Pos }[] = [];
  for (const [word, pic] of PICTURED) {
    const at = soundPlace(word, l);
    if (at !== null) out.push({ word, pic, at });
  }
  return out.sort((a, b) => a.word.localeCompare(b.word, 'ro'));
}

export const LOC_COUNT = 12;

function locsun(letter: string, r: Rand): Cls1Task[] {
  const l = lower(letter);
  const pool = locWords(l);
  const groups = ([0, 1, 2] as Pos[]).map((p) => shuffle(pool.filter((w) => w.at === p), r));
  // three of each place where there are three, the rest drawn from what is left, one picture once
  const chosen: typeof pool = [];
  const seen = new Set<string>();
  const add = (w: (typeof pool)[number]) => {
    if (chosen.length >= LOC_COUNT || seen.has(w.pic) || chosen.includes(w)) return;
    chosen.push(w);
    seen.add(w.pic);
  };
  for (const g of groups) g.slice(0, 3).forEach(add);
  for (const w of shuffle(pool, r)) add(w);
  return [{ t: 'pos', heading: `Spune numele imaginii. Unde se aude sunetul „${l}”? Colorează căsuța potrivită.`, letter: l, cards: shuffle(chosen, r) }];
}

// ───────────────────────── silab — the missing syllable ─────────────────────────

/** Every syllable of the pictured words, the ones the wrong options are drawn from. */
const ALL_SYLLABLES: string[] = Array.from(new Set(PHONO_WORDS.flatMap((w) => w.syllables)));
/** Every word the app knows: a wrong option never makes one of them. */
const KNOWN = new Set([...KNOWN_WORDS, ...PHONO_WORDS.map((w) => w.word), ...PICTURED.keys()]);

export const SILAB_POOL = SYLLABLED.filter((w) => w.syllables.length >= 2 && w.syllables.length <= 4 && letters(w.word).length <= 10);
export const SILAB_COUNT = 9;

/** Two wrong syllables for the gap: as long as the right one, sharing a letter with it, never giving a known word. */
export function wrongSyllables(w: { word: string; syllables: string[] }, gap: number, r: Rand): string[] {
  const right = w.syllables[gap];
  const fits = (s: string) => {
    if (s === right) return false;
    const made = w.syllables.map((x, i) => (i === gap ? s : x)).join('');
    return !KNOWN.has(made) && taughtOk(s);
  };
  const close = ALL_SYLLABLES.filter((s) => fits(s) && letters(s).length === letters(right).length && letters(s).some((c) => right.includes(c)));
  const other = ALL_SYLLABLES.filter((s) => fits(s) && Math.abs(letters(s).length - letters(right).length) <= 1);
  const out = pick(close, 2, r);
  for (const s of shuffle(other, r)) if (out.length < 2 && !out.includes(s)) out.push(s);
  return out;
}

function silab(n: number, r: Rand): Cls1Task[] {
  const words: typeof SILAB_POOL = [];
  const pics = new Set<string>();
  for (const w of shuffle(SILAB_POOL, r)) {
    if (words.length === SILAB_COUNT) break;
    if (!taughtOk(w.word)) continue;
    if (pics.has(w.pic)) continue;
    pics.add(w.pic);
    words.push(w);
  }
  const cards = words.map((w) => {
    const gap = Math.floor(r() * w.syllables.length);
    const card = { word: w.word, pic: w.pic, syllables: w.syllables, gap };
    return n === 1 ? { ...card, options: shuffle([w.syllables[gap], ...wrongSyllables(w, gap, r)], r) } : card;
  });
  return [
    {
      t: 'gapsyl',
      heading: n === 1 ? 'Spune numele imaginii. Încercuiește silaba care lipsește.' : 'Spune numele imaginii. Scrie în căsuță silaba care lipsește.',
      cards,
    },
  ];
}

// ───────────────────────── scrimg — the word under the picture ─────────────────────────

export const BOX_POOL = Array.from(PICTURED, ([word, pic]) => ({ word, pic })).filter((w) => letters(w.word).length >= 3 && letters(w.word).length <= 8);
export const BOX_COUNT = 12;
export const SPLIT_POOL = SYLLABLED.filter((w) => w.syllables.length >= 2 && w.syllables.length <= 4 && letters(w.word).length <= 9);
export const SPLIT_COUNT = 7;

function distinctPics<T extends { pic: string }>(pool: readonly T[], n: number, r: Rand): T[] {
  const out: T[] = [];
  const pics = new Set<string>();
  for (const w of shuffle(pool, r)) {
    if (out.length === n) break;
    if (pics.has(w.pic)) continue;
    pics.add(w.pic);
    out.push(w);
  }
  return out;
}

function scrimg(n: number, r: Rand): Cls1Task[] {
  const ok = <T extends { word: string }>(pool: readonly T[]) => pool.filter((w) => taughtOk(w.word));
  if (n === 1) return [{ t: 'boxes', heading: 'Spune numele imaginii. Scrie cuvântul, câte o literă în fiecare căsuță.', cards: distinctPics(ok(BOX_POOL), BOX_COUNT, r) }];
  return [{ t: 'wsplit', heading: 'Scrie de mână numele imaginii. Apoi scrie-l despărțit în silabe.', rows: distinctPics(ok(SPLIT_POOL), SPLIT_COUNT, r) }];
}

// ───────────────────────── asem — the word of the picture, between two look-alikes ─────────────────────────

/**
 * The look-alike words: the word of the picture, then a real word that differs from it by one letter (changed, added or
 * left out). Both are words a child of 6–7 knows; the second has no picture on the sheet. 44 pairs (a pair whose two words
 * both have a picture is written both ways, as tort / cort; those count once).
 */
export const LOOK_ALIKES: [string, string][] = [
  ['casă', 'masă'], ['casă', 'cască'], ['cal', 'val'], ['lup', 'lut'], ['lup', 'lupă'], ['lupă', 'lup'], ['măr', 'văr'], ['nor', 'nou'],
  ['os', 'ou'], ['ou', 'os'], ['pat', 'pai'], ['porc', 'parc'], ['pară', 'vară'], ['rață', 'rază'], ['suc', 'sac'], ['tort', 'cort'],
  ['cort', 'tort'], ['tren', 'tron'], ['vacă', 'vază'], ['vacă', 'vată'], ['coș', 'cot'], ['foc', 'loc'], ['focă', 'foc'], ['foc', 'focă'],
  ['lună', 'lână'], ['mână', 'lână'], ['minge', 'ninge'], ['munte', 'punte'], ['scară', 'seară'],
  ['zar', 'far'], ['zar', 'car'], ['brad', 'braț'], ['ceas', 'ceai'], ['pâine', 'câine'], ['cupă', 'supă'], ['lupă', 'cupă'],
  ['carte', 'curte'], ['barcă', 'bancă'], ['geam', 'gem'], ['ghem', 'gem'], ['soare', 'sare'], ['muscă', 'mască'], ['pană', 'cană'],
  ['urs', 'ars'], ['duș', 'dus'], ['miere', 'mere'], ['rac', 'sac'], ['rac', 'lac'],
];

/** The picture of a look-alike word: one the child names alone, or the six pictures kept for this sheet. */
export const pairPicture = (word: string): string | undefined => PICTURED.get(word) ?? PAIR_PICTURED[word];

/** The pairs as sets of two words (tort / cort once). */
export const pairKey = ([a, b]: [string, string]) => [a, b].sort((x, y) => x.localeCompare(y, 'ro')).join('/');

/** One letter changed, added or left out. */
export function oneLetterApart(a: string, b: string): boolean {
  const x = letters(a);
  const y = letters(b);
  if (x.length === y.length) return x.filter((c, i) => c !== y[i]).length === 1;
  const [s, l] = x.length < y.length ? [x, y] : [y, x];
  if (l.length - s.length !== 1) return false;
  return l.some((_, k) => [...l.slice(0, k), ...l.slice(k + 1)].join('') === s.join(''));
}

export const PAIR_COUNT = 14;

function asem(r: Rand): Cls1Task[] {
  const rows: { word: string; pic: string; options: [string, string] }[] = [];
  const words = new Set<string>();
  const pics = new Set<string>();
  for (const [word, other] of shuffle(LOOK_ALIKES, r)) {
    if (rows.length === PAIR_COUNT) break;
    const pic = pairPicture(word)!;
    // a word once on the page (lână of lună and of mână, the two ways of tort / cort), a picture once
    if (words.has(word) || words.has(other) || pics.has(pic) || !taughtOk(word) || !taughtOk(other)) continue;
    words.add(word);
    words.add(other);
    pics.add(pic);
    rows.push({ word, pic, options: r() < 0.5 ? [word, other] : [other, word] });
  }
  return [{ t: 'pair', heading: 'Citește cele două cuvinte. Încercuiește cuvântul care se potrivește cu imaginea.', rows }];
}

// ───────────────────────── litcuv — the letter in words ─────────────────────────

/** Words that never go on these sheets (no hotels, no kitchens of restaurants). */
export const BANNED_WORDS = new Set(['hotel', 'bucătar', 'restaurant', 'bar', 'cafenea', 'ospătar', 'chelner', 'meniu', 'barman']);

/** Every word of the app's lists, small letters, one word each: the words to look for a letter in. */
export const LEXICON: readonly string[] = (() => {
  const all = [
    ...[...LETTER_LISTS, ...GROUP_LISTS, ...THEME_LISTS].flatMap((l) => l.words),
    ...Object.keys(READ_PICTURES), ...PHONO_WORDS.map((w) => w.word), ...CP_WORDS, ...I_WORDS, ...II_WORDS, ...X_WORDS.map((x) => x[0]),
  ];
  const ok = (w: string) => /^[a-zăâîșț]{2,11}$/.test(w) && !BANNED_WORDS.has(w) && !['squash', 'quad', 'quiz', 'hobby', 'rugby', 'yoga', 'wok', 'wigwam', 'weekend', 'windsurf', 'bowling', 'ketchup', 'karaoke'].includes(w);
  return Array.from(new Set(all.filter(ok))).sort((a, b) => a.localeCompare(b, 'ro'));
})();

/** Mountains and more towns, for the names (the towns, rivers and pets of orto-data.ts besides). */
const MOUNTAINS = ['Bucegi', 'Ceahlău', 'Retezat', 'Făgăraș', 'Parâng', 'Rodna', 'Apuseni', 'Penteleu'];
const MORE_TOWNS = ['București', 'Timișoara', 'Cluj', 'Ploiești', 'Zalău', 'Vaslui', 'Hunedoara', 'Giurgiu', 'Botoșani', 'Bistrița', 'Brăila', 'Slatina', 'Mangalia', 'Năsăud', 'Huși', 'Jimbolia', 'Târgu Jiu', 'Alexandria', 'Petroșani', 'Oltenița'];
/** Names of places and of pets: no names of children. */
export const NAMES: readonly string[] = Array.from(new Set([...TOWNS, ...MORE_TOWNS, ...RIVERS, ...MOUNTAINS, ...DOGS, ...CATS])).filter((n) => !n.includes(' '));

const countOf = (text: string, ch: string) => letters(text).filter((c) => c === ch).length;

export const LETTER_WORDS = 10;
export const CASE_ITEMS = 6;

function litcuv(letter: string, r: Rand): Cls1Task[] {
  const l = lower(letter);
  const L = upper(letter);
  const withL = LEXICON.filter((w) => w.includes(l) && taughtOk(w));
  const without = LEXICON.filter((w) => !w.includes(l) && !w.includes(L) && taughtOk(w));
  // eight words with the letter (some with it twice where there are), two without
  const twice = shuffle(withL.filter((w) => countOf(w, l) > 1), r).slice(0, 2);
  const rest = shuffle(withL.filter((w) => !twice.includes(w)), r).slice(0, 8 - twice.length);
  const words = shuffle([...twice, ...rest, ...pick(without, 2, r)], r).map((word) => ({ word, n: countOf(word, l) }));
  // the capital and the small letter: names with the letter, words in capitals and in small letters
  const names = pick(NAMES.filter((n) => (n.includes(L) || n.includes(l)) && taughtOk(n)), 3, r);
  const used = new Set(words.map((w) => w.word));
  // words not in the first task where there are enough (Î, J, K have few: the same words again, printed otherwise)
  const fresh = withL.filter((w) => !used.has(w));
  const need = CASE_ITEMS - names.length;
  const others = fresh.length >= need ? pick(fresh, need, r) : [...shuffle(fresh, r), ...pick(withL.filter((w) => !fresh.includes(w)), need - fresh.length, r)];
  const forms = others.map((w, i) => (i % 2 === 0 ? upper(w) : w));
  const items = shuffle([...names, ...forms], r).map((text) => ({ text, caps: countOf(text, L), small: countOf(text, l) }));
  const examples = pick(withL.filter((w) => !others.includes(w)), 2, r);
  return [
    { t: 'letters', heading: `Încercuiește litera „${l}” în fiecare cuvânt. Scrie în căsuță de câte ori apare.`, letter: l, words },
    { t: 'case', heading: `Încercuiește cu roșu litera mare „${L}” și cu albastru litera mică „${l}”.`, letter: l, items },
    { t: 'write', heading: `Scrie de mână două cuvinte în care se află litera „${l}”.`, rows: 2, example: examples.join(', ') },
  ];
}

// ───────────────────────── propoz — the sentence ─────────────────────────

/**
 * The sentences, written for these sheets: 3 to 6 words, the words of clasa I, no names of people, no hyphen, a full stop
 * or a question mark at the end.
 */
export const SENTENCES: readonly string[] = [
  'Soarele încălzește pământul.', 'Melcul urcă pe frunză.', 'Copiii cântă în cor.', 'Bunicul plantează un măr.', 'Mama coase un nasture.',
  'Vrabia ciugulește semințe.', 'Ursul caută miere.', 'Ninge peste sat.', 'Elevii citesc o poveste frumoasă.', 'Fratele meu are o minge roșie.',
  'Vântul bate tare.', 'Rața înoată pe lac.', 'Albinele zboară din floare în floare.', 'Toamna cad frunzele.', 'Eu desenez un curcubeu.',
  'Bunica tricotează un fular.', 'Iepurașul ronțăie un morcov.', 'Noi mergem la bibliotecă.', 'Trenul trece peste pod.', 'Sora mea udă florile.',
  'Peștii înoată în acvariu.', 'Luna luminează noaptea.', 'Câinele aleargă după minge.', 'Cerul este senin.', 'Pe masă este o carte.',
  'Fluturele are aripi colorate.', 'Tata spală vasele.', 'Copiii fac un om de zăpadă.', 'Mărul are coaja roșie.', 'Ariciul doarme toată iarna.',
  'Unde este ghiozdanul meu?', 'Cine a udat florile?', 'Ce faci mâine?', 'Ai văzut pisica?', 'Barza are picioare lungi.',
  'Vara mergem la mare.', 'Dimineața beau un pahar cu lapte.', 'Mama citește ziarul.', 'Gâștele merg în șir.', 'Puiul de găină este galben.',
  'Bunicul are o grădină mare.', 'Clopoțelul sună de pauză.', 'Eu scriu cu creionul.', 'Veverița strânge alune.', 'Fata se joacă cu păpușa.',
  'Băiatul sare coarda.', 'Când pleacă trenul?', 'Cine bate la ușă?', 'Câte mere ai cules?', 'Pisica prinde un șoarece.',
];

const ALL_SENTENCES = SENTENCES;

/** The words of a sentence: what stands between two spaces, the sign at the end left out. */
export const wordsOf = (s: string) => s.replace(/[.?!]$/, '').split(' ');
export const markOf = (s: string): '.' | '?' => (s.endsWith('?') ? '?' : '.');
export const schemeOf = (s: string): Scheme => ({ words: wordsOf(s).length, mark: markOf(s) });
const glue = (s: string) => wordsOf(s).join('') + markOf(s);

function propoz(n: number, r: Rand): Cls1Task[] {
  // with „doar literele învățate”: the sentences of these sheets and the reading sentences (cls1b-words.ts) made of them
  const SENTENCES = currentTaught() ? [...ALL_SENTENCES, ...READ_SENTENCES.filter((s) => wordsOf(s).length >= 3 && !ALL_SENTENCES.includes(s))].filter(taughtOk) : ALL_SENTENCES;
  if (n === 1) {
    const counted = pick(SENTENCES, 7, r);
    // three sentences of three different schemes, none of those counted above
    const rest = shuffle(SENTENCES.filter((s) => !counted.includes(s)), r);
    const three: string[] = [];
    for (const s of rest) {
      if (three.length === 3) break;
      if (three.some((t) => wordsOf(t).length === wordsOf(s).length && markOf(t) === markOf(s))) continue;
      three.push(s);
    }
    const count: Cls1Task = { t: 'count', heading: 'Citește propoziția. Câte cuvinte are? Scrie numărul în căsuță.', items: counted.map((sentence) => ({ sentence, n: wordsOf(sentence).length })) };
    // (with few letters taught there may be fewer than two sentences of two schemes left: then the counting only)
    if (three.length < 2) return [count];
    const perm = derangement(three.length, r);
    const schemes = perm.map((i) => schemeOf(three[i]));
    return [count, { t: 'scheme', heading: 'Unește fiecare propoziție cu schema ei.', sentences: three, schemes, answer: three.map((_, i) => perm.indexOf(i)) }];
  }
  if (n === 2) {
    const items = pick(SENTENCES.filter((s) => wordsOf(s).length >= 3 && wordsOf(s).length <= 5), 6, r).map((sentence) => ({ glued: glue(sentence), sentence }));
    return [{ t: 'glued', heading: 'Cuvintele s-au lipit! Desparte-le cu o linie, apoi scrie propoziția de mână.', items }];
  }
  // the words in order: short statements, whose words go one way (a note for the adult about the other right orders)
  const ordered = pick(SENTENCES.filter((s) => markOf(s) === '.' && wordsOf(s).length >= 3 && wordsOf(s).length <= 5), 3, r).map((sentence) => {
    const words = wordsOf(sentence).map((w, i) => (i === 0 ? lower(w) : w));
    return { cards: derangement(words.length, r).map((k) => words[k]), sentence };
  });
  const free = ([
    { words: 3 + Math.floor(r() * 3), mark: '.' },
    { words: 3 + Math.floor(r() * 2), mark: '?' },
  ] as Scheme[]).map((sc) => {
    const ex = ALL_SENTENCES.find((s) => wordsOf(s).length === sc.words && markOf(s) === sc.mark && !ordered.some((o) => o.sentence === s))!;
    return { words: sc.words, mark: sc.mark, example: ex };
  });
  return [
    { t: 'order', heading: 'Așază cuvintele în ordine și scrie propoziția după schemă.', items: ordered },
    { t: 'free', heading: 'Scrie câte o propoziție a ta după fiecare schemă.', schemes: free },
  ];
}

// ───────────────────────── mesaj — the note, the invitation, the greeting card ─────────────────────────

interface MessageKind {
  title: string;
  name: string;
  labels: string[];
  /** Model messages: one text for each label, in order. */
  models: string[][];
  /** The pupil's message: the situation, a bank of words, an example for the answers page (one text per field). */
  situations: { text: string; bank: string[]; example: string[] }[];
  fields: { label: string; rows: number }[];
}

export const MESSAGES: MessageKind[] = [
  {
    title: 'Biletul',
    name: 'biletului',
    labels: ['cui îi scriu', 'mesajul', 'cine scrie'],
    models: [
      ['Dragă mamă,', 'Am dus cățelul la plimbare în parc. Ne întoarcem repede.', 'Cu drag, fiul tău'],
      ['Bunicule,', 'Am udat roșiile din grădină. Mâine le ud din nou.', 'Nepoata ta'],
      ['Dragă colegă,', 'Ți-am lăsat creioanele colorate în bancă. Mulțumesc!', 'Colegul tău de bancă'],
      ['Tată,', 'Am terminat temele. Sunt la vecini, ne jucăm cu mingea.', 'Fiica ta'],
      ['Doamnă învățătoare,', 'Am adus cărți pentru biblioteca clasei. Le-am pus pe raft.', 'Elevul dumneavoastră'],
      ['Bunico,', 'Am hrănit pisica și am închis ușa. Te aștept diseară!', 'Nepotul tău'],
      ['Dragă frate,', 'Nu uita ghiozdanul de sport! L-am pus lângă ușă.', 'Sora ta'],
    ],
    situations: [
      { text: 'Scrie un bilet pentru tata: unde ești și când te întorci.', bank: ['Tată,', 'sunt la', 'bibliotecă', 'parc', 'mă întorc', 'la ora'], example: ['Tată,', 'Sunt la bibliotecă. Mă întorc la ora șase.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie un bilet pentru bunica: cu cine ai plecat.', bank: ['Bunico,', 'am plecat cu', 'mama', 'tata', 'la piață', 'ne întoarcem'], example: ['Bunico,', 'Am plecat cu mama la piață. Ne întoarcem curând.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie un bilet ca mama să nu uite ceva.', bank: ['Mamă,', 'nu uita', 'de serbare', 'mâine', 'umbrela', 'mulțumesc'], example: ['Mamă,', 'Nu uita de serbarea de mâine, de la ora zece!', 'Mulțumesc, (numele tău)'] },
      { text: 'Scrie un bilet unui prieten: unde îl aștepți.', bank: ['Dragă prietene,', 'te aștept', 'în parc', 'la leagăne', 'după școală', 'cu mingea'], example: ['Dragă prietene,', 'Te aștept în parc, la leagăne, după școală.', '(numele tău)'] },
      { text: 'Scrie un bilet pentru tata: ce ai făcut cât a fost plecat.', bank: ['Tată,', 'am hrănit', 'pisica', 'am udat', 'florile', 'cu drag'], example: ['Tată,', 'Am hrănit pisica și am udat florile.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie un bilet colegului de bancă: ce i-ai lăsat.', bank: ['Dragă coleg,', 'ți-am lăsat', 'rigla', 'creioanele', 'în bancă', 'mulțumesc'], example: ['Dragă coleg,', 'Ți-am lăsat rigla în bancă. Mi-o dai mâine.', '(numele tău)'] },
      { text: 'Scrie un bilet pentru doamna învățătoare: ce ai adus pentru clasă.', bank: ['Doamnă învățătoare,', 'am adus', 'o plantă', 'cărți', 'pentru clasă', 'cu drag'], example: ['Doamnă învățătoare,', 'Am adus o plantă pentru clasa noastră.', 'Cu drag, (numele tău)'] },
    ],
    fields: [{ label: 'Cui îi scriu?', rows: 1 }, { label: 'Mesajul', rows: 2 }, { label: 'Cine scrie?', rows: 1 }],
  },
  {
    title: 'Invitația',
    name: 'invitației',
    labels: ['cui', 'la ce', 'când și unde', 'cine invită'],
    models: [
      ['Dragă prietene,', 'Te invit la ziua mea de naștere.', 'Petrecerea este sâmbătă, la ora 12, în curtea casei noastre.', 'Te aștept! Colegul tău de clasă'],
      ['Dragă bunico,', 'Te invit la serbarea de Crăciun a clasei noastre.', 'Serbarea este vineri, la ora 10, în sala mare a școlii.', 'Te așteaptă nepoata ta'],
      ['Dragi colegi,', 'Vă invităm la expoziția noastră de desene.', 'O puteți vedea luni, după ore, în holul școlii.', 'Elevii clasei I'],
      ['Dragă vecine,', 'Te invit la un picnic în parc.', 'Ne vedem duminică, la ora 11, lângă lac.', 'Prietenul tău de joacă'],
      ['Dragă mătușă,', 'Te invit la spectacolul nostru de teatru.', 'Spectacolul este joi, la ora 17, la casa de cultură.', 'Cu drag, nepotul tău'],
      ['Dragi părinți,', 'Vă invităm la ziua porților deschise.', 'Vă așteptăm miercuri, la ora 16, în clasa noastră.', 'Elevii clasei I'],
    ],
    situations: [
      { text: 'Invită un prieten la ziua ta.', bank: ['Dragă prietene,', 'te invit', 'la ziua mea', 'sâmbătă', 'la ora', 'la mine acasă'], example: ['Dragă prietene,', 'Te invit la ziua mea.', 'Sâmbătă, la ora 12.', 'La mine acasă.', '(numele tău)'] },
      { text: 'Invită-ți bunicii la serbarea clasei.', bank: ['Dragi bunici,', 'vă invit', 'la serbare', 'vineri', 'la școală', 'cu drag'], example: ['Dragi bunici,', 'Vă invit la serbarea clasei.', 'Vineri, la ora 10.', 'La școală, în sala mare.', 'Cu drag, (numele tău)'] },
      { text: 'Invită un coleg la joacă în parc.', bank: ['Dragă coleg,', 'hai la joacă', 'în parc', 'după ore', 'cu bicicleta', 'te aștept'], example: ['Dragă coleg,', 'Hai la joacă cu bicicleta!', 'Mâine, după ore.', 'În parc, lângă leagăne.', '(numele tău)'] },
      { text: 'Invită-ți familia la expoziția de desene a clasei.', bank: ['Dragă familie,', 'vă invit', 'la expoziție', 'luni', 'în holul școlii', 'cu drag'], example: ['Dragă familie,', 'Vă invit la expoziția de desene.', 'Luni, la ora 12.', 'În holul școlii.', 'Cu drag, (numele tău)'] },
      { text: 'Invită un prieten să citiți împreună o poveste.', bank: ['Dragă prietene,', 'te invit', 'să citim', 'o poveste', 'duminică', 'la mine'], example: ['Dragă prietene,', 'Te invit să citim o poveste.', 'Duminică, la ora 10.', 'La mine acasă.', '(numele tău)'] },
      { text: 'Invită-ți vecinii la un concert al copiilor.', bank: ['Dragi vecini,', 'vă invităm', 'la un concert', 'sâmbătă', 'în curte', 'vă așteptăm'], example: ['Dragi vecini,', 'Vă invităm la un concert.', 'Sâmbătă, la ora 18.', 'În curtea blocului.', 'Copiii de la etajul doi'] },
    ],
    fields: [{ label: 'Cui?', rows: 1 }, { label: 'La ce?', rows: 1 }, { label: 'Când?', rows: 1 }, { label: 'Unde?', rows: 1 }, { label: 'Cine invită?', rows: 1 }],
  },
  {
    title: 'Felicitarea',
    name: 'felicitării',
    labels: ['cui', 'urarea', 'cine scrie'],
    models: [
      ['Dragă bunico,', 'La mulți ani de ziua ta! Îți doresc sănătate și multă bucurie.', 'Cu drag, nepoata ta'],
      ['Dragă mamă,', 'La mulți ani de 8 Martie! Te iubesc mult.', 'Fiul tău'],
      ['Dragă prietene,', 'Crăciun fericit! Să ai o vacanță cu zăpadă și cadouri.', 'Prietenul tău'],
      ['Doamnă învățătoare,', 'Paște fericit! Vă doresc sănătate și zile cu soare.', 'Eleva dumneavoastră'],
      ['Dragă tată,', 'La mulți ani de ziua ta! Îți doresc să zâmbești mereu.', 'Fiica ta'],
      ['Dragă colegă,', 'La mulți ani de 1 Iunie! Să ai o vacanță minunată.', 'Colegul tău'],
      ['Dragi bunici,', 'Un an nou fericit! Vă doresc sănătate și voie bună.', 'Nepotul vostru'],
    ],
    situations: [
      { text: 'Scrie o felicitare de Crăciun pentru un prieten.', bank: ['Dragă prietene,', 'Crăciun fericit!', 'îți doresc', 'bucurie', 'cadouri', 'cu drag'], example: ['Dragă prietene,', 'Crăciun fericit! Îți doresc bucurie și cadouri.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o felicitare pentru mama, de ziua ei.', bank: ['Dragă mamă,', 'La mulți ani!', 'îți doresc', 'sănătate', 'te iubesc', 'cu drag'], example: ['Dragă mamă,', 'La mulți ani! Îți doresc sănătate. Te iubesc!', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o felicitare de Paște pentru bunici.', bank: ['Dragi bunici,', 'Paște fericit!', 'vă doresc', 'sănătate', 'bucurie', 'cu drag'], example: ['Dragi bunici,', 'Paște fericit! Vă doresc sănătate și bucurie.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o felicitare de Anul Nou pentru doamna învățătoare.', bank: ['Doamnă învățătoare,', 'La mulți ani!', 'vă doresc', 'un an fericit', 'sănătate', 'cu drag'], example: ['Doamnă învățătoare,', 'La mulți ani! Vă doresc un an fericit.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o felicitare de 1 Iunie pentru un coleg.', bank: ['Dragă coleg,', 'La mulți ani!', 'îți doresc', 'o vacanță frumoasă', 'joacă', 'prietenul tău'], example: ['Dragă coleg,', 'La mulți ani de 1 Iunie! Îți doresc o vacanță frumoasă.', 'Prietenul tău, (numele tău)'] },
      { text: 'Scrie o felicitare pentru bunicul, de ziua lui.', bank: ['Dragă bunicule,', 'La mulți ani!', 'îți doresc', 'sănătate', 'voie bună', 'cu drag'], example: ['Dragă bunicule,', 'La mulți ani! Îți doresc sănătate și voie bună.', 'Cu drag, (numele tău)'] },
      { text: 'Scrie o felicitare de 8 Martie pentru bunica.', bank: ['Dragă bunico,', 'La mulți ani!', 'îți doresc', 'flori', 'zâmbete', 'cu drag'], example: ['Dragă bunico,', 'La mulți ani de 8 Martie! Îți doresc flori și zâmbete.', 'Cu drag, (numele tău)'] },
    ],
    fields: [{ label: 'Cui îi scriu?', rows: 1 }, { label: 'Urarea', rows: 2 }, { label: 'Cine scrie?', rows: 1 }],
  },
];

function mesaj(n: number, variant: number, r: Rand): Cls1Task[] {
  const kind = MESSAGES[n - 1];
  // every model with every situation, in an order of their own: variant after variant, another pair (36 at least)
  const pairs = shuffle(kind.models.flatMap((_, m) => kind.situations.map((_, s) => [m, s] as const)), rng(seedOf(`cls1|mesaj:${n}|pairs`)));
  const [m, si] = pairs[(variant - 1) % pairs.length];
  const model = kind.models[m];
  // the parts in another order: never their own
  const shown = derangement(model.length, r);
  const sit = kind.situations[si];
  return [
    {
      t: 'parts',
      heading: `Părțile ${kind.name} s-au amestecat. Scrie în căsuțe 1, 2, 3${model.length > 3 ? ', 4' : ''}, în ordinea potrivită.`,
      parts: shown.map((k) => ({ text: model[k], label: kind.labels[k] })),
      answer: shown.map((k) => k + 1),
    },
    { t: 'card', heading: `Acum scrie tu, de mână. ${sit.text}`, situation: sit.text, bank: sit.bank, fields: kind.fields, example: sit.example },
  ];
}

// ───────────────────────── the sheets ─────────────────────────

interface Def { title: string; instruction: string; help: string; note: string }

/** The heading texts of each Romanian kind (a letter item: `l` is its small letter). */
function defOf(kind: Cls1Kind, arg: string): Def {
  const l = lower(arg);
  switch (kind) {
    case 'locsun':
      return {
        title: `Locul sunetului „${l}” în cuvânt`, instruction: `Unde auzi sunetul „${l}”: la început, la mijloc sau la sfârșit?`,
        help: 'Spune rar numele imaginii. Căsuțele: începutul, mijlocul, sfârșitul cuvântului.',
        note: 'Pentru adult: rostiți rar cuvântul, sunet cu sunet; copilul arată căsuța, apoi o colorează.',
      };
    case 'litcuv':
      return {
        title: `Găsește litera „${l}” în cuvinte`, instruction: `Caută litera „${l}” în cuvinte și în nume.`,
        help: `Litera mare „${upper(arg)}”: la începutul numelor și în cuvintele scrise cu majuscule.`,
        note: 'Pentru adult: citiți împreună cuvintele după ce copilul a încercuit litera.',
      };
    case 'silab':
      return arg === '1'
        ? { title: 'Silaba care lipsește', instruction: 'Completează cuvântul cu silaba potrivită.', help: 'Spune cuvântul pe silabe, bătând din palme: ca-să.', note: 'Pentru adult: copilul citește cuvântul întreg după ce a ales silaba.' }
        : { title: 'Scrie silaba care lipsește', instruction: 'Completează cuvântul cu silaba potrivită.', help: 'Spune cuvântul pe silabe, bătând din palme: ca-să.', note: 'Pentru adult: dacă e greu, spuneți rar silaba care lipsește.' };
    case 'scrimg':
      return arg === '1'
        ? { title: 'Scrie cuvântul', instruction: 'Scrie numele fiecărei imagini.', help: 'Câte căsuțe, atâtea litere.', note: 'Pentru adult: rostiți rar cuvântul; copilul scrie sunet cu sunet.' }
        : { title: 'Scrie cuvântul și desparte-l în silabe', instruction: 'Scrie numele imaginii, apoi desparte-l în silabe.', help: 'Între silabe pune o liniuță: pi-si-că.', note: 'Pentru adult: bateți din palme la fiecare silabă.' };
    case 'asem':
      return { title: 'Cuvântul potrivit imaginii', instruction: 'Cuvintele seamănă: diferă printr-o singură literă.', help: 'Citește atent fiecare literă: casă – masă.', note: 'Pentru adult: citiți și celălalt cuvânt; ce înseamnă el?' };
    case 'propoz':
      return arg === '1'
        ? { title: 'Propoziția și cuvintele', instruction: 'Numără cuvintele și găsește schema propoziției.', help: 'Schema: o linie pentru fiecare cuvânt, apoi semnul de la sfârșit.', note: 'Pentru adult: citiți rar și bateți din palme la fiecare cuvânt.' }
        : arg === '2'
          ? { title: 'Desparte cuvintele', instruction: 'Găsește cuvintele lipite și scrie propozițiile corect.', help: 'Propoziția începe cu literă mare; între cuvinte lăsăm spațiu.', note: 'Pentru adult: citiți împreună cu voce tare, ca să se audă unde se termină fiecare cuvânt.' }
          : { title: 'Propoziții după schemă', instruction: 'Scrie propoziții după schemă.', help: 'O linie = un cuvânt. Prima linie are un semn mic: acolo scrii cu literă mare.', note: 'Pentru adult: unele propoziții se pot ordona și altfel; e corect dacă are sens.' };
    case 'mesaj': {
      const m = MESSAGES[Number(arg) - 1];
      const help = { 1: 'Biletul are: cui îi scriu, mesajul, cine scrie.', 2: 'Invitația spune: cui, la ce, când, unde și cine invită.', 3: 'Felicitarea are: cui îi scriu, urarea, cine scrie.' }[Number(arg) as 1 | 2 | 3];
      return { title: m.title, instruction: 'Citește modelul, apoi scrie-l pe al tău.', help, note: 'Pentru adult: citiți împreună modelul; copilul își alege cuvintele din chenar sau pe ale lui.' };
    }
    default:
      throw new Error(`cls1: not a Romanian kind: ${kind}`);
  }
}

/** The tasks of a Romanian kind. */
function tasksOf(kind: Cls1Kind, arg: string, variant: number, r: Rand): Cls1Task[] {
  switch (kind) {
    case 'locsun':
      return locsun(arg, r);
    case 'litcuv':
      return litcuv(arg, r);
    case 'silab':
      return silab(Number(arg), r);
    case 'scrimg':
      return scrimg(Number(arg), r);
    case 'asem':
      return asem(r);
    case 'propoz':
      return propoz(Number(arg), r);
    case 'mesaj':
      return mesaj(Number(arg), variant, r);
    default:
      throw new Error(`cls1: not a Romanian kind: ${kind}`);
  }
}

/** The sheet of a Romanian item in a variant (the environment items: cls1-pages.ts). */
export function cls1Sheet(item: string, variant = currentVariant()): Cls1Sheet {
  const kind = cls1KindOf(item)!;
  const arg = cls1Arg(item)!;
  const r = rng(seedOf(vkey(`cls1|${item}`, variant)));
  return { item, ...defOf(kind, arg), tasks: tasksOf(kind, arg, variant, r) };
}

export { CLS1_LETTERS };
