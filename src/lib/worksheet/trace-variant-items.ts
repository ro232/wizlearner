import type { WorksheetConfig } from '@/types';
import { SHAPES } from '@/lib/constants';
import { PATTERN_IDS } from '@/lib/glyphs/patterns';
import { isGroupItem } from './letter-groups';

/**
 * „Altă variantă” on the tracing sheets — „Litere de trasat”, „Cifre de trasat”, „Forme de trasat”, „Exerciții grafice”
 * (trace-variants.ts draws them): which items and sheets have other variants, and what the button says about them.
 * Kept light (no word lists, no glyphs): variant.ts and the generator's button read it.
 */

/**
 * A letter, a capital with its small letter („Aa”, „Șș”), a group of letters (ce, CHI, Ghe), a digit or number, a shape or
 * a pre-writing pattern of a tracing sheet: every one has other variants.
 */
export function isTraceVariantItem(item: string): boolean {
  if (/^\d{1,3}$/.test(item)) return true;
  if (SHAPES.includes(item) || (PATTERN_IDS as readonly string[]).includes(item)) return true;
  if (isGroupItem(item)) return true;
  const [first = '', second = '', ...more]: string[] = [...item];
  if (!second) return /^\p{L}$/u.test(first);
  return !more.length && /^\p{Lu}$/u.test(first) && first.toLocaleLowerCase('ro') === second;
}

const TRACED = new Set(['letters', 'numbers', 'shapes', 'prewrite']);

/**
 * A tracing sheet with something on it (not „Lecția literei” or its test, which have their own variants). Whether the
 * sheet as it is set really has another variant (a page of single rows of letters without their pictures has none) is
 * asked of trace-variant-check.ts, which builds it.
 */
export function hasTraceVariants(config: Pick<WorksheetConfig, 'category' | 'selectedItems' | 'lesson'>): boolean {
  if (!TRACED.has(config.category) || (config.category === 'letters' && config.lesson)) return false;
  return config.selectedItems.some(isTraceVariantItem);
}

/** What changes from one variant to the next, for the line beside the button. */
export function traceVariantNote(config: Pick<WorksheetConfig, 'category' | 'curriculumLevel' | 'script' | 'fontStyle' | 'alphabet' | 'showLetterIcons'>): string {
  switch (config.category) {
    case 'numbers':
      return 'aceleași numere, alte imagini de numărat și rânduri de găsit numărul.';
    case 'shapes':
      return 'aceleași forme, alte obiecte, forme mici și elemente grafice.';
    case 'prewrite':
      return 'aceleași elemente grafice, alte drumuri între imagini.';
    default: {
      const cursive = config.script === 'cursive' || config.fontStyle === 'cursive';
      const school = config.alphabet === 'ro' && (cursive || (!!config.curriculumLevel && config.curriculumLevel !== 'presc'));
      // the pictures change only where the sheet has them („Imagini lângă litere”)
      if (config.showLetterIcons) return school ? 'aceeași literă, alte imagini, silabe și cuvinte.' : 'aceeași literă, alte imagini și elemente grafice.';
      return school ? 'aceeași literă, alte silabe și cuvinte.' : cursive ? 'aceeași literă, alte elemente grafice.' : 'aceeași literă, alte elemente grafice și rânduri de găsit litera.';
    }
  }
}
