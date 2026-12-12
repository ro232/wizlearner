import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { MIX_ITEM, MIX_TEST_MAX, type MixTopic } from '@/lib/worksheet/mix-sets';
import { buildTestPages, testPlan } from '@/lib/worksheet/test-pages';
import { deFix } from '@/lib/worksheet/test-text';
import { chosenTopics, mixMaxOf, rowsOf } from '@/lib/worksheet/mix-edit';
import { parseAnswer } from '@/lib/din-poza/answer';

const TEN: MixTopic[] = [
  { t: 'interval', range: 31 }, { t: 'adunari', range: 31 }, { t: 'scaderi', range: 31 }, { t: 'compara', range: 31 },
  { t: 'pare', range: 31 }, { t: 'ordoneaza', range: 31 }, { t: 'propozitie' }, { t: 'silabe' }, { t: 'vecini', range: 31 }, { t: 'sir', range: 31 },
];
const cfg = (mixTopics: MixTopic[]): WorksheetConfig =>
  ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: 'I', mixTopics, mixFormat: 'test' }) as WorksheetConfig;

describe('a test holds up to ten topics (the photo of a two-page contest test)', () => {
  it('the checklist ticks ten for a test, six for a sheet', () => {
    expect(chosenTopics(rowsOf(TEN, mixMaxOf('test')), mixMaxOf('test'))).toHaveLength(MIX_TEST_MAX);
    expect(chosenTopics(rowsOf(TEN))).toHaveLength(6);
  });
  it('sanitize keeps ten topics on a test', () => {
    const c = sanitizeConfig(cfg(TEN));
    expect(c.mixTopics).toHaveLength(10);
  });
  it('every topic gets an item, on two pages at most', () => {
    for (let v = 1; v <= 20; v++) {
      const plan = testPlan(cfg(TEN), v);
      expect(plan.items.length).toBeGreaterThanOrEqual(10);
      expect(plan.pages.length).toBeLessThanOrEqual(2);
      const pages = buildTestPages({ ...cfg(TEN), variantSeed: v }, MIX_ITEM, 'full')!;
      expect(pages.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('Romanian „de” after a number in the story', () => {
  it('drops it for 1–19, keeps it from 20', () => {
    expect(deFix('Sunt 16 de ramuri și 23 de frunze.')).toBe('Sunt 16 ramuri și 23 de frunze.');
    expect(deFix('Are 112 de mere și 120 de pere.')).toBe('Are 112 mere și 120 de pere.');
  });
});

describe('the description keeps <, > and =', () => {
  it('comparare cu <, >, = stays; tags go', () => {
    const codes = new Map<string, string>();
    const a = parseAnswer(JSON.stringify({ detected: 'comparare cu <, >, = și <b>bold</b>', matches: [] }), { codes })!;
    expect(a.detected).toContain('<, >, =');
    expect(a.detected).not.toContain('<b>');
  });
});

describe('the story questions never push a topic out', () => {
  it('eight topics with a story: every topic has its question (two pages if needed)', () => {
    const T: MixTopic[] = [{ t: 'interval', range: 31 }, { t: 'adunari', range: 31 }, { t: 'scaderi', range: 31 }, { t: 'compara', range: 31 }, { t: 'pare', range: 31 }, { t: 'ordoneaza', range: 31 }, { t: 'propozitie' }, { t: 'silabe' }];
    for (let v = 1; v <= 20; v++) {
      const plan = testPlan(cfg(T), v);
      for (const m of T) expect(plan.items.some((i) => i.topic === m.t), `${m.t} v${v}`).toBe(true);
      expect(plan.pages.length).toBeLessThanOrEqual(2);
    }
  });
});
