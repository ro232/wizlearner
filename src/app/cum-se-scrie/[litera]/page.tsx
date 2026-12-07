import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { LetterAnimation } from '@/components/letters/letter-animation';
import { HOW_TO_ITEMS, HOW_TO_ROOT, hasHandwriting, howToBySlug, howToMeta, howToPath, howToSentence, nameOf, type HowToItem } from '@/lib/letters/how-to-write';
import { parseLetterParam, weekLetterHref } from '@/lib/curriculum/week-sheets';
import { itemHref } from '@/lib/catalog/item-link';
import { pageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/site';

export const dynamicParams = false;

export function generateStaticParams() {
  return HOW_TO_ITEMS.map((i) => ({ litera: i.slug }));
}

export async function generateMetadata(props: { params: Promise<{ litera: string }> }): Promise<Metadata> {
  const params = await props.params;
  const item = howToBySlug(params.litera);
  if (!item) return {};
  const { title, description } = howToMeta(item);
  return pageMetadata({
    title,
    absoluteTitle: true,
    description,
    path: howToPath(item.slug),
    type: 'article',
  });
}

/** The ready sheet for this letter or digit, when the generator takes it by address. */
function sheetLink(item: HowToItem): { href: string; label: string } | null {
  if (item.kind === 'digit') return { href: itemHref({ category: 'numbers', item: item.char }, 'CP'), label: `Fișă pentru cifra ${item.char}` };
  if (!parseLetterParam(item.char)) return null;
  return { href: weekLetterHref('lectia-literei', 'CP', [item.char]), label: `Fișă pentru litera ${item.char}` };
}

export default async function HowToWritePage(props: { params: Promise<{ litera: string }> }) {
  const params = await props.params;
  const item = howToBySlug(params.litera);
  if (!item) notFound();
  const at = HOW_TO_ITEMS.indexOf(item);
  const prev = HOW_TO_ITEMS[at - 1];
  const next = HOW_TO_ITEMS[at + 1];
  const sheet = sheetLink(item);
  // handwriting (glyphs/cursive.ts, as on the handwriting sheets) for every letter the data has; not
  // for digits. Pending the owner's review of the handwriting animations; no notice here (his choice).
  const handwriting = hasHandwriting(item);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Cum se scrie', item: absoluteUrl(HOW_TO_ROOT) },
      { '@type': 'ListItem', position: 2, name: `Cum se scrie ${nameOf(item)}`, item: absoluteUrl(howToPath(item.slug)) },
    ],
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main>
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pt-10">
          <nav aria-label="Unde ești" className="text-sm font-bold text-slate-600">
            <Link href={HOW_TO_ROOT} className="hover:text-brand underline underline-offset-4">Cum se scrie</Link>
            <span aria-hidden> / </span>
            <span>{item.kind === 'digit' ? item.char : item.chars.join(' ')}</span>
          </nav>
          <h1 className="mt-3 text-[32px] sm:text-5xl font-bold leading-[1.1] text-ink">Cum se scrie {nameOf(item)}</h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-700" data-how-to-sentence>{howToSentence(item)}</p>

          <div className="mt-6 rounded-2xl border border-line bg-paper px-3 py-6 sm:px-6">
            <LetterAnimation char={item.chars} height={240} />
          </div>

          {handwriting && (
            <section id="de-mana" aria-labelledby="de-mana-titlu" className="mt-10 scroll-mt-20" data-how-to-cursive>
              <h2 id="de-mana-titlu" className="text-2xl sm:text-3xl font-bold text-ink">De mână</h2>
              <p className="mt-2 max-w-2xl text-lg text-slate-700" data-how-to-sentence-cursive>{howToSentence(item, 'cursive')}</p>
              <div className="mt-4 rounded-2xl border border-line bg-paper px-3 py-6 sm:px-6">
                <LetterAnimation char={item.chars} script="cursive" height={240} />
              </div>
            </section>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {sheet && (
              <Link href={sheet.href} prefetch={false} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover" data-sheet-link>
                <FileText className="h-5 w-5" aria-hidden /> {sheet.label}
              </Link>
            )}
            <Link href={HOW_TO_ROOT} className="inline-flex min-h-12 items-center rounded-xl border border-line-strong bg-white px-5 font-semibold text-ink hover:bg-paper">
              Toate literele și cifrele
            </Link>
          </div>

          <nav aria-label="Alte litere" className="mt-8 flex flex-wrap justify-between gap-3 border-t border-line pt-5">
            {prev ? (
              <Link href={howToPath(prev.slug)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand hover:underline" rel="prev">
                <ArrowLeft className="h-4 w-4" aria-hidden /> Cum se scrie {nameOf(prev)}
              </Link>
            ) : <span />}
            {next && (
              <Link href={howToPath(next.slug)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand hover:underline" rel="next">
                Cum se scrie {nameOf(next)} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
          </nav>
        </section>
      </main>
      <Footer />
    </div>
  );
}
