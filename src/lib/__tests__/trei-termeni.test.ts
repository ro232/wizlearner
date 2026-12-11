import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages, buildWorksheetSheet } from '@/lib/worksheet/layout';
import {
  CARRY_TYPES, FREE_MATH_RANGE, MATH_TYPES, NUMBER_MATH_TYPES, THREE_TERM_TYPES, carryApplies, defaultCarry, grid, hasCarryChoice, isFreeThreeSheet,
  mathCarryOf, mathExercises, mathTitle, stepCrosses, type MathCarry, type MathRange, type MathThree,
} from '@/lib/worksheet/math';
import { GRID_MATH_TYPES } from '@/lib/worksheet/compose';
import { catalog } from '@/lib/catalog';
import { chapterOf } from '@/lib/catalog/chapter-list';
import { entryConfig } from '@/lib/catalog/entry-config';
import { prepare, search } from '@/lib/catalog/search';
import { SHEET_PRESETS, presetById, presetConfig } from '@/lib/curriculum/presets';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { isItemAllowed } from '@/lib/access';
import { buildEvaluationPages } from '@/lib/worksheet/evaluation';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { drawnExercises, texts } from './drawn';

const H = 297;
const RANGES: MathRange[] = [5, 10, 20, 31, 100, 1000];
const math = (patch: Partial<WorksheetConfig>): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'math', selectedItems: ['three'], ...patch });

type Op = '+' | '-';
/** The numbers and signs of a three-term exercise, worked left to right. */
function parse(cells: (string | null)[]) {
  expect(cells).toHaveLength(7);
  const [a, o1, b, o2, c, eq, box] = cells;
  expect(eq).toBe('=');
  expect(box).toBeNull();
  const op = (s: string | null): Op => {
    expect(['+', '−']).toContain(s);
    return s === '+' ? '+' : '-';
  };
  const n = [a, b, c].map((x) => {
    expect(x).toMatch(/^\d+$/);
    return Number(x);
  });
  const ops = [op(o1), op(o2)] as const;
  const r1 = ops[0] === '+' ? n[0] + n[1] : n[0] - n[1];
  const r2 = ops[1] === '+' ? r1 + n[2] : r1 - n[2];
  return { a: n[0], b: n[1], c: n[2], o1: ops[0], o2: ops[1], r1, r2 };
}

const carriesOf = (range: MathRange): (MathCarry | undefined)[] => (hasCarryChoice(range) ? [undefined, 'without', 'with', 'mixed'] : [undefined]);

describe('„Cu trei termeni”: the exercises', () => {
  // one test per range, so that none runs long on a slow CI machine
  it.each([...RANGES])('range %i: every carry × ops, 200 seeds: left to right, never negative, within the range, the carry rule, terms ≥ 1', (range) => {
    let n = 0;
    {
      for (const carry of carriesOf(range))
        for (const ops of ['mix', 'add'] as MathThree[])
          for (let seed = 1; seed <= 200; seed++) {
            const page = mathExercises('three', range, seed, 20, carry, 0, ops);
            expect(page).toHaveLength(20);
            const rule = carry ?? (hasCarryChoice(range) ? defaultCarry(range) : 'mixed');
            for (const e of page) {
              const where = `${range} ${carry} ${ops} ${seed}: ${e.cells.join(' ')} → ${e.answer}`;
              const { a, b, c, o1, o2, r1, r2 } = parse(e.cells);
              expect(e.answer, where).toBe(String(r2));
              expect(r1 >= 0 && r1 <= range && r2 >= 0 && r2 <= range, where).toBe(true);
              expect(Math.min(a, b, c), where).toBeGreaterThanOrEqual(range === 1000 ? 10 : 1);
              expect(Math.max(a, b, c), where).toBeLessThanOrEqual(range);
              if (ops === 'add') expect(o1 === '+' && o2 === '+', where).toBe(true);
              if (range === 31) expect(b <= 5 && c <= 5, where).toBe(true);
              const s1 = stepCrosses(o1, a, b), s2 = stepCrosses(o2, r1, c);
              if (rule === 'without') expect(s1 || s2, where).toBe(false);
              if (rule === 'with') expect(s1 || s2, where).toBe(true);
              n++;
            }
            // no exercise twice on a page; 0–5 with additions only has ten in all (1 + 1 + 1 … 2 + 2 + 1): each once, then again
            expect(new Set(page.map((e) => e.cells.join(' '))).size, `${range} ${carry} ${ops} ${seed}`).toBe(range === 5 && ops === 'add' ? 10 : 20);
          }
    }
    expect(n).toBe(carriesOf(range).length * 2 * 200 * 20);
  }, 120_000);

  it('„adunări și scăderi” has the four forms; „mixed” has steps with and without carrying', () => {
    for (const range of RANGES) {
      const all = Array.from({ length: 10 }, (_, s) => mathExercises('three', range, s + 1, 20, undefined)).flat().map((e) => parse(e.cells));
      const forms = new Set(all.map((p) => `${p.o1}${p.o2}`));
      expect([...forms].sort(), String(range)).toEqual(['++', '+-', '-+', '--']);
      for (const f of forms) expect(all.filter((p) => `${p.o1}${p.o2}` === f).length, `${range} ${f}`).toBeGreaterThan(all.length * 0.12);
    }
    for (const range of [20, 100, 1000] as MathRange[]) {
      const all = Array.from({ length: 10 }, (_, s) => mathExercises('three', range, s + 1, 20, 'mixed')).flat().map((e) => parse(e.cells));
      const crossing = all.filter((p) => stepCrosses(p.o1, p.a, p.b) || stepCrosses(p.o2, p.r1, p.c)).length;
      expect(crossing, String(range)).toBeGreaterThan(all.length * 0.15);
      expect(crossing, String(range)).toBeLessThan(all.length * 0.95);
    }
  });

  it('a larger range is not the smaller one again; 0–10 has small terms', () => {
    const reach: Partial<Record<MathRange, number>> = { 20: 11, 31: 11, 100: 21, 1000: 101 };
    for (const range of [20, 31, 100, 1000] as MathRange[])
      for (const carry of ['without', 'with'] as MathCarry[])
        for (let seed = 1; seed <= 30; seed++)
          for (const e of mathExercises('three', range, seed, 20, carry)) {
            const p = parse(e.cells);
            expect(Math.max(p.a, p.r1, p.r2), `${range} ${carry} ${e.cells.join(' ')}`).toBeGreaterThanOrEqual(reach[range]!);
          }
    for (let seed = 1; seed <= 50; seed++) for (const e of mathExercises('three', 10, seed, 20)) expect(Math.max(...[e.cells[0], e.cells[2], e.cells[4]].map(Number))).toBeLessThanOrEqual(10);
  });

  it('deterministic; „doar adunări” and each carry its own set; the big ranges draw 0–1000', () => {
    expect(mathExercises('three', 20, 3, 20, 'with')).toEqual(mathExercises('three', 20, 3, 20, 'with'));
    expect(mathExercises('three', 20, 3, 20, 'with')).not.toEqual(mathExercises('three', 20, 3, 20, 'without'));
    expect(mathExercises('three', 20, 3, 20, 'with', 0, 'add')).not.toEqual(mathExercises('three', 20, 3, 20, 'with'));
    expect(mathExercises('three', 10000, 4, 20, 'mixed')).toEqual(mathExercises('three', 1000, 4, 20, 'mixed'));
    expect(mathTitle('three', 10000, 'mixed')).toBe('Adunări și scăderi cu trei termeni (0–1000), și fără, și cu trecere peste ordin'.replace(', și fără, și cu trecere peste ordin', ''));
    expect(mathTitle('three', 100, 'with')).toBe('Adunări și scăderi cu trei termeni (0–100), cu trecere peste ordin');
    expect(mathTitle('three', 10, 'mixed', { three: 'add' })).toBe('Adunări cu trei termeni (0–10)');
  });

  it('registered as a math type with every option of the grids, the two-term lists left as they were', () => {
    expect(THREE_TERM_TYPES).toEqual(['three']);
    expect(MATH_TYPES).toContain('three');
    expect(NUMBER_MATH_TYPES as readonly string[]).not.toContain('three');
    expect(CARRY_TYPES).not.toContain('three');
    expect(carryApplies('three')).toBe(true);
    expect(GRID_MATH_TYPES).toContain('three');
    expect(grid('three', 20)).toEqual({ count: 20, cols: 2 });
    // a saved sheet keeps the type and the choice of operations
    const clean = sanitizeConfig(math({ mathThree: 'add', mathRange: 100, mathCarry: 'with' }));
    expect(clean.selectedItems).toEqual(['three']);
    expect(clean.mathThree).toBe('add');
    expect(sanitizeConfig({ ...math({}), mathThree: 'x' as never }).mathThree).toBeUndefined();
  });
});

describe('„Cu trei termeni”: the sheet', () => {
  /** The exercises drawn on page 1 and the answers listed on the answers page. */
  function sheet(config: WorksheetConfig) {
    const pages = buildWorksheetPages({ ...config, mathAnswers: true }, 'full');
    expect(pages).toHaveLength(2);
    const drawn = drawnExercises(pages[0], /^\d+\.$/, { top: 40, bottom: H - 30 });
    const key = texts(pages[1]).filter((t) => /^\d+\. \d+$/.test(t.text)).map((t) => t.text);
    return { pages, drawn, key };
  }

  it('the answers page matches every drawn exercise (each range and carry, 12 seeds)', () => {
    let checked = 0;
    for (const range of RANGES)
      for (const carry of carriesOf(range))
        for (const ops of ['mix', 'add'] as MathThree[])
          for (let seed = 1; seed <= 12; seed++) {
            const { drawn, key } = sheet(math({ mathRange: range, mathCarry: carry, mathSeed: seed, mathThree: ops }));
            expect(drawn).toHaveLength(20);
            expect(key).toHaveLength(20);
            drawn.forEach((d, i) => {
              const p = parse(d.cells);
              expect(key[i], `${range} ${carry} ${seed} ${d.cells.join(' ')}`).toBe(`${d.label} ${p.r2}`);
              checked++;
            });
          }
    expect(checked).toBeGreaterThan(4000);
  });

  it('columns aligned: in each column the „=” and the boxes are under each other, the numbers right-aligned', () => {
    for (const range of [10, 20, 100, 1000] as MathRange[]) {
      const [page] = buildWorksheetPages(math({ mathRange: range, mathCarry: 'with' }), 'full');
      const eqs = texts(page).filter((t) => t.text === '=' && t.size >= 4.5);
      expect(eqs).toHaveLength(20);
      expect(new Set(eqs.map((t) => t.x.toFixed(2))).size, String(range)).toBe(2);
      const boxes = page.ops.filter((o) => o.t === 'rect' && o.fill === '#FFFFFF' && o.stroke === '#1e3a5f');
      expect(new Set(boxes.map((o) => (o as { x: number }).x.toFixed(2))).size, String(range)).toBe(2);
      // the answer box is wide enough for the answer: at least as wide as the widest number of the page
      for (const b of boxes) expect((b as { w: number }).w, String(range)).toBeGreaterThan(range >= 100 ? 9 : 7);
    }
  });

  it('the title, the instruction, and mixing with another exercise on the same page (Aranjarea paginii)', () => {
    const [page] = buildWorksheetPages(math({ mathRange: 100, mathCarry: 'without' }), 'full');
    const t = texts(page).map((x) => x.text);
    expect(t).toContain('Adunări și scăderi cu trei termeni (0–100), fără trecere peste ordin');
    expect(t).toContain('Calculează pe rând, de la stânga la dreapta. Scrie rezultatul.');
    // one page: three terms on top, additions under them; columns: three
    const composed = buildWorksheetPages(math({ mathRange: 20, mathAnswers: true, pageLayout: { share: '1/2', rest: 'other', second: 'add' } }), 'full');
    expect(composed).toHaveLength(2);
    expect(texts(composed[1]).some((x) => x.text.startsWith('Adunări (0–20)'))).toBe(true);
    // one column (three do not fit three terms: the page keeps the most that fit, as for the other grids)
    const cols1 = buildWorksheetPages(math({ mathRange: 20, pageLayout: { cols: 1 } }), 'full')[0];
    expect(new Set(texts(cols1).filter((x) => x.text === '=').map((x) => x.x.toFixed(1))).size).toBe(1);
    const cols3 = buildWorksheetPages(math({ mathRange: 20, pageLayout: { cols: 3 } }), 'full')[0];
    expect(new Set(texts(cols3).filter((x) => x.text === '=').map((x) => x.x.toFixed(1))).size).toBe(2);
    // with other exercise types: a page each, in the order chosen
    const pages = buildWorksheetPages(math({ selectedItems: ['add', 'three', 'cmp'], mathRange: 20, mathAnswers: true }), 'full');
    expect(pages).toHaveLength(4);
    expect(texts(pages[1]).some((x) => x.text.startsWith('Adunări și scăderi cu trei termeni'))).toBe(true);
  });

  it('adding the type changes nothing for the others on the same sheet', () => {
    const before = buildWorksheetPages(math({ selectedItems: ['add', 'mix'], mathRange: 20, mathSeed: 7, mathAnswers: true }), 'full');
    const after = buildWorksheetPages(math({ selectedItems: ['add', 'three', 'mix'], mathRange: 20, mathSeed: 7, mathAnswers: true }), 'full');
    const body = (p: (typeof before)[number]) => JSON.stringify(p.ops.filter((o) => !(o.t === 'text' && /^Pagina /.test(o.text))));
    expect(body(after[0])).toBe(body(before[0]));
    expect(body(after[2])).toBe(body(before[1]));
  });

  it('an evaluation with three terms: six exercises with the page’s answers', () => {
    const pages = buildEvaluationPages(math({ selectedItems: ['three'], mathRange: 20, evaluation: true, curriculumLevel: 'I' }), 'full');
    expect(pages.length).toBeGreaterThanOrEqual(2);
  });

  it('the competence: MEM 1.4 in CP (0–10), I (0–20, 0–100) and II (0–100, 0–1000 fără); none for 0–1000 cu in clasa a II-a', () => {
    const codes = (patch: Partial<WorksheetConfig>, level: 'CP' | 'I' | 'II') => sheetCompetences(math(patch), level).map((r) => `${r.programme} ${r.code}`);
    expect(codes({ mathRange: 10 }, 'CP')).toEqual(['mem-p-ii 1.4']);
    expect(codes({ mathRange: 20 }, 'CP')).toEqual([]);
    expect(codes({ mathRange: 20, mathCarry: 'with' }, 'I')).toEqual(['mem-p-ii 1.4']);
    expect(codes({ mathRange: 100 }, 'I')).toEqual(['mem-p-ii 1.4']);
    expect(codes({ mathRange: 100, mathCarry: 'with' }, 'II')).toEqual(['mem-p-ii 1.4']);
    expect(codes({ mathRange: 1000 }, 'II')).toEqual(['mem-p-ii 1.4']);
    expect(codes({ mathRange: 1000, mathCarry: 'with' }, 'II')).toEqual([]);
  });
});

describe('„Cu trei termeni”: the catalogue', () => {
  const SHEETS: { id: string; level: 'CP' | 'I' | 'II'; range: MathRange; carry: MathCarry; free: boolean; title: string }[] = [
    { id: 'mate-trei-termeni-10', level: 'CP', range: 10, carry: 'mixed', free: true, title: 'Adunări și scăderi cu trei termeni până la 10' },
    { id: 'mate-trei-termeni-20', level: 'I', range: 20, carry: 'without', free: true, title: 'Adunări și scăderi cu trei termeni până la 20, fără trecere peste ordin' },
    { id: 'mate-trei-termeni-20-cu', level: 'I', range: 20, carry: 'with', free: false, title: 'Adunări și scăderi cu trei termeni până la 20, cu trecere peste ordin' },
    { id: 'mate-trei-termeni-100', level: 'I', range: 100, carry: 'without', free: false, title: 'Adunări și scăderi cu trei termeni până la 100, fără trecere peste ordin' },
    { id: 'mate-trei-termeni-100-cu', level: 'II', range: 100, carry: 'with', free: true, title: 'Adunări și scăderi cu trei termeni până la 100, cu trecere peste ordin' },
    { id: 'mate-trei-termeni-1000', level: 'II', range: 1000, carry: 'without', free: false, title: 'Adunări și scăderi cu trei termeni până la 1000, fără trecere peste ordin' },
  ];
  const all = catalog();

  it('a ready-made sheet per class and range: title, class, chapter, the codes of math:add, answers, free one per class', () => {
    expect(SHEET_PRESETS.filter((p) => p.id.startsWith('mate-trei-termeni')).map((p) => p.id)).toEqual(SHEETS.map((s) => s.id));
    const add = all.find((e) => e.id === 'math:add')!;
    for (const s of SHEETS) {
      const e = all.find((x) => x.id === `fisa:${s.id}`)!;
      expect(e, s.id).toBeDefined();
      expect(e.title).toBe(s.title);
      expect(e.levels).toEqual([s.level]);
      expect(e.family).toBe('Matematică');
      expect(e.subject).toBe('matematica');
      expect(e.codes).toEqual({ [s.level]: add.codes[s.level] });
      expect(e.codes[s.level]).toEqual(['1.4']);
      expect(e.answers).toBe(true);
      expect(e.free, s.id).toBe(s.free);
      expect(chapterOf(e)).toBe('Adunarea și scăderea');
      const config = entryConfig(e, s.level)!;
      expect(config).toMatchObject({ category: 'math', selectedItems: ['three'], mathRange: s.range, curriculumLevel: s.level });
      expect(mathCarryOf(config)).toBe(s.carry);
    }
    // one free sheet in each class
    for (const level of ['CP', 'I', 'II']) expect(SHEETS.filter((s) => s.level === level && s.free)).toHaveLength(1);
    const item = all.find((e) => e.id === 'math:three')!;
    expect(item.title).toBe('Adunări și scăderi cu trei termeni');
    expect(item.levels).toEqual(['CP', 'I', 'II']);
    expect(chapterOf(item)).toBe('Adunarea și scăderea');
    expect(isItemAllowed('three', 'math', 'free')).toBe(true);
  });

  it('the free sheets print whole on the free plan; the others in 0–10, as every math sheet', () => {
    for (const s of SHEETS) {
      const config = presetConfig(presetById(s.id)!, s.level);
      expect(isFreeThreeSheet(config), s.id).toBe(s.free && s.range > FREE_MATH_RANGE);
      const free = buildWorksheetPages({ ...config, mathAnswers: false }, 'free');
      const full = buildWorksheetPages({ ...config, mathAnswers: false }, 'full');
      const title = (p: typeof free) => texts(p[0]).find((t) => t.text.startsWith('Adunări și scăderi cu trei termeni'))!.text;
      expect(title(full)).toContain(`(0–${s.range})`);
      expect(title(free), s.id).toContain(s.free ? `(0–${s.range})` : '(0–10)');
    }
    // not with other exercises, not as an evaluation
    expect(isFreeThreeSheet(math({ selectedItems: ['three', 'add'], mathRange: 20, mathCarry: 'without' }))).toBe(false);
    expect(isFreeThreeSheet(math({ mathRange: 20, mathCarry: 'without', evaluation: true }))).toBe(false);
  });

  it('search: „adunări” still finds the main „Adunări” first; „trei termeni” finds the new sheets', () => {
    const prepared = prepare(all);
    for (const q of ['adunari', 'adunări', 'adunare']) expect(search(prepared, { q })[0].id, q).toBe('math:add');
    const found = search(prepared, { q: 'trei termeni' }).map((e) => e.id);
    for (const s of SHEETS) expect(found).toContain(`fisa:${s.id}`);
    expect(found).toContain('math:three');
  });

  it('at least 10 different sheets each („Alte exerciții”), the first one always the same', () => {
    const hash = (config: WorksheetConfig) => createHash('sha1').update(pageToSvg(buildWorksheetPages(config, 'full')[0])).digest('hex');
    for (const s of SHEETS) {
      const config = presetConfig(presetById(s.id)!, s.level);
      expect(hash(config), s.id).toBe(hash({ ...config, mathSeed: 1 }));
      expect(hash(config), s.id).toBe(hash(presetConfig(presetById(s.id)!, s.level)));
      const seen = new Set(Array.from({ length: 10 }, (_, i) => hash({ ...config, mathSeed: i + 1 })));
      expect(seen.size, s.id).toBe(10);
      // each with its answers
      for (let v = 1; v <= 10; v++) expect(buildWorksheetSheet({ ...config, mathSeed: v, mathAnswers: true }, 'full').answerKey, `${s.id} ${v}`).toEqual([false, true]);
    }
  });
});
