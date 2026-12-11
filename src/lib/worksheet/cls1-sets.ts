/**
 * The clasa I sheets of the fourth lot (cls1-pages.ts draws them, cls1-data.ts holds their pools): the kinds of exercise the
 * clasa I textbook of „Comunicare în limba română” and the clasa I workbook of „Matematică și explorarea mediului” use on
 * page after page, which the library had only for clasa pregătitoare, only for clasa a II-a, or not at all. Without
 * imports, so the access rules, the store, the catalogue and the curriculum labels can ask about an item without loading
 * the sheets. Every set is written for clasa I:
 *
 * - "mesaj:<1–3>"    Scriere funcțională — 1 biletul, 2 invitația, 3 felicitarea: the parts of a model message put in
 *                    order, then the pupil's own message on tip I rows, every part labelled;
 * - "litcuv:<L>"     Găsește litera în cuvinte — the letter circled in printed words and counted, the capital and the small
 *                    letter told apart in names and in words printed both ways, two words of the pupil's own;
 * - "locsun:<L>"     Locul sunetului în cuvânt — under each picture three boxes (început, mijloc, sfârșit): the box where
 *                    the sound is heard;
 * - "silab:<1–2>"    Silaba care lipsește — 1 one of three syllables to circle, 2 the syllable to write;
 * - "scrimg:<1–2>"   Scrie cuvântul — 1 one box for each letter under the picture, 2 the word and its syllables on a row;
 * - "asem:1"         Cuvântul potrivit imaginii — two words that differ by one letter (casă, masă): the one of the picture;
 * - "propoz:<1–3>"   Propoziția — 1 how many words, the scheme of the sentence; 2 words written together, to split and
 *                    write again; 3 the words put in order on the scheme, a sentence of the pupil's own on a scheme;
 * - "plantei:<1–2>"  Explorarea mediului — 1 the parts of the plant and what each one does, the parts we eat; 2 what a
 *                    plant needs, how it grows from a seed;
 * - "zinoapte:1"     Explorarea mediului — day and night, the Sun as the source of light and heat, the parts of the day.
 *
 * The prefixes are used by no other family.
 */
export type Cls1Kind = 'mesaj' | 'litcuv' | 'locsun' | 'silab' | 'scrimg' | 'asem' | 'propoz' | 'plantei' | 'zinoapte';
/** The kinds made of numbered sets (the others are one sheet per letter). */
export type Cls1SetKind = Exclude<Cls1Kind, 'litcuv' | 'locsun'>;
export type Cls1LetterKind = 'litcuv' | 'locsun';

/** How many sets each kind of numbered sets has; every set is for clasa I. */
export const CLS1_SETS: Record<Cls1SetKind, number> = { mesaj: 3, silab: 2, scrimg: 2, asem: 1, propoz: 3, plantei: 2, zinoapte: 1 };

/**
 * The letters of the letter kinds, in the order of the alphabet (capitals, as the keys of „Găsește litera”):
 * - litcuv: every letter but Q, W and Y, which have almost no Romanian words to look in;
 * - locsun: the letters with ten pictured words at least where the sound is heard once (cls1-data.ts locWords; Ț, Z, H, Î,
 *   J, K, X and Â have too few, or none heard as one sound).
 */
export const CLS1_LETTERS: Record<Cls1LetterKind, string[]> = {
  litcuv: ['A', 'Ă', 'Â', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'Î', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'Ț', 'U', 'V', 'X', 'Z'],
  locsun: ['A', 'Ă', 'B', 'C', 'D', 'E', 'F', 'G', 'I', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'U', 'V'],
};

/** The kinds in picker order. */
export const CLS1_KINDS: Cls1Kind[] = ['locsun', 'silab', 'scrimg', 'asem', 'litcuv', 'propoz', 'mesaj', 'plantei', 'zinoapte'];

/** The environment kinds (Explorarea mediului); the others are Comunicare în limba română. */
export const CLS1_MEDIU: Cls1Kind[] = ['plantei', 'zinoapte'];

const SET_ITEM = /^(mesaj|silab|scrimg|asem|propoz|plantei|zinoapte):([1-9])$/;
const LETTER_ITEM = /^(litcuv|locsun):(.+)$/;

export function isCls1Item(item: string): boolean {
  const s = SET_ITEM.exec(item);
  if (s) return Number(s[2]) <= CLS1_SETS[s[1] as Cls1SetKind];
  const l = LETTER_ITEM.exec(item);
  return !!l && CLS1_LETTERS[l[1] as Cls1LetterKind].includes(l[2]);
}

export function cls1KindOf(item: string): Cls1Kind | null {
  return isCls1Item(item) ? (item.split(':')[0] as Cls1Kind) : null;
}

/** "silab:2" → 2; a letter item → its letter („M”); null for anything else. */
export function cls1Arg(item: string): string | null {
  return isCls1Item(item) ? item.slice(item.indexOf(':') + 1) : null;
}

/** The letter of a letter item (null for anything else). */
export function cls1Letter(item: string): string | null {
  const l = LETTER_ITEM.exec(item);
  return l && isCls1Item(item) ? l[2] : null;
}

/** Every set is written for clasa I. */
export function cls1SetLevel(item: string): 'I' | null {
  return isCls1Item(item) ? 'I' : null;
}

/**
 * The free plan, as the other lots: the first set of each kind (every kind is of one class); a letter sheet when its letter
 * is free (as „Sunetul de la început”, „Careul de litere: litera săptămânii”), `letterFree` answering for the letter.
 */
export function isFreeCls1Item(item: string, letterFree: (letter: string) => boolean): boolean {
  if (!isCls1Item(item)) return false;
  const letter = cls1Letter(item);
  if (letter) return letterFree(letter);
  return item.endsWith(':1');
}

/** „Altă variantă”: every sheet is drawn. */
export function hasCls1Variants(item: string): boolean {
  return isCls1Item(item);
}

/** Every item, in picker order. */
export function cls1Items(): string[] {
  return CLS1_KINDS.flatMap((k) =>
    k === 'litcuv' || k === 'locsun' ? CLS1_LETTERS[k].map((l) => `${k}:${l}`) : Array.from({ length: CLS1_SETS[k] }, (_, i) => `${k}:${i + 1}`),
  );
}
