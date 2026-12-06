'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Users } from 'lucide-react';
import { isoDay, letterPlanFor, vacationNow, weekOfSchoolYear, type LetterPlan, type Vacation } from '@/lib/calendar';
import { dayLabel, rangeLabel, weekdayName } from '@/lib/planning/calendar';
import type { WeekSheetLink } from '@/lib/curriculum/week-sheets';
import { loadGroupDraft } from '@/lib/saved-groups';
import { stageLevel, useRoleStore } from '@/stores/role-store';
import { howToSlugFor } from '@/lib/letters/slugs';
import { LetterDialog } from '@/components/letters/letter-dialog';

export interface PlanRow {
  week: number;
  label: string;
  first: string;
  last: string;
  letters: string[];
  theme: string;
  icon: string;
  holidays: string[];
  short: boolean;
  links: WeekSheetLink[];
}

export interface VacationRow {
  afterWeek: number;
  name: string;
  label: string;
}

const STORAGE_KEY = 'liniatura-saptamana-clasa';

const PLANS: { id: LetterPlan; label: string; hint: string }[] = [
  { id: 'CP', label: 'Clasa pregătitoare', hint: 'și grădiniță' },
  { id: 'I', label: 'Clasa I', hint: 'cu grupurile de litere' },
];

const isPlan = (v: unknown): v is LetterPlan => v === 'CP' || v === 'I';

function readSaved(): LetterPlan | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return isPlan(v) ? v : null;
  } catch {
    return null;
  }
}

function writeSaved(plan: LetterPlan) {
  try {
    window.localStorage.setItem(STORAGE_KEY, plan);
  } catch {
    // a private window: the choice simply is not remembered
  }
}

/** „Vacanța de iarnă. Școala reîncepe luni, 11 ianuarie.” */
function vacationText(v: Vacation): string {
  const span = v.from && v.to ? ` (${rangeLabel(v.from, v.to)})` : '';
  if (!v.reopens) return `${v.name}${span}. Anul școlar s-a încheiat.`;
  return `${v.name}${span}. Școala reîncepe ${weekdayName(v.reopens)}, ${dayLabel(v.reopens)}.`;
}

/** „M” → „Mm” (the capital and the small letter, as the textbook names the letter); a group stays „ce”. */
const shownLetter = (l: string) => ([...l].length === 1 ? `${l}${l.toLocaleLowerCase('ro')}` : l);

/**
 * „Litera săptămânii”: today's week (worked out in the browser: the page is built once, before the
 * day it is read on), its letters and ready sheets, and the whole year under it.
 */
export function WeekPlan({ plans, vacations, total }: { plans: Record<LetterPlan, PlanRow[]>; vacations: VacationRow[]; total: number }) {
  const [plan, setPlan] = useState<LetterPlan>('CP');
  const [today, setToday] = useState<{ iso: string; week: number | null; vacation: Vacation | null } | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const childStage = useRoleStore((s) => s.childStage);
  const roleHydrated = useRoleStore((s) => s.hydrated);

  useEffect(() => {
    const now = new Date();
    setToday({ iso: isoDay(now), week: weekOfSchoolYear(now), vacation: vacationNow(now) });
  }, []);

  // the class: chosen here before; else the class of the group on /grupa; else the parent's child
  useEffect(() => {
    if (!roleHydrated) return;
    const saved = readSaved();
    if (saved) return setPlan(saved);
    const level = loadGroupDraft()?.curriculumLevel ?? stageLevel(childStage) ?? undefined;
    if (level) setPlan(letterPlanFor(level));
  }, [roleHydrated, childStage]);

  const choose = (p: LetterPlan) => {
    setPlan(p);
    writeSaved(p);
  };

  const year = plans[plan];
  const shownWeek = today ? today.week ?? today.vacation?.nextWeek ?? null : null;
  const row = shownWeek ? year[shownWeek - 1] : null;
  const upcoming = !!(row && today && today.iso < row.first);

  return (
    <>
      <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-6 pb-10" aria-labelledby="acum-titlu">
        <div role="group" aria-label="Clasa" className="inline-flex flex-wrap gap-2 rounded-2xl border border-line bg-paper p-1.5">
          {PLANS.map((p) => (
            <button key={p.id} type="button" aria-pressed={plan === p.id} onClick={() => choose(p.id)} data-plan={p.id}
              className={`min-h-11 rounded-xl px-4 text-left font-bold transition-colors ${plan === p.id ? 'bg-brand text-white' : 'bg-transparent text-ink hover:bg-white'}`}>
              {p.label} <span className={`text-sm font-semibold ${plan === p.id ? 'text-white/85' : 'text-slate-600'}`}>{p.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-7 min-h-[260px]" data-week-now>
          {!today ? (
            <p className="text-sm text-slate-600" data-loading>Se încarcă săptămâna de azi…</p>
          ) : (
            <>
              {today.vacation && (
                <p className="mb-4 rounded-xl bg-brand-soft px-4 py-3 font-semibold text-ink" data-vacation>
                  Acum e vacanță: {vacationText(today.vacation)}
                </p>
              )}
              {row ? (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                  <div className="min-w-0">
                    <h2 id="acum-titlu" className="flex flex-wrap items-center gap-x-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                      <CalendarDays className="w-4 h-4" aria-hidden />
                      {today.vacation ? 'După vacanță' : upcoming ? 'Săptămâna care vine' : 'Săptămâna aceasta'}
                    </h2>
                    <p className="mt-1 text-lg font-semibold text-ink" data-week-label>
                      Săptămâna {row.week} din {total} · {row.label}
                    </p>
                    {row.letters.length ? (
                      <>
                        <p className="mt-4 flex flex-wrap items-end gap-3" aria-label={`Literele săptămânii: ${row.letters.map(shownLetter).join(', ')}`} data-week-letters>
                          {row.letters.map((l) =>
                            howToSlugFor(l) ? (
                              // a letter opens its animation: how it is written, stroke by stroke
                              <button key={l} type="button" onClick={() => setOpened(l)} aria-label={`Cum se scrie litera ${l}`} data-week-letter={l}
                                className="inline-flex min-w-[88px] h-[104px] items-center justify-center rounded-2xl border border-line bg-paper px-4 text-[64px] font-bold leading-none text-brand hover:border-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                                <span aria-hidden>{shownLetter(l)}</span>
                              </button>
                            ) : (
                              <span key={l} className="inline-flex min-w-[88px] h-[104px] items-center justify-center rounded-2xl border border-line bg-paper px-4 text-[64px] font-bold leading-none text-brand" aria-hidden>
                                {shownLetter(l)}
                              </span>
                            ),
                          )}
                        </p>
                        {row.letters.some((l) => howToSlugFor(l)) && <p className="mt-2 text-sm text-slate-600">Atinge litera ca să vezi cum se scrie.</p>}
                      </>
                    ) : (
                      <p className="mt-4 text-2xl font-bold text-ink" data-week-letters>Numele copilului și creionul</p>
                    )}
                    <p className="mt-4 text-slate-700">
                      Tema: <span className="font-semibold text-ink">{row.icon} {row.theme}</span>
                    </p>
                    {row.holidays.length > 0 && <p className="mt-1 text-sm text-slate-600">Liber: {row.holidays.join(', ')}.</p>}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-sans text-sm font-bold uppercase tracking-wider text-slate-700">Fișe gata făcute</h3>
                    <ul className="mt-3 grid gap-2" data-week-sheets>
                      {row.links.map((s) => (
                        <li key={s.href}>
                          <Link href={s.href} prefetch={false} className="group flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 hover:border-line-strong hover:bg-paper">
                            <span className="min-w-0">
                              <span className="block font-bold text-ink group-hover:text-brand">{s.title}</span>
                              <span className="block text-sm text-slate-600">{s.text}</span>
                            </span>
                            <ArrowRight className="w-4 h-4 shrink-0 text-brand" aria-hidden />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/grupa?saptamana=${row.week}&clasa=${plan}`} prefetch={false}
                      className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-semibold text-white hover:bg-brand-hover">
                      <Users className="w-4 h-4" aria-hidden /> Fișe pentru toată grupa, cu numele copiilor
                    </Link>
                  </div>
                </div>
              ) : (
                <h2 id="acum-titlu" className="text-lg font-semibold text-ink">Nu mai sunt săptămâni de cursuri în anul școlar 2026–2027.</h2>
              )}
            </>
          )}
        </div>
        <LetterDialog letter={opened} onClose={() => setOpened(null)} />
      </section>

      <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-14" aria-labelledby="an-titlu">
        <h2 id="an-titlu" className="text-2xl sm:text-[28px] font-bold leading-tight text-ink">Tot anul</h2>
        <p className="mt-2 text-slate-700">
          {PLANS.find((p) => p.id === plan)!.label}: în primele două săptămâni, numele copilului și creionul; apoi literele, în ordinea
          din abecedar; după ultima literă, aceleași săptămâni încă o dată, pentru exercițiu.
        </p>
        <div className="mt-4 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-sm" data-year>
            <thead className="bg-paper text-xs font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th scope="col" className="px-3 py-2.5 w-14">Săpt.</th>
                <th scope="col" className="px-3 py-2.5">Zilele</th>
                <th scope="col" className="px-3 py-2.5">Litere</th>
                <th scope="col" className="px-3 py-2.5 hidden sm:table-cell">Tema</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {year.map((w) => {
                const current = w.week === shownWeek;
                const pause = vacations.find((v) => v.afterWeek === w.week);
                return (
                  <Fragment key={w.week}>
                    <tr aria-current={current ? 'date' : undefined} className={current ? 'bg-brand-soft' : undefined} data-week={w.week}>
                      <td className={`px-3 py-2 font-bold ${current ? 'text-brand' : 'text-ink'}`}>{w.week}</td>
                      <td className="px-3 py-2 text-slate-700">
                        {w.label}
                        {current && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{today?.vacation ? 'urmează' : 'acum'}</span>}
                      </td>
                      <td className="px-3 py-2 font-bold text-ink">{w.letters.length ? w.letters.map(shownLetter).join(', ') : <span className="font-normal text-slate-600">numele, creionul</span>}</td>
                      <td className="px-3 py-2 text-slate-700 hidden sm:table-cell">{w.icon} {w.theme}</td>
                    </tr>
                    {pause && (
                      <tr className="bg-paper text-slate-600" data-vacation-row>
                        <td className="px-3 py-2" aria-hidden />
                        <td className="px-3 py-2" colSpan={3}>
                          <span className="font-semibold text-slate-700">Vacanță</span> · {pause.name}, {pause.label}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          E o propunere, după calendarul cu vacanța de schi în 15–19 februarie. Dacă județul tău a ales altă săptămână, până la
          începutul lui martie planul poate fi decalat cu o săptămână. În{' '}
          <Link href="/grupa" prefetch={false} className="font-semibold text-brand underline underline-offset-2">Fișe pentru toată grupa</Link> poți alege
          oricând altă săptămână.
        </p>
      </section>
    </>
  );
}
