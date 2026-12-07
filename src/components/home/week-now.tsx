'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { LetterPlan } from '@/lib/calendar';
import { HOW_TO_ROOT } from '@/lib/letters/slugs';
import { firstShownLetter, howToHref, lessonHref, lettersText, type HomeWeekData } from './home-week';
import { useSchoolToday } from './use-school-week';

/**
 * „Săptămâna asta la școală”, right under the hero: the letters of this week of courses at clasa
 * pregătitoare and at clasa I (the plan of /saptamana), each with the letter's lesson sheet and its
 * „Cum se scrie” page. Today's week is worked out in the browser; the server sends the same two
 * cards as a still skeleton of the same size, so nothing moves when the letters arrive.
 * In a vacation: when courses start again and the letters of that first week.
 */
const CLASSES: { plan: LetterPlan; label: string }[] = [
  { plan: 'CP', label: 'Clasa pregătitoare' },
  { plan: 'I', label: 'Clasa I' },
];

const INTRO = 'Literele săptămânii, în ordinea din abecedar. Planul e orientativ.';

const btn = 'inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center whitespace-nowrap rounded-xl px-3 text-sm min-[390px]:px-4 min-[390px]:text-[15px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
const btnSoft = `${btn} bg-brand-soft text-brand hover:bg-blue-100`;
const btnLine = `${btn} border border-line-strong bg-white text-ink hover:bg-paper`;
const bone = 'rounded-lg bg-slate-100 motion-safe:animate-pulse';

export function WeekNow({ data }: { data: HomeWeekData }) {
  const today = useSchoolToday();
  const row = today && today.shown ? data.weeks[today.shown - 1] : undefined;
  const upcoming = !!(today && row && !today.vacation && today.iso < row.first);
  // the year has ended (or the calendar could not be read): no cards, the plan's page says the rest
  const none = today === false || (today !== null && !row);

  const intro = today && today.vacation
    ? today.reopens
      ? `${today.vacation.name} — școala reîncepe ${today.reopens}. Atunci urmează:`
      : 'Anul școlar s-a încheiat.'
    : INTRO;

  return (
    <section className="border-y border-line bg-paper" aria-labelledby="saptamana-titlu" data-week-now={today === null ? 'loading' : today && today.shown ? today.shown : 'none'}>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="saptamana-titlu" className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.02em] text-ink">Săptămâna asta la școală</h2>
          <Link href="/saptamana" className="hidden sm:inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline">
            Tot planul pe săptămâni <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
        <p className="mt-2 text-base sm:text-lg text-slate-600" data-week-intro>{intro}</p>

        {none ? (
          <p className="mt-8 rounded-2xl border border-line bg-white p-5 sm:p-6 text-slate-700 sm:min-h-[150px]">
            Literele fiecărei săptămâni de cursuri, cu fișele lor, sunt în planul pe săptămâni.
          </p>
        ) : (
          <ul className="mt-8 grid gap-4 md:grid-cols-2 md:gap-5">
            {CLASSES.map(({ plan, label }) => {
              const letters = row?.[plan] ?? [];
              const first = letters[0];
              const shown = firstShownLetter(letters);
              return (
                <li key={plan} className="flex flex-col rounded-2xl border border-line bg-white p-5 sm:p-6" data-week-class={plan} aria-busy={!row}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                    <h3 className="text-base font-semibold text-ink">{label}</h3>
                    {row ? (
                      <p className="text-sm text-slate-600" data-week-dates>
                        {upcoming && 'săptămâna care vine, '}
                        {row.label}
                      </p>
                    ) : (
                      <span className={`${bone} h-4 w-28`} aria-hidden />
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
                    <div className="flex h-11 items-center">
                      {!row ? (
                        <span className={`${bone} h-10 w-32`} aria-hidden />
                      ) : first ? (
                        <p className="text-[40px] font-bold leading-none tracking-[-0.02em] text-ink" data-week-letters>
                          <span className="sr-only">{lettersText(letters)}</span>
                          {letters.map((l, i) => (
                            <span key={l} aria-hidden>
                              {i > 0 && <span className="mx-2.5 text-xl font-medium tracking-normal text-slate-400">{i === letters.length - 1 ? 'și' : ','}</span>}
                              {l}
                            </span>
                          ))}
                        </p>
                      ) : (
                        <p className="text-2xl font-bold leading-tight text-ink" data-week-letters>Numele și creionul</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 max-sm:w-full">
                      {!row ? (
                        <>
                          <span className={`${bone} h-11 flex-1 sm:flex-none sm:w-36 rounded-xl`} aria-hidden />
                          <span className={`${bone} h-11 flex-1 sm:flex-none sm:w-40 rounded-xl`} aria-hidden />
                        </>
                      ) : first ? (
                        <>
                          <Link href={lessonHref(data.lessonBase[plan], first)} prefetch={false} className={btnSoft} data-week-sheet>
                            {[...first].length > 1 ? `Fișa grupului ${first}` : `Fișa literei ${first}`}
                          </Link>
                          <Link href={howToHref(letters)} className={btnLine} aria-label={shown ? `Vezi cum se scrie litera ${shown}` : 'Vezi cum se scriu literele'} data-week-how>
                            Vezi cum se scrie
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link href="/nume" className={btnSoft} data-week-sheet>Fișa cu numele</Link>
                          <Link href={HOW_TO_ROOT} className={btnLine} data-week-how>Vezi cum se scriu literele</Link>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/saptamana" className="mt-4 sm:hidden inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline">
          Tot planul pe săptămâni <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
