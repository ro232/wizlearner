import type { DrawOp, PageOps, Pt } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { getGlyph, normalizeKey } from '@/lib/glyphs/data';
import { flattenSubpath, pointAlong, polylineLength } from '@/lib/glyphs/geometry';
import { iconOps, hasIcon } from '@/lib/hints/icons';
import { glyphBounds } from '@/lib/glyphs/render';
import { madeWith, BRAND_NAME } from '@/lib/brand';
import { INK, ACCENT, PAPER, MUTED, itemOps, itemWidth, starPoints } from './rows';
import { buildPhonologyPage, isPhonologyItem, phonologyLabel } from './phonology-pages';
import { buildSortingPage, isSortingItem, sortingLabel } from './sorting-pages';
import { buildReadingPage, readingLabel } from './reading-pages';
import { isReadingItem } from './reading';
import { buildWordPage, wordLabel } from './words-pages';
import { isWordItem } from './word-sets';
import { buildFunPage, funLabel } from './fun-pages';
import { isFunItem } from './fun';
import { buildExplorePage, exploreLabel } from './explore-pages';
import { isExploreItem } from './explore';
import { buildSubjectPage, subjectLabel } from './subjects-pages';
import { isSubjectItem } from './subjects';
import { buildClrPage, clrLabel } from './clr-pages';
import { isClrItem } from './clr';
import { buildMemPage, memLabel } from './mem-pages';
import { isMemItem } from './mem';
import { buildM34Page, m34Label } from './m34-pages';
import { isM34Item } from './m34';
import { buildR34Pages, r34Label } from './r34-pages';
import { isR34Item } from './r34';
import { buildEn2Pages, en2Label } from './en2-pages';
import { isEn2Item } from './en2';
import { buildMorePage, moreLabel } from './more-pages';
import { isMoreItem } from './more-sets';
import { buildFise2Page, fise2Label } from './fise2-pages';
import { isFise2Item } from './fise2-sets';
import { buildSirPage, sirLabel } from './siruri-pages';
import { isSirItem } from './siruri-sets';
import { buildOrtPage, ortLabel } from './orto-pages';
import { isOrtItem } from './orto-sets';
import { buildM2Page, m2Label } from './mate2-pages';
import { isM2Item } from './mate2-sets';
import { buildLitruPage, litruLabel } from './litru-pages';
import { isLitruItem } from './litru-sets';
import { buildStiPage, stiLabel } from './stiinte-pages';
import { isStiItem } from './stiinte-sets';
// ── lot 4, clasa I (cls1-*.ts)
import { buildCls1Page, cls1Label } from './cls1-pages';
import { isCls1Item } from './cls1-sets';
// ── lot 5, clasa I, Comunicare (cls1b-*.ts)
import { buildCls1bPages, cls1bLabel } from './cls1b-pages';
import { isCls1bItem } from './cls1b-sets';
// ── lot 5, clasa a II-a (cls2-*.ts)
import { buildCls2Pages, cls2Label } from './cls2-pages';
import { isCls2Item } from './cls2-sets';
import { buildM4Page, m4Label } from './mate4-pages';
import { isM4Item } from './mate4-sets';
import { buildM5Page, m5Label } from './mate5-pages';
import { isM5Item } from './mate5-sets';
// ── lot 6, „Rebusuri” (rebus-*.ts)
import { buildRebusPage, rebusLabel } from './rebus-pages';
import { isRebusItem } from './rebus-sets';
// „Colorează” (desen-*.ts)
import { buildDesenPage, desenLabel } from './desen-pages';
import { isDesenItem } from './desen-sets';
import { buildP6Page, p6Label } from './p6-pages';
import { isP6Item } from './p6-sets';
import { buildMixPages, mixLabel } from './mix-pages';
import { buildTestPages } from './test-pages';
import { isMixItem } from './mix-sets';
import { buildLitPage, litLabel } from './lit-pages';
import { isLitItem } from './lit-sets';
import { currentVariant, vkey } from './variant';

/**
 * Full-page activities ("Jocuri"): find the letter, count and write, connect the dots.
 * Each selected item is one page. Items are strings so they live in WorksheetConfig
 * like everything else: "find:A", "count:5", "dots:star".
 *
 * Random layouts are seeded by the item itself and by the variant of the sheet („Altă variantă”,
 * variant.ts), so the preview and the PDF are identical and the same sheet comes out every time.
 */

export const DOT_SHAPES = ['star', 'heart', 'house', 'fish', 'boat', 'tree'] as const;
export type DotShape = (typeof DOT_SHAPES)[number];
export const DOT_SHAPE_LABELS: Record<DotShape, string> = { star: 'stea', heart: 'inimă', house: 'casă', fish: 'pește', boat: 'barcă', tree: 'brad' };
export const COUNT_RANGES = ['count:5', 'count:10'] as const;

export function isActivityItem(item: string): boolean {
  // „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku pentru copii” (fise2-sets.ts)
  if (isFise2Item(item)) return true;
  // „Șiruri cu imagini” (siruri-sets.ts)
  if (isSirItem(item)) return true;
  // the spelling, punctuation and vocabulary sheets of CP–II (orto-sets.ts)
  if (isOrtItem(item)) return true;
  // the second lot of mathematics sheets of CP–II (mate2-sets.ts)
  if (isM2Item(item)) return true;
  // the litre sheets of clasa I (litru-sets.ts)
  if (isLitruItem(item)) return true;
  // the science sheets of CP–II (stiinte-sets.ts)
  if (isStiItem(item)) return true;
  // ── lot 4: the clasa I sheets (cls1-sets.ts)
  if (isCls1Item(item)) return true;
  // ── lot 5: the clasa I sheets of Comunicare (cls1b-sets.ts)
  if (isCls1bItem(item)) return true;
  // ── lot 5: the clasa a II-a sheets (cls2-sets.ts)
  if (isCls2Item(item)) return true;
  // the fourth lot of mathematics sheets of clasa I–II (mate4-sets.ts)
  if (isM4Item(item)) return true;
  // the fifth lot of MEM sheets of clasa I–II (mate5-sets.ts)
  if (isM5Item(item)) return true;
  // ── lot 6: „Rebusuri” (rebus-sets.ts)
  if (isRebusItem(item)) return true;
  // „Colorează” (desen-sets.ts)
  if (isDesenItem(item)) return true;
  // the sixth lot: the gaps of the programmes of CP–II (p6-sets.ts)
  if (isP6Item(item)) return true;
  // „Fișă recapitulativă” (mix-sets.ts)
  if (isMixItem(item)) return true;
  return /^(find:.+|count:(5|10)|dots:(star|heart|house|fish|boat|tree))$/.test(item) || isPhonologyItem(item) || isSortingItem(item) || isReadingItem(item) || isWordItem(item) || isFunItem(item) || isExploreItem(item) || isClrItem(item) || isMemItem(item) || isSubjectItem(item) || isM34Item(item) || isR34Item(item) || isEn2Item(item) || isMoreItem(item) || isLitItem(item);
}

export function activityLabel(item: string): string {
  if (isFise2Item(item)) return fise2Label(item);
  if (isSirItem(item)) return sirLabel(item);
  if (isOrtItem(item)) return ortLabel(item);
  if (isM2Item(item)) return m2Label(item);
  if (isLitruItem(item)) return litruLabel(item);
  if (isStiItem(item)) return stiLabel(item);
  // ── lot 4: the clasa I sheets (cls1-pages.ts)
  if (isCls1Item(item)) return cls1Label(item);
  // ── lot 5: the clasa I sheets of Comunicare (cls1b-pages.ts)
  if (isCls1bItem(item)) return cls1bLabel(item);
  // ── lot 5: the clasa a II-a sheets (cls2-pages.ts)
  if (isCls2Item(item)) return cls2Label(item);
  if (isM4Item(item)) return m4Label(item);
  if (isM5Item(item)) return m5Label(item);
  if (isRebusItem(item)) return rebusLabel(item);
  if (isDesenItem(item)) return desenLabel(item);
  if (isP6Item(item)) return p6Label(item);
  if (isMixItem(item)) return mixLabel();
  if (isPhonologyItem(item)) return phonologyLabel(item);
  if (isSortingItem(item)) return sortingLabel(item);
  if (isReadingItem(item)) return readingLabel(item);
  if (isWordItem(item)) return wordLabel(item);
  if (isFunItem(item)) return funLabel(item);
  if (isExploreItem(item)) return exploreLabel(item);
  if (isSubjectItem(item)) return subjectLabel(item);
  if (isClrItem(item)) return clrLabel(item);
  if (isMemItem(item)) return memLabel(item);
  if (isM34Item(item)) return m34Label(item);
  if (isR34Item(item)) return r34Label(item);
  if (isEn2Item(item)) return en2Label(item);
  if (isMoreItem(item)) return moreLabel(item);
  if (isLitItem(item)) return litLabel(item);
  const [kind, arg] = item.split(':');
  if (kind === 'find') return `Găsește ${arg}`;
  if (kind === 'count') return `Numără 1–${arg}`;
  if (kind === 'dots') return `Puncte: ${DOT_SHAPE_LABELS[arg as DotShape] ?? arg}`;
  return item;
}

// ───────────────────────── seeded randomness ─────────────────────────

function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ───────────────────────── page frame ─────────────────────────

const W = 210;
const H = 297;
const M = 12;

function frame(ops: DrawOp[], config: WorksheetConfig, title: string, instruction: string): number {
  ops.push({ t: 'text', x: M, y: M + 6.5, text: title, size: 6.5, fill: INK, weight: 'bold' });
  ops.push({ t: 'text', x: M, y: M + 14.5, text: `Nume: ${config.childName?.trim() || '______________'}     Data: ____________`, size: 3.6, fill: '#334155' });
  ops.push({ t: 'text', x: W - M, y: M + 6, text: BRAND_NAME, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
  ops.push({ t: 'line', x1: M, y1: M + 18.5, x2: W - M, y2: M + 18.5, stroke: ACCENT, strokeWidth: 0.6 });
  ops.push({ t: 'text', x: M, y: M + 28, text: instruction, size: 4.6, fill: INK, weight: 'bold' });
  return M + 34;
}

function reward(ops: DrawOp[], text: string): void {
  const by = H - M - 18;
  ops.push({ t: 'rect', x: M, y: by, w: W - 2 * M, h: 16, rx: 2.5, fill: '#FFFBEB', stroke: '#FBBF24', strokeWidth: 0.4 });
  ops.push({ t: 'text', x: M + 5, y: by + 6.5, text: 'Bravo!', size: 4.4, fill: '#92400E', weight: 'bold' });
  ops.push({ t: 'text', x: M + 5, y: by + 12, text, size: 3, fill: '#B45309' });
  for (let i = 0; i < 5; i++) {
    ops.push({ t: 'polygon', points: starPoints(W - M - 8 - i * 13, by + 8, 5), stroke: '#D97706', strokeWidth: 0.5, fill: PAPER });
  }
}

function footer(ops: DrawOp[], tier: Tier): void {
  if (tier === 'free') ops.push({ t: 'text', x: W - M, y: H - M + 2, text: madeWith('ro'), size: 2.6, fill: '#94a3b8', align: 'right' });
}

// ───────────────────────── find the letter ─────────────────────────

export const LOOKALIKES: Record<string, string[]> = {
  A: ['V', 'H', 'Ă', 'Â', 'R'], Ă: ['A', 'Â', 'Ș'], Â: ['A', 'Ă', 'Î'], B: ['P', 'R', 'D', 'E'], C: ['O', 'G', 'Q'], D: ['O', 'P', 'B'],
  E: ['F', 'L', 'B'], F: ['E', 'P', 'T'], G: ['C', 'O', 'Q'], H: ['N', 'A', 'K'], I: ['L', 'T', 'Î'], Î: ['I', 'T', 'Â'], J: ['I', 'L', 'U'],
  K: ['X', 'R', 'H'], L: ['I', 'E', 'T'], M: ['N', 'W', 'V'], N: ['M', 'H', 'Z'], O: ['Q', 'C', 'D'], P: ['R', 'B', 'F'], Q: ['O', 'G', 'C'],
  R: ['P', 'B', 'K'], S: ['Ș', 'Z', 'C'], Ș: ['S', 'Ț', 'Ă'], T: ['Ț', 'I', 'L'], Ț: ['T', 'Ș', 'Î'], U: ['V', 'J', 'O'], V: ['U', 'W', 'Y'],
  W: ['M', 'V', 'N'], X: ['K', 'Y', 'Z'], Y: ['V', 'X', 'T'], Z: ['N', 'S', 'X'],
};
export const LOWER_LOOKALIKES: Record<string, string[]> = {
  b: ['d', 'p', 'h'], d: ['b', 'p', 'q'], p: ['q', 'b', 'd'], q: ['p', 'd', 'g'], n: ['m', 'u', 'h'], m: ['n', 'w'], u: ['n', 'v'],
  a: ['o', 'd', 'ă', 'â'], e: ['c', 'o'], i: ['l', 'j', 'î'], l: ['i', 't'], h: ['n', 'b'], g: ['q', 'y'], s: ['ș', 'z'], t: ['ț', 'f', 'l'],
};
const OTHERS = 'ABCDEFGHIJKLMNOPRSTUVZ'.split('');
/** Height of the band between the instruction and the grid that holds the model letter (mm). */
export const FIND_MODEL_BAND = 38;

/** The letters that differ only by their diacritic: the same sign with a mark, hard to tell apart at five. */
const TWINS = ['AĂÂ', 'IÎ', 'SȘ', 'TȚ'];

/** The other letters of a letter's family (A: Ă, Â; Ș: S), capitals. */
export function diacriticTwins(target: string): string[] {
  const t = target.toLocaleUpperCase('ro');
  const family = TWINS.find((f) => [...f].includes(t));
  return family ? [...family].filter((x) => x !== t) : [];
}

/**
 * The 42 letters of a „Găsește litera” grid, in reading order: 12 times the letter, the rest
 * mostly look-alikes. The page draws them and the answers page counts the letter in them.
 *
 * `preschool` (the sheet is for grădiniță): the diacritic twins of the letter are left out (no Ă or Â
 * among the letters around A, no Î for I, no Ș for S, no Ț for T, and the other way round): a child
 * of five who colours Ă for A has not made a mistake of looking. The other classes keep them.
 */
export function findGrid(target: string, lower: boolean, preschool = false, variant = currentVariant()): string[] {
  const t = lower ? target.toLowerCase() : target;
  const rand = rng(seedOf(vkey(`find:${t}`, variant)));
  const cells = 6 * 7;
  const targets = 12;
  const twins = preschool ? diacriticTwins(target).flatMap((x) => [x, x.toLocaleLowerCase('ro')]) : [];
  const pool = (lower
    ? LOWER_LOOKALIKES[t] ?? (LOOKALIKES[target] ?? []).map((x) => x.toLowerCase())
    : LOOKALIKES[target] ?? []).filter((x) => !twins.includes(x));
  const others = OTHERS.filter((x) => x !== target).map((x) => (lower ? x.toLowerCase() : x)).filter((x) => !twins.includes(x));
  const letters: string[] = [];
  for (let i = 0; i < cells - targets; i++) {
    // two thirds look-alikes (the point of the exercise), the rest any other letter
    const fromPool = pool.length && rand() < 0.66;
    letters.push(fromPool ? pool[Math.floor(rand() * pool.length)] : others[Math.floor(rand() * others.length)]);
  }
  for (let i = 0; i < targets; i++) letters.push(t);
  return shuffle(letters, rand);
}

function findPage(config: WorksheetConfig, target: string, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const lower = config.letterMode === 'lowercase';
  const t = lower ? target.toLowerCase() : target;
  const top = frame(ops, config, `Găsește litera ${t}`, `Colorează toate literele ${t}. Câte ai găsit?`);

  // the model, solid, with its numbered start dots: in its own band above the grid, sized so that
  // accents (Ă Â Î), the comma of Ș/Ț and tails (g j p q y) never reach the instruction or the grid
  const gy = top + FIND_MODEL_BAND;
  const model = getGlyph(t);
  if (model) {
    const b = glyphBounds(model, 10);
    const marks = 16; // room for the stroke numbers and arrows around the ink (glyph units)
    const s = Math.min(0.22, (FIND_MODEL_BAND - 5) / (b.maxY - b.minY + marks));
    ops.push({ t: 'group', tx: M + 9, ty: top + 1 + (marks / 2 - b.minY) * s, scale: s, ops: itemOps([model], { color: INK, strokeWidth: 10, variant: 'solid', startDots: true, arrows: true, accent: ACCENT, dotText: PAPER, paper: PAPER, minDotRadius: 1.4 / s }) });
  }
  // "how many?" box
  ops.push({ t: 'text', x: W - M - 32, y: top + 16, text: 'Am găsit:', size: 4, fill: INK, weight: 'bold', align: 'right' });
  ops.push({ t: 'rect', x: W - M - 28, y: top + 6, w: 28, h: 16, rx: 2, stroke: INK, strokeWidth: 0.6, dash: [1.4, 1.2] });

  const cols = 6;
  const rows = 7;
  const grid = findGrid(target, lower, config.curriculumLevel === 'presc');

  const gx = M;
  const cw = (W - 2 * M) / cols;
  const ch = (H - M - 22 - gy) / rows;
  // One size and one baseline for every letter of the grid, chosen so the highest ink (an
  // accent) and the lowest (the comma of Ș/Ț, a tail) both stay inside the box with a margin:
  // the comma of Ț used to touch the box edge.
  const PAD = 3; // mm between the ink and the box edge
  const inks = grid.map((ltr) => getGlyph(ltr)).filter(Boolean).map((g) => glyphBounds(g!, 10));
  const inkTop = Math.min(0, ...inks.map((b) => b.minY));
  const inkBottom = Math.max(100, ...inks.map((b) => b.maxY));
  const s = Math.min((ch - 3 - 2 * PAD) / (inkBottom - inkTop), (cw * 0.5) / 100);
  grid.forEach((ltr, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = gx + c * cw;
    const y = gy + r * ch;
    ops.push({ t: 'rect', x: x + 1.5, y: y + 1.5, w: cw - 3, h: ch - 3, rx: 3, stroke: '#E6DECD', strokeWidth: 0.4 });
    const g = getGlyph(ltr);
    if (!g) return;
    const w = itemWidth([g]) * s;
    ops.push({
      t: 'group',
      tx: x + (cw - w) / 2,
      ty: y + ch / 2 - ((inkTop + inkBottom) / 2) * s,
      scale: s,
      ops: itemOps([g], { color: INK, strokeWidth: 10, variant: 'outline', startDots: false, arrows: false, accent: ACCENT, dotText: PAPER, paper: PAPER }),
    });
  });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── count and write ─────────────────────────

const COUNT_PICTURES = ['🍎', '🍐', '🎈', '🐱', '🐻', '🦋', '🐟', '🚗', '🌷', '🍓', '🐝', '⭐', '🥕', '🐶', '🦆', '☀️'];

/** The five rows of „Numără și scrie”, top to bottom: how many pictures, and the pictures (row r: pictures[r]). */
export function countSet(max: number, variant = currentVariant()): { pictures: string[]; numbers: number[] } {
  const rand = rng(seedOf(vkey(`count:${max}`, variant)));
  const pictures = shuffle(COUNT_PICTURES.filter(hasIcon), rand);
  const numbers = shuffle(Array.from({ length: max }, (_, i) => i + 1), rand).slice(0, 5);
  return { pictures, numbers };
}

function countPage(config: WorksheetConfig, max: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, `Numără și scrie (1–${max})`, 'Numără imaginile și scrie numărul în căsuță.');
  const { pictures, numbers } = countSet(max);

  const rowsTop = top + 4;
  const rowH = (H - M - 22 - rowsTop) / numbers.length;
  const boxW = 26;
  const areaW = W - 2 * M - boxW - 10;
  numbers.forEach((n, r) => {
    const y = rowsTop + r * rowH;
    const pic = pictures[r % pictures.length];
    ops.push({ t: 'rect', x: M, y: y + 2, w: areaW, h: rowH - 4, rx: 4, fill: '#FBF7EE', stroke: '#E6DECD', strokeWidth: 0.4 });
    const perLine = 5;
    const lines = Math.ceil(n / perLine);
    const size = Math.min(14, (rowH - 8) / lines - 2);
    const gap = Math.min(4, (areaW - 8 - perLine * size) / perLine);
    for (let i = 0; i < n; i++) {
      const line = Math.floor(i / perLine);
      const col = i % perLine;
      const cx = M + 6 + size / 2 + col * (size + gap) + (line % 2 ? (size + gap) / 2 : 0);
      const cy = y + rowH / 2 + (line - (lines - 1) / 2) * (size + 2);
      ops.push(...iconOps(pic, cx, cy, size));
    }
    // the box to write in, with writing guides
    const bx = W - M - boxW;
    const by = y + rowH / 2 - boxW / 2;
    ops.push({ t: 'rect', x: bx, y: by, w: boxW, h: boxW, rx: 3, fill: '#FFFFFF', stroke: INK, strokeWidth: 0.6 });
    ops.push({ t: 'line', x1: bx + 3, y1: by + boxW * 0.5, x2: bx + boxW - 3, y2: by + boxW * 0.5, stroke: '#DCE6F2', strokeWidth: 0.3, dash: [1, 1] });
    ops.push({ t: 'polygon', points: [{ x: bx - 7, y: by + boxW / 2 - 2.5 }, { x: bx - 2.5, y: by + boxW / 2 }, { x: bx - 7, y: by + boxW / 2 + 2.5 }], fill: ACCENT });
  });
  reward(ops, 'Colorează o stea pentru fiecare rând numărat.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── connect the dots ─────────────────────────

/** Outlines in a 100 × 100 box, listed in drawing order. */
const OUTLINES: Partial<Record<DotShape, Pt[]>> = {
  house: [[10, 95], [10, 70], [10, 45], [30, 27], [50, 10], [70, 27], [90, 45], [90, 70], [90, 95], [62, 95], [62, 65], [38, 65], [38, 95]].map(([x, y]) => ({ x, y })),
  fish: [[5, 50], [20, 32], [45, 22], [70, 30], [85, 45], [100, 28], [100, 72], [85, 55], [70, 70], [45, 78], [20, 68]].map(([x, y]) => ({ x, y })),
  boat: [[50, 6], [65, 31], [80, 56], [96, 60], [80, 88], [50, 88], [20, 88], [4, 60], [20, 56], [35, 31]].map(([x, y]) => ({ x, y })),
  tree: [[50, 4], [72, 30], [60, 30], [82, 55], [64, 55], [88, 80], [56, 80], [56, 96], [44, 96], [44, 80], [12, 80], [36, 55], [18, 55], [40, 30], [28, 30]].map(([x, y]) => ({ x, y })),
};

/**
 * The dots of a shape, in the order they are joined. The outline is a closed line, so another variant
 * starts it from another dot and may go round the other way: the same drawing, other numbers.
 */
export function dotPoints(shape: DotShape, variant = currentVariant()): Pt[] {
  const pts = outlinePoints(shape);
  if (variant === 1 || pts.length < 3) return pts;
  const { start, back } = dotTurn(shape, pts.length, variant);
  const turned = [...pts.slice(start), ...pts.slice(0, start)];
  return back ? [turned[0], ...turned.slice(1).reverse()] : turned;
}

/** The start and the way round of a variant, as drawn from its seed: never the first variant again (start 0, forward). */
function drawnTurn(shape: DotShape, n: number, variant: number): { start: number; back: boolean } {
  const rand = rng(seedOf(vkey(`dots:${shape}`, variant)));
  const start = Math.floor(rand() * n);
  return { start, back: start === 0 || rand() < 0.5 };
}

/**
 * The start and the way round of a variant. The first 2n variants never repeat one another: a variant whose draw an
 * earlier one took already takes the first start and way round still free (the others keep their draw).
 */
function dotTurn(shape: DotShape, n: number, variant: number): { start: number; back: boolean } {
  if (variant > 2 * n) return drawnTurn(shape, n, variant);
  const key = (t: { start: number; back: boolean }) => `${t.start}:${t.back}`;
  const used = new Set(['0:false']);
  let turn = { start: 0, back: false };
  for (let v = 2; v <= variant; v++) {
    turn = drawnTurn(shape, n, v);
    if (used.has(key(turn))) {
      const free = Array.from({ length: 2 * n }, (_, i) => ({ start: i >> 1, back: i % 2 === 1 })).find((t) => !used.has(key(t)));
      if (free) turn = free;
    }
    used.add(key(turn));
  }
  return turn;
}

function outlinePoints(shape: DotShape): Pt[] {
  const fixed = OUTLINES[shape];
  if (fixed) return fixed;
  const g = getGlyph(`shape:${shape}`);
  if (!g) return [];
  if (shape === 'star') {
    // the star's ten corners
    const pts = flattenSubpath(g.strokes[0].subpaths[0], 1);
    return pts.slice(0, -1);
  }
  // a curved outline: evenly spaced points along it
  const pts = g.strokes.flatMap((s) => s.subpaths.flatMap((sp) => flattenSubpath(sp, 24)));
  const n = 18;
  const total = polylineLength(pts);
  return total ? Array.from({ length: n }, (_, i) => pointAlong(pts, i / n).p) : [];
}

function dotsPage(config: WorksheetConfig, shape: DotShape, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const pts = dotPoints(shape);
  const top = frame(ops, config, `Unește punctele: ${DOT_SHAPE_LABELS[shape]}`, `Unește punctele de la 1 la ${pts.length}, apoi înapoi la 1. Ce a ieșit? Colorează!`);
  const size = Math.min(W - 2 * M - 20, H - M - 24 - top - 10);
  const ox = (W - size) / 2;
  const oy = top + 6;
  const s = size / 100;
  const cx = 50;
  const cy = 50;
  pts.forEach((p, i) => {
    const x = ox + p.x * s;
    const y = oy + p.y * s;
    ops.push({ t: 'circle', cx: x, cy: y, r: i === 0 ? 2 : 1.3, fill: i === 0 ? ACCENT : INK });
    // number placed outward from the centre so it never sits on the line
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    ops.push({ t: 'text', x: x + (dx / len) * 5, y: y + (dy / len) * 5 + 1.6, text: String(i + 1), size: 4.4, fill: i === 0 ? ACCENT : INK, weight: 'bold', align: 'center' });
  });
  reward(ops, 'Colorează o stea când ai terminat desenul.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── entry point ─────────────────────────

export function buildActivityPages(config: WorksheetConfig, tier: Tier, allowed: (item: string) => boolean): PageOps[] {
  const pages: PageOps[] = [];
  for (const item of config.selectedItems) {
    if (!isActivityItem(item) || !allowed(item)) continue;
    // „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku pentru copii” (fise2-pages.ts)
    const fise2 = buildFise2Page(config, item, tier);
    if (fise2) {
      pages.push(fise2);
      continue;
    }
    // „Șiruri cu imagini” (siruri-pages.ts)
    const sir = buildSirPage(config, item, tier);
    if (sir) {
      pages.push(sir);
      continue;
    }
    // the spelling, punctuation and vocabulary sheets of CP–II (orto-pages.ts)
    const ort = buildOrtPage(config, item, tier);
    if (ort) {
      pages.push(ort);
      continue;
    }
    // the second lot of mathematics sheets of CP–II: decompositions, tens and units, proofs, data (mate2-pages.ts)
    const m2 = buildM2Page(config, item, tier);
    if (m2) {
      pages.push(m2);
      continue;
    }
    // the litre of clasa I: less or more than a litre, glasses that fill a vessel (litru-pages.ts)
    const litru = buildLitruPage(config, item, tier);
    if (litru) {
      pages.push(litru);
      continue;
    }
    // the science sheets of CP–II: forces, magnets, electricity, sounds, relief, health, skeleton (stiinte-pages.ts)
    const sti = buildStiPage(config, item, tier);
    if (sti) {
      pages.push(sti);
      continue;
    }
    // ── lot 4: the clasa I sheets (cls1-pages.ts)
    const cls1 = buildCls1Page(config, item, tier);
    if (cls1) {
      pages.push(cls1);
      continue;
    }
    // ── lot 5: the clasa I sheets of Comunicare (cls1b-pages.ts)
    const cls1b = buildCls1bPages(config, item, tier);
    if (cls1b) {
      pages.push(...cls1b);
      continue;
    }
    // ── lot 5: the clasa a II-a sheets (cls2-pages.ts): one to three pages per item
    const cls2 = buildCls2Pages(config, item, tier);
    if (cls2) {
      pages.push(...cls2);
      continue;
    }
    // the fourth lot of mathematics sheets of clasa I–II: 0–31, words, the number line, order, chains, pyramids, columns (mate4-pages.ts)
    const m4 = buildM4Page(config, item, tier);
    if (m4) {
      pages.push(m4);
      continue;
    }
    // the fifth lot of MEM sheets of clasa I–II: comparisons, the hundred table, money, durations, orientation, energy (mate5-pages.ts)
    const m5 = buildM5Page(config, item, tier);
    if (m5) {
      pages.push(m5);
      continue;
    }
    // ── lot 6: „Rebusuri”: picture crosswords, crosswords with clues, the hidden word (rebus-pages.ts)
    const rebus = buildRebusPage(config, item, tier);
    if (rebus) {
      pages.push(rebus);
      continue;
    }
    // „Colorează”: our own drawings, one, two or four on the page (desen-pages.ts)
    const desen = buildDesenPage(config, item, tier);
    if (desen) {
      pages.push(desen);
      continue;
    }
    // the sixth lot: the gaps of the programmes of CP–II (p6-pages.ts)
    const p6 = buildP6Page(config, item, tier);
    if (p6) {
      pages.push(p6);
      continue;
    }
    // „Fișă recapitulativă”: one short section per topic of config.mixTopics, on one or two pages (mix-pages.ts)
    // „Test asemănător”: the same topics as a multiple-choice test (config.mixFormat 'test', test-pages.ts)
    const mix = buildTestPages(config, item, tier) ?? buildMixPages(config, item, tier);
    if (mix) {
      pages.push(...mix);
      continue;
    }
    // „Sunete și silabe” (phonology-pages.ts)
    const phono = buildPhonologyPage(config, item, tier);
    if (phono) {
      pages.push(phono);
      continue;
    }
    // sorting, grouping and spatial orientation (sorting-pages.ts)
    const sorting = buildSortingPage(config, item, tier);
    if (sorting) {
      pages.push(sorting);
      continue;
    }
    // „Citire și scriere” (reading-pages.ts)
    const reading = buildReadingPage(config, item, tier);
    if (reading) {
      pages.push(reading);
      continue;
    }
    // „Citire și scriere”: the word work — missing letters, letters and words to put in order (words-pages.ts)
    const words = buildWordPage(config, item, tier);
    if (words) {
      pages.push(words);
      continue;
    }
    // „Găsește greșeala”, „Probleme cu numele copiilor”, „Pare și impare”, „Compară o sumă” (more-pages.ts)
    const more = buildMorePage(config, item, tier);
    if (more) {
      pages.push(more);
      continue;
    }
    // „Completează textul”, „Vocalele”, „Cu ce sunet începe?”, „Lipește silabele” (lit-pages.ts)
    const lit = buildLitPage(config, item, tier);
    if (lit) {
      pages.push(lit);
      continue;
    }
    // Limba și literatura română, clasa a III-a și a IV-a (r34-pages.ts): one or two pages per item
    // „Test de antrenament EN II”: the test on several pages, then its barem (en2-pages.ts)
    const en2 = buildEn2Pages(config, item, tier);
    if (en2) {
      pages.push(...en2);
      continue;
    }
    const r34 = buildR34Pages(config, item, tier);
    if (r34) {
      pages.push(...r34);
      continue;
    }
    // the fun preschool sheets (fun-pages.ts), „Explorarea mediului” (explore-pages.ts), and the sheets that
    // fill the gaps of the programme: „Comunicare” (clr-pages.ts), „Matematică și explorare” (mem-pages.ts)
    const fun = buildFunPage(config, item, tier) ?? buildExplorePage(config, item, tier) ?? buildClrPage(config, item, tier) ?? buildMemPage(config, item, tier) ?? buildSubjectPage(config, item, tier) ?? buildM34Page(config, item, tier);
    if (fun) {
      pages.push(fun);
      continue;
    }
    const [kind, arg] = item.split(':');
    if (kind === 'find' && getGlyph(normalizeKey(arg))) pages.push(findPage(config, normalizeKey(arg), tier));
    else if (kind === 'count') pages.push(countPage(config, Number(arg), tier));
    else if (kind === 'dots') pages.push(dotsPage(config, arg as DotShape, tier));
  }
  return pages;
}
