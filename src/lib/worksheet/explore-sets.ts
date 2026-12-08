import { VARIANT_DEFAULT, currentVariant, vkey } from './variant';
import { rng, seedOf, shuffle } from './page-kit';
import {
  ALIVE_GRID, ALIVE_SETS, BABY_SETS, COVER_SETS, CYCLE_SETS, DAY_SAY, DAY_SET, EAT_SETS, FOOD_SETS, HABITAT_SETS, HOME_SETS, MAT_SETS, MELT_ROWS, MELT_ROWS_MORE,
  MOVE_SETS, RECYCLE_SAY, RECYCLE_SETS, SEASON_THINGS, SENSE_SETS, SPACE_DESCRIBE, SPACE_NAMES, SPACE_WHO, TAME_SETS, WARM_COLD, WATER_ROWS, WATER_ROWS_2, WATER_WHERE,
  WEAR_SETS, WEATHER, WEATHER_SAY,
  type ChoiceRow, type ChoiceSet, type CircleSet, type Cycle, type Season, type SentenceRow, type SentenceSet,
} from './explore';

/**
 * „Altă variantă” of the „Explorarea mediului” sheets (variant.ts): the first variant of every item is the set as it was
 * written (explore.ts); every other variant is drawn here, from the pools below, by a generator seeded with the item and
 * the variant. The draw keeps the rules of the set: the same choices, every choice the answer of some row and of no more
 * than half of them, no picture (or thing) twice on a page, the first row the example.
 *
 * The pools keep the rules written at the top of explore.ts, and these:
 * - a picture is in the pool of one answer only, and only where a child of 5–8 gives that answer without arguing
 *   (no fox or wolf in the habitat tables, no duck or goose among the domestic and wild animals, no sheep for „blană”);
 * - no picture of the shared list hints/picture-words.ts (no 🐓, no ✉️, the whale is 🐳, the sea is „marea”, never „valul”);
 * - a tag („#water”) marks the things that say the same: a page has one of them at most;
 * - „Cine ce mănâncă?”: each animal eats none of the other foods of its page (`eats`), so the page has one way to pair;
 * - the sentences are written for this app; the facts were checked one by one (what a plant needs, where an animal
 *   lives, what melts and what freezes, what the Moon and the Earth do).
 */

/** Picture, name, tag (things with the same tag never share a page). */
type P = readonly [string, string, string?];
/** Picture, sentence, tag. */
type S = readonly [string, string, string?];

const isFirst = (variant: number) => variant === VARIANT_DEFAULT;
const randOf = (base: string, variant: number) => rng(seedOf(vkey(base, variant)));

/** How many rows each choice gets: one at least, as even as the pools allow, never more than half of the rows. */
function spread(rand: () => number, total: number, caps: number[]): number[] {
  const max = Math.ceil(total / 2);
  const counts = caps.map(() => 1);
  for (let left = total - counts.length; left > 0; left--) {
    const room = counts.flatMap((c, i) => (c < Math.min(max, caps[i]) ? [i] : []));
    if (!room.length) throw new Error('explore-sets: the pools are too small');
    const low = Math.min(...room.map((i) => counts[i]));
    const tied = room.filter((i) => counts[i] === low);
    counts[tied[Math.floor(rand() * tied.length)]]++;
  }
  return counts;
}

/** The keys that may not repeat on a page: the picture, the name (or sentence), the tag. */
const keysOf = (picture: string, name: string, tag?: string) => [`p:${picture}`, `n:${name}`, ...(tag ? [`t:${tag}`] : [])];
/** How many rows a pool can give without repeating a name or a tag. */
const capOf = (pool: readonly (P | S)[]) => new Set(pool.map(([, n, t]) => t ?? n)).size;

/** `counts[c]` rows from the pool of choice c, no key twice, shuffled. */
function pickRows(rand: () => number, pools: readonly (readonly P[])[], counts: number[], used = new Set<string>()): ChoiceRow[] {
  const rows: ChoiceRow[] = [];
  // the pools in another order each time, so that no pool always has the first pick of the tags
  shuffle(pools.map((pool, c) => ({ pool, c })), rand).forEach(({ pool, c }) => {
    let k = 0;
    for (const [picture, name, tag] of shuffle(pool, rand)) {
      if (k === counts[c]) break;
      const keys = keysOf(picture, name, tag);
      if (keys.some((x) => used.has(x))) continue;
      keys.forEach((x) => used.add(x));
      rows.push({ picture, name, answer: c });
      k++;
    }
    if (k < counts[c]) throw new Error('explore-sets: not enough rows in a pool');
  });
  return shuffle(rows, rand);
}

/** Rows for a set drawn from its pools: as many rows as the first set, spread over the choices. */
function drawSet(base: string, variant: number, first: ChoiceSet, pools: readonly (readonly P[])[]): ChoiceSet {
  const rand = randOf(base, variant);
  const counts = spread(rand, first.rows.length, pools.map(capOf));
  return { ...first, rows: pickRows(rand, pools, counts) };
}

/** Sentence rows drawn from pools by answer (the sentence is the name, so it never repeats). */
function drawSentences(base: string, variant: number, first: SentenceSet, pools: readonly (readonly S[])[]): SentenceSet {
  const rand = randOf(base, variant);
  const counts = spread(rand, first.rows.length, pools.map(capOf));
  const rows = pickRows(rand, pools, counts).map((r): SentenceRow => ({ picture: r.picture, text: r.name, answer: r.answer }));
  return { ...first, rows };
}

// ───────────────────────── where they live, how they move, what covers them ─────────────────────────

/** home: ÎN PĂDURE, LA FERMĂ, ÎN APĂ. The wolf and the fox are the animals of the forest of the grădiniță theme. */
export const HOME_POOL: P[][] = [
  [['🐻', 'ursul'], ['🐿️', 'veverița'], ['🦔', 'ariciul'], ['🐗', 'mistrețul'], ['🦌', 'cerbul'], ['🦡', 'bursucul'], ['🐺', 'lupul'], ['🦊', 'vulpea']],
  [['🐄', 'vaca'], ['🐑', 'oaia'], ['🐔', 'găina'], ['🐖', 'porcul'], ['🐐', 'capra'], ['🐴', 'calul'], ['🦃', 'curcanul'], ['🐏', 'berbecul'], ['🐂', 'boul']],
  [['🐟', 'peștele'], ['🐠', 'peștele'], ['🐬', 'delfinul'], ['🐙', 'caracatița'], ['🐳', 'balena'], ['🦀', 'crabul'], ['🦈', 'rechinul'], ['🦞', 'racul'], ['🪼', 'meduza']],
];

/** move: ZBOARĂ, ÎNOATĂ, MERGE, SE TÂRĂȘTE (no animal that both walks and swims, climbs or jumps). */
export const MOVE_POOL: P[][] = [
  [['🦅', 'vulturul'], ['🐝', 'albina'], ['🦋', 'fluturele'], ['🦜', 'papagalul'], ['🦉', 'bufnița'], ['🐦', 'pasărea'], ['🪰', 'musca']],
  [['🐟', 'peștele'], ['🐠', 'peștele'], ['🐬', 'delfinul'], ['🐳', 'balena'], ['🦈', 'rechinul']],
  [['🦒', 'girafa'], ['🐎', 'calul'], ['🐘', 'elefantul'], ['🐈', 'pisica'], ['🦓', 'zebra'], ['🐫', 'cămila'], ['🐄', 'vaca'], ['🦏', 'rinocerul'], ['🐆', 'leopardul'], ['🐐', 'capra'], ['🐑', 'oaia']],
  [['🐍', 'șarpele'], ['🐌', 'melcul'], ['🐛', 'omida'], ['🪱', 'râma']],
];

/** cover: BLANĂ, PENE, SOLZI (the reptiles of the programme have scales; no shark, no tortoise). */
export const COVER_POOL: P[][] = [
  [
    ['🐻', 'ursul'], ['🐱', 'pisica'], ['🐇', 'iepurele'], ['🐕', 'câinele'], ['🦊', 'vulpea'], ['🐿️', 'veverița'], ['🦁', 'leul'], ['🐒', 'maimuța'], ['🐼', 'ursul panda'],
    ['🐺', 'lupul'], ['🐯', 'tigrul'], ['🐻‍❄️', 'ursul polar'], ['🐭', 'șoarecele'], ['🐨', 'koala'], ['🐆', 'leopardul'], ['🦡', 'bursucul'],
  ],
  [['🐔', 'găina'], ['🦉', 'bufnița'], ['🦆', 'rața'], ['🦜', 'papagalul'], ['🦅', 'vulturul'], ['🦢', 'lebăda'], ['🐧', 'pinguinul'], ['🦚', 'păunul'], ['🐦', 'pasărea'], ['🦃', 'curcanul'], ['🪿', 'gâsca']],
  [['🐟', 'peștele'], ['🐠', 'peștele'], ['🐍', 'șarpele'], ['🐊', 'crocodilul'], ['🦎', 'șopârla']],
];

/** tame: DOMESTIC, SĂLBATIC. */
export const TAME_POOL: P[][] = [
  [['🐄', 'vaca'], ['🐔', 'găina'], ['🐑', 'oaia'], ['🐎', 'calul'], ['🐖', 'porcul'], ['🐈', 'pisica'], ['🐐', 'capra'], ['🐕', 'câinele'], ['🦃', 'curcanul'], ['🐏', 'berbecul'], ['🐂', 'boul']],
  [
    ['🐻', 'ursul'], ['🐺', 'lupul'], ['🦊', 'vulpea'], ['🐿️', 'veverița'], ['🦁', 'leul'], ['🐘', 'elefantul'], ['🦒', 'girafa'], ['🦌', 'cerbul'], ['🐯', 'tigrul'], ['🦓', 'zebra'],
    ['🐊', 'crocodilul'], ['🦔', 'ariciul'], ['🐗', 'mistrețul'], ['🦡', 'bursucul'], ['🐒', 'maimuța'], ['🦏', 'rinocerul'], ['🦛', 'hipopotamul'], ['🦘', 'cangurul'], ['🐼', 'ursul panda'],
    ['🐨', 'koala'], ['🐆', 'leopardul'],
  ],
];

export function homeSet(n: number, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? HOME_SETS[n - 1] : drawSet(`home:${n}`, variant, HOME_SETS[n - 1], HOME_POOL);
}
export function moveSet(n: number, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? MOVE_SETS[n - 1] : drawSet(`move:${n}`, variant, MOVE_SETS[n - 1], MOVE_POOL);
}
export function coverSet(n: number, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? COVER_SETS[n - 1] : drawSet(`cover:${n}`, variant, COVER_SETS[n - 1], COVER_POOL);
}
export function tameSet(n: number, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? TAME_SETS[n - 1] : drawSet(`tame:${n}`, variant, TAME_SETS[n - 1], TAME_POOL);
}

// ───────────────────────── „Mediile de viață” (clasa a II-a) ─────────────────────────

type Place = 'BALTA' | 'PĂDUREA' | 'DELTA DUNĂRII' | 'MAREA NEAGRĂ' | 'DEȘERTUL' | 'POLUL NORD' | 'POLUL SUD';
const PLACE_SYMBOL: Record<Place, string> = { BALTA: '🪷', PĂDUREA: '🌲', 'DELTA DUNĂRII': '🪷', 'MAREA NEAGRĂ': '🌊', DEȘERTUL: '🏜️', 'POLUL NORD': '🧊', 'POLUL SUD': '🧊' };
/** The animals of each place. The pond and the delta share theirs: a table never has both. */
export const HABITAT_POOL: Record<Place, P[]> = {
  BALTA: [['🦢', 'lebăda'], ['🦆', 'rața sălbatică'], ['🐸', 'broasca']],
  PĂDUREA: [['🐻', 'ursul brun'], ['🐿️', 'veverița'], ['🦌', 'cerbul'], ['🦔', 'ariciul'], ['🐗', 'mistrețul'], ['🦡', 'bursucul']],
  'DELTA DUNĂRII': [['🦢', 'lebăda'], ['🦆', 'rața sălbatică'], ['🐸', 'broasca']],
  'MAREA NEAGRĂ': [['🐬', 'delfinul'], ['🦀', 'crabul'], ['🪼', 'meduza']],
  DEȘERTUL: [['🐫', 'cămila'], ['🦂', 'scorpionul']],
  'POLUL NORD': [['🐻‍❄️', 'ursul polar']],
  'POLUL SUD': [['🐧', 'pinguinul']],
};
/** Next to the delta (which has woods of its own, and wild boars), only the forest animals the delta has not. */
const FOREST_NEXT_TO_DELTA = ['ursul brun', 'veverița', 'cerbul'];
/** The tables: five places of the programme each, the pond never with the delta nor with the sea (as in the first three). */
export const HABITAT_TABLES: Place[][] = [
  ['PĂDUREA', 'DEȘERTUL', 'POLUL NORD', 'POLUL SUD', 'MAREA NEAGRĂ'],
  ['BALTA', 'PĂDUREA', 'DEȘERTUL', 'POLUL NORD', 'POLUL SUD'],
  ['DELTA DUNĂRII', 'PĂDUREA', 'MAREA NEAGRĂ', 'DEȘERTUL', 'POLUL SUD'],
  ['DELTA DUNĂRII', 'PĂDUREA', 'MAREA NEAGRĂ', 'DEȘERTUL', 'POLUL NORD'],
  ['DELTA DUNĂRII', 'PĂDUREA', 'MAREA NEAGRĂ', 'POLUL NORD', 'POLUL SUD'],
  ['DELTA DUNĂRII', 'PĂDUREA', 'DEȘERTUL', 'POLUL NORD', 'POLUL SUD'],
  ['DELTA DUNĂRII', 'MAREA NEAGRĂ', 'DEȘERTUL', 'POLUL NORD', 'POLUL SUD'],
];

export function habitatSet(n: number, variant = currentVariant()): ChoiceSet {
  const first = HABITAT_SETS[n - 1];
  if (isFirst(variant)) return first;
  const rand = randOf(`habitat:${n}`, variant);
  const places = HABITAT_TABLES[Math.floor(rand() * HABITAT_TABLES.length)];
  const delta = places.includes('DELTA DUNĂRII');
  const pools = places.map((p) => (p === 'PĂDUREA' && delta ? HABITAT_POOL[p].filter(([, name]) => FOREST_NEXT_TO_DELTA.includes(name)) : HABITAT_POOL[p]));
  const counts = spread(rand, first.rows.length, pools.map(capOf));
  return { ...first, choices: places.map((label) => ({ label, symbol: PLACE_SYMBOL[label] })), rows: pickRows(rand, pools, counts) };
}

// ───────────────────────── young animals; what they eat ─────────────────────────

/** Animal, its name, its young. The goose and the duck (both with a „boboc”), and the hen and the duck, never together. */
export const BABY_POOL: [string, string, string][] = [
  ['🐄', 'vaca', 'VIȚEL'], ['🐑', 'oaia', 'MIEL'], ['🐔', 'găina', 'PUI'], ['🐎', 'calul', 'MÂNZ'], ['🐐', 'capra', 'IED'], ['🐖', 'porcul', 'PURCEL'], ['🐕', 'câinele', 'CĂȚEL'],
  ['🐈', 'pisica', 'PISOI'], ['🦆', 'rața', 'RĂȚUȘCĂ'], ['🐇', 'iepurele', 'IEPURAȘ'], ['🪿', 'gâsca', 'BOBOC'], ['🐸', 'broasca', 'MORMOLOC'], ['🐻', 'ursul', 'URSULEȚ'],
];
const BABY_APART = [['rața', 'gâsca'], ['rața', 'găina']];

export function babySet(n: number, variant = currentVariant()): [string, string, string][] {
  if (isFirst(variant)) return BABY_SETS[n - 1];
  const rand = randOf(`baby:${n}`, variant);
  for (;;) {
    const set = shuffle(BABY_POOL, rand).slice(0, BABY_SETS[n - 1].length);
    const names = set.map((b) => b[1]);
    if (!BABY_APART.some(([a, b]) => names.includes(a) && names.includes(b))) return set;
  }
}

/** The foods, by what they are (two pictures of a flower are one food). */
const FOODS: Record<string, [string, string][]> = {
  carrot: [['🥕', 'morcovul']], honey: [['🍯', 'mierea']], bone: [['🦴', 'osul']], cheese: [['🧀', 'cașcavalul']], banana: [['🍌', 'banana']], corn: [['🌽', 'porumbul']],
  grain: [['🌾', 'grâul']], fly: [['🪰', 'musca']], mouse: [['🐁', 'șoarecele']], grass: [['🌿', 'iarba']], flower: [['🌼', 'floarea'], ['🌷', 'floarea']], fish: [['🐟', 'peștele']],
  bamboo: [['🎍', 'bambusul']], meat: [['🥩', 'carnea']], worm: [['🪱', 'râma']], leaves: [['🍃', 'frunzele']], nuts: [['🥜', 'alunele']], lettuce: [['🥬', 'salata']],
  apple: [['🍎', 'mărul']],
};
/** Animal, its name, the food it is paired with, everything of FOODS it eats (so that no other food of its page fits it). */
export const EAT_POOL: [string, string, string, string[]][] = [
  ['🐇', 'iepurele', 'carrot', ['carrot', 'grass', 'leaves', 'lettuce', 'apple']],
  ['🐻', 'ursul', 'honey', ['honey', 'fish', 'meat', 'nuts', 'apple', 'grass', 'worm', 'corn', 'grain', 'leaves', 'mouse', 'banana', 'flower', 'fly']],
  ['🐕', 'câinele', 'bone', ['bone', 'meat', 'fish', 'cheese']],
  // („mouse” too: the mouse is never on the page where it is the owl's food)
  ['🐭', 'șoarecele', 'cheese', ['cheese', 'corn', 'grain', 'nuts', 'apple', 'mouse']],
  ['🐒', 'maimuța', 'banana', ['banana', 'apple', 'leaves', 'nuts', 'fly', 'flower']],
  ['🐔', 'găina', 'corn', ['corn', 'grain', 'worm', 'grass', 'lettuce', 'fly']],
  ['🐸', 'broasca', 'fly', ['fly', 'worm']],
  ['🦉', 'bufnița', 'mouse', ['mouse', 'fly']],
  ['🐄', 'vaca', 'grass', ['grass', 'corn', 'grain', 'leaves', 'lettuce', 'carrot', 'apple']],
  ['🐝', 'albina', 'flower', ['flower', 'honey']],
  ['🐧', 'pinguinul', 'fish', ['fish']],
  ['🐼', 'ursul panda', 'bamboo', ['bamboo', 'leaves']],
  ['🦁', 'leul', 'meat', ['meat', 'bone']],
  ['🦭', 'foca', 'fish', ['fish']],
  ['🦋', 'fluturele', 'flower', ['flower']],
  ['🦒', 'girafa', 'leaves', ['leaves']],
  ['🐿️', 'veverița', 'nuts', ['nuts', 'apple', 'corn', 'grain']],
  ['🐈', 'pisica', 'fish', ['fish', 'mouse', 'meat']],
  ['🐌', 'melcul', 'lettuce', ['lettuce', 'leaves', 'grass', 'flower', 'carrot', 'apple']],
  ['🐛', 'omida', 'leaves', ['leaves', 'lettuce']],
  ['🐺', 'lupul', 'meat', ['meat', 'bone', 'mouse']],
  ['🐬', 'delfinul', 'fish', ['fish']],
  ['🐨', 'koala', 'leaves', ['leaves']],
  ['🐑', 'oaia', 'grass', ['grass', 'leaves', 'grain', 'corn', 'lettuce', 'carrot', 'apple']],
  ['🐦', 'pasărea', 'grain', ['grain', 'corn', 'worm', 'fly']],
  ['🐯', 'tigrul', 'meat', ['meat', 'bone']],
];

/** Six animals, each with its own food, and no animal that eats one of the other foods of the page. */
export function eatSet(n: number, variant = currentVariant()): [string, string, string, string][] {
  if (isFirst(variant)) return EAT_SETS[n - 1];
  const rand = randOf(`eat:${n}`, variant);
  const size = EAT_SETS[n - 1].length;
  for (;;) {
    const picked: (typeof EAT_POOL)[number][] = [];
    for (const a of shuffle(EAT_POOL, rand)) {
      if (picked.length === size) break;
      const fits = picked.every((b) => b[2] !== a[2] && !a[3].includes(b[2]) && !b[3].includes(a[2]));
      if (fits) picked.push(a);
    }
    if (picked.length < size) continue;
    return picked.map(([picture, name, food]) => {
      const [fp, fname] = FOODS[food][Math.floor(rand() * FOODS[food].length)];
      return [picture, name, fp, fname];
    });
  }
}

// ───────────────────────── matching sheets with one set of pairs: the order changes ─────────────────────────

/** The pairs of a matching sheet in another order (its rows and its pictures; the right column is shuffled by the page). */
export function shuffledPairs<T>(item: string, pairs: readonly T[], variant: number): T[] {
  return isFirst(variant) ? [...pairs] : shuffle(pairs, randOf(`${item}:rows`, variant));
}

/** weather:1 — the same six signs; the lightning and the snow have a second picture (⚡, ❄️). */
export function weatherPairs(variant = currentVariant()): [string, string][] {
  if (isFirst(variant)) return WEATHER;
  const rand = randOf('weather:1:pictures', variant);
  const other: Record<string, string> = { FULGER: '⚡', NINSOARE: '❄️' };
  return shuffledPairs('weather:1', WEATHER.map(([p, w]): [string, string] => [other[w] && rand() < 0.5 ? other[w] : p, w]), variant);
}

/** space:2 — the six pictures, the star drawn as ⭐ or 🌟. */
export function spacePairs(variant = currentVariant()): [string, string][] {
  if (isFirst(variant)) return SPACE_NAMES;
  const rand = randOf('space:2:pictures', variant);
  return shuffledPairs('space:2', SPACE_NAMES.map(([p, w]): [string, string] => [w === 'STEAUA' && rand() < 0.5 ? '🌟' : p, w]), variant);
}

// ───────────────────────── „Dacă …, atunci …” ─────────────────────────

interface WearOption { picture: string; name: string; /** „iei umbrela”: the help line, when this pair is the example. */ then: string }
interface WearWeather { picture: string; when: string; options: WearOption[] }
const opt = (picture: string, name: string, then: string): WearOption => ({ picture, name, then });

/** The weather of each set and what goes with it: a page has four weathers, each with one of its things. */
const WEAR_POOLS: { weathers: WearWeather[]; /** Weathers never on one page (the rain and the rain with sun). */ apart?: string[] }[] = [
  {
    weathers: [
      { picture: '🌧️', when: 'plouă', options: [opt('☂️', 'umbrela', 'iei umbrela')] },
      { picture: '☀️', when: 'e soare', options: [opt('🕶️', 'ochelarii de soare', 'îți pui ochelarii de soare'), opt('🧢', 'șapca', 'îți pui șapca'), opt('⛱️', 'umbrela de plajă', 'iei umbrela de plajă')] },
      { picture: '🌨️', when: 'ninge', options: [opt('🛷', 'sania', 'iei sania'), opt('🎿', 'schiurile', 'iei schiurile'), opt('🧤', 'mănușile', 'îți pui mănușile'), opt('🧣', 'fularul', 'îți pui fularul')] },
      { picture: '🌬️', when: 'bate vântul', options: [opt('🪁', 'zmeul', 'iei zmeul')] },
    ],
  },
  {
    weathers: [
      { picture: '🌧️', when: 'plouă', options: [opt('🥾', 'ghetele', 'îți pui ghetele'), opt('☂️', 'umbrela', 'iei umbrela')] },
      { picture: '☀️', when: 'e soare', options: [opt('🧢', 'șapca', 'îți pui șapca'), opt('🕶️', 'ochelarii de soare', 'îți pui ochelarii de soare')] },
      { picture: '🌨️', when: 'ninge', options: [opt('🎿', 'schiurile', 'iei schiurile'), opt('🧤', 'mănușile', 'îți pui mănușile'), opt('🧣', 'fularul', 'îți pui fularul'), opt('🧥', 'paltonul', 'îți pui paltonul'), opt('🛷', 'sania', 'iei sania')] },
      { picture: '🌩️', when: 'fulgeră', options: [opt('🏠', 'casa (stai înăuntru)', 'intri în casă')] },
    ],
  },
  {
    weathers: [
      { picture: '🌨️', when: 'ninge', options: [opt('⛄', 'omul de zăpadă', 'putem face un om de zăpadă'), opt('🛷', 'sania', 'mergem cu sania')] },
      { picture: '🌬️', when: 'bate vântul', options: [opt('🍂', 'frunzele care zboară', 'frunzele zboară prin aer'), opt('🪁', 'zmeul care se înalță', 'zmeul se înalță pe cer')] },
      { picture: '🌦️', when: 'plouă cu soare', options: [opt('🌈', 'curcubeul', 'apare curcubeul')] },
      { picture: '☀️', when: 'e foarte cald', options: [opt('⛱️', 'umbrela de plajă', 'stăm la umbră, sub umbrela de plajă'), opt('🏖️', 'plaja', 'mergem la plajă')] },
      { picture: '🌧️', when: 'plouă', options: [opt('🍄', 'ciupercile care răsar', 'în pădure răsar ciupercile')] },
      { picture: '🌩️', when: 'fulgeră', options: [opt('🏠', 'casa (stai înăuntru)', 'stăm în casă')] },
    ],
    apart: ['plouă', 'plouă cu soare'],
  },
];

export interface WearSet { title: string; instruction: string; help: string; pairs: [string, string, string, string][] }

/** wear:1–3 — four weathers (set 3 always with the snow of its title), each with one of its things; the help says the first pair. */
export function wearSet(n: number, variant = currentVariant()): WearSet {
  const first = WEAR_SETS[n - 1];
  if (isFirst(variant)) return first;
  const rand = randOf(`wear:${n}`, variant);
  const { weathers, apart } = WEAR_POOLS[n - 1];
  let picked: WearWeather[];
  do {
    const [must, ...rest] = weathers;
    picked = n === 3 ? [must, ...shuffle(rest, rand).slice(0, 3)] : weathers.slice(0, 4);
  } while (apart && apart.every((w) => picked.some((x) => x.when === w)));
  const rows = shuffle(picked, rand).map((w) => ({ w, o: w.options[Math.floor(rand() * w.options.length)] }));
  // set 2 keeps its help line, about the lightning that every page of it has
  const help = n === 2 ? first.help : `Dacă ${rows[0].w.when}, atunci ${rows[0].o.then}. Prima linie este exemplul.`;
  return { ...first, help, pairs: rows.map(({ w, o }) => [w.picture, w.when, o.picture, o.name]) };
}

// ───────────────────────── the seasons ─────────────────────────

/** More of what a child ties to one season, for the other variants (the first ones keep SEASON_THINGS). */
export const SEASON_MORE: Record<Season, [string, string][]> = {
  primavara: [],
  vara: [['🌻', 'floarea-soarelui'], ['⛱️', 'umbrela de plajă']],
  toamna: [],
  iarna: [['🎿', 'schiurile'], ['❄️', 'fulgul de nea'], ['🎅', 'Moș Crăciun']],
};
export const seasonPool = (s: Season, variant: number): [string, string][] => (isFirst(variant) ? SEASON_THINGS[s] : [...SEASON_THINGS[s], ...SEASON_MORE[s]]);

// ───────────────────────── weather, water ─────────────────────────

/** weather:2 — what you need when it is warm, when it is cold (no ice cream, no sunglasses: both go with the cold too). */
export const WARM_COLD_POOL: P[][] = [
  [['🩳', 'pantalonii scurți'], ['👙', 'costumul de baie'], ['⛱️', 'umbrela de plajă'], ['🧢', 'șapca']],
  [['🧤', 'mănușile'], ['🧣', 'fularul'], ['🛷', 'sania'], ['🧥', 'paltonul'], ['⛸️', 'patinele'], ['🎿', 'schiurile']],
];
export function warmColdRows(variant = currentVariant()): [string, string, 0 | 1][] {
  if (isFirst(variant)) return WARM_COLD;
  const rand = randOf('weather:2', variant);
  const counts = spread(rand, WARM_COLD.length, WARM_COLD_POOL.map(capOf));
  return pickRows(rand, WARM_COLD_POOL, counts).map((r) => [r.picture, r.name, r.answer as 0 | 1]);
}

/** weather:3 — PLOAIE, NINSOARE, VÂNT, FULGER. */
export const WEATHER_SAY_POOL: S[][] = [
  [
    ['☂️', 'Deschid umbrela ca să nu mă ud.'], ['🌈', 'După ea, apare curcubeul.'], ['🥾', 'Îmi pun cizmele și sar prin bălți.'], ['🍄', 'După ea, în pădure răsar ciupercile.'],
    ['🪟', 'Picăturile de apă bat în geam.'],
  ],
  [
    ['⛄', 'Totul este alb și facem un om de zăpadă.'], ['🛷', 'Mergem la săniuș.'], ['❄️', 'Fulgi albi cad încet din nori.', '#flakes'], ['🧤', 'Prindem fulgii albi pe mănuși.', '#flakes'],
    ['🎿', 'Pârtia s-a acoperit cu un strat alb și pufos.'],
  ],
  [
    ['🪁', 'Zmeul se înalță sus, pe cer.'], ['🍂', 'Frunzele zboară prin aer.'], ['⛵', 'Pânza bărcii se umflă și barca pornește.'], ['🌳', 'Crengile copacilor se îndoaie și foșnesc.'],
    ['🧢', 'Șapca mi-a zburat de pe cap.'],
  ],
  [['🏠', 'Pe cer apare o lumină puternică, apoi se aude tunetul.'], ['🌩️', 'O linie de lumină strălucitoare taie cerul întunecat.'], ['⚡', 'Lumina lui se vede înaintea tunetului.']],
];
export function weatherSay(variant = currentVariant()): SentenceSet {
  return isFirst(variant) ? WEATHER_SAY : drawSentences('weather:3', variant, WEATHER_SAY, WEATHER_SAY_POOL);
}

/** water:1, water:3 — SOLIDĂ, LICHIDĂ (only plainly ice or snow, or plainly liquid). */
export const WATER_STATE_POOL: P[][] = [
  [['🧊', 'gheața'], ['⛄', 'omul de zăpadă'], ['❄️', 'fulgul de nea'], ['🏔️', 'zăpada de pe munte'], ['🌨️', 'ninsoarea']],
  [
    ['💧', 'picătura de apă'], ['🌊', 'apa mării'], ['🌧️', 'ploaia', '#rain'], ['☔', 'picăturile de ploaie', '#rain'], ['🚿', 'apa de la duș'], ['⛲', 'apa din fântână'], ['🏞️', 'apa râului'],
    ['🪣', 'apa din găleată'], ['🚰', 'apa de la robinet'],
  ],
];
export function waterRows(n: 1 | 3, variant = currentVariant()): [string, string, 0 | 1][] {
  const first = n === 1 ? WATER_ROWS : WATER_ROWS_2;
  if (isFirst(variant)) return first;
  const rand = randOf(`water:${n}`, variant);
  const counts = spread(rand, first.length, WATER_STATE_POOL.map(capOf));
  return pickRows(rand, WATER_STATE_POOL, counts).map((r) => [r.picture, r.name, r.answer as 0 | 1]);
}

/** melt:1–3 — SE TOPEȘTE, ÎNGHEAȚĂ, FIERBE, SE EVAPORĂ. */
export const MELT_POOL: S[][] = [
  [
    ['🧊', 'Cubul de gheață stă la soare.'], ['⛄', 'Omul de zăpadă stă la soare, primăvara.'], ['❄️', 'Fulgul de nea cade în palma caldă.'], ['🧊', 'Gheața din pahar stă pe masă, în cameră.'],
    ['⛄', 'Bulgărele de zăpadă stă în casă.'], ['🧊', 'Cubul de gheață stă în ceaiul fierbinte.'], ['🏔️', 'Zăpada de pe munte stă la soare, primăvara.'], ['🧤', 'Zăpada de pe mănuși stă lângă calorifer.'],
  ],
  [
    ['🪣', 'Apa din găleată stă afară, în ger.'], ['🏞️', 'Apa lacului stă în ger, iarna.'], ['💧', 'Apa de pe trotuar stă în ger, peste noapte.'], ['🧊', 'Apa din tăvița pentru cuburi stă în congelator.'],
    ['⛲', 'Apa din fântâna arteziană stă în ger, mai multe zile.'], ['🧦', 'Șosetele ude stau afară, în ger.', '#socks'],
  ],
  [
    ['🫖', 'Apa din ceainic stă mult pe foc.'], ['🍲', 'Apa din oală stă mult pe foc.'], ['🫖', 'Apa pentru ceai stă pe aragazul aprins.'], ['🫖', 'Apa din ibric se încălzește mult pe aragaz.'],
    ['🥚', 'Apa în care punem ouăle stă mult pe aragazul aprins.'], ['🍲', 'Apa pentru mămăligă stă mult pe foc.'],
  ],
  [
    ['👕', 'Tricoul ud stă la soare.'], ['💧', 'Balta de pe stradă stă la soare, vara.', '#puddle'], ['🧦', 'Șosetele ude stau pe calorifer.', '#socks'], ['🌧️', 'Apa de pe asfalt stă la soare, după ploaie.'],
    ['👕', 'Rufele ude stau pe sârmă, în vânt.', '#laundry'], ['🏞️', 'Apa din baltă stă la soare, toată vara.', '#puddle'], ['👗', 'Rochia udă stă la uscat, pe balcon, la soare.'],
    ['🧽', 'Buretele ud stă pe pervaz, la soare.'], ['🧺', 'Rufele spălate stau întinse la soare.', '#laundry'],
  ],
];
export function meltRowsOf(n: number, variant = currentVariant()): [string, string, number][] {
  const first = n === 1 ? MELT_ROWS : MELT_ROWS_MORE[n - 2];
  if (isFirst(variant)) return first;
  const rand = randOf(`melt:${n}`, variant);
  const counts = spread(rand, first.length, MELT_POOL.map(capOf));
  return pickRows(rand, MELT_POOL, counts).map((r) => [r.picture, r.name, r.answer]);
}

// ───────────────────────── the senses ─────────────────────────

/** senses:2 — VĂZ, AUZ, MIROS, GUST, PIPĂIT. */
export const SENSE_SAY_POOL: S[][] = [
  [['🌈', 'Culorile curcubeului'], ['📺', 'Desenele de la televizor'], ['📖', 'Pozele din carte'], ['⭐', 'Stelele de pe cer'], ['🚦', 'Culorile semaforului'], ['🦋', 'Aripile colorate ale fluturelui']],
  [['🔔', 'Sunetul clopoțelului'], ['🎸', 'Cântecul chitarei'], ['🥁', 'Bătăile tobei'], ['🎺', 'Sunetul trompetei'], ['🐦', 'Ciripitul păsărelei'], ['🐕', 'Lătratul câinelui'], ['🌩️', 'Bubuitul tunetului']],
  [['🌹', 'Parfumul trandafirului'], ['🍞', 'Mirosul pâinii calde'], ['🧼', 'Săpunul parfumat'], ['🧄', 'Usturoiul care miroase puternic'], ['🌸', 'Florile parfumate de cireș']],
  [['🍋', 'Lămâia acră'], ['🍯', 'Mierea dulce', '#sweet'], ['🍬', 'Bomboana dulce', '#sweet'], ['🧀', 'Brânza sărată'], ['🍏', 'Mărul acrișor'], ['🍰', 'Prăjitura dulce', '#sweet']],
  [['🧊', 'Gheața rece'], ['🧸', 'Blana moale a ursulețului', '#soft'], ['🪨', 'Piatra tare'], ['🌵', 'Ghimpii cactusului, care înțeapă', '#prick'], ['🧽', 'Buretele moale', '#soft'], ['🧶', 'Ghemul de lână pufoasă'], ['🦔', 'Țepii ariciului', '#prick']],
];
/** senses:3 — OCHII, URECHILE, NASUL, LIMBA, PIELEA. */
export const SENSE_ORGAN_POOL: S[][] = [
  [['📺', 'Văd desenele animate cu …'], ['🌈', 'Văd culorile curcubeului cu …'], ['📖', 'Mă uit la pozele din carte cu …'], ['⭐', 'Privesc stelele de pe cer cu …'], ['🦋', 'Văd fluturele colorat cu …']],
  [['🎺', 'Aud trompeta cu …'], ['🌩️', 'Aud tunetul cu …'], ['🔔', 'Aud clopoțelul cu …'], ['🥁', 'Aud toba cu …'], ['🐦', 'Aud ciripitul păsării cu …'], ['🎸', 'Ascult chitara cu …']],
  [['🌷', 'Simt mirosul florii cu …'], ['🍞', 'Simt mirosul pâinii calde cu …'], ['🧼', 'Simt parfumul săpunului cu …'], ['🌹', 'Miros trandafirul cu …']],
  [['🍎', 'Simt gustul mărului cu …'], ['🍋', 'Simt gustul acru al lămâii cu …'], ['🍯', 'Simt că mierea este dulce cu …'], ['🧀', 'Simt că brânza este sărată cu …'], ['🍓', 'Simt gustul căpșunii cu …']],
  [
    ['🚿', 'Simt că apa este caldă cu …'], ['🧊', 'Simt că gheața este rece cu …'], ['🧸', 'Simt că ursulețul este moale cu …', '#soft'], ['🌵', 'Simt că ghimpii cactusului înțeapă cu …'],
    ['🪨', 'Simt că piatra este tare cu …'], ['🧽', 'Simt că buretele este moale cu …', '#soft'],
  ],
];
export function senseSay(n: 2 | 3, variant = currentVariant()): SentenceSet {
  const first = SENSE_SETS[n - 2];
  return isFirst(variant) ? first : drawSentences(`senses:${n}`, variant, first, n === 2 ? SENSE_SAY_POOL : SENSE_ORGAN_POOL);
}

// ───────────────────────── living things; healthy food; materials; recycling ─────────────────────────

/** alive:2 — VIU, NU ESTE VIU (what moves or looks like a person is there on purpose: the cloud, the robot, the snowman). */
export const ALIVE_POOL: P[][] = [
  [
    ['👧', 'fetița'], ['👦', 'băiatul'], ['👵', 'bunica'], ['🐱', 'pisica'], ['🐕', 'câinele'], ['🐌', 'melcul'], ['🐟', 'peștele'], ['🦋', 'fluturele'], ['🐦', 'pasărea'], ['🐜', 'furnica'],
    ['🐢', 'țestoasa'], ['🌻', 'floarea-soarelui'], ['🌳', 'copacul'], ['🌷', 'laleaua'], ['🌵', 'cactusul'], ['🍄', 'ciuperca'],
  ],
  [
    ['🤖', 'robotul'], ['☁️', 'norul'], ['🚲', 'bicicleta'], ['🌙', 'luna'], ['🪨', 'piatra'], ['🚗', 'mașina'], ['⚽', 'mingea'], ['🪑', 'scaunul'], ['📕', 'cartea'], ['🧸', 'ursulețul de pluș'],
    ['✏️', 'creionul'], ['🎈', 'balonul'], ['🪁', 'zmeul'], ['🚂', 'trenul'], ['⛄', 'omul de zăpadă'], ['🎒', 'ghiozdanul'],
  ],
];
/** alive:3 — ARE NEVOIE, NU ARE NEVOIE (water, light, air, soil: the four a plant needs, the water drawn as a drop or as rain). */
export const PLANT_NEEDS_POOL: P[][] = [
  [['💧', 'apa', '#water'], ['🌧️', 'ploaia', '#water'], ['☀️', 'lumina soarelui'], ['🌬️', 'aerul'], ['🪴', 'pământul din ghiveci']],
  [
    ['🍫', 'ciocolata'], ['📺', 'televizorul'], ['🧸', 'ursulețul de pluș'], ['📱', 'telefonul'], ['🍭', 'acadeaua'], ['⚽', 'mingea'], ['🎈', 'balonul'], ['🚗', 'mașina'], ['🎒', 'ghiozdanul'],
    ['🥤', 'sucul acidulat'], ['🎸', 'chitara'], ['👞', 'pantoful'], ['🪁', 'zmeul'],
  ],
];
export function aliveSet(n: 2 | 3, variant = currentVariant()): ChoiceSet {
  const first = ALIVE_SETS[n - 2];
  return isFirst(variant) ? first : drawSet(`alive:${n}`, variant, first, n === 2 ? ALIVE_POOL : PLANT_NEEDS_POOL);
}

export const FOOD_POOLS: P[][][] = [
  [
    [
      ['🍎', 'mărul', '#apple'], ['🍏', 'mărul verde', '#apple'], ['🥕', 'morcovul'], ['🥦', 'broccoli'], ['🥛', 'laptele'], ['🍌', 'banana'], ['🍐', 'para'], ['🍅', 'roșia'], ['🥒', 'castravetele'],
      ['🥬', 'salata'], ['🍇', 'strugurii'], ['🍓', 'căpșunile'], ['🫑', 'ardeiul'], ['💧', 'apa'],
    ],
    [['🍭', 'acadeaua'], ['🍟', 'cartofii prăjiți'], ['🍩', 'gogoașa'], ['🥤', 'sucul acidulat'], ['🍬', 'bomboana'], ['🍫', 'ciocolata'], ['🍰', 'prăjitura'], ['🎂', 'tortul'], ['🍦', 'înghețata']],
  ],
  [
    [['🪥', 'periuța de dinți'], ['🍎', 'mărul'], ['🥛', 'laptele'], ['🧀', 'cașcavalul'], ['🥕', 'morcovul'], ['💧', 'apa'], ['🥒', 'castravetele'], ['🥦', 'broccoli']],
    [['🍭', 'acadeaua'], ['🍬', 'bomboana'], ['🥤', 'sucul acidulat'], ['🍫', 'ciocolata'], ['🍩', 'gogoașa'], ['🍰', 'prăjitura'], ['🎂', 'tortul'], ['🍦', 'înghețata']],
  ],
  [
    [
      ['🍎', 'mărul'], ['🥕', 'morcovul'], ['🍌', 'banana'], ['🍐', 'para'], ['🍅', 'roșia'], ['🥒', 'castravetele'], ['🥦', 'broccoli'], ['🍇', 'strugurii'], ['🍓', 'căpșunile'], ['🫑', 'ardeiul'],
      ['🥬', 'salata'], ['🍆', 'vânăta'], ['🍒', 'cireșele'], ['🍑', 'piersica'], ['🍉', 'pepenele'], ['🍍', 'ananasul'],
    ],
    [['🧀', 'cașcavalul'], ['🥛', 'laptele']],
    [['🍗', 'pulpa de pui'], ['🐟', 'peștele'], ['🥩', 'carnea']],
    [['🍞', 'pâinea'], ['🍚', 'orezul'], ['🌾', 'grâul']],
  ],
];
export function foodSet(n: number, variant = currentVariant()): ChoiceSet {
  const first = FOOD_SETS[n - 1];
  return isFirst(variant) ? first : drawSet(`food:${n}`, variant, first, FOOD_POOLS[n - 1]);
}

/** mat — LEMN, METAL, PLASTIC, STICLĂ: things of one material only (no needle with its thread, no bucket that can be either). */
export const MAT_POOL: P[][] = [
  [['🪑', 'scaunul'], ['✏️', 'creionul'], ['🚪', 'ușa'], ['🪵', 'bușteanul'], ['🎻', 'vioara'], ['🛷', 'sania']],
  [['🔑', 'cheia'], ['🥄', 'lingura'], ['🪙', 'moneda'], ['📎', 'agrafa'], ['🔔', 'clopotul'], ['🥫', 'conserva'], ['⚓', 'ancora'], ['🔒', 'lacătul'], ['🧲', 'magnetul']],
  [['🪥', 'periuța de dinți'], ['🪮', 'pieptenele'], ['🧴', 'flaconul'], ['🥏', 'discul zburător'], ['🪀', 'jucăria yo-yo'], ['🎲', 'zarul']],
  [['🫙', 'borcanul'], ['💡', 'becul'], ['🥛', 'paharul'], ['🧪', 'eprubeta'], ['🍾', 'sticla'], ['🔮', 'globul de sticlă']],
];
export function matSet(n: number, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? MAT_SETS[n - 1] : drawSet(`mat:${n}`, variant, MAT_SETS[n - 1], MAT_POOL);
}

/** recycle:1–2 — the yellow (plastic, metal), blue (paper) and green (glass) bins, and the compost (no envelope: „plic”). */
const RECYCLE_BINS: P[][] = [
  [['🪣', 'găleata de plastic'], ['🥫', 'conserva'], ['🧴', 'flaconul']],
  [['📰', 'ziarul'], ['📦', 'cutia de carton'], ['📄', 'foaia de hârtie'], ['📕', 'cartea veche'], ['🗂️', 'dosarul de carton']],
  [['🍾', 'sticla'], ['🫙', 'borcanul']],
];
export const RECYCLE_POOLS: P[][][] = [RECYCLE_BINS, [...RECYCLE_BINS, [['🍂', 'frunzele uscate'], ['🥬', 'frunzele de salată'], ['🌿', 'crenguța verde']]]];
export function recycleSet(n: 1 | 2, variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? RECYCLE_SETS[n - 1] : drawSet(`recycle:${n}`, variant, RECYCLE_SETS[n - 1], RECYCLE_POOLS[n - 1]);
}

/** recycle:3 — E BINE, NU E BINE; a good and a bad deed of one kind (the tap, the light …) never on one page. */
export const RECYCLE_SAY_POOL: S[][] = [
  [
    ['🚮', 'Arunc ambalajul la coș.', '#bin'], ['💡', 'Sting lumina când ies din cameră.', '#light'], ['♻️', 'Duc sticlele goale la reciclare.', '#bottles'], ['🌷', 'Ud florile din grădină.', '#flowers'],
    ['🌱', 'Plantez un copac împreună cu familia.', '#tree'], ['🚲', 'Merg pe jos sau cu bicicleta când drumul este scurt.', '#walk'], ['🚰', 'Închid robinetul cât mă spăl pe dinți.', '#tap'],
    ['📄', 'Scriu și desenez pe ambele fețe ale foii.', '#paper'], ['🐦', 'Iarna, pun semințe în căsuța păsărelelor.', '#birds'], ['📦', 'Folosesc din nou cutiile de carton.', '#boxes'],
    ['🧺', 'Merg la piață cu coșul, nu cu pungi de plastic.', '#bags'],
  ],
  [
    ['🚿', 'Las apa să curgă cât mă spăl pe dinți.', '#tap'], ['🌳', 'Rup crengile copacilor.', '#tree'], ['🌲', 'Las gunoaie în pădure.', '#bin'], ['🪺', 'Iau ouăle din cuibul păsărilor.', '#birds'],
    ['🌹', 'Rup florile din parc.', '#flowers'], ['📺', 'Las televizorul pornit când nu mă uit la el.', '#light'], ['🦋', 'Prind fluturi și îi țin închiși într-un borcan.', '#insects'],
    ['🏖️', 'Las sticla goală pe plajă.', '#bottles'], ['🍬', 'Arunc hârtia de la bomboană pe stradă.', '#bin'], ['🐿️', 'Alerg după veverițele din parc ca să le sperii.', '#animals'],
  ],
];
export function recycleSay(variant = currentVariant()): SentenceSet {
  return isFirst(variant) ? RECYCLE_SAY : drawSentences('recycle:3', variant, RECYCLE_SAY, RECYCLE_SAY_POOL);
}

// ───────────────────────── day and night, the Sun, the Earth, the Moon ─────────────────────────

/** day:1 — ZIUA, NOAPTEA (the Moon „seen best at night”; the butterfly and the bee fly by day). */
export const DAY_POOL: P[][] = [
  [['☀️', 'soarele'], ['🌈', 'curcubeul'], ['🕶️', 'ochelarii de soare'], ['⛱️', 'umbrela de plajă'], ['🦋', 'fluturele'], ['🐝', 'albina']],
  [['🌙', 'luna'], ['🦉', 'bufnița'], ['⭐', 'steaua'], ['🦇', 'liliacul'], ['🔦', 'lanterna']],
];
export function daySet(variant = currentVariant()): ChoiceSet {
  return isFirst(variant) ? DAY_SET : drawSet('day:1', variant, DAY_SET, DAY_POOL);
}

/** day:2 — DIMINEAȚA, LA PRÂNZ, SEARA, NOAPTEA; day:3 — DA, NU (a true and a false sentence of one topic never on one page). */
export const DAY_SAY_POOLS: S[][][] = [
  [
    [['🌅', 'Soarele răsare.', '#sunrise'], ['🥣', 'Mănânc micul dejun.'], ['👕', 'Mă trezesc și mă îmbrac.'], ['🎒', 'Plec la grădiniță sau la școală.'], ['🐦', 'Păsările încep să cânte, iar soarele abia a răsărit.', '#sunrise']],
    [['☀️', 'Soarele este sus pe cer.', '#noon'], ['🍲', 'Mănânc masa de prânz.'], ['⛱️', 'Soarele arde cel mai tare, la mijlocul zilei.', '#noon']],
    [['🌇', 'Soarele apune.'], ['📖', 'Ascult o poveste înainte de culcare.', '#bed'], ['🪥', 'Mă spăl pe dinți înainte de culcare.', '#bed'], ['🍞', 'Luăm cina împreună, toată familia.']],
    [['🌙', 'Pe cer se văd luna și stelele.', '#stars'], ['🛏️', 'Toată lumea doarme adânc.'], ['🦉', 'Bufnița vânează, iar copiii dorm.'], ['⭐', 'Afară este întuneric și strălucesc stelele.', '#stars'], ['🦇', 'Liliecii zboară prin întuneric.']],
  ],
  [
    [
      ['🌍', 'Pământul se învârte în jurul axei sale.', '#axis'], ['🌍', 'Când la noi este zi, în altă parte a Pământului este noapte.', '#where'],
      ['🕒', 'O zi și o noapte durează împreună 24 de ore.', '#hours'], ['☀️', 'Soarele luminează mereu o jumătate a Pământului.', '#sun'],
      ['🦉', 'Unele animale dorm ziua și sunt active noaptea.', '#animals'], ['⭐', 'Ziua, stelele sunt tot pe cer, dar nu le vedem.', '#stars'],
      ['🕒', 'Vara, zilele sunt mai lungi decât nopțile.', '#season'], ['🌙', 'Luna nu are lumina ei: o luminează Soarele.', '#moon'],
      ['🌅', 'Soarele răsare dimineața și apune seara.', '#rise'],
    ],
    [
      ['☀️', 'Noaptea, Soarele se stinge.', '#sun'], ['🌙', 'Luna luminează mai puternic decât Soarele.', '#moon'], ['🌅', 'Soarele răsare seara și apune dimineața.', '#rise'],
      ['🌍', 'Pământul stă pe loc și nu se învârte deloc.', '#axis'], ['🕒', 'O zi și o noapte durează împreună 12 ore.', '#hours'],
      ['🌍', 'Pe tot Pământul este zi în același timp.', '#where'], ['🕒', 'Iarna, nopțile sunt mai scurte decât zilele.', '#season'], ['🦉', 'Toate animalele dorm noaptea.', '#animals'],
    ],
  ],
];
export function daySay(n: 2 | 3, variant = currentVariant()): SentenceSet {
  const first = DAY_SAY[n - 2];
  return isFirst(variant) ? first : drawSentences(`day:${n}`, variant, first, DAY_SAY_POOLS[n - 2]);
}

/** space:1 — a sentence, its word, a wrong word (the two printed in either order), a tag. */
export const SPACE_DESCRIBE_POOL: [string, string, [string, string], string][] = [
  ['☀️', 'Soarele este …', ['FIERBINTE', 'RECE'], '#hot'], ['🌍', 'Pământul are forma unei …', ['MINGI', 'CUTII'], '#shape'], ['🌙', 'Luna se vede cel mai bine …', ['NOAPTEA', 'ZIUA'], '#night'],
  ['⭐', 'Stelele sunt foarte …', ['DEPARTE', 'APROAPE'], '#far'], ['🌍', 'Noi trăim pe …', ['PĂMÂNT', 'LUNĂ'], '#live'], ['☀️', 'Soarele ne dă lumină și …', ['CĂLDURĂ', 'FRIG'], '#warm'],
  ['🌙', 'Luna este mai … decât Pământul.', ['MICĂ', 'MARE'], '#moonsize'], ['☀️', 'Soarele este mai … decât Pământul.', ['MARE', 'MIC'], '#sunsize'],
  ['🌍', 'Pământul se învârte în jurul …', ['SOARELUI', 'LUNII'], '#orbit'], ['🚀', 'Astronauții zboară în spațiu cu …', ['RACHETA', 'BICICLETA'], '#rocket'],
  ['☀️', 'Ziua, cerul este luminat de …', ['SOARE', 'LUNĂ'], '#day'], ['🌍', 'Pământul este o …', ['PLANETĂ', 'STEA'], '#kind'], ['☀️', 'Soarele este o …', ['STEA', 'PLANETĂ'], '#kind'],
  ['🌍', 'Pe Pământ sunt mări, munți și …', ['PĂDURI', 'STELE'], '#earth'],
];
export function spaceDescribe(variant = currentVariant()): SentenceSet {
  if (isFirst(variant)) return SPACE_DESCRIBE;
  const rand = randOf('space:1', variant);
  for (;;) {
    const used = new Set<string>();
    const rows: SentenceRow[] = [];
    for (const [picture, text, [right, wrong], tag] of shuffle(SPACE_DESCRIBE_POOL, rand)) {
      if (rows.length === SPACE_DESCRIBE.rows.length || used.has(tag)) continue;
      used.add(tag);
      const swap = rand() < 0.5;
      rows.push({ picture, text, answer: swap ? 1 : 0, options: swap ? [wrong, right] : [right, wrong] });
    }
    const left = rows.filter((r) => r.answer === 0).length;
    if (left >= 2 && left <= rows.length - 2) return { ...SPACE_DESCRIBE, rows };
  }
}

/** space:3 — SOARELE, PĂMÂNTUL, LUNA; no picture is one of the three. */
export const SPACE_WHO_POOL: S[][] = [
  [
    ['🔥', 'Este o stea fierbinte.'], ['🌻', 'Ne dă lumină și căldură.', '#light'], ['🪐', 'Planetele se învârt în jurul său.'], ['🌅', 'Răsare dimineața și apune seara.'],
    ['🕶️', 'Nu ne uităm niciodată direct la el.'], ['🌱', 'Plantele au nevoie de lumina lui ca să crească.', '#light'],
  ],
  [['🏠', 'Este planeta pe care trăim.'], ['🌊', 'Are mări, oceane și uscat.'], ['🌳', 'Pe el cresc plante și trăiesc animale și oameni.'], ['🗺️', 'Harta arată o parte din suprafața lui.'], ['🎂', 'Face un ocol în jurul Soarelui într-un an.']],
  [
    ['🦉', 'Se vede pe cer mai ales noaptea.'], ['🚀', 'Acolo au ajuns astronauții cu racheta.', '#astronauts'], ['👣', 'Pe ea au rămas urmele pașilor astronauților.', '#astronauts'],
    ['🪨', 'Are cratere și nu are aer.'], ['🏃', 'Pe ea, un om ar sări mult mai sus decât pe Pământ.'],
  ],
];
export function spaceWho(variant = currentVariant()): SentenceSet {
  return isFirst(variant) ? SPACE_WHO : drawSentences('space:3', variant, SPACE_WHO, SPACE_WHO_POOL);
}

// ───────────────────────── grids to circle in ─────────────────────────

/** water:2 — where there is water (snow and ice too); alive:1 — the child always among the living, one thing that only looks alive. */
export const WATER_WHERE_POOL: [P[], P[]] = [
  [['🌊', 'marea'], ['🌧️', 'ploaia'], ['🏞️', 'râul'], ['⛄', 'omul de zăpadă'], ['🧊', 'gheața'], ['⛲', 'fântâna arteziană'], ['💧', 'picătura de apă'], ['🚿', 'dușul'], ['❄️', 'fulgul de nea'], ['🌨️', 'ninsoarea'], ['🏔️', 'zăpada de pe munte']],
  [['🔥', 'focul'], ['🪨', 'piatra'], ['📕', 'cartea'], ['🧱', 'cărămida'], ['🔑', 'cheia'], ['🪑', 'scaunul'], ['⚽', 'mingea'], ['🚗', 'mașina'], ['✏️', 'creionul'], ['🎈', 'balonul'], ['🧸', 'ursulețul de pluș'], ['🪙', 'moneda'], ['📎', 'agrafa']],
];
export const ALIVE_GRID_POOL: [P[], P[]] = [
  [['🐕', 'câinele'], ['🌳', 'copacul'], ['🐟', 'peștele'], ['🦋', 'fluturele'], ['🌷', 'laleaua'], ['🐱', 'pisica'], ['🐌', 'melcul'], ['🌻', 'floarea-soarelui'], ['🐦', 'pasărea'], ['🐜', 'furnica'], ['🌵', 'cactusul'], ['🐢', 'țestoasa'], ['🐝', 'albina'], ['🌱', 'planta']],
  [['🪨', 'piatra'], ['🚗', 'mașina'], ['⚽', 'mingea'], ['🪑', 'scaunul'], ['📕', 'cartea'], ['☁️', 'norul'], ['🚲', 'bicicleta'], ['🌙', 'luna'], ['🎈', 'balonul'], ['✏️', 'creionul'], ['🏠', 'casa'], ['🚂', 'trenul'], ['🪁', 'zmeul']],
];
const LOOKS_ALIVE: [string, string][] = [['🧸', 'ursulețul de pluș'], ['🤖', 'robotul'], ['⛄', 'omul de zăpadă']];

/** The twelve pictures of a grid, six to circle, in the order of the set (the page shuffles them). */
export function circleSetOf(item: 'water:2' | 'alive:1', variant = currentVariant()): CircleSet {
  const first = item === 'water:2' ? WATER_WHERE : ALIVE_GRID;
  if (isFirst(variant)) return first;
  const rand = randOf(item, variant);
  const half = first.pictures.length / 2;
  if (item === 'water:2') {
    const [yes, no] = WATER_WHERE_POOL;
    return { ...first, pictures: [...shuffle(yes, rand).slice(0, half).map(([p, n]) => [p, n, true] as [string, string, boolean]), ...shuffle(no, rand).slice(0, half).map(([p, n]) => [p, n, false] as [string, string, boolean])] };
  }
  const [yes, no] = ALIVE_GRID_POOL;
  const looks = LOOKS_ALIVE[Math.floor(rand() * LOOKS_ALIVE.length)];
  return {
    ...first,
    pictures: [
      ['🧒', 'copilul', true], ...shuffle(yes, rand).slice(0, half - 1).map(([p, n]) => [p, n, true] as [string, string, boolean]),
      [looks[0], looks[1], false], ...shuffle(no, rand).slice(0, half - 1).map(([p, n]) => [p, n, false] as [string, string, boolean]),
    ],
  };
}

// ───────────────────────── „Cum cresc?”, „Ce urmează?” ─────────────────────────

/** A life or a change in four stages, and its group: a page has one of each group (one plant, one bird, one with the Sun). */
interface CycleOf { cycle: Cycle; group: string; /** Not a growing thing: what „Ce urmează?” needs at least one of. */ change?: boolean }
const [C1, C2, C3] = CYCLE_SETS;
export const CYCLE_POOL: CycleOf[] = [
  { cycle: C1[0], group: 'bird' }, { cycle: C1[1], group: 'butterfly' }, { cycle: C1[2], group: 'plant' },
  { cycle: C2[0], group: 'frog' }, { cycle: C2[1], group: 'human' }, { cycle: C2[2], group: 'bird' },
  { cycle: C3[0], group: 'plant' }, { cycle: C3[1], group: 'sun', change: true }, { cycle: C3[2], group: 'tree', change: true },
  { cycle: { name: 'roșia', stages: [['🌱', 'răsadul'], ['🌿', 'planta crește'], ['🌼', 'floarea'], ['🍅', 'roșia']] }, group: 'plant' },
  { cycle: { name: 'mărul', stages: [['🌱', 'puiețul'], ['🌳', 'pomul'], ['🌸', 'floarea'], ['🍎', 'mărul']] }, group: 'plant' },
  { cycle: { name: 'vremea', stages: [['☀️', 'e senin'], ['☁️', 'vin norii'], ['🌧️', 'plouă'], ['🌈', 'apare curcubeul']] }, group: 'sun', change: true },
  { cycle: { name: 'zăpada', stages: [['🌨️', 'ninge'], ['⛄', 'facem un om de zăpadă'], ['☀️', 'iese soarele'], ['💧', 'omul de zăpadă se topește']] }, group: 'sun', change: true },
];

/** cycle:1–2 („Cum cresc?”): three living things; cycle:3 („Ce urmează?”): three of any, one of them at least a change. */
export function cycleSet(n: number, variant = currentVariant()): Cycle[] {
  if (isFirst(variant)) return CYCLE_SETS[n - 1];
  const rand = randOf(`cycle:${n}`, variant);
  const pool = n === 3 ? CYCLE_POOL : CYCLE_POOL.filter((c) => !c.change);
  for (;;) {
    const picked: CycleOf[] = [];
    for (const c of shuffle(pool, rand)) if (picked.length < 3 && !picked.some((p) => p.group === c.group)) picked.push(c);
    if (n !== 3 || picked.some((c) => c.change)) return picked.map((c) => c.cycle);
  }
}

// ───────────────────────── the observation sheets ─────────────────────────

/** The kinds of days to count under a calendar (the signs of the legend). */
const DAY_KINDS = ['Zile cu soare:', 'Zile cu nori:', 'Zile cu ploaie:', 'Zile cu ninsoare:', 'Zile cu vânt:', 'Zile cu fulgere:'];
/** Every three of them, the three of the first variant first. */
export const COUNT_TRIPLES: string[][] = (() => {
  const out: string[][] = [];
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) out.push([DAY_KINDS[a], DAY_KINDS[b], DAY_KINDS[c]]);
  const first = ['Zile cu soare:', 'Zile cu ploaie:', 'Zile cu vânt:'];
  return [first, ...shuffle(out.filter((t) => t.join() !== first.join()), rng(seedOf('obs:counts')))];
})();
/** obs:1 — the question and the drawing under the week (the first of each is the first variant). */
export const OBS_QUESTIONS = ['Cum a fost vremea cel mai des?', 'În ce zi a fost cel mai frig?', 'A fost mai mult soare sau mai mulți nori?', 'Ce vreme ți-a plăcut cel mai mult?', 'În ce zi ai stat cel mai mult afară?'];
export const OBS_DRAWINGS = [
  'Desenează cum te-ai îmbrăcat într-o zi din această săptămână.', 'Desenează ce ai făcut afară într-o zi frumoasă.', 'Desenează cerul așa cum l-ai văzut azi.',
  'Desenează copacul de lângă casa ta, așa cum arată săptămâna aceasta.', 'Desenează ce iei cu tine când plouă.', 'Desenează un joc pe care îl poți face afară pe vremea de azi.',
  'Desenează vremea care ți-a plăcut cel mai mult săptămâna aceasta.', 'Desenează ce ai văzut pe fereastră într-o zi cu vânt sau cu ploaie.',
  'Desenează cum arată curtea grădiniței sau a școlii săptămâna aceasta.', 'Desenează ce faci când vremea este rece.',
];
/** obs:3 — the seed of the diary and the days to draw (as it grows in a warm room: the cress in a day or two, the peas in a week or two). */
export const OBS_SEEDS: { text: string; days: [number, number, number, number]; /** Several small seeds, not one. */ many?: boolean }[] = [
  { text: 'Am pus în pământ câteva semințe de grâu.', days: [1, 3, 5, 7], many: true },
  { text: 'Am pus în pământ o sămânță de dovleac.', days: [1, 5, 10, 15] },
  { text: 'Am pus în pământ câteva boabe de linte.', days: [1, 3, 6, 9], many: true },
  { text: 'Am pus în pământ o sămânță de floarea-soarelui.', days: [1, 4, 8, 12] },
  { text: 'Am pus în pământ câteva semințe de năsturel.', days: [1, 2, 4, 6], many: true },
  { text: 'Am pus în pământ o boabă de porumb.', days: [1, 5, 10, 15] },
  { text: 'Am pus în pământ câteva semințe de ridiche.', days: [1, 3, 6, 9], many: true },
  { text: 'Am pus în pământ o boabă de mazăre.', days: [1, 5, 10, 15] },
  { text: 'Am pus în pământ o boabă de năut.', days: [1, 4, 7, 10] },
  { text: 'Am pus în pământ o sămânță de fasole.', days: [1, 4, 7, 10] },
];

export interface ObsVariant { counts: string[]; question: string; drawing: string; seed: (typeof OBS_SEEDS)[number] | null }

/** What an observation sheet asks (the first variant: as it was; the others in turn, so the first ten differ). */
export function obsVariant(n: number, variant = currentVariant()): ObsVariant {
  const i = variant - 1;
  return {
    counts: COUNT_TRIPLES[(n === 1 ? i * 7 : i) % COUNT_TRIPLES.length],
    question: OBS_QUESTIONS[i % OBS_QUESTIONS.length],
    drawing: OBS_DRAWINGS[i % OBS_DRAWINGS.length],
    seed: i === 0 ? null : OBS_SEEDS[(i - 1) % OBS_SEEDS.length],
  };
}
