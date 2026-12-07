import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, PAPER } from './rows';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, exampleTag, footer, frame } from './page-kit';
import { cursiveLine, readCase, rulingOps, textW } from './reading-pages';
import { glyphText, glyphTextWidth } from './phonology-pages';
import { READ_PICTURES } from './reading';
import type { KeySection } from './answer-key';
import {
  LETTER_GROUPS, MISS_SPECS, WORD_KINDS, WORD_LEVELS, anagLayout, isWordItem, missAnswers, missBank, missLayout, sentLayout, wordParts,
  type MissItem, type WordKind, type WordLevel,
} from './words';

/**
 * Word work of „Citire și scriere” (words.ts), one page per item, in „Jocuri” next to the reading sheets:
 *
 * - miss  Completează literele care lipsesc — eight pictures, each with its word in letter boxes, some empty;
 *         the easier sets have the missing letters at the top to choose from, the letter-group set the groups;
 * - anag  Ordonează literele — six pictures, the letters of each word shuffled on tiles, a writing row under them;
 * - sent  Alcătuiește propoziția — five sentences, their words shuffled on cards (small letters, no full stop),
 *         a writing row for each: the child writes it with its capital and its full stop.
 *
 * The first word or sentence is the example, filled in light. The class of a set sets the letters as on the
 * reading sheets: capitals or small letters as the letter mode says in clasa pregătitoare (and print letters
 * on its writing rows), small letters and the handwriting rows of the school notebook from clasa I.
 * The layouts come from words.ts with the sheet's variant, so the answers page (game-keys.ts) reads the same draw.
 */

export const WORD_KIND_TITLES: Record<WordKind, string> = {
  miss: 'Completează literele care lipsesc',
  anag: 'Ordonează literele',
  sent: 'Alcătuiește propoziția',
};

/** What each set is, after its class: the button „I: două litere”, the name „(clasa I, două litere)”. */
const SET_NAMES: Record<WordKind, string[]> = {
  miss: ['o vocală', 'o literă', 'o literă', 'două litere', 'grupuri de litere', 'trei litere'],
  anag: ['3–4 litere', '4–5 litere', '5–6 litere', '6–7 litere'],
  sent: ['3 cuvinte', '4 cuvinte', '5 cuvinte', '6 cuvinte'],
};

const LEVEL_LONG: Record<WordLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

/** Every item, in picker order: kind by kind, set by set (the sets go from clasa pregătitoare up). */
export function wordItems(): string[] {
  return WORD_KINDS.flatMap((k) => WORD_LEVELS[k].map((_, i) => `${k}:${i + 1}`));
}

/** The button of a set in the picker: „CP: o vocală”, „II: 6 cuvinte”. */
export function wordShortLabel(item: string): string {
  const [kind, n] = wordParts(item);
  return `${WORD_LEVELS[kind][n - 1]}: ${SET_NAMES[kind][n - 1]}`;
}

/** „Ordonează literele (clasa I, 4–5 litere)”. */
export function wordLabel(item: string): string {
  const [kind, n] = wordParts(item);
  return `${WORD_KIND_TITLES[kind]} (${LEVEL_LONG[WORD_LEVELS[kind][n - 1]]}, ${SET_NAMES[kind][n - 1]})`;
}

const TRACE = '#8AA0BC';
/**
 * The model on a clasa pregătitoare print row: light orange, the colour of the examples' lines (page-kit.ts
 * exampleLine), so its letters stand apart from the blue lines they sit between (cap line to baseline).
 */
const PRINT_MODEL = '#EFB27A';
/** mm per glyph unit of the writing rows (the body of the small letters is 50 units), as on the reading sheets. */
const RULE_S: Record<WordLevel, number> = { CP: 0.1, I: 0.11, II: 0.1 };

/** A row of letters in print on a clasa pregătitoare writing row, word by word, with the full stop the glyphs do not have. */
function printLine(text: string, x: number, baseline: number, s: number, color: string, dashed = false): { ops: DrawOp[]; width: number } {
  const ops: DrawOp[] = [];
  let cx = x;
  const capY = baseline - 100 * s;
  // the model is printed solid and light (dashed print letters melt into the dashed middle line of the row)
  const style = { color, strokeWidth: dashed ? 7 : 9 };
  text.split(' ').forEach((token, i, all) => {
    const word = token.replace(/\.$/, '');
    if (word) {
      ops.push(glyphText(word, cx, capY, s, style));
      cx += glyphTextWidth(word, s);
    }
    if (token.endsWith('.')) {
      ops.push({ t: 'circle', cx: cx + 12 * s, cy: baseline - 6 * s, r: 6 * s, fill: color });
      cx += 24 * s;
    }
    if (i < all.length - 1) cx += 60 * s;
  });
  return { ops, width: cx - x };
}

/** The model on a writing row: print in clasa pregătitoare, joined handwriting from clasa I. */
function modelLine(level: WordLevel, text: string, x: number, baseline: number, s: number, color: string, dashed = false) {
  return level === 'CP' ? printLine(text, x, baseline, s, color === TRACE ? PRINT_MODEL : color, dashed) : cursiveLine(text, x, baseline, s, color, dashed);
}

/** A tile with a letter (or a word card): soft fill, the text centred. */
function tile(ops: DrawOp[], x: number, y: number, w: number, h: number, text: string, size: number): void {
  ops.push({ t: 'rect', x, y, w, h, rx: Math.min(1.8, h / 5), fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
  ops.push({ t: 'text', x: x + w / 2, y: y + h / 2 + size * 0.36, text, size, fill: INK, weight: 'bold', align: 'center' });
}

// ───────────────────────── „Completează literele care lipsesc” ─────────────────────────

/** The largest letter box of each class, mm. */
const MISS_CELL: Record<WordLevel, number> = { CP: 11, I: 10, II: 9.5 };

/**
 * A word in letter boxes, `cell` mm a box: the letters in light boxes, each gap an empty box with a strong
 * edge (a letter group: one box over its two or three letters, light lines between them). With `example`,
 * the missing letters are printed in light colour, to trace.
 */
function boxedWord(ops: DrawOp[], letters: string[], item: MissItem, x: number, cy: number, cell: number, example: boolean): void {
  const h = cell * 1.18;
  const y = cy - h / 2;
  const size = h / 1.6;
  const gapAt = new Map(item.gaps.map((g) => [g.at, g.len]));
  const inGap = new Set(item.gaps.flatMap((g) => Array.from({ length: g.len }, (_, k) => g.at + k)));
  letters.forEach((ch, i) => {
    const bx = x + i * cell;
    const base = cy + size * 0.36;
    if (!inGap.has(i)) {
      ops.push({ t: 'rect', x: bx + 0.4, y, w: cell - 0.8, h, rx: 1, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
      ops.push({ t: 'text', x: bx + cell / 2, y: base, text: ch, size, fill: INK, weight: 'bold', align: 'center' });
      return;
    }
    const len = gapAt.get(i);
    if (len) {
      ops.push({ t: 'rect', x: bx + 0.4, y, w: len * cell - 0.8, h, rx: 1.2, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
      for (let k = 1; k < len; k++) ops.push({ t: 'line', x1: bx + k * cell, y1: y + 1.2, x2: bx + k * cell, y2: y + h - 1.2, stroke: CELL_STROKE, strokeWidth: 0.4, dash: [0.8, 0.8] });
    }
    if (example) ops.push({ t: 'text', x: bx + cell / 2, y: base, text: ch, size, fill: TRACE, weight: 'bold', align: 'center' });
  });
}

/** The bank at the top: the letters (or groups) to choose from, on tiles in a soft box. Returns its height. */
function bankBox(ops: DrawOp[], top: number, label: string, items: string[]): number {
  const h = 17;
  ops.push({ t: 'rect', x: M, y: top, w: W - 2 * M, h, rx: 3, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: M + 5, y: top + h / 2 + 1.4, text: label, size: 4, fill: INK, weight: 'bold' });
  const x0 = M + 7 + textW(label, 4);
  const size = 5.2;
  const widths = items.map((t) => Math.max(9, textW(t, size) + 4));
  const gap = Math.min(3, (W - M - 4 - x0 - widths.reduce((a, b) => a + b, 0)) / Math.max(1, items.length - 1));
  let x = x0;
  items.forEach((t, i) => {
    ops.push({ t: 'rect', x, y: top + 3.5, w: widths[i], h: h - 7, rx: 1.6, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.6 });
    ops.push({ t: 'text', x: x + widths[i] / 2, y: top + h / 2 + size * 0.36, text: t, size, fill: INK, weight: 'bold', align: 'center' });
    x += widths[i] + gap;
  });
  return h;
}

/** The instruction of a set of „Completează literele care lipsesc”. */
export function missInstruction(n: number): string {
  const spec = MISS_SPECS[n - 1];
  return spec.mode === 'group' ? 'Scrie în căsuță grupul de litere care lipsește.' : spec.gaps > 1 ? 'Scrie în căsuțele goale literele care lipsesc.' : 'Scrie în căsuța goală litera care lipsește.';
}

/** The columns of the cards of a set when none are chosen: two when the longest word fits in half the width at its usual size. */
export function missAutoCols(n: number): number {
  const level = WORD_LEVELS.miss[n - 1];
  const longest = Math.max(...missLayout(n).map((it) => [...it.word].length));
  const twoW = (W - 2 * M - 6) / 2;
  return (twoW - 26 - 16) / longest >= MISS_CELL[level] * 0.9 ? 2 : 1;
}

/** The smallest card of a word (mm above its box): the box and a little air. */
const MISS_MIN_AIR = 3;

/**
 * The bank and the eight word cards of a set, between `top` and `bottom` (the full page: under the header, down to
 * the note for the adult). `cols` (compose.ts): one or two columns of cards as the teacher chose; unset, two when
 * the longest word fits in half the width. Returns whether the cards fit at their smallest size.
 */
export function missBlock(ops: DrawOp[], config: WorksheetConfig, n: number, top: number, bottom: number, colsAsked?: number): boolean {
  const level = WORD_LEVELS.miss[n - 1];
  const spec = MISS_SPECS[n - 1];
  const group = spec.mode === 'group';
  const rc = (t: string) => readCase(config, level, t);
  const items = missLayout(n);
  let gy = top + 1;
  if (spec.bank) gy += bankBox(ops, gy, 'Literele:', missBank(n).map(rc)) + 4;
  else if (group) gy += bankBox(ops, gy, 'Grupurile:', [...LETTER_GROUPS]) + 4;
  // two columns of cards for short words; one card a row when the words are long, so the boxes stay large
  const longest = Math.max(...items.map((it) => [...it.word].length));
  const gapX = 6;
  const twoW = (W - 2 * M - gapX) / 2;
  const roomOf = (cardW: number, pic: number) => cardW - pic - 16;
  const cols = colsAsked === 1 || colsAsked === 2 ? colsAsked : missAutoCols(n);
  const rows = Math.ceil(items.length / cols);
  const cardW = cols === 2 ? twoW : W - 2 * M;
  const rowGap = cols === 2 ? 4 : 2.5;
  const cardH = (bottom - gy) / rows - rowGap;
  const pic = Math.min(26, cardH - 4);
  const room = roomOf(cardW, pic);
  const cell = Math.min(MISS_CELL[level], room / longest, (cardH - MISS_MIN_AIR) / 1.18);
  items.forEach((it, i) => {
    const x = M + (i % cols) * (cardW + gapX);
    const y = gy + Math.floor(i / cols) * (cardH + rowGap);
    const cy = y + cardH / 2;
    ops.push({ t: 'rect', x, y, w: cardW, h: cardH, rx: 3, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push(...iconOps(READ_PICTURES[it.word], x + 5 + pic / 2, cy, pic));
    const letters = [...rc(it.word)];
    // centred in a card of two columns; from the same left edge, one under the other, in a card a row
    const bx = x + pic + 11 + (cols === 2 ? (room - letters.length * cell) / 2 : 0);
    boxedWord(ops, letters, it, bx, cy, cell, i === 0);
    if (i === 0) exampleTag(ops, x + cardW - 3, y + cardH - 2.5, 'right');
  });
  // the letter boxes stay at least 80 % of their usual size (a child writes in them), the pictures at least 10 mm
  return cell >= MISS_CELL[level] * 0.8 - 1e-9 && pic >= 10;
}

/** The whole room of the cards on a page: under the header with its help line, down to the note for the adult. */
export const MISS_TOP = M + 39;
export const MISS_BOTTOM = BOTTOM;

/** The help line under the instruction of a set. */
export function missHelp(n: number): string {
  return MISS_SPECS[n - 1].bank
    ? 'Spune numele imaginii și alege litera din chenar; taie litera folosită. Primul cuvânt este exemplul.'
    : 'Spune numele imaginii, apoi completează cuvântul. Primul cuvânt este exemplul.';
}

/** The pictures of a set, in order, for the note to the adult. */
export function missWords(n: number): string[] {
  return missLayout(n).map((it) => it.word);
}

function missPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, WORD_KIND_TITLES.miss, missInstruction(n), missHelp(n));
  missBlock(ops, config, n, top, BOTTOM);
  adultNote(ops, `Imaginile, în ordine: ${missWords(n).join(', ')}.`);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── „Ordonează literele” ─────────────────────────

const ANAG_TILE: Record<WordLevel, number> = { CP: 10, I: 9, II: 8.5 };

function anagPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = WORD_LEVELS.anag[n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const top = frame(
    ops, config, WORD_KIND_TITLES.anag, 'Ordonează literele și scrie cuvântul pe rând.',
    level === 'CP' ? 'Spune numele imaginii, apoi scrie cuvântul cu litere de tipar. Primul cuvânt este exemplul.' : 'Spune numele imaginii, apoi scrie cuvântul de mână. Primul cuvânt este exemplul.',
  );
  const items = anagLayout(n);
  const gy = top + 2;
  const rowH = (BOTTOM - gy) / items.length;
  const s = RULE_S[level];
  const t = ANAG_TILE[level];
  const pic = Math.min(24, rowH - 8);
  const x0 = M + pic + 10;
  const tileGap = 2.2;
  items.forEach((it, i) => {
    const y = gy + i * rowH;
    if (i) ops.push({ t: 'line', x1: M, y1: y, x2: W - M, y2: y, stroke: CELL_STROKE, strokeWidth: 0.4 });
    const tilesTop = y + 3;
    // the ink of the row: the tiles, then the writing row (handwriting has a tail line under the baseline)
    const baseline = tilesTop + t + (level === 'CP' ? 7.5 : 3.5) + 100 * s;
    const bottom = baseline + (level === 'CP' ? 0 : 50 * s);
    ops.push(...iconOps(READ_PICTURES[it.word], M + 3 + pic / 2, (tilesTop + bottom) / 2, pic));
    it.letters.forEach((ch, k) => tile(ops, x0 + k * (t + tileGap), tilesTop, t, t, rc(ch), t * 0.6));
    ops.push(...rulingOps(level, x0, W - M - x0, baseline, s));
    if (i === 0) {
      ops.push(...modelLine(level, rc(it.word), x0 + 3, baseline, s, TRACE, true).ops);
      exampleTag(ops, W - M, tilesTop + t * 0.65, 'right');
    }
  });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── „Alcătuiește propoziția” ─────────────────────────

/**
 * A sentence (or its words) as the class writes it: all in capitals in clasa pregătitoare when the letter mode
 * is capitals, else as written — the sentence with its capital, the cards in small letters (words.ts).
 */
function sentCase(config: WorksheetConfig, level: WordLevel, text: string): string {
  return level === 'CP' && config.letterMode === 'uppercase' ? text.toLocaleUpperCase('ro') : text;
}

/** A sentence in two lines of about the same width (split between two words). */
function splitInTwo(text: string, width: (t: string) => number): [string, string] {
  const words = text.split(' ');
  let best: [string, string] = [text, ''];
  let bestW = Infinity;
  for (let k = 1; k < words.length; k++) {
    const pair: [string, string] = [words.slice(0, k).join(' '), words.slice(k).join(' ')];
    const w = Math.max(width(pair[0]), width(pair[1]));
    if (w < bestW) [best, bestW] = [pair, w];
  }
  return best;
}

function sentPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const level = WORD_LEVELS.sent[n - 1];
  const rc = (t: string) => sentCase(config, level, t);
  const capitals = level === 'CP' && config.letterMode === 'uppercase';
  const top = frame(
    ops, config, WORD_KIND_TITLES.sent, 'Așază cuvintele în ordine și scrie propoziția.',
    capitals
      ? 'Scrie propoziția pe rând și pune punct la sfârșit. Prima propoziție este exemplul.'
      : 'Prima literă a propoziției este mare; la sfârșit pune punct. Prima propoziție este exemplul.',
  );
  const items = sentLayout(n);
  const gy = top + 3;
  const blockH = (BOTTOM - gy) / items.length;
  const left = M + 11;
  const room = W - M - left;
  const s0 = RULE_S[level];
  const width = (t: string) => modelLine(level, t, 0, 0, 1, INK).width;
  // one writing row at the usual ruling of the class; two when the longest sentence would not fit on one
  const rows = Math.max(...items.map((it) => width(rc(it.sentence)))) * s0 > room - 8 ? 2 : 1;
  const lines = (t: string) => (rows === 1 ? [t] : splitInTwo(t, width));
  const s = Math.min(s0, (room - 8) / Math.max(...items.flatMap((it) => lines(rc(it.sentence)).map(width))));
  const rowGap = 3;
  const gap = 4;
  const pad = 6;
  items.forEach(({ sentence, cards }, i) => {
    const y = gy + i * blockH;
    if (i) ops.push({ t: 'line', x1: M, y1: y - 1.5, x2: W - M, y2: y - 1.5, stroke: CELL_STROKE, strokeWidth: 0.4 });
    const shown = cards.map(rc);
    const natural = (sz: number) => shown.reduce((a, c) => a + textW(c, sz) + pad, 0) + gap * (shown.length - 1);
    const size = Math.min(level === 'II' ? 5.2 : 5.8, (5.8 * room) / natural(5.8));
    const h = size * 1.85;
    ops.push({ t: 'circle', cx: M + 4, cy: y + 1 + h / 2, r: 3.6, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: M + 4, y: y + 1 + h / 2 + 1.35, text: String(i + 1), size: 3.8, fill: INK, weight: 'bold', align: 'center' });
    let x = left;
    for (const c of shown) {
      const w = textW(c, size) + pad;
      tile(ops, x, y + 1, w, h, c, size);
      x += w + gap;
    }
    const model = lines(rc(sentence));
    for (let r = 0; r < rows; r++) {
      const baseline = y + h + (level === 'CP' ? 8 : 4.5) + 100 * s + r * (150 * s + rowGap);
      ops.push(...rulingOps(level, left, room, baseline, s));
      if (i === 0) ops.push(...modelLine(level, model[r], left + 3, baseline, s, TRACE, true).ops);
    }
    if (i === 0) exampleTag(ops, W - M, y + 1 + h / 2 + 1, 'right');
  });
  adultNote(ops, 'Dacă propoziția scrisă are sens și cu altă ordine a acelorași cuvinte, răspunsul este bun.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── entry point ─────────────────────────

/** The page of one word-work item, or null when the item is not one. */
export function buildWordPage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isWordItem(item)) return null;
  const [kind, n] = wordParts(item);
  switch (kind) {
    case 'miss':
      return missPage(config, n, tier);
    case 'anag':
      return anagPage(config, n, tier);
    case 'sent':
      return sentPage(config, n, tier);
  }
}

/** The answers of an item for the answers page (game-keys.ts), from the same draw as the page. */
export function wordKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isWordItem(item)) return null;
  const [kind, n] = wordParts(item);
  const level = WORD_LEVELS[kind][n - 1];
  const rc = (t: string) => readCase(config, level, t);
  const title = wordLabel(item);
  switch (kind) {
    case 'miss':
      return { title, entries: missLayout(n).map((it) => `${rc(it.word)} (${missAnswers(it).map(rc).join(', ')})`), perLine: level === 'II' ? 3 : 4, numbered: true };
    case 'anag':
      return { title, entries: anagLayout(n).map((it) => rc(it.word)), perLine: 4, numbered: true };
    case 'sent':
      return { title, entries: sentLayout(n).map((it) => sentCase(config, level, it.sentence)), perLine: 1, numbered: true };
  }
}
