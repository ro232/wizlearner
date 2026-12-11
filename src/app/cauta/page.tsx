import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { CatalogSearch } from '@/components/search/catalog-search';
import { sheetCountText } from '@/lib/catalog/count';
import { libraryEntries } from '@/lib/catalog/library';
import { CLASS_SCOPE, SOON_LEVELS_NOTE } from '@/lib/features';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { pageMetadata } from '@/lib/seo/metadata';

/**
 * „Fișe gata făcute”: the library of every sheet of the generator, by class and subject, with a
 * search box, the seasonal sheets first and a real page 1 on every card (catalog-search.tsx). The
 * catalogue is computed here, at build time, and sent to the browser once; searching happens there.
 * A search in the address (?q=…) is not indexed (next.config.mjs), the page itself is.
 */
export const metadata: Metadata = pageMetadata({
  title: 'Fișe gata făcute pe clase și materii, de descărcat',
  absoluteTitle: true,
  description: `Peste ${sheetCountText().replace(/^peste /, '')} gata făcute, ${CLASS_SCOPE}: pe clase și materii, de sezon, cu „Descarcă” și „Personalizează”. Caută după temă sau cod.`,
  path: '/cauta',
});

/** The other catalogue pages: reached from here, not from the main menu (nav-items.ts). */
const MORE = ['/fise-de-lucru', '/capitole', '/programa', '/fise', '/nume', '/caiete', '/planse'] as const;

export default function SearchPage() {
  const entries = libraryEntries();
  const total = sheetCountText();
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-5">
            <h1 className="text-[34px] sm:text-6xl font-bold leading-tight text-ink">{PAGE_NAMES['/cauta']}</h1>
            <p className="mt-2 sm:mt-3 text-base sm:text-xl text-slate-700 max-w-2xl">
              {total.charAt(0).toUpperCase()}{total.slice(1)}, {CLASS_SCOPE}, pe clase și materii. Le descarci așa cum sunt sau le personalizezi în generator.
            </p>
            {/* phones: one line that scrolls sideways inside itself, so the library starts higher */}
            <nav aria-label="Alte feluri de a găsi fișe" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" data-catalog-pages>
              {MORE.map((href) => (
                <Link key={href} href={href} prefetch={false} className="inline-flex shrink-0 items-center whitespace-nowrap min-h-11 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-paper">
                  {PAGE_NAMES[href]}
                </Link>
              ))}
            </nav>
          </div>
        </section>
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <CatalogSearch entries={entries} totalText={total} built={new Date().toISOString().slice(0, 10)} />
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
