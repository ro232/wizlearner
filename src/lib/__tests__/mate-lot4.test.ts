import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { catalog } from '@/lib/catalog/index';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences, type SchoolLevel } from '@/lib/curriculum/sheet';
import { BOTTOM } from '@/lib/worksheet/page-kit';
import { isMemItem, coordSet, placeSetI, sidesSetI, shapeVertices } from '@/lib/worksheet/mem';
import { isM34Item } from '@/lib/worksheet/m34';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { isSirItem } from '@/lib/worksheet/siruri-sets';
import { isR34Item } from '@/lib/worksheet/r34';
import { isClrItem } from '@/lib/worksheet/clr';
import { isWordItem } from '@/lib/worksheet/word-sets';
import { isMoreItem, MORE_LEVELS } from '@/lib/worksheet/more-sets';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isReadingItem } from '@/lib/worksheet/reading';
import { isM2Item, M2_LEVELS } from '@/lib/worksheet/mate2-sets';
import { m2Sheet } from '@/lib/worksheet/mate2-data';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isFunItem } from '@/lib/worksheet/fun';
import { colourSheetI, sumValue } from '@/lib/worksheet/fun-pages';
import { CMPS_SPECS, cmpsLayout } from '@/lib/worksheet/compare-sums';
import { M4_LEVELS, isFreeM4Item, isM4Item, m4Items, m4SetLevel, type M4Level } from '@/lib/worksheet/mate4-sets';
import { MINUS, m4Sheet, pyramidSolvable, type M4Task } from '@/lib/worksheet/mate4-data';
import { m4Layout, m4ShortLabel, m4Top } from '@/lib/worksheet/mate4-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * The fourth lot of mathematics sheets (mate4-sets.ts, mate4-data.ts, mate4-pages.ts) — 0–31 with two-digit numbers, the
 * sentences in words, „scrie numerele care…”, the number line, ordering, chains, pyramids, the „+n” machine, the column —
 * and the clasa I sets added to older kinds (dtab:3, cmps:6–7, place:4, coord:4, sides:2, colsum:7–8, the calendar). The
 * registration, ten different sheets in their class, every page on the paper, and the arithmetic of thirty variants.
 */

const ITEMS = m4Items();
const EXTRA = ['dtab:3', 'cmps:6', 'cmps:7', 'place:4', 'coord:4', 'sides:2', 'colsum:7', 'colsum:8'];
const ALL = [...ITEMS, ...EXTRA];
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MANY = Array.from({ length: 30 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const levelOf = (item: string): SchoolLevel => (isM4Item(item) ? m4SetLevel(item)! : 'I');
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { curriculumLevel: levelOf(item), mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const tasksOf = <T extends M4Task['t']>(item: string, t: T, v: number) => m4Sheet(item, v).tasks.filter((x): x is Extract<M4Task, { t: T }> => x.t === t);
const maxOf = (item: string) => {
  const [kind, n] = item.split(':');
  if (kind === 'o31') return 31;
  if (kind === 'scrie' || kind === 'ord') return [20, 31, 100][Number(n) - 1];
  return n === '1' && kind !== 'colv' ? 20 : 100;
};
const ev = (a: number, op: string, b: number) => (op === '+' ? a + b : op === MINUS ? a - b : NaN);

describe('the items', () => {
  it('24 new sets, each for one class, keys of their own, parsed, kept by the store, drawn, labelled', () => {
    expect(ITEMS).toHaveLength(24);
    for (const item of ITEMS) {
      expect(isM4Item(item), item).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/\((clasa I|clasa a II-a)\)$/);
      expect(m4ShortLabel(item), item).toMatch(/^(Clasa I|Clasa a II-a): /);
      for (const other of [isMemItem, isM34Item, isOrtItem, isLitItem, isSirItem, isR34Item, isClrItem, isWordItem, isMoreItem, isFise2Item, isReadingItem, isM2Item, isStiItem, isFunItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['o31:0', 'o31:6', 'enunt:3', 'scrie:4', 'axa:3', 'ord:4', 'lant:3', 'pir:3', 'masina:3', 'colv:4', 'mas:1', 'col:1', 'pir']) expect(isM4Item(bad), bad).toBe(false);
    expect(ITEMS.filter((i) => m4SetLevel(i) === 'II')).toEqual(['colv:3']);
  });

  it('the clasa I sets added to older kinds: kept, drawn, with variants and answers; the older sets keep their class', () => {
    for (const item of EXTRA) {
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(gameKeySection(games([item]), item)?.entries.length, item).toBeGreaterThan(0);
    }
    expect(M2_LEVELS.dtab).toEqual(['I', 'II', 'I']);
    expect(MORE_LEVELS.cmps).toEqual(['CP', 'I', 'I', 'II', 'II', 'I', 'I']);
    expect(CMPS_SPECS.slice(0, 5)).toEqual([
      { max: 10, sub: false, two: false }, { max: 20, sub: true, two: false }, { max: 100, sub: true, two: false },
      { max: 100, sub: true, two: true }, { max: 1000, sub: true, two: true },
    ]);
  });

  it('the free plan: the first set of each class of each kind', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['o31:1', 'enunt:1', 'scrie:1', 'axa:1', 'ord:1', 'lant:1', 'pir:1', 'masina:1', 'colv:1', 'colv:3']);
    for (const i of ITEMS) expect(isFreeM4Item(i)).toBe(free.includes(i));
    expect(EXTRA.filter((i) => isItemAllowed(i, 'games', 'free'))).toEqual(['place:4', 'coord:4', 'sides:2', 'colsum:7']);
    for (const i of ALL) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('the codes of the programme (Matematică și explorarea mediului), only in the class of the set', () => {
    const want: Record<string, string[]> = {
      'o31:1': ['1.4'], 'o31:2': ['1.4'], 'o31:3': ['1.4'], 'o31:4': ['1.4'], 'o31:5': ['1.4'],
      'enunt:1': ['1.4', '1.6'], 'enunt:2': ['1.4', '1.6'],
      'scrie:1': ['1.1', '1.2'], 'scrie:2': ['1.1', '1.2'], 'scrie:3': ['1.1', '1.2'],
      'axa:1': ['1.3', '1.4'], 'axa:2': ['1.3', '1.4'],
      'ord:1': ['1.2', '1.3'], 'ord:2': ['1.2', '1.3'], 'ord:3': ['1.2', '1.3'],
      'lant:1': ['1.4'], 'lant:2': ['1.4'], 'pir:1': ['1.4'], 'pir:2': ['1.4'], 'masina:1': ['1.4'], 'masina:2': ['1.4'],
      'colv:1': ['1.4'], 'colv:2': ['1.4'], 'colv:3': ['1.4'],
      'dtab:3': ['5.1'], 'cmps:6': ['1.2', '1.4'], 'cmps:7': ['1.2', '1.4'], 'place:4': ['1.1'], 'coord:4': ['2.1'], 'sides:2': ['2.2'], 'colsum:7': ['1.4'], 'colsum:8': ['1.4'],
    };
    for (const item of ALL) {
      const own = levelOf(item);
      expect(sheetCompetences(games([item]), own).map((r) => `${r.programme} ${r.code}`), item).toEqual(want[item].map((c) => `mem-p-ii ${c}`));
      for (const l of (['presc', 'CP', 'I', 'II', 'III', 'IV'] as const).filter((x) => x !== own)) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
    }
    // the month's calendar is now also a clasa I sheet
    expect(sheetCompetences({ ...DEFAULT_CONFIG, category: 'math', selectedItems: ['calmonth'] }, 'I').map((r) => r.code)).toEqual(['6.2']);
  });

  it('in the catalogue, in the class of the set, with answers, in a chapter', () => {
    const entries = catalog().filter((e) => e.item && ALL.includes(e.item.replace(/^games:/, '')));
    expect(entries).toHaveLength(ALL.length);
    for (const e of entries) {
      const item = e.item!.replace(/^games:/, '');
      expect(e.levels, item).toEqual([levelOf(item)]);
      expect(e.answers, item).toBe(true);
      expect(e.free, item).toBe(isItemAllowed(item, 'games', 'free'));
      expect(chapterOf(e), item).toBeTruthy();
      if (isM4Item(item)) expect(e.family).toBe('Matematică și explorarea mediului');
    }
    expect(catalog().find((e) => e.id === 'math:calmonth')?.levels).toEqual(expect.arrayContaining(['I', 'II']));
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets in the class of the set', () => {
  it('variants 1–10 build, give ten different first pages, variant 1 is the default sheet, the answers follow the draw', () => {
    for (const item of ALL) {
      const seen = new Set<string>();
      const plain = JSON.stringify(build(item, 1));
      for (const v of VARIANTS) {
        const pages = build(item, v);
        if (v === 1) expect(JSON.stringify(build(item, 1, { variantSeed: 1 })), item).toBe(plain);
        seen.add(hash(pages[0]));
        const key = gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item);
        expect(key?.entries.length, `${item} ${v}`).toBeGreaterThan(0);
        expect(texts(pages[pages.length - 1]), `${item} ${v}`).toContain('Răspunsuri');
      }
      expect(seen.size, item).toBe(10);
    }
  }, 300_000);

  it('the same sheet for the same seed', () => {
    for (const item of ITEMS) for (const v of [1, 2, 7]) expect(JSON.stringify(m4Sheet(item, v))).toBe(JSON.stringify(m4Sheet(item, v)));
  });
});

describe('every variant on the paper', () => {
  it('the tasks end above the line for the adult; everything on the A4 page; no texts on each other; ș ț with the comma; no banned words', () => {
    for (const item of ALL) {
      for (const v of Array.from({ length: 14 }, (_, i) => i + 1)) {
        if (isM4Item(item)) {
          const sheet = m4Sheet(item, v);
          expect(m4Layout(sheet, m4Top(sheet)).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
        }
        const pages = build(item, v);
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
          for (const t of texts(p)) {
            expect(t, t).not.toMatch(/[şţŞŢ]/);
            expect(t, t).not.toMatch(/restaurant|hotel|cafe|ospătar|chelner|meniu|euro|€|\bbar\b/i);
          }
        });
        // without a class the page prints no line of codes at its foot: everything inside the margins
        const bare = buildWorksheetPages(games([item], v > 1 ? { variantSeed: v } : {}), 'full')[0];
        expect(opsOutside(bare, { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
      }
    }
  }, 300_000);
});

describe('the arithmetic of thirty variants', () => {
  /** „12 + {} = 27” with its answers put in: every number in 0…max, the „=” holds. */
  function checkEq(text: string, answers: number[], max: number): { a: number; op: string; b: number; r: number } {
    let k = 0;
    const line = text.replace(/\{\}/g, () => String(answers[k++]));
    const m = /^(\d+) ([+−]) (\d+) = (\d+)$/.exec(line)!;
    expect(m, line).toBeTruthy();
    const [a, b, r] = [Number(m[1]), Number(m[3]), Number(m[4])];
    expect(ev(a, m[2], b), line).toBe(r);
    for (const x of [a, b, r]) expect(x >= 0 && x <= max, line).toBe(true);
    return { a, op: m[2], b, r };
  }

  it('0–31: two numbers of two digits (or one of one digit when crossing), the sum and the difference at most 31, crossing as the set says', () => {
    for (const v of MANY)
      for (const n of [1, 2, 3, 4, 5]) {
        const [ops, missing] = tasksOf(`o31:${n}`, 'eq', v);
        expect(ops.items).toHaveLength(12);
        expect(new Set(ops.items.map((e) => e.text)).size).toBe(12);
        for (const e of [...ops.items, ...missing.items]) {
          const o = checkEq(e.text, e.answers, 31);
          const cross = o.op === '+' ? (o.a % 10) + (o.b % 10) >= 10 : o.a % 10 < o.b % 10;
          if (n === 1 || n === 2) expect(cross || o.a < 10 || o.b < 10, e.text).toBe(false);
          if (n === 3 || n === 4) expect(cross, e.text).toBe(true);
          if (n === 1 || n === 3) expect(o.op).toBe('+');
          if (n === 2 || n === 4) expect(o.op).toBe(MINUS);
          if (n === 1 || n === 2) expect(Math.min(o.a, o.b) >= 10, e.text).toBe(true);
        }
        if (n === 5) expect(new Set(ops.items.map((e) => e.text.split(' ')[1])).size).toBe(2);
      }
  });

  it('the sentences: the operation the words ask for, its result, numbers in the range', () => {
    const plus = /suma|Adună|mai mare decât .*\.$|Mărește|totalul|celălalt termen este \d+\. Află suma/;
    for (const v of MANY)
      for (const n of [1, 2]) {
        const [t] = tasksOf(`enunt:${n}`, 'sent', v);
        expect(t.items).toHaveLength(8);
        for (const s of t.items) {
          expect(ev(s.a, s.op, s.b), s.text).toBe(s.r);
          for (const x of [s.a, s.b, s.r]) expect(x >= 0 && x <= maxOf(`enunt:${n}`), s.text).toBe(true);
          expect(s.text).toContain(String(s.a));
          expect(s.text).toContain(String(s.b));
          const isSum = !s.text.startsWith('Suma a două numere') && plus.test(s.text) && !/Cu cât/.test(s.text);
          expect(s.op, s.text).toBe(isSum ? '+' : MINUS);
        }
        expect(t.items.filter((s) => s.op === '+')).toHaveLength(4);
      }
  });

  it('„scrie numerele care…”: every number fits the condition and none is left out', () => {
    const conds: [RegExp, (m: RegExpExecArray) => number[]][] = [
      [/^Scrie numerele de la (\d+) la (\d+)\.$/, (m) => range(+m[1], +m[2])],
      [/^Scrie numerele de la (\d+) la (\d+), în ordine descrescătoare\.$/, (m) => range(+m[2], +m[1]).reverse()],
      [/^Scrie numerele cuprinse între (\d+) și (\d+)\.$/, (m) => range(+m[1] + 1, +m[2] - 1)],
      [/^Scrie numerele pare de la (\d+) la (\d+)\.$/, (m) => range(+m[1], +m[2]).filter((x) => x % 2 === 0)],
      [/^Scrie numerele impare cuprinse între (\d+) și (\d+)\.$/, (m) => range(+m[1] + 1, +m[2] - 1).filter((x) => x % 2 === 1)],
      [/^Scrie numerele mai mari decât (\d+) și mai mici decât (\d+)\.$/, (m) => range(+m[1] + 1, +m[2] - 1)],
      [/^Scrie numerele de o cifră mai mari decât (\d+)\.$/, (m) => range(+m[1] + 1, 9)],
      [/^Scrie numerele de două cifre mai mici decât (\d+)\.$/, (m) => range(10, +m[1] - 1)],
      [/^Scrie numerele mai mari decât (\d+), până la 20\.$/, (m) => range(+m[1] + 1, 20)],
      [/^Scrie numerele care au cifra zecilor 2\.$/, () => range(20, 29)],
      [/^Scrie numerele mai mici decât 31 care au cifra unităților (\d)\.$/, (m) => range(0, 30).filter((x) => x % 10 === +m[1])],
      [/^Scrie numerele pare de două cifre mai mici decât (\d+)\.$/, (m) => range(10, +m[1] - 1).filter((x) => x % 2 === 0)],
      [/^Scrie numerele impare mai mari decât (\d+), până la 31\.$/, (m) => range(+m[1] + 1, 31).filter((x) => x % 2 === 1)],
      [/^Scrie numerele care au cifra zecilor (\d) și cifra unităților mai mică decât (\d)\.$/, (m) => range(10 * +m[1], 10 * +m[1] + 9).filter((x) => x % 10 < +m[2])],
      [/^Scrie numerele de două cifre care au cifra unităților (\d)\.$/, (m) => range(10, 99).filter((x) => x % 10 === +m[1])],
      [/^Scrie numerele de două cifre care au cifrele egale\.$/, () => range(10, 99).filter((x) => x % 11 === 0)],
      [/^Scrie numerele cu cifra unităților 0 cuprinse între (\d+) și (\d+)\.$/, (m) => range(+m[1] + 1, +m[2] - 1).filter((x) => x % 10 === 0)],
      [/^Scrie numerele impare care au cifra zecilor (\d)\.$/, (m) => range(10 * +m[1], 10 * +m[1] + 9).filter((x) => x % 2 === 1)],
      [/^Scrie numerele de două cifre care au suma cifrelor (\d)\.$/, (m) => range(10, 99).filter((x) => Math.floor(x / 10) + (x % 10) === +m[1])],
    ];
    for (const v of MANY)
      for (const n of [1, 2, 3]) {
        const max = maxOf(`scrie:${n}`);
        const [t] = tasksOf(`scrie:${n}`, 'write', v);
        expect(t.items).toHaveLength(7);
        expect(t.items[0].text).toMatch(/^Scrie numerele de la \d+ la \d+\.$/);
        for (const it of t.items) {
          const hit = conds.map(([re, f]) => { const m = re.exec(it.text); return m ? f(m) : null; }).find((x) => x);
          expect(hit, it.text).toBeTruthy();
          expect(it.answers, it.text).toEqual(hit);
          expect(it.answers.length >= 2 && it.answers.length <= 10, it.text).toBe(true);
          for (const x of it.answers) expect(x >= 0 && x <= max, it.text).toBe(true);
        }
      }
  });

  it('the number line: the boxes under ticks of the line, the jumps inside the line, the letters on ticks', () => {
    for (const v of MANY)
      for (const n of [1, 2]) {
        const max = maxOf(`axa:${n}`);
        const [miss] = tasksOf(`axa:${n}`, 'missing', v);
        for (const ln of miss.lines) {
          expect(ln.shown).toHaveLength(ln.count);
          expect(ln.shown[0] && ln.shown[1]).toBe(true);
          expect(ln.shown.filter((s) => !s).length).toBeGreaterThanOrEqual(4);
          expect(ln.start >= 0 && ln.start + ln.step * (ln.count - 1) <= max).toBe(true);
        }
        const [jumps] = tasksOf(`axa:${n}`, 'jumps', v);
        expect(jumps.lines.map((l) => Math.sign(l.jump)).sort()).toEqual([-1, 1]);
        for (const l of jumps.lines) {
          const end = l.start + l.jump;
          expect(l.start >= l.lo && l.start <= l.hi && end >= l.lo && end <= l.hi && l.lo >= 0 && l.hi <= max, JSON.stringify(l)).toBe(true);
          expect(Math.abs(l.jump) % l.hop).toBe(0);
          expect((l.start - l.lo) % l.tick).toBe(0);
        }
        const [pts] = tasksOf(`axa:${n}`, 'points', v);
        expect(pts.line.points.map((p) => p.letter).sort()).toEqual(['A', 'B', 'C', 'D']);
        for (const p of pts.line.points) expect(p.value > pts.line.lo && p.value < pts.line.hi && (p.value - pts.line.lo) % pts.line.tick === 0).toBe(true);
        expect(new Set(pts.line.points.map((p) => p.value)).size).toBe(4);
      }
  });

  it('ordering: different numbers in the range, not already in order; the answers sorted', () => {
    for (const v of MANY)
      for (const n of [1, 2, 3]) {
        const max = maxOf(`ord:${n}`);
        const [asc, desc] = tasksOf(`ord:${n}`, 'order', v);
        expect(asc.items.every((i) => i.dir === 'asc') && desc.items.every((i) => i.dir === 'desc')).toBe(true);
        for (const it of [...asc.items, ...desc.items]) {
          expect(it.nums).toHaveLength(max === 100 ? 6 : 5);
          expect(new Set(it.nums).size).toBe(it.nums.length);
          for (const x of it.nums) expect(x >= 0 && x <= max).toBe(true);
          const sorted = [...it.nums].sort((a, b) => a - b);
          expect(it.nums).not.toEqual(sorted);
          expect(it.nums).not.toEqual([...sorted].reverse());
        }
        const key = gameKeySection(games([`ord:${n}`], v > 1 ? { variantSeed: v } : {}), `ord:${n}`)!;
        for (const e of key.entries) {
          const nums = e.replace(/^\d\. (\w\) )?/, '').split(/ [<>] /).map(Number);
          const sign = e.includes('<') ? 1 : -1;
          nums.slice(1).forEach((x, i) => expect(sign * (x - nums[i]), e).toBeGreaterThan(0));
        }
      }
  });

  it('chains: each box the number before it with its step, never under 0 or over the range, both signs', () => {
    for (const v of MANY)
      for (const n of [1, 2]) {
        const [t] = tasksOf(`lant:${n}`, 'chain', v);
        expect(t.items).toHaveLength(6);
        for (const c of t.items) {
          let cur = c.start;
          c.steps.forEach((s, i) => {
            cur += s;
            expect(c.values[i]).toBe(cur);
            expect(cur >= 0 && cur <= maxOf(`lant:${n}`)).toBe(true);
            expect(s).not.toBe(0);
          });
          expect(c.steps.some((s) => s > 0) && c.steps.some((s) => s < 0)).toBe(true);
        }
      }
  });

  it('pyramids: each brick the sum of the two under it, the top in the range, found brick by brick', () => {
    for (const v of MANY)
      for (const n of [1, 2]) {
        for (const t of tasksOf(`pir:${n}`, 'pyr', v))
          for (const p of t.items) {
            p.rows.slice(1).forEach((row, lv) => row.forEach((x, i) => expect(x).toBe(p.rows[lv][i] + p.rows[lv][i + 1])));
            expect(p.rows[p.rows.length - 1][0]).toBeLessThanOrEqual(maxOf(`pir:${n}`));
            for (const x of p.rows.flat()) expect(x).toBeGreaterThan(0);
            expect(pyramidSolvable(p.rows, p.shown)).toBe(true);
            expect(p.shown.flat().some((s) => !s)).toBe(true);
          }
      }
  });

  it('the machine: out = in + rule, all in the range; the rule to find has two whole columns', () => {
    for (const v of MANY)
      for (const n of [1, 2]) {
        const [known, mystery] = tasksOf(`masina:${n}`, 'machine', v);
        expect(known.items).toHaveLength(4);
        expect(new Set(known.items.map((m) => m.rule)).size).toBe(4);
        for (const m of [...known.items, ...mystery.items]) {
          m.ins.forEach((x, i) => {
            expect(m.outs[i]).toBe(x + m.rule);
            expect(x >= 0 && x <= maxOf(`masina:${n}`) && m.outs[i] >= 0 && m.outs[i] <= maxOf(`masina:${n}`)).toBe(true);
          });
          expect(m.rule).not.toBe(0);
        }
        const [m] = mystery.items;
        expect(m.hideRule).toBe(true);
        expect(m.hide.filter((h) => h === null)).toHaveLength(2);
        expect(known.items.every((k) => !k.hideRule && k.hide[0] === 'out')).toBe(true);
      }
  });

  it('the column: the result right, up to 99, crossing as the set says; the missing digit belongs to its number', () => {
    for (const v of MANY)
      for (const n of [1, 2, 3]) {
        const [main, miss] = tasksOf(`colv:${n}`, 'column', v);
        expect(main.items).toHaveLength(n === 3 ? 12 : 16);
        expect(new Set(main.items.map((o) => `${o.a}${o.op}${o.b}`)).size).toBe(main.items.length);
        for (const o of [...main.items, ...(miss?.items ?? [])]) {
          expect(ev(o.a, o.op, o.b)).toBe(o.r);
          expect(o.r >= 0 && o.r <= 99 && o.a <= 99).toBe(true);
          const cross = o.op === '+' ? (o.a % 10) + (o.b % 10) >= 10 : o.a % 10 < o.b % 10;
          if (n === 1) expect(cross).toBe(false);
          if (n === 2) expect(cross).toBe(true);
        }
        if (n === 3) {
          expect(miss.items).toHaveLength(4);
          for (const o of miss.items) expect(o.hide).toHaveLength(1);
        } else expect(miss).toBeUndefined();
      }
  });

  it('the clasa I sets of older kinds: two sums, colour by result, the bar chart, the grid, the words, the shapes', () => {
    for (const v of MANY) {
      for (const n of [6, 7]) {
        const max = n === 6 ? 20 : 100;
        for (const it of cmpsLayout(n, v)) {
          for (const side of [it.left, it.right]) {
            const m = /^(\d+) ([+−]) (\d+)$/.exec(side.text)!;
            expect(m, side.text).toBeTruthy();
            expect(ev(+m[1], m[2], +m[3])).toBe(side.value);
            for (const x of [+m[1], +m[3], side.value]) expect(x >= 0 && x <= max, side.text).toBe(true);
          }
          expect(it.answer).toBe(it.left.value < it.right.value ? '<' : it.left.value > it.right.value ? '>' : '=');
        }
      }
      for (const n of [7, 8]) {
        const max = n === 7 ? 20 : 100;
        const s = colourSheetI(n, v);
        expect(new Set(s.values).size).toBe(s.values.length);
        s.pic.regions.forEach((r, k) => {
          expect(sumValue(s.sums[k]), s.sums[k]).toBe(s.values[r.code - 1]);
          for (const x of s.sums[k].split(/[+−]/).map(Number)) expect(x >= 2 && x <= max, s.sums[k]).toBe(true);
        });
      }
      const [bars] = m2Sheet('dtab:3', v).tasks;
      expect(bars.t === 'bars' && bars.max === 8 && bars.kinds.every((k) => k.count >= 1 && k.count <= 8)).toBe(true);
      const c = coordSet(4, v);
      expect(c.size).toBe(4);
      const cells = [...c.placed, ...c.draw].map((p) => `${p.col},${p.row}`);
      expect(new Set(cells).size).toBe(cells.length);
      for (const p of [...c.placed, ...c.draw]) expect(p.col >= 0 && p.col < 4 && p.row >= 1 && p.row <= 4).toBe(true);
      const w = placeSetI(v);
      const nums = [...w.toDigits, ...w.toWords];
      expect(new Set(nums).size).toBe(nums.length);
      for (const x of nums) expect(x >= 0 && x <= 100).toBe(true);
      const sh = sidesSetI(v);
      expect(sh.colour).toHaveLength(10);
      expect(sh.colour.filter((x) => shapeVertices(x.shape) === 3).length).toBeGreaterThanOrEqual(3);
      expect(sh.colour.filter((x) => shapeVertices(x.shape) === 4).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('the levels of the sets', () => {
    expect(M4_LEVELS.colv).toEqual(['I', 'I', 'II'] satisfies M4Level[]);
  });
});

function range(lo: number, hi: number): number[] {
  return Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
}
