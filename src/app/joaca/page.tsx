import type { Metadata } from 'next';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { ArcadeHub } from '@/components/games/arcade-hub';
import { GAMES_ROOT } from '@/lib/games/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'WizLearner Arcade – jocuri educative pentru copii',
  description: 'Aventuri educative interactive pentru copii: memorie, silabe, litere, atenție și logică. Fără reclame.',
  path: GAMES_ROOT,
});

export default function GamesHub() {
  return (
    <div className="min-h-screen bg-[#f7f8ff]">
      <Navbar />
      <ArcadeHub />
      <Footer />
    </div>
  );
}
