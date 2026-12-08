import { afterEach, describe, expect, it } from 'vitest';
import icons from '@/lib/hints/icons.json';
import { LEFT_OUT, pictureFits } from '@/lib/hints/picture-words';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { ORDER_SETS } from '@/lib/worksheet/reading';
import { GAME_ONLY_WORDS, GAME_WORDS } from '@/lib/games/words';
import { NO_RECENT, RECENT_ITEMS, RECENT_SESSIONS, asRecent, fingerprint, freshFirst, remember, unlike, wordKeys, type Recent } from '@/lib/games/recent';
import { ODD_GROUPS, SYLLABLE_WORDS, oddKeys, oddRound, syllableRound, traceKeys, traceRound, vowelGrid, vowelKeys, vowelRound } from '@/lib/games/rounds';
import { SPLIT_WORDS, splitRound } from '@/lib/games/split';
import { SPELL_WORDS, spellRound } from '@/lib/games/spell';
import { memoryKeys, memoryRound } from '@/lib/games/memory';
import { RHYME_GROUPS, rhymeKeys, rhymeRound } from '@/lib/games/rhymes';
import { GAME_SENTENCES, SENTENCES, sentenceKeys, sentenceRound, splitSentence } from '@/lib/games/sentences';
import { clockKeys, clockRound } from '@/lib/games/clock';
import { sudokuKeys, sudokuPuzzle } from '@/lib/games/sudoku';
import { makeRng } from '@/lib/games/rng';
import { loadGame, loadRecent, saveGame, saveRecent } from '@/lib/games/storage';
import type { GameLevel } from '@/lib/games/catalog';

/**
 * Many sessions in a row (games/recent.ts): a child plays every level of every game at least ten times in a row
 * without getting the same session again, never sees an item twice in a session, and an item does not come back
 * in the next sessions while the level has enough of them. With storage and without.
 */

const ICONS = (icons as { icons: Record<string, unknown> }).icons;
const VOWELS = 'aeiouăâî';

/** A session of a game at a level: its keys (for the memory) and its items (each once in a session). */
interface Game {
  name: string;
  levels: readonly GameLevel[];
  keys: (level: GameLevel, seed: number, recent: Recent) => string[];
  /** The items not seen in the previous `gap` sessions, at least, at each level. */
  gap: (level: GameLevel) => number;
}

const L3 = [1, 2, 3] as const;
const lv = (l: GameLevel) => l as 1 | 2 | 3;
const itemsOf = (keys: readonly string[]) => keys.filter((k) => !k.startsWith('#') && !k.startsWith('='));

/**
 * How many sessions back no item comes again, for `pool` items, `n` a session: with exactly 2n items the next
 * session would have to be the other half, and the one after it the first session again, so one more is needed.
 */
const gapFor = (pool: number, n: number) => Math.min(RECENT_ITEMS, Math.floor((pool - 1) / n) - 1);

const GAMES: Game[] = [
  { name: 'silabe', levels: L3, keys: (l, s, r) => wordKeys(syllableRound(lv(l), s, r)), gap: (l) => gapFor(SYLLABLE_WORDS[lv(l)].length, 6) },
  { name: 'desparte', levels: L3, keys: (l, s, r) => wordKeys(splitRound(lv(l), s, r)), gap: (l) => gapFor(SPLIT_WORDS[lv(l)].length, 6) },
  { name: 'scrie', levels: L3, keys: (l, s, r) => wordKeys(spellRound(lv(l), s, r)), gap: (l) => gapFor(SPELL_WORDS[lv(l)].length, 6) },
  { name: 'propozitia', levels: L3, keys: (l, s, r) => sentenceKeys(sentenceRound(lv(l), s, r)), gap: (l) => gapFor(SENTENCES[lv(l)].length, 6) },
  { name: 'memorie', levels: L3, keys: (l, s, r) => memoryKeys(memoryRound(lv(l), s, r)), gap: () => RECENT_ITEMS },
  // a sound comes back after a session or two (14 sounds, 12 at level 3, 6 a session), and some sounds have only four pictures
  { name: 'intrusul', levels: L3, keys: (l, s, r) => oddKeys(oddRound(lv(l), s, r)), gap: () => 1 },
  // rhymes: 6 or 8 groups a session out of 30, never two of the same ending on a board (level 3: one board of 6, almost always 3)
  { name: 'rime', levels: L3, keys: (l, s, r) => rhymeKeys(rhymeRound(lv(l), s, r)), gap: (l) => (l === 1 ? RECENT_ITEMS : 2) },
  // 12 fixed hours, 24 hours and half hours, 144 times
  { name: 'ceasul', levels: L3, keys: (l, s, r) => clockKeys(clockRound(lv(l), s, r)), gap: (l) => ({ 1: 0, 2: 1, 3: RECENT_ITEMS })[lv(l)] },
  { name: 'sudoku', levels: [0, 1, 2, 3], keys: (l, s, r) => sudokuKeys(sudokuPuzzle(l, s, r)), gap: () => RECENT_ITEMS },
  // the eight vowels come in every session; the consonants (18) do not come back while there are others
  { name: 'vocale', levels: L3, keys: (l, s, r) => vowelKeys(vowelRound(lv(l), s, r)), gap: () => 0 },
  { name: 'vocale (pe loc)', levels: L3, keys: (l, s, r) => vowelKeys(vowelGrid(lv(l), s, r)), gap: () => 0 },
];

/** Plays `count` sessions of a level in a row, remembering each, as the game page does. */
function play(game: Game, level: GameLevel, first: number, count = 10, withMemory = true): string[][] {
  let recent: Recent = NO_RECENT;
  const sessions: string[][] = [];
  for (let k = 0; k < count; k++) {
    const keys = game.keys(level, (first * 7919 + k * 104729) >>> 0, withMemory ? recent : NO_RECENT);
    sessions.push(keys);
    recent = remember(recent, keys);
  }
  return sessions;
}

const RUNS = 12;

describe('ten sessions in a row, with the memory of the device', () => {
  for (const game of GAMES)
    for (const level of game.levels)
      it(`${game.name}, level ${level}: no session twice, no item twice in a session, nothing from the last ${game.gap(level)} session(s)`, () => {
        const gap = game.gap(level);
        for (let run = 1; run <= RUNS; run++) {
          const sessions = play(game, level, run);
          // ten different sessions: not even the same items in another order
          expect(new Set(sessions.map(fingerprint)).size, `run ${run}`).toBe(10);
          expect(new Set(sessions.map((s) => [...itemsOf(s)].sort().join('|'))).size, `run ${run}`).toBe(10);
          sessions.forEach((keys, k) => {
            const items = itemsOf(keys).map((i) => i.toLowerCase());
            expect(new Set(items).size, `run ${run}, session ${k}: ${items.join(' ')}`).toBe(items.length);
            for (let back = 1; back <= gap && back <= k; back++) {
              const before = new Set(itemsOf(sessions[k - back]));
              const again = itemsOf(keys).filter((i) => before.has(i));
              expect(again, `run ${run}, session ${k}, ${back} back`).toEqual([]);
            }
          });
        }
      });

  it('the consonants of „Prinde vocalele” do not come back in the next session', () => {
    const consonants = (keys: string[]) => itemsOf(keys).filter((c) => !VOWELS.includes(c));
    for (const level of L3)
      for (let run = 1; run <= RUNS; run++) {
        const sessions = play(GAMES.find((g) => g.name === 'vocale')!, level, run);
        for (let k = 1; k < sessions.length; k++) expect(consonants(sessions[k]).filter((c) => consonants(sessions[k - 1]).includes(c)), `${level}/${run}/${k}`).toEqual([]);
      }
  });

  it('even fifty sessions in a row: none is one of the twelve before it', () => {
    for (const game of GAMES)
      for (const level of game.levels) {
        const sessions = play(game, level, 3, 50).map(fingerprint);
        sessions.forEach((fp, k) => expect(sessions.slice(Math.max(0, k - RECENT_SESSIONS), k), `${game.name} ${level} #${k}`).not.toContain(fp));
      }
  });

  it('the same seed and the same memory give the same session', () => {
    const recent = play(GAMES[0], 1, 5, 3).reduce<Recent>((r, keys) => remember(r, keys), NO_RECENT);
    for (const game of GAMES) for (const level of game.levels) expect(game.keys(level, 99, recent), game.name).toEqual(game.keys(level, 99, recent));
  });

  it('without memory (no storage): random sessions as before, every one complete, nothing thrown', () => {
    for (const game of GAMES)
      for (const level of game.levels)
        for (const keys of play(game, level, 1, 10, false)) {
          const items = itemsOf(keys).map((i) => i.toLowerCase());
          expect(items.length, game.name).toBeGreaterThan(0);
          expect(new Set(items).size, `${game.name} ${level}: ${items.join(' ')}`).toBe(items.length);
        }
  });
});

describe('Trasează litera: the adult chooses the letters', () => {
  it('up to five letters: the same letters, each session starting one further; none remembered: as before', () => {
    expect(traceRound(['A'], 1)).toEqual(['A', 'A', 'A', 'A', 'A']);
    expect(traceRound(['A', 'B'], 1)).toEqual(['A', 'B', 'A', 'B', 'A']);
    let recent: Recent = NO_RECENT;
    const seen: string[] = [];
    for (let k = 0; k < 6; k++) {
      const letters = traceRound(['A', 'B', 'C'], k, recent);
      seen.push(letters.join(''));
      recent = remember(recent, traceKeys(letters));
    }
    expect(seen).toEqual(['ABCAB', 'BCABC', 'CABCA', 'ABCAB', 'BCABC', 'CABCA']);
  });

  it('more than five: five of them, those not traced lately first, never the same session in ten', () => {
    const chosen = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    let recent: Recent = NO_RECENT;
    const sessions: string[][] = [];
    for (let k = 0; k < 10; k++) {
      const letters = traceRound(chosen, k * 31 + 1, recent);
      expect(new Set(letters).size).toBe(5);
      for (const l of letters) expect(chosen).toContain(l);
      // the three letters left out last time are in this one
      if (k > 0) for (const l of chosen.filter((c) => !sessions[k - 1].includes(c))) expect(letters, `${k}`).toContain(l);
      sessions.push(letters);
      recent = remember(recent, traceKeys(letters));
    }
    expect(new Set(sessions.map((s) => s.join(''))).size).toBe(10);
  });
});

describe('the memory itself (games/recent.ts)', () => {
  it('keeps the items of the last three sessions and a fingerprint of the last twelve, the newest first', () => {
    let r: Recent = NO_RECENT;
    for (let k = 0; k < 20; k++) r = remember(r, [`a${k}`, `b${k}`]);
    expect(r.items).toEqual([['a19', 'b19'], ['a18', 'b18'], ['a17', 'b17']]);
    expect(r.seen).toHaveLength(RECENT_SESSIONS);
    expect(r.seen[0]).toBe(fingerprint(['b19', 'a19']));
    // told twice (React's strict mode), kept once
    expect(remember(r, ['a19', 'b19'])).toBe(r);
  });

  it('the freshest items first; with no memory, exactly a shuffle', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    const recent: Recent = { items: [['a', 'b'], ['c'], ['d']], seen: [] };
    for (let seed = 1; seed < 50; seed++) {
      const order = freshFirst(items, (x) => x, recent, makeRng(seed));
      expect(order.slice(0, 2).sort()).toEqual(['e', 'f']);
      expect(order.slice(2)).toEqual(['d', 'c', ...order.slice(4)]);
      expect(order.slice(4).sort()).toEqual(['a', 'b']);
      expect(freshFirst(items, (x) => x, NO_RECENT, makeRng(seed))).toEqual(freshFirst(items, (x) => x, NO_RECENT, makeRng(seed)));
    }
  });

  it('a level with a single possible session keeps it (nothing else to give), without looping', () => {
    const recent = remember(NO_RECENT, ['x']);
    expect(unlike(1, recent, (r: string[]) => r, () => ['x'])).toEqual(['x']);
  });

  it('a stored value of another shape counts as nothing', () => {
    for (const bad of [null, 3, 'x', [], {}, { items: 'x', seen: [] }, { items: [[1]], seen: [] }, { items: [['a']], seen: [2] }]) expect(asRecent(bad)).toEqual(NO_RECENT);
    const ok = { items: [['a', 'b'], ['c']], seen: ['1x', '2y'] };
    expect(asRecent(ok)).toEqual(ok);
    // a store edited by hand cannot make it grow
    const big = asRecent({ items: Array.from({ length: 9 }, () => Array.from({ length: 200 }, (_, i) => `w${i}`)), seen: Array.from({ length: 99 }, (_, i) => `${i}`) });
    expect(big.items).toHaveLength(RECENT_ITEMS);
    expect(big.items[0]).toHaveLength(64);
    expect(big.seen).toHaveLength(RECENT_SESSIONS);
  });
});

describe('on the device (games/storage.ts)', () => {
  const g = globalThis as unknown as { window?: unknown };
  const had = 'window' in g;
  const old = g.window;
  afterEach(() => {
    if (had) g.window = old;
    else delete g.window;
  });
  const fakeStorage = () => {
    const store = new Map<string, string>();
    g.window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } };
    return store;
  };

  it('remembers each level apart, next to the level and the last result, and keeps only the games’ own words', () => {
    const store = fakeStorage();
    saveGame('silabe', { level: 2, last: { done: 5, total: 6 } });
    const s1 = syllableRound(2, 1, loadRecent('silabe', 2));
    saveRecent('silabe', 2, wordKeys(s1));
    saveRecent('silabe', 2, wordKeys(s1)); // strict mode: told twice
    const s2 = syllableRound(2, 2, loadRecent('silabe', 2));
    saveRecent('silabe', 2, wordKeys(s2));
    expect(loadRecent('silabe', 2).items).toEqual([wordKeys(s2), wordKeys(s1)]);
    expect(wordKeys(s2).filter((w) => wordKeys(s1).includes(w))).toEqual([]);
    expect(loadRecent('silabe', 1)).toEqual(NO_RECENT);
    expect(loadRecent('scrie', 2)).toEqual(NO_RECENT);
    expect(loadGame('silabe')).toMatchObject({ level: 2, last: { done: 5, total: 6 } });
    const raw = JSON.parse(store.get('liniatura.joaca.v1')!);
    expect(Object.keys(raw.silabe).sort()).toEqual(['last', 'level', 'recent']);
    expect(Object.keys(raw.silabe.recent)).toEqual(['2']);
    const words = new Set(GAME_WORDS.map((w) => w.word));
    for (const w of raw.silabe.recent['2'].items.flat()) expect(words.has(w), w).toBe(true);
    // small: a dozen sessions of the biggest game stay under a few kilobytes
    for (let k = 0; k < 15; k++) saveRecent('intrusul', 1, oddKeys(oddRound(1, k, loadRecent('intrusul', 1))));
    expect(JSON.stringify(JSON.parse(store.get('liniatura.joaca.v1')!).intrusul).length).toBeLessThan(2500);
  });

  it('no storage at all, or storage that throws (a private window): no memory, no error', () => {
    delete g.window;
    expect(loadRecent('rime', 1)).toEqual(NO_RECENT);
    expect(() => saveRecent('rime', 1, ['a'])).not.toThrow();
    g.window = { localStorage: { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('QuotaExceededError'); } } };
    expect(loadRecent('rime', 1)).toEqual(NO_RECENT);
    expect(() => saveRecent('rime', 1, ['a'])).not.toThrow();
    expect(rhymeRound(1, 7, loadRecent('rime', 1))).toEqual(rhymeRound(1, 7));
  });

  it('a broken or old store: no memory, and the rest of it still read', () => {
    const store = fakeStorage();
    store.set('liniatura.joaca.v1', JSON.stringify({ ceasul: { level: 3, recent: { 3: { items: 'nope' }, 1: 5 } } }));
    expect(loadRecent('ceasul', 3)).toEqual(NO_RECENT);
    expect(loadRecent('ceasul', 1)).toEqual(NO_RECENT);
    saveRecent('ceasul', 3, ['3:15']);
    expect(loadRecent('ceasul', 3).items).toEqual([['3:15']]);
    expect(loadGame('ceasul').level).toBe(3);
    store.set('liniatura.joaca.v1', '{not json');
    expect(loadRecent('ceasul', 3)).toEqual(NO_RECENT);
  });
});

describe('the games’ own words (games/words.ts), checked like the sheets’ words', () => {
  const obstruent = 'bcdfghptv';
  const isVowel = (c: string) => VOWELS.includes(c);

  it('a picture of the bundled set each, one name, not on the sheets, none left out, no word or picture twice', () => {
    expect(GAME_ONLY_WORDS.length).toBeGreaterThanOrEqual(10);
    for (const w of GAME_ONLY_WORDS) {
      expect(ICONS[w.picture], `${w.word} ${w.picture}`).toBeDefined();
      expect(pictureFits(w.word, w.picture), w.word).toBe(true);
      expect(LEFT_OUT[w.word], w.word).toBeUndefined();
      expect(PHONO_WORDS.some((p) => p.word === w.word || p.picture === w.picture), w.word).toBe(false);
    }
    expect(new Set(GAME_WORDS.map((w) => w.word)).size).toBe(GAME_WORDS.length);
    expect(new Set(GAME_WORDS.map((w) => w.picture)).size).toBe(GAME_WORDS.length);
  });

  it('the split joins back, a vowel in every syllable, the first letter is the first sound, no vowel sequence', () => {
    for (const w of GAME_ONLY_WORDS) {
      expect(w.syllables.join(''), w.word).toBe(w.word);
      for (const s of w.syllables) expect([...s].some(isVowel), `${w.word}: ${s}`).toBe(true);
      expect(w.initial, w.word).toBe(w.word.charAt(0).toLocaleUpperCase('ro'));
      expect(/^([cg]h?[ei]|ea|ia|ie|io|iu|oa|ua|[xwykq]|h[^aeiouăâî])/.test(w.word), w.word).toBe(false);
      expect(/[aeiouăâî]{2}/.test(w.word), w.word).toBe(false);
      expect(/[xwykq]/.test(w.word), w.word).toBe(false);
    }
  });

  it('every boundary follows the DOOM 3 consonant rules, and the splits written out by hand', () => {
    for (const w of GAME_ONLY_WORDS)
      for (let k = 0; k + 1 < w.syllables.length; k++) {
        const a = w.syllables[k];
        const b = w.syllables[k + 1];
        const coda = a.slice(a.search(/[aeiouăâî][^aeiouăâî]*$/) + 1);
        const onset = b.slice(0, b.search(/[aeiouăâî]/)).replace(/([cg])h/g, '$1');
        const why = `${w.word}: ${w.syllables.join('-')}`;
        const n = coda.length + onset.length;
        if (n <= 1) expect(coda, why).toBe('');
        else if (n === 2) expect(coda.length, why).toBe(obstruent.includes((coda + onset)[0]) && 'lr'.includes((coda + onset)[1]) ? 0 : 1);
        else expect(coda.length, why).toBe(1);
      }
    const want: Record<string, string> = {
      nas: 'nas', crab: 'crab', șapcă: 'șap-că', vultur: 'vul-tur', meduză: 'me-du-ză', pasăre: 'pa-să-re', șopârlă: 'șo-pâr-lă',
      tobogan: 'to-bo-gan', ursuleț: 'ur-su-leț', lanternă: 'lan-ter-nă', termometru: 'ter-mo-me-tru',
    };
    expect(GAME_ONLY_WORDS.map((w) => w.word).sort()).toEqual(Object.keys(want).sort());
    for (const w of GAME_ONLY_WORDS) expect(w.syllables.join('-'), w.word).toBe(want[w.word]);
  });

  it('they go to the levels of their length, and enlarge the levels that had few', () => {
    expect(SPLIT_WORDS[3].map((w) => w.word)).toContain('termometru');
    expect(SYLLABLE_WORDS[3].map((w) => w.word)).toEqual(expect.arrayContaining(['meduză', 'pasăre', 'tobogan', 'lanternă']));
    expect(SPELL_WORDS[1].map((w) => w.word)).toEqual(expect.arrayContaining(['nas', 'crab']));
    // Ș becomes a sound of „Intrusul” (șarpe, șosete, șapcă, șopârlă)
    expect(ODD_GROUPS).toContain('Ș');
  });
});

describe('the game’s own sentences (propozitia, level 1)', () => {
  it('three words, one capital at the start, a full stop at the end, no word twice, new to the sheet', () => {
    const sheet = new Set(ORDER_SETS.flat());
    expect(GAME_SENTENCES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(GAME_SENTENCES).size).toBe(GAME_SENTENCES.length);
    for (const s of GAME_SENTENCES) {
      const { words, end } = splitSentence(s);
      expect(words, s).toHaveLength(3);
      expect(end, s).toBe('.');
      expect(sheet.has(s), s).toBe(false);
      expect(words[0][0], s).toBe(words[0][0].toLocaleUpperCase('ro-RO'));
      for (const w of words.slice(1)) expect(w, s).toBe(w.toLocaleLowerCase('ro-RO'));
      expect(new Set(words).size, s).toBe(3);
      expect(/^[A-ZĂÂÎȘȚa-zăâîșț-]+$/.test(words.join('')), s).toBe(true);
      expect(/[şţŞŢ]/.test(s), s).toBe(false);
    }
  });
});
