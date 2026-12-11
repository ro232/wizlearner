import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { LandingCrumbs } from '@/components/seo/landing-crumbs';
import { CardGrid, LibraryCard } from '@/components/search/library-card';
import { seasonEntries } from '@/lib/catalog/library';
import { SEASONS, SEASON_ROOT, seasonById } from '@/lib/catalog/seasons';
import { breadcrumbJsonLd } from '@/lib/seo/landing';
import { pageMetadata } from '@/lib/seo/metadata';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { LibraryLink } from '@/components/search/library-link';

/**
 * „Fișe de sezon”: one page per season (Crăciun, Mărțișor, Paște, 1 Iunie, școala, toamna) with the
 * sheets picked for it (catalog/seasons.ts), for the people who look for them on Google weeks ahead.
 * Static: the same cards as „Fișe” (/cauta), with their real page 1.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return SEASONS.map((s) => ({ sezon: s.id }));
}

export async function generateMetadata(props: { params: Promise<{ sezon: string }> }): Promise<Metadata> {
  const { sezon } = await props.params;
  const s = seasonById(sezon);
  if (!s) return {};
  return pageMetadata({ title: s.pageTitle, absoluteTitle: true, description: s.description, path: `${SEASON_ROOT}/${s.id}`, type: 'article' });
}

export default async function SeasonPage(props: { params: Promise<{ sezon: string }> }) {
  const { sezon } = await props.params;
  const season = seasonById(sezon);
  if (!season) notFound();
  const cards = seasonEntries(season);
  const others = SEASONS.filter((s) => s.id !== season.id);
  const crumbs = [{ name: PAGE_NAMES['/cauta'], path: '/cauta' }, { name: season.title }];
  const jsonLd = JSON.stringify(breadcrumbJsonLd([{ name: PAGE_NAMES['/cauta'], path: '/cauta' }, { name: season.h1, path: `${SEASON_ROOT}/${season.id}` }]));

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-8">
            <LandingCrumbs items={crumbs} />
            <h1 className="mt-4 text-4xl sm:text-5xl font-bold leading-tight text-ink">{season.h1}</h1>
            <p className="mt-4 text-lg sm:text-xl leading-relaxed text-slate-700 max-w-2xl">{season.intro}</p>
            <p className="mt-3 text-sm font-bold text-slate-600">De folosit: {season.when} · {cards.length} fișe</p>
            <LibraryLink filters={{ season: season.id }} className="mt-4" />
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10" aria-labelledby="fisele">
          <h2 id="fisele" className="sr-only">Fișele</h2>
          <CardGrid>
            {cards.map((e) => <LibraryCard key={e.id} entry={e} classes />)}
          </CardGrid>
          <p className="mt-8 text-slate-700 max-w-2xl">
            „Descarcă” îți dă fișa așa cum o vezi. „Personalizează” o deschide în generator, unde schimbi clasa, cuvintele sau pui numele copilului.
          </p>
        </section>

        <section className="py-12 border-t border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
            <h2 className="text-2xl font-bold text-ink">Alte fișe de sezon</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {others.map((s) => (
                <li key={s.id}>
                  <Link href={`${SEASON_ROOT}/${s.id}`} className="inline-flex items-center min-h-11 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-paper">{s.title}</Link>
                </li>
              ))}
            </ul>
            <Link href="/cauta" className="mt-6 inline-flex min-h-11 items-center font-bold text-brand underline decoration-brand/30 underline-offset-4">
              Toate fișele, pe clase și materii <ArrowRight className="w-4 h-4 ml-1" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
