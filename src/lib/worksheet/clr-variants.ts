/**
 * „Altă variantă” for the „Comunicare” sheets (clr.ts, clr-pages.ts): the data of item n for variant v. Variant 1 is the set
 * as it always was (the very objects of clr.ts, so its sheet does not change by a byte); every other variant is another sheet
 * of the same kind, with the same task, the same rules and its own answers:
 *
 * - story   another story of four pictures (clr-pool.ts: the ten new ones first, then the other sets), in another order;
 * - sign    six signs of the set's theme and class (its own and the ones of clr-pool.ts), in another order; in clasa a II-a,
 *           six questions about six signs, the right answers moved around;
 * - note    another situation of the same card (clr-messages.ts): an occasion, a person, other words to choose from;
 * - msg     another message of the same form: put together from its parts, or another recipe or timetable;
 * - written twelve other cards, with and without writing;
 * - listen  another text of the same class (clr-pool.ts: the nine new ones first, then the other sets of the class);
 * - book    other prompts on the same form: other drawings, another line to write, another way to rate the book, another
 *           sentence to write, other columns in the reading log.
 *
 * Everything is drawn from `vkey(item, v)`, so the same variant is the same sheet every time.
 */
import {
  BOOK_LEVELS, LISTEN_LEVELS, LISTEN_SETS, MESSAGE_SETS, NOTE_SETS, SIGN_CONTEXT_SETS, SIGN_MATCH, STORIES, WRITTEN_SETS,
  type ClrLevel, type ListenSet, type MessageSet, type NoteSet, type SignQuestion, type Story, type WrittenCard,
} from './clr';
import { MORE_LISTEN_CP, MORE_LISTEN_I, MORE_LISTEN_II, MORE_STORIES, SIGN_CONTEXT_MORE, SIGN_MATCH_MORE } from './clr-pool';
import { messageVariant, noteVariant } from './clr-messages';
import { rng, seedOf, shuffle } from './page-kit';
import { VARIANT_DEFAULT, currentVariant, vkey } from './variant';

/**
 * The pictures a child names otherwise or that show something else (hints/picture-words.ts: 🐓 reads as a hen, ✉️ is named
 * „scrisoare” as often as „plic” …): a set drawn with one of them is not shown again as another variant.
 */
const LEFT_OUT_PICTURES = ['🎹', '🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🌊', '🐋'];
const leftOut = (pictures: string[]) => pictures.some((p) => LEFT_OUT_PICTURES.includes(p));

/**
 * The entries of a pool a set shows in its variants 2, 3, …: the new ones first (in an order of the set's own), then the
 * other sets' (in another order of its own), never the set itself nor a set with a picture of LEFT_OUT_PICTURES.
 */
function poolOrder(item: string, own: number, fresh: number[], others: number[], pictures: (i: number) => string[]): number[] {
  const rest = others.filter((i) => i !== own && !leftOut(pictures(i)));
  return [...shuffle(fresh, rng(seedOf(`${item}:new`))), ...shuffle(rest, rng(seedOf(`${item}:rest`)))];
}

// ───────────────────────── Povestea în imagini ─────────────────────────

const STORY_POOL: Story[] = [...STORIES, ...MORE_STORIES];

export function storyOf(n: number, variant = currentVariant()): Story {
  if (variant === VARIANT_DEFAULT) return STORIES[n - 1];
  const fresh = MORE_STORIES.map((_, i) => STORIES.length + i);
  const order = poolOrder(`story:${n}`, n - 1, fresh, STORIES.map((_, i) => i), (i) => STORY_POOL[i].panels.flatMap((p) => p.pics.map((x) => x.e)));
  return STORY_POOL[order[(variant - 2) % order.length]];
}

// ───────────────────────── Semne și simboluri ─────────────────────────

/** The signs a set of „join the sign with its meaning” draws from: its own six, then the ones added for its theme. */
export function signMatchPool(n: number): [string, string][] {
  return [...SIGN_MATCH[n], ...(SIGN_MATCH_MORE[n] ?? [])];
}

/** The six signs of set n (join the sign with its meaning) in variant v: two to four of the signs added for the theme, the rest of the set's own. */
export function signMatchOf(n: number, variant = currentVariant()): [string, string][] {
  if (variant === VARIANT_DEFAULT) return SIGN_MATCH[n];
  const rand = rng(seedOf(vkey(`sign:${n}:pick`, variant)));
  const more = SIGN_MATCH_MORE[n] ?? [];
  const fresh = Math.min(more.length, 2 + Math.floor(rand() * 3));
  const own = SIGN_MATCH[n].length - fresh;
  return shuffle([...shuffle(SIGN_MATCH[n], rand).slice(0, own), ...shuffle(more, rand).slice(0, fresh)], rand);
}

/** The questions a set of „a sign in a known context” draws from. */
export function signContextPool(n: number): SignQuestion[] {
  return [...SIGN_CONTEXT_SETS[n], ...(SIGN_CONTEXT_MORE[n] ?? [])];
}

/** Signs no longer shown in another variant: the fog warning frames 🌫️, a picture children read as clouds. */
const SIGNS_LEFT_OUT = ['code-fog'];

/**
 * The six questions of set n in variant v: six different signs, the answers in each of the three places twice (the
 * right answer moved, the two others kept in their order).
 */
export function signContextOf(n: number, variant = currentVariant()): SignQuestion[] {
  if (variant === VARIANT_DEFAULT) return SIGN_CONTEXT_SETS[n];
  const rand = rng(seedOf(vkey(`sign:${n}:pick`, variant)));
  const picked: SignQuestion[] = [];
  for (const q of shuffle(signContextPool(n), rand)) {
    if (picked.length < SIGN_CONTEXT_SETS[n].length && !SIGNS_LEFT_OUT.includes(q.sign) && !picked.some((p) => p.sign === q.sign)) picked.push(q);
  }
  const places = shuffle([0, 0, 1, 1, 2, 2], rand);
  return picked.map((q, i) => {
    const wrong = q.options.filter((_, k) => k !== q.answer);
    const options = [...wrong];
    options.splice(places[i], 0, q.options[q.answer]);
    return { ...q, options: options as [string, string, string], answer: places[i] };
  });
}

// ───────────────────────── Scriu un mesaj, Citește mesajul ─────────────────────────

export function noteOf(n: number, variant = currentVariant()): NoteSet {
  if (variant === VARIANT_DEFAULT) return NOTE_SETS[n - 1];
  return noteVariant(NOTE_SETS[n - 1], n, variant - 2);
}

export function messageOf(n: number, variant = currentVariant()): MessageSet {
  if (variant === VARIANT_DEFAULT) return MESSAGE_SETS[n - 1];
  return messageVariant(n, variant - 2, rng(seedOf(vkey(`msg:${n}`, variant))));
}

// ───────────────────────── Unde este ceva scris? ─────────────────────────

/** A picture and the word written under it (the word is what the picture shows, or what one writes on it). */
const WORD_PICTURES: [string, string][] = [
  ['🍎', 'MĂR'], ['🍐', 'PARĂ'], ['🏠', 'CASĂ'], ['☀️', 'SOARE'], ['🥛', 'LAPTE'], ['⚽', 'MINGE'], ['🐟', 'PEȘTE'], ['🐻', 'URS'], ['🌙', 'LUNĂ'],
  ['🌷', 'LALEA'], ['🐱', 'PISICĂ'], ['🐶', 'CÂINE'], ['🥚', 'OU'], ['🌲', 'BRAD'], ['🎂', 'TORT'], ['🍞', 'PÂINE'], ['🍌', 'BANANĂ'], ['✈️', 'AVION'],
  ['🚂', 'TREN'], ['🚗', 'MAȘINĂ'], ['☂️', 'UMBRELĂ'], ['🎈', 'BALON'], ['🍓', 'CĂPȘUNĂ'], ['📕', 'POVEȘTI'], ['🎁', 'PENTRU TINE'], ['🦋', 'FLUTURE'],
  ['🦁', 'LEU'], ['🍦', 'ÎNGHEȚATĂ'], ['🐰', 'IEPURE'], ['🍉', 'PEPENE'],
];
/** Words written alone: names, a greeting. */
const WORDS_ALONE = ['MAMA', 'TATA', 'ANA', 'IOANA', 'BUNICA', 'GRĂDINIȚA', 'BRAVO!', 'LA MULȚI ANI!', 'DAN', 'SARA', 'MATEI', 'ILINCA', 'RADU', 'EMA'];
/** Pictures with no writing. */
const PICTURES_ALONE = ['🐢', '🚌', '🐸', '🦊', '🍇', '🚲', '🏰', '🌈', '🐘', '🐧', '🐝', '🍄', '🌻', '🦒', '🐌', '🚀', '⛄', '🐄', '🦉', '🐳', '🌳', '🧸'];
const DECOS: WrittenCard['deco'][] = ['shapes', 'dots', 'stars'];

/** The twelve cards of set n in variant v: six or seven with writing (two words alone), the others a picture alone or with a decoration. */
export function writtenOf(n: number, variant = currentVariant()): WrittenCard[] {
  if (variant === VARIANT_DEFAULT) return WRITTEN_SETS[n - 1];
  const rand = rng(seedOf(vkey(`written:${n}`, variant)));
  const written = 6 + Math.floor(rand() * 2);
  const words = shuffle(WORD_PICTURES, rand).slice(0, written - 2);
  const alone = shuffle(WORDS_ALONE, rand).slice(0, 2);
  const used = new Set(words.map(([p]) => p));
  const pictures = shuffle(PICTURES_ALONE.filter((p) => !used.has(p)), rand).slice(0, 12 - written);
  const decos = shuffle(DECOS, rand);
  const half = Math.ceil(pictures.length / 2);
  const cards: WrittenCard[] = [
    ...words.map(([picture, word]) => ({ picture, word })),
    ...alone.map((word) => ({ word })),
    ...pictures.map((picture, i) => (i < half ? { picture } : { picture, deco: decos[(i - half) % decos.length] })),
  ];
  return shuffle(cards, rand);
}

// ───────────────────────── Ascultă și răspunde ─────────────────────────

const MORE_LISTEN: Record<ClrLevel, ListenSet[]> = { CP: MORE_LISTEN_CP, I: MORE_LISTEN_I, II: MORE_LISTEN_II };

/** The texts of a class: its six sets, then the new ones (all of them can be another variant of each set of the class). */
export function listenPool(level: ClrLevel): ListenSet[] {
  return [...LISTEN_SETS.filter((_, i) => LISTEN_LEVELS[i] === level), ...MORE_LISTEN[level]];
}

export function listenOf(n: number, variant = currentVariant()): ListenSet {
  if (variant === VARIANT_DEFAULT) return LISTEN_SETS[n - 1];
  const level = LISTEN_LEVELS[n - 1];
  const pool = listenPool(level);
  const own = pool.indexOf(LISTEN_SETS[n - 1]);
  const mine = pool.length - MORE_LISTEN[level].length;
  const pictures = (i: number) => pool[i].questions.flatMap((q) => q.options.flatMap((o) => (typeof o === 'string' ? [] : [o[0]])));
  const order = poolOrder(`listen:${n}`, own, MORE_LISTEN[level].map((_, i) => mine + i), Array.from({ length: mine }, (_, i) => i), pictures);
  return pool[order[(variant - 2) % order.length]];
}

// ───────────────────────── Fișa cărții, jurnalul de lectură ─────────────────────────

export type BookRating = 'stars' | 'faces';

/** What a book card asks: the lines at the top, the two drawings, the line under them, the rating, the sentence. */
export interface BookCardSpec {
  instruction: string;
  help: string;
  fields: string[];
  boxes: [string, string];
  name?: string;
  rating: BookRating;
  ratingText: string;
  sentence?: string;
  /** The questions for the adult (clasa pregătitoare). */
  note?: string;
}

const CARD_V1: Record<ClrLevel, BookCardSpec> = {
  CP: {
    instruction: 'Desenează și colorează, apoi povestește despre carte.',
    help: 'Un adult scrie titlul cărții. Copilul desenează, apoi spune cu vorbele lui ce s-a întâmplat în carte.',
    fields: ['Titlul cărții:'],
    boxes: ['Desenează coperta cărții.', 'Desenează personajul care ți-a plăcut.'],
    rating: 'stars',
    ratingText: 'Cât de mult ți-a plăcut cartea? Colorează stelele.',
    note: 'Întrebați copilul: Despre cine este cartea? Ce s-a întâmplat? Ce ți-a plăcut cel mai mult?',
  },
  I: {
    instruction: 'Completează fișa cărții pe care ai citit-o.',
    help: 'Scrie titlul și autorul așa cum sunt pe copertă, cu literă mare la început.',
    fields: ['Titlul cărții:', 'Autorul:'],
    boxes: ['Desenează personajul care ți-a plăcut.', 'Desenează întâmplarea care ți-a plăcut.'],
    name: 'Numele personajului:',
    rating: 'stars',
    ratingText: 'Cât de mult ți-a plăcut cartea? Colorează stelele.',
  },
  II: {
    instruction: 'Completează fișa cărții pe care ai citit-o.',
    help: 'Scrie titlul și autorul așa cum sunt pe copertă, cu literă mare la început.',
    fields: ['Titlul cărții:', 'Autorul:', 'Personajele:'],
    boxes: ['Desenează personajul care ți-a plăcut.', 'Desenează întâmplarea care ți-a plăcut.'],
    name: 'Numele personajului:',
    rating: 'stars',
    ratingText: 'Cât de mult ți-a plăcut cartea? Colorează stelele.',
    sentence: 'Scrie o propoziție despre carte.',
  },
};

/** The two drawings of the other variants, ten pairs for each class. */
const CARD_BOXES: Record<ClrLevel, [string, string][]> = {
  CP: [
    ['Desenează personajul care ți-a plăcut.', 'Desenează unde se petrece povestea.'],
    ['Desenează cum începe povestea.', 'Desenează cum se termină povestea.'],
    ['Desenează coperta cărții.', 'Desenează un prieten al personajului.'],
    ['Desenează personajul cel mai important.', 'Desenează ce i s-a întâmplat.'],
    ['Desenează ce te-a făcut să râzi.', 'Desenează personajul care ți-a plăcut.'],
    ['Desenează un lucru din carte.', 'Desenează locul întâmplării.'],
    ['Desenează coperta cărții.', 'Desenează alt sfârșit pentru poveste.'],
    ['Desenează-te pe tine în poveste.', 'Desenează personajul cu care te-ai juca.'],
    ['Desenează un personaj din carte.', 'Desenează ce ți-a plăcut cel mai mult.'],
    ['Desenează cine a citit cartea cu tine.', 'Desenează coperta cărții.'],
  ],
  I: [
    ['Desenează unde se petrece povestea.', 'Desenează personajul care ți-a plăcut.'],
    ['Desenează cum începe povestea.', 'Desenează cum se termină povestea.'],
    ['Desenează coperta cărții.', 'Desenează momentul cel mai amuzant.'],
    ['Desenează personajul principal.', 'Desenează un prieten al lui.'],
    ['Desenează o problemă din poveste.', 'Desenează cum a fost rezolvată.'],
    ['Desenează personajul care ți-a plăcut.', 'Desenează alt sfârșit al poveștii.'],
    ['Desenează un obiect important din carte.', 'Desenează cine l-a folosit.'],
    ['Desenează-te în poveste, lângă personaje.', 'Desenează ce ai face în locul personajului.'],
    ['Desenează o întâmplare de la început.', 'Desenează o întâmplare de la sfârșit.'],
    ['Desenează personajul care nu ți-a plăcut.', 'Desenează cum l-ai schimba.'],
  ],
  II: [
    ['Desenează locul întâmplării.', 'Desenează personajul principal.'],
    ['Desenează cum începe povestea.', 'Desenează cum se termină povestea.'],
    ['Desenează momentul cel mai important.', 'Desenează ce a simțit personajul atunci.'],
    ['Desenează o problemă din poveste.', 'Desenează cum a fost rezolvată.'],
    ['Desenează coperta cărții.', 'Desenează o copertă nouă, făcută de tine.'],
    ['Desenează personajul care ți-a plăcut.', 'Desenează alt sfârșit al poveștii.'],
    ['Desenează un obiect important din carte.', 'Desenează cine l-a folosit și cum.'],
    ['Desenează două personaje care s-au ajutat.', 'Desenează cum s-au ajutat.'],
    ['Desenează-te în poveste, lângă personaje.', 'Desenează ce ai face în locul personajului.'],
    ['Desenează momentul cel mai amuzant.', 'Desenează momentul cel mai trist.'],
  ],
};
const CARD_NAMES: Record<'I' | 'II', string[]> = {
  I: ['Personajul principal:', 'Un cuvânt nou din carte:', 'Locul întâmplării:', 'Am citit cartea cu:', 'Numele personajului:'],
  II: ['Personajul preferat:', 'Un cuvânt nou din carte:', 'Mi-a recomandat cartea:', 'Am terminat-o de citit pe:', 'Numele personajului:'],
};
const CARD_THIRD = ['Personajele:', 'Personajul principal:', 'Locul întâmplării:', 'Când se petrece povestea:', 'Editura:'];
const CARD_SENTENCES = [
  'Scrie ce ai învățat din această carte.', 'Scrie cui ai recomanda cartea și de ce.', 'Scrie ce s-a întâmplat la sfârșit.', 'Scrie ce ai schimba în poveste.',
  'Scrie o propoziție despre personajul preferat.', 'Scrie ce întrebare i-ai pune autorului.', 'Scrie ce ți-a plăcut cel mai mult și de ce.',
  'Scrie cum s-a simțit personajul la sfârșit.', 'Scrie de ce i-ai recomanda cartea unui coleg.',
];
const CARD_RATINGS: [BookRating, string][] = [
  ['faces', 'Ți-a plăcut cartea? Colorează fața potrivită.'],
  ['stars', 'Câte stele îi dai cărții? Colorează-le.'],
  ['faces', 'Cum te-ai simțit la sfârșitul cărții? Colorează o față.'],
  ['stars', 'Cât de mult ți-a plăcut cartea? Colorează stelele.'],
];
const CARD_NOTES = [
  'Întrebați copilul: Cine sunt personajele? Unde se petrece povestea? Ce i-ai spune personajului?',
  'Întrebați copilul: Cum începe povestea? Cum se termină? Ce s-ar fi putut întâmpla altfel?',
  'Întrebați copilul: Cine l-a ajutat pe personaj? De ce? Ce ai fi făcut tu în locul lui?',
  'Întrebați copilul: Ce vezi pe copertă? Despre ce crezi că este cartea? Ai avut dreptate?',
  'Întrebați copilul: Ce te-a făcut să râzi? Ce te-a întristat? Cui ai citi cartea?',
];

export function bookCardOf(n: number, variant = currentVariant()): BookCardSpec {
  const level = BOOK_LEVELS[n - 1];
  const v1 = CARD_V1[level];
  if (variant === VARIANT_DEFAULT) return v1;
  const k = variant - 2;
  const [rating, ratingText] = CARD_RATINGS[k % CARD_RATINGS.length];
  const boxes = CARD_BOXES[level][k % CARD_BOXES[level].length];
  if (level === 'CP') return { ...v1, boxes, rating, ratingText, note: CARD_NOTES[k % CARD_NOTES.length] };
  const name = CARD_NAMES[level][k % CARD_NAMES[level].length];
  if (level === 'I') return { ...v1, boxes, name, rating, ratingText };
  return { ...v1, fields: ['Titlul cărții:', 'Autorul:', CARD_THIRD[k % CARD_THIRD.length]], boxes, name, rating, ratingText, sentence: CARD_SENTENCES[k % CARD_SENTENCES.length] };
}

/** A column of the reading log: its title, its share of the width, what goes in it. */
export type LogColumn = [title: string, share: number, kind: 'num' | 'write' | 'draw' | 'rate'];
export interface BookLogSpec { instruction: string; help: string; columns: LogColumn[]; rows: number; rating: BookRating; note?: string }

const FACES_HELP = 'Fața veselă: mi-a plăcut mult. Fața liniștită: mi-a plăcut puțin. Fața tristă: nu mi-a plăcut.';
const STARS_HELP = 'Colorează stelele: o stea – puțin, două stele – mult, trei stele – foarte mult.';
const LOG_NOTE = 'Un adult scrie titlul. Copilul desenează ceva din carte, colorează fața potrivită și spune de ce.';
const LOG_V1: Record<ClrLevel, BookLogSpec> = {
  CP: {
    instruction: 'După fiecare carte, desenează ceva din ea și colorează o față.', help: FACES_HELP, rows: 4, rating: 'faces', note: LOG_NOTE,
    columns: [['Nr.', 0.08, 'num'], ['Titlul cărții', 0.3, 'write'], ['Un desen din carte', 0.36, 'draw'], ['Mi-a plăcut?', 0.26, 'rate']],
  },
  I: {
    instruction: 'După fiecare carte citită, scrie titlul și autorul, apoi colorează o față.', help: FACES_HELP, rows: 6, rating: 'faces',
    columns: [['Nr.', 0.08, 'num'], ['Titlul cărții', 0.4, 'write'], ['Autorul', 0.26, 'write'], ['Mi-a plăcut?', 0.26, 'rate']],
  },
  II: {
    instruction: 'După fiecare carte citită, scrie titlul, autorul și o propoziție, apoi colorează o față.', help: FACES_HELP, rows: 5, rating: 'faces',
    columns: [['Nr.', 0.08, 'num'], ['Titlul cărții și autorul', 0.3, 'write'], ['O propoziție despre carte', 0.36, 'write'], ['Mi-a plăcut?', 0.26, 'rate']],
  },
};
/** The third column of the other variants: its title, how the instruction names it and how the note for the adult does. */
const LOG_THIRD: Record<ClrLevel, [string, string, string][]> = {
  CP: [
    ['Personajul preferat', 'personajul preferat', 'personajul preferat'], ['Locul întâmplării', 'locul întâmplării', 'locul întâmplării'], ['Coperta cărții', 'coperta', 'coperta'],
    ['Cum se termină', 'cum se termină povestea', 'cum se termină povestea'], ['Cine mi-a citit-o', 'cine ți-a citit-o', 'cine i-a citit-o'], ['Ce m-a făcut să râd', 'ce te-a făcut să râzi', 'ce l-a făcut să râdă'],
  ],
  I: [
    ['Personajul principal', 'personajul principal', ''], ['Data', 'data când ai terminat-o', ''], ['Un cuvânt nou', 'un cuvânt nou din ea', ''],
    ['Cu cine am citit-o', 'cu cine ai citit-o', ''], ['Câte pagini are', 'câte pagini are', ''], ['Locul întâmplării', 'unde se petrece', ''],
  ],
  II: [
    ['Ce am învățat', 'ce ai învățat', ''], ['Personajul preferat și de ce', 'personajul preferat', ''], ['Un cuvânt nou și ce înseamnă', 'un cuvânt nou', ''],
    ['Cui aș recomanda-o și de ce', 'cui ai recomanda-o', ''], ['Ce s-a întâmplat la sfârșit', 'ce s-a întâmplat la sfârșit', ''], ['O întrebare pentru autor', 'o întrebare pentru autor', ''],
  ],
};

export function bookLogOf(n: number, variant = currentVariant()): BookLogSpec {
  const level = BOOK_LEVELS[n - 1];
  const v1 = LOG_V1[level];
  if (variant === VARIANT_DEFAULT) return v1;
  const k = variant - 2;
  const thirds = LOG_THIRD[level];
  const [title, phrase, adult] = thirds[k % thirds.length];
  // the rating changes with every variant, and again after a round of the columns
  const rating: BookRating = (k + Math.floor(k / thirds.length)) % 2 ? 'faces' : 'stars';
  const colour = rating === 'faces' ? 'o față' : 'stelele';
  const rate: LogColumn = [rating === 'faces' ? 'Mi-a plăcut?' : 'Câte stele îi dau?', 0.26, 'rate'];
  const columns: LogColumn[] = [v1.columns[0], v1.columns[1], [title, v1.columns[2][1], v1.columns[2][2]], rate];
  const instruction = level === 'CP'
    ? `După fiecare carte, desenează ${phrase} și colorează ${colour}.`
    : level === 'I' ? `După fiecare carte citită, scrie titlul și ${phrase}, apoi colorează ${colour}.` : `După fiecare carte, scrie titlul, autorul și ${phrase}, apoi colorează ${colour}.`;
  const note = level === 'CP' ? `Un adult scrie titlul. Copilul desenează ${adult}, colorează ${colour} și spune de ce.` : undefined;
  return { instruction, help: rating === 'faces' ? FACES_HELP : STARS_HELP, columns, rows: v1.rows, rating, note };
}
