import { describe, expect, it } from 'vitest';
import icons from '@/lib/hints/icons.json';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { ORDER_SETS } from '@/lib/worksheet/reading';
import { handsWords as sheetHands, timeWords } from '@/lib/worksheet/clock';
import { SPLIT_WORDS, breaksOf, checkSplit, splitRound, withBreaks } from '@/lib/games/split';
import { ALPHABET, LOOK_ALIKE, SPELL_LEVELS, SPELL_WORDS, spellRound } from '@/lib/games/spell';
import { RHYME_BOARDS, RHYME_GROUPS, RHYME_PICTURES, rhymeRound, rimeOf, rimeTail } from '@/lib/games/rhymes';
import { MEMORY_PAIRS, memoryRound } from '@/lib/games/memory';
import { GAME_SENTENCES, SENTENCES, sentenceRound, splitSentence } from '@/lib/games/sentences';
import { CLOCK_MINUTES, clockRound, clockWords, handsWords, sheetWords, type ClockTime } from '@/lib/games/clock';
import { SUDOKU_HOLES, SUDOKU_PICTURES, SUDOKU_SETS, clashes, countSolutions, fullGrid, peersOf, sizeOf, solvesBySingles, sudokuPuzzle } from '@/lib/games/sudoku';
import { makeRng } from '@/lib/games/rng';
import { GAMES, gameBySlug, levelsOf } from '@/lib/games/catalog';
import { isLevel, loadGame } from '@/lib/games/storage';
import { GAME_WORDS } from '@/lib/games/words';

const LEVELS = [1, 2, 3] as const;
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 13);
const ICONS = (icons as { icons: Record<string, unknown> }).icons;
const VOWEL = /[aăâeiîou]/;

describe('Desparte în silabe', () => {
  it('the right breaks are the DOOM 3 splits of the sheets', () => {
    const want: Record<string, string> = { casă: 'ca-să', delfin: 'del-fin', riglă: 'ri-glă', pisică: 'pi-si-că', castravete: 'cas-tra-ve-te', televizor: 'te-le-vi-zor', arici: 'a-rici' };
    for (const [word, split] of Object.entries(want)) {
      const w = PHONO_WORDS.find((p) => p.word === word)!;
      expect(withBreaks([...w.word], breaksOf(w.syllables)), word).toBe(split);
    }
    expect(breaksOf(['pi', 'si', 'că'])).toEqual([2, 4]);
    expect(breaksOf(['în', 'ghe', 'ța', 'tă'])).toEqual([2, 5, 7]);
  });

  it('levels by the number of syllables, enough words in each', () => {
    for (const level of LEVELS) {
      expect(SPLIT_WORDS[level].length, `level ${level}`).toBeGreaterThanOrEqual(10);
      expect(SPLIT_WORDS[level].every((w) => w.syllables.length === level + 1)).toBe(true);
    }
  });

  it('every item of every round splits back into its syllables', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS)
        for (const item of splitRound(level, seed)) {
          expect(withBreaks(item.letters, item.breaks)).toBe(item.syllables.join('-'));
          expect(item.letters.join('')).toBe(item.word);
          expect(item.breaks.every((b) => b > 0 && b < item.letters.length)).toBe(true);
        }
  });

  it('checking: right, a break too many, one missing', () => {
    const item = splitRound(2, 1)[0];
    expect(checkSplit(item, item.breaks)).toEqual({ ok: true, wrong: [], missing: 0 });
    const extra = [...Array.from({ length: item.letters.length - 1 }, (_, i) => i + 1)].find((b) => !item.breaks.includes(b))!;
    expect(checkSplit(item, [...item.breaks, extra])).toEqual({ ok: false, wrong: [extra], missing: 0 });
    expect(checkSplit(item, item.breaks.slice(1))).toEqual({ ok: false, wrong: [], missing: 1 });
  });
});

describe('Scrie cuvântul', () => {
  it('word lengths and help by level', () => {
    for (const level of LEVELS) {
      const s = SPELL_LEVELS[level];
      expect(SPELL_WORDS[level].length, `level ${level}`).toBeGreaterThanOrEqual(12);
      for (const w of SPELL_WORDS[level]) {
        expect([...w.word].length).toBeGreaterThanOrEqual(s.min);
        expect([...w.word].length).toBeLessThanOrEqual(s.max);
      }
    }
    expect(SPELL_LEVELS[1].given).toBe(1);
    expect(SPELL_LEVELS[3].given).toBe(0);
    expect(SPELL_LEVELS[3].distractors).toBeGreaterThan(SPELL_LEVELS[1].distractors);
  });

  it('the keyboard has every letter still to write, each key once, and the distractors are not in the word', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS)
        for (const item of spellRound(level, seed)) {
          const s = SPELL_LEVELS[level];
          const needed = new Set(item.letters.slice(item.given));
          expect(new Set(item.keys).size).toBe(item.keys.length);
          for (const l of needed) expect(item.keys, `${item.word}: ${l}`).toContain(l);
          const others = item.keys.filter((k) => !item.letters.includes(k));
          expect(others.length, item.word).toBe(s.distractors);
          for (const k of item.keys) expect(ALPHABET).toContain(k);
          if (level < 3) {
            // no trap below level 3: no letter with a mark, none that looks like a letter of the word
            const near = item.letters.flatMap((l) => LOOK_ALIKE[l] ?? []);
            for (const o of others) {
              expect('ăâîșț'.includes(o), `${item.word}: ${o}`).toBe(false);
              expect(near, `${item.word}: ${o}`).not.toContain(o);
            }
          }
        }
  });

  it('level 3 puts look-alike letters among the distractors when the word has one', () => {
    let seen = 0;
    for (const seed of SEEDS)
      for (const item of spellRound(3, seed)) {
        const near = new Set(item.letters.flatMap((l) => LOOK_ALIKE[l] ?? []).filter((l) => !item.letters.includes(l)));
        if (near.size) {
          expect(item.keys.some((k) => near.has(k)), item.word).toBe(true);
          seen++;
        }
      }
    expect(seen).toBeGreaterThan(100);
  });
});

/**
 * The rhymes, derived a second time by hand: each word split into syllables with the stressed one in
 * capitals (DOOM 3 / dexonline), and the rhyme from the stressed vowel on. Checked against the
 * stress marks of rhymes.ts.
 */
const STRESS: [string, string, string][] = [
  ['pisică', 'pi-SI-că', 'ică'], ['furnică', 'fur-NI-că', 'ică'],
  ['cartof', 'car-TOF', 'of'], ['pantof', 'pan-TOF', 'of'],
  ['tort', 'TORT', 'ort'], ['cort', 'CORT', 'ort'],
  ['pară', 'PA-ră', 'ară'], ['scară', 'SCA-ră', 'ară'], ['chitară', 'chi-TA-ră', 'ară'], ['vioară', 'vi-OA-ră', 'ară'],
  ['floare', 'FLOA-re', 'are'], ['soare', 'SOA-re', 'are'],
  ['lupă', 'LU-pă', 'upă'], ['cupă', 'CU-pă', 'upă'], ['supă', 'SU-pă', 'upă'],
  ['veveriță', 've-ve-RI-ță', 'iță'], ['gărgăriță', 'găr-gă-RI-ță', 'iță'],
  ['maimuță', 'mai-MU-ță', 'uță'], ['periuță', 'pe-ri-U-ță', 'uță'],
  ['delfin', 'del-FIN', 'in'], ['rechin', 're-CHIN', 'in'], ['pinguin', 'pin-GUIN', 'in'],
  ['albină', 'al-BI-nă', 'ină'], ['găină', 'gă-I-nă', 'ină'], ['mașină', 'ma-ȘI-nă', 'ină'],
  ['leu', 'LEU', 'eu'], ['zmeu', 'ZMEU', 'eu'], ['curcubeu', 'cur-cu-BEU', 'eu'],
  ['cal', 'CAL', 'al'], ['val', 'VAL', 'al'], ['papagal', 'pa-pa-GAL', 'al'],
  ['zar', 'ZAR', 'ar'], ['fular', 'fu-LAR', 'ar'],
  ['balon', 'ba-LON', 'on'], ['avion', 'a-vi-ON', 'on'], ['telefon', 'te-le-FON', 'on'], ['microfon', 'mi-cro-FON', 'on'], ['creion', 'cre-ION', 'on'],
  ['nor', 'NOR', 'or'], ['tractor', 'trac-TOR', 'or'], ['topor', 'to-POR', 'or'], ['semafor', 'se-ma-FOR', 'or'], ['vapor', 'va-POR', 'or'], ['televizor', 'te-le-vi-ZOR', 'or'],
  ['inel', 'i-NEL', 'el'], ['castel', 'cas-TEL', 'el'],
  ['ac', 'AC', 'ac'], ['dovleac', 'do-VLEAC', 'ac'], ['copac', 'co-PAC', 'ac'],
  ['nas', 'NAS', 'as'], ['ananas', 'a-na-NAS', 'as'], ['ceas', 'CEAS', 'as'],
  ['pălărie', 'pă-lă-RI-e', 'ie'], ['cutie', 'cu-TI-e', 'ie'],
  ['rață', 'RA-ță', 'ață'], ['gheață', 'GHEA-ță', 'ață'],
  ['lună', 'LU-nă', 'ună'], ['căpșună', 'căp-ȘU-nă', 'ună'],
  ['mână', 'MÂ-nă', 'ână'], ['fântână', 'fân-TÂ-nă', 'ână'],
  ['stea', 'STEA', 'ea'], ['lalea', 'la-LEA', 'ea'],
  ['ghiozdan', 'ghioz-DAN', 'an'], ['vulcan', 'vul-CAN', 'an'], ['tobogan', 'to-bo-GAN', 'an'], ['curcan', 'cur-CAN', 'an'],
  // the words added later
  ['liliac', 'li-li-AC', 'ac'], ['lumânare', 'lu-mâ-NA-re', 'are'], ['fetiță', 'fe-TI-ță', 'iță'], ['pahar', 'pa-HAR', 'ar'], ['acadea', 'a-ca-DEA', 'ea'],
  ['bec', 'BEC', 'ec'], ['berbec', 'ber-BEC', 'ec'],
  ['înghețată', 'în-ghe-ȚA-tă', 'ată'], ['ciocolată', 'cio-co-LA-tă', 'ată'], ['salată', 'sa-LA-tă', 'ată'], ['găleată', 'gă-LEA-tă', 'ată'],
  ['rachetă', 'ra-CHE-tă', 'etă'], ['trompetă', 'trom-PE-tă', 'etă'], ['trotinetă', 'tro-ti-NE-tă', 'etă'], ['bicicletă', 'bi-ci-CLE-tă', 'etă'],
  ['cămilă', 'că-MI-lă', 'ilă'], ['pastilă', 'pas-TI-lă', 'ilă'],
  ['banană', 'ba-NA-nă', 'ană'], ['bomboană', 'bom-BOA-nă', 'ană'], ['cană', 'CA-nă', 'ană'],
  ['picătură', 'pi-că-TU-ră', 'ură'], ['prăjitură', 'pră-ji-TU-ră', 'ură'],
];

describe('Perechi care rimează', () => {
  it('at least 12 groups, every word with a picture of the bundled set, no word or picture twice', () => {
    expect(RHYME_GROUPS.length).toBeGreaterThanOrEqual(12);
    const words = RHYME_GROUPS.flatMap((g) => g.words);
    expect(new Set(words.map((w) => w.word)).size).toBe(words.length);
    expect(new Set(RHYME_PICTURES).size).toBe(RHYME_PICTURES.length);
    for (const w of words) expect(ICONS[w.picture], `${w.word} ${w.picture}`).toBeDefined();
    expect(RHYME_GROUPS.every((g) => g.words.length >= 2)).toBe(true);
  });

  it('every word of a group has the same stressed ending, and no two groups share one', () => {
    for (const g of RHYME_GROUPS) {
      for (const w of g.words) {
        expect(w.stressed.split("'").length, w.stressed).toBe(2);
        expect(w.stressed.indexOf("'")).toBeLessThan(w.stressed.length - 1);
        expect(VOWEL.test(w.stressed[w.stressed.indexOf("'") + 1]), w.stressed).toBe(true);
        expect(rimeOf(w.stressed), w.word).toBe(g.rime);
        expect(w.word.endsWith(g.rime)).toBe(true);
      }
    }
    expect(new Set(RHYME_GROUPS.map((g) => g.rime)).size).toBe(RHYME_GROUPS.length);
  });

  it('the stress marks agree with a second derivation, syllable by syllable', () => {
    const words = RHYME_GROUPS.flatMap((g) => g.words.map((w) => ({ ...w, rime: g.rime })));
    expect(STRESS.map(([w]) => w).sort()).toEqual(words.map((w) => w.word).sort());
    for (const [word, split, rime] of STRESS) {
      const syl = split.split('-');
      expect(syl.join('').toLowerCase(), word).toBe(word);
      const at = syl.findIndex((s) => s === s.toUpperCase());
      expect(syl.filter((s) => s === s.toUpperCase()), word).toHaveLength(1);
      // the rhyme starts inside the stressed syllable (at its vowel) and runs to the end of the word
      const after = syl.slice(at + 1).join('').length;
      expect(rime.length, word).toBeGreaterThan(after);
      expect(rime.length, word).toBeLessThanOrEqual(after + syl[at].length);
      expect(VOWEL.test(rime[0]), word).toBe(true);
      expect(words.find((w) => w.word === word)!.rime, word).toBe(rime);
    }
  });

  it('a board: one pair per group, never two groups that differ only in the vowel; boards per level', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const boards = rhymeRound(level, seed);
        expect(boards.map((b) => b.length / 2)).toEqual(RHYME_BOARDS[level]);
        const groups = boards.flat().map((c) => c.group);
        for (const board of boards) {
          const byGroup = new Map<number, number>();
          for (const c of board) byGroup.set(c.group, (byGroup.get(c.group) ?? 0) + 1);
          expect([...byGroup.values()].every((n) => n === 2)).toBe(true);
          const tails = [...byGroup.keys()].map((g) => rimeTail(RHYME_GROUPS[g].rime));
          expect(new Set(tails).size).toBe(tails.length);
          expect(new Set(board.map((c) => c.word)).size).toBe(board.length);
        }
        // a group is used on one board only
        expect(new Set(groups).size * 2).toBe(groups.length);
      }
  });
});

describe('Memorie literă–imagine', () => {
  it('6, 8 or 12 cards: each pair a letter and a picture that starts with it', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const cards = memoryRound(level, seed);
        expect(cards).toHaveLength(MEMORY_PAIRS[level] * 2);
        expect([6, 8, 12]).toContain(cards.length);
        const letters = cards.filter((c) => c.kind === 'letter').map((c) => c.text);
        expect(new Set(letters).size).toBe(letters.length);
        const family = letters.map((l) => ({ Î: 'I', Ș: 'S', Ț: 'T', Ă: 'A', Â: 'A' })[l] ?? l);
        expect(new Set(family).size).toBe(letters.length);
        for (let p = 0; p < MEMORY_PAIRS[level]; p++) {
          const pair = cards.filter((c) => c.pair === p);
          expect(pair.map((c) => c.kind).sort()).toEqual(['letter', 'picture']);
          const letter = pair.find((c) => c.kind === 'letter')!;
          const picture = pair.find((c) => c.kind === 'picture')!;
          const w = GAME_WORDS.find((x) => x.word === picture.text)!;
          expect(w.initial).toBe(letter.text);
          expect(picture.text.slice(0, 1).toLocaleUpperCase('ro-RO')).toBe(letter.text);
          expect(ICONS[picture.picture!]).toBeDefined();
        }
      }
  });
});

describe('Construiește propoziția', () => {
  it('the sentences of the sheet (and the game’s own three-word ones), by class and length', () => {
    expect(SENTENCES[1].length).toBeGreaterThanOrEqual(24);
    expect(SENTENCES[2].length).toBeGreaterThanOrEqual(24);
    expect(SENTENCES[3].length).toBeGreaterThanOrEqual(30);
    const sheet = new Set(ORDER_SETS.flat());
    for (const level of LEVELS) for (const s of SENTENCES[level]) expect(sheet.has(s) || (level === 1 && GAME_SENTENCES.includes(s)), s).toBe(true);
    // the game's own are new sentences, each once
    for (const s of GAME_SENTENCES) expect(sheet.has(s), s).toBe(false);
    expect(new Set(SENTENCES[1]).size).toBe(SENTENCES[1].length);
    expect(SENTENCES[1].every((s) => s.split(' ').length === 3)).toBe(true);
    expect(SENTENCES[2].every((s) => s.split(' ').length >= 4 && s.split(' ').length <= 5)).toBe(true);
    expect(SENTENCES[3].every((s) => s.split(' ').length >= 5 && s.split(' ').length <= 7)).toBe(true);
  });

  it('a capital at the start, the full stop fixed at the end, tiles never already in order', () => {
    expect(splitSentence('Pisica s-a ascuns sub pat.')).toEqual({ words: ['Pisica', 's-a', 'ascuns', 'sub', 'pat'], end: '.' });
    for (const seed of SEEDS)
      for (const level of LEVELS)
        for (const item of sentenceRound(level, seed)) {
          expect(`${item.words.join(' ')}${item.end}`).toBe(item.sentence);
          expect(item.end).toBe('.');
          expect(item.words[0][0]).toBe(item.words[0][0].toLocaleUpperCase('ro-RO'));
          expect(item.words.every((w) => !/[.!?]$/.test(w))).toBe(true);
          expect([...item.tiles].sort()).toEqual([...item.words].sort());
          expect(item.tiles.join(' ')).not.toBe(item.words.join(' '));
        }
  });
});

describe('Cât este ceasul?', () => {
  const all: ClockTime[] = Array.from({ length: 144 }, (_, i) => ({ h: Math.floor(i / 12) + 1, m: (i % 12) * 5 }));

  it('every time of the day is said as on the clock sheets, with „ora” in front', () => {
    for (const t of all) {
      expect(sheetWords(t)).toBe(timeWords(t));
      expect(handsWords(t)).toBe(sheetHands(t));
      expect(clockWords(t)).toBe(t.m === 0 ? timeWords(t) : `ora ${timeWords(t)}`);
    }
    expect(clockWords({ h: 8, m: 0 })).toBe('ora 8');
    expect(clockWords({ h: 3, m: 30 })).toBe('ora 3 și jumătate');
    expect(clockWords({ h: 6, m: 45 })).toBe('ora 7 fără un sfert');
    expect(clockWords({ h: 12, m: 45 })).toBe('ora 1 fără un sfert');
    expect(clockWords({ h: 2, m: 15 })).toBe('ora 2 și un sfert');
    expect(clockWords({ h: 4, m: 20 })).toBe('ora 4 și 20 de minute');
    expect(clockWords({ h: 4, m: 5 })).toBe('ora 4 și 5 minute');
    expect(clockWords({ h: 3, m: 50 })).toBe('ora 4 fără 10 minute');
    expect(clockWords({ h: 9, m: 35 })).toBe('ora 10 fără 25 de minute');
  });

  it('three different options, one right, of the level’s kind; different hours in a round', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const round = clockRound(level, seed);
        expect(round).toHaveLength(6);
        expect(new Set(round.map((r) => r.time.h)).size).toBe(6);
        for (const item of round) {
          expect(item.options).toHaveLength(3);
          expect(new Set(item.options.map(clockWords)).size).toBe(3);
          expect(item.options[item.answer]).toEqual(item.time);
          for (const o of item.options) {
            expect(CLOCK_MINUTES[level]).toContain(o.m);
            expect(o.h).toBeGreaterThanOrEqual(1);
            expect(o.h).toBeLessThanOrEqual(12);
          }
        }
        if (level === 2) expect(round.some((r) => r.time.m === 30)).toBe(true);
        if (level === 3) {
          expect(round.some((r) => r.time.m === 15 || r.time.m === 45)).toBe(true);
          expect(round.some((r) => r.time.m % 15 !== 0)).toBe(true);
        }
      }
  });
});

describe('Sudoku cu imagini', () => {
  it('full grids are valid sudokus', () => {
    const rng = makeRng(5);
    for (let k = 0; k < 200; k++) {
      const g = fullGrid(rng);
      for (let i = 0; i < 4; i++) {
        expect(new Set([0, 1, 2, 3].map((c) => g[i * 4 + c])).size).toBe(4);
        expect(new Set([0, 1, 2, 3].map((r) => g[r * 4 + i])).size).toBe(4);
        const r0 = Math.floor(i / 2) * 2, c0 = (i % 2) * 2;
        expect(new Set([g[r0 * 4 + c0], g[r0 * 4 + c0 + 1], g[(r0 + 1) * 4 + c0], g[(r0 + 1) * 4 + c0 + 1]]).size).toBe(4);
      }
    }
  });

  it('the empty cells per row by level, exactly one solution, solvable without guessing', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const { puzzle, solution, pictures } = sudokuPuzzle(level, seed);
        const perRow = [0, 1, 2, 3].map((r) => puzzle.slice(r * 4, r * 4 + 4).filter((v) => v < 0).length);
        expect([...perRow].sort()).toEqual([...SUDOKU_HOLES[level]].sort());
        expect(puzzle.every((v, i) => v < 0 || v === solution[i])).toBe(true);
        expect(countSolutions(puzzle, 3)).toBe(1);
        expect(solvesBySingles(puzzle)).toBe(true);
        expect(pictures).toHaveLength(4);
      }
    expect(SUDOKU_HOLES[1]).toEqual([2, 2, 2, 2]);
  });

  it('a puzzle with two solutions is told apart; clashes name the row, column or box', () => {
    const two = [-1, -1, 2, 3, 2, 3, 0, 1, -1, -1, 3, 2, 3, 2, 1, 0];
    expect(countSolutions(two)).toBe(2);
    const g = [0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1];
    expect(clashes(g, 3, 0)).toEqual({ cells: [0], where: 'rând' });
    expect(clashes(g, 12, 0)).toEqual({ cells: [0], where: 'coloană' });
    expect(clashes(g, 5, 0)).toEqual({ cells: [0], where: 'pătrat' });
    expect(clashes(g, 5, 2).where).toBeNull();
  });

  it('four different pictures per set, all in the bundled set', () => {
    for (const s of SUDOKU_SETS) expect(new Set(s.pictures.map(([e]) => e)).size).toBe(4);
    for (const e of SUDOKU_PICTURES) expect(ICONS[e], e).toBeDefined();
  });

  it('level 0, the easiest: 3 × 3 with three pictures, each once on every row and column, four cells to fill, one solution, no guessing', () => {
    const rng = makeRng(9);
    const squares = new Set<string>();
    for (let k = 0; k < 400; k++) {
      const g = fullGrid(rng, 3);
      for (let i = 0; i < 3; i++) {
        expect(new Set([0, 1, 2].map((c) => g[i * 3 + c])).size).toBe(3);
        expect(new Set([0, 1, 2].map((r) => g[r * 3 + i])).size).toBe(3);
      }
      squares.add(g.join(''));
    }
    // every 3 × 3 Latin square can come
    expect(squares.size).toBe(12);
    expect(sizeOf(0)).toBe(3);
    expect(peersOf(3)[4].sort()).toEqual([1, 3, 5, 7]);
    for (const seed of SEEDS) {
      const { size, puzzle, solution, pictures } = sudokuPuzzle(0, seed);
      expect([size, puzzle.length, solution.length, pictures.length]).toEqual([3, 9, 9, 3]);
      const perRow = [0, 1, 2].map((r) => puzzle.slice(r * 3, r * 3 + 3).filter((v) => v < 0).length);
      expect([...perRow].sort()).toEqual([...SUDOKU_HOLES[0]].sort());
      expect(puzzle.filter((v) => v < 0)).toHaveLength(4);
      expect(puzzle.every((v, i) => v < 0 || v === solution[i])).toBe(true);
      expect(countSolutions(puzzle, 3)).toBe(1);
      expect(solvesBySingles(puzzle)).toBe(true);
      // the first three pictures of one set
      expect(SUDOKU_SETS.some((s) => JSON.stringify(s.pictures.slice(0, 3)) === JSON.stringify(pictures))).toBe(true);
    }
    // 3 × 3 has no boxes: a clash is on the row or the column
    const g = [0, -1, -1, -1, -1, -1, -1, -1, 1];
    expect(clashes(g, 2, 0)).toEqual({ cells: [0], where: 'rând' });
    expect(clashes(g, 6, 0)).toEqual({ cells: [0], where: 'coloană' });
    expect(clashes(g, 4, 0).where).toBeNull();
  });

  it('levels 1–3 keep their 4 × 4 squares and gaps; every one of the 288 squares can come, from the two bases', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const p = sudokuPuzzle(level, seed);
        expect([p.size, p.puzzle.filter((v) => v < 0).length], `${level}:${seed}`).toEqual([4, { 1: 8, 2: 10, 3: 12 }[level]]);
      }
    // all the 4 × 4 sudoku squares, by backtracking
    const all = new Set<string>();
    const g: number[] = Array(16).fill(-1);
    const fill = (i: number): void => {
      if (i === 16) return void all.add(g.join(''));
      for (let v = 0; v < 4; v++) {
        g[i] = v;
        if (!clashes(g, i, v).cells.length) fill(i + 1);
        g[i] = -1;
      }
    };
    fill(0);
    expect(all.size).toBe(288);
    const rng = makeRng(11);
    const reached = new Set<string>();
    for (let k = 0; k < 20000; k++) reached.add(fullGrid(rng).join(''));
    expect(reached.size).toBe(288);
    for (const s of reached) expect(all.has(s), s).toBe(true);
  });

  it('the level saved on a device: 1–3 open the same 4 × 4 level, 0 only where the game has it, anything else the first level', () => {
    const sudoku = gameBySlug('sudoku')!;
    const memory = gameBySlug('memorie')!;
    expect(levelsOf(sudoku)).toEqual([0, 1, 2, 3]);
    expect(levelsOf(memory)).toEqual([1, 2, 3]);
    expect(sudoku.levels[0]!.label).toBe('Trei imagini, 3 × 3');
    expect(sudoku.levels[1].label).toBe('Patru imagini, 4 × 4');
    for (const l of [0, 1, 2, 3]) expect(isLevel(l, levelsOf(sudoku)), String(l)).toBe(true);
    expect(isLevel(0, levelsOf(memory))).toBe(false);
    expect(isLevel(0)).toBe(false);
    for (const bad of [4, -1, '1', null, undefined, 1.5, {}]) expect(isLevel(bad, levelsOf(sudoku)), String(bad)).toBe(false);
    // a store written before the 3 × 3 level: { sudoku: { level: 1 } } still opens the 4 × 4 level with two gaps a row
    const store = new Map<string, string>([['liniatura.joaca.v1', JSON.stringify({ sudoku: { level: 1 }, memorie: { level: 0 } })]]);
    const g = globalThis as unknown as { window?: unknown };
    const had = 'window' in g;
    const old = g.window;
    g.window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } };
    try {
      const saved = loadGame('sudoku').level;
      expect(saved).toBe(1);
      expect(isLevel(saved, levelsOf(sudoku))).toBe(true);
      const p = sudokuPuzzle(saved as 1, 7);
      expect([p.size, p.puzzle.filter((v) => v < 0).length]).toEqual([4, 8]);
      expect(isLevel(loadGame('memorie').level, levelsOf(memory))).toBe(false);
    } finally {
      if (had) g.window = old;
      else delete g.window;
    }
  });
});

describe('the new games', () => {
  it('rounds are decided by the seed', () => {
    expect(sudokuPuzzle(0, 42)).toEqual(sudokuPuzzle(0, 42));
    expect(sudokuPuzzle(0, 42)).not.toEqual(sudokuPuzzle(0, 43));
    for (const level of LEVELS) {
      expect(splitRound(level, 42)).toEqual(splitRound(level, 42));
      expect(spellRound(level, 42)).toEqual(spellRound(level, 42));
      expect(rhymeRound(level, 42)).toEqual(rhymeRound(level, 42));
      expect(memoryRound(level, 42)).toEqual(memoryRound(level, 42));
      expect(sentenceRound(level, 42)).toEqual(sentenceRound(level, 42));
      expect(clockRound(level, 42)).toEqual(clockRound(level, 42));
      expect(sudokuPuzzle(level, 42)).toEqual(sudokuPuzzle(level, 42));
      expect(splitRound(level, 42)).not.toEqual(splitRound(level, 43));
      expect(spellRound(level, 42)).not.toEqual(spellRound(level, 43));
      expect(rhymeRound(level, 42)).not.toEqual(rhymeRound(level, 43));
      expect(memoryRound(level, 42)).not.toEqual(memoryRound(level, 43));
      expect(sentenceRound(level, 42)).not.toEqual(sentenceRound(level, 43));
      expect(clockRound(level, 42)).not.toEqual(clockRound(level, 43));
      expect(sudokuPuzzle(level, 42)).not.toEqual(sudokuPuzzle(level, 43));
    }
  });

  it('rounds have 5–8 items (pairs for the rhymes)', () => {
    for (const level of LEVELS) {
      for (const n of [splitRound(level, 1).length, spellRound(level, 1).length, sentenceRound(level, 1).length, clockRound(level, 1).length, rhymeRound(level, 1).flat().length / 2]) {
        expect(n).toBeGreaterThanOrEqual(5);
        expect(n).toBeLessThanOrEqual(8);
      }
    }
  });

  it('/joaca/poze.json carries every picture the games show', async () => {
    const { GET } = await import('@/app/joaca/poze.json/route');
    const body = (await GET().json()) as { icons: Record<string, unknown> };
    for (const e of [...GAME_WORDS.map((w) => w.picture), ...RHYME_PICTURES, ...SUDOKU_PICTURES]) expect(body.icons[e], e).toBeDefined();
    expect(GAMES.filter((g) => g.pictures).map((g) => g.slug).sort()).toEqual(['desparte', 'intrusul', 'memorie', 'rime', 'scrie', 'silabe', 'sudoku']);
  });
});
