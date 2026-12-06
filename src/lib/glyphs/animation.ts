import type { Glyph, Pt } from './types';
import { dist, flattenSubpath, polylineLength } from './geometry';
import { arrowSpans, isDotStroke, renderGlyph, DEFAULT_GLYPH_STYLE, MARK_INK } from './render';
import { getGlyph } from './data';
import { CURSIVE_STROKE, cursiveGlyph, hasCursive } from './cursive';

/**
 * How a letter is written, as a timeline for an on-screen animation („Cum se scrie litera A”).
 *
 * Built from the same glyph as the sheets (data.ts → buildGlyph): the strokes in writing order, each
 * drawn the way its path runs, the marks (the breve of Ă, the comma of Ș …) as their own strokes at the
 * end. A correction of a letter in data.ts changes the sheets and the animation together.
 *
 * Everything is in glyph units (cap height 100, baseline y = 100) and milliseconds at normal speed;
 * a slower speed only stretches the clock (the component divides the elapsed time).
 * Pure: no DOM, no React. Script-neutral: it takes any Glyph. Print letters come from data.ts
 * (getGlyph), handwriting from cursive.ts (cursiveGlyph) — the very calls the sheets make
 * (worksheet/layout.ts glyphsForItem), see scriptGlyph below.
 *
 * Handwriting („de mână”) is animated from the cursive data as it is today; the owner has not yet
 * reviewed these animations letter by letter (pending his review — no notice on the public pages,
 * his decision).
 */

/** Print letters („de tipar”) or joined handwriting („de mână”, clasa I). */
export type AnimationScript = 'print' | 'cursive';

/**
 * The glyph of one letter in a script, from the same source as the sheets: a print letter or digit
 * from data.ts, a handwriting letter from cursive.ts (the sheets write digits in print even on a
 * handwriting sheet, so there is no handwriting digit: undefined).
 */
export function scriptGlyph(ch: string, script: AnimationScript): Glyph | undefined {
  if (script === 'cursive') return hasCursive(ch) ? cursiveGlyph(ch) : undefined;
  return getGlyph(ch);
}

/** One pen-down run of a stroke (a stroke may lift the pen once: the `l` of the stroke DSL). */
export interface AnimRun {
  /** The run as a polyline (curves flattened finely enough to look smooth). */
  points: Pt[];
  /** SVG path data of `points`. */
  d: string;
  length: number;
  /** Length from the run's start to each point (same indexes as `points`). */
  along: number[];
  /** Start time and duration of this run, ms from the start of the letter. */
  delay: number;
  duration: number;
}

export interface AnimStroke {
  /** 1-based, the number printed on the sheets. */
  number: number;
  /** A diacritic or comma mark. */
  mark: boolean;
  /** A dot (the dot of i, j): shown as a round dot that appears, not a line. */
  dot: boolean;
  /** Pen width as a share of the letter's pen (the comma of Ș/Ț is finer). */
  pen: number;
  runs: AnimRun[];
  /** Where the pen goes down first. */
  start: Pt;
  /** Where the pen lifts at the end. */
  end: Pt;
  /** Total drawn length (all runs). */
  length: number;
  /** Where the stroke's number goes: beside its start, at the place the sheets print it. */
  numberAt: Pt;
  /** Start time and duration of the whole stroke (lifts included), ms from the start of the letter. */
  delay: number;
  duration: number;
}

export interface AnimationPlan {
  key: string;
  width: number;
  bbox: Glyph['bbox'];
  strokes: AnimStroke[];
  /** Duration of the whole letter, ms (the last stroke ends here). */
  total: number;
}

export interface PlanTiming {
  /** Milliseconds per glyph unit of drawn length. */
  msPerUnit: number;
  /** Pause between two strokes (the pen lifts and moves), ms. */
  pause: number;
  /** Shortest time for a stroke (a dot, a small mark), ms. */
  minStroke: number;
  /** Pause where a stroke lifts the pen inside itself, ms. */
  lift: number;
  /** Pen width used to place the numbers (as on the sheets). */
  strokeWidth: number;
  /**
   * Smallest radius of a number (glyph units), as the sheets pass it (render.ts minDotRadius); left
   * out, the radius follows the pen alone.
   */
  minDotRadius?: number;
}

/** About 3.5 s for A (three straight lines). */
export const DEFAULT_TIMING: PlanTiming = { msPerUnit: 10, pause: 450, minStroke: 380, lift: 220, strokeWidth: DEFAULT_GLYPH_STYLE.strokeWidth };

/**
 * The number radius of a handwriting sheet at its default size (letterSize large: cap height 19 mm,
 * ×1.3 for handwriting; the sheets give a number at least 1.45 mm): the numbers and arrows of the
 * animation are placed exactly as on that sheet.
 */
export const CURSIVE_MIN_DOT_RADIUS = 1.45 / ((19 / 100) * 1.3);

/**
 * Handwriting: the thinner pen of the handwriting sheets, and a slightly quicker pen, since its
 * joined strokes are long (f is one stroke of almost 600 units).
 */
export const CURSIVE_TIMING: PlanTiming = { ...DEFAULT_TIMING, msPerUnit: 8, strokeWidth: CURSIVE_STROKE, minDotRadius: CURSIVE_MIN_DOT_RADIUS };

export const timingFor = (script: AnimationScript): PlanTiming => (script === 'cursive' ? CURSIVE_TIMING : DEFAULT_TIMING);

const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

export function polylineD(points: Pt[]): string {
  return points.map((p, i) => `${i ? 'L' : 'M'}${fmt(p.x)} ${fmt(p.y)}`).join(' ');
}

/** Where the sheets print each stroke's number (renderGlyph's own placement, so both agree). */
function numberPositions(glyph: Glyph, w: number, minDotRadius?: number): Map<number, Pt> {
  const ops = renderGlyph(glyph, { ...DEFAULT_GLYPH_STYLE, strokeWidth: w, startDots: true, arrows: false, ...(minDotRadius !== undefined ? { minDotRadius } : {}) });
  const out = new Map<number, Pt>();
  for (const op of ops) if (op.t === 'text') out.set(Number(op.text), { x: op.x, y: op.y });
  return out;
}

export function buildAnimationPlan(glyph: Glyph, timing: Partial<PlanTiming> = {}): AnimationPlan {
  const t = { ...DEFAULT_TIMING, ...timing };
  const numbers = numberPositions(glyph, t.strokeWidth, t.minDotRadius);
  let clock = 0;
  const strokes: AnimStroke[] = glyph.strokes.map((stroke, i) => {
    if (i > 0) clock += t.pause;
    const dot = isDotStroke(stroke);
    const delay = clock;
    const lines = stroke.subpaths.map((sp) => flattenSubpath(sp, 24));
    const lengths = lines.map(polylineLength);
    const length = lengths.reduce((a, b) => a + b, 0);
    // the drawing time is shared between the runs by their length
    const drawTime = Math.max(t.minStroke, length * t.msPerUnit);
    const runs: AnimRun[] = lines.map((points, k) => {
      const along = [0];
      for (let j = 1; j < points.length; j++) along.push(along[j - 1] + dist(points[j - 1], points[j]));
      const duration = length > 0 ? (drawTime * lengths[k]) / length : drawTime / lines.length;
      const run: AnimRun = { points, d: polylineD(points), length: lengths[k], along, delay: clock, duration };
      clock += duration + (k < lines.length - 1 ? t.lift : 0);
      return run;
    });
    const first = lines[0];
    const last = lines[lines.length - 1];
    const start = first[0];
    return {
      number: i + 1,
      mark: !!stroke.mark,
      dot,
      pen: stroke.pen ?? 1,
      runs,
      start,
      end: last[last.length - 1],
      length,
      numberAt: numbers.get(i + 1) ?? start,
      delay,
      duration: clock - delay,
    };
  });
  return { key: glyph.key, width: glyph.width, bbox: glyph.bbox, strokes, total: clock };
}

/** Point at a distance along a run. */
export function pointOnRun(run: AnimRun, distance: number): Pt {
  const { points, along } = run;
  if (distance <= 0 || points.length < 2) return points[0];
  if (distance >= run.length) return points[points.length - 1];
  let lo = 1;
  while (lo < along.length - 1 && along[lo] < distance) lo++;
  const a = points[lo - 1], b = points[lo];
  const seg = along[lo] - along[lo - 1] || 1;
  const f = (distance - along[lo - 1]) / seg;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** A gentle ease, so the pencil starts and stops softly but keeps an even pace in between. */
export function ease(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  // smoothstep blended with linear: 70 % linear, 30 % smoothstep
  return 0.7 * c + 0.3 * c * c * (3 - 2 * c);
}

export interface PlanFrame {
  /** Drawn length of every run, per stroke (same shape as plan.strokes[i].runs). */
  drawn: number[][];
  /** The stroke being drawn, or the last one started (−1 before the first). */
  active: number;
  /** Strokes whose drawing has begun (their number is shown). */
  started: number;
  /** Where the pencil tip is, or null when the pen is up between strokes or the letter is done. */
  pencil: Pt | null;
  done: boolean;
}

/** The state of the drawing `time` ms after the start (normal speed). */
export function frameAt(plan: AnimationPlan, time: number): PlanFrame {
  let active = -1;
  let started = 0;
  let pencil: Pt | null = null;
  const drawn = plan.strokes.map((s, i) => {
    if (time >= s.delay) {
      active = i;
      started = i + 1;
    }
    return s.runs.map((r) => {
      if (time <= r.delay) return 0;
      if (time >= r.delay + r.duration) return r.length;
      const len = r.length * ease((time - r.delay) / r.duration);
      pencil = pointOnRun(r, len);
      return len;
    });
  });
  return { drawn, active, started, pencil, done: time >= plan.total };
}

/** The time at which stroke `i` (0-based) is finished. */
export function strokeEnd(plan: AnimationPlan, i: number): number {
  const s = plan.strokes[i];
  return s ? s.delay + s.duration : plan.total;
}

/** A direction arrow of the sheets: its shaft and its head, in glyph units. */
export interface AnimArrow {
  d: string;
  head: Pt[];
}

/**
 * The direction arrows exactly as the sheets draw them (renderGlyph's placement), grouped by the
 * stroke they belong to, for the still picture shown instead of the animation (reduced motion).
 * renderGlyph emits them in stroke order, a stroke at most as many as it has arrow spans; each one
 * goes to the nearest stroke that still can take it, never to an earlier one.
 *
 * With `minDotRadius` (handwriting) the numbers are placed too, as on the model of a sheet, so the
 * arrows keep clear of them exactly as there; without it (print, as first released) they are not.
 */
export function strokeArrows(glyph: Glyph, strokeWidth = DEFAULT_TIMING.strokeWidth, minDotRadius?: number): AnimArrow[][] {
  const numbered = minDotRadius !== undefined;
  const ops = renderGlyph(glyph, { ...DEFAULT_GLYPH_STYLE, color: '#fffffe', strokeWidth, startDots: numbered, arrows: true, ...(numbered ? { minDotRadius } : {}) });
  const lines = glyph.strokes.map((st) => st.subpaths.flatMap((sp) => flattenSubpath(sp, 24)));
  const room = glyph.strokes.map((st) => arrowSpans(st).length);
  const out: AnimArrow[][] = glyph.strokes.map(() => []);
  let from = 0;
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const next = ops[i + 1];
    if (op.t !== 'path' || op.stroke !== MARK_INK || !next || next.t !== 'polygon') continue;
    const sp = op.subpaths[0];
    const pts = flattenSubpath(sp);
    const mid = pts[Math.floor(pts.length / 2)];
    let best = -1, bestD = Infinity;
    for (let j = from; j < lines.length; j++) {
      if (room[j] <= 0) continue;
      const d = Math.min(...lines[j].map((q) => dist(q, mid)));
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    if (best < 0) continue;
    room[best]--;
    from = best;
    out[best].push({ d: polylineD(pts), head: next.points });
    i++;
  }
  return out;
}
