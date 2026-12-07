import type { Pt } from '@/lib/glyphs/types';
import { buildAnimationPlan, strokeArrows, scriptGlyph, type AnimArrow } from '@/lib/glyphs/animation';
import { isDotTarget } from './trace-score';

/**
 * What the child traces in „Trasează litera”: the print letter of the sheets (glyphs/data.ts through
 * the animation plan of „Cum se scrie”, so the order, the direction, the place of each number and the
 * arrows are exactly those of the sheets and of the animation). A stroke that lifts the pen inside
 * itself (the `l` of the stroke DSL) is traced as its runs, one after the other, under the same number.
 */

export interface TraceTarget {
  /** 0-based stroke of the glyph. */
  stroke: number;
  /** The number printed at its start (1-based, as on the sheets). */
  number: number;
  /** The centre line, in writing direction, glyph units. */
  points: Pt[];
  dot: boolean;
  mark: boolean;
  /** Where the number goes (as on the sheets). */
  numberAt: Pt;
  /** Pen width as a share of the letter's (the comma of Ș/Ț is finer). */
  pen: number;
}

export interface TraceLetter {
  char: string;
  targets: TraceTarget[];
  /** Arrows of each glyph stroke, as on the sheets (same indexes as the glyph's strokes). */
  arrows: AnimArrow[][];
  /** The drawing area: x, y, width, height in glyph units (the three lines are at y 0, 50, 100). */
  view: { x: number; y: number; w: number; h: number };
}

/** The characters offered: the Romanian alphabet in capitals and small letters, and the digits. */
export const TRACE_UPPER = ['A', 'Ă', 'Â', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'Î', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'Ș', 'T', 'Ț', 'U', 'V', 'W', 'X', 'Y', 'Z'];
export const TRACE_LOWER = TRACE_UPPER.map((c) => c.toLowerCase());
export const TRACE_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const cache = new Map<string, TraceLetter>();

export function traceLetter(char: string): TraceLetter | undefined {
  const hit = cache.get(char);
  if (hit) return hit;
  const glyph = scriptGlyph(char, 'print');
  if (!glyph) return undefined;
  const plan = buildAnimationPlan(glyph);
  const targets: TraceTarget[] = [];
  for (const [i, s] of plan.strokes.entries()) {
    for (const run of s.runs) {
      const points = run.points.map((p) => ({ x: p.x, y: p.y }));
      targets.push({ stroke: i, number: s.number, points, dot: s.dot || isDotTarget(points), mark: s.mark, numberAt: s.numberAt, pen: s.pen });
    }
  }
  const arrows = strokeArrows(glyph);
  const b = glyph.bbox;
  const left = Math.min(b.minX, 0), right = Math.max(b.maxX, glyph.width);
  const top = Math.min(-14, b.minY - 16), bottom = Math.max(124, b.maxY + 22);
  const minW = 120;
  const padX = Math.max(22, (minW - (right - left)) / 2);
  const view = { x: left - padX, y: top, w: right - left + 2 * padX, h: bottom - top };
  const out: TraceLetter = { char, targets, arrows, view };
  cache.set(char, out);
  return out;
}
