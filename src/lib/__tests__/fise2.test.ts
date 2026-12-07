import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { hasIcon } from '@/lib/hints/icons';
import { isItemAllowed } from '@/lib/access';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { isActivityItem } from '@/lib/worksheet/activities';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { gamesLayoutProblem } from '@/lib/worksheet/compose-games';
import { isComposableItem, maxColsOf } from '@/lib/worksheet/compose';
import { CAREU_LETTERS, FISE2_LEVELS, SOC_THEMES, SUDOKU_ORDER, fise2Items, fise2SetLevel, isFise2Item, isPicMathItem } from '@/lib/worksheet/fise2-sets';
import { CMPG_ROWS, SOC_COUNT, SOC_SPECS, SOC_THEME_DEFS, cmpSign, cmpgSheet, socResult, socSheet, socThemeSheet, type SocSheet } from '@/lib/worksheet/socotim';
import { picMathKeySection } from '@/lib/worksheet/socotim-pages';
import { BLOCKED, CAREU_SPEC, CAREU_THEMES, DIR_STEP, blockedIn, careuLetterSheet, careuSheet, letterHasWords, occurrences, pictureOf, type Careu } from '@/lib/worksheet/careu';
import { SUDOKU_PER_PAGE, SUDOKU_SPECS, boxOf, countSolutions, isValidSolution, sudokuSheet } from '@/lib/worksheet/sudoku';
import { sudokuLabel, sudokuShortLabel } from '@/lib/worksheet/sudoku-pages';
import { LEFT_OUT } from '@/lib/games/words';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import { catalog } from '@/lib/catalog';
import { ALPHABETS } from '@/lib/glyphs/data';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku pentru copii” (fise2-sets.ts): the rules of every
 * set, theme and letter over the seeds 1…40 (the numbers checked again here, not read from the generator), every page on
 * the paper with no text on another, the answers from the same draw, the free plan, the codes, the composed pages.
 */

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = ['presc', 'CP', 'I'] as const;
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const pagesOf = (items: string[], extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games(items, extra), 'full');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' && !o.emoji ? [o.text] : []));
/** What the embedded Nunito prints: Latin letters with the Romanian ones, digits, the punctuation of the sheets. */
const PRINTABLE = /^[A-Za-zĂÂÎȘȚăâîșț0-9 _.,:;!?()„”"'’\-–…−+=<>×·/%]*$/;

function checkPages(pages: PageOps[], what: string): void {
  expect(pages.length, what).toBeGreaterThan(0);
  pages.forEach((p, i) => {
    expect([p.width, p.height]).toEqual([210, 297]);
    expect(opsOutside(p, AREA), `${what} page ${i + 1}`).toEqual([]);
    expect(textOverlaps(p), `${what} page ${i + 1}`).toEqual([]);
    for (const t of texts(p)) expect(t, `${what} page ${i + 1}`).toMatch(PRINTABLE);
  });
}

describe('the items', () => {
  it('every item is a game of its own: drawn, kept by the store, with variants, short enough for links', () => {
    const items = fise2Items();
    expect(new Set(items).size).toBe(items.length);
    expect(items).toHaveLength(6 + SOC_THEMES.length + 2 + 6 + CAREU_LETTERS.length + 8);
    for (const i of items) {
      expect(isFise2Item(i), i).toBe(true);
      expect(isActivityItem(i), i).toBe(true);
      expect(itemFitsCategory(i, 'games'), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
      expect(`games:${i}`.length, i).toBeLessThanOrEqual(40);
      expect(sanitizeConfig(games([i])).selectedItems, i).toEqual([i]);
    }
    for (const i of ['soc:7', 'soc:0', 'cmpg:3', 'soct:delfini', 'careul:Q', 'careul:Â', 'sudoku:9', 'careu:x']) expect(isFise2Item(i), i).toBe(false);
  });

  it('the free plan: the first set of each class, the first theme, the letters of the free plan', () => {
    const free = fise2Items().filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['soc:1', 'soc:3', 'soc:6', 'soct:pasari', 'cmpg:1', 'cmpg:2', 'careu:1', 'careu:3', 'careu:5', 'careul:A', 'careul:Ă', 'careul:B', 'careul:C', 'careul:D', 'careul:E', 'sudoku:7', 'sudoku:1', 'sudoku:3', 'sudoku:5']);
    // a locked item draws nothing on the free plan
    expect(buildWorksheetPages(games(['soct:baloane']), 'free').flatMap(texts).some((t) => t.startsWith('Socotim'))).toBe(false);
  });

  it('only the scenes and the comparisons take „Aranjarea paginii”, in one or two columns', () => {
    for (const i of fise2Items()) {
      expect(isComposableItem('games', i), i).toBe(isPicMathItem(i));
      expect(maxColsOf('games', i), i).toBe(isPicMathItem(i) ? 2 : 1);
    }
  });
});

// ───────────────────────── Socotim cu imagini ─────────────────────────

function checkSocSheet(s: SocSheet, what: string): void {
  expect(s.exercises, what).toHaveLength(SOC_COUNT[s.level]);
  const seen = new Set<string>();
  for (const e of s.exercises) {
    const where = `${what} ${e.a}${e.op}${e.b}`;
    const def = SOC_THEME_DEFS[e.theme];
    // the theme can tell this story
    expect(e.op === '-' ? def.sub : def.add, where).toBeTruthy();
    const kind = (e.op === '-' ? def.sub : def.add)!;
    expect(kind.pictures, where).toContain(e.picture);
    expect(e.caption, where).toBe(kind.caption[e.picture]);
    if (e.picture) expect(hasIcon(e.picture), where).toBe(true);
    const r = e.op === '+' ? e.a + e.b : e.a - e.b;
    expect(socResult(e), where).toBe(r);
    expect(r, where).toBeGreaterThanOrEqual(1);
    expect(e.b, where).toBeGreaterThanOrEqual(1);
    const total = e.op === '+' ? e.a + e.b : e.a;
    if (s.level === 'I') {
      expect(total, where).toBeLessThanOrEqual(20);
      expect(e.b, where).toBeLessThanOrEqual(9);
    } else {
      expect(total, where).toBeLessThanOrEqual(10);
      // CP 1.4: adding or taking away 1–5 elements; grădiniță at most 4
      expect(e.b, where).toBeLessThanOrEqual(s.level === 'presc' ? 4 : 5);
    }
    if (e.op === '-') {
      expect(new Set(e.marked).size, where).toBe(e.b);
      for (const m of e.marked) expect(m >= 0 && m < e.a, where).toBe(true);
      // grădiniță: the last ones are taken away
      if (s.level === 'presc') expect(e.marked, where).toEqual(Array.from({ length: e.b }, (_, k) => e.a - e.b + k));
    } else expect(e.marked, where).toEqual([]);
    expect(seen.has(`${e.op}${e.a},${e.b}`), `${where} twice`).toBe(false);
    seen.add(`${e.op}${e.a},${e.b}`);
  }
  expect(s.answer, what).toBe({ presc: 'count', CP: 'op', I: 'full' }[s.level]);
  expect(s.range, what).toBe(s.level === 'I' ? 20 : 10);
  expect(s.example, what).toBe(s.level !== 'I');
}

describe('„Socotim cu imagini”', () => {
  it('the sets: the class, the operations of each set, the rules of the numbers, in every variant', () => {
    SOC_SPECS.forEach((spec, k) => {
      for (const v of SEEDS) {
        const s = socSheet(k + 1, v);
        checkSocSheet(s, `soc:${k + 1}~${v}`);
        expect(s.level).toBe(FISE2_LEVELS.soc[k]);
        const subs = s.exercises.filter((e) => e.op === '-').length;
        if (spec.ops === 'sub') expect(subs).toBe(s.exercises.length);
        else if (spec.ops === 'add') expect(subs).toBe(0);
        else expect(subs).toBe(Math.ceil(s.exercises.length / 2));
        for (const e of s.exercises) expect(spec.themes, `soc:${k + 1}~${v}`).toContain(e.theme);
        // clasa I: most scenes above 10
        if (s.level === 'I') expect(s.exercises.filter((e) => (e.op === '+' ? e.a + e.b : e.a) > 10).length, `soc:6~${v}`).toBeGreaterThanOrEqual(3);
      }
    });
  });

  it('a theme chosen by the teacher: the whole page of that theme, the numbers of the sheet’s class', () => {
    for (const theme of SOC_THEMES) for (const level of [...LEVELS, 'II', undefined] as const) for (const v of [1, 2, 7, 23]) {
      const s = socThemeSheet(theme, level, v);
      checkSocSheet(s, `soct:${theme} ${level} ~${v}`);
      expect(s.level).toBe(level === 'presc' ? 'presc' : level === 'CP' || !level ? 'CP' : 'I');
      expect(s.exercises.every((e) => e.theme === theme)).toBe(true);
      const def = SOC_THEME_DEFS[theme];
      // both stories when the theme has both
      if (def.sub && def.add) expect(new Set(s.exercises.map((e) => e.op)).size).toBe(2);
    }
  });

  it('the pages: on the paper, no text on another, the answers of the same draw, right by a second count', () => {
    const items = [...FISE2_LEVELS.soc.map((_, i) => `soc:${i + 1}`), ...SOC_THEMES.map((t) => `soct:${t}`)];
    for (const item of items) for (const level of LEVELS) for (const v of [1, 2, 3, 9, 31]) {
      const config = games([item], { curriculumLevel: level, mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
      const pages = buildWorksheetPages(config, 'full');
      checkPages(pages, `${item} ${level} ~${v}`);
      const key = gameKeySection(config, item)!;
      expect(pages.slice(1).flatMap(texts).join('\n')).toContain(key.title);
      for (const entry of key.entries) {
        const m = /^(\d+) ([+−]) (\d+) = (\d+)/.exec(entry);
        expect(m, entry).not.toBeNull();
        const [a, op, b, r] = [Number(m![1]), m![2], Number(m![3]), Number(m![4])];
        expect(op === '+' ? a + b : a - b, entry).toBe(r);
      }
      // the example's numbers are the first scene's: printed in light orange on the page
      const sheet = item.startsWith('soct:') ? socThemeSheet(item.slice(5) as never, level, v) : socSheet(Number(item.slice(4)), v);
      if (sheet.example) {
        const orange = flattenOps(pages[0].ops).filter((o) => o.t === 'text' && o.fill === '#EFB27A').map((o) => (o as { text: string }).text);
        const e = sheet.exercises[0];
        expect(orange).toEqual(sheet.answer === 'count' ? [String(socResult(e))] : [String(e.a), String(e.b), String(socResult(e))]);
      }
    }
  });

  it('the boxes: three boxes and the sign (CP), three boxes and a circle for the sign (clasa I), one box (grădiniță)', () => {
    const boxes = (p: PageOps) => flattenOps(p.ops).filter((o) => o.t === 'rect' && o.fill === '#ffffff' && o.stroke === '#1e3a5f').length;
    const circles = (p: PageOps) => flattenOps(p.ops).filter((o) => o.t === 'circle' && o.fill === '#ffffff').length;
    expect(boxes(pagesOf(['soc:1'])[0])).toBe(5);
    expect(boxes(pagesOf(['soc:3'])[0])).toBe(18);
    expect([boxes(pagesOf(['soc:6'])[0]), circles(pagesOf(['soc:6'])[0])]).toEqual([15, 5]);
  });
});

// ───────────────────────── Compară grupurile ─────────────────────────

describe('„Compară grupurile”', () => {
  it('five rows of 1–10 pictures; grădiniță never as many on both sides, CP once; the example is a real comparison', () => {
    for (const n of [1, 2]) for (const v of SEEDS) {
      const s = cmpgSheet(n, v);
      expect(s.rows).toHaveLength(CMPG_ROWS);
      for (const r of s.rows) {
        expect(r.left >= 1 && r.left <= 10 && r.right >= 1 && r.right <= 10).toBe(true);
        expect(hasIcon(r.picture)).toBe(true);
      }
      const equal = s.rows.filter((r) => r.left === r.right).length;
      expect(equal, `cmpg:${n}~${v}`).toBe(n === 1 ? 0 : 1);
      expect(s.rows[0].left).not.toBe(s.rows[0].right);
      if (n === 1) for (const r of s.rows) if (Math.min(r.left, r.right) > 5) expect(Math.abs(r.left - r.right)).toBeGreaterThanOrEqual(2);
    }
  });

  it('the pages and the answers', () => {
    for (const n of [1, 2]) for (const v of [1, 4, 17]) {
      const config = games([`cmpg:${n}`], { curriculumLevel: n === 1 ? 'presc' : 'CP', mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
      checkPages(buildWorksheetPages(config, 'full'), `cmpg:${n}~${v}`);
      const key = gameKeySection(config, `cmpg:${n}`)!;
      const s = withVariant(v, () => cmpgSheet(n));
      key.entries.forEach((entry, i) => {
        const r = s.rows[i];
        if (n === 2) expect(entry).toBe(`${r.left} ${cmpSign(r.left, r.right)} ${r.right}`);
        else expect(entry).toContain(r.left > r.right ? 'stânga' : 'dreapta');
      });
    }
  });
});

// ───────────────────────── Careul de litere ─────────────────────────

const ROMANIAN = new Set(ALPHABETS.ro);

function checkCareu(c: Careu, what: string): void {
  const spec = CAREU_SPEC[c.level];
  expect(c.fallback, `${what}: placed one per row`).toBeFalsy();
  expect(c.size).toBe(spec.size);
  expect(c.grid).toHaveLength(spec.size * spec.size);
  expect(c.words, what).toHaveLength(spec.count);
  for (const ch of c.grid) expect(ROMANIAN.has(ch), `${what}: ${ch}`).toBe(true);
  expect(blockedIn(c.grid, c.size), what).toEqual([]);
  for (const w of c.words) {
    expect(pictureOf(w.word), `${what} ${w.word}`).not.toBe('');
    expect(w.picture).toBe(pictureOf(w.word));
    expect(spec.dirs, what).toContain(w.dir);
    const [dr, dc] = DIR_STEP[w.dir];
    const read = [...w.word].map((_, k) => c.grid[(w.row + dr * k) * c.size + w.col + dc * k]).join('');
    expect(read, what).toBe(w.word);
    // once in the grid, in no other direction, never backwards
    expect(occurrences(c.grid, c.size, w.word), `${what} ${w.word}`).toBe(1);
    for (const o of c.words) if (o !== w) expect(o.word.includes(w.word) || [...o.word].reverse().join('').includes(w.word), `${what}: ${w.word} in ${o.word}`).toBe(false);
  }
  // every direction of the class used at least twice
  for (const d of spec.dirs) expect(c.words.filter((w) => w.dir === d).length, `${what} ${d}`).toBeGreaterThanOrEqual(2);
}

describe('„Careul de litere”', () => {
  it('the sets: 6 × 6 across and down (CP, clasa I), 8 × 8 also on the diagonal (clasa a II-a); every rule, seeds 1…40', () => {
    for (let n = 1; n <= 6; n++) {
      const seen = new Set<string>();
      for (const v of SEEDS) {
        const c = careuSheet(n, v);
        checkCareu(c, `careu:${n}~${v}`);
        expect(c.level).toBe(FISE2_LEVELS.careu[n - 1]);
        for (const w of c.words) expect(CAREU_THEMES[n - 1].words.map((x) => x.toLocaleUpperCase('ro'))).toContain(w.word);
        expect(JSON.stringify(careuSheet(n, v))).toBe(JSON.stringify(c));
        seen.add(c.grid.join(''));
      }
      expect(seen.size, `careu:${n}`).toBe(SEEDS.length);
    }
  });

  it('the week’s letter: words with the letter (those that start with it first), in every class', () => {
    for (const l of CAREU_LETTERS) for (const level of ['CP', 'I', 'II'] as const) for (const v of SEEDS) {
      const c = careuLetterSheet(l, level, v);
      checkCareu(c, `careul:${l} ${level} ~${v}`);
      for (const w of c.words) expect(w.word, `${l}: ${w.word}`).toContain(l);
    }
  }, 30_000);

  it('the letters on offer are exactly those with words enough for every class', () => {
    const offered = ALPHABETS.ro.filter((l) => letterHasWords(l) && SEEDS.every((v) => (['CP', 'I', 'II'] as const).every((lv) => !careuLetterSheet(l, lv, v).fallback)));
    expect([...CAREU_LETTERS]).toEqual(offered);
  }, 30_000);

  it('the blocked words are found in any direction, and backwards', () => {
    // CUR across in row 1, PULA down in column 6, NAZI on the diagonal
    const g = Array(36).fill('A');
    'CUR'.split('').forEach((ch, k) => (g[k] = ch));
    'PULĂ'.split('').forEach((ch, k) => (g[k * 6 + 5] = ch));
    'NAZI'.split('').forEach((ch, k) => (g[(k + 2) * 6 + k] = ch));
    expect(blockedIn(g, 6).sort()).toEqual(['CUR', 'NAZI', 'PULĂ']);
    expect(blockedIn('RUCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'.split(''), 6)).toEqual(['CUR']);
    expect(BLOCKED.every((b) => b === b.toLocaleUpperCase('ro'))).toBe(true);
  });

  it('the pages: on the paper, the answers list every word and draw the grid with the words marked', () => {
    for (const item of [...FISE2_LEVELS.careu.map((_, i) => `careu:${i + 1}`), 'careul:M', 'careul:Ș', 'careul:A']) for (const level of ['CP', 'I', 'II'] as const) {
      const config = games([item], { curriculumLevel: level, mathAnswers: true });
      const pages = buildWorksheetPages(config, 'full');
      checkPages(pages, `${item} ${level}`);
      const key = gameKeySection(config, item)!;
      expect(key.entries).toHaveLength(item.startsWith('careul:') ? CAREU_SPEC[level].count : CAREU_SPEC[FISE2_LEVELS.careu[Number(item.slice(6)) - 1] as 'CP'].count);
      // the marks of the answers page: one wide round line per word
      const marks = flattenOps(pages[pages.length - 1].ops).filter((o) => o.t === 'path' && o.cap === 'round' && (o.strokeWidth ?? 0) > 5);
      expect(marks).toHaveLength(key.entries.length);
    }
  });

  it('small letters when the sheet is set to small letters', () => {
    const t = texts(pagesOf(['careu:1'], { letterMode: 'lowercase' })[0]);
    expect(t.some((x) => /^[a-zăâîșț]$/.test(x))).toBe(true);
    expect(t.some((x) => /^[A-ZĂÂÎȘȚ]$/.test(x))).toBe(false);
  });
});

// ───────────────────────── Sudoku ─────────────────────────

describe('„Sudoku pentru copii”', () => {
  it('four different puzzles a page, each with one solution, the givens of the set, seeds 1…40', () => {
    SUDOKU_SPECS.forEach((spec, k) => {
      for (const v of SEEDS) {
        const s = sudokuSheet(k + 1, v);
        expect(s.level).toBe(FISE2_LEVELS.sudoku[k]);
        expect(s.puzzles).toHaveLength(SUDOKU_PER_PAGE);
        expect(new Set(s.puzzles.map((p) => p.solution.map((x, i) => (p.given[i] ? x : 0)).join(''))).size).toBe(SUDOKU_PER_PAGE);
        for (const p of s.puzzles) {
          expect(p.size).toBe(spec.size);
          expect(isValidSolution(p.solution, p.size, p.box), `sudoku:${k + 1}~${v}`).toBe(true);
          const cells = p.solution.map((x, i) => (p.given[i] ? x : 0));
          expect(countSolutions(cells, p.size, p.box, 2), `sudoku:${k + 1}~${v}`).toBe(1);
          const givens = p.given.filter(Boolean).length;
          expect(givens, `sudoku:${k + 1}~${v}`).toBeGreaterThanOrEqual(spec.givens);
          expect(givens, `sudoku:${k + 1}~${v}`).toBeLessThanOrEqual(spec.givens + 2);
        }
      }
    });
  });

  it('3 × 3 (grădiniță, CP): a Latin square, no boxes; the givens exactly as set, a picture left on every row and column; filled one cell at a time', () => {
    const peersSee = (cells: number[], i: number) => {
      const r = Math.floor(i / 3), c = i % 3;
      return new Set([0, 1, 2].flatMap((k) => [cells[r * 3 + k], cells[k * 3 + c]]).filter(Boolean));
    };
    for (const n of [7, 8]) {
      const spec = SUDOKU_SPECS[n - 1];
      expect([spec.size, spec.pictures?.length, spec.names?.length], `sudoku:${n}`).toEqual([3, 3, 3]);
      expect(boxOf(3)).toBeNull();
      for (const v of SEEDS) {
        for (const p of sudokuSheet(n, v).puzzles) {
          const where = `sudoku:${n}~${v}`;
          expect(p.box, where).toBeNull();
          for (let k = 0; k < 3; k++) {
            expect(new Set(p.solution.slice(k * 3, k * 3 + 3)), where).toEqual(new Set([1, 2, 3]));
            expect(new Set([0, 1, 2].map((r) => p.solution[r * 3 + k])), where).toEqual(new Set([1, 2, 3]));
            expect(p.given.slice(k * 3, k * 3 + 3).some(Boolean), `${where} row ${k}`).toBe(true);
            expect([0, 1, 2].some((r) => p.given[r * 3 + k]), `${where} column ${k}`).toBe(true);
          }
          expect(p.given.filter(Boolean).length, where).toBe(spec.givens);
          // naked singles alone: a cell whose row and column already show the two other pictures
          const cells = p.solution.map((x, i) => (p.given[i] ? x : 0));
          for (let moved = true; moved; ) {
            moved = false;
            cells.forEach((x, i) => {
              if (x || peersSee(cells, i).size !== 2) return;
              cells[i] = p.solution[i];
              moved = true;
            });
          }
          expect(cells, where).toEqual(p.solution);
        }
      }
    }
  });

  it('the old sets mean what they meant (saved sheets, links), the new ones come first in the picker, by size and difficulty', () => {
    expect(FISE2_LEVELS.sudoku).toEqual(['CP', 'CP', 'I', 'I', 'II', 'II', 'presc', 'CP']);
    expect(SUDOKU_SPECS.slice(0, 6).map((s) => [s.size, s.givens, s.pictures?.join('') ?? ''])).toEqual([
      [4, 10, '🍎🍌🍇🍓'], [4, 8, '🐱🐶🐰🐻'], [4, 8, ''], [4, 6, ''], [6, 20, ''], [6, 14, ''],
    ]);
    // the first puzzle of each old set, variant 1, as drawn before the 3 × 3 sets came
    expect([1, 2, 3, 4, 5, 6].map((n) => { const p = sudokuSheet(n, 1).puzzles[0]; return p.solution.map((x, i) => (p.given[i] ? x : 0)).join(''); })).toEqual([
      '0200340023044132', '0013104200200130', '1320043100000140', '0403020400300040', '462150035260006300021000204600610025', '004065063410205004340050000000000003',
    ]);
    expect([...SUDOKU_ORDER].sort()).toEqual(SUDOKU_SPECS.map((_, i) => i + 1));
    expect(fise2Items().filter((i) => i.startsWith('sudoku:'))).toEqual(SUDOKU_ORDER.map((n) => `sudoku:${n}`));
    const ordered = SUDOKU_ORDER.map((n) => SUDOKU_SPECS[n - 1]);
    ordered.forEach((s, k) => {
      if (!k) return;
      const before = ordered[k - 1];
      expect(s.size).toBeGreaterThanOrEqual(before.size);
      if (s.size === before.size) expect(s.givens).toBeLessThanOrEqual(before.givens);
    });
    expect(SUDOKU_ORDER.map((n) => sudokuShortLabel(`sudoku:${n}`))).toEqual([
      'Grădiniță: 3 × 3 cu fructe', 'CP: 3 × 3 cu animale', 'CP: 4 × 4 cu fructe', 'CP: 4 × 4 cu animale',
      'Clasa I: 4 × 4 cu numere, ușor', 'Clasa I: 4 × 4 cu numere, mai greu', 'Clasa a II-a: 6 × 6, ușor', 'Clasa a II-a: 6 × 6, mai greu',
    ]);
    expect([sudokuLabel('sudoku:1'), sudokuLabel('sudoku:8')]).toEqual(['Sudoku pentru copii: 4 × 4 cu fructe (clasa pregătitoare)', 'Sudoku pentru copii: 3 × 3 cu animale (clasa pregătitoare)']);
    for (const s of SUDOKU_SPECS) {
      for (const pic of s.pictures ?? []) expect(hasIcon(pic), pic).toBe(true);
      for (const name of s.names ?? []) expect(name in LEFT_OUT, name).toBe(false);
    }
  });

  it('the solver tells one solution from several', () => {
    expect(countSolutions(Array(16).fill(0), 4, [2, 2], 2)).toBe(2);
    expect(countSolutions([1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], 4, [2, 2])).toBe(1);
    expect(countSolutions([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4, [2, 2])).toBe(0);
    // 3 × 3, no boxes: two givens in a corner leave two squares; a third given, one
    expect(countSolutions([1, 0, 0, 0, 0, 0, 0, 0, 0], 3, null)).toBe(2);
    expect(countSolutions([1, 2, 0, 0, 0, 0, 0, 0, 0], 3, null)).toBe(2);
    expect(countSolutions([1, 2, 0, 3, 0, 0, 0, 0, 0], 3, null)).toBe(1);
    expect(isValidSolution([1, 2, 3, 3, 1, 2, 2, 3, 1], 3, null)).toBe(true);
    expect(isValidSolution([1, 2, 3, 2, 3, 1, 1, 2, 3], 3, null)).toBe(false);
  });

  it('the pages and their answers: the solutions written and drawn', () => {
    for (let n = 1; n <= SUDOKU_SPECS.length; n++) for (const v of [1, 5]) {
      const config = games([`sudoku:${n}`], { mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
      const pages = buildWorksheetPages(config, 'full');
      checkPages(pages, `sudoku:${n}~${v}`);
      const key = gameKeySection(config, `sudoku:${n}`)!;
      if (!SUDOKU_SPECS[n - 1].pictures) {
        const s = withVariant(v, () => sudokuSheet(n));
        key.entries.forEach((e, i) => expect(e.split(' / ').map((r) => r.split(' ').map(Number)).flat()).toEqual(s.puzzles[i].solution));
      }
    }
  });
});

// ───────────────────────── the codes, the presets, the catalogue ─────────────────────────

describe('codes, presets, catalogue', () => {
  const codes = (item: string, level: 'presc' | 'CP' | 'I' | 'II') => sheetCompetences(games([item]), level).map((r) => (r.programme === 'et-presc' ? `${r.domain}.${r.code}` : `${r.programme} ${r.code}`));
  it('each set prints its code in the class it is written for; the themes and the letter follow the class; sudoku none', () => {
    expect([codes('soc:1', 'presc'), codes('soc:3', 'CP'), codes('soc:3', 'I'), codes('soc:6', 'I'), codes('soc:6', 'CP')]).toEqual([['E.2.1'], ['mem-p-ii 1.4'], [], ['mem-p-ii 1.4'], []]);
    expect([codes('soct:baloane', 'presc'), codes('soct:baloane', 'CP'), codes('soct:baloane', 'I'), codes('soct:baloane', 'II')]).toEqual([['E.2.1'], ['mem-p-ii 1.4'], ['mem-p-ii 1.4'], []]);
    expect([codes('cmpg:1', 'presc'), codes('cmpg:2', 'CP')]).toEqual([['E.2.1'], ['mem-p-ii 1.2']]);
    expect([codes('careu:1', 'CP'), codes('careu:3', 'I'), codes('careu:5', 'II'), codes('careul:M', 'CP'), codes('careul:M', 'II')]).toEqual([['clr-p-ii 3.1'], ['clr-p-ii 3.1'], [], ['clr-p-ii 3.1'], []]);
    for (let n = 1; n <= SUDOKU_SPECS.length; n++) for (const l of ['presc', 'CP', 'I', 'II'] as const) expect(codes(`sudoku:${n}`, l)).toEqual([]);
    for (const i of fise2Items()) if (fise2SetLevel(i)) expect(fise2SetLevel(i)).toMatch(/^(presc|CP|I|II)$/);
  });

  it('the ready-made sheets use free items and open a page in each of their classes', () => {
    const ids = ['socotim-cu-imagini', 'pasari-pe-sarma', 'compara-grupurile', 'careul-de-litere', 'careul-literei', 'sudoku-pentru-copii'];
    for (const id of ids) {
      const p = SHEET_PRESETS.find((x) => x.id === id)!;
      expect(p, id).toBeTruthy();
      for (const level of p.levels!) {
        const config = presetConfig(p, level);
        expect(config.selectedItems.every((i) => isItemAllowed(i, 'games', 'free')), `${id} ${level}`).toBe(true);
        expect(buildWorksheetPages(config, 'free').length, `${id} ${level}`).toBeGreaterThan(0);
      }
    }
  });

  it('every item is in the catalogue, with its class', () => {
    const entries = new Map(catalog().map((e) => [e.item, e]));
    for (const i of fise2Items()) {
      const e = entries.get(`games:${i}`);
      expect(e, i).toBeTruthy();
      expect(e!.levels.length, i).toBeGreaterThan(0);
      const own = fise2SetLevel(i);
      if (own) expect(e!.levels, i).toContain(own);
    }
    expect(entries.get('games:soc:3')!.codes.CP).toEqual(['1.4']);
    expect(entries.get('games:careul:M')!.levels).toEqual(['CP', 'I']);
    expect(entries.get('games:sudoku:5')!.levels).toEqual(['II']);
    expect(entries.get('games:sudoku:7')!.levels).toEqual(['presc']);
    expect(entries.get('games:sudoku:8')!.levels).toEqual(['CP']);
    expect(entries.get('games:sudoku:7')!.title).toBe('Sudoku pentru copii: 3 × 3 cu fructe (grădiniță)');
    expect(entries.get('games:sudoku:7')!.free).toBe(true);
    expect(entries.get('games:sudoku:7')!.answers).toBe(true);
  });
});

// ───────────────────────── „Aranjarea paginii” ─────────────────────────

describe('„Aranjarea paginii” for the scenes and the comparisons', () => {
  const layouts = [
    { cols: 2 },
    { share: '1/2', rest: 'lines' },
    { share: '3/4', rest: 'blank' },
    { share: '1/2', rest: 'other', second: 'cmpg:2' },
    { share: '1/2', rest: 'other', second: 'soc:5' },
    { share: '3/4', rest: 'other', second: 'soct:mere' },
    { share: '1/2', rest: 'other', second: 'soc:3', cols: 2 },
  ] as const;
  it('every set in every layout: on the paper, big enough, the answers of what is drawn', () => {
    for (const item of ['soc:1', 'soc:3', 'soc:5', 'soc:6', 'soct:pasari', 'soct:lumanari', 'cmpg:1', 'cmpg:2']) for (const pageLayout of layouts) {
      const level = item === 'soc:6' ? 'I' : item === 'soc:1' || item === 'cmpg:1' ? 'presc' : 'CP';
      const config = games([item], { curriculumLevel: level, mathAnswers: true, pageLayout: { ...pageLayout } });
      const what = `${item} ${JSON.stringify(pageLayout)}`;
      const pages = buildWorksheetPages(sanitizeConfig(config), 'full');
      checkPages(pages, what);
      // up to 20 the scenes are too wide for two columns: the page keeps one, the controls say so
      const tooWide = item === 'soc:6' && 'cols' in pageLayout;
      if (tooWide) expect(gamesLayoutProblem(config, 'full'), what).toMatch(/o coloană/);
      else expect(gamesLayoutProblem(config, 'full'), what).toBeNull();
      // the answers: as many as the drawn labels (1., 2., …) of the pupil's page
      const labels = flattenOps(pages[0].ops).filter((o) => o.t === 'text' && /^\d+\.$/.test(o.text) && o.size === 3.8).length;
      // one section for the page: the upper part and the set under it, numbered as on the page
      const key = picMathKeySection(config, item)!;
      expect(key.entries.length, what).toBe(labels);
      const answers = pages.slice(1).flatMap(texts).join('\n');
      if ('second' in pageLayout) expect(answers, what).toContain('dedesubt');
    }
  });

  it('one column asked for is the page as it always is', () => {
    expect(JSON.stringify(pagesOf(['soc:3'], { curriculumLevel: 'CP', pageLayout: { cols: 1 } }))).toBe(JSON.stringify(pagesOf(['soc:3'], { curriculumLevel: 'CP' })));
  });

  it('the teacher’s instruction takes the place of the sheet’s own, without the help line', () => {
    const t = texts(pagesOf(['soc:3'], { curriculumLevel: 'CP', pageLayout: { instruction: 'Taie cu creionul și socotește.' } })[0]);
    expect(t).toContain('Taie cu creionul și socotește.');
    expect(t.some((x) => x.startsWith('Numără toate imaginile.'))).toBe(false);
  });
});
