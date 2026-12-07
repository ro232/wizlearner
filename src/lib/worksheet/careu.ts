import { hasIcon } from '@/lib/hints/icons';
import { shownWithWord } from '@/lib/hints/picture-words';
import { READ_PICTURES } from './reading';
import { PHONO_WORDS } from './phonology';
import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { CAREU_LETTERS, FISE2_LEVELS, type Fise2Level } from './fise2-sets';

/**
 * „Careul de litere” (fise2-sets.ts): a word search. The grid and its words come from a seeded generator (the item, the
 * class and the variant of the sheet), so the page, its answers and „Altă variantă” agree:
 *
 * - clasa pregătitoare: 6 × 6, five words of 3–6 letters, across (left to right) and down (top to bottom);
 * - clasa I:            6 × 6, six words, across and down;
 * - clasa a II-a:       8 × 8, eight words of 3–8 letters, across, down and on the diagonal (down to the right).
 * Every word has its picture next to it in the list, so a child who does not read yet can still look for it.
 *
 * The rules the generator keeps (and the tests check, seeds 1…40):
 * - every word is in the grid exactly once, in a direction of its class, and nowhere backwards; no word of the list is
 *   inside another one (urs / ursuleț), so none is found twice;
 * - the other cells get letters of the Romanian alphabet (with Ă, Â, Î, Ș, Ț, the frequent ones more often), never making
 *   one of a few rude words in any direction (BLOCKED);
 * - at least two words go across and two down (and two on the diagonal in clasa a II-a), so every direction is practised.
 * If a draw does not keep them, the words are placed again (up to 400 times), then put one per row as a last resort.
 */

export type CareuDir = 'right' | 'down' | 'diag';
export const DIR_STEP: Record<CareuDir, [number, number]> = { right: [0, 1], down: [1, 0], diag: [1, 1] };

export interface CareuWord {
  /** The word as written in the list and in the grid (capitals). */
  word: string;
  picture: string;
  row: number;
  col: number;
  dir: CareuDir;
}

export interface Careu {
  /** The words had to be put one per row (the last resort): never, for the sets and letters of the site (tests). */
  fallback?: boolean;
  size: 6 | 8;
  level: Exclude<Fise2Level, 'presc'>;
  /** The letters, row after row (capitals). */
  grid: string[];
  words: CareuWord[];
  dirs: CareuDir[];
}

/**
 * Pictured words: the reading sheets' pictures and the phonology words, all drawn by hints/icons. The word is printed next
 * to its picture, so a picture with a second name (cadă / baie) is kept; one that shows something else is not
 * (hints/picture-words.ts).
 */
const POOL: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const [w, e] of Object.entries(READ_PICTURES)) if (hasIcon(e) && shownWithWord(w)) m.set(w, e);
  for (const w of PHONO_WORDS) if (hasIcon(w.picture) && shownWithWord(w.word)) m.set(w.word, w.picture);
  return m;
})();

/** The pictured words of the pool that a grid can hold (letters only, at least three). */
const POOL_WORDS = [...POOL.keys()].filter((w) => /^[a-zăâîșț]{3,8}$/.test(w));

export const pictureOf = (word: string): string => POOL.get(word.toLocaleLowerCase('ro')) ?? '';

interface CareuTheme {
  title: string;
  words: string[];
}

/** The themes of the sets (each word with its picture in POOL; a test checks it). */
export const CAREU_THEMES: CareuTheme[] = [
  { title: 'animale', words: ['pisică', 'câine', 'vacă', 'oaie', 'capră', 'rață', 'porc', 'cal', 'urs', 'lup', 'leu', 'melc', 'vulpe', 'iepure', 'zebră', 'tigru', 'girafă', 'găină', 'focă', 'panda', 'arici'] },
  { title: 'fructe și legume', words: ['măr', 'pară', 'banană', 'lămâie', 'roșie', 'ceapă', 'cartof', 'morcov', 'pepene', 'cireșe', 'porumb', 'vânătă', 'ananas'] },
  { title: 'acasă și la școală', words: ['carte', 'creion', 'riglă', 'casă', 'ușă', 'pat', 'cadă', 'ceas', 'săpun', 'scară', 'plic', 'lupă', 'bec', 'minge', 'robot', 'tobă', 'mătură'] },
  { title: 'vremea și natura', words: ['fulg', 'sanie', 'fular', 'brad', 'soare', 'nor', 'lună', 'stea', 'fulger', 'munte', 'val', 'pom', 'frunză', 'floare'] },
  { title: 'animale sălbatice', words: ['elefant', 'crocodil', 'girafă', 'maimuță', 'pinguin', 'rinocer', 'leopard', 'cangur', 'cămilă', 'veveriță', 'broască', 'bufniță', 'țestoasă', 'papagal', 'delfin', 'rechin', 'balenă', 'tigru', 'vulpe', 'zebră'] },
  { title: 'transport și jucării', words: ['mașină', 'autobuz', 'tractor', 'avion', 'vapor', 'barcă', 'tren', 'rachetă', 'sanie', 'minge', 'tobogan', 'robot', 'ursuleț', 'zmeu', 'parașută', 'trompetă', 'chitară', 'vioară'] },
];

const SPEC: Record<Careu['level'], { size: 6 | 8; count: number; dirs: CareuDir[] }> = {
  CP: { size: 6, count: 5, dirs: ['right', 'down'] },
  I: { size: 6, count: 6, dirs: ['right', 'down'] },
  II: { size: 8, count: 8, dirs: ['right', 'down', 'diag'] },
};

/** The class of the grid of a sheet's class: grădiniță and unset as clasa pregătitoare, from clasa a II-a up the 8 × 8. */
export function careuLevelOf(level: string | undefined): Careu['level'] {
  return level === 'I' ? 'I' : level === 'II' || level === 'III' || level === 'IV' ? 'II' : 'CP';
}

/**
 * Words with a letter, for „litera săptămânii”: the pictured words that start with it first, then those that have it
 * inside (Ă and Â are only inside words); at most `max` letters long.
 */
export function letterWords(letter: string, max: number): string[] {
  const l = letter.toLocaleLowerCase('ro');
  const fits = POOL_WORDS.filter((w) => w.length <= max);
  const start = fits.filter((w) => w.startsWith(l)).sort((a, b) => a.localeCompare(b, 'ro'));
  const inside = fits.filter((w) => !w.startsWith(l) && w.includes(l)).sort((a, b) => a.localeCompare(b, 'ro'));
  return [...start, ...inside];
}

/**
 * A few rude words that random letters must never spell in any direction (Romanian, capitals; the letters of the grid
 * have no Q, W, X, Y, so only these). Kept short on purpose: a word search is read by a child.
 */
export const BLOCKED = ['PULA', 'PULĂ', 'PIZDA', 'PIZDĂ', 'MUIE', 'FUT', 'FUTE', 'CUR', 'CACAT', 'CĂCAT', 'RAHAT', 'SEX', 'PIȘ', 'DRACU', 'COAIE', 'SUGE', 'BOU', 'PROST', 'TÂMPIT', 'NAZI'];

/**
 * The letters of the other cells: the Romanian alphabet without Q, W, X, Y, K (foreign words only), the frequent letters
 * more often (A, E, I, R, N, T…), the diacritics now and then.
 */
const FILL = 'AAAAAEEEEEIIIIRRRRNNNNTTTTUUUOOOLLLCCCSSSMMMPPPDDĂĂÂÎȘȚBBGGFVVZHJ';

const up = (w: string) => w.toLocaleUpperCase('ro');

/** The lines of a grid in every direction (both ways), to look for words in. */
function lines(grid: string[], size: number): string[] {
  const at = (r: number, c: number) => grid[r * size + c];
  const out: string[] = [];
  for (let i = 0; i < size; i++) {
    out.push(Array.from({ length: size }, (_, k) => at(i, k)).join(''));
    out.push(Array.from({ length: size }, (_, k) => at(k, i)).join(''));
  }
  for (let d = -(size - 1); d < size; d++) {
    const a: string[] = [];
    const b: string[] = [];
    for (let r = 0; r < size; r++) {
      const c = r - d;
      if (c >= 0 && c < size) a.push(at(r, c));
      const c2 = size - 1 - r - d;
      if (c2 >= 0 && c2 < size) b.push(at(r, c2));
    }
    out.push(a.join(''), b.join(''));
  }
  return [...out, ...out.map((l) => [...l].reverse().join(''))];
}

const countIn = (text: string, word: string) => {
  let n = 0;
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) n++;
  return n;
};

/** How many times a word can be read in the grid, in any direction and both ways (a palindrome counts once). */
export function occurrences(grid: string[], size: number, word: string): number {
  const all = lines(grid, size);
  const fwd = all.slice(0, all.length / 2);
  const rev = all.slice(all.length / 2);
  const n = fwd.reduce((s, l) => s + countIn(l, word), 0) + rev.reduce((s, l) => s + countIn(l, word), 0);
  const palindrome = [...word].reverse().join('') === word;
  return palindrome ? n / 2 : n;
}

/** The rude words a grid spells somewhere (none, for a good grid). */
export function blockedIn(grid: string[], size: number): string[] {
  const all = lines(grid, size).join('|');
  return BLOCKED.filter((b) => all.includes(b));
}

/**
 * The words of the list: different, none inside another (both ways), within the grid, and together at most about 60 % of
 * the cells (22 of 36, 39 of 64): room for the words to go across, down and on the diagonal, and for letters around them.
 */
function chooseWords(pool: string[], count: number, max: number, rand: () => number, keepOrder = false): string[] {
  const budget = Math.floor(max * max * 0.64);
  const order = keepOrder ? [...pool] : shuffle(pool, rand);
  const pick = (limit: number): string[] => {
    const out: string[] = [];
    let used = 0;
    for (const w of order) {
      const W = up(w);
      const n = [...W].length;
      if (n > max || n < 3) continue;
      const rev = [...W].reverse().join('');
      // a word that spells a rude word itself (CURCUBEU), either way, could never be in a good grid
      if (BLOCKED.some((b) => W.includes(b) || rev.includes(b))) continue;
      if (out.some((o) => o.includes(W) || W.includes(o) || o.includes(rev) || rev.includes(o))) continue;
      // keep room for the words still to come (at least three letters each)
      if (used + n + 3 * (count - out.length - 1) > limit) continue;
      out.push(W);
      used += n;
      if (out.length === count) break;
    }
    return out;
  };
  const words = pick(budget);
  if (words.length === count) return words;
  // too many long words first: the shorter ones before them (the order kept among words as long)
  const byLength = order.map((w, i) => ({ w, i })).sort((a, b) => [...a.w].length - [...b.w].length || a.i - b.i).map((x) => x.w);
  order.splice(0, order.length, ...byLength);
  const shorter = pick(budget);
  return shorter.length === count ? shorter : pick(max * max);
}

/** The words placed in an empty grid, or null when they did not fit with every direction used. */
function place(words: string[], size: number, dirs: CareuDir[], rand: () => number): { grid: (string | null)[]; at: Omit<CareuWord, 'picture'>[] } | null {
  const grid: (string | null)[] = Array(size * size).fill(null);
  const at: Omit<CareuWord, 'picture'>[] = [];
  // the longest first; then every direction has its turn, so each is used at least twice
  const order = [...words].sort((a, b) => b.length - a.length || (rand() < 0.5 ? -1 : 1));
  const turns = shuffle(order.map((_, i) => dirs[i % dirs.length]), rand);
  for (let i = 0; i < order.length; i++) {
    const w = [...order[i]];
    const wanted = turns[i];
    const fitsAt = (dir: CareuDir) => {
      const [dr, dc] = DIR_STEP[dir];
      const spots: { r: number; c: number; overlap: number }[] = [];
      for (let r = 0; r < size; r++)
        for (let c = 0; c < size; c++) {
          if (r + dr * (w.length - 1) >= size || c + dc * (w.length - 1) >= size) continue;
          let overlap = 0;
          let ok = true;
          for (let k = 0; k < w.length && ok; k++) {
            const cell = grid[(r + dr * k) * size + c + dc * k];
            if (cell === null) continue;
            if (cell === w[k]) overlap++;
            else ok = false;
          }
          // a word lying wholly on another is not a word of its own
          if (ok && overlap < w.length) spots.push({ r, c, overlap });
        }
      return spots;
    };
    let dir = wanted;
    let spots = fitsAt(dir);
    if (!spots.length) {
      for (const d of shuffle(dirs, rand)) {
        spots = fitsAt(d);
        if (spots.length) {
          dir = d;
          break;
        }
      }
    }
    if (!spots.length) return null;
    // crossing another word now and then (a denser grid), otherwise anywhere
    const crossing = spots.filter((s) => s.overlap > 0);
    const pickFrom = crossing.length && rand() < 0.4 ? crossing : spots;
    const spot = pickFrom[Math.floor(rand() * pickFrom.length)];
    const [dr, dc] = DIR_STEP[dir];
    w.forEach((ch, k) => {
      grid[(spot.r + dr * k) * size + spot.c + dc * k] = ch;
    });
    at.push({ word: order[i], row: spot.r, col: spot.c, dir });
  }
  for (const d of dirs) if (at.filter((a) => a.dir === d).length < Math.min(2, Math.floor(words.length / dirs.length))) return null;
  return { grid, at };
}

/** The other cells filled; null when the grid then has a word twice, backwards or a rude word in it. */
function fill(placed: (string | null)[], size: number, words: string[], rand: () => number): string[] | null {
  const grid = placed.map((c) => c ?? FILL[Math.floor(rand() * FILL.length)]);
  if (words.some((w) => occurrences(grid, size, w) !== 1)) return null;
  if (blockedIn(grid, size).length) return null;
  return grid;
}

/** The grid of a list of words: placed and filled under the rules above (the fallback: one word per row). */
export function buildCareu(level: Careu['level'], pool: string[], seedText: string, variant: number, keepOrder = false): Careu {
  const { size, count, dirs } = SPEC[level];
  const rand = rng(seedOf(vkey(seedText, variant)));
  const words = chooseWords(pool, count, size, rand, keepOrder);
  for (let attempt = 0; attempt < 400; attempt++) {
    const placed = place(words, size, dirs, rand);
    if (!placed) continue;
    for (let f = 0; f < 30; f++) {
      const grid = fill(placed.grid, size, words, rand);
      if (grid) return { size, level, grid, dirs, words: placed.at.map((a) => ({ ...a, picture: pictureOf(a.word) })) };
    }
  }
  // the last resort: one word per row, from the left, the rows in a shuffled order
  const rows = shuffle(Array.from({ length: size }, (_, i) => i), rand);
  const grid: (string | null)[] = Array(size * size).fill(null);
  const at = words.map((word, i) => {
    [...word].forEach((ch, k) => {
      grid[rows[i] * size + k] = ch;
    });
    return { word, row: rows[i], col: 0, dir: 'right' as CareuDir, picture: pictureOf(word) };
  });
  for (let f = 0; f < 500; f++) {
    const filled = fill(grid, size, words, rand);
    if (filled) return { fallback: true, size, level, grid: filled, dirs, words: at };
  }
  return { fallback: true, size, level, grid: grid.map((c) => c ?? 'O'), dirs, words: at };
}

/** The word search of a set ("careu:<n>"), for the class it is written for. */
export function careuSheet(n: number, variant = currentVariant()): Careu {
  const level = FISE2_LEVELS.careu[n - 1] as Careu['level'];
  return buildCareu(level, CAREU_THEMES[n - 1].words, `careu:${n}`, variant);
}

/** The word search of a letter ("careul:<L>"), for the sheet's class: the words that start with it first. */
export function careuLetterSheet(letter: string, level: string | undefined, variant = currentVariant()): Careu {
  const l = careuLevelOf(level);
  const { size } = SPEC[l];
  const words = letterWords(letter, size);
  const rand = rng(seedOf(vkey(`careul:${letter}:${l}:order`, variant)));
  // the words that start with the letter first (shuffled among themselves), then the others
  const lower = letter.toLocaleLowerCase('ro');
  const start = shuffle(words.filter((w) => w.startsWith(lower)), rand);
  const inside = shuffle(words.filter((w) => !w.startsWith(lower)), rand);
  return buildCareu(l, [...start, ...inside], `careul:${letter}:${l}`, variant, true);
}

/** Whether a letter has words enough for every class (CAREU_LETTERS is the list of these; a test checks it). */
export function letterHasWords(letter: string): boolean {
  return (['CP', 'I', 'II'] as const).every((l) => chooseWords(letterWords(letter, SPEC[l].size), SPEC[l].count, SPEC[l].size, () => 0, true).length === SPEC[l].count);
}

export { CAREU_LETTERS, SPEC as CAREU_SPEC };
