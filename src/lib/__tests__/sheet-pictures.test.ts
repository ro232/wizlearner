import { describe, expect, it } from 'vitest';
import icons from '@/lib/hints/icons.json';
import { iconOps } from '@/lib/hints/icons';
import { CLEARER_PICTURE, LEFT_OUT, MISREAD, NAMED_OTHERWISE, ONE_WORD_PICTURE, namedAlone, pictureFits, shownWithWord } from '@/lib/hints/picture-words';
import type { DrawOp } from '@/lib/glyphs/types';
import { ALPHABETS, LETTER_HINTS } from '@/lib/glyphs/data';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { PHONO_SETS, SOUND_LETTERS, firstSet, phonologyItems, soundSet, splitSet, sylSet } from '@/lib/worksheet/phonology-pages';
import { COPY_SETS, GAP_SETS, MATCH_SETS, READING_LEVELS, READ_PICTURES, namingPicture } from '@/lib/worksheet/reading';
import { readingItems } from '@/lib/worksheet/reading-pages';
import { CP_WORDS, GROUP_WORDS, II_WORDS, I_WORDS, MISS_SPECS, ANAG_SPECS, anagLayout, missLayout } from '@/lib/worksheet/words';
import { INI_STAGES, LIT_LEVELS, litItems } from '@/lib/worksheet/lit-sets';
import { MATCH_SPECS, JOIN_POOLS, iniCards, joinWords, matchLayout as syllableCards, sortSet, vowcWords, vowmWords, vownWords } from '@/lib/worksheet/lit-words';
import { TEST_PICTURES, letterTestData } from '@/lib/worksheet/letter-test';
import { LETTER_GROUPS } from '@/lib/worksheet/letter-groups';
import { GROUP_HINTS } from '@/lib/worksheet/lesson-text';
import { CAREU_LETTERS, CAREU_THEMES, careuLetterSheet, careuSheet, pictureOf } from '@/lib/worksheet/careu';
import { FISE2_LEVELS } from '@/lib/worksheet/fise2-sets';
import { sirItems } from '@/lib/worksheet/siruri-sets';
import { MORE_LEVELS, moreItems } from '@/lib/worksheet/more-sets';
import { errLayout } from '@/lib/worksheet/spot-error';
import { SORT_OBJECTS } from '@/lib/worksheet/sorting';
import { RHYME_GROUPS } from '@/lib/games/rhymes';

/**
 * The pictures of the sheets against the list they share with the games (hints/picture-words.ts): wherever the child names
 * a picture, never one a child names otherwise; next to a printed word, never one that shows something else; 🎹 (a
 * xylophone) never as „pian”; the clearer picture of „balenă” everywhere.
 */

const ICONS = (icons as { icons: Record<string, unknown> }).icons;
const VARIANTS = Array.from({ length: 30 }, (_, i) => i + 1);

/** The picture each left-out word has (or had) in the icon set, to look for on the drawn pages. */
const LEFT_OUT_PICTURE: Record<string, string> = {
  pian: '🎹', cocoș: '🐓', ceață: '🌫️', mască: '🎭', oaie: '🐑', veveriță: '🐿️',
  ambulanță: '🚑', busolă: '🧭', cadă: '🛁', gărgăriță: '🐞', insulă: '🏝️', oglindă: '🪞', plic: '✉️', portocală: '🍊', val: '🌊',
};
/** The pictures given up for a clearer one: the whale without its spout. */
const GIVEN_UP: Record<string, string> = { balenă: '🐋' };

/** The pictures (emoji keys) drawn on some pages, recognised by their shapes. */
const SHAPES = new Map<unknown, string>();
for (const e of [...Object.values(LEFT_OUT_PICTURE), ...Object.values(GIVEN_UP)]) {
  const op = iconOps(e, 0, 0, 10)[0];
  if (op.t === 'group' && op.ops[0]?.t === 'path') SHAPES.set(op.ops[0].subpaths, e);
}
function drawn(ops: DrawOp[], out = new Set<string>()): Set<string> {
  for (const op of ops) {
    if (op.t !== 'group') continue;
    const first = op.ops[0];
    if (first?.t === 'path' && SHAPES.has(first.subpaths)) out.add(SHAPES.get(first.subpaths)!);
    drawn(op.ops, out);
  }
  return out;
}
const pictures = (config: Partial<WorksheetConfig>) => {
  const out = new Set<string>();
  for (const p of buildWorksheetPages({ ...DEFAULT_CONFIG, ...config } as WorksheetConfig, 'full')) drawn(p.ops, out);
  return out;
};

const NAMED = (word: string) => expect(namedAlone(word), word).toBe(true);

describe('the shared list (hints/picture-words.ts)', () => {
  it('two parts, every picture in the bundled set, 🎹 kept for „xilofon”', () => {
    expect(Object.keys(LEFT_OUT).sort()).toEqual([...Object.keys(MISREAD), ...Object.keys(NAMED_OTHERWISE)].sort());
    expect(Object.keys(LEFT_OUT_PICTURE).sort()).toEqual(Object.keys(LEFT_OUT).sort());
    for (const e of [...Object.values(LEFT_OUT_PICTURE), ...Object.values(CLEARER_PICTURE), ...Object.keys(ONE_WORD_PICTURE)]) expect(ICONS[e], e).toBeDefined();
    expect(pictureFits('xilofon', '🎹')).toBe(true);
    expect(pictureFits('pian', '🎹')).toBe(false);
    expect(pictureFits('balenă', '🐋')).toBe(false);
    expect(pictureFits('balenă', '🐳')).toBe(true);
    expect(pictureFits('supă', '🍲')).toBe(false);
    expect(namedAlone('cadă')).toBe(false);
    expect(shownWithWord('cadă')).toBe(true);
    expect(shownWithWord('cocoș')).toBe(false);
    expect(namedAlone('pisică') && shownWithWord('pisică')).toBe(true);
  });
});

describe('every word → picture of the sheets', () => {
  it('fits its word: 🎹 only for „xilofon”, the whale with its spout, the bowl for „supă”; no „pian” anywhere', () => {
    const pairs: [string, string][] = [
      ...PHONO_WORDS.map((w) => [w.word, w.picture] as [string, string]),
      ...Object.entries(READ_PICTURES),
      ...TEST_PICTURES,
      ...CAREU_THEMES.flatMap((t) => t.words.map((w) => [w, pictureOf(w)] as [string, string])),
      ...SORT_OBJECTS.filter((o) => o.picture).map((o) => [o.word, o.picture] as [string, string]),
      ...Object.values(LETTER_HINTS.ro).map((h) => [h.word, h.emoji] as [string, string]),
      ...Object.values(GROUP_HINTS).map((h) => [h.word, h.emoji] as [string, string]),
      ...RHYME_GROUPS.flatMap((g) => g.words.map((w) => [w.word, w.picture] as [string, string])),
    ];
    for (const [word, picture] of pairs) expect(pictureFits(word, picture), `${word} ${picture}`).toBe(true);
    expect(pairs.filter(([w]) => w === 'pian')).toEqual([]);
    // the xylophone is still the picture of „xilofon” where it is
    expect(SORT_OBJECTS.find((o) => o.word === 'xilofon')?.picture).toBe('🎹');
    expect(LETTER_HINTS.ro.X).toEqual({ word: 'xilofon', emoji: '🎹' });
  });
});

describe('the lists where the child names the picture', () => {
  it('„Unește cuvântul cu imaginea”, „Ce literă lipsește?” and the word work: none of the left-out words', () => {
    for (const w of MATCH_SETS.flat()) NAMED(w);
    for (const g of GAP_SETS.flat()) NAMED(g.word);
    for (const w of [...CP_WORDS, ...I_WORDS, ...II_WORDS, ...GROUP_WORDS.map(([x]) => x)]) NAMED(w);
  });

  it('where the word is printed to be read or copied (Copiază, Careul de litere): no picture that shows something else', () => {
    const copied = COPY_SETS.filter((_, i) => READING_LEVELS.copy[i] === 'CP').flat();
    expect(copied.length).toBeGreaterThan(30);
    for (const w of [...copied, ...CAREU_THEMES.flatMap((t) => t.words)]) expect(shownWithWord(w), w).toBe(true);
  });

  it('„Sunete și silabe”: no draw shows a left-out word, and the sets stay full', () => {
    for (const v of VARIANTS) {
      for (const l of SOUND_LETTERS) {
        const { words, targets } = soundSet(l, v);
        words.forEach((w) => NAMED(w.word));
        expect(words, l).toHaveLength(12);
        expect(targets, l).toBeGreaterThanOrEqual(4);
      }
      for (let n = 1; n <= PHONO_SETS; n++) {
        const sets = [firstSet(n, v), sylSet(n, v), splitSet(n, v)];
        expect(sets.map((s) => s.length)).toEqual([12, 8, 5]);
        for (const s of sets) s.forEach((w) => NAMED(w.word));
      }
    }
  });

  it('Vocalele, „Cu ce sunet începe?”, „Lipește silabele”: no draw shows a left-out word', () => {
    for (const v of VARIANTS) {
      for (let n = 1; n <= LIT_LEVELS.vowc.length; n++) vowcWords(n, v).forEach((w) => NAMED(w.word));
      for (let n = 1; n <= LIT_LEVELS.vowm.length; n++) vowmWords(n, v).forEach((w) => NAMED(w.word));
      for (let n = 1; n <= LIT_LEVELS.vown.length; n++) vownWords(n, v).forEach((w) => NAMED(w.word));
      for (let n = 3; n <= LIT_LEVELS.vows.length; n++) sortSet(n, v).things.forEach(NAMED);
      for (const mode of ['c', 'w'] as const) for (const stage of ['all', ...INI_STAGES[mode]]) iniCards(mode, stage, v).forEach((c) => NAMED(c.word.word));
      for (let n = 1; n <= JOIN_POOLS.length; n++) joinWords(n, v).forEach((w) => NAMED(w.word));
      for (let n = 1; n <= MATCH_SPECS.length; n++) syllableCards(n, v).words.forEach((w) => NAMED(w.word));
    }
  });

  it('„Test scurt”: no picture of a left-out word, three pictures with the letter and six in all', () => {
    for (const v of VARIANTS.slice(0, 10))
      for (const item of [...ALPHABETS.ro, ...LETTER_GROUPS]) {
        const d = letterTestData(item, v);
        if (!d || d.mode === 'words') continue;
        for (const c of d.choices) NAMED(c.word);
        expect(d.choices, item).toHaveLength(6);
        expect(d.choices.filter((c) => c.correct), item).toHaveLength(3);
      }
    for (const w of TEST_PICTURES.keys()) NAMED(w);
  });

  it('the word work and „Găsește greșeala”: no left-out word drawn, none with a picture', () => {
    for (const v of VARIANTS) {
      MISS_SPECS.forEach((_, i) => missLayout(i + 1, v).forEach((it) => NAMED(it.word)));
      ANAG_SPECS.forEach((_, i) => anagLayout(i + 1, v).forEach((it) => NAMED(it.word)));
      MORE_LEVELS.err.forEach((_, i) => errLayout(i + 1, v).forEach((it) => expect(namingPicture(it.word) === undefined || namedAlone(it.word), it.word).toBe(true)));
    }
  });

  it('„Careul de litere”: no word whose picture shows something else', () => {
    for (const v of VARIANTS.slice(0, 10)) {
      FISE2_LEVELS.careu.forEach((_, i) => careuSheet(i + 1, v).words.forEach((w) => expect(shownWithWord(w.word.toLocaleLowerCase('ro')), w.word).toBe(true)));
      for (const l of CAREU_LETTERS) for (const level of ['CP', 'I', 'II']) careuLetterSheet(l, level, v).words.forEach((w) => expect(shownWithWord(w.word.toLocaleLowerCase('ro')), w.word).toBe(true));
    }
  });
});

describe('the drawn pages', () => {
  const naming = (item: string) => !/^read:(draw|fill|order|copy|text):|^cloze:|^(kids|kidw|par|cmps):|^careu/.test(item);
  const left = new Set(Object.values(LEFT_OUT_PICTURE));
  const misread = new Set(Object.keys(MISREAD).map((w) => LEFT_OUT_PICTURE[w]));

  it('the sheets that have the child name the pictures draw none of the left-out pictures, nor the old whale', () => {
    const items = [...phonologyItems(), ...readingItems(), ...litItems(), 'miss:1', 'miss:2', 'miss:3', 'miss:4', 'miss:5', 'miss:6', 'anag:1', 'anag:2', 'anag:3', 'anag:4', ...moreItems()].filter(naming);
    for (const v of [1, 2, 3])
      for (const item of items) {
        const seen = pictures({ category: 'games', selectedItems: [item], variantSeed: v, mathAnswers: true });
        for (const e of seen) expect(left.has(e) || e === GIVEN_UP.balenă, `${item} (variant ${v}): ${e}`).toBe(false);
      }
  }, 120_000);

  it('„Test scurt” of every letter and group draws none of them', () => {
    const lesson = { counts: { letter: 4, syll: 1, words: 3, sentence: 2 }, test: true as const };
    for (const v of [1, 2, 3])
      for (const item of [...ALPHABETS.ro, ...LETTER_GROUPS]) {
        const seen = pictures({ selectedItems: [item], lesson, variantSeed: v });
        for (const e of seen) expect(left.has(e) || e === GIVEN_UP.balenă, `${item} (variant ${v}): ${e}`).toBe(false);
      }
  }, 120_000);

  it('„Șiruri cu imagini”, with its answers: none of the left-out pictures, nor the old whale', () => {
    for (const v of [1, 2, 3, 4, 5])
      for (const item of sirItems()) {
        const seen = pictures({ category: 'games', selectedItems: [item], variantSeed: v, mathAnswers: true });
        for (const e of seen) expect(left.has(e) || e === GIVEN_UP.balenă, `${item} (variant ${v}): ${e}`).toBe(false);
      }
  });

  it('Copiază and „Careul de litere”, where the word is printed: no picture that shows something else', () => {
    const items = [...readingItems().filter((i) => i.startsWith('read:copy:')), ...FISE2_LEVELS.careu.map((_, i) => `careu:${i + 1}`), ...CAREU_LETTERS.map((l) => `careul:${l}`)];
    for (const v of [1, 2, 3])
      for (const item of items) {
        const seen = pictures({ category: 'games', selectedItems: [item], variantSeed: v, curriculumLevel: 'I' });
        for (const e of seen) expect(misread.has(e) || e === GIVEN_UP.balenă, `${item} (variant ${v}): ${e}`).toBe(false);
      }
  }, 120_000);
});
