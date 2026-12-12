import type { Tier, WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';

/**
 * „Trimite fișa”: the PDF handed to the phone's share sheet (Web Share API with a file), so a
 * parent or a teacher sends it on WhatsApp, by e-mail… without looking for it in the downloads.
 * The PDF is the same one the download button makes (built by the existing PDF code, unchanged;
 * jsPDF is loaded only when the button is pressed). No third-party script, nothing sent anywhere
 * but where the person chooses on their phone.
 */

const sheet = () => import('@/lib/pdf/generate-pdf');

/**
 * Can this browser share a PDF file? Only phones and tablets (a touch screen as the main pointer):
 * desktop Chrome on Windows can share files too, but there the download is what people expect.
 */
export function canSharePdf(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof File === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
  if (!window.matchMedia?.('(pointer: coarse)').matches) return false;
  try {
    return navigator.canShare({ files: [new File(['%PDF-'], 'fisa.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
}

const toFile = (blob: Blob, name: string) => new File([blob], name, { type: 'application/pdf' });

/** The worksheet's PDF as a file, named as the download names it. */
export async function worksheetPdfFile(config: WorksheetConfig, tier: Tier): Promise<File> {
  const pdf = await sheet();
  const fonts = await pdf.loadEmbeddedFonts();
  // the sheet engine and the pictures come with the button too (this module is in the home page's first load)
  const [{ buildWorksheetPages }, { withIcons }] = await Promise.all([import('@/lib/worksheet/layout'), import('@/lib/hints/icons')]);
  const pages = await withIcons(() => buildWorksheetPages(config, tier));
  return toFile(pdf.createPagesPdf(pages, fonts).output('blob'), pdf.safeFilename(pdf.worksheetFilename(config)));
}

/** Given pages (the sheet with the teacher's edits) as the file of that worksheet. */
export async function worksheetPagesPdfFile(pages: PageOps[], config: WorksheetConfig): Promise<File> {
  const pdf = await sheet();
  const fonts = await pdf.loadEmbeddedFonts();
  return toFile(pdf.createPagesPdf(pages, fonts).output('blob'), pdf.safeFilename(pdf.worksheetFilename(config)));
}

export type ShareResult = 'shared' | 'cancelled' | 'needs-tap';

/**
 * Open the share sheet with the file. 'cancelled': the person closed it. 'needs-tap': the browser
 * wants a fresh tap (Safari forgets the tap while the PDF is being made): press once more and the
 * ready file is shared at once. Anything else is thrown, for the usual download error message.
 */
export async function sharePdfFile(file: File): Promise<ShareResult> {
  try {
    await navigator.share({ files: [file], title: file.name });
    return 'shared';
  } catch (err) {
    const name = (err as { name?: string } | null)?.name;
    if (name === 'AbortError') return 'cancelled';
    if (name === 'NotAllowedError') return 'needs-tap';
    throw err;
  }
}
