import { describe, expect, it } from 'vitest';
import { getGlyph } from '@/lib/glyphs/data';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { DEFAULT_GLYPH_STYLE, renderGlyph } from '@/lib/glyphs/render';

/** All the points of one stroke, in drawing order. */
const points = (key: string, i: number) => getGlyph(key)!.strokes[i].subpaths.flatMap((sp) => flattenSubpath(sp));
const ends = (key: string, i: number) => {
  const pts = points(key, i);
  return [pts[0], pts[pts.length - 1]].map((p) => [Math.round(p.x), Math.round(p.y)]);
};

describe('capital print M and N: the left stem first, drawn up (as A)', () => {
  it('M: up the left stem, then down to the valley, up to the right top and down the right stem', () => {
    const g = getGlyph('M')!;
    expect(g.strokes).toHaveLength(2);
    // 1: bottom of the left stem → top left
    expect(ends('M', 0)).toEqual([[0, 100], [0, 0]]);
    // 2: from where the pen is (top left) along the same path as before
    expect(points('M', 1).map((p) => [Math.round(p.x), Math.round(p.y)]).filter((_, i, a) => i === 0 || i === a.length - 1)).toEqual([[0, 0], [90, 100]]);
    const pts = points('M', 1);
    expect(pts.some((p) => Math.round(p.x) === 45 && Math.round(p.y) === 72), 'the valley').toBe(true);
    expect(pts.some((p) => Math.round(p.x) === 90 && Math.round(p.y) === 0), 'the right top').toBe(true);
    // the shape and the box stay
    expect(g.width === 90 && g.bbox.minX === 0 && g.bbox.maxX === 90 && g.bbox.minY === 0 && g.bbox.maxY === 100).toBe(true);
  });

  it('N in three strokes: up the left stem, the diagonal down to the bottom right, the right stem up', () => {
    const g = getGlyph('N')!;
    expect(g.strokes).toHaveLength(3);
    expect(ends('N', 0)).toEqual([[0, 100], [0, 0]]);
    expect(ends('N', 1)).toEqual([[0, 0], [70, 100]]);
    expect(ends('N', 2)).toEqual([[70, 100], [70, 0]]);
    expect(g.width === 70 && g.bbox.minX === 0 && g.bbox.maxX === 70 && g.bbox.minY === 0 && g.bbox.maxY === 100).toBe(true);
    // start number 3 at the foot of the right stem
    const three = renderGlyph(g, DEFAULT_GLYPH_STYLE).find((op) => op.t === 'text' && op.text === '3');
    expect(three && three.t === 'text' && three.y > 60 && three.x > 0).toBe(true);
  });

  it('puts start number 1 at the foot of the left stem and 2 at the top left', () => {
    for (const key of ['M', 'N']) {
      const ops = renderGlyph(getGlyph(key)!, DEFAULT_GLYPH_STYLE);
      const num = (n: string) => ops.find((op) => op.t === 'text' && op.text === n);
      const one = num('1');
      const two = num('2');
      expect(one && one.t === 'text' && one.y > 60, key).toBe(true);
      expect(two && two.t === 'text' && two.y < 40, key).toBe(true);
    }
  });

  it('leaves the small letters and the other capitals alone', () => {
    // the first stroke of m and n still starts at the top of the stem
    for (const key of ['m', 'n']) expect(points(key, 0)[0].y, key).toBeLessThan(points(key, 0)[points(key, 0).length - 1].y);
    // a few of the letters waiting for the owner's review: their first stroke still starts at the top
    for (const key of ['K', 'R']) expect(ends(key, 0)[0][1], key).toBe(0);
  });
});
