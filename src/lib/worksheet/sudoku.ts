import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { FISE2_LEVELS, type Fise2Level } from './fise2-sets';

/**
 * „Sudoku pentru copii” (fise2-sets.ts): small sudoku with one solution each, made by a seeded generator (the set, the
 * puzzle's place on the page and the variant of the sheet):
 *
 * - 4 × 4, boxes of 2 × 2: with pictures in clasa pregătitoare (fruits, animals), with the numbers 1–4 in clasa I;
 * - 6 × 6, boxes of 2 rows × 3 columns, with the numbers 1–6, in clasa a II-a.
 *
 * A full grid is drawn first (backtracking with the candidates in a seeded order), then cells are emptied one by one in a
 * seeded order, each only if the puzzle keeps exactly one solution (the solver counts up to two), until the set's number
 * of givens: more givens, an easier puzzle. Four different puzzles a page.
 */

export interface SudokuSpec {
  size: 4 | 6;
  /** The cells written in at the start. */
  givens: number;
  /** The pictures instead of the numbers 1…4 (clasa pregătitoare). */
  pictures?: string[];
  /** The names of the pictures, for the answers page. */
  names?: string[];
}

/** The sets (the class of each: FISE2_LEVELS.sudoku). */
export const SUDOKU_SPECS: SudokuSpec[] = [
  { size: 4, givens: 10, pictures: ['🍎', '🍌', '🍇', '🍓'], names: ['măr', 'banană', 'struguri', 'căpșună'] },
  { size: 4, givens: 8, pictures: ['🐱', '🐶', '🐰', '🐻'], names: ['pisică', 'câine', 'iepure', 'urs'] },
  { size: 4, givens: 8 },
  { size: 4, givens: 6 },
  { size: 6, givens: 20 },
  { size: 6, givens: 14 },
];

export const SUDOKU_PER_PAGE = 4;

export interface Sudoku {
  size: 4 | 6;
  /** The rows and columns of a box. */
  box: [number, number];
  /** The solution, row after row, values 1…size. */
  solution: number[];
  /** Which cells are written in at the start. */
  given: boolean[];
}

export interface SudokuSheet {
  level: Exclude<Fise2Level, 'presc'>;
  spec: SudokuSpec;
  puzzles: Sudoku[];
}

export const boxOf = (size: 4 | 6): [number, number] => (size === 4 ? [2, 2] : [2, 3]);

/** The cells that see cell i: its row, its column, its box. */
function peers(size: number, box: [number, number]): number[][] {
  return Array.from({ length: size * size }, (_, i) => {
    const r = Math.floor(i / size), c = i % size;
    const br = Math.floor(r / box[0]) * box[0], bc = Math.floor(c / box[1]) * box[1];
    const out = new Set<number>();
    for (let k = 0; k < size; k++) {
      out.add(r * size + k);
      out.add(k * size + c);
    }
    for (let y = br; y < br + box[0]; y++) for (let x = bc; x < bc + box[1]; x++) out.add(y * size + x);
    out.delete(i);
    return [...out];
  });
}

/** How many solutions a grid has (0 for an empty cell), counted up to `limit`. */
export function countSolutions(cells: number[], size: number, box: [number, number], limit = 2): number {
  const p = peers(size, box);
  const grid = [...cells];
  let found = 0;
  const go = (): void => {
    if (found >= limit) return;
    // the empty cell with the fewest candidates
    let best = -1;
    let bestCands: number[] = [];
    for (let i = 0; i < grid.length; i++) {
      if (grid[i]) continue;
      const used = new Set(p[i].map((j) => grid[j]));
      const cands = Array.from({ length: size }, (_, k) => k + 1).filter((v) => !used.has(v));
      if (best < 0 || cands.length < bestCands.length) {
        best = i;
        bestCands = cands;
        if (!cands.length) return;
      }
    }
    if (best < 0) {
      found++;
      return;
    }
    for (const v of bestCands) {
      grid[best] = v;
      go();
      grid[best] = 0;
      if (found >= limit) return;
    }
  };
  go();
  return found;
}

/** Whether a full grid keeps the rules: every value once in every row, column and box. */
export function isValidSolution(solution: number[], size: number, box: [number, number]): boolean {
  const p = peers(size, box);
  return solution.length === size * size && solution.every((v, i) => v >= 1 && v <= size && p[i].every((j) => solution[j] !== v));
}

/** A full grid, the candidates tried in a seeded order. */
function fullGrid(size: 4 | 6, box: [number, number], rand: () => number): number[] {
  const p = peers(size, box);
  const grid: number[] = Array(size * size).fill(0);
  const go = (i: number): boolean => {
    if (i === grid.length) return true;
    const used = new Set(p[i].map((j) => grid[j]));
    for (const v of shuffle(Array.from({ length: size }, (_, k) => k + 1), rand)) {
      if (used.has(v)) continue;
      grid[i] = v;
      if (go(i + 1)) return true;
      grid[i] = 0;
    }
    return false;
  };
  go(0);
  return grid;
}

/** One puzzle with exactly one solution and (as near as it can) the number of givens asked for. */
export function makeSudoku(size: 4 | 6, givens: number, rand: () => number): Sudoku {
  const box = boxOf(size);
  const solution = fullGrid(size, box, rand);
  const cells = [...solution];
  let left = cells.length;
  for (const i of shuffle(Array.from({ length: cells.length }, (_, k) => k), rand)) {
    if (left <= givens) break;
    const v = cells[i];
    cells[i] = 0;
    if (countSolutions(cells, size, box) === 1) left--;
    else cells[i] = v;
  }
  return { size, box, solution, given: cells.map((v) => v > 0) };
}

/** The four puzzles of a set's page: different from each other. */
export function sudokuSheet(n: number, variant = currentVariant()): SudokuSheet {
  const spec = SUDOKU_SPECS[n - 1];
  const level = FISE2_LEVELS.sudoku[n - 1] as SudokuSheet['level'];
  const rand = rng(seedOf(vkey(`sudoku:${n}`, variant)));
  const puzzles: Sudoku[] = [];
  const seen = new Set<string>();
  for (let t = 0; puzzles.length < SUDOKU_PER_PAGE && t < 60; t++) {
    const p = makeSudoku(spec.size, spec.givens, rand);
    const key = p.solution.map((v, i) => (p.given[i] ? v : 0)).join('');
    if (seen.has(key)) continue;
    seen.add(key);
    puzzles.push(p);
  }
  return { level, spec, puzzles };
}

/** A row of a solution as the answers page writes it: „1 3 2 4”, or the names of the pictures. */
export function sudokuRowText(spec: SudokuSpec, row: number[]): string {
  return spec.names ? row.map((v) => spec.names![v - 1]).join(', ') : row.join(' ');
}
