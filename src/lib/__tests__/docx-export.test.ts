import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { Packer } from 'docx';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { flattenOps } from '@/lib/glyphs/geometry';
import { parseFontMetrics } from '@/lib/glyphs/font-metrics';
import type { PageOps } from '@/lib/glyphs/types';
import {
  baselineOf,
  buildPagesDocx,
  docxColor,
  fontMeasure,
  layoutTexts,
  mergeTexts,
  roughMeasure,
  splitPage,
  type RasterizePage,
  type TextOp,
} from '@/lib/glyphs/backends/docx';
import { docxFilename } from '@/lib/pdf/generate-docx';

/**
 * „Descarcă Word” (backends/docx.ts): the pages of the PDF as a .docx, the drawings as one picture
 * per page behind the text, the text editable in frames where the PDF has it.
 */

const fonts = {
  regular: new Uint8Array(readFileSync('public/fonts/Nunito-Regular.ttf')),
  bold: new Uint8Array(readFileSync('public/fonts/Nunito-Bold.ttf')),
};
// a 1×1 white PNG: the tests look at the document, not at the picture
const PNG_1X1 = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64'));

function recorder() {
  const seen: PageOps[] = [];
  const rasterize: RasterizePage = async (page, dpi) => {
    expect(dpi).toBeGreaterThanOrEqual(150);
    seen.push(page);
    return PNG_1X1;
  };
  return { seen, rasterize };
}

const sheet = (patch: Partial<WorksheetConfig>) => buildWorksheetPages({ ...DEFAULT_CONFIG, ...patch } as WorksheetConfig, 'full');
const MATH = () => sheet({ category: 'math', selectedItems: ['add', 'sub'], mathRange: 20, mathCarry: 'with', mathAnswers: true });
const LETTERS = () => sheet({ letterMode: 'paired', selectedItems: ['Aa', 'Șș', 'Mm'], customWords: ['toamna'] });

async function unpack(pages: PageOps[], withFonts = true) {
  const { seen, rasterize } = recorder();
  const doc = await buildPagesDocx(pages, { rasterize, fonts: withFonts ? fonts : null });
  const files = unzipSync(new Uint8Array(await Packer.toBuffer(doc)));
  return { files, xml: strFromU8(files['word/document.xml']), seen };
}

const texts = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));

describe('Word export', () => {
  it('is a valid .docx: one A4 page with no margins per page of the PDF, one picture behind the text on each', async () => {
    const pages = MATH();
    const { files, xml, seen } = await unpack(pages);
    expect(files['[Content_Types].xml']).toBeDefined();
    expect(files['word/document.xml']).toBeDefined();
    const sections = xml.match(/<w:sectPr\b/g) ?? [];
    expect(sections.length).toBe(pages.length);
    for (const m of xml.matchAll(/<w:pgSz [^>]*\/>/g)) {
      expect(m[0]).toContain('w:w="11906"');
      expect(m[0]).toContain('w:h="16838"');
    }
    for (const m of xml.matchAll(/<w:pgMar [^>]*\/>/g)) expect(m[0]).toMatch(/w:top="0".*w:right="0".*w:bottom="0".*w:left="0"/);
    // one image per page, floating behind the text from the page's corner
    // (the stub's pictures are all the same bytes, which the library stores once)
    expect(Object.keys(files).filter((f) => f.startsWith('word/media/')).length).toBeGreaterThanOrEqual(1);
    expect((xml.match(/<a:blip r:embed=/g) ?? []).length).toBe(pages.length);
    expect((xml.match(/<wp:anchor\b[^>]*behindDoc="1"/g) ?? []).length).toBe(pages.length);
    expect(seen.length).toBe(pages.length);
    // the pictures have no text in them (it is in the frames)
    for (const p of seen) expect(p.ops.some((o) => o.t === 'text')).toBe(false);
  });

  it('has every text of the PDF as editable text, diacritics (ș ț comma below, ă â î) and the minus sign included', async () => {
    const pages = MATH();
    const { xml } = await unpack(pages);
    const words = texts(xml).join('\n');
    const all = pages.flatMap((p) => flattenOps(p.ops)).filter((o): o is TextOp => o.t === 'text' && !o.emoji);
    for (const op of all) expect(words).toContain(op.text);
    expect(words).toContain('Răspunsuri'); // the answers page is there, as in the PDF
    expect(words).toMatch(/ș/);
    expect(words).toContain('−');
    expect(words).not.toMatch(/[şţ]/); // never the cedilla forms
    const reading = await unpack(sheet({ category: 'games', selectedItems: ['read:text:1'], curriculumLevel: 'I' }));
    const r = texts(reading.xml).join(' ');
    for (const ch of ['ș', 'ț', 'ă', 'â', 'î']) expect(r).toContain(ch);
    expect(reading.xml).toContain('w:lang w:val="ro-RO"');
  });

  it('embeds Nunito (regular and bold) and writes the text in it; Arial without the font files', async () => {
    const { files, xml } = await unpack(LETTERS());
    const fontTable = strFromU8(files['word/fontTable.xml']);
    expect(fontTable).toContain('w:name="Nunito"');
    expect(fontTable).toContain('w:embedRegular');
    expect(fontTable).toContain('w:embedBold');
    expect(Object.keys(files).filter((f) => f.startsWith('word/fonts/')).length).toBe(2);
    expect(xml).toContain('w:ascii="Nunito"');
    const plain = await unpack(LETTERS(), false);
    expect(plain.xml).toContain('w:ascii="Arial"');
    expect(plain.xml).not.toContain('Nunito');
  });

  it('puts each frame on the page, at the PDF’s place, wide enough for its text', () => {
    const measure = fontMeasure(fonts);
    for (const page of [...MATH(), ...LETTERS()]) {
      const { texts: ops } = splitPage(page);
      const frames = layoutTexts(ops, page, measure);
      expect(frames.length).toBe(ops.length);
      frames.forEach((f, i) => {
        const op = ops[i];
        const w = measure(op.text, op.size, op.weight === 'bold');
        expect(f.x).toBeGreaterThanOrEqual(-0.01);
        expect(f.y).toBeGreaterThanOrEqual(0);
        expect(f.x + f.w).toBeLessThanOrEqual(page.width + 0.01);
        expect(f.y + f.h).toBeLessThanOrEqual(page.height);
        expect(f.w).toBeGreaterThan(w);
        // the anchor of the text is where the PDF has it
        const anchor = f.align === 'left' ? f.x : f.align === 'right' ? f.x + f.w : f.x + f.w / 2;
        expect(anchor).toBeCloseTo(op.x, 5);
        // baseline at 1.2 em under the frame's top (see LINE_EM / BASELINE_EM)
        expect(f.y + 1.2 * op.size).toBeCloseTo(baselineOf(op), 5);
      });
    }
  });

  it('writes the frames in twips, anchored to the page, exact height, never wider than the page', async () => {
    const { xml } = await unpack(LETTERS());
    const frames = [...xml.matchAll(/<w:framePr ([^>]*)\/>/g)].map((m) => m[1]);
    expect(frames.length).toBeGreaterThan(5);
    for (const f of frames) {
      expect(f).toContain('w:hAnchor="page"');
      expect(f).toContain('w:vAnchor="page"');
      expect(f).toContain('w:hRule="exact"');
      const n = (k: string) => Number(new RegExp(`w:${k}="(-?\\d+)"`).exec(f)![1]);
      expect(n('x')).toBeGreaterThanOrEqual(0);
      expect(n('x') + n('w')).toBeLessThanOrEqual(11906 + 2);
      expect(n('y') + n('h')).toBeLessThanOrEqual(16838);
    }
  });

  it('joins text that follows on the same line only where nothing moves', () => {
    const measure = fontMeasure(fonts);
    const a: TextOp = { t: 'text', x: 10, y: 20, text: 'Bună', size: 4, fill: '#000' };
    const space = measure(' ', 4, false);
    const next = (dx: number, text: string, extra: Partial<TextOp> = {}): TextOp => ({ ...a, x: 10 + measure('Bună', 4, false) + dx, text, ...extra });
    expect(mergeTexts([a, next(0, 'ziua')], measure).map((o) => o.text)).toEqual(['Bunăziua']);
    expect(mergeTexts([a, next(space, 'ziua')], measure).map((o) => o.text)).toEqual(['Bună ziua']);
    expect(mergeTexts([a, next(3, 'ziua')], measure).length).toBe(2); // a gap: stays apart
    expect(mergeTexts([a, next(0, 'ziua', { weight: 'bold' })], measure).length).toBe(2);
    expect(mergeTexts([a, next(0, 'ziua', { align: 'center' })], measure).length).toBe(2);
    expect(mergeTexts([a, next(0, 'ziua', { y: 25 })], measure).length).toBe(2);
  });

  it('leaves emoji out (as the PDF does) and draws rotated text into the picture', () => {
    const page: PageOps = {
      width: 210,
      height: 297,
      ops: [
        { t: 'text', x: 10, y: 10, text: '🍎', size: 5, fill: '#000', emoji: true },
        { t: 'text', x: 100, y: 100, text: 'probă', size: 10, fill: '#ccc', rotate: 35 },
        { t: 'text', x: 10, y: 30, text: 'Măr', size: 5, fill: '#123' },
        { t: 'rect', x: 5, y: 5, w: 20, h: 20, stroke: '#000' },
      ],
    };
    const { picture, texts: t } = splitPage(page);
    expect(t.map((o) => o.text)).toEqual(['Măr']);
    expect(picture.ops.map((o) => o.t)).toEqual(['text', 'rect']);
    expect(picture.ops.some((o) => o.t === 'text' && o.emoji)).toBe(false);
  });

  it('reads advance widths from the font file', () => {
    const m = parseFontMetrics(fonts.regular);
    expect(m.widthEm('')).toBe(0);
    expect(m.widthEm('MM')).toBeCloseTo(2 * m.widthEm('M'), 10);
    expect(m.widthEm('M')).toBeGreaterThan(m.widthEm('i'));
    for (const ch of ['ș', 'ț', 'ă', 'â', 'î', '−']) expect(m.widthEm(ch)).toBeGreaterThan(0.2);
    // the rough measure (Arial, no font files) is never narrower than Nunito
    for (const s of ['Calculează și scrie rezultatul în căsuță.', 'Nume: ______________     Data: ____________'])
      expect(roughMeasure(s, 4, true)).toBeGreaterThan(fontMeasure(fonts)(s, 4, true));
  });

  it('colours and file names', () => {
    expect(docxColor('#1e3a5f')).toBe('1E3A5F');
    expect(docxColor('#abc')).toBe('AABBCC');
    expect(docxColor('rgb(1,2,3)')).toBe('000000');
    expect(docxFilename('Liniatura-Ana-Maria-2026-12-11.pdf')).toBe('Liniatura-Ana-Maria-2026-12-11.docx');
    expect(docxFilename('Fișa Ștefan.pdf')).toBe('Fisa-Stefan.docx');
  });
});
