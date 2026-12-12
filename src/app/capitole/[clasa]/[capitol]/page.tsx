import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { LandingCrumbs } from '@/components/seo/landing-crumbs';
import { CardGrid, LibraryCard } from '@/components/search/library-card';
import { fise } from '@/components/worksheet/plural';
import { pageMetadata } from '@/lib/seo/metadata';
import { breadcrumbJsonLd } from '@/lib/seo/landing';
import { chapterPage, chapterPages, levelName } from '@/lib/seo/sheet-pages';
import { CHAPTERS_PATH } from '@/lib/catalog/chapters';
import { SUBJECT_NAMES } from '@/lib/catalog/browse';

/**
 * One chapter in one class (lib/seo/sheet-pages.ts chapterPages): all its sheets as cards, each leading to its own page,
 * and the other chapters of the subject in that class. Static.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return chapterPages().map((c) => {
    const [, , clasa, capitol] = c.path.split('/');
    return { clasa, capitol };
  });
}

export async function generateMetadata(props: { params: Promise<{ clasa: string; capitol: string }> }): Promise<Metadata> {
  const { clasa, capitol } = await props.params;
  const c = chapterPage(clasa, capitol);
  if (!c) return {};
  return pageMetadata({ title: c.title, absoluteTitle: true, description: c.description, path: c.path });
}

export default async function ChapterPage(props: { params: Promise<{ clasa: string; capitol: string }> }) {
  const { clasa, capitol } = await props.params;
  const c = chapterPage(clasa, capitol);
  if (!c) notFound();
  const subject = SUBJECT_NAMES[c.subject];
  const crumbs = [
    { name: 'Toate capitolele', path: CHAPTERS_PATH },
    { name: `${subject}, ${levelName(c.level)}`, path: `${CHAPTERS_PATH}#${c.subject}-${c.level}` },
    { name: c.chapter, path: c.path },
  ];
  const jsonLd = JSON.stringify(breadcrumbJsonLd(crumbs)).replace(/</g, '\\u003c');
  const siblings = chapterPages().filter((x) => x.level === c.level && x.subject === c.subject && x.path !== c.path);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-4">
            <LandingCrumbs items={[...crumbs.slice(0, -1), { name: c.chapter }]} />
            <h1 className="text-[32px] sm:text-5xl font-bold leading-tight text-ink max-w-3xl">{c.h1}</h1>
            <p className="text-lg text-slate-700 max-w-2xl">
              {c.entries.length === 1 ? 'O fișă' : fise(c.entries.length)} de lucru la {subject.toLocaleLowerCase('ro')}, pentru {levelName(c.level)}. Apasă pe o fișă ca să vezi ce
              exersează și ce cod tipărește, sau descarc-o direct ca PDF.
            </p>
          </div>
        </section>
        <section className="py-10">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
            <CardGrid>
              {c.entries.map((e) => <LibraryCard key={e.id} entry={e} level={c.level} />)}
            </CardGrid>
            {siblings.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl sm:text-3xl font-bold text-ink">Alte capitole: {subject.toLocaleLowerCase('ro')}, {levelName(c.level)}</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-chapter-links>
                  {siblings.map((x) => (
                    <li key={x.path}>
                      <Link href={x.path} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-2 font-bold text-ink hover:bg-paper">
                        <span className="min-w-0">{x.chapter}</span>
                        <span className="shrink-0 rounded-md bg-paper px-2 py-0.5 text-[13px]">{fise(x.entries.length)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link href={CHAPTERS_PATH} className="mt-8 inline-flex items-center font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
              Toate capitolele <ArrowRight className="w-4 h-4 ml-1" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
