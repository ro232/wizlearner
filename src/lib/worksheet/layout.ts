import type { WorksheetConfig, Tier } from '@/types';
import { sheetCompetenceLabel } from '@/lib/curriculum/sheet';
import type { DrawOp, Glyph, PageOps, Pt } from '@/lib/glyphs/types';
import { getGlyph, hintFor, normalizeKey, sentenceMarkGlyph, traceLetters, type Alphabet } from '@/lib/glyphs/data';
import { madeWith, BRAND_NAME } from '@/lib/brand';
import { isProperNoun } from '@/lib/themes';
import { CURSIVE_STROKE, cursiveGlyph, cursiveWord } from '@/lib/glyphs/cursive';
import type { TraceVariant } from '@/lib/glyphs/render';
import { isPatternId, type PatternId } from '@/lib/glyphs/patterns';
import { isItemAllowed } from '@/lib/access';
import { buildActivityPages } from './activities';
import { buildMathPages, isMathType } from './math';
import { buildEvaluationPages } from './evaluation';
import { gameAnswerPages } from './game-keys';
import { variantOf, withVariant } from './variant';
import { mulSignOf, withMulSign } from './mul-sign';
import { currentTaught, taughtOf, taughtOk, taughtOrderOf, withTaught } from './taught';
import { READ_SENTENCES, READ_WORDS } from './cls1b-words';
import { pictureStyleOf, withPictureStyle } from '@/lib/hints/picture-style';
import { apartFromPictures, hasOutlinePicture, ICON_CREDIT_OUTLINE, picturesDrawn } from '@/lib/hints/icons';
import { globalRows, rowsFor } from './item-rows';
import { groupOf } from './letter-groups';
import { LESSON_MAX_WORDS, hasLessonLetter, isLesson, isLetterTest } from './lesson';
import { buildLetterTestPages } from './letter-test-pages';
import { GROUP_HINTS, lessonCase, lessonSyllables, lessonTitle } from './lesson-text';
import { clrTeacherPages } from './clr-pages';
import { composeOf, dividerOp, freeAreaOps, instructionLayout, instructionHeight, replaceInstruction, splitRoom, layoutOptions } from './compose';
import { composedGamePages, gameAnswerItems, gamesLayoutProblem } from './compose-games';
import { mathLayoutProblem } from './math';
import type { SheetPage } from './answer-key';
import { pageDecorOf, withPageDecor } from './page-decor';
import { textWidthMm } from '@/lib/book/text';
import { buildSquareRow, digitSquaresOf, squareCapacity, squareGrid, squareRowTops } from './digit-squares';
import { drawVariantRow, drawVariantSquareRow, lessonSyllableTurn, lessonWordOffset, varyTracePages, type VariantRow } from './trace-variants';
import {
  INK,
  ACCENT,
  PAPER,
  MUTED,
  buildTraceRow,
  buildPatternRow,
  rowHeightMm,
  rowExtents,
  guideOps,
  itemWidth,
  cellPad,
  starPoints,
  backgroundOps,
  type RowStyle,
} from './rows';

/**
 * Turns a WorksheetConfig into page descriptions (millimetres). The same pages
 * feed the on-screen preview, the PDF and the SVG export, so what you see is
 * exactly what prints.
 */

export const PAGE_SIZES_MM: Record<string, { width: number; height: number }> = {
  a4: { width: 210, height: 297 },
  a5: { width: 148, height: 210 },
  letter: { width: 215.9, height: 279.4 },
  b5: { width: 176, height: 250 },
};

export const GUIDE_COLORS: Record<string, string> = {
  blue: '#29B6E8',
  gray: '#cbd5e1',
  green: '#86efac',
  orange: '#fdba74',
  purple: '#c4b5fd',
};

const CAP_HEIGHT_MM: Record<string, number> = { small: 10, medium: 14, large: 19 };
/**
 * Room for the heading of a part of „Lecția literei” (mm): more over a letter row, whose model has
 * stroke numbers and arrows above the letter.
 */
/** The reading words of the first letters (cls1b-words.ts), joined („ma-ma” → „mama”): lesson words with „doar literele învățate”. */
const READ_JOINED = READ_WORDS.map((w) => w.replace(/-/g, ''));
const lessonTitleH = (row: RowItem): number => (!row.title ? 0 : row.word ? 5 : 9);
const ROW_GAP_MM: Record<string, number> = { tight: 4, normal: 7, wide: 11 };

const LABELS: Record<Alphabet, Record<string, string>> = {
  ro: {
    title: 'Fișă de lucru',
    name: 'Nume',
    date: 'Data',
    school: 'Grădinița',
    page: 'Pagina',
    of: 'din',
    reward: 'Bravo!',
    rewardSub: 'Colorează o stea pentru fiecare rând terminat.',
  },
  en: {
    title: 'Practice Sheet',
    name: 'Name',
    date: 'Date',
    school: 'School',
    page: 'Page',
    of: 'of',
    reward: 'Great job!',
    rewardSub: 'Color a star for every finished row.',
  },
};

export interface RowItem {
  /** The item as selected in the UI ("A", "Aa", "12", "circle", "zigzag"). */
  item: string;
  glyphs: Glyph[];
  pattern?: PatternId;
  /** A whole word or name traced as one row. */
  word?: boolean;
  /** Picture drawn next to a word row (theme words). */
  picture?: string;
  /**
   * „Rând liber după cuvânt”: the empty row after a word row (same glyphs, so the same size and
   * ruling), where the child writes the word alone. Nothing is drawn on it but the ruling.
   */
  blank?: boolean;
  /** „Lecția literei”: the small heading over the first row of a part („Silabe”, „Cuvinte”). */
  title?: string;
  /** „Altă variantă” (trace-variants.ts): the picture and word beside the model, in place of the item's own (null: none). */
  hint?: { word: string; emoji: string } | null;
  /** „Altă variantă” (trace-variants.ts): a row it draws itself (pictures to count, numbers to find, a path between two pictures). */
  drawn?: VariantRow;
}

/** A word-space: no strokes, just room between the words of a name ("Ana Maria"). */
const SPACE_GLYPH: Glyph = { key: ' ', strokes: [], width: 34, bbox: { minX: 0, minY: 50, maxX: 34, maxY: 100 } };

/** How a typed word is written for the chosen letter mode: MAMA, mama, or Mama. */
export function wordInCase(word: string, mode: WorksheetConfig['letterMode'], kind: 'name' | 'theme' | 'typed' = 'name'): string {
  const w = normalizeKey(word);
  if (mode === 'uppercase') return w.toUpperCase();
  if (mode === 'lowercase') return w.toLowerCase();
  // Theme and hint words are common nouns: small letters ("om de zăpadă", "avion"), as in the primer.
  // Only proper names among them keep their capitals ("România", "Moș Crăciun").
  if (kind === 'theme' && !isProperNoun(w)) return w.toLowerCase();
  // Typed words: first letter, the rest as typed.
  if (kind === 'typed') return w.charAt(0).toUpperCase() + w.slice(1);
  // Names: every part capitalised ("Ana-Maria Popescu").
  return w.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Room between the last letter of a word and the sign after it (glyph units, ink to ink of the centre lines). */
const MARK_GAP: Record<string, number> = { '.': 22, ',': 14, '!': 20, '?': 18 };

/**
 * A glyph with a sign of a sentence („, ? ! .”) after it: part of the last letter, as the full stop
 * is (withFullStop), so it sits close to the word instead of in a letter's own wide slot.
 */
function withMark(g: Glyph, mark: Glyph, gap: number): Glyph {
  const dx = g.bbox.maxX + gap - mark.bbox.minX;
  const move = (p: Pt): Pt => ({ x: p.x + dx, y: p.y });
  const strokes = mark.strokes.map((st) => ({
    ...st,
    subpaths: st.subpaths.map((sp) => ({ start: move(sp.start), segs: sp.segs.map((sg) => (sg.kind === 'L' ? { kind: 'L' as const, p: move(sg.p) } : { kind: 'C' as const, c1: move(sg.c1), c2: move(sg.c2), p: move(sg.p) })) })),
  }));
  const maxX = mark.bbox.maxX + dx;
  return {
    ...g,
    key: `${g.key}${mark.key}`,
    strokes: [...g.strokes, ...strokes],
    width: Math.max(g.width, maxX - g.bbox.minX),
    bbox: { minX: g.bbox.minX, minY: Math.min(g.bbox.minY, mark.bbox.minY), maxX, maxY: Math.max(g.bbox.maxY, mark.bbox.maxY) },
  };
}

/**
 * Glyphs for a word; spaces keep their room. A letter we have no drawing for (á, ö, ł …) is
 * traced as its base letter, so no letter of a name goes missing. The signs of a sentence
 * („, ? ! .”) are traced right after the word they follow; other signs are skipped.
 */
export function glyphsForWord(text: string): Glyph[] {
  const out: Glyph[] = [];
  for (const ch of traceLetters(text)) {
    if (ch === ' ') {
      if (out.length && out[out.length - 1] !== SPACE_GLYPH) out.push(SPACE_GLYPH);
      continue;
    }
    const mark = sentenceMarkGlyph(ch);
    if (mark) {
      const prev = out[out.length - 1];
      if (prev && prev !== SPACE_GLYPH) out[out.length - 1] = withMark(prev, mark, MARK_GAP[ch] ?? 18);
      else out.push(mark);
      continue;
    }
    const g = getGlyph(ch);
    if (g) out.push(g);
  }
  while (out[out.length - 1] === SPACE_GLYPH) out.pop();
  return out;
}

/** A word is usable on a tier when every letter in it is. */
export function isWordAllowed(word: string, tier: Tier): boolean {
  return [...traceLetters(word)].every((ch) => !/\p{L}/u.test(ch) || isItemAllowed(ch, 'letters', tier));
}

/** Older saved worksheets have no `alphabet`; they were made with English letters. */
export function alphabetOf(config: WorksheetConfig): Alphabet {
  return config.alphabet === 'ro' ? 'ro' : 'en';
}

/** Letters and words in joined handwriting ("de mână"); digits and shapes stay in print. */
export function isCursive(config: Pick<WorksheetConfig, 'script' | 'fontStyle' | 'category'>): boolean {
  return config.category === 'letters' && (config.script === 'cursive' || config.fontStyle === 'cursive');
}

/** Glyphs that make up one selected item. */
export function glyphsForItem(item: string, category: WorksheetConfig['category'], cursive = false): Glyph[] {
  if (category === 'shapes') {
    const g = getGlyph(`shape:${item}`);
    return g ? [g] : [];
  }
  if (category === 'prewrite') return [];
  // a group of letters in handwriting is written joined, as in a word („che”)
  if (cursive && category === 'letters' && groupOf(item)) {
    const joined = cursiveWord(item);
    return joined ? [joined] : [];
  }
  const out: Glyph[] = [];
  for (const ch of normalizeKey(item)) {
    const g = cursive && category === 'letters' ? cursiveGlyph(ch) : getGlyph(ch);
    if (g) out.push(g);
  }
  return out;
}

/** The picture and word next to the model of a letter row; a group of letters has its own („cheie” for che). */
export function itemHint(item: string, alphabet: Alphabet): { word: string; emoji: string } | undefined {
  const group = groupOf(item);
  return group ? GROUP_HINTS[group] : hintFor(item, alphabet);
}

/**
 * A glyph with the full stop after it, drawn as the dot of i is, on the baseline: part of the last
 * letter (or of the joined handwriting line), so it sits close to it and the line stays what it was.
 */
function withFullStop(g: Glyph, gap: number): Glyph {
  const x = g.bbox.maxX + gap;
  const dot = { subpaths: [{ start: { x, y: 96 }, segs: [{ kind: 'L' as const, p: { x, y: 96.01 } }] }], arrowAt: null, mark: true };
  return { ...g, key: `${g.key}.`, strokes: [...g.strokes, dot], width: Math.max(g.width, x - g.bbox.minX), bbox: { ...g.bbox, maxX: x } };
}

/**
 * Glyphs of a line of text (syllables, a sentence): print letters side by side, or one joined
 * handwriting line, with the signs „, ? !” and the full stops traced too.
 */
function lineGlyphs(text: string, cursive: boolean): Glyph[] {
  const stop = /\.\s*$/.test(text);
  // the final full stop is added below, as it always was; the signs inside the line come with the words
  const body = stop ? text.replace(/\.\s*$/, '') : text;
  const glyphs = cursive ? [cursiveWord(body)].filter((g): g is Glyph => !!g) : glyphsForWord(body);
  if (!stop || !glyphs.length) return glyphs;
  // print letters end on a full-width bar (E, L) or a round (o): a wider gap keeps the dot apart
  return [...glyphs.slice(0, -1), withFullStop(glyphs[glyphs.length - 1], cursive ? 12 : 22)];
}

/**
 * „Lecția literei” (lesson.ts): the rows of the four parts, in order — the letter, its syllables (all on
 * one line), the words (one per row, from the lesson's words; „Altă variantă” starts further on in
 * the list), the sentence. A part with 0 rows, or with nothing to show, is left out. On the free
 * plan what has a letter of the full version is left out, as everywhere.
 *
 * „Doar literele învățate” (taught.ts): every syllable, word and sentence printed is made of the letters taught. The
 * teacher's words and sentence that are not are left out; the words are made up to the rows asked with the reading words
 * of the letter (cls1b-words.ts), the sentence is taken from the reading sentences with the letter. A word is not traced
 * twice; a part left with nothing says so on the sheet (`note`).
 */
function lessonContent(config: WorksheetConfig, tier: Tier): { rows: RowItem[]; note: string | null } {
  // the setting of this sheet, also when the rows are asked outside a build (hasContent, the controls)
  return withTaught(taughtOf(config), () => lessonContentNow(config, tier), taughtOrderOf(config));
}

function lessonContentNow(config: WorksheetConfig, tier: Tier): { rows: RowItem[]; note: string | null } {
  const lesson = config.lesson;
  const item = config.selectedItems[0];
  if (!lesson || !item) return { rows: [], note: null };
  const taught = currentTaught();
  const cursive = isCursive(config);
  // handwriting is not written in capitals at school (as for the words)
  const mode = cursive && config.letterMode === 'uppercase' ? 'paired' : config.letterMode;
  const { counts } = lesson;
  const rows: RowItem[] = [];
  const left: string[] = [];
  const part = (title: string, n: number, make: (k: number) => RowItem[]) => {
    const start = rows.length;
    for (let k = 0; k < n; k++) rows.push(...make(k));
    if (rows.length > start) rows[start] = { ...rows[start], title };
  };
  // 1. the letter (or the group), as a letter row
  if (isItemAllowed(item, 'letters', tier)) {
    const glyphs = glyphsForItem(item, 'letters', cursive);
    if (glyphs.length) part(groupOf(item) ? 'Grupul de litere' : 'Litera', counts.letter, () => [{ item, glyphs }]);
  }
  // 2. the syllables, all of them on each row
  const allSyllables = lessonSyllables(item).filter((x) => isWordAllowed(x, tier));
  const syllables = allSyllables.filter((x) => taughtOk(x));
  if (taught && counts.syll > 0 && allSyllables.length && !syllables.length) left.push('Silabe');
  if (syllables.length) {
    // „Altă variantă”: from the third variant on the syllables start further on (lessonSyllableTurn)
    const turn = lessonSyllableTurn(variantOf(config), syllables.length);
    const text = lessonCase([...syllables.slice(turn), ...syllables.slice(0, turn)].join(' '), config.letterMode === 'uppercase' && !cursive ? 'uppercase' : 'lowercase');
    const glyphs = lineGlyphs(text, cursive);
    if (glyphs.length) part('Silabe', counts.syll, () => [{ item: text, glyphs, word: true }]);
  }
  // 3. the words, a different one on each row
  let words = (lesson.words ?? []).filter((w) => isWordAllowed(w, tier) && taughtOk(w));
  if (taught && words.length < counts.words) {
    // made up to the rows asked with the reading words of the letter, the shortest first
    const more = READ_JOINED.filter((w) => hasLessonLetter(w, item) && isWordAllowed(w, tier) && taughtOk(w) && !words.includes(w))
      .sort((a, b) => [...a].length - [...b].length);
    words = [...words, ...more].slice(0, Math.max(words.length, LESSON_MAX_WORDS));
  }
  if (taught && counts.words > 0 && !words.length) left.push('Cuvinte');
  if (words.length) {
    const offset = lessonWordOffset(variantOf(config), counts.words, words.length);
    // with the setting on a word is not traced twice on the sheet (few words of the letters taught)
    const n = taught ? Math.min(counts.words, words.length) : counts.words;
    part('Cuvinte', n, (k) => {
      // a word the teacher typed with a capital (Mihai, Moș Crăciun) keeps it; the others are written small
      const w = words[(offset + k) % words.length];
      const text = wordInCase(w, mode, /\p{Lu}/u.test(w) ? 'name' : 'theme');
      const glyphs = cursive ? (cursiveWord(text) ? [cursiveWord(text)!] : []) : glyphsForWord(text);
      if (!glyphs.length) return [];
      const row: RowItem = { item: text, glyphs, word: true };
      return config.wordCopyRow ? [row, { ...row, blank: true }] : [row];
    });
  }
  // 4. the sentence, the same on each row
  let sentence = lesson.sentence?.trim();
  if (taught && sentence && !taughtOk(sentence)) {
    // one of the reading sentences with the letter, made of the letters taught (another for each variant)
    const fit = READ_SENTENCES.filter((s) => hasLessonLetter(s, item) && isWordAllowed(s, tier) && taughtOk(s));
    sentence = fit.length ? fit[(variantOf(config) - 1) % fit.length] : undefined;
    if (!sentence && counts.sentence > 0) left.push('Propoziția');
  }
  if (sentence && isWordAllowed(sentence, tier)) {
    const text = config.letterMode === 'uppercase' && !cursive ? lessonCase(sentence, 'uppercase') : sentence;
    const glyphs = lineGlyphs(text, cursive);
    if (glyphs.length) part('Propoziția', counts.sentence, () => [{ item: text, glyphs, word: true }]);
  }
  const note = taught && left.length ? `${left.join(', ')}: încă nu sunt destule cuvinte doar cu literele învățate (${[...taught.units].join(' ')}).` : null;
  return { rows, note };
}

export function rowItems(config: WorksheetConfig, tier: Tier = 'full'): RowItem[] {
  if (config.category === 'games' || config.category === 'math') return [];
  if (isLesson(config)) return lessonContent(config, tier).rows;
  // words (and every item without its own count) get the count for all; an item may have its own (rowsByItem)
  const reps = globalRows(config);
  const cursive = isCursive(config);
  const rows: RowItem[] = [];
  for (const item of config.selectedItems) {
    if (!isItemAllowed(item, config.category, tier)) continue;
    const itemReps = rowsFor(config, item);
    if (config.category === 'prewrite') {
      if (!isPatternId(item)) continue;
      for (let r = 0; r < itemReps; r++) rows.push({ item, glyphs: [], pattern: item });
      continue;
    }
    const glyphs = glyphsForItem(item, config.category, cursive);
    if (glyphs.length === 0) continue;
    for (let r = 0; r < itemReps; r++) rows.push({ item, glyphs });
  }
  if (config.category === 'letters') {
    // The child's own name is free on every tier (it is what parents look for first);
    // other words follow the letter limits of the tier.
    const name = normalizeKey(config.childName ?? '').trim();
    for (const raw of config.customWords ?? []) {
      if (!isWordAllowed(raw, tier) && normalizeKey(raw).trim() !== name) continue;
      const kind = normalizeKey(raw).trim() === name ? 'name' : config.wordPictures?.[raw] ? 'theme' : 'typed';
      // Handwriting is not written in capitals at school: words keep their normal form there.
      const text = wordInCase(raw, cursive && config.letterMode === 'uppercase' ? 'paired' : config.letterMode, kind);
      const joined = cursive ? cursiveWord(text) : undefined;
      const glyphs = cursive ? (joined ? [joined] : []) : glyphsForWord(text);
      if (glyphs.length === 0) continue;
      const picture = config.wordPictures?.[raw];
      for (let r = 0; r < reps; r++) {
        rows.push({ item: text, glyphs, word: true, ...(picture ? { picture } : {}) });
        // „Rând liber după cuvânt”: an empty row of the same ruling after every traced row of the word
        if (config.wordCopyRow) rows.push({ item: text, glyphs, word: true, blank: true });
      }
    }
  }
  return rows;
}

/**
 * Every page of the sheet, with the curriculum competence printed at the bottom when a class is chosen:
 * not on the answers page, and on an evaluation page the competences of the items on that page.
 */
export function buildWorksheetPages(config: WorksheetConfig, tier: Tier): PageOps[] {
  return buildWorksheetSheet(config, tier).pages;
}

/**
 * The pages of `buildWorksheetPages`, and which of them are an answers page (the editor on the sheet
 * warns that a key may no longer match an edited exercise page, and can leave it out of the download).
 */
export function buildWorksheetSheet(config: WorksheetConfig, tier: Tier): { pages: PageOps[]; answerKey: boolean[] } {
  const built = buildPagesWithoutCompetence(config, tier);
  // „Chenar decorativ” (page-decor.ts): on an outline sheet its pictures are outlines too, so every pupil's page has the credit
  const decor = !!pageDecorOf(config);
  const pages = pictureStyleOf(config) === 'outline' ? withPictureCredit(built, decor) : built;
  const answerKey = pages.map((p) => !!p.answerKey);
  const finished = withCompetence(config, pages);
  return { pages: decor ? withPageDecor(config, finished, answerKey) : finished, answerKey };
}

function withCompetence(config: WorksheetConfig, pages: SheetPage[]): PageOps[] {
  const sheetLabel = sheetCompetenceLabel(config, config.curriculumLevel);
  return pages.map(({ answerKey, competenceItems, ...page }) => {
    const label = answerKey ? null : competenceItems ? sheetCompetenceLabel({ ...config, selectedItems: competenceItems }, config.curriculumLevel) : sheetLabel;
    if (!label) return page;
    // bottom left, in the footer band, small and grey; shrunk to stay clear of the page number in the middle
    const room = page.width / 2 - 12 - 24;
    const fit = (text: string) => Math.max(1.9, Math.min(2.6, 2.6 * (room / Math.max(1, textWidthMm(text, 2.6) * 1.05))));
    const size = fit(label);
    const numbered = page.ops.some((o) => o.t === 'text' && o.align === 'center' && /^Pagina \d+ din \d+$/.test(o.text));
    if (numbered && textWidthMm(label, size) * 1.05 > room && label.includes(' · ')) {
      // too long even at its smallest (several codes): codes on one line, programme and class under it
      const [codes, where] = label.split(' · ');
      const lines = [codes, where].map((text, k) => ({ t: 'text', x: 12, y: page.height - 12 + 0.6 + k * 2.6, text, size: Math.min(fit(codes), fit(where)), fill: MUTED, align: 'left' }) as DrawOp);
      return { ...page, ops: [...page.ops, ...lines] };
    }
    return { ...page, ops: [...page.ops, { t: 'text', x: 12, y: page.height - 12 + 2, text: label, size, fill: MUTED, align: 'left' } as DrawOp] };
  });
}

/**
 * Every generator called while the pages are built draws the variant of this sheet (variant.ts), prints
 * its multiplications with the sign of this sheet (mul-sign.ts) and draws its pictures in its style
 * (hints/picture-style.ts: colour, or the outline to colour in).
 */
function buildPagesWithoutCompetence(config: WorksheetConfig, tier: Tier): SheetPage[] {
  return withPictureStyle(pictureStyleOf(config), () => withMulSign(mulSignOf(config), () => withVariant(variantOf(config), () => withTaught(taughtOf(config), () => buildSheetPages(config, tier), taughtOrderOf(config)))));
}

/**
 * „Contur de colorat”: a page with outline pictures says, at its very foot, that they are adapted from Twemoji
 * (CC-BY 4.0 asks that changes be indicated). Under the footer line (competence, page number), small and grey;
 * the colour sheets are not touched.
 */
function withPictureCredit(pages: SheetPage[], decor = false): SheetPage[] {
  return pages.map((page) => {
    if (!(decor && !page.answerKey) && !hasOutlinePicture(page.ops)) return page;
    const room = page.width - 24;
    const size = Math.min(2, (2 * room) / Math.max(1, textWidthMm(ICON_CREDIT_OUTLINE, 2) * 1.04));
    return { ...page, ops: [...page.ops, { t: 'text', x: page.width / 2, y: page.height - 5.5, text: ICON_CREDIT_OUTLINE, size, fill: '#94a3b8', align: 'center' } as DrawOp] };
  });
}

function buildSheetPages(config: WorksheetConfig, tier: Tier): SheetPage[] {
  // „Evaluare”: the chosen items as a short test, with its answers (evaluation.ts)
  if (config.evaluation && (config.category === 'math' || config.category === 'games')) {
    const pages = buildEvaluationPages(config, tier);
    if (pages.length) return pages;
  }
  if (config.category === 'math') {
    const pages = buildMathPages(config, tier);
    if (pages.length) return pages;
  }
  // „Test scurt” after a letter: its own page (letter-test-pages.ts); a letter not on this plan has none (the empty lesson page)
  if (isLetterTest(config)) {
    const pages = buildLetterTestPages(config, tier);
    if (pages.length) return pages;
  }
  if (config.category === 'games') {
    // „Aranjarea paginii” (compose.ts, compose-games.ts): the sets laid out as asked, the teacher's instruction in place of the sheet's own
    const layout = composeOf(config);
    const pupils = composedGamePages(config, tier);
    const pages: SheetPage[] = layout.instruction ? pupils.map((p) => ({ ...p, ops: replaceInstruction(p.ops, layout.instruction) })) : pupils;
    // „Ascultă și răspunde”: the texts the adult reads aloud, after the pupils' pages (clr-pages.ts)
    if (pages.length) pages.push(...clrTeacherPages(config, tier, (item) => isItemAllowed(item, 'games', tier)));
    // „Pagină cu răspunsuri”: the answers of the games that have some (game-keys.ts), with the second set of a composed page
    const answered = gameAnswerItems(config, tier);
    const keyConfig = answered === config.selectedItems ? config : { ...config, selectedItems: answered };
    if (pages.length && config.mathAnswers) for (const ops of gameAnswerPages(keyConfig, tier)) pages.push({ width: 210, height: 297, ops, answerKey: true });
    if (pages.length) return pages;
  }
  const size = PAGE_SIZES_MM[config.pageSize] ?? PAGE_SIZES_MM.a4;
  const landscape = config.orientation === 'landscape';
  const W = landscape ? size.height : size.width;
  const H = landscape ? size.width : size.height;
  const alphabet = alphabetOf(config);
  const L = LABELS[alphabet];
  const cursive = isCursive(config);
  // Handwriting: the small letters are half as tall as the capitals, so the whole size goes up a step.
  const s = ((CAP_HEIGHT_MM[config.letterSize] ?? 14) / 100) * (cursive ? 1.3 : 1);
  const stroke = cursive ? CURSIVE_STROKE : 10; // handwriting has thin loops: a lighter pen keeps them open
  const guide = GUIDE_COLORS[config.guideColor] ?? GUIDE_COLORS.gray;

  const margin = 12;
  const headerH = config.fullPageMode ? 0 : 22;
  const rewardH = config.showRewardSection && !config.fullPageMode ? 18 : 0;
  const footerH = 8;
  const contentX = margin;
  const contentW = W - margin * 2;
  // Dictando paper has a red margin 6 mm in: the rows start to the right of it, like in a real notebook.
  const marginGap = config.backgroundPattern === 'dictando' ? 9 : 0;
  const rowX = contentX + marginGap;
  const rowW = contentW - marginGap;
  // „Aranjarea paginii” (compose.ts): the teacher's instruction under the header, the rows in a share of the page
  const layout = composeOf(config);
  const offered = layoutOptions(config);
  const instruction = offered.instruction ? layout.instruction : '';
  const contentTop = margin + headerH + (instruction ? instructionHeight(instruction, contentW) : 0);
  const share = offered.share ? layout.share : 1;
  const split = share < 1 ? splitRoom(contentTop, H - margin - rewardH - footerH, share) : null;
  const lesson = isLesson(config);
  // „Doar literele învățate”: a part of the lesson left with no word says so at the foot of the page
  const lessonNote = lesson ? lessonContent(config, tier).note : null;
  const noteH = lessonNote ? 7 : 0;
  const contentBottom = (split ? split.first[1] : H - margin - rewardH - footerH) - noteH;

  const rows = rowItems(config, tier);
  // „Unde scrie copilul cifrele” (digit-squares.ts): digits on the squares of the math notebook. The grid decides the
  // rows: a page is then counted in rows of digits (each 1, as many as the grid holds), not in millimetres.
  const squares = digitSquaresOf(config);
  const grid = squares ? squareGrid(squares, { x: rowX, width: rowW, y: contentTop - 2, bottom: contentBottom }) : null;
  const flowTop = grid ? 0 : contentTop;
  const flowBottom = grid ? squareCapacity(grid) : contentBottom;
  const rowGap = grid ? 0 : ROW_GAP_MM[config.rowSpacing] ?? 7;
  // a lesson counts its own rows (four parts): its pages fill by height, without repeats; so do the squares
  const maxRows = lesson || grid ? Infinity : Math.max(1, config.rowsPerPage || 6);
  // Rows asked for one by one (rows per item, or for all): the page takes as many as fit on it, so
  // three rows of A and one of B go on the first page together, not two of them over to a second page.
  // „Rânduri pe pagină” still decides how many rows a page gets when it repeats the chosen ones to fill up.
  const explicitRows = (config.repetitionsPerItem ?? 1) > 1 || Object.keys(config.rowsByItem ?? {}).length > 0;
  const splitMax = explicitRows ? Infinity : maxRows;
  const variant: TraceVariant = config.fontStyle === 'cursive' ? 'dashed' : (config.fontStyle as TraceVariant);
  const vis = Math.max(1, Math.min(10, config.tracingVisibility || 7)) / 10;
  const showHint = config.showLetterIcons && config.category === 'letters';

  const rowStyle: RowStyle = {
    s,
    stroke,
    variant,
    vis,
    fadeTo: 0.5,
    showModel: true,
    modelDots: config.showStartDots !== false,
    modelArrows: config.showDirectionalArrows,
    // Less help at each level: Început traces almost the whole row, Mijlociu about half
    // (the rest is written alone), Avansat one faint copy, then the child writes alone.
    blankCells: 2,
    gapScale: config.traceDensity === 'dense' ? 0.55 : config.traceDensity === 'sparse' ? 1.5 : 1,
    ...(config.difficulty === 'intermediate' ? { tracedShare: 0.5 } : {}),
    ...(config.difficulty === 'advanced' ? { maxTraced: 1 } : {}),
    maxCopies: 0,
    leftHanded: config.leftHandedMode,
    guideColor: config.showGuideLines ? guide : null,
    cursive,
    ...(config.wordFillRow ? { fillWord: true } : {}),
  };

  // ── split rows into pages ──
  const pages: RowItem[][] = [];
  let current: RowItem[] = [];
  let y = flowTop;
  // A long word or full name must fit across the page as one model: shrink that row only.
  const scaleOf = (row: RowItem) => {
    if (!row.word) return s;
    const pictureW = row.picture ? 19 : 0;
    const modelW = (itemWidth(row.glyphs) + cellPad(row.glyphs) * 2) * s;
    // Handwriting words: small enough for the model and two copies to trace on the same line.
    const cells = cursive ? 3 : 1;
    const fit = Math.min(s, s * ((rowW - pictureW - 3) / (modelW * cells)));
    // A long name in handwriting would shrink to a scribble: write it once, across the row, instead.
    if (cursive && fit < s * 0.55) return Math.min(s, s * ((rowW - pictureW - 3) / modelW));
    return fit;
  };
  const heightOf = (row: RowItem) => (grid ? 1 : rowHeightMm(row.glyphs, scaleOf(row), stroke, cursive && !row.pattern) + lessonTitleH(row));
  // Workbook: one page per item, the item on every row, its word on the last two rows.
  const pageTitles: string[] = [];
  if (config.pagePerItem && !lesson) {
    for (const row of rows) {
      if (row.word) continue;
      const page: RowItem[] = [];
      const word = config.itemWords && config.category === 'letters' ? itemHint(row.item, alphabet) : undefined;
      let wordRow: RowItem | null = null;
      if (word?.word) {
        const text = wordInCase(word.word, cursive && config.letterMode === 'uppercase' ? 'paired' : config.letterMode, 'theme');
        const joined = cursive ? cursiveWord(text) : undefined;
        const glyphs = cursive ? (joined ? [joined] : []) : glyphsForWord(text);
        if (glyphs.length) wordRow = { item: text, glyphs, word: true, picture: word.emoji };
      }
      let yy = flowTop;
      const tail = wordRow ? [wordRow, wordRow] : [];
      const tailH = tail.reduce((a, r) => a + heightOf(r) + rowGap, 0);
      while (page.length < maxRows - tail.length && yy + heightOf(row) + tailH <= flowBottom) {
        page.push(row);
        yy += heightOf(row) + rowGap;
      }
      if (!page.length) page.push(row);
      pages.push([...page, ...tail]);
      const kind = config.category === 'numbers' ? (row.item.length > 1 ? 'Numărul' : 'Cifra') : config.category === 'letters' ? (groupOf(row.item) ? 'Grupul de litere' : 'Litera') : '';
      pageTitles.push(kind ? `${kind} ${row.item}` : row.item);
    }
  }
  const perItem = config.pagePerItem && !lesson;
  const flowRows = perItem ? [] : rows;
  for (let i = 0; i < flowRows.length; i++) {
    const row = flowRows[i];
    const h = heightOf(row);
    // A word row and its empty row stay on the same page (when the two fit on a page at all).
    const partner = !row.blank && flowRows[i + 1]?.blank ? flowRows[i + 1] : null;
    const pairH = partner ? h + rowGap + heightOf(partner) : 0;
    if (partner && splitMax >= 2 && flowTop + pairH <= flowBottom) {
      if (!(y + pairH <= flowBottom && current.length + 2 <= splitMax) && current.length > 0) {
        pages.push(current);
        current = [];
        y = flowTop;
      }
      current.push(row, partner);
      y += pairH + rowGap;
      i++;
      continue;
    }
    const fits = y + h <= flowBottom && current.length < splitMax;
    if (!fits && current.length > 0) {
      pages.push(current);
      current = [];
      y = flowTop;
    }
    current.push(row);
    y += h + rowGap;
  }
  if (!perItem && (current.length > 0 || pages.length === 0)) pages.push(current);
  if (perItem && pages.length === 0) pages.push([]);

  // A short (last) page: repeat its rows, in order, until the page is full, so no sheet
  // comes out half empty. With one page that is every chosen row.
  // Not when the rows were asked for one by one: 1 row of A and 3 of B stay exactly that (owner's report).
  if (config.fillPage !== false && !explicitRows && rows.length > 0 && !perItem && !lesson) {
    const page = pages[pages.length - 1];
    const cycle = page.slice();
    y = flowTop + page.reduce((acc, r) => acc + heightOf(r) + rowGap, 0);
    let i = 0;
    while (page.length < maxRows && cycle.length) {
      const row = cycle[i % cycle.length];
      const h = heightOf(row);
      if (y + h > flowBottom) break;
      // a word row comes back with its empty row, or not at all
      const partner = !row.blank && cycle.length > 1 && cycle[(i + 1) % cycle.length].blank ? cycle[(i + 1) % cycle.length] : null;
      if (partner) {
        const pairH = h + rowGap + heightOf(partner);
        if (page.length + 2 > maxRows || y + pairH > flowBottom) break;
        page.push(row, partner);
        y += pairH + rowGap;
        i += 2;
        continue;
      }
      page.push(row);
      y += h + rowGap;
      i++;
    }
  }

  // „Altă variantă” (trace-variants.ts): other pictures, words and rows of the same items, in the rows each page already has
  if (variantOf(config) !== 1) {
    const wordCase = (raw: string) => wordInCase(raw, cursive && config.letterMode === 'uppercase' ? 'paired' : config.letterMode, 'theme');
    const glyphRow = (text: string, glyphs: Glyph[], picture?: string): RowItem | null => (glyphs.length ? { item: text, glyphs, word: true, ...(picture ? { picture } : {}) } : null);
    varyTracePages(pages, {
      config, tier, cursive, lesson, grid: !!grid, room: flowBottom - flowTop, rowGap, heightOf,
      wordRow: (raw, picture) => {
        const text = wordCase(raw);
        const joined = cursive ? cursiveWord(text) : undefined;
        return glyphRow(text, cursive ? (joined ? [joined] : []) : glyphsForWord(text), picture);
      },
      lineRow: (text) => glyphRow(text, lineGlyphs(text, cursive)),
      allowed: (text) => isWordAllowed(text, tier),
    });
  }

  // ── render pages ──
  return pages.map((pageRows, pageIndex) => {
    const ops: DrawOp[] = [];

    // header
    if (!config.fullPageMode) {
      const title = pageTitles[pageIndex] ?? (config.customTitle?.trim() || (lesson ? lessonTitle(config.selectedItems[0]) : L.title));
      // A long title gets smaller so it never runs into the brand or off the page.
      const titleRoom = W - margin * 2 - 26;
      const titleSize = Math.max(3.6, Math.min(6.5, 6.5 * (titleRoom / Math.max(1, textWidthMm(title, 6.5) * 1.08))));
      ops.push({ t: 'text', x: margin, y: margin + 6.5, text: title, size: titleSize, fill: INK, weight: 'bold' });
      const fields: string[] = [];
      fields.push(`${L.name}: ${config.childName?.trim() || '______________'}`);
      if (config.dateField) fields.push(`${L.date}: ____________`);
      if (config.schoolName?.trim()) fields.push(`${L.school}: ${config.schoolName.trim()}`);
      ops.push({ t: 'text', x: margin, y: margin + 14.5, text: fields.join('     '), size: 3.6, fill: '#334155' });
      ops.push({ t: 'text', x: W - margin, y: margin + 6, text: BRAND_NAME, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
      ops.push({ t: 'line', x1: margin, y1: margin + 18.5, x2: W - margin, y2: margin + 18.5, stroke: ACCENT, strokeWidth: 0.6 });
    }

    // the teacher's instruction, bold, under the header (compose.ts)
    if (instruction) {
      const { lines, size } = instructionLayout(instruction, contentW);
      lines.forEach((text, i) => ops.push({ t: 'text', x: margin, y: margin + headerH + size * (0.95 + i * 1.18), text, size, fill: INK, weight: 'bold' }));
    }

    // background pattern (under everything)
    ops.push(...backgroundOps(config.backgroundPattern, contentX, contentTop - 2, contentW, contentBottom - contentTop + 2));
    // the rest of the page: free writing lines or an empty box (a second exercise is for the sheets of exercise items)
    if (split) {
      ops.push(dividerOp(contentX, contentX + contentW, split.line));
      ops.push(...freeAreaOps(layout.rest === 'blank' ? 'blank' : 'lines', contentX, contentX + contentW, split.rest[0], split.rest[1]));
    }

    // on the squares: each row of digits on its grid lines, GAP_ROWS empty grid rows apart (digit-squares.ts)
    if (grid && squares) {
      const tops = squareRowTops(grid, pageRows.length);
      pageRows.forEach((row, i) => (row.drawn ? drawVariantSquareRow(ops, row, grid, tops[i], rowStyle, squares) : buildSquareRow(ops, row.glyphs, grid, tops[i], rowStyle, squares)));
    }
    // rows: spread leftover space evenly (capped) so the page does not look top-heavy
    const usedHeight = pageRows.reduce((acc, r) => acc + heightOf(r), 0) + rowGap * Math.max(0, pageRows.length - 1);
    const leftover = Math.max(0, contentBottom - contentTop - usedHeight);
    const avgRowH = pageRows.length ? usedHeight / pageRows.length : 0;
    const extraGap = pageRows.length > 1 ? Math.min(leftover / (pageRows.length - 1), avgRowH * 0.8) : 0;
    let ry = contentTop;
    for (const row of grid ? [] : pageRows) {
      if (row.title) {
        // „Lecția literei”: the part's heading, small, over its first row
        ops.push({ t: 'text', x: rowX, y: ry + 3.4, text: row.title, size: 3.4, fill: MUTED, weight: 'bold' });
        ry += lessonTitleH(row);
      }
      const e = rowExtents(row.glyphs, stroke, cursive && !row.pattern);
      const rs = scaleOf(row);
      const baseline = ry + (e.ascent + 100) * rs;
      const geom = { x: rowX, width: rowW, baseline };
      if (row.drawn) {
        drawVariantRow(ops, row, geom, { ...rowStyle, s: rs });
      } else if (row.pattern) {
        buildPatternRow(ops, row.pattern, geom, rowStyle);
      } else if (row.blank) {
        // the empty row to write the word alone: only the ruling of the row above it
        if (rowStyle.guideColor) ops.push(...guideOps(geom, rs, rowStyle.guideColor, cursive));
      } else {
        buildTraceRow(ops, row.glyphs, geom, {
          ...rowStyle,
          s: rs,
          hint: row.word ? (row.picture ? { word: '', emoji: row.picture } : null) : row.hint !== undefined ? row.hint : showHint ? itemHint(row.item, alphabet) : null,
          // A whole word with a numbered dot on every letter is too busy to read; letters rows teach the order.
          ...(row.word ? { modelDots: false, modelArrows: false } : {}),
        });
      }
      ry += heightOf(row) - lessonTitleH(row) + rowGap + extraGap;
    }

    if (lessonNote && pageIndex === pages.length - 1) {
      ops.push({ t: 'text', x: contentX, y: contentBottom + 5, text: lessonNote, size: Math.min(3.4, 3.4 * (contentW / Math.max(1, textWidthMm(lessonNote, 3.4) * 1.04))), fill: '#92400E', weight: 'bold' });
    }

    // reward box
    if (rewardH) {
      const by = H - margin - footerH - rewardH + 2;
      ops.push({ t: 'rect', x: margin, y: by, w: contentW, h: rewardH - 2, rx: 2.5, fill: '#FFFBEB', stroke: '#FBBF24', strokeWidth: 0.4 });
      ops.push({ t: 'text', x: margin + 5, y: by + 7, text: L.reward, size: 4.4, fill: '#92400E', weight: 'bold' });
      ops.push({ t: 'text', x: margin + 5, y: by + 12.5, text: L.rewardSub, size: 3, fill: '#B45309' });
      // One star for every row on this page, as the text says, in the room right of the text.
      const textEnd = margin + 5 + Math.max(textWidthMm(L.rewardSub, 3), textWidthMm(L.reward, 4.4)) + 6;
      const room = W - margin - 3 - textEnd;
      const stars = Math.max(1, pageRows.length);
      const step = Math.min(13, room / stars);
      const r = Math.min(5, step * 0.42);
      for (let i = 0; i < stars; i++) {
        const cx = W - margin - 3 - step / 2 - i * step;
        ops.push({ t: 'polygon', points: starPoints(cx, by + (rewardH - 2) / 2, r), stroke: '#D97706', strokeWidth: 0.5, fill: PAPER });
      }
    }

    // footer: page number + free watermark
    if (pages.length > 1) {
      ops.push({ t: 'text', x: W / 2, y: H - margin + 2, text: `${L.page} ${pageIndex + 1} ${L.of} ${pages.length}`, size: 3, fill: MUTED, align: 'center' });
    }
    if (tier === 'free') {
      ops.push({ t: 'text', x: W - margin, y: H - margin + 2, text: madeWith(alphabet === 'en' ? 'en' : 'ro'), size: 2.6, fill: '#94a3b8', align: 'right' });
    }

    return { width: W, height: H, ops };
  });
}

/**
 * „Aranjarea paginii”: what goes wrong with the columns or the share asked for, in words for the controls (null:
 * the page is as asked). The page itself always comes out drawable (with fewer columns when they are too many).
 */
export function pageLayoutProblem(config: WorksheetConfig, tier: Tier): string | null {
  if (config.evaluation) return null;
  if (config.category === 'math') return apartFromPictures(() => mathLayoutProblem(config, tier));
  if (config.category === 'games') return apartFromPictures(() => gamesLayoutProblem(config, tier));
  return null;
}

// (the questions below do not depend on how the pictures look: asked at once, in the browser too, hints/icons.ts)
export function countWorksheetPages(config: WorksheetConfig, tier: Tier): number {
  return apartFromPictures(() => buildWorksheetPages(config, tier).length);
}

/** The pages of the sheet, and whether it has any picture (for „Imaginile”, shown only then): one build for both. */
export function worksheetSummary(config: WorksheetConfig, tier: Tier): { pages: number; pictures: boolean } {
  const before = picturesDrawn();
  const pages = apartFromPictures(() => buildWorksheetPages(config, tier).length);
  return { pages, pictures: picturesDrawn() > before };
}

/** True when the sheet has something to print (rows, words or activity pages). */
export function hasContent(config: WorksheetConfig, tier: Tier): boolean {
  if (config.category === 'games') return apartFromPictures(() => buildActivityPages(config, tier, (item) => isItemAllowed(item, 'games', tier)).length > 0);
  if (config.category === 'math') return config.selectedItems.some(isMathType);
  if (isLetterTest(config)) return apartFromPictures(() => buildLetterTestPages(config, tier).length > 0);
  return rowItems(config, tier).length > 0;
}

/**
 * „Lecția literei”: how big the sentence comes out, against the letter size chosen (1 = full size).
 * The sentence is shrunk to fit on its row; under LESSON_SENTENCE_SMALL the controls suggest a shorter one.
 * Null when the sheet has no sentence.
 */
export function lessonSentenceFit(config: WorksheetConfig): number | null {
  const sentence = config.lesson?.sentence?.trim();
  if (!isLesson(config) || !sentence) return null;
  const cursive = isCursive(config);
  const text = config.letterMode === 'uppercase' && !cursive ? lessonCase(sentence, 'uppercase') : sentence;
  const glyphs = lineGlyphs(text, cursive);
  if (!glyphs.length) return null;
  const size = PAGE_SIZES_MM[config.pageSize] ?? PAGE_SIZES_MM.a4;
  const W = config.orientation === 'landscape' ? size.height : size.width;
  const rowW = W - 24 - (config.backgroundPattern === 'dictando' ? 9 : 0);
  const s = ((CAP_HEIGHT_MM[config.letterSize] ?? 14) / 100) * (cursive ? 1.3 : 1);
  const modelW = (itemWidth(glyphs) + cellPad(glyphs) * 2) * s;
  return Math.min(1, (rowW - 3) / modelW);
}
