import type { WorksheetConfig } from '@/types';

/**
 * „Doar literele învățate” (clasa I): the sheets that read and write words use only words made of the letters (and the
 * groups of letters) already taught, as the clasa I textbooks do almost all year. The teacher picks the order of her
 * textbook and the last letter or group taught; every word, syllable and sentence a sheet then prints is checked here.
 *
 * Without imports (beside the config type), so the store and sanitizeConfig can read it on every page.
 *
 * A word is cut into the units a child learns: the letters, and the groups ce, ci, ge, gi, che, chi, ghe, ghi, each one
 * unit (a word with „ce” needs the group „ce” taught, not only c and e): c or g before e or i is always a group, ch or gh
 * before e or i is always a group of three. The groups of vowels (ea, ia, ie, oa, ua, uă) are made of letters taught
 * before them in every order, so they need nothing more. Anything that is not a letter (spaces, hyphens, punctuation) is
 * left out; capitals count as their small letters.
 *
 * The build (layout.ts, game-keys.ts) sets the taught units of the sheet with `withTaught`, as the variant (variant.ts):
 * the generators that honour the setting ask `taughtOk`, which says yes to everything when the setting is off.
 */

export type TaughtOrder = 'edu' | 'plan';

/**
 * The order of the clasa I textbook of Editura EDU, unit by unit:
 * a m u n i · e r o c ă l · ce t s · p v ci · d ș î â b · j h g ge ț z gi · f che chi · x ghe ghi k q w y.
 * Teachers' orders vary: this is a list, so another order is one more list.
 */
export const LETTER_ORDER_CLASA_I_EDU: readonly string[] = [
  'a', 'm', 'u', 'n', 'i',
  'e', 'r', 'o', 'c', 'ă', 'l',
  'ce', 't', 's',
  'p', 'v', 'ci',
  'd', 'ș', 'î', 'â', 'b',
  'j', 'h', 'g', 'ge', 'ț', 'z', 'gi',
  'f', 'che', 'chi',
  'x', 'ghe', 'ghi', 'k', 'q', 'w', 'y',
];

/**
 * The order of the plan „Litera săptămânii” of clasa I (calendar.ts CLASA_I_LETTER_UNITS, in small letters; a test checks
 * they agree): a m u n o r · i e c ă l · t ce ci · s â î j v · g d p ș · b z ț ge · h f gi che chi · x k q w y ghe ghi.
 */
export const LETTER_ORDER_CLASA_I_PLAN: readonly string[] = [
  'a', 'm', 'u', 'n', 'o', 'r',
  'i', 'e', 'c', 'ă', 'l',
  't', 'ce', 'ci',
  's', 'â', 'î', 'j', 'v',
  'g', 'd', 'p', 'ș',
  'b', 'z', 'ț', 'ge',
  'h', 'f', 'gi', 'che', 'chi',
  'x', 'k', 'q', 'w', 'y', 'ghe', 'ghi',
];

export const TAUGHT_ORDERS: Record<TaughtOrder, readonly string[]> = { edu: LETTER_ORDER_CLASA_I_EDU, plan: LETTER_ORDER_CLASA_I_PLAN };

/** How each order is called in the generator. */
export const TAUGHT_ORDER_NAMES: Record<TaughtOrder, string> = { edu: 'manualul EDU', plan: 'planul „Litera săptămânii”' };

export const GROUP_UNITS = ['ce', 'ci', 'ge', 'gi', 'che', 'chi', 'ghe', 'ghi'] as const;

export interface Taught {
  order: TaughtOrder;
  /** The last unit taught („r”, „ce”). */
  upTo: string;
  /** Every unit taught up to it, in the order. */
  units: ReadonlySet<string>;
}

/** The units taught in an order up to `upTo` (inclusive), or null when `upTo` is not a unit of that order. */
export function taughtUnits(order: TaughtOrder, upTo: string): Set<string> | null {
  const list = TAUGHT_ORDERS[order];
  const at = list.indexOf(upTo);
  return at < 0 ? null : new Set(list.slice(0, at + 1));
}

/** The setting of a config, or null when it is off (or not one we know). */
export function taughtOf(config: Pick<WorksheetConfig, 'taughtUpTo' | 'taughtOrder'>): Taught | null {
  const order: TaughtOrder = config.taughtOrder === 'plan' ? 'plan' : 'edu';
  const upTo = config.taughtUpTo;
  if (typeof upTo !== 'string') return null;
  const units = taughtUnits(order, upTo);
  return units ? { order, upTo, units } : null;
}

/** A setting from outside (storage, a link): the unit when it is one of the order, else nothing. */
export function cleanTaughtUpTo(raw: unknown, order: unknown): string | undefined {
  const o: TaughtOrder = order === 'plan' ? 'plan' : 'edu';
  return typeof raw === 'string' && TAUGHT_ORDERS[o].includes(raw) ? raw : undefined;
}

/**
 * The units of a word or a text, in order: „ceapă” → ce a p ă, „ochi” → o chi, „Ghiocel” → ghi o ce l. Not letters are
 * left out.
 */
export function wordUnits(text: string): string[] {
  const s = [...text.normalize('NFC').toLocaleLowerCase('ro').replace(/ş/g, 'ș').replace(/ţ/g, 'ț')];
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!/\p{L}/u.test(ch)) continue;
    if ((ch === 'c' || ch === 'g') && s[i + 1] === 'h' && (s[i + 2] === 'e' || s[i + 2] === 'i')) {
      out.push(ch + 'h' + s[i + 2]);
      i += 2;
    } else if ((ch === 'c' || ch === 'g') && (s[i + 1] === 'e' || s[i + 1] === 'i')) {
      out.push(ch + s[i + 1]);
      i += 1;
    } else out.push(ch);
  }
  return out;
}

/** Is every unit of the text taught? */
export function isTaughtText(text: string, units: ReadonlySet<string>): boolean {
  return wordUnits(text).every((u) => units.has(u));
}

/** Does the text have the unit (a letter heard as itself, or a group): „cer” has „ce”, not „c” nor „e”. */
export function hasUnit(text: string, unit: string): boolean {
  return wordUnits(text).includes(unit);
}

// ───────────────────────── the setting of the sheet being built ─────────────────────────

let current: Taught | null = null;
let currentOrder: TaughtOrder = 'edu';

/** The setting of the sheet being built (null: off, every word allowed). */
export function currentTaught(): Taught | null {
  return current;
}

/** The order of letters of the sheet being built (also without a last letter: „Fișă de citit” takes only the order). */
export function currentTaughtOrder(): TaughtOrder {
  return current?.order ?? currentOrder;
}

/** The order of letters a config asks for (unset: the EDU textbook). */
export const taughtOrderOf = (config: Pick<WorksheetConfig, 'taughtOrder'>): TaughtOrder => (config.taughtOrder === 'plan' ? 'plan' : 'edu');

/** Run `fn` with `taught` as the setting of every generator that honours it (and `order` as the order of letters). */
export function withTaught<T>(taught: Taught | null, fn: () => T, order: TaughtOrder = taught?.order ?? 'edu'): T {
  const before = current;
  const beforeOrder = currentOrder;
  current = taught;
  currentOrder = order;
  try {
    return fn();
  } finally {
    current = before;
    currentOrder = beforeOrder;
  }
}

/** May the sheet being built print this word or text? Always yes with the setting off. */
export function taughtOk(text: string): boolean {
  return !current || isTaughtText(text, current.units);
}

/** A seed suffix that tells the draws of two settings apart (empty with the setting off, so every sheet stays as it was). */
export function taughtKey(): string {
  return current ? `|t:${current.order}:${current.upTo}` : '';
}
