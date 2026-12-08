import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { pick, shuffle, type Rng } from './rng';
import { NO_RECENT, ageIn, fingerprint, freshFirst, oldestFirst, pickFresh, unlike, wordKeys, type Recent } from './recent';
import { GAME_WORDS } from './words';

/**
 * The rounds of the games, decided by a seed (the same seed, the same round). The words and pictures
 * are those of the phonological sheets (worksheet/phonology.ts), less the few whose picture a child
 * could name otherwise (games/words.ts): concrete nouns whose picture has one name, split into
 * syllables by hand after DOOM 3 and checked against the dictionaries — never computed here. With the
 * memory of the last sessions of the level (games/recent.ts), a session is none of the last ones and
 * brings the items not seen lately first. Pure, no DOM.
 */

// ───────────────────────── Pune silabele în ordine ─────────────────────────

export interface SyllableItem {
  word: string;
  picture: string;
  syllables: string[];
  /** The tiles as shown: the syllables shuffled, never in the right order. */
  tiles: string[];
}

/** Which words a level uses: 1 = two short syllables (ca-să), 2 = two with a longer one (del-fin), 3 = three or four. */
export function syllableLevel(w: PhonoWord): Level | null {
  const n = w.syllables.length;
  if (n === 2) return w.syllables.every((s) => s.length <= 2) ? 1 : 2;
  if (n === 3 || n === 4) return 3;
  return null;
}

export const SYLLABLE_WORDS: Record<Level, PhonoWord[]> = {
  1: GAME_WORDS.filter((w) => syllableLevel(w) === 1),
  2: GAME_WORDS.filter((w) => syllableLevel(w) === 2),
  3: GAME_WORDS.filter((w) => syllableLevel(w) === 3),
};

export const SYLLABLE_ROUND = 6;

function scramble(syllables: string[], rng: Rng): string[] {
  if (new Set(syllables).size < 2) return [...syllables];
  for (let i = 0; i < 20; i++) {
    const t = shuffle(syllables, rng);
    if (t.join('|') !== syllables.join('|')) return t;
  }
  return [...syllables].reverse();
}

export function syllableRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = SYLLABLE_ROUND): SyllableItem[] {
  return unlike(seed, recent, wordKeys, (rng, noise) =>
    pickFresh(SYLLABLE_WORDS[level], size, (w) => w.word, recent, rng, noise).map((w) => ({ word: w.word, picture: w.picture, syllables: [...w.syllables], tiles: scramble(w.syllables, rng) })),
  );
}

// ───────────────────────── Prinde vocalele ─────────────────────────

export const VOWELS = ['a', 'ă', 'â', 'e', 'i', 'î', 'o', 'u'];
export const CONSONANTS = ['b', 'c', 'd', 'f', 'g', 'h', 'j', 'l', 'm', 'n', 'p', 'r', 's', 'ș', 't', 'ț', 'v', 'z'];

export const isVowel = (ch: string) => VOWELS.includes(ch.toLowerCase());

export interface VowelSettings {
  /** Letters in the round. */
  letters: number;
  /** Of which vowels. */
  vowels: number;
  /** At most so many on the screen at once. */
  together: number;
  /** Capitals mixed in. */
  capitals: boolean;
  /** Letters in the still grid („atinge vocalele”). */
  grid: number;
}

export const VOWEL_LEVELS: Record<Level, VowelSettings> = {
  1: { letters: 10, vowels: 6, together: 2, capitals: false, grid: 9 },
  2: { letters: 14, vowels: 8, together: 3, capitals: false, grid: 12 },
  3: { letters: 14, vowels: 8, together: 3, capitals: true, grid: 16 },
};

export interface FallingLetter {
  id: number;
  ch: string;
  vowel: boolean;
  /** Horizontal place, 0–1 of the free width. */
  x: number;
}

/** Every letter once at most: the vowels (all eight at most) and the consonants, those not shown lately first. */
function letterSet(vowels: number, consonants: number, capitals: boolean, rng: Rng, recent: Recent, noise: number): { ch: string; vowel: boolean }[] {
  const key = (ch: string) => ch;
  const vs = pickFresh(VOWELS, Math.min(vowels, VOWELS.length), key, recent, rng, noise);
  const cs = pickFresh(CONSONANTS, Math.min(consonants, CONSONANTS.length), key, recent, rng, noise);
  const all = [...vs.map((ch) => ({ ch, vowel: true })), ...cs.map((ch) => ({ ch, vowel: false }))];
  return all.map((l) => ({ ...l, ch: capitals && rng() < 0.5 ? l.ch.toUpperCase() : l.ch }));
}

/**
 * The items of a session of „Prinde vocalele”, for its memory: the letters, each as its small letter. A session is
 * another one when its letters are (at levels 2 and 3 all eight vowels come every time: when its consonants are).
 */
export const vowelKeys = (letters: readonly { ch: string }[]): string[] => letters.map((l) => l.ch.toLowerCase());

/** The letters of a falling round, in the order they fall, each in a lane apart from the one before. */
export function vowelRound(level: Level, seed: number, recent: Recent = NO_RECENT): FallingLetter[] {
  return unlike(seed, recent, vowelKeys, (rng, noise) => fallingRound(level, rng, recent, noise));
}

function fallingRound(level: Level, rng: Rng, recent: Recent, noise: number): FallingLetter[] {
  const s = VOWEL_LEVELS[level];
  // a vowel first, so the child starts with something to catch
  let set = shuffle(letterSet(s.vowels, s.letters - s.vowels, s.capitals, rng, recent, noise), rng);
  const firstVowel = set.findIndex((l) => l.vowel);
  if (firstVowel > 0) set = [set[firstVowel], ...set.slice(0, firstVowel), ...set.slice(firstVowel + 1)];
  let lastLane = -1;
  const lanes = 4;
  return set.map((l, id) => {
    let lane = Math.floor(rng() * lanes);
    if (lane === lastLane) lane = (lane + 1 + Math.floor(rng() * (lanes - 1))) % lanes;
    lastLane = lane;
    return { id, ch: l.ch, vowel: l.vowel, x: (lane + 0.15 + rng() * 0.7) / lanes };
  });
}

/** The still grid (reduced motion): about half vowels, shuffled. */
export function vowelGrid(level: Level, seed: number, recent: Recent = NO_RECENT): { ch: string; vowel: boolean }[] {
  const s = VOWEL_LEVELS[level];
  const vowels = Math.round(s.grid / 2);
  return unlike(seed, recent, vowelKeys, (rng, noise) => shuffle(letterSet(vowels, s.grid - vowels, s.capitals, rng, recent, noise), rng));
}

// ───────────────────────── Intrusul ─────────────────────────

export interface OddItem {
  /** The sound three pictures start with, as its capital letter. */
  initial: string;
  /** The four pictures, in the order shown. */
  options: { word: string; picture: string; initial: string }[];
  /** Index of the one that starts differently. */
  odd: number;
}

/** Sounds a child easily mixes up (level 3 picks the odd one among these). */
export const CLOSE_SOUNDS: Record<string, string[]> = {
  B: ['P'], P: ['B'], T: ['D'], D: ['T'], F: ['V'], V: ['F'], M: ['N'], N: ['M'], S: ['Ș', 'Z'], Ș: ['S'], Z: ['S'],
  C: ['G'], G: ['C'], I: ['Î'], Î: ['I'], L: ['R'], R: ['L'], A: ['Ă'], O: ['U'], U: ['O'], E: ['I'],
};

const byInitial = new Map<string, PhonoWord[]>();
for (const w of GAME_WORDS) byInitial.set(w.initial, [...(byInitial.get(w.initial) ?? []), w]);

/** Sounds with at least three pictures (they can be the shared sound). */
export const ODD_GROUPS = [...byInitial.entries()].filter(([, ws]) => ws.length >= 3).map(([k]) => k);

export const ODD_ROUND = 6;

/** The items of a session of „Intrusul”, for its memory: the pictures (words) and the shared sounds („#P”). */
export const oddKeys = (items: readonly OddItem[]): string[] => items.flatMap((i) => [`#${i.initial}`, ...i.options.map((o) => o.word)]);

/** The rows of a session: each with another shared sound, and no picture twice in the session. */
export function oddRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = ODD_ROUND): OddItem[] {
  return unlike(seed, recent, oddKeys, (rng, noise) => oddRows(level, size, rng, recent, noise));
}

function oddRows(level: Level, size: number, rng: Rng, recent: Recent, noise: number): OddItem[] {
  const initials = [...byInitial.keys()];
  // how many sessions ago a picture or a sound was shown (never lately: as many as are remembered)
  const ageOf = ageIn(recent);
  const word = (w: PhonoWord) => w.word;
  // level 3 starts from the sounds that have a close one with pictures
  const groups = level === 3 ? ODD_GROUPS.filter((g) => (CLOSE_SOUNDS[g] ?? []).some((c) => byInitial.has(c))) : ODD_GROUPS;
  // the sounds not shown lately first, as long as they have three pictures not shown lately either
  const third = (g: string) => byInitial.get(g)!.map((w) => ageOf(w.word)).sort((a, b) => b - a)[2];
  const order = oldestFirst(groups, (g) => Math.min(ageOf(`#${g}`), third(g)), recent, rng, noise);
  const sounds = Array.from({ length: size }, (_, i) => order[i % order.length]);
  // the three of every row first, so a row's odd picture is never one of another row's three
  const used = new Set<string>();
  const threes = sounds.map((g) => {
    const free = byInitial.get(g)!.filter((w) => !used.has(w.word));
    const three = pickFresh(free.length >= 3 ? free : byInitial.get(g)!, 3, word, recent, rng, noise);
    three.forEach((w) => used.add(w.word));
    return three;
  });
  return sounds.map((g, i) => {
    const close = (CLOSE_SOUNDS[g] ?? []).filter((c) => byInitial.has(c));
    const others = level === 3 ? close : initials.filter((k) => k !== g && !close.includes(k) && !(CLOSE_SOUNDS[k] ?? []).includes(g));
    // the sound of the odd picture: any of the allowed ones, as before, among those that still have a picture not shown lately
    const freshest = (k: string) => freshFirst(byInitial.get(k)!.filter((w) => !used.has(w.word)), word, recent, rng, noise)[0];
    const open = others.map((k) => ({ k, w: freshest(k) })).filter((o) => o.w);
    const best = open.length ? Math.max(...open.map((o) => ageOf(o.w!.word))) : 0;
    const choice = open.length ? pick(open.filter((o) => ageOf(o.w!.word) === best), rng) : null;
    const oddWord = choice ? choice.w! : freshFirst(byInitial.get(pick(others, rng))!, word, recent, rng, noise)[0];
    used.add(oddWord.word);
    const options = shuffle([...threes[i], oddWord], rng).map((w) => ({ word: w.word, picture: w.picture, initial: w.initial }));
    return { initial: g, options, odd: options.findIndex((o) => o.word === oddWord.word) };
  });
}

// ───────────────────────── Trasează litera ─────────────────────────

export const TRACE_ROUND = 5;

/** The items of a tracing session, for its memory: the letters, and the session in its order („=ABABA”). */
export const traceKeys = (letters: readonly string[]): string[] => [...letters, `=${letters.join('')}`];

/**
 * The letters of a tracing round: the chosen ones in turn (one chosen letter: five times that letter). The
 * adult chooses what is traced, so with up to five letters a round is always those letters: each new session
 * starts one letter further (A B A B A, then B A B A B), so every letter gets the extra turns in its turn.
 * With more than five, five of them, those not traced lately first.
 */
export function traceRound(chosen: readonly string[], seed: number, recent: Recent = NO_RECENT, size = TRACE_ROUND): string[] {
  const list = chosen.length ? [...chosen] : ['A'];
  if (list.length <= size) {
    const turns = list.map((_, start) => Array.from({ length: size }, (_, i) => list[(start + i) % list.length]));
    // the start not used for longest (none remembered: the first letter chosen)
    const since = (t: string[]) => {
      const at = recent.seen.indexOf(fingerprintOf(t));
      return at < 0 ? Infinity : at;
    };
    return turns.reduce((best, t) => (since(t) > since(best) ? t : best));
  }
  return unlike(seed, recent, traceKeys, (rng, noise) => pickFresh(list, size, (l) => l, recent, rng, noise));
}

const fingerprintOf = (letters: string[]) => fingerprint(traceKeys(letters));
