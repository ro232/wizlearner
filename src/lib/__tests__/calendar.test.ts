import { describe, expect, it } from 'vitest';
import { CLASA_I_LETTER_UNITS, CP_LETTER_UNITS, LETTER_ORDER, LETTER_ORDER_CLASA_I, SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I, WEEKS_BEFORE_LETTERS, WEEKS_IN_YEAR, letterWeeks, nextCourseWeek, schoolYearFor, vacationNow, vacations, weekLabel, weekOfSchoolYear } from '@/lib/calendar';
import { courseWeeks } from '@/lib/planning/calendar';
import { COURSE_WEEKS } from '@/lib/planning/school-year-2026-2027';
import { LETTER_GROUPS } from '@/lib/worksheet/letter-groups';
import { sanitizeGroupProject } from '@/components/projects/sanitize-project';
import { parseGroupDraft } from '@/lib/saved-groups';
import { themeById } from '@/lib/themes';
import { ALPHABETS } from '@/lib/glyphs/data';
import { buildGroupPages, childSheetConfig } from '@/lib/worksheet/group';

describe('school-year plan', () => {
  // the reference textbooks (see src/lib/calendar.ts); a change here is a change of the plan
  const CP = ['A', 'M', 'U', 'N', 'I', 'E', 'R', 'C', 'O', 'L', 'Ă', 'S', 'V', 'Ș', 'T', 'P', 'D', 'Î', 'Â', 'B', 'Ț', 'G', 'H', 'F', 'J', 'Z', 'K', 'X', 'Q', 'W', 'Y'];
  const CLASA_I = 'a m u n o r i e c ă l t ce ci s â î j v g d p ș b z ț ge h f gi che chi x k q w y ghe ghi'.split(' ');
  const asPlan = (item: string) => (item.length === 1 ? item.toUpperCase() : item);
  const firstPass = (year: typeof SCHOOL_YEAR) => {
    const seen: string[] = [];
    for (const w of year.slice(WEEKS_BEFORE_LETTERS)) {
      if (w.letters.some((l) => seen.includes(l))) break;
      seen.push(...w.letters);
    }
    return seen;
  };

  it('follows the CP textbook order (Elicart): A; M U N I E R C O L; Ă S V Ș T P D Î Â B Ț G; H F J Z K X Q W Y', () => {
    expect(LETTER_ORDER).toEqual(CP);
    expect(CP_LETTER_UNITS.map((u) => u.join(''))).toEqual(['A', 'MUNIERCOL', 'ĂSVȘTPDÎÂBȚG', 'HFJZKXQWY']);
    expect([...LETTER_ORDER].sort()).toEqual([...ALPHABETS.ro].sort());
    expect(firstPass(SCHOOL_YEAR)).toEqual(CP);
    expect(SCHOOL_YEAR[2].letters).toEqual(['A']);
    expect(SCHOOL_YEAR[3].letters).toEqual(['M']);
  });

  it('follows the clasa I textbook order (Litera), with the letter groups in their places', () => {
    expect(LETTER_ORDER_CLASA_I).toEqual(CLASA_I.map(asPlan));
    expect(CLASA_I_LETTER_UNITS.map((u) => u.map((l) => l.toLowerCase()).join(' '))).toEqual(['a m u n o r', 'i e c ă l', 't ce ci', 's â î j v', 'g d p ș', 'b z ț ge', 'h f gi che chi', 'x k q w y ghe ghi']);
    expect(firstPass(SCHOOL_YEAR_CLASA_I)).toEqual(CLASA_I.map(asPlan));
    // every letter once, and every group
    expect(LETTER_ORDER_CLASA_I.filter((l) => l.length === 1).sort()).toEqual([...ALPHABETS.ro].sort());
    for (const g of LETTER_GROUPS) expect(SCHOOL_YEAR_CLASA_I.some((w) => w.letters.includes(g)), g).toBe(true);
    expect(SCHOOL_YEAR_CLASA_I.find((w) => w.letters.includes('ce'))!.letters).toEqual(['ce', 'ci']);
  });

  it('keeps a week within one textbook unit, an odd unit opening with its first letter alone', () => {
    expect(letterWeeks([['T', 'ce', 'ci'], ['G', 'D', 'P', 'Ș']])).toEqual([['T'], ['ce', 'ci'], ['G', 'D'], ['P', 'Ș']]);
    for (const [year, units] of [[SCHOOL_YEAR, CP_LETTER_UNITS], [SCHOOL_YEAR_CLASA_I, CLASA_I_LETTER_UNITS]] as const)
      for (const w of year) if (w.letters.length) expect(units.some((u) => w.letters.every((l) => u.includes(l))), `week ${w.week}`).toBe(true);
  });

  it('gives every week after the first two its letters, and goes round again for practice', () => {
    for (const year of [SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I]) {
      expect(year).toHaveLength(WEEKS_IN_YEAR);
      // weeks 1–2: the child's name and the pencil, as before
      year.slice(0, WEEKS_BEFORE_LETTERS).forEach((w) => expect(w.letters, `week ${w.week}`).toEqual([]));
      year.slice(WEEKS_BEFORE_LETTERS).forEach((w) => expect(w.letters.length, `week ${w.week}`).toBeGreaterThan(0));
    }
    // CP: 17 weeks of new letters (weeks 3–19), then the same weeks from week 20
    expect(SCHOOL_YEAR[19].letters).toEqual(SCHOOL_YEAR[2].letters);
    // clasa I: 22 weeks of new letters and groups (weeks 3–24), then again from week 25
    expect(SCHOOL_YEAR_CLASA_I[23].letters).toEqual(['ghe', 'ghi']);
    expect(SCHOOL_YEAR_CLASA_I[24].letters).toEqual(SCHOOL_YEAR_CLASA_I[2].letters);
  });

  it('picks the plan by class: CP and grădiniță (and no class) the CP order, clasa I and after the clasa I order', () => {
    for (const l of [undefined, 'presc', 'CP'] as const) expect(schoolYearFor(l), String(l)).toBe(SCHOOL_YEAR);
    for (const l of ['I', 'II', 'III', 'IV'] as const) expect(schoolYearFor(l), l).toBe(SCHOOL_YEAR_CLASA_I);
    // the calendar (themes, holidays) is the same for both
    expect(SCHOOL_YEAR_CLASA_I.map((w) => w.themeId)).toEqual(SCHOOL_YEAR.map((w) => w.themeId));
  });

  it('has a known theme and at most two letters every week', () => {
    for (const year of [SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I])
      for (const w of year) {
        expect(themeById(w.themeId), `week ${w.week}`).toBeDefined();
        expect(w.letters.length).toBeLessThanOrEqual(2);
      }
  });

  it('writes a clasa I week with a letter group on the group sheet, without a find page for the group', () => {
    const w = SCHOOL_YEAR_CLASA_I.find((x) => x.letters.includes('ge'))!;
    expect(w.letters).toEqual(['Ț', 'ge']);
    const cfg = childSheetConfig('Ana', { themeId: w.themeId, letters: w.letters, letterMode: 'paired', script: 'cursive', difficulty: 'beginner' });
    expect(cfg.selectedItems).toEqual(['Țț', 'Ge']);
    const base = { names: ['Ana'], themeId: w.themeId, letters: w.letters, letterMode: 'paired' as const, script: 'cursive' as const, difficulty: 'beginner' as const };
    expect(buildGroupPages({ ...base, withFindPages: true }).perChild).toEqual([2]);
    expect(buildGroupPages({ ...base, letters: ['ce', 'ci'], withFindPages: true }).perChild).toEqual([1]);
    expect(childSheetConfig('Ana', { ...base, letters: ['che'], letterMode: 'uppercase', script: 'print' }).selectedItems).toEqual(['CHE']);
  });
});

describe('the week of a date', () => {
  // the plan counts weeks of courses (planning/calendar.ts), not calendar weeks
  const at = (iso: string) => new Date(`${iso}T10:00:00`);

  it('finds the week of a date, vacations left out', () => {
    expect(weekOfSchoolYear(at('2026-09-07'))).toBe(1);
    expect(weekOfSchoolYear(at('2026-09-14'))).toBe(2);
    expect(weekOfSchoolYear(at('2026-10-27'))).toBeNull(); // the October vacation
    expect(weekOfSchoolYear(at('2026-11-02'))).toBe(8); // the vacation did not move the plan on
    expect(weekOfSchoolYear(at('2026-12-01'))).toBe(12); // a holiday still belongs to its week
    expect(SCHOOL_YEAR[11].themeId).toBe('1-decembrie');
    expect(weekOfSchoolYear(at('2026-12-22'))).toBe(15);
    expect(weekOfSchoolYear(at('2026-12-23'))).toBeNull();
    expect(weekOfSchoolYear(at('2026-12-26'))).toBeNull(); // the weekend after a week that ended on Tuesday
    expect(weekOfSchoolYear(at('2027-01-09'))).toBe(16); // Saturday before school starts again
    expect(weekOfSchoolYear(at('2027-01-11'))).toBe(16); // the week after the 1 December week… four weeks on
    expect(weekOfSchoolYear(at('2026-08-30'))).toBeNull();
    expect(weekOfSchoolYear(at('2027-08-30'))).toBeNull();
    expect(weekLabel(1)).toBe('7–11 septembrie');
    expect(weekLabel(4)).toBe('28 septembrie – 2 octombrie');
    expect(weekLabel(15)).toBe('21–22 decembrie');
    expect(weekLabel(99)).toBe('');
  });

  it('has as many weeks as the order gives (36, default February option), each a week of courses', () => {
    expect(WEEKS_IN_YEAR).toBe(COURSE_WEEKS);
    expect(WEEKS_IN_YEAR).toBe(courseWeeks().length);
    expect(SCHOOL_YEAR.map((w) => [w.first, w.last])).toEqual(courseWeeks().map((w) => [w.first, w.last]));
    for (const w of SCHOOL_YEAR) {
      expect(weekOfSchoolYear(at(w.first)), w.first).toBe(w.week);
      expect(weekOfSchoolYear(at(w.last)), w.last).toBe(w.week);
    }
  });

  it('says when school starts again during a vacation', () => {
    expect(vacationNow(at('2026-11-02'))).toBeNull();
    expect(vacationNow(at('2026-12-28'))).toEqual({ name: 'Vacanța de iarnă', from: '2026-12-23', to: '2027-01-10', nextWeek: 16, reopens: '2027-01-11' });
    expect(vacationNow(at('2026-10-27'))).toMatchObject({ name: 'Vacanța de toamnă', from: '2026-10-24', to: '2026-11-01', nextWeek: 8, reopens: '2026-11-02' });
    expect(vacationNow(at('2027-02-16'))).toMatchObject({ name: 'Vacanța de schi', nextWeek: 21, reopens: '2027-02-22' });
    expect(vacationNow(at('2027-05-03'))).toMatchObject({ name: 'Vacanța de primăvară', nextWeek: 30, reopens: '2027-05-05' });
    expect(vacationNow(at('2026-08-20'))).toMatchObject({ name: 'Vacanța de vară', nextWeek: 1, reopens: '2026-09-07' });
    expect(vacationNow(at('2027-07-01'))).toMatchObject({ name: 'Vacanța de vară', nextWeek: null, reopens: null });
    expect(vacations().map((v) => v.afterWeek)).toEqual([7, 15, 20, 29]);
    expect(nextCourseWeek(at('2026-12-28'))).toBe(16);
    expect(nextCourseWeek(at('2026-12-08'))).toBe(14);
    expect(nextCourseWeek(at('2027-06-18'))).toBeNull();
  });

  it('keeps the letters in textbook order through the vacations, without gaps', () => {
    // CP: week 3 is A, then every textbook week in a row, whatever the vacations between them
    const letters = SCHOOL_YEAR.slice(WEEKS_BEFORE_LETTERS).map((w) => w.letters);
    const chunks = letterWeeks(CP_LETTER_UNITS);
    letters.forEach((l, i) => expect(l, `week ${i + 3}`).toEqual(chunks[i % chunks.length]));
    expect(letters.slice(0, chunks.length).flat()).toEqual(LETTER_ORDER);
    // the week after the October vacation goes on from the week before it
    expect(SCHOOL_YEAR[6].letters).toEqual(['R', 'C']);
    expect(SCHOOL_YEAR[7].letters).toEqual(['O', 'L']);
  });
});

describe('levels per child', () => {
  it('gives one child a different level without changing the others', () => {
    const base = { names: ['Ana', 'Luca'], themeId: 'toamna', letters: ['A'], letterMode: 'uppercase' as const, difficulty: 'beginner' as const };
    const same = buildGroupPages(base).pages;
    const mixed = buildGroupPages({ ...base, levels: { Luca: 'advanced' } }).pages;
    expect(JSON.stringify(mixed[0])).toBe(JSON.stringify(same[0]));
    expect(JSON.stringify(mixed[1])).not.toBe(JSON.stringify(same[1]));
  });
});

describe('weekly pack', () => {
  it('adds a find-the-letter page per letter of the week after each child sheet', () => {
    const base = { names: ['Ana', 'Luca'], themeId: 'toamna', letters: ['A', 'M'], letterMode: 'uppercase' as const, difficulty: 'beginner' as const };
    expect(buildGroupPages(base).perChild).toEqual([1, 1]);
    expect(buildGroupPages({ ...base, withFindPages: true }).perChild).toEqual([3, 3]);
    expect(buildGroupPages({ ...base, letters: [], withFindPages: true }).perChild).toEqual([1, 1]);
  });
});

describe('a clasa I week kept and reopened', () => {
  it('keeps the letter groups of the plan in a saved draft and a group project, and nothing else', () => {
    expect(sanitizeGroupProject({ letters: ['che', 'chi'] })?.letters).toEqual(['che', 'chi']);
    expect(sanitizeGroupProject({ letters: ['xyz', 'A', 'Ce'] })?.letters).toEqual(['A']);
    expect(parseGroupDraft(JSON.stringify({ letters: ['ghe', 'ghi'] }))?.letters).toEqual(['ghe', 'ghi']);
  });
});
