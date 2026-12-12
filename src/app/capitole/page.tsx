import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { countOf, fise } from '@/components/worksheet/plural';
import { CHAPTERS_PATH, chapterTree } from '@/lib/catalog/chapters';
import { chapterSlug } from '@/lib/catalog/chapter-list';
import { libraryHref } from '@/lib/catalog/browse';
import { CLASS_SCOPE, SOON_LEVELS_NOTE } from '@/lib/features';
import { pageMetadata } from '@/lib/seo/metadata';
import { LibraryLink } from '@/components/search/library-link';
import { chapterPages } from '@/lib/seo/sheet-pages';

/**
 * „Toate capitolele”: every sheet of the library in its chapter, by subject, then by class (lib/catalog/chapters.ts), each
 * chapter with its number of sheets; a chapter opens (a plain <details>, no script) on the list of its sheets, each a link to
 * the generator with that sheet in that class. Static: computed at build time.
 */
export const metadata: Metadata = pageMetadata({
  title: 'Toate capitolele: fișe pe materii și clase',
  description: `Toate capitolele fișelor de lucru, ${CLASS_SCOPE}: pe materii și clase, cu numărul de fișe al fiecărui capitol și fișele lui.`,
  path: CHAPTERS_PATH,
});

const capitole = (n: number) => countOf(n, 'capitol', 'capitole');
/**
 * The sheets a chapter lists when it opens; a longer chapter ends with a link to all of them in the library (/cauta, with
 * their pictures and „Descarcă”). Keeps the page light (about 700 links in place of 1 500), every chapter still named.
 */
const CHAPTER_SHOWN = 6;

export default function ChaptersPage() {
  const tree = chapterTree();
  // each chapter of a class has its own page too (/capitole/<clasa>/<capitol>): the same ids as chapterTree
  const pageOf = new Map(chapterPages().map((c) => [`${c.subject}-${c.level}-${chapterSlug(c.chapter)}`, c.path]));
  const sheets = tree.reduce((n, s) => n + s.count, 0);
  const chapters = new Set(tree.flatMap((s) => s.classes.flatMap((c) => c.chapters.map((ch) => `${s.id} ${ch.title}`)))).size;
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-6">
            <h1 className="text-[34px] sm:text-6xl font-bold leading-tight text-ink">{PAGE_NAMES[CHAPTERS_PATH]}</h1>
            <p className="mt-2 sm:mt-3 text-base sm:text-xl text-slate-700 max-w-2xl">
              Toate fișele, pe materii și clase: {capitole(chapters)}, fiecare cu numărul lui de fișe. Apasă pe un capitol ca să-i vezi
              fișele; fiecare se deschide în generator, gata de descărcat.
            </p>
            <LibraryLink className="mt-4" />
            {/* phones: one line that scrolls sideways inside itself */}
            <nav aria-label="Materiile" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {tree.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap min-h-11 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-paper">
                  {s.label} <span className="font-normal text-slate-600">{s.count}</span>
                </a>
              ))}
            </nav>
          </div>
        </section>

        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
          <p className="text-sm text-slate-600" data-total={sheets}>
            În total {fise(sheets)} în clase (o fișă potrivită pentru două clase se numără la fiecare dintre ele).
          </p>
          {tree.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`} className="mt-10 first-of-type:mt-6 scroll-mt-20" data-subject={s.id}>
              <h2 id={`h-${s.id}`} className="border-b border-line pb-2 text-2xl sm:text-3xl font-bold text-ink">
                {s.label} <span className="text-base sm:text-lg font-semibold text-slate-500">· {fise(s.count)}</span>
              </h2>
              {s.classes.map((c) => (
                <div key={c.id} id={c.id} className="mt-6 scroll-mt-20" data-class={c.id}>
                  <h3 className="text-lg sm:text-xl font-bold text-ink">
                    {c.label} <span className="text-sm sm:text-base font-semibold text-slate-500">· {capitole(c.chapters.length)}, {fise(c.count)}</span>
                  </h3>
                  <ul className="mt-3 grid gap-2 sm:gap-3 md:grid-cols-2 lg:grid-cols-3 items-start">
                    {c.chapters.map((ch) => (
                      <li key={ch.id} data-chapter={ch.title} data-count={ch.sheets.length}>
                        <details id={ch.id} className="group rounded-xl border border-line bg-white open:border-brand/50 open:bg-brand-soft/20">
                          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 hover:bg-paper [&::-webkit-details-marker]:hidden">
                            <span className="min-w-0 text-[15px] font-bold leading-snug text-ink">{ch.title}</span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded-md bg-paper px-2 py-0.5 text-[13px] font-bold text-ink">{fise(ch.sheets.length)}</span>
                              <ChevronDown className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180" aria-hidden />
                            </span>
                          </summary>
                          <ul className="border-t border-line px-1.5 py-1.5">
                            {pageOf.has(ch.id) && (
                              <li>
                                <Link href={pageOf.get(ch.id)!} prefetch={false} data-chapter-page
                                  className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] font-bold leading-snug text-brand hover:bg-paper hover:underline decoration-brand/40 underline-offset-2">
                                  Pagina capitolului, cu toate fișele
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden />
                                </Link>
                              </li>
                            )}
                            {ch.sheets.slice(0, CHAPTER_SHOWN).map((sh) => (
                              <li key={sh.id}>
                                <Link href={sh.href} prefetch={false} className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] leading-snug text-ink hover:bg-paper hover:underline decoration-brand/40 underline-offset-2">
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-brand" aria-hidden />
                                  <span className="min-w-0">{sh.title}</span>
                                </Link>
                              </li>
                            ))}
                            {ch.sheets.length > CHAPTER_SHOWN && (
                              <li>
                                <Link href={libraryHref({ level: c.level, subject: s.id, chapter: chapterSlug(ch.title) })} prefetch={false} data-chapter-all
                                  className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] font-bold leading-snug text-brand hover:bg-paper hover:underline decoration-brand/40 underline-offset-2">
                                  Toate cele {ch.sheets.length} fișe, în bibliotecă
                                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden />
                                </Link>
                              </li>
                            )}
                          </ul>
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
          <p className="mt-12 text-slate-700">
            Cauți o fișă anume? Vezi <Link href="/cauta" className="font-bold underline">toate fișele, cu filtre</Link>. Pe teme, cu
            explicații: <Link href="/fise-de-lucru" className="font-bold underline">{PAGE_NAMES['/fise-de-lucru'].toLocaleLowerCase('ro')}</Link>.
          </p>
          <p className="mt-3 text-sm text-slate-600">{SOON_LEVELS_NOTE}.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
