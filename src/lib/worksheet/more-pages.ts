import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { iconOps } from '@/lib/hints/icons';
import { INK, PAPER, ACCENT, MUTED } from './rows';
import { BOTTOM, CELL_STROKE, M, SOFT, W, H, adultNote, exampleRing, exampleTag, fitSize, footer, frame, textRoom } from './page-kit';
import { cursiveLine, readCase, rulingOps, textW } from './reading-pages';
import { glyphText, glyphTextWidth } from './phonology-pages';
import { namingPicture } from './reading';
import type { KeySection } from './answer-key';
import { ERR_LETTERS, MORE_LEVELS, isMoreItem, letterItemParts, moreItems, moreKindOf, type MoreKind, type MoreLevel } from './more-sets';
import { ERR_COUNT, errLayout, errLetterLayout, letterLevel, type ErrItem } from './spot-error';
import { NAME_SPECS, WEEKDAYS, nameProblems, namesFor, weekHeroes, weekTitle, type NameProblem } from './name-problems';
import { PARITY_SPECS, circleNumbers, countGroups, isEven, pairRows, paritySeqs, sortNumbers } from './parity';
import { CMPS_SPECS, cmpsLayout } from './compare-sums';

/**
 * Four sheets of „Jocuri” (more-sets.ts), one page per item:
 *
 * - Găsește greșeala (spot-error.ts): words with one wrong letter, each with its picture when it has one,
 *   its letters a little apart so the child can circle one, and a writing row under it (print in clasa
 *   pregătitoare, the handwriting rows of the school notebook from clasa I), where the child writes the word
 *   right. With „doar unele”, a box next to each word for the tick of the words written right (the tick is
 *   drawn, not a character: the PDF font has none).
 * - Probleme cu numele copiilor / Săptămâna lui… (name-problems.ts): the problem, a squared box to work in
 *   and „Răspuns:”; „Săptămâna lui…” puts the day before each problem.
 * - Pare și impare (parity.ts): pairs of pictures (CP), sequences two by two, numbers to circle, two boxes
 *   to sort into.
 * - Compară (compare-sums.ts): a sum (or two) and a number, a box for the sign, small boxes under each
 *   operation for its result.
 *
 * The first exercise of each page is the example, drawn in light orange. The layouts come from the files
 * above with the sheet's variant, so the answers page (game-keys.ts) reads the same draw.
 */

export const MORE_KIND_TITLES: Record<MoreKind, string> = {
  err: 'Găsește greșeala',
  errl: 'Găsește greșeala: o literă',
  kids: 'Probleme cu numele copiilor',
  kidw: 'Săptămâna lui…',
  par: 'Pare și impare',
  cmps: 'Compară o sumă',
};

const LEVEL_LONG: Record<MoreLevel, string> = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

const SET_NAMES: Record<Exclude<MoreKind, 'errl'>, string[]> = {
  err: ['toate greșite', 'unele corecte', 'toate greșite', 'unele corecte', 'toate greșite', 'unele corecte'],
  kids: ['0–10', '0–20', '0–100', '0–100, grupe egale'],
  kidw: ['0–10', '0–20', '0–100', '0–100, grupe egale'],
  par: ['perechi', 'șiruri până la 20', 'pare 1–10', 'pare 1–20', 'sortează până la 20', 'șiruri până la 100', 'pare 1–100', 'sortează până la 100'],
  cmps: ['sumă și număr, 0–10', 'sumă și număr, 0–20', 'sumă și număr, 0–100', 'două sume, 0–100', 'două sume, 0–1000', 'două sume, 0–20', 'două sume, 0–100'],
};

export { moreItems };

/** The button of a set in the picker: „CP: toate greșite”, „M: unele corecte”, „II: două sume, 0–100”. */
export function moreShortLabel(item: string): string {
  const parts = letterItemParts(item);
  if (parts) return `${parts.letter}: ${parts.all ? 'toate greșite' : 'unele corecte'}`;
  const [kind, n] = item.split(':') as [Exclude<MoreKind, 'errl'>, string];
  return `${MORE_LEVELS[kind][Number(n) - 1]}: ${SET_NAMES[kind][Number(n) - 1]}`;
}

/** „Găsește greșeala (clasa I, unele corecte)”, „Găsește greșeala: litera M (toate cuvintele greșite)”. */
export function moreLabel(item: string): string {
  const parts = letterItemParts(item);
  if (parts) return `Găsește greșeala: litera ${parts.letter} (${parts.all ? 'toate cuvintele greșite' : 'unele cuvinte corecte'})`;
  const [kind, n] = item.split(':') as [Exclude<MoreKind, 'errl'>, string];
  const title = kind === 'cmps' ? (CMPS_SPECS[Number(n) - 1].two ? 'Compară două sume' : 'Compară o sumă cu un număr') : MORE_KIND_TITLES[kind];
  return `${title} (${LEVEL_LONG[MORE_LEVELS[kind][Number(n) - 1] as MoreLevel]}, ${SET_NAMES[kind][Number(n) - 1]})`;
}

const TRACE = '#8AA0BC';
/** The model on a print row: light orange, as on the word work (words-pages.ts). */
const PRINT_MODEL = '#EFB27A';
const RULE_S: Record<MoreLevel, number> = { CP: 0.1, I: 0.11, II: 0.1 };

/** A tick, drawn (the PDF font has no ✓): `h` mm tall, its left end at (x, y − h/2). */
function tickOps(x: number, cy: number, h: number, color: string, width = 0.7): DrawOp {
  return {
    t: 'path', stroke: color, strokeWidth: width, cap: 'round',
    subpaths: [{ start: { x, y: cy }, segs: [{ kind: 'L', p: { x: x + h * 0.35, y: cy + h * 0.4 } }, { kind: 'L', p: { x: x + h * 0.95, y: cy - h * 0.55 } }] }],
  };
}

/** Lines of at most `room` mm, measured as the page checks measure them. */
function wrap(text: string, size: number, room: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (!line || textRoom(next, size) <= room) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** A number in a soft circle (the problems, the rows). */
function badge(ops: DrawOp[], cx: number, cy: number, text: string): void {
  ops.push({ t: 'circle', cx, cy, r: 3.6, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
  ops.push({ t: 'text', x: cx, y: cy + 1.35, text, size: 3.8, fill: INK, weight: 'bold', align: 'center' });
}

/** An empty box (the sign, a result): white, ink edge. */
function emptyBox(ops: DrawOp[], x: number, y: number, w: number, h: number, dashed = false): void {
  ops.push({ t: 'rect', x, y, w, h, rx: 1.2, fill: '#FFFFFF', stroke: dashed ? CELL_STROKE : INK, strokeWidth: dashed ? 0.5 : 0.6, ...(dashed ? { dash: [1, 0.8] } : {}) });
}

// ───────────────────────── Găsește greșeala ─────────────────────────

const ERR_SIZE: Record<MoreLevel, number> = { CP: 9.5, I: 6.8, II: 6.2 };
/** The space between the word to search and its writing row, mm. */
const ERR_GAP: Record<MoreLevel, number> = { CP: 6.5, I: 4.5, II: 4.5 };
/** The space between the letters of a word to search, mm (room for a ring round one of them). */
const LETTER_GAP = 2.8;
/** The two columns of words and the room of a word (and of its model) in one, next to its picture. */
const ERR_GAP_X = 6;
const ERR_COL = (W - 2 * M - ERR_GAP_X) / 2;
const ERR_PIC: Record<MoreLevel, number> = { CP: 20, I: 17, II: 17 };
export const errRoom = (level: MoreLevel) => ERR_COL - ERR_PIC[level] - 4;

/** The word's letters one by one, a little apart; returns the box of each letter. */
function spacedWord(ops: DrawOp[], text: string, x: number, baseline: number, size: number): { x: number; w: number; ch: string }[] {
  const boxes: { x: number; w: number; ch: string }[] = [];
  let cx = x;
  for (const ch of text) {
    // the measured width of each letter (Nunito Bold), so the gaps between the letters are even
    const w = textW(ch, size);
    ops.push({ t: 'text', x: cx, y: baseline, text: ch, size, fill: INK, weight: 'bold' });
    boxes.push({ x: cx, w, ch });
    cx += w + LETTER_GAP;
  }
  return boxes;
}

const spacedWidth = (text: string, size: number) => [...text].reduce((a, ch) => a + textW(ch, size) + LETTER_GAP, -LETTER_GAP);

/** The ink of a letter of Nunito above and below its baseline, in em: capitals, ascenders, marks, tails. */
function letterInk(ch: string): { top: number; bottom: number } {
  const bottom = /[gjpqyșțȘȚ]/.test(ch) ? -0.21 : 0;
  if (/[ĂÂÎ]/.test(ch)) return { top: 0.93, bottom };
  if (/[A-ZȘȚ]/.test(ch)) return { top: 0.71, bottom };
  if (/[bdfhklîăâ]/.test(ch)) return { top: 0.74, bottom };
  if (/[ijtț]/.test(ch)) return { top: 0.68, bottom };
  return { top: 0.49, bottom };
}

/** The width of the model of a word on its writing row. */
export function errModelWidth(level: MoreLevel, text: string): number {
  return level === 'CP' ? glyphTextWidth(text, RULE_S.CP) : cursiveLine(text, 0, 0, RULE_S[level]).width;
}

/** The pen of the print model, in glyph units: the letters are scaled so their ink goes from the top line to the baseline. */
const PRINT_PEN = 8;

/**
 * The model of the example, as a child writes it on the row: print letters between the top line and the baseline
 * (clasa pregătitoare), joined handwriting on the tip I / tip II lines (cap line, body, baseline) from clasa I.
 */
function errModel(level: MoreLevel, word: string, x: number, baseline: number): DrawOp[] {
  const s = RULE_S[level];
  if (level !== 'CP') return cursiveLine(word, x, baseline, s, TRACE, true).ops;
  // the glyphs are 100 units from cap line to baseline plus half a pen above and below: scaled down by the pen, so the ink fits the lines
  const k = (s * 100) / (100 + PRINT_PEN);
  return [glyphText(word, x, baseline - 100 * s + (PRINT_PEN / 2) * k, k, { color: PRINT_MODEL, strokeWidth: PRINT_PEN })];
}

function errPage(config: WorksheetConfig, title: string, items: ErrItem[], level: MoreLevel, allWrong: boolean, note: string, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const rc = (t: string) => readCase(config, level, t);
  const writeHow = level === 'CP' ? 'cu litere de tipar' : 'de mână';
  const top = frame(
    ops, config, title,
    allWrong ? 'Încercuiește litera greșită, apoi scrie cuvântul corect pe rând.' : 'Încercuiește litera greșită. Bifează căsuța cuvintelor scrise corect.',
    allWrong
      ? `Fiecare cuvânt are o literă greșită. Scrie cuvântul ${writeHow}. Primul cuvânt este exemplul.`
      : `Scrie fiecare cuvânt corect ${writeHow}, pe rândul lui. Primul cuvânt este exemplul.`,
  );
  if (!allWrong) {
    // the tick, as the child draws it, at the end of the instruction
    const instr = 'Încercuiește litera greșită. Bifează căsuța cuvintelor scrise corect.';
    const x = M + textW(instr, fitSize(instr, 4.6, W - 2 * M)) + 3;
    if (x + 8 < W - M) {
      emptyBox(ops, x, M + 23.6, 5.4, 5.4);
      ops.push(tickOps(x + 1, M + 26.6, 3.6, INK, 0.6));
    }
  }
  const s = RULE_S[level];
  const box = allWrong ? 0 : 7;
  const picW = items.some((it) => namingPicture(it.word)) ? ERR_PIC[level] : 0;
  const room = ERR_COL - picW - 4;
  // two columns, always: the words to search a little smaller when a long one would not fit (their models fit, see the tests)
  const size = Math.min(ERR_SIZE[level], ...items.map((it) => (ERR_SIZE[level] * (room - box - 4)) / Math.max(1, spacedWidth(rc(it.shown), ERR_SIZE[level]))));
  const rows = Math.ceil(items.length / 2);
  const gy = top + 2;
  const rowH = (BOTTOM - gy) / rows;
  const below = level === 'CP' ? 0 : 50 * s;
  const gap = ERR_GAP[level];
  // the word and its writing row as one block, in the middle of its row: the same space above and below every block
  const block = size * 0.75 + gap + 100 * s + below;
  items.forEach((it, i) => {
    const x = M + (i % 2) * (ERR_COL + ERR_GAP_X);
    const y = gy + Math.floor(i / 2) * rowH;
    if (i >= 2) ops.push({ t: 'line', x1: x, y1: y, x2: x + ERR_COL, y2: y, stroke: CELL_STROKE, strokeWidth: 0.4 });
    const y0 = y + (rowH - block) / 2;
    const wordBase = y0 + size * 0.75;
    const baseline = wordBase + gap + 100 * s;
    const pic = namingPicture(it.word);
    const x0 = x + picW + (picW ? 3 : 1);
    if (pic) ops.push(...iconOps(pic, x + picW / 2 + 1, y0 + block / 2, Math.min(picW, rowH - 6)));
    const shown = rc(it.shown);
    const letters = spacedWord(ops, shown, x0 + 1, wordBase, size);
    if (box) emptyBox(ops, x0 + 1 + spacedWidth(shown, size) + 4.6, wordBase - size * 0.72, box - 1.4, box - 1.4);
    ops.push(...rulingOps(level, x0, x + ERR_COL - x0, baseline, s));
    if (i === 0) {
      if (it.mistake) {
        // a round ring, a little larger than the letter's ink (its mark and tail too)
        const b = letters[it.mistake.at];
        const ink = letterInk(b.ch);
        const r = Math.max(b.w / 2 + 1, (size * (ink.top - ink.bottom)) / 2 + 0.7);
        const cy = wordBase - (size * (ink.top + ink.bottom)) / 2;
        ops.push(exampleRing(b.x + b.w / 2 - r, cy - r, 2 * r, 2 * r));
      }
      ops.push(...errModel(level, rc(it.word), x0 + 3, baseline));
      exampleTag(ops, x + ERR_COL, wordBase, 'right');
    }
  });
  adultNote(ops, note);
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function errNote(items: ErrItem[]): string {
  const pictured = items.filter((it) => namingPicture(it.word)).map((it) => it.word);
  return pictured.length ? `Imaginile: ${pictured.join(', ')}. Literele schimbate sunt dintre cele care se confundă des (b/d, p/b, m/n, u/n, a/o, ș/s, ț/t, ă/a, î/i).` : 'Literele schimbate sunt dintre cele care se confundă des (b/d, p/b, m/n, u/n, a/o, ș/s, ț/t, ă/a, î/i).';
}

// ───────────────────────── Probleme cu numele copiilor ─────────────────────────

/** A squared box to work in (5 mm squares, as in the math notebook). */
function squares(ops: DrawOp[], x: number, y: number, w: number, h: number): void {
  const step = 5;
  const cw = Math.floor(w / step) * step;
  const ch = Math.floor(h / step) * step;
  ops.push({ t: 'rect', x, y, w: cw, h: ch, rx: 1, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
  for (let k = step; k < cw - 0.01; k += step) ops.push({ t: 'line', x1: x + k, y1: y, x2: x + k, y2: y + ch, stroke: '#EEE8DC', strokeWidth: 0.2 });
  for (let k = step; k < ch - 0.01; k += step) ops.push({ t: 'line', x1: x, y1: y + k, x2: x + cw, y2: y + k, stroke: '#EEE8DC', strokeWidth: 0.2 });
}

function problemsPage(config: WorksheetConfig, title: string, problems: NameProblem[], level: MoreLevel, week: boolean, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(
    ops, config, title,
    level === 'CP' ? 'Ascultă problema, rezolvă și scrie răspunsul.' : 'Citește problema, rezolvă și scrie răspunsul.',
    level === 'CP' ? 'Poți desena în chenar ce se întâmplă în problemă.' : 'Scrie calculul în chenar, apoi răspunsul pe linie.',
  );
  const gy = top + 1;
  const blockH = (BOTTOM - gy) / problems.length;
  const left = M + (week ? 22 : 10);
  const room = W - M - left;
  const size = 4.2;
  problems.forEach((p, i) => {
    const y = gy + i * blockH;
    if (i) ops.push({ t: 'line', x1: M, y1: y, x2: W - M, y2: y, stroke: CELL_STROKE, strokeWidth: 0.4 });
    if (week) ops.push({ t: 'text', x: M, y: y + 6, text: WEEKDAYS[i], size: 4, fill: ACCENT, weight: 'bold' });
    else badge(ops, M + 4, y + 5, String(i + 1));
    const lines = wrap(p.text, size, room);
    const textSize = lines.length > 3 ? fitSize(lines.join(' '), size, room * 3) : size;
    const shown = lines.length > 3 ? wrap(p.text, textSize, room) : lines;
    shown.forEach((line, k) => ops.push({ t: 'text', x: left, y: y + 6.2 + k * textSize * 1.45, text: line, size: textSize, fill: INK }));
    const textBottom = y + 6.2 + (shown.length - 1) * textSize * 1.45 + 2.5;
    const answerY = y + blockH - 4;
    squares(ops, left, textBottom, room, answerY - 6 - textBottom);
    ops.push({ t: 'text', x: left, y: answerY, text: 'Răspuns:', size: 3.8, fill: INK, weight: 'bold' });
    ops.push({ t: 'line', x1: left + 19, y1: answerY + 0.6, x2: W - M, y2: answerY + 0.6, stroke: MUTED, strokeWidth: 0.35 });
  });
  adultNote(ops, level === 'CP'
    ? 'Adultul citește problema cu voce tare; copilul poate desena și număra. Numele copiilor se scriu în generator.'
    : 'Numele copiilor se scriu în generator, la „Numele copiilor din probleme”; fără nume, fișa folosește nume obișnuite.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Pare și impare ─────────────────────────

/** Two pills to circle („DA” „NU”, „pare” „impare”); returns the box of each. */
function choices(ops: DrawOp[], x: number, cy: number, words: string[], size = 4): { x: number; w: number }[] {
  const out: { x: number; w: number }[] = [];
  let cx = x;
  for (const t of words) {
    const w = textRoom(t, size) + 6;
    ops.push({ t: 'rect', x: cx, y: cy - 4, w, h: 8, rx: 4, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: cx + w / 2, y: cy + size * 0.36, text: t, size, fill: INK, weight: 'bold', align: 'center' });
    out.push({ x: cx, w });
    cx += w + 4;
  }
  return out;
}

function pairsPage(config: WorksheetConfig, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, 'Perechi', 'Unește obiectele câte două. Rămâne unul fără pereche?', 'Încercuiește DA sau NU. Primul rând este exemplul.');
  const rows = pairRows();
  const gy = top + 2;
  const rowH = (BOTTOM - gy) / rows.length;
  const pic = 10.5;
  const step = 13.6;
  rows.forEach((r, i) => {
    const y = gy + i * rowH;
    const cy = y + rowH / 2;
    if (i) ops.push({ t: 'line', x1: M, y1: y, x2: W - M, y2: y, stroke: CELL_STROKE, strokeWidth: 0.4 });
    for (let k = 0; k < r.count; k++) ops.push(...iconOps(r.picture, M + 6 + k * step, cy, pic));
    const pills = choices(ops, M + 6 + 10 * step + 2, cy, ['DA', 'NU']);
    if (i === 0) {
      // the pairs in light orange rings, the answer circled
      for (let k = 0; k + 1 < r.count; k += 2) ops.push(exampleRing(M + 6 + k * step - pic / 2 - 1.2, cy - pic / 2 - 1.5, step + pic + 2.4, pic + 3));
      const pill = pills[r.leftOver ? 0 : 1];
      ops.push(exampleRing(pill.x - 1.2, cy - 5.2, pill.w + 2.4, 10.4));
      exampleTag(ops, W - M, y + 4, 'right');
    }
  });
  adultNote(ops, 'Când rămâne un obiect fără pereche, numărul lor este impar; când nu rămâne niciunul, este par.');
  footer(ops, tier);
  return { width: W, height: H, ops };
}

const HINT = 'Numerele pare se termină cu 0, 2, 4, 6 sau 8; numerele impare se termină cu 1, 3, 5, 7 sau 9.';

function seqPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, 'Pare și impare: șiruri', 'Completează șirurile: numerele merg din doi în doi.', 'Apoi încercuiește dacă numerele șirului sunt pare sau impare. Primul șir este exemplul.');
  const seqs = paritySeqs(n);
  const gy = top + 2;
  const rowH = (BOTTOM - 12 - gy) / seqs.length;
  const cellW = 19;
  const cellH = 11;
  const gap = 2.4;
  seqs.forEach((q, i) => {
    const y = gy + i * rowH;
    const cy = y + rowH / 2;
    badge(ops, M + 4, cy, String(i + 1));
    q.cells.forEach((v, k) => {
      const x = M + 11 + k * (cellW + gap);
      if (v === null) {
        emptyBox(ops, x, cy - cellH / 2, cellW, cellH);
        if (i === 0) ops.push({ t: 'text', x: x + cellW / 2, y: cy + 2, text: String(q.values[k]), size: 5.5, fill: PRINT_MODEL, weight: 'bold', align: 'center' });
      } else {
        ops.push({ t: 'rect', x, y: cy - cellH / 2, w: cellW, h: cellH, rx: 1.2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
        ops.push({ t: 'text', x: x + cellW / 2, y: cy + 2, text: String(v), size: 5.5, fill: INK, weight: 'bold', align: 'center' });
      }
    });
    const pills = choices(ops, M + 11 + 6 * (cellW + gap) + 3, cy, ['pare', 'impare'], 3.8);
    if (i === 0) {
      const pill = pills[q.even ? 0 : 1];
      ops.push(exampleRing(pill.x - 1.2, cy - 5.2, pill.w + 2.4, 10.4));
    }
  });
  exampleTag(ops, W - M, gy + 3, 'right');
  ops.push({ t: 'text', x: M, y: BOTTOM - 3, text: HINT, size: fitSize(HINT, 3.4, W - 2 * M), fill: INK });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

/** A row of boxes to write numbers in, with its label above; returns the bottom. */
function writeRow(ops: DrawOp[], y: number, label: string, count: number, example?: string): number {
  ops.push({ t: 'text', x: M, y: y + 4, text: label, size: 4, fill: INK, weight: 'bold' });
  const w = Math.min(16, (W - 2 * M - (count - 1) * 2) / count);
  for (let k = 0; k < count; k++) {
    emptyBox(ops, M + k * (w + 2), y + 7, w, 11);
    if (k === 0 && example) ops.push({ t: 'text', x: M + w / 2, y: y + 14.6, text: example, size: 5.2, fill: PRINT_MODEL, weight: 'bold', align: 'center' });
  }
  return y + 20;
}

function circlePage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const { max } = PARITY_SPECS[n - 1];
  const top = frame(
    ops, config, max <= 20 ? `Pare și impare: 1–${max}` : 'Pare și impare: până la 100',
    'Încercuiește numerele pare.',
    max <= 20 ? 'Apoi scrie în căsuțe numerele pare și numerele impare, în ordine. Exemplul este colorat.' : 'Apoi numără câte numere pare și câte impare sunt. Exemplul este colorat.',
  );
  const nums = circleNumbers(n);
  const cols = max === 10 ? 5 : max === 20 ? 10 : 6;
  const rows = Math.ceil(nums.length / cols);
  const cellW = (W - 2 * M - (cols - 1) * 3) / cols;
  const cellH = max === 10 ? 26 : max === 20 ? 17 : 19;
  const size = max === 10 ? 11 : max === 20 ? 7 : 7.5;
  let y = top + 4;
  const firstEven = nums.findIndex(isEven);
  nums.forEach((v, k) => {
    const x = M + (k % cols) * (cellW + 3);
    const cy = y + Math.floor(k / cols) * (cellH + 3) + cellH / 2;
    ops.push({ t: 'rect', x, y: cy - cellH / 2, w: cellW, h: cellH, rx: 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
    ops.push({ t: 'text', x: x + cellW / 2, y: cy + size * 0.36, text: String(v), size, fill: INK, weight: 'bold', align: 'center' });
    if (k === firstEven) {
      const r = size * 0.62 + 1.5;
      ops.push(exampleRing(x + cellW / 2 - r * 1.25, cy - r, r * 2.5, r * 2));
    }
  });
  y += rows * (cellH + 3) + 8;
  if (max <= 20) {
    y = writeRow(ops, y, `Numerele pare de la 1 la ${max}:`, max / 2, '2');
    y = writeRow(ops, y + 4, `Numerele impare de la 1 la ${max}:`, max / 2, '1');
    // the same with pictures: count, then par or impar
    y += 8;
    ops.push({ t: 'text', x: M, y: y + 4, text: 'Numără obiectele și scrie numărul. Este par sau impar?', size: 4, fill: INK, weight: 'bold' });
    const groups = countGroups(n);
    const rowH = Math.min(20, (BOTTOM - 10 - (y + 8)) / groups.length);
    groups.forEach((g, k) => {
      const cy = y + 8 + k * rowH + rowH / 2;
      for (let j = 0; j < g.count; j++) ops.push(...iconOps(g.picture, M + 5 + j * 10.5, cy, 8.5));
      emptyBox(ops, M + 5 + 10 * 10.5 + 2, cy - 5.5, 14, 11);
      choices(ops, M + 5 + 10 * 10.5 + 22, cy, ['par', 'impar'], 3.8);
    });
  } else {
    ops.push({ t: 'text', x: M, y: y + 4, text: 'Câte numere pare ai încercuit?', size: 4.2, fill: INK, weight: 'bold' });
    emptyBox(ops, M + 80, y - 3, 16, 11);
    ops.push({ t: 'text', x: M, y: y + 18, text: 'Câte numere impare au rămas?', size: 4.2, fill: INK, weight: 'bold' });
    emptyBox(ops, M + 80, y + 11, 16, 11);
    y += 30;
    // where the numbers repeat: the last digit decides
    ops.push({ t: 'text', x: M, y: y + 4, text: 'Scrie cel mai mare număr de două cifre care este:', size: 4.2, fill: INK, weight: 'bold' });
    ops.push({ t: 'text', x: M, y: y + 15.5, text: 'par', size: 4, fill: INK });
    emptyBox(ops, M + 12, y + 8, 20, 11);
    ops.push({ t: 'text', x: M + 42, y: y + 15.5, text: 'impar', size: 4, fill: INK });
    emptyBox(ops, M + 56, y + 8, 20, 11);
  }
  ops.push({ t: 'text', x: M, y: BOTTOM - 3, text: HINT, size: fitSize(HINT, 3.4, W - 2 * M), fill: INK });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

function sortPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, 'Pare și impare: sortează', 'Scrie fiecare număr în căsuța potrivită: PARE sau IMPARE.', 'Taie numărul după ce l-ai scris. Primul număr este exemplul.');
  const nums = sortNumbers(n);
  // the numbers on tiles, two rows of seven
  const tileW = 20;
  const tileH = 13;
  const gap = (W - 2 * M - 7 * tileW) / 6;
  let y = top + 3;
  nums.forEach((v, k) => {
    const x = M + (k % 7) * (tileW + gap);
    const ty = y + Math.floor(k / 7) * (tileH + 4);
    ops.push({ t: 'rect', x, y: ty, w: tileW, h: tileH, rx: 2, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.6 });
    ops.push({ t: 'text', x: x + tileW / 2, y: ty + tileH / 2 + 2.3, text: String(v), size: 6.4, fill: INK, weight: 'bold', align: 'center' });
    if (k === 0) ops.push({ t: 'line', x1: x + 3, y1: ty + tileH - 3, x2: x + tileW - 3, y2: ty + 3, stroke: ACCENT, strokeWidth: 0.7, dash: [1.6, 1.2] });
  });
  y += 2 * tileH + 4 + 10;
  const boxW = (W - 2 * M - 8) / 2;
  const boxH = 92;
  (['PARE', 'IMPARE'] as const).forEach((label, b) => {
    const x = M + b * (boxW + 8);
    ops.push({ t: 'rect', x, y, w: boxW, h: boxH, rx: 3, fill: PAPER, stroke: INK, strokeWidth: 0.6 });
    ops.push({ t: 'rect', x, y, w: boxW, h: 12, rx: 3, fill: SOFT, stroke: INK, strokeWidth: 0.6 });
    ops.push({ t: 'text', x: x + boxW / 2, y: y + 8.2, text: label, size: 5.6, fill: INK, weight: 'bold', align: 'center' });
    // eight places to write (seven numbers go in each box), in two columns
    for (let k = 0; k < 8; k++) {
      const cx = x + 8 + (k % 2) * (boxW / 2);
      const cy = y + 26 + Math.floor(k / 2) * ((boxH - 30) / 3.6);
      ops.push({ t: 'line', x1: cx, y1: cy, x2: cx + boxW / 2 - 16, y2: cy, stroke: MUTED, strokeWidth: 0.35 });
    }
  });
  // the example: the first number written in its box
  const first = nums[0];
  const ex = M + (isEven(first) ? 0 : boxW + 8) + 8;
  ops.push({ t: 'text', x: ex + 2, y: y + 24.5, text: String(first), size: 6, fill: PRINT_MODEL, weight: 'bold' });
  // then each box in order, from the smallest number
  let ry = y + boxH + 8;
  ry = writeRow(ops, ry, 'Scrie numerele pare în ordine, de la cel mai mic la cel mai mare:', 7);
  writeRow(ops, ry + 3, 'Scrie numerele impare în ordine, de la cel mai mic la cel mai mare:', 7);
  ops.push({ t: 'text', x: M, y: BOTTOM - 3, text: HINT, size: fitSize(HINT, 3.4, W - 2 * M), fill: INK });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── Compară o sumă ─────────────────────────

function cmpsPage(config: WorksheetConfig, n: number, tier: Tier): PageOps {
  const ops: DrawOp[] = [];
  const spec = CMPS_SPECS[n - 1];
  const top = frame(
    ops, config, spec.two ? 'Compară două sume' : 'Compară o sumă cu un număr',
    spec.two ? 'Calculează ambele părți, apoi scrie semnul potrivit: <, > sau =.' : 'Calculează, apoi scrie semnul potrivit: <, > sau =.',
    'Scrie rezultatul în căsuța mică de sub operație. Primul exercițiu este exemplul.',
  );
  const items = cmpsLayout(n);
  const gy = top + 2;
  const rows = items.length / 2;
  const rowH = (BOTTOM - gy) / rows;
  const colW = (W - 2 * M) / 2;
  const size = spec.max >= 1000 ? 4.8 : 5.4;
  items.forEach((it, i) => {
    const x = M + (i % 2) * colW;
    const y = gy + Math.floor(i / 2) * rowH;
    const base = y + rowH * 0.42;
    ops.push({ t: 'text', x, y: base - 0.4, text: `${i + 1}.`, size: 3.6, fill: MUTED, weight: 'bold' });
    let cx = x + 8;
    const side = (text: string, isOp: boolean, value: number) => {
      const w = textRoom(text, size);
      ops.push({ t: 'text', x: cx, y: base, text, size, fill: INK, weight: 'bold' });
      if (isOp) {
        const bw = Math.max(11, textRoom(String(value), 4.4) + 4);
        emptyBox(ops, cx + w / 2 - bw / 2, base + 2.6, bw, 8, true);
        if (i === 0) ops.push({ t: 'text', x: cx + w / 2, y: base + 8.3, text: String(value), size: 4.4, fill: PRINT_MODEL, weight: 'bold', align: 'center' });
      }
      cx += w + 3;
    };
    side(it.left.text, it.left.text.includes(' '), it.left.value);
    const box = 9;
    emptyBox(ops, cx, base - size * 0.36 - box / 2, box, box);
    if (i === 0) ops.push({ t: 'text', x: cx + box / 2, y: base + 0.4, text: it.answer, size: 6, fill: PRINT_MODEL, weight: 'bold', align: 'center' });
    cx += box + 3;
    side(it.right.text, it.right.text.includes(' '), it.right.value);
    if (i === 0) exampleTag(ops, x + colW - 4, y + 3, 'right');
  });
  footer(ops, tier);
  return { width: W, height: H, ops };
}

// ───────────────────────── entry point ─────────────────────────

const levelOf = (item: string): MoreLevel => {
  const [kind, n] = item.split(':') as [Exclude<MoreKind, 'errl'>, string];
  return MORE_LEVELS[kind][Number(n) - 1] as MoreLevel;
};

/** The layout of a „Găsește greșeala” item for this sheet (its class for „o literă”). */
function errItems(config: WorksheetConfig, item: string): { items: ErrItem[]; level: MoreLevel; all: boolean; title: string } {
  const parts = letterItemParts(item);
  if (parts) {
    const level = letterLevel(config.curriculumLevel);
    const shown = level === 'CP' ? readCase(config, 'CP', parts.letter) : parts.letter.toLocaleLowerCase('ro');
    return { items: errLetterLayout(parts.letter, parts.all, level), level, all: parts.all, title: `Găsește greșeala: litera ${shown}` };
  }
  const n = Number(item.split(':')[1]);
  return { items: errLayout(n), level: levelOf(item), all: n % 2 === 1, title: 'Găsește greșeala' };
}

/** The problems of a „kids” or „kidw” item for this sheet. */
function problemsOf(config: WorksheetConfig, item: string): { problems: NameProblem[]; title: string } {
  const [kind, arg] = item.split(':');
  const n = Number(arg);
  const typed = config.problemNames;
  if (kind === 'kidw') {
    const heroes = weekHeroes(typed);
    return { problems: nameProblems(n, namesFor(typed), heroes), title: weekTitle(heroes) };
  }
  return { problems: nameProblems(n, namesFor(typed), null), title: 'Rezolvă problemele' };
}

/** The page of one item, or null when the item is not one of these. */
export function buildMorePage(config: WorksheetConfig, item: string, tier: Tier): PageOps | null {
  if (!isMoreItem(item)) return null;
  const kind = moreKindOf(item)!;
  const n = Number(item.split(':')[1]);
  switch (kind) {
    case 'err':
    case 'errl': {
      const { items, level, all, title } = errItems(config, item);
      return errPage(config, title, items, level, all, errNote(items), tier);
    }
    case 'kids':
    case 'kidw': {
      const { problems, title } = problemsOf(config, item);
      return problemsPage(config, title, problems, levelOf(item), kind === 'kidw', tier);
    }
    case 'par': {
      const mode = PARITY_SPECS[n - 1].mode;
      if (mode === 'pairs') return pairsPage(config, tier);
      if (mode === 'seq') return seqPage(config, n, tier);
      if (mode === 'circle') return circlePage(config, n, tier);
      return sortPage(config, n, tier);
    }
    case 'cmps':
      return cmpsPage(config, n, tier);
  }
}

/** The answers of an item for the answers page (game-keys.ts), from the same draw as the page. */
export function moreKeySection(config: WorksheetConfig, item: string): KeySection | null {
  if (!isMoreItem(item)) return null;
  const kind = moreKindOf(item)!;
  const n = Number(item.split(':')[1]);
  const title = moreLabel(item);
  switch (kind) {
    case 'err':
    case 'errl': {
      const { items, level } = errItems(config, item);
      const rc = (t: string) => readCase(config, level, t);
      return { title, entries: items.map((it) => (it.mistake ? `${rc(it.shown)} – ${rc(it.word)}` : `${rc(it.word)} (corect)`)), perLine: level === 'II' ? 2 : 3, numbered: true };
    }
    case 'kids':
    case 'kidw': {
      const { problems } = problemsOf(config, item);
      return { title, entries: problems.map((p, i) => (kind === 'kidw' ? `${WEEKDAYS[i]}: ${p.answer}` : p.answer)), perLine: 1, numbered: kind === 'kids' };
    }
    case 'par': {
      const mode = PARITY_SPECS[n - 1].mode;
      if (mode === 'pairs') return { title, entries: pairRows().map((r) => `${r.count}: ${r.leftOver ? 'DA (impar)' : 'NU (par)'}`), perLine: 3, numbered: true };
      if (mode === 'seq') return { title, entries: paritySeqs(n).map((q) => `${q.values.join(', ')} (${q.even ? 'pare' : 'impare'})`), perLine: 2, numbered: true };
      if (mode === 'circle') {
        const nums = circleNumbers(n);
        const even = nums.filter(isEven);
        const odd = nums.filter((v) => !isEven(v));
        const order = PARITY_SPECS[n - 1].max > 20 ? (xs: number[]) => xs : (xs: number[]) => [...xs].sort((a, b) => a - b);
        const entries = [`Se încercuiesc (${even.length}): ${order(even).join(', ')}.`, `Impare (${odd.length}): ${order(odd).join(', ')}.`];
        if (PARITY_SPECS[n - 1].max > 20) entries.push('Cel mai mare număr de două cifre par: 98; impar: 99.');
        else entries.push(`Obiectele: ${countGroups(n).map((g) => `${g.count} (${g.leftOver ? 'impar' : 'par'})`).join(', ')}.`);
        return { title, entries, perLine: 1 };
      }
      const nums = sortNumbers(n);
      const up = (xs: number[]) => [...xs].sort((a, b) => a - b).join(', ');
      return { title, entries: [`PARE: ${up(nums.filter(isEven))}.`, `IMPARE: ${up(nums.filter((v) => !isEven(v)))}.`], perLine: 1 };
    }
    case 'cmps':
      return { title, entries: cmpsLayout(n).map((it) => `${it.left.text} ${it.answer} ${it.right.text}`), perLine: CMPS_SPECS[n - 1].two ? 2 : 3, numbered: true };
  }
}

/** For the tests and the menu: every letter of „o literă”. */
export const MORE_ERR_LETTERS = ERR_LETTERS;
/** For the tests: words per page of each class, problems per page of each set. */
export const MORE_COUNTS = { err: ERR_COUNT, kids: NAME_SPECS.map((s) => s.kinds.length) };
