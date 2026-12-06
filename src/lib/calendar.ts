import type { SchoolLevel } from '@/lib/curriculum/sheet';

/**
 * A suggested plan for the school year: one theme and up to two letters per week.
 * The first two weeks are for the child's name and getting used to the pencil; the letters then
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

export const WEEKS_IN_YEAR = 34;

/** Monday of the first school week (2026–2027). */
export const SCHOOL_YEAR_START = '2026-09-07';

const THEME_BY_TERM: string[][] = [
  ['familia', 'toamna', 'fructe-legume', 'animale-domestice'], // weeks 1–12: autumn
  ['iarna', 'animale-salbatice', 'familia', 'mijloace-de-transport'], // weeks 13–24: winter
  ['primavara', 'animale-domestice', 'fructe-legume', 'mijloace-de-transport'], // weeks 25–34: spring
];

/** Weeks that get a holiday theme instead of the term's rotation (2026–2027: week 13 = 30 nov.–4 dec.). */
const HOLIDAY_WEEKS: Record<number, string> = {
  13: '1-decembrie', // 1 Decembrie
  14: 'mos-nicolae', // 6 decembrie
  15: 'craciun',
  16: 'craciun',
};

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
  const weeks: PlanWeek[] = [];
  for (let w = 1; w <= WEEKS_IN_YEAR; w++) {
    const term = w <= 12 ? 0 : w <= 24 ? 1 : 2;
    const themes = THEME_BY_TERM[term];
    const themeId = HOLIDAY_WEEKS[w] ?? (w <= 2 ? 'familia' : themes[(w - 1) % themes.length]);
    // weeks 1–2: no letters; then each textbook week once; then the same weeks again, for practice
    const letters = w <= WEEKS_BEFORE_LETTERS ? [] : chunks[(w - WEEKS_BEFORE_LETTERS - 1) % chunks.length];
    weeks.push({ week: w, themeId, letters: [...letters] });
  }
  return weeks;
}

/** The plan of clasa pregătitoare and grădiniță (also the plan when no class is chosen). */
export const SCHOOL_YEAR: PlanWeek[] = buildYear(CP_LETTER_UNITS);
/** The plan of clasa I: its own order, with the letter groups. */
export const SCHOOL_YEAR_CLASA_I: PlanWeek[] = buildYear(CLASA_I_LETTER_UNITS);

/** The plan for a class (see letterPlanFor). */
export const schoolYearFor = (level?: SchoolLevel): PlanWeek[] => (letterPlanFor(level) === 'I' ? SCHOOL_YEAR_CLASA_I : SCHOOL_YEAR);

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];

/** "2026-09-07" → [2026, 8, 7] (month from 0, as Date wants it). */
function parseDay(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m - 1, d];
}

/**
 * Whole calendar days from the start day to the date, both read on the wall calendar of
 * this device. Counting milliseconds instead goes wrong by a day after a clock change
 * (the last Sunday of October has 25 hours, the last Sunday of March 23).
 */
function calendarDaysSince(date: Date, start: string): number {
  const [y, m, d] = parseDay(start);
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(y, m, d)) / 86_400_000);
}

/** Which plan week a date falls in (1 … 34), or null outside the school year. */
export function weekOfSchoolYear(date: Date, start = SCHOOL_YEAR_START): number | null {
  const days = calendarDaysSince(date, start);
  if (days < 0) return null;
  const w = Math.floor(days / 7) + 1;
  return w <= WEEKS_IN_YEAR ? w : null;
}

/** "7–11 septembrie" for a plan week (Monday to Friday). */
export function weekLabel(week: number, start = SCHOOL_YEAR_START): string {
  const [y, m, d] = parseDay(start);
  // Day arithmetic in UTC: no clock changes there, so Monday stays Monday all year.
  const mon = new Date(Date.UTC(y, m, d + (week - 1) * 7));
  const fri = new Date(Date.UTC(y, m, d + (week - 1) * 7 + 4));
  const month = (x: Date) => MONTHS[x.getUTCMonth()];
  return mon.getUTCMonth() === fri.getUTCMonth()
    ? `${mon.getUTCDate()}–${fri.getUTCDate()} ${month(fri)}`
    : `${mon.getUTCDate()} ${month(mon)} – ${fri.getUTCDate()} ${month(fri)}`;
}
