import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages, buildWorksheetSheet } from '@/lib/worksheet/layout';
import { cls1bSheet } from '@/lib/worksheet/cls1b-data';
import { CITLIT_UNITS } from '@/lib/worksheet/cls1b-sets';
import { withTaught } from '@/lib/worksheet/taught';
import { answersPageFor, withoutName } from '@/lib/clasa/whiteboard-ink';

/**
 * The audit of 12.12.2026: „Citesc cu litera…” does not split a word of one syllable; the teacher's page of a dictation
 * and of „Ascultă și răspunde” has no „Nume / Data”; the board opens the answers of the page in view and never shows the
 * child's name.
 */

const games = (item: string, extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [item], ...extra });
const texts = (ops: { t: string; text?: string }[]) => ops.flatMap((o) => (o.t === 'text' ? [o.text!] : []));

describe('citlit: the words on syllables', () => {
  it.each(['edu', 'plan'] as const)('%s: a word of one syllable only when the longer words are too few, and printed once', (order) => {
    for (const unit of CITLIT_UNITS) {
      for (const v of [1, 2, 3]) {
        withTaught(null, () => {
          const sheet = cls1bSheet(`citlit:${unit}`, v);
          for (const task of sheet.tasks) {
            if (task.t !== 'readcols') continue;
            const mono = task.items.filter((i) => !i.split.includes('-'));
            const long = task.items.filter((i) => i.split.includes('-'));
            // the monosyllables only make up a short list
            if (mono.length) expect(long.length + mono.length, `${order} ${unit} v${v}`).toBeLessThanOrEqual(8);
          }
        }, order);
        // on the page: never „glob → glob”
        const ops = texts(buildWorksheetPages(games(`citlit:${unit}`, { variantSeed: v, ...(order === 'plan' ? { taughtOrder: 'plan' } : {}) }), 'full')[0].ops);
        for (let i = 1; i < ops.length; i++) expect(ops[i] === ops[i - 1] && /^\p{L}+$/u.test(ops[i]), `${unit}: ${ops[i]}`).toBe(false);
      }
    }
  });
});

describe('the teacher pages have no „Nume / Data”', () => {
  it.each(['c2punct:3', 'listen:1', 'listen:7'])('%s', (item) => {
    const { pages, answerKey } = buildWorksheetSheet(games(item, { childName: 'Ana' }), 'full');
    const teacher = pages.filter((p, i) => !answerKey[i] && /^(Pentru învățător|Pentru cadrul didactic)/.test(texts(p.ops)[0]));
    expect(teacher.length).toBe(1);
    expect(texts(teacher[0].ops).some((t) => t.startsWith('Nume:'))).toBe(false);
    // the pupil's page keeps it, with the name
    expect(texts(pages[0].ops).some((t) => t.startsWith('Nume: Ana'))).toBe(true);
  });
});

describe('the board', () => {
  it('opens the answers page of the page in view', () => {
    expect(answersPageFor(0, 3, 1)).toBe(0);
    expect(answersPageFor(2, 3, 1)).toBe(0);
    expect(answersPageFor(0, 4, 2)).toBe(0);
    expect(answersPageFor(1, 4, 2)).toBe(0);
    expect(answersPageFor(2, 4, 2)).toBe(1);
    expect(answersPageFor(3, 4, 2)).toBe(1);
    expect(answersPageFor(5, 2, 2)).toBe(1);
  });

  it('never shows the child’s name', () => {
    const ops = withoutName([{ t: 'text', x: 0, y: 0, size: 3, text: 'Nume: Ana Pop     Data: ____', fill: '#000' }, { t: 'group', tx: 0, ty: 0, scale: 1, ops: [{ t: 'text', x: 0, y: 0, size: 3, text: 'Nume: Ana Pop', fill: '#000' }] }], 'Ana Pop');
    expect(JSON.stringify(ops)).not.toContain('Ana Pop');
    expect(JSON.stringify(ops)).toContain('Nume: ______________');
  });
});
