import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { GameThumb } from '@/components/games/thumbs';
import { GAMES, GAMES_ROOT, gamePath } from '@/lib/games/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Jocuri pe ecran pentru copii de 4–8 ani',
  description: 'Patru jocuri calme pe telefon sau tabletă: trasează litera, silabe în ordine, prinde vocalele, intrusul. Fără cont, fără reclame, nimic nu pleacă de pe dispozitiv.',
  path: GAMES_ROOT,
});

/**
 * „Jocuri pe ecran”: the hub of the on-screen games. Server-rendered, no script of its own; each card
 * opens a game page, where the game's engine loads.
 */
export default function GamesHub() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="border-b border-line bg-white">
          <div className="mx-auto max-w-[1120px] px-4 pb-6 pt-9 sm:px-6 sm:pt-12">
            <h1 className="text-[34px] font-bold leading-[1.05] text-ink sm:text-5xl">Jocuri pe ecran</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-700">
              Pentru copiii de 4–8 ani, pe telefonul sau tableta ținute de copil. Jocuri scurte, de câteva minute, fără grabă și fără puncte pierdute.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6" aria-labelledby="jocuri-titlu">
          <h2 id="jocuri-titlu" className="sr-only">Jocurile</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-games>
            {GAMES.map((g) => (
              <li key={g.slug}>
                <Link
                  href={gamePath(g.slug)}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-4 hover:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  data-game={g.slug}
                >
                  <span className="block rounded-xl bg-paper p-3">
                    <GameThumb slug={g.slug} />
                  </span>
                  <span className="mt-4 text-xl font-bold text-ink group-hover:text-brand">{g.title}</span>
                  <span className="mt-1 flex-1 text-[15px] text-slate-600">{g.text}</span>
                  <span className="mt-4 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand">
                    Joacă <span aria-hidden className="ml-1">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <aside className="mt-10 max-w-3xl rounded-2xl bg-brand-soft p-5 sm:p-6" aria-labelledby="adulti-titlu">
            <h2 id="adulti-titlu" className="text-lg font-bold text-ink">Pentru adulți</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
              <li>Nivelul îl alegeți dumneavoastră, înainte de joc; jocul nu se face singur mai greu.</li>
              <li>Fără cont, fără reclame și fără sunet. Nimic nu pleacă de pe dispozitiv: doar nivelul ales și ultimul rezultat rămân în browser.</li>
              <li>După ce pagina s-a deschis, jocul merge și fără internet.</li>
              <li>Câteva minute ajung. Literele de trasat sunt cele de pe fișe, cu aceeași ordine a liniilor.</li>
            </ul>
          </aside>
        </section>
      </main>
      <Footer />
    </div>
  );
}
