import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type Tier, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { numberTables, rng } from '@/lib/worksheet/math';
import {
  DEFAULT_TABLES, TABLE_NUMBERS, TABLE_OPS, TABLE_VERSIONS, hiddenRows, tableName, tableRows, tablesOf, tablesTitle, type TablesConfig,
} from '@/lib/worksheet/number-tables';
import { buildTablePosterPages, POSTER_OPS, POSTER_STYLES } from '@/lib/printables/tables';
import { buildPrintablePages, DEFAULT_PRINTABLE, allowedPrintable, printableTitle, sanitizePrintable } from '@/lib/printables';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { isEvaluationItem } from '@/lib/worksheet/evaluation';
import { catalog } from '@/lib/catalog';
import { opsOutside } from './bounds';
import { textOverlaps, texts } from './drawn';

/** „Tabla adunării / înmulțirii” (number-tables.ts) and its poster in /planse (printables/tables.ts). */

const cfg = (tables: Partial<TablesConfig>, over: Partial<WorksheetConfig> = {}): WorksheetConfig => ({
  ...DEFAULT_CONFIG, category: 'math', selectedItems: ['tables'], mathTables: { ...DEFAULT_TABLES, ...tables }, ...over,
});
const pagesOf = (tables: Partial<TablesConfig>, over: Partial<WorksheetConfig> = {}, tier: Tier = 'full') => buildWorksheetPages(cfg(tables, over), tier);
const isKey = (p: PageOps) => texts(p).some((t) => t.text === 'Răspunsuri');
const A4 = { minX: 11.7, minY: 11.7, maxX: 198.3, maxY: 290 };
const SIGN = { add: '+', sub: '−', mul: '·', div: ':' } as const;

/** The rows drawn on a sheet page: „3 · 4 = 12” or „3 · 4 = □” (the numbers, the sign and „=” share a baseline). */
function drawnRows(p: PageOps): { a: number; sign: string; b: number; result: number | null }[] {
  const ts = texts(p).filter((t) => t.weight === 'bold' && t.size >= 2.5 && /^(\d+|[+−·:=])$/.test(t.text)).sort((u, v) => u.y - v.y);
  // the texts of a line share a baseline (the larger „·” sits a little lower)
  const lines: (typeof ts)[] = [];
  for (const t of ts) {
    const last = lines.at(-1);
    if (last && Math.abs(t.y - last[0].y) < t.size * 0.2) last.push(t);
    else lines.push([t]);
  }
  const rows: { a: number; sign: string; b: number; result: number | null }[] = [];
  for (const line of lines) {
    const sorted = line.sort((u, v) => u.x - v.x);
    // a line of the page holds up to three tables side by side: split at each „=” and its result
    for (let i = 0; i < sorted.length; i++) {
      if (!['+', '−', '·', ':'].includes(sorted[i].text) || i === 0) continue;
      const a = Number(sorted[i - 1].text), b = Number(sorted[i + 1].text);
      const after = sorted[i + 3];
      const result = after && /^\d+$/.test(after.text) && !['+', '−', '·', ':'].includes(sorted[i + 4]?.text ?? '') ? Number(after.text) : null;
      rows.push({ a, sign: sorted[i].text, b, result });
    }
  }
  return rows;
}

describe('the tables', () => {
  it('every sum, difference, product and quotient is right; divisions exact, differences never negative', () => {
    for (const n of TABLE_NUMBERS) {
      for (const op of TABLE_OPS) {
        const rows = tableRows(op, n);
        expect(rows).toHaveLength(10);
        rows.forEach((r, i) => {
          const k = i + 1;
          if (op === 'add') expect([r.a, r.b, r.result]).toEqual([n, k, n + k]);
          if (op === 'sub') expect([r.a, r.b, r.result, r.a - r.b]).toEqual([n + k, n, k, k]);
          if (op === 'mul') expect([r.a, r.b, r.result]).toEqual([n, k, n * k]);
          if (op === 'div') {
            expect(r.a % r.b).toBe(0);
            expect([r.a / r.b, r.result, r.b]).toEqual([k, k, n]);
          }
        });
      }
    }
    expect(tableRows('add', 3).map((r) => r.result)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect(tableRows('mul', 3).at(-1)).toEqual({ a: 3, b: 10, result: 30 });
    expect(tableRows('sub', 3).at(-1)).toEqual({ a: 13, b: 3, result: 10 });
    expect(tableRows('div', 3).at(-1)).toEqual({ a: 30, b: 3, result: 10 });
  });

  it('partial hides exactly the asked number, never all, the same for the same seed and other ones for another', () => {
    for (let missing = 1; missing <= 9; missing++)
      for (let seed = 1; seed <= 30; seed++) {
        const h = hiddenRows('partial', missing, rng(seed));
        expect(h.filter(Boolean)).toHaveLength(missing);
        expect(hiddenRows('partial', missing, rng(seed))).toEqual(h);
      }
    // out of range: still at least one shown and one hidden
    expect(hiddenRows('partial', 10, rng(1)).filter(Boolean)).toHaveLength(9);
    expect(hiddenRows('partial', 0, rng(1)).filter(Boolean)).toHaveLength(1);
    expect(hiddenRows('full', 5, rng(1)).some(Boolean)).toBe(false);
    expect(hiddenRows('empty', 5, rng(1)).every(Boolean)).toBe(true);
    // per table and per seed („Alte exerciții”)
    const of = (seed: number) => numberTables(cfg({ version: 'partial', numbers: [3, 4] }, { mathSeed: seed }), 'full').tables.map((t) => t.hidden.join());
    expect(of(4)).toEqual(of(4));
    expect([5, 6, 7].some((s) => of(s)[0] !== of(4)[0])).toBe(true);
    expect(of(4)[0]).not.toBe(of(4)[1]);
  });

  it('the settings: checked on reading and on saving, defaults where unknown', () => {
    expect(tablesOf({})).toEqual(DEFAULT_TABLES);
    expect(tablesOf({ mathTables: { op: 'x', numbers: [0, 11, 3, 3, 1], version: 'y', missing: 40 } as never })).toEqual({ op: 'mul', numbers: [1, 3], version: 'full', missing: 9 });
    const saved = sanitizeConfig({ ...cfg({}), mathTables: { op: 'div', numbers: [12, 4, '5', 2], version: 'partial', missing: 7.4 } } as never);
    expect(saved.mathTables).toEqual({ op: 'div', numbers: [2, 4], version: 'partial', missing: 7 });
    expect(sanitizeConfig({ ...cfg({}), mathTables: 'tabla' } as never).mathTables).toBeUndefined();
    expect(sanitizeConfig(cfg({})).selectedItems).toEqual(['tables']);
    expect(tablesTitle({ op: 'mul', numbers: [3] })).toBe('Tabla înmulțirii cu 3');
    expect(tablesTitle({ op: 'add', numbers: [4, 5, 6] })).toBe('Tabla adunării: 4, 5, 6');
    expect(tablesTitle({ op: 'div', numbers: [...TABLE_NUMBERS] })).toBe('Tabla împărțirii (1–10)');
    expect(tableName('div', 7)).toBe('Tabla împărțirii la 7');
  });
});

describe('the sheet', () => {
  it('three tables a page, more pages as needed; what is drawn is the table, boxes where results are hidden', () => {
    for (const op of TABLE_OPS)
      for (const version of TABLE_VERSIONS) {
        const pages = pagesOf({ op, version, numbers: [...TABLE_NUMBERS], missing: 3 }, { mathSeed: 3 });
        expect(pages, `${op} ${version}`).toHaveLength(4);
        const rows = pages.flatMap(drawnRows);
        expect(rows, `${op} ${version}`).toHaveLength(100);
        for (const r of rows) {
          expect(r.sign).toBe(SIGN[op]);
          const right = op === 'add' ? r.a + r.b : op === 'sub' ? r.a - r.b : op === 'mul' ? r.a * r.b : r.a / r.b;
          if (r.result !== null) expect(r.result, `${op} ${r.a} ${r.b}`).toBe(right);
        }
        const shown = rows.filter((r) => r.result !== null).length;
        expect(shown, `${op} ${version}`).toBe(version === 'full' ? 100 : version === 'empty' ? 0 : 70);
        const boxes = pages.flatMap((p) => p.ops.filter((o) => o.t === 'rect' && o.stroke === '#1e3a5f'));
        expect(boxes).toHaveLength(100 - shown);
      }
    expect(pagesOf({ numbers: [2, 5] })).toHaveLength(1);
    expect(pagesOf({ numbers: [1, 2, 3, 4] })).toHaveLength(2);
  });

  it('every page inside the A4 margins, no text over another', () => {
    for (const op of TABLE_OPS)
      for (const version of TABLE_VERSIONS)
        for (const numbers of [[1], [10], [3, 7], [...TABLE_NUMBERS]]) {
          const pages = pagesOf({ op, version, numbers, missing: 5 }, { mathAnswers: true, curriculumLevel: op === 'mul' || op === 'div' ? 'II' : 'CP', childName: 'Ana' });
          pages.forEach((p, i) => {
            const where = `${op} ${version} ${numbers} page ${i + 1}`;
            expect(opsOutside(p, A4), where).toEqual([]);
            expect(textOverlaps(p), where).toEqual([]);
          });
        }
  });

  it('the answers page: the hidden results of each table, exactly; none for a complete table', () => {
    const c = cfg({ op: 'mul', numbers: [4, 5, 6], version: 'partial', missing: 5 }, { mathAnswers: true, mathSeed: 9 });
    const pages = buildWorksheetPages(c, 'full');
    const keys = pages.filter(isKey);
    expect(keys).toHaveLength(1);
    const keyText = texts(keys[0]).map((t) => t.text);
    const { tables } = numberTables(c, 'full');
    for (const t of tables) {
      expect(keyText).toContain(tableName('mul', t.n));
      t.rows.forEach((r, i) => {
        const line = `${r.a} · ${r.b} = ${r.result}`;
        expect(keyText.includes(line), line).toBe(t.hidden[i]);
      });
    }
    // and the boxes on the sheet are the rows the key answers
    const drawn = pages.filter((p) => !isKey(p)).flatMap(drawnRows).filter((r) => r.result === null).map((r) => `${r.a} · ${r.b} = ${r.a * r.b}`);
    expect(drawn.sort()).toEqual(keyText.filter((t) => / · /.test(t)).sort());
    expect(pagesOf({ version: 'full', numbers: [3] }, { mathAnswers: true }).some(isKey)).toBe(false);
    expect(pagesOf({ version: 'empty', numbers: [3] }, { mathAnswers: true }).filter(isKey)).toHaveLength(1);
    // with other math sheets: their answers stay, the tables' come in the sheet's order
    const mixed = buildWorksheetPages({ ...c, selectedItems: ['add', 'tables'] }, 'full');
    const t = mixed.filter(isKey).flatMap((p) => texts(p).filter((x) => x.weight === 'bold').map((x) => x.text));
    expect(t.indexOf('Adunări (0–10)')).toBeLessThan(t.indexOf('Tabla înmulțirii cu 4'));
  });

  it('the free plan: the table of 2, every version', () => {
    const pages = pagesOf({ op: 'add', numbers: [3, 4, 5, 6], version: 'partial' }, {}, 'free');
    expect(pages).toHaveLength(1);
    expect(texts(pages[0])[0].text).toBe('Tabla adunării cu 2');
  });

  it('curriculum: addition and subtraction CP / I 1.4, multiplication and division II 1.5, III 2.5', () => {
    const codes = (op: TablesConfig['op'], level: 'presc' | 'CP' | 'I' | 'II' | 'III' | 'IV') => sheetCompetences(cfg({ op }), level).map((r) => r.code);
    for (const op of ['add', 'sub'] as const) expect([codes(op, 'CP'), codes(op, 'I'), codes(op, 'II'), codes(op, 'presc')]).toEqual([['1.4'], ['1.4'], [], []]);
    for (const op of ['mul', 'div'] as const) expect([codes(op, 'CP'), codes(op, 'I'), codes(op, 'II'), codes(op, 'III'), codes(op, 'IV')]).toEqual([[], [], ['1.5'], ['2.5'], []]);
    // the number range does not matter
    expect(sheetCompetences(cfg({ op: 'add' }, { mathRange: 1000 }), 'CP').map((r) => r.code)).toEqual(['1.4']);
    expect(isEvaluationItem('tables')).toBe(false);
  });

  it('„Caută fișe” lists the item and the two ready-made sheets', () => {
    const all = catalog();
    expect(all.find((e) => e.id === 'math:tables')?.title).toBe('Tabla adunării / înmulțirii');
    expect(all.find((e) => e.id === 'fisa:mate-tabla-adunarii')?.levels).toEqual(['CP', 'I']);
    expect(all.find((e) => e.id === 'fisa:mate-tabla-inmultirii')?.levels).toEqual(['II', 'III']);
  });
});

describe('the poster in /planse', () => {
  it('one A4 page each, inside the page, the results right', () => {
    for (const op of POSTER_OPS)
      for (const style of POSTER_STYLES) {
        const pages = buildTablePosterPages({ op, style, border: 'simple' }, 'full');
        expect(pages).toHaveLength(1);
        expect([pages[0].width, pages[0].height]).toEqual([210, 297]);
        expect(opsOutside(pages[0], { minX: 0, minY: 0, maxX: 210, maxY: 297 }), `${op} ${style}`).toEqual([]);
        expect(textOverlaps(pages[0]), `${op} ${style}`).toEqual([]);
        const nums = texts(pages[0]).filter((t) => /^\d+$/.test(t.text)).map((t) => Number(t.text));
        if (style === 'grid') {
          // the 10 × 10 results and the 20 numbers on the edges
          const results = [];
          for (let r = 1; r <= 10; r++) for (let c = 1; c <= 10; c++) results.push(op === 'mul' ? r * c : r + c);
          expect(nums.slice(20).sort((a, b) => a - b)).toEqual(results.sort((a, b) => a - b));
        }
        if (style === 'blank') expect(nums).toHaveLength(20);
        if (style === 'list') expect(drawnRows(pages[0]).filter((r) => r.result === (op === 'mul' ? r.a * r.b : r.a + r.b))).toHaveLength(100);
      }
  });

  it('settings saved and read back; full plan, as the other boards', () => {
    const s = { ...DEFAULT_PRINTABLE, kind: 'tables' as const, tableOp: 'add' as const, tableStyle: 'grid' as const };
    expect(sanitizePrintable(s)).toEqual(s);
    expect(sanitizePrintable({ kind: 'tables', tableOp: 'div', tableStyle: 'x' })).toMatchObject({ kind: 'tables', tableOp: 'mul', tableStyle: 'list' });
    expect(printableTitle(s)).toBe('Tabla adunării: pătratul 10 × 10');
    expect(buildPrintablePages(s, { names: [] }, 'full')).toHaveLength(1);
    expect(allowedPrintable(s, { names: [] }, 'free')).toBeNull();
  });
});
