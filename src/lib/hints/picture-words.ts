/**
 * The words whose picture (src/lib/hints/icons.json) a child of 5–8 does not name as the word. Every picture of the
 * on-screen games and of the sheets was looked at one by one, at game size and at print size, for this list. It is the
 * one list of the games (src/lib/games) and of the sheets (src/lib/worksheet), so the two cannot drift apart again;
 * src/lib/__tests__/sheet-pictures.test.ts checks every list of pictured words against it. Pure, no DOM.
 *
 * - MISREAD: the picture shows something else, even with the word printed next to it (🎹 is drawn as a xylophone, the
 *   picture of „xilofon”): never the picture of this word;
 * - NAMED_OTHERWISE: the picture is right, but a child who sees it alone names it otherwise („baie” for the bathtub):
 *   left out wherever the child has to name the picture (the first or the last sound, the syllables, the vowels, the
 *   missing or shuffled letters, a word to write or to match); kept where the whole word is printed next to it for the
 *   child to read or copy (Copiază, Careul de litere, the picture cards, the rhymes game).
 */

/** The picture shows something else, even next to the printed word. */
export const MISREAD: Readonly<Record<string, string>> = {
  pian: '🎹 is drawn as a xylophone: the picture of „xilofon”',
  cocoș: 'the 🐓 drawing reads as a hen (găină)',
  ceață: '🌫️ reads as clouds (nori)',
  mască: '🎭 is two theatre masks',
  oaie: '🐑 is drawn as a ram with curled horns (berbec), not the ewe a child is taught',
  veveriță: '🐿️ is drawn as a chipmunk (striped back), not the red squirrel of Romania',
};

/** The picture is right, but a child who sees it alone gives it another name. */
export const NAMED_OTHERWISE: Readonly<Record<string, string>> = {
  ambulanță: 'the ambulance is „salvare” (salvarea) for most children in Romania: another first sound',
  busolă: 'the compass reads as a clock face (ceas), and the word is rare at 5–8',
  cadă: 'the bathtub is named „baie” as often as „cadă”',
  gărgăriță: 'the ladybird is „buburuză” in much of the country',
  insulă: 'the island reads as a palm tree (palmier) or a beach (plajă)',
  oglindă: 'the mirror reads as a framed picture (tablou) or a window',
  plic: 'the envelope is named „scrisoare” as often as „plic”',
  portocală: 'the drawing is a mandarin as much as an orange (mandarină)',
  val: 'the wave reads as water or the sea (apă, mare)',
};

/** Every word left out where the child names the picture alone, and why. */
export const LEFT_OUT: Readonly<Record<string, string>> = { ...MISREAD, ...NAMED_OTHERWISE };

/** The picture of the set to use for these words: the other one they had reads less clearly (the pot for „supă”). */
export const CLEARER_PICTURE: Readonly<Record<string, string>> = {
  balenă: '🐳',
  supă: '🥣',
};

/**
 * Pictures that are the picture of no word on a sheet: what they show is not what a child of 5–8 in Romania calls the
 * word they were used for (the chipmunk for „veveriță”, the ram for „oaie” or „miel”). Kept out of every family.
 */
export const NEVER_PICTURE: Readonly<Record<string, string>> = {
  '🐿️': 'a chipmunk (striped back): not „veveriță”',
  '🐑': 'a ram with curled horns: not „oaie”, nor „miel”',
  '🍾': 'a champagne bottle popping: alcohol, not a picture for children (and not just „sticla”)',
};

/** Pictures that never stand for these words: 🚸 is the road sign „Atenție, copii!”, not the crossing („zebră”, „trecere”). */
export const NOT_FOR: Readonly<Record<string, RegExp>> = {
  '🚸': /zebr|trecere|traversa/i,
};

/** Pictures that stand for one word only. */
export const ONE_WORD_PICTURE: Readonly<Record<string, string>> = {
  '🎹': 'xilofon',
};

const MISREAD_SET: ReadonlySet<string> = new Set(Object.keys(MISREAD));
const LEFT_OUT_SET: ReadonlySet<string> = new Set(Object.keys(LEFT_OUT));
const CLEARER = new Map(Object.entries(CLEARER_PICTURE));
const ONE_WORD = new Map(Object.entries(ONE_WORD_PICTURE));

/** A child names the word from its picture alone, without the word printed next to it. */
export const namedAlone = (word: string): boolean => !LEFT_OUT_SET.has(word);

/** The picture may stand next to the printed word (to read it, to copy it, to find it in a grid). */
export const shownWithWord = (word: string): boolean => !MISREAD_SET.has(word);

/**
 * Whether `picture` may be the picture of `word` at all: the clearer picture where there is one, 🎹 only for „xilofon”,
 * never 🐿️ nor 🐑, never 🚸 for the crossing.
 */
export function pictureFits(word: string, picture: string): boolean {
  if (picture in NEVER_PICTURE || NOT_FOR[picture]?.test(word)) return false;
  return (ONE_WORD.get(picture) ?? word) === word && (CLEARER.get(word) ?? picture) === picture;
}
