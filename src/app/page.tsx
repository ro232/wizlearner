import type { Metadata } from 'next';
import { HomePage } from '@/components/home/home-page';
import { routeMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = routeMetadata('/');

/** The home page: the eight square tiles, then the name demo the first tile leads to (components/home/home-page.tsx). */
export default function Home() {
  return <HomePage />;
}
