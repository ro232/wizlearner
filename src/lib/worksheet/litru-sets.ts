/**
 * The litre sheets of clasa I (litru-pages.ts draws them), without imports, so the access rules, the store, the catalogue and
 * the curriculum labels can ask about an item without loading the sheets. The programme of clasa I („Măsurări: Capacitate:
 * unități nonstandard; litrul”) asks the child to compare the capacities of vessels and to measure them with a small vessel
 * (a glass, a mug); clasa a II-a has its own sheet with litres and millilitres (measure.ts unitsSheet, math:units).
 *
 * - "litru:1"  Mai mult sau mai puțin de un litru: things that hold less or more than the one-litre bottle; two vessels,
 *              the one that holds more (or less) water;
 * - "litru:2"  Câte pahare umplu vasul: each vessel with the row of glasses (or mugs) it fills; the vessel that holds the
 *              most, the least, how many more; the one-litre bottle twice and three times.
 *
 * Both sheets are free and every one is drawn again by „Altă variantă” (the first variant always the same). The prefix is
 * used by no other family.
 */
export type LitruLevel = 'I';

/** The class each set is written for, set 1 first. */
export const LITRU_LEVELS: LitruLevel[] = ['I', 'I'];

const SET_ITEM = /^litru:([1-9])$/;

export function isLitruItem(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[1]) <= LITRU_LEVELS.length;
}

/** "litru:2" → 2; anything else → null. */
export function litruSet(item: string): number | null {
  return isLitruItem(item) ? Number(item.slice(6)) : null;
}

/** The class a set is written for (null for anything else). */
export function litruSetLevel(item: string): LitruLevel | null {
  const n = litruSet(item);
  return n ? LITRU_LEVELS[n - 1] : null;
}

/** The free plan: every litre sheet. */
export function isFreeLitruItem(item: string): boolean {
  return isLitruItem(item);
}

/** „Altă variantă”: every set is drawn. */
export function hasLitruVariants(item: string): boolean {
  return isLitruItem(item);
}

/** Every item, in picker order. */
export function litruItems(): string[] {
  return LITRU_LEVELS.map((_, i) => `litru:${i + 1}`);
}
