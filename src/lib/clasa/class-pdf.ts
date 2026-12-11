import type { PageOps } from '@/lib/glyphs/types';
import { drawPageToPdf } from '@/lib/glyphs/backends/pdf';
import { loadEmbeddedFonts, newPdfDocument, safeFilename, type EmbeddedFonts } from '@/lib/pdf/generate-pdf';
import { createPagesDocx, docxFilename } from '@/lib/pdf/generate-docx';
import { macrotask, type AsyncOptions } from './class-variants';

/**
 * The PDF of „Variante pentru clasă”, drawn page by page with a pause between pages (up to 30 variants with their
 * answers: 60–120 pages), so the tab stays responsive and the dialog can show how far it is. Loaded only when the
 * teacher downloads (jsPDF comes with it), like the other PDF actions (lib/pdf/actions.ts).
 */

export async function createPagesPdfStepwise(pages: PageOps[], fonts: EmbeddedFonts | null, opts: AsyncOptions = {}) {
  const { pause = macrotask, onProgress, signal } = opts;
  if (!pages.length) throw new Error('No pages to put in the PDF');
  const { doc, font } = newPdfDocument(pages[0], fonts);
  for (let i = 0; i < pages.length; i++) {
    if (signal?.aborted) return null;
    const page = pages[i];
    if (i > 0) doc.addPage([page.width, page.height], page.width > page.height ? 'landscape' : 'portrait');
    drawPageToPdf(doc, page, font);
    onProgress?.({ done: i + 1, total: pages.length });
    await pause();
  }
  return doc;
}

/** Make and save the PDF; false when it was stopped before the end. */
export async function downloadClassPdf(pages: PageOps[], filename: string, opts: AsyncOptions = {}): Promise<boolean> {
  const fonts = await loadEmbeddedFonts();
  const doc = await createPagesPdfStepwise(pages, fonts, opts);
  if (!doc) return false;
  doc.save(safeFilename(filename));
  return true;
}

/** The same pages as a Word file (the Word export of the generator: text editable, drawings as pictures). */
export async function downloadClassDocx(pages: PageOps[], filename: string): Promise<void> {
  const fonts = await loadEmbeddedFonts();
  const blob = await createPagesDocx(pages, fonts);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = docxFilename(filename);
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
