import type { DrawOp, Glyph } from '@/lib/glyphs/types';
import type { LetterMode, Tier, WorksheetConfig } from '@/types';
import { glyphBounds } from '@/lib/glyphs/render';
import { cursiveWord } from '@/lib/glyphs/cursive';
import { apartFromPictures, iconOps } from '@/lib/hints/icons';
import { isItemAllowed } from '@/lib/access';
import { madeWith, BRAND_NAME } from '@/lib/brand';
import { textWidthMm } from '@/lib/book/text';
import { countOf } from '@/components/worksheet/plural';
import { ACCENT, INK, MUTED, PAPER, cellPad, guideOps, itemOps, itemWidth, rowExtents } from './rows';
import { LOOKALIKES, LOWER_LOOKALIKES } from './activities';
import { answerKeyPages, type KeyExtra, type KeySection, type SheetPage } from './answer-key';
import { calificativExtra, faceOps } from './evaluation';
import { GUIDE_COLORS, glyphsForItem, glyphsForWord, isCursive, isWordAllowed, wordInCase } from './layout';
import type { LetterGroup } from './letter-groups';
import { lessonCase, lessonTitle } from './lesson-text';
import { letterTestData, testKey, testShown, type LetterTestData } from './letter-test';
import { rng, seedOf, shuffle } from './page-kit';
import { variantOf, vkey } from './variant';
import { taughtOf, taughtOk, withTaught } from './taught';

/**
 * „Test scurt” (config.lesson.test): one A4 page that checks a letter or group after its lesson, as the abecedar ends a
 * unit („Acum pot”): five short numbered tasks, each with its one-line instruction and its score for the teacher —
 *   1. find the letter among letters that look like it;      2. the pictures (or words) with the letter;
 *   3. write the letter alone (only its start dot);            4. copy syllables and a word, without tracing;
 *   5. read aloud, with a box the adult ticks;
 * then „Total” and the calificativ (FB, B, S, I) and the self-assessment „Acum pot” with three faces to colour.
 * The content comes from letter-test.ts; „Pagină cu răspunsuri la final” (config.mathAnswers) adds the answers page
 * with the orientative calificative. Everything is in the letter mode and the script of the sheet.
 */

const W = 210;
const H = 297;
const M = 12;
const X0 = M;
const X1 = W - M;
const TOP = M + 23;
const BOTTOM = H - M - 7;
const HEAD_H = 8.5;
const GAP_MIN = 3.5;
const TOTAL_H = 8;
const SELF_H = 22;
const CELL_STROKE = '#E6DECD';
const SOFT = '#FBF7EE';
const HEAD_SIZE = 4.3;

// ───────────────────────── the letter grid ─────────────────────────

/** The groups that look or sound most like each group (the grid's look-alikes). */
const GROUP_LOOKALIKES: Record<LetterGroup, string[]> = {
  ce: ['ci', 'che', 'ge'], ci: ['ce', 'chi', 'gi'], ge: ['gi', 'ghe', 'ce'], gi: ['ge', 'ghi', 'ci'],
  che: ['chi', 'ce', 'ghe'], chi: ['che', 'ci', 'ghi'], ghe: ['ghi', 'ge', 'che'], ghi: ['ghe', 'gi', 'chi'],
};
/** Signs drawn the same in print: a capital I and a small l are never in the same grid as the other. */
const SAME_SIGN: Record<string, string> = { I: 'l', l: 'I' };
const OTHER_LETTERS = 'ABCDEFGHIJKLMNOPRSTUVZ'.split('');

export interface TestGrid {
  cells: string[];
  /** The forms that are the answer („M”; „M” and „m”; „che”). */
  targets: string[];
  cols: number;
  rows: number;
}

/**
 * „Încercuiește litera”: 20 letters (6 of them the letter, in a pair sheet 3 capitals and 3 small ones), or 15 groups (5
 * the group); two thirds of the others look like it (m: n, w; ă: a, â), the rest any other letter. Never a sign drawn
 * the same as the answer.
 */
export function testGrid(item: string, mode: LetterMode, cursive: boolean, variant: number): TestGrid | null {
  const k = testKey(item);
  if (!k) return null;
  const rand = rng(seedOf(vkey(`test-grid:${k.key}:${mode}:${cursive ? 'c' : 'p'}`, variant)));
  if (k.group) {
    const upper = mode === 'uppercase' && !cursive;
    const form = (g: string) => (upper ? g.toLocaleUpperCase('ro') : g);
    const target = form(k.group);
    const near = GROUP_LOOKALIKES[k.group].map(form);
    const c = k.group.startsWith('c') ? 'c' : 'g';
    const fill = ['a', 'o', 'u'].map((v) => form(c + v));
    const others = Array.from({ length: 10 }, () => (rand() < 0.75 ? near[Math.floor(rand() * near.length)] : fill[Math.floor(rand() * fill.length)]));
    return { cells: shuffle([...others, ...Array(5).fill(target)], rand), targets: [target], cols: 5, rows: 3 };
  }
  const L = k.key.toLocaleUpperCase('ro');
  const l = k.key;
  const targets = mode === 'uppercase' ? [L] : mode === 'lowercase' ? [l] : [L, l];
  const ok = (x: string) => !targets.includes(x) && !targets.some((t) => SAME_SIGN[t] === x) && x.toLocaleLowerCase('ro') !== l;
  const up = LOOKALIKES[L] ?? [];
  const low = LOWER_LOOKALIKES[l] ?? up.map((x) => x.toLocaleLowerCase('ro'));
  const near = (mode === 'uppercase' ? up : mode === 'lowercase' ? low : [...up, ...low]).filter(ok);
  const anyCase = (x: string) => (mode === 'uppercase' ? x : mode === 'lowercase' ? x.toLocaleLowerCase('ro') : rand() < 0.5 ? x : x.toLocaleLowerCase('ro'));
  const others: string[] = [];
  while (others.length < 14) {
    const x = near.length && rand() < 0.66 ? near[Math.floor(rand() * near.length)] : anyCase(OTHER_LETTERS[Math.floor(rand() * OTHER_LETTERS.length)]);
    if (ok(x)) others.push(x);
  }
  const answers = mode === 'paired' ? [L, L, L, l, l, l] : Array(6).fill(targets[0]);
  return { cells: shuffle([...others, ...answers], rand), targets, cols: 10, rows: 2 };
}

// ───────────────────────── drawing helpers ─────────────────────────

const solid = (cursive: boolean) => ({ color: INK, strokeWidth: cursive ? 7 : 10, variant: 'solid' as const, startDots: false, arrows: false, accent: ACCENT, dotText: PAPER, paper: PAPER });

/** Ink extent (glyph units) of several glyph lists together: one size and baseline for all of them. */
function inkOf(lists: Glyph[][], stroke: number): { top: number; bottom: number; width: number } {
  let top = 0, bottom = 100, width = 1;
  for (const gs of lists) {
    for (const g of gs) {
      const b = glyphBounds(g, stroke);
      top = Math.min(top, b.minY);
      bottom = Math.max(bottom, b.maxY);
    }
    width = Math.max(width, itemWidth(gs));
  }
  return { top, bottom, width };
}

/** Glyphs centred in a box, at scale `s`, on a baseline shared by the boxes of one row (`ink`). */
function centred(ops: DrawOp[], gs: Glyph[], cx: number, cy: number, s: number, ink: { top: number; bottom: number }, cursive: boolean): void {
  if (!gs.length) return;
  ops.push({ t: 'group', tx: cx - (itemWidth(gs) * s) / 2, ty: cy - ((ink.top + ink.bottom) / 2) * s, scale: s, ops: itemOps(gs, solid(cursive)) });
}

const fit = (text: string, size: number, room: number) => Math.min(size, (size * room) / Math.max(1, textWidthMm(text, size) * 1.04));

/** The text of a line (syllables, a word) as glyphs, in print or joined handwriting. */
function lineGlyphs(text: string, cursive: boolean): Glyph[] {
  if (!cursive) return glyphsForWord(text);
  const g = cursiveWord(text);
  return g ? [g] : [];
}

/** Room between two syllables on a line (glyph units): clearly more than between the letters of one. */
const SYLLABLE_GAP: Glyph = { key: ' ', strokes: [], width: 64, bbox: { minX: 0, minY: 50, maxX: 64, maxY: 100 } };

/** Syllables on one line, a wide gap between them. */
function syllablesGlyphs(syllables: string[], cursive: boolean): Glyph[] {
  return syllables.flatMap((x, i) => [...(i ? [SYLLABLE_GAP] : []), ...lineGlyphs(x, cursive)]);
}

// ───────────────────────── the tasks ─────────────────────────

interface Task {
  /** Short name, for the answers page. */
  title: string;
  prompt: string;
  score: number;
  /** Body height (mm), comfortable; the writing rows are sized by the page. */
  height: number;
  /** The writing rows of the task (their height comes from the page's scale). */
  rows?: number;
  draw: (ops: DrawOp[], y: number, h: number, s: number) => void;
  answers: string[];
  /** On the answers page: the task drawn small, its answers ringed (`height` mm from `y`). */
  key?: { height: number; draw: (ops: DrawOp[], y: number) => void };
}

/** A ring around an answer on the answers page. */
const ring = (x: number, y: number, w: number, h: number): DrawOp => ({ t: 'rect', x, y, w, h, rx: Math.min(w, h) / 2, stroke: ACCENT, strokeWidth: 0.7 });

interface Ctx {
  config: WorksheetConfig;
  item: string;
  cursive: boolean;
  /** The mode words and syllables are written in (handwriting is not written in capitals). */
  wordMode: LetterMode;
  /** „litera M”, „literele M și m”, „grupul che”. */
  named: string;
  /** The letter as a sound (a pair sheet: its capital), or the group: „M”, „m”, „che”. */
  sound: string;
  data: LetterTestData;
  stroke: number;
  guide: string | null;
}

function gridTask(c: Ctx): Task | null {
  const grid = testGrid(c.item, c.config.letterMode, c.cursive, variantOf(c.config));
  if (!grid) return null;
  const glyphs = grid.cells.map((cell) => glyphsForItem(cell, 'letters', c.cursive));
  const ink = inkOf(glyphs, c.stroke);
  const hits = grid.cells.map((cell, i) => (grid.targets.includes(cell) ? i : -1)).filter((i) => i >= 0);
  const where = Array.from({ length: grid.rows }, (_, r) => {
    const places = hits.filter((i) => Math.floor(i / grid.cols) === r).map((i) => (i % grid.cols) + 1);
    return places.length ? `Rândul ${r + 1}: ${places.length === 1 ? 'locul' : 'locurile'} ${places.join(', ')}.` : `Rândul ${r + 1}: niciuna.`;
  });
  return {
    title: `Încercuiește ${c.named}`,
    prompt: `Încercuiește ${c.named}.`,
    score: hits.length,
    height: grid.rows * (c.data.group ? 13.5 : c.cursive ? 17 : 15),
    draw(ops, y, h) {
      const cw = (X1 - X0) / grid.cols;
      const ch = h / grid.rows;
      const s = Math.min((ch - 5.5) / (ink.bottom - ink.top), (cw - 8) / ink.width, c.cursive ? 0.16 : 0.1);
      grid.cells.forEach((_, i) => {
        const x = X0 + (i % grid.cols) * cw;
        const yy = y + Math.floor(i / grid.cols) * ch;
        ops.push({ t: 'rect', x: x + 1, y: yy + 1, w: cw - 2, h: ch - 2, rx: 2.5, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.45 });
        centred(ops, glyphs[i], x + cw / 2, yy + ch / 2, s, ink, c.cursive);
      });
    },
    key: {
      height: grid.rows * 9 + 4,
      draw(ops, y) {
        const cw = c.data.group ? 14 : 9;
        const s = Math.min(6 / (ink.bottom - ink.top), (cw - 2.5) / ink.width);
        grid.cells.forEach((cell, i) => {
          const x = X0 + (i % grid.cols) * cw;
          const yy = y + Math.floor(i / grid.cols) * 9;
          centred(ops, glyphs[i], x + cw / 2, yy + 4.5, s, ink, c.cursive);
          if (grid.targets.includes(cell)) ops.push(ring(x + 0.6, yy + 0.6, cw - 1.2, 7.8));
        });
      },
    },
    answers: [`${c.data.group ? 'Grupul' : grid.targets.length > 1 ? 'Literele' : 'Litera'} ${grid.targets.join(' și ')} ${hits.length === 1 ? 'apare o dată' : `apar${grid.targets.length > 1 || c.data.group ? '' : 'e'} de ${hits.length} ori`} (numărând de la stânga):`, ...where],
  };
}

function choicesTask(c: Ctx): Task {
  const { data } = c;
  const yes = data.choices.filter((x) => x.correct).map((x) => x.word);
  const no = data.choices.filter((x) => !x.correct).map((x) => x.word);
  const unit = `${data.group ? 'grupul' : 'litera'} ${c.sound}`;
  const prompt = data.mode === 'start' ? `Încercuiește imaginile al căror nume începe cu ${c.sound}.`
    : data.mode === 'words' ? `Încercuiește cuvintele în care se află ${unit}.`
    : data.mode === 'group' ? `Încercuiește imaginile al căror nume conține ${unit}.`
    : `Încercuiește imaginile în al căror nume se aude ${unit}.`;
  const words = data.mode === 'words' ? data.choices.map((x) => lineGlyphs(wordInCase(x.word, c.wordMode, 'theme'), c.cursive)) : [];
  const ink = words.length ? inkOf(words, c.stroke) : null;
  // written words: one row of six when they stay readable, else two rows of three
  const twoRows = !!ink && ((X1 - X0) / 6 - 6) / ink.width < 0.06;
  return {
    title: data.mode === 'words' ? `Cuvintele cu ${unit}` : `Imaginile cu ${unit}`,
    prompt,
    score: yes.length,
    height: data.mode === 'words' ? (twoRows ? 30 : 17) : 29,
    draw(ops, y, h) {
      const cols = twoRows ? 3 : data.choices.length;
      const rows = twoRows ? 2 : 1;
      const cw = (X1 - X0) / cols;
      const ch = h / rows;
      const s = ink ? Math.min((ch - 6) / (ink.bottom - ink.top), (cw - 8) / ink.width, c.cursive ? 0.12 : 0.08) : 0;
      data.choices.forEach((choice, i) => {
        const x = X0 + (i % cols) * cw;
        const yy = y + Math.floor(i / cols) * ch;
        ops.push({ t: 'rect', x: x + 1.2, y: yy + 1, w: cw - 2.4, h: ch - 2, rx: 3.5, fill: PAPER, stroke: CELL_STROKE, strokeWidth: 0.5 });
        if (choice.picture) ops.push(...iconOps(choice.picture, x + cw / 2, yy + ch / 2, Math.min(cw - 7, ch - 6)));
        else if (ink) centred(ops, words[i], x + cw / 2, yy + ch / 2, s, ink, c.cursive);
      });
    },
    answers: [`Se încercuiesc: ${yes.join(', ')}.`, `Nu se încercuiesc: ${no.join(', ')}.`],
    key: {
      height: 21,
      draw(ops, y) {
        const cw = 21;
        data.choices.forEach((choice, i) => {
          const x = X0 + i * cw;
          if (choice.picture) ops.push(...iconOps(choice.picture, x + cw / 2, y + 6.5, 10));
          ops.push({ t: 'text', x: x + cw / 2, y: y + 15.2, text: choice.word, size: fit(choice.word, 2.8, cw - 2), fill: '#334155', align: 'center', ...(choice.correct ? { weight: 'bold' as const } : {}) });
          if (choice.correct) ops.push(ring(x + 0.8, y, cw - 1.6, 17.5));
        });
      },
    },
  };
}

/** The start of every stroke run that begins a glyph's first stroke, in the item's own units (as itemOps places it). */
function startPoints(gs: Glyph[], firstOnly: boolean): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  let x = 0;
  gs.forEach((g, i) => {
    const w = Math.max(g.bbox.maxX - g.bbox.minX, 30);
    const shift = (w - (g.bbox.maxX - g.bbox.minX)) / 2 - g.bbox.minX;
    const p = g.strokes[0]?.subpaths[0]?.start;
    if (p && (!firstOnly || i === 0)) out.push({ x: x + shift + p.x, y: p.y });
    x += w + (i < gs.length - 1 ? 18 : 0);
  });
  return out;
}

function writeTask(c: Ctx): Task {
  const glyphs = glyphsForItem(c.item, 'letters', c.cursive);
  // a group is written as one: its start dot only where the pen goes down first
  const dots = startPoints(glyphs, c.data.group);
  return {
    title: `Scrie singur ${c.named}`,
    prompt: `Scrie singur ${c.named}, pornind de la punct.`,
    score: 2,
    height: 0,
    rows: 2,
    draw(ops, y, h, s) {
      const rowH = (h - 3) / 2;
      const e = rowExtents(glyphs, c.stroke, c.cursive);
      const pad = cellPad(glyphs);
      // a narrow letter (I, i, l) still gets the room of a written letter
      const cell = Math.max(itemWidth(glyphs) + pad * 2, 95) * s;
      for (let r = 0; r < 2; r++) {
        const baseline = y + r * (rowH + 3) + (rowH - (e.ascent + 100 + e.descent) * s) / 2 + (e.ascent + 100) * s;
        const geom = { x: X0, width: X1 - X0, baseline };
        if (c.guide) ops.push(...guideOps(geom, s, c.guide, c.cursive));
        const top = baseline - 100 * s;
        // the model once, at the start of the first row; then only the dot where each letter starts
        const first = r === 0 ? 1 : 0;
        if (first) {
          ops.push({ t: 'group', tx: X0 + pad * s, ty: top, scale: s, ops: itemOps(glyphs, solid(c.cursive)) });
          ops.push({ t: 'line', x1: X0 + cell + 1, y1: top - 2, x2: X0 + cell + 1, y2: baseline + 2, stroke: CELL_STROKE, strokeWidth: 0.4 });
        }
        const from = X0 + first * (cell + 2);
        const n = Math.max(1, Math.floor((X1 - from) / cell));
        for (let k = 0; k < n; k++) {
          for (const p of dots) ops.push({ t: 'circle', cx: from + k * cell + (pad + p.x) * s, cy: top + p.y * s, r: Math.max(0.75, 6 * s), fill: ACCENT });
        }
      }
    },
    answers: ['Se apreciază forma, mărimea și așezarea în liniatură: un punct pentru fiecare rând scris corect.'],
  };
}

/** A row with a model at the start and room after it to write it again. */
function copyRow(ops: DrawOp[], c: Ctx, glyphs: Glyph[], y: number, rowH: number, s0: number): void {
  const pad = cellPad(glyphs) * 0.6;
  const modelW = (itemWidth(glyphs) + pad * 2) * s0;
  // the model takes at most 45 % of the row: a longer one is written smaller, with its row
  const s = Math.min(s0, s0 * ((X1 - X0) * 0.45) / modelW);
  const e = rowExtents(glyphs, c.stroke, c.cursive);
  const baseline = y + (rowH - (e.ascent + 100 + e.descent) * s) / 2 + (e.ascent + 100) * s;
  const geom = { x: X0, width: X1 - X0, baseline };
  if (c.guide) ops.push(...guideOps(geom, s, c.guide, c.cursive));
  const top = baseline - 100 * s;
  ops.push({ t: 'group', tx: X0 + pad * s, ty: top, scale: s, ops: itemOps(glyphs, solid(c.cursive)) });
  const end = X0 + (itemWidth(glyphs) + pad * 2) * s;
  ops.push({ t: 'line', x1: end + 1, y1: top - 2, x2: end + 1, y2: baseline + 2, stroke: CELL_STROKE, strokeWidth: 0.4 });
  ops.push({ t: 'polygon', points: [{ x: end + 3, y: baseline - 50 * s - 1.4 }, { x: end + 5.4, y: baseline - 50 * s }, { x: end + 3, y: baseline - 50 * s + 1.4 }], fill: ACCENT });
}

function copyTask(c: Ctx): Task | null {
  const syll = c.data.copySyllables.map((x) => lessonCase(x, c.wordMode === 'uppercase' ? 'uppercase' : 'lowercase'));
  const words = c.data.copyWords.map((w) => wordInCase(w, c.wordMode, 'theme'));
  const glyphs = [syll.length ? syllablesGlyphs(syll, c.cursive) : [], ...words.map((w) => lineGlyphs(w, c.cursive))].filter((g) => g.length);
  if (!glyphs.length) return null;
  const what = syll.length && words.length ? 'silabele și cuvântul' : syll.length ? 'silabele' : words.length > 1 ? 'cuvintele' : 'cuvântul';
  return {
    title: `Scrie ${what}`,
    prompt: `Scrie ${what}, fără model punctat.`,
    score: syll.length + words.length,
    height: 0,
    rows: glyphs.length,
    draw(ops, y, h, s) {
      const rowH = (h - 3 * (glyphs.length - 1)) / glyphs.length;
      glyphs.forEach((gs, i) => copyRow(ops, c, gs, y + i * (rowH + 3), rowH, s));
    },
    answers: [`Se scriu: ${[...syll, ...words].join(', ')} (un punct pentru fiecare).`],
  };
}

function readTask(c: Ctx): Task | null {
  const items = [...c.data.readSyllables.map((x) => lessonCase(x, c.wordMode === 'uppercase' ? 'uppercase' : 'lowercase')), ...c.data.readWords.map((w) => wordInCase(w, c.wordMode, 'theme'))];
  if (!items.length) return null;
  const glyphs = items.map((t) => lineGlyphs(t, c.cursive));
  const ink = inkOf(glyphs, c.stroke);
  return {
    title: 'Citește',
    prompt: 'Citește cu voce tare. Adultul bifează căsuța.',
    score: items.length,
    height: 24,
    draw(ops, y, h) {
      const cw = (X1 - X0) / items.length;
      const s = Math.min((h - 9) / (ink.bottom - ink.top), (cw - 22) / ink.width, c.cursive ? 0.2 : 0.13);
      items.forEach((_, i) => {
        const x = X0 + i * cw;
        ops.push({ t: 'rect', x: x + 1.5, y: y + 1, w: cw - 3, h: h - 2, rx: 3.5, fill: SOFT, stroke: CELL_STROKE, strokeWidth: 0.5 });
        centred(ops, glyphs[i], x + cw / 2 - 3, y + h / 2, s, ink, c.cursive);
        ops.push({ t: 'rect', x: x + cw - 9, y: y + h - 9, w: 5.5, h: 5.5, rx: 0.8, fill: PAPER, stroke: INK, strokeWidth: 0.45 });
      });
    },
    answers: [`Se citesc: ${items.join(', ')} (un punct pentru fiecare).`],
  };
}

// ───────────────────────── the page ─────────────────────────

function header(ops: DrawOp[], config: WorksheetConfig, title: string): void {
  const room = W - 2 * M - 26;
  const size = Math.max(4, Math.min(6.5, (6.5 * room) / Math.max(1, textWidthMm(title, 6.5) * 1.08)));
  ops.push({ t: 'text', x: M, y: M + 6.5, text: title, size, fill: INK, weight: 'bold' });
  const fields = [`Nume: ${config.childName?.trim() || '______________'}`, 'Data: ____________'];
  if (config.schoolName?.trim()) fields.push(config.schoolName.trim());
  ops.push({ t: 'text', x: M, y: M + 14.5, text: fields.join('     '), size: 3.6, fill: '#334155' });
  ops.push({ t: 'text', x: W - M, y: M + 6, text: BRAND_NAME, size: 3.2, fill: MUTED, weight: 'bold', align: 'right' });
  ops.push({ t: 'line', x1: M, y1: M + 18.5, x2: W - M, y2: M + 18.5, stroke: ACCENT, strokeWidth: 0.6 });
}

/** „Total: ____ / 14     Calificativ:  FB   B   S   I” (the teacher circles one), its baseline at `y`. */
function totalLine(ops: DrawOp[], total: number, y: number): void {
  const grades = ['FB', 'B', 'S', 'I'];
  let x = X1;
  for (const g of [...grades].reverse()) {
    ops.push({ t: 'text', x, y, text: g, size: 3.8, fill: INK, weight: 'bold', align: 'right' });
    x -= textWidthMm(g, 3.8) + 5;
  }
  ops.push({ t: 'text', x, y, text: 'Calificativ:', size: 3.8, fill: INK, weight: 'bold', align: 'right' });
  x -= textWidthMm('Calificativ:', 3.8) + 10;
  ops.push({ t: 'text', x, y, text: `Total: ____ / ${total}`, size: 3.8, fill: INK, weight: 'bold', align: 'right' });
}

const SELF_FACES: Record<'presc' | 'school', [string, number][]> = {
  school: [['Pot singur', 1], ['Mai exersez', 0], ['Am nevoie de ajutor', -0.6]],
  presc: [['Am reușit singur', 1], ['cu puțin ajutor', 0.45], ['cu ajutor', 0]],
};

/** „Acum pot”: three faces to colour, each with its words, in the last `SELF_H` mm. */
function selfCheck(ops: DrawOp[], presc: boolean): void {
  const by = BOTTOM - SELF_H + 3;
  const h = SELF_H - 3;
  ops.push({ t: 'rect', x: X0, y: by, w: X1 - X0, h, rx: 2.5, fill: '#FFFBEB', stroke: '#FBBF24', strokeWidth: 0.4 });
  const title = ['Acum pot:', 'colorează fața potrivită.'];
  title.forEach((line, k) => ops.push({ t: 'text', x: X0 + 5, y: by + h / 2 - 1 + k * 5, text: line, size: k ? 3.4 : 4.2, fill: '#92400E', weight: 'bold' }));
  const start = X0 + 5 + Math.max(textWidthMm(title[0], 4.2), textWidthMm(title[1], 3.4)) + 8;
  const cell = (X1 - 3 - start) / 3;
  const r = Math.min(5, (h - 7.5) / 2.5);
  SELF_FACES[presc ? 'presc' : 'school'].forEach(([label, mood], i) => {
    const cx = start + (i + 0.5) * cell;
    ops.push(...faceOps(cx, by + 2.5 + r, r, mood));
    ops.push({ t: 'text', x: cx, y: by + h - 2.6, text: label, size: fit(label, 3.1, cell - 3), fill: '#92400E', weight: 'bold', align: 'center' });
  });
}

/** The title of the test: „Test scurt — Litera M”, „Test scurt — Grupul de litere che”. */
export function letterTestTitle(item: string | undefined): string {
  return `Test scurt — ${lessonTitle(item)}`;
}

/** The tasks of the test for this sheet, or null when its letter has none on this plan. */
function testTasks(config: WorksheetConfig, tier: Tier): { tasks: Task[]; item: string; ctx: Ctx; school: boolean } | null {
  const item = config.selectedItems[0];
  if (!item || !isItemAllowed(item, 'letters', tier)) return null;
  const cursive = isCursive(config);
  // „Doar literele învățate” (taught.ts): the syllables and words to copy and to read only of the letters taught (the
  // pictures are named aloud, so they stay); set here too, as the controls ask for the outline outside a build
  const data = withTaught(taughtOf(config), () => letterTestData(item, variantOf(config), (t) => isWordAllowed(t, tier) && taughtOk(t)));
  if (!data) return null;
  const school = config.curriculumLevel !== 'presc';
  const ctx: Ctx = {
    config,
    item,
    cursive,
    wordMode: cursive && config.letterMode === 'uppercase' ? 'paired' : config.letterMode,
    named: `${data.group ? 'grupul' : config.letterMode === 'paired' ? 'literele' : 'litera'} ${testShown(item, config.letterMode, cursive)}`,
    sound: testShown(item, config.letterMode === 'paired' && !data.group ? 'uppercase' : config.letterMode, cursive),
    data,
    stroke: cursive ? 7 : 10,
    guide: config.showGuideLines === false ? null : GUIDE_COLORS[config.guideColor] ?? GUIDE_COLORS.gray,
  };
  const tasks = [gridTask(ctx), choicesTask(ctx), writeTask(ctx), copyTask(ctx), readTask(ctx)].filter((t): t is Task => !!t);
  return { tasks, item, ctx, school };
}

/** The numbered instructions of the test, as printed („1. Încercuiește litera M.” …), with their scores; for the controls. */
export function letterTestOutline(config: WorksheetConfig, tier: Tier): { prompt: string; score: number }[] {
  return apartFromPictures(() => testTasks(config, tier))?.tasks.map((t, i) => ({ prompt: `${i + 1}. ${t.prompt}`, score: t.score })) ?? [];
}

/** The pages of the test (the pupil's, then the answers when asked); empty when the letter is not on this plan. */
export function buildLetterTestPages(config: WorksheetConfig, tier: Tier): SheetPage[] {
  const built = testTasks(config, tier);
  if (!built) return [];
  const { tasks, item, ctx, school } = built;
  const presc = !school;
  const withSelf = config.showRewardSection !== false;
  const total = tasks.reduce((n, t) => n + t.score, 0);

  // the writing rows share what the other tasks leave, as large as fits (and no larger than a lesson's row)
  const tail = (school ? TOTAL_H : 0) + (withSelf ? SELF_H : 0);
  const room = BOTTOM - tail - TOP;
  const fixed = tasks.reduce((n, t) => n + HEAD_H + t.height, 0) + GAP_MIN * (tasks.length - 1);
  const rows = tasks.reduce((n, t) => n + (t.rows ?? 0), 0);
  const inner = tasks.reduce((n, t) => n + Math.max(0, (t.rows ?? 0) - 1) * 3, 0);
  const probe = rowExtents(glyphsForItem(item, 'letters', ctx.cursive), ctx.stroke, ctx.cursive);
  const unitH = probe.ascent + 100 + Math.max(probe.descent, ctx.cursive ? 54 : 8);
  const sMax = ctx.cursive ? 0.12 : 0.105;
  const s = Math.max(0.06, Math.min(sMax, (room - fixed - inner - rows * 2) / Math.max(1, rows * unitH)));
  const rowH = unitH * s + 2;
  const heights = tasks.map((t) => (t.rows ? t.rows * rowH + (t.rows - 1) * 3 : t.height));
  const used = heights.reduce((a, b) => a + b, 0) + tasks.length * HEAD_H;
  const gap = tasks.length > 1 ? Math.min(12, Math.max(GAP_MIN, (room - used) / (tasks.length - 1))) : 0;

  const ops: DrawOp[] = [];
  header(ops, config, config.customTitle?.trim() || letterTestTitle(item));
  let y = TOP;
  tasks.forEach((t, i) => {
    if (i) ops.push({ t: 'line', x1: X0, y1: y - gap / 2, x2: X1, y2: y - gap / 2, stroke: CELL_STROKE, strokeWidth: 0.4 });
    const score = school ? `____ / ${t.score}` : '';
    const heading = `${i + 1}. ${t.prompt}`;
    const scoreW = score ? textWidthMm(score, 3.4) + 5 : 0;
    ops.push({ t: 'text', x: X0, y: y + 5.2, text: heading, size: fit(heading, HEAD_SIZE, X1 - X0 - scoreW), fill: INK, weight: 'bold' });
    if (score) ops.push({ t: 'text', x: X1, y: y + 5.2, text: score, size: 3.4, fill: MUTED, align: 'right', weight: 'bold' });
    t.draw(ops, y + HEAD_H, heights[i], s);
    y += HEAD_H + heights[i] + gap;
  });
  if (school) totalLine(ops, total, BOTTOM - (withSelf ? SELF_H : 0) - 2);
  if (withSelf) selfCheck(ops, presc);

  const pages: SheetPage[] = [{ width: W, height: H, ops }];
  if (config.mathAnswers) {
    const sections: KeySection[] = tasks.map((t, i) => ({ title: `${i + 1}. ${t.title} (${countOf(t.score, 'răspuns', 'răspunsuri')})`, entries: t.answers, perLine: 1 }));
    const instruction = school ? 'Pentru cadrul didactic: răspunsurile, item cu item.' : 'Pentru educatoare sau părinte: răspunsurile, item cu item.';
    // the grid and the pictures drawn small, the answers ringed, before the calificative
    const drawn = tasks.filter((t) => t.key);
    const shown: KeyExtra = {
      height: 9 + drawn.reduce((n, t) => n + t.key!.height + 4, 0),
      draw(ops, top) {
        ops.push({ t: 'text', x: M, y: top + 2, text: 'Răspunsurile încercuite', size: 4, fill: INK, weight: 'bold' });
        let y = top + 6;
        drawn.forEach((t) => {
          ops.push({ t: 'text', x: M, y: y + 2.4, text: `${tasks.indexOf(t) + 1}.`, size: 3.2, fill: MUTED, weight: 'bold' });
          t.key!.draw(ops, y + 4);
          y += t.key!.height + 4;
        });
      },
    };
    const extras = [...(drawn.length ? [shown] : []), ...(school ? [calificativExtra(total)] : [])];
    for (const keyOps of answerKeyPages(config, sections, extras, instruction)) pages.push({ width: W, height: H, ops: keyOps, answerKey: true });
  }
  pages.forEach((page, i) => {
    if (pages.length > 1) page.ops.push({ t: 'text', x: W / 2, y: H - M + 2, text: `Pagina ${i + 1} din ${pages.length}`, size: 3, fill: MUTED, align: 'center' });
    if (tier === 'free') page.ops.push({ t: 'text', x: W - M, y: H - M + 2, text: madeWith('ro'), size: 2.6, fill: '#94a3b8', align: 'right' });
  });
  return pages;
}
