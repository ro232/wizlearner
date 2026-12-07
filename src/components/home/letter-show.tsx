'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { AnimationScript } from '@/lib/glyphs/animation';
import { HOW_TO_ROOT, howToPath, howToSlugFor } from '@/lib/letters/slugs';
import { ScriptToggle } from '@/components/letters/script-switch';
import { firstShownLetter, type HomeWeekData } from './home-week';
import { useSchoolToday } from './use-school-week';

// the glyphs and the animation are fetched only when the section comes near the screen
const LetterAnimation = dynamic(() => import('@/components/letters/letter-animation').then((m) => m.LetterAnimation), { ssr: false });

/** What is shown when the week has no letter of its own (the first two weeks, a week of letter groups, summer). */
const FALLBACK = 'A';
/** Height of the lines, px. */
const LINES_H = 176;

/**
 * „Vezi cum se scrie fiecare literă”: one letter writing itself, stroke by stroke, with the very
 * animation of /cum-se-scrie. The letter is the first one of this week at clasa pregătitoare (the
 * plan of /saptamana), „A” when the week has none. It plays once when it comes into view
 * (LetterAnimation does that itself). The box keeps its size from the server on, so the page does
 * not move when the animation arrives.
 */
export function LetterShow({ data }: { data: HomeWeekData }) {
  const today = useSchoolToday();
  const [script, setScript] = useState<AnimationScript>('print');
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setNear(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setNear(true);
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ofWeek = today && today.shown ? firstShownLetter(data.weeks[today.shown - 1]?.CP ?? []) : undefined;
  // not chosen until today's week is known: the letter never changes under the reader's eyes
  const letter = today === null ? null : ofWeek ?? FALLBACK;
  const slug = letter ? howToSlugFor(letter) : undefined;
  const note = !ofWeek || !today ? null : today.vacation ? 'prima literă de după vacanță, la clasa pregătitoare' : 'litera săptămânii la clasa pregătitoare';

  return (
    <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 sm:py-[72px]" aria-labelledby="litera-titlu" data-letter-show={letter ?? undefined}>
      <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="min-w-0">
          <h2 id="litera-titlu" className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.02em] text-ink [text-wrap:balance]">Vezi cum se scrie fiecare literă</h2>
          <p className="mt-3 max-w-[480px] text-base sm:text-lg leading-relaxed text-slate-600">
            Linie cu linie, în ordinea și în direcția de pe fișe. Literele mari și mici, de tipar și de mână, și cifrele.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
            <Link href={HOW_TO_ROOT} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              Toate literele <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
            {slug && letter && (
              <Link href={script === 'cursive' ? `${howToPath(slug)}#de-mana` : howToPath(slug)} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline">
                Pagina literei {letter}
              </Link>
            )}
          </div>
        </div>

        <div ref={box} className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <p className="min-h-[44px] min-w-0">
              <span className="block text-lg font-bold leading-snug text-ink">{letter ? `Litera ${letter}` : ' '}</span>
              <span className="block text-sm leading-snug text-slate-600">{note ?? ' '}</span>
            </p>
            <ScriptToggle value={script} onChange={setScript} />
          </div>
          {/* the picture, the line under it and the buttons: the same room before and after they load */}
          <div className="mt-4 min-h-[292px]">
            {near && letter && <LetterAnimation key={`${letter}-${script}`} char={[letter, letter.toLocaleLowerCase('ro')]} script={script} height={LINES_H} controls="replay" />}
          </div>
        </div>
      </div>
    </section>
  );
}
