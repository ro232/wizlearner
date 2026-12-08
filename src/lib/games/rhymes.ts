import type { Level } from './catalog';
import { shuffle } from './rng';
import { NO_RECENT, freshFirst, pickFresh, unlike, type Recent } from './recent';

/**
 * „Perechi care rimează”: words that rhyme, as picture cards with their names. Pure, no DOM.
 *
 * Every word is written with a mark (') before its stressed vowel, and a group holds words whose
 * ending from that vowel on is the same: pis'ică / furn'ică → „ică”. In oa and ea the vowel that
 * carries the stress is the a (vi-oa-ră rhymes with pa-ră, floa-re with soa-re, ghea-ță with
 * ra-ță); a rhyme that is a single open vowel (st'ea / lal'ea) keeps the letter before it too.
 * Checked by hand (stress as in DOOM 3 / dexonline) and by src/lib/__tests__/games-more.test.ts.
 *
 * Only words a child of 4–8 knows, each with a picture of the bundled Twemoji set
 * (src/lib/hints/icons.json) that the name under it makes unmistakable. No two groups share their
 * rhyme, so on a board exactly one card rhymes with another.
 *
 * Every picture was looked at one by one. Left out for that: pian (🎹 in the set is drawn as a
 * xylophone), cocoș (the 🐓 drawing reads as a hen), ceață (🌫️ reads as clouds), mască (🎭 is two
 * masks), and with them coș and broască, left without a rhyme; supă has the bowl with a spoon (🥣),
 * which reads as soup better than the pot (🍲). These are in the list the sheets share with the
 * games (hints/picture-words.ts MISREAD, CLEARER_PICTURE); gărgăriță and val, whose pictures have a
 * second name, stay here, where their name is written under them, and so do berbec, curcan, fetiță,
 * pahar, salată or cană, which a child reads from the name under the picture more than from the picture.
 *
 * Groups added later, so a level has enough rhymes for many sessions without repeats (the memory of the
 * last sessions, games/recent.ts): -ec, -ată (with the a of ea stressed: găle-a-tă), -etă, -ilă, -ană
 * (bombo-a-nă), -ură, and more words in -ac, -are, -iță, -ar, -an, -ea. Left out on looking: pătrat (🟥
 * is only a red square), castană (🌰 reads as a nut).
 */

// one group per rhyme: the words, stress-marked, with their picture
const RAW: [string, string][][] = [
  [["pis'ică", '🐱'], ["furn'ică", '🐜']],
  [["cart'of", '🥔'], ["pant'of", '👞']],
  [["t'ort", '🎂'], ["c'ort", '⛺']],
  [["p'ară", '🍐'], ["sc'ară", '🪜'], ["chit'ară", '🎸'], ["vio'ară", '🎻']],
  [["flo'are", '🌼'], ["so'are", '☀️'], ["lumân'are", '🕯️']],
  [["l'upă", '🔍'], ["c'upă", '🏆'], ["s'upă", '🥣']],
  [["vever'iță", '🐿️'], ["gărgăr'iță", '🐞'], ["fet'iță", '👧']],
  [["maim'uță", '🐒'], ["peri'uță", '🪥']],
  [["delf'in", '🐬'], ["rech'in", '🦈'], ["pingu'in", '🐧']],
  [["alb'ină", '🐝'], ["gă'ină", '🐔'], ["maș'ină", '🚗']],
  [["l'eu", '🦁'], ["zm'eu", '🪁'], ["curcub'eu", '🌈']],
  [["c'al", '🐴'], ["v'al", '🌊'], ["papag'al", '🦜']],
  [["z'ar", '🎲'], ["ful'ar", '🧣'], ["pah'ar", '🥛']],
  [["bal'on", '🎈'], ["avi'on", '✈️'], ["telef'on", '📱'], ["microf'on", '🎤'], ["crei'on", '✏️']],
  [["n'or", '☁️'], ["tract'or", '🚜'], ["top'or", '🪓'], ["semaf'or", '🚦'], ["vap'or", '🚢'], ["televiz'or", '📺']],
  [["in'el", '💍'], ["cast'el", '🏰']],
  [["'ac", '🪡'], ["dovle'ac", '🎃'], ["cop'ac", '🌳'], ["lili'ac", '🦇']],
  [["n'as", '👃'], ["anan'as", '🍍'], ["ce'as", '🕒']],
  [["pălăr'ie", '🎩'], ["cut'ie", '📦']],
  [["r'ață", '🦆'], ["ghe'ață", '🧊']],
  [["l'ună", '🌙'], ["căpș'ună", '🍓']],
  [["m'ână", '✋'], ["fânt'ână", '⛲']],
  [["ste'a", '⭐'], ["lale'a", '🌷'], ["acade'a", '🍭']],
  [["ghiozd'an", '🎒'], ["vulc'an", '🌋'], ["tobog'an", '🛝'], ["curc'an", '🦃']],
  // the groups added later
  [["b'ec", '💡'], ["berb'ec", '🐏']],
  [["îngheț'ată", '🍦'], ["ciocol'ată", '🍫'], ["sal'ată", '🥬'], ["găle'ată", '🪣']],
  [["rach'etă", '🚀'], ["tromp'etă", '🎺'], ["trotin'etă", '🛴'], ["bicicl'etă", '🚲']],
  [["căm'ilă", '🐫'], ["past'ilă", '💊']],
  [["ban'ană", '🍌'], ["bombo'ană", '🍬'], ["c'ană", '☕']],
  [["picăt'ură", '💧'], ["prăjit'ură", '🍰']],
];

export interface RhymeWord {
  word: string;
  picture: string;
  /** The word with the mark before its stressed vowel: „pis'ică”. */
  stressed: string;
}

export interface RhymeGroup {
  /** The shared ending, from the stressed vowel on: „ică”. */
  rime: string;
  words: RhymeWord[];
}

/** The ending from the stressed vowel on; a lone final vowel keeps the letter before it (st'ea → „ea”). */
export function rimeOf(stressed: string): string {
  const at = stressed.indexOf("'");
  const tail = stressed.slice(at + 1);
  return tail.length === 1 && at > 0 ? stressed[at - 1] + tail : tail;
}

export const RHYME_GROUPS: RhymeGroup[] = RAW.map((g) => {
  const words = g.map(([stressed, picture]) => ({ word: stressed.replace("'", ''), picture, stressed }));
  return { rime: rimeOf(words[0].stressed), words };
});

/** Every picture the game may show (for /joaca/poze.json). */
export const RHYME_PICTURES = RHYME_GROUPS.flatMap((g) => g.words.map((w) => w.picture));

/**
 * What is left of the rhyme after its vowel: „ță” for „iță”, „uță” and „ață”. Two groups that differ
 * only in the vowel (maimuță / veveriță) sound close to a child, so they never share a board.
 */
export const rimeTail = (rime: string) => rime.replace(/^[aăâeiîou]+/, '');

export interface RhymeCard {
  id: number;
  word: string;
  picture: string;
  /** The group: two cards rhyme when they have the same one. */
  group: number;
  rime: string;
}

/** Pairs per board; a round is one or two boards. */
export const RHYME_BOARDS: Record<Level, number[]> = { 1: [3, 3], 2: [4, 4], 3: [6] };

/** The items of a session, for its memory (games/recent.ts): the words and the rhymes („#ică”). */
export const rhymeKeys = (boards: readonly RhymeCard[][]): string[] => {
  const cards = boards.flat();
  return [...new Set(cards.map((c) => `#${c.rime}`)), ...cards.map((c) => c.word)];
};

/** A session: rhymes and words not seen in the last sessions of the level first, and none of the last sessions again. */
export function rhymeRound(level: Level, seed: number, recent: Recent = NO_RECENT): RhymeCard[][] {
  return unlike(seed, recent, rhymeKeys, (rng, noise) => {
    const order = freshFirst(RHYME_GROUPS.map((_, i) => i), (g) => `#${RHYME_GROUPS[g].rime}`, recent, rng, noise);
    const used = new Set<number>();
    let id = 0;
    return RHYME_BOARDS[level].map((pairs) => {
      const tails = new Set<string>();
      const groups: number[] = [];
      for (const g of order) {
        if (groups.length === pairs) break;
        const tail = rimeTail(RHYME_GROUPS[g].rime);
        if (used.has(g) || tails.has(tail)) continue;
        groups.push(g);
        used.add(g);
        tails.add(tail);
      }
      const cards = groups.flatMap((g) =>
        pickFresh(RHYME_GROUPS[g].words, 2, (w) => w.word, recent, rng, noise).map((w) => ({ id: id++, word: w.word, picture: w.picture, group: g, rime: RHYME_GROUPS[g].rime })),
      );
      return shuffle(cards, rng);
    });
  });
}
