import type { Level } from './catalog';
import { makeRng, pick, shuffle, type Rng } from './rng';

/**
 * „Sudoku cu imagini”: a 4 × 4 square with four pictures; on every row, column and 2 × 2 box each
 * picture once. Every puzzle has exactly one solution, and it can be filled one cell at a time by
 * looking at what is missing (a cell with one picture left, or a picture with one place left in a
 * row, column or box): no guessing. Pure, no DOM.
 */

/** 16 cells, row by row; 0–3 a picture, -1 an empty cell. */
export type Grid = number[];

export const SIZE = 4;

/** The picture sets: four things of one kind, different in shape and colour; [emoji, name, „there is already …”]. */
export const SUDOKU_SETS: { name: string; pictures: [string, string, string][] }[] = [
  { name: 'fructe', pictures: [['🍎', 'măr', 'un măr'], ['🍌', 'banană', 'o banană'], ['🍐', 'pară', 'o pară'], ['🍇', 'struguri', 'struguri']] },
  { name: 'animale', pictures: [['🐱', 'pisică', 'o pisică'], ['🐸', 'broască', 'o broască'], ['🐷', 'porc', 'un porc'], ['🐻', 'urs', 'un urs']] },
  { name: 'jucării', pictures: [['🎈', 'balon', 'un balon'], ['⚽', 'minge', 'o minge'], ['🧸', 'ursuleț', 'un ursuleț'], ['🪁', 'zmeu', 'un zmeu']] },
  { name: 'plante', pictures: [['🌻', 'floarea-soarelui', 'o floare-a-soarelui'], ['🌷', 'lalea', 'o lalea'], ['🌵', 'cactus', 'un cactus'], ['🍄', 'ciupercă', 'o ciupercă']] },
];

export const SUDOKU_PICTURES = SUDOKU_SETS.flatMap((s) => s.pictures.map(([e]) => e));

/** Empty cells on each row: level 1 two on every row, then more. */
export const SUDOKU_HOLES: Record<Level, number[]> = { 1: [2, 2, 2, 2], 2: [2, 3, 2, 3], 3: [3, 3, 3, 3] };

const row = (i: number) => Math.floor(i / SIZE);
const col = (i: number) => i % SIZE;
const box = (i: number) => Math.floor(row(i) / 2) * 2 + Math.floor(col(i) / 2);

/** The cells that see cell i (same row, column or box), i itself left out. */
export const PEERS: number[][] = Array.from({ length: 16 }, (_, i) =>
  Array.from({ length: 16 }, (_, j) => j).filter((j) => j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i))),
);

const UNITS: number[][] = [
  ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)),
  ...[0, 1, 2, 3].map((b) => Array.from({ length: 16 }, (_, i) => i).filter((i) => box(i) === b)),
];

export function candidates(grid: Grid, i: number): number[] {
  const seen = new Set(PEERS[i].map((j) => grid[j]));
  return [0, 1, 2, 3].filter((v) => !seen.has(v));
}

/** How many solutions, counted up to `limit`. */
export function countSolutions(grid: Grid, limit = 2): number {
  const g = [...grid];
  let found = 0;
  const go = (): void => {
    if (found >= limit) return;
    const i = g.indexOf(-1);
    if (i < 0) {
      found++;
      return;
    }
    for (const v of candidates(g, i)) {
      g[i] = v;
      go();
      g[i] = -1;
    }
  };
  go();
  return found;
}

/** Whether the puzzle fills by singles alone: a cell with one candidate, or a value with one place in a unit. */
export function solvesBySingles(grid: Grid): boolean {
  const g = [...grid];
  for (;;) {
    const empty = g.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    if (!empty.length) return true;
    let moved = false;
    for (const i of empty) {
      const c = candidates(g, i);
      if (c.length === 1) {
        g[i] = c[0];
        moved = true;
      }
    }
    if (moved) continue;
    for (const unit of UNITS) {
      for (let v = 0; v < 4; v++) {
        if (unit.some((i) => g[i] === v)) continue;
        const places = unit.filter((i) => g[i] < 0 && candidates(g, i).includes(v));
        if (places.length === 1) {
          g[places[0]] = v;
          moved = true;
        }
      }
    }
    if (!moved) return false;
  }
}

/** A full grid: a base one with its rows, columns, bands, stacks and values shuffled (all 288 can come). */
export function fullGrid(rng: Rng): Grid {
  const base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0];
  const bands = shuffle([0, 1], rng);
  const rows = bands.flatMap((b) => shuffle([b * 2, b * 2 + 1], rng));
  const stacks = shuffle([0, 1], rng);
  const cols = stacks.flatMap((s) => shuffle([s * 2, s * 2 + 1], rng));
  const values = shuffle([0, 1, 2, 3], rng);
  const transpose = rng() < 0.5;
  return Array.from({ length: 16 }, (_, i) => {
    const r = rows[row(i)];
    const c = cols[col(i)];
    return values[transpose ? base[c * 4 + r] : base[r * 4 + c]];
  });
}

export interface SudokuPuzzle {
  solution: Grid;
  puzzle: Grid;
  /** The picture set: [emoji, name, „un măr”] for the values 0–3. */
  pictures: [string, string, string][];
}

export function sudokuPuzzle(level: Level, seed: number): SudokuPuzzle {
  const rng = makeRng(seed);
  const pictures = pick(SUDOKU_SETS, rng).pictures;
  const holes = SUDOKU_HOLES[level];
  for (let attempt = 0; ; attempt++) {
    const solution = fullGrid(rng);
    const counts = shuffle(holes, rng);
    for (let tries = 0; tries < 40; tries++) {
      const puzzle = [...solution];
      counts.forEach((k, r) => {
        for (const c of shuffle([0, 1, 2, 3], rng).slice(0, k)) puzzle[r * 4 + c] = -1;
      });
      if (countSolutions(puzzle) === 1 && solvesBySingles(puzzle)) return { solution, puzzle, pictures };
    }
    if (attempt > 200) throw new Error('no sudoku found'); // never happens: tested over many seeds
  }
}

/** Where a value placed in cell i clashes with a picture already there: the cells of its row, column or box. */
export function clashes(grid: Grid, i: number, v: number): { cells: number[]; where: 'rând' | 'coloană' | 'pătrat' | null } {
  const cells = PEERS[i].filter((j) => grid[j] === v);
  if (!cells.length) return { cells, where: null };
  const j = cells[0];
  return { cells, where: row(j) === row(i) ? 'rând' : col(j) === col(i) ? 'coloană' : 'pătrat' };
}
