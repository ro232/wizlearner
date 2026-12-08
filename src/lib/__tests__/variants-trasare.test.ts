import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type Tier, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { ALPHABETS, getGlyph } from '@/lib/glyphs/data';
import { PATTERN_IDS, isPatternId } from '@/lib/glyphs/patterns';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT, pictureFits } from '@/lib/hints/picture-words';
import { LETTER_LISTS, GROUP_LISTS } from '@/lib/curriculum/data/cuvinte';
import { SHAPES } from '@/lib/constants';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages, glyphsForItem, isCursive, isWordAllowed, type RowItem } from '@/lib/worksheet/layout';
import { TEST_PICTURES } from '@/lib/worksheet/letter-test';
import { TRACE_PAIRS } from '@/lib/worksheet/fun';
import { hasVariants } from '@/lib/worksheet/variant';
import { hasTraceVariants, isTraceVariantItem, traceVariantNote } from '@/lib/worksheet/trace-variant-items';
import {
  COUNT_ICONS, SHAPE_PICTURES, countCells, countStyles, formGlyph, lessonSyllableTurn, lessonWordOffset, varyTracePages, type PathForm, type VaryContext,
} from '@/lib/worksheet/trace-variants';
import { opsOutside } from './bounds';
import { icons, textOverlaps, texts } from './drawn';

/**
 * „Altă variantă” of the tracing sheets (trace-variants.ts): „Litere de trasat”, „Cifre de trasat”, „Forme de trasat”,
 * „Exerciții grafice” and „Lecția literei”. Every sheet of the catalogue gives ten different sheets in every class, the
 * first being the sheet as it always was; the rows a variant puts on a page are of the same item, of the class (pictures
 * and graphic elements at grădiniță, syllables and short words at school), from the checked lists; the settings keep
 * working with every variant.
 */

const TRACED = new Set(['letters', 'numbers', 'shapes', 'prewrite']);
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const build = (config: WorksheetConfig, variant?: number, tier: Tier = 'full') =>
  buildWorksheetPages(variant === undefined ? config : { ...config, variantSeed: variant }, tier);

const ENTRIES = liveCatalog().flatMap((e) =>
  e.levels.flatMap((level) => {
    const config = entryConfig(e, level);
    return config && TRACED.has(config.category) ? [{ id: e.id, level, config }] : [];
  }),
);

/**
 * The pictures of the words a child names otherwise, or reads as something else (as sheet-pictures.test.ts looks for
 * them); 🎹 stays, the picture of „xilofon” beside the X.
 */
const LEFT_OUT_PICTURES = new Set(['🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🌊']);

describe('every tracing sheet of the catalogue, in every class', () => {
  it('covers the four families, every letter, digit, shape and element', () => {
    expect(ENTRIES.length).toBeGreaterThanOrEqual(200);
    const ids = new Set(ENTRIES.map((x) => x.id));
    for (const l of ALPHABETS.ro) expect(ids.has(`letters:${l}`), l).toBe(true);
    for (let n = 0; n <= 20; n++) expect(ids.has(`numbers:${n}`), String(n)).toBe(true);
    for (const s of SHAPES) expect(ids.has(`shapes:${s}`), s).toBe(true);
    for (const p of PATTERN_IDS) expect(ids.has(`prewrite:${p}`), p).toBe(true);
    for (const f of ['fisa:litere-tipar', 'fisa:litere-perechi', 'fisa:litere-mana', 'fisa:lectia-literei', 'fisa:cifre', 'fisa:forme', 'fisa:grafisme']) expect(ids.has(f), f).toBe(true);
  });

  // one test per sheet and class, so a long run never holds the worker up
  for (const { id, level, config } of ENTRIES) {
    it(`${id} ${level}: variants 1–10 are ten different sheets, the first as it always was, the same pages, all on the paper`, () => {
      const bad: string[] = [];
      const plain = build(config);
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const pages = build(config, v);
        if (v === 1 && pages.map(hash).join() !== plain.map(hash).join()) bad.push(`${id} ${level}: variant 1 is not the sheet`);
        // a variant changes what the rows hold, never how many rows and pages the settings made (and there is no answers page)
        if (pages.length !== plain.length) bad.push(`${id} ${level} v${v}: ${pages.length} pages, not ${plain.length}`);
        seen.add(hash(pages[0]));
        for (const p of pages) {
          const out = opsOutside(p, { minX: 0, minY: 0, maxX: p.width, maxY: p.height });
          if (out.length) bad.push(`${id} ${level} v${v}: off the page ${out[0]}`);
          const overlap = textOverlaps(p);
          if (overlap.length) bad.push(`${id} ${level} v${v}: texts overlap ${overlap[0]}`);
          for (const ic of icons(p)) if (LEFT_OUT_PICTURES.has(ic.emoji)) bad.push(`${id} ${level} v${v}: picture ${ic.emoji}`);
        }
      }
      if (seen.size < 10) bad.push(`${id} ${level}: ${seen.size} different sheets`);
      expect(bad).toEqual([]);
    }, 60_000);
  }

  it('the same variant is the same sheet', () => {
    for (const { config } of ENTRIES.filter((_, i) => i % 13 === 0)) {
      expect(build(config, 7).map(hash)).toEqual(build(config, 7).map(hash));
      expect(build(config, 123_456).map(hash)).toEqual(build(config, 123_456).map(hash));
    }
  });
});

// ───────────────────────── the rows of a variant ─────────────────────────

const WORD_GLYPH = getGlyph('A')!;

/** The rows of one page of `items` (`perItem` rows each) after the variant, with a room that takes them all. */
function vary(config: WorksheetConfig, items: string[], variant: number, opts: { perItem?: number; tier?: Tier; grid?: boolean } = {}): RowItem[] {
  const tier = opts.tier ?? 'full';
  const cursive = isCursive(config);
  const rows: RowItem[] = items.flatMap((item) =>
    Array.from({ length: opts.perItem ?? 4 }, () => (config.category === 'prewrite' ? { item, glyphs: [], pattern: item as never } : { item, glyphs: glyphsForItem(item, config.category, cursive) })),
  );
  const page = rows.slice();
  const ctx: VaryContext = {
    config: { ...config, variantSeed: variant }, tier, cursive, lesson: false, grid: !!opts.grid, room: 1e9, rowGap: 0, heightOf: () => 1,
    wordRow: (word, picture) => ({ item: word, glyphs: [WORD_GLYPH], word: true, ...(picture ? { picture } : {}) }),
    lineRow: (text) => ({ item: text, glyphs: [WORD_GLYPH], word: true }),
    allowed: (text) => isWordAllowed(text, tier),
  };
  varyTracePages([page], ctx);
  return page;
}

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 2);
const lettersOf = (level: 'presc' | 'CP' | 'I'): Partial<WorksheetConfig> =>
  level === 'I' ? { letterMode: 'paired', script: 'cursive', curriculumLevel: 'I' } : { letterMode: 'uppercase', script: 'print', curriculumLevel: level };
const itemFor = (letter: string, level: 'presc' | 'CP' | 'I') => (level === 'I' ? `${letter}${letter.toLocaleLowerCase('ro')}` : letter);
const listWords = (letter: string) => new Set([...(LETTER_LISTS.find((x) => x.id === letter)?.words ?? []), ...(GROUP_LISTS.find((x) => x.id === letter)?.words ?? [])]);

describe('letters', () => {
  for (const level of ['presc', 'CP', 'I'] as const) {
    it(`${level}: the letter first, its pictures, ${level === 'presc' ? 'its graphic elements, no words' : 'its syllables and short words with it'}`, () => {
      const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'letters', ...lettersOf(level) };
      const kinds = new Set<string>();
      for (const letter of ALPHABETS.ro) {
        const l = letter.toLocaleLowerCase('ro');
        const item = itemFor(letter, level);
        for (const v of SEEDS) {
          const rows = vary(config, [item], v);
          expect(rows[rows.findIndex((r) => !r.pattern)].item, `${letter} v${v}`).toBe(item);
          expect(rows.some((r) => r.item === item && !r.word), `${letter} v${v}`).toBe(true);
          // never ends on a graphic element; the elements come before the letter rows they ready the hand for
          expect(rows[rows.length - 1].pattern, `${letter} v${v}`).toBeUndefined();
          for (const r of rows) {
            if (r.pattern) {
              kinds.add('warm');
              expect(level, `${letter} v${v}: a graphic element at school`).toBe('presc');
              expect(isPatternId(r.pattern)).toBe(true);
            } else if (r.word) {
              expect(level, `${letter} v${v}: a word at grădiniță`).not.toBe('presc');
              const words = r.item.toLocaleLowerCase('ro').split(' ');
              if (words.length > 1) {
                kinds.add('syll');
                for (const s of words) expect(s.includes(l), `${letter}: syllable ${s}`).toBe(true);
              } else {
                kinds.add('word');
                const w = r.item;
                expect(w.includes(l), `${letter}: ${w}`).toBe(true);
                expect(listWords(letter).has(w) || TEST_PICTURES.has(w), `${letter}: ${w} from a checked list`).toBe(true);
                if (level === 'CP') {
                  expect([...w].length, `${letter}: ${w} short`).toBeLessThanOrEqual(6);
                  expect(/[cg]h?[ei]/.test(w), `${letter}: ${w} has a group of letters`).toBe(false);
                }
                if (r.picture) expect(TEST_PICTURES.get(w), `${letter}: picture of ${w}`).toBe(r.picture);
              }
            } else {
              expect(r.item).toBe(item);
              if (r.hint) {
                kinds.add('hint');
                expect(r.hint.word.includes(l), `${letter}: ${r.hint.word}`).toBe(true);
                expect(TEST_PICTURES.get(r.hint.word), `${letter}: ${r.hint.word}`).toBe(r.hint.emoji);
              }
            }
          }
        }
      }
      expect([...kinds].sort()).toEqual(level === 'presc' ? ['hint', 'warm'] : ['hint', 'syll', 'word']);
    });
  }

  it('grădiniță: every capital and every small letter has graphic elements of its own', () => {
    for (const letterMode of ['uppercase', 'lowercase'] as const) {
      const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'letters', ...lettersOf('presc'), letterMode };
      for (const letter of ALPHABETS.ro) {
        const item = letterMode === 'uppercase' ? letter : letter.toLocaleLowerCase('ro');
        const warms = new Set(SEEDS.flatMap((v) => vary(config, [item], v).flatMap((r) => (r.pattern ? [r.pattern] : []))));
        expect(warms.size, item).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('a group of letters gets words with the group, a sheet of several letters keeps each letter', () => {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'letters', ...lettersOf('CP'), letterMode: 'lowercase' };
    for (const v of SEEDS) {
      for (const r of vary(config, ['che'], v)) if (r.word && !r.item.includes(' ')) expect(r.item.includes('che'), r.item).toBe(true);
      // one row each: every letter stays, with a picture of its own
      const rows = vary({ ...config, letterMode: 'uppercase' }, ['A', 'B', 'C'], v, { perItem: 1 });
      expect(rows.map((r) => r.item)).toEqual(['A', 'B', 'C']);
    }
  });

  it('on the free plan the words and syllables are of free letters only', () => {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'letters', ...lettersOf('CP') };
    for (const letter of ['A', 'B', 'C', 'D', 'E', 'Ă', 'Â']) {
      for (const v of SEEDS) for (const r of vary(config, [letter], v, { tier: 'free' })) if (r.word) expect(isWordAllowed(r.item, 'free'), r.item).toBe(true);
    }
  });

  it('without the pictures beside the letters, no picture comes back with a variant', () => {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'letters', ...lettersOf('CP'), showLetterIcons: false };
    for (const v of SEEDS) for (const r of vary(config, ['M'], v)) expect(r.hint ?? r.picture).toBeUndefined();
  });
});

describe('digits and numbers', () => {
  const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'numbers' };

  it('the pictures to count are as many as the number, in a layout that shows it', () => {
    for (let n = 0; n <= 20; n++) {
      for (const style of countStyles(n)) {
        const cells = countCells(n, style);
        expect(cells.at.length, `${n} ${style}`).toBe(n);
        for (const [c, r] of cells.at) expect(c < cells.cols && r < cells.rows, `${n} ${style}`).toBe(true);
        expect(new Set(cells.at.map(([c, r]) => `${c},${r}`)).size).toBe(n);
      }
      for (const v of SEEDS) {
        for (const r of vary(config, [String(n)], v)) {
          if (r.drawn?.kind === 'count') {
            expect(r.drawn.n).toBe(n);
            expect(countStyles(n)).toContain(r.drawn.style);
            expect(COUNT_ICONS).toContain(r.drawn.icon);
          }
        }
      }
    }
  });

  it('a row to find the number: the instruction, the number at least twice in what fits, the others other numbers', () => {
    for (const tier of ['full', 'free'] as const) {
      for (const item of ['0', '1', '6', '9', '10', '12', '15', '20', '47', '100']) {
        let found = 0;
        for (const v of SEEDS) {
          for (const r of vary(config, [item], v, { tier })) {
            if (r.drawn?.kind !== 'find') continue;
            found++;
            expect(r.title).toBe(`Încercuiește ${item.length === 1 ? 'cifra' : 'numărul'} ${item}.`);
            expect(r.drawn.numbers.slice(0, 6).filter((x) => x === item).length).toBeGreaterThanOrEqual(2);
            for (const x of r.drawn.numbers) {
              expect(x).toMatch(/^(0|[1-9]\d{0,2})$/);
              if (tier === 'free' && item.length === 1 && Number(item) <= 5) expect(Number(x), `${item}: ${x} on the free plan`).toBeLessThanOrEqual(5);
            }
            expect(r.drawn.numbers.some((x) => x !== item)).toBe(true);
          }
        }
        expect(found, item).toBeGreaterThan(0);
      }
    }
  });

  it('on the squares: no pictures (the squares are the ruling), the rows to find drawn on the squares', () => {
    for (const v of SEEDS) for (const r of vary(config, ['3'], v, { grid: true })) expect(r.drawn?.kind ?? 'find').toBe('find');
    const squares = { ...config, selectedItems: ['3'], backgroundPattern: 'patratele' as const };
    for (const digitSquares of [1, 2] as const) {
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const [page] = build({ ...squares, digitSquares }, v);
        expect(icons(page)).toEqual([]);
        seen.add(hash(page));
        if (v > 1) expect(texts(page).some((t) => t.text === 'Încercuiește cifra 3.'), `v${v}`).toBe(true);
      }
      expect(seen.size).toBe(10);
    }
  });

  it('left-handed: the pictures to count go to the right, after the copies', () => {
    const [page] = build({ ...config, selectedItems: ['3'], leftHandedMode: true }, 2);
    const drawn = icons(page);
    expect(drawn.length).toBeGreaterThan(0);
    for (const ic of drawn) expect(ic.cx).toBeGreaterThan(page.width / 2);
  });
});

describe('shapes and graphic elements', () => {
  it('a shape: a thing of that shape beside it, small shapes on the lower half, graphic elements only at grădiniță', () => {
    for (const level of ['presc', 'CP'] as const) {
      const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'shapes', curriculumLevel: level };
      for (const shape of SHAPES) {
        for (const v of SEEDS) {
          const rows = vary(config, [shape], v);
          expect(rows[rows.findIndex((r) => !r.pattern)].item).toBe(shape);
          for (const r of rows) {
            if (r.pattern) expect(level).toBe('presc');
            else if (r.hint) expect(SHAPE_PICTURES[shape]).toContainEqual(r.hint);
            else if (r.glyphs[0]?.key.endsWith(':mic')) expect(r.glyphs[0].bbox.minY).toBeGreaterThanOrEqual(49);
          }
        }
      }
    }
  });

  it('the pictures of shapes, of counting and of the paths are in the set and read as their word', () => {
    for (const [shape, list] of Object.entries(SHAPE_PICTURES)) {
      for (const { word, emoji } of list) {
        expect(hasIcon(emoji), `${shape}: ${emoji}`).toBe(true);
        expect(word in LEFT_OUT, word).toBe(false);
        expect(pictureFits(word, emoji), word).toBe(true);
      }
      // the things of one shape are clearly different pictures
      expect(new Set(list.map((h) => h.emoji)).size).toBe(list.length);
    }
    for (const e of COUNT_ICONS) expect(hasIcon(e), e).toBe(true);
    expect(COUNT_ICONS.length).toBeGreaterThanOrEqual(12);
    for (const [a, b] of TRACE_PAIRS) expect(hasIcon(a) && hasIcon(b), `${a} ${b}`).toBe(true);
  });

  it('an element: every row from one picture to another, in a form of the same stroke that stays on the ruling', () => {
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'prewrite' };
    for (const id of PATTERN_IDS) {
      for (const form of ['base', 'small', 'wide', 'alt'] as PathForm[]) {
        const g = formGlyph(id, form, 3);
        expect(g.bbox.minY, `${id} ${form}`).toBeGreaterThanOrEqual(-1);
        expect(g.bbox.maxY, `${id} ${form}`).toBeLessThanOrEqual(101);
        expect(g.strokes.length).toBeGreaterThan(0);
      }
      for (const v of SEEDS) {
        for (const r of vary(config, [id], v)) {
          expect(r.drawn?.kind).toBe('path');
          if (r.drawn?.kind !== 'path') continue;
          expect(r.drawn.pattern).toBe(id);
          expect(TRACE_PAIRS).toContainEqual(r.drawn.pair);
        }
      }
    }
  });
});

// ───────────────────────── the settings, with every variant ─────────────────────────

const SAMPLES: Record<string, Partial<WorksheetConfig>> = {
  'litera-A': { category: 'letters', selectedItems: ['A'], letterMode: 'uppercase', script: 'print', curriculumLevel: 'presc' },
  'litera-M-cp': { category: 'letters', selectedItems: ['M'], letterMode: 'uppercase', script: 'print', curriculumLevel: 'CP' },
  'litera-Ș-mana': { category: 'letters', selectedItems: ['Șș'], letterMode: 'paired', script: 'cursive', curriculumLevel: 'I' },
  'perechi': { category: 'letters', selectedItems: ['Aa', 'Bb', 'Cc'], letterMode: 'paired', script: 'print', curriculumLevel: 'CP' },
  'cifra-3': { category: 'numbers', selectedItems: ['3'], curriculumLevel: 'presc' },
  'numere': { category: 'numbers', selectedItems: ['0', '7', '15', '20'] },
  'forme': { category: 'shapes', selectedItems: ['circle', 'star', 'hexagon'], curriculumLevel: 'presc' },
  'grafice': { category: 'prewrite', selectedItems: ['zigzag', 'loops', 'castle'] },
};

const SETTINGS: Record<string, Partial<WorksheetConfig>> = {
  'stângaci': { leftHandedMode: true },
  'litere mici': { letterSize: 'small' },
  'mijlociu': { difficulty: 'intermediate' },
  'avansat': { difficulty: 'advanced' },
  'puncte, fără săgeți': { fontStyle: 'dotted', showDirectionalArrows: false, showStartDots: false, tracingVisibility: 3 },
  '8 rânduri': { rowsPerPage: 8, rowSpacing: 'tight' },
  'rânduri pe element': { repetitionsPerItem: 3, fillPage: false },
  'dictando': { backgroundPattern: 'dictando', guideColor: 'blue' },
  'fără liniatură': { showGuideLines: false, backgroundPattern: 'blank' },
  'peisaj A5': { orientation: 'landscape', pageSize: 'a5' },
  'o pagină pe literă': { pagePerItem: true, itemWords: true },
  'numele copilului': { childName: 'Ana', customWords: ['Ana'], wordCopyRow: true, wordFillRow: true },
  'pagină întreagă': { fullPageMode: true, showRewardSection: false },
  'pătrățele': { backgroundPattern: 'patratele', digitSquares: 2 },
};

describe('the settings keep working with every variant', () => {
  for (const [name, sample] of Object.entries(SAMPLES)) {
    it(`${name}, with every setting: the first variant as it always was, the same pages, everything on the paper`, () => {
      const bad: string[] = [];
      for (const [setting, extra] of Object.entries(SETTINGS)) {
        const config = { ...DEFAULT_CONFIG, ...sample, ...extra } as WorksheetConfig;
        const plain = build(config);
        const seen = new Set<string>();
        for (const v of [1, 2, 3, 5, 8]) {
          const pages = build(config, v);
          if (v === 1 && pages.map(hash).join() !== plain.map(hash).join()) bad.push(`${name} / ${setting}: variant 1`);
          if (pages.length !== plain.length) bad.push(`${name} / ${setting} v${v}: ${pages.length} pages, not ${plain.length}`);
          for (const p of pages) {
            const out = opsOutside(p, { minX: 0, minY: 0, maxX: p.width, maxY: p.height });
            if (out.length) bad.push(`${name} / ${setting} v${v}: off the page ${out[0]}`);
          }
          seen.add(pages.map(hash).join());
        }
        // a sheet the settings leave nothing to change on (the squares hold only digits) may stay as it is
        if (seen.size < 2 && !(setting === 'pătrățele' && sample.category !== 'numbers')) bad.push(`${name} / ${setting}: no other variant`);
      }
      expect(bad).toEqual([]);
    }, 120_000);
  }
});

// ───────────────────────── the button, the lesson ─────────────────────────

describe('„Altă variantă” on the tracing sheets', () => {
  it('every letter, digit, number, shape and element has variants; the other items keep theirs', () => {
    for (const i of ['A', 'Ș', 'Aa', 'Șș', 'che', 'CHE', 'Ghi', '0', '7', '15', '100', ...SHAPES, ...PATTERN_IDS]) {
      expect(isTraceVariantItem(i), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
    }
    for (const i of ['add', 'plan:1', 'read:text:1', 'AB', 'aA', 'Ab', '1000', 'cerc']) expect(isTraceVariantItem(i), i).toBe(false);
  });

  it('the button shows on a tracing sheet with something on it, not on a lesson (its own variants)', () => {
    const c = (extra: Partial<WorksheetConfig>) => ({ ...DEFAULT_CONFIG, ...extra }) as WorksheetConfig;
    expect(hasTraceVariants(c({ category: 'letters', selectedItems: ['A'] }))).toBe(true);
    expect(hasTraceVariants(c({ category: 'numbers', selectedItems: ['3'] }))).toBe(true);
    expect(hasTraceVariants(c({ category: 'shapes', selectedItems: ['circle'] }))).toBe(true);
    expect(hasTraceVariants(c({ category: 'prewrite', selectedItems: ['zigzag'] }))).toBe(true);
    expect(hasTraceVariants(c({ category: 'letters', selectedItems: [] }))).toBe(false);
    expect(hasTraceVariants(c({ category: 'letters', selectedItems: ['M'], lesson: { counts: { letter: 4, syll: 1, words: 3, sentence: 2 } } }))).toBe(false);
    expect(hasTraceVariants(c({ category: 'math', selectedItems: ['add'] }))).toBe(false);
    for (const category of TRACED) expect(traceVariantNote(c({ category: category as WorksheetConfig['category'] }))).toMatch(/^[a-zăâîșț ,]+\.$/);
  });

  it('„Lecția literei”: each variant starts on another word while the list has one, the syllables move on from the third', () => {
    for (const [per, len] of [[3, 12], [2, 12], [3, 10], [2, 3], [1, 5]]) {
      const starts = Array.from({ length: len }, (_, i) => lessonWordOffset(i + 1, per, len));
      expect(starts[0]).toBe(0);
      expect(new Set(starts).size, `${per}/${len}`).toBe(len);
      // what the variants always gave while the words had not come back yet
      const cycle = len / [1, 2, 3].reduce((g, d) => (per % d === 0 && len % d === 0 ? d : g), 1);
      for (let v = 1; v <= cycle; v++) expect(lessonWordOffset(v, per, len)).toBe(((v - 1) * per) % len);
    }
    expect(lessonSyllableTurn(1, 7)).toBe(0);
    expect(lessonSyllableTurn(2, 7)).toBe(0);
    expect(new Set(Array.from({ length: 7 }, (_, i) => lessonSyllableTurn(i + 3, 7))).size).toBe(7);
  });
});
