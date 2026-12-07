import type { PhonoWord } from '@/lib/worksheet/phonology';
import type { Level } from './catalog';
import { makeRng, pick, sample, shuffle, type Rng } from './rng';
import { GAME_WORDS } from './words';

/**
 * The rounds of the games, decided by a seed (the same seed, the same round). The words and pictures
 * are those of the phonological sheets (worksheet/phonology.ts), less the few whose picture a child
 * could name otherwise (games/words.ts): concrete nouns whose picture has one name, split into
 * syllables by hand after DOOM 3 and checked against the dictionaries — never computed here. Pure,
 * no DOM.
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

export function syllableRound(level: Level, seed: number, size = SYLLABLE_ROUND): SyllableItem[] {
  const rng = makeRng(seed);
  return sample(SYLLABLE_WORDS[level], size, rng).map((w) => ({ word: w.word, picture: w.picture, syllables: [...w.syllables], tiles: scramble(w.syllables, rng) }));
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

function letterSet(vowels: number, consonants: number, capitals: boolean, rng: Rng): { ch: string; vowel: boolean }[] {
  const v = Array.from({ length: vowels }, (_, i) => VOWELS[i % VOWELS.length]);
  const pool = shuffle(VOWELS, rng);
  const vs = v.map((_, i) => pool[i % pool.length]);
  const cs = Array.from({ length: consonants }, () => pick(CONSONANTS, rng));
  const all = [...vs.map((ch) => ({ ch, vowel: true })), ...cs.map((ch) => ({ ch, vowel: false }))];
  return all.map((l) => ({ ...l, ch: capitals && rng() < 0.5 ? l.ch.toUpperCase() : l.ch }));
}

/** The letters of a falling round, in the order they fall, each in a lane apart from the one before. */
export function vowelRound(level: Level, seed: number): FallingLetter[] {
  const rng = makeRng(seed);
  const s = VOWEL_LEVELS[level];
  // a vowel first, so the child starts with something to catch
  let set = shuffle(letterSet(s.vowels, s.letters - s.vowels, s.capitals, rng), rng);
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
export function vowelGrid(level: Level, seed: number): { ch: string; vowel: boolean }[] {
  const rng = makeRng(seed);
  const s = VOWEL_LEVELS[level];
  const vowels = Math.round(s.grid / 2);
  return shuffle(letterSet(vowels, s.grid - vowels, s.capitals, rng), rng);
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

export function oddRound(level: Level, seed: number, size = ODD_ROUND): OddItem[] {
  const rng = makeRng(seed);
  const initials = [...byInitial.keys()];
  // level 3 starts from the sounds that have a close one with pictures
  const groups = level === 3 ? ODD_GROUPS.filter((g) => (CLOSE_SOUNDS[g] ?? []).some((c) => byInitial.has(c))) : ODD_GROUPS;
  const order = shuffle(groups, rng);
  const items: OddItem[] = [];
  for (let i = 0; i < size; i++) {
    const g = order[i % order.length];
    const three = sample(byInitial.get(g)!, 3, rng);
    const close = (CLOSE_SOUNDS[g] ?? []).filter((c) => byInitial.has(c));
    const others = level === 3 ? close : initials.filter((k) => k !== g && !close.includes(k) && !(CLOSE_SOUNDS[k] ?? []).includes(g));
    const oddInitial = pick(others, rng);
    const oddWord = pick(byInitial.get(oddInitial)!, rng);
    const options = shuffle([...three, oddWord], rng).map((w) => ({ word: w.word, picture: w.picture, initial: w.initial }));
    items.push({ initial: g, options, odd: options.findIndex((o) => o.word === oddWord.word) });
  }
  return items;
}

// ───────────────────────── Trasează litera ─────────────────────────

export const TRACE_ROUND = 5;

/** The letters of a tracing round: the chosen ones in turn (one chosen letter: five times that letter). */
export function traceRound(chosen: readonly string[], seed: number, size = TRACE_ROUND): string[] {
  const list = chosen.length ? [...chosen] : ['A'];
  if (list.length <= size) {
    const out: string[] = [];
    for (let i = 0; i < size; i++) out.push(list[i % list.length]);
    return out;
  }
  return sample(list, size, makeRng(seed));
}
