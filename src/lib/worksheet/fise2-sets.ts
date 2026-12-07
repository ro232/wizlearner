/**
 * The items of three new sheets of „Jocuri” (fise2-pages.ts draws them), without imports, so the access rules, the
 * menu's store, the catalogue and the curriculum labels can ask about an item without loading the sheets:
 *
 * - "soc:<set>"      Socotim cu imagini — small scenes of pictures, some of them taken away (crossed out, popped, blown
 *                    out, flown away) or some more coming; the child writes the result (grădiniță) or the operation
 *                    (clasa pregătitoare, clasa I). Sets by class, each with its usual themes;
 * - "soct:<theme>"   the same with one theme for the whole page, chosen by the teacher („Păsări pe sârmă”, „Baloane”…);
 *                    the class comes from the sheet's class (grădiniță, CP: up to 10; clasa I and up: up to 20);
 * - "cmpg:<set>"     Compară grupurile — two groups side by side: circle the bigger one (grădiniță), write how many and
 *                    <, > or = (clasa pregătitoare);
 * - "careu:<set>"    Careul de litere — a word search on a theme, the words with their pictures at the side: 6 × 6, across
 *                    and down (CP, clasa I); 8 × 8, also on the diagonal (clasa a II-a);
 * - "careul:<L>"     the same with words of one letter (the week's letter); the class comes from the sheet's class;
 * - "sudoku:<set>"   Sudoku pentru copii — 3 × 3 with pictures (grădiniță, CP), 4 × 4 with pictures (CP), 4 × 4 with
 *                    numbers (clasa I), 6 × 6 (clasa a II-a). The 3 × 3 sets came last: they are sets 7 and 8 (the numbers
 *                    of saved sheets and links keep their meaning), listed first (SUDOKU_ORDER).
 */
export type Fise2Kind = 'soc' | 'soct' | 'cmpg' | 'careu' | 'careul' | 'sudoku';
export type Fise2Level = 'presc' | 'CP' | 'I' | 'II';

/** The kinds with numbered sets and the class each set is written for, set 1 first. */
export const FISE2_LEVELS = {
  soc: ['presc', 'presc', 'CP', 'CP', 'CP', 'I'],
  cmpg: ['presc', 'CP'],
  careu: ['CP', 'CP', 'I', 'I', 'II', 'II'],
  sudoku: ['CP', 'CP', 'I', 'I', 'II', 'II', 'presc', 'CP'],
} satisfies Record<'soc' | 'cmpg' | 'careu' | 'sudoku', Fise2Level[]>;
type SetKind = keyof typeof FISE2_LEVELS;

/** The sudoku sets in picker order, by size and difficulty: 3 × 3 (sets 7, 8), 4 × 4 with pictures, with numbers, 6 × 6. */
export const SUDOKU_ORDER = [7, 8, 1, 2, 3, 4, 5, 6] as const;

/** The themes of „Socotim cu imagini”, in picker order: the free one first. */
export const SOC_THEMES = ['pasari', 'baloane', 'pesti', 'prajituri', 'rate', 'lumanari', 'mere', 'iarna', 'primavara', 'toamna'] as const;
export type SocTheme = (typeof SOC_THEMES)[number];

/**
 * The letters of „Careul de litere: litera săptămânii”: those with enough pictured words to fill a grid (careu.ts
 * letterWords; a test checks the list). Capitals, as in the alphabet grid.
 */
export const CAREU_LETTERS = ['A', 'Ă', 'B', 'C', 'D', 'E', 'F', 'G', 'I', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'U', 'V'] as const;

const SET_ITEM = /^(soc|cmpg|careu|sudoku):([1-9])$/;
const THEME_ITEM = /^soct:([a-z]+)$/;
const LETTER_ITEM = /^careul:(.+)$/;

export function isFise2Item(item: string): boolean {
  const m = SET_ITEM.exec(item);
  if (m) return Number(m[2]) <= FISE2_LEVELS[m[1] as SetKind].length;
  const t = THEME_ITEM.exec(item);
  if (t) return (SOC_THEMES as readonly string[]).includes(t[1]);
  const l = LETTER_ITEM.exec(item);
  return !!l && (CAREU_LETTERS as readonly string[]).includes(l[1]);
}

export function fise2KindOf(item: string): Fise2Kind | null {
  return isFise2Item(item) ? (item.split(':')[0] as Fise2Kind) : null;
}

/** "soc:3" → 3; the theme and letter items → 0. */
export function fise2SetOf(item: string): number {
  const m = SET_ITEM.exec(item);
  return m ? Number(m[2]) : 0;
}

/** The theme of "soct:<theme>" (null for anything else). */
export function socThemeOf(item: string): SocTheme | null {
  const t = THEME_ITEM.exec(item);
  return t && isFise2Item(item) ? (t[1] as SocTheme) : null;
}

/** The letter of "careul:<L>" (null for anything else). */
export function careuLetterOf(item: string): string | null {
  const l = LETTER_ITEM.exec(item);
  return l && isFise2Item(item) ? l[1] : null;
}

/** The class a set is written for (null for the theme and letter items, which follow the sheet's class). */
export function fise2SetLevel(item: string): Fise2Level | null {
  const m = SET_ITEM.exec(item);
  if (!m || !isFise2Item(item)) return null;
  return FISE2_LEVELS[m[1] as SetKind][Number(m[2]) - 1];
}

/**
 * The free plan, as the word work of „Citire și scriere” (word-sets.ts): the first set of each class of each kind. A theme
 * page: the first theme („Păsări pe sârmă”). The letter's word search goes by its letter, as „Găsește litera” does.
 */
export function isFreeFise2Item(item: string, freeLetter: (letter: string) => boolean): boolean {
  if (!isFise2Item(item)) return false;
  const theme = socThemeOf(item);
  if (theme) return theme === SOC_THEMES[0];
  const letter = careuLetterOf(item);
  if (letter) return freeLetter(letter);
  const [kind, n] = item.split(':');
  const levels: Fise2Level[] = FISE2_LEVELS[kind as SetKind];
  return levels.indexOf(levels[Number(n) - 1]) === Number(n) - 1;
}

/** The items of „Socotim cu imagini” and „Compară grupurile” that take „Aranjarea paginii” (compose.ts): scenes in a block. */
export function isPicMathItem(item: string): boolean {
  const kind = fise2KindOf(item);
  return kind === 'soc' || kind === 'soct' || kind === 'cmpg';
}

/** Every item, in picker order. */
export function fise2Items(): string[] {
  return [
    ...FISE2_LEVELS.soc.map((_, i) => `soc:${i + 1}`),
    ...SOC_THEMES.map((t) => `soct:${t}`),
    ...FISE2_LEVELS.cmpg.map((_, i) => `cmpg:${i + 1}`),
    ...FISE2_LEVELS.careu.map((_, i) => `careu:${i + 1}`),
    ...CAREU_LETTERS.map((l) => `careul:${l}`),
    ...SUDOKU_ORDER.map((n) => `sudoku:${n}`),
  ];
}
