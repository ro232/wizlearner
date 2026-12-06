import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type LetterMode, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { hasIcon } from '@/lib/hints/icons';
import { ALPHABETS } from '@/lib/glyphs/data';
import { LETTER_GROUPS, groupInMode } from '@/lib/worksheet/letter-groups';
import { TEST_PICTURES, letterTestData, testPictureMode } from '@/lib/worksheet/letter-test';
import { buildLetterTestPages, letterTestOutline, testGrid } from '@/lib/worksheet/letter-test-pages';
import { buildWorksheetPages, hasContent } from '@/lib/worksheet/layout';
import { isLetterTest } from '@/lib/worksheet/lesson';
import { defaultSheetName } from '@/lib/worksheet/saved';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { sheetCompetenceLabel } from '@/lib/curriculum/sheet';
import { buildCatalog } from '@/lib/catalog';
import { packSheetConfig } from '@/lib/pack/assemble';
import { createHomeworkToken, homeworkKeys, verifyHomeworkToken } from '@/lib/homework/token';
import { opsOutside } from './bounds';
import { textOverlaps, texts } from './drawn';

const LETTERS = ALPHABETS.ro;
const ITEMS: string[] = [...LETTERS, ...LETTER_GROUPS];
const MODES: LetterMode[] = ['uppercase', 'lowercase', 'paired'];
const lesson = { counts: { letter: 4, syll: 1, words: 3, sentence: 2 }, test: true as const };
const itemIn = (key: string, mode: LetterMode) =>
  (LETTER_GROUPS as readonly string[]).includes(key) ? groupInMode(key, mode) : mode === 'uppercase' ? key : mode === 'lowercase' ? key.toLocaleLowerCase('ro') : `${key}${key.toLocaleLowerCase('ro')}`;
const test = (over: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, selectedItems: ['M'], lesson, ...over }) as WorksheetConfig;
const inside = (p: PageOps) => opsOutside(p, { minX: 0, minY: 0, maxX: p.width, maxY: p.height });
const strings = (p: PageOps) => texts(p).map((t) => t.text);

describe('„Test scurt”: the pictures (or words) task', () => {
  it('the kind of task follows the pictures there are: at the start, heard inside, the group, or written words', () => {
    expect(['M', 'A', 'B', 'C', 'S', 'Ș', 'U', 'Z'].map(testPictureMode)).toEqual(Array(8).fill('start'));
    expect(['Ă', 'Â', 'E', 'N', 'Ț'].map(testPictureMode)).toEqual(Array(5).fill('inside'));
    expect(['ce', 'ci', 'ge', 'che', 'chi', 'ghe'].map(testPictureMode)).toEqual(Array(6).fill('group'));
    // too few pictures: written words
    expect(['Î', 'H', 'J', 'K', 'Q', 'W', 'X', 'Y', 'gi', 'ghi'].map(testPictureMode)).toEqual(Array(10).fill('words'));
  });

  it('every letter and group, ten variants: six choices, three right; the right ones have it, the wrong ones never do', () => {
    for (const item of ITEMS)
      for (let v = 1; v <= 10; v++) {
        const d = letterTestData(item, v)!;
        expect(d, item).toBeTruthy();
        expect(d.choices, `${item} ${v}`).toHaveLength(6);
        expect(new Set(d.choices.map((c) => c.word)).size, `${item} ${v}`).toBe(6);
        const yes = d.choices.filter((c) => c.correct).map((c) => c.word);
        const no = d.choices.filter((c) => !c.correct).map((c) => c.word);
        expect(yes, `${item} ${v}`).toHaveLength(3);
        const k = d.key;
        for (const w of yes) {
          if (d.mode === 'start') expect(w.startsWith(k), `${item}: ${w}`).toBe(true);
          else expect(w.includes(k), `${item}: ${w}`).toBe(true);
        }
        for (const w of no) {
          if (d.mode === 'start') expect(w.startsWith(k), `${item}: ${w}`).toBe(false);
          else expect(w.includes(k), `${item}: ${w}`).toBe(false);
        }
        // the start of a C or G word is its own sound: no „ceas” among „începe cu C”
        if (d.mode === 'start' && (k === 'c' || k === 'g')) for (const w of yes) expect(/^[cg][eih]/.test(w), w).toBe(false);
        // pictures only where an icon exists; written words have none
        for (const c of d.choices) expect(d.mode === 'words' ? c.picture === undefined : !!c.picture && hasIcon(c.picture), `${item}: ${c.word}`).toBe(true);
      }
  });

  it('a letter is heard as itself in the right pictures: not in a diphthong, a group or a final short i', () => {
    for (const item of ['A', 'E', 'I', 'O', 'U', 'Ă'])
      for (let v = 1; v <= 10; v++)
        for (const c of letterTestData(item, v)!.choices.filter((x) => x.correct)) {
          expect(c.word, item).not.toMatch(item === 'E' ? /^[^e]*(ce|ge|che|ghe|ea|ie|eo)[^e]*$/ : /^$/);
          if (item === 'I') expect(c.word).not.toMatch(/^i[aeou]/);
        }
    // the twin letters are never the wrong picture of each other (Â and Î are the same sound)
    for (let v = 1; v <= 10; v++) for (const c of letterTestData('Â', v)!.choices.filter((x) => !x.correct)) expect(c.word).not.toMatch(/[âîaă]/);
  });

  it('the pictures it may show all exist and have one name (the doubtful ones are left out)', () => {
    for (const [w, p] of TEST_PICTURES) expect(hasIcon(p), w).toBe(true);
    for (const w of ['pom', 'câine', 'floare', 'pian', 'usturoi']) expect(TEST_PICTURES.has(w), w).toBe(false);
    for (const w of ['cheie', 'ochi', 'geam', 'gheată', 'ghem']) expect(TEST_PICTURES.has(w), w).toBe(true);
  });

  it('syllables and words to copy and to read have the letter or the group; a letter without syllables copies two words', () => {
    for (const item of ITEMS)
      for (let v = 1; v <= 5; v++) {
        const d = letterTestData(item, v)!;
        for (const x of [...d.copySyllables, ...d.copyWords, ...d.readSyllables, ...d.readWords]) expect(x.includes(d.key), `${item}: ${x}`).toBe(true);
        expect(d.copyWords.length, item).toBe(d.copySyllables.length ? 1 : 2);
        expect(d.copySyllables.length, item).toBeLessThanOrEqual(3);
        expect(d.readSyllables.length + d.readWords.length, item).toBeGreaterThanOrEqual(2);
      }
  });

  it('the same variant is the same test; „Altă variantă” changes it', () => {
    for (const item of ITEMS) {
      expect(letterTestData(item, 4)).toEqual(letterTestData(item, 4));
      expect(testGrid(item, 'lowercase', false, 4)).toEqual(testGrid(item, 'lowercase', false, 4));
    }
    const changed = ITEMS.filter((item) => JSON.stringify([letterTestData(item, 1), testGrid(item, 'uppercase', false, 1)]) !== JSON.stringify([letterTestData(item, 2), testGrid(item, 'uppercase', false, 2)]));
    expect(changed).toEqual(ITEMS);
  });
});

describe('„Test scurt”: the letter grid', () => {
  it('six of twenty (five of fifteen for a group) are the answer; no other cell is, nor a sign drawn the same', () => {
    for (const key of ITEMS)
      for (const mode of MODES)
        for (const cursive of [false, true])
          for (let v = 1; v <= 4; v++) {
            const g = testGrid(itemIn(key, mode), mode, cursive, v)!;
            const group = (LETTER_GROUPS as readonly string[]).includes(key);
            expect(g.cells, `${key} ${mode}`).toHaveLength(group ? 15 : 20);
            expect(g.cells.filter((c) => g.targets.includes(c)), `${key} ${mode}`).toHaveLength(group ? 5 : 6);
            if (mode === 'paired' && !group) expect(g.targets).toEqual([key, key.toLocaleLowerCase('ro')]);
            for (const c of g.cells.filter((x) => !g.targets.includes(x))) {
              expect(c.toLocaleLowerCase('ro'), `${key} ${mode}: ${c}`).not.toBe(key.toLocaleLowerCase('ro'));
              if (g.targets.includes('l')) expect(c).not.toBe('I');
              if (g.targets.includes('I')) expect(c).not.toBe('l');
            }
          }
  });

  it('the look-alikes are there: m among n and w, ă among a and â', () => {
    const m = testGrid('m', 'lowercase', false, 1)!.cells;
    expect(m.filter((c) => c === 'n' || c === 'w').length).toBeGreaterThanOrEqual(4);
    const a = testGrid('Ă', 'uppercase', false, 1)!.cells;
    expect(a.some((c) => c === 'A' || c === 'Â')).toBe(true);
  });
});

describe('„Test scurt”: the page', () => {
  it('one A4 page for every letter and group, in every mode and script, all on the page, no text over another', () => {
    for (const key of ITEMS)
      for (const mode of MODES)
        for (const script of ['print', 'cursive'] as const) {
          const pages = buildWorksheetPages(test({ selectedItems: [itemIn(key, mode)], letterMode: mode, script, curriculumLevel: 'I' }), 'full');
          expect(pages, `${key} ${mode} ${script}`).toHaveLength(1);
          expect(inside(pages[0]), `${key} ${mode} ${script}`).toEqual([]);
          expect(textOverlaps(pages[0]), `${key} ${mode} ${script}`).toEqual([]);
        }
  });

  it('five numbered tasks with their scores, the total of them, the calificativ and „Acum pot”', () => {
    const page = buildWorksheetPages(test({ curriculumLevel: 'CP', childName: 'Ana' }), 'full')[0];
    const t = strings(page);
    expect(t[0]).toBe('Test scurt — Litera M');
    expect(t).toContain('Nume: Ana     Data: ____________');
    const heads = t.filter((x) => /^\d\. /.test(x));
    expect(heads.map((h) => h.slice(0, 2))).toEqual(['1.', '2.', '3.', '4.', '5.']);
    expect(heads[0]).toBe('1. Încercuiește litera M.');
    expect(heads[1]).toBe('2. Încercuiește imaginile al căror nume începe cu M.');
    expect(heads[2]).toBe('3. Scrie singur litera M, pornind de la punct.');
    const scores = t.filter((x) => /^____ \/ \d+$/.test(x)).map((x) => Number(x.split('/ ')[1]));
    expect(scores).toHaveLength(5);
    expect(scores[0]).toBe(6);
    expect(scores[1]).toBe(3);
    expect(t).toContain(`Total: ____ / ${scores.reduce((a, b) => a + b, 0)}`);
    for (const g of ['Calificativ:', 'FB', 'B', 'S', 'I', 'Acum pot:', 'Pot singur', 'Mai exersez', 'Am nevoie de ajutor']) expect(t).toContain(g);
    // the faces are drawn, not emoji
    expect(texts(page).some((x) => x.emoji)).toBe(false);
    expect(t).toContain('Competențele specifice 1.3, 3.1, 4.1 · Comunicare în limba română, clasa pregătitoare');
    expect(letterTestOutline(test(), 'full').map((x) => x.prompt)).toEqual(heads);
  });

  it('the answers page: on request, ringed letters and pictures, the calificative; no curriculum line', () => {
    const config = test({ selectedItems: ['Aa'], letterMode: 'paired', script: 'cursive', curriculumLevel: 'I', mathAnswers: true });
    const pages = buildWorksheetPages(config, 'full');
    expect(pages).toHaveLength(2);
    const key = strings(pages[1]);
    expect(key[0]).toBe('Răspunsuri');
    expect(key).toContain('Răspunsurile încercuite');
    expect(key.some((x) => x.startsWith('Calificative orientative'))).toBe(true);
    expect(key.some((x) => x.startsWith('Competen'))).toBe(false);
    const d = letterTestData('Aa', 1)!;
    expect(key).toContain(`Se încercuiesc: ${d.choices.filter((c) => c.correct).map((c) => c.word).join(', ')}.`);
    expect(inside(pages[1])).toEqual([]);
    // the places of the letters on the key are those of the grid
    const g = testGrid('Aa', 'paired', true, 1)!;
    const row1 = g.cells.slice(0, 10).map((c, i) => (g.targets.includes(c) ? i + 1 : 0)).filter(Boolean);
    expect(key.find((x) => x.startsWith('Rândul 1:'))).toContain(row1.join(', '));
  });

  it('grădiniță: no scores and no calificativ, the self-assessment stays; clasa a II-a and handwriting in CP get no CP code', () => {
    const t = strings(buildWorksheetPages(test({ curriculumLevel: 'presc' }), 'full')[0]);
    expect(t.some((x) => x.startsWith('Total:') || /^____ \//.test(x))).toBe(false);
    expect(t).toContain('Acum pot:');
    expect(sheetCompetenceLabel(test({ script: 'cursive', selectedItems: ['Mm'], letterMode: 'paired' }), 'CP')).toBeNull();
    expect(sheetCompetenceLabel(test({ selectedItems: ['Ă'] }), 'CP')).toBe('Competențele specifice 3.1, 4.1 · Comunicare în limba română, clasa pregătitoare');
    expect(sheetCompetenceLabel(test({ selectedItems: ['Mm'], letterMode: 'paired', script: 'cursive' }), 'I')).toBe('Competențele specifice 1.3, 3.1, 4.1 · Comunicare în limba română, clasa I');
    expect(sheetCompetenceLabel(test({ selectedItems: ['X'] }), 'I')).toBe('Competența specifică 3.1 · Comunicare în limba română, clasa I');
  });

  it('a letter of the full version on the free plan: no test page (the lesson rules), A–E have one', () => {
    expect(buildLetterTestPages(test({ selectedItems: ['M'] }), 'free')).toEqual([]);
    expect(hasContent(test({ selectedItems: ['M'] }), 'free')).toBe(false);
    const free = buildLetterTestPages(test({ selectedItems: ['A'] }), 'free');
    expect(free).toHaveLength(1);
    expect(strings(free[0]).some((x) => x.startsWith('1. Încercuiește litera A'))).toBe(true);
  });
});

describe('„Test scurt”: settings, preset, store', () => {
  it('sanitizeConfig keeps the test only as true, on a Romanian letter sheet; a lesson without it stays as it was', () => {
    expect(sanitizeConfig(test()).lesson).toEqual(lesson);
    expect(sanitizeConfig({ ...test(), lesson: { ...lesson, test: 'da' } }).lesson?.test).toBeUndefined();
    expect('test' in sanitizeConfig({ ...test(), lesson: { counts: lesson.counts } }).lesson!).toBe(false);
    expect(sanitizeConfig({ ...test(), category: 'games' }).lesson).toBeUndefined();
    expect(sanitizeConfig({ ...test(), alphabet: 'en' }).lesson).toBeUndefined();
    const once = sanitizeConfig(test({ mathAnswers: true, variantSeed: 3, selectedItems: ['che', 'M'] }));
    expect(once.selectedItems).toEqual(['che']);
    expect(sanitizeConfig(once)).toEqual(once);
    expect(isLetterTest(once)).toBe(true);
  });

  it('the preset opens the test (capitals in CP, handwriting in clasa I) with its answers page; it is in the catalogue', () => {
    const p = presetById('test-litera')!;
    const cp = presetConfig(p, 'CP');
    const i = presetConfig(p, 'I');
    expect(isLetterTest(cp) && isLetterTest(i)).toBe(true);
    expect(sanitizeConfig(cp)).toEqual(cp);
    expect(buildWorksheetPages(cp, 'full')).toHaveLength(2);
    expect(strings(buildWorksheetPages(i, 'full')[0])).toContain('1. Încercuiește literele M și m.');
    const entry = buildCatalog().find((e) => e.id === 'fisa:test-litera')!;
    expect(entry).toMatchObject({ levels: ['CP', 'I'], answers: true, codes: { CP: ['1.3', '3.1', '4.1'], I: ['1.3', '3.1', '4.1'] } });
    expect(defaultSheetName(cp)).toBe('Test scurt: M');
  });

  it('a homework link and the pack carry the test as it is', () => {
    const KEY = homeworkKeys({ HOMEWORK_LINK_SECRET: 'test-secret-0123456789abcdef' })[0];
    const config = sanitizeConfig(test({ selectedItems: ['che'], letterMode: 'lowercase', variantSeed: 5, curriculumLevel: 'I' }));
    const now = Date.UTC(2026, 11, 6);
    const res = verifyHomeworkToken(createHomeworkToken({ kind: 'sheet', config, tier: 'full', expiresAt: now + 86_400_000 } as never, KEY), [KEY], now);
    expect(res.ok && res.homework.kind === 'sheet' && res.homework.config).toEqual(sanitizeConfig({ ...config, childName: '' }));
    expect(res.ok && res.homework.kind === 'sheet' && res.homework.config.lesson?.test).toBe(true);
    const packed = packSheetConfig(config, 'Ioana');
    expect(packed.lesson?.test).toBe(true);
    expect(strings(buildWorksheetPages(packed, 'full')[0])).toContain('Nume: Ioana     Data: ____________');
  });

  describe('the store', () => {
    beforeEach(() => useWorksheetStore.getState().resetConfig());

    it('„Test scurt” starts on the letter chosen, keeps it through a new letter and a new mode, and goes back to the lesson', () => {
      const s = useWorksheetStore.getState;
      s().setCategory('letters');
      s().toggleItem('B');
      s().toggleItem('C');
      s().setLetterTest(true);
      expect(s().config.selectedItems).toEqual(['B']);
      expect(s().config.lesson?.test).toBe(true);
      s().setLessonItem('che');
      expect(s().config.lesson?.test).toBe(true);
      s().setLetterMode('uppercase');
      expect(s().config.selectedItems).toEqual(['CHE']);
      expect(s().config.lesson?.test).toBe(true);
      s().setLessonMode(true);
      expect(s().config.lesson).toBeTruthy();
      expect(s().config.lesson?.test).toBeUndefined();
      s().setLetterTest(true);
      s().setLessonMode(false);
      expect(s().config.lesson).toBeUndefined();
    });
  });
});
