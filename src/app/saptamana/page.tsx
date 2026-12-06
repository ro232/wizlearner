import type { Metadata } from 'next';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { WeekPlan, type PlanRow, type VacationRow } from '@/components/week/week-plan';
import { SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I, WEEKS_IN_YEAR, vacations, weekLabel, type LetterPlan, type PlanWeek } from '@/lib/calendar';
import { rangeLabel, dayLabel } from '@/lib/planning/calendar';
import { SCHOOL_YEAR_LABEL } from '@/lib/planning/school-year-2026-2027';
import { weekSheetLinks } from '@/lib/curriculum/week-sheets';
import { themeById } from '@/lib/themes';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Litera săptămânii la clasa pregătitoare și clasa I',
  description: 'Ce litere se învață săptămâna aceasta, după ordinea din abecedar, cu fișele lor gata făcute. Tot anul școlar 2026–2027, cu vacanțele.',
  path: '/saptamana',
});

/** The year, computed once at build time; the page picks today's week in the browser. */
function rows(year: PlanWeek[], plan: LetterPlan): PlanRow[] {
  return year.map((w) => {
    const theme = themeById(w.themeId);
    return {
      week: w.week,
      label: weekLabel(w.week),
      first: w.first,
      last: w.last,
      letters: w.letters,
      theme: theme?.title ?? '',
      icon: theme?.icon ?? '',
      holidays: w.holidays.map((h) => `${dayLabel(h.date)} (${h.name})`),
      short: w.short,
      links: weekSheetLinks(w.letters, plan),
    };
  });
}

export default function WeekPage() {
  const plans: Record<LetterPlan, PlanRow[]> = { CP: rows(SCHOOL_YEAR, 'CP'), I: rows(SCHOOL_YEAR_CLASA_I, 'I') };
  const breaks: VacationRow[] = vacations().map((v) => ({ afterWeek: v.afterWeek, name: v.name, label: rangeLabel(v.from!, v.to!) }));
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-9 pb-6 sm:pt-12">
            <h1 className="text-[34px] sm:text-5xl font-bold leading-[1.05] text-ink">Litera săptămânii</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-700">
              Ce litere se învață acum, după ordinea din abecedar, și fișele lor gata făcute. Săptămânile sunt cele de cursuri ale anului
              școlar <span className="whitespace-nowrap">{SCHOOL_YEAR_LABEL}</span>; vacanțele nu mută planul.
            </p>
          </div>
        </section>
        <WeekPlan plans={plans} vacations={breaks} total={WEEKS_IN_YEAR} />
      </main>
      <Footer />
    </div>
  );
}
