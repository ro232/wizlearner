/**
 * The clasa I sheets of the fifth lot for „Comunicare în limba română” (cls1b-data.ts writes them, cls1b-pages.ts draws
 * them): the kinds of exercise of the clasa I textbook that the library still lacked after the fourth lot. Without
 * imports, so the access rules, the store, the catalogue and the curriculum labels can ask about an item without loading
 * the sheets. Every set is written for clasa I:
 *
 * - "citlit:<unit>"  Fișă de citit — the syllables, the words split into syllables and whole, short sentences, made only of
 *                    the letters taught up to the letter or group of the sheet (taught.ts, the order of the textbook chosen);
 * - "transf:<1–3>"   Transformă după model — 1 unul → mai multe, 2 cuvântul „mic” (casă → căsuță), 3 eu / tu / el / noi;
 * - "insus:<1–2>"    Însușiri — 1 the thing and its quality, the qualities that fit; 2 the thing found by its description;
 * - "omon:1"         Aceeași formă, alt înțeles — a word, two sentences, two pictures;
 * - "compl:<1–3>"    Completează cu litera potrivită — 1 î sau â, 2 b sau d, 3 s sau ș, t sau ț;
 * - "intrus:1"       Elimină intrusul — the word that does not belong, by meaning and by a letter;
 * - "dictat:<1–2>"   Dictare — 1 words, 2 sentences: the pupil's rows, the text for the adult on the answers page;
 * - "raspuns:<1–3>"  Citește și scrie — a short text: 1 the answers written, 2 questions of the pupil's own, 3 the star of
 *                    questions (Cine? Ce? Unde? Când? De ce?);
 * - "tipmana:<1–2>"  Litere de tipar și de mână — 1 the printed word joined with the handwritten one, the word copied by
 *                    hand; 2 the four forms of a letter, the capital joined with the small letter;
 * - "schema:<1–2>"   Schema cuvântului — 1 the word joined with its scheme (syllables and sounds), a scheme to draw; 2 where
 *                    a syllable is in the word;
 * - "silcol:1"       Colorează silabele care formează cuvântul — the syllables of a pictured word among others;
 * - "joccuv:<1–2>"   Jocuri cu cuvinte — 1 the first letter changed or left out; 2 a syllable left out or added;
 * - "scrisf:<1–2>"   Scriere funcțională — 1 the letter (scrisoarea), 2 the page of a diary (fila de jurnal);
 * - "alineat:1"      Titlul, autorul, alineatul — a text with a title, an author and paragraphs; one copied with the date;
 * - "compun:<1–2>"   Scriu propoziții — 1 sentences after a picture with words given, sentences to finish; 2 a short story
 *                    in 3–4 sentences, with questions to help;
 * - "dialog:1"       Dialogul — speech bubbles, every second one for the pupil to write;
 * - "cpart:1"        Cartea — the parts of a book (cover, title, author, illustration, page), the reader's card;
 * - "sondaj:1"       Investigația — a question for the class, the table of answers, the total, what we found;
 * - "proiect:1"      Proiect: cărticica mea — the steps, a model page, the self-assessment;
 * - "propimg:<1–2>"  Propoziția și imaginea — 1 the sentence joined with its picture; 2 sentences with a picture in place of
 *                    a word, the word written.
 *
 * The prefixes are used by no other family.
 */
export type Cls1bKind =
  | 'citlit' | 'transf' | 'insus' | 'omon' | 'compl' | 'intrus' | 'dictat' | 'raspuns' | 'tipmana' | 'schema' | 'silcol'
  | 'joccuv' | 'scrisf' | 'alineat' | 'compun' | 'dialog' | 'cpart' | 'sondaj' | 'proiect' | 'propimg';
export type Cls1bSetKind = Exclude<Cls1bKind, 'citlit'>;

/** How many sets each kind has. */
export const CLS1B_SETS: Record<Cls1bSetKind, number> = {
  transf: 3, insus: 2, omon: 1, compl: 3, intrus: 1, dictat: 2, raspuns: 3, tipmana: 2, schema: 2, silcol: 1, joccuv: 2, scrisf: 2,
  alineat: 1, compun: 2, dialog: 1, cpart: 1, sondaj: 1, proiect: 1, propimg: 2,
};

/**
 * „Fișă de citit”: one sheet for each letter and group of clasa I from the fifth letter on (before it there are hardly four words to read), in the order of the EDU
 * textbook (taught.ts LETTER_ORDER_CLASA_I_EDU), less q, w, y (hardly a Romanian word to read). Each has at least four
 * words of its own made of the letters taught up to it (a test checks it, in both orders).
 */
export const CITLIT_UNITS: readonly string[] = [
  'i', 'e', 'r', 'o', 'c', 'ă', 'l', 'ce', 't', 's', 'p', 'v', 'ci', 'd', 'ș', 'î', 'â', 'b',
  'j', 'h', 'g', 'ge', 'ț', 'z', 'gi', 'f', 'che', 'chi', 'x', 'ghe', 'ghi', 'k',
];

/** The kinds in picker order. */
export const CLS1B_KINDS: Cls1bKind[] = [
  'citlit', 'dictat', 'tipmana', 'schema', 'silcol', 'compl', 'transf', 'insus', 'omon', 'intrus', 'joccuv', 'propimg', 'raspuns',
  'compun', 'alineat', 'dialog', 'scrisf', 'cpart', 'sondaj', 'proiect',
];

const SET_ITEM = /^(transf|insus|omon|compl|intrus|dictat|raspuns|tipmana|schema|silcol|joccuv|scrisf|alineat|compun|dialog|cpart|sondaj|proiect|propimg):([1-9])$/;
const CITLIT_ITEM = /^citlit:(.+)$/;

export function isCls1bItem(item: string): boolean {
  const s = SET_ITEM.exec(item);
  if (s) return Number(s[2]) <= CLS1B_SETS[s[1] as Cls1bSetKind];
  const c = CITLIT_ITEM.exec(item);
  return !!c && CITLIT_UNITS.includes(c[1]);
}

export function cls1bKindOf(item: string): Cls1bKind | null {
  return isCls1bItem(item) ? (item.split(':')[0] as Cls1bKind) : null;
}

/** "transf:2" → "2"; "citlit:ce" → "ce"; null for anything else. */
export function cls1bArg(item: string): string | null {
  return isCls1bItem(item) ? item.slice(item.indexOf(':') + 1) : null;
}

/** Every set is written for clasa I. */
export function cls1bSetLevel(item: string): 'I' | null {
  return isCls1bItem(item) ? 'I' : null;
}

/**
 * The free plan, as the other lots: the first set of each kind; „Fișă de citit” for the first four letters of the year
 * (i, e, r, o), the others on the full plan.
 */
export function isFreeCls1bItem(item: string): boolean {
  if (!isCls1bItem(item)) return false;
  if (item.startsWith('citlit:')) return ['i', 'e', 'r', 'o'].includes(item.slice(7));
  return item.endsWith(':1');
}

/** „Altă variantă”: every sheet is drawn. */
export function hasCls1bVariants(item: string): boolean {
  return isCls1bItem(item);
}

/**
 * The sheets that keep to „doar literele învățate” (taught.ts) with words to read or write drawn from a pool: dictation,
 * the syllables to colour, the schemes of words, the sentences and pictures. „Fișă de citit” takes only the order of the
 * letters (its letter is the last one taught).
 */
export function cls1bHonoursTaught(item: string): boolean {
  return /^(dictat|silcol|schema|propimg):/.test(item) && isCls1bItem(item);
}

/** Every item, in picker order. */
export function cls1bItems(): string[] {
  return CLS1B_KINDS.flatMap((k) => (k === 'citlit' ? CITLIT_UNITS.map((u) => `citlit:${u}`) : Array.from({ length: CLS1B_SETS[k] }, (_, i) => `${k}:${i + 1}`)));
}
