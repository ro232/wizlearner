'use client';

import { useEffect, useState } from 'react';
import type { Vacation } from '@/lib/calendar';

/**
 * Today's place in the school year, worked out in the browser (the home page is built once, before
 * the day it is read on). The calendar is loaded with a dynamic import after the page is up, so it
 * is not in the home page's first load; the blocks that need it show a still skeleton until then.
 */
export interface SchoolToday {
  /** Today, "YYYY-MM-DD", on this device's calendar. */
  iso: string;
  /** The plan week today belongs to (null during a vacation and outside the school year). */
  week: number | null;
  /** The vacation today is in, when `week` is null. */
  vacation: Vacation | null;
  /** The week to show: today's, or the first one after the vacation; null when none is left. */
  shown: number | null;
  /** In a vacation: the day courses start again, „luni, 11 ianuarie” (null when the year has ended). */
  reopens: string | null;
}

let cached: Promise<SchoolToday> | null = null;

function load(): Promise<SchoolToday> {
  cached ??= Promise.all([import('@/lib/calendar'), import('@/lib/planning/calendar')]).then(([{ isoDay, vacationNow, weekOfSchoolYear }, { dayLabel, weekdayName }]) => {
    const now = new Date();
    const week = weekOfSchoolYear(now);
    const vacation = vacationNow(now);
    const reopens = vacation?.reopens ? `${weekdayName(vacation.reopens)}, ${dayLabel(vacation.reopens)}` : null;
    return { iso: isoDay(now), week, vacation, shown: week ?? vacation?.nextWeek ?? null, reopens };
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
