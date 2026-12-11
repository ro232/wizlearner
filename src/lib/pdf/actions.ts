import type { WorksheetConfig, Tier } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import type { BookConfig } from '@/lib/book/interior';

/**
 * The PDF (and Word) actions the pages call. The PDF library (jsPDF) and the Word one (docx) are
 * loaded only when someone actually downloads or prints, so they are not part of the first load of every page.
 */
const sheet = () => import('./generate-pdf');
const book = () => import('./generate-book');
const word = () => import('./generate-docx');

export const generateWorksheetPDF = async (config: WorksheetConfig, tier: Tier) => (await sheet()).generateWorksheetPDF(config, tier);
export const printWorksheetPDF = async (config: WorksheetConfig, tier: Tier) => (await sheet()).printWorksheetPDF(config, tier);
export const printPagesPdf = async (pages: PageOps[]) => (await sheet()).printPagesPdf(pages);
export const downloadPagesPdf = async (pages: PageOps[], filename: string) => (await sheet()).downloadPagesPdf(pages, filename);
export const generateWorksheetDocx = async (config: WorksheetConfig, tier: Tier) => (await word()).generateWorksheetDocx(config, tier);
export const downloadPagesDocx = async (pages: PageOps[], filename: string) => (await word()).downloadPagesDocx(pages, filename);
export const downloadBookInterior = async (config: BookConfig) => (await book()).downloadBookInterior(config);
export const downloadBookCover = async (config: BookConfig, pageCount: number) => (await book()).downloadBookCover(config, pageCount);
