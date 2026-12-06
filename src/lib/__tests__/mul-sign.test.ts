import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { sanitizePackItems } from '@/stores/pack-store';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { configForSaving } from '@/lib/worksheet/saved';
import { gameKeySections } from '@/lib/worksheet/game-keys';
import { evaluationPageSplit } from '@/lib/worksheet/evaluation';
import { m34Items, m34Sheet, evaluate } from '@/lib/worksheet/m34';
import { CROSS, DOT, mulSignOf, shownSign, times, withMulSign } from '@/lib/worksheet/mul-sign';
import { gameItemMultiplies, hasMultiplication } from '@/lib/worksheet/mul-sign-items';
import { mulExercises } from '@/lib/worksheet/multiply';
import { rowText, tableRows } from '@/lib/worksheet/number-tables';
import { rng } from '@/lib/worksheet/math';
import { buildTablePosterPages } from '@/lib/printables/tables';
import { buildPrintablePages, DEFAULT_PRINTABLE, EMPTY_TEXT, sanitizePrintable } from '@/lib/printables';
import { createHomeworkToken, verifyHomeworkToken } from '@/lib/homework/token';

const math = (extra: Partial<WorksheetConfig>): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'math', ...extra });
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const texts = (pages: PageOps[]) => pages.flatMap((p) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : [])));
const cross = (c: WorksheetConfig): WorksheetConfig => ({ ...c, mulSign: 'x' });
/** The „·” left in a sheet printed with „×”: only separators, a word on each side („4.1 · Matematică”, „continuare · Textul”). */
const SEPARATOR = /\S · \p{L}/u;

// the sheets with a multiplication, each with a class (its curriculum line holds a „·” separator) and the answers page
const MATH_SHEETS: Record<string, WorksheetConfig> = {
  'înmulțiri, tabla cu 3': math({ selectedItems: ['mul'], mathTable: 3, mathAnswers: true, curriculumLevel: 'II' }),
  'înmulțiri amestecate': math({ selectedItems: ['mul', 'mulmiss'], mathAnswers: true, curriculumLevel: 'II', mathSeed: 5 }),
  'numărul lipsă, tabla cu 7': math({ selectedItems: ['mulmiss'], mathTable: 7, mathAnswers: true }),
  'grupe egale 0–1000': math({ selectedItems: ['groups'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II' }),
  'tabla înmulțirii parțială': math({ selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [4, 5, 6], version: 'partial', missing: 5 }, mathAnswers: true, curriculumLevel: 'II' }),
  'tabla înmulțirii goală (toate)': math({ selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], version: 'empty', missing: 5 }, mathAnswers: true }),
  'evaluare cu înmulțiri': math({ selectedItems: ['add', 'mul', 'mulmiss'], mathRange: 100, evaluation: true, curriculumLevel: 'II' }),
};
// every item of clasa a III-a – a IV-a and of mem.ts that prints a multiplication (all the others: none, checked below)
const M34_MUL = ['ops:1', 'ops:2', 'ops:3', 'ops:4', 'inm:1', 'inm:2', 'inm:3', 'inm:4', 'prob:2', 'prob:3', 'prob:4', 'per:1'];
const MEM_MUL = ['terms:5', 'terms:6', 'regular:3', 'regular:4'];

describe('„Semnul înmulțirii”: the setting', () => {
  it('sanitizeConfig keeps only the cross; the dot is the field unset', () => {
    expect(sanitizeConfig({ ...DEFAULT_CONFIG, mulSign: 'x' }).mulSign).toBe('x');
    for (const v of [undefined, null, 'X', '×', 'dot', 1, true, {}]) expect('mulSign' in sanitizeConfig({ ...DEFAULT_CONFIG, mulSign: v })).toBe(false);
    // a sheet without the setting comes out exactly as before
    expect(sanitizeConfig(DEFAULT_CONFIG)).toEqual(DEFAULT_CONFIG);
  });

  it('carries through saved sheets, pack items and homework links', () => {
    const config = sanitizeConfig(cross(math({ selectedItems: ['mul'], mathTable: 3, childName: 'Ana' })));
    expect(configForSaving(config).mulSign).toBe('x');
    const [item] = sanitizePackItems([{ id: 'a', title: 'Înmulțiri', pages: 1, config }]);
    expect(item.config.mulSign).toBe('x');
    expect(item.config.childName).toBe('');
    const key = Buffer.alloc(32, 7);
    const now = Date.now();
    const res = verifyHomeworkToken(createHomeworkToken({ kind: 'sheet', config, tier: 'full', expiresAt: now + 86_400_000 } as never, key), [key], now);
    expect(res.ok && res.homework.kind === 'sheet' && res.homework.config.mulSign).toBe('x');
  });

  it('mulSignOf and withMulSign: „·” unless asked, the sign restored after a build (even one that throws)', () => {
    expect(mulSignOf(DEFAULT_CONFIG)).toBe(DOT);
    expect(mulSignOf({ mulSign: 'x' })).toBe(CROSS);
    expect(mulSignOf(null)).toBe(DOT);
    expect(times()).toBe(DOT);
    expect(withMulSign(CROSS, () => times())).toBe(CROSS);
    expect(() => withMulSign(CROSS, () => { throw new Error('x'); })).toThrow();
    expect(times()).toBe(DOT);
    expect(shownSign('3 · 4', CROSS)).toBe('3 × 4');
    expect(shownSign('3 · 4')).toBe('3 · 4');
  });

  it('the small builders take the sign as an argument', () => {
    expect(mulExercises('mul', 3, rng(1), 20, CROSS).every((e) => e.cells[1] === CROSS)).toBe(true);
    expect(mulExercises('mul', 3, rng(1)).every((e) => e.cells[1] === DOT)).toBe(true);
    expect(rowText('mul', tableRows('mul', 3)[3], CROSS)).toBe('3 × 4 = 12');
    expect(rowText('mul', tableRows('mul', 3)[3])).toBe('3 · 4 = 12');
    expect(rowText('add', tableRows('add', 3)[3], CROSS)).toBe('3 + 4 = 7');
    // the order of operations reads both signs
    expect(evaluate('2 × (3 + 4) − 10 : 5')).toBe(evaluate('2 · (3 + 4) − 10 : 5'));
  });
});

describe('„Semnul înmulțirii: ×” on the sheets', () => {
  for (const [name, config] of Object.entries(MATH_SHEETS)) {
    it(`${name}: every multiplication printed with „×”, the same texts otherwise; separators keep their „·”`, () => {
      const dot = texts(buildWorksheetPages(config, 'full'));
      const x = texts(buildWorksheetPages(cross(config), 'full'));
      expect(dot.join('\n')).not.toContain(CROSS);
      expect(x.join('\n')).toContain(CROSS);
      // the same sheet, sign for sign: the cross where the dot was, nowhere else
      expect(x.map((t) => t.replace(/×/g, DOT))).toEqual(dot);
      for (const t of x) if (t.includes(DOT)) expect(t, t).toMatch(SEPARATOR);
      // the curriculum line, when the sheet has one, keeps its separator
      if (config.curriculumLevel && !config.evaluation) expect(x.some((t) => t.startsWith('Competen'))).toBe(true);
    });
  }

  it('a one-page sheet: the curriculum line keeps „ · ” between the competence and the programme', () => {
    const x = texts(buildWorksheetPages(cross(math({ selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [3], version: 'full', missing: 5 }, curriculumLevel: 'II' })), 'full'));
    expect(x).toContain('Competența specifică 1.5 · Matematică și explorarea mediului, clasa a II-a');
    expect(x.filter((t) => t === CROSS)).toHaveLength(10);
  });

  it('clasa a III-a – a IV-a: every operator „×”, the answers the same numbers', () => {
    for (const item of M34_MUL) {
      const config = games([item], { mathAnswers: true, curriculumLevel: item.endsWith(':3') || item.endsWith(':4') ? 'IV' : 'III' });
      const x = texts(buildWorksheetPages(cross(config), 'full'));
      expect(x.join('\n'), item).toContain(CROSS);
      for (const t of x) if (t.includes(DOT)) expect(t, `${item}: ${t}`).toMatch(SEPARATOR);
      // the answers page: the same answers, sign for sign
      const key = (c: WorksheetConfig) => JSON.stringify(gameKeySections(c, 'full'));
      expect(key(cross(config)).replace(/×/g, DOT), item).toBe(key(config));
      expect(key(config)).not.toContain(CROSS);
    }
  });

  it('clasa a III-a – a IV-a: no „·” is left in the data of any sheet (the drawn dots come only from it)', () => {
    for (const item of m34Items()) expect(withMulSign(CROSS, () => JSON.stringify(m34Sheet(item))), item).not.toContain(DOT);
  });

  it('„Termenii operațiilor”, „Regularități” (clasa a II-a): the drawn dot becomes the printed „×”, in the answers too', () => {
    for (const item of MEM_MUL) {
      const config = games([item], { mathAnswers: true, curriculumLevel: 'II' });
      const x = texts(buildWorksheetPages(cross(config), 'full'));
      expect(x.join('\n'), item).toContain(CROSS);
      for (const t of x) if (t.includes(DOT)) expect(t, `${item}: ${t}`).toMatch(SEPARATOR);
      const key = (c: WorksheetConfig) => JSON.stringify(gameKeySections(c, 'full'));
      expect(key(cross(config)).replace(/×/g, DOT), item).toBe(key(config));
    }
  });

  it('a games evaluation with multiplications, and its page count', () => {
    const config = games(['ops:1', 'inm:1', 'inm:3'], { evaluation: true, curriculumLevel: 'III' });
    const x = buildWorksheetPages(cross(config), 'full');
    expect(texts(x).join('\n')).toContain(CROSS);
    for (const t of texts(x)) if (t.includes(DOT)) expect(t, t).toMatch(SEPARATOR);
    const split = evaluationPageSplit(cross(config), 'full')!;
    expect(split.pupil + split.key).toBe(x.length);
  });

  it('sheets without a multiplication print the same with either setting', () => {
    for (const config of [math({ selectedItems: ['add', 'sub', 'div'], mathRange: 100, mathAnswers: true }), games(['nr:1', 'lect:1', 'find:A']), { ...DEFAULT_CONFIG, selectedItems: ['A'] }]) {
      expect(JSON.stringify(buildWorksheetPages(cross(config), 'full'))).toBe(JSON.stringify(buildWorksheetPages(config, 'full')));
    }
  });
});

describe('„Semnul înmulțirii”: when the generator offers it', () => {
  it('math: multiplications, the table of multiplication, equal groups with the product', () => {
    expect(hasMultiplication(math({ selectedItems: ['mul'] }))).toBe(true);
    expect(hasMultiplication(math({ selectedItems: ['mulmiss'] }))).toBe(true);
    expect(hasMultiplication(math({ selectedItems: ['div', 'add'] }))).toBe(false);
    expect(hasMultiplication(math({ selectedItems: ['tables'] }))).toBe(true); // the default table: multiplication
    expect(hasMultiplication(math({ selectedItems: ['tables'], mathTables: { op: 'add', numbers: [2], version: 'full', missing: 5 } }))).toBe(false);
    expect(hasMultiplication(math({ selectedItems: ['groups'], mathRange: 1000 }))).toBe(true);
    expect(hasMultiplication(math({ selectedItems: ['groups'], mathRange: 20 }))).toBe(false);
    expect(hasMultiplication({ ...DEFAULT_CONFIG, selectedItems: ['A'] })).toBe(false);
  });

  it('games: the items that print one', () => {
    for (const item of M34_MUL) expect(gameItemMultiplies(item), item).toBe(true);
    for (const item of MEM_MUL) expect(gameItemMultiplies(item), item).toBe(true);
    for (const item of m34Items().filter((i) => !M34_MUL.includes(i))) expect(gameItemMultiplies(item), item).toBe(false);
    for (const item of ['terms:1', 'terms:4', 'regular:1', 'regular:2', 'lect:1', 'find:A', 'count:10']) expect(gameItemMultiplies(item), item).toBe(false);
    expect(hasMultiplication(games(['find:A', 'inm:2']))).toBe(true);
    expect(hasMultiplication(games(['find:A', 'sound:A']))).toBe(false);
  });
});

describe('„Semnul înmulțirii” on the poster (/planse)', () => {
  for (const style of ['list', 'grid'] as const) {
    it(`${style}: „×” for the cross, the same poster otherwise`, () => {
      const dot = texts(buildTablePosterPages({ op: 'mul', style, border: 'simple' }, 'full'));
      const x = texts(buildTablePosterPages({ op: 'mul', style, border: 'simple', mulSign: 'x' }, 'full'));
      expect(x.join('\n')).toContain(CROSS);
      expect(x.join('\n')).not.toContain(DOT);
      expect(x.map((t) => t.replace(/×/g, DOT))).toEqual(dot);
    });
  }

  it('the printable settings keep the cross, and only it; the addition poster is unchanged', () => {
    expect(sanitizePrintable({ ...DEFAULT_PRINTABLE, mulSign: 'x' }).mulSign).toBe('x');
    expect('mulSign' in sanitizePrintable({ ...DEFAULT_PRINTABLE, mulSign: 'y' })).toBe(false);
    expect(sanitizePrintable(DEFAULT_PRINTABLE)).toEqual(DEFAULT_PRINTABLE);
    const tables = { ...DEFAULT_PRINTABLE, kind: 'tables' as const };
    expect(texts(buildPrintablePages({ ...tables, mulSign: 'x' }, EMPTY_TEXT, 'full')).join('\n')).toContain(CROSS);
    expect(JSON.stringify(buildPrintablePages({ ...tables, tableOp: 'add', mulSign: 'x' }, EMPTY_TEXT, 'full'))).toBe(JSON.stringify(buildPrintablePages({ ...tables, tableOp: 'add' }, EMPTY_TEXT, 'full')));
  });
});
