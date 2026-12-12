import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Download, PencilLine } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { LandingCrumbs } from '@/components/seo/landing-crumbs';
import { CardGrid, LibraryCard } from '@/components/search/library-card';
import { pageMetadata } from '@/lib/seo/metadata';
import { breadcrumbJsonLd } from '@/lib/seo/landing';
import { levelName, chapterOfSheet, relatedSheets, sheetCompetenceList, sheetPageBySlug, sheetPages } from '@/lib/seo/sheet-pages';
import { CHAPTERS_PATH } from '@/lib/catalog/chapters';
import { CLASSES, downloadHref, entryHref, thumbSrc } from '@/lib/catalog/search';

/**
 * The own page of a sheet of the catalogue (lib/seo/sheet-pages.ts): what it is, for which classes, the codes it prints,
 * its first page, „Descarcă” and „Personalizează” in each class, and the other sheets of its chapter. Static.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return sheetPages().map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const s = sheetPageBySlug(slug);
  if (!s) return {};
  return pageMetadata({ title: s.title, absoluteTitle: true, description: s.description, path: s.path, type: 'article' });
}

const label = (l: string) => CLASSES.find((c) => c.id === l)?.label ?? l;

export default async function SheetPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const s = sheetPageBySlug(slug);
  if (!s) notFound();
  const e = s.entry;
  const chapter = chapterOfSheet(e, s.level);
  const crumbs = [
    { name: 'Toate capitolele', path: CHAPTERS_PATH },
    ...(chapter ? [{ name: `${chapter.chapter}, ${levelName(s.level)}`, path: chapter.path }] : []),
    { name: e.title, path: s.path },
  ];
  const jsonLd = JSON.stringify(breadcrumbJsonLd(crumbs)).replace(/</g, '\\u003c');
  const competences = sheetCompetenceList(e);
  const related = relatedSheets(e, s.level);
  const chapters = e.levels.map((l) => chapterOfSheet(e, l)).filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-14 grid lg:grid-cols-[1fr_auto] gap-8 lg:gap-10 items-start">
            <div className="min-w-0 space-y-5">
              <LandingCrumbs items={[...crumbs.slice(0, -1), { name: e.title }]} />
              <h1 className="text-[32px] sm:text-5xl font-bold leading-tight text-ink break-words">{e.title}</h1>
              {s.intro.map((p) => (
                <p key={p} className="text-lg leading-relaxed text-slate-700 max-w-xl">{p}</p>
              ))}
              <ul className="space-y-3" data-sheet-actions>
                {e.levels.map((l) => (
                  <li key={l} className="flex flex-wrap items-center gap-2">
                    {e.levels.length > 1 && <span className="w-full text-sm font-bold text-slate-600">{label(l)}</span>}
                    <Link href={downloadHref(e, l)} prefetch={false} data-btn="primary" data-action="descarca" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px]">
                      <Download className="w-4 h-4" aria-hidden /> Descarcă PDF<span className="sr-only">, {label(l)}</span>
                    </Link>
                    <Link href={entryHref(e, l)} prefetch={false} data-action="personalizeaza" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-bold text-ink hover:bg-paper">
                      <PencilLine className="w-4 h-4" aria-hidden /> Personalizează<span className="sr-only">, {label(l)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {competences.length > 0 && (
                <div className="max-w-xl">
                  <h2 className="text-lg font-bold text-ink">Ce scrie jos, pe fișă</h2>
                  <ul className="mt-2 space-y-2 text-[15px] leading-relaxed text-slate-700">
                    {competences.map((c) => (
                      <li key={`${c.level} ${c.name}`}>
                        <span className="font-bold text-ink">{e.levels.length > 1 ? `${label(c.level)}, ` : ''}{c.name}:</span> {c.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="desk rounded-2xl border border-line p-5 sm:p-7 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG built with the site (app/miniaturi) */}
              <img
                src={thumbSrc(e, s.level)}
                alt={`Prima pagină a fișei „${e.title}”`}
                width={300}
                height={424}
                data-preview
                className="block h-auto w-full max-w-[300px] rounded-[3px] border border-line bg-white shadow-sm rotate-1"
              />
            </div>
          </div>
        </section>

        <section className="py-12">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
            {related.chapter.length > 0 && (
              <>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink">Din același capitol: {s.chapter}</h2>
                <CardGrid className="mt-5">
                  {related.chapter.map((r) => <LibraryCard key={r.id} entry={r} level={s.level} />)}
                </CardGrid>
              </>
            )}
            {related.subject.length > 0 && (
              <>
                <h2 className="mt-12 text-2xl sm:text-3xl font-bold text-ink">Alte fișe pentru {levelName(s.level)}</h2>
                <CardGrid className="mt-5">
                  {related.subject.map((r) => <LibraryCard key={r.id} entry={r} level={s.level} />)}
                </CardGrid>
              </>
            )}
            <ul className="mt-8 space-y-2" data-chapter-links>
              {chapters.map((c) => (
                <li key={c.path}>
                  <Link href={c.path} className="inline-flex items-center font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
                    Toate fișele din „{c.chapter}”, {levelName(c.level)} <ArrowRight className="w-4 h-4 ml-1" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
