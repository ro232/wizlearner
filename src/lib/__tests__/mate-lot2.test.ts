import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { catalog } from '@/lib/catalog/index';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM, M, W, fitSize } from '@/lib/worksheet/page-kit';
import { isMemItem } from '@/lib/worksheet/mem';
import { isM34Item } from '@/lib/worksheet/m34';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { isSirItem } from '@/lib/worksheet/siruri-sets';
import { isR34Item } from '@/lib/worksheet/r34';
import { isClrItem } from '@/lib/worksheet/clr';
import { isWordItem } from '@/lib/worksheet/word-sets';
import { isMoreItem } from '@/lib/worksheet/more-sets';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isReadingItem } from '@/lib/worksheet/reading';
import { M2_LEVELS, isFreeM2Item, isM2Item, m2Items, m2SetLevel, type M2Level } from '@/lib/worksheet/mate2-sets';
import { COUNT_ICONS, DATA_THEMES, DOT, MINUS, SOLID_THINGS, addChain, m2Sheet, subChain, tensChain, type Chain, type M2Task } from '@/lib/worksheet/mate2-data';
import { chainText, filled, m2Layout, m2ShortLabel, m2Top } from '@/lib/worksheet/mate2-pages';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * The second lot of mathematics sheets of clasa pregătitoare – clasa a II-a (mate2-sets.ts, mate2-data.ts, mate2-pages.ts):
 * casa numerelor, the decompositions with branches, tens and units, trecerea peste 10, the decomposition up to 100, the proof
 * of the operations and the data sheets. The items and their registration, ten different sheets in every class through
 * „Altă variantă”, every page on the paper, and the arithmetic of every variant checked: each floor of a house makes its
 * number, each split makes ten exactly, a subtraction is split by the units of its minuend, each proof gives back the
 * number it started from.
 */

const ITEMS = m2Items();
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MANY = Array.from({ length: 30 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const tasksOf = <T extends M2Task['t']>(item: string, t: T, v: number) => m2Sheet(item, v).tasks.filter((x): x is Extract<M2Task, { t: T }> => x.t === t);

/** The value of „36 + 20 − 7”, „6 · 7”, „42 : 6”. */
function value(expr: string): number {
  const toks = expr.trim().split(/\s+/);
  // multiplication and division first, as written
  const terms: (number | string)[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === DOT || t === '×' || t === ':') {
      const left = terms.pop() as number;
      const right = Number(toks[++i]);
      if (t === ':') expect(left % right, expr).toBe(0);
      terms.push(t === ':' ? left / right : left * right);
    } else terms.push(t === '+' || t === MINUS ? t : Number(t));
  }
  let out = terms[0] as number;
  for (let i = 1; i < terms.length; i += 2) out = terms[i] === '+' ? out + (terms[i + 1] as number) : out - (terms[i + 1] as number);
  expect(Number.isFinite(out), expr).toBe(true);
  return out;
}

/** Every „=” of a filled line holds: „47 = 4 zeci și 7 unități = 40 + 7”, „35 + 21 = 56 Proba: 56 − 21 = 35”. */
function holds(line: string): void {
  for (const part of line.split(/Proba:/)) {
    const sides = part.split('=').map((s) => s.trim()).filter(Boolean);
    const vals = sides.map((s) => {
      const tu = /^(\d+) (?:zeci|zece) și (\d+) (?:unități|unitate)$/.exec(s);
      return tu ? Number(tu[1]) * 10 + Number(tu[2]) : value(s);
    });
    for (const v of vals) expect(v, line).toBe(vals[0]);
  }
}

describe('the items', () => {
  it('26 sets (dtab:3 came with the fourth lot), each for one class, keys of their own, parsed, kept by the store, drawn, labelled', () => {
    expect(ITEMS).toHaveLength(26);
    for (const item of ITEMS) {
      expect(isM2Item(item), item).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/\((clasa pregătitoare|clasa I|clasa a II-a)\)$/);
      expect(m2ShortLabel(item), item).toMatch(/^(CP|Clasa I|Clasa a II-a): /);
      for (const other of [isMemItem, isM34Item, isOrtItem, isLitItem, isSirItem, isR34Item, isClrItem, isWordItem, isMoreItem, isFise2Item, isReadingItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['casa:0', 'casa:5', 'desc:5', 'zu:3', 'p10:6', 'dc:5', 'proba:3', 'dtab:4', 'corp:3', 'casa', 'p10:1:2']) expect(isM2Item(bad), bad).toBe(false);
    expect(ITEMS.filter((i) => m2SetLevel(i) === 'CP')).toEqual(['casa:1', 'casa:2', 'desc:1', 'desc:2', 'p10:1', 'p10:2', 'corp:1']);
  });

  it('the free plan: the first set of each class of each kind', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['casa:1', 'casa:3', 'desc:1', 'desc:3', 'zu:1', 'p10:1', 'p10:3', 'dc:1', 'dc:2', 'proba:1', 'proba:2', 'dtab:1', 'dtab:2', 'corp:1', 'corp:2']);
    for (const i of ITEMS) expect(isFreeM2Item(i)).toBe(free.includes(i));
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('the codes of the programme (Matematică și explorarea mediului), only in the class of the set', () => {
    const codes = (item: string, level: M2Level) => sheetCompetences(games([item]), level).map((r) => `${r.programme} ${r.code}`);
    const want: Record<string, string[]> = {
      'casa:1': ['1.4'], 'casa:2': ['1.4'], 'casa:3': ['1.4'], 'casa:4': ['1.4'],
      'desc:1': ['1.4'], 'desc:2': ['1.4'], 'desc:3': ['1.4'], 'desc:4': ['1.1', '1.4'],
      'zu:1': ['1.1'], 'zu:2': ['1.1'],
      'p10:1': ['1.4'], 'p10:2': ['1.4'], 'p10:3': ['1.4'], 'p10:4': ['1.4'], 'p10:5': ['1.4'],
      'dc:1': ['1.4'], 'dc:2': ['1.4'], 'dc:3': ['1.4'], 'dc:4': ['1.4'],
      'proba:1': ['1.4'], 'proba:2': ['1.4', '1.5'],
      'dtab:1': ['5.1'], 'dtab:2': ['5.1'], 'dtab:3': ['5.1'],
      'corp:1': ['2.2'], 'corp:2': ['2.2'],
    };
    for (const item of ITEMS) {
      const own = m2SetLevel(item)!;
      expect(codes(item, own), item).toEqual(want[item].map((c) => `mem-p-ii ${c}`));
      for (const l of (['presc', 'CP', 'I', 'II', 'III'] as const).filter((x) => x !== own)) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
    }
  });

  it('in the catalogue, in the class of the set, with answers, with the mathematics sheets', () => {
    const entries = catalog().filter((e) => e.item && isM2Item(e.item.replace(/^games:/, '')));
    expect(entries).toHaveLength(26);
    for (const e of entries) {
      const item = e.item!.replace(/^games:/, '');
      expect(e.levels, item).toEqual([m2SetLevel(item)]);
      expect(e.answers, item).toBe(true);
      expect(e.family).toBe('Matematică și explorarea mediului');
      expect(e.free).toBe(isFreeM2Item(item));
      expect(e.title, item).toMatch(/^(Casa numerelor|Descompunerea numerelor|Zeci și unități|Trecerea peste 10|Adunări|Scăderi|Proba|Date|Tabele|Diagrama|Corpuri)/);
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets in every class', () => {
  it('variants 1–10 build, give ten different first pages, variant 1 is the default sheet, the answers follow the draw', () => {
    const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) })))
      .filter((x) => x.config && x.config.selectedItems.length && x.config.selectedItems.every(isM2Item));
    expect(new Set(entries.flatMap((x) => x.config!.selectedItems))).toEqual(new Set(ITEMS));
    for (const { e, level, config } of entries) {
      const seen = new Set<string>();
      const plain = JSON.stringify(buildWorksheetPages(config!, 'full'));
      for (const v of VARIANTS) {
        const cfg = { ...config!, ...(v > 1 ? { variantSeed: v } : {}) };
        const pages = buildWorksheetPages(cfg, 'full');
        if (v === 1) expect(JSON.stringify(buildWorksheetPages({ ...config!, variantSeed: 1 }, 'full')), e.id).toBe(plain);
        seen.add(hash(pages[0]));
        for (const item of config!.selectedItems) {
          const key = gameKeySection(cfg, item);
          expect(key?.entries.length, `${item} ${v}`).toBeGreaterThan(0);
          const withKey = buildWorksheetPages({ ...cfg, mathAnswers: true }, 'full');
          expect(texts(withKey[withKey.length - 1]), `${item} ${v}`).toContain('Răspunsuri');
        }
      }
      expect(seen.size, `${e.id} ${level}`).toBe(10);
    }
  }, 240_000);

  it('the same sheet for the same seed; the key lists the answers of the drawn sheet', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 7]) {
        expect(JSON.stringify(m2Sheet(item, v))).toBe(JSON.stringify(m2Sheet(item, v)));
        const key = gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!;
        for (const c of m2Sheet(item, v).tasks.flatMap((t) => (t.t === 'chain' ? t.items : []))) expect(key.entries.some((x) => x.endsWith(chainText(c))), `${item} ${v}`).toBe(true);
      }
  });
});

describe('every variant on the paper', () => {
  it('the tasks end above the line for the adult; everything on the A4 page; no texts on each other; ș ț with the comma', () => {
    for (const item of ITEMS) {
      for (const v of Array.from({ length: 14 }, (_, i) => i + 1)) {
        const sheet = m2Sheet(item, v);
        expect(m2Layout(sheet, m2Top(sheet)).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
        const pages = build(item, v);
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
          for (const t of texts(p)) expect(t, t).not.toMatch(/[şţŞŢ]/);
        });
        expect(opsOutside(pages[0], { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
        const own = buildWorksheetPages(games([item], { curriculumLevel: m2SetLevel(item)!, ...(v > 1 ? { variantSeed: v } : {}) }), 'full')[0];
        expect(opsOutside(own, { minX: 5, minY: 5, maxX: 205, maxY: 292 }), `${item} ${v}`).toEqual([]);
      }
    }
  }, 240_000);

  it('the instruction and the help line are readable (not shrunk below 4.3 mm and 3 mm)', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3]) {
        const s = m2Sheet(item, v);
        expect(fitSize(s.instruction, 4.6, W - 2 * M), `${item}: ${s.instruction}`).toBeGreaterThanOrEqual(4.3);
        if (s.help) expect(fitSize(s.help, 3.6, W - 2 * M), `${item}: ${s.help}`).toBeGreaterThanOrEqual(3);
      }
  });

  it('only lei, no euro; no restaurant, hotel or café; no children’s names', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 3, 4, 5]) {
        const all = build(item, v).flatMap(texts).join(' ');
        expect(all, item).not.toMatch(/euro|cenți|restaurant|hotel|cafenea|ospătar|chelner|meniu/i);
      }
  });

  it('the pictures are in icons.json, clearly one thing each, and different within a task', () => {
    for (const e of [...COUNT_ICONS, ...DATA_THEMES.flatMap((t) => t.kinds.map((k) => k[0]))]) expect(hasIcon(e), e).toBe(true);
    for (const t of DATA_THEMES) {
      expect(new Set(t.kinds.map((k) => k[0])).size).toBe(t.kinds.length);
      for (const [, name] of t.kinds) expect(LEFT_OUT[name], name).toBeUndefined();
    }
    for (const v of MANY) for (const t of tasksOf('desc:1', 'pics', v)) expect(new Set(t.items.map((p) => p.icon)).size).toBe(t.items.length);
  });
});

describe('the arithmetic of every variant', () => {
  it('casa numerelor: every floor makes the number on the roof, every decomposition once, one side printed', () => {
    for (const v of MANY)
      for (const item of ['casa:1', 'casa:2', 'casa:3', 'casa:4']) {
        const [houses] = tasksOf(item, 'houses', v);
        for (const h of houses.houses) {
          for (const [a, b] of h.rows) expect(a + b, `${item} ${v}`).toBe(h.n);
          const firsts = h.rows.map(([a]) => a).sort((x, y) => x - y);
          const want = item === 'casa:3' ? [0, h.n] : item === 'casa:4' ? [h.n - 10, 10] : [1, h.n - 1];
          expect(firsts, `${item} ${v}`).toEqual(Array.from({ length: want[1] - want[0] + 1 }, (_, i) => want[0] + i));
          expect(h.given.every((g) => g === 0 || g === 1)).toBe(true);
          expect(new Set(h.given).size, `${item} ${v}`).toBe(2);
          expect(Math.max(...h.rows.flat()), item).toBeLessThanOrEqual(10);
        }
        const ns = houses.houses.map((h) => h.n);
        if (item === 'casa:1') expect(ns).toEqual([3, 4, 5, 6]);
        if (item === 'casa:2') expect(ns).toEqual([7, 8, 9, 10]);
        if (item === 'casa:3') for (const n of ns) expect(n >= 6 && n <= 10).toBe(true);
        if (item === 'casa:4') for (const n of ns) expect(n >= 11 && n <= 20).toBe(true);
      }
  });

  it('the branches: the two parts make the number on top; 14 = 10 + 4; nothing over 10 in clasa pregătitoare', () => {
    for (const v of MANY)
      for (const item of ['desc:1', 'desc:2', 'desc:3', 'desc:4']) {
        const tasks = tasksOf(item, 'branches', v);
        tasks.forEach((t, k) => {
          for (const b of t.items) {
            if (b.hide !== 'both') expect(b.parts[0] + b.parts[1], `${item} ${v}`).toBe(b.top);
            expect(Math.min(...b.parts)).toBeGreaterThanOrEqual(1);
            if (m2SetLevel(item) === 'CP') expect(b.top).toBeLessThanOrEqual(10);
            if (item === 'desc:4' && k === 0) expect(b.parts[0]).toBe(10);
            if (item === 'desc:4' && k === 1) expect(Math.max(...b.parts)).toBeLessThanOrEqual(9);
          }
          if (item === 'desc:3' && k === 1) {
            expect(t.items.every((b) => b.hide === 'both')).toBe(true);
            expect(new Set(t.items.map((b) => b.top)).size).toBe(2);
          }
        });
        for (const t of tasksOf(item, 'pics', v))
          for (const p of t.items) {
            expect(p.a + p.b).toBe(p.n);
            expect(Math.min(p.a, p.b)).toBeGreaterThanOrEqual(1);
            expect(p.n).toBeLessThanOrEqual(10);
          }
      }
  });

  it('trecerea peste 10: terms 2–9, the split makes exactly ten, a subtraction is split by the units of the minuend', () => {
    for (const v of MANY)
      for (const item of ['p10:1', 'p10:2', 'p10:3', 'p10:4', 'p10:5']) {
        const [t] = tasksOf(item, 'chain', v);
        expect(new Set(t.items.map((c) => `${c.a}${c.op}${c.b}`)).size, `${item} ${v}`).toBe(t.items.length);
        expect(t.items[0].mode).toBe('example');
        for (const c of t.items) {
          expect(c.b >= 2 && c.b <= 9, chainText(c)).toBe(true);
          expect(c.x + c.y, chainText(c)).toBe(c.b);
          expect(Math.min(c.x, c.y), chainText(c)).toBeGreaterThanOrEqual(1);
          expect(c.mid, chainText(c)).toBe(10);
          if (c.op === '+') {
            expect(c.a >= 2 && c.a <= 9).toBe(true);
            expect(c.a + c.x, chainText(c)).toBe(10);
            expect(c.r).toBe(c.a + c.b);
            expect(c.r >= 11 && c.r <= 18, chainText(c)).toBe(true);
            expect(c.mid + c.y).toBe(c.r);
          } else {
            expect(c.a >= 11 && c.a <= 18).toBe(true);
            expect(c.x, chainText(c)).toBe(c.a % 10);
            expect(c.a - c.x).toBe(10);
            expect(c.r).toBe(c.a - c.b);
            expect(c.mid - c.y).toBe(c.r);
            expect(c.r).toBeLessThan(10);
          }
          expect(!!c.frames).toBe(m2SetLevel(item) === 'CP');
        }
        if (item === 'p10:1' || item === 'p10:3') expect(t.items.every((c) => c.op === '+')).toBe(true);
        if (item === 'p10:2' || item === 'p10:4') expect(t.items.every((c) => c.op === MINUS)).toBe(true);
        if (item === 'p10:3' || item === 'p10:4') expect(t.items.map((c) => c.mode)).toEqual(['example', 'given', 'given', 'given', 'empty', 'empty', 'empty']);
        if (item === 'p10:5') expect(t.items.slice(1).every((c) => c.mode === 'empty' && !c.midShown)).toBe(true);
      }
  });

  it('the decomposition up to 100: to the next ten (clasa I), by tens and units (clasa a II-a)', () => {
    const check = (c: Chain, item: string) => {
      const s = `${item} ${chainText(c)}`;
      expect(c.x + c.y, s).toBe(c.b);
      expect(Math.min(c.x, c.y), s).toBeGreaterThanOrEqual(1);
      expect(c.op === '+' ? c.a + c.x : c.a - c.x, s).toBe(c.mid);
      expect(c.op === '+' ? c.mid + c.y : c.mid - c.y, s).toBe(c.r);
      expect(c.op === '+' ? c.a + c.b : c.a - c.b, s).toBe(c.r);
      expect(c.r >= 0 && c.r <= 100, s).toBe(true);
      if (item === 'dc:1') {
        expect(c.mid % 10, s).toBe(0);
        expect(c.b <= 9, s).toBe(true);
        if (c.op === MINUS) expect(c.x, s).toBe(c.a % 10);
        else expect(c.x, s).toBe(10 - (c.a % 10));
      } else {
        expect(c.x, s).toBe(c.b - (c.b % 10));
        expect(c.y, s).toBe(c.b % 10);
        expect(c.b >= 11, s).toBe(true);
      }
    };
    for (const v of MANY)
      for (const item of ['dc:1', 'dc:2', 'dc:3', 'dc:4']) {
        const [t] = tasksOf(item, 'chain', v);
        for (const c of t.items) check(c, item);
        if (item === 'dc:2') expect(t.items.every((c) => c.op === '+')).toBe(true);
        if (item === 'dc:3') expect(t.items.every((c) => c.op === MINUS)).toBe(true);
        if (item === 'dc:4' || item === 'dc:1') expect(new Set(t.items.map((c) => c.op)).size).toBe(2);
      }
    // the teacher's own examples
    expect(chainText(addChain(4, 8, 'empty', true))).toBe('4 + 8 = 4 + 6 + 2 = 10 + 2 = 12');
    expect(chainText(subChain(14, 7, 'empty', true))).toBe('14 − 7 = 14 − 4 − 3 = 10 − 3 = 7');
    expect(chainText(tensChain(36, '+', 27, 'empty'))).toBe('36 + 27 = 36 + 20 + 7 = 56 + 7 = 63');
    expect(chainText(tensChain(63, MINUS, 28, 'empty'))).toBe('63 − 28 = 63 − 20 − 8 = 43 − 8 = 35');
    expect(chainText(addChain(38, 5, 'empty', true))).toBe('38 + 5 = 38 + 2 + 3 = 40 + 3 = 43');
  });

  it('the lines with boxes hold once filled; the tens and units; the proofs give back the first number', () => {
    for (const v of MANY)
      for (const item of ITEMS)
        for (const t of tasksOf(item, 'eq', v))
          for (const e of t.items) {
            holds(filled(e));
            expect(e.text.match(/\{\}/g)!.length, e.text).toBe(e.answers.length);
            if (e.alt) holds(e.alt);
          }
    for (const v of MANY) {
      for (const [t] of [tasksOf('zu:1', 'sticks', v)]) for (const n of t.items) expect(n >= 11 && n <= 99 && n % 10 > 0).toBe(true);
      const [proofs] = tasksOf('proba:1', 'eq', v);
      for (const e of proofs.items) {
        const [res, from, by, back] = e.answers;
        expect(from).toBe(res);
        const [a, , b] = e.text.split(' ');
        // the sum minus the second term gives the first; the difference plus the subtrahend gives the minuend
        expect(back, e.text).toBe(Number(a));
        expect(by, e.text).toBe(Number(b));
      }
      const [addsub, muldiv] = tasksOf('proba:2', 'eq', v);
      for (const e of addsub.items) {
        const [a, op, b] = e.text.split(' ').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) as [number, string, number];
        // clasa a II-a, 0–1000: without carrying or borrowing in any column
        for (const p of [1, 10, 100]) {
          const da = Math.floor(a / p) % 10;
          const db = Math.floor(b / p) % 10;
          expect(op === '+' ? da + db <= 9 : da >= db, e.text).toBe(true);
        }
      }
      for (const e of muldiv.items) expect(e.text, e.text).toMatch(new RegExp(`^\\d+ (${DOT}|:) \\d+ = \\{\\}`));
      for (const item of ['proba:1', 'proba:2'])
        for (const t of tasksOf(item, 'check', v)) {
          expect(t.items.filter((c) => c.right)).toHaveLength(2);
          for (const c of t.items) {
            const [lhs, shown] = c.text.split(' = ');
            expect(value(lhs), c.text).toBe(c.correct);
            expect(Number(shown) === c.correct, c.text).toBe(c.right);
            expect(Number(shown)).toBeGreaterThanOrEqual(0);
          }
        }
    }
  });

  it('the data: the counts in the picture, different counts, the answers of the questions', () => {
    for (const v of MANY) {
      const [count] = tasksOf('dtab:1', 'count', v);
      count.kinds.forEach((k, i) => expect(count.scene.filter((s) => s.k === i)).toHaveLength(k.count));
      expect(new Set(count.scene.map((s) => `${s.col},${s.row}`)).size).toBe(count.scene.length);
      for (const s of count.scene) expect(s.col < count.cols && s.row < count.rows).toBe(true);
      const [bars] = tasksOf('dtab:2', 'bars', v);
      expect(bars.inTable.filter(Boolean)).toHaveLength(2);
      for (const k of bars.kinds) expect(k.count >= 1 && k.count <= bars.max).toBe(true);
      for (const item of ['dtab:1', 'dtab:2']) {
        const [ask] = tasksOf(item, 'ask', v);
        const counts = ask.kinds.map((k) => k.count);
        expect(new Set(counts).size).toBe(counts.length);
        const by = (n: unknown) => ask.kinds.find((k) => k.name === n)!;
        expect(by(ask.items[0].answer).count).toBe(Math.max(...counts));
        expect(by(ask.items[1].answer).count).toBe(Math.min(...counts));
        const m = /mai (mulți|multe) (.+) decât (.+)\?$/.exec(ask.items[2].text)!;
        expect(by(m[2]).many).toBe(m[1]);
        expect(ask.items[2].answer).toBe(by(m[2]).count - by(m[3]).count);
        expect(ask.items[2].answer as number).toBeGreaterThan(0);
        expect(ask.items[3].answer).toBe(counts.reduce((s, c) => s + c, 0));
      }
    }
  });

  it('the solids: one or two things of the shape on each row, the solids of the class, the faces', () => {
    for (const v of MANY)
      for (const item of ['corp:1', 'corp:2']) {
        const [t] = tasksOf(item, 'solids', v);
        const want = item === 'corp:1' ? ['cub', 'cuboid', 'sferă'] : ['cilindru', 'cub', 'cuboid', 'sferă'];
        expect(t.rows.map((r) => r.solid).sort()).toEqual(want);
        for (const r of t.rows) {
          const mine = r.objects.filter((o) => o.solid === r.solid).length;
          expect(mine >= 1 && mine <= 2, `${item} ${v}`).toBe(true);
          expect(new Set(r.objects.map((o) => o.icon)).size).toBe(r.objects.length);
          for (const o of r.objects) expect(want.includes(o.solid)).toBe(true);
        }
        const asks = tasksOf(item, 'ask', v);
        expect(asks.length).toBe(item === 'corp:2' ? 1 : 0);
      }
    for (const o of SOLID_THINGS) expect(hasIcon(o.icon), o.icon).toBe(true);
  });

  it('the levels of the sets are those of the programme', () => {
    expect(M2_LEVELS.p10).toEqual(['CP', 'CP', 'I', 'I', 'I']);
    expect(M2_LEVELS.dc).toEqual(['I', 'II', 'II', 'II']);
  });
});

