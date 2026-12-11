import { describe, expect, it } from 'vitest';
import type { WorksheetConfig } from '@/types';
import { DEFAULT_CONFIG } from '@/types';
import { FREE_LIMITS } from '@/lib/constants';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetSheet } from '@/lib/worksheet/layout';
import {
  CLASS_VARIANTS_DEFAULT, CLASS_VARIANTS_MAX, CLASS_VARIANTS_MIN, buildVariantSheet, classBundleFilename, classBundlePageCount, classBundlePages,
  classVariantLimit, cleanVariantCount, cycleNote, findVariantSheets, labelPage, seedConfig, variantOrder,
} from '@/lib/clasa/class-variants';
import { createPagesPdfStepwise } from '@/lib/clasa/class-pdf';

/** „Variante pentru clasă” (lib/clasa/class-variants.ts): N variants of a sheet in one PDF, then their answers. */

const noPause = () => Promise.resolve();
const MATH: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'math', selectedItems: ['add'], mathRange: 10 };
const configOf = (id: string): WorksheetConfig => {
  const e = liveCatalog().find((x) => x.id === id);
  if (!e) throw new Error(`no entry ${id}`);
  const c = entryConfig(e, e.levels[0]);
  if (!c) throw new Error(`no config ${id}`);
  return c;
};
const labels = (ops: { t: string; text?: string }[]) => ops.filter((o) => o.t === 'text' && /^Varianta \d+$/.test(o.text ?? '')).map((o) => o.text);

describe('limits', () => {
  it('free plan: a small sample, set in constants; full plan: a whole class', () => {
    expect(FREE_LIMITS.classVariants).toBe(4);
    expect(classVariantLimit('free')).toBe(4);
    expect(classVariantLimit('starter')).toBe(CLASS_VARIANTS_MAX);
    expect(classVariantLimit('full')).toBe(30);
    expect(CLASS_VARIANTS_DEFAULT).toBeLessThanOrEqual(classVariantLimit('free'));
  });
  it('counts are kept within 2–30', () => {
    expect(cleanVariantCount(1)).toBe(CLASS_VARIANTS_MIN);
    expect(cleanVariantCount(31)).toBe(30);
    expect(cleanVariantCount(7.4)).toBe(7);
    expect(cleanVariantCount('x')).toBe(CLASS_VARIANTS_DEFAULT);
  });
});

describe('seeds', () => {
  it('variant 1 is the sheet as it is; the next ones move both seeds on', () => {
    expect(seedConfig(MATH, 1)).toBe(MATH);
    expect(seedConfig(MATH, 3)).toMatchObject({ variantSeed: 3, mathSeed: 3 });
    const moved = { ...MATH, variantSeed: 5, mathSeed: 7 };
    expect(seedConfig(moved, 2)).toMatchObject({ variantSeed: 6, mathSeed: 8 });
  });

  it.each(liveCatalog().filter((_, i) => i % 25 === 0).map((e) => e.id))('variant 1 of %s has the pupils’ pages of the sheet on screen', (id) => {
    const config = configOf(id);
    const own = buildWorksheetSheet(config, 'full');
    const v1 = buildVariantSheet(config, 'full', 1);
    expect(v1.pupil.map((p) => p.ops)).toEqual(own.pages.filter((_, i) => !own.answerKey[i]).map((p) => p.ops));
  });
});

describe('distinct sheets', () => {
  it('a math sheet gives 30 different sheets, the first being the one on screen', async () => {
    const found = await findVariantSheets(MATH, 'full', 30, { pause: noPause });
    expect(found).toHaveLength(30);
    expect(new Set(found.map((s) => JSON.stringify(s.pupil.map((p) => p.ops)))).size).toBe(30);
    expect(found[0].seed).toBe(1);
    expect(found.every((s) => s.answers.length > 0)).toBe(true);
  });

  it('a sheet with few texts stops at what it has, and the bundle cycles them', async () => {
    const config = configOf('games:read:copy:3');
    const progress: number[] = [];
    const found = await findVariantSheets(config, 'full', 30, { pause: noPause, onProgress: (p) => progress.push(p.done) });
    expect(found.length).toBeGreaterThanOrEqual(10);
    expect(found.length).toBeLessThan(30);
    expect(progress.length).toBeGreaterThan(0);
    expect(cycleNote(found.length, 30)).toBe(`Fișa are ${found.length} variante diferite; după a ${found.length}-a se repetă (varianta ${found.length + 1} e ca varianta 1).`);
    expect(cycleNote(found.length, found.length)).toBeNull();
    const pages = classBundlePages(found, 30, false);
    const per = found[0].pupil.length;
    expect(pages[found.length * per].ops.slice(0, -1)).toEqual(found[0].pupil[0].ops);
    expect(labels(pages[found.length * per].ops)).toEqual([`Varianta ${found.length + 1}`]);
  });

  it('stopping returns what was found', async () => {
    const signal = { aborted: true };
    expect(await findVariantSheets(MATH, 'full', 30, { pause: noPause, signal })).toEqual([]);
  });

  it('an empty sheet has no variants', async () => {
    expect(await findVariantSheets({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [] }, 'full', 4, { pause: noPause })).toEqual([]);
  });
});

describe('the bundle', () => {
  it('cycles past the distinct sheets', () => {
    expect(variantOrder(3, 7)).toEqual([0, 1, 2, 0, 1, 2, 0]);
    expect(variantOrder(0, 4)).toEqual([]);
    expect(cycleNote(1, 4)).toMatch(/nu are alte variante/);
    expect(cycleNote(10, 4)).toBeNull();
  });

  it('pupils’ pages of variant 1…N, then the answers of 1…N, each labelled in its corner', async () => {
    const found = await findVariantSheets(MATH, 'full', 4, { pause: noPause });
    const pages = classBundlePages(found, 4, true);
    const pupil = found[0].pupil.length;
    const answers = found[0].answers.length;
    expect(pages).toHaveLength(4 * (pupil + answers));
    expect(classBundlePageCount(found, 4, true)).toBe(pages.length);
    expect(classBundlePageCount(found, 4, false)).toBe(4 * pupil);
    const order = pages.map((p) => labels(p.ops)[0]);
    expect(order.slice(0, 4 * pupil)).toEqual([1, 2, 3, 4].flatMap((k) => Array(pupil).fill(`Varianta ${k}`)));
    expect(order.slice(4 * pupil)).toEqual([1, 2, 3, 4].flatMap((k) => Array(answers).fill(`Varianta ${k}`)));
    // the answers pages are the answers of their own variant
    expect(pages[4 * pupil].ops.slice(0, -1)).toEqual(found[0].answers[0].ops);
    expect(pages[4 * pupil + answers].ops.slice(0, -1)).toEqual(found[1].answers[0].ops);
    expect(classBundlePages(found, 4, false)).toHaveLength(4 * pupil);
  });

  it('the label is small, grey and inside the page, above the header', () => {
    const page = buildWorksheetSheet(MATH, 'full').pages[0];
    const op = labelPage(page, 'Varianta 12').ops.at(-1)!;
    expect(op).toMatchObject({ t: 'text', text: 'Varianta 12', align: 'right' });
    if (op.t !== 'text') throw new Error('text');
    expect(op.size).toBeLessThan(3);
    expect(op.x).toBeLessThan(page.width - 5);
    expect(op.y).toBeGreaterThan(5);
    expect(op.y).toBeLessThan(12);
  });

  it('a file name without diacritics', () => {
    const d = new Date('2026-12-11T10:00:00Z');
    expect(classBundleFilename(25, true, d)).toBe('Liniatura-25-variante-2026-12-11.pdf');
    expect(classBundleFilename(4, false, d)).toBe('Liniatura-4-variante-fara-raspunsuri-2026-12-11.pdf');
  });
});

describe('the PDF, page by page', () => {
  it('draws every page with a pause and its progress, and can be stopped', async () => {
    const found = await findVariantSheets(MATH, 'full', 3, { pause: noPause });
    const pages = classBundlePages(found, 3, true);
    const steps: number[] = [];
    let pauses = 0;
    const doc = await createPagesPdfStepwise(pages, null, { pause: async () => void pauses++, onProgress: (p) => steps.push(p.done) });
    expect(doc?.getNumberOfPages()).toBe(pages.length);
    expect(steps).toEqual(pages.map((_, i) => i + 1));
    expect(pauses).toBe(pages.length);
    const signal = { aborted: false };
    const stopped = await createPagesPdfStepwise(pages, null, { pause: async () => void (signal.aborted = true), signal });
    expect(stopped).toBeNull();
  });
});
