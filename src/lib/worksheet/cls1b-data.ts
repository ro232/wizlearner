import { READING_LEVELS, TEXT_SETS, type ReadingText } from './reading';
import { MORE_TEXTS } from './reading-more';
import { PHONO_WORDS } from './phonology';
import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { GROUP_UNITS, currentTaughtOrder, hasUnit, isTaughtText, taughtOk, taughtUnits, wordUnits } from './taught';
import { READ_SENTENCES, READ_WORDS } from './cls1b-words';
import {
  BOOKS, DIALOGUES, DIMINUTIVES, FIRST_DROP, FIRST_SWAP, KINDS_OF_THINGS, PICK_BD, PICK_I, PICK_SS, PICK_TT, PICTURE_SENTENCES, PICTURE_WORDS,
  PLURALS, PROJECT_GROUPS, QUALITY_ROWS, QUALITY_SETS, QUESTION_WORDS, RIDDLES, SAME_FORM, SURVEYS, SYLLABLE_ADD, THEMES, TITLED_TEXTS, VERBS,
  WRITINGS, type Gen,
} from './cls1b-content';
import { PICTURED, SENTENCES, SYLLABLED, letters, type Cls1Task } from './cls1-data';
import { cls1bArg, cls1bKindOf, type Cls1bKind } from './cls1b-sets';

/**
 * The sheets of the fifth lot of clasa I (cls1b-sets.ts names the items, cls1b-pages.ts draws them): for each item and
 * variant, its title, instruction, help line, note for the adult and numbered tasks. The tasks are those of the fourth
 * lot (cls1-data.ts Cls1Task: the message parts and card, free rows) and the ones added here. Every list is this app's
 * own (cls1b-content.ts, cls1b-words.ts); the texts of „Citește și scrie” are those of „Citește și răspunde” (reading.ts,
 * reading-more.ts), written for the app too.
 *
 * Every draw is seeded by the item and the variant (vkey), so the page and its answers page always agree; variant 1 is
 * always the same sheet. With „doar literele învățate” (taught.ts) the dictation, the syllables to colour, the schemes and
 * the sentences with pictures keep to the letters taught; „Fișă de citit” is made of them by definition.
 */

type Rand = () => number;

export interface Side { text?: string; pic?: string; cursive?: boolean }
export interface PicWord { word: string; pic: string; syllables: string[] }

export type Cls1bTask =
  | Cls1Task
  /** Syllables to read, in rows of chips. */
  | { t: 'chips'; heading: string; rows: string[][] }
  /** Words to read: split into syllables, then whole. */
  | { t: 'readcols'; heading: string; items: { split: string; whole: string }[] }
  /** Sentences to read, one a line. */
  | { t: 'lines'; heading: string; lines: string[] }
  /** A text to read: its title (and author), its paragraphs (indented, the alineat). */
  | { t: 'text'; heading: string; title: string; author?: string; paras: string[]; pic?: string }
  /** Questions with writing rows (rows 0: a box for a number); `example` for the answers page. */
  | { t: 'qa'; heading: string; items: { q: string; rows: number; example: string }[] }
  /** Numbered writing rows for a dictation; `text` (what the adult reads) for the answers page. */
  | { t: 'dict'; heading: string; rows: number; cols: 1 | 2; text: string[] }
  /** Two columns joined with lines: answer[i] = the right item of the i-th left one. */
  | { t: 'join'; heading: string; left: Side[]; right: Side[]; answer: number[] }
  /** From → a writing row: the word, a cue (a letter, a syllable), the answer; a bank of syllables above. */
  | { t: 'arrow'; heading: string; model?: [string, string]; items: { from: string; cue?: string; to: string }[]; bank?: string[] }
  /** Words with a letter to write in a box (`_` where it goes). */
  | { t: 'gap'; heading: string; items: { text: string; answer: string }[] }
  /** Rows of words: the one that does not belong, crossed out; `why` for the answers page. */
  | { t: 'odd'; heading: string; rows: { words: string[]; answer: number; why: string }[] }
  /** Rows of a lead (a picture, a word) and options to circle (one or more right). */
  | { t: 'circle'; heading: string; rows: { lead: string; pic?: string; options: string[]; answers: number[] }[] }
  /** Eu (given) → tu, el / ea (to write). */
  | { t: 'conj'; heading: string; items: { eu: string; tu: string; el: string }[] }
  /** A letter in print (capital and small), its handwritten model, a row to write it by hand. */
  | { t: 'forms'; heading: string; letters: string[] }
  /** Printed words, each with a tip I row to write it by hand. */
  | { t: 'copyc'; heading: string; words: string[] }
  /** Pictures and the schemes of their words (a line for each syllable, a dot for each sound), joined. */
  | { t: 'wscheme'; heading: string; cards: PicWord[]; schemes: number[][]; answer: number[] }
  /** Picture cards: the scheme to draw, where a syllable is (boxes), or how many syllables and sounds. */
  | { t: 'piccards'; heading: string; mode: 'draw' | 'pos' | 'count'; cards: (PicWord & { target?: number })[] }
  /** Picture cards with syllable chips: the syllables of the picture's word to colour. */
  | { t: 'sylpick'; heading: string; cards: (PicWord & { chips: string[] })[] }
  /** A description and three pictures: the one described. */
  | { t: 'riddle'; heading: string; items: { text: string; pics: string[]; answer: number; name: string }[] }
  /** A word, two sentences (a, b) and two pictures: the letter of the sentence under each picture. */
  | { t: 'twomean'; heading: string; items: { word: string; sentences: [string, string]; pics: [string, string]; answer: ['a' | 'b', 'a' | 'b'] }[] }
  /** Sentences with a picture in place of a word: the word to write. */
  | { t: 'picsent'; heading: string; items: { before: string; pic: string; word: string; after: string }[] }
  /** Speech bubbles: the lines given, the pupil's lines to write. */
  | { t: 'dialog'; heading: string; who: [[string, string], [string, string]]; lines: { who: 0 | 1; text: string | null; example: string }[] }
  /** A book drawn (cover and an open page) with numbered marks; the bank of the names of the parts. */
  | { t: 'book'; heading: string; title: string; author: string; pic: string; marks: string[]; bank: string[] }
  /** Labelled writing rows (stars: five stars to colour). */
  | { t: 'fields'; heading: string; fields: { label: string; rows: number; stars?: true }[]; example: string[] }
  /** The table of a class survey: pictures and words, room for the dots, the total. */
  | { t: 'survey'; heading: string; q: string; options: [string, string][] }
  /** Numbered steps to read. */
  | { t: 'steps'; heading: string; steps: string[] }
  /** A self-assessment: statements with three faces. */
  | { t: 'self'; heading: string; items: string[] }
  /** An empty frame to draw in. */
  | { t: 'drawbox'; heading: string; h: number; label?: string }
  /** The star of questions, a row for each point. */
  | { t: 'star'; heading: string; words: string[] }
  /** Pictures of a scene, a bank of words, writing rows. */
  | { t: 'picbank'; heading: string; pics: string[]; bank: string[]; rows: number; example: string };

export interface Cls1bSheet {
  item: string;
  title: string;
  instruction: string;
  help: string;
  note: string;
  tasks: Cls1bTask[];
}

const pick = <T>(xs: readonly T[], k: number, r: Rand): T[] => shuffle(xs, r).slice(0, k);
const capFirst = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);
/** A shuffled order of 0…n−1 in which no index stays in its place (n < 2: as it is). */
export function derange(n: number, r: Rand): number[] {
  if (n < 2) return Array.from({ length: n }, (_, i) => i);
  for (;;) {
    const p = shuffle(Array.from({ length: n }, (_, i) => i), r);
    if (p.every((v, i) => v !== i)) return p;
  }
}
/** Left items and right items joined: the right shown in another order, answer[i] = place of the i-th one's partner. */
function joined<L, R>(pairs: [L, R][], r: Rand): { left: L[]; right: R[]; answer: number[] } {
  const p = derange(pairs.length, r);
  return { left: pairs.map((x) => x[0]), right: p.map((i) => pairs[i][1]), answer: pairs.map((_, i) => p.indexOf(i)) };
}
/** The variant-th of a fixed shuffled order of a pool (variants 1, 2, … take them in turn: ten different ones in a row). */
function nth<T>(pool: readonly T[], key: string, variant: number): T {
  const order = shuffle(pool, rng(seedOf(`cls1b|${key}|order`)));
  return order[(variant - 1) % order.length];
}

// ───────────────────────── the words with their syllables ─────────────────────────

/** Every word whose syllables the app writes by hand (cls1b-words.ts, phonology.ts, the pictured words). */
export const SPLIT_WORDS: ReadonlyMap<string, string[]> = (() => {
  const out = new Map<string, string[]>();
  for (const s of READ_WORDS) out.set(s.replace(/-/g, ''), s.split('-'));
  for (const w of PHONO_WORDS) if (!out.has(w.word)) out.set(w.word, w.syllables);
  for (const w of SYLLABLED) if (!out.has(w.word)) out.set(w.word, w.syllables);
  return out;
})();

/** Every sentence to read: those of cls1b-words.ts, then those of the sentence sheets of the fourth lot. */
export const ALL_SENTENCES: readonly string[] = Array.from(new Set([...READ_SENTENCES, ...SENTENCES]));

// ───────────────────────── citlit — the reading sheet ─────────────────────────

const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ă', 'â', 'î'];
/** The consonants a vowel is read with at the end of a syllable (am, an, ar …). */
const CLOSERS = ['m', 'n', 'r', 'l', 's', 't', 'p', 'c', 'x'];
const GROUP_FORMS: Record<string, string[]> = {
  ce: ['ce', 'cea'], ci: ['ci', 'cio', 'ciu'], ge: ['ge', 'gea'], gi: ['gi', 'gio', 'giu'], che: ['che'], chi: ['chi'], ghe: ['ghe'], ghi: ['ghi'],
};

/** The syllables of the reading sheet of a unit, in rows, made only of the units taught. */
export function citlitSyllables(unit: string, units: ReadonlySet<string>): string[][] {
  const ok = (s: string) => isTaughtText(s, units) && hasUnit(s, unit);
  if ((GROUP_UNITS as readonly string[]).includes(unit)) return [GROUP_FORMS[unit].filter(ok)].filter((r) => r.length);
  if (unit === 'î') return [['în', 'îm'].filter(ok)].filter((r) => r.length);
  const vowels = VOWELS.filter((v) => units.has(v));
  if (VOWELS.includes(unit)) {
    const cons = [...units].filter((u) => u.length === 1 && !VOWELS.includes(u) && !'qwyx'.includes(u));
    const cv = cons.map((c) => c + unit).filter(ok);
    const vc = unit === 'â' ? [] : CLOSERS.filter((c) => units.has(c)).map((c) => unit + c).filter(ok);
    return [cv.slice(0, 8), vc.slice(0, 6)].filter((r) => r.length);
  }
  const cv = vowels.filter((v) => v !== 'î').map((v) => unit + v).filter(ok);
  const vc = CLOSERS.includes(unit) ? vowels.filter((v) => v !== 'â' && v !== 'î').map((v) => v + unit).filter(ok) : [];
  return [cv.slice(0, 8), vc.slice(0, 6)].filter((r) => r.length);
}

/** The words of the reading sheet of a unit: with the unit, made only of the units taught. */
export function citlitWords(unit: string, units: ReadonlySet<string>): { split: string; whole: string }[] {
  const out: { split: string; whole: string }[] = [];
  for (const [whole, syl] of SPLIT_WORDS) if (hasUnit(whole, unit) && isTaughtText(whole, units)) out.push({ split: syl.join('-'), whole });
  return out;
}

export const CITLIT_WORDS = 8;
export const CITLIT_SENTENCES = 3;

function citlit(unit: string, r: Rand): Cls1bTask[] {
  const units = taughtUnits(currentTaughtOrder(), unit) ?? new Set([unit]);
  const rows = citlitSyllables(unit, units).map((row) => shuffle(row, r));
  // the words of two syllables or more first: a word of one syllable is read whole (and printed once, cls1b-pages.ts);
  // it makes up the list only when the letters taught give too few longer words (a m u n o: om, ou, nou)
  const all = citlitWords(unit, units);
  const long = all.filter((w) => w.split.includes('-'));
  const words = long.length >= CITLIT_WORDS ? pick(long, CITLIT_WORDS, r) : [...pick(long, long.length, r), ...pick(all.filter((w) => !w.split.includes('-')), CITLIT_WORDS - long.length, r)];
  const fits = ALL_SENTENCES.filter((s) => isTaughtText(s, units));
  const own = shuffle(fits.filter((s) => hasUnit(s, unit)), r);
  const lines = [...own, ...shuffle(fits.filter((s) => !own.includes(s)), r)].slice(0, CITLIT_SENTENCES);
  const shown = unit.length > 1 ? `grupul „${unit}”` : `litera „${unit}”`;
  const tasks: Cls1bTask[] = [];
  if (rows.length) tasks.push({ t: 'chips', heading: `Citește silabele cu ${shown}.`, rows });
  if (words.length) tasks.push({ t: 'readcols', heading: 'Citește cuvintele pe silabe, apoi întregi.', items: words });
  if (lines.length) tasks.push({ t: 'lines', heading: lines.length > 1 ? 'Citește propozițiile.' : 'Citește propoziția.', lines });
  tasks.push({ t: 'write', heading: 'Scrie de mână două cuvinte din listă.', rows: 2, example: words.slice(0, 2).map((w) => w.whole).join(', ') });
  return tasks;
}

// ───────────────────────── dictat — dictation ─────────────────────────

const DICT_WORDS = 8;
const DICT_SENTENCES = 4;

function dictat(n: number, r: Rand): Cls1bTask[] {
  const words = shuffle([...SPLIT_WORDS.keys()].filter((w) => letters(w).length >= 2 && letters(w).length <= 8 && taughtOk(w)), r).slice(0, DICT_WORDS);
  const sentences = shuffle(ALL_SENTENCES.filter((s) => s.split(' ').length <= 6 && taughtOk(s)), r);
  if (n === 1) {
    return [
      { t: 'dict', heading: 'Ascultă cuvântul și scrie-l de mână.', rows: DICT_WORDS, cols: 2, text: words },
      { t: 'dict', heading: 'Ascultă propozițiile și scrie-le de mână.', rows: 2, cols: 1, text: sentences.slice(0, 2) },
    ];
  }
  return [
    { t: 'dict', heading: 'Ascultă fiecare propoziție și scrie-o de mână.', rows: DICT_SENTENCES, cols: 1, text: sentences.slice(0, DICT_SENTENCES) },
    { t: 'self', heading: 'Verifică ce ai scris și colorează fața potrivită.', items: ['Am început fiecare propoziție cu literă mare.', 'Am pus semnul de la sfârșitul propoziției.', 'Am lăsat loc între cuvinte.'] },
  ];
}

// ───────────────────────── tipmana — print and handwriting ─────────────────────────

const PRINT_WORDS = [...SPLIT_WORDS.keys()].filter((w) => /^[a-zăâîșț]{3,7}$/.test(w));
/** The letters of „Cele patru forme”: no â (no word starts with it), no ș and ț (their handwritten comma is small next to s and t). */
const HAND_LETTERS = 'a ă b c d e f g h i î j k l m n o p r s t u v x z'.split(' ');

function tipmana(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const ws = pick(PRINT_WORDS, 8, r);
    const j = joined(ws.slice(0, 5).map((w) => [{ text: w }, { text: w, cursive: true }] as [Side, Side]), r);
    return [
      { t: 'join', heading: 'Unește cuvântul scris de tipar cu același cuvânt scris de mână.', ...j },
      { t: 'copyc', heading: 'Scrie de mână fiecare cuvânt.', words: ws.slice(5, 8) },
    ];
  }
  const ls = pick(HAND_LETTERS, 9, r);
  const j = joined(ls.slice(3, 9).map((l) => [{ text: l.toLocaleUpperCase('ro') }, { text: l, cursive: true }] as [Side, Side]), r);
  return [
    { t: 'forms', heading: 'Privește cele patru forme ale literei. Scrie litera mare și litera mică de mână.', letters: ls.slice(0, 3) },
    { t: 'join', heading: 'Unește litera mare de tipar cu litera mică de mână.', ...j },
  ];
}

// ───────────────────────── schema — the scheme of the word ─────────────────────────

/** A word whose every letter is one sound: no group of letters, no x, no two vowels side by side, no short final i. */
export function cleanWord(word: string): boolean {
  const ch = letters(word);
  if (wordUnits(word).length !== ch.length || ch.includes('x')) return false;
  if (ch.some((c, k) => k > 0 && VOWELS.includes(c) && VOWELS.includes(ch[k - 1]))) return false;
  return !(ch[ch.length - 1] === 'i' && !VOWELS.includes(ch[ch.length - 2] ?? 'a'));
}

const PICTURED_SPLIT: PicWord[] = SYLLABLED.map((w) => ({ word: w.word, pic: w.pic, syllables: w.syllables }));
export const SCHEME_POOL = PICTURED_SPLIT.filter((w) => cleanWord(w.word) && w.syllables.length >= 1 && w.syllables.length <= 4 && letters(w.word).length <= 9);
/** The scheme of a word: the number of sounds of each syllable. */
export const schemeOfWord = (w: PicWord) => w.syllables.map((s) => letters(s).length);

/** Pictured words with distinct pictures (and distinct schemes when asked). */
function distinct(pool: readonly PicWord[], n: number, r: Rand, apart?: (w: PicWord) => string): PicWord[] {
  const out: PicWord[] = [];
  const seen = new Set<string>();
  for (const w of shuffle(pool, r)) {
    if (out.length === n) break;
    const k = apart ? apart(w) : '';
    if (out.some((o) => o.pic === w.pic) || (apart && seen.has(k))) continue;
    if (apart) seen.add(k);
    out.push(w);
  }
  return out;
}

function schema(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const four = distinct(SCHEME_POOL.filter((w) => w.syllables.length >= 2), 4, r, (w) => schemeOfWord(w).join('.'));
    const p = derange(four.length, r);
    const rest = distinct(SCHEME_POOL.filter((w) => !four.includes(w) && w.syllables.length <= 3), 3, r);
    return [
      { t: 'wscheme', heading: 'Spune numele imaginii. Unește imaginea cu schema cuvântului.', cards: four, schemes: p.map((i) => schemeOfWord(four[i])), answer: four.map((_, i) => p.indexOf(i)) },
      { t: 'piccards', heading: 'Desenează schema cuvântului: o linie pentru fiecare silabă, un punct pentru fiecare sunet.', mode: 'draw', cards: rest },
    ];
  }
  const pos = distinct(PICTURED_SPLIT.filter((w) => w.syllables.length >= 2 && w.syllables.length <= 4), 6, r)
    .map((w) => ({ ...w, target: Math.floor(r() * w.syllables.length) }))
    .filter((w) => taughtOk(w.syllables[w.target]) && w.syllables.indexOf(w.syllables[w.target]) === w.target && w.syllables.lastIndexOf(w.syllables[w.target]) === w.target);
  const counts = distinct(SCHEME_POOL.filter((w) => !pos.some((p) => p.word === w.word)), 4, r);
  return [
    { t: 'piccards', heading: 'Spune numele imaginii pe silabe. Colorează căsuța silabei scrise lângă imagine.', mode: 'pos', cards: pos },
    { t: 'piccards', heading: 'Câte silabe are cuvântul? Câte sunete? Scrie numerele.', mode: 'count', cards: counts },
  ];
}

// ───────────────────────── silcol — the syllables of the word ─────────────────────────

const ALL_SYL = Array.from(new Set(PICTURED_SPLIT.flatMap((w) => w.syllables)));

function silcol(r: Rand): Cls1bTask[] {
  const words = distinct(PICTURED_SPLIT.filter((w) => w.syllables.length >= 2 && w.syllables.length <= 3 && taughtOk(w.word)), 6, r);
  const cards = words.map((w) => {
    const traps = pick(ALL_SYL.filter((s) => !w.syllables.includes(s) && taughtOk(s) && letters(s).some((c) => w.word.includes(c))), w.syllables.length === 2 ? 2 : 2, r);
    return { ...w, chips: shuffle([...w.syllables, ...traps], r) };
  });
  return [
    { t: 'sylpick', heading: 'Spune numele imaginii. Colorează silabele care formează cuvântul.', cards },
    { t: 'write', heading: 'Scrie de mână trei dintre cuvintele găsite.', rows: 3, example: words.slice(0, 3).map((w) => w.word).join(', ') },
  ];
}

// ───────────────────────── compl — the letter that fits ─────────────────────────

const gapItems = (pool: readonly [string, string][], n: number, r: Rand) => pick(pool, n, r).map(([text, answer]) => ({ text, answer }));

function compl(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const i = pick(PICK_I.filter((x) => x[1] === 'î'), 5, r);
    const a = pick(PICK_I.filter((x) => x[1] === 'â'), 7, r);
    return [
      { t: 'gap', heading: 'Scrie î sau â. La începutul și la sfârșitul cuvântului: î. În interiorul cuvântului: â.', items: shuffle([...i, ...a], r).map(([text, answer]) => ({ text, answer })) },
      { t: 'write', heading: 'Scrie un cuvânt care începe cu î și un cuvânt care are â în interior.', rows: 2, example: 'înot, pâine' },
    ];
  }
  if (n === 2) {
    return [
      { t: 'gap', heading: 'Scrie b sau d. Spune cuvântul cu voce tare.', items: gapItems(PICK_BD, 12, r) },
      { t: 'write', heading: 'Scrie un cuvânt care începe cu b și unul care începe cu d.', rows: 1, example: 'balon, dop' },
    ];
  }
  return [
    { t: 'gap', heading: 'Scrie s sau ș.', items: gapItems(PICK_SS, 6, r) },
    { t: 'gap', heading: 'Scrie t sau ț.', items: gapItems(PICK_TT, 6, r) },
  ];
}

// ───────────────────────── transf — after the model ─────────────────────────

const ONE: Record<Gen, string> = { m: 'un', n: 'un', f: 'o' };
const TWO: Record<Gen, string> = { m: 'doi', n: 'două', f: 'două' };
const PLURAL_OF = new Map(PLURALS.map(([s, p]) => [s, p]));

function transf(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const ps = pick(PLURALS, 11, r);
    const [m, ...rest] = ps;
    return [
      { t: 'arrow', heading: 'Eu scriu unul, tu scrii mai multe. Scrie după model.', model: [`${ONE[m[2]]} ${m[0]}`, `${TWO[m[2]]} ${m[1]}`], items: rest.slice(0, 6).map(([s, p, g]) => ({ from: `${ONE[g]} ${s}`, to: `${TWO[g]} ${p}` })) },
      { t: 'arrow', heading: 'Acum invers: scrie unul.', items: rest.slice(6, 10).map(([s, p, g]) => ({ from: `${TWO[g]} ${p}`, to: `${ONE[g]} ${s}` })) },
    ];
  }
  if (n === 2) {
    const ds = pick(DIMINUTIVES, 7, r);
    const [m, ...rest] = ds;
    const circ = pick(DIMINUTIVES.filter((d) => PLURAL_OF.has(d[0]) && !ds.includes(d)), 3, r).map(([w, d]) => {
      const options = shuffle([d, PLURAL_OF.get(w)!, w], r);
      return { lead: w, options, answers: [options.indexOf(d)] };
    });
    return [
      { t: 'arrow', heading: 'Scrie cuvântul „mic”, după model.', model: [m[0], m[1]], items: rest.map(([w, d]) => ({ from: w, to: d })) },
      { t: 'circle', heading: 'Încercuiește cuvântul „mic” pentru fiecare cuvânt.', rows: circ },
    ];
  }
  const vs = pick(VERBS, 9, r);
  const noi = vs.slice(5, 9).map((v) => {
    const options = shuffle([v.noi, v.el, v.eu], r);
    return { lead: `Noi … (${v.inf})`, options, answers: [options.indexOf(v.noi)] };
  });
  return [
    { t: 'conj', heading: 'Scrie cuvântul potrivit pentru „tu” și pentru „el” sau „ea”.', items: vs.slice(0, 5).map((v) => ({ eu: v.eu, tu: v.tu, el: v.el })) },
    { t: 'circle', heading: 'Încercuiește cuvântul care se potrivește după „noi”.', rows: noi },
  ];
}

// ───────────────────────── insus — qualities ─────────────────────────

function insus(n: number, variant: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const set = QUALITY_SETS[(variant - 1) % QUALITY_SETS.length];
    const j = joined(shuffle(set, r).map(([pic, noun, adj]) => [{ pic, text: noun }, { text: adj }] as [Side, Side]), r);
    const rows = pick(QUALITY_ROWS, 3, r).map((q) => {
      const options = shuffle([...q.yes, ...q.no], r);
      return { lead: q.noun, pic: q.pic, options, answers: q.yes.map((y) => options.indexOf(y)).sort((a, b) => a - b) };
    });
    return [
      { t: 'join', heading: 'Unește fiecare lucru cu însușirea lui.', ...j },
      { t: 'circle', heading: 'Încercuiește cele două însușiri potrivite.', rows },
    ];
  }
  const rs = pick(RIDDLES, 6, r);
  const items = rs.slice(0, 4).map((x) => {
    const pics = shuffle([x.pic, ...x.others], r);
    return { text: x.text, pics, answer: pics.indexOf(x.pic), name: x.name };
  });
  return [
    { t: 'riddle', heading: 'Citește. Încercuiește imaginea a ceea ce este descris.', items },
    { t: 'qa', heading: 'Scrie două însușiri.', items: rs.slice(4, 6).map((x) => ({ q: `Cum este ${x.name}?`, rows: 1, example: x.text })) },
  ];
}

// ───────────────────────── omon — same form, other meaning ─────────────────────────

function omon(r: Rand): Cls1bTask[] {
  const items = pick(SAME_FORM, 3, r).map((x) => {
    const flip = r() < 0.5;
    const pics: [string, string] = flip ? [x.b[1], x.a[1]] : [x.a[1], x.b[1]];
    return { word: x.word, sentences: [x.a[0], x.b[0]] as [string, string], pics, answer: (flip ? ['b', 'a'] : ['a', 'b']) as ['a' | 'b', 'a' | 'b'] };
  });
  return [
    { t: 'twomean', heading: 'Același cuvânt, alt înțeles. Scrie a sau b sub imaginea potrivită.', items },
    { t: 'write', heading: `Scrie o propoziție cu cuvântul „${items[0].word}”.`, rows: 2, example: items[0].sentences[0] },
  ];
}

// ───────────────────────── intrus — the odd one out ─────────────────────────

const INTRUS_LETTERS = ['m', 'r', 'l', 's', 't', 'p', 'c', 'n', 'a', 'o'];

function intrus(r: Rand): Cls1bTask[] {
  const kinds = pick(KINDS_OF_THINGS, 4, r);
  const meaning = kinds.map((k) => {
    const other = pick(KINDS_OF_THINGS.filter((x) => x !== k), 1, r)[0];
    const odd = pick(other.words, 1, r)[0];
    const words = [...pick(k.words, 3, r), odd];
    const shown = shuffle(words, r);
    return { words: shown, answer: shown.indexOf(odd), why: `${odd} – nu face parte din grupa „${k.name}”` };
  });
  const l = pick(INTRUS_LETTERS, 1, r)[0];
  const ws = [...SPLIT_WORDS.keys()].filter((w) => /^[a-zăâîșț]{2,8}$/.test(w));
  const used = new Set<string>();
  const letter = Array.from({ length: 3 }, () => {
    const yes = pick(ws.filter((w) => w.includes(l) && !used.has(w)), 3, r);
    const no = pick(ws.filter((w) => !w.includes(l) && !used.has(w)), 1, r)[0];
    [...yes, no].forEach((w) => used.add(w));
    const shown = shuffle([...yes, no], r);
    return { words: shown, answer: shown.indexOf(no), why: `${no} – nu are litera „${l}”` };
  });
  return [
    { t: 'odd', heading: 'Taie cuvântul care nu se potrivește cu celelalte.', rows: meaning },
    { t: 'odd', heading: `Taie cuvântul care nu are litera „${l}”.`, rows: letter },
  ];
}

// ───────────────────────── joccuv — games with words ─────────────────────────

function joccuv(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const sw: [string, string, string][] = [];
    for (const x of shuffle(FIRST_SWAP, r)) if (sw.length < 6 && !sw.some((y) => y[0] === x[0] || y[2] === x[2])) sw.push(x);
    return [
      { t: 'arrow', heading: 'Schimbă prima literă cu cea din căsuță. Scrie cuvântul nou.', items: sw.map(([from, cue, to]) => ({ from, cue, to })) },
      { t: 'arrow', heading: 'Taie prima literă. Ce cuvânt a rămas?', items: pick(FIRST_DROP, 4, r).map(([from, to]) => ({ from, to })) },
    ];
  }
  const all = shuffle(SYLLABLE_ADD, r);
  const word = ([syl, base, front]: (typeof SYLLABLE_ADD)[number]) => (front ? `${syl}-${base}` : `${base}-${syl}`);
  const add = all.slice(5, 10);
  return [
    { t: 'arrow', heading: 'Taie silaba din căsuță. Ce cuvânt a rămas?', items: all.slice(0, 5).map((x) => ({ from: word(x), cue: x[0], to: x[1] })) },
    { t: 'arrow', heading: 'Adaugă o silabă din chenar, la început sau la sfârșit, ca să obții un cuvânt nou.', bank: shuffle(add.map((x) => x[0]), r), items: add.map((x) => ({ from: x[1], to: word(x).replace(/-/g, '') })) },
  ];
}

// ───────────────────────── propimg — the sentence and the picture ─────────────────────────

function propimg(n: number, r: Rand): Cls1bTask[] {
  if (n === 1) {
    const ps = pick(PICTURE_SENTENCES.filter(([, s]) => taughtOk(s)), 5, r);
    const j = joined(ps.map(([pic, s]) => [{ text: s }, { pic }] as [Side, Side]), r);
    return [
      { t: 'join', heading: 'Citește propoziția. Unește-o cu imaginea potrivită.', ...j },
      { t: 'write', heading: 'Scrie o propoziție despre una dintre imagini.', rows: 2, example: ps[0]?.[1] ?? '' },
    ];
  }
  const items = pick(PICTURE_WORDS.filter(([b, , w, a]) => taughtOk(`${b} ${w} ${a}`)), 6, r).map(([before, pic, word, after]) => ({ before, pic, word, after }));
  return [{ t: 'picsent', heading: 'Citește propoziția. Scrie cuvântul din imagine pe rând.', items }];
}

// ───────────────────────── raspuns — read and write ─────────────────────────

/** The texts of clasa I of „Citește și răspunde” (reading.ts, reading-more.ts). */
export const I_TEXTS: readonly ReadingText[] = [...TEXT_SETS.filter((_, i) => READING_LEVELS.text[i] === 'I'), ...MORE_TEXTS.I];

function raspuns(n: number, variant: number, r: Rand): Cls1bTask[] {
  const text = nth(I_TEXTS, `raspuns:${n}`, variant);
  const shown: Cls1bTask = { t: 'text', heading: 'Citește textul.', title: text.title, paras: [text.sentences.join(' ')], pic: text.picture };
  const withOptions = text.questions.filter((q) => q.options);
  if (n === 1) {
    return [shown, { t: 'qa', heading: 'Răspunde în scris la întrebări.', items: withOptions.slice(0, 3).map((q) => ({ q: q.q, rows: 1, example: q.options![q.answer] })) }];
  }
  if (n === 2) {
    const starts = pick(['Cine', 'Unde', 'Ce', 'Cum'], 2, r);
    const ex = (w: string) => text.questions.find((q) => q.q.startsWith(`${w} `))?.q ?? 'răspuns liber';
    const answer = withOptions[Math.floor(r() * withOptions.length)];
    return [
      shown,
      { t: 'qa', heading: 'Scrie două întrebări despre text.', items: starts.map((w) => ({ q: `O întrebare care începe cu „${w}”:`, rows: 1, example: ex(w) })) },
      { t: 'qa', heading: 'Răspunde în scris.', items: [{ q: answer.q, rows: 1, example: answer.options![answer.answer] }] },
    ];
  }
  return [shown, { t: 'star', heading: 'Steaua întrebărilor: scrie câte o întrebare despre text pentru fiecare colț.', words: [...QUESTION_WORDS] }];
}

// ───────────────────────── compun — sentences, a short story ─────────────────────────

function compun(n: number, variant: number, r: Rand): Cls1bTask[] {
  const th = nth(THEMES, `compun:${n}`, variant);
  if (n === 1) {
    return [
      { t: 'picbank', heading: 'Privește imaginile. Scrie trei propoziții. Folosește cuvintele din chenar.', pics: [...th.pics], bank: shuffle(th.bank, r), rows: 3, example: th.story.slice(1).join(' ') },
      { t: 'qa', heading: 'Continuă propozițiile.', items: th.starts.map((s) => ({ q: `${s} …`, rows: 1, example: 'răspuns liber' })) },
    ];
  }
  return [
    { t: 'picbank', heading: `Privește imaginile: ${th.name.toLocaleLowerCase('ro')}. Gândește-te la o întâmplare.`, pics: [...th.pics], bank: shuffle(th.bank, r), rows: 0, example: '' },
    {
      t: 'fields', heading: 'Scrie întâmplarea în 3–4 propoziții. Răspunde la întrebări, pe rând.',
      fields: [{ label: 'Titlul', rows: 1 }, { label: 'Cine?', rows: 1 }, { label: 'Unde? Când?', rows: 1 }, { label: 'Ce s-a întâmplat?', rows: 2 }, { label: 'Cum s-a terminat?', rows: 1 }],
      example: [th.name, ...th.story],
    },
  ];
}

// ───────────────────────── alineat — title, author, paragraph ─────────────────────────

function alineat(variant: number): Cls1bTask[] {
  const t = nth(TITLED_TEXTS, 'alineat:1', variant);
  return [
    { t: 'text', heading: 'Citește textul.', title: t.title, author: t.author, paras: t.paras },
    { t: 'qa', heading: 'Răspunde.', items: [{ q: 'Cine este autorul textului?', rows: 1, example: t.author }, { q: 'Câte alineate are textul?', rows: 0, example: String(t.paras.length) }] },
    {
      t: 'fields', heading: 'Copiază primul alineat. Scrie data în dreapta, sus, și titlul la mijloc.',
      fields: [{ label: 'Data', rows: 1 }, { label: 'Titlul', rows: 1 }, { label: 'Alineatul', rows: 2 }], example: ['data de azi', t.title, t.paras[0]],
    },
  ];
}

// ───────────────────────── dialog ─────────────────────────

function dialog(variant: number): Cls1bTask[] {
  const d = nth(DIALOGUES, 'dialog:1', variant);
  const last = d.lines[d.lines.length - 1][0];
  const next = (last === 0 ? 1 : 0) as 0 | 1;
  return [
    { t: 'dialog', heading: `„${d.title}”: citește dialogul. Scrie în bulele goale ce spune ${d.who[d.lines.find((l) => l[1] === null)![0]][1]}.`, who: d.who, lines: d.lines.map(([who, text, example]) => ({ who, text, example })) },
    { t: 'dialog', heading: 'Continuă dialogul: ce își mai spun? Scrie câte o replică pentru fiecare.', who: d.who, lines: [{ who: next, text: null, example: 'răspuns liber' }, { who: last, text: null, example: 'răspuns liber' }] },
  ];
}

// ───────────────────────── scrisf — the letter, the diary ─────────────────────────

function scrisf(n: number, variant: number, r: Rand): Cls1bTask[] {
  const kind = WRITINGS[n - 1];
  const pairs = shuffle(kind.models.flatMap((_, m) => kind.situations.map((_, s) => [m, s] as const)), rng(seedOf(`cls1b|scrisf:${n}|pairs`)));
  const [m, si] = pairs[(variant - 1) % pairs.length];
  const model = kind.models[m];
  const shown = derange(model.length, r);
  const sit = kind.situations[si];
  return [
    {
      t: 'parts', heading: `Părțile ${kind.name} s-au amestecat. Scrie în căsuțe numerele de la 1 la ${model.length}, în ordinea potrivită.`,
      parts: shown.map((k) => ({ text: model[k], label: kind.labels[k] })), answer: shown.map((k) => k + 1),
    },
    { t: 'card', heading: `Acum scrie tu, de mână. ${sit.text}`, situation: sit.text, bank: sit.bank, fields: kind.fields, example: sit.example },
  ];
}

// ───────────────────────── cpart — the book ─────────────────────────

export const BOOK_PARTS = ['coperta', 'titlul', 'autorul', 'ilustrația', 'pagina', 'numărul paginii'];

function cpart(variant: number, r: Rand): Cls1bTask[] {
  const [title, author, pic] = nth(BOOKS, 'cpart:1', variant);
  return [
    { t: 'book', heading: 'Scrie lângă fiecare număr partea cărții. Alege din chenar.', title, author, pic, marks: shuffle(BOOK_PARTS, r), bank: [...BOOK_PARTS].sort((a, b) => a.localeCompare(b, 'ro')) },
    {
      t: 'fields', heading: 'Fișa cititorului: scrie despre o carte citită de tine.',
      fields: [{ label: 'Titlul', rows: 1 }, { label: 'Autorul', rows: 1 }, { label: 'Personajele', rows: 1 }, { label: 'Ce mi-a plăcut', rows: 1 }, { label: 'Câte stele îi dai?', rows: 0, stars: true }],
      example: ['răspuns liber'],
    },
  ];
}

// ───────────────────────── sondaj — the investigation ─────────────────────────

function sondaj(variant: number): Cls1bTask[] {
  const s = nth(SURVEYS, 'sondaj:1', variant);
  return [
    { t: 'survey', heading: `Întreabă colegii: „${s.q}” Desenează câte o bulină pentru fiecare răspuns, apoi scrie totalul.`, q: s.q, options: s.options },
    { t: 'qa', heading: 'Ce ai aflat?', items: [{ q: 'Care răspuns a primit cele mai multe buline?', rows: 1, example: 'răspunsul cu totalul cel mai mare' }, { q: `Scrie o concluzie despre ${s.topic}: „Cei mai mulți copii …”`, rows: 1, example: 'Cei mai mulți copii au ales …' }] },
  ];
}

// ───────────────────────── proiect — my little book ─────────────────────────

function proiect(variant: number, r: Rand): Cls1bTask[] {
  const g = nth(PROJECT_GROUPS, 'proiect:1', variant);
  const choices = pick(g.animals, 4, r).map((a) => a[1]).join(', ');
  return [
    { t: 'steps', heading: `Proiect: cărticica mea cu ${g.name}. Pașii:`, steps: [`Alege un animal (de exemplu: ${choices}). Desenează-l în chenar.`, 'Scrie numele lui și ce știi despre el.', 'Fă la fel pe alte pagini, cu alte animale, apoi leagă paginile într-o cărticică.', 'Prezintă cărticica colegilor.'] },
    { t: 'drawbox', heading: 'Pagina cărticicii.', h: 32, label: 'Desenează animalul' },
    { t: 'fields', heading: 'Scrie despre animal.', fields: [{ label: 'Numele', rows: 1 }, { label: 'Ce știu despre el', rows: 2 }], example: ['răspuns liber'] },
    { t: 'self', heading: 'Cum am lucrat? Colorează fața potrivită.', items: ['Am desenat animalul.', 'Am scris numele și ce știu despre el.', 'Am prezentat cărticica.'] },
  ];
}

// ───────────────────────── the sheets ─────────────────────────

interface Def { title: string; instruction: string; help: string; note: string }

const SET_DEFS: Record<Exclude<Cls1bKind, 'citlit'>, Def[]> = {
  dictat: [
    { title: 'Dictare: cuvinte', instruction: 'Ascultă și scrie de mână.', help: 'Ascultă tot cuvântul, apoi scrie-l. Spune-l încet, pe silabe, în gând.', note: 'Pentru adult: dictați fiecare cuvânt de două ori, rar. Textul dictării e pe prima pagină, a adultului.' },
    { title: 'Dictare: propoziții', instruction: 'Ascultă și scrie de mână.', help: 'Propoziția începe cu literă mare și se termină cu un semn.', note: 'Pentru adult: citiți propoziția întreagă, apoi pe bucăți. Textul dictării e pe prima pagină, a adultului.' },
  ],
  tipmana: [
    { title: 'Cuvinte de tipar și de mână', instruction: 'Recunoaște cuvântul scris în două feluri.', help: 'Literele de tipar sunt ca în carte; literele de mână se leagă între ele.', note: 'Pentru adult: citiți împreună fiecare pereche după ce copilul a unit-o.' },
    { title: 'Cele patru forme ale literei', instruction: 'Litera mare și litera mică, de tipar și de mână.', help: 'Fiecare literă are patru forme: mare și mică, de tipar și de mână.', note: 'Pentru adult: arătați forma de mână în caietul copilului.' },
  ],
  schema: [
    { title: 'Schema cuvântului', instruction: 'Silabele și sunetele cuvântului.', help: 'Schema: o linie pentru fiecare silabă; sub ea, câte un punct pentru fiecare sunet.', note: 'Pentru adult: rostiți rar cuvântul, întâi pe silabe, apoi sunet cu sunet.' },
    { title: 'Locul silabei în cuvânt', instruction: 'Unde se aude silaba? Câte silabe, câte sunete?', help: 'Spune cuvântul pe silabe și bate din palme la fiecare.', note: 'Pentru adult: cuvântul nu e scris; copilul îl spune după imagine.' },
  ],
  silcol: [{ title: 'Silabele cuvântului', instruction: 'Găsește silabele care formează numele imaginii.', help: 'Unele silabe sunt în plus: nu fac parte din cuvânt.', note: 'Pentru adult: copilul citește cuvântul întreg, din silabele colorate.' }],
  compl: [
    { title: 'Scriem cu î sau cu â', instruction: 'Completează cuvintele cu î sau cu â.', help: 'î se scrie la începutul și la sfârșitul cuvântului; â, în interior.', note: 'Pentru adult: citiți cuvintele întregi după completare.' },
    { title: 'Scriem cu b sau cu d', instruction: 'Completează cuvintele cu b sau cu d.', help: 'b are burtica în dreapta, jos; d are burtica în stânga.', note: 'Pentru adult: rostiți clar cuvântul; copilul ascultă sunetul.' },
    { title: 'Scriem cu s sau ș, t sau ț', instruction: 'Completează cuvintele cu litera potrivită.', help: 'ș și ț au o virgulă dedesubt.', note: 'Pentru adult: spuneți cuvântul, copilul ascultă dacă se aude s sau ș, t sau ț.' },
  ],
  transf: [
    { title: 'Unul și mai multe', instruction: 'Scrie după model.', help: 'un pom – doi pomi; o casă – două case.', note: 'Pentru adult: spuneți voi primul cuvânt, copilul îl spune pe al doilea, apoi îl scrie.' },
    { title: 'Cuvântul „mic”', instruction: 'Scrie după model.', help: 'Un lucru mic: casă – căsuță; urs – ursuleț.', note: 'Pentru adult: unele cuvinte au mai multe forme „mici”; acceptați-le pe cele corecte.' },
    { title: 'Eu, tu, el, noi', instruction: 'Cuvântul se schimbă după cine face acțiunea.', help: 'eu cânt, tu cânți, el cântă, noi cântăm.', note: 'Pentru adult: spuneți propozițiile cu voce tare, ca să se audă forma potrivită.' },
  ],
  insus: [
    { title: 'Însușiri', instruction: 'Cum este fiecare lucru?', help: 'Însușirea spune cum este ceva: mierea este dulce.', note: 'Pentru adult: cereți copilului să spună propoziția întreagă: „Lămâia este acră.”' },
    { title: 'Ghicește după descriere', instruction: 'Citește descrierea și găsește ce este.', help: 'Descrierea spune cum arată și ce face lucrul.', note: 'Pentru adult: citiți descrierea împreună dacă e lungă pentru copil.' },
  ],
  omon: [{ title: 'Același cuvânt, alt înțeles', instruction: 'Un cuvânt poate avea două înțelesuri.', help: 'Citește propozițiile: înțelesul cuvântului se vede din propoziție.', note: 'Pentru adult: căutați împreună alte cuvinte cu două înțelesuri.' }],
  intrus: [{ title: 'Elimină intrusul', instruction: 'Găsește cuvântul care nu se potrivește.', help: 'Trei cuvinte se potrivesc între ele; al patrulea, nu.', note: 'Pentru adult: întrebați „De ce?”: copilul explică.' }],
  joccuv: [
    { title: 'Joc cu litere', instruction: 'Schimbă sau taie o literă și obții alt cuvânt.', help: 'cal – mal – val: o singură literă face alt cuvânt.', note: 'Pentru adult: citiți cu voce tare și cuvântul vechi, și cuvântul nou.' },
    { title: 'Joc cu silabe', instruction: 'Taie sau adaugă o silabă și obții alt cuvânt.', help: 'co-lac – lac: o silabă în minus; lac – co-lac: o silabă în plus.', note: 'Pentru adult: bateți din palme la fiecare silabă.' },
  ],
  propimg: [
    { title: 'Propoziția și imaginea', instruction: 'Citește și potrivește.', help: 'Citește toată propoziția, apoi caută imaginea.', note: 'Pentru adult: copilul citește cu voce tare propoziția aleasă.' },
    { title: 'Propoziții cu imagini', instruction: 'Citește propoziția cu imaginea în loc de cuvânt.', help: 'Spune numele imaginii și citește toată propoziția.', note: 'Pentru adult: cuvântul se scrie așa cum îl cere propoziția.' },
  ],
  raspuns: [
    { title: 'Citește și răspunde în scris', instruction: 'Citește textul, apoi scrie răspunsurile.', help: 'Răspunsul se găsește în text. Scrie cu literă mare la început.', note: 'Pentru adult: copilul poate răspunde întâi oral, apoi scrie.' },
    { title: 'Întrebări despre text', instruction: 'Citește textul și pune întrebări.', help: 'Întrebarea se termină cu semnul întrebării (?).', note: 'Pentru adult: lăsați copilul să vă pună întrebările lui și răspundeți.' },
    { title: 'Steaua întrebărilor', instruction: 'Citește textul și pune întrebări despre el.', help: 'Cine? Ce? Unde? Când? De ce? – fiecare întrebare începe cu acest cuvânt.', note: 'Pentru adult: răspundeți împreună la întrebările scrise.' },
  ],
  compun: [
    { title: 'Scriu propoziții', instruction: 'Scrie propoziții despre imagini.', help: 'Propoziția începe cu literă mare și se termină cu punct.', note: 'Pentru adult: copilul spune întâi propoziția, apoi o scrie.' },
    { title: 'Scriu o întâmplare', instruction: 'Scrie o întâmplare scurtă.', help: 'O întâmplare spune cine, unde, ce s-a întâmplat și cum s-a terminat.', note: 'Pentru adult: povestiți întâi oral întâmplarea împreună.' },
  ],
  alineat: [{ title: 'Titlul, autorul, alineatul', instruction: 'Află părțile unui text.', help: 'Titlul este sus, la mijloc. Autorul este cel care a scris textul. Alineatul începe mai în dreapta.', note: 'Pentru adult: arătați alineatele cu degetul: unde începe fiecare?' }],
  dialog: [{ title: 'Dialogul', instruction: 'Citește și completează dialogul.', help: 'În dialog vorbesc pe rând două persoane.', note: 'Pentru adult: citiți dialogul pe roluri, cu copilul.' }],
  scrisf: [
    { title: 'Scrisoarea', instruction: 'Citește modelul, apoi scrie-ți scrisoarea.', help: 'Scrisoarea are: locul și data, cui îi scriu, ce îi scriu, încheierea și semnătura.', note: 'Pentru adult: copilul își alege cuvintele din chenar sau pe ale lui.' },
    { title: 'Fila de jurnal', instruction: 'Citește modelul, apoi scrie pagina ta de jurnal.', help: 'Jurnalul are: data, titlul, ce s-a întâmplat, cum m-am simțit.', note: 'Pentru adult: jurnalul e al copilului; corectați doar dacă vă cere.' },
  ],
  cpart: [{ title: 'Cartea', instruction: 'Părțile cărții și fișa cititorului.', help: 'Pe copertă sunt titlul, autorul și o ilustrație.', note: 'Pentru adult: priviți împreună o carte adevărată și numiți părțile ei.' }],
  sondaj: [{ title: 'Investigația', instruction: 'Întreabă, numără și scrie ce ai aflat.', help: 'Pentru fiecare coleg întrebat, desenează o bulină.', note: 'Pentru adult: copilul poate întreba și familia, nu doar colegii.' }],
  proiect: [{ title: 'Proiect: cărticica mea', instruction: 'Fă o cărticică despre animale.', help: 'Fiecare pagină: un animal desenat, numele lui și ce știi despre el.', note: 'Pentru adult: tipăriți pagina de mai multe ori, pentru mai multe animale.' }],
};

function defOf(kind: Cls1bKind, arg: string): Def {
  if (kind === 'citlit') {
    const what = arg.length > 1 ? `grupul „${arg}”` : `litera „${arg}”`;
    return {
      title: `Citesc cu ${what}`,
      instruction: `Citește silabe, cuvinte și propoziții cu ${what}.`,
      help: 'Toate cuvintele sunt scrise doar cu literele învățate până acum.',
      note: 'Pentru adult: copilul citește de mai multe ori, întâi rar, apoi mai repede. Bifați ce a citit corect.',
    };
  }
  return SET_DEFS[kind][Number(arg) - 1];
}

function tasksOf(kind: Cls1bKind, arg: string, variant: number, r: Rand): Cls1bTask[] {
  const n = Number(arg);
  switch (kind) {
    case 'citlit': return citlit(arg, r);
    case 'dictat': return dictat(n, r);
    case 'tipmana': return tipmana(n, r);
    case 'schema': return schema(n, r);
    case 'silcol': return silcol(r);
    case 'compl': return compl(n, r);
    case 'transf': return transf(n, r);
    case 'insus': return insus(n, variant, r);
    case 'omon': return omon(r);
    case 'intrus': return intrus(r);
    case 'joccuv': return joccuv(n, r);
    case 'propimg': return propimg(n, r);
    case 'raspuns': return raspuns(n, variant, r);
    case 'compun': return compun(n, variant, r);
    case 'alineat': return alineat(variant);
    case 'dialog': return dialog(variant);
    case 'scrisf': return scrisf(n, variant, r);
    case 'cpart': return cpart(variant, r);
    case 'sondaj': return sondaj(variant);
    case 'proiect': return proiect(variant, r);
  }
}

/** The sheet of an item in a variant. */
export function cls1bSheet(item: string, variant = currentVariant()): Cls1bSheet {
  const kind = cls1bKindOf(item)!;
  const arg = cls1bArg(item)!;
  const r = rng(seedOf(vkey(`cls1b|${item}`, variant)));
  return { item, ...defOf(kind, arg), tasks: tasksOf(kind, arg, variant, r) };
}

export { PICTURED, capFirst };
