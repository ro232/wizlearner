'use client';

import { lettersText, type HomeWeekData } from './home-week';
import { useSchoolToday, type SchoolToday } from './use-school-week';

/**
 * The „Litera săptămânii” tile: this week's letters at clasa pregătitoare and at clasa I (the plan
 * of /saptamana) and the days of that week, worked out in the browser (the page is built before the
 * day it is read on; the calendar comes with a dynamic import, use-school-week.ts). Until then a
 * still skeleton of the same size; in a vacation, the letters of the first week after it; after the
 * last week of the year, only the title and a line.
 */
const CLASSES = [
  { plan: 'CP', label: 'Pregătitoare', long: 'la clasa pregătitoare' },
  { plan: 'I', label: 'Clasa I', long: 'la clasa I' },
] as const;

const bone = 'block rounded-md bg-[#DCE4FC] motion-safe:animate-pulse';

function weekRow(data: HomeWeekData, today: SchoolToday | null | false) {
  return today && today.shown ? data.weeks[today.shown - 1] : undefined;
}

/** The tile's line under the title: the days of the week shown, read aloud with its letters. */
export function WeekDates({ data }: { data: HomeWeekData }) {
  const today = useSchoolToday();
  const row = weekRow(data, today);
  if (today === null) return <>Săptămâna asta</>;
  if (!row || !today) return <>Pe săptămâni, după abecedar</>;
  const said = CLASSES.map(({ plan, long }) => (row[plan].length ? `${lettersText(row[plan])} ${long}` : null)).filter(Boolean).join(', ');
  return (
    <>
      {today.vacation ? 'După vacanță' : row.label}
      {said && <span className="sr-only">: {said}</span>}
    </>
  );
}

/** The tile's picture: the letters of both classes, in large type. */
export function WeekTile({ data }: { data: HomeWeekData }) {
  const today = useSchoolToday();
  const row = weekRow(data, today);
  if (today !== null && !row) return null;
  return (
    <span className="absolute inset-x-0 bottom-[13%] flex justify-center gap-4 px-3 sm:gap-8 md:gap-4 lg:gap-8" data-week-tile={row && today ? today.shown : 'loading'}>
      {CLASSES.map(({ plan, label }) => {
        const letters = row?.[plan] ?? [];
        return (
          <span key={plan} className="flex min-w-0 flex-col items-center">
            <span className="whitespace-nowrap text-xs font-medium text-slate-600 sm:text-[13px] md:text-xs lg:text-[13px]">{label}</span>
            {row ? (
              <span className="mt-1 whitespace-nowrap text-[34px] font-bold leading-none tracking-[-0.02em] text-ink sm:text-[44px] md:text-[34px] lg:text-[48px]" data-week-letters={plan}>
                {letters.length ? letters.join(' ') : '–'}
              </span>
            ) : (
              <span className={`${bone} mt-1 h-[34px] w-16 sm:h-11 sm:w-20 lg:h-12`} />
            )}
          </span>
        );
      })}
    </span>
  );
}
