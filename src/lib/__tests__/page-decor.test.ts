import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { parseFontMetrics } from '@/lib/glyphs/font-metrics';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetSheet } from '@/lib/worksheet/layout';
import { hasIcon } from '@/lib/hints/icons';
import { NEVER_PICTURE } from '@/lib/hints/picture-words';
import { DECOR_FONT_BOLD, DECOR_FONT_CHARS, DECOR_FONT_REGULAR } from '@/lib/worksheet/page-decor-font';
import { DECOR_INSET, DECOR_SIZE, PAGE_DECORS, PAGE_DECOR_IDS, decorSpots, isDecorGroup, seasonalDecor, type PageDecor } from '@/lib/worksheet/page-decor';
import { splitPage } from '@/lib/glyphs/backends/text-ops';
import { buildVariantSheet, labelPage } from '@/lib/clasa/class-variants';
import { opBox, type Box } from './bounds';

/**
 * „Chenar decorativ” (worksheet/page-decor.ts): a border of small pictures in the white band around the pupils' pages.
 * The sheet itself never changes: the same ops, the border only added after them, and none of its ink on any text, line
 * or box of the page, on every kind of sheet of the library.
 */

const FONTS = {
  regular: parseFontMetrics(new Uint8Array(readFileSync('public/fonts/Nunito-Regular.ttf'))),
  bold: parseFontMetrics(new Uint8Array(readFileSync('public/fonts/Nunito-Bold.ttf'))),
};

/** The ink box of a sheet's op, with its text measured in the real font (independent of the table page-decor uses). */
function contentBox(op: Exclude<DrawOp, { t: 'group' }>): Box | null {
  if (op.t !== 'text') return opBox(op);
  if (!op.text.trim()) return null;
  const w = (op.weight === 'bold' ? FONTS.bold : FONTS.regular).widthEm(op.text) * op.size;
  const x0 = op.align === 'center' ? op.x - w / 2 : op.align === 'right' ? op.x - w : op.x;
  const y0 = op.baseline === 'middle' ? op.y - op.size / 2 : op.baseline === 'top' ? op.y : op.y - op.size * 0.9;
  const y1 = op.baseline === 'middle' ? op.y + op.size / 2 : op.baseline === 'top' ? op.y + op.size * 1.2 : op.y + op.size * 0.25;
  return { minX: x0, minY: y0, maxX: x0 + w, maxY: y1 };
}

const meets = (a: Box, b: Box) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
const isBackground = (b: Box, page: PageOps) => b.minX <= 0.5 && b.minY <= 0.5 && b.maxX >= page.width - 0.5 && b.maxY >= page.height - 0.5;

/** The border's ops of a page and the rest (the sheet). */
function split(page: PageOps): { decor: DrawOp[]; sheet: DrawOp[] } {
  const decor = page.ops.filter(isDecorGroup);
  return { decor, sheet: page.ops.filter((op) => !isDecorGroup(op)) };
}

/** Every 4th sheet of the library, in its first class: well over 150 sheets of every kind. */
const SAMPLE = liveCatalog()
  .filter((_, i) => i % 4 === 0)
  .map((e) => ({ id: e.id, config: entryConfig(e, e.levels[0]) }))
  .filter((s): s is { id: string; config: WorksheetConfig } => !!s.config);

describe('Chenar decorativ', () => {
  it('reads only the known borders, and none by default', () => {
    expect(DEFAULT_CONFIG.pageDecor).toBeUndefined();
    expect(sanitizeConfig({ ...DEFAULT_CONFIG }).pageDecor).toBeUndefined();
    for (const id of PAGE_DECOR_IDS) expect(sanitizeConfig({ ...DEFAULT_CONFIG, pageDecor: id }).pageDecor).toBe(id);
    for (const bad of ['Iarna', 'iarnă', 'craciun', '', 1, null, ['iarna'], { id: 'iarna' }]) expect(sanitizeConfig({ ...DEFAULT_CONFIG, pageDecor: bad }).pageDecor).toBeUndefined();
    expect('pageDecor' in sanitizeConfig({ ...DEFAULT_CONFIG, pageDecor: 'nimic' })).toBe(false);
  });

  it('is set and cleared in the store, the field left out for „Fără”', () => {
    useWorksheetStore.getState().setPageDecor('toamna');
    expect(useWorksheetStore.getState().config.pageDecor).toBe('toamna');
    useWorksheetStore.getState().setPageDecor(null);
    expect('pageDecor' in useWorksheetStore.getState().config).toBe(false);
  });

  it('suggests the season of the date (a hint only)', () => {
    const at = (m: number) => seasonalDecor(new Date(2026, m, 15));
    expect([at(11), at(0), at(1)]).toEqual(['iarna', 'iarna', 'iarna']);
    expect([at(2), at(3), at(4)]).toEqual(['primavara', 'primavara', 'primavara']);
    expect([at(5), at(6), at(7)]).toEqual(['vara', 'vara', 'vara']);
    expect([at(8), at(9), at(10)]).toEqual(['toamna', 'toamna', 'toamna']);
  });

  it('draws only pictures there are, none of the pictures kept off the sheets', () => {
    expect(PAGE_DECORS.map((d) => d.id)).toEqual([...PAGE_DECOR_IDS]);
    for (const d of PAGE_DECORS) {
      expect(d.icons.length).toBeGreaterThanOrEqual(3);
      for (const icon of d.icons) {
        expect(hasIcon(icon), `${d.id} ${icon}`).toBe(true);
        expect(icon in NEVER_PICTURE, `${d.id} ${icon}`).toBe(false);
      }
    }
  });

  it('is symmetric: the same picture at the same distance from both ends of every side, all in the outer band', () => {
    for (const [w, h] of [[210, 297], [297, 210], [216, 279]]) {
      for (const d of PAGE_DECORS) {
        const icons = decorSpots(d, w, h).filter((s) => s.kind === 'icon');
        const key = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
        const at = new Map(icons.map((s) => [key(s.x, s.y), s.icon]));
        expect(at.size).toBe(icons.length);
        for (const s of icons) {
          expect(at.get(key(w - s.x, s.y))).toBe(s.icon);
          expect(at.get(key(s.x, h - s.y))).toBe(s.icon);
          const fromEdge = Math.min(s.x, s.y, w - s.x, h - s.y);
          expect(fromEdge).toBeCloseTo(DECOR_INSET, 5);
          expect(fromEdge + DECOR_SIZE / 2).toBeLessThanOrEqual(9);
        }
      }
    }
  });

  it('keeps the font table equal to the font files', () => {
    const chars = [...DECOR_FONT_CHARS];
    const r = DECOR_FONT_REGULAR.split(',').map(Number);
    const b = DECOR_FONT_BOLD.split(',').map(Number);
    expect(r.length).toBe(chars.length);
    chars.forEach((ch, i) => {
      expect(r[i]).toBe(Math.round(FONTS.regular.widthEm(ch) * 1000));
      expect(b[i]).toBe(Math.round(FONTS.bold.widthEm(ch) * 1000));
    });
  });

  it('samples enough sheets', () => {
    expect(SAMPLE.length).toBeGreaterThanOrEqual(150);
  });

  // one test per border: each builds the sample sheets with it
  it.each(PAGE_DECOR_IDS.map((d) => [d]))('%s: the sheet unchanged, the border on the pupils’ pages only, never on its ink', (id: PageDecor) => {
    const problems: string[] = [];
    let pupils = 0;
    let icons = 0;
    for (const { id: sheetId, config } of SAMPLE) {
      const plain = buildWorksheetSheet(config, 'full');
      const decorated = buildWorksheetSheet({ ...config, pageDecor: id }, 'full');
      expect(decorated.answerKey, sheetId).toEqual(plain.answerKey);
      expect(decorated.pages.length, sheetId).toBe(plain.pages.length);
      decorated.pages.forEach((page, i) => {
        const { decor, sheet } = split(page);
        // the sheet itself: exactly the ops it had (nothing moved, nothing smaller)
        expect(JSON.stringify(sheet), `${sheetId} p${i + 1}`).toBe(JSON.stringify(plain.pages[i].ops));
        if (plain.answerKey[i]) {
          expect(decor.length, `${sheetId}: answers page p${i + 1}`).toBe(0);
          return;
        }
        expect(decor.length, `${sheetId} p${i + 1}`).toBe(1);
        pupils++;
        const content = flattenOps(sheet)
          .map((op) => contentBox(op))
          .filter((b): b is Box => !!b && !isBackground(b, page));
        for (const op of flattenOps(decor)) {
          if (op.t === 'path' && op.fill) icons++;
          const b = opBox(op);
          if (!b) continue;
          if (b.minX < 0 || b.minY < 0 || b.maxX > page.width || b.maxY > page.height) problems.push(`${sheetId} p${i + 1}: off the paper`);
          const hit = content.find((c) => meets(b, c));
          if (hit) problems.push(`${sheetId} p${i + 1}: ${op.t} [${b.minX.toFixed(1)},${b.minY.toFixed(1)}] on [${hit.minX.toFixed(1)},${hit.minY.toFixed(1)} – ${hit.maxX.toFixed(1)},${hit.maxY.toFixed(1)}]`);
        }
      });
    }
    expect(problems.slice(0, 10)).toEqual([]);
    expect(pupils).toBeGreaterThan(150);
    expect(icons).toBeGreaterThan(pupils * 10);
  });

  it('goes to Word with the drawings: the editable texts are those of the sheet without a border', () => {
    const config = SAMPLE.find((s) => s.config.category === 'games')!.config;
    const plain = buildWorksheetSheet(config, 'full').pages[0];
    const decorated = buildWorksheetSheet({ ...config, pageDecor: 'vara' }, 'full').pages[0];
    expect(splitPage(decorated).texts).toEqual(splitPage(plain).texts);
    expect(splitPage(decorated).picture.ops.length).toBeGreaterThan(splitPage(plain).picture.ops.length + 20);
  });

  it('makes room for „Varianta k” of „Variante pentru clasă” in the top corner', () => {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'games', selectedItems: ['read:match:4', 'read:gap:3'], curriculumLevel: 'I', pageDecor: 'scoala' };
    const sheet = buildVariantSheet(config, 'full', 3);
    expect(sheet.pupil.every((p) => p.ops.some(isDecorGroup))).toBe(true);
    expect(sheet.answers.some((p) => p.ops.some(isDecorGroup))).toBe(false);
    const page = labelPage(sheet.pupil[0], 'Varianta 3');
    const label = page.ops[page.ops.length - 1];
    const labelBox = contentBox(label as Exclude<DrawOp, { t: 'group' }>)!;
    const decor = flattenOps(page.ops.filter(isDecorGroup));
    expect(decor.length).toBeGreaterThan(20);
    for (const op of decor) expect(meets(opBox(op as Exclude<DrawOp, { t: 'group' }>)!, labelBox)).toBe(false);
    // the label alone took a few: the rest of the border is still there
    expect(decor.length).toBeGreaterThan(flattenOps(sheet.pupil[0].ops.filter(isDecorGroup)).length - 60);
  });

  it('is the same build after build (preview, PDF and Word draw the same border)', () => {
    const config = { ...SAMPLE[0].config, pageDecor: 'animale' as const };
    expect(JSON.stringify(buildWorksheetSheet(config, 'full').pages)).toBe(JSON.stringify(buildWorksheetSheet(config, 'full').pages));
  });
});
