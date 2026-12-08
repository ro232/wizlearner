import { currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import { SIR_LEVELS, type SirLevel } from './siruri-sets';

/**
 * „Șiruri cu imagini” (siruri-sets.ts): repeating picture patterns for grădiniță and clasa pregătitoare, made by a seeded
 * generator (the set and the variant of the sheet: variant 1 is the same sheet every time, „Altă variantă” draws others).
 *
 * Every row repeats a unit (AB, AAB, ABB, ABC) from its first cell, and shows at least two whole units before the first box
 * to fill (or before the wrong picture), so the rule can be seen. The pictures of a row come from one theme (shapes and
 * colours, fruits, animals, sky and nature, toys) and differ from each other both in colour and in shape (never an apple
 * next to a cherry, never two animal faces); a picture is used once on a page where the pools allow it. The sets where the
 * child draws use only pictures simple to draw (or to colour as a box of their colour). Only pictures of icons.json, none of
 * the words of hints/picture-words.ts, and two triangles drawn with the shapes of the sorting sheets (sorting-pages.ts).
 *
 * The tasks: circle what comes next among two pictures (`circle`), draw it (`draw`), draw the next two (`cont`), circle the
 * one wrong picture (`mistake`), draw the one missing inside the row (`middle`); the sets of clasa pregătitoare end with a
 * row of empty boxes where the child invents a pattern. The first row of every set is the example.
 */

/** Colour families: red, pink, orange, yellow, green, blue, purple, brown, black / grey / white. */
export type SirColour = 'R' | 'I' | 'O' | 'Y' | 'G' | 'B' | 'P' | 'N' | 'K';
export type SirTheme = 'forme' | 'fructe' | 'animale' | 'natura' | 'jucarii';
export const SIR_THEMES: SirTheme[] = ['forme', 'fructe', 'animale', 'natura', 'jucarii'];

export interface SirPicture {
  /** An emoji of icons.json, or a drawn shape ("tri:verde": TRIANGLES). */
  pic: string;
  /** What the adult reads on the answers page. */
  name: string;
  colour: SirColour;
  /** The outline: two pictures with the same one never share a row. */
  shape: string;
  themes: SirTheme[];
  /** Simple enough for a child of 5–6 to draw: the only pictures of the sets where the child draws. */
  easy: boolean;
}

/** Colours a child may mix up on paper (or that print alike): never in the same row. */
const CLOSE = new Set(['R-I', 'R-O', 'I-P', 'O-Y', 'O-N', 'B-P']);

/** The drawn shapes: the triangle of the sorting sheets, in the colours of the square pictures (🟩, 🟦). */
export const TRIANGLES: Record<string, { fill: string }> = {
  'tri:verde': { fill: '#78B159' },
  'tri:albastru': { fill: '#55ACEE' },
};

const p = (pic: string, name: string, colour: SirColour, shape: string, themes: SirTheme[], easy = true): SirPicture => ({ pic, name, colour, shape, themes, easy });

/** The pictures of the sheets, theme by theme; every one looked at in print (an orange star ⭐ is yellow here: #FFAC33). */
export const SIR_PICTURES: SirPicture[] = [
  // shapes and colours (the shape pictures of icons.json, and two triangles)
  p('🔴', 'cerc roșu', 'R', 'circle', ['forme']),
  p('🔵', 'cerc albastru', 'B', 'circle', ['forme']),
  p('🟥', 'pătrat roșu', 'R', 'square', ['forme']),
  p('🟨', 'pătrat galben', 'Y', 'square', ['forme']),
  p('🟦', 'pătrat albastru', 'B', 'square', ['forme']),
  p('🟩', 'pătrat verde', 'G', 'square', ['forme']),
  p('🟪', 'pătrat mov', 'P', 'square', ['forme']),
  p('🟧', 'pătrat portocaliu', 'O', 'square', ['forme']),
  p('tri:verde', 'triunghi verde', 'G', 'triangle', ['forme']),
  p('tri:albastru', 'triunghi albastru', 'B', 'triangle', ['forme']),
  p('⭐', 'stea', 'Y', 'star', ['forme', 'natura']),
  p('❤️', 'inimă', 'R', 'heart', ['forme']),
  // fruits and vegetables: an apple, a pear and a lemon are all round, a banana and a carrot both long
  p('🍎', 'măr', 'R', 'round', ['fructe']),
  p('🍐', 'pară', 'G', 'round', ['fructe']),
  p('🍋', 'lămâie', 'Y', 'round', ['fructe']),
  p('🍌', 'banană', 'Y', 'long', ['fructe']),
  p('🥕', 'morcov', 'O', 'long', ['fructe']),
  p('🍇', 'struguri', 'P', 'bunch', ['fructe']),
  p('🍓', 'căpșună', 'R', 'berry', ['fructe']),
  p('🍉', 'pepene', 'R', 'slice', ['fructe']),
  p('🥦', 'broccoli', 'G', 'tree', ['fructe'], false),
  // animals: whole bodies, except three faces, which never meet in a row
  p('🐟', 'pește', 'B', 'fish', ['animale']),
  p('🐥', 'pui', 'Y', 'bird', ['animale']),
  p('🦋', 'fluture', 'B', 'butterfly', ['animale']),
  p('🐢', 'țestoasă', 'G', 'turtle', ['animale'], false),
  p('🦀', 'crab', 'R', 'crab', ['animale'], false),
  p('🐘', 'elefant', 'K', 'elephant', ['animale'], false),
  p('🐙', 'caracatiță', 'P', 'octopus', ['animale'], false),
  p('🦔', 'arici', 'N', 'hedgehog', ['animale'], false),
  p('🐝', 'albină', 'Y', 'insect', ['animale'], false),
  p('🐧', 'pinguin', 'K', 'penguin', ['animale'], false),
  p('🐷', 'porc', 'I', 'face', ['animale'], false),
  p('🐸', 'broască', 'G', 'face', ['animale'], false),
  p('🦊', 'vulpe', 'O', 'face', ['animale'], false),
  // the sky and nature
  p('☀️', 'soare', 'Y', 'sun', ['natura']),
  p('🌙', 'lună', 'Y', 'moon', ['natura']),
  p('💧', 'picătură', 'B', 'drop', ['natura']),
  p('❄️', 'fulg', 'B', 'snowflake', ['natura']),
  p('🌲', 'brad', 'G', 'tree', ['natura']),
  p('🍁', 'frunză', 'R', 'leaf', ['natura']),
  p('🍄', 'ciupercă', 'R', 'mushroom', ['natura']),
  p('🌸', 'floare', 'I', 'flower', ['natura']),
  p('🌻', 'floarea-soarelui', 'Y', 'flower', ['natura'], false),
  // toys and things
  p('⚽', 'minge', 'K', 'ball', ['jucarii']),
  p('🎈', 'balon', 'R', 'balloon', ['jucarii']),
  p('🔔', 'clopoțel', 'Y', 'bell', ['jucarii']),
  p('☂️', 'umbrelă', 'P', 'umbrella', ['jucarii']),
  p('👕', 'tricou', 'B', 'shirt', ['jucarii']),
  p('🍭', 'acadea', 'I', 'lollipop', ['jucarii']),
  p('🔑', 'cheie', 'N', 'key', ['jucarii']),
  p('✏️', 'creion', 'Y', 'pencil', ['jucarii'], false),
  p('🧸', 'ursuleț', 'N', 'bear', ['jucarii'], false),
  p('🚗', 'mașină', 'R', 'car', ['jucarii'], false),
];

const BY_PIC = new Map(SIR_PICTURES.map((x) => [x.pic, x]));

export function sirPicture(pic: string): SirPicture {
  const x = BY_PIC.get(pic);
  if (!x) throw new Error(`not a picture of „Șiruri cu imagini”: ${pic}`);
  return x;
}

/** The name of a picture, for the answers page. */
export const sirName = (pic: string): string => sirPicture(pic).name;

/** Two pictures that may share a row: other colour (not a close one) and other outline. */
export function distinctPictures(a: string, b: string): boolean {
  const x = sirPicture(a), y = sirPicture(b);
  if (a === b || x.shape === y.shape || x.colour === y.colour) return false;
  return !CLOSE.has(`${x.colour}-${y.colour}`) && !CLOSE.has(`${y.colour}-${x.colour}`);
}

// ───────────────────────── the rows ─────────────────────────

export type SirTask = 'circle' | 'draw' | 'cont' | 'mistake' | 'middle';
export type SirUnitKind = 'AB' | 'AAB' | 'ABB' | 'ABC';
/** Each unit as places among its pictures. */
export const UNIT_PLACES: Record<SirUnitKind, number[]> = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2] };

export interface SirRow {
  task: SirTask;
  kind: SirUnitKind;
  theme: SirTheme;
  /** The repeating unit, as pictures. */
  unit: string[];
  /** The whole row as the rule makes it: seq[i] = unit[i % unit.length]. */
  seq: string[];
  /** What is printed in each cell: a picture, or null for a box the child fills. */
  shown: (string | null)[];
  /** The boxes to fill, left to right. */
  gaps: number[];
  /** The two pictures to choose from, the right one among them (circle). */
  options?: string[];
  /** The cell with the wrong picture (mistake): shown[wrong] ≠ seq[wrong]. */
  wrong?: number;
  example: boolean;
}

export interface SirSpec {
  task: SirTask;
  /** The units of the rows, the example first; null: drawn by the variant (TAIL). */
  kinds: (SirUnitKind | null)[];
  /** Cells of the longest row, the boxes included: the width of the grid. */
  cells: number;
  /** The fewest pictures before the box at the end (circle, draw, cont): at least two units anyway. */
  minShown: number;
  /** Only pictures simple to draw. */
  easy: boolean;
  /** A last row of empty boxes: „Inventează tu un șir”. */
  invent: boolean;
}

/** The units of clasa pregătitoare: AB to start (the example), then AAB and ABB in either order, ABC, and one more. */
const CP_KINDS: (SirUnitKind | null)[] = ['AB', 'AB', null, null, 'ABC', null];

/** The sets, set 1 first (their classes: SIR_LEVELS). */
export const SIR_SPECS: SirSpec[] = [
  { task: 'circle', kinds: ['AB', 'AB', 'AB', 'AB', 'AB', 'AB'], cells: 7, minShown: 5, easy: false, invent: false },
  { task: 'draw', kinds: ['AB', 'AB', 'AB', 'AB', 'AB', 'AB'], cells: 7, minShown: 5, easy: true, invent: false },
  { task: 'circle', kinds: ['AAB', 'ABB', 'AAB', 'ABB', 'AAB', 'ABB'], cells: 9, minShown: 6, easy: false, invent: false },
  { task: 'cont', kinds: CP_KINDS, cells: 9, minShown: 5, easy: true, invent: true },
  { task: 'mistake', kinds: CP_KINDS, cells: 9, minShown: 0, easy: false, invent: true },
  { task: 'middle', kinds: CP_KINDS, cells: 9, minShown: 0, easy: true, invent: true },
];

export interface SirSheet {
  set: number;
  level: SirLevel;
  spec: SirSpec;
  rows: SirRow[];
}

const pick = <T>(rand: () => number, xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];

/** The pictures of a theme the row may use (only the simple ones where the child draws). */
function pool(theme: SirTheme, easy: boolean): string[] {
  return SIR_PICTURES.filter((x) => x.themes.includes(theme) && (!easy || x.easy)).map((x) => x.pic);
}

/** `k` pictures of the list, each distinct from the others (null when the list has no such group). */
function distinctGroup(rand: () => number, list: string[], k: number): string[] | null {
  for (let tries = 0; tries < 30; tries++) {
    const out: string[] = [];
    for (const c of shuffle(list, rand)) {
      if (out.every((o) => distinctPictures(o, c))) out.push(c);
      if (out.length === k) return out;
    }
  }
  return null;
}

/** Which cell of the unit the box takes: spread over the rows, so „the first picture again” is not always the answer. */
function balanced<T>(rand: () => number, choices: T[], key: (c: T) => number, seen: Map<number, number>): T {
  const least = Math.min(...choices.map((c) => seen.get(key(c)) ?? 0));
  const best = choices.filter((c) => (seen.get(key(c)) ?? 0) === least);
  const c = pick(rand, best);
  seen.set(key(c), (seen.get(key(c)) ?? 0) + 1);
  return c;
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/** Whether a row of pictures repeats its first `period` cells to its end. */
export function repeatsWith(cells: readonly string[], period: number): boolean {
  return cells.every((c, i) => c === cells[i % period]);
}

/**
 * The cells of a mistake row where one other picture (one of the row's) would make the whole row repeat a unit of 2–4
 * pictures at least twice: the generator keeps a row only when exactly one cell is such a place.
 */
export function mistakeFixes(cells: readonly string[]): number[] {
  const pics = Array.from(new Set(cells));
  const out: number[] = [];
  cells.forEach((c, i) => {
    const fixed = pics.some((q) => q !== c && [2, 3, 4].some((per) => cells.length >= 2 * per && repeatsWith(cells.map((x, j) => (j === i ? q : x)), per)));
    if (fixed) out.push(i);
  });
  return out;
}

function makeRow(rand: () => number, spec: SirSpec, kind: SirUnitKind, theme: SirTheme, pics: string[], example: boolean, seen: Map<number, number>): SirRow | null {
  const unit = UNIT_PLACES[kind].map((k) => pics[k]);
  const L = unit.length;
  const base = { task: spec.task, kind, theme, unit, example };
  const repeat = (n: number) => Array.from({ length: n }, (_, i) => unit[i % L]);
  switch (spec.task) {
    case 'circle':
    case 'draw':
    case 'cont': {
      const boxes = spec.task === 'cont' ? 2 : 1;
      const lengths = range(Math.max(2 * L, spec.minShown), spec.cells - boxes);
      const shownN = balanced(rand, lengths, (n) => n % L, seen);
      const seq = repeat(shownN + boxes);
      const gaps = range(shownN, shownN + boxes - 1);
      const shown = seq.map((c, i) => (gaps.includes(i) ? null : c));
      const row: SirRow = { ...base, seq, shown, gaps };
      if (spec.task === 'circle') row.options = shuffle(Array.from(new Set(unit)), rand);
      return row;
    }
    case 'middle': {
      const seq = repeat(spec.cells);
      // two whole units before the box, at least one picture after it: as near the middle as that allows, the cell of the
      // unit spread over the rows
      const places = range(2 * L, spec.cells - 2);
      const least = Math.min(...places.map((i) => seen.get(i % L) ?? 0));
      const g = pick(rand, places.filter((i) => (seen.get(i % L) ?? 0) === least).slice(0, 2));
      seen.set(g % L, least + 1);
      return { ...base, seq, shown: seq.map((c, i) => (i === g ? null : c)), gaps: [g] };
    }
    case 'mistake': {
      // AB rows are 7 pictures long: in 9, a unit of four (ABBB) would explain most single mistakes as well (mistakeFixes)
      const cells = L === 2 ? 7 : spec.cells;
      const seq = repeat(cells);
      // not in the first unit, two whole units untouched; one other picture of the row, the only cell that mends it. The
      // places spread over the page: the ones not taken yet first, the last cell only when nothing else will do
      const used = (w: number) => (seen.get(100 + w) ?? 0) * 2 + (w === cells - 1 ? 1 : 0);
      const places = shuffle(range(L, cells - 1), rand).sort((a, b) => used(a) - used(b));
      for (const w of places) {
        const intact = range(0, Math.floor(cells / L) - 1).filter((u) => w < u * L || w >= (u + 1) * L).length;
        if (intact < 2) continue;
        for (const q of shuffle(Array.from(new Set(unit)).filter((x) => x !== seq[w]), rand)) {
          const shown = seq.map((c, i) => (i === w ? q : c));
          const fixes = mistakeFixes(shown);
          if (fixes.length === 1 && fixes[0] === w) {
            seen.set(100 + w, (seen.get(100 + w) ?? 0) + 1);
            return { ...base, seq, shown, gaps: [], wrong: w };
          }
        }
      }
      return null;
    }
  }
}

/** The units of the rows of a set in a variant: CP_KINDS with AAB and ABB in either order and a last one drawn. */
function kindsOf(rand: () => number, spec: SirSpec): SirUnitKind[] {
  const two = shuffle<SirUnitKind>(['AAB', 'ABB'], rand);
  const tail: SirUnitKind[] = [two[0], two[1], pick<SirUnitKind>(rand, ['AAB', 'ABB', 'ABC'])];
  let k = 0;
  return spec.kinds.map((x) => x ?? tail[k++]);
}

/**
 * The rows of a „Șiruri cu imagini” sheet: one theme per row, never the same theme twice in a row, every picture of the page
 * once where the pools allow it.
 */
export function sirSheet(n: number, variant = currentVariant()): SirSheet {
  const spec = SIR_SPECS[n - 1];
  const rand = rng(seedOf(vkey(`sirimg:${n}`, variant)));
  const kinds = kindsOf(rand, spec);
  const used = new Set<string>();
  const seen = new Map<number, number>();
  let themes = shuffle(SIR_THEMES, rand);
  const rows: SirRow[] = [];
  let last: SirTheme | null = null;
  kinds.forEach((kind, i) => {
    const k = new Set(UNIT_PLACES[kind]).size;
    if (i % SIR_THEMES.length === 0 && i) themes = shuffle(SIR_THEMES, rand);
    // the theme of the row first, then the others; a picture already on the page only when nothing else is left
    const order = [...themes.slice(i % SIR_THEMES.length), ...themes.slice(0, i % SIR_THEMES.length)].filter((t) => t !== last);
    for (const fresh of [true, false]) {
      for (const theme of order) {
        const pics = distinctGroup(rand, pool(theme, spec.easy).filter((x) => !fresh || !used.has(x)), k);
        if (!pics) continue;
        const row = makeRow(rand, spec, kind, theme, pics, i === 0, seen);
        if (!row) continue;
        rows.push(row);
        pics.forEach((x) => used.add(x));
        last = theme;
        return;
      }
    }
    throw new Error(`sirimg:${n} row ${i + 1}: no pictures`);
  });
  return { set: n, level: SIR_LEVELS[n - 1], spec, rows };
}

/** What goes in the boxes of a row (circle, draw, cont, middle), or the right picture of the wrong cell (mistake). */
export function rowAnswer(row: SirRow): string[] {
  if (row.wrong !== undefined) return [row.seq[row.wrong]];
  return row.gaps.map((g) => row.seq[g]);
}
