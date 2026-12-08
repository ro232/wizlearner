import type { GameLevel } from './catalog';
import { makeRng, shuffle, type Rng } from './rng';
import { NO_RECENT, freshFirst, unlike, type Recent } from './recent';

/**
 * „Sudoku cu imagini”: a square of pictures, each picture once on every row and every column: 3 × 3 with
 * three pictures and no boxes (level 0, the easiest), 4 × 4 with four pictures and also once in every
 * 2 × 2 box (levels 1–3). Every puzzle has exactly one solution, and it can be filled one cell at a time
 * by looking at what is missing (a cell with one picture left, or a picture with one place left in a
 * row, column or box): no guessing. Pure, no DOM.
 */

/** The cells, row by row: 9 (3 × 3) or 16 (4 × 4); 0…size − 1 a picture, -1 an empty cell. */
export type Grid = number[];

/** The side of the 4 × 4 square (levels 1–3). */
export const SIZE = 4;

export type SudokuSize = 3 | 4;

/** The side of a level's square: 3 × 3 at level 0, 4 × 4 at levels 1–3. */
export const sizeOf = (level: GameLevel): SudokuSize => (level === 0 ? 3 : 4);

/** The side of a grid's square, from its number of cells. */
const sideOf = (grid: Grid): number => Math.round(Math.sqrt(grid.length));

/**
 * The picture sets: four things of one kind, different in shape and colour; [emoji, name, „there is already …”]. 3 × 3 takes
 * the first three. A set not used in the last sessions of the level comes first (games/recent.ts).
 */
export const SUDOKU_SETS: { name: string; pictures: [string, string, string][] }[] = [
  { name: 'fructe', pictures: [['🍎', 'măr', 'un măr'], ['🍌', 'banană', 'o banană'], ['🍐', 'pară', 'o pară'], ['🍇', 'struguri', 'struguri']] },
  { name: 'animale', pictures: [['🐱', 'pisică', 'o pisică'], ['🐸', 'broască', 'o broască'], ['🐷', 'porc', 'un porc'], ['🐻', 'urs', 'un urs']] },
  { name: 'jucării', pictures: [['🎈', 'balon', 'un balon'], ['⚽', 'minge', 'o minge'], ['🧸', 'ursuleț', 'un ursuleț'], ['🪁', 'zmeu', 'un zmeu']] },
  { name: 'plante', pictures: [['🌻', 'floarea-soarelui', 'o floare-a-soarelui'], ['🌷', 'lalea', 'o lalea'], ['🌵', 'cactus', 'un cactus'], ['🍄', 'ciupercă', 'o ciupercă']] },
  { name: 'animale de apă', pictures: [['🐟', 'pește', 'un pește'], ['🐙', 'caracatiță', 'o caracatiță'], ['🦀', 'crab', 'un crab'], ['🐢', 'țestoasă', 'o țestoasă']] },
  { name: 'cer', pictures: [['☀️', 'soare', 'un soare'], ['☁️', 'nor', 'un nor'], ['❄️', 'fulg', 'un fulg'], ['🌈', 'curcubeu', 'un curcubeu']] },
];

export const SUDOKU_PICTURES = SUDOKU_SETS.flatMap((s) => s.pictures.map(([e]) => e));

/** Empty cells on each row: level 0 (3 × 3) four in all, at most two on a row; level 1 two on every row, then more. */
export const SUDOKU_HOLES: Record<GameLevel, number[]> = { 0: [1, 2, 1], 1: [2, 2, 2, 2], 2: [2, 3, 2, 3], 3: [3, 3, 3, 3] };

interface Shape {
  row: (i: number) => number;
  col: (i: number) => number;
  /** The 2 × 2 box of a cell (4 × 4); null where there are no boxes (3 × 3). */
  box: ((i: number) => number) | null;
  /** The cells that see cell i (same row, column or box), i itself left out. */
  peers: number[][];
  /** The rows, the columns and the boxes. */
  units: number[][];
}

const range = (n: number) => Array.from({ length: n }, (_, k) => k);

function makeShape(size: number): Shape {
  const row = (i: number) => Math.floor(i / size);
  const col = (i: number) => i % size;
  const box = size === 4 ? (i: number) => Math.floor(row(i) / 2) * 2 + Math.floor(col(i) / 2) : null;
  const cells = range(size * size);
  return {
    row,
    col,
    box,
    peers: cells.map((i) => cells.filter((j) => j !== i && (row(j) === row(i) || col(j) === col(i) || (!!box && box(j) === box(i))))),
    units: [
      ...range(size).map((r) => range(size).map((c) => r * size + c)),
      ...range(size).map((c) => range(size).map((r) => r * size + c)),
      ...(box ? range(size).map((b) => cells.filter((i) => box(i) === b)) : []),
    ],
  };
}

const SHAPES: Record<SudokuSize, Shape> = { 3: makeShape(3), 4: makeShape(4) };
const shapeOf = (size: number): Shape => SHAPES[size as SudokuSize] ?? SHAPES[4];

/** The cells that see each cell of a square (same row, column or box), the cell itself left out. */
export function peersOf(size: SudokuSize): number[][] {
  return SHAPES[size].peers;
}

export function candidates(grid: Grid, i: number): number[] {
  const size = sideOf(grid);
  const seen = new Set(shapeOf(size).peers[i].map((j) => grid[j]));
  return range(size).filter((v) => !seen.has(v));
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
  const size = sideOf(grid);
  const { units } = shapeOf(size);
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
    for (const unit of units) {
      for (let v = 0; v < size; v++) {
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

/**
 * The two 4 × 4 squares every other one comes from by moving bands, rows, stacks, columns, values and a transposition:
 * the first gives 96 of the 288 squares, the second the other 192.
 */
const BASES_4: Grid[] = [
  [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0],
  [0, 1, 2, 3, 2, 3, 0, 1, 1, 2, 3, 0, 3, 0, 1, 2],
];

/**
 * A full grid: a base one with its rows, columns and values shuffled. 4 × 4: the bands, stacks and a transposition too,
 * from one of the two bases (the second twice as often, as it gives twice as many), so all 288 squares can come, each
 * as likely; 3 × 3: all 12 Latin squares can come.
 */
export function fullGrid(rng: Rng, size: SudokuSize = 4): Grid {
  if (size === 3) {
    const base = [0, 1, 2, 1, 2, 0, 2, 0, 1];
    const rows = shuffle([0, 1, 2], rng);
    const cols = shuffle([0, 1, 2], rng);
    const values = shuffle([0, 1, 2], rng);
    return range(9).map((i) => values[base[rows[Math.floor(i / 3)] * 3 + cols[i % 3]]]);
  }
  const { row, col } = SHAPES[4];
  const base = BASES_4[rng() < 1 / 3 ? 0 : 1];
  const bands = shuffle([0, 1], rng);
  const rows = bands.flatMap((b) => shuffle([b * 2, b * 2 + 1], rng));
  const stacks = shuffle([0, 1], rng);
  const cols = stacks.flatMap((s) => shuffle([s * 2, s * 2 + 1], rng));
  const values = shuffle([0, 1, 2, 3], rng);
  const transpose = rng() < 0.5;
  return range(16).map((i) => {
    const r = rows[row(i)];
    const c = cols[col(i)];
    return values[transpose ? base[c * 4 + r] : base[r * 4 + c]];
  });
}

export interface SudokuPuzzle {
  /** 3 (level 0) or 4. */
  size: SudokuSize;
  solution: Grid;
  puzzle: Grid;
  /** The picture set: [emoji, name, „un măr”] for the values 0…size − 1. */
  pictures: [string, string, string][];
}

/** The items of a session, for its memory (games/recent.ts): the square as shown (its cells and its solution) and its pictures („#fructe”). */
export function sudokuKeys(p: SudokuPuzzle): string[] {
  const set = SUDOKU_SETS.find((s) => s.pictures[0][0] === p.pictures[0][0]);
  return [`${p.puzzle.map((v) => (v < 0 ? '.' : v)).join('')}/${p.solution.join('')}`, `#${set?.name ?? p.pictures[0][0]}`];
}

/** A square: a picture set not used in the last sessions of the level first, and never one of the last squares again. */
export function sudokuPuzzle(level: GameLevel, seed: number, recent: Recent = NO_RECENT): SudokuPuzzle {
  const shown = new Set(recent.items.flat());
  return unlike(seed, recent, sudokuKeys, (rng, noise) => {
    // a square shown in the last sessions is built again from the next seed
    for (let k = 0; ; k++) {
      const p = puzzleFrom(level, k === 0 ? rng : makeRng(Math.floor(rng() * 0x7fffffff)), recent, noise);
      if (!shown.has(sudokuKeys(p)[0]) || k > 20) return p;
    }
  });
}

function puzzleFrom(level: GameLevel, rng: Rng, recent: Recent, noise: number): SudokuPuzzle {
  const size = sizeOf(level);
  const pictures = freshFirst(SUDOKU_SETS, (s) => `#${s.name}`, recent, rng, noise)[0].pictures.slice(0, size);
  const holes = SUDOKU_HOLES[level];
  for (let attempt = 0; ; attempt++) {
    const solution = fullGrid(rng, size);
    const counts = shuffle(holes, rng);
    for (let tries = 0; tries < 40; tries++) {
      const puzzle = [...solution];
      counts.forEach((k, r) => {
        for (const c of shuffle(range(size), rng).slice(0, k)) puzzle[r * size + c] = -1;
      });
      if (countSolutions(puzzle) === 1 && solvesBySingles(puzzle)) return { size, solution, puzzle, pictures };
    }
    if (attempt > 200) throw new Error('no sudoku found'); // never happens: tested over many seeds
  }
}

/** Where a value placed in cell i clashes with a picture already there: the cells of its row, column or box. */
export function clashes(grid: Grid, i: number, v: number): { cells: number[]; where: 'rând' | 'coloană' | 'pătrat' | null } {
  const { row, col, peers } = shapeOf(sideOf(grid));
  const cells = peers[i].filter((j) => grid[j] === v);
  if (!cells.length) return { cells, where: null };
  const j = cells[0];
  return { cells, where: row(j) === row(i) ? 'rând' : col(j) === col(i) ? 'coloană' : 'pătrat' };
}
