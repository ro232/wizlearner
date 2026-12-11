import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { isItemAllowed } from '@/lib/access';
import { catalog } from '@/lib/catalog';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { PageOps } from '@/lib/glyphs/types';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { KNOWN_WORDS } from '@/lib/worksheet/words';
import { configForSaving } from '@/lib/worksheet/saved';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { ERR_LETTERS, MORE_LEVELS, cleanProblemNames, isFreeMoreItem, isMoreItem, moreSetLevel, parseProblemNames } from '@/lib/worksheet/more-sets';
import { buildMorePage, errModelWidth, errRoom, moreItems, moreKeySection, moreLabel, moreShortLabel } from '@/lib/worksheet/more-pages';
import { CONFUSED, ERR_COUNT, ERR_RIGHT, REAL_WORDS, applyMistake, errLayout, errLetterLayout, isRealWord, levelWords, mistakesOf, type ErrItem } from '@/lib/worksheet/spot-error';
import { DEFAULT_NAMES, NAME_SPECS, NAME_TEMPLATES, WEEKDAYS, nameProblems, weekHeroes, weekTitle } from '@/lib/worksheet/name-problems';
import { PARITY_SPECS, circleNumbers, countGroups, isEven, pairRows, paritySeqs, sortNumbers } from '@/lib/worksheet/parity';
import { CMPS_COUNT, CMPS_SPECS, cmpsLayout } from '@/lib/worksheet/compare-sums';
import { opsOutside } from './bounds';
import { texts, textOverlaps } from './drawn';

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const ITEMS = moreItems();
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };
const LEVELS = ['CP', 'I', 'II'] as const;

describe('the items', () => {
  it('every item is known everywhere: the menu store, the page builder, the variants, the labels', () => {
    // cmps:6–7 (two sums of clasa I) came with the fourth lot of mathematics
    expect(ITEMS.length).toBe(6 + ERR_LETTERS.length * 2 + 4 + 4 + 8 + 7);
    expect(new Set(ITEMS).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(isMoreItem(i), i).toBe(true);
      expect(itemFitsCategory(i, 'games'), i).toBe(true);
      expect(isActivityItem(i), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
      expect(activityLabel(i)).toBe(moreLabel(i));
      expect(moreShortLabel(i).length, i).toBeLessThanOrEqual(26);
    }
    for (const no of ['err:7', 'err:0', 'errl:t:K', 'errl:x:M', 'errl:t:m', 'kids:5', 'kidw:9', 'par:9', 'cmps:8', 'par:', 'cmps']) {
      expect(isMoreItem(no), no).toBe(false);
      expect(itemFitsCategory(no, 'games'), no).toBe(false);
    }
  });

  it('labels: the class and the set, in Romanian', () => {
    expect(moreShortLabel('err:2')).toBe('CP: unele corecte');
    expect(moreShortLabel('errl:t:Ș')).toBe('Ș: toate greșite');
    expect(moreLabel('kids:4')).toBe('Probleme cu numele copiilor (clasa a II-a, 0–100, grupe egale)');
    expect(moreLabel('cmps:4')).toBe('Compară două sume (clasa a II-a, două sume, 0–100)');
    expect(moreLabel('cmps:1')).toBe('Compară o sumă cu un număr (clasa pregătitoare, sumă și număr, 0–10)');
    expect(moreLabel('par:1')).toBe('Pare și impare (clasa pregătitoare, perechi)');
    expect(moreLabel('errl:u:M')).toBe('Găsește greșeala: litera M (unele cuvinte corecte)');
  });

  it('the free plan: the first set of each class of each kind; „o literă” with the free letters', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual([
      'err:1', 'err:3', 'err:5',
      ...['A', 'Ă', 'B', 'D', 'E'].flatMap((l) => [`errl:t:${l}`, `errl:u:${l}`]),
      'kids:1', 'kids:2', 'kids:4', 'kidw:1', 'kidw:2', 'kidw:4', 'par:1', 'par:2', 'par:6', 'cmps:1', 'cmps:2', 'cmps:4',
    ]);
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full'), i).toBe(true);
    expect(isFreeMoreItem('nope', () => true)).toBe(false);
  });

  it('each set prints the competence of its class only; „o literă” follows the sheet’s class', () => {
    const codes = (item: string, level: (typeof LEVELS)[number]) => sheetCompetences(games([item]), level).map((r) => `${r.programme} ${r.code}`);
    expect(codes('err:1', 'CP')).toEqual(['clr-p-ii 3.1']);
    expect(codes('err:1', 'I')).toEqual([]);
    expect(codes('err:3', 'I')).toEqual(['clr-p-ii 3.1', 'clr-p-ii 4.1']);
    expect(codes('err:5', 'II')).toEqual(['clr-p-ii 4.1']);
    expect(LEVELS.map((l) => codes('errl:u:M', l))).toEqual([['clr-p-ii 3.1'], ['clr-p-ii 3.1', 'clr-p-ii 4.1'], ['clr-p-ii 4.1']]);
    expect(codes('kids:1', 'CP')).toEqual(['mem-p-ii 5.2']);
    expect(codes('kidw:4', 'II')).toEqual(['mem-p-ii 5.2']);
    expect(codes('par:1', 'CP')).toEqual(['mem-p-ii 1.5']);
    expect(codes('par:7', 'II')).toEqual(['mem-p-ii 1.3']);
    expect(codes('cmps:4', 'II')).toEqual(['mem-p-ii 1.2', 'mem-p-ii 1.4']);
    expect(codes('cmps:4', 'I')).toEqual([]);
    for (const i of ITEMS) {
      const level = moreSetLevel(i);
      if (level) expect(codes(i, level).length, i).toBeGreaterThan(0);
    }
  });

  it('the catalogue lists every item with its family, its class, its codes and its answers', () => {
    const all = catalog();
    for (const i of ITEMS) {
      const e = all.find((x) => x.item === `games:${i}`);
      expect(e, i).toBeTruthy();
      expect(e!.family).toBe(i.startsWith('err') ? 'Citire și scriere' : 'Matematică și explorarea mediului');
      expect(e!.subject).toBe(i.startsWith('err') ? 'romana' : 'matematica');
      const level = moreSetLevel(i);
      expect(e!.levels, i).toEqual(level ? [level] : ['CP', 'I', 'II']);
      expect(e!.answers, i).toBe(true);
      expect(e!.free, i).toBe(isItemAllowed(i, 'games', 'free'));
    }
  });

  it('the ready-made sheets open a free set in each of their classes', () => {
    const ids = ['gaseste-greseala', 'gaseste-greseala-litera', 'probleme-cu-numele-copiilor', 'saptamana-lui', 'perechi', 'pare-si-impare', 'compara-suma-cu-numar', 'compara-doua-sume'];
    for (const id of ids) {
      const p = SHEET_PRESETS.find((x) => x.id === id)!;
      expect(p, id).toBeTruthy();
      for (const level of p.levels!) {
        const config = presetConfig(p, level);
        for (const i of config.selectedItems) {
          expect(isItemAllowed(i, 'games', 'free'), `${id} ${level} ${i}`).toBe(true);
          const own = moreSetLevel(i);
          if (own) expect(own, `${id} ${level}`).toBe(level);
        }
        expect(sheetCompetences(config, level).length, `${id} ${level}`).toBeGreaterThan(0);
      }
    }
  });
});

// ───────────────────────── Găsește greșeala ─────────────────────────

/** Everyday words the tests know besides the app's lists: none of them may ever be printed as a mistake. */
const MORE_REAL = ['casa', 'mama', 'tata', 'masa', 'vara', 'fata', 'mare', 'nor', 'mor', 'sare', 'bun', 'mult', 'sat', 'set', 'pot', 'par', 'dar', 'bar', 'loc', 'vol', 'var', 'cel', 'col', 'car', 'cat', 'gen', 'zer', 'zor', 'mere', 'nare', 'peste', 'paște', 'scoală', 'cocos', 'ninge', 'față', 'fetă', 'fotă', 'rată', 'capac', 'brună', 'verbe', 'patime', 'creță', 'alpină', 'naș', 'mană', 'ceată', 'văl', 'iad', 'parc', 'parcă', 'bară', 'tară', 'șort', 'sere'];

const changedAt = (a: string, b: string) => [...a].map((ch, i) => (ch === [...b][i] ? -1 : i)).filter((i) => i >= 0);

function checkErr(items: ErrItem[], count: number, right: number, letter?: string, fewerRight = false) {
  expect(items.length).toBe(count);
  expect(new Set(items.map((it) => it.word)).size).toBe(count);
  expect(items[0].mistake, 'the example is a mistake').not.toBeNull();
  const rights = items.filter((it) => !it.mistake).length;
  // „o literă” with few words that have the letter: at least one word written right
  if (fewerRight && right) expect(rights >= 1 && rights <= right, `${rights} right`).toBe(true);
  else expect(rights).toBe(right);
  for (const it of items) {
    if (!it.mistake) {
      expect(it.shown).toBe(it.word);
      if (letter) expect([...it.word]).toContain(letter);
      continue;
    }
    const at = changedAt(it.word, it.shown);
    expect(at, `${it.word} → ${it.shown}`).toEqual([it.mistake.at]);
    expect([...it.shown].length).toBe([...it.word].length);
    const was = [...it.word][it.mistake.at];
    expect(CONFUSED[was], `${was} → ${it.mistake.wrong}`).toContain(it.mistake.wrong);
    // „o literă”: the letter is changed, or its pair is written as the letter
    if (letter) expect(was === letter || it.mistake.wrong === letter, `${it.word} → ${it.shown}`).toBe(true);
    expect(isRealWord(it.shown), it.shown).toBe(false);
    expect(KNOWN_WORDS.has(it.shown), it.shown).toBe(false);
    expect(MORE_REAL, it.shown).not.toContain(it.shown);
    // the last vowel is never changed (casa, mere: words), î only at the start
    expect(it.mistake.at === [...it.word].length - 1 && /[aăâeiîou]/.test(was), it.word).toBe(false);
    if (it.mistake.wrong === 'î') expect(it.mistake.at).toBe(0);
  }
}

describe('Găsește greșeala', () => {
  it('no wrong word is a word: every change the sheet can draw, checked against the lists and the everyday words', () => {
    const all = new Set<string>();
    for (const l of LEVELS) for (const w of levelWords(l)) for (const m of mistakesOf(w)) all.add(applyMistake(w, m));
    expect(all.size).toBeGreaterThan(1000);
    for (const w of all) {
      expect(REAL_WORDS.has(w), w).toBe(false);
      expect(KNOWN_WORDS.has(w), w).toBe(false);
      expect(MORE_REAL, w).not.toContain(w);
    }
  });

  it('the words of each class: CP short and plain, clasa I up to 7 letters, a II-a 6–10; no word of another language', () => {
    const cp = levelWords('CP');
    expect(cp.length).toBeGreaterThan(60);
    for (const w of cp) {
      expect([...w].length, w).toBeLessThanOrEqual(6);
      expect(w, w).not.toMatch(/(ea|ia|ie|io|iu|oa|ua|ai|ei|oi|ui|au|eu|ou|ăi|ce|ci|ge|gi|ch|gh)/);
    }
    for (const w of levelWords('I')) expect([...w].length).toBeLessThanOrEqual(7);
    for (const w of levelWords('II')) expect([...w].length).toBeGreaterThanOrEqual(6);
    for (const l of LEVELS) for (const w of levelWords(l)) {
      expect(w).toMatch(/^[a-zăâîșț]+$/);
      expect(['hotel', 'koala', 'kiwi', 'taxi', 'pix'], w).not.toContain(w);
    }
  });

  it('every set, 40 variants: one wrong letter of a pair, the example wrong, the right words of „doar unele”, the same draw for the same seed', () => {
    for (let n = 1; n <= 6; n++) {
      const level = MORE_LEVELS.err[n - 1] as (typeof LEVELS)[number];
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const items = errLayout(n, seed);
        checkErr(items, ERR_COUNT[level], n % 2 === 1 ? 0 : ERR_RIGHT[level]);
        expect(JSON.stringify(errLayout(n, seed))).toBe(JSON.stringify(items));
        seen.add(items.map((it) => it.shown).join());
      }
      expect(seen.size, `err:${n}`).toBeGreaterThan(30);
    }
  });

  it('the model of every word fits its writing row in a column of two, in every class (print in capitals or small letters)', () => {
    const fits = (level: (typeof LEVELS)[number], word: string) => {
      for (const w of level === 'CP' ? [word.toLocaleUpperCase('ro'), word] : [word]) expect(errModelWidth(level, w) + 6, `${level} ${w}`).toBeLessThanOrEqual(errRoom(level));
    };
    for (let n = 1; n <= 6; n++) for (const seed of SEEDS) for (const it of errLayout(n, seed)) fits(MORE_LEVELS.err[n - 1] as (typeof LEVELS)[number], it.word);
    for (const letter of ERR_LETTERS) for (const level of LEVELS) for (const all of [true, false]) for (const seed of [1, 2, 3, 9]) for (const it of errLetterLayout(letter, all, level, seed)) fits(level, it.word);
  });

  it('„o literă”: every letter in every class has a full page, the mistakes only on that letter', () => {
    for (const letter of ERR_LETTERS) for (const level of LEVELS) for (const all of [true, false]) for (const seed of [1, 2, 3, 9]) {
      const items = errLetterLayout(letter, all, level, seed);
      checkErr(items, ERR_COUNT[level], all ? 0 : ERR_RIGHT[level], letter.toLocaleLowerCase('ro'), true);
    }
  });
});

// ───────────────────────── Probleme cu numele copiilor ─────────────────────────

const NAME_LISTS: (string[] | null)[] = [null, ['Tudor'], ['Tudor', 'Maria'], ['Tudor', 'Dominic', 'Maria', 'Ana', 'Ioana-Maria', 'Ștefan']];

describe('Probleme cu numele copiilor', () => {
  it('every template reads well with every noun: the noun agrees with 1, with 2–19 and with 20 and more', () => {
    for (const t of NAME_TEMPLATES) for (const x of t.nouns) for (const [a, b] of [[2, 3], [7, 20], [25, 101]]) {
      const text = t.text('Ana', 'Tudor', a, b, x);
      expect(text).toMatch(/^Ana /);
      expect(text).toMatch(/\?$/);
      expect(text, text).not.toMatch(/\blui\b|\bei\b|\bel\b|\bea\b/);
      // „20 de baloane”, never „20 baloane”; never „1 baloane”
      expect(text).not.toMatch(/\b(2\d|[3-9]\d) (?!de )[a-zăâîșț]/);
    }
  });

  it('every set and every list of names, 40 variants: the right answer, every number ≥ 2, the answer 1…range, the same draw for the same seed', () => {
    NAME_SPECS.forEach((spec, k) => {
      const n = k + 1;
      for (const names of NAME_LISTS) for (const seed of SEEDS) {
        const list = names ?? [...DEFAULT_NAMES];
        const problems = nameProblems(n, list, null, seed);
        expect(problems.length).toBe(spec.kinds.length);
        expect(JSON.stringify(nameProblems(n, list, null, seed))).toBe(JSON.stringify(problems));
        for (const p of problems) {
          const { a, b, result } = p;
          const want = { add: a + b, more: a + b, sub: a - b, less: a - b, mul: a * b, div: a / b }[p.kind];
          expect(result, p.text).toBe(want);
          expect(Number.isInteger(result)).toBe(true);
          expect(a, p.text).toBeGreaterThanOrEqual(2);
          expect(b, p.text).toBeGreaterThanOrEqual(2);
          expect(result, p.text).toBeGreaterThanOrEqual(1);
          if (p.kind !== 'mul') expect(Math.max(a, result), p.text).toBeLessThanOrEqual(spec.range);
          else expect(result).toBeLessThanOrEqual(60);
          if (spec.range === 10) expect(b, p.text).toBeLessThanOrEqual(5);
          for (const name of p.names) expect(list, p.text).toContain(name);
          expect(p.text).toContain(p.names[0]);
          expect(p.text).not.toMatch(/\blui\b/);
          expect(p.text).not.toMatch(/\b1 (baloane|creioane|mere|pagini|bomboane)\b/);
          expect(p.answer.startsWith(`${a} `)).toBe(true);
        }
        // with several names, not always the same child first
        if (list.length > 2) expect(new Set(problems.map((p) => p.names[0])).size).toBeGreaterThan(1);
      }
    });
  });

  it('„Săptămâna lui…”: one problem a day, the one or two children in every problem; a usual name without a list', () => {
    for (const n of [1, 2, 3, 4]) for (const names of NAME_LISTS) for (const seed of [1, 5, 11]) {
      const heroes = weekHeroes(names ?? undefined, seed);
      expect(heroes.length).toBe(names ? Math.min(2, names.length) : 1);
      const problems = nameProblems(n, names ?? [...DEFAULT_NAMES], heroes, seed);
      expect(problems.length).toBe(WEEKDAYS.length);
      for (const p of problems) {
        for (const name of p.names) expect(heroes).toContain(name);
        expect(p.text, p.text).not.toMatch(/\b(luni|marți|miercuri|joi|vineri)\b/i);
      }
      if (heroes.length === 2) for (const h of heroes) expect(problems.some((p) => p.names[0] === h)).toBe(true);
    }
    expect(weekTitle(['Tudor'])).toBe('O săptămână cu Tudor');
    expect(weekTitle(['Tudor', 'Maria'])).toBe('O săptămână cu Tudor și Maria');
  });

  it('the names never leave the browser: cleaned on load, left out when the sheet is saved or shared', () => {
    expect(cleanProblemNames([' tudor ', 'ana-maria', 'Ştefan', 'Tudor', 42, '', 'Ana<script>', 'maria  ioana'])).toEqual(['Tudor', 'Ana-Maria', 'Ștefan', 'Anascript', 'Maria Ioana']);
    expect(parseProblemNames('Tudor, Dominic\nMaria; Ana')).toEqual(['Tudor', 'Dominic', 'Maria', 'Ana']);
    expect(cleanProblemNames(Array.from({ length: 80 }, (_, i) => `Nume${'a'.repeat(i % 5)}${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`)).length).toBe(40);
    const config = games(['kids:2'], { problemNames: ['Tudor', 'Maria'] });
    expect(sanitizeConfig(config).problemNames).toEqual(['Tudor', 'Maria']);
    expect('problemNames' in sanitizeConfig(games(['kids:2']))).toBe(false);
    const saved = configForSaving(config);
    expect('problemNames' in saved).toBe(false);
    expect(JSON.stringify(saved)).not.toContain('Tudor');
  });

  it('the sheet prints the typed names, and the usual ones without a list', () => {
    const page = buildMorePage(games(['kids:2'], { problemNames: ['Tudor', 'Dominic'] }), 'kids:2', 'full')!;
    const all = texts(page).map((t) => t.text).join(' ');
    expect(all).toContain('Tudor');
    expect(all).toContain('Dominic');
    for (const d of DEFAULT_NAMES) if (!['Tudor'].includes(d)) expect(all).not.toContain(`${d} `);
    const plain = texts(buildMorePage(games(['kids:2']), 'kids:2', 'full')!).map((t) => t.text).join(' ');
    expect(DEFAULT_NAMES.some((d) => plain.includes(d))).toBe(true);
    const week = texts(buildMorePage(games(['kidw:3'], { problemNames: ['Tudor', 'Maria', 'Ana'] }), 'kidw:3', 'full')!).map((t) => t.text);
    expect(week[0]).toBe('O săptămână cu Tudor și Maria');
    for (const d of WEEKDAYS) expect(week).toContain(d);
    expect(week.join(' ')).not.toContain('Ana');
  });
});

// ───────────────────────── Pare și impare ─────────────────────────

describe('Pare și impare', () => {
  it('the pairs: three odd and three even rows, different counts; one left over exactly when the count is odd', () => {
    for (const seed of SEEDS) {
      const rows = pairRows(seed);
      expect(rows.length).toBe(6);
      expect(new Set(rows.map((r) => r.count)).size).toBe(6);
      expect(rows.filter((r) => r.leftOver).length).toBe(3);
      for (const r of rows) {
        expect(r.leftOver).toBe(r.count % 2 === 1);
        expect(r.count).toBeGreaterThanOrEqual(3);
        expect(r.count).toBeLessThanOrEqual(10);
      }
      for (const n of [3, 4]) for (const g of countGroups(n, seed)) expect(g.leftOver).toBe(!isEven(g.count));
    }
  });

  it('the sequences go two by two, all even or all odd, inside the range, with two or three gaps (never the first number)', () => {
    for (const n of [2, 6]) for (const seed of SEEDS) {
      const { max } = PARITY_SPECS[n - 1];
      const seqs = paritySeqs(n, seed);
      expect(seqs.length).toBe(8);
      expect(seqs.filter((q) => q.even).length).toBe(4);
      for (const q of seqs) {
        const step = q.values[1] - q.values[0];
        expect(Math.abs(step)).toBe(2);
        q.values.forEach((v, i) => {
          expect(v).toBe(q.values[0] + i * step);
          expect(isEven(v)).toBe(q.even);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(max);
        });
        const gaps = q.cells.filter((c) => c === null).length;
        expect(gaps).toBeGreaterThanOrEqual(2);
        expect(gaps).toBeLessThanOrEqual(3);
        expect(q.cells[0]).not.toBeNull();
        q.cells.forEach((c, i) => c !== null && expect(c).toBe(q.values[i]));
      }
    }
  });

  it('the numbers to circle and to sort', () => {
    expect(circleNumbers(3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(circleNumbers(4).length).toBe(20);
    for (const seed of SEEDS) {
      const c = circleNumbers(7, seed);
      expect(c.length).toBe(30);
      expect(new Set(c).size).toBe(30);
      expect(c.filter(isEven).length).toBeGreaterThanOrEqual(13);
      expect(c.filter(isEven).length).toBeLessThanOrEqual(17);
      for (const v of c) expect(v >= 1 && v <= 100).toBe(true);
      for (const [n, lo, hi] of [[5, 1, 20], [8, 10, 100]]) {
        const s = sortNumbers(n, seed);
        expect(s.length).toBe(14);
        expect(new Set(s).size).toBe(14);
        expect(s.filter(isEven).length).toBe(7);
        for (const v of s) expect(v >= lo && v <= hi).toBe(true);
      }
    }
  });
});

// ───────────────────────── Compară o sumă ─────────────────────────

const valueOf = (text: string) => {
  const m = /^(\d+)(?: ([+−]) (\d+))?$/.exec(text)!;
  expect(m, text).toBeTruthy();
  return m[2] ? (m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3])) : Number(m[1]);
};

describe('Compară o sumă', () => {
  it('every set, 40 variants: the right sign, no negative, inside the range, some equal; clasa a II-a without carrying in 0–1000', () => {
    CMPS_SPECS.forEach((spec, k) => {
      const n = k + 1;
      for (const seed of SEEDS) {
        const items = cmpsLayout(n, seed);
        expect(items.length).toBe(CMPS_COUNT);
        expect(JSON.stringify(cmpsLayout(n, seed))).toBe(JSON.stringify(items));
        expect(items.filter((it) => it.answer === '=').length).toBeGreaterThanOrEqual(3);
        expect(items.filter((it) => it.answer !== '=').length).toBeGreaterThanOrEqual(8);
        for (const it of items) {
          for (const side of [it.left, it.right]) {
            expect(valueOf(side.text), side.text).toBe(side.value);
            for (const num of side.text.split(/ [+−] /).map(Number)) {
              expect(num, side.text).toBeGreaterThanOrEqual(spec.two ? 0 : 0);
              expect(num, side.text).toBeLessThanOrEqual(spec.max);
            }
            expect(side.text).not.toMatch(/ \+ 0$/);
            if (spec.max <= 10 && side.text.includes('+')) expect(Number(side.text.split(' + ')[1])).toBeLessThanOrEqual(5);
            if (!spec.sub) expect(side.text).not.toContain('−');
            if (spec.max >= 1000 && side.text.includes(' ')) {
              const [a, op, b] = side.text.split(' ');
              const da = a.padStart(3, '0'), db = b.padStart(3, '0');
              for (let d = 0; d < 3; d++) {
                if (op === '+') expect(Number(da[d]) + Number(db[d]), side.text).toBeLessThanOrEqual(9);
                else expect(Number(da[d]), side.text).toBeGreaterThanOrEqual(Number(db[d]));
              }
            }
          }
          const [l, r] = [it.left.value, it.right.value];
          expect(it.answer).toBe(l < r ? '<' : l > r ? '>' : '=');
          expect(l).toBeGreaterThanOrEqual(0);
          expect(r).toBeGreaterThanOrEqual(0);
          if (spec.two) expect(it.left.text.includes(' ') && it.right.text.includes(' ')).toBe(true);
          else expect(it.left.text.includes(' ') !== it.right.text.includes(' ')).toBe(true);
        }
      }
    });
  });
});

// ───────────────────────── the pages ─────────────────────────

const noFontGlyphs = /[✓✔☐□○●→]/;

function checkPage(p: PageOps, what: string) {
  expect([p.width, p.height]).toEqual([210, 297]);
  expect(opsOutside(p, AREA), what).toEqual([]);
  // the words to search are drawn letter by letter, a little apart: their single letters are left out of the overlap check
  const overlaps = textOverlaps(p).filter((pair) => !pair.split(' / ').some((t) => [...t].length === 1));
  expect(overlaps, what).toEqual([]);
  for (const t of texts(p)) {
    expect(t.text, what).not.toMatch(/[şţŞŢ]/);
    expect(t.text, what).not.toMatch(noFontGlyphs);
  }
}

describe('the pages', () => {
  it('every item, a few variants and classes: on the paper, no overlapping texts, no sign the PDF font lacks; the answers from the same draw', { timeout: 120_000 }, () => {
    for (const item of ITEMS) for (const seed of [1, 2, 7]) for (const level of item.startsWith('errl:') ? LEVELS : [moreSetLevel(item)!]) for (const names of [undefined, ['Tudor', 'Dominic', 'Maria', 'Ana']]) {
      if (names && !item.startsWith('kid')) continue;
      const config = games([item], { mathAnswers: true, curriculumLevel: level, ...(seed > 1 ? { variantSeed: seed } : {}), ...(names ? { problemNames: names } : {}) });
      const pages = buildWorksheetPages(config, 'full');
      expect(pages.length, item).toBe(2);
      pages.forEach((p, i) => checkPage(p, `${item} ${level} ${seed} page ${i + 1}`));
      const key = gameKeySection(config, item)!;
      expect(key, item).toBeTruthy();
      expect(key.title).toBe(moreLabel(item));
      const printed = texts(pages[1]).map((t) => t.text).join('\n');
      expect(printed).toContain(key.title);
      expect(JSON.stringify(withVariant(seed, () => moreKeySection(config, item)))).toBe(JSON.stringify(key));
    }
  });

  it('the tick of „doar unele” is drawn, a path, not a character', () => {
    const page = buildMorePage(games(['err:4']), 'err:4', 'full')!;
    const paths = flattenOps(page.ops).filter((o) => o.t === 'path' && o.cap === 'round' && o.subpaths.length === 1 && o.subpaths[0].segs.length === 2);
    expect(paths.length).toBeGreaterThanOrEqual(1);
  });

  it('the answers of „Găsește greșeala” name the wrong word and the right one, as the page prints them', () => {
    const config = games(['err:2'], { curriculumLevel: 'CP' });
    const key = moreKeySection(config, 'err:2')!;
    const items = errLayout(2);
    expect(key.entries).toEqual(items.map((it) => (it.mistake ? `${it.shown.toLocaleUpperCase('ro')} – ${it.word.toLocaleUpperCase('ro')}` : `${it.word.toLocaleUpperCase('ro')} (corect)`)));
    const page = texts(buildMorePage(config, 'err:2', 'full')!).map((t) => t.text).join('');
    for (const it of items) expect(page).toContain(it.shown.toLocaleUpperCase('ro'));
  });
});
