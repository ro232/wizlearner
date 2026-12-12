import { hasIcon } from '@/lib/hints/icons';
import { namedAlone, pictureFits } from '@/lib/hints/picture-words';
import { READ_PICTURES } from './reading';
import { PHONO_WORDS } from './phonology';
import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { CLUES, HIDDEN_WORDS, PICTURE_THEMES } from './rebus-data';
import { rebusKindOf, rebusSetOf, type RebusLevel, type RebusSet } from './rebus-sets';

/**
 * The grids of „Rebusuri” (rebus-sets.ts), made by a seeded generator from the item and the sheet's variant, so a page,
 * its answers and „Altă variantă” always agree.
 *
 * The crossword („Rebus cu imagini”, „Rebus cu definiții”): words placed across and down, each new one crossing a word
 * already in the grid at a letter they share. A word may only touch the grid where it crosses: the cells before its first
 * and after its last letter stay empty, and so do the cells beside each of its own letters. So every row and column of the
 * grid reads, letter after letter, only the words of the list (rebusRuns checks it, and a grid that would break it is
 * drawn again). Each word is in the grid once; the clues are numbered as in a printed crossword: row by row, a number for
 * each cell where a word starts.
 *
 * The rows with a hidden word („Rebus cu cuvânt ascuns”): one word per row, set so that one column (coloured on the page)
 * spells the hidden word from top to bottom; every row has the letter of its line, and the rows are kept narrow enough
 * for the page.
 *
 * The letters are capitals, each one its own cell: Ă, Â, Î, Ș, Ț are letters of their own (Ă is not A).
 */

export type CwDir = 'across' | 'down';

export interface CwWord {
  /** The word in capitals. */
  answer: string;
  letters: string[];
  row: number;
  col: number;
  dir: CwDir;
  /** The number printed in its first cell. */
  n: number;
  /** The clue to read (empty for a picture). */
  clue: string;
  /** The picture (empty for a clue to read). */
  picture: string;
}

export interface Crossword {
  rows: number;
  cols: number;
  /** The letters, row after row; null for a cell outside the words. */
  grid: (string | null)[];
  /** Across first, then down, each by its number. */
  words: CwWord[];
  /** The first letter of every word is printed (clasa pregătitoare). */
  given: boolean;
}

export interface VertRow {
  answer: string;
  letters: string[];
  /** The place of the hidden word's letter in this word. */
  key: number;
  clue: string;
  picture: string;
}

export interface VertRebus {
  hidden: string;
  rows: VertRow[];
  /** The column of the hidden word (from the left of the widest row). */
  keyCol: number;
  cols: number;
  given: boolean;
}

interface Entry {
  word: string;
  clue: string;
  picture: string;
}

export const lettersOf = (word: string): string[] => [...word.toLocaleUpperCase('ro')];

/** The pictured words a child names alone (as hints/picture-words.ts allows), with their pictures. */
export const REBUS_PICTURES: ReadonlyMap<string, string> = (() => {
  const m = new Map<string, string>();
  for (const [w, e] of Object.entries(READ_PICTURES)) if (hasIcon(e) && namedAlone(w) && pictureFits(w, e)) m.set(w, e);
  for (const p of PHONO_WORDS) if (!m.has(p.word) && hasIcon(p.picture) && namedAlone(p.word) && pictureFits(p.word, p.picture)) m.set(p.word, p.picture);
  return m;
})();

/** The size of the grids of each kind and class: words, the longest word, the most columns and rows (≥ 9 mm a cell). */
export const REBUS_SPEC: Record<string, { count: number; maxLen: number; maxCols: number; maxRows: number }> = {
  'rebimg:CP': { count: 5, maxLen: 6, maxCols: 10, maxRows: 9 },
  'rebimg:I': { count: 6, maxLen: 8, maxCols: 12, maxRows: 11 },
  'rebdef:I': { count: 6, maxLen: 8, maxCols: 12, maxRows: 10 },
  'rebdef:II': { count: 8, maxLen: 9, maxCols: 14, maxRows: 12 },
  'rebvert:CP': { count: 0, maxLen: 6, maxCols: 8, maxRows: 5 },
  'rebvert:I': { count: 0, maxLen: 8, maxCols: 12, maxRows: 7 },
  'rebvert:II': { count: 0, maxLen: 9, maxCols: 14, maxRows: 9 },
};

const pictured = (words: readonly string[]): Entry[] =>
  [...new Set(words)].filter((w) => REBUS_PICTURES.has(w)).map((w) => ({ word: w, clue: '', picture: REBUS_PICTURES.get(w)! }));

/** The words a set draws from. */
export function rebusPool(item: string): Entry[] {
  const set = rebusSetOf(item)!;
  const kind = rebusKindOf(item)!;
  const { maxLen } = REBUS_SPEC[`${kind}:${set.level}`];
  const fits = (e: Entry) => lettersOf(e.word).length >= 2 && lettersOf(e.word).length <= maxLen;
  if (kind === 'rebimg') return pictured(PICTURE_THEMES[set.theme]).filter(fits);
  if (kind === 'rebvert' && set.theme === 'imagini') {
    const themes = set.level === 'CP' ? ['animale', 'acasa'] : Object.keys(PICTURE_THEMES);
    return pictured(themes.flatMap((t) => PICTURE_THEMES[t])).filter(fits);
  }
  const ofLevel = CLUES.filter((c) => set.level === 'II' || c.level === 'I');
  const themed = kind === 'rebdef' && set.theme !== 'toate' ? ofLevel.filter((c) => c.theme === set.theme) : ofLevel;
  return themed.map((c) => ({ word: c.word, clue: c.clue, picture: '' })).filter(fits);
}

const tokens = (text: string) => text.toLocaleLowerCase('ro').split(/[^a-zăâîșț]+/).filter(Boolean);

/** A clue that names (or nearly names) another word of the same sheet gives it away: never both on one sheet. */
export function cluesClash(a: { word: string; clue: string }, b: { word: string; clue: string }): boolean {
  const names = (clue: string, word: string) => {
    const w = word.toLocaleLowerCase('ro');
    const stem = [...w].length >= 4 ? [...w].slice(0, -1).join('') : w;
    return tokens(clue).some((t) => t === w || ([...w].length >= 4 && t.startsWith(stem) && [...t].length <= [...w].length + 3));
  };
  return names(a.clue, b.word) || names(b.clue, a.word);
}

// ───────────────────────── the crossword ─────────────────────────

interface Cell {
  ch: string;
  across?: boolean;
  down?: boolean;
}

const STEP: Record<CwDir, [number, number]> = { across: [0, 1], down: [1, 0] };

interface Placed {
  entry: Entry;
  letters: string[];
  row: number;
  col: number;
  dir: CwDir;
}

/** The words placed, or null when they did not all fit within the grid's size. */
function placeWords(pool: Entry[], count: number, maxCols: number, maxRows: number, rand: () => number): Placed[] | null {
  const cells = new Map<string, Cell>();
  const key = (r: number, c: number) => `${r},${c}`;
  const placed: Placed[] = [];
  let box = { r0: 0, r1: 0, c0: 0, c1: 0 };
  const put = (p: Placed) => {
    const [dr, dc] = STEP[p.dir];
    p.letters.forEach((ch, k) => {
      const at = key(p.row + dr * k, p.col + dc * k);
      const cell = cells.get(at) ?? { ch };
      cell[p.dir] = true;
      cells.set(at, cell);
    });
    const end = { r: p.row + dr * (p.letters.length - 1), c: p.col + dc * (p.letters.length - 1) };
    box = placed.length
      ? { r0: Math.min(box.r0, p.row), r1: Math.max(box.r1, end.r), c0: Math.min(box.c0, p.col), c1: Math.max(box.c1, end.c) }
      : { r0: p.row, r1: end.r, c0: p.col, c1: end.c };
    placed.push(p);
  };
  // how many letters the word shares with the grid there, or −1 when it cannot go there
  const fit = (L: string[], r: number, c: number, dir: CwDir): number => {
    const [dr, dc] = STEP[dir];
    const n = L.length;
    if (cells.has(key(r - dr, c - dc)) || cells.has(key(r + dr * n, c + dc * n))) return -1;
    const r1 = r + dr * (n - 1);
    const c1 = c + dc * (n - 1);
    if (Math.max(box.r1, r1) - Math.min(box.r0, r) + 1 > maxRows || Math.max(box.c1, c1) - Math.min(box.c0, c) + 1 > maxCols) return -1;
    let crossings = 0;
    for (let k = 0; k < n; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      const cell = cells.get(key(rr, cc));
      if (cell) {
        if (cell.ch !== L[k] || cell[dir]) return -1;
        crossings++;
      } else if (cells.has(key(rr + dc, cc + dr)) || cells.has(key(rr - dc, cc - dr))) return -1;
    }
    return crossings;
  };
  const order = shuffle(pool, rand);
  // the first word: one of the longer ones, across
  const firstAt = order.findIndex((e) => lettersOf(e.word).length >= Math.min(5, ...order.map((o) => lettersOf(o.word).length)));
  const first = order.splice(Math.max(0, firstAt), 1)[0];
  if (!first) return null;
  put({ entry: first, letters: lettersOf(first.word), row: 0, col: 0, dir: 'across' });
  for (const entry of order) {
    if (placed.length === count) break;
    if (placed.some((p) => cluesClash(p.entry, entry))) continue;
    const L = lettersOf(entry.word);
    const spots: { r: number; c: number; dir: CwDir; x: number }[] = [];
    for (const p of placed) {
      const dir: CwDir = p.dir === 'across' ? 'down' : 'across';
      const [pdr, pdc] = STEP[p.dir];
      const [dr, dc] = STEP[dir];
      p.letters.forEach((ch, i) => {
        L.forEach((l, j) => {
          if (l !== ch) return;
          const r = p.row + pdr * i - dr * j;
          const c = p.col + pdc * i - dc * j;
          const x = fit(L, r, c, dir);
          if (x > 0) spots.push({ r, c, dir, x });
        });
      });
    }
    if (!spots.length) continue;
    // more crossings first (a denser grid), otherwise any
    const most = Math.max(...spots.map((s) => s.x));
    const best = spots.filter((s) => s.x === most);
    const s = best[Math.floor(rand() * best.length)];
    put({ entry, letters: L, row: s.r, col: s.c, dir: s.dir });
  }
  return placed.length === count ? placed : null;
}

/** The runs of two letters or more of a grid, across and down: each must be one word of the list. */
export function rebusRuns(cw: Pick<Crossword, 'rows' | 'cols' | 'grid'>): { dir: CwDir; row: number; col: number; text: string }[] {
  const at = (r: number, c: number) => (r >= 0 && c >= 0 && r < cw.rows && c < cw.cols ? cw.grid[r * cw.cols + c] : null);
  const runs: { dir: CwDir; row: number; col: number; text: string }[] = [];
  for (const dir of ['across', 'down'] as CwDir[]) {
    const [dr, dc] = STEP[dir];
    for (let r = 0; r < cw.rows; r++)
      for (let c = 0; c < cw.cols; c++) {
        if (!at(r, c) || at(r - dr, c - dc)) continue;
        let text = '';
        for (let k = 0; at(r + dr * k, c + dc * k); k++) text += at(r + dr * k, c + dc * k);
        if ([...text].length >= 2) runs.push({ dir, row: r, col: c, text });
      }
  }
  return runs;
}

/** The grid is right: its runs are exactly the words, each where the list puts it, and every letter in a word. */
export function crosswordOk(cw: Crossword): boolean {
  const runs = rebusRuns(cw);
  if (runs.length !== cw.words.length) return false;
  const same = cw.words.every((w) => runs.some((r) => r.dir === w.dir && r.row === w.row && r.col === w.col && r.text === w.answer));
  const covered = new Set(cw.words.flatMap((w) => w.letters.map((_, k) => (w.row + STEP[w.dir][0] * k) * cw.cols + w.col + STEP[w.dir][1] * k)));
  return same && cw.grid.every((ch, i) => (ch === null) === !covered.has(i));
}

/** Numbers as in a printed crossword: row by row, one number for each cell where a word starts. */
function numbered(placed: Placed[], cols: number): Map<number, number> {
  const starts = [...new Set(placed.map((p) => p.row * cols + p.col))].sort((a, b) => a - b);
  return new Map(starts.map((s, i) => [s, i + 1]));
}

/** The crossword of a set, for the sheet's variant. */
export function buildCrossword(item: string, variant = currentVariant()): Crossword {
  const set = rebusSetOf(item)!;
  const kind = rebusKindOf(item)!;
  const { count, maxCols, maxRows } = REBUS_SPEC[`${kind}:${set.level}`];
  const pool = rebusPool(item);
  const rand = rng(seedOf(vkey(item, variant)));
  for (let attempt = 0; attempt < 400; attempt++) {
    const placed = placeWords(pool, count, maxCols, maxRows, rand);
    if (!placed) continue;
    const r0 = Math.min(...placed.map((p) => p.row));
    const c0 = Math.min(...placed.map((p) => p.col));
    for (const p of placed) {
      p.row -= r0;
      p.col -= c0;
    }
    const rows = Math.max(...placed.map((p) => p.row + (p.dir === 'down' ? p.letters.length : 1)));
    const cols = Math.max(...placed.map((p) => p.col + (p.dir === 'across' ? p.letters.length : 1)));
    const grid: (string | null)[] = Array(rows * cols).fill(null);
    for (const p of placed) p.letters.forEach((ch, k) => (grid[(p.row + STEP[p.dir][0] * k) * cols + p.col + STEP[p.dir][1] * k] = ch));
    const numbers = numbered(placed, cols);
    const words: CwWord[] = placed
      .map((p) => ({ answer: p.letters.join(''), letters: p.letters, row: p.row, col: p.col, dir: p.dir, n: numbers.get(p.row * cols + p.col)!, clue: p.entry.clue, picture: p.entry.picture }))
      .sort((a, b) => (a.dir === b.dir ? a.n - b.n : a.dir === 'across' ? -1 : 1));
    const cw: Crossword = { rows, cols, grid, words, given: set.level === 'CP' };
    if (crosswordOk(cw)) return cw;
  }
  throw new Error(`rebus: no grid for ${item} (variant ${variant})`);
}

// ───────────────────────── the hidden word ─────────────────────────

/** The hidden words of a set. */
export function hiddenWordsOf(set: RebusSet): string[] {
  return HIDDEN_WORDS[`${set.level}:${set.theme}`];
}

/** The rows for a hidden word, or null when some letter has no word left that fits. */
function vertRows(hidden: string, pool: Entry[], maxCols: number, rand: () => number): { rows: VertRow[]; keyCol: number; cols: number } | null {
  const rows: VertRow[] = [];
  let left = 0;
  let right = 0;
  for (const L of lettersOf(hidden)) {
    const options = shuffle(pool, rand)
      .filter((e) => !rows.some((r) => r.answer === lettersOf(e.word).join('') || cluesClash({ word: r.answer, clue: r.clue }, e)))
      .filter((e) => lettersOf(e.word).join('') !== hidden && !cluesClash({ word: hidden, clue: '' }, e))
      .flatMap((e) => {
        const ls = lettersOf(e.word);
        return ls.flatMap((ch, k) => (ch === L ? [{ e, ls, k, width: Math.max(left, k) + Math.max(right, ls.length - 1 - k) + 1 }] : []));
      })
      .filter((o) => o.width <= maxCols);
    if (!options.length) return null;
    // the narrowest grid first, a word chosen at random among those as narrow
    const narrow = Math.min(...options.map((o) => o.width));
    const near = options.filter((o) => o.width <= narrow + 1);
    const o = near[Math.floor(rand() * near.length)];
    rows.push({ answer: o.ls.join(''), letters: o.ls, key: o.k, clue: o.e.clue, picture: o.e.picture });
    left = Math.max(left, o.k);
    right = Math.max(right, o.ls.length - 1 - o.k);
  }
  return { rows, keyCol: left, cols: left + right + 1 };
}

/** The hidden words of a set in the order the variants take them. */
export function hiddenOrder(item: string): string[] {
  return shuffle(hiddenWordsOf(rebusSetOf(item)!), rng(seedOf(`${item}:order`)));
}

/** The rebus with a hidden word of a set, for the sheet's variant. */
export function buildVertRebus(item: string, variant = currentVariant()): VertRebus {
  const set = rebusSetOf(item)!;
  const { maxCols } = REBUS_SPEC[`rebvert:${set.level}`];
  const pool = rebusPool(item);
  const rand = rng(seedOf(vkey(item, variant)));
  // variant after variant, the hidden words in turn (a shuffled order), then other rows for them
  const order = hiddenOrder(item);
  const start = (variant - 1) % order.length;
  for (let attempt = 0; attempt < 200; attempt++) {
    const hidden = order[(start + attempt) % order.length];
    const built = vertRows(hidden, pool, maxCols, rand);
    if (built) return { hidden, ...built, given: set.level === 'CP' };
  }
  throw new Error(`rebus: no rows for ${item} (variant ${variant})`);
}

/** The class of a set. */
export const rebusLevelOf = (item: string): RebusLevel => rebusSetOf(item)!.level;
