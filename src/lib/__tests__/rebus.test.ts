import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameAnswerPages, gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { frame } from '@/lib/worksheet/page-kit';
import { REBUS_SETS, isFreeRebusItem, isRebusItem, rebusItems, rebusKindOf, rebusSetOf } from '@/lib/worksheet/rebus-sets';
import { CLUES, CLUE_THEMES, HIDDEN_WORDS, PICTURE_THEMES } from '@/lib/worksheet/rebus-data';
import {
  REBUS_PICTURES, REBUS_SPEC, buildCrossword, buildVertRebus, cluesClash, crosswordOk, hiddenOrder, lettersOf, rebusPool, rebusRuns, type Crossword,
} from '@/lib/worksheet/rebus';
import { crosswordLayout, rebusInstruction, rebusShortLabel, vertLayout } from '@/lib/worksheet/rebus-pages';
import { opsOutside } from './bounds';

/**
 * Lot 6, „Rebusuri” (rebus-*): the lists (clues, pictures, hidden words), the grids (every word placed, the crossings
 * agree, no row or column reads anything but the words, the hidden word on its column), the registration, the codes, ten
 * different sheets inside the page with cells of at least 9 mm, and the answers.
 */

const ITEMS = rebusItems();
const CROSS = ITEMS.filter((i) => rebusKindOf(i) !== 'rebvert');
const VERT = ITEMS.filter((i) => rebusKindOf(i) === 'rebvert');
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const V40 = Array.from({ length: 40 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const LETTER = /^[A-ZĂÂÎȘȚ]$/;
const TOP = frame([], games([]), 'x', 'x', 'x');

describe('the lists', () => {
  it('the clue bank: at least 150 clues, every theme, a word once, small letters with ș ț (comma below)', () => {
    expect(CLUES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(CLUES.map((c) => c.word)).size).toBe(CLUES.length);
    expect(new Set(CLUES.map((c) => c.clue)).size).toBe(CLUES.length);
    for (const t of CLUE_THEMES) expect(CLUES.filter((c) => c.theme === t).length, t).toBeGreaterThanOrEqual(20);
    for (const c of CLUES) {
      expect(c.word, c.word).toMatch(/^[a-zăâîșț]{2,9}$/);
      expect(lettersOf(c.word).every((l) => LETTER.test(l)), c.word).toBe(true);
      // a capital at the start, a full stop (or the quote) at the end, no cedilla
      expect(c.clue, c.word).toMatch(/^[A-ZĂÂÎȘȚ„].*[.”]$/u);
      expect(c.clue, c.word).not.toMatch(/[şţŞŢ]/);
      // a clue never names its own word
      expect(cluesClash({ word: c.word, clue: c.clue }, { word: '', clue: '' }) || cluesClash({ word: c.word, clue: '' }, { word: c.word, clue: c.clue }), c.word).toBe(false);
      expect(c.clue.split(' ').length, c.clue).toBeLessThanOrEqual(13);
    }
    // the clues of clasa I: short sentences
    for (const c of CLUES.filter((x) => x.level === 'I')) expect(c.clue.split(' ').length, c.clue).toBeLessThanOrEqual(12);
  });

  it('the pictures: each validated (named alone, in the icon set), once in a theme, one picture for one word', () => {
    for (const [theme, words] of Object.entries(PICTURE_THEMES)) {
      expect(new Set(words).size, theme).toBe(words.length);
      for (const w of words) {
        expect(REBUS_PICTURES.has(w), `${theme}: ${w}`).toBe(true);
        expect(hasIcon(REBUS_PICTURES.get(w)!), w).toBe(true);
        expect(w in LEFT_OUT, w).toBe(false);
      }
      const pics = words.map((w) => REBUS_PICTURES.get(w));
      expect(new Set(pics).size, theme).toBe(pics.length);
    }
  });

  it('the hidden words: capitals of the Romanian alphabet, at least six for each set', () => {
    for (const [key, words] of Object.entries(HIDDEN_WORDS)) {
      expect(words.length, key).toBeGreaterThanOrEqual(6);
      expect(new Set(words).size, key).toBe(words.length);
      for (const w of words) expect([...w].every((l) => LETTER.test(l)), w).toBe(true);
    }
    for (const item of VERT) expect(HIDDEN_WORDS[`${rebusSetOf(item)!.level}:${rebusSetOf(item)!.theme}`], item).toBeDefined();
  });

  it('every set has words enough', () => {
    for (const item of ITEMS) {
      const kind = rebusKindOf(item)!;
      const { count } = REBUS_SPEC[`${kind}:${rebusSetOf(item)!.level}`];
      expect(rebusPool(item).length, item).toBeGreaterThanOrEqual(kind === 'rebvert' ? 20 : count + 8);
    }
  });
});

/** The checks of one crossword. */
function checkCrossword(item: string, cw: Crossword, label: string) {
  const set = rebusSetOf(item)!;
  const spec = REBUS_SPEC[`${rebusKindOf(item)}:${set.level}`];
  expect(cw.words.length, label).toBe(spec.count);
  expect(cw.cols, label).toBeLessThanOrEqual(spec.maxCols);
  expect(cw.rows, label).toBeLessThanOrEqual(spec.maxRows);
  // every word placed, in capitals, once; the rows and columns read only these words
  expect(crosswordOk(cw), label).toBe(true);
  expect(new Set(cw.words.map((w) => w.answer)).size, label).toBe(cw.words.length);
  const runs = rebusRuns(cw);
  expect(runs.map((r) => r.text).sort(), label).toEqual(cw.words.map((w) => w.answer).sort());
  for (const w of cw.words) {
    expect(w.letters.every((l) => LETTER.test(l)), label).toBe(true);
    w.letters.forEach((l, k) => expect(cw.grid[(w.row + (w.dir === 'down' ? k : 0)) * cw.cols + w.col + (w.dir === 'across' ? k : 0)], label).toBe(l));
  }
  // the words all hang together (one grid, not two)
  const seen = new Set([0]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [i, w] of cw.words.entries()) {
      if (seen.has(i)) continue;
      const cells = (x: typeof w) => x.letters.map((_, k) => (x.row + (x.dir === 'down' ? k : 0)) * cw.cols + x.col + (x.dir === 'across' ? k : 0));
      if ([...seen].some((j) => cells(cw.words[j]).some((c) => cells(w).includes(c)))) {
        seen.add(i);
        grew = true;
      }
    }
  }
  expect(seen.size, label).toBe(cw.words.length);
  // numbered row by row, from 1, a number for each first cell
  const starts = [...new Set(cw.words.map((w) => w.row * cw.cols + w.col))].sort((a, b) => a - b);
  for (const w of cw.words) expect(w.n, label).toBe(starts.indexOf(w.row * cw.cols + w.col) + 1);
  // the clues: a clue or a picture each, all different, none giving another word away
  if (rebusKindOf(item) === 'rebimg') {
    expect(new Set(cw.words.map((w) => w.picture)).size, label).toBe(cw.words.length);
    for (const w of cw.words) expect(REBUS_PICTURES.get(w.answer.toLocaleLowerCase('ro')), label).toBe(w.picture);
  } else {
    expect(new Set(cw.words.map((w) => w.clue)).size, label).toBe(cw.words.length);
    for (const w of cw.words) expect(CLUES.find((c) => c.word === w.answer.toLocaleLowerCase('ro'))?.clue, label).toBe(w.clue);
    for (const a of cw.words) for (const b of cw.words) if (a !== b) expect(cluesClash({ word: a.answer, clue: a.clue }, { word: b.answer, clue: b.clue }), `${label} ${a.answer} ${b.answer}`).toBe(false);
  }
  expect(cw.given, label).toBe(set.level === 'CP');
}

describe('the grids', () => {
  it.each(CROSS)('%s: forty variants, every one a right crossword', (item) => {
    for (const v of V40) checkCrossword(item, buildCrossword(item, v), `${item} v${v}`);
    // the same seed, the same grid
    expect(buildCrossword(item, 3)).toEqual(buildCrossword(item, 3));
  });

  it.each(VERT)('%s: forty variants, the hidden word on its column; every hidden word in turn', (item) => {
    const set = rebusSetOf(item)!;
    const spec = REBUS_SPEC[`rebvert:${set.level}`];
    const order = hiddenOrder(item);
    for (const v of V40) {
      const r = buildVertRebus(item, v);
      const label = `${item} v${v}`;
      expect(r.hidden, label).toBe(order[(v - 1) % order.length]);
      expect(r.rows.map((row) => row.letters[row.key]).join(''), label).toBe(r.hidden);
      expect(r.rows.length, label).toBe(lettersOf(r.hidden).length);
      expect(r.cols, label).toBeLessThanOrEqual(spec.maxCols);
      expect(Math.max(...r.rows.map((row) => r.keyCol - row.key + row.letters.length)), label).toBeLessThanOrEqual(r.cols);
      expect(Math.min(...r.rows.map((row) => r.keyCol - row.key)), label).toBe(0);
      expect(new Set(r.rows.map((row) => row.answer)).size, label).toBe(r.rows.length);
      expect(r.rows.some((row) => row.answer === r.hidden), label).toBe(false);
      for (const row of r.rows) {
        expect(row.letters.every((l) => LETTER.test(l)), label).toBe(true);
        expect(row.letters.length, label).toBeLessThanOrEqual(spec.maxLen);
      }
      if (set.theme === 'imagini') expect(new Set(r.rows.map((row) => row.picture)).size, label).toBe(r.rows.length);
      else {
        expect(new Set(r.rows.map((row) => row.clue)).size, label).toBe(r.rows.length);
        for (const row of r.rows) expect(cluesClash({ word: r.hidden, clue: '' }, { word: row.answer, clue: row.clue }), label).toBe(false);
      }
      expect(r.given, label).toBe(set.level === 'CP');
    }
  });

  it('the rule of the grid: a word beside another is caught', () => {
    const bad: Crossword = { rows: 2, cols: 3, grid: ['C', 'A', 'L', 'U', 'R', 'S'], given: false, words: [
      { answer: 'CAL', letters: ['C', 'A', 'L'], row: 0, col: 0, dir: 'across', n: 1, clue: '', picture: '' },
      { answer: 'URS', letters: ['U', 'R', 'S'], row: 1, col: 0, dir: 'across', n: 2, clue: '', picture: '' },
    ] };
    expect(crosswordOk(bad)).toBe(false);
    expect(rebusRuns(bad).map((r) => r.text)).toContain('CU');
  });
});

describe('the items', () => {
  it('keys of their own, kept by the store, drawn, labelled, with variants; the free plan', () => {
    expect(ITEMS.length).toBe(Object.values(REBUS_SETS).reduce((a, b) => a + b.length, 0));
    for (const item of ITEMS) {
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/^Rebus cu .+: .+ \((clasa pregătitoare|clasa I|clasa a II-a)\)$/);
      expect(rebusShortLabel(item)).toMatch(/^(CP|Clasa I|Clasa a II-a): /);
      expect(rebusInstruction(item).length).toBeGreaterThan(20);
      // the first set of each class of each kind is free
      const [kind, n] = item.split(':');
      const sets = REBUS_SETS[kind as keyof typeof REBUS_SETS];
      const free = sets.findIndex((s) => s.level === sets[Number(n) - 1].level) === Number(n) - 1;
      expect(isFreeRebusItem(item), item).toBe(free);
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(free);
      expect(isItemAllowed(item, 'games', 'full'), item).toBe(true);
    }
    expect(ITEMS.filter(isFreeRebusItem)).toEqual(['rebimg:1', 'rebimg:3', 'rebdef:1', 'rebdef:5', 'rebvert:1', 'rebvert:2', 'rebvert:4']);
    for (const bad of ['rebimg:0', 'rebimg:7', 'rebdef:10', 'rebvert:6', 'rebus:1', 'rebimg', 'rebimg:1:2']) expect(isRebusItem(bad), bad).toBe(false);
  });

  it('the codes: clasa I only (1.3 with pictures, 3.1 with clues to read), none in CP and clasa a II-a', () => {
    for (const item of ITEMS) {
      const set = rebusSetOf(item)!;
      const pictures = rebusKindOf(item) === 'rebimg' || set.theme === 'imagini';
      const want = set.level === 'I' ? [`clr-p-ii ${pictures ? '1.3' : '3.1'}`] : [];
      expect(sheetCompetences(games([item]), 'I').map((r) => `${r.programme} ${r.code}`), item).toEqual(want);
      for (const other of ['presc', 'CP', 'II', 'III', 'IV'] as const) expect(sheetCompetences(games([item]), other), `${item} ${other}`).toEqual([]);
    }
  });

  it('in the catalogue, in the class of its set, in the chapter „Rebusuri”', () => {
    const entries = liveCatalog().filter((e) => e.item && isRebusItem(e.item.split(':').slice(1).join(':')));
    expect(entries.length).toBe(ITEMS.length);
    for (const e of entries) {
      const item = e.item!.split(':').slice(1).join(':');
      expect(e.levels, e.id).toEqual([rebusSetOf(item)!.level]);
      expect(chapterOf(e), e.id).toBe('Rebusuri');
      expect(e.subject, e.id).toBe('romana');
    }
  }, 120_000);
});

describe('ten different sheets, inside the page, cells of at least 9 mm, with their answers', () => {
  it.each(ITEMS)('%s', (item) => {
    const level = rebusSetOf(item)!.level;
    const firsts = V10.map((v) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: level, ...(v > 1 ? { variantSeed: v } : {}) }), 'full'));
    expect(new Set(firsts.map((p) => hash(p[0]))).size, item).toBe(10);
    expect(hash(buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: level }), 'full')[0])).toBe(hash(firsts[0][0]));
    for (const [k, pages] of firsts.entries()) {
      const v = k + 1;
      expect(pages.length, `${item} v${v}`).toBe(2);
      for (const [i, p] of pages.entries()) expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
      const cell = rebusKindOf(item) === 'rebvert' ? vertLayout(item, buildVertRebus(item, v), TOP).cell : crosswordLayout(item, buildCrossword(item, v), TOP).cell;
      expect(cell, `${item} v${v}`).toBeGreaterThanOrEqual(9);
      const key = gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!;
      const answers = rebusKindOf(item) === 'rebvert' ? buildVertRebus(item, v).rows.map((r) => r.answer) : buildCrossword(item, v).words.map((w) => w.answer);
      for (const a of answers) expect(key.entries.some((e) => e.endsWith(` ${a}`) || e.endsWith(`: ${a}`)), `${item} v${v} ${a}`).toBe(true);
      if (rebusKindOf(item) === 'rebvert') expect(key.entries.at(-1), item).toBe(`Cuvântul ascuns: ${buildVertRebus(item, v).hidden}`);
      for (const e of key.entries) expect(e, item).not.toMatch(/undefined|NaN/);
    }
    // the answers page draws the grid filled in: every letter of the grid on it
    const page = gameAnswerPages(games([item], { mathAnswers: true, variantSeed: 4 }), 'full')[0];
    const letters = page.filter((op) => op.t === 'text' && LETTER.test(op.text)).map((op) => (op as { text: string }).text);
    const want = rebusKindOf(item) === 'rebvert' ? buildVertRebus(item, 4).rows.flatMap((r) => r.letters) : buildCrossword(item, 4).grid.filter((c): c is string => !!c);
    expect(letters.sort(), item).toEqual(want.sort());
  }, 60_000);
});
