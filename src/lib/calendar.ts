import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { addDays, courseWeeks, rangeLabel, type SchoolWeek } from '@/lib/planning/calendar';

/**
 * A suggested plan for the school year: one theme and up to two letters per week.
 * The weeks are the weeks of courses (vacations are left out). The first two weeks are for the child's name and getting used to the pencil; the letters then
 * follow the order of the reference textbooks, unit by unit, and once every letter has had its
 * week the plan goes through the same weeks again, for practice.
 *
 *   - clasa pregătitoare and grădiniță (Elicart teacher guide):
 *       A; M U N I E R C O L; Ă S V Ș T P D Î Â B Ț G; H F J Z K X Q W Y
 *   - clasa I (Litera series; Art Klett and Corint teach the same order), with the letter groups:
 *       a m u n o r → i e c ă l → t ce ci → s â î j v → g d p ș → b z ț ge → h f gi che chi →
 *       x k q w y ghe ghi
 *
 * Pacing: a unit is cut into weeks of two items; a unit with an odd count gives its first letter a
 * week on its own (as the textbooks open a unit with one new letter), so a week never mixes two
 * units and the groups that go together (ce ci, che chi, ghe ghi) share a week.
 *
 * It is a suggestion, not the curriculum: the teacher can always pick another week.
 */
export interface PlanWeek {
  week: number;
  themeId: string;
  /** Capital letters („A”) and letter groups as group items („ce”). */
  letters: string[];
  /** First and last day of courses of the week (ISO days; a short week starts or ends inside it). */
  first: string;
  last: string;
  /** Days without classes inside the week (30 November, 1 December, 5 October, 1 June). */
  holidays: { date: string; name: string }[];
  /** Fewer than five days of courses (21–22 December, 5–7 May). */
  short: boolean;
}

/** The textbook units of clasa pregătitoare (capital print letters). */
export const CP_LETTER_UNITS: string[][] = [
  ['A'],
  ['M', 'U', 'N', 'I', 'E', 'R', 'C', 'O', 'L'],
  ['Ă', 'S', 'V', 'Ș', 'T', 'P', 'D', 'Î', 'Â', 'B', 'Ț', 'G'],
  ['H', 'F', 'J', 'Z', 'K', 'X', 'Q', 'W', 'Y'],
];

/** The textbook units of clasa I: letters as capitals (the sheet writes them Aa), groups as group items. */
export const CLASA_I_LETTER_UNITS: string[][] = [
  ['A', 'M', 'U', 'N', 'O', 'R'],
  ['I', 'E', 'C', 'Ă', 'L'],
  ['T', 'ce', 'ci'],
  ['S', 'Â', 'Î', 'J', 'V'],
  ['G', 'D', 'P', 'Ș'],
  ['B', 'Z', 'Ț', 'ge'],
  ['H', 'F', 'gi', 'che', 'chi'],
  ['X', 'K', 'Q', 'W', 'Y', 'ghe', 'ghi'],
];

/** The order of clasa pregătitoare, one item after another. */
export const LETTER_ORDER = CP_LETTER_UNITS.flat();
/** The order of clasa I, letters and groups. */
export const LETTER_ORDER_CLASA_I = CLASA_I_LETTER_UNITS.flat();

/** Which textbook order a class follows: clasa I (and the classes after it, which review it) or CP / grădiniță. */
export type LetterPlan = 'CP' | 'I';
export const letterPlanFor = (level?: SchoolLevel): LetterPlan => (level && level !== 'presc' && level !== 'CP' ? 'I' : 'CP');

/**
 * The plan's weeks are the WEEKS OF COURSES of the year (planning/calendar.ts, from the ministry's
 * order in planning/school-year-2026-2027.ts, with the default February option): a vacation never
 * moves the plan on, and the short weeks the order counts (21–22 December, 5–7 May) are weeks too.
 */
const COURSE_WEEKS: SchoolWeek[] = courseWeeks();

/** How many weeks the plan has: the weeks of courses of the year (36 in 2026–2027). */
export const WEEKS_IN_YEAR = COURSE_WEEKS.length;

/** The first day of courses (2026–2027: Monday 7 September). */
export const SCHOOL_YEAR_START = COURSE_WEEKS[0].first;

const THEME_BY_SEASON: string[][] = [
  ['familia', 'toamna', 'fructe-legume', 'animale-domestice'], // September – November
  ['iarna', 'animale-salbatice', 'familia', 'mijloace-de-transport'], // December – February
  ['primavara', 'animale-domestice', 'fructe-legume', 'mijloace-de-transport'], // March – June
];

const seasonOf = (iso: string): number => {
  const month = +iso.slice(5, 7);
  return month >= 9 ? (month === 12 ? 1 : 0) : month <= 2 ? 1 : 2;
};

/** The course week whose Monday–Sunday holds the day, or undefined (a vacation week). */
const weekAround = (iso: string): SchoolWeek | undefined => COURSE_WEEKS.find((w) => w.monday <= iso && iso <= addDays(w.monday, 6));

/**
 * The holiday themes, found by date (not by week number, so they stay right when the calendar
 * changes): the week of 1 December, the week after it (Moș Nicolae, 6 December) and the last two
 * weeks of courses before the Christmas vacation.
 */
function holidayThemes(): Map<number, string> {
  const out = new Map<number, string>();
  const year = SCHOOL_YEAR_START.slice(0, 4);
  for (const w of COURSE_WEEKS.filter((x) => x.last < `${year}-12-25`).slice(-2)) out.set(w.n, 'craciun');
  const dec1 = weekAround(`${year}-12-01`);
  if (dec1) {
    if (dec1.n < COURSE_WEEKS.length) out.set(dec1.n + 1, 'mos-nicolae');
    out.set(dec1.n, '1-decembrie');
  }
  return out;
}

/** Weeks of the plan before the first letter (the child's name, the pencil). */
export const WEEKS_BEFORE_LETTERS = 2;

/** The units cut into weeks: pairs, an odd unit's first letter alone (see the note at the top). */
export function letterWeeks(units: string[][]): string[][] {
  const out: string[][] = [];
  for (const unit of units) {
    let i = 0;
    if (unit.length % 2 === 1) out.push(unit.slice(0, (i = 1)));
    for (; i < unit.length; i += 2) out.push(unit.slice(i, i + 2));
  }
  return out;
}

function buildYear(units: string[][]): PlanWeek[] {
  const chunks = letterWeeks(units);
  const holidays = holidayThemes();
  return COURSE_WEEKS.map((cw) => {
    const w = cw.n;
    const themes = THEME_BY_SEASON[seasonOf(cw.monday)];
    const themeId = holidays.get(w) ?? (w <= 2 ? 'familia' : themes[(w - 1) % themes.length]);
    // weeks 1–2: no letters; then each textbook week once; then the same weeks again, for practice
    const letters = w <= WEEKS_BEFORE_LETTERS ? [] : chunks[(w - WEEKS_BEFORE_LETTERS - 1) % chunks.length];
    return { week: w, themeId, letters: [...letters], first: cw.first, last: cw.last, holidays: cw.holidays.map((h) => ({ ...h })), short: cw.short };
  });
}

/** The plan of clasa pregătitoare and grădiniță (also the plan when no class is chosen). */
export const SCHOOL_YEAR: PlanWeek[] = buildYear(CP_LETTER_UNITS);
/** The plan of clasa I: its own order, with the letter groups. */
export const SCHOOL_YEAR_CLASA_I: PlanWeek[] = buildYear(CLASA_I_LETTER_UNITS);

/** The plan for a class (see letterPlanFor). */
export const schoolYearFor = (level?: SchoolLevel): PlanWeek[] => (letterPlanFor(level) === 'I' ? SCHOOL_YEAR_CLASA_I : SCHOOL_YEAR);

/** The day of a date on the wall calendar of this device, as "YYYY-MM-DD" (the hour and clock changes do not matter). */
export function isoDay(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * Which plan week a date falls in (1 … WEEKS_IN_YEAR), or null during a vacation and outside the
 * school year.
 *   - Monday–Friday: the week of courses that holds the day (a holiday inside a week, 1 December,
 *     still belongs to its week; the vacation days of a short week, Monday 3 May, do not).
 *   - Saturday and Sunday: the next week of courses when it starts within two days (the weekend is
 *     when the sheets for Monday are made); otherwise the week that ended on that Friday; otherwise
 *     null (a weekend inside a vacation).
 */
export function weekOfSchoolYear(date: Date): number | null {
  const iso = isoDay(date);
  const day = date.getDay();
  if (day !== 0 && day !== 6) return COURSE_WEEKS.find((w) => w.first <= iso && iso <= w.last)?.n ?? null;
  const next = COURSE_WEEKS.find((w) => w.first > iso);
  if (next && daysBetween(iso, next.first) <= 2) return next.n;
  const prev = [...COURSE_WEEKS].reverse().find((w) => w.last < iso);
  return prev && daysBetween(prev.last, iso) <= 2 ? prev.n : null;
}

/** The first week of courses that starts after the date (null: none left this school year). */
export function nextCourseWeek(date: Date): number | null {
  const iso = isoDay(date);
  return COURSE_WEEKS.find((w) => w.first > iso)?.n ?? null;
}

const VACATION_NAMES: Record<number, string> = {
  1: 'Vacanța de toamnă',
  2: 'Vacanța de iarnă',
  3: 'Vacanța de schi',
  4: 'Vacanța de primăvară',
};

export interface Vacation {
  /** „Vacanța de iarnă” */
  name: string;
  /** first and last free day (ISO); null for the summer before the year starts / after it ends */
  from: string | null;
  to: string | null;
  /** the plan week courses start again with, and its first day (null after the last week) */
  nextWeek: number | null;
  reopens: string | null;
}

/** The vacations between the weeks of courses, in order (the summer ones are not listed). */
export function vacations(): (Vacation & { afterWeek: number })[] {
  const out: (Vacation & { afterWeek: number })[] = [];
  for (let i = 1; i < COURSE_WEEKS.length; i++) {
    const a = COURSE_WEEKS[i - 1];
    const b = COURSE_WEEKS[i];
    if (a.module === b.module) continue;
    out.push({ afterWeek: a.n, name: VACATION_NAMES[a.module] ?? 'Vacanță', from: addDays(a.last, 1), to: addDays(b.first, -1), nextWeek: b.n, reopens: b.first });
  }
  return out;
}

/**
 * The vacation a date falls in, or null when the date belongs to a plan week (weekOfSchoolYear).
 * For the page: „Vacanța de iarnă. Școala reîncepe luni, 11 ianuarie.”
 */
export function vacationNow(date: Date): Vacation | null {
  if (weekOfSchoolYear(date) !== null) return null;
  const iso = isoDay(date);
  const found = vacations().find((v) => v.from! <= iso && iso <= v.to!);
  if (found) {
    const { afterWeek: _after, ...v } = found;
    void _after;
    return v;
  }
  const next = COURSE_WEEKS.find((w) => w.first > iso);
  return { name: 'Vacanța de vară', from: null, to: next ? addDays(next.first, -1) : null, nextWeek: next?.n ?? null, reopens: next?.first ?? null };
}

/** „7–11 septembrie”, „21–22 decembrie”, „30 noiembrie – 4 decembrie”: the days of courses of a plan week. */
export function weekLabel(week: number): string {
  const w = COURSE_WEEKS[week - 1];
  return w ? rangeLabel(w.first, w.last) : '';
}
