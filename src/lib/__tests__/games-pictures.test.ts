import { describe, expect, it } from 'vitest';
import icons from '@/lib/hints/icons.json';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { GAME_WORDS, LEFT_OUT } from '@/lib/games/words';
import { CLEARER_PICTURE, MISREAD, NAMED_OTHERWISE } from '@/lib/hints/picture-words';
import { ODD_GROUPS, SYLLABLE_WORDS, oddRound, syllableRound } from '@/lib/games/rounds';
import { SPLIT_CELL_MAX, SPLIT_LINE_END, SPLIT_TAP, SPLIT_WORDS, breaksOf, splitLayout, splitRound } from '@/lib/games/split';
import { SPELL_WORDS, spellRound } from '@/lib/games/spell';
import { memoryRound } from '@/lib/games/memory';
import { RHYME_GROUPS, RHYME_PICTURES } from '@/lib/games/rhymes';
import { SENTENCES, sentenceRound, slotChars, splitSentence } from '@/lib/games/sentences';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 80 }, (_, i) => i * 104729 + 7);
const ICONS = (icons as { icons: Record<string, unknown> }).icons;

describe('the words of the picture games (checked one by one)', () => {
  it('the left-out words (the shared list of the sheets) are never shown by a game', () => {
    const left = Object.keys(LEFT_OUT);
    expect(left.length).toBeGreaterThan(0);
    expect(left.sort()).toEqual([...Object.keys(MISREAD), ...Object.keys(NAMED_OTHERWISE)].sort());
    for (const w of Object.keys(NAMED_OTHERWISE)) expect(PHONO_WORDS.some((p) => p.word === w), w).toBe(true);
    for (const w of GAME_WORDS) expect(LEFT_OUT[w.word], w.word).toBeUndefined();
    const shown = new Set<string>();
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        syllableRound(level, seed).forEach((i) => shown.add(i.word));
        splitRound(level, seed).forEach((i) => shown.add(i.word));
        spellRound(level, seed).forEach((i) => shown.add(i.word));
        oddRound(level, seed).forEach((i) => i.options.forEach((o) => shown.add(o.word)));
        memoryRound(level, seed).forEach((c) => c.kind === 'picture' && shown.add(c.text));
      }
    for (const w of left) expect(shown.has(w), w).toBe(false);
  });

  it('the clearer pictures are in the bundled set, and the games and the sheets both use them', () => {
    for (const [word, picture] of Object.entries(CLEARER_PICTURE)) {
      expect(ICONS[picture], picture).toBeDefined();
      for (const w of [...PHONO_WORDS, ...GAME_WORDS, ...RHYME_GROUPS.flatMap((g) => g.words)]) if (w.word === word) expect(w.picture, word).toBe(picture);
    }
    expect(GAME_WORDS.find((w) => w.word === 'balenă')?.picture).toBe('🐳');
    for (const w of GAME_WORDS) expect(ICONS[w.picture], `${w.word} ${w.picture}`).toBeDefined();
  });

  it('the 🎹 of the set is a xylophone: no game calls it a piano', () => {
    expect(RHYME_PICTURES).not.toContain('🎹');
    expect(GAME_WORDS.map((w) => w.picture)).not.toContain('🎹');
    expect(RHYME_GROUPS.flatMap((g) => g.words.map((w) => w.word))).not.toContain('pian');
    // the rhymes print the word under its picture: a picture with a second name may stay, one that shows something else not
    for (const word of Object.keys(MISREAD)) expect(RHYME_GROUPS.flatMap((g) => g.words.map((w) => w.word))).not.toContain(word);
  });

  it('every level still has plenty of words, and the odd-one-out enough sounds', () => {
    for (const level of LEVELS) {
      expect(SYLLABLE_WORDS[level].length, `silabe ${level}`).toBeGreaterThanOrEqual(8);
      expect(SPLIT_WORDS[level].length, `desparte ${level}`).toBeGreaterThanOrEqual(10);
      expect(SPELL_WORDS[level].length, `scrie ${level}`).toBeGreaterThanOrEqual(12);
    }
    expect(ODD_GROUPS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Desparte: tap areas of at least 44 px, no sideways scroll', () => {
  // the width the letters have at 320, 390 and 1280 px wide: the page's side padding taken off,
  // and the 12 px the letters reach into it given back
  const WIDTHS = [308, 378, 740];

  it('every word of every level, at every width', () => {
    for (const level of LEVELS)
      for (const w of SPLIT_WORDS[level])
        for (const width of WIDTHS) {
          const n = [...w.word].length;
          const breaks = breaksOf(w.syllables);
          const { rows, cell, given } = splitLayout(n, width, breaks);
          const at = `${w.word} at ${width}`;
          expect(rows.reduce((a, b) => a + b, 0), at).toBe(n);
          expect(rows.length, at).toBeLessThanOrEqual(2);
          expect(cell, at).toBeGreaterThanOrEqual(SPLIT_TAP);
          expect(cell, at).toBeLessThanOrEqual(SPLIT_CELL_MAX);
          // a line that goes on keeps room for the break shown at its end
          rows.forEach((r, i) => expect(r * cell + (i < rows.length - 1 ? SPLIT_LINE_END : 0), at).toBeLessThanOrEqual(width));
          // two lines break only where the word splits, and that break is the one given
          expect(given, at).toEqual(rows.length > 1 ? [rows[0]] : []);
          for (const g of given) expect(breaks, at).toContain(g);
          // the child always has a break left to find; two syllables never wrap
          expect(breaks.length - given.length, at).toBeGreaterThanOrEqual(1);
          if (level === 1) expect(rows, at).toEqual([n]);
        }
  });

  it('one line when it fits; two only for long words on a phone, as even as the word allows', () => {
    expect(splitLayout(7, 308, [4])).toEqual({ rows: [7], cell: 44, given: [] });
    expect(splitLayout(10, 740, [3, 6, 8]).rows).toEqual([10]);
    // cas-tra-ve-te on 320 px: „castra-” / „vete”
    expect(splitLayout(10, 308, [3, 6, 8])).toEqual({ rows: [6, 4], cell: 49, given: [6] });
    // lu-mâ-na-re: „lumâ-” / „nare”
    expect(splitLayout(8, 308, [2, 4, 6])).toEqual({ rows: [4, 4], cell: 64, given: [4] });
  });
});

describe('Propoziția: the boxes do not tell the length of the words', () => {
  it('one width for all the boxes of a sentence, wide enough for its longest word', () => {
    for (const level of LEVELS)
      for (const s of SENTENCES[level]) {
        const { words } = splitSentence(s);
        const width = slotChars(words);
        for (const w of words) expect(width, s).toBeGreaterThanOrEqual([...w].length);
        expect(width).toBe(Math.max(3, ...words.map((w) => [...w].length)));
      }
    expect(slotChars(['Ana', 'are', 'o', 'carte'])).toBe(5);
    expect(slotChars(['Eu', 'am', 'o'])).toBe(3);
    for (const item of sentenceRound(3, 5)) expect(slotChars(item.tiles)).toBe(slotChars(item.words));
  });
});
