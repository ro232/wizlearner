'use client';

import { useEffect, useState } from 'react';
import type { Vacation } from '@/lib/calendar';

/**
 * Today's place in the school year, worked out in the browser (the home page is built once, before
 * the day it is read on). The calendar is loaded with a dynamic import after the page is up, so it
 * is not in the home page's first load; the tile that needs it shows a still skeleton until then.
 */
export interface SchoolToday {
  /** The vacation today is in (null on a day of courses and outside the school year). */
  vacation: Vacation | null;
  /** The week to show: today's, or the first one after the vacation; null when none is left. */
  shown: number | null;
}

let cached: Promise<SchoolToday> | null = null;

function load(): Promise<SchoolToday> {
  cached ??= import('@/lib/calendar').then(({ vacationNow, weekOfSchoolYear }) => {
    const now = new Date();
    const week = weekOfSchoolYear(now);
    const vacation = vacationNow(now);
    return { vacation, shown: week ?? vacation?.nextWeek ?? null };
  });
  return cached;
}

/** null until it is known; `false` when the calendar could not be loaded (a lost connection). */
export function useSchoolToday(): SchoolToday | null | false {
  const [today, setToday] = useState<SchoolToday | null | false>(null);
  useEffect(() => {
    let alive = true;
    load().then(
      (t) => alive && setToday(t),
      () => {
        cached = null;
        if (alive) setToday(false);
      },
    );
    return () => {
      alive = false;
    };
  }, []);
  return today;
}
