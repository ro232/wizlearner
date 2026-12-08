/**
 * The items of „Șiruri cu imagini” (siruri-pages.ts draws them, siruri.ts makes the rows), without imports, so the access
 * rules, the store, the catalogue and the curriculum labels can ask about an item without loading the sheets:
 *
 * - "sirimg:<set>"   repeating picture patterns for the little ones: grădiniță (sets 1–3: AB, then AAB and ABB; circle or
 *                    draw what comes next) and clasa pregătitoare (sets 4–6: AB, AAB, ABB, ABC mixed; continue the row
 *                    with two pictures, find the wrong picture, draw the one missing inside the row; each ends with a row
 *                    to invent). The key is not "sir:", which is „Modele și regularități” of clasa a III-a and a IV-a
 *                    (m34.ts).
 */
export type SirLevel = 'presc' | 'CP';

/** The class each set is written for, set 1 first. */
export const SIR_LEVELS: readonly SirLevel[] = ['presc', 'presc', 'presc', 'CP', 'CP', 'CP'];

const SET_ITEM = /^sirimg:([1-9])$/;

export function isSirItem(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[1]) <= SIR_LEVELS.length;
}

/** "sirimg:3" → 3; anything else → 0. */
export function sirSetOf(item: string): number {
  return isSirItem(item) ? Number(item.split(':')[1]) : 0;
}

/** The class a set is written for (null for anything else). */
export function sirSetLevel(item: string): SirLevel | null {
  const n = sirSetOf(item);
  return n ? SIR_LEVELS[n - 1] : null;
}

/** The free plan, as the other sheets of „Jocuri” (fise2-sets.ts, lit-sets.ts): the first set of each class. */
export function isFreeSirItem(item: string): boolean {
  const n = sirSetOf(item);
  return n > 0 && SIR_LEVELS.indexOf(SIR_LEVELS[n - 1]) === n - 1;
}

/** Every item, in picker order: grădiniță first. */
export function sirItems(): string[] {
  return SIR_LEVELS.map((_, i) => `sirimg:${i + 1}`);
}
