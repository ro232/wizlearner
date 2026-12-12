import type { Tier, WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { FREE_LIMITS } from '@/lib/constants';
import { buildWorksheetSheet, hasContent } from '@/lib/worksheet/layout';
import { cleanVariant, VARIANT_DEFAULT } from '@/lib/worksheet/variant';
import { apartFromPictures, withIcons } from '@/lib/hints/icons';
import { clearDecorUnder } from '@/lib/worksheet/page-decor';

/**
 * „Variante pentru clasă”: one PDF with N variants of the same sheet, one for each pupil (or one per bench), the pages
 * of every variant labelled discreetly „Varianta k” in the top corner, followed by the answers pages of every variant,
 * labelled the same (or without the answers, for the class set).
 *
 * Variant 1 is the sheet the teacher sees: every other variant moves the sheet's seeds on by one („Altă variantă” uses
 * `variantSeed`, „Alte exerciții” of math `mathSeed`; both are moved, a sheet reads the one it uses). Some sheets have
 * fewer distinct sheets than a class has pupils (a short list of texts): the seeds are tried in order, the sheets that
 * repeat one already found are skipped, and when no new one comes up the variants start again from the first one
 * („Fișa are 14 variante diferite; după a 14-a se repetă”).
 *
 * Everything here is built in the browser, nothing is sent anywhere. The builds are short (a few ms, ~50 ms for the
 * longest sheets) but 60 of them, then drawing up to 120 PDF pages, would freeze a tab: the async functions take a
 * `pause` (a macrotask in the browser) between steps and report their progress.
 */

export const CLASS_VARIANTS_MIN = 2;
export const CLASS_VARIANTS_MAX = 30;
export const CLASS_VARIANTS_DEFAULT = 4;
/** Seeds tried at most for every variant asked (a sheet whose seeds give few distinct sheets stops there). */
const PROBE_FACTOR = 2;

/** How many variants this plan may put in one PDF (free: a small sample, FREE_LIMITS.classVariants). */
export function classVariantLimit(tier: Tier): number {
  return tier === 'free' ? FREE_LIMITS.classVariants : CLASS_VARIANTS_MAX;
}

/** A whole number of variants within MIN…MAX (the plan's limit is applied by the caller, who says why). */
export function cleanVariantCount(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : CLASS_VARIANTS_DEFAULT;
  return Math.min(CLASS_VARIANTS_MAX, Math.max(CLASS_VARIANTS_MIN, n));
}

/** The k-th seed of the sheet (k = 1: the sheet as it is). */
export function seedConfig(config: WorksheetConfig, k: number): WorksheetConfig {
  if (k <= 1) return config;
  const out: WorksheetConfig = { ...config };
  out.variantSeed = cleanVariant(cleanVariant(config.variantSeed) + k - 1);
  out.mathSeed = Math.max(1, Math.round(config.mathSeed ?? 1)) + k - 1;
  if (out.variantSeed === VARIANT_DEFAULT) delete out.variantSeed;
  return out;
}

/** One distinct sheet: the pupils' pages and its answers pages. */
export interface VariantSheet {
  /** Which seed of the sheet (1 = the sheet on screen). */
  seed: number;
  pupil: PageOps[];
  answers: PageOps[];
}

/**
 * The sheet of one seed: its pages as the teacher set them, and its answers pages (built for the bundle when the sheet
 * has them off, so „Fără răspunsuri” is a choice of the dialog, not of the sheet).
 */
export function buildVariantSheet(config: WorksheetConfig, tier: Tier, seed: number): VariantSheet {
  const own = seedConfig(config, seed);
  const built = buildWorksheetSheet(own, tier);
  const pupil = built.pages.filter((_, i) => !built.answerKey[i]);
  let answers = built.pages.filter((_, i) => built.answerKey[i]);
  if (!answers.length && pupil.length) {
    const keyed: WorksheetConfig = { ...own, mathAnswers: true };
    delete keyed.evaluationAnswers;
    const k = buildWorksheetSheet(keyed, tier);
    answers = k.pages.filter((_, i) => k.answerKey[i]);
  }
  return { seed, pupil, answers };
}

const fingerprint = (sheet: VariantSheet): string => JSON.stringify(sheet.pupil.map((p) => p.ops));

export interface Progress {
  done: number;
  total: number;
}

export interface AsyncOptions {
  /** Called between steps: a macrotask in the browser, so the tab stays responsive. */
  pause?: () => Promise<void>;
  onProgress?: (p: Progress) => void;
  /** Set to true to stop (the dialog was closed); the function then returns what it has. */
  signal?: { aborted: boolean };
}

export const macrotask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The distinct sheets of `config`, in the order of their seeds, until `want` are found or PROBE_FACTOR × want seeds have
 * been tried. Fewer than `want` means the sheet has only that many (as far as its seeds go): the bundle cycles them.
 * Nothing found (an empty sheet) is an empty list.
 */
export async function findVariantSheets(config: WorksheetConfig, tier: Tier, want: number, opts: AsyncOptions = {}): Promise<VariantSheet[]> {
  const { pause = macrotask, onProgress, signal } = opts;
  if (!apartFromPictures(() => hasContent(config, tier))) return [];
  const budget = Math.max(want, Math.ceil(want * PROBE_FACTOR));
  const seen = new Set<string>();
  const found: VariantSheet[] = [];
  let lastPause = Date.now();
  for (let seed = 1; seed <= budget && found.length < want; seed++) {
    if (signal?.aborted) break;
    // with its pictures (in the browser they are fetched first: hints/icons.ts)
    const sheet = await withIcons(() => buildVariantSheet(config, tier, seed));
    if (!sheet.pupil.length) break;
    const key = fingerprint(sheet);
    if (!seen.has(key)) {
      seen.add(key);
      found.push(sheet);
    }
    onProgress?.({ done: found.length, total: want });
    // a pause every ~30 ms of work: short sheets go fast, long ones never hold the tab
    if (Date.now() - lastPause > 30) {
      await pause();
      lastPause = Date.now();
    }
  }
  return found;
}

/** Which distinct sheet each of the `count` variants is (0-based), cycling after the last one. */
export function variantOrder(distinct: number, count: number): number[] {
  if (distinct <= 0) return [];
  return Array.from({ length: count }, (_, i) => i % distinct);
}

/** What the teacher is told when there are fewer distinct sheets than variants asked; null when there are enough. */
export function cycleNote(distinct: number, count: number): string | null {
  if (distinct <= 0 || distinct >= count) return null;
  if (distinct === 1) return 'Fișa nu are alte variante: toate copiile ar fi la fel.';
  return `Fișa are ${distinct} variante diferite; după a ${distinct}-a se repetă (varianta ${distinct + 1} e ca varianta 1).`;
}

export const VARIANT_LABEL_SIZE = 2.6;
const LABEL_FILL = '#94a3b8';

/** The page with „Varianta k” small and grey in its top right corner (above the header, inside the printable area). */
export function labelPage(page: PageOps, label: string): PageOps {
  const op: DrawOp = { t: 'text', x: page.width - 12, y: 8, text: label, size: VARIANT_LABEL_SIZE, fill: LABEL_FILL, align: 'right' };
  // „Chenar decorativ”: the pictures of the border under the label make room for it
  const clear = clearDecorUnder(page, [op]);
  return { ...clear, ops: [...clear.ops, op] };
}

/**
 * The pages of the PDF: the pupils' pages of variant 1…N, then (unless left out) the answers of variant 1…N, every
 * page labelled with its variant. A variant beyond the distinct sheets is the sheet it cycles to, under its own number.
 */
export function classBundlePages(sheets: VariantSheet[], count: number, withAnswers: boolean): PageOps[] {
  const order = variantOrder(sheets.length, count);
  const out: PageOps[] = [];
  order.forEach((s, i) => {
    for (const p of sheets[s].pupil) out.push(labelPage(p, `Varianta ${i + 1}`));
  });
  if (withAnswers) {
    order.forEach((s, i) => {
      for (const p of sheets[s].answers) out.push(labelPage(p, `Varianta ${i + 1}`));
    });
  }
  return out;
}

/** How many pages the PDF will have. */
export function classBundlePageCount(sheets: VariantSheet[], count: number, withAnswers: boolean): number {
  return variantOrder(sheets.length, count).reduce((n, s) => n + sheets[s].pupil.length + (withAnswers ? sheets[s].answers.length : 0), 0);
}

/** A file name for the bundle (made safe by the PDF/Word savers). */
export function classBundleFilename(count: number, withAnswers: boolean, date = new Date()): string {
  return `Liniatura-${count}-variante${withAnswers ? '' : '-fara-raspunsuri'}-${date.toISOString().split('T')[0]}.pdf`;
}
