import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { CatalogSearch } from '@/components/search/catalog-search';
import { liveCatalog, sheetCountText } from '@/lib/catalog/count';
import { CLASS_SCOPE, SOON_LEVELS_NOTE } from '@/lib/features';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { pageMetadata } from '@/lib/seo/metadata';

/**
 * „Caută fișe”: every sheet of the generator, with a search box and filters. The catalogue is
 * computed here, at build time, and sent to the browser once; searching happens there.
 * A search in the address (?q=…) is not indexed (next.config.mjs), the page itself is.
 */
export const metadata: Metadata = pageMetadata({
  title: 'Fișe gata făcute: caută după temă, clasă și competență',
  absoluteTitle: true,
  description: `Caută printre ${sheetCountText()} gata făcute, ${CLASS_SCOPE}: după cuvânt, clasă, materie sau codul competenței din programă.`,
  path: '/cauta',
});

/** The other catalogue pages: reached from here, not from the main menu (nav-items.ts). */
const MORE = ['/fise-de-lucru', '/programa', '/fise', '/nume', '/caiete', '/planse'] as const;

export default function SearchPage() {
  const entries = liveCatalog();
  const total = sheetCountText();
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-2">
            <h1 className="text-4xl sm:text-6xl font-bold leading-tight text-ink">{PAGE_NAMES['/cauta']}</h1>
            <p className="mt-3 text-lg sm:text-xl text-slate-700 max-w-2xl">
              {total.charAt(0).toUpperCase()}{total.slice(1)}, {CLASS_SCOPE}. Scrie ce cauți (o temă, un cuvânt de pe fișă, codul unei
              competențe, „cum se scrie m”) sau alege clasa și materia.
            </p>
            <nav aria-label="Alte feluri de a găsi fișe" className="mt-5 flex flex-wrap gap-2" data-catalog-pages>
              {MORE.map((href) => (
                <Link key={href} href={href} className="inline-flex items-center min-h-10 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-paper">
                  {PAGE_NAMES[href]}
                </Link>
              ))}
            </nav>
          </div>
        </section>
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <CatalogSearch entries={entries} totalText={total} />
          <p className="mt-12 text-slate-700">
            Vrei să vezi fișele pe competențe? Mergi la <Link href="/programa" className="font-bold underline">{PAGE_NAMES['/programa'].toLocaleLowerCase('ro')}</Link>. Pe teme, cu explicații:{' '}
            <Link href="/fise-de-lucru" className="font-bold underline">{PAGE_NAMES['/fise-de-lucru'].toLocaleLowerCase('ro')}</Link>.
          </p>
          <p className="mt-3 text-sm text-slate-600">{SOON_LEVELS_NOTE}.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
