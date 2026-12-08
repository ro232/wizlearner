import type { DrawOp, Pt, Subpath } from '@/lib/glyphs/types';
import { OUTLINE_OVERRIDES, type OutlineOverride } from './outline-overrides';

/**
 * „Contur de colorat”: a Twemoji picture as a black outline drawing for the child to colour in (picture-style.ts).
 *
 * Twemoji draws a picture as flat shapes, each filled with one colour, the later ones over the earlier ones. In
 * outline, each shape becomes white with a dark line around it, in the same order, so a shape on top hides the lines
 * of the ones under it and what is left is the drawing. Done naively that is too busy for a 5-year-old: Twemoji
 * builds a body out of several overlapping pieces of one colour, shades it with a second tone, adds tiny highlights
 * and specks. So, deterministically, shape by shape (thresholds in mm on paper, so a small picture keeps fewer
 * details than a big one):
 *
 * - a speck (smaller than SPECK_MM2 and shorter than SPECK_LONG_MM) is left out, unless it is dark: then it is a
 *   solid dot (an eye, a nostril, a seed), down to DOT_MM2;
 * - a small near-white shape (a highlight, a reflection; lighter than LIGHT, smaller than LIGHT_SHARE of the box) is
 *   left out: it only adds lines;
 * - a small very dark shape (darker than DARK, about #664500 and darker; smaller than DARK_SHARE of the box: eyes,
 *   pupils, nostrils, note heads, mouths) is filled solid with the ink, as a drawing would have it;
 * - a shape thinner than THIN_LINES pen widths cannot be outlined: a strip (longer than ELONGATED times its width: a
 *   whisker, a stem, a string, a rim) becomes a line of ink, or is left out when lighter than LIGHT_LINE (a thin
 *   highlight); a small round piece becomes a dot, or is left out when lighter than LIGHT_DOT (craters, bumps);
 * - in an outlined shape, a piece that is a speck and a hole narrower than HOLE_LINES pen widths are left out (the
 *   line of a small hole would fill it: a black dot where the colour picture has a light one);
 * - every other shape is outlined. Consecutive outlined shapes of the same or a close colour (ΔE < MERGE_DE: a body in
 *   several pieces, a base tone and its shade) are outlined together: first all their lines at twice the pen width,
 *   then all of them filled white, so only the outline of their union is left (half of each line is hidden under the
 *   fill), and no line is drawn where the colour picture shows none.
 *
 * Pictures that are still busy after that have their own lines in outline-overrides.ts (shapes to leave out, to fill
 * solid, to keep, to outline apart, or a light grey fill). The pen is PEN_SHARE of the picture's size, between
 * PEN_MIN_MM and PEN_MAX_MM (0.2 mm for a 10 mm picture, 0.42 mm at 20 mm, 0.55 mm from 26 mm up), so a small picture
 * is not blotchy and a big one not faint. Everything is computed from the shapes alone: the same picture at the same
 * size is always the same drawing.
 */

export const OUTLINE_INK = '#1f2937';
export const OUTLINE_PAPER = '#ffffff';
/** The fill of a part drawn „light grey + outline” (outline-overrides.ts `grey`). */
export const OUTLINE_GREY = '#E5E7EB';

export const PEN_SHARE = 0.021;
export const PEN_MIN_MM = 0.2;
export const PEN_MAX_MM = 0.55;
const SPECK_MM2 = 0.3;
const SPECK_LONG_MM = 1.1;
const DOT_MM2 = 0.04;
const LIGHT = 0.9;
const LIGHT_SHARE = 0.03;
const DARK = 0.09;
const DARK_SHARE = 0.035;
const THIN_LINES = 1.5;
/** A hole narrower than this many pen widths would be filled by its own line: it is left out of an outlined shape. */
const HOLE_LINES = 2;
const MERGE_DE = 14;
/** Longer than this for its width: a strip, not a dot. */
const ELONGATED = 3.5;
/** A thin strip lighter than this is a highlight, not a line; a thin dot lighter than LIGHT_DOT a speck. */
const LIGHT_LINE = 0.75;
const LIGHT_DOT = 0.5;

export interface ShapeInfo {
  fill: string;
  subpaths: Subpath[];
  /** Each subpath: its area, the width of a strip of it, its longer side, and whether it is a hole (winds against the largest). */
  parts: { area: number; thickness: number; long: number; hole: boolean }[];
  /** Area, in the 36-unit box of the picture (holes taken out). */
  area: number;
  /** Twice the area over the perimeter: about the width of a strip. */
  thickness: number;
  /** How long its pieces are for their width (a circle 2, a strip its length over its width), weighted by area. */
  elong: number;
  /** The longer side of its bounding box. */
  long: number;
  /** Relative luminance of its fill, 0 (black) … 1 (white). */
  lum: number;
  lab: [number, number, number];
}

export type ShapeRole = 'drop' | 'solid' | 'outline' | 'grey';

// ───────────────────────── colour ─────────────────────────

function rgbOf(fill: string): [number, number, number] {
  let h = fill.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

function labOf([r, g, b]: [number, number, number]): [number, number, number] {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const deltaE = (a: [number, number, number], b: [number, number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ───────────────────────── geometry ─────────────────────────

function polyline(sp: Subpath): Pt[] {
  const pts: Pt[] = [sp.start];
  let p = sp.start;
  for (const s of sp.segs) {
    if (s.kind === 'L') pts.push(s.p);
    else {
      for (let i = 1; i <= 8; i++) {
        const t = i / 8, u = 1 - t;
        pts.push({
          x: u * u * u * p.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.p.x,
          y: u * u * u * p.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.p.y,
        });
      }
    }
    p = s.p;
  }
  return pts;
}

/** Area, perimeter and size of one shape, in the units of the picture's box. */
export function measureShape(fill: string, subpaths: Subpath[]): ShapeInfo {
  let signed = 0, gross = 0, perimeter = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const raw: { a: number; p: number; long: number }[] = [];
  for (const sp of subpaths) {
    const pts = polyline(sp);
    let a = 0, per = 0;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p.x * q.y - q.x * p.y;
      per += Math.hypot(q.x - p.x, q.y - p.y);
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    minX = Math.min(minX, x0); minY = Math.min(minY, y0); maxX = Math.max(maxX, x1); maxY = Math.max(maxY, y1);
    perimeter += per;
    signed += a / 2;
    gross += Math.abs(a / 2);
    raw.push({ a: a / 2, p: per, long: Math.max(x1 - x0, y1 - y0, 0) });
  }
  const main = raw.reduce((m, r) => (Math.abs(r.a) > Math.abs(m.a) ? r : m), raw[0] ?? { a: 0, p: 0, long: 0 });
  const parts = raw.map((r) => ({ area: Math.abs(r.a), thickness: r.p > 0 ? (2 * Math.abs(r.a)) / r.p : 0, long: r.long, hole: Math.sign(r.a) !== Math.sign(main.a) }));
  const solids = parts.filter((q) => !q.hole && q.area > 0);
  const weight = solids.reduce((t, q) => t + q.area, 0);
  const elong = weight > 0 ? solids.reduce((t, q) => t + (q.area * q.long) / Math.max(q.thickness, 0.01), 0) / weight : 0;
  // holes wind the other way and come off; islands that happen to wind both ways would cancel out: then the sum
  let area = Math.abs(signed);
  if (area < 0.25 * gross) area = gross;
  const rgb = rgbOf(fill);
  const lum = 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  return {
    fill,
    subpaths,
    parts,
    area,
    thickness: perimeter > 0 ? (2 * area) / perimeter : 0,
    elong,
    long: Math.max(maxX - minX, maxY - minY, 0),
    lum,
    lab: labOf(rgb),
  };
}

// ───────────────────────── the plan ─────────────────────────

/** The pen of the outline, mm on paper, for a picture `size` mm across. */
export function outlinePenMm(size: number): number {
  return Math.min(PEN_MAX_MM, Math.max(PEN_MIN_MM, size * PEN_SHARE));
}

/** What becomes of each shape of a picture drawn `size` mm across in a `box`-unit box (the override first). */
export function shapeRoles(shapes: ShapeInfo[], size: number, box: number, override?: OutlineOverride): ShapeRole[] {
  const k = size / box; // mm per unit
  const pen = outlinePenMm(size) / k; // pen width in units
  const boxArea = box * box;
  return shapes.map((s, i) => {
    if (override?.drop?.includes(i)) return 'drop';
    if (override?.solid?.includes(i)) return 'solid';
    if (override?.grey === true || override?.grey?.includes(i)) return 'grey';
    if (override?.keep?.includes(i)) return 'outline';
    const mm2 = s.area * k * k;
    const dark = s.lum < DARK;
    if (mm2 < SPECK_MM2 && s.long * k < SPECK_LONG_MM) return dark && mm2 >= DOT_MM2 ? 'solid' : 'drop';
    if (s.lum > LIGHT && s.area < LIGHT_SHARE * boxArea) return 'drop';
    if (dark && s.area < DARK_SHARE * boxArea) return 'solid';
    // too thin to outline: a strip is a line (left out when light), a small round piece a dot (left out unless darkish)
    if (s.thickness < THIN_LINES * pen) return s.lum > (s.elong > ELONGATED ? LIGHT_LINE : LIGHT_DOT) ? 'drop' : 'solid';
    return 'outline';
  });
}

/**
 * The draw-ops of the outline picture, in the picture's own units (the caller puts them in a group scaled to the
 * page): see the comment at the top of the file.
 */
export function outlineOps(shapes: ShapeInfo[], size: number, box: number, override?: OutlineOverride): DrawOp[] {
  const roles = shapeRoles(shapes, size, box, override);
  const k = size / box;
  const pen = outlinePenMm(size) / k;
  // the pieces of an outlined shape worth a line: no speck, and no hole so small that its line would fill it (a dot)
  const kept = (s: ShapeInfo) =>
    s.subpaths.length < 2 ? s.subpaths : s.subpaths.filter((_, j) => {
      const part = s.parts[j];
      if (part.hole) return part.thickness >= HOLE_LINES * pen;
      return part.area * k * k >= SPECK_MM2 || part.long * k >= SPECK_LONG_MM;
    });
  const ops: DrawOp[] = [];
  let run: { subpaths: Subpath[]; grey: boolean }[] = [];
  const flush = () => {
    for (const { subpaths } of run) ops.push({ t: 'path', subpaths, stroke: OUTLINE_INK, strokeWidth: 2 * pen, closed: true });
    for (const { subpaths, grey } of run) ops.push({ t: 'path', subpaths, fill: grey ? OUTLINE_GREY : OUTLINE_PAPER, closed: true });
    run = [];
  };
  // an override's mergeDE 0: every shape outlined on its own (grapes, balls of one colour)
  const merges = (a: ShapeInfo, b: ShapeInfo, i: number) =>
    !override?.split?.includes(i) && override?.mergeDE !== 0 && (a.fill === b.fill || deltaE(a.lab, b.lab) < (override?.mergeDE ?? MERGE_DE));
  let prev: ShapeInfo | null = null;
  let prevGrey = false;
  shapes.forEach((s, i) => {
    const role = roles[i];
    if (role === 'drop') return;
    if (role === 'solid') {
      flush();
      prev = null;
      ops.push({ t: 'path', subpaths: s.subpaths, fill: OUTLINE_INK, closed: true });
      return;
    }
    const grey = role === 'grey';
    const subpaths = kept(s);
    if (!subpaths.length) return;
    if (prev && (prevGrey !== grey || !merges(prev, s, i))) flush();
    run.push({ subpaths, grey });
    prev = s;
    prevGrey = grey;
  });
  flush();
  return ops;
}

export function overrideFor(emoji: string): OutlineOverride | undefined {
  return OUTLINE_OVERRIDES[emoji];
}
