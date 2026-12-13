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
import { isM5Item } from '@/lib/worksheet/mate5-sets';
import { isM4Item } from '@/lib/worksheet/mate4-sets';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { isCls2Item } from '@/lib/worksheet/cls2-sets';
import { isFreeP6Item, isP6Item, p6Items, p6SetLevel } from '@/lib/worksheet/p6-sets';
import { p6Layout, p6Sheet, p6ShortLabel, p6Top } from '@/lib/worksheet/p6-pages';
import type { P6Task } from '@/lib/worksheet/p6-data';
import { wordCount } from '@/lib/worksheet/p6-clr';
import { numberWords } from '@/lib/worksheet/number-words';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { namedAlone } from '@/lib/hints/picture-words';
import { hasIcon } from '@/lib/hints/icons';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';
import { isPrescOpen } from '@/lib/worksheet/presc-open';

/**
 * The sixth lot (p6-sets.ts, p6-data.ts, p6-env.ts, p6-clr.ts, p6-pages.ts): the gaps of the programmes of CP–II. The
 * registration, ten different sheets in their class, every page on the paper, and the content of thirty variants: every
 * number recomputed, every last sound and word count checked, every picture in the set of icons.
 */

const ITEMS = p6Items();
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MANY = Array.from({ length: 30 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const levelOf = (item: string): SchoolLevel => p6SetLevel(item)!;
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { curriculumLevel: levelOf(item), mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const CLR_KINDS = /^p6(fin|prop|sin|semn|par):/;
const MEDIU_KINDS = /^p6(grija|anim|vii|pam):/;

describe('the items', () => {
  it('24 new sets, each for one class, keys of their own, parsed, kept by the store, drawn, labelled', () => {
    expect(ITEMS).toHaveLength(24);
    for (const item of ITEMS) {
      expect(isP6Item(item), item).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/\((clasa pregătitoare|clasa I|clasa a II-a)\)$/);
      expect(p6ShortLabel(item), item).toMatch(/^(Clasa pregătitoare|Clasa I|Clasa a II-a): /);
      for (const other of [isM5Item, isM4Item, isStiItem, isCls1bItem, isCls2Item]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['p6fin:0', 'p6fin:3', 'p6sin:2', 'p6pam:2', 'p6axa', 'p6mie:9', 'fin:1']) expect(isP6Item(bad), bad).toBe(false);
  });

  it('the free plan: the first set of each class of each kind', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    for (const i of ITEMS) expect(isFreeP6Item(i), i).toBe(free.includes(i));
    expect(free).toEqual(expect.arrayContaining(['p6fin:1', 'p6grija:1', 'p6grija:2', 'p6mie:1', 'p6sin:1', 'p6adun:1', 'p6desf:1']));
    expect(free).not.toContain('p6fin:2');
    expect(free).not.toContain('p6mie:2');
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('the codes of the programmes, only in the class of the set', () => {
    const want: Record<string, string[]> = {
      'p6fin:1': ['1.3'], 'p6fin:2': ['1.3', '4.1'], p6prop: ['1.3'], p6sin: [], p6semn: ['4.3'], p6par: ['4.3'],
      p6axa: ['1.2', '1.3', '1.4'], p6rep: ['1.5'], p6timp: ['6.2'], p6grija: ['3.2'], p6anim: ['4.1'],
      'p6mie:1': ['1.1'], 'p6mie:2': ['1.2', '1.3'], p6inm: ['1.5', '1.6'], p6prob: ['5.2'], p6vii: ['4.2', '5.1'], p6pam: ['4.2', '5.1'], p6adun: ['1.4'], p6desf: ['2.2'],
    };
    for (const item of ITEMS) {
      const own = levelOf(item);
      const programme = CLR_KINDS.test(item) ? 'clr-p-ii' : 'mem-p-ii';
      const codes = want[item] ?? want[item.split(':')[0]];
      expect(sheetCompetences(games([item]), own).map((r) => `${r.programme} ${r.level} ${r.code}`), item).toEqual(codes.map((c) => `${programme} ${own} ${c}`));
      // grădiniță since lot 7 (presc-open.test.ts): p6fin:1, p6prop D 3.2
      for (const l of (['presc', 'CP', 'I', 'II', 'III', 'IV'] as const).filter((x) => x !== own && !(x === 'presc' && isPrescOpen(item)))) expect(sheetCompetences(games([item]), l), `${item} ${l}`).toEqual([]);
    }
  });

  it('in the catalogue, in the class of the set, with answers, in a chapter, in its family', () => {
    const entries = catalog().filter((e) => e.item && ITEMS.includes(e.item.replace(/^games:/, '')));
    expect(entries).toHaveLength(ITEMS.length);
    for (const e of entries) {
      const item = e.item!.replace(/^games:/, '');
      expect(e.levels, item).toEqual(isPrescOpen(item) ? ['presc', levelOf(item)] : [levelOf(item)]);
      expect(e.answers, item).toBe(true);
      expect(e.free, item).toBe(isItemAllowed(item, 'games', 'free'));
      expect(chapterOf(e), item).toBeTruthy();
      expect(e.family, item).toBe(CLR_KINDS.test(item) ? 'Comunicare în limba română' : MEDIU_KINDS.test(item) ? 'Explorarea mediului' : 'Matematică și explorarea mediului');
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets in the class of the set', () => {
  it.each(ITEMS)('%s: variants 1–10 build, ten different first pages, variant 1 is the default sheet, answers for each', (item) => {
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
    for (const v of [1, 2, 7]) expect(JSON.stringify(p6Sheet(item, v))).toBe(JSON.stringify(p6Sheet(item, v)));
  });
});

describe('every variant on the paper', () => {
  it.each(ITEMS)('%s: the tasks end above the foot; everything on the page; no texts on each other; ș ț with the comma; no banned words', (item) => {
    for (const v of Array.from({ length: 14 }, (_, i) => i + 1)) {
      const sheet = p6Sheet(item, v);
      const lay = p6Layout(sheet, p6Top(sheet));
      expect(lay.bottom, `${item} ${v}`).toBeLessThanOrEqual(lay.end);
      const pages = build(item, v);
      pages.forEach((p, i) => {
        expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
        if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
        for (const t of texts(p)) {
          expect(t, t).not.toMatch(/[şţŞŢ]/);
          expect(t, t).not.toMatch(/restaurant|hotel|cafe|ospătar|chelner|meniu|euro|€|\bbar\b|iteme/i);
          expect(t, t).not.toMatch(/[→←↑↓]/);
        }
      });
    }
  });
});

// ───────────────────────── the content ─────────────────────────

/** Every picture of a task (the emoji keys). */
function pics(t: P6Task): string[] {
  switch (t.t) {
    case 'cards': return t.cells.map((c) => c.pic);
    case 'faces': return [...t.rows.flatMap((r) => (r.pic ? [r.pic] : [])), ...t.faces.map((f) => f.pic)];
    case 'sentences': return t.rows.map((r) => r.pic);
    case 'groups': return t.items.map((g) => g.pic);
    case 'sti': {
      const s = t.task;
      if (s.t === 'grid') return s.cells.map((c) => String(c.pic.art));
      if (s.t === 'rows') return s.rows.flatMap((r) => (r.pic ? [r.pic] : []));
      if (s.t === 'pairs') return s.pairs.flatMap((p) => [String(p.a.art), String(p.b.art)]);
      if (s.t === 'match') return s.left.flatMap((p) => (p.art ? [String(p.art)] : []));
      if (s.t === 'order') return s.steps.map((x) => x.pic);
      if (s.t === 'count') return s.cells.map((c) => String(c.pic.art));
      return [];
    }
    default: return [];
  }
}

/** A line of a fill task with its answers in the boxes. */
const filled = (text: string, answers: string[]) => {
  let k = 0;
  return text.replace(/\{_?\}/g, () => answers[k++]);
};
/** Evaluates „3 · 4 · 2”, „12 : 3”, „5 + 5 − 2” (left to right, · and : first). */
function calc(expr: string): number {
  const toks = expr.replace(/[·×]/g, '*').replace(/:/g, '/').replace(/−/g, '-').trim().split(/\s+/);
  const out: (number | string)[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '*' || t === '/') {
      const a = out.pop() as number;
      const b = Number(toks[++i]);
      out.push(t === '*' ? a * b : a / b);
    } else out.push(/^\d+$/.test(t) ? Number(t) : t);
  }
  let v = out[0] as number;
  for (let i = 1; i < out.length; i += 2) v = out[i] === '+' ? v + (out[i + 1] as number) : v - (out[i + 1] as number);
  return v;
}

describe('the content of thirty variants', () => {
  it.each(ITEMS)('%s: every picture in the set of icons, none twice in a task', (item) => {
    for (const v of MANY) {
      for (const t of p6Sheet(item, v).tasks) {
        const ps = pics(t);
        for (const p of ps) expect(hasIcon(p), `${item} ${v} ${p}`).toBe(true);
        if (t.t !== 'faces') expect(new Set(ps).size, `${item} ${v} ${ps.join(' ')}`).toBe(ps.length);
      }
    }
  });

  it.each(ITEMS.filter((i) => !CLR_KINDS.test(i) && !MEDIU_KINDS.test(i)))('%s: every line with numbers only is a true equality; every number in range', (item) => {
    const max = levelOf(item) === 'CP' ? 31 : levelOf(item) === 'I' ? 100 : 1000;
    for (const v of MANY) {
      for (const t of p6Sheet(item, v).tasks) {
        const lines = t.t === 'fill' ? t.items.map((it) => filled(it.text, it.answers)) : t.t === 'm4' && t.task.t === 'eq' ? t.task.items.map((it) => filled(it.text, it.answers.map(String))) : [];
        for (const whole of lines) {
          for (const line of whole.split(', pentru că ')) {
            for (const n of line.match(/\d+/g) ?? []) expect(Number(n), line).toBeLessThanOrEqual(max);
            if (/^[\d\s+−·×:=]+$/.test(line)) {
              const sides = line.split('=').map(calc);
              for (const s of sides) expect(s, line).toBe(sides[0]);
            }
            if (/[·×:]/.test(line) && /^[\d\s+−·×:=]+$/.test(line)) for (const n of line.match(/\d+/g) ?? []) expect(Number(n), line).toBeLessThanOrEqual(100);
          }
        }
        if (t.t === 'problem') {
          for (const p of t.items) {
            for (const q of p.qs) {
              const r = calc(`${q.a} ${q.op} ${q.b}`);
              expect(r, `${p.text} ${q.q}`).toBe(q.r);
              expect(Number.isInteger(r) && r >= 0 && r <= 100, `${p.text} ${q.q}`).toBe(true);
            }
            for (let k = 1; k < p.qs.length; k++) expect([p.qs[k].a, p.qs[k].b], p.text).toContain(p.qs[k - 1].r);
          }
        }
        if (t.t === 'groups') for (const g of t.items) expect(g.op === '+' ? g.each * g.times : g.total - g.each * g.times).toBeGreaterThanOrEqual(0);
        if (t.t === 'm4' && t.task.t === 'jumps') for (const l of t.task.lines) expect(l.start + l.jump >= l.lo && l.start + l.jump <= l.hi && l.start >= l.lo && l.start <= l.hi).toBe(true);
        if (t.t === 'm4' && t.task.t === 'points') for (const p of t.task.line.points) expect(p.value > t.task.line.lo && p.value < t.task.line.hi).toBe(true);
        if (t.t === 'm4' && t.task.t === 'order') for (const o of t.task.items) expect(o.nums.join()).not.toBe([...o.nums].sort((a, b) => a - b).join());
      }
    }
  });

  it('p6mie:1: hundreds, tens and units, and the words, recomputed', () => {
    for (const v of MANY) {
      const [parts, , digits, letters] = p6Sheet('p6mie:1', v).tasks;
      if (parts.t !== 'm4' || parts.task.t !== 'eq' || digits.t !== 'fill' || letters.t !== 'fill') throw new Error('fill');
      for (const it of parts.task.items) {
        const n = Number(it.text.split(' ')[0]);
        expect(it.answers, it.text).toEqual([Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]);
      }
      for (const it of digits.items) expect(numberWords(Number(it.answers[0])), it.text).toBe(it.text.replace(/: \{\}$/, ''));
      for (const it of letters.items) expect(it.answers[0], it.text).toBe(numberWords(Number(it.text.split(':')[0])));
    }
  });

  it('p6mie:2: the signs and the nearest ten and hundred', () => {
    for (const v of MANY) {
      for (const t of p6Sheet('p6mie:2', v).tasks) {
        if (t.t !== 'fill') continue;
        for (const it of t.items) {
          const m = /^(\d+) \{\} (\d+)$/.exec(it.text);
          if (m) expect(it.answers[0]).toBe(Number(m[1]) < Number(m[2]) ? '<' : Number(m[1]) > Number(m[2]) ? '>' : '=');
          const z = /(Zecea|Suta) cea mai apropiată de (\d+)/.exec(it.text);
          if (z) {
            const n = Number(z[2]), step = z[1] === 'Zecea' ? 10 : 100;
            expect(n % step, it.text).not.toBe(step / 2);
            expect(Number(it.answers[0]), it.text).toBe(Math.round(n / step) * step);
          }
        }
      }
    }
  });

  it('p6fin: the last letter is the last sound; the first sound as phonology.ts says; the pictures named alone', () => {
    const byPic = new Map(PHONO_WORDS.map((w) => [w.picture, w]));
    for (const v of MANY) {
      for (const item of ['p6fin:1', 'p6fin:2']) {
        for (const t of p6Sheet(item, v).tasks) {
          if (t.t !== 'cards') continue;
          for (const c of t.cells) {
            const w = byPic.get(c.pic)!;
            expect(w.word).toBe(c.name);
            expect(namedAlone(w.word), w.word).toBe(true);
            expect(w.word, w.word).not.toMatch(/i$/);
            const last = w.word.slice(-1).toLocaleUpperCase('ro');
            if (t.mode === 'pills') {
              expect(c.answer).toBe(last);
              expect(t.choices![t.cells.indexOf(c)].filter((x) => x === last)).toHaveLength(1);
            }
            if (t.mode === 'boxes') expect(c.answer).toBe(`${w.initial} … ${last}`);
          }
          if (t.mode === 'dot') {
            const target = /sunetul (.+)\.$/.exec(t.heading)![1];
            const yes = t.cells.filter((c) => c.answer === 'da');
            expect(yes.length).toBeGreaterThanOrEqual(2);
            for (const c of t.cells) expect(c.answer === 'da').toBe(c.name.slice(-1).toLocaleUpperCase('ro') === target);
          }
        }
      }
    }
  });

  it('p6prop: two to five words, no hyphen, the count right', () => {
    for (const v of MANY) {
      for (const item of ['p6prop:1', 'p6prop:2']) {
        for (const t of p6Sheet(item, v).tasks) {
          if (t.t !== 'sentences' || t.free) continue;
          for (const r of t.rows) {
            expect(r.sentence).not.toMatch(/-|\d/);
            expect(r.sentence).toMatch(/^[A-ZĂÂÎȘȚ].*\.$/);
            expect(r.words).toBe(wordCount(r.sentence));
            expect(r.words >= 2 && r.words <= 5, r.sentence).toBe(true);
          }
        }
      }
    }
  });
});

describe('the net of the cube', () => {
  /** Folds a net on a cube by rolling it over its squares: six squares, six different faces. */
  function folds(cells: [number, number][]): boolean {
    const has = new Set(cells.map(([x, y]) => `${x},${y}`));
    // a die: the face down and the face to the east, north…; rolling moves them
    type Die = { down: string; up: string; n: string; s: string; e: string; w: string };
    const seen = new Map<string, string>();
    const walk = (x: number, y: number, d: Die) => {
      const k = `${x},${y}`;
      if (!has.has(k) || seen.has(k)) return;
      seen.set(k, d.down);
      walk(x + 1, y, { down: d.e, up: d.w, e: d.up, w: d.down, n: d.n, s: d.s });
      walk(x - 1, y, { down: d.w, up: d.e, w: d.up, e: d.down, n: d.n, s: d.s });
      walk(x, y + 1, { down: d.s, up: d.n, s: d.up, n: d.down, e: d.e, w: d.w });
      walk(x, y - 1, { down: d.n, up: d.s, n: d.up, s: d.down, e: d.e, w: d.w });
    };
    walk(cells[0][0], cells[0][1], { down: 'D', up: 'U', n: 'N', s: 'S', e: 'E', w: 'W' });
    return seen.size === 6 && new Set(seen.values()).size === 6;
  }
  it('every drawn net: six squares in one piece; the answer is what folding gives', () => {
    for (const v of MANY) {
      for (const t of p6Sheet('p6desf:1', v).tasks) {
        const nets = t.t === 'nets' ? t.nets : t.t === 'bignet' ? [t.net] : [];
        for (const n of nets) {
          expect(n.cells).toHaveLength(6);
          expect(folds(n.cells), JSON.stringify(n.cells)).toBe(n.cube);
        }
        if (t.t === 'nets') expect(t.nets.filter((n) => n.cube)).toHaveLength(2);
      }
    }
  });
});
