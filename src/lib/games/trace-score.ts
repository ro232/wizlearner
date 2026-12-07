import type { Pt } from '@/lib/glyphs/types';

/**
 * How precisely a child traced one stroke of a letter („Trasează litera”, /joaca/traseaza).
 *
 * Everything is in glyph units (cap height 100, see glyphs/types.ts), the target is the stroke's
 * centre line as the sheets draw it, the path is what the finger drew. Three measures, each 0–1:
 *
 * - closeness: for every point of the finger's path (resampled evenly), how far it is from the centre
 *   line; up to `good` counts fully, from `bad` on not at all, linear in between. The mean of that.
 * - coverage: the share of the centre line (resampled evenly) that the finger passed near (within
 *   good + a third of the way to bad). Tracing half a line and stopping gives about 0.5.
 * - direction: following the finger along the line (its nearest place on the centre line, picked near
 *   where it was a moment before, so a closed O does not jump from its start to its end), the share of
 *   the movement that goes forward: (forward − backward) / (forward + backward). Reversed ≈ 0.
 *
 * precision = 100 × (0.55 × closeness + 0.45 × coverage) × (0.3 + 0.7 × direction)
 *
 * so a perfect trace is 100, a neat trace in the wrong direction about 30, half a line about 75, a
 * scribble near nothing. A dot (the dot of i and j) is a tap: closeness of the tap to the dot.
 * Pure: no DOM.
 */

export interface TraceTolerance {
  /** Distance from the centre line that still counts fully (glyph units). */
  good: number;
  /** Distance from which a point no longer counts at all (glyph units). */
  bad: number;
}

export interface StrokeScore {
  /** 0–100, rounded. */
  precision: number;
  closeness: number;
  coverage: number;
  direction: number;
  /** The finger started near the start of the line. */
  startOk: boolean;
}

const STEP = 2;

const d2 = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function pathLength(pts: readonly Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += d2(pts[i - 1], pts[i]);
  return l;
}

/** The polyline as evenly spaced points `step` apart (first and last kept). */
export function resample(pts: readonly Pt[], step = STEP): Pt[] {
  if (pts.length === 0) return [];
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = d2(a, b);
    if (seg === 0) continue;
    let t = step - carry;
    while (t <= seg) {
      out.push({ x: a.x + ((b.x - a.x) * t) / seg, y: a.y + ((b.y - a.y) * t) / seg });
      t += step;
    }
    carry = seg - (t - step);
  }
  const last = pts[pts.length - 1];
  if (d2(out[out.length - 1], last) > 1e-6) out.push(last);
  return out;
}

const closenessOf = (d: number, tol: TraceTolerance) => (d <= tol.good ? 1 : d >= tol.bad ? 0 : 1 - (d - tol.good) / (tol.bad - tol.good));

/** A stroke with no length: the dot of i and j (glyph data: 'M 0 30 L 0 30.01'). */
export function isDotTarget(target: readonly Pt[]): boolean {
  return pathLength(target) < 1;
}

export function scoreStroke(target: readonly Pt[], path: readonly Pt[], tol: TraceTolerance): StrokeScore {
  const none: StrokeScore = { precision: 0, closeness: 0, coverage: 0, direction: 0, startOk: false };
  if (path.length === 0 || target.length === 0) return none;
  const start = target[0];
  const startOk = d2(path[0], start) <= tol.bad;

  if (isDotTarget(target)) {
    // a tap (or a tiny stroke): judged by where it is, with a little more room than a line
    const d = Math.min(...path.map((p) => d2(p, start)));
    const c = closenessOf(d, { good: tol.good * 1.5, bad: tol.bad * 1.5 });
    return { precision: Math.round(100 * c), closeness: c, coverage: c > 0 ? 1 : 0, direction: 1, startOk: c > 0 };
  }

  const T = resample(target, STEP);
  const along: number[] = [0];
  for (let i = 1; i < T.length; i++) along.push(along[i - 1] + d2(T[i - 1], T[i]));
  const P = resample(path, STEP);

  // closeness and the place on the line of every finger point
  let close = 0;
  let prevS = 0;
  let forward = 0, backward = 0;
  const near = new Array<boolean>(T.length).fill(false);
  const cover = tol.good + (tol.bad - tol.good) / 3;
  for (let k = 0; k < P.length; k++) {
    const p = P[k];
    let best = Infinity;
    const dists = T.map((q) => d2(p, q));
    for (const d of dists) if (d < best) best = d;
    close += closenessOf(best, tol);
    for (let j = 0; j < T.length; j++) if (dists[j] <= cover) near[j] = true;
    if (best > tol.bad) continue; // far off the line: says nothing about the direction
    // the nearest places within a small slack; of those, the one nearest to where the finger would
    // be a step further (a cusp, as in the middle of 3, passes close to itself)
    let s = along[0], gap = Infinity;
    const aim = k > 0 ? prevS + STEP : 0;
    for (let j = 0; j < T.length; j++) {
      if (dists[j] > best + 1.5) continue;
      const g = Math.abs(along[j] - aim);
      if (g < gap) {
        gap = g;
        s = along[j];
      }
    }
    if (k > 0) {
      const ds = s - prevS;
      // a jump much longer than the finger moved is a crossing or the seam of a closed line: ignored
      if (Math.abs(ds) <= STEP * 3 + 4) {
        if (ds > 0) forward += ds;
        else backward -= ds;
      }
    }
    prevS = s;
  }
  const closeness = close / P.length;
  const coverage = near.filter(Boolean).length / T.length;
  const moved = forward + backward;
  const direction = moved > 0 ? Math.max(0, (forward - backward) / moved) : 0;
  const precision = Math.round(100 * (0.55 * closeness + 0.45 * coverage) * (0.3 + 0.7 * direction));
  return { precision, closeness, coverage, direction, startOk };
}

export interface LetterScore {
  /** Length-weighted mean of the strokes, 0–100. */
  precision: number;
  strokes: StrokeScore[];
}

/**
 * A whole letter: the finger's strokes against the letter's strokes, in writing order (the first
 * drawn against stroke 1, …). A missing stroke counts 0; strokes drawn in the wrong order are judged
 * against the stroke that was due, so they score low.
 */
export function scoreLetter(targets: readonly (readonly Pt[])[], paths: readonly (readonly Pt[])[], tol: TraceTolerance): LetterScore {
  const strokes = targets.map((t, i) => scoreStroke(t, paths[i] ?? [], tol));
  return { precision: weightedPrecision(targets, strokes.map((s) => s.precision)), strokes };
}

/** Mean of stroke precisions weighted by the length of each stroke (a dot weighs like a short line). */
export function weightedPrecision(targets: readonly (readonly Pt[])[], precisions: readonly number[]): number {
  let sum = 0, weight = 0;
  targets.forEach((t, i) => {
    const w = Math.max(pathLength(t), 12);
    sum += w * (precisions[i] ?? 0);
    weight += w;
  });
  return weight > 0 ? Math.round(sum / weight) : 0;
}

/** Whether a stroke is good enough to go on to the next one, at a level (1 easiest). */
export function strokeAccepted(s: StrokeScore, level: 1 | 2 | 3): boolean {
  const pass = level === 1 ? 45 : level === 2 ? 50 : 55;
  return s.precision >= pass && s.coverage >= 0.8 && s.direction >= 0.5;
}

/** Why a stroke was not accepted, as one gentle sentence for the child (read by the adult). */
export function retryHint(s: StrokeScore): string {
  if (!s.startOk) return 'Pornește de la punctul cu număr.';
  if (s.direction < 0.5) return 'Mergi pe direcția săgeții, de la punct spre capăt.';
  if (s.coverage < 0.8) return 'Mergi pe linie până la capăt.';
  return 'Mai încearcă o dată, încet, pe linie.';
}

/** The letter counts as done well from this precision on. */
export const LETTER_GOOD = 60;
