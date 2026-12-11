/**
 * The clasa a II-a sheets of „Comunicare în limba română” of the fifth lot (cls2-data.ts draws them, cls2-texts.ts and
 * cls2-words.ts hold their pools, cls2-pages.ts lays them out): the work on a text and the writing the clasa a II-a
 * textbooks ask for on page after page, which the library had only as short texts with answers to circle. Without
 * imports, so the access rules, the store, the catalogue and the curriculum labels can ask about an item without loading
 * the sheets. Every set is written for clasa a II-a:
 *
 * - "c2txt:<1–7>"   Fișa textului — 1 questions with written answers (cine, unde, când, ce, de ce), true / false; 2 the
 *                   order of the events, the title, the main idea of each fragment, the map of the story; 3 the
 *                   characters, their traits, who says a line, a sentence found and copied; 4 the words of the text
 *                   (similar and opposite meaning, what a word means), the kinds of sentences, sentences of one's own;
 *                   5 an informative text (true / false, questions, literary or not); 6 a poem (title, stanzas, lines,
 *                   rhymes); 7 a dialogue (who speaks, the dialogue dash, the dialogue written out);
 * - "c2scr:<1–7>"   Scriere funcțională — the note, the invitation, the greeting card, the postcard, the announcement,
 *                   the poster (a model with its parts named, then the pupil's own on tip II rows), the polite dialogue;
 * - "c2comp:<1–5>"  Scriere — 1 copying a text laid out on the page (date, title, paragraph); 2 a story after four
 *                   pictures; 3 the pictures out of order, numbered, then the story; 4 a story after a chain of questions;
 *                   5 the end of a story whose beginning is given;
 * - "c2desc:<1–4>"  Descrierea — an object, an animal, a season, a person: a plan of questions and a bank of words;
 * - "c2gram:<1–7>"  Cuvântul (no terminology) — 1 words that name beings, things, phenomena; 2 words that tell what
 *                   something is like, comparisons; 3 words that tell an action; 4 the three sorted; 5 one – many;
 *                   6 the right form of the word; 7 the kinds of sentences (telling, asking, exclaiming);
 * - "c2sil:<1–2>"   Silabe — the words split and the syllables counted; sorted by the number of syllables, the odd one;
 * - "c2dic:<1–2>"   Ordinea alfabetică (by the first and the second letter), the dictionary;
 * - "c2carte:1"     Cuprinsul unei cărți — the table of contents and questions on it;
 * - "c2punct:<1–4>" Ortografie și punctuație — 1 every mark of a dialogue in boxes; 2 the capital letter; 3 a dictation;
 *                   4 „se …” turned into „s-a …” / „s-au …”.
 *
 * The prefixes are used by no other family.
 */
export type Cls2Kind = 'c2txt' | 'c2scr' | 'c2comp' | 'c2desc' | 'c2gram' | 'c2sil' | 'c2dic' | 'c2carte' | 'c2punct';

/** How many sets each kind has; every set is for clasa a II-a. */
export const CLS2_SETS: Record<Cls2Kind, number> = { c2txt: 7, c2scr: 7, c2comp: 5, c2desc: 4, c2gram: 7, c2sil: 2, c2dic: 2, c2carte: 1, c2punct: 4 };

/** The kinds in picker order. */
export const CLS2_KINDS: Cls2Kind[] = ['c2txt', 'c2scr', 'c2comp', 'c2desc', 'c2gram', 'c2sil', 'c2dic', 'c2carte', 'c2punct'];

const ITEM = /^(c2txt|c2scr|c2comp|c2desc|c2gram|c2sil|c2dic|c2carte|c2punct):([1-9])$/;

export function isCls2Item(item: string): boolean {
  const m = ITEM.exec(item);
  return !!m && Number(m[2]) <= CLS2_SETS[m[1] as Cls2Kind];
}

export function cls2KindOf(item: string): Cls2Kind | null {
  return isCls2Item(item) ? (item.split(':')[0] as Cls2Kind) : null;
}

/** "c2txt:3" → 3 (0 for anything else). */
export function cls2N(item: string): number {
  return isCls2Item(item) ? Number(item.split(':')[1]) : 0;
}

/** Every set is written for clasa a II-a. */
export function cls2SetLevel(item: string): 'II' | null {
  return isCls2Item(item) ? 'II' : null;
}

/** The free plan, as the other lots: the first set of each kind. */
export function isFreeCls2Item(item: string): boolean {
  return isCls2Item(item) && item.endsWith(':1');
}

/** „Altă variantă”: every sheet is drawn from its pool. */
export function hasCls2Variants(item: string): boolean {
  return isCls2Item(item);
}

/** Every item, in picker order. */
export function cls2Items(): string[] {
  return CLS2_KINDS.flatMap((k) => Array.from({ length: CLS2_SETS[k] }, (_, i) => `${k}:${i + 1}`));
}
