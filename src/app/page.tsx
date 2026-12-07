import type { Metadata } from 'next';
import { HomePage } from '@/components/home/home-page';
import { routeMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = routeMetadata('/');

/** The home page (prototype, variant „a”: the square tiles, then the name demo). /?v=b shows variant „b” (next.config.mjs). */
export default function Home() {
  return <HomePage variant="a" />;
}
