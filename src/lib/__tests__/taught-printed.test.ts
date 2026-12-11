import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetSheet, rowItems } from '@/lib/worksheet/layout';
import { cls1bItems } from '@/lib/worksheet/cls1b-sets';
import { honoursTaught } from '@/lib/worksheet/taught-scope';
import { READING_LEVELS, READ_KINDS } from '@/lib/worksheet/reading';
import { TAUGHT_ORDERS, isTaughtText, taughtOf, taughtOk, taughtUnits, withTaught, type TaughtOrder } from '@/lib/worksheet/taught';
import { letterTestData } from '@/lib/worksheet/letter-test';
import { GROUP_LISTS, LETTER_LISTS } from '@/lib/curriculum/data/cuvinte';
import { LESSON_SENTENCES } from '@/lib/curriculum/data/propozitii';
import { lessonWords } from '@/lib/worksheet/lesson-text';
import { groupOf } from '@/lib/worksheet/letter-groups';

/**
 * „Doar literele învățate” (taught.ts), on the sheets as they are printed: every sheet that honours the setting is built
 * for every unit of both orders, and every word of the pages for the child (the text drawn; the answers pages left out)
 * is made only of the letters taught. The headings and instructions are the strings the sheet prints in every variant
 * with the setting off; everything else is content. „Lecția literei” traces its words: its rows are checked.
 */

const ORDERS: TaughtOrder[] = ['edu', 'plan'];
const VARIANTS = [1, 2];
const games = (item: string, extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [item], mathAnswers: true, ...extra });

const readI = READ_KINDS.flatMap((kind) => READING_LEVELS[kind].map((l, i) => (l === 'I' ? `read:${kind}:${i + 1}` : null)).filter((x): x is string => !!x));
const GAME_ITEMS = [
  ...readI,
  'litcuv:M', 'litcuv:R', 'litcuv:C', 'silab:1', 'silab:2', 'scrimg:1', 'scrimg:2', 'asem:1', 'propoz:1', 'propoz:2', 'propoz:3',
  ...cls1bItems(),
].filter((i) => honoursTaught({ category: 'games' }, i));

/** A page left with no task says only why (cls1b-empty.ts, reading-pages.ts). */
const EMPTY_PAGE = 'Încă nu sunt destule cuvinte doar cu literele învățate.';

/** The strings of the pupil's pages (not the answers, not a page left empty by the setting). */
function pupilTexts(config: WorksheetConfig): string[] {
  const { pages, answerKey } = buildWorksheetSheet(config, 'full');
  return pages.flatMap((p, i) => {
    const texts = p.ops.flatMap((o) => (o.t === 'text' ? [o.text] : []));
    // „2. Scrie …” is „1. Scrie …” when the task before it was left out
    return answerKey[i] || texts.includes(EMPTY_PAGE) ? [] : texts.map((t) => t.replace(/^\d+\.\s+(?=\p{L})/u, ''));
  });
}

/** What the sheet prints in every variant with the setting off: its headings and instructions. */
function chromeOf(make: (extra: Partial<WorksheetConfig>) => WorksheetConfig): Set<string> {
  const sets = [1, 2, 3].map((v) => new Set(pupilTexts(make({ variantSeed: v }))));
  return new Set([...sets[0]].filter((t) => sets.every((s) => s.has(t))));
}

/** The note of a part left without words, and the lines of a page left without tasks: made of words of the app. */
const NOTE = /literele învățate|Literele învățate|destule cuvinte|o literă mai târzie|dictați cuvinte alese/;
/** The line for the adult that names the pictures, in order (they are named aloud, not read): not for the child to read. */
const PICTURES_NAMED = /^Imaginile, /;

describe('doar literele învățate: the printed sheets', () => {
  it.each(GAME_ITEMS)('%s', (item) => {
    expect(GAME_ITEMS.length).toBeGreaterThan(20);
    const chrome = chromeOf((extra) => games(item, extra));
    for (const order of ORDERS) {
      for (const upTo of TAUGHT_ORDERS[order]) {
        const units = taughtUnits(order, upTo)!;
        for (const v of VARIANTS) {
          for (const text of pupilTexts(games(item, { taughtUpTo: upTo, ...(order === 'plan' ? { taughtOrder: 'plan' } : {}), variantSeed: v }))) {
            if (chrome.has(text) || NOTE.test(text) || PICTURES_NAMED.test(text)) continue;
            expect(isTaughtText(text, units), `${item} ${order} ${upTo} v${v}: „${text}”`).toBe(true);
          }
        }
      }
    }
  }, 120_000);

  // „Lecția literei”, as it starts: the words of the list and the suggested sentence, whatever the letters taught
  const lessonOf = (item: string, upTo: string, order: TaughtOrder, v: number): WorksheetConfig => {
    const key = groupOf(item) ?? item.toUpperCase();
    const list = (groupOf(item) ? GROUP_LISTS : LETTER_LISTS).find((l) => l.id === key);
    return {
      ...DEFAULT_CONFIG,
      category: 'letters',
      selectedItems: [item],
      lesson: { counts: { letter: 2, syll: 1, words: 3, sentence: 2 }, words: lessonWords(list?.words ?? []), sentence: LESSON_SENTENCES[key]?.[0] ?? 'Mama are mere.' },
      taughtUpTo: upTo,
      ...(order === 'plan' ? { taughtOrder: 'plan' } : {}),
      variantSeed: v,
    };
  };

  it.each(ORDERS)('%s: „Lecția literei” of every letter taught, and its test', (order) => {
    for (const upTo of TAUGHT_ORDERS[order]) {
      const units = taughtUnits(order, upTo)!;
      // the lesson of the last letter taught, and of a few letters taught before it
      const items = [upTo, ...TAUGHT_ORDERS[order].slice(0, TAUGHT_ORDERS[order].indexOf(upTo)).filter((_, i) => i % 6 === 0)];
      for (const unit of items) {
        const item = groupOf(unit) ? unit : unit.toUpperCase();
        for (const v of VARIANTS) {
          const config = lessonOf(item, upTo, order, v);
          const rows = rowItems(config, 'full');
          for (const row of rows.slice(1)) {
            if (row.item === item) continue;
            expect(isTaughtText(row.item, units), `lesson ${item} ${order} ${upTo} v${v}: „${row.item}”`).toBe(true);
          }
          // a word is not traced twice
          const words = rows.filter((r) => r.word && !r.blank && !/\s/.test(r.item)).map((r) => r.item);
          expect(new Set(words).size, `lesson ${item} ${upTo}`).toBe(words.length);
          // the letter test of the same letter: its syllables and words are traced (glyphs), as the build takes them
          const d = withTaught(taughtOf(config), () => letterTestData(item, v, taughtOk));
          for (const w of d ? [...d.copySyllables, ...d.copyWords, ...d.readSyllables, ...d.readWords] : []) {
            expect(isTaughtText(w, units), `test ${item} ${order} ${upTo} v${v}: „${w}”`).toBe(true);
          }
        }
      }
    }
  }, 300_000);

  it('the preset lesson of M with a m u: no „Mama are mere.”, no word twice, and the note when nothing is left', () => {
    const config = lessonOf('M', 'u', 'edu', 1);
    const rows = rowItems(config, 'full');
    expect(rows.map((r) => r.item.toLowerCase())).not.toContain('mama are mere.');
    for (const r of rows.slice(1)) expect(isTaughtText(r.item, taughtUnits('edu', 'u')!), r.item).toBe(true);
    // with only „a”, the lesson of M has no word: the sheet says so
    const texts = pupilTexts(lessonOf('M', 'a', 'edu', 1));
    expect(texts.some((t) => /încă nu sunt destule cuvinte/.test(t))).toBe(true);
    // without the setting, the sheet is as it was
    const off = { ...config, taughtUpTo: undefined };
    expect(rowItems(off, 'full').map((r) => r.item.toLowerCase())).toContain('mama are mere.');
  });
});
