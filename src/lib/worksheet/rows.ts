import type { DrawOp, Glyph } from '@/lib/glyphs/types';
import { iconOps } from '@/lib/hints/icons';
import { renderGlyph, glyphBounds, dashPeriod, type TraceVariant, type GlyphStyle } from '@/lib/glyphs/render';
import { mixColor } from '@/lib/glyphs/geometry';
import { patternGlyph, patternPeriods, type PatternId } from '@/lib/glyphs/patterns';
import { SLANT } from '@/lib/glyphs/cursive';

/**
 * Row builders shared by the worksheet generator and the book composer.
 * Everything is in millimetres except glyph units, which are scaled by `s`
 * (mm per unit; cap height = 100 units).
 */

export const INK = '#1e3a5f';
export const ACCENT = '#E8913A';
export const PAPER = '#ffffff';
export const MUTED = '#64748B';

export const MIN_GLYPH_WIDTH = 30; // I, l, i, 1 … still get a sensible cell
export const CELL_PAD = 16; // glyph units, each side of a cell

/** Words need more air between copies than single letters, or "BradBrad" reads as one word. */
export function cellPad(glyphs: Glyph[]): number {
  return isWordish(glyphs) ? CELL_PAD * 2.4 : CELL_PAD;
}

/** A word (several print letters, or one joined handwriting word), not a single letter or pair. */
export function isWordish(glyphs: Glyph[]): boolean {
  // A pair (Mm) stays a letter item even when the handwriting is wide; a joined word is one long glyph.
  return glyphs.length > 2 || (glyphs.length === 1 && itemWidth(glyphs) > 150);
}
export const INNER_GAP = 18; // between the glyphs of a two-digit number / word letters
/**
 * Between the two letters of a pair (Aa, Nn): wider, so the numbers and arrows of the first letter
 * and those of the second (n: the arrow left of its stem) do not run into each other.
 */
export const PAIR_GAP = 30;
const isLetterPair = (glyphs: Glyph[]) => glyphs.length === 2 && glyphs.every((g) => /^\p{L}$/u.test(g.key));
export const innerGap = (glyphs: Glyph[]) => (isLetterPair(glyphs) ? PAIR_GAP : INNER_GAP);

export interface RowGeometry {
  /** Left edge and width of the row (mm). */
  x: number;
  width: number;
  /** Baseline y (mm). */
  baseline: number;
}

export interface RowStyle {
  /** mm per glyph unit. */
  s: number;
  /** Stroke width in glyph units. */
  stroke: number;
  variant: TraceVariant;
  /** Darkness of the traced copies, 0..1. */
  vis: number;
  /** Visibility multiplier reached by the last traced copy (1 = no fade). */
  fadeTo: number;
  showModel: boolean;
  modelDots: boolean;
  modelArrows: boolean;
  /** Cells left empty at the end of the row (for writing without help). */
  blankCells: number;
  /** Gap between dashes or dots of the copies: 1 = normal, less = closer together. */
  gapScale?: number;
  /** Share of the row's copies that are traced (the rest are left blank), when set. */
  tracedShare?: number;
  /** At most this many traced copies, when set. */
  maxTraced?: number;
  /** Upper bound on traced copies (0 = as many as fit). */
  maxCopies: number;
  leftHanded: boolean;
  /** Draw the 3-line guides in this colour (null = none). */
  guideColor: string | null;
  hint?: { word: string; emoji: string } | null;
  /** Handwriting row: four lines (ascender, x-height, baseline, descender) and slanted guides. */
  cursive?: boolean;
  /**
   * „Umple rândul”: a word that would be traced once (the model itself, with room left over) is traced
   * as many whole times as fit across the row instead. Rows with a model and copies are unchanged.
   */
  fillWord?: boolean;
  ink?: string;
  accent?: string;
  paper?: string;
}

export const DEFAULT_ROW_STYLE: RowStyle = {
  s: 0.14,
  stroke: 10,
  variant: 'dashed',
  vis: 0.7,
  fadeTo: 0.5,
  showModel: true,
  modelDots: true,
  modelArrows: true,
  blankCells: 0,
  maxCopies: 0,
  leftHanded: false,
  guideColor: '#cbd5e1',
  hint: null,
};

export function itemWidth(glyphs: Glyph[]): number {
  return glyphs.reduce((acc, g, i) => acc + Math.max(g.bbox.maxX - g.bbox.minX, MIN_GLYPH_WIDTH) + (i ? innerGap(glyphs) : 0), 0);
}

/** Vertical extent of a row in glyph units above the cap line and below the baseline. */
export function rowExtents(glyphs: Glyph[], stroke: number, cursive = false): { ascent: number; descent: number } {
  // Handwriting rows always keep room for the descender line, so every row has the same ruling.
  let minY = 0, maxY = cursive ? 150 : 100;
  for (const g of glyphs) {
    const b = glyphBounds(g, stroke);
    minY = Math.min(minY, b.minY);
    maxY = Math.max(maxY, b.maxY);
  }
  return { ascent: Math.max(8, -minY + 4), descent: Math.max(8, maxY - 100 + 4) };
}

/** Total row height in mm (ascent + cap height + descent). */
export function rowHeightMm(glyphs: Glyph[], s: number, stroke = 10, cursive = false): number {
  const e = rowExtents(glyphs, stroke, cursive);
  return (e.ascent + 100 + e.descent) * s;
}

/** Draw the glyphs of one item side by side; origin = top-left of the cap box (y = 0 is the cap line). */
export function itemOps(glyphs: Glyph[], style: GlyphStyle): DrawOp[] {
  const ops: DrawOp[] = [];
  let x = 0;
  // One dash (or dot) size for the whole item (a pair or a word), set by its tightest letter.
  const drawn = glyphs.filter((g) => g.strokes.length);
  const st = (style.variant === 'dashed' || style.variant === 'dotted') && drawn.length > 1 && style.dashPeriod === undefined
    ? { ...style, dashPeriod: Math.min(...drawn.map((g) => dashPeriod(g, style))) }
    : style;
  glyphs.forEach((g, i) => {
    const w = Math.max(g.bbox.maxX - g.bbox.minX, MIN_GLYPH_WIDTH);
    const shift = (w - (g.bbox.maxX - g.bbox.minX)) / 2 - g.bbox.minX; // centre narrow glyphs in their slot
    ops.push({ t: 'group', tx: x + shift, ty: 0, scale: 1, ops: renderGlyph(g, st) });
    x += w + (i < glyphs.length - 1 ? innerGap(glyphs) : 0);
  });
  return ops;
}

export function guideOps(geom: RowGeometry, s: number, color: string, cursive = false): DrawOp[] {
  const { x, width, baseline } = geom;
  if (cursive) {
    // Like a "tip I" notebook: the body of the small letters between the two strong lines,
    // a light line for the tall letters and one for the tails, and slanted lines for the slope.
    const y0 = baseline - 100 * s, yx = baseline - 50 * s, y150 = baseline + 50 * s;
    const ops: DrawOp[] = [
      { t: 'line', x1: x, y1: y0, x2: x + width, y2: y0, stroke: color, strokeWidth: 0.2 },
      { t: 'line', x1: x, y1: yx, x2: x + width, y2: yx, stroke: color, strokeWidth: 0.35 },
      { t: 'line', x1: x, y1: baseline, x2: x + width, y2: baseline, stroke: color, strokeWidth: 0.4 },
      { t: 'line', x1: x, y1: y150, x2: x + width, y2: y150, stroke: color, strokeWidth: 0.2 },
    ];
    const lean = 150 * SLANT * s; // horizontal run of a slanted line from the bottom line to the top one
    for (let px = x; px + lean <= x + width + 0.01; px += 34 * s) {
      ops.push({ t: 'line', x1: px, y1: y150, x2: px + lean, y2: y0, stroke: color, strokeWidth: 0.12 });
    }
    return ops;
  }
  return [
    // Clear enough to write between: solid top and bottom lines, dashed middle line.
    { t: 'line', x1: x, y1: baseline - 100 * s, x2: x + width, y2: baseline - 100 * s, stroke: color, strokeWidth: 0.45 },
    { t: 'line', x1: x, y1: baseline - 50 * s, x2: x + width, y2: baseline - 50 * s, stroke: color, strokeWidth: 0.35, dash: [1.8, 1.4] },
    { t: 'line', x1: x, y1: baseline, x2: x + width, y2: baseline, stroke: color, strokeWidth: 0.5 },
  ];
}

export const HINT_LABEL_SIZE = 3.4;
/** How high the label's letters and diacritics reach above its baseline, as a share of the font size. */
export const HINT_LABEL_ASCENT = 0.82;

/** Where the hint picture and its word go, around the middle line `cy` of a row with scale `s`. */
export function hintLayout(cy: number, s: number): { icon: number; iconCy: number; textY: number } {
  const icon = Math.min(9, 48 * s);
  const gap = 0.7; // clear paper between the picture and the top of the word
  const below = HINT_LABEL_SIZE * 0.24; // descenders and the comma of ș/ț
  const block = icon + gap + HINT_LABEL_SIZE * HINT_LABEL_ASCENT + below;
  const top = cy - block / 2;
  return { icon, iconCy: top + icon / 2, textY: top + icon + gap + HINT_LABEL_SIZE * HINT_LABEL_ASCENT };
}

export function modelStyle(st: RowStyle): GlyphStyle {
  return {
    color: st.ink ?? INK,
    strokeWidth: st.stroke,
    variant: 'solid',
    startDots: st.modelDots,
    arrows: st.modelArrows,
    accent: st.accent ?? ACCENT,
    dotText: st.paper ?? PAPER,
    paper: st.paper ?? PAPER,
    minDotRadius: 1.45 / st.s,
  };
}

/**
 * Dashes and dots of the traced copies, in pen widths. On paper (round caps included) a dash of
 * the `normale` density is about 1.9 pens long with a gap of one pen; `dese` makes both shorter,
 * `rare` both longer. Handwriting, with its thinner pen, has slightly longer dashes. Dots are 2.2
 * pens apart (`normale`). trace.ts fits these to every run of every stroke.
 */
export function copyPattern(st: Pick<RowStyle, 'gapScale' | 'cursive'>): Pick<GlyphStyle, 'dash' | 'dotGap'> {
  const k = st.gapScale ?? 1;
  const dash = (st.cursive ? 2.2 : 1.9) * (1 + 0.3 * (k - 1));
  const gap = Math.max(0.6, k);
  // the style gives the pattern along the centre line: a cap adds a pen to a dash and takes one from a gap
  return { dash: [dash - 1, gap + 1], dotGap: 2.2 * (1 + 0.4 * (k - 1)) };
}

export function copyStyle(st: RowStyle, fade: number): GlyphStyle {
  return {
    ...copyPattern(st),
    color: mixColor(st.ink ?? INK, st.paper ?? PAPER, 1 - st.vis * 0.85 * fade),
    strokeWidth: st.stroke,
    variant: st.variant,
    startDots: false,
    arrows: false,
    // a small ring where the pen starts, on every copy
    startRings: true,
    accent: st.accent ?? ACCENT,
    dotText: st.paper ?? PAPER,
    paper: st.paper ?? PAPER,
  };
}

/**
 * One practice row: [model with numbers/arrows] [hint] [traced copies fading] [blank cells].
 * Returns the number of traced copies drawn.
 */
export function buildTraceRow(ops: DrawOp[], glyphs: Glyph[], geom: RowGeometry, st: RowStyle): number {
  const { s } = st;
  const { x, width, baseline } = geom;
  if (st.guideColor) ops.push(...guideOps(geom, s, st.guideColor, st.cursive));
  if (glyphs.length === 0) return 0;

  const pad = cellPad(glyphs);
  const cellMm = (itemWidth(glyphs) + pad * 2) * s;
  const hint = st.hint ?? null;
  const hintW = hint ? Math.max(16, hint.word.length * 2.2 + 4) : 0;
  const modelW = st.showModel ? cellMm + hintW + 3 : 0;
  // No room left after the model (a long hint word on a narrow page): draw no copies
  // rather than one that runs past the margin.
  let copies = Math.max(0, Math.floor((width - modelW) / cellMm));
  if (st.maxCopies > 0) copies = Math.min(copies, st.maxCopies);
  // A word with room for a single copy looks unfinished next to rows that have none: trace the model itself.
  // (Not at the higher levels: there the model stays solid and the child writes after it.)
  if (isWordish(glyphs) && copies < 2 && st.maxCopies === 0 && !st.maxTraced && st.tracedShare === undefined) copies = 0;
  const top = baseline - 100 * s;

  if (st.fillWord && st.showModel && copies === 0 && isWordish(glyphs)) {
    // Every copy is traced, one word-gap (the two cell pads) apart; the picture, if any, after the first.
    // Whole copies only: n·cell (+ picture) never passes the row's width.
    const n = hint ? 1 + Math.max(0, Math.floor((width - modelW) / cellMm)) : Math.max(1, Math.floor(width / cellMm));
    if (n > 1) return fillWordRow(ops, glyphs, geom, st, n, cellMm, hint, hintW);
  }

  const modelX = st.leftHanded ? x + width - cellMm : x;
  if (st.showModel) {
    // When nothing else fits on the row (a long name), the model itself is drawn to be traced:
    // a solid model with no copy next to it would leave the child nothing to write over.
    const style = copies === 0 ? { ...copyStyle(st, 1), startDots: false, arrows: false } : modelStyle(st);
    ops.push({ t: 'group', tx: modelX + pad * s, ty: top, scale: s, ops: itemOps(glyphs, style) });
    if (hint) {
      const hx = st.leftHanded ? modelX - 3 - hintW / 2 : modelX + cellMm + 3 + hintW / 2;
      const cy = baseline - 50 * s;
      if (hint.word) {
        // Picture above, word below, as one block centred on the middle line. The word starts
        // far enough under the picture for its tallest signs (ă â î, l, ț) to stay uncovered.
        const { icon, iconCy, textY } = hintLayout(cy, s);
        ops.push(...iconOps(hint.emoji, hx, iconCy, icon));
        ops.push({ t: 'text', x: hx, y: textY, text: hint.word, size: HINT_LABEL_SIZE, fill: MUTED, align: 'center', weight: 'bold' });
      } else {
        // Picture only (a themed word is its own label).
        ops.push(...iconOps(hint.emoji, hx, baseline - 55 * s, Math.min(12, 75 * s)));
      }
    }
  }

  const firstCopyX = st.leftHanded ? x : x + modelW;
  let traced = copies === 0 ? 0 : Math.max(1, copies - (copies >= 4 ? st.blankCells : 0));
  if (copies > 0 && st.tracedShare !== undefined) traced = Math.max(1, Math.min(traced, Math.floor(copies * st.tracedShare)));
  if (copies > 0 && st.maxTraced) traced = Math.min(traced, st.maxTraced);
  for (let k = 0; k < traced; k++) {
    const fade = traced > 1 ? 1 - (1 - st.fadeTo) * (k / (traced - 1)) : 1;
    ops.push({ t: 'group', tx: firstCopyX + k * cellMm + pad * s, ty: top, scale: s, ops: itemOps(glyphs, copyStyle(st, fade)) });
  }
  return traced;
}

/** „Umple rândul”: n traced copies of a word across the row (left-handed: flush right). */
function fillWordRow(ops: DrawOp[], glyphs: Glyph[], geom: RowGeometry, st: RowStyle, n: number, cellMm: number, hint: RowStyle['hint'], hintW: number): number {
  const { s } = st;
  const pad = cellPad(glyphs);
  const top = geom.baseline - 100 * s;
  const used = n * cellMm + (hint ? hintW + 3 : 0);
  const start = st.leftHanded ? geom.x + geom.width - used : geom.x;
  let cx = start;
  for (let k = 0; k < n; k++) {
    const fade = 1 - (1 - st.fadeTo) * (k / (n - 1));
    ops.push({ t: 'group', tx: cx + pad * s, ty: top, scale: s, ops: itemOps(glyphs, copyStyle(st, fade)) });
    cx += cellMm;
    if (k === 0 && hint) {
      // picture only (theme words): the same place as next to a model
      ops.push(...iconOps(hint.emoji, cx + 3 + hintW / 2, geom.baseline - 55 * s, Math.min(12, 75 * s)));
      cx += hintW + 3;
    }
  }
  return n;
}

/**
 * A pre-writing row: a short solid model (with start dot and arrows) followed
 * by the same pattern dashed across the rest of the row.
 */
export function buildPatternRow(ops: DrawOp[], pattern: PatternId, geom: RowGeometry, st: RowStyle): void {
  const { s } = st;
  const { x, width, baseline } = geom;
  if (st.guideColor) ops.push(...guideOps(geom, s, st.guideColor));
  const top = baseline - 100 * s;
  const padMm = CELL_PAD * s;
  const unitsAvailable = (width - padMm * 2) / s;

  const modelPeriods = st.showModel ? 2 : 0;
  const model = modelPeriods ? patternGlyph(pattern, modelPeriods) : null;
  const modelUnits = model ? model.width + 20 : 0;
  // The level decides how much of the row is traced; the rest is left for drawing alone.
  const share = st.tracedShare ?? (st.maxTraced ? 0.3 : 1);
  const restPeriods = patternPeriods(pattern, (unitsAvailable - modelUnits) * share, 1);
  const rest = patternGlyph(pattern, restPeriods);
  const totalUnits = modelUnits + rest.width;
  const startX = st.leftHanded ? x + width - padMm - totalUnits * s : x + padMm;

  if (model) {
    ops.push({
      t: 'group',
      tx: startX,
      ty: top,
      scale: s,
      ops: renderGlyph(model, { ...modelStyle(st), maxDots: 1, maxArrows: 4 }),
    });
  }
  ops.push({ t: 'group', tx: startX + modelUnits * s, ty: top, scale: s, ops: renderGlyph(rest, copyStyle(st, 1)) });
}

/** Five-point star polygon, used for reward boxes and counting pages. */
export function starPoints(cx: number, cy: number, r: number): { x: number; y: number }[] {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (-90 + i * 36) * (Math.PI / 180);
    pts.push({ x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) });
  }
  return pts;
}

/** Page-wide background behind the rows: school-notebook rulings or a light grid. */
export function backgroundOps(pattern: string, x: number, y: number, w: number, h: number): DrawOp[] {
  const ops: DrawOp[] = [];
  switch (pattern) {
    case 'grid': {
      for (let px = x; px <= x + w + 0.01; px += 5) ops.push({ t: 'line', x1: px, y1: y, x2: px, y2: y + h, stroke: '#e2e8f0', strokeWidth: 0.12 });
      for (let py = y; py <= y + h + 0.01; py += 5) ops.push({ t: 'line', x1: x, y1: py, x2: x + w, y2: py, stroke: '#e2e8f0', strokeWidth: 0.12 });
      break;
    }
    case 'patratele': {
      // caiet de matematică: 5 mm squares
      for (let px = x; px <= x + w + 0.01; px += 5) ops.push({ t: 'line', x1: px, y1: y, x2: px, y2: y + h, stroke: '#cbd5e1', strokeWidth: 0.15 });
      for (let py = y; py <= y + h + 0.01; py += 5) ops.push({ t: 'line', x1: x, y1: py, x2: x + w, y2: py, stroke: '#cbd5e1', strokeWidth: 0.15 });
      break;
    }
    case 'dictando': {
      // caiet dictando: blue lines every 5 mm, red margin on the left
      ops.push({ t: 'line', x1: x + 6, y1: y, x2: x + 6, y2: y + h, stroke: '#f87171', strokeWidth: 0.3 });
      for (let py = y + 5; py < y + h; py += 5) ops.push({ t: 'line', x1: x, y1: py, x2: x + w, y2: py, stroke: '#bfdbfe', strokeWidth: 0.2 });
      break;
    }
    case 'lines': {
      for (let py = y + 6; py < y + h; py += 6) ops.push({ t: 'line', x1: x, y1: py, x2: x + w, y2: py, stroke: '#e2e8f0', strokeWidth: 0.18 });
      break;
    }
    default:
      break; // 'blank' and 'guides' (row guides are drawn with each row)
  }
  return ops;
}
