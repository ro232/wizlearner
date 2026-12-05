import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { SENTENCE_MARKS, getGlyph, sentenceMarkGlyph } from '@/lib/glyphs/data';
import { SLANT, cursiveWord } from '@/lib/glyphs/cursive';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { DEFAULT_GLYPH_STYLE, isDotStroke, renderGlyph } from '@/lib/glyphs/render';
import { buildWorksheetPages, glyphsForWord, rowItems } from '@/lib/worksheet/layout';
import { cleanLessonSentence } from '@/lib/worksheet/lesson';
import type { Glyph, Stroke } from '@/lib/glyphs/types';

/** The signs of a sentence („, ? ! .”) traced in print and in handwriting (data.ts SENTENCE_MARKS, layout.ts glyphsForWord, cursive.ts cursiveWord). */

const pts = (st: Stroke) => st.subpaths.flatMap((sp) => flattenSubpath(sp));
const ys = (strokes: Stroke[]) => strokes.flatMap(pts).map((p) => p.y);
const dots = (strokes: Stroke[]) => strokes.filter(isDotStroke);
const lines = (strokes: Stroke[]) => strokes.filter((s) => !isDotStroke(s));
/** The strokes each letter gained over the same text without the signs (a sign joins the letter before it). */
const added = (withSign: Glyph[], without: Glyph[]) => withSign.flatMap((g, i) => g.strokes.slice(without[i].strokes.length));
const lesson = (sentence: string, over: Partial<WorksheetConfig> = {}): WorksheetConfig =>
  ({ ...DEFAULT_CONFIG, letterMode: 'paired', selectedItems: ['A'], lesson: { counts: { letter: 0, syll: 0, words: 0, sentence: 1 }, words: [], sentence }, ...over }) as WorksheetConfig;

describe('the signs of a sentence: their glyphs', () => {
  it('„!” and „?”: one stroke from the cap line down, then the dot on the baseline, like the full stop', () => {
    for (const ch of ['!', '?']) {
      const g = sentenceMarkGlyph(ch)!;
      expect(g.strokes).toHaveLength(2);
      const [stroke, dot] = g.strokes;
      expect(isDotStroke(dot), ch).toBe(true);
      expect(dot.subpaths[0].start.y, ch).toBe(96); // where the full stop of a sentence sits
      expect(dot.arrowAt, ch).toBeNull();
      const p = pts(stroke);
      expect(Math.min(...p.map((q) => q.y)), ch).toBe(0); // reaches the cap line
      expect(Math.max(...p.map((q) => q.y)), ch).toBeLessThan(80); // clear of the dot
      expect(p[0].y, ch).toBeLessThan(p[p.length - 1].y); // written from the top down
    }
    // the dot of „!” right under its stroke; the dot of „?” under the end of its stem
    const q = sentenceMarkGlyph('?')!;
    const stem = pts(q.strokes[0]);
    expect(stem[stem.length - 1].x).toBe(q.strokes[1].subpaths[0].start.x);
  });

  it('„,”: one stroke from the baseline down below it, drawn whole in the copies', () => {
    const g = sentenceMarkGlyph(',')!;
    expect(g.strokes).toHaveLength(1);
    expect(g.bbox.minY).toBeGreaterThanOrEqual(90);
    expect(g.bbox.minY).toBeLessThanOrEqual(100);
    expect(g.bbox.maxY).toBeGreaterThan(110); // under the baseline
    expect(g.bbox.maxY).toBeLessThan(135); // above the descender line
    const copy = renderGlyph(g, { ...DEFAULT_GLYPH_STYLE, variant: 'dashed', startDots: false, arrows: false, startRings: true });
    expect(copy.filter((o) => o.t === 'path')).toHaveLength(1);
    expect(copy.some((o) => o.t === 'path' && o.dash)).toBe(false);
    expect(copy.some((o) => o.t === 'circle')).toBe(false); // no start ring on so small a sign
  });

  it('stay out of the letter items (not a letter to choose, not read by games)', () => {
    for (const ch of Object.keys(SENTENCE_MARKS)) expect(getGlyph(ch), ch).toBeUndefined();
    expect(getGlyph('-')).toBeDefined(); // the hyphen of names was there already
  });
});

describe('the signs of a sentence: in print', () => {
  it('traced after the word they follow, on the guide lines', () => {
    const plain = glyphsForWord('Da vin');
    const signed = glyphsForWord('Da, vin!');
    expect(signed).toHaveLength(plain.length); // part of the last letter of the word, no slot of their own
    const extra = added(signed, plain);
    expect(lines(extra)).toHaveLength(2); // the comma and the stroke of „!”
    expect(dots(extra)).toHaveLength(1); // the dot of „!”
    const comma = extra[0];
    expect(Math.max(...ys([comma]))).toBeGreaterThan(100);
    const a = signed[1]; // „a,”
    expect(Math.min(...pts(comma).map((p) => p.x))).toBeGreaterThan(Math.max(...pts(plain[1].strokes[0]).map((p) => p.x)));
    expect(a.bbox.maxY).toBeGreaterThan(110);
  });

  it('a question mark, a full stop inside the line, and the final full stop all show', () => {
    const rows = rowItems(lesson('Vii? Da. Vin.'), 'full');
    const strokes = rows[0].glyphs.flatMap((g) => g.strokes);
    const without = rowItems(lesson('Vii Da Vin.'), 'full')[0].glyphs.flatMap((g) => g.strokes);
    expect(strokes.length - without.length).toBe(3); // ? (stroke + dot) and the inner full stop
    expect(dots(strokes).length - dots(without).length).toBe(2);
  });

  it('the sentence keeps these signs; the sheet draws them in every style', () => {
    expect(cleanLessonSentence('Ana, vii? Da, vin! Ana-Maria.')).toBe('Ana, vii? Da, vin! Ana-Maria.');
    for (const fontStyle of ['dashed', 'dotted', 'outline'] as const) {
      const a = buildWorksheetPages(lesson('Hai, vino!', { fontStyle }), 'full');
      const b = buildWorksheetPages(lesson('Hai vino', { fontStyle }), 'full');
      expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
    }
  });
});

describe('the signs of a sentence: in handwriting', () => {
  it('written after the word, slanted like the letters, between the lines', () => {
    const plain = cursiveWord('Da vin')!;
    const signed = cursiveWord('Da, vin!')!;
    expect(signed.strokes.length - plain.strokes.length).toBe(3); // comma, „!” and its dot
    // „!”: the last two strokes; its stroke leans right going up, as the letters do
    const bang = signed.strokes[signed.strokes.length - 2];
    const p = pts(bang);
    const top = p[0], bottom = p[p.length - 1];
    expect(top.y).toBeCloseTo(0, 5);
    expect((top.x - bottom.x) / (bottom.y - top.y)).toBeCloseTo(SLANT, 5);
    const dot = signed.strokes[signed.strokes.length - 1];
    expect(isDotStroke(dot)).toBe(true);
    expect(dot.subpaths[0].start.y).toBe(96);
    // the comma goes below the baseline and stays above the tail line
    const comma = signed.strokes.find((st) => st.solid)!;
    expect(Math.max(...ys([comma]))).toBeGreaterThan(110);
    expect(Math.max(...ys([comma]))).toBeLessThan(150);
    // nothing written over the word before it
    expect(Math.min(...pts(comma).map((q) => q.x))).toBeGreaterThan(cursiveWord('Da')!.bbox.maxX);
  });

  it('„?” in a handwriting sentence on the sheet', () => {
    const rows = rowItems(lesson('Vii?', { script: 'cursive', selectedItems: ['Aa'] }), 'full');
    const g = rows[0].glyphs[0];
    expect(g.strokes.length).toBe(cursiveWord('Vii')!.strokes.length + 2);
    expect(g.bbox.minY).toBeLessThanOrEqual(0.5);
  });
});
