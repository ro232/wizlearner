import type { Metadata } from 'next';
import { HomePage } from '@/components/home/home-page';
import { routeMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = routeMetadata('/');

/** The home page: „Ce clasă ai?”, a search box, three tiles and the name demo (components/home/home-page.tsx). */
export default function Home() {
  return <HomePage />;
}
