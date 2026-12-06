import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getGlyph, ALPHABETS, GLYPH_DEFS } from '@/lib/glyphs/data';
import { buildAnimationPlan, frameAt, scriptGlyph, strokeArrows, strokeEnd, timingFor, CURSIVE_TIMING, DEFAULT_TIMING, type AnimationPlan } from '@/lib/glyphs/animation';
import { cursiveGlyph, hasCursive } from '@/lib/glyphs/cursive';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { MARK_INK } from '@/lib/glyphs/render';
import type { DrawOp } from '@/lib/glyphs/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { DEFAULT_CONFIG } from '@/types';
import { HOW_TO_ITEMS, HOW_TO_LETTERS, HOW_TO_DIGITS, hasHandwriting, howToBySlug, howToSlugFor, howToSentence, animationLabel, liniiText, howToPath, howToMeta, RO_ALPHABET } from '@/lib/letters/how-to-write';
import { parseLetterParam } from '@/lib/curriculum/week-sheets';
import sitemap from '@/app/sitemap';
import { TITLE_MAX, DESCRIPTION_MAX } from '@/lib/seo/metadata';
import { itemConfig } from '@/lib/catalog/item-link';
import { sanitizeConfig } from '@/stores/sanitize-config';

const plan = (ch: string): AnimationPlan => buildAnimationPlan(getGlyph(ch)!);
const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;

describe('animation plan', () => {
  it('A: three strokes in the order of the sheets, the first up from the bottom left', () => {
    const p = plan('A');
    expect(p.strokes).toHaveLength(3);
    expect(p.strokes.map((s) => s.number)).toEqual([1, 2, 3]);
    const [s1, s2, s3] = p.strokes;
    expect(s1.start).toEqual({ x: 0, y: 100 });
    expect(s1.end).toEqual({ x: 40, y: 0 });
    expect(s1.end.y).toBeLessThan(s1.start.y); // goes up
    expect(s2.start).toEqual({ x: 40, y: 0 });
    expect(s2.end).toEqual({ x: 80, y: 100 });
    expect(s3.start).toEqual({ x: 14, y: 65 });
    expect(s3.end).toEqual({ x: 66, y: 65 });
  });

  it('N has three strokes; K strokes 2 and 3 leave the stem from the same point', () => {
    expect(plan('N').strokes).toHaveLength(3);
    expect(plan('N').strokes[2].start).toEqual({ x: 70, y: 100 });
    const k = plan('K');
    expect(k.strokes).toHaveLength(3);
    expect(near(k.strokes[1].start, k.strokes[2].start)).toBe(true);
    expect(k.strokes[1].end.y).toBeLessThan(k.strokes[1].start.y); // the upper arm goes up
  });

  it('every stroke follows the direction of its path in the glyph data', () => {
    for (const key of [...ALPHABETS.ro, ...ALPHABETS.ro.map((l) => l.toLocaleLowerCase('ro')), ...'0123456789']) {
      const g = getGlyph(key)!;
      const p = buildAnimationPlan(g);
      expect(p.strokes.length, key).toBe(g.strokes.length);
      g.strokes.forEach((st, i) => {
        const pts = flattenSubpath(st.subpaths[0]);
        const lastSp = st.subpaths[st.subpaths.length - 1];
        const lastPts = flattenSubpath(lastSp);
        expect(near(p.strokes[i].start, pts[0]), `${key} ${i + 1} start`).toBe(true);
        expect(near(p.strokes[i].end, lastPts[lastPts.length - 1]), `${key} ${i + 1} end`).toBe(true);
        expect(p.strokes[i].runs).toHaveLength(st.subpaths.length);
      });
    }
  });

  it('marks are their own strokes, last, in order (ă â î ș ț)', () => {
    for (const ch of ['Ă', 'Â', 'Î', 'Ș', 'Ț', 'ă', 'â', 'î', 'ș', 'ț']) {
      const p = plan(ch);
      const def = GLYPH_DEFS[ch];
      expect(p.strokes.length, ch).toBe(def.strokes.length);
      expect(p.strokes[p.strokes.length - 1].mark, ch).toBe(true);
      expect(p.strokes.slice(0, -1).every((s) => !s.mark), ch).toBe(true);
    }
    expect(plan('Ș').strokes[1].pen).toBeLessThan(1); // the comma is finer, as on the sheets
    expect(plan('i').strokes[1].dot).toBe(true);
  });

  it('timings: monotonic, a pause between strokes, longer strokes take longer, A in 3–4 s', () => {
    for (const ch of ['A', 'B', 'M', 'ș', '8']) {
      const p = plan(ch);
      let prevEnd = -1;
      for (const s of p.strokes) {
        expect(s.delay, ch).toBeGreaterThan(prevEnd);
        expect(s.duration, ch).toBeGreaterThan(0);
        let runEnd = s.delay;
        for (const r of s.runs) {
          expect(r.delay).toBeGreaterThanOrEqual(runEnd);
          runEnd = r.delay + r.duration;
        }
        prevEnd = s.delay + s.duration;
        if (s.number > 1) expect(s.delay - strokeEnd(p, s.number - 2)).toBeCloseTo(DEFAULT_TIMING.pause, 6);
      }
      expect(p.total).toBeCloseTo(prevEnd, 6);
    }
    const a = plan('A');
    expect(a.total).toBeGreaterThanOrEqual(3000);
    expect(a.total).toBeLessThanOrEqual(4000);
    expect(a.strokes[0].duration).toBeGreaterThan(a.strokes[2].duration); // the long side vs the bar
  });

  it('frames: the drawn length only grows, the pencil walks the stroke from its start', () => {
    const p = plan('A');
    let prev = p.strokes.map((s) => s.runs.map(() => 0));
    let prevStarted = 0;
    for (let t = 0; t <= p.total + 100; t += 25) {
      const f = frameAt(p, t);
      f.drawn.forEach((runs, i) => runs.forEach((d, k) => expect(d).toBeGreaterThanOrEqual(prev[i][k])));
      expect(f.started).toBeGreaterThanOrEqual(prevStarted);
      prev = f.drawn;
      prevStarted = f.started;
    }
    // early in stroke 1 the pencil is near the bottom left, late near the apex
    const s1 = p.strokes[0];
    const early = frameAt(p, s1.delay + s1.duration * 0.1).pencil!;
    const late = frameAt(p, s1.delay + s1.duration * 0.9).pencil!;
    expect(early.y).toBeGreaterThan(late.y);
    expect(early.x).toBeLessThan(late.x);
    // between strokes the pen is up
    expect(frameAt(p, strokeEnd(p, 0) + DEFAULT_TIMING.pause / 2).pencil).toBeNull();
    const end = frameAt(p, p.total);
    expect(end.done).toBe(true);
    expect(end.started).toBe(3);
    end.drawn.forEach((runs, i) => runs.forEach((d, k) => expect(d).toBeCloseTo(p.strokes[i].runs[k].length, 6)));
  });

  it('numbers sit where the sheets print them (beside the start)', () => {
    const p = plan('A');
    for (const s of p.strokes) expect(Math.hypot(s.numberAt.x - s.start.x, s.numberAt.y - s.start.y)).toBeLessThan(40);
  });
});

/** The handwriting letters, capitals and small letters, that the handwriting data has. */
const CURSIVE_KEYS = [...ALPHABETS.ro, ...ALPHABETS.ro.map((l) => l.toLocaleLowerCase('ro'))].filter(hasCursive);
const cplan = (ch: string): AnimationPlan => buildAnimationPlan(cursiveGlyph(ch)!, CURSIVE_TIMING);

/** The model of the first row of a handwriting sheet: the group drawn by renderGlyph (with the stroke numbers). */
function sheetModel(ch: string): DrawOp[] {
  const [page] = buildWorksheetPages({ ...DEFAULT_CONFIG, script: 'cursive', letterMode: 'uppercase', selectedItems: [ch], customWords: [], showStartDots: true, showDirectionalArrows: true }, 'full');
  const find = (ops: DrawOp[]): DrawOp[] | null => {
    for (const op of ops) {
      if (op.t !== 'group') continue;
      if (op.ops.some((o) => o.t === 'text' && o.text === '1')) return op.ops;
      const inner = find(op.ops);
      if (inner) return inner;
    }
    return null;
  };
  return find(page.ops)!;
}

describe('animation plan, handwriting (glyphs/cursive.ts, as the handwriting sheets)', () => {
  it('every letter with a handwriting form has a plan: the strokes of the data, in their order and direction', () => {
    expect(CURSIVE_KEYS.length).toBe(ALPHABETS.ro.length * 2);
    for (const key of CURSIVE_KEYS) {
      const g = scriptGlyph(key, 'cursive')!;
      expect(g, key).toBe(cursiveGlyph(key)); // the very glyph the sheets use
      const p = cplan(key);
      expect(p.strokes.length, key).toBe(g.strokes.length);
      expect(p.total, key).toBeGreaterThan(0);
      g.strokes.forEach((st, i) => {
        const pts = flattenSubpath(st.subpaths[0]);
        expect(near(p.strokes[i].start, pts[0]), `${key} ${i + 1} start`).toBe(true);
        expect(near(p.strokes[i].end, pts[pts.length - 1]), `${key} ${i + 1} end`).toBe(true);
        expect(p.strokes[i].mark, `${key} ${i + 1}`).toBe(!!st.mark);
      });
    }
  });

  it('no handwriting digits (the sheets write digits in print): nothing to animate', () => {
    for (const d of '0123456789') expect(scriptGlyph(d, 'cursive'), d).toBeUndefined();
    expect(HOW_TO_DIGITS.some(hasHandwriting)).toBe(false);
    expect(HOW_TO_LETTERS.every(hasHandwriting)).toBe(true);
  });

  it('timings are monotonic, with the pause of the print letters between strokes', () => {
    for (const key of CURSIVE_KEYS) {
      const p = cplan(key);
      let prevEnd = -1;
      for (const s of p.strokes) {
        expect(s.delay, key).toBeGreaterThan(prevEnd);
        expect(s.duration, key).toBeGreaterThan(0);
        let runEnd = s.delay;
        for (const r of s.runs) {
          expect(r.delay, key).toBeGreaterThanOrEqual(runEnd);
          runEnd = r.delay + r.duration;
        }
        if (s.number > 1) expect(s.delay - strokeEnd(p, s.number - 2)).toBeCloseTo(CURSIVE_TIMING.pause, 6);
        prevEnd = s.delay + s.duration;
      }
      expect(p.total, key).toBeCloseTo(prevEnd, 6);
      let prevDrawn = p.strokes.map((s) => s.runs.map(() => 0));
      for (let t = 0; t <= p.total + 50; t += 40) {
        const f = frameAt(p, t);
        f.drawn.forEach((runs, i) => runs.forEach((d, k) => expect(d, key).toBeGreaterThanOrEqual(prevDrawn[i][k])));
        prevDrawn = f.drawn;
      }
    }
    // f, the longest letter, still under 6 s
    expect(cplan('f').total).toBeLessThan(6000);
  });

  it('marks come after the letter, the dots of i and j last', () => {
    for (const key of CURSIVE_KEYS) {
      const p = cplan(key);
      const firstMark = p.strokes.findIndex((s) => s.mark);
      if (firstMark >= 0) expect(p.strokes.slice(firstMark).every((s) => s.mark), key).toBe(true);
    }
    for (const key of ['i', 'j']) {
      const p = cplan(key);
      expect(p.strokes[p.strokes.length - 1].dot, key).toBe(true);
      expect(p.strokes.slice(0, -1).some((s) => s.dot), key).toBe(false);
    }
    for (const key of ['ă', 'Ă', 'â', 'Â', 'î', 'Î', 'ș', 'Ș', 'ț', 'Ț']) expect(cplan(key).strokes.at(-1)!.mark, key).toBe(true);
  });

  it('A: the strokes, their order, numbers and arrows are those of the handwriting sheet', () => {
    const p = cplan('A');
    const model = sheetModel('A');
    const numbers = model.filter((o): o is Extract<DrawOp, { t: 'text' }> => o.t === 'text');
    expect(numbers.map((n) => n.text)).toEqual(p.strokes.map((s) => String(s.number)));
    expect(p.strokes).toHaveLength(2);
    // the start rings of the sheet, in order, are where the strokes of the animation start
    const rings = model.filter((o): o is Extract<DrawOp, { t: 'circle' }> => o.t === 'circle' && o.stroke === MARK_INK);
    expect(rings).toHaveLength(2);
    rings.forEach((r, i) => expect(near({ x: r.cx, y: r.cy }, p.strokes[i].start), `ring ${i + 1}`).toBe(true));
    // the numbers sit exactly where the sheet prints them
    numbers.forEach((n, i) => expect(near({ x: n.x, y: n.y }, p.strokes[i].numberAt), `number ${i + 1}`).toBe(true));
    // the pen of the sheet
    const pen = model.find((o): o is Extract<DrawOp, { t: 'path' }> => o.t === 'path' && o.stroke !== MARK_INK)!;
    expect(pen.strokeWidth).toBe(CURSIVE_TIMING.strokeWidth);
    // the arrows: the same heads as on the sheet
    const heads = model.filter((o): o is Extract<DrawOp, { t: 'polygon' }> => o.t === 'polygon').map((o) => o.points);
    const g = cursiveGlyph('A')!;
    const arrows = strokeArrows(g, CURSIVE_TIMING.strokeWidth, CURSIVE_TIMING.minDotRadius).flat();
    expect(arrows.map((a) => a.head)).toEqual(heads);
  });

  it('M and the other letters number their strokes as the sheet does', () => {
    for (const key of ['M', 'Ă', 'Ț', 'K', 'X']) {
      const numbers = sheetModel(key).filter((o) => o.t === 'text');
      expect(numbers.length, key).toBe(cplan(key).strokes.length);
    }
  });

  it('the handwriting pen is the thinner pen of the sheets', () => {
    expect(timingFor('cursive').strokeWidth).toBe(6);
    expect(timingFor('print')).toBe(DEFAULT_TIMING);
  });
});

describe('/cum-se-scrie', () => {
  it('lists every print letter of the Romanian alphabet and the ten digits, with clean ASCII slugs', () => {
    expect(RO_ALPHABET).toEqual(ALPHABETS.ro);
    expect(HOW_TO_LETTERS.map((i) => i.char)).toEqual(ALPHABETS.ro);
    expect(HOW_TO_DIGITS.map((i) => i.char).join('')).toBe('0123456789');
    for (const i of HOW_TO_ITEMS) expect(i.slug).toMatch(/^[a-z0-9-]+$/);
    expect(new Set(HOW_TO_ITEMS.map((i) => i.slug)).size).toBe(HOW_TO_ITEMS.length);
    expect(howToBySlug('a-breve')!.chars).toEqual(['Ă', 'ă']);
    expect(howToBySlug('a-circumflex')!.char).toBe('Â');
    expect(howToBySlug('i-circumflex')!.char).toBe('Î');
    expect(howToBySlug('s-virgula')!.char).toBe('Ș');
    expect(howToBySlug('t-virgula')!.char).toBe('Ț');
    expect(howToBySlug('cifra-7')!.chars).toEqual(['7']);
    expect(howToSlugFor('ş')).toBe('s-virgula');
    expect(howToSlugFor('m')).toBe('m');
    expect(howToSlugFor('ce')).toBeUndefined();
    for (const i of HOW_TO_ITEMS) for (const c of i.chars) expect(getGlyph(c), c).toBeDefined();
  });

  it('the sentence only counts the strokes of the data', () => {
    expect(howToSentence(howToBySlug('a')!)).toBe('Litera mare A se scrie din 3 linii, litera mică a din 2 linii, în ordinea numerelor.');
    expect(howToSentence(howToBySlug('l')!)).toContain('litera mică l dintr-o linie');
    expect(howToSentence(howToBySlug('s-virgula')!)).toContain('virgula de dedesubt se scrie ultima');
    expect(howToSentence(howToBySlug('a-breve')!)).toContain('semnul de deasupra se scrie ultimul');
    expect(howToSentence(howToBySlug('cifra-4')!)).toBe('Cifra 4 se scrie din 2 linii, în ordinea numerelor.');
    expect(animationLabel('A')).toBe('Cum se scrie litera A: 3 linii');
    expect(animationLabel('7')).toBe('Cum se scrie cifra 7: o linie');
    expect(liniiText(20)).toBe('20 de linii');
    // handwriting: the strokes of the handwriting data
    expect(howToSentence(howToBySlug('a')!, 'cursive')).toBe('Litera mare de mână A se scrie din 2 linii, litera mică a dintr-o linie, în ordinea numerelor.');
    expect(howToSentence(howToBySlug('a-breve')!, 'cursive')).toContain('semnul de deasupra se scrie ultimul');
    expect(animationLabel('A', 'cursive')).toBe('Cum se scrie de mână litera A: 2 linii');
    expect(animationLabel('m', 'cursive')).toBe('Cum se scrie de mână litera m: o linie');
  });

  it('titles and descriptions fit the limits', () => {
    expect(howToMeta(howToBySlug('a')!).title).toBe('Cum se scrie litera A — animație pentru copii');
    expect(howToMeta(howToBySlug('cifra-7')!).title).toBe('Cum se scrie cifra 7 — animație pentru copii');
    for (const i of HOW_TO_ITEMS) {
      const m = howToMeta(i);
      expect(m.title.length, i.slug).toBeLessThanOrEqual(TITLE_MAX);
      expect(m.description.length, i.slug).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
  });

  it('every digit opens its sheet in the generator', () => {
    for (const i of HOW_TO_DIGITS) expect(sanitizeConfig(itemConfig({ category: 'numbers', item: i.char }, 'CP')).selectedItems, i.char).toEqual([i.char]);
  });

  it('every letter can open its lesson sheet (the litera parameter takes it)', () => {
    for (const i of HOW_TO_LETTERS) expect(parseLetterParam(i.char), i.char).toEqual([i.char]);
  });

  it('is in the sitemap and the footer', () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith('/cum-se-scrie'))).toBe(true);
    for (const i of HOW_TO_ITEMS) expect(urls.some((u) => u.endsWith(howToPath(i.slug))), i.slug).toBe(true);
    expect(readFileSync('src/components/layout/footer.tsx', 'utf8')).toContain('href="/cum-se-scrie"');
  });
});
