import type { LiteracyOptions } from '@/types';

/**
 * „Completează textul” (lit-pages.ts draws it): a short text with gaps. The texts are the four written for this sheet
 * (CLOZE_EXAMPLES, one for clasa pregătitoare, one for clasa I, two for clasa a II-a) or the teacher's own, typed in the
 * generator: the words between [square brackets] become the gaps („Ana are [mere].”). A text without brackets gets a gap
 * every fourth content word, as the button „Alege automat” would mark them, so the sheet is never a text with nothing to do.
 *
 * Kept without imports (but the types): the store, sanitizeConfig and the generator's text box use it.
 */

/** The teacher's text, at most this many characters (the brackets included). */
export const MAX_CLOZE_TEXT = 650;
/** At most this many gaps on a page (the rest of the brackets are read as plain words). */
export const MAX_CLOZE_GAPS = 24;
/** „Alege automat”: a gap every this many content words, unless asked otherwise. */
export const CLOZE_EVERY = 4;

/** One word of a paragraph, as it is printed: the text before it („„”), the word or the gap, the text after it („.”, „!””). */
export interface ClozePiece {
  before: string;
  /** The word as written (a plain word), or the answer of a gap. */
  word: string;
  gap: boolean;
  after: string;
}

export interface ClozeText {
  /** The title (a short first line without a full stop), or ''. */
  title: string;
  paragraphs: ClozePiece[][];
  /** The answers, in reading order. */
  gaps: string[];
  /** Whether the gaps were chosen by the sheet (no brackets in the text). */
  auto: boolean;
}

// ───────────────────────── the ready texts ─────────────────────────

export interface ClozeExample {
  title: string;
  /** The text, title on its first line, the gaps between brackets. */
  text: string;
}

/**
 * Written for this sheet, never taken from a textbook. Clasa pregătitoare: short sentences, words of one to three
 * syllables without diphthongs or the letter groups (CLR CP contents); clasa I: a text of under 75 words with them
 * („Citirea textelor scurte (de maxim 75 de cuvinte)”); clasa a II-a: up to 120 words („Textul (de maxim 120 de cuvinte)”).
 * Every gap has one word that fits the sentence best, among the words of the bank.
 */
export const CLOZE_EXAMPLES: ClozeExample[] = [
  {
    title: 'La bunica',
    text: 'La bunica\nAna este la bunica. Bunica are o [vacă] mare. Vaca dă [lapte] bun. Ana are o [pisică] albă. Pisica sare pe [masă]. Bunica [râde].',
  },
  {
    title: 'În grădină',
    text:
      'În grădină\nEste toamnă. Bunicul și Ioana merg în [grădină]. Copacii au frunze [galbene] și roșii. Ioana adună [mere] într-un coș. ' +
      'Bunicul scoate [cartofi] din pământ. Sub un tufiș doarme un [arici]. Ioana îi aduce o [felie] de măr. Seara, coșul este [plin].',
  },
  {
    title: 'Ghiocelul',
    text:
      'Ghiocelul\nA venit primăvara. Soarele a topit [zăpada] de pe deal. Din pământul ud a ieșit un ghiocel. Avea două frunze verzi și o floare [albă], ' +
      'ca un clopoțel. Seara a bătut un vânt [rece], dar ghiocelul nu s-a speriat. Și-a plecat capul și a așteptat [dimineața]. A doua zi, pe deal ' +
      'au răsărit și alți [ghiocei]. Copiii i-au văzut în drum spre [școală] și s-au bucurat.',
  },
  {
    title: 'Ziua curățeniei',
    text:
      'Ziua curățeniei\nSâmbătă dimineață, elevii clasei a II-a au venit la școală cu mănuși și saci. Doamna învățătoare le-a împărțit [sarcinile]. ' +
      'Unii au strâns [hârtiile] din curte, alții au măturat aleile. Matei și Ilinca au sortat deșeurile: plasticul într-un coș [galben], hârtia ' +
      'într-unul [albastru]. La final, curtea strălucea de [curățenie]. Copiii au plantat apoi doi [brazi] lângă gard. „Să avem grijă de ei!” a spus ' +
      'Ilinca. Toți au plecat acasă obosiți, dar [mulțumiți].',
  },
];

// ───────────────────────── cleaning the teacher's text ─────────────────────────

/** Letters the embedded font prints: Latin with the Romanian ones (Latin-1 and Latin Extended-A, without ĳ and ſ). */
const LETTER = /[A-Za-zÀ-ÖØ-öø-ĲĴ-žȘ-ț]/;
const KEEP = /[0-9 \n.,;:!?„”“"'’‘()\-–—…«»/&%[\]]/;

/**
 * The text as it is kept: ş ţ with the comma below, no control characters or signs the font cannot print (emoji,
 * arrows), single spaces, at most one empty line between paragraphs, at most MAX_CLOZE_TEXT characters.
 */
export function cleanClozeText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const text = raw
    .normalize('NFC')
    .replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[   ]/g, ' ');
  let out = '';
  for (const ch of text) if (LETTER.test(ch) || KEEP.test(ch)) out += ch;
  return out
    .split('\n')
    .map((l) => l.replace(/ +/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CLOZE_TEXT)
    .trim();
}

/** The text without the brackets (the words stay). */
export function stripBrackets(text: string): string {
  return text.replace(/[[\]]/g, '');
}

/** Words that are never a gap chosen by the sheet: the short words that hold a sentence together. */
const FUNCTION_WORDS = new Set([
  'și', 'sau', 'dar', 'iar', 'ci', 'nici', 'că', 'să', 'dacă', 'ca', 'cum', 'când', 'unde', 'ce', 'care', 'cine', 'cât', 'câtă', 'câți', 'câte',
  'în', 'la', 'pe', 'cu', 'de', 'din', 'prin', 'spre', 'sub', 'după', 'lângă', 'pentru', 'până', 'fără', 'între', 'peste', 'despre', 'printre',
  'un', 'o', 'unui', 'unei', 'unor', 'niște', 'al', 'ai', 'ale', 'a', 'lui', 'lor', 'cel', 'cea', 'cei', 'cele',
  'eu', 'tu', 'el', 'ea', 'noi', 'voi', 'ei', 'ele', 'mă', 'te', 'se', 'ne', 'vă', 'îl', 'îi', 'le', 'li', 'își', 'îmi', 'îți', 'ni', 'vi', 'mi', 'ți', 'și-a',
  'meu', 'mea', 'mei', 'mele', 'tău', 'ta', 'tăi', 'tale', 'său', 'sa', 'săi', 'sale', 'nostru', 'noastră', 'vostru', 'voastră',
  'este', 'e', 'sunt', 'era', 'erau', 'au', 'am', 'ați', 'are', 'avea', 'fi', 'fost', 'va', 'vor', 'nu', 'da', 'mai', 'foarte', 'tot', 'toate',
  'toți', 'acum', 'apoi', 'aici', 'acolo', 'atunci', 'deja', 'încă', 'doar', 'chiar', 'prea', 'așa', 'acest', 'această', 'acești', 'aceste', 'acel', 'acea',
]);

/** A word the sheet may leave out: three letters or more, not a short word of the sentence's frame, not a name. */
function isContentWord(word: string): boolean {
  const letters = [...word];
  // „s-a”, „într-un”, „Și-a”: never a gap of its own
  if (letters.length < 3 || !letters.every((ch) => LETTER.test(ch))) return false;
  if (word[0] !== word[0].toLocaleLowerCase('ro')) return false;
  return !FUNCTION_WORDS.has(word.toLocaleLowerCase('ro'));
}

/** The first line is a title when it is short, has no full stop and more text follows it. */
function titleOf(lines: string[]): string {
  const first = lines[0] ?? '';
  return lines.length > 1 && first.length <= 40 && !/[.!?,;:]$/.test(first) && !/[[\]]/.test(first) ? first : '';
}

const WORD_RE = /[A-Za-zÀ-žȘ-ț]+(?:-[A-Za-zÀ-žȘ-ț]+)*/g;

/**
 * „Alege automat”: the brackets taken away, then every `every`-th content word of the text (not of the title) put
 * between brackets. The text keeps its lines and its punctuation.
 */
export function autoBracket(text: string, every = CLOZE_EVERY): string {
  const plain = stripBrackets(text);
  const lines = plain.split('\n');
  const title = titleOf(lines.filter((l) => l.trim()));
  const step = Math.max(2, Math.round(every));
  let count = 0;
  let gaps = 0;
  let titleDone = !title;
  return lines
    .map((line) => {
      if (!titleDone && line.trim() === title) {
        titleDone = true;
        return line;
      }
      return line.replace(WORD_RE, (w) => {
        if (!isContentWord(w)) return w;
        count++;
        if (count % step !== 0 || gaps >= MAX_CLOZE_GAPS) return w;
        gaps++;
        return `[${w}]`;
      });
    })
    .join('\n');
}

/** The punctuation that moves out of a gap: „[mere.]” is the gap „mere” and a full stop after it. */
const EDGE_PUNCT = /^([„“"'‘(«]*)(.*?)([.,;:!?”"'’)»…]*)$/s;

/** A text as the page prints it: the title, the paragraphs as pieces, the answers of the gaps. */
export function parseCloze(raw: string): ClozeText {
  let text = cleanClozeText(raw);
  // no brackets: the gaps the button would choose
  const auto = !/\[[^\]]*[^\s\]][^\]]*\]/.test(text);
  if (auto) text = autoBracket(text);
  const lines = text.split('\n').filter((l) => l.trim());
  const title = titleOf(lines);
  const body = title ? lines.slice(1) : lines;
  const gaps: string[] = [];
  const paragraphs = body.map((line) => {
    // each [answer] becomes a mark without spaces, so the line splits into its words with the gaps in them
    const answers: string[] = [];
    const marked = line.replace(/\[([^\]]*)\]/g, (_, a: string) => {
      const answer = a.replace(/\s+/g, ' ').trim();
      // nothing to write in it (no letter, no digit), or too many gaps: the text as it is
      if (!/[\p{L}\p{N}]/u.test(answer) || gaps.length + answers.length >= MAX_CLOZE_GAPS) return answer;
      answers.push(answer);
      return `\u0001${answers.length - 1}\u0002`;
    }).replace(/[[\]]/g, '');
    const pieces: ClozePiece[] = [];
    for (const token of marked.split(' ').filter(Boolean)) {
      const m = /^(.*?)\u0001(\d+)\u0002(.*)$/s.exec(token);
      if (!m) {
        pieces.push({ before: '', word: token, gap: false, after: '' });
        continue;
      }
      // a second gap glued to the first („[a][b]”) is read as one gap
      const rest = m[3].replace(/\u0001(\d+)\u0002/g, (_, k: string) => answers[Number(k)]);
      const [, lead, core, tail] = EDGE_PUNCT.exec(answers[Number(m[2])])!;
      const answer = core.trim();
      gaps.push(answer);
      pieces.push({ before: m[1] + lead, word: answer, gap: true, after: tail + rest });
    }
    return pieces;
  });
  return { title, paragraphs: paragraphs.filter((p) => p.length), gaps, auto };
}

/** The text with every gap filled in (the answers page, the width of the writing rows). */
export function filledText(c: ClozeText): string {
  return c.paragraphs.map((p) => p.map((x) => `${x.before}${x.word}${x.after}`).join(' ')).join(' ');
}

// ───────────────────────── the options ─────────────────────────

export interface ClozeSettings {
  text: string;
  bank: boolean;
  first: boolean;
  lines: boolean;
}

/** The options of the sheet, read the same way everywhere: the bank on, the first letter and the rows off, unless chosen. */
export function clozeSettings(config: { literacy?: LiteracyOptions }): ClozeSettings {
  const l = config.literacy ?? {};
  return { text: cleanClozeText(l.clozeText), bank: l.clozeBank !== false, first: l.clozeFirst === true, lines: l.clozeLines === true };
}

/** Whether the pictures of „Lipește silabele” are printed (unless the teacher turned them off). */
export function litPictures(config: { literacy?: LiteracyOptions }): boolean {
  return config.literacy?.noPictures !== true;
}

/** The literacy options from outside (storage, a link, a saved sheet): known values only; undefined when none is left. */
export function sanitizeLiteracy(raw: unknown): LiteracyOptions | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const out: LiteracyOptions = {};
  const text = cleanClozeText(r.clozeText);
  if (text) out.clozeText = text;
  if (typeof r.clozeBank === 'boolean') out.clozeBank = r.clozeBank;
  if (typeof r.clozeFirst === 'boolean') out.clozeFirst = r.clozeFirst;
  if (typeof r.clozeLines === 'boolean') out.clozeLines = r.clozeLines;
  if (r.noPictures === true) out.noPictures = true;
  return Object.keys(out).length ? out : undefined;
}

/**
 * The teacher's text as it is saved in the account or sent as homework: the child's name (whole, or one of its parts as
 * a whole word, in any case) is taken out, so it never reaches the server (saved.ts configForSaving).
 */
export function clozeTextWithoutName(text: string, isName: (word: string) => boolean, wholeName: string): string {
  let out = text;
  const whole = wholeName.trim();
  if (whole.includes(' ')) {
    const esc = whole.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    out = out.replace(new RegExp(esc, 'giu'), '…');
  }
  return out.replace(WORD_RE, (w) => (isName(w) ? '…' : w));
}
