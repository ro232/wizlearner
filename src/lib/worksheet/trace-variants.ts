import type { Tier, WorksheetConfig } from '@/types';
import type { DrawOp, Glyph, Pt, Seg } from '@/lib/glyphs/types';
import { getGlyph, hintFor, type LetterHint } from '@/lib/glyphs/data';
import { buildGlyph } from '@/lib/glyphs/geometry';
import { renderGlyph } from '@/lib/glyphs/render';
import { patternGlyph, type PatternId } from '@/lib/glyphs/patterns';
import { iconOps, hasIcon } from '@/lib/hints/icons';
import { shownWithWord } from '@/lib/hints/picture-words';
import { GROUP_LISTS, LETTER_LISTS } from '@/lib/curriculum/data/cuvinte';
import { isItemAllowed } from '@/lib/access';
import { TEST_PICTURES } from './letter-test';
import { LOOKALIKES, LOWER_LOOKALIKES, diacriticTwins } from './activities';
import { GROUP_HINTS, lessonCase, lessonSyllables } from './lesson-text';
import { groupOf } from './letter-groups';
import { lessonLetter } from './lesson';
import { TRACE_PAIRS } from './fun';
import { rng, seedOf, shuffle } from './page-kit';
import { variantOf } from './variant';
import { CELL_PAD, buildTraceRow, copyStyle, guideOps, itemOps, itemWidth, modelStyle, type RowGeometry, type RowStyle } from './rows';
import { SQUARE, SQUARE_MODES, condenseGlyph, type DigitSquares, type SquareGrid } from './digit-squares';
import type { RowItem } from './layout';

/**
 * „Altă variantă” of the tracing sheets: „Litere de trasat”, „Cifre de trasat”, „Forme de trasat”, „Exerciții grafice”.
 *
 * Variant 1 is the sheet as it always was. Every other variant keeps the pages exactly as the settings made them (the
 * same items, as many rows on each page, the same letter size, ruling, level, arrows, left hand, background, squares)
 * and changes what the rows of each item hold. The item keeps a row on every page it has, before any word or row to
 * find it in (only its graphic elements may come before it):
 * - letters, grădiniță (and a sheet without a class): rows of the graphic elements the letter is made of (linii, zigzag,
 *   cercuri …) before it; with „Imagini lângă litere”, another picture beside the letter on each row; without the
 *   pictures (as every sheet starts), a row where the letter is found among letters that look like it („Încercuiește
 *   litera A.”), so a sheet that has no picture to change still has other variants;
 * - letters, clasa pregătitoare and clasa I (handwriting): a row of the letter's syllables and rows of short words with
 *   it (at the start, inside or at the end of the word), from the ready-made lists of the letter
 *   (curriculum/data/cuvinte.ts) and the pictured words of the letter test (letter-test.ts TEST_PICTURES); with
 *   „Imagini lângă litere”, other pictures beside the letter and the picture of each word;
 * - digits and numbers: a group of pictures to count before the model (in a row, as on a die, in pairs, by fives, in
 *   a ten-frame), and a row where the number is found among others („Încercuiește cifra 3.”);
 * - shapes: a picture of a thing of that shape (minge, cort, ușă …), rows of the shape small (between the middle line and
 *   the baseline, as the small letters) and, at grădiniță, a row of its graphic elements;
 * - graphic elements: the same stroke in another size or spacing, from one picture to another (the pairs of „Urmărește
 *   linia”, fun.ts TRACE_PAIRS: the bee to the flower).
 * Which variant gets which rows is counted, not drawn at random, so variants 2… of a sheet are all different sheets
 * until every combination has been shown. A page whose new rows would no longer fit gets its rows back.
 * A letter that has one row on its page, without the pictures, has nothing to change: a sheet of such rows only has no
 * other variant, and the generator hides the button (trace-variant-check.ts).
 * „Lecția literei” keeps its own variants (layout.ts lessonRows): the next words of its list, and from the third variant
 * on its syllables in another order (lessonWordOffset, lessonSyllableTurn).
 */

type Hint = LetterHint;
type Kind = 'presc' | 'school' | 'numbers' | 'shapes' | 'prewrite';

/** The ways a group of pictures to count is laid out. */
export type CountStyle = 'line' | 'dice' | 'pairs' | 'five' | 'frame';
/** The forms of a graphic element: as always, smaller (between the middle line and the baseline), wider apart, the other way. */
export type PathForm = 'base' | 'small' | 'wide' | 'alt';

/** A row trace-variants.ts draws itself (`find`: the numbers, or the letters, among which the target is found). */
export type VariantRow =
  | { kind: 'count'; n: number; icon: string; style: CountStyle }
  | { kind: 'find'; numbers: string[]; target: string }
  | { kind: 'path'; pattern: PatternId; form: PathForm; pair: [string, string] };

/** What the page builder (layout.ts) lends the variants: the room of a page and how it makes its rows. */
export interface VaryContext {
  config: WorksheetConfig;
  tier: Tier;
  cursive: boolean;
  /** „Lecția literei”: left as it is (its words change from one variant to the next). */
  lesson: boolean;
  /** The digits are on the squares of the math notebook (digit-squares.ts). */
  grid: boolean;
  /** Height of the rows' area of a page, and between two rows (mm; rows on the squares count 1 each). */
  room: number;
  rowGap: number;
  heightOf: (row: RowItem) => number;
  /** A word row as the sheet writes its words (case, print or handwriting), with its picture. */
  wordRow: (word: string, picture?: string) => RowItem | null;
  /** A line of text (syllables) as one row. */
  lineRow: (text: string) => RowItem | null;
  /** Every letter of the text is usable on the plan. */
  allowed: (text: string) => boolean;
}

// ───────────────────────── letters: pictures, words, syllables, graphic elements ─────────────────────────

const VOWELS = new Set([...'aăâeiîou']);

/**
 * Is the small letter `l` heard as itself at position `k` of `word`? Not in a group (the c, g, e, i, h of ce, chi …),
 * not in a diphthong (ea, oa, ie …), not as the short i at the end of a word (arici). The rule of letter-test.ts.
 */
function heardAt(word: string, k: number, l: string): boolean {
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

type Place = 'start' | 'inside' | 'end';

/** Where the letter (or group) is first heard in the word; null when it is not. */
function placeOf(word: string, key: string, group: boolean): Place | null {
  const n = [...word].length;
  if (group) {
    const at = word.indexOf(key);
    if (at < 0) return null;
    return at === 0 ? 'start' : at + key.length === word.length ? 'end' : 'inside';
  }
  const at = [...word].findIndex((_, k) => heardAt(word, k, key));
  if (at < 0) return null;
  if (at === 0) return 'start';
  return [...word].some((_, k) => k === n - 1 && heardAt(word, k, key)) ? 'end' : 'inside';
}

/** The pictured words a child names without hesitating (one word, no hyphen). */
const PICTURED: [string, string][] = [...TEST_PICTURES].filter(([w, p]) => /^\p{L}+$/u.test(w) && hasIcon(p) && shownWithWord(w));
const PICTURE_OF = new Map(PICTURED);

/** The letter (small) or group of a letter item; null for anything else. */
function letterKey(item: string): { key: string; group: boolean; upper: string } | null {
  const g = groupOf(item);
  if (g) return { key: g, group: true, upper: g };
  const L = lessonLetter(item);
  return L ? { key: L.toLocaleLowerCase('ro'), group: false, upper: L } : null;
}

/**
 * The pictures beside the letter: pictured words that start with it; a letter that starts few of them (Ă, Â, E, N, Ț …)
 * also those where it is heard inside the word, the word printed under the picture showing where.
 */
function letterHints(item: string): Hint[] {
  const k = letterKey(item);
  if (!k) return [];
  const start: Hint[] = [];
  const inside: Hint[] = [];
  for (const [word, emoji] of PICTURED) {
    const place = placeOf(word, k.key, k.group);
    if (place === 'start') start.push({ word, emoji });
    else if (place) inside.push({ word, emoji });
  }
  const pool = start.length >= 3 ? start : [...start, ...inside];
  return shuffle(pool, rng(seedOf(`trace-hints:${k.key}`)));
}

interface PoolWord { word: string; picture?: string; place: Place }

/**
 * The words of the word rows: the ready-made list of the letter (or group) and the pictured words with it, short ones;
 * only the pictured ones when there are enough (the picture beside the word helps the child read it). At clasa
 * pregătitoare a word of a letter has no group of letters (ce, chi, ghe …: taught later on their own).
 */
function letterWords(item: string, school: 'cp' | 'hand', allowed: (t: string) => boolean): PoolWord[] {
  const k = letterKey(item);
  if (!k) return [];
  const list = k.group ? GROUP_LISTS.find((x) => x.id === k.key)?.words ?? [] : LETTER_LISTS.find((x) => x.id === k.upper)?.words ?? [];
  const seen = new Set<string>();
  const out: PoolWord[] = [];
  const max = school === 'cp' ? 6 : 8;
  for (const word of [...list, ...PICTURED.map(([w]) => w)]) {
    if (seen.has(word) || !/^\p{L}+$/u.test(word) || [...word].length > max || !allowed(word)) continue;
    if (school === 'cp' && !k.group && /[cg]h?[ei]/.test(word)) continue;
    seen.add(word);
    // the letter heard as itself: not the c of „ceas” (the group ce, taught apart), not the i of „iarbă”
    const place = placeOf(word, k.key, k.group);
    if (!place) continue;
    const picture = PICTURE_OF.get(word);
    out.push({ word, place, ...(picture ? { picture } : {}) });
  }
  const pictured = out.filter((w) => w.picture);
  return shuffle(pictured.length >= 3 ? pictured : out, rng(seedOf(`trace-words:${k.key}`)));
}

/**
 * The graphic elements a capital is made of, as the pre-writing rows the generator has (glyphs/patterns.ts): straight
 * lines, slanted lines, zigzag, arches, cups, circles. A row of them before the letter readies the hand for it.
 */
const LETTER_WARMS: Record<string, PatternId[]> = {
  A: ['slant', 'zigzag', 'horizontal'], Ă: ['zigzag', 'cups', 'horizontal'], Â: ['zigzag', 'slant', 'horizontal'], B: ['vertical', 'waves'],
  C: ['circles', 'cups'], D: ['vertical', 'circles'], E: ['vertical', 'horizontal'], F: ['vertical', 'horizontal'], G: ['circles', 'horizontal'],
  H: ['vertical', 'horizontal'], I: ['vertical', 'horizontal'], Î: ['vertical', 'zigzag'], J: ['vertical', 'cups'], K: ['vertical', 'slant', 'zigzag'],
  L: ['vertical', 'horizontal'], M: ['vertical', 'zigzag'], N: ['vertical', 'slant', 'zigzag'], O: ['circles', 'waves'], P: ['vertical', 'circles'],
  Q: ['circles', 'slant'], R: ['vertical', 'circles', 'slant'], S: ['waves', 'cups'], Ș: ['waves', 'cups'], T: ['vertical', 'horizontal'],
  Ț: ['vertical', 'horizontal'], U: ['cups', 'vertical'], V: ['zigzag', 'slant'], W: ['zigzag', 'slant'], X: ['slant', 'zigzag'],
  Y: ['slant', 'vertical', 'zigzag'], Z: ['horizontal', 'slant', 'zigzag'],
};

/** … and those of a small print letter, on a sheet of small letters (b: a stick and a round, m: two arches …). */
const SMALL_WARMS: Record<string, PatternId[]> = {
  a: ['circles', 'vertical'], ă: ['circles', 'cups'], â: ['circles', 'zigzag'], b: ['vertical', 'circles'], c: ['circles', 'cups'], d: ['circles', 'vertical'],
  e: ['loops', 'circles'], f: ['vertical', 'horizontal'], g: ['circles', 'cups'], h: ['vertical', 'waves'], i: ['vertical', 'slant'], î: ['vertical', 'zigzag'],
  j: ['vertical', 'cups'], k: ['vertical', 'slant'], l: ['vertical', 'horizontal'], m: ['waves', 'vertical'], n: ['waves', 'vertical'], o: ['circles', 'waves'],
  p: ['vertical', 'circles'], q: ['circles', 'vertical'], r: ['vertical', 'waves'], s: ['waves', 'cups'], ș: ['waves', 'cups'], t: ['vertical', 'horizontal'],
  ț: ['vertical', 'horizontal'], u: ['cups', 'vertical'], v: ['zigzag', 'slant'], w: ['zigzag', 'slant'], x: ['slant', 'zigzag'], y: ['slant', 'zigzag'],
  z: ['horizontal', 'zigzag'],
};

/** The graphic elements of a letter item: of the capital („A”, „Aa”), or of the small letter alone („a”). */
function warmsOf(item: string, k: { key: string; upper: string }): PatternId[] {
  const small = [...item].length === 1 && item === item.toLocaleLowerCase('ro') && item !== item.toLocaleUpperCase('ro');
  return (small ? SMALL_WARMS[k.key] : LETTER_WARMS[k.upper]) ?? [];
}

/** Signs drawn the same in print: a capital I is never among the letters around a small l, nor the other way (letter-test-pages.ts). */
const SAME_SIGN: Record<string, string> = { I: 'l', l: 'I' };
const ANY_LETTERS = [...'ABCDEFGHIJKLMNOPRSTUVZ'];

/**
 * The forms of a letter item to find on a row of print letters: „A”, „a”, or both for „Aa”. Null for anything else
 * (a group of letters has its words, and is taught at school).
 */
function findForms(item: string): string[] | null {
  const ch = [...item];
  if (ch.length < 1 || ch.length > 2 || groupOf(item) || !ch.every((c) => /^\p{L}$/u.test(c) && !!getGlyph(c))) return null;
  return ch.length === 2 && ch[0].toLocaleLowerCase('ro') !== ch[1] ? null : ch;
}

/**
 * The letters among which the child finds the letter: mostly those that look like it (as „Găsește litera”,
 * activities.ts), in the case of the forms looked for, of the sheet's alphabet and plan. Never the same letter in the
 * other case, a sign drawn the same, or the letter with another diacritic (A among Ă and Â is not a mistake of looking
 * at five).
 */
function letterLookAlikes(forms: string[], ok: (x: string) => boolean): string[] {
  const l = forms[0].toLocaleLowerCase('ro');
  const L = l.toLocaleUpperCase('ro');
  const twins = new Set(diacriticTwins(L).flatMap((x) => [x, x.toLocaleLowerCase('ro')]));
  const fits = (x: string) => x.toLocaleLowerCase('ro') !== l && !twins.has(x) && !forms.some((t) => SAME_SIGN[t] === x) && !!getGlyph(x) && ok(x);
  const up = LOOKALIKES[L] ?? [];
  const low = LOWER_LOOKALIKES[l] ?? up.map((x) => x.toLocaleLowerCase('ro'));
  const any = shuffle(ANY_LETTERS, rng(seedOf(`trace-find-others:${l}`)));
  return forms.flatMap((form) => {
    const small = form === l && l !== L;
    const near = (small ? low : up).filter(fits).slice(0, 4);
    // two letters that do not look like it (as in the grid of „Găsește litera”), more when few look like it
    const rest = any.map((x) => (small ? x.toLocaleLowerCase('ro') : x)).filter((x) => fits(x) && !near.includes(x)).slice(0, Math.max(2, 5 - near.length));
    return [...near, ...rest];
  });
}

// ───────────────────────── shapes ─────────────────────────

/** Things of each shape, each picture read at once as that thing (the words of the pictured lists where they have one). */
export const SHAPE_PICTURES: Record<string, Hint[]> = {
  circle: [{ word: 'minge', emoji: '⚽' }, { word: 'ceas', emoji: '🕒' }, { word: 'monedă', emoji: '🪙' }, { word: 'biscuit', emoji: '🍪' }],
  square: [{ word: 'cadou', emoji: '🎁' }, { word: 'geam', emoji: '🪟' }, { word: 'zar', emoji: '🎲' }],
  triangle: [{ word: 'cort', emoji: '⛺' }, { word: 'echer', emoji: '📐' }, { word: 'brad', emoji: '🎄' }, { word: 'munte', emoji: '⛰️' }],
  rectangle: [{ word: 'ușă', emoji: '🚪' }, { word: 'telefon', emoji: '📱' }, { word: 'televizor', emoji: '📺' }, { word: 'cărămidă', emoji: '🧱' }, { word: 'ciocolată', emoji: '🍫' }],
  oval: [{ word: 'ou', emoji: '🥚' }, { word: 'lămâie', emoji: '🍋' }, { word: 'cartof', emoji: '🥔' }],
  diamond: [{ word: 'zmeu', emoji: '🪁' }],
  star: [{ word: 'stea', emoji: '⭐' }],
  heart: [{ word: 'inimă', emoji: '❤️' }],
  hexagon: [],
  pentagon: [{ word: 'casă', emoji: '🏠' }],
};

const SHAPE_WARMS: Record<string, PatternId[]> = {
  circle: ['circles', 'loops'], oval: ['circles', 'loops'], square: ['vertical', 'horizontal'], rectangle: ['horizontal', 'vertical'],
  triangle: ['slant', 'zigzag'], diamond: ['zigzag', 'slant'], star: ['zigzag', 'slant'], heart: ['waves', 'zigzag'],
  hexagon: ['zigzag', 'vertical'], pentagon: ['zigzag', 'horizontal'],
};

/** A shape at half size, standing on the baseline under the middle line (as the small letters do). */
function smallGlyph(g: Glyph): Glyph {
  const p = (q: Pt): Pt => ({ x: q.x * 0.5, y: 50 + q.y * 0.5 });
  const seg = (sg: Seg): Seg => (sg.kind === 'L' ? { kind: 'L', p: p(sg.p) } : { kind: 'C', c1: p(sg.c1), c2: p(sg.c2), p: p(sg.p) });
  return {
    ...g,
    key: `${g.key}:mic`,
    strokes: g.strokes.map((st) => ({ ...st, subpaths: st.subpaths.map((sp) => ({ start: p(sp.start), segs: sp.segs.map(seg) })) })),
    width: g.width * 0.5,
    bbox: { minX: g.bbox.minX * 0.5, minY: 50 + g.bbox.minY * 0.5, maxX: g.bbox.maxX * 0.5, maxY: 50 + g.bbox.maxY * 0.5 },
  };
}

// ───────────────────────── digits and numbers ─────────────────────────

/** The pictures to count (as „Numără și scrie”, activities.ts): one kind in a group, a clear outline each. */
export const COUNT_ICONS = ['🍎', '🍐', '🎈', '🐱', '🐻', '🦋', '🐟', '🚗', '🌷', '🍓', '🐝', '⭐', '🥕', '🐶', '🦆', '☀️'].filter(hasIcon);

/** The groups of pictures that show n (0–20) at a glance. */
export function countStyles(n: number): CountStyle[] {
  const out: CountStyle[] = [];
  if (n >= 1 && n <= 5) out.push('line');
  if (n >= 1 && n <= 6) out.push('dice');
  if (n >= 2 && n <= 10) out.push('pairs');
  // nothing to count: the empty frames of ten and of five
  if ((n >= 6 && n <= 20) || n === 0) out.push('five');
  if (n >= 0 && n <= 20) out.push('frame');
  return out;
}

const DICE: Record<number, [number, number][]> = {
  1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]],
};

/** Where the n pictures of a group go: columns and rows of cells, the cell of each picture, and whether the cells are drawn. */
export function countCells(n: number, style: CountStyle): { cols: number; rows: number; at: [number, number][]; boxes: boolean } {
  const range = (k: number) => Array.from({ length: k }, (_, i) => i);
  switch (style) {
    case 'line':
      return { cols: n, rows: 1, at: range(n).map((i) => [i, 0]), boxes: false };
    case 'dice':
      return { cols: n === 1 ? 1 : 3, rows: n === 1 ? 1 : 3, at: n === 1 ? [[0, 0]] : DICE[n], boxes: false };
    case 'pairs':
      return { cols: Math.ceil(n / 2), rows: 2, at: range(n).map((i) => [Math.floor(i / 2), i % 2]), boxes: false };
    case 'five':
      if (n === 0) return { cols: 5, rows: 1, at: [], boxes: true };
      return { cols: Math.min(n, 5), rows: Math.ceil(n / 5), at: range(n).map((i) => [i % 5, Math.floor(i / 5)]), boxes: false };
    case 'frame':
      return { cols: 5, rows: 2 * Math.max(1, Math.ceil(n / 10)), at: range(n).map((i) => [i % 5, Math.floor(i / 5)]), boxes: true };
  }
}

/** Digits a child mixes up with each digit (by shape). */
const LOOK_ALIKE: Record<string, string[]> = {
  '0': ['8', '6', '9', '3'], '1': ['7', '4', '2'], '2': ['5', '7', '3'], '3': ['8', '5', '2'], '4': ['1', '7', '9'],
  '5': ['2', '6', '3', '8'], '6': ['9', '0', '5', '8'], '7': ['1', '2', '4'], '8': ['3', '0', '6', '9'], '9': ['6', '0', '8', '4'],
};

/** The numbers among which the child finds `target`: look-alikes, the digits the other way round, the neighbours. */
function lookAlikes(target: string, ok: (x: string) => boolean): string[] {
  const n = Number(target);
  const cands = target.length === 1
    ? LOOK_ALIKE[target] ?? []
    : [[...target].reverse().join(''), String(n + 1), String(n - 1), String(n + 10), String(n - 10), target.slice(1), target.slice(0, -1)];
  const out = [...new Set(cands)].filter((x) => x !== target && /^(0|[1-9]\d{0,2})$/.test(x) && ok(x));
  // too few on the free plan (0–5): any other number of the plan
  for (let d = 0; out.length < 3 && d <= 20; d++) if (String(d) !== target && ok(String(d)) && !out.includes(String(d))) out.push(String(d));
  return out;
}

/**
 * Twelve numbers to circle in, `target` once in each three, so the row shows it at least twice however much of it fits.
 * Several forms to find (the capital and the small letter of „Aa”) take turns, one in each three.
 */
function findSequence(target: string | string[], others: string[], rand: () => number): string[] {
  const targets = typeof target === 'string' ? [target] : target;
  const out: string[] = [];
  let last = '';
  for (let b = 0; b < 4; b++) {
    const at = Math.floor(rand() * 3);
    for (let i = 0; i < 3; i++) {
      if (i === at) out.push(targets[b % targets.length]);
      else {
        const pool = others.filter((x) => x !== last);
        out.push((pool.length ? pool : others)[Math.floor(rand() * (pool.length ? pool.length : others.length))]);
      }
      last = out[out.length - 1];
    }
  }
  return out;
}

// ───────────────────────── graphic elements: forms ─────────────────────────

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** The forms of each element: the same stroke family, about as hard. */
const PATH_FORMS: Record<PatternId, PathForm[]> = {
  vertical: ['base', 'small', 'wide'], horizontal: ['base', 'alt', 'small'], slant: ['base', 'alt', 'small'], zigzag: ['base', 'small', 'wide'],
  waves: ['base', 'small', 'wide'], cups: ['base', 'small', 'wide'], loops: ['base', 'small', 'wide'], circles: ['base', 'small', 'wide'],
  castle: ['base', 'small', 'wide'],
};

const BASE_PERIOD: Record<PatternId, number> = { vertical: 50, horizontal: 100, slant: 44, zigzag: 60, waves: 60, cups: 60, loops: 80, circles: 100, castle: 80 };

/** Glyph units of one period of a form. */
export function formPeriod(id: PatternId, form: PathForm): number {
  if (form === 'base' || (form === 'alt' && id === 'slant')) return BASE_PERIOD[id];
  if (id === 'horizontal') return form === 'alt' ? 90 : 60;
  if (form === 'small') return id === 'circles' ? 56 : id === 'loops' ? 50 : id === 'castle' ? 60 : id === 'slant' ? 30 : 40;
  return id === 'circles' ? 130 : id === 'loops' ? 110 : id === 'castle' ? 110 : id === 'vertical' ? 72 : 90;
}

/** The element in a form, `periods` periods long (the base form is the generator's own, glyphs/patterns.ts). */
export function formGlyph(id: PatternId, form: PathForm, periods: number): Glyph {
  if (form === 'base') return patternGlyph(id, periods);
  const P = formPeriod(id, form);
  const n = Math.max(1, Math.round(periods));
  const W = P * n;
  const strokes: string[] = [];
  const arrows: (number | number[] | null | undefined)[] = [];
  const few = (k: number) => Array.from({ length: Math.min(n, 3) }, (_, i) => (i + k) / Math.min(n, 3));
  switch (id) {
    case 'vertical':
      // short strokes from the middle line down, or full strokes further apart
      for (let i = 0; i < n; i++) strokes.push(`M ${f(i * P + P / 2)} ${form === 'small' ? 50 : 0} L ${f(i * P + P / 2)} 100`);
      break;
    case 'horizontal':
      // separate strokes on the middle line, or short ones under it
      for (let i = 0; i < n; i++) {
        const y = form === 'alt' ? 50 : 75;
        const len = form === 'alt' ? 70 : 40;
        strokes.push(`M ${f(i * P + 10)} ${y} L ${f(i * P + 10 + len)} ${y}`);
        arrows.push(0.5);
      }
      break;
    case 'slant':
      // the other way (\), or half as tall
      for (let i = 0; i < n; i++) {
        const x = i * P + 6;
        strokes.push(form === 'alt' ? `M ${f(x)} 0 L ${f(x + 30)} 100` : `M ${f(x + 15)} 50 L ${f(x)} 100`);
      }
      break;
    case 'zigzag': {
      const top = form === 'small' ? 50 : 0;
      let d = 'M 0 100';
      for (let i = 0; i < n; i++) d += ` L ${f(i * P + P / 2)} ${top} L ${f((i + 1) * P)} 100`;
      strokes.push(d);
      break;
    }
    case 'waves': {
      const h = form === 'small' ? 50 : 100;
      let d = '';
      for (let i = 0; i < n; i++) d += ` A ${f(i * P + P / 2)} 100 ${f(P / 2)} ${h} 180 360`;
      strokes.push(d.trim());
      arrows.push(few(0.5));
      break;
    }
    case 'cups': {
      const small = form === 'small';
      let d = '';
      for (let i = 0; i < n; i++) d += ` A ${f(i * P + P / 2)} ${small ? 50 : 0} ${f(P / 2)} ${small ? 50 : 100} 180 0`;
      strokes.push(d.trim());
      arrows.push(few(0.5));
      break;
    }
    case 'loops': {
      const R = form === 'small' ? 18 : 30;
      const cy = form === 'small' ? 80 : 60;
      const pts: string[] = [];
      const steps = 36;
      for (let k = 0; k <= n * steps; k++) {
        const t = (k / steps) * Math.PI * 2;
        pts.push(`${k === 0 ? 'M' : 'L'} ${f((t / (Math.PI * 2)) * P - R * Math.sin(t) + R)} ${f(cy - R * Math.cos(t))}`);
      }
      strokes.push(pts.join(' '));
      arrows.push(few(0.35));
      break;
    }
    case 'circles':
      for (let i = 0; i < n; i++) {
        const cx = i * P + P / 2;
        strokes.push(form === 'small' ? `A ${f(cx)} 74 22 24 -90 -450` : `A ${f(cx)} 50 44 48 -90 -450`);
        arrows.push(0.25);
      }
      break;
    case 'castle': {
      const top = form === 'small' ? 50 : 15;
      let d = 'M 0 100';
      for (let i = 0; i < n; i++) {
        const x = i * P;
        d += ` L ${f(x)} ${top} L ${f(x + P / 2)} ${top} L ${f(x + P / 2)} 100 L ${f(x + P)} 100`;
      }
      strokes.push(d);
      break;
    }
  }
  return buildGlyph(`pattern:${id}:${form}:${n}`, { strokes, width: W, arrows: arrows.length ? arrows : undefined });
}

// ───────────────────────── the plan of an item ─────────────────────────

/**
 * The rows of an item on a page of four, in order (longer pages repeat them, shorter ones take their start):
 * I the item itself, a b c a row of its first, second, third graphic element, S its syllables, W a word with it,
 * s the shape small, F the number to find.
 */
const BASE_TEMPLATES: Record<Kind, string[]> = {
  presc: ['IIII', 'aIII', 'bIII', 'cIII', 'aIaI', 'aIbI', 'bIaI', 'bIbI', 'abII', 'baII', 'aaII', 'bbII', 'aIcI', 'cIaI', 'acII'],
  school: ['IIII', 'IISW', 'ISWW', 'IIWW', 'IWIW', 'ISIW', 'IIIW', 'IIIS', 'IWWW', 'IWSW', 'ISWI'],
  numbers: ['IIII', 'IIFI', 'IIIF', 'IFII'],
  shapes: ['IIII', 'IsIs', 'IIss', 'IIIs', 'IsII', 'IIsI', 'aIII', 'aIsI', 'aIIs', 'bIII', 'bIsI', 'bIIs'],
  prewrite: ['IIII'],
};

/**
 * … and, on a letter sheet without the pictures beside the letters (grădiniță), the plans with a row to find the letter
 * in. They come after the plans above, so the variants such a sheet already had stay the sheets they were.
 */
const LETTER_FIND_TEMPLATES = ['IIFI', 'IIIF', 'IFII', 'aIFI', 'bIFI', 'aIIF', 'bIIF'];

const WARM = 'abc';

/** A plan is a sheet: the item first (or after its graphic elements), never ending on a graphic element. */
function validPlan(t: string): boolean {
  const first = t.indexOf('I');
  if (first < 0 || /[a-c]$/.test(t)) return false;
  return ![...t.slice(0, first)].some((ch) => !WARM.includes(ch));
}

interface ItemSpec {
  kind: Kind;
  item: string;
  /** Pictures that take turns beside the item (letters, shapes). */
  hints: Hint[];
  /** The item's own row differs from the first variant's (another picture, a group to count, a path between pictures). */
  itemChanges: boolean;
  warms: PatternId[];
  syllables: string[];
  words: PoolWord[];
  find: boolean;
  small: Glyph | null;
}

function specOf(item: string, row: RowItem, ctx: VaryContext): ItemSpec {
  const { config, tier } = ctx;
  const cat = config.category;
  const base: ItemSpec = { kind: 'prewrite', item, hints: [], itemChanges: false, warms: [], syllables: [], words: [], find: false, small: null };
  const warmsOn = (list: PatternId[]) => list.filter((p) => isItemAllowed(p, 'prewrite', tier));
  if (cat === 'prewrite') return { ...base, kind: 'prewrite', itemChanges: true };
  if (cat === 'numbers') {
    const n = Number(item);
    return { ...base, kind: 'numbers', itemChanges: !ctx.grid && n <= 20, find: true };
  }
  if (cat === 'shapes') {
    const hints = SHAPE_PICTURES[item] ?? [];
    const presc = config.curriculumLevel === 'presc' || !config.curriculumLevel;
    return {
      ...base, kind: 'shapes', hints, itemChanges: hints.length > 0,
      warms: presc ? warmsOn(SHAPE_WARMS[item] ?? []) : [],
      small: row.glyphs.length === 1 ? smallGlyph(row.glyphs[0]) : null,
    };
  }
  // letters
  const ro = config.alphabet === 'ro';
  const k = letterKey(item);
  const school = ro && !!k && (ctx.cursive || k.group || (!!config.curriculumLevel && config.curriculumLevel !== 'presc'));
  const own = k?.group ? GROUP_HINTS[k.key as keyof typeof GROUP_HINTS] : hintFor(item, config.alphabet === 'ro' ? 'ro' : 'en');
  const pool = ro && config.showLetterIcons ? letterHints(item) : [];
  const hints = pool.length === 1 && pool[0].word === own?.word ? [] : pool;
  const spec: ItemSpec = { ...base, kind: school ? 'school' : 'presc', hints, itemChanges: hints.length > 0 };
  // without the pictures a letter of grădiniță is also found among others (print letters; handwriting is of the school)
  if (!school) return { ...spec, warms: k && !k.group ? warmsOn(warmsOf(item, k)) : [], find: !config.showLetterIcons && !ctx.cursive && !!findForms(item) };
  const syllables = lessonSyllables(item).filter((x) => ctx.allowed(x));
  const words = letterWords(item, ctx.cursive ? 'hand' : 'cp', ctx.allowed).map((w) => (config.showLetterIcons ? w : { word: w.word, place: w.place }));
  return { ...spec, syllables, words };
}

/** The plans an item can have on a page where it has m rows, in a fixed order of its own. */
function plansOf(spec: ItemSpec, m: number): string[] {
  if (m < 1) return [];
  const make = (t: string) => (m <= t.length ? t.slice(0, m) : t.repeat(Math.ceil(m / t.length)).slice(0, m));
  const usable = (t: string) => [...t].every((ch) =>
    ch === 'I' ? true
      : WARM.includes(ch) ? WARM.indexOf(ch) < spec.warms.length
        : ch === 'S' ? spec.syllables.length > 0
          : ch === 'W' ? spec.words.length > 0
            : ch === 's' ? !!spec.small
              : ch === 'F' ? spec.find : false);
  const fits = (t: string) => validPlan(t) && usable(t) && (spec.itemChanges || /[^I]/.test(t));
  const plans = shuffle([...new Set(BASE_TEMPLATES[spec.kind].map(make))].filter(fits), rng(seedOf(`trace-plan:${spec.kind}:${spec.item}:${m}`)));
  if (spec.kind !== 'presc' || !spec.find) return plans;
  const more = [...new Set(LETTER_FIND_TEMPLATES.map(make))].filter((t) => fits(t) && !plans.includes(t));
  return [...plans, ...shuffle(more, rng(seedOf(`trace-plan-find:${spec.item}:${m}`)))];
}

// ───────────────────────── the pages ─────────────────────────

const TRACED = new Set(['letters', 'numbers', 'shapes', 'prewrite']);

/** A row of the item itself (not a word, an empty row after one, or a row a variant made). */
function isItemRow(row: RowItem, category: string): boolean {
  if (row.word || row.blank || row.drawn) return false;
  return category === 'prewrite' ? !!row.pattern : row.glyphs.length > 0 && !row.pattern;
}

/** „Lecția literei”: the next words of the list for another variant, each variant starting on another word while it can. */
export function lessonWordOffset(variant: number, perSheet: number, words: number): number {
  if (words <= 0) return 0;
  const step = Math.max(1, perSheet);
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const cycle = words / gcd(step, words);
  return ((variant - 1) * step + Math.floor((variant - 1) / cycle)) % words;
}

/**
 * „Lecția literei”: where its syllables start. Variants 1 and 2 keep the order they always had (a saved lesson of the
 * second variant prints as it did); from the third on they start one further each time, so a page whose words all went
 * over to the next page (a long word in handwriting is written once, across the row) still differs from the others.
 */
export function lessonSyllableTurn(variant: number, syllables: number): number {
  return variant < 3 || syllables < 2 ? 0 : (variant - 2) % syllables;
}

/**
 * Another variant of a tracing sheet, page by page (the pages as layout.ts split and filled them): the rows of each
 * item take the variant's plan, in place, so every page keeps its rows. Variant 1 is left as it is.
 */
export function varyTracePages(pages: RowItem[][], ctx: VaryContext): void {
  const { config } = ctx;
  const variant = variantOf(config);
  // „Lecția literei” has its own variants: the next words of its list (layout.ts lessonRows, lessonWordOffset)
  if (variant === 1 || ctx.lesson || !TRACED.has(config.category)) return;
  const idx = variant - 2;
  const specs = new Map<string, ItemSpec>();
  // turns of the pictures, words and paths of each item over the whole sheet, so a second page goes on with the next ones
  const turns = new Map<string, { item: number; word: number; find: number }>();
  let pathTurn = 0;
  pages.forEach((page) => {
    const before = page.slice();
    const slots = new Map<string, number[]>();
    page.forEach((row, i) => {
      if (!isItemRow(row, config.category)) return;
      const at = slots.get(row.item) ?? [];
      at.push(i);
      slots.set(row.item, at);
    });
    for (const [item, at] of slots) {
      const first = before[at[0]];
      const spec = specs.get(item) ?? specOf(item, first, ctx);
      specs.set(item, spec);
      const plans = plansOf(spec, at.length);
      if (!plans.length) continue;
      const { r, q } = pick(plans.map((t) => periodOf(t, spec, Number(item))), idx);
      const c = r + q;
      const plan = plans[r];
      const turn = turns.get(item) ?? { item: 0, word: 0, find: 0 };
      turns.set(item, turn);
      [...plan].forEach((role, j) => {
        const row = before[at[j]];
        const made = makeRow(role, plan, row, spec, c, turn, ctx, () => pathTurn++);
        if (made) page[at[j]] = made;
      });
    }
    fitBack(page, before, ctx);
  });
}

/**
 * How many different contents a plan has before they come back: the most of its rows' (the pictures of the item's row,
 * the syllables, the words, the numbers to find); a plan of graphic elements and small shapes has one.
 */
function periodOf(plan: string, spec: ItemSpec, n: number): number {
  const of = (role: string): number => {
    if (role === 'I') {
      if (spec.kind === 'prewrite') return TRACE_PAIRS.length;
      if (spec.kind === 'numbers') return !spec.itemChanges ? 1 : n === 0 ? countStyles(0).length : COUNT_ICONS.length;
      return Math.max(1, spec.hints.length);
    }
    if (role === 'S') return spec.syllables.length;
    if (role === 'W') return spec.words.length;
    if (role === 'F') return FIND_DRAWS;
    return 1;
  };
  return Math.max(1, ...[...plan].map(of));
}

/** Different rows of numbers to find a plan is given before they come back. */
const FIND_DRAWS = 40;

/**
 * Which plan and which turn of its contents a variant gets: every plan once, then every plan with another content while
 * it has one, and so on, so no two variants are the same sheet until every combination has been shown.
 */
function pick(periods: number[], idx: number): { r: number; q: number } {
  const total = periods.reduce((a, b) => a + b, 0);
  let i = idx % total;
  for (let q = 0; ; q++) {
    const open = periods.flatMap((p, r) => (p > q ? [r] : []));
    if (i < open.length) return { r: open[i], q };
    i -= open.length;
  }
}

/**
 * The words of the variant, starting on another one each turn: taken in turn from those with the letter at the start,
 * inside and at the end of the word, so the place of the letter changes from one variant to the next.
 */
function wordsOfVariant(spec: ItemSpec, c: number): PoolWord[] {
  const byPlace = (['start', 'inside', 'end'] as Place[]).map((p) => spec.words.filter((w) => w.place === p));
  const order: PoolWord[] = [];
  for (let i = 0; order.length < spec.words.length; i++) for (const list of byPlace) if (list[i]) order.push(list[i]);
  const shift = order.length ? c % order.length : 0;
  return [...order.slice(shift), ...order.slice(0, shift)];
}

function makeRow(role: string, plan: string, row: RowItem, spec: ItemSpec, c: number, turn: { item: number; word: number; find: number }, ctx: VaryContext, nextPath: () => number): RowItem | null {
  const { config } = ctx;
  if (role === 'I') {
    const k = turn.item++;
    if (spec.kind === 'prewrite') {
      if (!row.pattern) return null;
      const forms = PATH_FORMS[row.pattern];
      const pair = TRACE_PAIRS[(c + nextPath()) % TRACE_PAIRS.length];
      return { ...row, drawn: { kind: 'path', pattern: row.pattern, form: forms[(c + k) % forms.length], pair } };
    }
    if (spec.kind === 'numbers') {
      const n = Number(row.item);
      if (ctx.grid || n > 20) return null;
      const styles = countStyles(n);
      return { ...row, drawn: { kind: 'count', n, icon: COUNT_ICONS[(c + k) % COUNT_ICONS.length], style: styles[(c + k) % styles.length] } };
    }
    if (!spec.hints.length) return null;
    return { ...row, hint: spec.hints[(c + k) % spec.hints.length] };
  }
  if (WARM.includes(role)) {
    const pattern = spec.warms[WARM.indexOf(role)];
    return pattern ? { item: pattern, glyphs: [], pattern } : null;
  }
  if (role === 's') return spec.small ? { item: row.item, glyphs: [spec.small] } : null;
  if (role === 'S') {
    const syl = spec.syllables;
    if (!syl.length) return null;
    const n = Math.min(5, syl.length);
    const start = c % syl.length;
    const text = Array.from({ length: n }, (_, i) => syl[(start + i) % syl.length]).join(' ');
    return ctx.lineRow(lessonCase(text, config.letterMode === 'uppercase' && !ctx.cursive ? 'uppercase' : 'lowercase'));
  }
  if (role === 'W') {
    const words = wordsOfVariant(spec, c);
    if (!words.length) return null;
    const w = words[turn.word++ % words.length];
    return ctx.wordRow(w.word, w.picture);
  }
  if (role === 'F' && spec.kind !== 'numbers') {
    const forms = findForms(row.item);
    if (!forms) return null;
    const en = config.alphabet !== 'ro';
    const ok = (x: string) => isItemAllowed(x, 'letters', ctx.tier) && !(en && /[ăâîșț]/i.test(x));
    const others = letterLookAlikes(forms, ok);
    if (!others.length) return null;
    const letters = findSequence(forms, others, rng(seedOf(`trace-find-letter:${row.item}:${c}:${plan}:${turn.find++}`)));
    const title = forms.length > 1 ? `Încercuiește literele ${forms[0]} și ${forms[1]}.` : `Încercuiește litera ${forms[0]}.`;
    return { item: row.item, glyphs: row.glyphs, title, drawn: { kind: 'find', numbers: letters, target: forms[0] } };
  }
  if (role === 'F') {
    const target = row.item;
    const ok = (x: string) => isItemAllowed(x, 'numbers', ctx.tier);
    const numbers = findSequence(target, lookAlikes(target, ok), rng(seedOf(`trace-find:${target}:${c}:${plan}:${turn.find++}`)));
    const title = `Încercuiește ${target.length === 1 ? 'cifra' : 'numărul'} ${target}.`;
    return { item: target, glyphs: row.glyphs, title, drawn: { kind: 'find', numbers, target } };
  }
  return null;
}

/** A page whose new rows are taller than the room: the rows the variant made give their place back, from the last one. */
function fitBack(page: RowItem[], before: RowItem[], ctx: VaryContext): void {
  const total = () => page.reduce((a, r) => a + ctx.heightOf(r), 0) + ctx.rowGap * Math.max(0, page.length - 1);
  for (let i = page.length - 1; i >= 0 && total() > ctx.room + 1e-6; i--) {
    if (page[i] !== before[i] && ctx.heightOf(page[i]) > ctx.heightOf(before[i]) - 1e-9) page[i] = before[i];
  }
}

// ───────────────────────── drawing ─────────────────────────

/** A row trace-variants.ts made, on its ruling (`st.s` is the row's scale). */
export function drawVariantRow(ops: DrawOp[], row: RowItem, geom: RowGeometry, st: RowStyle): void {
  const d = row.drawn;
  if (!d) return;
  if (d.kind === 'count') return drawCountRow(ops, row, d, geom, st);
  if (d.kind === 'find') return drawFindRow(ops, d, geom, st);
  drawPathRow(ops, d, geom, st);
}

/** The pictures to count before the model (left-handed: after the copies, on the right), then the row of the number. */
function drawCountRow(ops: DrawOp[], row: RowItem, d: Extract<VariantRow, { kind: 'count' }>, geom: RowGeometry, st: RowStyle): void {
  const { s } = st;
  const capH = 100 * s;
  const lay = countCells(d.n, d.style);
  const cell = Math.min(7.5, capH / lay.rows);
  const bw = lay.cols * cell;
  const gap = 3;
  if (st.guideColor) ops.push(...guideOps(geom, s, st.guideColor));
  const bx = st.leftHanded ? geom.x + geom.width - bw - 1 : geom.x + 1;
  const rest: RowGeometry = st.leftHanded
    ? { x: geom.x, width: geom.width - bw - gap - 1, baseline: geom.baseline }
    : { x: geom.x + bw + gap + 1, width: geom.width - bw - gap - 1, baseline: geom.baseline };
  const by = geom.baseline - capH + (capH - lay.rows * cell) / 2;
  if (lay.boxes) {
    for (let r = 0; r < lay.rows; r++) {
      for (let k = 0; k < lay.cols; k++) {
        // a little room between the two frames of a number over ten
        const extra = r >= 2 ? cell * 0.15 : 0;
        ops.push({ t: 'rect', x: bx + k * cell, y: by + r * cell + extra, w: cell, h: cell, stroke: '#94a3b8', strokeWidth: 0.25 });
      }
    }
  }
  for (const [k, r] of lay.at) {
    const extra = lay.boxes && r >= 2 ? cell * 0.15 : 0;
    ops.push(...iconOps(d.icon, bx + (k + 0.5) * cell, by + (r + 0.5) * cell + extra, cell * (lay.boxes ? 0.78 : 0.86)));
  }
  buildTraceRow(ops, row.glyphs, rest, { ...st, guideColor: null, hint: null });
}

/** At most this many numbers to find on a row: three blocks of three, the target once in each. */
const FIND_SHOWN = 9;

/** Numbers in ink across the row (smaller than the model), the target among them, the same room between them. */
function drawFindRow(ops: DrawOp[], d: Extract<VariantRow, { kind: 'find' }>, geom: RowGeometry, st: RowStyle): void {
  const s = st.s * 0.7;
  if (st.guideColor) ops.push(...guideOps(geom, st.s, st.guideColor));
  const glyphsOf = (x: string) => [...x].map((ch) => getGlyph(ch)).filter((g): g is Glyph => !!g);
  const widths = d.numbers.map((x) => itemWidth(glyphsOf(x)) * s);
  const pad = CELL_PAD * s;
  const room = geom.width - pad * 2;
  const minGap = Math.max(8, 70 * s);
  let fit = Math.min(FIND_SHOWN, d.numbers.length);
  const used = (k: number) => widths.slice(0, k).reduce((a, w) => a + w, 0);
  while (fit > 1 && used(fit) + (fit - 1) * minGap > room) fit--;
  // spread over the row, but never further apart than about a digit's height
  const gap = fit > 1 ? Math.min(Math.max(minGap, 100 * st.s), (room - used(fit)) / (fit - 1)) : 0;
  const style = { ...modelStyle({ ...st, s }), startDots: false, arrows: false };
  let at = geom.x + pad;
  d.numbers.slice(0, fit).forEach((x, i) => {
    ops.push({ t: 'group', tx: at, ty: geom.baseline - 100 * s, scale: s, ops: itemOps(glyphsOf(x), style) });
    at += widths[i] + gap;
  });
}

/** An element from one picture to the other: the start picture, the model, the copy, room to go on, the end picture. */
function drawPathRow(ops: DrawOp[], d: Extract<VariantRow, { kind: 'path' }>, geom: RowGeometry, st: RowStyle): void {
  const { s } = st;
  const { x, width, baseline } = geom;
  if (st.guideColor) ops.push(...guideOps(geom, s, st.guideColor));
  const top = baseline - 100 * s;
  const pic = Math.min(12, 80 * s);
  const cy = baseline - 50 * s;
  const padMm = CELL_PAD * s;
  const x0 = x + pic + 2;
  const x1 = x + width - pic - 2;
  const units = (x1 - x0 - padMm * 2) / s;
  const P = formPeriod(d.pattern, d.form);
  // how far a glyph reaches (the loops go a little past their periods)
  const reach = (g: Glyph) => Math.max(g.width, g.bbox.maxX);
  const model = st.showModel ? formGlyph(d.pattern, d.form, 2) : null;
  const modelUnits = model ? reach(model) + 20 : 0;
  const share = st.tracedShare ?? (st.maxTraced ? 0.3 : 1);
  let periods = Math.max(1, Math.floor(((units - modelUnits) * share) / P));
  let rest = formGlyph(d.pattern, d.form, periods);
  while (periods > 1 && modelUnits + reach(rest) > units) rest = formGlyph(d.pattern, d.form, --periods);
  const totalUnits = modelUnits + reach(rest);
  const startX = st.leftHanded ? x1 - padMm - totalUnits * s : x0 + padMm;
  ops.push(...iconOps(d.pair[0], x + pic / 2, cy, pic));
  ops.push(...iconOps(d.pair[1], x + width - pic / 2, cy, pic));
  if (model) ops.push({ t: 'group', tx: startX, ty: top, scale: s, ops: renderGlyph(model, { ...modelStyle(st), maxDots: 1, maxArrows: 4 }) });
  ops.push({ t: 'group', tx: startX + modelUnits * s, ty: top, scale: s, ops: renderGlyph(rest, copyStyle(st, 1)) });
}

/**
 * A row a variant made, on the squares of the math notebook (digit-squares.ts): the numbers to find, in ink, each digit in
 * its square and an empty square after each number, with the instruction in the empty grid rows over it.
 */
export function drawVariantSquareRow(ops: DrawOp[], row: RowItem, grid: SquareGrid, top: number, st: RowStyle, mode: DigitSquares): void {
  const d = row.drawn;
  if (!d || d.kind !== 'find') return;
  const m = SQUARE_MODES[mode];
  const s = m.height / 100;
  const style = { ...modelStyle({ ...st, s, stroke: m.pen / s }), startDots: false, arrows: false };
  if (row.title) ops.push({ t: 'text', x: grid.x, y: top - 2.2, text: row.title, size: 3.2, fill: '#64748B', weight: 'bold' });
  const inset = (m.rows * SQUARE - m.height) / 2;
  let col = 1;
  for (const x of d.numbers) {
    const gl = [...x].map((ch) => getGlyph(ch)).filter((g): g is Glyph => !!g).map((g) => condenseGlyph(g, m.condense));
    if (col + gl.length > grid.cols) break;
    gl.forEach((g, j) => {
      const cx = grid.x + (col + j + 0.5) * SQUARE;
      ops.push({ t: 'group', tx: cx - ((g.bbox.minX + g.bbox.maxX) / 2) * s, ty: top + inset, scale: s, ops: renderGlyph(g, style) });
    });
    col += gl.length + 1;
  }
}
