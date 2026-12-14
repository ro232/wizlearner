import { DEFAULT_CONFIG, type ContentCategory, type WorksheetConfig } from '@/types';
import { normalizeKey } from '@/lib/glyphs/data';
import { PATTERN_IDS } from '@/lib/glyphs/patterns';
import { SHAPES } from '@/lib/constants';
import { ROWS_MAX, ROWS_MIN, isRowCategory } from '@/lib/worksheet/item-rows';
import { isGroupItem } from '@/lib/worksheet/letter-groups';
import { sanitizeLesson } from '@/lib/worksheet/lesson';
import { cleanProblemNames, isMoreItem } from '@/lib/worksheet/more-sets';
import { sanitizePageLayout } from '@/lib/worksheet/compose';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isSirItem } from '@/lib/worksheet/siruri-sets';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { isLitruItem } from '@/lib/worksheet/litru-sets';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { isCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { isCls2Item } from '@/lib/worksheet/cls2-sets';
import { isM4Item } from '@/lib/worksheet/mate4-sets';
import { isM5Item } from '@/lib/worksheet/mate5-sets';
import { isRebusItem } from '@/lib/worksheet/rebus-sets';
import { isDesenItem } from '@/lib/worksheet/desen-sets';
import { isP6Item } from '@/lib/worksheet/p6-sets';
import { MIX_TEST_MAX, isMixItem, sanitizeMixTopics } from '@/lib/worksheet/mix-sets';
import { cleanReproTest } from '@/lib/worksheet/repro-test';
import { cleanTestText } from '@/lib/worksheet/test-text';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { sanitizeLiteracy } from '@/lib/worksheet/lit-cloze';
import { cleanTaughtUpTo } from '@/lib/worksheet/taught';
import { isPageDecor } from '@/lib/worksheet/page-decor-ids';

/**
 * A sheet configuration that comes from outside the running page — the browser's storage,
 * a project saved in the account, a row of the download history — is never trusted as it is.
 * A single `null` where a list is expected used to leave the generator on "Application error"
 * at every visit, until the visitor cleared the site data by hand.
 *
 * `sanitizeConfig` always answers with a complete, drawable configuration: every field that is
 * missing or of the wrong kind falls back to its default, lists keep only what fits.
 * A valid configuration comes out unchanged.
 */

/** The categories the generator can draw (the type also names two that were never built). */
const CATEGORIES: readonly ContentCategory[] = ['letters', 'numbers', 'shapes', 'prewrite', 'math', 'games'];
// Kept here (not imported from the math and games builders) so the store stays light on pages
// that only need the menu; a test checks they match MATH_TYPES and isActivityItem.
const MATH_IDS: readonly string[] = [
  'cmp', 'add', 'sub', 'mix', 'addpic', 'missing', 'seq', 'nbr', 'money', 'problems',
  // three terms (THREE_TERM_TYPES)
  'three',
  // the other topics (TOPIC_MATH_TYPES): groups, multiplication, clock, calendar, measuring, fractions, shapes
  'groups', 'mul', 'div', 'mulmiss', 'tables', 'clock', 'clockdraw', 'week', 'months', 'calmonth', 'length', 'mass', 'ruler', 'units', 'frac', 'figures',
];
const GAME_ITEM = /^(find:.+|count:(5|10)|dots:(star|heart|house|fish|boat|tree))$/;
// „Sunete și silabe” (phonology-pages.ts: isPhonologyItem)
const PHONO_ITEM = /^(sound:(A|B|C|D|F|L|M|P|R|S|T|U|V)|(first|syl|split):[1-6])$/;
// sorting, grouping and spatial orientation (sorting-pages.ts: isSortingItem)
const SORTING_ITEM = /^((sort|odd|group|pos):[1-6]|pos:7)$/;
// „Citire și scriere” (reading.ts: isReadingItem)
const READING_ITEM = /^read:((match|draw|fill|order):([1-9]|1[0-6])|(gap|copy):([1-9]|1\d|2[0-4])|text:([1-9]|1\d|20))$/;
// … and its word work (word-sets.ts: isWordItem)
const WORD_ITEM = /^(miss:[1-6]|(anag|sent):[1-4])$/;
// the fun preschool sheets (fun.ts: isFunItem) and „Explorarea mediului” (explore.ts: isExploreItem)
const FUN_ITEM = /^(color|colsum|maze|diff|trace|shadow):[1-6]$/;
// the sets of clasa I added to older kinds with the fourth lot of mathematics (fun.ts colsum:7–8, mem.ts MEM_SETS_I)
const LOT4_EXTRA_ITEM = /^(colsum:[78]|place:4|coord:4|sides:2)$/;
const EXPLORE_ITEM = /^((plant|body|senses|home|habitat|move|baby|weather|wear|melt|cycle|cover|eat|tame|alive|food|mat|recycle|day|obs):[1-3]|(water|space):[1-4]|season:[1-7])$/;
// Arte vizuale, Dezvoltare personală, limba engleză (subjects.ts: isSubjectItem)
const SUBJECT_ITEM = /^((sym|model):[1-4]|en:[1-3]|(cut|lines|feel):[12]|(me|hyg|habit|job|jobuse|rules):1)$/;
// the sheets that fill the gaps of the programme (clr.ts: isClrItem, mem.ts: isMemItem)
const CLR_ITEM = /^(story:([1-9]|1[0-2])|(sign|msg):[1-9]|note:([1-9]|10)|written:[12]|listen:([1-9]|1[0-8])|book:[1-6])$/;
const MEM_ITEM = /^(terms:[1-6]|(place|coord):[1-3]|regular:[1-4]|(sort2|plan|cause|pict):[12]|(sides|solid|around|more):1)$/;
// clasa a III-a și a IV-a: Matematică (m34.ts: isM34Item)
const M34_ITEM = /^((nr|rom|rot|ops|inm|prob|fr|mas):[1-4]|(per|geo|date|sir):[12])$/;
// … and Limba și literatura română (r34.ts: isR34Item)
const R34_ITEM = /^(lect:[1-6]|(parti|orto|comp|func):[1-4]|(aud|punct|voc|dict|carte):[12])$/;
// „Test de antrenament EN II” (en2.ts: isEn2Item)
const EN2_ITEM = /^en2:(scris|citit|mate)$/;
const MATH_RANGES: readonly number[] = [5, 10, 20, 31, 100, 1000, 10000, 1000000];

const MAX_ITEMS = 120;
/** At most this many words to trace on one sheet. */
export const MAX_WORDS = 60;
const MAX_TEXT = 80;

/** A word or name as it is kept on the sheet: one form for ş/ș, single spaces, no edges. */
export function cleanWord(text: unknown): string {
  return typeof text === 'string' ? normalizeKey(text).replace(/\s+/g, ' ').trim() : '';
}

/** Whether a chosen item is something its category can draw ("A", "Aa" for letters; "7"; "circle"; "zigzag"; "add"; "find:A"). */
export function itemFitsCategory(item: unknown, category: ContentCategory): item is string {
  if (typeof item !== 'string' || !item || item.length > 24) return false;
  switch (category) {
    case 'letters': {
      // a group of letters: ce, CE, Ce … (letter-groups.ts)
      if (isGroupItem(item)) return true;
      // one letter, or a capital with its small letter ("Aa", "Șș")
      const chars = [...normalizeKey(item)];
      if (chars.length === 1) return /^\p{L}$/u.test(chars[0]);
      return chars.length === 2 && /^\p{L}$/u.test(chars[0]) && /^\p{L}$/u.test(chars[1]) && chars[0].toLowerCase() === chars[1].toLowerCase();
    }
    case 'numbers':
      return /^\d{1,3}$/.test(item);
    case 'shapes':
      return SHAPES.includes(item);
    case 'prewrite':
      return (PATTERN_IDS as readonly string[]).includes(item);
    case 'math':
      return MATH_IDS.includes(item);
    case 'games':
      // „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku” (fise2-sets.ts, no imports)
      if (isFise2Item(item)) return true;
      // „Șiruri cu imagini” (siruri-sets.ts, no imports)
      if (isSirItem(item)) return true;
      // spelling, punctuation, vocabulary of CP–II (orto-sets.ts, no imports)
      if (isOrtItem(item)) return true;
      // the second lot of mathematics sheets of CP–II (mate2-sets.ts, no imports)
      if (isM2Item(item)) return true;
      // the litre sheets of clasa I (litru-sets.ts, no imports)
      if (isLitruItem(item)) return true;
      // the science sheets of CP–II (stiinte-sets.ts, no imports)
      if (isStiItem(item)) return true;
      // ── lot 4, the clasa I sheets (cls1-sets.ts, no imports)
      if (isCls1Item(item)) return true;
      // ── lot 5, the clasa I sheets of Comunicare (cls1b-sets.ts, no imports)
      if (isCls1bItem(item)) return true;
      // ── lot 5, the clasa a II-a sheets (cls2-sets.ts, no imports)
      if (isCls2Item(item)) return true;
      // the fourth lot of mathematics sheets of clasa I–II (mate4-sets.ts, no imports)
      if (isM4Item(item)) return true;
      // the fifth lot of MEM sheets of clasa I–II (mate5-sets.ts, no imports)
      if (isM5Item(item)) return true;
      // ── lot 6, „Rebusuri” (rebus-sets.ts, no imports)
      if (isRebusItem(item)) return true;
      // „Colorează” (desen-sets.ts, no imports)
      if (isDesenItem(item)) return true;
      // the sixth lot of CP–II (p6-sets.ts, no imports)
      if (isP6Item(item)) return true;
      // „Fișă recapitulativă” (mix-sets.ts, no imports): its topics are in mixTopics
      if (isMixItem(item)) return true;
      // the sets of clasa I added to older kinds with the fourth lot: calculează și colorează, numbers in words, the grid, sides
      if (LOT4_EXTRA_ITEM.test(item)) return true;
      if (PHONO_ITEM.test(item)) return true;
      if (SORTING_ITEM.test(item)) return true;
      if (READING_ITEM.test(item) || WORD_ITEM.test(item)) return true;
      if (FUN_ITEM.test(item) || EXPLORE_ITEM.test(item)) return true;
      if (SUBJECT_ITEM.test(item)) return true;
      if (CLR_ITEM.test(item) || MEM_ITEM.test(item)) return true;
      if (M34_ITEM.test(item) || R34_ITEM.test(item)) return true;
      if (EN2_ITEM.test(item)) return true;
      // „Găsește greșeala”, the problems with names, „Pare și impare”, „Compară o sumă” (more-sets.ts, no imports)
      if (isMoreItem(item)) return true;
      // „Completează textul”, „Vocalele”, „Cu ce sunet începe?”, „Lipește silabele” (lit-sets.ts, no imports)
      if (isLitItem(item)) return true;
      return GAME_ITEM.test(item);
    default:
      return false;
  }
}

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

const bool = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);

const int = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

const text = (value: unknown, max = MAX_TEXT): string => (typeof value === 'string' ? value.slice(0, max) : '');

function unique(list: string[]): string[] {
  return Array.from(new Set(list));
}

export function sanitizeConfig(raw: unknown): WorksheetConfig {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CONFIG;
  const category = oneOf(r.category, CATEGORIES, d.category);

  const selectedItems = Array.isArray(r.selectedItems)
    ? unique(r.selectedItems.filter((i): i is string => itemFitsCategory(i, category))).slice(0, MAX_ITEMS)
    : [];
  const customWords = Array.isArray(r.customWords)
    ? unique(r.customWords.filter((w): w is string => typeof w === 'string' && !!w.trim() && w.length <= MAX_TEXT)).slice(0, MAX_WORDS)
    : [];

  let wordPictures: Record<string, string> | undefined;
  if (r.wordPictures && typeof r.wordPictures === 'object' && !Array.isArray(r.wordPictures)) {
    const pairs = Object.entries(r.wordPictures as Record<string, unknown>).filter(
      (e): e is [string, string] => typeof e[1] === 'string' && e[1].length <= 16 && e[0].length <= MAX_TEXT,
    );
    wordPictures = Object.fromEntries(pairs.slice(0, MAX_WORDS));
  }

  const alphabet = oneOf(r.alphabet, ['ro', 'en'] as const, d.alphabet);
  const config: WorksheetConfig = {
    category,
    alphabet,
    letterMode: oneOf(r.letterMode, ['uppercase', 'lowercase', 'paired'] as const, d.letterMode),
    // the groups of letters are Romanian: not on a sheet of the English alphabet
    selectedItems: alphabet === 'en' ? selectedItems.filter((i) => !isGroupItem(i)) : selectedItems,
    customWords,
    difficulty: oneOf(r.difficulty, ['beginner', 'intermediate', 'advanced'] as const, d.difficulty),
    fontStyle: oneOf(r.fontStyle, ['dashed', 'dotted', 'outline', 'cursive'] as const, d.fontStyle),
    letterSize: oneOf(r.letterSize, ['small', 'medium', 'large'] as const, d.letterSize),
    pageSize: oneOf(r.pageSize, ['a4', 'a5', 'letter', 'b5'] as const, d.pageSize),
    orientation: oneOf(r.orientation, ['portrait', 'landscape'] as const, d.orientation),
    tracingVisibility: int(r.tracingVisibility, 1, 10, d.tracingVisibility),
    rowSpacing: oneOf(r.rowSpacing, ['tight', 'normal', 'wide'] as const, d.rowSpacing),
    guideColor: oneOf(r.guideColor, ['blue', 'gray', 'green', 'orange', 'purple'] as const, d.guideColor),
    backgroundPattern: oneOf(r.backgroundPattern, ['blank', 'grid', 'guides', 'patratele', 'dictando', 'lines'] as const, d.backgroundPattern),
    rowsPerPage: int(r.rowsPerPage, 1, 12, d.rowsPerPage),
    repetitionsPerItem: int(r.repetitionsPerItem, ROWS_MIN, ROWS_MAX, d.repetitionsPerItem),
    showGuideLines: bool(r.showGuideLines, d.showGuideLines),
    showDirectionalArrows: bool(r.showDirectionalArrows, d.showDirectionalArrows),
    showStartDots: bool(r.showStartDots, d.showStartDots),
    showLetterIcons: bool(r.showLetterIcons, d.showLetterIcons),
    showRewardSection: bool(r.showRewardSection, d.showRewardSection),
    fullPageMode: bool(r.fullPageMode, d.fullPageMode),
    leftHandedMode: bool(r.leftHandedMode, d.leftHandedMode),
    fillPage: bool(r.fillPage, d.fillPage ?? true),
    childName: text(r.childName),
    dateField: bool(r.dateField, d.dateField),
    customTitle: text(r.customTitle),
    schoolName: text(r.schoolName),
  };

  // Optional settings: present only when they were set, and only with a value we know.
  if (r.script === 'print' || r.script === 'cursive') config.script = r.script;
  if (typeof r.pagePerItem === 'boolean') config.pagePerItem = r.pagePerItem;
  if (typeof r.itemWords === 'boolean') config.itemWords = r.itemWords;
  if (r.traceDensity === 'sparse' || r.traceDensity === 'normal' || r.traceDensity === 'dense') config.traceDensity = r.traceDensity;
  // „Unde scrie copilul cifrele”: one square or two (digit-squares.ts), only with the squares behind them; unset: on the ruling
  if ((r.digitSquares === 1 || r.digitSquares === 2) && config.backgroundPattern === 'patratele') config.digitSquares = r.digitSquares;
  if (typeof r.mathRange === 'number' && MATH_RANGES.includes(r.mathRange)) config.mathRange = r.mathRange;
  if (typeof r.mathSeed === 'number' && Number.isFinite(r.mathSeed)) config.mathSeed = int(r.mathSeed, 0, 1_000_000_000, 1);
  // „Altă variantă” (worksheet/variant.ts): a whole number in 2…999 999; anything else is the first variant, which is not written
  if (typeof r.variantSeed === 'number' && Number.isFinite(r.variantSeed) && int(r.variantSeed, 1, 999_999, 1) > 1) config.variantSeed = int(r.variantSeed, 1, 999_999, 1);
  if (typeof r.mathAnswers === 'boolean') config.mathAnswers = r.mathAnswers;
  if (typeof r.evaluation === 'boolean' && (category === 'math' || category === 'games')) config.evaluation = r.evaluation;
  // only „without the answers page” is kept, and only on an evaluation (unset: the answers page is printed)
  if (config.evaluation && r.evaluationAnswers === false) config.evaluationAnswers = false;
  if (r.mathCarry === 'without' || r.mathCarry === 'with' || r.mathCarry === 'mixed') config.mathCarry = r.mathCarry;
  // „Cu trei termeni”: doar adunări or adunări și scăderi (unset: mixed)
  if (r.mathThree === 'mix' || r.mathThree === 'add') config.mathThree = r.mathThree;
  if (typeof r.mathTable === 'number' && [0, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(r.mathTable)) config.mathTable = r.mathTable;
  // „Tabla adunării / înmulțirii” (number-tables.ts tablesOf reads it the same way): known values only
  if (r.mathTables && typeof r.mathTables === 'object' && !Array.isArray(r.mathTables)) {
    const t = r.mathTables as Record<string, unknown>;
    const numbers = Array.isArray(t.numbers) ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => (t.numbers as unknown[]).includes(n)) : [];
    config.mathTables = {
      op: t.op === 'add' || t.op === 'sub' || t.op === 'div' ? t.op : 'mul',
      numbers: numbers.length ? numbers : [2],
      version: t.version === 'empty' || t.version === 'partial' ? t.version : 'full',
      missing: typeof t.missing === 'number' && Number.isFinite(t.missing) ? int(t.missing, 1, 9, 5) : 5,
    };
  }
  // „Semnul înmulțirii”: only the cross is written (unset: the dot, as every sheet always had)
  if (r.mulSign === 'x') config.mulSign = 'x';
  // „Imaginile”: only the outline is written (unset: the colour pictures, as every sheet always had)
  if (r.pictureStyle === 'outline') config.pictureStyle = 'outline';
  // „Chenar decorativ”: a known border only (unset: no border, as every sheet always had)
  if (isPageDecor(r.pageDecor)) config.pageDecor = r.pageDecor;
  // „Colorează”: only „without the names” is written (unset: the names under the drawings)
  if (r.coloringNames === false) config.coloringNames = false;
  if (r.mathClock === 'hour' || r.mathClock === 'half' || r.mathClock === 'quarter' || r.mathClock === 'five') config.mathClock = r.mathClock;
  if (r.curriculumLevel === 'presc' || r.curriculumLevel === 'CP' || r.curriculumLevel === 'I' || r.curriculumLevel === 'II' || r.curriculumLevel === 'III' || r.curriculumLevel === 'IV') config.curriculumLevel = r.curriculumLevel;
  if (wordPictures) config.wordPictures = wordPictures;
  // the two options of the words to trace: written only when on (off = the sheet as it always was)
  if (r.wordCopyRow === true) config.wordCopyRow = true;
  if (r.wordFillRow === true) config.wordFillRow = true;
  // the children's names of the problems (more-sets.ts): clean names only, written only when there are some
  const problemNames = cleanProblemNames(r.problemNames);
  if (problemNames.length) config.problemNames = problemNames;
  // the teacher's text of „Completează textul” and the options of the literacy sheets (lit-cloze.ts): known values only
  const literacy = sanitizeLiteracy(r.literacy);
  if (literacy) config.literacy = literacy;
  // „Doar literele învățate” (taught.ts): a unit of the order chosen, written only when set; the order only when not EDU
  const taughtUpTo = cleanTaughtUpTo(r.taughtUpTo, r.taughtOrder);
  if (taughtUpTo) config.taughtUpTo = taughtUpTo;
  if (r.taughtOrder === 'plan') config.taughtOrder = 'plan';
  // „Rânduri pentru fiecare”: only for items on this sheet, traced in rows, each 1–10 (unset when none is left)
  if (r.rowsByItem && typeof r.rowsByItem === 'object' && !Array.isArray(r.rowsByItem) && isRowCategory(category)) {
    const chosen = new Set(config.selectedItems);
    const pairs = Object.entries(r.rowsByItem as Record<string, unknown>)
      .filter((e): e is [string, number] => chosen.has(e[0]) && typeof e[1] === 'number' && Number.isFinite(e[1]))
      .slice(0, MAX_ITEMS)
      .map(([item, n]) => [item, int(n, ROWS_MIN, ROWS_MAX, ROWS_MIN)] as const);
    if (pairs.length) config.rowsByItem = Object.fromEntries(pairs);
  }
  // „Aranjarea paginii” (compose.ts): the instruction, the columns, the share and the second exercise, known values only
  const pageLayout = sanitizePageLayout(r.pageLayout, category, (item) => itemFitsCategory(item, category));
  if (pageLayout) config.pageLayout = pageLayout;
  // „Fișă recapitulativă” (mix-sets.ts): known topics only, and only with its item; the item goes when no topic is left
  if (config.selectedItems.some(isMixItem)) {
    const mixTopics = sanitizeMixTopics(r.mixTopics, config.curriculumLevel, r.mixFormat === 'test' ? MIX_TEST_MAX : undefined);
    // „Test reprodus” (repro-test.ts): checked again, every calculation solved anew; it is a test of its own
    const reproTest = r.mixFormat === 'test' ? cleanReproTest(r.reproTest, config.curriculumLevel) : null;
    if (mixTopics.length) config.mixTopics = mixTopics;
    else if (!reproTest) config.selectedItems = config.selectedItems.filter((i) => !isMixItem(i));
    // „Test asemănător” (test-pages.ts): the format, no story, the story written for the photo (checked again)
    if ((mixTopics.length || reproTest) && r.mixFormat === 'test') {
      config.mixFormat = 'test';
      if (r.mixStory === false) config.mixStory = false;
      const testText = cleanTestText(r.testText);
      if (testText) config.testText = testText;
      if (reproTest) config.reproTest = reproTest;
    }
  }
  // „Lecția literei”: Romanian letters only, one letter or group (the first chosen); the rows are counted by the lesson
  if (category === 'letters' && alphabet === 'ro' && r.lesson && typeof r.lesson === 'object' && !Array.isArray(r.lesson)) {
    config.lesson = sanitizeLesson(r.lesson);
    config.selectedItems = config.selectedItems.slice(0, 1);
    delete config.rowsByItem;
  }
  return config;
}
