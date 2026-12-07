import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type ContentCategory, type WorksheetConfig } from '@/types';
import { starterItems } from '@/lib/worksheet/starter';
import { hasContent } from '@/lib/worksheet/layout';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory } from '@/stores/sanitize-config';
import { useWorksheetStore } from '@/stores/worksheet-store';

/** A category switched to in the generator starts with a few items, so the sheet is never empty for no reason. */
const CATEGORIES: ContentCategory[] = ['letters', 'numbers', 'shapes', 'prewrite', 'math', 'games'];
const LEVELS = [undefined, 'presc', 'CP', 'I', 'II', 'III', 'IV'] as const;

describe('the starter items of a category', () => {
  it('every category, every class, both plans: free items the category can draw, and a sheet that downloads', () => {
    for (const category of CATEGORIES) for (const curriculumLevel of LEVELS) for (const tier of ['free', 'full'] as const) {
      const base: WorksheetConfig = { ...DEFAULT_CONFIG, category, ...(curriculumLevel ? { curriculumLevel } : {}) };
      const items = starterItems(category, base, tier);
      const what = `${category} ${curriculumLevel ?? '-'} ${tier}`;
      expect(items.length, what).toBeGreaterThanOrEqual(3);
      for (const i of items) {
        expect(itemFitsCategory(i, category), `${what}: ${i}`).toBe(true);
        expect(isItemAllowed(i, category, tier), `${what}: ${i} is allowed`).toBe(true);
      }
      expect(hasContent({ ...base, selectedItems: items }, tier), what).toBe(true);
    }
  });

  it('letters follow the letter mode; one row per item on the first page', () => {
    expect(starterItems('letters', DEFAULT_CONFIG, 'free')).toEqual(['A', 'B', 'C', 'D']);
    expect(starterItems('letters', { ...DEFAULT_CONFIG, letterMode: 'lowercase' }, 'free')).toEqual(['a', 'b', 'c', 'd']);
    expect(starterItems('letters', { ...DEFAULT_CONFIG, letterMode: 'paired' }, 'free')).toEqual(['Aa', 'Bb', 'Cc', 'Dd']);
    expect(starterItems('numbers', DEFAULT_CONFIG, 'free')).toEqual(['1', '2', '3', '4']);
    // the free plan has three shapes and three patterns
    expect(starterItems('shapes', DEFAULT_CONFIG, 'free')).toEqual(['circle', 'square', 'triangle']);
    expect(starterItems('shapes', DEFAULT_CONFIG, 'full')).toEqual(['circle', 'square', 'triangle', 'star']);
  });

  it('games and math suit the class chosen', () => {
    expect(starterItems('games', { ...DEFAULT_CONFIG, curriculumLevel: 'III' }, 'free')).toEqual(['lect:1', 'orto:1', 'nr:1']);
    expect(starterItems('games', { ...DEFAULT_CONFIG, curriculumLevel: 'CP' }, 'free')).toContain('find:A');
    expect(starterItems('math', { ...DEFAULT_CONFIG, curriculumLevel: 'II' }, 'free')).toContain('mul');
  });

  it('the store itself still starts a category empty: the starter is the generator’s choice, not a restore', () => {
    useWorksheetStore.setState({ config: { ...DEFAULT_CONFIG, selectedItems: ['A'] } });
    useWorksheetStore.getState().setCategory('numbers');
    expect(useWorksheetStore.getState().config.selectedItems).toEqual([]);
  });
});
