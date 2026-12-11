import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { GENERATOR_START } from '@/stores/worksheet-store';
import { LEVEL_LOOK, changedLabel, moreOptionsChanges } from '@/lib/worksheet/more-options';

const sheet = (patch: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...GENERATOR_START, selectedItems: ['A', 'B'], ...patch });
const labels = (c: WorksheetConfig) => moreOptionsChanges(c).map((x) => `${x.group}:${x.label}`);

describe('„Mai multe opțiuni”: what is not as the generator starts it', () => {
  it('nothing for the sheet the generator starts with, nor for the ready-made defaults', () => {
    expect(labels(sheet())).toEqual([]);
    expect(labels({ ...DEFAULT_CONFIG, selectedItems: ['A'] })).toEqual([]);
    // the choices of step 2 are not counted
    expect(labels(sheet({ script: 'cursive', letterMode: 'paired', childName: 'Ana', showLetterIcons: true, alphabet: 'en' }))).toEqual([]);
  });

  it('the look a level sets is the level’s, not a change of its own', () => {
    expect(labels(sheet({ difficulty: 'advanced', ...LEVEL_LOOK.advanced }))).toEqual(['nivel:nivel avansat']);
    expect(labels(sheet({ difficulty: 'advanced', ...LEVEL_LOOK.advanced, letterSize: 'large' }))).toEqual(['nivel:nivel avansat', 'aspect:litere mari ca mărime']);
  });

  it('names each change in its group', () => {
    const c = sheet({
      curriculumLevel: 'I',
      repetitionsPerItem: 3,
      customWords: ['MAMA'],
      guideColor: 'green',
      showDirectionalArrows: false,
      leftHandedMode: true,
      pageLayout: { instruction: 'Scrie frumos.' },
    });
    expect(labels(c)).toEqual([
      'randuri:3 rânduri pentru fiecare',
      'randuri:instrucțiunea ta',
      'cuvinte:un cuvânt de trasat',
      'nivel:clasa I',
      'aspect:linii colorate',
      'avansat:fără săgeți',
      'avansat:pentru stângaci',
    ]);
  });

  it('a setting that does nothing on this kind of sheet is not counted', () => {
    // math: no level, no words to trace; its answers page is
    expect(labels(sheet({ category: 'math', selectedItems: ['add'], difficulty: 'intermediate', ...LEVEL_LOOK.intermediate, customWords: ['MAMA'], mathAnswers: true }))).toEqual(['raspunsuri:pagină cu răspunsuri']);
    // digits on the squares: the background and the size belong to „Unde scrie copilul cifrele” (step 2)
    expect(labels(sheet({ category: 'numbers', selectedItems: ['1'], backgroundPattern: 'patratele', digitSquares: 2, letterSize: 'small', rowsPerPage: 6 }))).toEqual([]);
  });

  it('counts in Romanian', () => {
    expect(changedLabel(1)).toBe('1 schimbată');
    expect(changedLabel(3)).toBe('3 schimbate');
    expect(changedLabel(20)).toBe('20 de schimbate');
  });
});
