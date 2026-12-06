import type { Glyph, Pt, Stroke } from './types';
import { dist, flattenSubpath, polylineLength } from './geometry';

/**
 * Where the marks of a traced copy go: the dashes of the `dashed` style and the dots of the
 * `dotted` one, worked out once as plain geometry (dash centre lines, dot centres) so that every
 * backend (canvas preview, PDF, SVG) draws exactly the same thing.
 *
 *  - Overlaps are drawn once. Where a stroke runs back over ink already laid down (the arch of n
 *    going up its stem, the stem of a against its bowl, a handwriting letter retracing itself),
 *    that stretch of the later stroke gets no marks: doubled dashes or dots make blobs. Straight
 *    strokes are laid down first, so the stem of a, d, q, u keeps its straight dashes and the bowl
 *    is the one cut where it touches the stem.
 *  - Every run (a stretch between stroke ends, corners and overlaps) is fitted on its own: a whole
 *    number of dashes that begins and ends on a dash, or dots that begin and end on a dot, so stroke
 *    ends and corners are always drawn. At a sharp corner (V of M, W, Z) the two pieces share one
 *    bent dash, or one dot.
 *  - Sizes follow the pen: a dash about two pen widths long with a gap of one pen width (at
 *    `normale`), slightly shorter on tight curves (the bowl of a, the arch of n) so small letters
 *    keep their shape; dots about 2.2 pen widths apart.
 */

export interface TraceOptions {
  /** Pen width (glyph units). */
  w: number;
  variant: 'dashed' | 'dotted';
  /** Dash and gap as drawn on paper (round caps included), in pen widths. */
  dashVisible: [number, number];
  /** 0.75..1: dashes and gaps shrink together on letters with tight curves. */
  tightness: number;
  /** Distance between dot centres, in pen widths. */
  dotSpacing: number;
}

export interface TraceMarks {
  /** Per stroke of the glyph (same indexes): dash centre lines. */
  dashes: Pt[][][];
  /** Per stroke: dot centres. */
  dots: Pt[][];
}

/** A later stroke within this many pen widths of earlier ink retraces it. */
export const RETRACE = 0.6;
/** A later stroke running alongside earlier ink (within 25°) this close (pen widths) retraces it too: two dashed lines nearer than this merge into a muddle. */
export const ALONGSIDE = 1.3;
/** Where a stroke leaves earlier ink, its first mark starts this far (pen widths) from it, just touching. */
export const CLEARANCE = 0.95;
/** Turning (degrees) that makes a corner: dashes and dots are anchored there. */
export const CORNER_DEG = 38;
/** Two dots closer than this share of the spacing are one too many (junctions, sharp corners). */
export const DOT_MIN_SHARE = 0.8;

const DASH_MIN_FIT = 0.7;
const DASH_MAX_FIT = 1.45;

/** Strokes the traced styles draw as dashes or dots (not marks, sentence commas or dots of i/j). */
export function isTracedStroke(stroke: Stroke): boolean {
  if (stroke.mark || stroke.solid) return false;
  if (stroke.subpaths.length === 1 && polylineLength(flattenSubpath(stroke.subpaths[0])) < 0.5) return false;
  return true;
}

interface Line {
  pts: Pt[];
  s: number[];
  closed: boolean;
}

function densify(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = pts.slice(0, 1);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const d = dist(a, b);
    if (d < 1e-9) continue;
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

function makeLine(pts: Pt[], w: number): Line {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i - 1], pts[i]));
  const total = s[s.length - 1];
  return { pts, s, closed: total > w * 3 && dist(pts[0], pts[pts.length - 1]) < w * 0.3 };
}

/** Index of the last sample at or before arclength t. */
function indexAt(s: number[], t: number): number {
  let lo = 0, hi = s.length - 1;
  if (t >= s[hi]) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid] <= t) lo = mid; else hi = mid;
  }
  return lo;
}

/** Point at arclength t on a line. */
function at(line: Line, t: number): Pt {
  const { pts, s } = line;
  if (t <= 0) return pts[0];
  const total = s[s.length - 1];
  if (t >= total) return pts[pts.length - 1];
  const lo = indexAt(s, t), hi = lo + 1;
  const seg = s[hi] - s[lo] || 1;
  const k = (t - s[lo]) / seg;
  return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * k, y: pts[lo].y + (pts[hi].y - pts[lo].y) * k };
}

/** The part of a line between arclengths a and b, as a polyline (collinear points dropped). */
function slice(line: Line, a: number, b: number): Pt[] {
  const out: Pt[] = [at(line, a)];
  for (let i = indexAt(line.s, a); i < line.pts.length && line.s[i] < b - 1e-6; i++) if (line.s[i] > a + 1e-6) out.push(line.pts[i]);
  out.push(at(line, b));
  // drop points that lie on the straight line through their neighbours
  const keep: Pt[] = [out[0]];
  for (let i = 1; i < out.length - 1; i++) {
    const p = keep[keep.length - 1], q = out[i], r = out[i + 1];
    const cross = Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    const len = dist(p, r) || 1;
    if (cross / len > 0.02) keep.push(q);
  }
  keep.push(out[out.length - 1]);
  return keep;
}

function angle(a: Pt, b: Pt): number {
  let d = Math.abs(Math.atan2(b.y, b.x) - Math.atan2(a.y, a.x));
  if (d > Math.PI) d = 2 * Math.PI - d;
  return d;
}

/** Turning at arclength t, measured between the chords t−h…t and t…t+h. */
function turnAt(line: Line, t: number, h: number): number {
  const p = at(line, t), a = at(line, t - h), b = at(line, t + h);
  const u = { x: p.x - a.x, y: p.y - a.y }, v = { x: b.x - p.x, y: b.y - p.y };
  if (Math.hypot(u.x, u.y) < h * 0.5 || Math.hypot(v.x, v.y) < h * 0.5) return 0;
  return angle(u, v);
}

/**
 * Sharp corners of the run [a, b] (arclengths): places where the line turns more than CORNER_DEG
 * within a short window, and much more sharply there than over a wider one (a tight but smooth
 * curve turns in proportion to the window and is no corner).
 */
function corners(line: Line, a: number, b: number, w: number): number[] {
  const h1 = w * 0.45, h2 = w * 0.9;
  const lim = (CORNER_DEG * Math.PI) / 180;
  const cand: { t: number; turn: number }[] = [];
  for (let i = 0; i < line.pts.length; i++) {
    const t = line.s[i];
    if (t < a + w * 0.6 || t > b - w * 0.6) continue;
    const t1 = turnAt(line, t, h1);
    if (t1 < lim) continue;
    const t2 = turnAt(line, t, h2);
    if (t1 < t2 * 0.72) continue;
    cand.push({ t, turn: t1 });
  }
  cand.sort((x, y) => y.turn - x.turn);
  const out: number[] = [];
  for (const c of cand) if (out.every((t) => Math.abs(t - c.t) > w * 1.6)) out.push(c.t);
  return out.sort((x, y) => x - y);
}

interface InkPt {
  p: Pt;
  /** Unit tangent. */
  t: Pt;
  stroke: number;
  sub: number;
  s: number;
}

const ALONGSIDE_SCALE = RETRACE / ALONGSIDE;

/** Unit tangents of a line, over about a pen width. */
function tangents(line: Line, w: number): Pt[] {
  return line.pts.map((_, i) => {
    const a = at(line, line.s[i] - w * 0.5), b = at(line, line.s[i] + w * 0.5);
    const l = dist(a, b) || 1;
    return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
  });
}

/** Spatial hash of ink already laid down. */
class Ink {
  private cells = new Map<number, InkPt[]>();
  constructor(private cell: number) {}
  private key(x: number, y: number) {
    return Math.floor(x / this.cell) * 1_000_003 + Math.floor(y / this.cell);
  }
  add(e: InkPt) {
    const k = this.key(e.p.x, e.p.y);
    const list = this.cells.get(k);
    if (list) list.push(e);
    else this.cells.set(k, [e]);
  }
  /**
   * How near p is to the ink that `ok` accepts (1), or accepts only where it runs alongside (2), up to
   * one cell away (Infinity beyond). Ink running alongside (tangent within 25° of `t`, either way)
   * counts as nearer, scaled by RETRACE / ALONGSIDE.
   */
  nearest(p: Pt, t: Pt, ok: (e: InkPt) => 0 | 1 | 2): { scaled: number; real: number } {
    const cx = Math.floor(p.x / this.cell), cy = Math.floor(p.y / this.cell);
    let m = Infinity, real = Infinity;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const list = this.cells.get((cx + dx) * 1_000_003 + cy + dy);
        if (!list) continue;
        for (const e of list) {
          const kind = ok(e);
          if (!kind) continue;
          const dx2 = p.x - e.p.x, dy2 = p.y - e.p.y;
          const d2 = dx2 * dx2 + dy2 * dy2;
          if (d2 >= real * real && d2 * ALONGSIDE_SCALE * ALONGSIDE_SCALE >= m * m) continue;
          let d = Math.sqrt(d2);
          if (d < real) real = d;
          const along = d < m / ALONGSIDE_SCALE && Math.abs(t.x * e.t.y - t.y * e.t.x) < 0.42;
          if (kind === 2 && !along) continue;
          if (along) d *= ALONGSIDE_SCALE;
          if (d < m) m = d;
        }
      }
    return { scaled: m, real };
  }
}

/**
 * A straight stroke (stem, bar, the legs of A), or one that begins with a long straight stem (g, the
 * stem and tail of j): laid down first, so curves give way to it.
 */
function isStraight(stroke: Stroke, w: number): boolean {
  if (stroke.subpaths.length !== 1) return false;
  const sp = stroke.subpaths[0];
  const first = sp.segs[0];
  if (first && first.kind === 'L' && dist(sp.start, first.p) >= w * 3) return true;
  const pts = flattenSubpath(sp);
  const a = pts[0], b = pts[pts.length - 1];
  const len = dist(a, b);
  if (len < w * 2) return false;
  return pts.every((p) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / len < w * 0.3);
}

/** The stretches [a, b] of each line that are drawn: not over earlier ink. */
function ownRuns(line: Line, nearInk: { scaled: number; real: number }[], w: number): [number, number][] {
  const n = line.pts.length;
  const covered = nearInk.map((d) => d.scaled < w * RETRACE);
  const near = nearInk.map((d) => d.real);
  // grow each covered stretch while the line is still close to the ink, so the next mark only touches it
  const grown = covered.slice();
  for (let i = 1; i < n; i++) if (grown[i - 1] && !grown[i] && near[i] < w * CLEARANCE) grown[i] = true;
  for (let i = n - 2; i >= 0; i--) if (covered[i + 1] && !covered[i] && near[i] < w * CLEARANCE) covered[i] = true;
  for (let i = 0; i < n; i++) grown[i] = grown[i] || covered[i];
  // a brief graze (two curves kissing) is not a retrace: cutting there leaves a stub
  for (let i = 0; i < n; ) {
    if (!grown[i]) { i++; continue; }
    let j = i;
    while (j < n && grown[j]) j++;
    if (i > 0 && j < n && line.s[j - 1] - line.s[i] < w * 1.2) for (let k = i; k < j; k++) grown[k] = false;
    i = j;
  }
  const runs: [number, number][] = [];
  let from = -1;
  for (let i = 0; i <= n; i++) {
    const free = i < n && !grown[i];
    if (free && from < 0) from = i;
    if (!free && from >= 0) {
      // the run ends between the last free sample and the next covered one
      const a = from === 0 ? 0 : (line.s[from - 1] + line.s[from]) / 2;
      const b = i === n ? line.s[n - 1] : (line.s[i - 1] + line.s[i]) / 2;
      // a stub between two overlaps (lines that part and meet again) is left out; at a stroke end
      // even a short run is kept, so the end is drawn
      const inner = from > 0 && i < n;
      if (b - a >= (inner ? w * 1.5 : w * 0.5)) runs.push([a, b]);
      from = -1;
    }
  }
  return runs;
}

interface Piece {
  a: number;
  b: number;
  /** The piece starts / ends at a corner (shared with its neighbour), not at a free end. */
  cornerA: boolean;
  cornerB: boolean;
  /** Share of a half dash that goes on this side of each corner (less at sharp points, so the bent dash stays slim). */
  armA: number;
  armB: number;
}

function pieces(line: Line, run: [number, number], w: number, anchors: number[] = []): Piece[] {
  const cs = [...corners(line, run[0], run[1], w), ...anchors.filter((t) => t > run[0] + w && t < run[1] - w)]
    .sort((a, b) => a - b)
    .filter((t, i, all) => i === 0 || t - all[i - 1] > w);
  const bounds = [run[0], ...cs, run[1]];
  // the sharper the point (V of M), the shorter the arms of the dash bent round it
  const arm = (t: number) => Math.max(0.45, Math.min(1, Math.cos(turnAt(line, t, w * 0.45) / 2) * 1.25));
  const out: Piece[] = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const cornerA = i > 0, cornerB = i < bounds.length - 2;
    out.push({ a: bounds[i], b: bounds[i + 1], cornerA, cornerB, armA: cornerA ? arm(bounds[i]) : 1, armB: cornerB ? arm(bounds[i + 1]) : 1 });
  }
  return out;
}

/**
 * Dash intervals of a piece (arclengths), as a whole number of marks: it begins and ends on a
 * dash; at a corner end the dash is half long (its other half is on the next piece).
 */
function dashPiece(p: Piece, w: number, D0: number, G0: number): [number, number][] {
  const L = p.b - p.a;
  const nh = (p.cornerA ? 1 : 0) + (p.cornerB ? 1 : 0);
  // one mark over the whole piece: as long as a dash, counting the half dash it joins at a corner
  let best = { k: 1, f: (L + w + (nh * (D0 - w)) / 2) / D0, score: 0 };
  best.score = Math.abs(Math.log(best.f)) + (best.f > DASH_MAX_FIT ? 10 : 0);
  for (let k = Math.max(2, nh); k <= Math.ceil(L / (w * 0.8)) + 2; k++) {
    const nf = k - nh;
    // visible dash D = f·D0 (centre line D − w), visible gap G = f·G0 (centre line G + w)
    // L = nf·(fD0 − w) + nh·(fD0 − w)/2 + (k − 1)·(fG0 + w)
    const coef = nf * D0 + (nh * D0) / 2 + (k - 1) * G0;
    const f = (L + nf * w + (nh * w) / 2 - (k - 1) * w) / coef;
    if (f <= 0 || f * D0 - w < w * 0.15) continue;
    const score = Math.abs(Math.log(f)) + (f < DASH_MIN_FIT || f > DASH_MAX_FIT ? 10 : 0);
    if (score < best.score) best = { k, f, score };
  }
  if (best.k === 1) return [[p.a, p.b]];
  const { k, f } = best;
  const d = f * D0 - w, g = f * G0 + w;
  const out: [number, number][] = [];
  let t = p.a;
  for (let i = 0; i < k; i++) {
    const len = i === 0 && p.cornerA ? (d / 2) * p.armA : i === k - 1 && p.cornerB ? (d / 2) * p.armB : d;
    const end = i === k - 1 ? p.b : t + len;
    out.push([t, end]);
    t = end + g;
  }
  return out;
}

/** Dashes of a closed loop drawn whole (O, 0): n dashes and n gaps, the first dash at its start. */
function dashLoop(L: number, w: number, D0: number, G0: number): [number, number][] {
  let n = Math.max(3, Math.round(L / (D0 + G0)));
  const f = L / (n * (D0 + G0));
  if (f * D0 - w < w * 0.15 && n > 3) n--;
  const F = L / (n * (D0 + G0));
  const d = Math.max(w * 0.15, F * D0 - w), g = L / n - d;
  return Array.from({ length: n }, (_, i) => [i * (d + g), i * (d + g) + d] as [number, number]);
}

/**
 * Dot positions (arclengths) of a piece: both ends and evenly between, about `S` apart. A piece
 * too short for that keeps only its free end (its corners get their dots from the next pieces).
 */
function dotPiece(p: Piece, S: number): number[] {
  const L = p.b - p.a;
  if (L >= S * 0.85) {
    let n = Math.max(1, Math.round(L / S));
    while (n > 1 && L / n < S * 0.85) n--;
    return Array.from({ length: n + 1 }, (_, i) => p.a + (L * i) / n);
  }
  if (!p.cornerA && !p.cornerB) return L < S * 0.5 ? [(p.a + p.b) / 2] : [p.a, p.b];
  if (p.cornerA && p.cornerB) return [];
  if (L < S * 0.5) return [];
  return p.cornerA ? [p.b] : [p.a];
}

/** Marks already worked out, by glyph shape and options (a glyph is often rebuilt with the same shape). */
const cache = new Map<string, TraceMarks>();
const CACHE_LIMIT = 4000;
const byGlyph = new WeakMap<Glyph, string>();

/** Forget the memoised marks (tests). */
export function clearTraceCache(): void {
  cache.clear();
}

/** Marks for every traced stroke of a glyph (memoised: copies of one letter share them). */
export function traceMarks(glyph: Glyph, opt: TraceOptions): TraceMarks {
  let shape = byGlyph.get(glyph);
  if (shape === undefined) byGlyph.set(glyph, (shape = JSON.stringify(glyph.strokes)));
  const key = `${opt.variant}|${opt.w}|${opt.dashVisible.join(',')}|${opt.tightness}|${opt.dotSpacing}|${shape}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const marks = computeMarks(glyph, opt);
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, marks);
  return marks;
}

function computeMarks(glyph: Glyph, opt: TraceOptions): TraceMarks {
  const { w } = opt;
  const step = w / 5;
  const D0 = opt.dashVisible[0] * opt.tightness * w;
  const G0 = opt.dashVisible[1] * opt.tightness * w;
  const S = opt.dotSpacing * opt.tightness * w;
  const dashes: Pt[][][] = glyph.strokes.map(() => []);
  const dots: Pt[][] = glyph.strokes.map(() => []);
  const ink = new Ink(w * ALONGSIDE);
  const placedDots: Pt[] = [];
  const traced = glyph.strokes.map((s, i) => i).filter((i) => isTracedStroke(glyph.strokes[i]));
  const order = [...traced.filter((i) => isStraight(glyph.strokes[i], w)), ...traced.filter((i) => !isStraight(glyph.strokes[i], w))];
  const SELF = w * 4; // a stroke only retraces itself after going this far
  const CUSP = w * 2; // … or this far when it turns straight back

  for (const si of order) {
    const stroke = glyph.strokes[si];
    const lines = stroke.subpaths.map((sp) => makeLine(densify(flattenSubpath(sp), step), w));
    const tans = lines.map((line) => tangents(line, w));
    lines.forEach((line, sub) => line.pts.forEach((p, i) => ink.add({ p, t: tans[sub][i], stroke: si, sub, s: line.s[i] })));
    let drew = false;
    lines.forEach((line, sub) => {
      const total = line.s[line.s.length - 1];
      if (total < 1e-6) return;
      const near = line.pts.map((p, i) =>
        ink.nearest(p, tans[sub][i], (e) => {
          if (e.stroke !== si) return 1;
          if (e.sub !== sub) return e.sub < sub ? 1 : 0;
          let ds = line.s[i] - e.s;
          if (line.closed) ds = Math.min(Math.abs(ds), total - Math.abs(ds)) * Math.sign(ds);
          // going back the way it came (the cusp in the middle of 3, a handwriting retrace)
          return ds > SELF ? 1 : ds > CUSP ? 2 : 0;
        }),
      );
      const runs = ownRuns(line, near, w);
      const whole = runs.length === 1 && runs[0][0] === 0 && runs[0][1] === total;
      if (line.closed && whole && corners(line, 0, total, w).length === 0) {
        drew = true;
        if (opt.variant === 'dashed') for (const [a, b] of dashLoop(total, w, D0, G0)) dashes[si].push(slice(line, a, b));
        else {
          let n = Math.max(3, Math.round(total / S));
          while (n > 3 && total / n < S * 0.85) n--;
          let prev: Pt | null = null;
          for (let i = 0; i < n; i++) {
            const q = at(line, (total * i) / n);
            if (placeDot(q, si, prev)) prev = q;
          }
        }
        return;
      }
      // a closed loop cut somewhere (the bowl of a, cut at the stem): the runs either side of its
      // seam are one run going round through the start
      let path = line;
      let seam: number[] = [];
      if (line.closed && runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === total) {
        const first = runs.shift()!;
        runs[runs.length - 1] = [runs[runs.length - 1][0], total + first[1]];
        path = { pts: [...line.pts, ...line.pts.slice(1)], s: [...line.s, ...line.s.slice(1).map((v) => v + total)], closed: false };
        seam = [total]; // where the stroke starts: a mark goes there, as on a stroke end
      }
      for (const run of runs) {
        drew = true;
        const line = path;
        // the seam is a place for a mark only with room for a dash and a gap on both sides of it
        const ps = pieces(line, run, w, seam.filter((t) => t - run[0] > D0 + G0 && run[1] - t > D0 + G0));
        if (opt.variant === 'dashed') {
          const iv: [number, number][] = [];
          for (const p of ps) {
            for (const seg of dashPiece(p, w, D0, G0)) {
              const last = iv[iv.length - 1];
              // the half dashes on both sides of a corner are one bent dash
              if (last && seg[0] - last[1] < 1e-6) last[1] = seg[1];
              else iv.push([seg[0], seg[1]]);
            }
          }
          for (const [a, b] of iv) dashes[si].push(slice(line, a, b));
        } else {
          // where the run meets dots already placed (a junction, the bar of A between its legs),
          // its ends move in until they are clear of them, then the dots are fitted between
          const clear = (t: number) => placedDots.every((o) => dist(o, at(line, t)) >= S * DOT_MIN_SHARE);
          let [a, b] = run;
          const mid = (a + b) / 2;
          while (a < mid && !clear(a)) a += w * 0.1;
          while (b > mid && !clear(b)) b -= w * 0.1;
          let prev: Pt | null = null;
          let lastT = -Infinity;
          const fitted = b - a < S * 0.45 ? [{ a: mid, b: mid, cornerA: false, cornerB: false, armA: 1, armB: 1 }] : ps.map((p) => ({ ...p, a: Math.max(p.a, a), b: Math.min(p.b, b) })).filter((p) => p.b > p.a);
          for (const p of fitted) {
            for (const t of p.a === p.b ? [p.a] : dotPiece(p, S)) {
              if (t - lastT < 1e-6) continue; // the corner dot, shared by two pieces
              const q = at(line, t);
              if (placeDot(q, si, prev)) prev = q;
              lastT = t;
            }
          }
        }
      }
    });
    if (!drew) {
      // all of it over other strokes: still show where it starts and ends
      const first = lines[0].pts[0], lastLine = lines[lines.length - 1];
      const end = lastLine.pts[lastLine.pts.length - 1];
      if (opt.variant === 'dashed') dashes[si].push([first, first], [end, end]);
      else for (const q of [first, end]) placeDot(q, si, null, true);
    }
  }
  return { dashes, dots };

  /** A dot, unless an earlier one (other than the one just before it on this path) is too close. */
  function placeDot(q: Pt, si: number, prev: Pt | null, force = false): boolean {
    if (!force) for (const o of placedDots) if (o !== prev && dist(o, q) < S * DOT_MIN_SHARE) return false;
    placedDots.push(q);
    dots[si].push(q);
    return true;
  }
}
