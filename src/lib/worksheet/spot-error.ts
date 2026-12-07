/**
 * „Găsește greșeala” (more-pages.ts draws it): each word has one wrong letter — a letter children mix up
 * with it (b/d, p/b, m/n, u/n, a/o, e/a, ș/s, ț/t, ă/a, î/i) — and the child circles it, then writes the
 * word right on the writing row under it. With „doar unele”, some words are written right: the child
 * marks them with a tick.
 *
 * The words: clasa pregătitoare reads short words without diphthongs, hiatus or letter groups (as on the
 * word work, words.ts CP_WORDS) — the sheet is for its second semester, when all the letters are known;
 * clasa I words of up to seven letters, clasa a II-a longer ones. A picture goes with every word that has
 * one (reading.ts namingPicture), so the child knows which word is meant.
 *
 * The wrong word is never a word: not one of the app's words (words.ts KNOWN_WORDS), nor one of the
 * everyday words listed below (REAL_WORDS: „peste” from „pește”, „scoală” from „școală”, „cocos” from
 * „cocoș”), nor a form of the word itself. The last letter is never changed when it is a vowel („casa”,
 * „mere”: the article and the plural are words), î is written only at the start of a word, and a letter
 * is changed only into one of its own pairs.
 *
 * Every draw is seeded by the item and the sheet's variant („Altă variantă”, variant.ts).
 * Checked by src/lib/__tests__/more-sets.test.ts.
 */
import { LETTER_LISTS, THEME_LISTS, GROUP_LISTS } from '@/lib/curriculum/data/cuvinte';
import { namingPicture } from './reading';
import { CP_WORDS, I_WORDS, II_WORDS, KNOWN_WORDS } from './words';
import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { MORE_LEVELS, type MoreLevel } from './more-sets';

/** The letters each letter is mixed up with (small letters). */
export const CONFUSED: Readonly<Record<string, readonly string[]>> = {
  b: ['d', 'p'], d: ['b'], p: ['b'],
  m: ['n'], n: ['m', 'u'], u: ['n'],
  a: ['o', 'e', 'ă'], o: ['a'], e: ['a'], ă: ['a'],
  ș: ['s'], s: ['ș'], ț: ['t'], t: ['ț'],
  î: ['i'], i: ['î'],
};

/**
 * Everyday words a change of one letter could make (checked by hand against every change the sheet can
 * draw, see the test „no wrong word is a word”): never printed as a mistake.
 */
export const REAL_WORDS: ReadonlySet<string> = new Set([
  'peste', 'scoală', 'cocos', 'paște', 'ceată', 'față', 'fetă', 'fotă', 'ninge', 'nare', 'mere', 'more', 'mor', 'naș', 'nână', 'mană',
  'bac', 'bat', 'bară', 'car', 'cart', 'cat', 'cel', 'col', 'cep', 'dens', 'gen', 'glod', 'iad', 'iez', 'loc', 'par', 'parc', 'parcă',
  'pet', 'pot', 'prad', 'rată', 'roc', 'sară', 'sere', 'set', 'șort', 'tară', 'var', 'văl', 'vol', 'zer', 'zor', 'alp', 'alpină', 'brună',
  'punic', 'creță', 'verbe', 'patime', 'capac', 'vânată', 'țep',
]);

/** Diphthongs, hiatus and letter groups: not read in clasa pregătitoare yet (as words.ts CP_WORDS). */
const NOT_CP = /(ea|ia|ie|io|iu|oa|ua|uă|ai|ei|oi|ui|au|eu|ou|âi|ăi|ău|îi|ii|ce|ci|ge|gi|ch|gh)/;
/** Words of the lists that are not for this sheet: names of things from another language, two words. */
const LEFT_OUT = new Set(['hotel', 'om de zăpadă', 'yo-yo', 'koala', 'kiwi', 'karate', 'kimono', 'ketchup', 'karaoke', 'quiz', 'squash', 'quad', 'weekend', 'windsurf', 'wok', 'wigwam', 'bowling', 'hobby', 'rugby', 'yoga', 'iglu', 'taxi', 'pix', 'mixer', 'boxă', 'jaguar', 'hamster']);

const ROMANIAN = /^[a-zăâîșț]+$/;
const letters = (w: string) => [...w].length;

/** Every word of the lists the sheet may use, once, pictured words first. */
const ALL_WORDS: readonly string[] = Array.from(new Set([
  ...CP_WORDS, ...I_WORDS, ...II_WORDS,
  ...[...LETTER_LISTS, ...THEME_LISTS, ...GROUP_LISTS].flatMap((l) => l.words),
])).filter((w) => ROMANIAN.test(w) && !LEFT_OUT.has(w));

/** The words of a class: CP short and plain; clasa I up to 7 letters; clasa a II-a 6–10 letters. */
export function levelWords(level: MoreLevel): string[] {
  if (level === 'CP') return ALL_WORDS.filter((w) => letters(w) >= 3 && letters(w) <= 6 && !NOT_CP.test(w));
  if (level === 'I') return ALL_WORDS.filter((w) => letters(w) >= 3 && letters(w) <= 7);
  return ALL_WORDS.filter((w) => letters(w) >= 6 && letters(w) <= 10);
}

/** Whether a word, written with one letter changed, would be a word. */
const ALL_SET: ReadonlySet<string> = new Set(ALL_WORDS);

export function isRealWord(text: string): boolean {
  return KNOWN_WORDS.has(text) || REAL_WORDS.has(text) || ALL_SET.has(text);
}

export interface Mistake {
  /** Where the letter is changed (in letters). */
  at: number;
  /** The letter written instead. */
  wrong: string;
}

/**
 * The changes a word allows, optionally only of `letter` (small): the letter has a pair, the last letter is
 * not a vowel, î only at the start (and i only changed into î there), the result is not a word.
 */
const MISTAKES = new Map<string, Mistake[]>();

export function mistakesOf(word: string, letter?: string): Mistake[] {
  const key = `${word}|${letter ?? ''}`;
  const known = MISTAKES.get(key);
  if (known) return known;
  const found = findMistakes(word, letter);
  MISTAKES.set(key, found);
  return found;
}

function findMistakes(word: string, letter?: string): Mistake[] {
  const ls = [...word];
  const last = ls.length - 1;
  const out: Mistake[] = [];
  ls.forEach((ch, i) => {
    if (letter && ch !== letter) return;
    if (i === last && /[aăâeiîou]/.test(ch)) return;
    for (const wrong of CONFUSED[ch] ?? []) {
      if (wrong === 'î' && i !== 0) continue;
      // two same letters side by side read as a slip of the pen, not as a mix-up
      if (ls[i - 1] === wrong || ls[i + 1] === wrong) continue;
      const text = [...ls.slice(0, i), wrong, ...ls.slice(i + 1)].join('');
      if (!isRealWord(text)) out.push({ at: i, wrong });
    }
  });
  return out;
}

/**
 * The changes of „o literă”: the letter written as its pair („munte” → „nunte” for M); for a word without such a change, its
 * pair written as the letter („inel” → „înel” for Î, „înot” → „inot” for I) — the mix-up is about that letter both ways.
 */
export function letterMistakes(word: string, letter: string): Mistake[] {
  const own = mistakesOf(word, letter);
  return own.length ? own : mistakesOf(word).filter((m) => m.wrong === letter);
}

/** The word with its mistake. */
export function applyMistake(word: string, m: Mistake): string {
  const ls = [...word];
  ls[m.at] = m.wrong;
  return ls.join('');
}

export interface ErrItem {
  word: string;
  /** null: the word is written right (only with „doar unele”). */
  mistake: Mistake | null;
  /** The word as printed. */
  shown: string;
}

/** Words per page: eight in clasa pregătitoare (four rows of two), ten from clasa I (five rows). */
export const ERR_COUNT: Record<MoreLevel, number> = { CP: 8, I: 10, II: 10 };

/** With „doar unele”: how many words are right (never the first, which is the example). */
export const ERR_RIGHT: Record<MoreLevel, number> = { CP: 3, I: 4, II: 4 };

/** The class of „o literă” on a sheet: the sheet's class (grădiniță counts as clasa pregătitoare), clasa I when none. */
export function letterLevel(curriculumLevel: string | undefined): MoreLevel {
  if (curriculumLevel === 'presc' || curriculumLevel === 'CP') return 'CP';
  if (curriculumLevel === 'II' || curriculumLevel === 'III' || curriculumLevel === 'IV') return 'II';
  return 'I';
}

/**
 * The words of a sheet: `count` words (fewer only when the letter has fewer words), pictured words first,
 * each with one change (of `letter` when given) — or none for the right words of „doar unele”.
 */
function errDraw(key: string, level: MoreLevel, allWrong: boolean, letter: string | undefined, variant: number): ErrItem[] {
  const rand = rng(seedOf(vkey(key, variant)));
  const count = ERR_COUNT[level];
  const own = levelWords(level);
  const options = (w: string) => (letter ? letterMistakes(w, letter) : mistakesOf(w));
  const direct = (w: string) => (letter ? mistakesOf(w, letter).length > 0 : true);
  const fits = (w: string) => options(w).length > 0;
  // the words in tiers, pictured words first in each: „o literă” takes the words where the letter itself is changed, then the
  // ones where its pair becomes the letter, then the same from the other classes (up to 9 letters) when the class has too few
  // the other classes' words: up to 7 letters in clasa pregătitoare (print letters take more room), else up to 9
  const short = ALL_WORDS.filter((w) => letters(w) <= (level === 'CP' ? 7 : 9));
  const tiers = letter
    ? [own.filter((w) => direct(w) && fits(w)), own.filter((w) => !direct(w) && fits(w)), short.filter((w) => direct(w) && fits(w)), short.filter((w) => !direct(w) && fits(w))]
    : [own.filter(fits)];
  const words: string[] = [];
  for (const tier of tiers) {
    const fresh = tier.filter((w) => !words.includes(w));
    for (const w of [...shuffle(fresh.filter((x) => namingPicture(x)), rand), ...shuffle(fresh.filter((x) => !namingPicture(x)), rand)]) {
      if (words.length < count) words.push(w);
    }
  }
  const ordered = shuffle(words, rand);
  // „doar unele”: the words written right, never the example; with „o literă”, words that have the letter
  const canBeRight = ordered.map((_, i) => i).slice(1).filter((i) => !letter || [...ordered[i]].includes(letter));
  const right = allWrong ? new Set<number>() : new Set(shuffle(canBeRight, rand).slice(0, Math.min(ERR_RIGHT[level], ordered.length - 2)));
  return ordered.map((word, i) => {
    if (right.has(i)) return { word, mistake: null, shown: word };
    const list = options(word);
    const mistake = list[Math.floor(rand() * list.length)];
    return { word, mistake, shown: applyMistake(word, mistake) };
  });
}

/** The words of a „mixt” set, for the sheet's variant. */
export function errLayout(n: number, variant = currentVariant()): ErrItem[] {
  const level = MORE_LEVELS.err[n - 1] as MoreLevel;
  return errDraw(`err:${n}`, level, n % 2 === 1, undefined, variant);
}

/** The words of an „o literă” sheet, for the class and the sheet's variant. */
export function errLetterLayout(letter: string, all: boolean, level: MoreLevel, variant = currentVariant()): ErrItem[] {
  return errDraw(`errl:${all ? 't' : 'u'}:${letter}:${level}`, level, all, letter.toLocaleLowerCase('ro'), variant);
}
