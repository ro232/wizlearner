import { describe, expect, it } from 'vitest';
import { lessonTextFor, parseLetterParam, weekLetterHref, weekSheetLinks, withWeekLetters } from '@/lib/curriculum/week-sheets';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I } from '@/lib/calendar';

const cfg = (id: string, level: 'CP' | 'I') => presetConfig(presetById(id)!, level);

describe('„litera” in a generator link', () => {
  it('takes the letters and groups of the plan only, in the plan’s spelling', () => {
    expect(parseLetterParam('M')).toEqual(['M']);
    expect(parseLetterParam('m')).toEqual(['M']);
    expect(parseLetterParam('ş')).toEqual(['Ș']); // the cedilla form is the same letter
    expect(parseLetterParam('CE')).toEqual(['ce']);
    expect(parseLetterParam('M,U')).toEqual(['M', 'U']);
    for (const bad of [null, '', 'MM', 'Mm', 'xyz', '1', '<b>', 'M,U,N', 'M,', 'ç', 'ce'.repeat(10)]) expect(parseLetterParam(bad), String(bad)).toBeNull();
  });

  it('opens the lesson and the test on the letter, in the class’s letter mode', () => {
    const cp = sanitizeConfig(withWeekLetters(cfg('lectia-literei', 'CP'), 'lectia-literei', ['A'], { words: ['apă', 'ac'], sentence: 'Ana bea apă.' })!);
    expect(cp.selectedItems).toEqual(['A']);
    expect(cp.lesson).toMatchObject({ words: ['apă', 'ac'], sentence: 'Ana bea apă.' });
    const i = sanitizeConfig(withWeekLetters(cfg('lectia-literei', 'I'), 'lectia-literei', ['ce'])!);
    expect(i.selectedItems).toEqual(['Ce']);
    expect(i.lesson?.words).toBeUndefined(); // the lesson panel fills them
    expect(i.lesson?.sentence).toBeUndefined(); // the preset's „Mama are mere.” has no ce
    const test = sanitizeConfig(withWeekLetters(cfg('test-litera', 'I'), 'test-litera', ['Ș'], { words: ['șarpe'] })!);
    expect(test.selectedItems).toEqual(['Șș']);
    expect(test.lesson).toMatchObject({ test: true });
    expect(test.lesson?.words).toBeUndefined();
  });

  it('opens „Găsește litera” on the week’s letters, not on letter groups', () => {
    expect(sanitizeConfig(withWeekLetters(cfg('gaseste-litera', 'CP'), 'gaseste-litera', ['M', 'U'])!).selectedItems).toEqual(['find:M', 'find:U']);
    expect(withWeekLetters(cfg('gaseste-litera', 'I'), 'gaseste-litera', ['ce', 'ci'])).toBeNull();
    // other presets ignore the parameter
    expect(withWeekLetters(cfg('citire-litere-lipsa', 'CP'), 'citire-litere-lipsa', ['M'])).toBeNull();
  });

  it('gives a lesson the words and the sentence of the ready lists', async () => {
    const m = await lessonTextFor('M');
    // the same as the preset, which is the lesson of M
    expect(m.words).toEqual(cfg('lectia-literei', 'CP').lesson!.words);
    expect(m.sentence).toBe('Mama are mere.');
    expect((await lessonTextFor('che')).words!.every((w) => w.includes('che'))).toBe(true);
  });
});

describe('the sheets of a week', () => {
  it('lists 3–5 sheets for every week of both plans, each opening something', () => {
    for (const [year, plan] of [[SCHOOL_YEAR, 'CP'], [SCHOOL_YEAR_CLASA_I, 'I']] as const)
      for (const w of year) {
        const links = weekSheetLinks(w.letters, plan);
        expect(links.length, `week ${w.week}`).toBeGreaterThanOrEqual(3);
        expect(links.length, `week ${w.week}`).toBeLessThanOrEqual(5);
        expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
        for (const l of links) {
          const url = new URL(l.href, 'https://x.ro');
          const letters = parseLetterParam(url.searchParams.get('litera'));
          const id = url.searchParams.get('fisa');
          if (!id) continue;
          expect(url.searchParams.get('clasa')).toBe(plan);
          const base = cfg(id, plan);
          const opened = sanitizeConfig((letters && withWeekLetters(base, id, letters)) || base);
          expect(opened.selectedItems.length, l.href).toBeGreaterThan(0);
          if (url.searchParams.has('litera')) expect(letters, l.href).not.toBeNull();
        }
      }
  });

  it('writes the address the generator reads', () => {
    expect(weekLetterHref('lectia-literei', 'CP', ['Ș'])).toBe('/generator?fisa=lectia-literei&clasa=CP&litera=%C8%98');
    expect(weekLetterHref('gaseste-litera', 'I', ['M', 'U'])).toBe('/generator?fisa=gaseste-litera&clasa=I&litera=M%2CU');
  });
});
