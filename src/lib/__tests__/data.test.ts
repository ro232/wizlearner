import { describe, expect, it } from 'vitest';
import { ALPHABETS, getGlyph, LETTER_HINTS, normalizeKey } from '@/lib/glyphs/data';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { DEFAULT_GLYPH_STYLE, renderGlyph } from '@/lib/glyphs/render';
import { hasIcon } from '@/lib/hints/icons';
import { isItemAllowed } from '@/lib/access';
import { safeNextPath } from '@/lib/safe-redirect';

describe('glyph data', () => {
  it('has upper- and lowercase glyphs for every letter of both alphabets, and digits', () => {
    for (const alphabet of ['ro', 'en'] as const)
      for (const l of ALPHABETS[alphabet]) {
        expect(getGlyph(l), l).toBeDefined();
        expect(getGlyph(l.toLowerCase()), l.toLowerCase()).toBeDefined();
      }
    for (let d = 0; d <= 9; d++) expect(getGlyph(String(d))).toBeDefined();
  });

  it('marks the diacritic of every Romanian letter, and only that stroke', () => {
    for (const l of ['Ă', 'Â', 'Î', 'Ș', 'Ț', 'ă', 'â', 'î', 'ș', 'ț']) {
      const g = getGlyph(l)!;
      expect(g.strokes.filter((s) => s.mark).length, l).toBe(1);
      expect(g.strokes[g.strokes.length - 1].mark, l).toBe(true);
    }
    expect(getGlyph('A')!.strokes.some((s) => s.mark)).toBe(false);
  });

  it('draws capital A (and Ă, Â) up from the bottom left to the apex, down to the right, then the bar', () => {
    const ends = (key: string, i: number) => {
      const pts = flattenSubpath(getGlyph(key)!.strokes[i].subpaths[0]);
      return [pts[0], pts[pts.length - 1]];
    };
    for (const key of ['A', 'Ă', 'Â']) {
      const g = getGlyph(key)!;
      const [s1, e1] = ends(key, 0);
      const [s2, e2] = ends(key, 1);
      const [s3, e3] = ends(key, 2);
      // 1: bottom left → apex
      expect([s1.x, s1.y, e1.x, e1.y], key).toEqual([0, 100, 40, 0]);
      // 2: apex → bottom right
      expect([s2.x, s2.y, e2.x, e2.y], key).toEqual([40, 0, 80, 100]);
      // 3: the bar, left to right
      expect(s3.x < e3.x && s3.y === e3.y, key).toBe(true);
      // the shape is the one it was: the same box, the same three lines
      expect(g.bbox.minX === 0 && g.bbox.maxX === 80 && g.width === 80, key).toBe(true);
      // the start number of the first stroke is down at its foot, not at the apex
      const dot = renderGlyph(g, DEFAULT_GLYPH_STYLE).find((op) => op.t === 'text' && op.text === '1');
      expect(dot && dot.t === 'text' && dot.y > 60, key).toBe(true);
    }
    // the diacritics stay the last stroke
    expect(getGlyph('Ă')!.strokes.length).toBe(4);
    expect(getGlyph('Â')!.strokes[3].mark).toBe(true);
  });

  it('reads cedilla Ş/Ţ as comma-below Ș/Ț', () => {
    expect(normalizeKey('Ştefan Ţară')).toBe('Ștefan Țară');
  });

  it('has a printable picture for every hint word', () => {
    for (const alphabet of ['ro', 'en'] as const)
      for (const [letter, hint] of Object.entries(LETTER_HINTS[alphabet])) expect(hasIcon(hint.emoji), `${alphabet} ${letter}`).toBe(true);
  });
});

describe('free tier', () => {
  it('allows A–E with their diacritic forms and blocks the rest', () => {
    expect(isItemAllowed('Ă', 'letters', 'free')).toBe(true);
    expect(isItemAllowed('Aa', 'letters', 'free')).toBe(true);
    expect(isItemAllowed('M', 'letters', 'free')).toBe(false);
    expect(isItemAllowed('Șș', 'letters', 'free')).toBe(false);
    expect(isItemAllowed('7', 'numbers', 'free')).toBe(false);
    expect(isItemAllowed('M', 'letters', 'starter')).toBe(true);
  });
});

describe('sign-in redirect', () => {
  it('only allows paths on this site', () => {
    expect(safeNextPath('/book')).toBe('/book');
    expect(safeNextPath(null)).toBe('/generator');
    for (const bad of ['//evil.com', '/\\evil.com', '@evil.com', 'https://evil.com', '/@evil.com', '/\t/evil.com', '/\n/evil.com', '/\r/evil.com', '/ /evil.com', '/%09/evil.com'.replace('%09', '\t')]) expect(safeNextPath(bad), bad).toBe('/generator');
  });
});
