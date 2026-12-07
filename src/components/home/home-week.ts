/**
 * The school year as the home page needs it: for every week of courses its days and the letters of
 * the two plans (clasa pregătitoare, clasa I). Built once on the server (home-week-data.ts, called by
 * src/app/page.tsx) and handed to the two blocks that show today's week („Săptămâna asta la școală”,
 * the letter that writes itself); which week today is, they work out in the browser
 * (use-school-week.ts). Kept small on purpose: letters and one address prefix per plan.
 * This file is what the browser gets: types and small helpers, no calendar and no sheet data.
 */
import type { LetterPlan } from '@/lib/calendar';
import { howToPath, howToSlugFor, HOW_TO_ROOT } from '@/lib/letters/slugs';

export interface HomeWeek {
  /** „7–11 decembrie” */
  label: string;
  /** First day of courses (ISO): a week that has not started yet is „săptămâna care vine”. */
  first: string;
  /** The letters and letter groups of each plan („Â”, „ce”); none in the first two weeks. */
  CP: string[];
  I: string[];
}

export interface HomeWeekData {
  total: number;
  /** Week n is weeks[n − 1]. */
  weeks: HomeWeek[];
  /** „Lecția literei” of each plan, without the letter (lessonHref adds it). */
  lessonBase: Record<LetterPlan, string>;
}

/** The lesson sheet of a letter or group: the same address as weekLetterHref('lectia-literei', …) (a test keeps them equal). */
export const lessonHref = (base: string, letter: string) => `${base}&litera=${encodeURIComponent(letter)}`;

/** The first letter of a week that has a „Cum se scrie” page (a letter group, „ce”, has none). */
export const firstShownLetter = (letters: string[]): string | undefined => letters.find((l) => howToSlugFor(l));

/** „Cum se scrie” for a week: the page of its first letter, or the list of all letters. */
export function howToHref(letters: string[]): string {
  const l = firstShownLetter(letters);
  return l ? howToPath(howToSlugFor(l)!) : HOW_TO_ROOT;
}

/** „Â și B”, „T, ce și ci”. */
export function lettersText(letters: string[]): string {
  if (letters.length < 2) return letters.join('');
  return `${letters.slice(0, -1).join(', ')} și ${letters[letters.length - 1]}`;
}
