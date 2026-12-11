import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { CatalogSearch } from '@/components/search/catalog-search';
import { sheetCountText } from '@/lib/catalog/count';
import { libraryEntries } from '@/lib/catalog/library';
import { SEASON_ROOT, seasonsInOrder } from '@/lib/catalog/seasons';
import { CLASS_SCOPE, SOON_LEVELS_NOTE } from '@/lib/features';
import { LIBRARY_MORE, PAGE_NAMES } from '@/components/layout/nav-items';
import { pageMetadata } from '@/lib/seo/metadata';

/**
 * „Fișe”: the one library of the site, every sheet of the generator behind a search box and filters (class, subject,
 * chapter, free, seasonal, with answers; catalog-search.tsx). With nothing chosen it lists the chapters; a choice shows
 * the cards, by chapter. The catalogue is computed here, at build time, and sent to the browser once; filtering happens
 * there. An address with a search or a filter (?q=…, ?clasa=…) is not indexed (next.config.mjs), the page itself is.
 */
export const metadata: Metadata = pageMetadata({
  title: 'Fișe gata făcute pe clase și materii, de descărcat',
  absoluteTitle: true,
  description: `Peste ${sheetCountText().replace(/^peste /, '')} gata făcute, ${CLASS_SCOPE}: pe clase, materii și capitole, cu „Descarcă” și „Personalizează”. Caută după temă sau cod.`,
  path: '/cauta',
});

/**
 * A link with filters (/cauta?clasa=I) is answered in the browser, a moment after the static page is drawn: until then
 * the list of chapters (the page as written on the server) is kept out of sight, so it does not flash before the cards.
 */
const WAIT = `if(location.search.length>1){var s=document.createElement('style');s.textContent='#biblioteca:not([data-search-ready]) #cauta-rezultate,#biblioteca:not([data-search-ready]) [data-count]{visibility:hidden}';document.head.appendChild(s)}`;

export default function LibraryPage() {
  const entries = libraryEntries();
  const total = sheetCountText();
  const built = new Date();
  const season = seasonsInOrder(built)[0];
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-10 sm:pb-12">
          <h1 className="text-[34px] sm:text-5xl font-bold leading-tight text-ink">{PAGE_NAMES['/cauta']}</h1>
          <p className="mt-1.5 sm:mt-2 mb-5 text-base sm:text-lg text-slate-700">
            {total.charAt(0).toUpperCase()}{total.slice(1)}, {CLASS_SCOPE}. Alege clasa și materia sau caută după temă.
          </p>
          <script dangerouslySetInnerHTML={{ __html: WAIT }} />
          <CatalogSearch entries={entries} totalText={total} built={built.toISOString().slice(0, 10)} />

          {/* the other catalogue pages: out of the menu and the footer, still one step away for people and for search engines */}
          <nav aria-label="Alte moduri de a răsfoi" className="mt-12 flex flex-wrap items-center gap-x-4 text-sm text-slate-600 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center" data-library-more>
            <span className="w-full pt-2 font-semibold text-slate-700 sm:w-auto sm:pt-0">Alte moduri de a răsfoi:</span>
            {LIBRARY_MORE.map((href) => (
              <Link key={href} href={href} prefetch={false} className="underline underline-offset-2 hover:text-brand">{PAGE_NAMES[href]}</Link>
            ))}
            <Link href={`${SEASON_ROOT}/${season.id}`} prefetch={false} className="underline underline-offset-2 hover:text-brand">Fișe de sezon</Link>
          </nav>
          <p className="mt-2 text-sm text-slate-600">{SOON_LEVELS_NOTE}.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
