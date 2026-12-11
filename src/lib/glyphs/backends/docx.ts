import {
  AlignmentType,
  Document,
  FrameAnchorType,
  FrameWrap,
  HeightRule,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  PageOrientation,
  Paragraph,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  type ISectionOptions,
} from 'docx';
import type { DrawOp, PageOps } from '../types';
import { flattenOps, type FlatOp } from '../geometry';
import { parseFontMetrics, type FontMetrics } from '../font-metrics';

/**
 * Word backend: any page (mm) as one page of a .docx that looks like the PDF and whose text can be
 * edited in Word. Generic, for every kind of sheet:
 *   - everything that is not text (letters to trace, lines, boxes, pictures…) is drawn into one
 *     picture of the whole page, laid behind the text (`rasterize`, given by the caller: a canvas
 *     in the browser, anything that turns a page into a PNG in tests and scripts);
 *   - every text op becomes a paragraph in a frame anchored to the page (w:framePr), at the place,
 *     size, weight, colour and alignment it has in the PDF, so the teacher can change the words;
 *   - the font is Nunito, the one the PDF embeds, embedded in the .docx too (Word shows it without
 *     it being installed); without the font files, Arial, which has ș ț ă â î.
 * Not editable: what the PDF draws as shapes (the letters to trace, digits drawn as glyphs…), and
 * rotated text (only on the KDP book pages, which are not offered in Word), drawn into the picture.
 * Emoji are left out as in the PDF.
 */

export type TextOp = Extract<FlatOp, { t: 'text' }>;

/** A page drawn without its text, as PNG bytes; `dpi` is pixels per inch of the page. */
export type RasterizePage = (page: PageOps, dpi: number) => Promise<Uint8Array>;

export interface DocxFontFiles {
  regular: Uint8Array;
  bold: Uint8Array;
}

export interface DocxOptions {
  rasterize: RasterizePage;
  /** Nunito, embedded so the text looks as in the PDF; null → Arial. */
  fonts?: DocxFontFiles | null;
  dpi?: number;
  title?: string;
}

export const DOCX_DPI = 200;
const FONT_NUNITO = 'Nunito';
const FONT_FALLBACK = 'Arial';
const TWIPS_PER_MM = 1440 / 25.4;
const PX_PER_MM = 96 / 25.4;
const PT_PER_MM = 72 / 25.4;
/**
 * Line box of a frame, in font sizes. With an exact line height of 1.5 em, LibreOffice puts the
 * baseline at 80 % of it (1.2 em) and Word at the line's bottom less the font's descent (Nunito:
 * 0.3 em), 1.2 em as well: the frame's top is 1.2 em above the PDF's baseline in both.
 */
const LINE_EM = 1.5;
const BASELINE_EM = 1.2;

const twips = (mm: number) => Math.round(mm * TWIPS_PER_MM);

/** Text the docx can carry as editable text (emoji are dropped, rotated text goes into the picture). */
export const isEditableText = (op: TextOp) => !op.emoji && !op.rotate;

/** The page's ops split into the picture (everything but its text) and the text ops. */
export function splitPage(page: PageOps): { picture: PageOps; texts: TextOp[] } {
  const picture: DrawOp[] = [];
  const texts: TextOp[] = [];
  for (const op of flattenOps(page.ops)) {
    if (op.t !== 'text') picture.push(op);
    else if (isEditableText(op)) texts.push(op);
    else if (!op.emoji) picture.push(op);
  }
  return { picture: { width: page.width, height: page.height, ops: picture }, texts };
}

/** Width of a text in mm. */
export type Measure = (text: string, sizeMm: number, bold: boolean) => number;

export function fontMeasure(fonts: DocxFontFiles): Measure {
  const regular: FontMetrics = parseFontMetrics(fonts.regular);
  const bold: FontMetrics = parseFontMetrics(fonts.bold);
  return (text, size, b) => (b ? bold : regular).widthEm(text) * size;
}

/** Without the font files: a generous average (Arial is a little wider than Nunito). */
export const roughMeasure: Measure = (text, size, bold) => [...text].length * size * (bold ? 0.62 : 0.58);

/** Where jsPDF puts the baseline of a text op (its default line height factor is 1.15). */
export function baselineOf(op: TextOp): number {
  if (op.baseline === 'middle') return op.y + op.size * 0.35;
  if (op.baseline === 'top') return op.y + op.size * 0.85;
  return op.y;
}

export interface TextFrame {
  text: string;
  /** Frame box in mm from the page's top left corner. */
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  bold: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
}

const sameStyle = (a: TextOp, b: TextOp) =>
  Math.abs(baselineOf(a) - baselineOf(b)) < 0.01 && a.size === b.size && (a.weight ?? 'normal') === (b.weight ?? 'normal') && a.fill === b.fill;

/**
 * Join text ops that the PDF draws one after the other on a line into one, where nothing moves:
 * only left-aligned ops, and only when the next one starts where the first one ends (or one space
 * further), measured in the embedded font itself. Fewer frames, and words a teacher edits together.
 */
export function mergeTexts(texts: TextOp[], measure: Measure, tolerance = 0.25): TextOp[] {
  const out: TextOp[] = [];
  for (const op of texts) {
    const prev = out[out.length - 1];
    if (prev && (prev.align ?? 'left') === 'left' && (op.align ?? 'left') === 'left' && sameStyle(prev, op)) {
      const bold = op.weight === 'bold';
      const end = prev.x + measure(prev.text, prev.size, bold);
      if (Math.abs(op.x - end) <= tolerance) {
        out[out.length - 1] = { ...prev, text: prev.text + op.text };
        continue;
      }
      if (Math.abs(op.x - (end + measure(' ', op.size, bold))) <= tolerance) {
        out[out.length - 1] = { ...prev, text: `${prev.text} ${op.text}` };
        continue;
      }
    }
    out.push(op);
  }
  return out;
}

/**
 * The frame of each text: its line box is LINE_EM tall with the baseline where the PDF has it; it is
 * wider than the text (so Word never wraps it, even in a slightly wider stand-in font) but stays on
 * the page, anchored on the side the text is aligned to, so the text itself lands where it is in the PDF.
 */
export function layoutTexts(texts: TextOp[], page: { width: number; height: number }, measure: Measure): TextFrame[] {
  return texts.map((op) => {
    const bold = op.weight === 'bold';
    const textW = measure(op.text, op.size, bold);
    const want = textW * 1.2 + op.size * 0.6 + 1;
    const align = op.align ?? 'left';
    let x: number;
    let w: number;
    if (align === 'left') {
      x = op.x;
      w = Math.max(Math.min(want, page.width - op.x), textW + 0.5);
    } else if (align === 'right') {
      w = Math.max(Math.min(want, op.x), textW + 0.5);
      x = op.x - w;
    } else {
      const half = Math.max(Math.min(want / 2, op.x, page.width - op.x), textW / 2 + 0.25);
      x = op.x - half;
      w = 2 * half;
    }
    return {
      text: op.text,
      x,
      y: baselineOf(op) - BASELINE_EM * op.size,
      w,
      h: LINE_EM * op.size,
      size: op.size,
      bold,
      color: docxColor(op.fill),
      align,
    };
  });
}

/** "#1e3a5f" / "#abc" → "1E3A5F"; anything else → black. */
export function docxColor(fill: string): string {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(fill.trim());
  if (!m) return '000000';
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return hex.toUpperCase();
}

const ALIGN = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT } as const;

function frameParagraph(f: TextFrame, font: string, nudge: number): Paragraph {
  const halfPoints = Math.max(2, Math.round(f.size * PT_PER_MM * 2));
  const line = twips(f.h);
  return new Paragraph({
    alignment: ALIGN[f.align],
    spacing: { before: 0, after: 0, line, lineRule: LineRuleType.EXACT },
    indent: { left: 0, right: 0, firstLine: 0 },
    frame: {
      type: 'absolute',
      position: { x: twips(f.x) + nudge, y: twips(f.y) },
      width: Math.max(1, twips(f.w)),
      height: line,
      rule: HeightRule.EXACT,
      anchor: { horizontal: FrameAnchorType.PAGE, vertical: FrameAnchorType.PAGE },
      wrap: FrameWrap.AROUND,
      space: { horizontal: 0, vertical: 0 },
    },
    children: [new TextRun({ text: f.text, bold: f.bold, size: halfPoints, color: f.color, font, language: { value: 'ro-RO' } })],
  });
}

/** One section (= one page) of the document. */
function pageSection(page: PageOps, png: Uint8Array, frames: TextFrame[], font: string): ISectionOptions {
  const landscape = page.width > page.height;
  const picture = new Paragraph({
    spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
    children: [
      new ImageRun({
        type: 'png',
        data: png,
        transformation: { width: page.width * PX_PER_MM, height: page.height * PX_PER_MM },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
          behindDocument: true,
          allowOverlap: true,
          lockAnchor: true,
          wrap: { type: TextWrappingType.NONE },
        },
        altText: { name: 'Fișa', description: 'Desenele fișei', title: 'Fișa' },
      }),
    ],
  });
  // Word joins framed paragraphs that follow each other with the very same frame into one frame
  const seen = new Set<string>();
  const texts = frames.map((f) => {
    let nudge = 0;
    while (seen.has(`${twips(f.x) + nudge}:${twips(f.y)}:${twips(f.w)}`)) nudge++;
    seen.add(`${twips(f.x) + nudge}:${twips(f.y)}:${twips(f.w)}`);
    return frameParagraph(f, font, nudge);
  });
  return {
    properties: {
      page: {
        // the library swaps width and height itself for landscape
        size: { width: twips(Math.min(page.width, page.height)), height: twips(Math.max(page.width, page.height)), orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
        margin: { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, gutter: 0 },
      },
    },
    children: [picture, ...texts, new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [] })],
  };
}

/** The pages as a Word document (pack it with Packer.toBlob / toBuffer). */
export async function buildPagesDocx(pages: PageOps[], options: DocxOptions): Promise<Document> {
  if (!pages.length) throw new Error('No pages to put in the Word file');
  const fonts = options.fonts ?? null;
  const dpi = options.dpi ?? DOCX_DPI;
  const measure = fonts ? fontMeasure(fonts) : roughMeasure;
  const font = fonts ? FONT_NUNITO : FONT_FALLBACK;
  const sections: ISectionOptions[] = [];
  for (const page of pages) {
    const { picture, texts } = splitPage(page);
    const png = await options.rasterize(picture, dpi);
    // without the real widths, joining could move text: only with the embedded font's metrics
    const merged = fonts ? mergeTexts(texts, measure) : texts;
    sections.push(pageSection(page, png, layoutTexts(merged, page, measure), font));
  }
  return new Document({
    title: options.title,
    fonts: fonts
      ? [{ name: FONT_NUNITO, data: fonts.regular as unknown as Buffer, bold: fonts.bold as unknown as Buffer }]
      : undefined,
    styles: {
      default: {
        document: { run: { font, size: 4, language: { value: 'ro-RO' } }, paragraph: { spacing: { before: 0, after: 0 } } },
      },
    },
    sections,
  });
}
