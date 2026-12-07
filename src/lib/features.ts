import type { SchoolLevel } from '@/lib/curriculum/sheet';

/**
 * Switches for what the site offers, in one place. Nothing heavy is imported here: the menu, the
 * dashboards and the generator read these without loading the sheet engine.
 */

/**
 * „Temă pentru părinți” (a link and a QR code for the parents, src/lib/homework): off until the
 * server keys are set and the links really work. While off, every button, menu item, card and
 * section about it is hidden, /tema/<link> answers 404 and POST /api/tema answers 404; the code stays.
 * To turn it on: NEXT_PUBLIC_HOMEWORK=1 (with HOMEWORK_LINK_SECRET set) and redeploy.
 * Written as a function with the literal variable name, so Next inlines it in the browser and a test can change it.
 */
export function homeworkEnabled(): boolean {
  return process.env.NEXT_PUBLIC_HOMEWORK === '1';
}
export const HOMEWORK_ENABLED = homeworkEnabled();

/**
 * The classes the site offers: grădiniță, clasa pregătitoare, clasele I și a II-a. The sheets of
 * clasa a III-a and a IV-a exist in the code (m34, r34) but are „în lucru”: they are left out of the
 * menu, the search filters, the sitemap and every sentence that says what the site covers; their
 * pages still open (for links already sent) and are not indexed.
 */
export const LIVE_LEVELS: readonly SchoolLevel[] = ['presc', 'CP', 'I', 'II'];
export const isLiveLevel = (level: SchoolLevel): boolean => LIVE_LEVELS.includes(level);

/** „de la grădiniță la clasa a II-a”: how every page says what the site covers. */
export const CLASS_SCOPE = 'de la grădiniță la clasa a II-a';
/** The same, in full: „grădiniță, clasa pregătitoare, clasele I și a II-a”. */
export const CLASS_SCOPE_FULL = 'grădiniță, clasa pregătitoare, clasele I și a II-a';
/** Said wherever the classes are listed. */
export const SOON_LEVELS_NOTE = 'Clasele a III-a și a IV-a: în lucru';

/** The prices the paid plan will have (the owner's decision), shown on /preturi before Stripe has them. */
export const PLANNED_PRICES = { monthly: '29 lei/lună', yearly: '129 lei/an', vat: 'cu TVA inclus' } as const;
