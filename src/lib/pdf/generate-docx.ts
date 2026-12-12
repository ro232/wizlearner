import { Packer } from 'docx';
import type { WorksheetConfig, Tier } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { drawPageToCanvas } from '@/lib/glyphs/backends/canvas';
import { buildPagesDocx, DOCX_DPI, type DocxFontFiles, type RasterizePage } from '@/lib/glyphs/backends/docx';
import { loadEmbeddedFonts, safeFilename, worksheetFilename, type EmbeddedFonts } from './generate-pdf';
import { withIcons } from '@/lib/hints/icons';

/**
 * „Descarcă Word”: the same pages as the PDF (same layout, same plan rules: the pages are built
 * with the same tier, so the free plan gets exactly what its PDF has), as a .docx whose text the
 * teacher can change in Word. Made entirely in the browser, like the PDF: nothing about the sheet
 * (the child's name included) is sent anywhere. Loaded only when someone presses the button.
 *
 * Offered for the sheets of the generator. Not for the KDP book (/book): Amazon wants a PDF of
 * exact trim size and bleed; a Word file there would only be a worse PDF.
 */

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function docxFonts(fonts: EmbeddedFonts): DocxFontFiles {
  return { regular: base64ToBytes(fonts.regular), bold: base64ToBytes(fonts.bold) };
}

/** Draw the page (its pictures and lines; the text is not in it) on a canvas and take the PNG. */
export function canvasRasterizer(): RasterizePage {
  const canvas = document.createElement('canvas');
  return async (page, dpi) => {
    const scale = dpi / 25.4;
    canvas.width = Math.round(page.width * scale);
    canvas.height = Math.round(page.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    drawPageToCanvas(ctx, page, scale);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('The page picture could not be made');
    return new Uint8Array(await blob.arrayBuffer());
  };
}

/** A file name every browser accepts, ending in .docx. */
export function docxFilename(name: string): string {
  return safeFilename(name.replace(/\.(pdf|docx)$/i, '')).replace(/\.pdf$/i, '.docx');
}

/** Any list of pages as a Word file (the browser's canvas draws the pictures). */
export async function createPagesDocx(pages: PageOps[], fonts: EmbeddedFonts, title?: string): Promise<Blob> {
  const doc = await buildPagesDocx(pages, { rasterize: canvasRasterizer(), fonts: docxFonts(fonts), dpi: DOCX_DPI, title });
  return Packer.toBlob(doc);
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Download a list of pages as one Word file. */
export async function downloadPagesDocx(pages: PageOps[], filename: string): Promise<void> {
  const fonts = await loadEmbeddedFonts();
  saveBlob(await createPagesDocx(pages, fonts), docxFilename(filename));
}

/** Generate and download the worksheet as Word, the pages the PDF has (answers page included). */
export async function generateWorksheetDocx(config: WorksheetConfig, tier: Tier): Promise<void> {
  await downloadPagesDocx(await withIcons(() => buildWorksheetPages(config, tier)), worksheetFilename(config));
}
