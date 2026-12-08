import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { ACCENT, INK, MUTED, PAPER } from './rows';
import { BOTTOM, CELL_STROKE, H, M, SOFT, W, adultNote, exampleLine, exampleRing, exampleTag, fitSize, footer, frame, textRoom } from './page-kit';
import { cursiveLine, readCase, rulingOps, textW } from './reading-pages';
import { caseOf, glyphText, glyphTextWidth, inkExtent } from './phonology-pages';
import type { KeySection } from './answer-key';
import { INI_STAGES, LIT_LEVELS, isLitItem, iniParts, iniTaught, litItems, litParts, litSetLevel, type IniMode, type LitKind, type LitLevel } from './lit-sets';
import { CLOZE_EXAMPLES, clozeSettings, filledText, litPictures, parseCloze, type ClozeExample, type ClozePiece, type ClozeText } from './lit-cloze';
import { clozeExampleFor } from './cloze-more';
import { currentVariant, vkey } from './variant';
import {
  VOWELS, iniCards, isVowel, joinWords, matchLayout, MATCH_SPECS, sortKey, sortSet, vowcWords, vowelsOf, vowmWords, vownWords, shuffle,
} from './lit-words';

export { isLitItem, litItems } from './lit-sets';

/**
 * Four literacy sheets of „Jocuri”, one page per item (lit-sets.ts names the items):
 *
 * - Completează textul (cloze)  a short text with gaps, the words of the gaps in a box above it (on by default), the first
 *                               letter in each gap and writing rows under the text (off by default): lit-cloze.ts;
 * - Vocalele (vowc, vowm, vows, vown)  circle the vowels of the words; write the missing vowels; sort letters or words into
 *                               the boxes VOCALE and CONSOANE; count the vowels of a word. Every page starts with the
 *                               vowels, „â și î: același sunet”;
 * - Cu ce sunet începe? (ini)   pictures, the first letter circled among three (clasa pregătitoare) or written (clasa I),
 *                               from the letters taught so far;
 * - Lipește silabele (sjoin, smatch)  ca + să = casă; or syllable cards in columns, joined with lines into words, then
 *                               written (with the pictures, unless the teacher turns them off).
 *
 * The first item of each page is the example, in light colour. The header is the one of every game (page-kit.ts), so
 * „Aranjarea paginii” can put the teacher's instruction in place of the sheet's own. The draws come from lit-words.ts
 * with the sheet's variant, so the answers page (game-keys.ts) reads the same draw.
 */

export const LIT_KIND_TITLES: Record<LitKind, string> = {
  cloze: 'Completează textul',
  vowc: 'Încercuiește vocalele',
  vowm: 'Completează vocalele care lipsesc',
  vows: 'Vocale și consoane',
  vown: 'Câte vocale are cuvântul?',
  ini: 'Cu ce sunet începe?',
  sjoin: 'Lipește silabele',
  smatch: 'Unește silabele',
};

/** The groups of the picker: what each kind is called after the name of its family. */
export const LIT_GROUP_TITLES: Record<LitKind, string> = {
  cloze: 'Completează textul',
  vowc: 'Vocalele: încercuiește',
  vowm: 'Vocalele: completează',
  vows: 'Vocalele: sortează',
  vown: 'Vocalele: numără',
  ini: 'Cu ce sunet începe?',
  sjoin: 'Lipește silabele: ca + să',
  smatch: 'Lipește silabele: unește cartonașele',
};

/** What each set is, after its class: the button „CP: 2 silabe”, the name „(clasa pregătitoare, 2 silabe)”. */
const SET_NAMES: Record<Exclude<LitKind, 'ini'>, string[]> = {
  cloze: CLOZE_EXAMPLES.map((e) => e.title),
  vowc: ['2 silabe', '3 silabe', 'grupuri de litere', 'cu â și î'],
  vowm: ['1–2 silabe', '2 silabe', '3 silabe', '3–4 silabe'],
  vows: ['literele', 'literele', 'prima literă', 'ultima literă'],
  vown: ['1–3 silabe', '2–4 silabe', 'cu â și î'],
  sjoin: ['2 silabe', '3 silabe', '3 silabe', '4 silabe'],
  smatch: ['2 coloane', '3 coloane', '3 coloane', 'jumătăți de cuvânt'],
};

const LEVEL_LONG: Record<LitLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

/** „toate literele”, „până la Ș”. */
const stageName = (stage: string) => (stage === 'all' ? 'toate literele' : `până la ${stage}`);

/** The button of an item in the picker. */
export function litShortLabel(item: string): string {
  if (item === 'cloze:t') return 'Textul meu';
  const ini = iniParts(item);
  if (ini) return stageName(ini.stage);
  const [kind, n] = litParts(item);
  return `${LIT_LEVELS[kind as keyof typeof LIT_LEVELS][n - 1]}: ${SET_NAMES[kind as keyof typeof SET_NAMES][n - 1]}`;
}

/** „Încercuiește vocalele (clasa I, grupuri de litere)”, „Cu ce sunet începe? (clasa pregătitoare, alege litera: până la L)”. */
export function litLabel(item: string): string {
  if (item === 'cloze:t') return `${LIT_KIND_TITLES.cloze} (textul tău)`;
  const ini = iniParts(item);
  if (ini) return `${LIT_KIND_TITLES.ini} (${ini.mode === 'c' ? `${LEVEL_LONG.CP}, alege litera` : `${LEVEL_LONG.I}, scrie litera`}: ${stageName(ini.stage)})`;
  const [kind, n] = litParts(item);
  return `${LIT_KIND_TITLES[kind]} (${LEVEL_LONG[litSetLevel(item)!]}, ${SET_NAMES[kind as keyof typeof SET_NAMES][n - 1]})`;
}

/** A ready text of „Completează textul” named by the text of the variant (its own title in the first variant: litLabel). */
function clozeLabel(item: string): string {
  const n = litParts(item)[1];
  return `${LIT_KIND_TITLES.cloze} (${LEVEL_LONG[litSetLevel(item)!]}, ${clozeExampleFor(item, n, currentVariant()).title})`;
}

/** The sheet's own instruction of an item (the suggestion of „Aranjarea paginii”). */
export function litInstruction(config: WorksheetConfig, item: string): string {
  const [kind, n] = litParts(item);
  switch (kind) {
    case 'cloze':
      return clozeSettings(config).bank ? 'Completează textul cu cuvintele din chenar.' : 'Completează textul cu cuvintele potrivite.';
    case 'vowc':
      return 'Încercuiește vocalele din fiecare cuvânt.';
    case 'vowm':
      return 'Scrie în căsuțele goale vocalele care lipsesc.';
    case 'vows':
      return n <= 2 ? 'Scrie fiecare literă în căsuța potrivită.' : 'Scrie fiecare cuvânt în căsuța potrivită.';
    case 'vown':
      return 'Numără vocalele din cuvânt și scrie numărul în căsuță.';
    case 'ini':
      return iniParts(item)?.mode === 'c' ? 'Încercuiește litera cu care începe cuvântul.' : 'Scrie litera cu care începe cuvântul.';
    case 'sjoin':
      return 'Lipește silabele și scrie cuvântul.';
    case 'smatch':
      return 'Unește silabele ca să formezi cuvinte.';
  }
}

// ───────────────────────── shared drawing ─────────────────────────

const TRACE = '#8AA0BC';
/** The model on a print writing row: light orange, apart from the blue lines (as words-pages.ts). */
const PRINT_MODEL = '#EFB27A';
/** mm per glyph unit of the writing rows (the body of the small letters is 50 units), as on the reading sheets. */
const RULE_S: Record<LitLevel, number> = { CP: 0.1, I: 0.11, II: 0.1 };
/** The ink of a writing row above and below its baseline (print: cap line to baseline; handwriting: the four lines). */
const rowAbove = (s: number) => 100 * s;
const rowBelow = (level: LitLevel, s: number) => (level === 'CP' ? 0 : 50 * s);

/** A tile with a letter, a syllable or a word: soft fill, the text centred. */
function tile(ops: DrawOp[], x: number, y: number, w: number, h: number, text: string, size: number, fill = SOFT): void {
  ops.push({ t: 'rect', x, y, w, h, rx: Math.min(2, h / 5), fill, stroke: CELL_STROKE, strokeWidth: 0.6 });
  ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text, size, fill: INK, weight: 'bold', align: 'center' });
}

function numberDisc(ops: DrawOp[], cx: number, cy: number, n: number): void {
  ops.push({ t: 'circle', cx, cy, r: 3.4, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: cx, y: cy + 1.3, text: String(n), size: 3.6, fill: INK, weight: 'bold', align: 'center' });
}

/**
 * The light model of a word on a writing row, to write over: print letters in clasa pregătitoare (glyphs, as on the
 * letter sheets), joined handwriting from clasa I (solid and light: a dashed handwriting is many small pieces, heavy in
 * the small pictures of the cards and no clearer on paper). Returns the ops and the width.
 */
function modelWord(level: LitLevel, text: string, x: number, baseline: number, s: number): { ops: DrawOp[]; width: number } {
  if (level !== 'CP') return cursiveLine(text, x, baseline, s, TRACE);
  const ops: DrawOp[] = [];
  let cx = x;
  text.split(' ').forEach((word, i) => {
    if (i) cx += 60 * s;
    const m = printModel(word, cx, baseline, s);
    ops.push(m.op);
    cx += m.width;
  });
  return { ops, width: cx - x };
}

/** The pen of the print model (glyph units). */
const PRINT_STROKE = 9;

/**
 * A word in print letters on a print writing row, as a child writes it: the ink of a capital from the top line down to the
 * baseline (the glyphs a little smaller than the row, by the width of the pen), the accents above it as in writing.
 */
function printModel(word: string, x: number, baseline: number, s: number): { op: DrawOp; width: number } {
  const ps = (s * 100) / (100 + PRINT_STROKE);
  const capY = baseline - (100 + PRINT_STROKE / 2) * ps;
  return { op: glyphText(word, x + (PRINT_STROKE / 2) * ps, capY, ps, { color: PRINT_MODEL, strokeWidth: PRINT_STROKE }), width: glyphTextWidth(word, ps) + PRINT_STROKE * ps };
}

/** The width a text takes written on the rows of a class (print glyphs, or joined handwriting), mm. */
function writtenWidth(level: LitLevel, text: string, s: number): number {
  return modelWord(level, text, 0, 0, s).width;
}

/** Between the letters of a word spaced out for circling: two no-break spaces (never folded by the SVG preview). */
const LETTER_GAP = '\u00A0\u00A0';
/** The width of a no-break space of Nunito, per mm of font size (as the space). */
const NBSP_EM = 0.271;
/** The width of a thin space (U+2009) of Nunito Bold, per mm of font size. */
const THIN_EM = 0.2;

/** The width of a word spaced out letter by letter, mm. */
const spacedWidth = (letters: string[], size: number) => letters.reduce((a, ch) => a + textW(ch, size), 0) + (letters.length - 1) * 2 * NBSP_EM * size;

/**
 * A word spaced out letter by letter, as one text (two no-break spaces between the letters), from `x`; returns the centre
 * of each letter (for the rings of the example).
 */
function spacedWord(ops: DrawOp[], letters: string[], x: number, baseline: number, size: number): number[] {
  ops.push({ t: 'text', x, y: baseline, text: letters.join(LETTER_GAP), size, fill: INK, weight: 'bold' });
  const centres: number[] = [];
  let cx = x;
  for (const ch of letters) {
    const w = textW(ch, size);
    centres.push(cx + w / 2);
    cx += w + 2 * NBSP_EM * size;
  }
  return centres;
}

/**
 * The vowels at the top of a vowel page: the eight letters on tiles in a soft box, and that â and î are the same sound.
 * Returns its height.
 */
function vowelStrip(ops: DrawOp[], config: WorksheetConfig, level: LitLevel, top: number): number {
  const h = 15;
  ops.push({ t: 'rect', x: M, y: top, w: W - 2 * M, h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
  const label = 'Vocalele:';
  ops.push({ t: 'text', x: M + 4, y: top + h / 2 + 1.4, text: label, size: 4, fill: INK, weight: 'bold' });
  const x0 = M + 7 + textW(label, 4);
  const t = 9.6;
  const gap = 1.8;
  VOWELS.forEach((v, i) => tile(ops, x0 + i * (t + gap), top + (h - t) / 2, t, t, readCase(config, level, v), 5.4, PAPER));
  const rc = (s: string) => readCase(config, level, s);
  const note = `${rc('â')} și ${rc('î')}: același sunet`;
  const nx = x0 + VOWELS.length * (t + gap) + 3;
  ops.push({ t: 'text', x: nx, y: top + h / 2 + 1.3, text: note, size: fitSize(note, 3.6, W - M - 4 - nx), fill: '#334155' });
  return h;
}

/** For the adult, under the vowel pages: the rule of â and î. */
const AI_NOTE = 'Pentru adult: â și î sunt același sunet; î se scrie la începutul și la sfârșitul cuvântului (înghețată, a urî), â în interior (mână).';

// ───────────────────────── Completează textul ─────────────────────────

/** The class of a cloze sheet: its own for the ready texts; the class chosen on the sheet for the teacher's text. */
function clozeLevel(config: WorksheetConfig, item: string): LitLevel {
  const own = litSetLevel(item);
  if (own) return own;
  const c = config.curriculumLevel;
  return c === 'CP' || c === 'presc' ? 'CP' : c === 'I' ? 'I' : 'II';
}

/** The ready text shown for the teacher's text while none is typed: the one of the class. */
const EXAMPLE_FOR: Record<LitLevel, number> = { CP: 1, I: 2, II: 3 };

/**
 * The ready text of a cloze item for the variant of the sheet (cloze-more.ts): its own text in the first variant, other
 * texts of its class in the others. The teacher's text without one typed shows the texts of the class chosen on the sheet.
 */
export function clozeExample(config: WorksheetConfig, item: string, v = currentVariant()): ClozeExample {
  const n = item === 'cloze:t' ? EXAMPLE_FOR[clozeLevel(config, item)] : litParts(item)[1];
  return clozeExampleFor(item === 'cloze:t' ? `cloze:t:${n}` : item, n, v);
}

/** The text of a cloze item, in the case the class reads it (the ready text of CP in capitals when the sheet is in capitals). */
export function clozeOf(config: WorksheetConfig, item: string): { text: ClozeText; level: LitLevel; own: boolean } {
  const level = clozeLevel(config, item);
  const typed = item === 'cloze:t' ? clozeSettings(config).text : '';
  const own = !!typed && parseCloze(typed).gaps.length > 0;
  const parsed = own ? parseCloze(typed) : parseCloze(clozeExample(config, item).text);
  const upper = !own && level === 'CP' && config.letterMode === 'uppercase';
  if (!upper) return { text: parsed, level, own };
  const up = (s: string) => s.toLocaleUpperCase('ro');
  const piece = (p: ClozePiece): ClozePiece => ({ before: up(p.before), word: up(p.word), gap: p.gap, after: up(p.after) });
  return { text: { ...parsed, title: up(parsed.title), paragraphs: parsed.paragraphs.map((p) => p.map(piece)), gaps: parsed.gaps.map(up) }, level, own };
}

/** The words of the bank, shuffled for the text (never in the order of the gaps when there are three or more). */
export function clozeBank(c: ClozeText, seedText: string): string[] {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  let a = h >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let tries = 0; tries < 50; tries++) {
    const s = shuffle(c.gaps, rand);
    if (c.gaps.length < 3 || s.some((w, i) => w !== c.gaps[i])) return s;
  }
  return [...c.gaps.slice(1), c.gaps[0]];
}

interface Placed { x: number; line: number; text: string; gap?: string; width: number }

/** The width of a gap: room for a child's handwriting, more than the printed word. */
const gapWidth = (answer: string, size: number) => Math.max(size * 4.6, textW(answer, size) * 1.45 + size * 0.8);

/** The pieces of the paragraphs on lines of `width` mm, the first line of each paragraph indented. */
function placeCloze(c: ClozeText, size: number, width: number, indent: number): { placed: Placed[]; lines: number } {
  const placed: Placed[] = [];
  const space = textW(' ', size);
  let line = -1;
  for (const para of c.paragraphs) {
    line++;
    let start = indent;
    let x = start;
    for (const p of para) {
      // a word with what is glued to it („„”, „.”) stays on one line
      const parts: Placed[] = [];
      let w = 0;
      const add = (text: string, gap?: string) => {
        // the text is in the regular weight, a little narrower than the bold widths textW measures
        const pw = gap !== undefined ? gapWidth(gap, size) : textW(text, size) * 0.98;
        parts.push({ x: w, line: 0, text, width: pw, ...(gap !== undefined ? { gap } : {}) });
        w += pw;
      };
      if (p.before) add(p.before);
      if (p.gap) add('', p.word);
      else add(p.word);
      if (p.after) add(p.after);
      if (x > start && x + w > width) {
        line++;
        start = 0;
        x = 0;
      }
      for (const part of parts) placed.push({ ...part, x: x + part.x, line });
      x += w + space;
    }
  }
  return { placed, lines: line + 1 };
}

/** The writing rows under the text: how far apart they are for the class. */
const rowPitch = (level: LitLevel, s: number) => rowAbove(s) + rowBelow(level, s) + (level === 'CP' ? 7 : 4);

function clozePage(config: WorksheetConfig, item: string, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const set = clozeSettings(config);
  const { text: c, level } = clozeOf(config, item);
  const help = `Citește tot textul, apoi scrie pe fiecare linie cuvântul care lipsește.${set.first ? ' Prima literă te ajută.' : ''}`;
  const top = frame(ops, config, LIT_KIND_TITLES.cloze, litInstruction(config, item), help);
  let y = top + 1;

  // the bank: the words of the gaps on tiles, wrapped on as many lines as they need
  if (set.bank && c.gaps.length) {
    // the teacher's own text keeps its words: another variant shows them in another order in the bank
    const words = clozeBank(c, vkey(`${item}|${c.gaps.join('|')}`));
    const label = 'Cuvintele:';
    const size = level === 'CP' ? 5.2 : 4.8;
    const th = size * 1.75;
    const x0 = M + 7 + textW(label, 4);
    const right = W - M - 4;
    let x = x0;
    let row = 0;
    const at: { x: number; row: number; w: number }[] = [];
    for (const word of words) {
      const w = textW(word, size) + 5;
      if (x > x0 && x + w > right) {
        row++;
        x = x0;
      }
      at.push({ x, row, w });
      x += w + 2.4;
    }
    const h = (row + 1) * (th + 2.4) + 4.6;
    ops.push({ t: 'rect', x: M, y, w: W - 2 * M, h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: M + 5, y: y + 3.5 + th / 2 + 1.4, text: label, size: 4, fill: INK, weight: 'bold' });
    words.forEach((word, i) => tile(ops, at[i].x, y + 3.5 + at[i].row * (th + 2.4), at[i].w, th, word, size, PAPER));
    y += h + 4;
  }

  // the text in its box, as large as the room allows (with at least three writing rows under it when they are asked for)
  const s = RULE_S[level];
  const pitch = rowPitch(level, s);
  const full = filledText(c);
  const rowsNeeded = Math.max(2, Math.ceil(writtenWidth(level, full, s) / (W - 2 * M - 6)));
  const linesRoom = set.lines ? 9 + Math.min(3, rowsNeeded) * pitch : 0;
  const maxSize = level === 'CP' ? 6.6 : level === 'I' ? 6 : 5.4;
  const inner = W - 2 * M - 14;
  const indent = 7;
  const measure = (size: number) => {
    const lay = placeCloze(c, size, inner, indent);
    const titleSize = size * 1.12;
    const lh = size * 2.05;
    const head = c.title ? titleSize + 6 : 2;
    return { lay, titleSize, lh, height: head + lay.lines * lh + 5 };
  };
  let size = maxSize;
  let m = measure(size);
  while (size > 3.6 && y + m.height + linesRoom > BOTTOM) {
    size = Math.round((size - 0.1) * 100) / 100;
    m = measure(size);
  }
  const boxTop = y;
  ops.push({ t: 'rect', x: M, y: boxTop, w: W - 2 * M, h: m.height, rx: 4, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.6 });
  let ty = boxTop + 3;
  if (c.title) {
    ops.push({ t: 'text', x: W / 2, y: boxTop + 4 + m.titleSize, text: c.title, size: m.titleSize, fill: INK, weight: 'bold', align: 'center' });
    ty = boxTop + m.titleSize + 6;
  }
  const x0 = M + 7;
  // one text for each run of words on a line (the words glued, a space between two words), a line for each gap
  const baseOf = (line: number) => ty + (line + 0.78) * m.lh;
  let run: { x: number; end: number; line: number; text: string } | null = null;
  const flush = () => {
    if (run?.text) ops.push({ t: 'text', x: x0 + run.x, y: baseOf(run.line), text: run.text, size, fill: INK });
    run = null;
  };
  for (const p of m.lay.placed) {
    if (p.gap !== undefined) {
      flush();
      const base = baseOf(p.line);
      ops.push({ t: 'line', x1: x0 + p.x + 0.4, y1: base + 1.3, x2: x0 + p.x + p.width - 0.4, y2: base + 1.3, stroke: INK, strokeWidth: 0.4 });
      if (set.first) ops.push({ t: 'text', x: x0 + p.x + 1, y: base, text: [...p.gap][0], size, fill: INK, weight: 'bold' });
      continue;
    }
    const r = run as { x: number; end: number; line: number; text: string } | null;
    if (r && r.line === p.line) {
      r.text += p.x - r.end < 0.01 ? p.text : ` ${p.text}`;
      r.end = p.x + p.width;
    } else {
      flush();
      run = { x: p.x, end: p.x + p.width, line: p.line, text: p.text };
    }
  }
  flush();
  y = boxTop + m.height + 5;

  if (set.lines) {
    ops.push({ t: 'text', x: M, y: y + 3.5, text: 'Scrie textul pe rânduri, cu toate cuvintele.', size: 4.2, fill: INK, weight: 'bold' });
    let baseline = y + 8 + rowAbove(s);
    while (baseline + rowBelow(level, s) <= BOTTOM) {
      ops.push(...rulingOps(level, M, W - 2 * M, baseline, s));
      baseline += pitch;
    }
  } else if (BOTTOM - y > 40) {
    // no rows asked for: the room left is for a drawing of the text
    ops.push({ t: 'text', x: M, y: y + 3.5, text: 'Desenează ce se întâmplă în text.', size: 4.2, fill: INK, weight: 'bold' });
    ops.push({ t: 'rect', x: M, y: y + 7, w: W - 2 * M, h: BOTTOM - y - 7, rx: 4, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
  }
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Vocalele ─────────────────────────

function vowcPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.vowc[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const top = frame(ops, config, LIT_KIND_TITLES.vowc, litInstruction(config, `vowc:${n}`), 'Citește cuvântul, apoi trage un cerc în jurul fiecărei vocale. Primul cuvânt este exemplul.');
  const gy = top + 1 + vowelStrip(ops, config, level, top + 1) + 4;
  const words = vowcWords(n);
  const shown = words.map((w) => [...rc(w.word)]);
  const widest = Math.max(...shown.map((l) => spacedWidth(l, 1)));
  const gapX = 6;
  // two columns while the letters stay large enough to circle, else one card a row
  const cols = ((W - 2 * M - gapX) / 2 - 24 - 14) / widest >= 6.6 ? 2 : 1;
  const rows = Math.ceil(words.length / cols);
  const cardW = (W - 2 * M - gapX * (cols - 1)) / cols;
  const rowGap = cols === 2 ? 3.5 : 2.2;
  const cardH = (BOTTOM - gy) / rows - rowGap;
  const pic = Math.min(26, cardH - 3);
  const room = cardW - pic - 14;
  const size = Math.min(9, room / widest, cardH * 0.5);
  words.forEach((w, i) => {
    const x = M + (i % cols) * (cardW + gapX);
    const y = gy + Math.floor(i / cols) * (cardH + rowGap);
    const cy = y + cardH / 2;
    ops.push({ t: 'rect', x, y, w: cardW, h: cardH, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push(...iconOps(w.picture, x + 4 + pic / 2, cy, pic));
    const letters = shown[i];
    // centred in a card of two columns; from the same left edge, one under the other, in a card a row
    const lx = x + pic + 9 + (cols === 2 ? (room - spacedWidth(letters, size)) / 2 : 2);
    const centres = spacedWord(ops, letters, lx, cy + size * 0.36, size);
    if (i === 0) {
      letters.forEach((ch, k) => {
        // as wide as the letter and a little air, within the spaces around it
        const ring = Math.max(textW(ch, size) + size * 0.42, size * 0.62);
        if (isVowel(ch)) ops.push(exampleRing(centres[k] - ring / 2, cy - size * 0.62, ring, size * 1.24));
      });
      exampleTag(ops, x + cardW - 3, y + cardH - 2.2, 'right');
    }
  });
  adultNote(ops, AI_NOTE);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/**
 * A word with its vowels as empty boxes: the consonants between them as written (one text for each run, so the word
 * reads as a word), a box for each vowel. Returns its pieces from x = 0 and its width.
 */
function vowelGapWord(letters: string[], fs: number): { width: number; parts: { x: number; text: string; box: boolean; w: number }[] } {
  const parts: { x: number; text: string; box: boolean; w: number }[] = [];
  const bw = fs * 0.95;
  const pad = fs * 0.28;
  let x = 0;
  let run = '';
  const flush = () => {
    if (!run) return;
    parts.push({ x, text: run, box: false, w: textW(run, fs) });
    x += textW(run, fs);
    run = '';
  };
  for (const ch of letters) {
    if (!isVowel(ch)) {
      run += ch;
      continue;
    }
    flush();
    parts.push({ x: x + pad, text: ch, box: true, w: bw });
    x += bw + 2 * pad;
  }
  flush();
  return { width: x, parts };
}

function vowmPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.vowm[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const top = frame(ops, config, LIT_KIND_TITLES.vowm, litInstruction(config, `vowm:${n}`), 'Spune numele imaginii și completează cuvântul cu vocalele lui. Primul cuvânt este exemplul.');
  const gy = top + 1 + vowelStrip(ops, config, level, top + 1) + 4;
  const words = vowmWords(n);
  const shown = words.map((w) => [...rc(w.word)]);
  const widest = Math.max(...shown.map((l) => vowelGapWord(l, 1).width));
  const gapX = 6;
  const twoW = (W - 2 * M - gapX) / 2;
  // two columns while the letters stay large, else one card a row
  const cols = (twoW - 22 - 12) / widest >= 7.4 ? 2 : 1;
  const rows = Math.ceil(words.length / cols);
  const cardW = cols === 2 ? twoW : W - 2 * M;
  const rowGap = cols === 2 ? 4 : 2.5;
  const cardH = (BOTTOM - gy) / rows - rowGap;
  const pic = Math.min(cols === 2 ? 22 : 26, cardH - 4);
  const room = cardW - pic - 14;
  const fs = Math.min(10, room / widest, (cardH - 5) / 1.6);
  words.forEach((w, i) => {
    const x = M + (i % cols) * (cardW + gapX);
    const y = gy + Math.floor(i / cols) * (cardH + rowGap);
    const cy = y + cardH / 2;
    ops.push({ t: 'rect', x, y, w: cardW, h: cardH, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push(...iconOps(w.picture, x + 4 + pic / 2, cy, pic));
    const word = vowelGapWord(shown[i], fs);
    const x0 = x + pic + 10 + (cols === 2 ? (room - word.width) / 2 : 0);
    const bh = fs * 1.5;
    for (const p of word.parts) {
      if (!p.box) {
        ops.push({ t: 'text', x: x0 + p.x, y: cy + fs * 0.36, text: p.text, size: fs, fill: INK, weight: 'bold' });
        continue;
      }
      ops.push({ t: 'rect', x: x0 + p.x, y: cy - bh / 2, w: p.w, h: bh, rx: 1, fill: PAPER, stroke: INK, strokeWidth: 0.55 });
      if (i === 0) ops.push({ t: 'text', x: x0 + p.x + p.w / 2, y: cy + fs * 0.36, text: p.text, size: fs, fill: TRACE, weight: 'bold', align: 'center' });
    }
    if (i === 0) exampleTag(ops, x + cardW - 3, y + cardH - 2.2, 'right');
  });
  adultNote(ops, `Imaginile, în ordine: ${words.map((w) => w.word).join(', ')}.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** The two boxes of a sorting page, side by side, with writing rows; returns where each box's rows start and their pitch. */
function sortBoxes(ops: DrawOp[], config: WorksheetConfig, level: LitLevel, labels: [string, string], top: number, bottom: number, print: boolean): { x: number[]; w: number; baselines: number[]; s: number } {
  const gap = 6;
  const w = (W - 2 * M - gap) / 2;
  const x = [M, M + w + gap];
  const ruling: LitLevel = print ? 'CP' : level;
  const s = print ? 0.1 : RULE_S[level];
  const pitch = rowPitch(ruling, s);
  const headH = 11;
  const baselines: number[] = [];
  for (let b = top + headH + 5 + rowAbove(s); b + rowBelow(ruling, s) <= bottom - 3; b += pitch) baselines.push(b);
  x.forEach((bx, k) => {
    ops.push({ t: 'rect', x: bx, y: top, w, h: bottom - top, rx: 4, fill: PAPER, stroke: INK, strokeWidth: 0.5 });
    ops.push({ t: 'rect', x: bx, y: top, w, h: headH, rx: 4, fill: k === 0 ? '#FFF7ED' : SOFT, stroke: INK, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: bx + w / 2, y: top + headH / 2 + 1.6, text: labels[k], size: fitSize(labels[k], 4.6, w - 6), fill: INK, weight: 'bold', align: 'center' });
    for (const b of baselines) ops.push(...rulingOps(ruling, bx + 4, w - 8, b, s));
  });
  void config;
  return { x, w, baselines, s };
}

function vowsPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.vows[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const set = sortSet(n);
  const letters = set.by === 'letter';
  const help = letters
    ? 'Vocalele merg la VOCALE, celelalte litere la CONSOANE. Prima literă este exemplul.'
    : set.by === 'first'
      ? 'Uită-te la prima literă a cuvântului: este vocală sau consoană? Primul cuvânt este exemplul.'
      : 'Uită-te la ultima literă a cuvântului: este vocală sau consoană? Primul cuvânt este exemplul.';
  const top = frame(ops, config, LIT_KIND_TITLES.vows, litInstruction(config, `vows:${n}`), help);
  let y = top + 1 + vowelStrip(ops, config, level, top + 1) + 5;
  const first = set.things[0];
  const firstVowel = isVowel(sortKey(set, first));
  if (letters) {
    // the letters on large round tiles, in two rows
    const shown = set.things.map(rc);
    const perRow = Math.ceil(shown.length / 2);
    const d = Math.min(22, (W - 2 * M - (perRow - 1) * 5) / perRow);
    const gap = (W - 2 * M - perRow * d) / Math.max(1, perRow - 1);
    shown.forEach((t, i) => {
      const r = Math.floor(i / perRow);
      const k = i % perRow;
      const cx = M + d / 2 + k * (d + gap);
      const cy = y + d / 2 + r * (d + 5);
      ops.push({ t: 'circle', cx, cy, r: d / 2, fill: SOFT, stroke: i === 0 ? ACCENT : CELL_STROKE, strokeWidth: i === 0 ? 0.9 : 0.6 });
      ops.push({ t: 'text', x: cx, y: cy + d * 0.21, text: t, size: d * 0.58, fill: INK, weight: 'bold', align: 'center' });
    });
    y += 2 * d + 5 + 7;
    const boxes = sortBoxes(ops, config, level, [rc('VOCALE'), rc('CONSOANE')], y, BOTTOM, true);
    // the example: the first letter traced in its box
    const bx = boxes.x[firstVowel ? 0 : 1] + 8;
    const b = boxes.baselines[0];
    ops.push(printModel(rc(first), bx, b, boxes.s).op);
    exampleTag(ops, boxes.x[firstVowel ? 0 : 1] + boxes.w - 4, b - 1, 'right');
    adultNote(ops, AI_NOTE);
  } else {
    // the words with their pictures, in two rows of five cards
    const perRow = 4;
    const gap = 3;
    const cw = (W - 2 * M - (perRow - 1) * gap) / perRow;
    const ch = 30;
    const size = Math.min(4.8, ...set.things.map((t) => fitSize(t, 4.8, cw - 4)));
    set.things.forEach((t, i) => {
      const x = M + (i % perRow) * (cw + gap);
      const cy0 = y + Math.floor(i / perRow) * (ch + gap);
      ops.push({ t: 'rect', x, y: cy0, w: cw, h: ch, rx: 3, fill: PAPER, stroke: i === 0 ? ACCENT : CELL_STROKE, strokeWidth: i === 0 ? 0.9 : 0.5 });
      ops.push(...iconOps(set.pictures![i], x + cw / 2, cy0 + 11, 17));
      ops.push({ t: 'text', x: x + cw / 2, y: cy0 + ch - 3.6, text: t, size, fill: INK, weight: 'bold', align: 'center' });
    });
    y += 2 * ch + gap + 7;
    const labels: [string, string] = set.by === 'first' ? ['Încep cu o vocală', 'Încep cu o consoană'] : ['Se termină cu o vocală', 'Se termină cu o consoană'];
    const boxes = sortBoxes(ops, config, level, labels, y, BOTTOM, false);
    const bx = boxes.x[firstVowel ? 0 : 1] + 7;
    ops.push(...modelWord(level, first, bx, boxes.baselines[0], boxes.s).ops);
    exampleTag(ops, boxes.x[firstVowel ? 0 : 1] + boxes.w - 4, boxes.baselines[0] - 1, 'right');
    adultNote(ops, AI_NOTE);
  }
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function vownPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.vown[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const top = frame(ops, config, LIT_KIND_TITLES.vown, litInstruction(config, `vown:${n}`), 'Încercuiește întâi vocalele, apoi numără-le. Primul cuvânt este exemplul.');
  const gy = top + 1 + vowelStrip(ops, config, level, top + 1) + 4;
  const words = vownWords(n);
  const shown = words.map((w) => [...rc(w.word)]);
  const widest = Math.max(...shown.map((l) => spacedWidth(l, 1)));
  const gapX = 6;
  // two columns while the letters stay large enough to circle, else one card a row
  const cols = ((W - 2 * M - gapX) / 2 - 16 - 12 - 20) / widest >= 5.8 ? 2 : 1;
  const rows = Math.ceil(words.length / cols);
  const cardW = (W - 2 * M - gapX * (cols - 1)) / cols;
  const rowGap = cols === 2 ? 3.5 : 2.2;
  const cardH = (BOTTOM - gy) / rows - rowGap;
  const pic = Math.min(cols === 2 ? 16 : 22, cardH - 3);
  const box = Math.min(cols === 2 ? 12 : 16, cardH - 4);
  const room = cardW - pic - box - 20;
  const size = Math.min(8, room / widest, cardH * 0.5);
  words.forEach((w, i) => {
    const x = M + (i % cols) * (cardW + gapX);
    const y = gy + Math.floor(i / cols) * (cardH + rowGap);
    const cy = y + cardH / 2;
    ops.push({ t: 'rect', x, y, w: cardW, h: cardH, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push(...iconOps(w.picture, x + 4 + pic / 2, cy, pic));
    const letters = shown[i];
    spacedWord(ops, letters, x + pic + 8 + (cols === 2 ? (room - spacedWidth(letters, size)) / 2 : 2), cy + size * 0.36, size);
    const bx = x + cardW - box - 4;
    ops.push({ t: 'rect', x: bx, y: cy - box / 2, w: box, h: box, rx: 2, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
    if (i === 0) {
      const count = vowelsOf(w.word).length;
      const ext = inkExtent(String(count));
      const gs = (box - 5) / (ext.bottom - ext.top);
      ops.push(glyphText(String(count), bx + box / 2 - glyphTextWidth(String(count), gs) / 2, cy - ((ext.top + ext.bottom) / 2) * gs, gs, { color: TRACE, variant: 'dashed', dash: [1.2, 1.3] }));
      exampleTag(ops, bx - 1.5, y + cardH - 2.2, 'right');
    }
  });
  adultNote(ops, AI_NOTE);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Cu ce sunet începe? ─────────────────────────

function iniPage(config: WorksheetConfig, mode: IniMode, stage: string, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const item = `ini:${mode}:${stage}`;
  const choose = mode === 'c';
  const top = frame(
    ops, config, LIT_KIND_TITLES.ini, litInstruction(config, item),
    choose ? 'Spune numele imaginii și ascultă primul sunet. Prima imagine este exemplul.' : 'Spune numele imaginii, ascultă primul sunet și scrie litera de mână. Prima imagine este exemplul.',
  );
  const cards = iniCards(mode, stage);
  // two columns of cards: the picture on the left, the three letters (or the writing row) on the right
  const cols = 2;
  const rows = Math.ceil(cards.length / cols);
  const gy = top + 2;
  const gapX = 5;
  const cw = (W - 2 * M - gapX) / cols;
  const rowGap = 4;
  const ch = (BOTTOM - gy) / rows - rowGap;
  const pic = Math.min(32, ch - 8);
  // the writing row of clasa I, larger than in the notebook: one letter, written by a child of six
  const s = 0.16;
  cards.forEach((card, i) => {
    const x = M + (i % cols) * (cw + gapX);
    const y = gy + Math.floor(i / cols) * (ch + rowGap);
    const cy = y + ch / 2;
    ops.push({ t: 'rect', x, y, w: cw, h: ch, rx: 4, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push(...iconOps(card.word.picture, x + 5 + pic / 2, cy, pic));
    const rx = x + pic + 12;
    const rw = x + cw - 5 - rx;
    if (choose) {
      // the three letters on one soft band, far enough apart to circle one
      const size = 9;
      const letters = card.choices.map((l) => caseOf(config, l));
      const bandH = size * 1.9;
      ops.push({ t: 'rect', x: rx, y: cy - bandH / 2, w: rw, h: bandH, rx: bandH / 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
      const centres = letters.map((_, k) => rx + (rw * (k + 0.5)) / 3);
      const nb = THIN_EM * size;
      // one text: the letters with thin spaces between them, so that each one sits about on its centre
      let text = '';
      const x0 = centres[0] - textW(letters[0], size) / 2;
      let at = x0;
      const starts: number[] = [];
      letters.forEach((l, k) => {
        if (k) {
          const spaces = Math.max(1, Math.round((centres[k] - textW(l, size) / 2 - at) / nb));
          text += '\u2009'.repeat(spaces);
          at += spaces * nb;
        }
        starts.push(at);
        text += l;
        at += textW(l, size);
      });
      ops.push({ t: 'text', x: x0, y: cy + size * 0.36, text, size, fill: INK, weight: 'bold' });
      if (i === 0) {
        // the ring of the example around the right letter, where the text puts it
        const k = card.choices.indexOf(card.word.initial);
        const ring = size * 1.35;
        ops.push(exampleRing(starts[k] + textW(letters[k], size) / 2 - ring / 2, cy - ring / 2 - 0.4, ring, ring));
        exampleTag(ops, x + cw - 3, y + ch - 2.2, 'right');
      }
    } else {
      const baseline = cy + (rowAbove(s) - rowBelow('I', s)) / 2;
      ops.push(...rulingOps('I', rx, rw, baseline, s));
      if (i === 0) {
        ops.push(...cursiveLine(card.word.initial.toLocaleLowerCase('ro'), rx + 6, baseline, s, TRACE).ops);
        exampleTag(ops, x + cw - 3, y + ch - 2.2, 'right');
      }
    }
  });
  // for the adult: the letters of the stage (a line above the note), the names of the pictures
  if (stage !== 'all') {
    const taught = `Literele învățate până acum: ${iniTaught(mode, stage).join(' ')}.`;
    ops.push({ t: 'text', x: M, y: BOTTOM + 3.2, text: taught, size: fitSize(taught, 2.8, W - 2 * M), fill: MUTED });
  }
  adultNote(ops, `Imaginile, în ordine: ${cards.map((c) => c.word.word).join(', ')}.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Lipește silabele ─────────────────────────

/** „+” and „=” between the syllables, drawn (lines, light to print and to show in the small pictures of the cards). */
function signOps(sign: '+' | '=', cx: number, cy: number): DrawOp[] {
  const r = 1.5;
  const line = (x1: number, y1: number, x2: number, y2: number): DrawOp => ({ t: 'line', x1, y1, x2, y2, stroke: INK, strokeWidth: 0.55 });
  return sign === '+' ? [line(cx - r, cy, cx + r, cy), line(cx, cy - r, cx, cy + r)] : [line(cx - r, cy - 0.8, cx + r, cy - 0.8), line(cx - r, cy + 0.8, cx + r, cy + 0.8)];
}

function sjoinPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.sjoin[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const pictures = litPictures(config);
  const top = frame(
    ops, config, LIT_KIND_TITLES.sjoin, litInstruction(config, `sjoin:${n}`),
    level === 'CP' ? 'Citește silabele una după alta, apoi scrie cuvântul cu litere de tipar. Primul cuvânt este exemplul.' : 'Citește silabele una după alta, apoi scrie cuvântul de mână. Primul cuvânt este exemplul.',
  );
  const words = joinWords(n);
  const gy = top + 2;
  const rowH = (BOTTOM - gy) / words.length;
  const pic = pictures ? Math.min(21, rowH - 5) : 0;
  const size = 5.8;
  const th = 10.5;
  const plusW = 6;
  const longest = Math.max(...words.flatMap((w) => w.syllables.map((x) => textRoom(rc(x), size))));
  const tw = Math.max(13, longest + 5);
  // every word of the set has as many syllables: the writing rows start at the same place; the usual ruling of the class,
  // smaller only if the longest word would not fit on it
  const syllables = Math.max(...words.map((w) => w.syllables.length));
  const rowX = M + 10 + (pictures ? pic + 4 : 0) + syllables * tw + (syllables - 1) * plusW + plusW + 1;
  const s = Math.min(RULE_S[level], (W - M - rowX - 8) / Math.max(...words.map((w) => writtenWidth(level, rc(w.word), 1))));
  words.forEach((w, i) => {
    const y = gy + i * rowH;
    const cy = y + rowH / 2;
    if (i) ops.push({ t: 'line', x1: M, y1: y, x2: W - M, y2: y, stroke: CELL_STROKE, strokeWidth: 0.4 });
    numberDisc(ops, M + 3.6, cy, i + 1);
    let x = M + 10;
    if (pictures) {
      ops.push(...iconOps(w.picture, x + pic / 2, cy, pic));
      x += pic + 4;
    }
    w.syllables.forEach((sy, k) => {
      if (k) {
        ops.push(...signOps('+', x + plusW / 2, cy));
        x += plusW;
      }
      tile(ops, x, cy - th / 2, tw, th, rc(sy), size);
      x += tw;
    });
    ops.push(...signOps('=', x + plusW / 2, cy));
    x += plusW + 1;
    // the writing row: its body in the middle of the row
    const baseline = cy + (rowAbove(s) - rowBelow(level, s)) / 2;
    ops.push(...rulingOps(level, x, W - M - x, baseline, s));
    if (i === 0) {
      ops.push(...modelWord(level, rc(w.word), x + 3, baseline, s).ops);
      exampleTag(ops, W - M, y + rowH - 1.8, 'right');
    }
  });
  if (!pictures) adultNote(ops, `Cuvintele, în ordine: ${words.map((w) => w.word).join(', ')}.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function smatchPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = LIT_LEVELS.smatch[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const pictures = litPictures(config);
  const lay = matchLayout(n);
  const cols = lay.columns.length;
  const halves = MATCH_SPECS[n - 1].split === 'halves';
  const top = frame(
    ops, config, LIT_KIND_TITLES.smatch, litInstruction(config, `smatch:${n}`),
    `${halves ? 'Unește începutul cuvântului cu sfârșitul lui' : cols === 2 ? 'Unește prima silabă cu a doua' : 'Unește silabele de la stânga la dreapta'}, apoi scrie cuvintele dedesubt. Primul cuvânt este exemplul.`,
  );
  const rows = lay.words.length;
  const gy = top + 3;
  // the writing rows under the cards take about 30 mm each (two to a row); the cards take the rest
  const wrows = Math.ceil(rows / 2);
  const rowH = Math.max(16, Math.min(24, (BOTTOM - gy - 14 - wrows * 31) / rows));
  const cardsH = rows * rowH;
  const size = 6;
  const th = 11;
  const widest = Math.max(...lay.columns.flat().map((t) => textRoom(rc(t), size)));
  const cw = Math.max(22, widest + 8);
  // the columns spread over the width, never more than 90 mm apart (two columns sit closer, in the middle)
  const step = Math.min(90, (W - 2 * M - 8 - cw) / (cols - 1));
  const left = (W - (cw + (cols - 1) * step)) / 2;
  const colX = Array.from({ length: cols }, (_, k) => left + k * step);
  const dot = (k: number, row: number, side: 'l' | 'r') => ({ x: colX[k] + (side === 'r' ? cw + 3 : -3), y: gy + row * rowH + rowH / 2 });
  lay.columns.forEach((col, k) => {
    col.forEach((t, row) => {
      const cy = gy + row * rowH + rowH / 2;
      tile(ops, colX[k], cy - th / 2, cw, th, rc(t), size);
      if (k < cols - 1) ops.push({ t: 'circle', ...cxy(dot(k, row, 'r')), r: 1.3, fill: INK });
      if (k > 0) ops.push({ t: 'circle', ...cxy(dot(k, row, 'l')), r: 1.3, fill: INK });
    });
  });
  // the example: the lines of the first word
  const ex = lay.rows[0];
  for (let k = 0; k < cols - 1; k++) {
    const a = dot(k, ex[k], 'r');
    const b = dot(k + 1, ex[k + 1], 'l');
    ops.push(exampleLine(a.x, a.y, b.x, b.y));
  }
  exampleTag(ops, colX[0] + cw / 2, gy + rowH / 2 - th / 2 - 1.2, 'center');

  // the words written under the cards: with their pictures (a hint of the words to find), or numbered rows
  let y = gy + cardsH + 6;
  ops.push({ t: 'line', x1: M, y1: y - 2, x2: W - M, y2: y - 2, stroke: CELL_STROKE, strokeWidth: 0.4 });
  ops.push({ t: 'text', x: M, y: y + 4, text: 'Scrie cuvintele pe care le-ai format:', size: 4.4, fill: INK, weight: 'bold' });
  y += 8;
  const wcols = 2;
  const cellW = (W - 2 * M - 6) / wcols;
  const cellH = (BOTTOM - y) / wrows;
  const pic = pictures ? Math.min(20, cellH - 4) : 0;
  // the usual ruling of the class, smaller only if the longest word would not fit on its row
  const rowW = cellW - (pictures ? pic + 4 : 10);
  const s = Math.min(RULE_S[level], (rowW - 8) / Math.max(...lay.words.map((w) => writtenWidth(level, rc(w.word), 1))));
  // the example first, then the words in the order of their last card (not of the first one)
  const order = [0, ...lay.words.map((_, i) => i).slice(1).sort((a, b) => lay.rows[a][cols - 1] - lay.rows[b][cols - 1])];
  order.forEach((wi, j) => {
    const x = M + (j % wcols) * (cellW + 6);
    const cy = y + Math.floor(j / wcols) * cellH + cellH / 2;
    let rx = x;
    if (pictures) {
      ops.push(...iconOps(lay.words[wi].picture, x + pic / 2, cy, pic));
      rx += pic + 4;
    } else {
      numberDisc(ops, x + 3.6, cy, j + 1);
      rx += 10;
    }
    const baseline = cy + (rowAbove(s) - rowBelow(level, s)) / 2;
    ops.push(...rulingOps(level, rx, x + cellW - rx, baseline, s));
    if (wi === 0) ops.push(...modelWord(level, rc(lay.words[0].word), rx + 3, baseline, s).ops);
  });
  if (!pictures) adultNote(ops, `Cuvintele: ${lay.words.map((w) => w.word).join(', ')}.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

const cxy = (p: { x: number; y: number }) => ({ cx: p.x, cy: p.y });

// ───────────────────────── entry points ─────────────────────────

/** The page of one literacy item, or null when the item is not one. */
export function buildLitPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isLitItem(item)) return null;
  const ini = iniParts(item);
  if (ini) return iniPage(config, ini.mode, ini.stage, tier);
  const [kind, n] = litParts(item);
  switch (kind) {
    case 'cloze':
      return clozePage(config, item, tier);
    case 'vowc':
      return vowcPage(config, n, tier);
    case 'vowm':
      return vowmPage(config, n, tier);
    case 'vows':
      return vowsPage(config, n, tier);
    case 'vown':
      return vownPage(config, n, tier);
    case 'sjoin':
      return sjoinPage(config, n, tier);
    case 'smatch':
      return smatchPage(config, n, tier);
    default:
      return null;
  }
}

/** The answers of an item for the answers page (game-keys.ts), from the same draw as the page. */
export function litKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isLitItem(item)) return null;
  const clozeTitle = item === 'cloze:t' ? clozeOf(config, item).text.title : '';
  // a ready text is named by the text the variant shows („Completează textul (clasa I, Ploaia)”)
  const title = item === 'cloze:t' ? `${LIT_KIND_TITLES.cloze}${clozeTitle ? `: ${clozeTitle}` : ''}` : item.startsWith('cloze:') ? clozeLabel(item) : litLabel(item);
  const ini = iniParts(item);
  if (ini) {
    const cards = iniCards(ini.mode, ini.stage);
    const letter = (l: string) => (ini.mode === 'c' ? caseOf(config, l) : l.toLocaleLowerCase('ro'));
    return { title, entries: cards.map((c) => `${c.word.word} – ${letter(c.word.initial)}`), perLine: 4, numbered: true };
  }
  const [kind, n] = litParts(item);
  const level = litSetLevel(item) ?? 'II';
  const rc = (t: string) => readCase(config, level, t);
  switch (kind) {
    case 'cloze': {
      const { text } = clozeOf(config, item);
      return { title, entries: text.gaps, perLine: text.gaps.some((g) => g.length > 12) ? 3 : 4, numbered: true };
    }
    case 'vowc':
      return { title, entries: vowcWords(n).map((w) => `${rc(w.word)} (${vowelsOf(rc(w.word)).join(' ')})`), perLine: 3, numbered: true };
    case 'vowm':
      return { title, entries: vowmWords(n).map((w) => rc(w.word)), perLine: 4, numbered: true };
    case 'vows': {
      const set = sortSet(n);
      const yes = set.things.filter((t) => isVowel(sortKey(set, t))).map(rc);
      const no = set.things.filter((t) => !isVowel(sortKey(set, t))).map(rc);
      const [a, b] = set.by === 'letter' ? [rc('VOCALE'), rc('CONSOANE')] : set.by === 'first' ? ['Încep cu o vocală', 'Încep cu o consoană'] : ['Se termină cu o vocală', 'Se termină cu o consoană'];
      return { title, entries: [`${a}: ${yes.join(', ')}`, `${b}: ${no.join(', ')}`], perLine: 1 };
    }
    case 'vown':
      return { title, entries: vownWords(n).map((w) => `${rc(w.word)} – ${vowelsOf(w.word).length}`), perLine: 4, numbered: true };
    case 'sjoin':
      return { title, entries: joinWords(n).map((w) => rc(w.word)), perLine: 4, numbered: true };
    case 'smatch':
      return { title, entries: matchLayout(n).words.map((w) => rc(w.syllables.join('-'))), perLine: 3, numbered: true };
    default:
      return null;
  }
}

/** The stages of a mode of „Cu ce sunet începe?” (for the picker). */
export const iniStages = (mode: IniMode): readonly string[] => INI_STAGES[mode];
