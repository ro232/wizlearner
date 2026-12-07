import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GameShell } from '@/components/games/game-shell';
import { GAMES, gameBySlug, gamePath } from '@/lib/games/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

/**
 * One game (/joaca/traseaza, /joaca/silabe, /joaca/sudoku …, see lib/games/catalog.ts). Prerendered; the page
 * carries only the shell (level choice, end screen), the game's engine loads in its own chunk.
 * No site menu here: the device is in the child's hands, a single „← Jocuri” leads back.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return GAMES.map((g) => ({ joc: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ joc: string }> }): Promise<Metadata> {
  const g = gameBySlug((await params).joc);
  if (!g) return {};
  return pageMetadata({ title: g.metaTitle, description: g.metaDescription, path: gamePath(g.slug) });
}

export default async function GamePage({ params }: { params: Promise<{ joc: string }> }) {
  const g = gameBySlug((await params).joc);
  if (!g) notFound();
  return <GameShell slug={g.slug} />;
}
