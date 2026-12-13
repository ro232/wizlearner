import type { WorksheetConfig } from '@/types';
import { hasClrVariants } from './clr';
import { hasMediuVariants } from './explore';
import { isTraceVariantItem } from './trace-variant-items';
import { hasReadingVariants } from './reading';
import { hasSubjectVariants } from './subjects';
import { hasOrtVariants } from './orto-sets';
import { hasM2Variants } from './mate2-sets';
import { hasLitruVariants } from './litru-sets';
import { hasStiVariants } from './stiinte-sets';
import { hasCls1Variants } from './cls1-sets';
import { hasCls1bVariants } from './cls1b-sets';
import { hasCls2Variants } from './cls2-sets';
import { hasM4Variants } from './mate4-sets';
import { hasM5Variants } from './mate5-sets';
import { hasRebusVariants } from './rebus-sets';
import { hasDesenVariants } from './desen-sets';
import { hasP6Variants } from './p6-sets';
import { hasMixVariants } from './mix-sets';

/**
 * „Altă variantă”: the picture and logic sheets of „Jocuri” are drawn from their pools of pictures,
 * words and numbers by a seeded generator. `config.variantSeed` picks which draw: 1 (or unset) is the
 * sheet every item always had, so old links, saved sheets and presets print exactly as before; every
 * other number is another sheet of the same kind, with the same rules and its own answers.
 *
 * The seed reaches the generators in two ways:
 * - every generator takes it as its last argument (`oddRows(4, 7)`), for the tests and for callers
 *   that hold a config;
 * - left out, it is the variant of the sheet being built: `buildWorksheetPages` wraps the whole build
 *   (pages, answers, evaluation) in `withVariant`, so a page and its answers always agree.
 *
 * Building is synchronous, so the variant of the build in progress is a plain module variable.
 */

export const VARIANT_DEFAULT = 1;
export const VARIANT_MAX = 999_999;

let current = VARIANT_DEFAULT;

/** A whole number 1…VARIANT_MAX; anything else is the default. */
export function cleanVariant(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return VARIANT_DEFAULT;
  return Math.min(VARIANT_MAX, Math.max(VARIANT_DEFAULT, Math.round(value)));
}

export function variantOf(config: Pick<WorksheetConfig, 'variantSeed'>): number {
  return cleanVariant(config.variantSeed);
}

/** The variant of the sheet being built (1 outside a build). */
export function currentVariant(): number {
  return current;
}

/** Run `fn` with `variant` as the variant of every generator called without one. */
export function withVariant<T>(variant: number, fn: () => T): T {
  const before = current;
  current = cleanVariant(variant);
  try {
    return fn();
  } finally {
    current = before;
  }
}

/** The seed text of a generator: unchanged for the first variant, so its sheet stays what it was. */
export function vkey(base: string, variant: number = current): string {
  return variant === VARIANT_DEFAULT ? base : `${base}~${variant}`;
}

/** Items of „Jocuri” that have other variants (the others are one authored text, scene or experiment). */
const VARIANT_ITEM = /^(find:.+|count:(5|10)|dots:(star|heart|house|fish|boat|tree)|sound:.+|(first|syl|split|sort|odd|group|pos|color|colsum|maze|diff|trace|shadow|terms):[1-6]|place:[1-3]|coord:[1-3]|regular:[1-4]|(sort2|pict):[12]|(sides|solid|around|more):1|miss:[1-6]|(anag|sent):[1-4]|en2:(scris|citit|mate)|err:[1-6]|errl:[tu]:.+|(kids|kidw):[1-4]|par:[1-8]|cmps:[1-5]|pos:7|(vowc|vowm|vows|sjoin|smatch):[1-4]|vown:[1-3]|ini:[cw]:.+)$/;

/** „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku pentru copii” (fise2-sets.ts): every item is drawn. */
const FISE2_VARIANT_ITEM = /^((soc|careu):[1-6]|sudoku:[1-8]|cmpg:[12]|soct:[a-z]+|careul:.+)$/;

/** „Șiruri cu imagini” (siruri-sets.ts): every set is drawn. */
const SIR_VARIANT_ITEM = /^sirimg:[1-6]$/;

export function hasVariants(item: string): boolean {
  if (FISE2_VARIANT_ITEM.test(item) || SIR_VARIANT_ITEM.test(item)) return true;
  if (hasClrVariants(item)) return true;
  if (hasMediuVariants(item)) return true;
  if (isTraceVariantItem(item)) return true;
  if (hasReadingVariants(item)) return true;
  if (hasSubjectVariants(item)) return true;
  if (hasOrtVariants(item)) return true;
  if (hasM2Variants(item)) return true;
  if (hasLitruVariants(item)) return true;
  if (hasStiVariants(item)) return true;
  if (hasCls1Variants(item)) return true;
  // ── lot 5, clasa I, Comunicare (cls1b-sets.ts)
  if (hasCls1bVariants(item)) return true;
  if (hasCls2Variants(item)) return true;
  if (hasM4Variants(item)) return true;
  if (hasM5Variants(item)) return true;
  // ── lot 6, „Rebusuri” (rebus-sets.ts)
  if (hasRebusVariants(item)) return true;
  // „Colorează” (desen-sets.ts): other drawings of the theme
  if (hasDesenVariants(item)) return true;
  if (hasP6Variants(item)) return true;
  // „Fișă recapitulativă” (mix-sets.ts)
  if (hasMixVariants(item)) return true;
  // the sets of clasa I added to older kinds with the fourth lot of mathematics
  if (/^(colsum:[78]|place:4|coord:4|sides:2|cmps:[67])$/.test(item)) return true;
  return VARIANT_ITEM.test(item);
}
