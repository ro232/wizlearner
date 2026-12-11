import type { LetterMode } from '@/types';
import { hasIcon } from '@/lib/hints/icons';
import { namedAlone } from '@/lib/hints/picture-words';
import { GROUP_LISTS, LETTER_LISTS } from '@/lib/curriculum/data/cuvinte';
import { PHONO_WORDS } from './phonology';
import { READ_PICTURES } from './reading';
import { groupOf, type LetterGroup } from './letter-groups';
import { lessonLetter } from './lesson';
import { lessonSyllables, lessonWords } from './lesson-text';
import { currentTaught, hasUnit } from './taught';
import { READ_WORDS } from './cls1b-words';
import { rng, seedOf, shuffle } from './page-kit';
import { vkey } from './variant';

/**
 * „Test scurt” after a letter (or a group of letters) is taught: what goes on the one page, without drawing it (the page
 * is letter-test-pages.ts). Modelled on the check at the end of a unit of the abecedar („Acum pot”): find the letter,
 * pictures whose name has it, write it alone, copy syllables and a word, read aloud.
 *
 * The pictures come only from the sets whose pictures were chosen to be named without hesitation (phonology.ts,
 * READ_PICTURES of reading.ts, a few more below), never from the hint icons at large, and never those a child names
 * otherwise (hints/picture-words.ts: the draw runs over all the pictured words, then skips these, so a test that never
 * showed one stays as it was). A letter that starts enough of
 * their names is tested at the start („începe cu M”); one that rarely starts a word (Ă, Â, E, N, Ț …) inside the word,
 * where it is heard as itself; a group anywhere in the word. When there are not three such pictures (Î, J, K, Q, W, X,
 * Y, gi, ghi) the task is the same with written words instead of pictures („Încercuiește cuvintele…”).
 *
 * Kept free of the page builders and of the games, so the curriculum mapping (sheet.ts) can ask which kind of picture
 * task a letter gets without carrying them.
 */

/** Pictures added for the test (each icon checked to read as this one word: a key, an eye, a window …). */
const EXTRA_PICTURES: Record<string, string> = { cheie: '🔑', ochi: '👁️', geam: '🪟', gheată: '🥾', ghem: '🧶', ceainic: '🫖', koala: '🐨' };
/**
 * Words of READ_PICTURES left out here: there the word is printed next to the picture, here the child names the picture
 * alone, and these have a second name as likely as the first (pom / copac, câine / cățel, ursuleț / urs, floare /
 * lalea, leopard / ghepard, calculator / laptop, lapte / pahar; „usturoi” is too close to „ceapă” in the icon set).
 */
const NOT_ALONE = new Set(['pom', 'câine', 'ursuleț', 'floare', 'leopard', 'calculator', 'lapte', 'usturoi']);

/** Every pictured word the draws run over, with its picture (those a child names otherwise among them). */
const PICTURED: ReadonlyMap<string, string> = (() => {
  const out = new Map<string, string>();
  for (const w of PHONO_WORDS) out.set(w.word, w.picture);
  for (const [w, p] of Object.entries(READ_PICTURES)) if (!out.has(w) && !NOT_ALONE.has(w)) out.set(w, p);
  for (const [w, p] of Object.entries(EXTRA_PICTURES)) if (!out.has(w)) out.set(w, p);
  for (const [w, p] of out) if (!hasIcon(p) || /[\s-]/.test(w)) out.delete(w);
  return out;
})();

/** Every word with a picture the test may show, with its picture. */
export const TEST_PICTURES: ReadonlyMap<string, string> = new Map([...PICTURED].filter(([w]) => namedAlone(w)));

const VOWELS = new Set([...'aăâeiîou']);
/** Letters that are the same sound (Â, Î) or the same sign with a mark: never the wrong picture of each other. */
const TWINS: Record<string, string[]> = { a: ['ă', 'â'], ă: ['a', 'â'], â: ['î', 'a', 'ă'], î: ['â', 'i'], i: ['î'], s: ['ș'], ș: ['s'], t: ['ț'], ț: ['t'] };

/**
 * Is the letter `l` (small) heard as itself at position `k` of `word`? Not in a group (the c, g, e, i, h of ce, chi …),
 * not in a diphthong (ea, oa, ie …), not as the short i at the end of a word (arici).
 */
export function heardAt(word: string, k: number, l: string): boolean {
  const ch = [...word];
  if (ch[k] !== l) return false;
  const prev = ch[k - 1] ?? '';
  const next = ch[k + 1] ?? '';
  if (VOWELS.has(l)) {
    if (VOWELS.has(prev) || VOWELS.has(next)) return false;
    if ((l === 'e' || l === 'i') && (prev === 'c' || prev === 'g' || (prev === 'h' && (ch[k - 2] === 'c' || ch[k - 2] === 'g')))) return false;
    if (l === 'i' && k === ch.length - 1) return false;
    return true;
  }
  if ((l === 'c' || l === 'g') && (next === 'e' || next === 'i' || next === 'h')) return false;
  if (l === 'h' && (prev === 'c' || prev === 'g')) return false;
  return true;
}

const heardAnywhere = (word: string, l: string) => [...word].some((_, k) => heardAt(word, k, l));

/** How the pictures (or words) task asks for the letter. */
export type TestPictureMode = 'start' | 'inside' | 'group' | 'words';

/** The key of a test: the group („che”) or the small letter („m”, „ă”); null for anything else. */
export function testKey(item: string): { key: string; group: LetterGroup | null } | null {
  const group = groupOf(item);
  if (group) return { key: group, group };
  const L = lessonLetter(item);
  return L ? { key: L.toLocaleLowerCase('ro'), group: null } : null;
}

/**
 * The words of a picture task: all the pictured words, in their order (the test's draw runs over them all and then skips
 * the words a child names otherwise); the kind of task counts only the pictures the test may show.
 */
interface Candidates { mode: TestPictureMode; yes: string[]; no: string[] }

/** The ready-made words of a letter or group (the lists of „Lecția literei”). */
const listOf = (k: { key: string; group: LetterGroup | null }): readonly string[] =>
  (k.group ? GROUP_LISTS.find((x) => x.id === k.key) : LETTER_LISTS.find((x) => x.id === k.key.toLocaleUpperCase('ro')))?.words ?? [];

const PICTURE_TARGETS = 3;
const PICTURE_COUNT = 6;

function candidates(item: string): Candidates | null {
  const k = testKey(item);
  if (!k) return null;
  const words = [...PICTURED.keys()];
  const twins = TWINS[k.key] ?? [];
  const enough = (yes: string[]) => yes.filter(namedAlone).length >= PICTURE_TARGETS;
  if (k.group) {
    const yes = words.filter((w) => w.includes(k.key));
    if (enough(yes)) return { mode: 'group', yes, no: words.filter((w) => !w.includes(k.key)) };
  } else {
    const l = k.key;
    // the wrong pictures never have the letter, nor its twin (the letter grid is where Ă and A are told apart)
    const clean = (w: string) => !w.includes(l) && !twins.some((t) => w.includes(t));
    const start = words.filter((w) => heardAt(w, 0, l));
    // a wrong picture of „starts with C” does not start with a C at all (no „ceas” among them)
    if (enough(start)) return { mode: 'start', yes: start, no: words.filter((w) => !w.startsWith(l) && !twins.some((t) => w.startsWith(t))) };
    const inside = words.filter((w) => heardAnywhere(w, l));
    if (enough(inside)) return { mode: 'inside', yes: inside, no: words.filter(clean) };
  }
  // too few pictures: written words, from the word lists of the lessons
  // the shortest of the list (Î has hardly any short word: înot, împărat, then înotător …), at most five to draw from
  const word = (w: string, n: number) => /^\p{L}+$/u.test(w) && [...w].length <= n;
  const yes = lessonWords(listOf(k)).filter((w) => word(w, 9) && w.includes(k.key)).slice(0, 5);
  const others = LETTER_LISTS.filter((x) => !x.inside).flatMap((x) => x.words);
  const no = Array.from(new Set(others.filter((w) => word(w, 6) && !w.includes(k.key) && !twins.some((t) => w.includes(t)))));
  return { mode: 'words', yes, no };
}

/** The kind of picture task a letter or group gets (the same for every variant). */
export function testPictureMode(item: string): TestPictureMode | null {
  return candidates(item)?.mode ?? null;
}

export interface TestChoice {
  word: string;
  /** The picture (emoji key of the icon set); unset in the words mode. */
  picture?: string;
  correct: boolean;
}

export interface LetterTestData {
  /** The group („che”) or the small letter („m”). */
  key: string;
  group: boolean;
  mode: TestPictureMode;
  /** Six pictures (or words), three of them with the letter. */
  choices: TestChoice[];
  /**
   * „Scrie silabele și cuvântul”: the syllables, then the word (small letters; the page writes them in the mode of the
   * sheet). A letter without syllables (Q, W, X, Y) copies two words.
   */
  copySyllables: string[];
  copyWords: string[];
  /** „Citește”: two syllables and a word, or three words. */
  readSyllables: string[];
  readWords: string[];
}

/**
 * The content of the test for a letter or group, for one variant: the same variant always gives the same test, and
 * „Altă variantă” other pictures, syllables and words. `allowed` keeps out what the plan does not write (free plan).
 */
export function letterTestData(item: string, variant: number, allowed: (text: string) => boolean = () => true): LetterTestData | null {
  const k = testKey(item);
  const c = candidates(item);
  if (!k || !c) return null;
  const rand = rng(seedOf(vkey(`test:${k.key}`, variant)));
  // pictures: drawn from all the pictured words, then those a child names otherwise skipped (written words are all kept)
  const shown = (drawn: string[]) => (c.mode === 'words' ? drawn : drawn.filter(namedAlone));
  const yes = shown(shuffle(c.yes, rand)).slice(0, PICTURE_TARGETS);
  const no = shown(shuffle(c.no, rand)).slice(0, PICTURE_COUNT - yes.length);
  const choices = shuffle([...yes.map((word) => ({ word, correct: true })), ...no.map((word) => ({ word, correct: false }))], rand)
    .map((x) => (c.mode === 'words' ? x : { ...x, picture: TEST_PICTURES.get(x.word)! }));

  // syllables: copy two or three, read two others (a group with only two has them read again, in the other order);
  // the plain ones first (ma, me, mi, mo, mu), then those with ă and â
  const plain = (x: string) => !/[ăâ]/.test(x.slice(1));
  // only those with the group itself: the lesson of ce reads ci too, its test does not
  const all = lessonSyllables(item).filter((x) => allowed(x) && x.includes(k.key));
  const syll = [...shuffle(all.filter(plain), rand), ...shuffle(all.filter((x) => !plain(x)), rand)];
  const copyN = syll.length >= 5 ? 3 : Math.min(2, syll.length);
  const copySyllables = syll.slice(0, copyN);
  const rest = syll.slice(copyN);
  const readSyllables = (rest.length >= 2 ? rest : [...syll].reverse()).slice(0, 2);
  // words: short ones of the lesson list, with the letter (or group) in them
  // „Doar literele învățate” (taught.ts): the lists of the lessons have hardly a word of the first letters, so the reading
  // words (cls1b-words.ts) with the letter come after them (only with the setting on: every other test stays as it was)
  const extra = currentTaught() ? READ_WORDS.map((x) => x.replace(/-/g, '')).filter((w) => hasUnit(w, k.key)) : [];
  const pool = Array.from(new Set([...lessonWords(listOf(k)), ...extra])).filter((w) => /^\p{L}+$/u.test(w) && w.includes(k.key) && allowed(w));
  const short = pool.filter((w) => [...w].length <= 5);
  const picks = shuffle((short.length >= 3 ? short : pool).slice(0, 6), rand);
  const words = syll.length ? 1 : 2;
  const copyWords = picks.slice(0, words);
  const left = picks.slice(words);
  // a short list (Q: quiz, quad, squash) reads again what was copied rather than fewer than two
  const readN = syll.length ? 1 : 3;
  const readWords = (left.length >= Math.min(2, readN) ? left : [...picks].reverse()).slice(0, readN);
  return { key: k.key, group: !!k.group, mode: c.mode, choices, copySyllables, copyWords, readSyllables, readWords };
}

/** The letter or group as the test names it in the sheet's letter mode: „M”, „m”, „M și m”, „che”, „CHE”. */
export function testShown(item: string, mode: LetterMode, cursive: boolean): string {
  const k = testKey(item);
  if (!k) return item;
  if (k.group) return mode === 'uppercase' && !cursive ? k.key.toLocaleUpperCase('ro') : k.key;
  const L = k.key.toLocaleUpperCase('ro');
  return mode === 'uppercase' ? L : mode === 'lowercase' ? k.key : `${L} și ${k.key}`;
}
