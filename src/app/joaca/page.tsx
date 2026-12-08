import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { GameThumb } from '@/components/games/thumbs';
import { GAME_GROUPS, GAMES_ROOT, gamePath, gamesOf } from '@/lib/games/catalog';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Jocuri pe ecran pentru copii de 4–8 ani',
  description: 'Jocuri calme pe telefon sau tabletă: litere, cuvinte, silabe, rime, memorie, propoziții, ceasul și sudoku cu poze. Fără cont și fără reclame.',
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

        <div className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6" data-games>
          {GAME_GROUPS.map((group, gi) => (
            <section key={group.id} className={gi ? 'mt-10' : undefined} aria-labelledby={`grup-${group.id}`} data-group={group.id}>
              <h2 id={`grup-${group.id}`} className="text-2xl font-bold text-ink">
                {group.title}
              </h2>
              <p className="mt-1 text-[15px] text-slate-600">{group.text}</p>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                {gamesOf(group.id).map((g) => (
                  <li key={g.slug}>
                    {/* on a phone a row (small picture beside the text), so eleven games are not a long scroll */}
                    <Link
                      href={gamePath(g.slug)}
                      className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-white p-3 hover:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:flex-col sm:items-stretch sm:gap-0 sm:p-4"
                      data-game={g.slug}
                    >
                      <span className="block w-[116px] shrink-0 rounded-xl bg-paper p-2 sm:w-auto sm:p-3">
                        <GameThumb slug={g.slug} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col self-stretch sm:mt-4">
                        <span className="text-lg font-bold leading-snug text-ink group-hover:text-brand sm:text-xl">{g.title}</span>
                        <span className="mt-1 flex-1 text-[15px] text-slate-600">{g.text}</span>
                        <span className="mt-2 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand sm:mt-4">
                          Joacă <span aria-hidden className="ml-1">→</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <aside className="mt-12 max-w-3xl rounded-2xl bg-brand-soft p-5 sm:p-6" aria-labelledby="adulti-titlu">
            <h2 id="adulti-titlu" className="text-lg font-bold text-ink">Pentru adulți</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-slate-700">
              <li>Nivelul îl alegeți dumneavoastră, înainte de joc; jocul nu se face singur mai greu.</li>
              <li>Fără cont, fără reclame și fără sunet. Nimic nu pleacă de pe dispozitiv: doar nivelul ales, ultimul rezultat și ce a apărut în ultimele runde (ca următoarea să fie alta) rămân în browser.</li>
              <li>După ce pagina s-a deschis, jocul merge și fără internet.</li>
              <li>Câteva minute ajung. Literele de trasat sunt cele de pe fișe, cu aceeași ordine a liniilor; despărțirea în silabe urmează DOOM 3, ca pe fișe.</li>
            </ul>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
