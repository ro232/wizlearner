import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { GlyphMini } from '@/components/letters/glyph-mini';
import { ScriptChoice } from '@/components/letters/script-switch';
import type { AnimationScript } from '@/lib/glyphs/animation';
import { HOW_TO_DIGITS, HOW_TO_LETTERS, HOW_TO_ROOT, hasHandwriting, howToPath, type HowToItem } from '@/lib/letters/how-to-write';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Cum se scriu literele și cifrele — animații pentru copii',
  absoluteTitle: true,
  description: 'Literele alfabetului, de tipar și de mână, și cifrele 0–9, desenate linie cu linie, în ordinea și pe direcția de pe fișe. Alegi litera și o vezi cum se scrie.',
  path: HOW_TO_ROOT,
});

/** Handwriting letters (the letters the handwriting data has; no digits: the sheets write them in print). */
const CURSIVE_LETTERS = HOW_TO_LETTERS.filter(hasHandwriting);

function Tile({ item, script = 'print' }: { item: HowToItem; script?: AnimationScript }) {
  const cursive = script === 'cursive';
  const name = item.kind === 'digit' ? `cifra ${item.char}` : `${cursive ? 'de mână ' : ''}litera ${item.char}`;
  return (
    <li>
      <Link
        href={cursive ? `${howToPath(item.slug)}#de-mana` : howToPath(item.slug)}
        className="group flex h-full min-h-[112px] flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-white px-2 py-3 hover:border-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        aria-label={`Cum se scrie ${name}`}
        data-how-to={item.slug}
      >
        <GlyphMini chars={item.chars} height={cursive ? 66 : 60} script={script} />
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
              la fel ca pe fișele de trasat. Literele sunt de tipar și de mână.
            </p>
          </div>
        </section>
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8" aria-label="Literele și cifrele">
          <ScriptChoice
            print={
              <>
                <h2 id="litere-titlu" className="mt-6 text-2xl font-bold text-ink">Literele de tipar</h2>
                <ul className="mt-4 grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8" data-how-to-letters>
                  {HOW_TO_LETTERS.map((i) => (
                    <Tile key={i.slug} item={i} />
                  ))}
                </ul>
              </>
            }
            cursive={
              <>
                <h2 id="litere-mana-titlu" className="mt-6 text-2xl font-bold text-ink">Literele de mână</h2>
                <ul className="mt-4 grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8" aria-labelledby="litere-mana-titlu" data-how-to-letters-cursive>
                  {CURSIVE_LETTERS.map((i) => (
                    <Tile key={i.slug} item={i} script="cursive" />
                  ))}
                </ul>
              </>
            }
          />
          <h2 id="cifre-titlu" className="mt-10 text-2xl font-bold text-ink">Cifrele</h2>
          <ul className="mt-4 grid grid-cols-3 gap-2 min-[480px]:grid-cols-5 sm:grid-cols-6 lg:grid-cols-10" aria-labelledby="cifre-titlu" data-how-to-digits>
            {HOW_TO_DIGITS.map((i) => (
              <Tile key={i.slug} item={i} />
            ))}
          </ul>
          <p className="mt-8 text-sm text-slate-600">
            Fișele de trasat cu aceleași litere, de tipar și de mână, sunt în{' '}
            <Link href="/generator" className="font-semibold text-brand underline underline-offset-2">generator</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
