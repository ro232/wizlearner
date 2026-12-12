import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { SheetActions } from '@/components/seo/sheet-actions';
import { KIND_TITLES, SEO_SHEETS, relatedSheets, seoSheetBySlug } from '@/lib/seo/catalog';
import { absoluteUrl } from '@/lib/seo/site';
import { seoEntry } from '@/lib/catalog/library';
import { CardGrid, LibraryCard } from '@/components/search/library-card';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamicParams = false;

export function generateStaticParams() {
  return SEO_SHEETS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const s = seoSheetBySlug(params.slug);
  if (!s) return {};
  return pageMetadata({ title: s.title, absoluteTitle: true, description: s.description, path: `/fise/${s.slug}`, type: 'article' });
}

const PERKS = ['Liniatură ca în caietul de școală', 'Ordinea liniilor, puncte de start și săgeți', 'O pagină A4, gata de printat'];

export default async function SeoSheetPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const s = seoSheetBySlug(params.slug);
  if (!s) notFound();
  const related = relatedSheets(s.slug, 8);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Fișe gratuite', item: absoluteUrl('/fise') },
      { '@type': 'ListItem', position: 2, name: s.label, item: absoluteUrl(`/fise/${s.slug}`) },
    ],
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid lg:grid-cols-[1fr_auto] gap-10 items-start">
            <div className="space-y-6">
              <nav aria-label="Unde ești" className="text-sm font-bold text-slate-600">
                <Link href="/fise" className="hover:text-brand underline underline-offset-4">Fișe gratuite</Link>
                <span aria-hidden> / </span>
                <span>{KIND_TITLES[s.kind]}</span>
              </nav>
              <h1 className="text-4xl sm:text-5xl font-bold leading-tight text-ink">{s.h1}</h1>
              {s.intro.map((p) => (
                <p key={p} className="text-lg leading-relaxed text-slate-700 max-w-xl">{p}</p>
              ))}
              <ul className="space-y-2">
                {PERKS.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-slate-800 font-semibold">
                    <Check className="w-4 h-4 text-pen shrink-0" aria-hidden /> {p}
                  </li>
                ))}
              </ul>
              <SheetActions sheet={{ slug: s.slug, label: s.label, kind: s.kind, config: s.config }} />
              <p className="text-sm text-slate-600">Fără cont, fără card. În generator poți pune numele copilului și alte litere.</p>
            </div>
            <div className="desk rounded-2xl border border-line p-5 sm:p-7 flex justify-center">
              <div className="rotate-1">
                {/* page 1, the page the button gives, as a static SVG built with the site (fisa.svg): no sheet engine in the page */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/fise/${s.slug}/fisa.svg`}
                  alt={`Prima pagină a fișei „${s.label}”`}
                  width={340}
                  height={481}
                  decoding="async"
                  fetchPriority="high"
                  className="block w-[340px] max-w-full h-auto bg-white rounded-[3px] shadow-xl"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-14">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
            <h2 className="text-3xl font-bold text-ink">Fișe asemănătoare</h2>
            <CardGrid className="mt-6">
              {related.map((r) => <LibraryCard key={r.slug} entry={seoEntry(r)} classes />)}
            </CardGrid>
            <Link href="/fise" className="mt-6 inline-flex items-center font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
              Toate fișele <ArrowRight className="w-4 h-4 ml-1" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
