import { PHONO_WORDS } from './phonology';
import { cursiveLine } from './reading-pages';
import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';
import { ORT_LEVELS, ortParts, type OrtKind, type OrtLevel } from './orto-sets';

/**
 * The pools of the spelling, punctuation and vocabulary sheets of clasa pregătitoare – clasa a II-a (orto-sets.ts names the
 * items, orto-pages.ts draws them) and the draw of every sheet. Every text is original, written for these sheets; correct
 * Romanian after DOOM 3 (ș ț with the comma below; „s-a dus”, „sau” the conjunction; „într-o” with its hyphen; î at the start
 * and the end of a word and after a prefix, â inside). Every item has one right answer, which follows from a rule the pupil
 * learns (src/lib/__tests__/orto.test.ts checks every pool against its rule table):
 *
 * - the capital: the first word of the sentence and the names of people, pets, towns and rivers;
 * - the end of a sentence: a question starts with a question word (Cine, Ce, Unde, Când, Cum, De ce, Câte…), the statements
 *   tell something plainly, the exclamations start with „Ce” + a word of feeling or with Ura, Vai, Bravo;
 * - m before b and p, n before any other consonant;
 * - într- where something is or goes inside, dintr- where it comes out of; un before a masculine or neuter noun, o before a
 *   feminine one;
 * - s-a / s-au before a past participle (the subject singular / plural), sa after a feminine noun it belongs to, sau between
 *   two things to choose from;
 * - î at the start, at the end and after a prefix (ne-, re-), â inside the word;
 * - the groups of letters, the vowel groups and the syllables are written out by hand for every word; the line-end splits
 *   are computed from those syllables (two letters at least on each side of the hyphen).
 *
 * The draw: `ortSheet(item, variant)`; variant 1 is always the same sheet, any other variant another draw of the same pools
 * (seeded, never Math.random), so the page and its answers page always agree.
 */

// ───────────────────────── the tasks of a page ─────────────────────────

/** A picture or a word, on one side of a „match” task or as an option. */
/** A picture or a word, on one side of a „match” task; `name`: the word of a picture, for the answers page. */
export interface Side { text?: string; pic?: string; name?: string }

export type OrtTask =
  /** Words to circle in sentences printed without capitals (or any words): `marks` are the indices to circle. */
  | { t: 'circle'; heading: string; lines: { words: string[]; marks: number[] }[]; answers: string[] }
  /** A sentence or a word given, the pupil writes it right on the writing row under it. */
  | { t: 'rewrite'; heading: string; items: { shown: string; hint?: string; answer: string }[] }
  /** Words in chips, to write in the right column. */
  | { t: 'sort'; heading: string; bank: string[]; columns: string[]; answers: string[][]; rows: number }
  /** Options to circle: `text` holds „{}” where they are printed (or is just „{}”). */
  | { t: 'choice'; heading: string; items: { text: string; options: string[]; answer: number }[]; cols?: number }
  /** Sentences or words with boxes „{}” (letters, signs, a number) or lines „{_}” (words) to fill. */
  | { t: 'fill'; heading: string; bank?: string[]; lead?: string[]; items: { text: string; answers: string[] }[]; box: number; cols?: number }
  /** Picture cards, the word under the picture with a box where the letters are missing. */
  | { t: 'cards'; heading: string; bank: string[]; cards: { pic: string; word: string; at: number; len: number }[] }
  /** Two columns to join with lines: `answer[i]` is the index on the right of the i-th on the left. */
  | { t: 'match'; heading: string; left: Side[]; right: Side[]; answer: number[] }
  /** A sentence or a picture, and pictures to circle the right one among. */
  | { t: 'pick'; heading: string; rows: { text?: string; pic?: string; options: string[]; answer: number; say: string }[] }
  /** The alphabet in boxes, some empty. */
  | { t: 'alpha'; heading: string; letters: (string | null)[] }
  /** Words in chips, a box under each for its place in alphabetical order. */
  | { t: 'order'; heading: string; groups: { words: string[]; answer: string[] }[] }
  /** Picture cards with a writing row under each, the pupil writes the word. */
  | { t: 'name'; heading: string; cards: { pic: string; word: string }[] }
  /** Prompts with writing rows for an answer of the pupil's own; `answer` an example for the key. */
  | { t: 'write'; heading: string; prompts: string[]; answer: string; half?: boolean }
  /** A notebook row: the start of a sentence, no room for the whole last word, which is split at the end of the row. */
  | { t: 'split'; heading: string; items: { start: string; word: string; answers: string[] }[] };

export interface OrtSheet {
  item: string;
  level: OrtLevel;
  title: string;
  instruction: string;
  help?: string;
  note: string;
  tasks: OrtTask[];
}

// ───────────────────────── helpers ─────────────────────────

type Rand = () => number;
const pick = <T>(xs: readonly T[], k: number, rand: Rand): T[] => shuffle(xs, rand).slice(0, k);
const one = <T>(xs: readonly T[], rand: Rand): T => xs[Math.floor(rand() * xs.length)];
/** The options of a choice in a seeded order, with the index of the right one. */
function options(right: string, wrong: string[], rand: Rand): { options: string[]; answer: number } {
  const all = shuffle([right, ...wrong], rand);
  return { options: all, answer: all.indexOf(right) };
}
/**
 * Whether a sentence written by hand fits one writing row of the class (the joined handwriting model of the reading sheets,
 * tip I in clasa I, tip II in clasa a II-a; the row of the page is 178 mm, a little room kept at its end).
 */
export const ROW_FIT_MM = 172;
export function fitsRow(text: string, level: OrtLevel): boolean {
  return cursiveLine(text, 0, 0, level === 'II' ? 0.1 : 0.11).width <= ROW_FIT_MM;
}
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);
/** Letters, not code units („ă” is one). */
export const letters = (w: string) => [...w];

/** The Romanian alphabet, 31 letters, in order. */
export const ALPHABET = ['a', 'ă', 'â', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'î', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 'ș', 't', 'ț', 'u', 'v', 'w', 'x', 'y', 'z'] as const;

/** Alphabetical comparison letter by letter in the order of ALPHABET (a < ă < â < b …, s < ș < t < ț). */
export function alphaCompare(a: string, b: string): number {
  const la = letters(a.toLocaleLowerCase('ro'));
  const lb = letters(b.toLocaleLowerCase('ro'));
  for (let i = 0; i < Math.min(la.length, lb.length); i++) {
    const d = (ALPHABET as readonly string[]).indexOf(la[i]) - (ALPHABET as readonly string[]).indexOf(lb[i]);
    if (d) return d;
  }
  return la.length - lb.length;
}

// ───────────────────────── scr:1 — the capital letter (clasa I) ─────────────────────────

export const GIRLS = ['Ana', 'Ioana', 'Elena', 'Sara', 'Maria', 'Irina', 'Bianca', 'Ilinca', 'Ema', 'Clara', 'Sofia', 'Daria'];
export const BOYS = ['Mihai', 'Radu', 'Matei', 'Luca', 'Andrei', 'Tudor', 'Vlad', 'Dan', 'Petru', 'Victor', 'Paul', 'Ștefan', 'Sergiu'];
export const TOWNS = ['Sibiu', 'Iași', 'Brașov', 'Arad', 'Galați', 'Suceava', 'Oradea', 'Constanța', 'Craiova', 'Bacău', 'Tulcea', 'Deva', 'Buzău', 'Pitești', 'Focșani'];
export const RIVERS = ['Olt', 'Mureș', 'Prut', 'Siret', 'Someș', 'Argeș', 'Jiu', 'Timiș', 'Ialomița'];
// no name that is also a common word when printed alone („fulguț”, „bubu”): the sheet sorts them into capital and small letters
export const DOGS = ['Grivei', 'Azorel', 'Rex', 'Lăbuș', 'Max', 'Tobi'];
export const CATS = ['Pufi', 'Miți', 'Tigrică', 'Felix', 'Mițu'];
const NAMES = [...GIRLS, ...BOYS];

/**
 * Sentences with names in them: {N} {M} a child, {T} a town, {R} a river, {D} a dog, {C} a cat. No word agrees with the
 * name (the same sentence fits a girl and a boy).
 */
const CAPITAL_TEMPLATES = [
  '{N} locuiește în {T}.',
  '{N} are o pisică pe nume {C}.',
  'Cățelul {D} doarme în cușcă.',
  'Vara, {N} merge la bunici, la {T}.',
  '{N} și {M} se joacă în parc.',
  'Am văzut râul {R} din tren.',
  'Bunicul meu pescuiește în râul {R}.',
  'Mâine plecăm la {T} cu {N}.',
  '{N} i-a dat lui {D} un os.',
  'Pisoiul {C} se joacă cu mingea.',
  'Azi, {N} a primit un cățel. Îl cheamă {D}.',
  'Colegul meu de bancă, {M}, vine din {T}.',
  'Lângă satul bunicii curge râul {R}.',
  'Duminică, {N} și {M} au mers la {T}.',
  '{N} a plecat la {T}.',
  'Azi vine {N} din {T}.',
  '{N} îl iubește pe {D}.',
  'Pisica {C} doarme.',
];
/** Common nouns, to sort with the names. */
const COMMON_NOUNS = ['pisică', 'oraș', 'râu', 'băiat', 'fată', 'câine', 'munte', 'școală', 'floare', 'carte', 'stradă', 'copac', 'pește', 'mamă'];

function fillTemplate(t: string, rand: Rand): string {
  const kids = pick(NAMES, 2, rand);
  return t
    .replace('{N}', kids[0])
    .replace('{M}', BOYS.includes(kids[1]) ? kids[1] : one(BOYS.filter((b) => b !== kids[0]), rand))
    .replace('{T}', one(TOWNS, rand))
    .replace('{R}', one(RIVERS, rand))
    .replace('{D}', one(DOGS, rand))
    .replace('{C}', one(CATS, rand));
}

/** The words of a sentence to circle: those that start with a capital in the right sentence. */
function capitalLine(sentence: string): { words: string[]; marks: number[]; answer: string } {
  const right = sentence.split(' ');
  const marks = right.flatMap((w, i) => (/^\p{Lu}/u.test(w) ? [i] : []));
  return { words: right.map((w) => w.toLocaleLowerCase('ro')), marks, answer: marks.map((i) => right[i].replace(/[.,?!]/g, '')).join(', ') };
}

function scrCapital(rand: Rand): OrtTask[] {
  const templates = shuffle(CAPITAL_TEMPLATES, rand);
  // two sentences short enough for one writing row of the tip I notebook, from two templates; the circled ones from others
  const rewrite: { shown: string; answer: string }[] = [];
  const used = new Set<string>();
  for (let k = 0; rewrite.length < 2 && k < 12 * templates.length; k++) {
    const t = templates[k % templates.length];
    if (used.has(t)) continue;
    const s = fillTemplate(t, rand);
    if (fitsRow(s, 'I')) {
      rewrite.push({ shown: s.toLocaleLowerCase('ro'), answer: s });
      used.add(t);
    }
  }
  const circled = templates.filter((t) => !used.has(t)).slice(0, 3).map((t) => capitalLine(fillTemplate(t, rand)));
  // three names of different kinds and three common nouns
  const kinds = shuffle([NAMES, TOWNS, RIVERS, [...DOGS, ...CATS]], rand).slice(0, 3);
  const proper = kinds.map((k) => one(k, rand));
  const common = pick(COMMON_NOUNS, 3, rand);
  return [
    { t: 'circle', heading: 'Încercuiește cuvintele care trebuie scrise cu literă mare.', lines: circled.map(({ words, marks }) => ({ words, marks })), answers: circled.map((c) => c.answer) },
    { t: 'rewrite', heading: 'Scrie propozițiile corect, cu literă mare unde trebuie.', items: rewrite },
    {
      t: 'sort', heading: 'Scrie fiecare cuvânt în coloana potrivită.', bank: shuffle([...proper.map((p) => p.toLocaleLowerCase('ro')), ...common], rand),
      columns: ['Se scriu cu literă mare', 'Se scriu cu literă mică'], answers: [proper, common], rows: 3,
    },
  ];
}

// ───────────────────────── scr:2 — . ? and the dialogue dash (clasa I) ─────────────────────────

export const STATEMENTS = [
  'Afară plouă de dimineață', 'Mama pregătește micul dejun', 'Pisica doarme pe covor', 'Radu are o minge nouă', 'Florile din grădină au înflorit',
  'Bunicul citește ziarul', 'Azi mergem la bibliotecă', 'Ilinca desenează un curcubeu', 'Cățelul aleargă prin curte', 'Trenul a sosit în gară',
  'Copiii cântă în cor', 'Toamna cad frunzele', 'Tata repară bicicleta', 'Melcul merge încet', 'Veverița adună alune',
];
/** Every question starts with a question word. */
export const QUESTIONS = [
  'Unde ai pus ghiozdanul', 'Cine a deschis fereastra', 'Ce culoare are mingea ta', 'Când vine bunica', 'Cum se numește cățelul tău',
  'De ce plânge bebelușul', 'Câte mere sunt în coș', 'Cu cine mergi la școală', 'Ce ai desenat azi', 'Unde locuiește veverița',
  'Câți ani are fratele tău', 'Cine udă florile', 'Când începe vacanța', 'Al cui este creionul acesta',
];
export const QUESTION_WORDS = ['Unde', 'Cine', 'Ce', 'Când', 'Cum', 'De ce', 'Câte', 'Câți', 'Cu cine', 'Al cui', 'Cu ce', 'După ce'];
/** A statement, the question word to start with, the question. */
export const TO_QUESTION: [string, string, string][] = [
  ['Radu citește o carte.', 'Ce', 'Ce citește Radu?'],
  ['Pisica doarme pe canapea.', 'Unde', 'Unde doarme pisica?'],
  ['Mâine plecăm la munte.', 'Când', 'Când plecăm la munte?'],
  ['Ioana are trei creioane.', 'Câte', 'Câte creioane are Ioana?'],
  ['Bunicul udă florile.', 'Cine', 'Cine udă florile?'],
  ['Matei a venit cu bicicleta.', 'Cu ce', 'Cu ce a venit Matei?'],
  ['Sara a desenat un fluture.', 'Ce', 'Ce a desenat Sara?'],
  ['Copiii se joacă în parc.', 'Unde', 'Unde se joacă copiii?'],
  ['Andrei are șapte ani.', 'Câți', 'Câți ani are Andrei?'],
  ['Mama a cumpărat mere.', 'Ce', 'Ce a cumpărat mama?'],
  ['Trenul pleacă seara.', 'Când', 'Când pleacă trenul?'],
  ['Elena se joacă cu Dan.', 'Cu cine', 'Cu cine se joacă Elena?'],
  ['Vlad a găsit o cheie.', 'Ce', 'Ce a găsit Vlad?'],
  ['Puii dorm în cuib.', 'Unde', 'Unde dorm puii?'],
];
/** A short dialogue: the first line tells who speaks (no dash), the others are what they say (with the dash). */
export const DIALOGUES: string[][] = [
  ['Ana îl vede pe Mihai în parc.', 'Ce faci aici?', 'Îmi caut mingea.', 'Te ajut eu să o găsești.'],
  ['Matei intră în bucătărie.', 'Ce miroase așa de bine?', 'Am făcut plăcintă cu mere.', 'Pot să iau o felie?'],
  ['Sara se uită pe fereastră.', 'Afară ninge.', 'Mergem la săniuș?', 'Mergem după ce îți termini tema.'],
  ['Luca vine acasă de la școală.', 'Cum a fost azi la școală?', 'Am învățat o poezie nouă.', 'Mi-o spui și mie?'],
  ['Bunica o vede pe Ioana cu o carte.', 'Ce carte citești?', 'Citesc o poveste cu un dragon.', 'Mi-o citești și mie diseară?'],
  ['Doi frați se pregătesc de plimbare.', 'Ai luat umbrela?', 'Nu am luat-o.', 'Ia-o acum pentru că plouă.'],
  ['Tudor își caută creionul.', 'Ai văzut creionul meu verde?', 'Este sub bancă.', 'Mulțumesc mult.'],
  ['Elena sună la ușa vecinei.', 'Bună ziua. Pot să mă joc cu Irina?', 'Irina este în curte.', 'Mulțumesc.'],
  ['Vlad se uită la cer.', 'De ce sunt norii gri?', 'Pentru că vine ploaia.', 'Atunci intrăm în casă.'],
  ['Ilinca a găsit un pui de vrabie.', 'Ce facem cu el?', 'Îl punem înapoi în cuib.', 'Unde este cuibul?'],
  ['Radu și Dan joacă fotbal.', 'Cine apără poarta?', 'Apăr eu.', 'Atunci eu încep jocul.'],
  ['Maria vine de la piață cu tata.', 'Ce ați cumpărat?', 'Am luat roșii și castraveți.', 'Facem o salată?'],
];

function scrPunctI(rand: Rand): OrtTask[] {
  const nq = 2 + Math.floor(rand() * 3); // 2–4 questions among six
  const ends = shuffle([
    ...pick(QUESTIONS, nq, rand).map((s) => ({ text: `${s}{}`, answers: ['?'] })),
    ...pick(STATEMENTS, 6 - nq, rand).map((s) => ({ text: `${s}{}`, answers: ['.'] })),
  ], rand);
  const toQ = pick(TO_QUESTION.filter(([, , q]) => fitsRow(q, 'I')), 2, rand);
  const dialogue = one(DIALOGUES, rand);
  return [
    { t: 'fill', heading: 'Scrie în căsuță punctul (.) sau semnul întrebării (?).', items: ends, box: 7 },
    { t: 'rewrite', heading: 'Transformă propoziția în întrebare. Începe cu cuvântul din paranteză.', items: toQ.map(([s, w, q]) => ({ shown: s, hint: `(${w}?)`, answer: q })) },
    {
      t: 'fill', heading: 'Scrie linia de dialog (—) în căsuță doar unde vorbește cineva.',
      items: dialogue.map((line, i) => ({ text: `{}${line}`, answers: [i === 0 ? '(nimic)' : '—'] })), box: 7,
    },
  ];
}

// ───────────────────────── scr:3 — m before b and p (clasa a II-a) ─────────────────────────

/** m before b and p; one gap: the first m before b or p. */
export const M_WORDS = ['împărat', 'împreună', 'îmbrăcat', 'umbrelă', 'umbră', 'câmp', 'timp', 'compot', 'ambulanță', 'lampă', 'pompier', 'bomboană', 'sâmbătă', 'porumbel', 'porumb', 'trompetă', 'limbă', 'tâmplar', 'simplu', 'câmpie', 'scump', 'plimbare', 'complet'];
/** n before another consonant; one gap: the first n before a consonant. */
export const N_WORDS = ['pantof', 'munte', 'dinte', 'cântec', 'lingură', 'plantă', 'prânz', 'încălțat', 'întuneric', 'înghețată', 'îndată', 'vânt', 'fântână', 'bancă', 'ancoră', 'concert', 'dans', 'pensulă', 'lanternă'];
const VOWEL_SET = new Set(['a', 'ă', 'â', 'e', 'i', 'î', 'o', 'u']);
/** The index of the letter m or n the gap is on. */
export function nasalAt(word: string): number {
  const l = letters(word);
  return l.findIndex((ch, i) => (ch === 'm' || ch === 'n') && i + 1 < l.length && !VOWEL_SET.has(l[i + 1]));
}
const withGap = (word: string, at: number, len = 1) => { const l = letters(word); return `${l.slice(0, at).join('')}{}${l.slice(at + len).join('')}`; };
const swapAt = (word: string, at: number, to: string) => { const l = letters(word); l[at] = to; return l.join(''); };
/** A sentence with one word of M_WORDS (its capital kept): the pupil corrects its n into m. */
export const MBP_SENTENCES: [string, string][] = [
  ['Bunicul lucrează la câmp.', 'câmp'],
  ['Am luat umbrela pentru că plouă.', 'umbrela'],
  ['Pompierii au stins focul.', 'Pompierii'],
  ['Sâmbătă mergem la teatru.', 'Sâmbătă'],
  ['Mama a făcut compot de mere.', 'compot'],
  ['Porumbelul stă pe acoperiș.', 'Porumbelul'],
  ['Împăratul avea trei fii.', 'Împăratul'],
  ['Ne-am plimbat prin parc.', 'plimbat'],
  ['Ambulanța a sosit repede.', 'Ambulanța'],
  ['Lampa de pe birou s-a stins.', 'Lampa'],
  ['Ana cântă la trompetă.', 'trompetă'],
  ['Am cules porumb din grădină.', 'porumb'],
  ['Am ajuns la timp la școală.', 'timp'],
  ['Tâmplarul a făcut o masă.', 'Tâmplarul'],
  ['Pisica stă la umbră.', 'umbră'],
  ['Iarna ne îmbrăcăm gros.', 'îmbrăcăm'],
];
/** The sentence with its m before b or p written n. */
export function wrongNasal(sentence: string, word: string): string {
  return sentence.replace(word, swapAt(word, nasalAt(word), 'n'));
}

function scrMbp(rand: Rand): OrtTask[] {
  const words = shuffle([...pick(M_WORDS, 5, rand), ...pick(N_WORDS, 3, rand)], rand);
  const choose = pick(M_WORDS.filter((w) => !words.includes(w)), 5, rand);
  return [
    { t: 'fill', heading: 'Completează cu m sau n.', items: words.map((w) => ({ text: withGap(w, nasalAt(w)), answers: [letters(w)[nasalAt(w)]] })), box: 6, cols: 2 },
    { t: 'choice', heading: 'Încercuiește cuvântul scris corect.', items: choose.map((w) => ({ text: '{}', ...options(w, [swapAt(w, nasalAt(w), 'n')], rand) })), cols: 2 },
    {
      t: 'rewrite', heading: 'Un cuvânt este scris greșit. Scrie propoziția corect.',
      items: pick(MBP_SENTENCES.filter(([, w]) => ![...words, ...choose].some((x) => w.toLocaleLowerCase('ro').startsWith(x.slice(0, 4)))), 2, rand).map(([s, w]) => ({ shown: wrongNasal(s, w), answer: s })),
    },
  ];
}

// ───────────────────────── scr:4 — într-un / într-o / dintr-un / dintr-o (clasa a II-a) ─────────────────────────

/** „___” is the gap; `in`: something is or goes inside, `din`: it comes out of; the gender of the noun after the gap. */
export const INTR: [string, 'in' | 'din', 'm' | 'f'][] = [
  ['Pisica doarme ___ coș.', 'in', 'm'],
  ['Am pus florile ___ vază.', 'in', 'f'],
  ['Peștii înoată ___ acvariu.', 'in', 'm'],
  ['Locuim ___ bloc înalt.', 'in', 'm'],
  ['Puiul de vrabie stă ___ cuib.', 'in', 'm'],
  ['Mergem ___ excursie la munte.', 'in', 'f'],
  ['Bunica păstrează nasturii ___ cutie.', 'in', 'f'],
  ['Veverița se ascunde ___ scorbură.', 'in', 'f'],
  ['Am scris tema ___ caiet nou.', 'in', 'm'],
  ['Laptele este ___ cană albastră.', 'in', 'f'],
  ['Ursul doarme ___ bârlog.', 'in', 'm'],
  ['Ne-am ascuns ___ cort.', 'in', 'm'],
  ['Mihai bea apă ___ pahar.', 'din', 'm'],
  ['Puiul a ieșit ___ ou.', 'din', 'm'],
  ['Am scos o bomboană ___ cutie.', 'din', 'f'],
  ['Fluturele zboară ___ floare în alta.', 'din', 'f'],
  ['Iepurele a sărit ___ tufiș.', 'din', 'm'],
  ['Sara a scos o carte ___ ghiozdan.', 'din', 'm'],
  ['Bunicul a adus apă ___ fântână.', 'din', 'f'],
  ['Vulpea a ieșit ___ vizuină.', 'din', 'f'],
  ['Am gustat ___ prăjitură.', 'din', 'f'],
  ['Elevii au venit ___ altă școală.', 'din', 'f'],
];
export const intrForm = (dir: 'in' | 'din', g: 'm' | 'f') => `${dir === 'in' ? 'într' : 'dintr'}-${g === 'm' ? 'un' : 'o'}`;
const unhyphen = (form: string) => form.replace('-', '');

function scrIntr(rand: Rand): OrtTask[] {
  const all = shuffle(INTR, rand);
  const fill = all.slice(0, 4);
  const choose = all.slice(4, 7);
  const fix = all.slice(7, 9);
  return [
    { t: 'fill', heading: 'Completează cu într-un, într-o, dintr-un sau dintr-o.', items: fill.map(([s, d, g]) => ({ text: s.replace('___', '{_}'), answers: [intrForm(d, g)] })), box: 24 },
    {
      t: 'choice', heading: 'Încercuiește forma potrivită.',
      items: choose.map(([s, d, g]) => ({ text: s.replace('___', '{}'), ...options(intrForm(d, g), [intrForm(d, g === 'm' ? 'f' : 'm')], rand) })),
    },
    {
      t: 'rewrite', heading: 'Lipsește cratima. Scrie propoziția corect.',
      items: fix.map(([s, d, g]) => ({ shown: s.replace('___', unhyphen(intrForm(d, g))), answer: s.replace('___', intrForm(d, g)) })),
    },
  ];
}

// ───────────────────────── scr:5, scr:6 — sa / s-a, sau / s-au (clasa a II-a) ─────────────────────────

/** The past participles after s-a / s-au in the pools (the rule table of the test). */
export const PARTICIPLES = new Set([
  'trezit', 'ascuns', 'oprit', 'îmbrăcat', 'vărsat', 'topit', 'spălat', 'bucurat', 'liniștit', 'urcat', 'jucat', 'dus', 'împăcat', 'întâlnit', 'speriat',
  'îngălbenit', 'deschis', 'așezat', 'risipit', 'copt', 'aprins', 'întors', 'întrebat', 'gândit', 'culcat', 'rupt', 'pierdut', 'uscat',
]);
/** The feminine nouns „sa” belongs to in the pools. */
export const OWNED = new Set(['sora', 'mama', 'bicicleta', 'mingea', 'cartea', 'bunica', 'păpușa', 'prietena', 'verișoara', 'colega', 'căsuța', 'jucăria', 'rochia']);
/** „___” are the gaps, the answers in order. */
export const SA: [string, string[]][] = [
  ['Mihai ___ trezit devreme.', ['s-a']],
  ['Cățelul ___ ascuns în cușcă.', ['s-a']],
  ['Ploaia ___ oprit la prânz.', ['s-a']],
  ['Ana ___ îmbrăcat repede.', ['s-a']],
  ['Laptele ___ vărsat pe masă.', ['s-a']],
  ['Zăpada ___ topit.', ['s-a']],
  ['Luca ___ spălat pe mâini.', ['s-a']],
  ['Bunica ___ bucurat de flori.', ['s-a']],
  ['Vântul ___ liniștit.', ['s-a']],
  ['Pisica ___ urcat în copac.', ['s-a']],
  ['Bebelușul ___ culcat.', ['s-a']],
  ['Radu a desenat-o pe sora ___.', ['sa']],
  ['Pisoiul doarme lângă mama ___.', ['sa']],
  ['Ilinca a venit cu bicicleta ___ nouă.', ['sa']],
  ['Matei se joacă cu mingea ___.', ['sa']],
  ['Vlad citește cartea ___ preferată.', ['sa']],
  ['Elena a mers la bunica ___.', ['sa']],
  ['Ariciul doarme în căsuța ___.', ['sa']],
  ['Sara ___ jucat cu păpușa ___.', ['s-a', 'sa']],
  ['Andrei ___ împăcat cu sora ___.', ['s-a', 'sa']],
  ['Ema ___ întâlnit cu verișoara ___.', ['s-a', 'sa']],
  ['Tudor ___ dus la prietena ___.', ['s-a', 'sa']],
];
export const SAU: [string, string[]][] = [
  ['Copiii ___ jucat în zăpadă.', ['s-au']],
  ['Frunzele ___ îngălbenit.', ['s-au']],
  ['Prietenii ___ întâlnit în parc.', ['s-au']],
  ['Florile ___ deschis dimineața.', ['s-au']],
  ['Băieții ___ spălat pe mâini.', ['s-au']],
  ['Pisicile ___ ascuns sub pat.', ['s-au']],
  ['Elevii ___ așezat în bănci.', ['s-au']],
  ['Norii ___ risipit.', ['s-au']],
  ['Bunicii ___ bucurat de vizită.', ['s-au']],
  ['Merele ___ copt.', ['s-au']],
  ['Luminile ___ aprins.', ['s-au']],
  ['Rândunelele ___ întors.', ['s-au']],
  ['Vrei lapte ___ suc?', ['sau']],
  ['Mergem la munte ___ la mare?', ['sau']],
  ['Desenezi cu creionul ___ cu pensula?', ['sau']],
  ['Ia o pară ___ un măr.', ['sau']],
  ['Mâine ___ poimâine vine bunica.', ['sau']],
  ['Ne jucăm afară ___ în casă?', ['sau']],
  ['Citești o poveste ___ o poezie?', ['sau']],
  ['Vii cu bicicleta ___ pe jos?', ['sau']],
  ['Poți scrie cu stiloul ___ cu pixul.', ['sau']],
  ['Copiii ___ întrebat: mergem la munte ___ la mare?', ['s-au', 'sau']],
  ['Fetele ___ gândit dacă iau mere ___ pere.', ['s-au', 'sau']],
];
/** The sentence with its gaps filled. */
export function filledGaps(s: string, answers: string[]): string {
  let k = 0;
  return s.replace(/___/g, () => answers[k++]);
}

function scrPair(rand: Rand, pool: [string, string[]][], forms: [string, string]): OrtTask[] {
  const all = shuffle(pool, rand);
  const singles = all.filter(([, a]) => a.length === 1);
  // the fill task: three sentences and one with both forms, at least one of each form
  const pairs = all.filter(([, a]) => a.length === 2);
  const a = singles.filter(([, x]) => x[0] === forms[0]);
  const b = singles.filter(([, x]) => x[0] === forms[1]);
  const fill = shuffle([a[0], b[0], one([a[1], b[1]], rand), pairs[0]], rand);
  const rest = singles.filter((s) => !fill.includes(s));
  const choose = shuffle([...rest.filter(([, x]) => x[0] === forms[0]).slice(0, 2), ...rest.filter(([, x]) => x[0] === forms[1]).slice(0, 2)], rand).slice(0, 3);
  const fix = rest.filter((s) => !choose.includes(s)).slice(0, 2);
  const wrong = (f: string) => (f === forms[0] ? forms[1] : forms[0]);
  return [
    { t: 'fill', heading: `Completează cu ${forms[0]} sau ${forms[1]}.`, items: fill.map(([s, ans]) => ({ text: s.replace(/___/g, '{_}'), answers: ans })), box: 16 },
    { t: 'choice', heading: 'Încercuiește forma potrivită.', items: choose.map(([s, [ans]]) => ({ text: s.replace('___', '{}'), ...options(ans, [wrong(ans)], rand) })) },
    { t: 'rewrite', heading: 'Forma este greșită. Scrie propoziția corect.', items: fix.map(([s, [ans]]) => ({ shown: filledGaps(s, [wrong(ans)]), answer: filledGaps(s, [ans]) })) },
  ];
}

// ───────────────────────── scr:7 — â and î (clasa a II-a) ─────────────────────────

/** Words with â or î: the gap is in brackets; „+” marks the end of a prefix (neînțeles: ne+[î]nțeles). */
export const AI_WORDS = [
  '[î]nger', '[î]nghețată', '[î]ncet', '[î]not', '[î]mpărat', '[î]ntâi', '[î]nalt', '[î]ntuneric', '[î]ndată',
  'cobor[î]', 'hotăr[î]', 'izvor[î]',
  'ne+[î]nțeles', 're+[î]ncepe', 'ne+[î]ncetat', 'ne+[î]nfricat',
  'p[â]ine', 'c[â]ine', 'm[â]nă', 'r[â]u', 'rom[â]n', 't[â]năr', 'c[â]mp', 'v[â]nt', 'g[â]nd', 'c[â]ntec', 'm[â]ine', 'l[â]nă', 'f[â]ntână', 'm[â]ncare', 'c[â]rtiță', 'br[â]nză', 'l[â]ngă', 'ur[â]t',
];
/** The word of an entry, its letters and the index of the gap. */
export function aiParts(entry: string): { word: string; at: number; prefix: boolean } {
  const prefix = entry.includes('+[');
  const plain = entry.replace('+', '');
  const at = letters(plain).indexOf('[');
  return { word: plain.replace(/[[\]]/g, ''), at, prefix };
}
/** The rule: î at the start, at the end and right after a prefix; â anywhere else. */
export function aiRule(word: string, at: number, prefix: boolean): 'î' | 'â' {
  return at === 0 || at === letters(word).length - 1 || prefix ? 'î' : 'â';
}
/** A sentence with a word that has â or î (the gap of the wrong form in brackets; „+” after a prefix): the pupil corrects it. */
export const AI_SENTENCES = [
  'C[â]inele doarme lângă ușă.', 'Bunica a copt p[â]ine.', 'Ana are m[â]inile curate.', 'R[â]ul curge la vale.', '[Î]nghețata este rece.',
  'Copiii [î]nvață o poezie.', 'V[â]ntul bate tare.', 'M[â]ine mergem la bunici.', 'Ana a cobor[â]t scările.', 'Ilinca este ne+[î]nfricată.',
  'Am auzit un c[â]ntec frumos.',
];
/** A sentence of AI_SENTENCES as printed: right, or with its bracketed letter swapped (â ↔ î). */
export function aiSentence(entry: string, wrong: boolean): string {
  return entry.replace('+', '').replace(/\[(.)\]/, (_, ch: string) => (!wrong ? ch : ch === 'â' ? 'î' : ch === 'î' ? 'â' : ch === 'Î' ? 'Â' : 'Î'));
}

function scrAi(rand: Rand): OrtTask[] {
  const ii = AI_WORDS.filter((e) => !e.includes('[â]'));
  const aa = AI_WORDS.filter((e) => e.includes('[â]'));
  const words = shuffle([...pick(aa, 4, rand), ...pick(ii, 4, rand)], rand);
  const rest = shuffle(AI_WORDS.filter((e) => !words.includes(e)), rand).slice(0, 5);
  return [
    {
      t: 'fill', heading: 'Completează cu â sau î.', cols: 2, box: 6,
      items: words.map((e) => { const p = aiParts(e); return { text: withGap(p.word, p.at), answers: [aiRule(p.word, p.at, p.prefix)] }; }),
    },
    {
      t: 'choice', heading: 'Încercuiește cuvântul scris corect.', cols: 2,
      items: rest.map((e) => { const p = aiParts(e); const right = aiRule(p.word, p.at, p.prefix); return { text: '{}', ...options(p.word, [swapAt(p.word, p.at, right === 'î' ? 'â' : 'î')], rand) }; }),
    },
    { t: 'rewrite', heading: 'Un cuvânt este scris greșit. Scrie propoziția corect.', items: pick(AI_SENTENCES, 2, rand).map((s) => ({ shown: aiSentence(s, true), answer: aiSentence(s, false) })) },
  ];
}

// ───────────────────────── scr:8 — x (clasa a II-a) ─────────────────────────

/** A word with x and how it is often written wrong (as it sounds: cs, gz). */
export const X_WORDS: [string, string][] = [
  ['taxi', 'tacsi'], ['pix', 'pics'], ['examen', 'egzamen'], ['excursie', 'ecscursie'], ['exercițiu', 'egzercițiu'], ['exemplu', 'egzemplu'],
  ['expoziție', 'ecspoziție'], ['xilofon', 'csilofon'], ['saxofon', 'sacsofon'], ['galaxie', 'galacsie'], ['text', 'tecst'], ['oxigen', 'ocsigen'],
  ['explicație', 'ecsplicație'], ['excelent', 'ecscelent'],
];
/** Sentences for the word bank: „___” is the word of X_WORDS given after it. */
export const X_FILL: [string, string][] = [
  ['Am mers la gară cu un ___.', 'taxi'],
  ['Scriu tema cu un ___ albastru.', 'pix'],
  ['Mâine plecăm în ___ la munte.', 'excursie'],
  ['Ana cântă la ___ în orchestra școlii.', 'xilofon'],
  ['Am rezolvat fiecare ___ din manual.', 'exercițiu'],
  ['Am vizitat o ___ de pictură.', 'expoziție'],
  ['Peștii au nevoie de ___ în apă.', 'oxigen'],
  ['Am citit un ___ despre albine.', 'text'],
  ['Tata cântă la ___ în fanfară.', 'saxofon'],
  ['Învățătoarea ne-a dat un ___ pe tablă.', 'exemplu'],
];
/** A sentence with a word of X_WORDS written wrong: the right sentence and the wrong form in it. */
export const X_SENTENCES: [string, string, string][] = [
  ['Mergem cu taxiul la aeroport.', 'taxiul', 'tacsiul'],
  ['Mi-am pierdut pixul.', 'pixul', 'picsul'],
  ['Ne pregătim de examen.', 'examen', 'egzamen'],
  ['Clasa noastră pleacă în excursie.', 'excursie', 'ecscursie'],
  ['Am rezolvat primul exercițiu.', 'exercițiu', 'egzercițiu'],
  ['Mihai cântă la xilofon.', 'xilofon', 'csilofon'],
  ['Mergem la o expoziție de flori.', 'expoziție', 'ecspoziție'],
  ['Am văzut un film despre galaxie.', 'galaxie', 'galacsie'],
  ['Plantele produc oxigen.', 'oxigen', 'ocsigen'],
];

function scrX(rand: Rand): OrtTask[] {
  const fill = pick(X_FILL, 4, rand);
  const used = new Set(fill.map(([, w]) => w));
  const choose = pick(X_WORDS.filter(([w]) => !used.has(w)), 4, rand);
  const fix = pick(X_SENTENCES.filter(([, w]) => !used.has(w.replace(/ul$/, ''))), 2, rand);
  return [
    { t: 'choice', heading: 'Încercuiește cuvântul scris corect.', cols: 2, items: choose.map(([w, bad]) => ({ text: '{}', ...options(w, [bad], rand) })) },
    { t: 'fill', heading: 'Completează propozițiile cu un cuvânt din chenar.', bank: shuffle(fill.map(([, w]) => w), rand), items: fill.map(([s, w]) => ({ text: s.replace('___', '{_}'), answers: [w] })), box: 26 },
    { t: 'rewrite', heading: 'Un cuvânt este scris greșit. Scrie propoziția corect.', items: fix.map(([s, w, bad]) => ({ shown: s.replace(w, bad), answer: s })) },
  ];
}

// ───────────────────────── scr:9 — ! , : (clasa a II-a) ─────────────────────────

export const EXCLAMATIONS = [
  'Ce frumos ninge', 'Ura, a venit vacanța', 'Vai, ce frig e afară', 'Bravo, ai câștigat', 'Ce tort mare', 'Ce bine ne-am distrat',
  'Ura, am luat premiul', 'Ce flori frumoase ai', 'Ce repede aleargă iepurele', 'Vai, mi-a căzut înghețata',
];
/** Sentences with their commas (an enumeration, a name called): printed without them. */
export const COMMAS = [
  'Am cumpărat mere, pere, prune și struguri.', 'În ghiozdan am un caiet, o carte și un penar.', 'Ana, vino la masă!', 'Radu, ai terminat tema?',
  'Pe pajiște sunt maci, margarete și albăstrele.', 'Bunica are găini, rațe și gâște.', 'Vino repede, Mihai!', 'Ce faci, Ioana?',
  'Copii, ascultați povestea!', 'Pe masă sunt farfurii, pahare și linguri.', 'Doamna învățătoare, am terminat!', 'Luni, marți și miercuri avem sport.',
];
/** Boxes „{}” for two points or a comma, the signs in order. */
export const COLONS: [string, string[]][] = [
  ['Am cumpărat fructe{} mere{} pere și prune.', [':', ',']],
  ['În penar am trei lucruri{} un creion{} o radieră și o riglă.', [':', ',']],
  ['La grădina zoologică am văzut animale{} lei{} urși și zebre.', [':', ',']],
  ['În grădină cresc legume{} roșii{} ardei și castraveți.', [':', ',']],
  ['Am trei prieteni{} Ana{} Mihai și Radu.', [':', ',']],
  ['Bunicul a strigat{} „Veniți la masă!”', [':']],
  ['Tata ne-a întrebat{} „Cine vrea înghețată?”', [':']],
  ['Învățătoarea a spus{} „Deschideți caietele!”', [':']],
  ['Ana a întrebat{} „Când vine bunica?”', [':']],
];

function scrPunctII(rand: Rand): OrtTask[] {
  const ends = shuffle([
    ...pick(EXCLAMATIONS, 2, rand).map((s) => ({ text: `${s}{}`, answers: ['!'] })),
    ...pick(QUESTIONS, 2, rand).map((s) => ({ text: `${s}{}`, answers: ['?'] })),
    ...pick(STATEMENTS, 2, rand).map((s) => ({ text: `${s}{}`, answers: ['.'] })),
  ], rand);
  const commas = pick(COMMAS, 2, rand);
  const colons = pick(COLONS, 3, rand);
  return [
    { t: 'fill', heading: 'Scrie la sfârșit semnul potrivit: . ? sau !', items: ends, box: 7, cols: 2 },
    { t: 'rewrite', heading: 'Lipsesc virgulele. Scrie propoziția cu virgulele la locul lor.', items: commas.map((s) => ({ shown: s.replace(/,/g, ''), answer: s })) },
    { t: 'fill', heading: 'Scrie în fiecare căsuță două puncte (:) sau virgulă (,).', items: colons.map(([s, a]) => ({ text: s, answers: a })), box: 6 },
  ];
}

// ───────────────────────── grl — the letter groups (clasa I, a II-a) ─────────────────────────

export const GROUPS = ['ce', 'ci', 'ge', 'gi', 'che', 'chi', 'ghe', 'ghi'] as const;
export type Group = (typeof GROUPS)[number];
/**
 * Pictured words with their group (never a word whose plural changes only the group at the end, as minge / mingi, where the
 * picture could stand for both).
 */
export const GROUP_PICTURES: [string, Group, string][] = [
  ['ceapă', 'ce', '🧅'], ['ceas', 'ce', '🕒'], ['cerb', 'ce', '🦌'], ['rinocer', 'ce', '🦏'],
  ['cireșe', 'ci', '🍒'], ['ciupercă', 'ci', '🍄'], ['ciocolată', 'ci', '🍫'], ['bicicletă', 'ci', '🚲'], ['arici', 'ci', '🦔'],
  ['geam', 'ge', '🪟'], ['fulger', 'ge', '⚡'],
  ['girafă', 'gi', '🦒'],
  ['cheie', 'che', '🔑'], ['ochelari', 'che', '👓'],
  ['chitară', 'chi', '🎸'], ['ochi', 'chi', '👁️'], ['rechin', 'chi', '🦈'], ['rochie', 'chi', '👗'],
  ['înghețată', 'ghe', '🍦'], ['ghem', 'ghe', '🧶'], ['gheață', 'ghe', '🧊'],
  ['ghiozdan', 'ghi', '🎒'],
];
/** Words with one group only (no other group of letters in them), to read, sort and write. */
export const GROUP_WORDS_BY: Record<Group, string[]> = {
  ce: ['ceapă', 'ceas', 'cerc', 'cer', 'cerb', 'dulce', 'zece', 'cercel', 'ceai', 'rinocer', 'rece', 'pace'],
  ci: ['cireașă', 'ciupercă', 'cinci', 'ciocan', 'ciorap', 'arici', 'bicicletă', 'ciocolată', 'cină', 'pici', 'ciorbă', 'nuci'],
  ge: ['geam', 'geantă', 'ger', 'gem', 'fulger', 'înger', 'merge', 'fuge', 'deget', 'alege'],
  gi: ['girafă', 'gimnastică', 'pagină', 'regină', 'magie', 'fragi', 'covrigi', 'argint', 'frigider'],
  che: ['cheie', 'ureche', 'ochelari', 'pereche', 'chec', 'veche'],
  chi: ['chitară', 'ochi', 'rechin', 'rochie', 'chibrit', 'chiflă', 'unchi', 'chiuvetă', 'chiar'],
  ghe: ['ghem', 'gheață', 'gheată', 'înghețată', 'ghepard', 'ghețuș'],
  ghi: ['ghiozdan', 'ghindă', 'unghie', 'ghid', 'ghidon', 'ghinion'],
};
/** The index (in letters) of the group in a word: its first place. */
export function groupIndex(word: string, g: string): number {
  const at = word.indexOf(g);
  return at === -1 ? -1 : letters(word.slice(0, at)).length;
}
/** Noun phrases with a box where the group goes, the article or the number telling singular from plural. */
export const GROUP_PHRASES: [string, Group][] = [
  ['o ure{}', 'che'], ['două ure{}', 'chi'], ['un ari{}', 'ci'], ['o min{}', 'ge'], ['două min{}', 'gi'], ['un șoare{}', 'ce'], ['doi șoare{}', 'ci'],
  ['o {}apă', 'ce'], ['un {}ozdan', 'ghi'], ['o {}tară', 'chi'], ['un {}rb', 'ce'], ['o {}rafă', 'gi'], ['un {}m', 'ghe'], ['o {}antă', 'ge'],
  ['un {}orap', 'ci'], ['o {}ie', 'che'], ['un o{}', 'chi'], ['o ro{}e', 'chi'], ['un re{}n', 'chi'], ['o în{}țată', 'ghe'], ['un {}d', 'ghi'],
  ['o {}ndă', 'ghi'], ['un în{}r', 'ge'], ['o pa{}nă', 'gi'], ['o pere{}', 'che'],
];
/** An example sentence for each group (the answers page of the writing task). */
const GROUP_EXAMPLES: Record<Group, string> = {
  ce: 'Pe cer zboară un avion.', ci: 'Am cules cireșe din grădină.', ge: 'Afară este ger.', gi: 'Girafa are gâtul lung.',
  che: 'Am deschis ușa cu cheia.', chi: 'Ana cântă la chitară.', ghe: 'Copiii mănâncă înghețată.', ghi: 'Ghiozdanul meu este greu.',
};
/** Pairs of groups that are easy to mix up, sorted side by side. */
const GROUP_PAIRS: [Group, Group][] = [['ce', 'ci'], ['ge', 'gi'], ['che', 'chi'], ['ghe', 'ghi'], ['ce', 'che'], ['gi', 'ghi'], ['ci', 'chi'], ['ge', 'ghe']];

function grlI(rand: Rand): OrtTask[] {
  const cards = pick(GROUP_PICTURES, 6, rand).map(([word, g, pic]) => ({ pic, word, at: groupIndex(word, g), len: letters(g).length }));
  const shownWords = new Set(cards.map((c) => c.word));
  const [ga, gb] = one(GROUP_PAIRS, rand);
  const wa = pick(GROUP_WORDS_BY[ga].filter((w) => !shownWords.has(w)), 3, rand);
  const wb = pick(GROUP_WORDS_BY[gb].filter((w) => !shownWords.has(w)), 3, rand);
  const others = shuffle(GROUPS.filter((g) => g !== ga && g !== gb), rand).slice(0, 2);
  return [
    { t: 'cards', heading: 'Scrie grupul de litere care lipsește.', bank: [...GROUPS], cards },
    { t: 'sort', heading: `Citește cuvintele. Scrie-le în coloana grupului lor: ${ga} sau ${gb}.`, bank: shuffle([...wa, ...wb], rand), columns: [ga, gb], answers: [wa, wb], rows: 3 },
    { t: 'write', heading: `Scrie un cuvânt cu ${others[0]} și un cuvânt cu ${others[1]}.`, prompts: [`${others[0]}:`, `${others[1]}:`], half: true, answer: `de exemplu: ${GROUP_WORDS_BY[others[0]][0]}, ${GROUP_WORDS_BY[others[1]][0]}` },
  ];
}

function grlII(rand: Rand): OrtTask[] {
  const phrases = pick(GROUP_PHRASES, 8, rand);
  const quartet: Group[] = rand() < 0.5 ? ['ce', 'ci', 'ge', 'gi'] : ['che', 'chi', 'ghe', 'ghi'];
  const sorted = quartet.map((g) => pick(GROUP_WORDS_BY[g], 2, rand));
  const write = shuffle(GROUPS.filter((g) => !quartet.includes(g)), rand).slice(0, 2);
  return [
    { t: 'fill', heading: 'Completează cu ce, ci, ge, gi, che, chi, ghe sau ghi.', items: phrases.map(([p, g]) => ({ text: p, answers: [g] })), box: 10, cols: 2 },
    { t: 'sort', heading: 'Scrie fiecare cuvânt în coloana grupului său.', bank: shuffle(sorted.flat(), rand), columns: quartet, answers: sorted, rows: 2 },
    {
      t: 'write', heading: `Scrie câte o propoziție cu un cuvânt care are grupul ${write[0]}, apoi grupul ${write[1]}.`, prompts: [`${write[0]}:`, `${write[1]}:`],
      answer: `de exemplu: ${GROUP_EXAMPLES[write[0]]} ${GROUP_EXAMPLES[write[1]]}`,
    },
  ];
}

// ───────────────────────── dif — the vowel groups (clasa I, a II-a) ─────────────────────────

export const VGROUPS = ['oa', 'ea', 'ia', 'ie', 'ua', 'uă'] as const;
export type VGroup = (typeof VGROUPS)[number];
/** Pictured words, the vowel group to complete (never after c or g, where e and i only mark the sound: ceapă, gheață). */
export const VGROUP_PICTURES: [string, VGroup, string][] = [
  ['floare', 'oa', '🌷'], ['soare', 'oa', '☀️'], ['vioară', 'oa', '🎻'], ['broască', 'oa', '🐸'], ['foarfecă', 'oa', '✂️'],
  ['țestoasă', 'oa', '🐢'], ['șoarece', 'oa', '🐭'], ['stea', 'ea', '⭐'], ['dovleac', 'ea', '🎃'], ['găleată', 'ea', '🪣'], ['iepure', 'ie', '🐇'],
  ['piersică', 'ie', '🍑'], ['piatră', 'ia', '🪨'],
];
/** Words and every vowel group in them (diphthongs only: no hiatus, no group after c or g). */
export const VGROUP_WORDS: [string, VGroup[]][] = [
  ['floare', ['oa']], ['soare', ['oa']], ['școală', ['oa']], ['noapte', ['oa']], ['coadă', ['oa']], ['poartă', ['oa']], ['ploaie', ['oa', 'ie']], ['oaie', ['oa', 'ie']],
  ['broască', ['oa']], ['vioară', ['oa']], ['toamnă', ['oa']], ['roată', ['oa']],
  ['seară', ['ea']], ['stea', ['ea']], ['dovleac', ['ea']], ['găleată', ['ea']], ['leagăn', ['ea']], ['fereastră', ['ea']], ['dimineață', ['ea']],
  ['iarnă', ['ia']], ['piatră', ['ia']], ['băiat', ['ia']], ['viață', ['ia']], ['iarbă', ['ia']], ['iapă', ['ia']],
  ['iepure', ['ie']], ['piersică', ['ie']], ['pieptene', ['ie']], ['ied', ['ie']], ['miere', ['ie']], ['pietre', ['ie']],
  ['ziua', ['ua']], ['steaua', ['ea', 'ua']],
  ['două', ['uă']], ['ouă', ['uă']], ['nouă', ['uă']], ['plouă', ['uă']], ['rouă', ['uă']],
];
/** Words without any of the groups, to circle among (no a, e, i, o, u next to another vowel). */
export const PLAIN_WORDS = ['masă', 'casă', 'pisică', 'munte', 'lună', 'carte', 'minge', 'tren', 'pom', 'lapte', 'nas', 'urs', 'tobă', 'nor', 'mere', 'drum'];
/** A word with a box for its vowel group: only one group of VGROUPS makes a word of it. */
export const VGROUP_FILL: [string, VGroup][] = [
  ['s{}re', 'oa'], ['n{}pte', 'oa'], ['c{}dă', 'oa'], ['p{}rtă', 'oa'], ['șc{}lă', 'oa'], ['pl{}ie', 'oa'], ['t{}mnă', 'oa'], ['r{}tă', 'oa'],
  ['s{}ră', 'ea'], ['st{}', 'ea'], ['dimin{}ță', 'ea'], ['fer{}stră', 'ea'],
  ['{}rnă', 'ia'], ['p{}tră', 'ia'], ['bă{}t', 'ia'], ['v{}ță', 'ia'],
  ['{}pure', 'ie'], ['p{}rsică', 'ie'], ['p{}ptene', 'ie'],
  ['zi{}', 'ua'], ['stea{}', 'ua'],
  ['o{}', 'uă'],
];
/** A word and how a child may write it without its vowel group. */
export const VGROUP_SPELL: [string, string][] = [
  ['soare', 'sore'], ['școală', 'școlă'], ['ploaie', 'ploae'], ['iepure', 'epure'], ['băiat', 'băat'], ['femeie', 'femee'], ['seară', 'sară'],
  ['două', 'doă'], ['ziua', 'ziva'], ['fereastră', 'ferestră'], ['dimineață', 'dimineță'], ['floare', 'flore'], ['toamnă', 'tomnă'], ['piatră', 'pitră'],
];

function difI(rand: Rand): OrtTask[] {
  const pics = shuffle(VGROUP_PICTURES, rand);
  // six cards to complete with at least one ea and one ie (or ia), three pictures to name
  const lead = [pics.find(([, g]) => g === 'ea')!, pics.find(([, g]) => g === 'ie' || g === 'ia')!];
  const cards = shuffle([...lead, ...pics.filter((p) => !lead.includes(p)).slice(0, 4)], rand);
  const named = pics.filter((p) => !cards.includes(p)).slice(0, 3);
  const pictured = new Set([...cards, ...named].map(([w]) => w));
  const target = one(['oa', 'ea', 'ia', 'ie'] as VGroup[], rand);
  const yes = pick(VGROUP_WORDS.filter(([w, g]) => g.includes(target) && !pictured.has(w)), 3, rand).map(([w]) => w);
  const no = pick([...PLAIN_WORDS, ...VGROUP_WORDS.filter(([w, g]) => !g.includes(target) && !w.includes(target)).map(([w]) => w)], 3, rand);
  const row = shuffle([...yes, ...no], rand);
  return [
    { t: 'cards', heading: 'Scrie grupul de vocale care lipsește: oa, ea, ia sau ie.', bank: ['oa', 'ea', 'ia', 'ie'], cards: cards.map(([word, g, pic]) => ({ pic, word, at: groupIndex(word, g), len: 2 })) },
    { t: 'circle', heading: `Încercuiește cuvintele în care se află grupul ${target}.`, lines: [{ words: row, marks: row.flatMap((w, i) => (yes.includes(w) ? [i] : [])) }], answers: [yes.join(', ')] },
    { t: 'name', heading: 'Scrie cuvântul sub imagine.', cards: named.map(([word, , pic]) => ({ pic, word })) },
  ];
}

function difII(rand: Rand): OrtTask[] {
  const fill = pick(VGROUP_FILL, 8, rand);
  const cols = shuffle(['oa', 'ea', 'ia', 'ie', 'uă'] as VGroup[], rand).slice(0, 4);
  const sorted = cols.map((g) => pick(VGROUP_WORDS.filter(([, gs]) => gs.length === 1 && gs[0] === g), 2, rand).map(([w]) => w));
  const spell = pick(VGROUP_SPELL, 4, rand);
  return [
    { t: 'fill', heading: 'Completează cu oa, ea, ia, ie, ua sau uă.', items: fill.map(([w, g]) => ({ text: w, answers: [g] })), box: 8, cols: 2 },
    { t: 'sort', heading: 'Scrie fiecare cuvânt în coloana grupului de vocale pe care îl are.', bank: shuffle(sorted.flat(), rand), columns: cols, answers: sorted, rows: 2 },
    { t: 'choice', heading: 'Încercuiește cuvântul scris corect.', cols: 2, items: spell.map(([w, bad]) => ({ text: '{}', ...options(w, [bad], rand) })) },
  ];
}

// ───────────────────────── abc — the alphabet (clasa I, a II-a) ─────────────────────────

/** Words to order alphabetically, by their first letter. */
export const ABC_WORDS: Record<string, string[]> = {
  a: ['arici', 'avion', 'albină', 'ac'], b: ['bec', 'brad', 'balon', 'bufniță'], c: ['casă', 'cal', 'cort', 'cub'], d: ['dinte', 'drum', 'delfin'],
  e: ['elefant', 'elev'], f: ['floare', 'fluture', 'foc'], g: ['gâscă', 'găină'], h: ['hartă'], i: ['iepure', 'inel'], î: ['înger', 'înghețată'],
  j: ['jucărie'], l: ['lună', 'lup', 'lac'], m: ['masă', 'măr', 'melc', 'minge', 'morcov', 'munte'], n: ['nor', 'nas', 'nucă'], o: ['oaie', 'os', 'ou'],
  p: ['pară', 'pește', 'pisică', 'pom', 'pui', 'pălărie'], r: ['rață', 'robot', 'roată'], s: ['sanie', 'seară', 'soare', 'suc', 'stea'],
  ș: ['șarpe', 'școală', 'șoarece'], t: ['tren', 'tobă', 'tort'], ț: ['țestoasă'], u: ['urs', 'ușă'], v: ['vapor', 'vulpe', 'vacă'], z: ['zar', 'zebră', 'zmeu'],
};
/** The letter of a word that orders it among words with the same first letter: the second. */
const second = (w: string) => letters(w)[1];

function abcStrip(blanks: number, rand: Rand): (string | null)[] {
  // the first letter always shown; the blanks spread over the row
  const idx = shuffle(ALPHABET.map((_, i) => i).slice(1), rand).slice(0, blanks);
  return ALPHABET.map((l, i) => (idx.includes(i) ? null : l));
}

/** Words of `k` different first letters, one each. */
function firstLetterSet(k: number, rand: Rand, used: Set<string>): string[] {
  const keys = pick(Object.keys(ABC_WORDS), k, rand);
  return keys.map((key) => {
    const w = one(ABC_WORDS[key].filter((x) => !used.has(x)).length ? ABC_WORDS[key].filter((x) => !used.has(x)) : ABC_WORDS[key], rand);
    used.add(w);
    return w;
  });
}

/** Words of one first letter with different second letters. */
function secondLetterSet(k: number, rand: Rand, avoid: string[]): string[] {
  const keys = Object.keys(ABC_WORDS).filter((key) => !avoid.includes(key) && new Set(ABC_WORDS[key].map(second)).size >= k);
  const key = one(keys, rand);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of shuffle(ABC_WORDS[key], rand)) {
    if (seen.has(second(w)) || out.length === k) continue;
    seen.add(second(w));
    out.push(w);
  }
  return out;
}

const sortedAlpha = (ws: string[]) => [...ws].sort(alphaCompare);

function abcI(rand: Rand): OrtTask[] {
  const used = new Set<string>();
  const groups = [0, 1].map(() => {
    const words = firstLetterSet(4, rand, used);
    return { words, answer: sortedAlpha(words) };
  });
  const middles = pick(ALPHABET.slice(1, -1), 4, rand);
  return [
    { t: 'alpha', heading: 'Completează literele care lipsesc din alfabet.', letters: abcStrip(9, rand) },
    {
      t: 'fill', heading: 'Scrie litera care vine înainte și litera care vine după.', cols: 2, box: 7,
      items: middles.map((l) => { const i = ALPHABET.indexOf(l as (typeof ALPHABET)[number]); return { text: `{}  ${l}  {}`, answers: [ALPHABET[i - 1], ALPHABET[i + 1]] }; }),
    },
    { t: 'order', heading: 'Scrie sub fiecare cuvânt numărul lui în ordinea alfabetică (1, 2, 3, 4), după prima literă.', groups },
  ];
}

function abcII(rand: Rand): OrtTask[] {
  const first = firstLetterSet(5, rand, new Set());
  const a = secondLetterSet(4, rand, []);
  const b = secondLetterSet(4, rand, [a[0][0]]);
  return [
    { t: 'alpha', heading: 'Completează literele care lipsesc din alfabet.', letters: abcStrip(14, rand) },
    { t: 'order', heading: 'Numerotează cuvintele în ordinea alfabetică, după prima literă.', groups: [{ words: first, answer: sortedAlpha(first) }] },
    { t: 'order', heading: 'Aceeași primă literă: numerotează cuvintele după a doua literă.', groups: [{ words: a, answer: sortedAlpha(a) }, { words: b, answer: sortedAlpha(b) }] },
  ];
}

// ───────────────────────── sens — vocabulary (clasa pregătitoare – clasa a II-a) ─────────────────────────

/** Opposites in pictures for clasa pregătitoare: the word and its picture, the opposite and its picture. */
export const OPPOSITE_PICTURES: [string, string, string, string][] = [
  ['zi', '☀️', 'noapte', '🌙'], ['cald', '🔥', 'rece', '❄️'], ['vesel', '😀', 'trist', '😢'], ['repede', '🐇', 'încet', '🐌'], ['mare', '🐘', 'mic', '🐭'],
  ['vară', '🏖️', 'iarnă', '⛄'], ['bătrân', '👴', 'tânăr', '👦'], ['greu', '🪨', 'ușor', '🎈'], ['dulce', '🍬', 'acru', '🍋'], ['zgomot', '📢', 'liniște', '🤫'],
];
/** Words of similar meaning: [word, word, class]: I = also in clasa I. */
export const SYNONYMS: [string, string, 'I' | 'II'][] = [
  ['frumos', 'drăguț', 'I'], ['repede', 'iute', 'I'], ['vesel', 'bucuros', 'I'], ['pom', 'copac', 'I'], ['nea', 'zăpadă', 'I'], ['doctor', 'medic', 'I'],
  ['elev', 'școlar', 'I'], ['frică', 'teamă', 'I'], ['prieten', 'amic', 'I'], ['a alerga', 'a fugi', 'I'], ['drum', 'cale', 'I'], ['liniște', 'tăcere', 'I'],
  ['harnic', 'muncitor', 'I'], ['a termina', 'a sfârși', 'II'], ['mâncare', 'hrană', 'II'], ['a sosi', 'a veni', 'II'], ['trist', 'mâhnit', 'II'],
  ['deștept', 'isteț', 'II'], ['curajos', 'viteaz', 'II'], ['casă', 'locuință', 'II'], ['a începe', 'a porni', 'II'],
];
/** Words of opposite meaning. */
export const ANTONYMS: [string, string, 'I' | 'II'][] = [
  ['mare', 'mic', 'I'], ['cald', 'rece', 'I'], ['zi', 'noapte', 'I'], ['sus', 'jos', 'I'], ['vesel', 'trist', 'I'], ['repede', 'încet', 'I'], ['alb', 'negru', 'I'],
  ['plin', 'gol', 'I'], ['ușor', 'greu', 'I'], ['nou', 'vechi', 'I'], ['bun', 'rău', 'I'], ['curat', 'murdar', 'I'], ['lung', 'scurt', 'I'], ['deschis', 'închis', 'I'],
  ['înalt', 'scund', 'II'], ['a urca', 'a coborî', 'II'], ['a intra', 'a ieși', 'II'], ['a râde', 'a plânge', 'II'], ['început', 'sfârșit', 'II'], ['aproape', 'departe', 'II'],
  ['devreme', 'târziu', 'II'], ['ud', 'uscat', 'II'], ['gros', 'subțire', 'II'], ['a da', 'a lua', 'II'], ['a cumpăra', 'a vinde', 'II'], ['prieten', 'dușman', 'II'],
];
/**
 * Words close in meaning across the pairs (a size, a feeling, a temperature …): never a wrong option of one another, so a
 * choice has one right answer.
 */
export const RELATED: string[][] = [
  ['mare', 'mic', 'înalt', 'scund', 'lung', 'scurt', 'gros', 'subțire'],
  ['vesel', 'trist', 'bucuros', 'mâhnit', 'a râde', 'a plânge'],
  ['cald', 'rece', 'iarnă', 'vară'],
  ['deschis', 'închis', 'a intra', 'a ieși'],
  ['repede', 'încet', 'iute', 'devreme', 'târziu'],
  ['început', 'sfârșit', 'a începe', 'a porni', 'a termina', 'a sfârși'],
  ['a alerga', 'a fugi', 'a sosi', 'a veni', 'a urca', 'a coborî'],
  ['prieten', 'amic', 'dușman'],
  ['frică', 'teamă', 'curajos', 'viteaz'],
  ['deștept', 'isteț', 'harnic', 'muncitor'],
];
const related = (a: string, b: string) => RELATED.some((g) => g.includes(a) && g.includes(b));

/** One right word among two others that are no answer for `word` (another pair, nothing close in meaning). */
function vocabChoice(word: string, right: string, pool: [string, string, string][], rand: Rand): { text: string; options: string[]; answer: number } {
  const others = shuffle(pool.flatMap(([a, b]) => [a, b]).filter((w) => w !== word && w !== right && !related(w, word) && !related(w, right)), rand).slice(0, 2);
  return { text: `${word}:  {}`, ...options(right, others, rand) };
}

/** A sentence with a word to replace by a word of similar meaning: the sentence, the word, its replacement. */
export const SYN_SENTENCES: [string, string, string][] = [
  ['Copilul aleargă repede.', 'repede', 'iute'],
  ['În curte crește un pom înalt.', 'pom', 'copac'],
  ['Mihai este un elev harnic.', 'harnic', 'muncitor'],
  ['Pe dealuri a căzut multă nea.', 'nea', 'zăpadă'],
  ['Medicul ne-a dat un sirop.', 'Medicul', 'Doctorul'],
  ['Ana este o fetiță bucuroasă.', 'bucuroasă', 'veselă'],
  ['În clasă este liniște.', 'liniște', 'tăcere'],
  ['Trenul sosește la prânz.', 'sosește', 'vine'],
  ['Vlad este un băiat curajos.', 'curajos', 'viteaz'],
  ['Ariciul este un animal isteț.', 'isteț', 'deștept'],
];
/** Two pairs close in meaning (mare – mic and înalt – scund): never in one task, where they would answer each other. */
const pairsRelated = (p: [string, string, string], q: [string, string, string]) => [p[0], p[1]].some((a) => related(a, q[0]) || related(a, q[1]));
/** The first `k` pairs of a list with no two close in meaning; the rest after them. */
function apart(list: [string, string, string][], k: number): [string, string, string][] {
  const taken: [string, string, string][] = [];
  for (const p of list) if (taken.length < k && !taken.some((q) => pairsRelated(p, q))) taken.push(p);
  return [...taken, ...list.filter((p) => !taken.includes(p))];
}

/** Words to write next to their partner, the partners in a bank above (so each line has one answer). */
function bankFill(heading: string, pairs: [string, string, string][], k: number, rand: Rand): OrtTask {
  const items = apart(shuffle(pairs, rand), k).slice(0, k).map(([a, b]) => (rand() < 0.5 ? { text: `${a} – {_}`, answers: [b] } : { text: `${b} – {_}`, answers: [a] }));
  return { t: 'fill', heading, bank: shuffle(items.map((it) => it.answers[0]), rand), items, box: 30, cols: 2 };
}

function matchTask(heading: string, pairs: [Side, Side][], rand: Rand): OrtTask {
  const order = shuffle(pairs.map((_, i) => i), rand);
  // no picture or word straight across from its partner
  for (let i = 0; i < order.length; i++) if (order[i] === i) [order[i], order[(i + 1) % order.length]] = [order[(i + 1) % order.length], order[i]];
  return { t: 'match', heading, left: pairs.map(([a]) => a), right: order.map((i) => pairs[i][1]), answer: pairs.map((_, i) => order.indexOf(i)) };
}
const words2 = (pairs: [string, string][]): [Side, Side][] => pairs.map(([a, b]) => [{ text: a }, { text: b }]);

function sensCP(rand: Rand): OrtTask[] {
  const all = shuffle(OPPOSITE_PICTURES, rand);
  const joined = all.slice(0, 5);
  const rows = all.slice(5, 8).map(([word, pic, oppWord, opp], k) => {
    const other = all[(k + 1) % 5][3];
    return { pic, ...options(opp, [other], rand), say: `${word} – ${oppWord}` };
  });
  return [
    matchTask('Unește fiecare imagine cu imaginea care arată opusul.', joined.map(([a, pa, b, pb]) => [{ pic: pa, name: a }, { pic: pb, name: b }]), rand),
    { t: 'pick', heading: 'Încercuiește imaginea care arată opusul.', rows },
  ];
}

function sensSyn(level: 'I' | 'II', rand: Rand): OrtTask[] {
  const pool = SYNONYMS.filter(([, , l]) => level === 'II' || l === 'I');
  const all = apart(shuffle(pool, rand), level === 'I' ? 5 : 4);
  const joined = all.slice(0, level === 'I' ? 5 : 4).map(([a, b]) => (rand() < 0.5 ? [a, b] : [b, a]) as [string, string]);
  const chosen = all.slice(5, 9).map(([a, b]) => (rand() < 0.5 ? vocabChoice(a, b, pool, rand) : vocabChoice(b, a, pool, rand)));
  const tasks: OrtTask[] = [
    matchTask('Unește cuvintele care au sens asemănător.', words2(joined), rand),
    { t: 'choice', heading: 'Încercuiește cuvântul cu sens asemănător.', items: chosen },
  ];
  if (level === 'I') tasks.push(bankFill('Scrie lângă fiecare cuvânt cuvântul din chenar cu sens asemănător.', all.slice(9), 4, rand));
  if (level === 'II') {
    const usedWords = new Set(all.slice(0, 9).flatMap(([a, b]) => [a, b]));
    const free = SYN_SENTENCES.filter(([, w, r]) => !usedWords.has(w.toLocaleLowerCase('ro')) && !usedWords.has(r.toLocaleLowerCase('ro')));
    const sentences = pick(free.length >= 2 ? free : SYN_SENTENCES, 2, rand);
    tasks.push({ t: 'rewrite', heading: 'Înlocuiește cuvântul din paranteză cu unul cu sens asemănător. Scrie propoziția.', items: sentences.map(([s, w, r]) => ({ shown: s, hint: `(${w})`, answer: s.replace(w, r) })) });
  }
  return tasks;
}

function sensAnt(level: 'I' | 'II', rand: Rand): OrtTask[] {
  const pool = ANTONYMS.filter(([, , l]) => level === 'II' || l === 'I');
  const all = apart(shuffle(pool, rand), level === 'I' ? 5 : 4);
  const joined = all.slice(0, level === 'I' ? 5 : 4).map(([a, b]) => (rand() < 0.5 ? [a, b] : [b, a]) as [string, string]);
  const chosen = all.slice(5, 9).map(([a, b]) => (rand() < 0.5 ? vocabChoice(a, b, pool, rand) : vocabChoice(b, a, pool, rand)));
  const tasks: OrtTask[] = [
    matchTask('Unește cuvintele care au sens opus.', words2(joined), rand),
    { t: 'choice', heading: 'Încercuiește cuvântul cu sens opus.', items: chosen },
  ];
  tasks.push(bankFill('Scrie lângă fiecare cuvânt cuvântul din chenar cu sens opus.', all.slice(9), level === 'I' ? 4 : 6, rand));
  return tasks;
}

/** Sentences with a word of two meanings: the sentence, the word, the picture of its meaning and of the other meaning. */
export const HOMONYM_PICTURES: { word: string; pics: [string, string]; meanings: [string, string]; sentences: [string, number][] }[] = [
  { word: 'cheie', pics: ['🔑', '🔧'], meanings: ['cheia de la ușă', 'unealta'], sentences: [['Am descuiat ușa cu cheia.', 0], ['Tata strânge șurubul cu o cheie.', 1], ['Mama a pierdut cheia de la casă.', 0], ['Mecanicul are o cheie mare.', 1]] },
  // not „leu” (🦁 / 🪙): there is no coin of 1 leu, only the banknote
  { word: 'somn', pics: ['😴', '🐟'], meanings: ['dormitul', 'peștele'], sentences: [['Bebelușul are nevoie de somn.', 0], ['Bunicul a prins un somn mare în lac.', 1], ['După joacă, somnul vine repede.', 0], ['Somnul are mustăți lungi.', 1]] },
  { word: 'vas', pics: ['🚢', '🍲'], meanings: ['corabia', 'oala'], sentences: [['Vasul a plecat din port.', 0], ['Supa fierbe într-un vas mare.', 1], ['Pe mare plutește un vas alb.', 0], ['Bunica spală vasul de supă.', 1]] },
];
/** Words of two meanings, the meanings, sentences with the number of the meaning. */
export const HOMONYMS: { word: string; meanings: [string, string]; sentences: [string, 1 | 2][]; examples: [string, string] }[] = [
  {
    word: 'broască', meanings: ['animal care orăcăie', 'încuietoarea ușii'],
    sentences: [['Broasca a sărit în baltă.', 1], ['Cheia nu intră în broasca ușii.', 2], ['O broască verde stă pe o frunză.', 1], ['Tata a pus o broască nouă la ușă.', 2]],
    examples: ['Broasca orăcăie la lac.', 'Am încuiat broasca ușii.'],
  },
  {
    word: 'lac', meanings: ['apă care stă pe loc', 'vopsea care lucește'],
    sentences: [['Rațele înoată pe lac.', 1], ['Tata a dat cu lac pe masa de lemn.', 2], ['Iarna, lacul a înghețat.', 1], ['Lacul de pe dulap s-a uscat repede.', 2]],
    examples: ['Am văzut lebede pe lac.', 'Ușa are un strat de lac.'],
  },
  {
    word: 'toc', meanings: ['partea de sub călcâi a pantofului', 'cutia ochelarilor'],
    sentences: [['Mama poartă pantofi cu toc.', 1], ['Bunicul și-a pus ochelarii în toc.', 2], ['Mi s-a rupt tocul de la cizmă.', 1], ['Tocul ochelarilor este albastru.', 2]],
    examples: ['Pantoful are un toc înalt.', 'Ochelarii stau în toc.'],
  },
  {
    word: 'bancă', meanings: ['scaun lung, în parc', 'locul unde se păstrează banii'],
    sentences: [['Ne-am odihnit pe o bancă în parc.', 1], ['Tata a mers la bancă să depună bani.', 2], ['Pe bancă stă un porumbel.', 1], ['Banca are un seif mare.', 2]],
    examples: ['Bunicii stau pe o bancă.', 'Mama lucrează la o bancă.'],
  },
  {
    word: 'pană', meanings: ['fulg de pasăre', 'roata spartă a unei mașini'],
    sentences: [['Pe jos a căzut o pană de gâscă.', 1], ['Bicicleta a făcut pană.', 2], ['Am găsit în curte o pană de porumbel.', 1], ['Mașina a rămas în pană pe drum.', 2]],
    examples: ['Am găsit o pană albă.', 'Roata mașinii a făcut pană.'],
  },
  {
    word: 'coroană', meanings: ['ce poartă regele pe cap', 'ramurile de sus ale copacului'],
    sentences: [['Regele avea o coroană de aur.', 1], ['Coroana stejarului este foarte deasă.', 2], ['Prințesa și-a pus coroana.', 1], ['Păsările se ascund în coroana copacului.', 2]],
    examples: ['Regina are o coroană strălucitoare.', 'Coroana teiului e plină de flori.'],
  },
];

function sensHom(rand: Rand): OrtTask[] {
  const sets = pick(HOMONYM_PICTURES, 2, rand);
  // both meanings of the first word, one of the second
  const sentences = [...pick(sets[0].sentences.filter(([, m]) => m === 0), 1, rand), ...pick(sets[0].sentences.filter(([, m]) => m === 1), 1, rand)].map((x) => ({ s: sets[0], x }))
    .concat(pick(sets[1].sentences, 1, rand).map((x) => ({ s: sets[1], x })));
  const rows = shuffle(sentences.map(({ s, x: [text, m] }) => ({ text, ...options(s.pics[m], [s.pics[1 - m]], rand), say: `${s.word}: ${s.meanings[m]}` })), rand);
  const words = shuffle(HOMONYMS, rand);
  const two = words.slice(0, 2);
  const third = one(words.slice(2), rand);
  return [
    { t: 'pick', heading: 'Ce înseamnă cuvântul din propoziție? Încercuiește imaginea potrivită.', rows },
    {
      t: 'fill', heading: 'Scrie în căsuță 1 sau 2, după înțelesul cuvântului din propoziție.', box: 7,
      lead: two.map((h) => `${h.word}: 1 – ${h.meanings[0]}; 2 – ${h.meanings[1]}`),
      items: shuffle(two.flatMap((h) => pick(h.sentences.filter(([, m]) => m === 1), 1, rand).concat(pick(h.sentences.filter(([, m]) => m === 2), 1, rand))), rand).map(([s, m]) => ({ text: `${s} {}`, answers: [String(m)] })),
    },
    { t: 'write', heading: `Scrie două propoziții cu cuvântul „${third.word}”, cu cele două înțelesuri: ${third.meanings[0]}; ${third.meanings[1]}.`, prompts: ['', ''], answer: `de exemplu: ${third.examples[0]} ${third.examples[1]}` },
  ];
}

// ───────────────────────── desp — syllables at the end of the row (clasa a II-a) ─────────────────────────

/**
 * Words with their syllables, written out by hand (phonology.ts PHONO_WORDS of three syllables or more, without a vowel
 * sequence, and a few more of clasa a II-a): the hyphen at the end of a row goes between two syllables, with two letters at
 * least on each side (never one letter alone at the end or at the start of a row).
 */
export const SPLIT_WORDS: string[][] = [
  ...PHONO_WORDS.filter((w) => w.syllables.length >= 3 && !/[aeiouăâî]{2}/.test(w.word)).map((w) => w.syllables),
  ...['gră-di-nă', 'pri-mă-va-ră', 'ca-ra-me-lă', 'pă-pu-șă', 'ma-ga-zin', 'mun-ci-tor', 'du-mi-ni-că', 'ca-len-dar', 'lo-co-mo-ti-vă', 'săp-tă-mâ-nă', 'a-ni-ver-sa-re', 'ma-te-ma-ti-că', 'ca-lo-ri-fer'].map((s) => s.split('-')),
];
/** The ways a word can be split at the end of a row: „al-bină”, „albi-nă”. */
export function lineSplits(syl: string[]): string[] {
  const out: string[] = [];
  for (let k = 1; k < syl.length; k++) {
    const left = syl.slice(0, k).join('');
    const right = syl.slice(k).join('');
    if (letters(left).length >= 2 && letters(right).length >= 2) out.push(`${left}-${right}`);
  }
  return out;
}
/** Splits that are wrong: inside a syllable, or one letter alone. */
export function wrongSplits(syl: string[]): string[] {
  const word = syl.join('');
  const l = letters(word);
  const good = new Set(lineSplits(syl));
  const out: string[] = [];
  for (let k = 1; k < l.length; k++) {
    const s = `${l.slice(0, k).join('')}-${l.slice(k).join('')}`;
    if (!good.has(s)) out.push(s);
  }
  return out;
}
const SPLIT_STARTS = ['Ana a scris cuvântul', 'Matei a citit cuvântul', 'Sara a găsit cuvântul', 'Pe tablă scrie', 'Am învățat cuvântul', 'Radu a spus cuvântul'];

function desp(rand: Rand): OrtTask[] {
  const all = shuffle(SPLIT_WORDS.filter((s) => lineSplits(s).length >= 1), rand);
  const circled = all.slice(0, 6).map((syl) => {
    const right = one(lineSplits(syl), rand);
    const wrong = wrongSplits(syl);
    // one letter alone, when the word has a syllable of one letter; else two splits inside a syllable
    const alone = wrong.filter((s) => s.indexOf('-') === 1 || letters(s).length - 1 - letters(s).indexOf('-') === 1);
    const inside = shuffle(wrong.filter((s) => !alone.includes(s)), rand);
    const two = [...shuffle(alone, rand).slice(0, 1), ...inside].slice(0, 2);
    return { text: '{}', ...options(right, two, rand) };
  });
  const many = all.slice(6).filter((s) => lineSplits(s).length >= 2).slice(0, 3);
  const rows = all.slice(6).filter((s) => !many.includes(s) && letters(s.join('')).length >= 7).slice(0, 2);
  const starts = pick(SPLIT_STARTS, 2, rand);
  return [
    { t: 'choice', heading: 'Cuvântul nu are loc pe rând. Încercuiește despărțirea corectă.', items: circled, cols: 2 },
    { t: 'fill', heading: 'Scrie toate felurile în care poți despărți cuvântul la capăt de rând.', items: many.map((s) => ({ text: `${s.join('')}:  {_}`, answers: [lineSplits(s).join('; ')] })), box: 120 },
    { t: 'split', heading: 'Scrie cuvântul din paranteză la sfârșitul rândului. Nu are loc tot: desparte-l corect și continuă pe rândul următor.', items: rows.map((s, i) => ({ start: starts[i], word: s.join(''), answers: lineSplits(s) })) },
  ];
}

// ───────────────────────── the sheets ─────────────────────────

const LEVEL_LONG: Record<OrtLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

interface SetDef {
  title: string;
  short: string;
  instruction: string;
  help?: string;
  note: string;
  build: (rand: Rand) => OrtTask[];
}

/** What every set is and how it is drawn, set 1 first. */
export const ORT_SETS: Record<OrtKind, SetDef[]> = {
  scr: [
    {
      title: 'Majuscula', short: 'majuscula', instruction: 'Scrie cu literă mare la începutul propoziției și numele proprii.',
      help: 'Literă mare: primul cuvânt din propoziție și numele de persoane, animale, localități, ape.',
      note: 'Pentru adult: întrebați „Este numele cuiva sau al unui loc?” și „Este primul cuvânt din propoziție?”.', build: scrCapital,
    },
    {
      title: 'Punctul, semnul întrebării, linia de dialog', short: '. ? și linia de dialog', instruction: 'Pune semnul potrivit.',
      help: 'Punct (.) după ce spunem ceva; semnul întrebării (?) după o întrebare; linia de dialog (—) când vorbește cineva.',
      note: 'Pentru adult: citiți propoziția cu voce tare, o dată ca pe o întrebare, o dată ca pe o spunere; copilul alege semnul.', build: scrPunctI,
    },
    {
      title: 'm înainte de b și p', short: 'm înainte de b și p', instruction: 'Scrie corect cuvintele cu m și n.',
      help: 'Înainte de b și p se scrie m: împinge, sâmbure. Înainte de celelalte consoane se scrie n: pantaloni, cântar.',
      note: 'Pentru adult: copilul se uită la litera de după golul de completat: dacă este b sau p, scrie m.', build: scrMbp,
    },
    {
      title: 'într-un, într-o, dintr-un, dintr-o', short: 'într-un, dintr-o', instruction: 'Scrie corect, cu cratimă.',
      help: 'într-un, într-o: în ceva (stă într-un sertar); dintr-un, dintr-o: din ceva (bea dintr-o sticlă).',
      note: 'Pentru adult: întrebați „Intră sau iese?” (într- / dintr-) și „un coș sau o cutie?” (un / o).', build: scrIntr,
    },
    {
      title: 'sa și s-a', short: 'sa / s-a', instruction: 'Alege sa sau s-a.',
      help: 's-a: înaintea unei acțiuni făcute (s-a ridicat, s-a mirat). sa: a cui este (casa sa, haina sa = a lui, a ei).',
      note: 'Pentru adult: dacă după cuvânt urmează o acțiune („jucat”, „dus”), se scrie s-a; dacă arată al cui este lucrul, sa.', build: (r) => scrPair(r, SA, ['sa', 's-a']),
    },
    {
      title: 'sau și s-au', short: 'sau / s-au', instruction: 'Alege sau sau s-au.',
      help: 's-au: mai mulți au făcut ceva (vecinii s-au mutat). sau: alegi între două (pâine sau covrigi).',
      note: 'Pentru adult: „sau” se poate înlocui cu „ori” (lapte ori suc); „s-au” stă înaintea unei acțiuni făcute de mai mulți.', build: (r) => scrPair(r, SAU, ['sau', 's-au']),
    },
    {
      title: 'Cuvinte cu â și î', short: 'â și î', instruction: 'Scrie corect cuvintele cu â și î.',
      help: 'î la începutul și la sfârșitul cuvântului și după ne-, re- (început, a urî, reîntors); â în interior (sânge).',
      note: 'Pentru adult: întrebați „Unde este sunetul: la început, la sfârșit sau în mijlocul cuvântului?”.', build: scrAi,
    },
    {
      title: 'Cuvinte cu x', short: 'x', instruction: 'Scrie corect cuvintele cu x.',
      help: 'Litera x se citește cs (fix) sau gz (exact), dar se scrie mereu x.',
      note: 'Pentru adult: rugați copilul să citească cuvântul cu voce tare; se aude cs sau gz, se scrie x.', build: scrX,
    },
    {
      title: 'Semnul exclamării, virgula, două puncte', short: '! , și :', instruction: 'Pune semnele de punctuație potrivite.',
      help: 'Virgula: între cuvinte înșirate și după numele strigat. Două puncte: înainte de înșirare sau de vorbele cuiva.',
      note: 'Pentru adult: citiți cu voce tare și faceți o mică pauză unde vine virgula.', build: scrPunctII,
    },
  ],
  grl: [
    {
      title: 'Grupurile de litere', short: 'ce, ci, ge, gi, che, chi, ghe, ghi', instruction: 'Scrie, citește și sortează cuvinte cu grupuri de litere.',
      help: 'Grupurile de litere: ce, ci, ge, gi, che, chi, ghe, ghi.', note: 'Pentru adult: spuneți cuvântul rar, pe silabe; copilul ascultă sunetul și alege grupul.', build: grlI,
    },
    {
      title: 'Grupurile de litere', short: 'ce, ci, ge, gi, che, chi, ghe, ghi', instruction: 'Completează, sortează și scrie cuvinte cu grupuri de litere.',
      help: 'Atenție la singular și plural: o pungă, două pungi; un colac, doi colaci.', note: 'Pentru adult: rugați copilul să spună cuvântul cu voce tare înainte să scrie grupul.', build: grlII,
    },
  ],
  dif: [
    {
      title: 'Grupurile de vocale', short: 'oa, ea, ia, ie', instruction: 'Citește și scrie cuvinte cu grupuri de vocale.',
      help: 'Grupurile de vocale: oa (coajă), ea (perdea), ia (iaz), ie (ieri), ua (roua), uă (două).', note: 'Pentru adult: spuneți cuvântul rar; cele două vocale se rostesc împreună, în aceeași silabă.', build: difI,
    },
    {
      title: 'Grupurile de vocale', short: 'oa, ea, ia, ie, ua, uă', instruction: 'Scrie corect cuvintele cu grupuri de vocale.',
      help: 'Grupurile de vocale: oa (coajă), ea (perdea), ia (iaz), ie (ieri), ua (roua), uă (două).', note: 'Pentru adult: dacă un cuvânt este greu, despărțiți-l împreună în silabe.', build: difII,
    },
  ],
  abc: [
    {
      title: 'Alfabetul', short: 'prima literă', instruction: 'Completează alfabetul și ordonează cuvintele.',
      help: 'Alfabetul limbii române are 31 de litere; primele sunt a, ă, â, b.', note: 'Pentru adult: spuneți alfabetul împreună, arătând fiecare literă.', build: abcI,
    },
    {
      title: 'Alfabetul', short: 'a doua literă', instruction: 'Completează alfabetul și ordonează cuvintele.',
      help: 'Când prima literă este aceeași, ordinea o dă a doua literă: gară, gem, gol.', note: 'Pentru adult: rugați copilul să găsească fiecare literă în alfabetul de sus.', build: abcII,
    },
  ],
  sens: [
    {
      title: 'Cuvinte cu sens opus', short: 'cu imagini', instruction: 'Unește imaginile care arată lucruri opuse.',
      note: 'Pentru adult: numiți imaginile (zi – noapte, cald – rece); copilul spune opusul, apoi unește.', build: sensCP,
    },
    {
      title: 'Cuvinte cu sens asemănător', short: 'sens asemănător', instruction: 'Găsește cuvintele care spun aproape același lucru.',
      help: 'Cuvinte cu sens asemănător spun aproape același lucru: casă – locuință.', note: 'Pentru adult: puneți cuvântul într-o propoziție și încercați-l pe celălalt în loc.', build: (r) => sensSyn('I', r),
    },
    {
      title: 'Cuvinte cu sens opus', short: 'sens opus', instruction: 'Găsește cuvintele care spun contrariul.',
      help: 'Cuvinte cu sens opus spun contrariul: a râde – a plânge.', note: 'Pentru adult: întrebați „Care este contrariul?” și arătați cu mâinile (mare – mic, sus – jos).', build: (r) => sensAnt('I', r),
    },
    {
      title: 'Cuvinte cu sens asemănător', short: 'sens asemănător', instruction: 'Găsește și folosește cuvinte cu sens asemănător.',
      help: 'Cuvinte cu sens asemănător: a privi – a se uita, bucurie – veselie.', note: 'Pentru adult: propoziția trebuie să spună același lucru și cu cuvântul nou.', build: (r) => sensSyn('II', r),
    },
    {
      title: 'Cuvinte cu sens opus', short: 'sens opus', instruction: 'Găsește și scrie cuvinte cu sens opus.',
      help: 'Cuvinte cu sens opus: drept – strâmb, liber – ocupat.', note: 'Pentru adult: la verbe, opusul este tot o acțiune (a intra – a ieși).', build: (r) => sensAnt('II', r),
    },
    {
      title: 'Cuvinte cu aceeași formă și înțeles diferit', short: 'aceeași formă', instruction: 'Același cuvânt poate avea două înțelesuri.',
      help: 'Același cuvânt, înțelesuri diferite: masă (mobila din bucătărie) – masă (mâncarea: masa de prânz).', note: 'Pentru adult: citiți propoziția cu voce tare; înțelesul cuvântului îl dau celelalte cuvinte.', build: sensHom,
    },
  ],
  desp: [
    {
      title: 'Despărțirea în silabe la capăt de rând', short: 'la capăt de rând', instruction: 'Desparte corect cuvintele la capăt de rând.',
      help: 'Desparte între silabe, cu cratimă (-) la capătul rândului; nu lăsa niciodată o singură literă pe un rând.',
      note: 'Pentru adult: despărțiți întâi cuvântul în silabe, bătând din palme, apoi alegeți locul.', build: desp,
    },
  ],
};

export function ortSetDef(item: string): SetDef {
  const [kind, n] = ortParts(item)!;
  return ORT_SETS[kind][n - 1];
}

/** The sheet of an item in a variant: the same sheet for the same variant, the first variant always the same. */
export function ortSheet(item: string, variant: number = currentVariant()): OrtSheet {
  const def = ortSetDef(item);
  const [kind, n] = ortParts(item)!;
  const rand = rng(seedOf(vkey(`ort|${item}`, variant)));
  return { item, level: (ORT_LEVELS[kind] as OrtLevel[])[n - 1], title: def.title, instruction: def.instruction, help: def.help, note: def.note, tasks: def.build(rand) };
}

/** „Majuscula (clasa I)”. */
export function ortName(item: string): string {
  const [kind, n] = ortParts(item)!;
  return `${ORT_SETS[kind][n - 1].title} (${LEVEL_LONG[(ORT_LEVELS[kind] as OrtLevel[])[n - 1]]})`;
}
export { cap };
