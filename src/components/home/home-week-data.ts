import { SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I, WEEKS_IN_YEAR, weekLabel } from '@/lib/calendar';
import { presetById, presetHref } from '@/lib/curriculum/presets';
import type { HomeWeekData } from './home-week';

/**
 * The weeks of the school year for the home page (see home-week.ts), built on the server: the
 * calendar and the ready-made sheets stay out of the page's scripts.
 */
export function homeWeekData(): HomeWeekData {
  const lesson = presetById('lectia-literei')!;
  return {
    total: WEEKS_IN_YEAR,
    weeks: SCHOOL_YEAR.map((w, i) => ({ label: weekLabel(w.week), first: w.first, CP: w.letters, I: SCHOOL_YEAR_CLASA_I[i].letters })),
    lessonBase: { CP: presetHref(lesson, 'CP'), I: presetHref(lesson, 'I') },
  };
}
