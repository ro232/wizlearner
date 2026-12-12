import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { DinPozaApp } from '@/components/din-poza/din-poza-app';
import { DIN_POZA_PATH, dinPozaEnabled } from '@/lib/din-poza/flag';
import { pageMetadata } from '@/lib/seo/metadata';

/** A prototype (src/lib/din-poza): not indexed, out of the menu and the sitemap; „în curând” while the switch is off. */
export const metadata: Metadata = pageMetadata({
  title: 'Fișă din poză',
  description: 'Fotografiezi pagina din manual, tabla sau caietul, iar noi îți arătăm fișele din bibliotecă care exersează același lucru.',
  path: DIN_POZA_PATH,
  noindex: true,
});

export default function DinPozaPage() {
  const on = dinPozaEnabled();
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <div className="max-w-[760px] mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-12">
          <h1 className="text-[32px] sm:text-5xl font-bold leading-tight text-ink">
            Fișă din poză {on && <span className="align-middle rounded-md bg-amber-100 px-2 py-0.5 text-sm font-bold text-amber-900">test</span>}
          </h1>
          {on ? (
            <>
              <p className="mt-2 mb-5 text-base sm:text-lg text-slate-700">
                Fotografiază pagina din manual sau din caiet ori tabla. Îți arătăm fișele din bibliotecă care exersează același lucru, gata de descărcat.
              </p>
              <DinPozaApp />
            </>
          ) : (
            <div className="mt-4 rounded-xl bg-paper px-4 py-4 text-base text-ink" data-din-poza="off">
              <p className="font-bold">În curând.</p>
              <p className="mt-1">Până atunci, caută fișa în <Link href="/cauta" className="font-bold text-brand underline underline-offset-2">bibliotecă</Link>.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
