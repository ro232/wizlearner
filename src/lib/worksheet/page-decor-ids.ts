/** The borders of „Chenar decorativ” (page-decor.ts), apart from their pictures: what the store and the sanitizer need. */
export const PAGE_DECOR_IDS = ['iarna', 'toamna', 'primavara', 'vara', 'animale', 'scoala'] as const;

export type PageDecor = (typeof PAGE_DECOR_IDS)[number];

export function isPageDecor(value: unknown): value is PageDecor {
  return typeof value === 'string' && (PAGE_DECOR_IDS as readonly string[]).includes(value);
}
