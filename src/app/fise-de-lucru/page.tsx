import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { pageMetadata } from '@/lib/seo/metadata';
import { LIVE_LANDING_CLASSES, LANDING_INDEX } from '@/lib/seo/landing';
import { SOON_LEVELS_NOTE } from '@/lib/features';
import { LibraryLink } from '@/components/search/library-link';

export const metadata: Metadata = pageMetadata({ title: LANDING_INDEX.title, absoluteTitle: true, description: LANDING_INDEX.description, path: LANDING_INDEX.path });

export default function LandingIndexPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <h1 className="text-4xl sm:text-6xl font-bold leading-tight text-ink max-w-3xl">Fișe de lucru pe clase și teme</h1>
            <p className="mt-4 text-lg sm:text-xl text-slate-700 max-w-2xl">
              Alegi clasa și tema, citești ce exersează copilul și deschizi fișa în generator. Pe fiecare fișă se tipărește competența
              din programă, ca s-o pui direct în portofoliu.
            </p>
            <p className="mt-3 text-sm text-slate-700">
              Cauți o singură literă sau cifră? Vezi <Link href="/fise" className="font-bold underline">fișele gratuite</Link>. Vrei
              fișele pe competențe? Vezi <Link href="/programa" className="font-bold underline">Fișe pe programă</Link>. Toate
              fișele, pe capitole: <Link href="/capitole" className="font-bold underline">toate capitolele</Link>.
            </p>
            <LibraryLink className="mt-5" />
          </div>
        </section>

        {LIVE_LANDING_CLASSES.map((c) => (
          <section key={c.cls.slug} className="py-10 border-b border-line" aria-labelledby={`clasa-${c.cls.slug}`}>
            <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 id={`clasa-${c.cls.slug}`} className="text-2xl sm:text-3xl font-bold text-ink">{c.cls.title}</h2>
                <Link href={c.path} className="inline-flex items-center font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
                  {c.h1} <ArrowRight className="w-4 h-4 ml-1" aria-hidden />
                </Link>
              </div>
              {c.groups.map((g) => (
                <div key={g.area} className="mt-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">{g.title}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {g.pages.map((p) => (
                      <li key={p.path}>
                        <Link href={p.path} prefetch={false} className="inline-flex items-center min-h-10 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-pencil">
                          {p.topic.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 text-sm text-slate-600">{SOON_LEVELS_NOTE}.</p>
      </main>
      <Footer />
    </div>
  );
}
