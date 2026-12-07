import type { Metadata } from 'next';
import { HomePage } from '@/components/home/home-page';
import { routeMetadata } from '@/lib/seo/metadata';

/**
 * PROTOTYPE: variant „b” of the home page (the name row above the tiles), opened as /?v=b through a
 * rewrite in next.config.mjs, so both variants stay static. Never indexed; remove with the variant
 * that loses.
 */
export const metadata: Metadata = { ...routeMetadata('/'), robots: { index: false, follow: true } };

export default function HomeB() {
  return <HomePage variant="b" />;
}
