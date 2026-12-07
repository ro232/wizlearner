import type { StageLevel } from '@/stores/role-store';

/**
 * Where a parent finds the sheets for the child's class, by topic: the class pages of
 * /fise-de-lucru. The addresses are written out here so the dashboard does not load the
 * curriculum data for four links (a test checks that each of these pages exists).
 */
export const STAGE_TOPICS: Record<StageLevel, { href: string; where: string }> = {
  presc: { href: '/fise-de-lucru/gradinita', where: 'grădiniță' },
  CP: { href: '/fise-de-lucru/clasa-pregatitoare', where: 'clasa pregătitoare' },
  I: { href: '/fise-de-lucru/clasa-1', where: 'clasa I' },
  II: { href: '/fise-de-lucru/clasa-2', where: 'clasa a II-a' },
};

/** Routes whose bundle is heavy (the sheet builders): their links are not fetched ahead of the click. */
export const HEAVY_ROUTES: readonly string[] = ['/generator', '/grupa', '/book', '/advent'];

/**
 * Routes revalidated on a timer (ISR: /preturi, `revalidate = 3600`). Since Next.js 15/16 the router's
 * segment prefetch of such a page can stay open in the browser until the next full page load, holding
 * a connection; the page is light, so its links simply load it on click.
 */
export const NO_PREFETCH_ROUTES: readonly string[] = ['/preturi'];

/** The `prefetch` of a next/link to this address: off for the heavy and the timed routes, the default otherwise. */
export function linkPrefetch(href: string): false | undefined {
  const path = href.split('?')[0];
  return HEAVY_ROUTES.includes(path) || NO_PREFETCH_ROUTES.includes(path) ? false : undefined;
}
