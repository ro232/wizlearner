/**
 * The items of four sheets of „Jocuri” added together (more-pages.ts draws them), without imports, so the
 * access rules, the menu's store, the catalogue and the curriculum labels can ask about an item without
 * loading the sheets:
 *
 * - "err:<set>"        Găsește greșeala — words with one wrong letter, of many kinds („mixt”); sets by class,
 *                      each class once with every word wrong and once with some words right („doar unele”);
 * - "errl:<t|u>:<L>"   the same with the mistakes on one letter („o literă”, after the lesson of that letter):
 *                      t = every word wrong, u = some words right; the class comes from the sheet's class;
 * - "kids:<set>"       Probleme cu numele copiilor — word problems with the names the teacher typed;
 * - "kidw:<set>"       Săptămâna lui… — the same problems, one or two children in all of them, one a day;
 * - "par:<set>"        Pare și impare — pairs (CP), sequences, circle the even numbers, sort in two boxes;
 * - "cmps:<set>"       Compară o sumă cu un număr (3 + 4 ☐ 6) and, in clasa a II-a, two sums.
 */
export type MoreKind = 'err' | 'errl' | 'kids' | 'kidw' | 'par' | 'cmps';
export type MoreLevel = 'CP' | 'I' | 'II';

/** The kinds with numbered sets and the class each set is written for, set 1 first. */
export const MORE_LEVELS = {
  err: ['CP', 'CP', 'I', 'I', 'II', 'II'],
  kids: ['CP', 'I', 'I', 'II'],
  kidw: ['CP', 'I', 'I', 'II'],
  par: ['CP', 'I', 'I', 'I', 'I', 'II', 'II', 'II'],
  // cmps:6–7, two sums of clasa I (0–20, 0–100), were added with the fourth lot of mathematics
  cmps: ['CP', 'I', 'I', 'II', 'II', 'I', 'I'],
} satisfies Record<Exclude<MoreKind, 'errl'>, MoreLevel[]>;
type SetKind = keyof typeof MORE_LEVELS;
export const SET_KINDS: SetKind[] = ['err', 'kids', 'kidw', 'par', 'cmps'];

/**
 * The letters of „o literă”: the ones with a letter children mix them up with (b/d, p/b, m/n, u/n, a/o,
 * e/a, ș/s, ț/t, ă/a, î/i). Capitals, as in the alphabet grid.
 */
export const ERR_LETTERS = ['A', 'Ă', 'B', 'D', 'E', 'I', 'Î', 'M', 'N', 'O', 'P', 'S', 'Ș', 'T', 'Ț', 'U'] as const;

const SET_ITEM = /^(err|kids|kidw|par|cmps):([1-9])$/;
const LETTER_ITEM = /^errl:(t|u):(.+)$/;

export function isMoreItem(item: string): boolean {
  const m = SET_ITEM.exec(item);
  if (m) return Number(m[2]) <= MORE_LEVELS[m[1] as SetKind].length;
  const l = LETTER_ITEM.exec(item);
  return !!l && (ERR_LETTERS as readonly string[]).includes(l[2]);
}

export function moreKindOf(item: string): MoreKind | null {
  return isMoreItem(item) ? (item.split(':')[0] as MoreKind) : null;
}

/** The class a set is written for (null for „o literă”, which follows the sheet's class, and for anything else). */
export function moreSetLevel(item: string): MoreLevel | null {
  const m = SET_ITEM.exec(item);
  if (!m || !isMoreItem(item)) return null;
  return MORE_LEVELS[m[1] as SetKind][Number(m[2]) - 1];
}

/** „o literă”: every word wrong (t) or some right (u), and the letter. */
export function letterItemParts(item: string): { all: boolean; letter: string } | null {
  const l = LETTER_ITEM.exec(item);
  return l && isMoreItem(item) ? { all: l[1] === 't', letter: l[2] } : null;
}

/**
 * The free plan, as the word work of „Citire și scriere” (word-sets.ts): the first set of each class of each
 * kind. „O literă” goes by its letter, as „Găsește litera” does: free with the letters of the free plan.
 */
export function isFreeMoreItem(item: string, freeLetter: (letter: string) => boolean): boolean {
  if (!isMoreItem(item)) return false;
  const parts = letterItemParts(item);
  if (parts) return freeLetter(parts.letter);
  const [kind, n] = item.split(':');
  const levels: MoreLevel[] = MORE_LEVELS[kind as SetKind];
  return levels.indexOf(levels[Number(n) - 1]) === Number(n) - 1;
}

/** Every item, in picker order. */
export function moreItems(): string[] {
  return [
    ...MORE_LEVELS.err.map((_, i) => `err:${i + 1}`),
    ...ERR_LETTERS.flatMap((l) => [`errl:t:${l}`, `errl:u:${l}`]),
    ...(['kids', 'kidw', 'par', 'cmps'] as const).flatMap((k) => MORE_LEVELS[k].map((_, i) => `${k}:${i + 1}`)),
  ];
}

// ───────────────────────── the children's names (problems) ─────────────────────────

/** At most this many names are kept for the problems (a class); each at most this long. */
export const MAX_PROBLEM_NAMES = 40;
const MAX_NAME = 24;

/**
 * The names as the problems print them: letters, spaces and hyphens only, the first letter of each part a
 * capital („tudor” → „Tudor”, „ana-maria” → „Ana-Maria”), ş/ţ with the comma below, no name twice.
 * Never sent anywhere: the setting lives in this browser, and saving a sheet leaves it out (saved.ts).
 */
export function cleanProblemNames(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const v of raw) {
    if (typeof v !== 'string') continue;
    const name = v
      .replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț')
      .replace(/[^\p{L}\s-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_NAME)
      .trim()
      .split(/([\s-])/)
      .map((part) => (part.length > 0 && /\p{L}/u.test(part[0]) ? part[0].toLocaleUpperCase('ro') + part.slice(1) : part))
      .join('');
    const key = name.toLocaleLowerCase('ro');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
    if (out.length === MAX_PROBLEM_NAMES) break;
  }
  return out;
}

/** The names typed in one box: one per line, or separated by commas or semicolons. */
export function parseProblemNames(text: string): string[] {
  return cleanProblemNames(text.split(/[\n,;]+/));
}
