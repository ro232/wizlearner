import { describe, expect, it } from 'vitest';
import { ALPHABETS, getGlyph } from '@/lib/glyphs/data';
import { cursiveWord } from '@/lib/glyphs/cursive';
import { DASH_TIGHTEST, DEFAULT_GLYPH_STYLE, dashPeriod, renderGlyph, tracedMarks, type GlyphStyle } from '@/lib/glyphs/render';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { clearTraceCache, DOT_MIN_SHARE, isTracedStroke } from '@/lib/glyphs/trace';
import { copyPattern } from '@/lib/worksheet/rows';
import type { Glyph, Pt } from '@/lib/glyphs/types';

/**
 * The marks of traced copies (trace.ts): overlapping strokes are drawn once, every run starts and
 * ends on a mark, and the marks are sized to the pen.
 */

const W = 10;
const PRINT = [...ALPHABETS.ro, ...ALPHABETS.ro.map((l) => l.toLowerCase()), ...'0123456789'.split('')];
const style = (variant: 'dashed' | 'dotted', extra: Partial<GlyphStyle> = {}): GlyphStyle => ({
  ...DEFAULT_GLYPH_STYLE,
  variant,
  startDots: false,
  arrows: false,
  ...copyPattern({}),
  ...extra,
});
const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

function segDist(p: Pt, a: Pt, b: Pt): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2)) : 0;
  return d(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
}
const dense = (pts: Pt[], step = 0.5): Pt[] => {
  const out = pts.slice(0, 1);
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.ceil(d(pts[i - 1], pts[i]) / step));
    for (let k = 1; k <= n; k++) out.push({ x: pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * k) / n, y: pts[i - 1].y + ((pts[i].y - pts[i - 1].y) * k) / n });
  }
  return out;
};
/** Distance from p to a polyline. */
const toLine = (p: Pt, line: Pt[]) => (line.length === 1 ? d(p, line[0]) : Math.min(...line.slice(1).map((q, i) => segDist(p, line[i], q))));
/** Shortest distance between two polylines. */
const between = (a: Pt[], b: Pt[]) => Math.min(...dense(a).map((p) => toLine(p, b)));
const length = (line: Pt[]) => line.slice(1).reduce((s, q, i) => s + d(line[i], q), 0);

const dashes = (g: Glyph, extra: Partial<GlyphStyle> = {}) => tracedMarks(g, style('dashed', extra)).dashes;
const dots = (g: Glyph, extra: Partial<GlyphStyle> = {}) => tracedMarks(g, style('dotted', extra)).dots;
const spacing = (g: Glyph) => {
  // the dot spacing the glyph was laid out with: 2.2 pens, less on letters with tight curves
  const st = style('dotted');
  const [on, off] = st.dash!;
  const tight = Math.max(DASH_TIGHTEST, Math.min(1, dashPeriod(g, st) / ((on + off) * W)));
  return W * st.dotGap! * tight;
};

describe('traced copies draw overlapping strokes once', () => {
  it('the point of M: one bent dash, and no two dots crowding it', () => {
    const M = getGlyph('M')!;
    const V = { x: 45, y: 72 };
    const atV = dashes(M).flat().filter((line) => dense(line).some((p) => d(p, V) < W));
    expect(atV.length).toBe(1);
    const S = spacing(M);
    const all = dots(M).flat();
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(d(all[i], all[j]), `M dots ${i} ${j}`).toBeGreaterThanOrEqual(S * 0.5);
    const nearV = all.filter((p) => d(p, V) < S * 0.9);
    expect(nearV.length).toBe(1);
  });

  it('the stem of a keeps its dashes; the bowl gives way and never doubles them', () => {
    const a = getGlyph('a')!;
    const [bowl, stem] = dashes(a);
    const stemLine = [{ x: 52, y: 50 }, { x: 52, y: 100 }];
    // the stem is straight, so it is laid down first and drawn whole: its dashes reach both ends
    expect(Math.min(...stem.map((l) => d(l[0], stemLine[0])))).toBeLessThan(0.01);
    expect(Math.min(...stem.map((l) => d(l[l.length - 1], stemLine[1])))).toBeLessThan(0.01);
    // no dash of the bowl runs on the stem (their ink at most touches)
    for (const line of bowl) for (const p of dense(line)) expect(toLine(p, stemLine), 'bowl dash on the stem').toBeGreaterThanOrEqual(W * 0.9);
    // dotted: the dots of the bowl keep clear of the stem's dots
    const [bd, sd] = dots(a);
    for (const p of bd) for (const q of sd) expect(d(p, q)).toBeGreaterThanOrEqual(spacing(a) * DOT_MIN_SHARE - 1e-6);
  });

  it('m, n, h, r: the arch does not go over its stem again', () => {
    for (const key of ['m', 'n', 'h', 'r']) {
      const g = getGlyph(key)!;
      const stem = flattenSubpath(g.strokes[0].subpaths[0]);
      for (const line of dashes(g).slice(1).flat()) for (const p of dense(line)) expect(toLine(p, stem), key).toBeGreaterThanOrEqual(W * 0.9);
    }
  });

  it('no two dashes of a print letter or digit overlap, nor two dots crowd each other', () => {
    for (const key of PRINT) {
      const g = getGlyph(key)!;
      const lines = dashes(g).flat().filter((l) => length(l) > 0.01);
      for (let i = 0; i < lines.length; i++)
        for (let j = i + 1; j < lines.length; j++) expect(between(lines[i], lines[j]), `${key}: dashes ${i} and ${j}`).toBeGreaterThanOrEqual(W * 0.8);
      const ds = dots(g).flat();
      for (let i = 0; i < ds.length; i++)
        for (let j = i + 1; j < ds.length; j++) expect(d(ds[i], ds[j]), `${key}: dots ${i} and ${j}`).toBeGreaterThanOrEqual(W * 1.2);
    }
  });

  it('handwriting too: a retraced line (the legs of M, the stems of m) is dashed once', () => {
    for (const word of ['Mm', 'mama', 'ana']) {
      const g = cursiveWord(word)!;
      const w = 6;
      const lines = dashes(g, { strokeWidth: w, ...copyPattern({ cursive: true }) }).flat().filter((l) => length(l) > 0.01);
      expect(lines.length).toBeGreaterThan(10);
      let crowded = 0;
      for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) if (between(lines[i], lines[j]) < w * 0.6) crowded++;
      expect(crowded, word).toBe(0);
    }
  });
});

describe('every run starts and ends on a mark', () => {
  it('stroke ends of every print letter and digit are drawn (dashed and dotted)', () => {
    for (const key of PRINT) {
      const g = getGlyph(key)!;
      const lines = dashes(g).flat();
      const ds = dots(g).flat();
      g.strokes.forEach((stroke) => {
        if (!isTracedStroke(stroke)) return;
        for (const sp of stroke.subpaths) {
          const pts = flattenSubpath(sp);
          for (const end of [pts[0], pts[pts.length - 1]]) {
            // a stroke end on another stroke is drawn by that stroke
            expect(Math.min(...lines.map((l) => toLine(end, l))), `${key} dash at ${end.x},${end.y}`).toBeLessThan(W);
            expect(Math.min(...ds.map((p) => d(p, end))), `${key} dot at ${end.x},${end.y}`).toBeLessThan(W * 1.6);
          }
        }
      });
    }
  });

  it('a free run starts exactly on its first dash and ends on its last (L, S, C, O)', () => {
    for (const key of ['L', 'S', 'C', 'U', 'V', 'Z']) {
      const g = getGlyph(key)!;
      const pts = flattenSubpath(g.strokes[0].subpaths[0]);
      const ls = dashes(g)[0];
      expect(d(ls[0][0], pts[0]), key).toBeLessThan(1e-6);
      expect(d(ls[ls.length - 1][ls[ls.length - 1].length - 1], pts[pts.length - 1]), key).toBeLessThan(1e-6);
    }
  });

  it('corners carry a mark: V, W, Z, M, N, the corner of L', () => {
    const corners: [string, Pt][] = [['V', { x: 38, y: 100 }], ['W', { x: 50, y: 0 }], ['Z', { x: 66, y: 0 }], ['Z', { x: 0, y: 100 }], ['L', { x: 0, y: 100 }], ['N', { x: 70, y: 100 }]];
    for (const [key, c] of corners) {
      const g = getGlyph(key)!;
      expect(Math.min(...dashes(g).flat().map((l) => toLine(c, l))), `${key} dash`).toBeLessThan(0.01);
      expect(Math.min(...dots(g).flat().map((p) => d(p, c))), `${key} dot`).toBeLessThan(W * 0.6);
    }
  });
});

describe('marks are sized to the pen', () => {
  it('dashes about two pens long with a one-pen gap on paper (normale), fitted per run', () => {
    for (const key of ['L', 'I', 'O', 'S', 'C']) {
      const g = getGlyph(key)!;
      const ls = dashes(g).flat();
      ls.forEach((l, i) => {
        // corner dashes (bent) aside, a dash shows 1.4–2.8 pens long (its centre line plus a cap at each end)
        if (key === 'L' && dense(l).some((p) => d(p, { x: 0, y: 100 }) < 0.01)) return;
        const shown = length(l) + W;
        expect(shown, `${key} dash ${i}`).toBeGreaterThanOrEqual(W * 1.3);
        expect(shown, `${key} dash ${i}`).toBeLessThanOrEqual(W * 2.8);
        if (i > 0) {
          const gap = d(ls[i - 1][ls[i - 1].length - 1], l[0]) - W;
          expect(gap, `${key} gap ${i}`).toBeGreaterThanOrEqual(W * 0.5);
          expect(gap, `${key} gap ${i}`).toBeLessThanOrEqual(W * 1.5);
        }
      });
    }
  });

  it('dense and sparse dashes are shorter and longer', () => {
    const count = (gapScale: number) => dashes(getGlyph('O')!, copyPattern({ gapScale })).flat().length;
    expect(count(0.55)).toBeGreaterThan(count(1));
    expect(count(1)).toBeGreaterThan(count(1.5));
  });

  it('dots about 2.2 pens apart along a run, evenly', () => {
    for (const key of ['L', 'I', 'O', 'C']) {
      const g = getGlyph(key)!;
      const S = spacing(g);
      for (const ds of dots(g)) {
        for (let i = 1; i < ds.length; i++) {
          const gap = d(ds[i - 1], ds[i]);
          expect(gap, `${key} ${i}`).toBeGreaterThanOrEqual(S * 0.75);
          expect(gap, `${key} ${i}`).toBeLessThanOrEqual(S * 1.3);
        }
      }
    }
  });

  it('copies are drawn as explicit dashes and dots, the same for every backend', () => {
    const ops = renderGlyph(getGlyph('A')!, style('dashed'));
    expect(ops.some((o) => o.t === 'path' && o.dash)).toBe(false);
    expect(ops.filter((o) => o.t === 'path').length).toBe(3);
    const dotOps = renderGlyph(getGlyph('A')!, style('dotted'));
    expect(dotOps.filter((o) => o.t === 'path').length).toBe(0);
    expect(dotOps.filter((o) => o.t === 'circle' && o.r === W / 2).length).toBeGreaterThan(12);
  });

  it('is deterministic', () => {
    for (const key of ['A', 'a', 'M', 'g', '8']) {
      const g = getGlyph(key)!;
      for (const v of ['dashed', 'dotted'] as const) {
        const first = JSON.stringify(renderGlyph(g, style(v)));
        clearTraceCache(); // worked out again from scratch
        expect(JSON.stringify(renderGlyph(JSON.parse(JSON.stringify(g)) as Glyph, style(v)))).toBe(first);
      }
    }
  });
});
