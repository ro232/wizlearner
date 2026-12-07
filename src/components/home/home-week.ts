/**
 * The school year as the home page's „Litera săptămânii” tile needs it: for every week of courses
 * its days and the letters of the two plans (clasa pregătitoare, clasa I). Built once on the server
 * (home-week-data.ts, called by home-page.tsx) and handed to the tile; which week today is, it works
 * out in the browser (use-school-week.ts). Kept small on purpose: a label and letters per week.
 * This file is what the browser gets: types and a small helper, no calendar and no sheet data.
 */
export interface HomeWeek {
  /** „7–11 decembrie” */
  label: string;
  /** The letters and letter groups of each plan („Â”, „ce”); none in the first two weeks. */
  CP: string[];
  I: string[];
}

export interface HomeWeekData {
  /** Week n is weeks[n − 1]. */
  weeks: HomeWeek[];
}

/** „Â și B”, „T, ce și ci”. */
export function lettersText(letters: string[]): string {
  if (letters.length < 2) return letters.join('');
  return `${letters.slice(0, -1).join(', ')} și ${letters[letters.length - 1]}`;
}
