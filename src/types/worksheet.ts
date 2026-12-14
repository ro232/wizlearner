import type { ReproTest } from '@/lib/worksheet/repro-test';

export type Tier = 'free' | 'starter' | 'full';

export type FontStyle = 'dashed' | 'dotted' | 'outline' | 'cursive';
export type LetterSize = 'small' | 'medium' | 'large';
export type PageSize = 'a4' | 'a5' | 'letter' | 'b5';
export type Orientation = 'portrait' | 'landscape';
export type RowSpacing = 'tight' | 'normal' | 'wide';
export type GuideColor = 'blue' | 'gray' | 'green' | 'orange' | 'purple';
export type BackgroundPattern = 'blank' | 'grid' | 'guides' | 'patratele' | 'dictando' | 'lines';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type LetterMode = 'uppercase' | 'lowercase' | 'paired';
/** Print letters ("de tipar") or joined handwriting ("de mână"). */
export type Script = 'print' | 'cursive';
export type ContentCategory = 'letters' | 'numbers' | 'shapes' | 'prewrite' | 'math' | 'games' | 'wordsearch' | 'templates';
/** Which alphabet the letter grid offers: Romanian (with Ă Â Î Ș Ț) or English. */
export type Alphabet = 'ro' | 'en';

/** Rows of each part of „Lecția literei” (0–8; 0 leaves the part out). */
export interface LessonCounts {
  letter: number;
  syll: number;
  words: number;
  sentence: number;
}

export interface LessonConfig {
  counts: LessonCounts;
  /** The words to trace, in order; the sheet traces `counts.words` of them (another variant: the next ones). Unset: not chosen yet. */
  words?: string[];
  /** „Propoziția”, written by the teacher (≤ 80 characters). */
  sentence?: string;
  /**
   * „Test scurt”: instead of the lesson, a one-page check of the same letter or group (worksheet/letter-test-pages.ts):
   * find the letter, pictures, write alone, copy, read; „Acum pot” and the calificativ. Unset: the lesson.
   */
  test?: true;
}

/** How much of the page the exercise takes; the rest is free space or a second exercise. */
export type PageShare = 'full' | '3/4' | '1/2';
/** What fills the rest of the page: writing lines, an empty box, or a second exercise. */
export type PageRest = 'lines' | 'blank' | 'other';

/** „Aranjarea paginii”: every field optional, unset = the sheet as it always was. */
export interface PageLayout {
  /** The teacher's instruction (≤ 200 characters, 1–3 lines); unset or empty: the sheet's own (or none). */
  instruction?: string;
  /** Columns of the exercises (1–4), for the sheets made of exercise items; unset: the sheet's own. */
  cols?: number;
  /** Unset: the whole page. */
  share?: Exclude<PageShare, 'full'>;
  /** What fills the rest of the page when the share is not the whole page; unset: writing lines. */
  rest?: PageRest;
  /** The second exercise (an item of the same category) when `rest` is 'other'. */
  second?: string;
}

/** The options of the literacy sheets of „Jocuri” (worksheet/lit-*.ts); every field optional, unset = the default. */
export interface LiteracyOptions {
  /** „Completează textul”: the teacher's text, the words to fill in between [square brackets] (≤ 650 characters). */
  clozeText?: string;
  /** The words of the gaps above the text, shuffled; unset: on. */
  clozeBank?: boolean;
  /** Each gap shows the first letter of its word; unset: off. */
  clozeFirst?: boolean;
  /** Writing rows under the text, to write it again with the words filled in; unset: off. */
  clozeLines?: boolean;
  /** „Lipește silabele”: without the pictures of the words; unset: with them. */
  noPictures?: true;
}

export interface WorksheetConfig {
  // Content
  category: ContentCategory;
  alphabet: Alphabet;
  letterMode: LetterMode;
  /** Letters and words in print (default) or joined handwriting. */
  script?: Script;
  selectedItems: string[];
  customWords: string[];

  // Page settings
  difficulty: Difficulty;
  fontStyle: FontStyle;
  letterSize: LetterSize;
  pageSize: PageSize;
  orientation: Orientation;
  tracingVisibility: number; // 1-10
  rowSpacing: RowSpacing;
  guideColor: GuideColor;
  backgroundPattern: BackgroundPattern;
  rowsPerPage: number;
  /**
   * „Unde scrie copilul cifrele” (worksheet/digit-squares.ts): the digits written on the squares of the math notebook,
   * each in one 5 mm square (1) or two squares tall (2), the rows snapped to the grid and no ruling of their own.
   * Only on a sheet of digits with the „Pătrățele” background. Unset (the usual case): the digits on their ruling, as always.
   */
  digitSquares?: 1 | 2;
  /** How many rows of practice each letter/item gets (1-10), unless rowsByItem says otherwise for it. */
  repetitionsPerItem: number;
  /**
   * Rows for single items, keyed by the item exactly as in selectedItems ("Ă", "Șș", "12", "circle", "zigzag"), 1-10.
   * An item without a key gets repetitionsPerItem. Unset (the usual case): every item gets repetitionsPerItem.
   */
  rowsByItem?: Record<string, number>;

  // Features
  showGuideLines: boolean;
  showDirectionalArrows: boolean;
  /** Numbered circles marking where each stroke starts. */
  showStartDots: boolean;
  /**
   * „Imagini lângă litere”: the picture and word beside the model of each letter row (avion at A, balon at B…).
   * Off on every sheet until the teacher asks for it; the pictures of traced words (wordPictures, itemWords) are apart.
   */
  showLetterIcons: boolean;
  showRewardSection: boolean;
  fullPageMode: boolean;
  leftHandedMode: boolean;
  /** Repeat the chosen rows until the page is full (a single page with few items looks unfinished). */
  fillPage?: boolean;
  /** Workbook: every chosen item on a page of its own, titled with it („Litera A”). */
  pagePerItem?: boolean;
  /** Workbook: the last two rows of each letter page trace a word with that letter (avion, balon…). */
  itemWords?: boolean;
  /** How close together the dashes or dots of the traced copies are. */
  traceDensity?: 'sparse' | 'normal' | 'dense';
  /** Math sheets: numbers up to 5, 10, 20, 31, 100 or 1000. */
  mathRange?: number;
  /** Math sheets: which random set of exercises (changed by „Alte exerciții”). */
  mathSeed?: number;
  /** Games: which variant of the picture and logic sheets (changed by „Altă variantă”); unset = 1, the sheet as it always was. */
  variantSeed?: number;
  /**
   * „Pagină cu răspunsuri la final”: a page with the answers, for the math sheets and the games that
   * have answers (the name stays from when only math had it, so saved sheets keep the setting).
   */
  mathAnswers?: boolean;
  /** Math and games: print the chosen items as a short „Evaluare”, with its answers page (see evaluationAnswers). */
  evaluation?: boolean;
  /** An evaluation without its answers page (false), for printing the class set; unset: the answers page is printed. */
  evaluationAnswers?: boolean;
  /** Math sheets from 0–20 up: additions and subtractions „fără” / „cu trecere peste ordin”, or both (unset: as the range always did). */
  mathCarry?: 'without' | 'with' | 'mixed';
  /** „Cu trei termeni” (math.ts threeTerms): additions only ('add'), or additions and subtractions mixed (unset / 'mix'). */
  mathThree?: 'mix' | 'add';
  /** Multiplication and division sheets: one table (2–10) or all of them mixed (0 / unset). */
  mathTable?: number;
  /**
   * „Tabla adunării / înmulțirii” (worksheet/number-tables.ts): the operation, the tables 1–10, complete / empty /
   * partial, and how many results a partial table hides. Unset: the multiplication table of 2, complete.
   */
  mathTables?: { op: 'add' | 'sub' | 'mul' | 'div'; numbers: number[]; version: 'full' | 'empty' | 'partial'; missing: number };
  /**
   * „Semnul înmulțirii” (worksheet/mul-sign.ts): 'x' prints every multiplication with „×”; unset, the dot „·”
   * (the sheets as they always were). Only the operator changes, never a „·” separator in a title or footer.
   */
  mulSign?: 'x';
  /**
   * „Imaginile” (hints/picture-style.ts): 'outline' prints every picture of the sheet as a black outline to colour in
   * (it also saves ink); unset or 'color', the colour pictures (the sheets as they always were).
   */
  pictureStyle?: 'color' | 'outline';
  /**
   * „Chenar decorativ” (worksheet/page-decor.ts): small pictures of a season, of animals or of school around the edge of every
   * pupil's page (not the answers page). Unset („Fără”): every sheet exactly as it always was.
   */
  pageDecor?: 'iarna' | 'toamna' | 'primavara' | 'vara' | 'animale' | 'scoala';
  /** „Colorează” (worksheet/desen-pages.ts): false leaves out the names under the drawings; unset, they are printed. */
  coloringNames?: false;
  /** Clock sheets: ore fixe, also half hours (unset), also quarters, every 5 minutes. */
  mathClock?: 'hour' | 'half' | 'quarter' | 'five';
  /** Print the curriculum competence of the sheet for this class (grădiniță, CP, I, II); unset = no label. */
  curriculumLevel?: 'presc' | 'CP' | 'I' | 'II' | 'III' | 'IV';
  /** Pictures next to traced words (theme words): word as typed → emoji. */
  wordPictures?: Record<string, string>;
  /** „Rând liber după cuvânt”: after every traced word row, an empty row of the same ruling to write the word alone. Unset = off. */
  wordCopyRow?: boolean;
  /** „Umple rândul”: a short word is traced again and again across its row (whole copies only). Unset = off. */
  wordFillRow?: boolean;
  /**
   * „Lecția literei”: the sheet is one lesson of the letter (or group) in selectedItems[0], in four parts:
   * the letter, its syllables, words with it, a sentence. Unset (the usual case): the sheet is built as always.
   */
  lesson?: LessonConfig;
  /**
   * „Probleme cu numele copiilor” / „Săptămâna lui…” (worksheet/name-problems.ts): the children's names the problems use,
   * typed by the teacher. Kept only in this browser: saving or sharing a sheet leaves them out (saved.ts configForSaving).
   */
  problemNames?: string[];
  /**
   * „Aranjarea paginii” (worksheet/compose.ts): the teacher's instruction under the header, the columns of the
   * exercises, how much of the page the exercise takes and what fills the rest (free space or a second exercise).
   * Unset (the usual case): every sheet exactly as it always was.
   */
  pageLayout?: PageLayout;
  /**
   * The literacy sheets of „Jocuri” (worksheet/lit-*.ts): the teacher's text of „Completează textul” and its options, the
   * pictures of „Lipește silabele”. The text is kept with the sheet; saving it takes the child's name out (saved.ts).
   */
  literacy?: LiteracyOptions;
  /**
   * „Doar literele învățate” (worksheet/taught.ts): the last letter or group taught, in the order of `taughtOrder`; the
   * reading and writing sheets of clasa I that honour it print only words made of the letters taught up to it.
   * Unset (the usual case): every word, as always.
   */
  taughtUpTo?: string;
  /** The order of letters of `taughtUpTo`: 'plan' the plan „Litera săptămânii”; unset, the order of the EDU textbook. */
  taughtOrder?: 'plan';
  /**
   * „Fișă recapitulativă” (worksheet/mix-sets.ts, the item "mix:1"): the topics of the sheet in their order, each a type of
   * exercise and its range or letter. Only with that item; cleaned by mix-sets.ts sanitizeMixTopics.
   */
  mixTopics?: { t: string; range?: number; letter?: string }[];
  /**
   * „Test asemănător” (worksheet/test-pages.ts): the same topics drawn as a multiple-choice test (A/B/C, points, PUNCTAJ).
   * Only with the item "mix:1"; unset: the ordinary combined sheet.
   */
  mixFormat?: 'test';
  /** The test without a story at the top (unset: with one). */
  mixStory?: false;
  /** The story written for the photographed test (worksheet/test-text.ts, checked by cleanTestText); unset: one of ours. */
  testText?: { title: string; text: string; question: string; a: number; b: number; op: '+' | '−' };
  /**
   * „Test reprodus” (worksheet/repro-test.ts): the photographed test written new by a model and checked in code; drawn
   * instead of the test from `mixTopics` (only with "mix:1" and mixFormat 'test'). Cleaned again on every opening.
   */
  reproTest?: ReproTest;

  // Header
  childName: string;
  dateField: boolean;
  customTitle: string;
  schoolName: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  avatarUrl?: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  tier: Tier;
  accessCode?: string;
  children: ChildProfile[];
  preferences: {
    language: 'en' | 'ro';
    defaultDifficulty: Difficulty;
  };
}

export interface SavedWorksheet {
  id: string;
  userId: string;
  name: string;
  configuration: WorksheetConfig;
  thumbnailUrl?: string;
  isPublic: boolean;
  downloadsCount: number;
  ratingAvg: number;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_CONFIG: WorksheetConfig = {
  category: 'letters',
  alphabet: 'ro',
  letterMode: 'uppercase',
  selectedItems: [],
  customWords: [],
  // The level shown as selected (Început) must match the sheet: same values as its preset.
  difficulty: 'beginner',
  fontStyle: 'dashed',
  letterSize: 'large',
  pageSize: 'a4',
  orientation: 'portrait',
  tracingVisibility: 8,
  rowSpacing: 'normal',
  guideColor: 'gray',
  backgroundPattern: 'guides',
  rowsPerPage: 4,
  // digitSquares: left out, so every sheet keeps its digits on the ruling until the squares are chosen
  repetitionsPerItem: 1,
  showGuideLines: true,
  showDirectionalArrows: true,
  showStartDots: true,
  showLetterIcons: false,
  showRewardSection: true,
  fullPageMode: false,
  leftHandedMode: false,
  fillPage: true,
  childName: '',
  dateField: true,
  customTitle: '',
  schoolName: '',
};