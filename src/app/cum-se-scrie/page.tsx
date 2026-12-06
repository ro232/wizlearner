import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { GlyphMini } from '@/components/letters/glyph-mini';
import { HOW_TO_DIGITS, HOW_TO_LETTERS, HOW_TO_ROOT, howToPath, type HowToItem } from '@/lib/letters/how-to-write';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cum se scriu literele și cifrele — animații pentru copii',
  absoluteTitle: true,
  description: 'Literele de tipar ale alfabetului și cifrele 0–9, desenate linie cu linie, în ordinea și pe direcția de pe fișe. Alegi litera și o vezi cum se scrie.',
  path: HOW_TO_ROOT,
});

function Tile({ item }: { item: HowToItem }) {
  const name = item.kind === 'digit' ? `cifra ${item.char}` : `litera ${item.char}`;
  return (
    <li>
      <Link
        href={howToPath(item.slug)}
        className="group flex h-full min-h-[112px] flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-white px-2 py-3 hover:border-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        aria-label={`Cum se scrie ${name}`}
        data-how-to={item.slug}
      >
        <GlyphMini chars={item.chars} height={60} />
        <span className="text-sm font-bold text-ink group-hover:text-brand" aria-hidden>
          {item.chars.join(' ')}
        </span>
      </Link>
    </li>
  );
}

export default function HowToWriteIndex() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-9 pb-6 sm:pt-12">
            <h1 className="text-[34px] sm:text-5xl font-bold leading-[1.05] text-ink">Cum se scrie litera?</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-700">
              Atinge o literă sau o cifră și o vezi desenată linie cu linie: de unde începe fiecare linie, încotro merge și în ce ordine,
              la fel ca pe fișele de trasat.
            </p>
          </div>
        </section>
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8" aria-labelledby="litere-titlu">
          <h2 id="litere-titlu" className="text-2xl font-bold text-ink">Literele de tipar</h2>
          <ul className="mt-4 grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8" data-how-to-letters>
            {HOW_TO_LETTERS.map((i) => (
              <Tile key={i.slug} item={i} />
            ))}
          </ul>
          <h2 id="cifre-titlu" className="mt-10 text-2xl font-bold text-ink">Cifrele</h2>
          <ul className="mt-4 grid grid-cols-3 gap-2 min-[480px]:grid-cols-5 sm:grid-cols-6 lg:grid-cols-10" aria-labelledby="cifre-titlu" data-how-to-digits>
            {HOW_TO_DIGITS.map((i) => (
              <Tile key={i.slug} item={i} />
            ))}
          </ul>
          <p className="mt-8 text-sm text-slate-600">
            Deocamdată aici sunt literele de tipar. Fișele de trasat cu aceleași litere sunt în{' '}
            <Link href="/generator" className="font-semibold text-brand underline underline-offset-2">generator</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
