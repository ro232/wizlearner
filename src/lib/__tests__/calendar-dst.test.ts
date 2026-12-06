// Must be set before any Date is made: the plan is used by teachers in Romania.
process.env.TZ = 'Europe/Bucharest';

import { describe, expect, it } from 'vitest';
import { SCHOOL_YEAR, SCHOOL_YEAR_START, WEEKS_IN_YEAR, weekLabel, weekOfSchoolYear } from '@/lib/calendar';
import { themeById } from '@/lib/themes';

/**
 * Romania changes the clock on the last Sunday of October (25 Oct 2026, a 25-hour day) and
 * of March (28 Mar 2027, a 23-hour day). Counting milliseconds from 7 September once moved every
 * week after October one day back („8–12 noiembrie” instead of 9–13); the plan now reads the day on
 * the wall calendar, so the hour and the clock change do not matter.
 */
describe('school-year weeks across the clock changes (Europe/Bucharest)', () => {
  it('runs in a time zone that has clock changes', () => {
    expect(new Date(2026, 9, 24, 12).getTimezoneOffset()).toBe(-180);
    expect(new Date(2026, 9, 26, 12).getTimezoneOffset()).toBe(-120);
  });

  it.each([
    [7, '19–23 octombrie'], // the week before the October change (and the vacation)
    [8, '2–6 noiembrie'], // the first week after the vacation
    [9, '9–13 noiembrie'],
    [12, '30 noiembrie – 4 decembrie'],
    [15, '21–22 decembrie'], // two days of courses, then the winter vacation
    [16, '11–15 ianuarie'],
    [25, '22–26 martie'], // the week before the March change
    [26, '29 martie – 2 aprilie'], // the first week after it
    [29, '19–23 aprilie'],
    [30, '5–7 mai'], // Wednesday to Friday, after the spring vacation
    [36, '14–18 iunie'],
  ])('week %i is %s', (week, label) => {
    expect(weekLabel(week)).toBe(label);
  });

  it('every week is Monday–Friday or the days of courses of a short week', () => {
    expect(SCHOOL_YEAR_START).toBe('2026-09-07');
    for (const w of SCHOOL_YEAR) {
      const first = new Date(`${w.first}T12:00:00`);
      const last = new Date(`${w.last}T12:00:00`);
      expect(first.getDay() >= 1 && first.getDay() <= 5, `week ${w.week}`).toBe(true);
      expect(last.getDay() >= first.getDay() && last.getDay() <= 5, `week ${w.week}`).toBe(true);
      expect(w.short).toBe(last.getDay() - first.getDay() < 4);
      expect(weekLabel(w.week)).toContain(`${last.getDate()} `);
    }
    expect(SCHOOL_YEAR.filter((w) => w.short).map((w) => w.week)).toEqual([15, 30]);
    expect(WEEKS_IN_YEAR).toBe(36);
  });

  it('finds the week of a date at any hour, on both sides of each clock change', () => {
    const cases: [string, number | null][] = [
      ['2026-09-07T00:00:00', 1],
      ['2026-09-11T23:59:00', 1],
      ['2026-09-12T08:00:00', 2], // Saturday: the week that starts on Monday
      ['2026-10-23T08:00:00', 7], // Friday before the change and the vacation
      ['2026-10-24T10:00:00', 7], // the weekend after it: still the week that ended (Monday is a vacation day)
      ['2026-10-25T02:30:00', 7], // the Sunday of the change (25 hours long)
      ['2026-10-25T23:30:00', 7],
      ['2026-10-26T00:00:00', null], // the October vacation
      ['2026-10-30T12:00:00', null],
      ['2026-10-31T09:00:00', 8], // the weekend before school starts again
      ['2026-11-02T00:10:00', 8],
      ['2026-11-13T12:00:00', 9],
      ['2027-03-26T23:30:00', 25],
      ['2027-03-28T23:30:00', 26], // the Sunday of the spring change (23 hours long)
      ['2027-03-29T00:10:00', 26],
      ['2027-04-23T12:00:00', 29],
      ['2027-04-25T12:00:00', 29],
      ['2027-04-26T12:00:00', null], // the spring vacation
      ['2027-05-04T12:00:00', null], // Tuesday of week 30: still vacation
      ['2027-05-05T07:00:00', 30],
      ['2027-06-18T12:00:00', 36],
      ['2027-06-21T08:00:00', null],
      ['2026-09-04T23:59:00', null],
      ['2026-09-05T10:00:00', 1], // the weekend before the first day
    ];
    for (const [iso, week] of cases) expect(weekOfSchoolYear(new Date(iso)), iso).toBe(week);
  });
});

describe('holiday weeks in the plan', () => {
  it('December weeks carry the December themes, at the right dates', () => {
    const byWeek = (w: number) => SCHOOL_YEAR[w - 1].themeId;
    expect(weekLabel(12)).toContain('30 noiembrie');
    expect(byWeek(12)).toBe('1-decembrie');
    expect(SCHOOL_YEAR[11].holidays.map((h) => h.date)).toEqual(['2026-11-30', '2026-12-01']);
    expect(weekLabel(13)).toBe('7–11 decembrie');
    expect(byWeek(13)).toBe('mos-nicolae');
    expect(byWeek(14)).toBe('craciun');
    expect(byWeek(15)).toBe('craciun');
    expect(byWeek(16)).not.toBe('craciun');
    // and every theme of the plan exists
    for (const w of SCHOOL_YEAR) expect(themeById(w.themeId), `week ${w.week}`).toBeDefined();
  });
});
