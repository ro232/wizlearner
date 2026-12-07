import { SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I, weekLabel } from '@/lib/calendar';
import type { HomeWeekData } from './home-week';

/**
 * The weeks of the school year for the home page (see home-week.ts), built on the server: the
 * calendar stays out of the page's scripts.
 */
export function homeWeekData(): HomeWeekData {
  return {
    weeks: SCHOOL_YEAR.map((w, i) => ({ label: weekLabel(w.week), CP: w.letters, I: SCHOOL_YEAR_CLASA_I[i].letters })),
  };
}
