import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { hasIcon } from '@/lib/hints/icons';
import { namedAlone, shownWithWord } from '@/lib/hints/picture-words';
import {
  COPY_SETS, DRAW_SETS, FILL_SETS, ORDER_SETS, READING_LEVELS, READ_KINDS, READ_PICTURES, TEXT_SETS, hasReadingVariants, type ReadKind, type ReadLevel, type ReadingText,
} from '@/lib/worksheet/reading';
import {
  CLASH, COPY_WORD_POOL, DRAW_POOL, FILL_POOL, GAP_POOL, MATCH_POOL, ORDER_POOL, apart, copySet, drawPhrases, fillSentences, gapWordsOf, matchWords, orderSentences, readingText,
} from '@/lib/worksheet/reading-variants';
import { MORE_COPY, MORE_TEXTS } from '@/lib/worksheet/reading-more';
import { fillLayout, gapLayout, matchLayout, orderLayout, readingItems, textAnswer } from '@/lib/worksheet/reading-pages';
import { MORE_CLOZE, clozeExampleFor } from '@/lib/worksheet/cloze-more';
import { CLOZE_EXAMPLES, cleanClozeText, filledText, parseCloze, stripBrackets } from '@/lib/worksheet/lit-cloze';
import { LIT_LEVELS } from '@/lib/worksheet/lit-sets';
import { clozeOf } from '@/lib/worksheet/lit-pages';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { PageOps } from '@/lib/glyphs/types';
import { newPdfDocument } from '@/lib/pdf/generate-pdf';
import { opsOutside } from './bounds';
import { texts, type TextOp } from './drawn';

const VARIANTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// The real widths of the texts, measured with the embedded Nunito (as the PDF draws them; as reading.test.ts).
const fonts = { regular: readFileSync('public/fonts/Nunito-Regular.ttf').toString('base64'), bold: readFileSync('public/fonts/Nunito-Bold.ttf').toString('base64') };
const { doc } = newPdfDocument({ width: 210, height: 297, ops: [] }, fonts);
function realBox(t: TextOp) {
  doc.setFont('Nunito', t.weight === 'bold' ? 'bold' : 'normal');
  doc.setFontSize(t.size * (72 / 25.4));
  const w = doc.getTextWidth(t.text);
  const x0 = t.align === 'center' ? t.x - w / 2 : t.align === 'right' ? t.x - w : t.x;
  return { minX: x0, maxX: x0 + w, minY: t.y - t.size * 0.92, maxY: t.y + t.size * 0.24 };
}
const overlap = (a: ReturnType<typeof realBox>, b: ReturnType<typeof realBox>, slack = 0.2) =>
  a.minX < b.maxX - slack && b.minX < a.maxX - slack && a.minY < b.maxY - slack && b.minY < a.maxY - slack;
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const hash = (pages: ReturnType<typeof buildWorksheetPages>) => createHash('sha1').update(pages.slice(0, 1).map((p) => pageToSvg(p)).join('')).digest('hex');
const mine = (items: string[]) => items.length > 0 && items.every((i) => hasReadingVariants(i));
const words = (s: string) => s.toLocaleLowerCase('ro').split(/[^\p{L}-]+/u).filter(Boolean);
/** Diphthongs, hiatus and the letter groups that clasa pregătitoare does not read yet (as in lit-sheets.test.ts). */
const NOT_CP = /(ea|ia|ie|io|iu|oa|ua|uă|ai|ei|oi|ui|au|eu|ou|âi|ii|ce|ci|ge|gi|ch|gh)/;
const setsOf = (kind: ReadKind, level: ReadLevel) => READING_LEVELS[kind].map((l, i) => (l === level ? i + 1 : 0)).filter(Boolean);
const SETS = (kind: ReadKind) => READING_LEVELS[kind].map((_, i) => i + 1);

// ───────────────────────── the catalogue ─────────────────────────

const ENTRIES = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) }))).filter((x) => x.config && mine(x.config.selectedItems));

describe('„Citire și scriere” and „Completează textul”: ten sheets per class', () => {
  it('the catalogue entries of the area are all here (reading sets, the texts with gaps, the reading evaluation)', () => {
    // 132 reading sets in their class, 7 texts with gaps (cloze:t in three classes), the evaluation in clasa I and a II-a
    expect(ENTRIES.length).toBeGreaterThanOrEqual(141);
    expect(ENTRIES.some((x) => x.e.id === 'fisa:evaluare-citire')).toBe(true);
    for (const i of [...readingItems(), 'cloze:1', 'cloze:2', 'cloze:3', 'cloze:4', 'cloze:t']) expect(hasVariants(i), i).toBe(true);
    for (const i of ['read:gap:25', 'read:x:1', 'cloze:5', 'vowc:1x']) expect(hasReadingVariants(i), i).toBe(false);
  });

  it('every entry × class: variants 1–10 build, give ten different first pages, variant 1 is the sheet as it was, the answers are there', () => {
    const short: string[] = [];
    for (const { e, level, config } of ENTRIES) {
      const base = buildWorksheetPages(config!, 'full');
      const seen = new Set<string>();
      for (const v of VARIANTS) {
        const c = { ...config!, variantSeed: v };
        const pages = buildWorksheetPages(c, 'full');
        if (v === 1) expect(JSON.stringify(pages), `${e.id} ${level}`).toBe(JSON.stringify(base));
        seen.add(hash(pages));
        // the answers (all but draw and copy): a section for each item, from the same draw as the page
        for (const item of c.selectedItems) {
          if (/^read:(draw|copy):/.test(item)) continue;
          const key = gameKeySection(c, item);
          expect(key?.entries.length, `${e.id} ${level} ${item} v${v}`).toBeGreaterThan(0);
        }
      }
      if (seen.size < 10) short.push(`${e.id} ${level}: ${seen.size}`);
    }
    expect(short).toEqual([]);
  }, 300_000);
});

// ───────────────────────── the draws ─────────────────────────

describe('the draws keep the rules of their kind', () => {
  it('the pools: the class of the words, a picture for each, none a child names otherwise where the child names it', () => {
    for (const level of ['CP', 'I'] as const) for (const w of MATCH_POOL[level]) {
      expect(hasIcon(READ_PICTURES[w] ?? ''), w).toBe(true);
      expect(namedAlone(w), w).toBe(true);
    }
    for (const level of ['CP', 'I', 'II'] as const) for (const g of GAP_POOL[level]) expect(namedAlone(g.word) && hasIcon(READ_PICTURES[g.word] ?? ''), g.word).toBe(true);
    for (const w of COPY_WORD_POOL) expect(shownWithWord(w) && hasIcon(READ_PICTURES[w] ?? ''), w).toBe(true);
    // the clashing words are words with pictures
    for (const w of CLASH.flat()) expect(READ_PICTURES[w], w).toBeDefined();
    // bigger pools than one set
    expect(MATCH_POOL.CP.length).toBeGreaterThan(40);
    expect(MATCH_POOL.I.length).toBeGreaterThan(40);
    expect(COPY_WORD_POOL.length).toBeGreaterThan(40);
    for (const level of ['I', 'II'] as const) {
      expect(FILL_POOL[level].length).toBeGreaterThan(50);
      expect(ORDER_POOL[level].length).toBeGreaterThan(45);
    }
  });

  it('clasa pregătitoare: short words without diphthongs, hiatus or letter groups in every variant', () => {
    const cpWords: string[] = [...MATCH_POOL.CP, ...COPY_WORD_POOL, ...GAP_POOL.CP.map((g) => g.word), ...DRAW_POOL.CP.flatMap(words)];
    for (const w of cpWords) {
      expect(/[aeiouăâî]{2}/.test(w), w).toBe(false);
      expect(/[cg]h?[ei]/.test(w), w).toBe(false);
      expect(w.match(/[aeiouăâî]/g)?.length ?? 0, w).toBeLessThanOrEqual(2);
    }
    for (const g of GAP_POOL.CP) expect([0, [...g.word].length - 1], g.word).toContain(g.at);
  });

  it('each variant: the size of the set, no word twice, the pictures told apart', () => {
    for (const v of VARIANTS.slice(1).concat([11, 25, 99, 1234])) {
      for (const n of SETS('match')) {
        const w = matchWords(n, v);
        expect(w, `match ${n} v${v}`).toHaveLength(6);
        w.forEach((a, i) => w.slice(i + 1).forEach((b) => expect(apart(a, b), `match ${n} v${v}: ${a} / ${b}`).toBe(true)));
        for (const x of w) expect(MATCH_POOL[READING_LEVELS.match[n - 1] as 'CP' | 'I']).toContain(x);
      }
      for (const n of SETS('gap')) {
        const g = gapWordsOf(n, v);
        expect(g, `gap ${n} v${v}`).toHaveLength(8);
        g.forEach((a, i) => g.slice(i + 1).forEach((b) => expect(apart(a.word, b.word), `gap ${n} v${v}: ${a.word} / ${b.word}`).toBe(true)));
        for (const x of g) {
          expect([...x.word][x.at]).toBe(x.answer);
          expect(new Set([x.answer, ...x.others]).size).toBe(3);
        }
      }
      for (const n of SETS('draw')) {
        const p = drawPhrases(n, v);
        expect(new Set(p).size, `draw ${n} v${v}`).toBe(6);
        // each phrase as long as the one of the set in its place
        p.forEach((x, i) => expect(Math.min(4, x.split(' ').length), x).toBe(Math.min(4, DRAW_SETS[n - 1][i].split(' ').length)));
      }
      for (const n of SETS('fill')) {
        const f = fillSentences(n, v);
        expect(f).toHaveLength(6);
        expect(new Set(f.map((x) => x.text)).size).toBe(6);
        expect(new Set(f.map((x) => x.answer)).size).toBe(6);
      }
      for (const n of SETS('order')) {
        const o = orderSentences(n, v);
        expect(new Set(o).size).toBe(5);
        for (const s of o) expect(ORDER_POOL[READING_LEVELS.order[n - 1] as 'I' | 'II']).toContain(s);
      }
      for (const n of SETS('copy')) {
        const level = READING_LEVELS.copy[n - 1];
        const c = copySet(n, v);
        expect(new Set(c).size, `copy ${n} v${v}`).toBe({ CP: 6, I: 5, II: 4 }[level]);
        if (level === 'CP') c.forEach((a, i) => c.slice(i + 1).forEach((b) => expect(apart(a, b), `copy ${n} v${v}: ${a} / ${b}`).toBe(true)));
      }
    }
  }, 120_000);

  it('the first variant is the set as written', () => {
    for (const n of SETS('draw')) expect(drawPhrases(n, 1)).toBe(DRAW_SETS[n - 1]);
    for (const n of SETS('fill')) expect(fillSentences(n, 1)).toBe(FILL_SETS[n - 1]);
    for (const n of SETS('order')) expect(orderSentences(n, 1)).toBe(ORDER_SETS[n - 1]);
    for (const n of SETS('copy')) expect(copySet(n, 1)).toBe(COPY_SETS[n - 1]);
    for (const n of SETS('text')) expect(readingText(n, 1)).toBe(TEXT_SETS[n - 1]);
    for (const [i, e] of CLOZE_EXAMPLES.entries()) expect(clozeExampleFor(`cloze:${i + 1}`, i + 1, 1)).toBe(e);
  });

  it('copying and the texts: variants 2–10 are other sets and texts of the class, the new ones first', () => {
    for (const n of SETS('copy').filter((k) => READING_LEVELS.copy[k - 1] !== 'CP')) {
      const level = READING_LEVELS.copy[n - 1] as 'I' | 'II';
      const all = VARIANTS.map((v) => copySet(n, v).join(' '));
      expect(new Set(all).size, `copy ${n}`).toBe(10);
      for (const v of [2, 3, 4, 5, 6, 7]) expect(MORE_COPY[level].map((s) => s.join(' '))).toContain(all[v - 1]);
    }
    for (const n of SETS('text')) {
      const level = READING_LEVELS.text[n - 1] as 'I' | 'II';
      const all = VARIANTS.map((v) => readingText(n, v));
      expect(new Set(all.map((t) => t.title)).size, `text ${n}`).toBe(10);
      for (const t of all.slice(1)) expect(MORE_TEXTS[level]).toContain(t);
    }
  });
});

// ───────────────────────── the new content ─────────────────────────

describe('the new sentences and texts', () => {
  it('copying: whole sentences, at most 30 words in clasa I and 50 in clasa a II-a, none written twice', () => {
    for (const level of ['I', 'II'] as const)
      for (const set of MORE_COPY[level]) {
        expect(set.length).toBe(level === 'I' ? 5 : 4);
        expect(set.flatMap(words).length, set[0]).toBeLessThanOrEqual(level === 'I' ? 30 : 50);
        for (const s of set) expect(s, s).toMatch(/^\p{Lu}[^.!?]*\.$/u);
      }
    const all = [...COPY_SETS, ...MORE_COPY.I, ...MORE_COPY.II].flat().filter((s) => s.includes(' '));
    expect(new Set(all).size).toBe(all.length);
  });

  it('completing and ordering: one gap, three words; the only capital first, the only full stop last; none written twice', () => {
    for (const level of ['I', 'II'] as const) {
      for (const f of FILL_POOL[level]) {
        expect(f.text.split('___').length, f.text).toBe(2);
        expect(new Set([f.answer, ...f.others]).size, f.text).toBe(3);
        expect(f.text, f.text).toMatch(/^\p{Lu}.*\.$/u);
      }
      for (const s of ORDER_POOL[level]) {
        const w = s.split(' ');
        expect(w.length, s).toBeGreaterThanOrEqual(level === 'I' ? 3 : 5);
        expect(w.length, s).toBeLessThanOrEqual(level === 'I' ? 5 : 7);
        expect(w[0], s).toMatch(/^\p{Lu}/u);
        for (const x of w.slice(1)) expect(x, s).toMatch(/^\p{Ll}/u);
        expect(w[w.length - 1], s).toMatch(/\.$/);
        for (const x of w.slice(0, -1)) expect(x, s).not.toMatch(/[.,!?;:]/);
      }
    }
    const fills = [...FILL_POOL.I, ...FILL_POOL.II].map((f) => f.text);
    expect(new Set(fills).size).toBe(fills.length);
    const orders = [...ORDER_POOL.I, ...ORDER_POOL.II];
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('the texts with questions: the length of the class, each question answered once, word for word, in the text', () => {
    const check = (t: ReadingText, level: 'I' | 'II') => {
      const tokens = words(t.sentences.join(' '));
      expect(t.sentences.length, t.title).toBeGreaterThanOrEqual(level === 'I' ? 3 : 5);
      expect(t.sentences.length, t.title).toBeLessThanOrEqual(level === 'I' ? 5 : 8);
      for (const s of t.sentences) expect(s, t.title).toMatch(/^[\p{Lu}„].*[.!?”]$/u);
      expect(tokens.length, t.title).toBeLessThanOrEqual(level === 'I' ? 75 : 120);
      expect(t.questions.length, t.title).toBe(4);
      for (const q of t.questions) expect(q.q, t.title).toMatch(q.options ? /^\p{Lu}.*\?$/u : /^\p{Lu}.*\.$/u);
      const has = (phrase: string) => {
        const p = words(phrase);
        return tokens.some((_, k) => p.every((x, j) => tokens[k + j] === x));
      };
      for (const q of t.questions)
        if (q.options) {
          expect(new Set(q.options).size).toBe(3);
          q.options.forEach((o, k) => expect(has(o), `${t.title}: ${o}`).toBe(k === q.answer));
        } else expect([0, 1]).toContain(q.answer);
      // the right option in each of the three places, one Da / Nu
      expect(new Set(t.questions.filter((q) => q.options).map((q) => q.answer)).size, t.title).toBe(3);
      expect(t.questions.filter((q) => !q.options), t.title).toHaveLength(1);
      if (t.picture) expect(hasIcon(t.picture), t.title).toBe(true);
    };
    for (const level of ['I', 'II'] as const) {
      expect(MORE_TEXTS[level].length).toBeGreaterThanOrEqual(12);
      for (const t of MORE_TEXTS[level]) check(t, level);
      const yn = MORE_TEXTS[level].flatMap((t) => t.questions.filter((q) => !q.options).map((q) => q.answer));
      expect(new Set(yn).size).toBe(2);
    }
    const titles = [...TEXT_SETS, ...MORE_TEXTS.I, ...MORE_TEXTS.II].map((t) => t.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('the texts with gaps: their class, their gaps, Romanian with the comma below, short enough, no title twice', () => {
    for (const level of ['CP', 'I', 'II'] as const) {
      expect(MORE_CLOZE[level].length).toBeGreaterThanOrEqual(10);
      for (const e of MORE_CLOZE[level]) {
        const c = parseCloze(e.text);
        expect(c.title, e.text).toBe(e.title);
        expect(c.auto).toBe(false);
        expect(cleanClozeText(e.text)).toBe(e.text);
        expect(/[şţŞŢ]/.test(e.text)).toBe(false);
        expect(c.gaps.length, e.title).toBeGreaterThanOrEqual(5);
        expect(new Set(c.gaps).size, e.title).toBe(c.gaps.length);
        const body = stripBrackets(e.text).split('\n').slice(1).join(' ');
        const w = body.split(/\s+/).filter(Boolean);
        expect(w.length, e.title).toBeLessThanOrEqual(level === 'CP' ? 30 : level === 'I' ? 75 : 120);
        if (level === 'CP') for (const x of [...w, ...e.title.split(' ')]) expect(NOT_CP.test(x.toLocaleLowerCase('ro')), `${e.title}: ${x}`).toBe(false);
        expect(filledText(c)).toBe(body);
      }
    }
    const titles = [...CLOZE_EXAMPLES, ...MORE_CLOZE.CP, ...MORE_CLOZE.I, ...MORE_CLOZE.II].map((e) => e.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

// ───────────────────────── page and answers agree ─────────────────────────

describe('in every variant the page and its answers agree', () => {
  const key = (it: string, v: number) => gameKeySection(games([it], { variantSeed: v }), it)!;
  const textsOf = (it: string, v: number, extra: Partial<WorksheetConfig> = {}) => JSON.stringify(buildWorksheetPages(games([it], { variantSeed: v, ...extra }), 'full')[0]);

  it('match, gap, fill, order, text', () => {
    for (const v of [2, 5, 10]) {
      for (const n of SETS('match')) {
        const { words: w, pictures } = withVariant(v, () => matchLayout(n));
        expect(key(`read:match:${n}`, v).entries).toEqual(w.map((x, i) => `${READING_LEVELS.match[n - 1] === 'CP' ? x.toLocaleUpperCase('ro') : x} – imaginea ${pictures.indexOf(w[i]) + 1}`));
        w.forEach((x, i) => expect(pictures[i]).not.toBe(x));
      }
      for (const n of SETS('gap')) {
        const items = gapLayout(n, v);
        const up = READING_LEVELS.gap[n - 1] === 'CP' ? (s: string) => s.toLocaleUpperCase('ro') : (s: string) => s;
        expect(key(`read:gap:${n}`, v).entries).toEqual(items.map((g) => `${up(g.word)} – ${up(g.answer)}`));
      }
      for (const n of SETS('fill')) {
        const items = fillLayout(n, v);
        expect(key(`read:fill:${n}`, v).entries).toEqual(items.map((f) => f.text.replace('___', f.answer)));
        const page = textsOf(`read:fill:${n}`, v);
        for (const f of items) for (const o of f.options) expect(page).toContain(`"${o}"`);
      }
      for (const n of SETS('order')) {
        const items = orderLayout(n, v);
        expect(key(`read:order:${n}`, v).entries).toEqual(items.map((o) => o.sentence));
        items.forEach((o) => o.cards.forEach((c, k) => expect(c, o.sentence).not.toBe(o.sentence.split(' ')[k])));
      }
      for (const n of SETS('text')) {
        const t = readingText(n, v);
        expect(key(`read:text:${n}`, v).entries).toEqual(t.questions.map(textAnswer));
        expect(key(`read:text:${n}`, v).title).toContain(`„${t.title}”`);
        expect(textsOf(`read:text:${n}`, v)).toContain(`"${t.title}"`);
      }
    }
  }, 120_000);

  it('the texts with gaps: the answers are the gaps of the text shown, the key names it; the teacher\'s text keeps its words', () => {
    for (const v of [1, 2, 7, 10])
      for (const [item, level] of [['cloze:1', 'CP'], ['cloze:2', 'I'], ['cloze:3', 'II'], ['cloze:4', 'II'], ['cloze:t', 'II']] as const) {
        const c = games([item], { variantSeed: v, curriculumLevel: level, letterMode: 'lowercase' });
        const text = withVariant(v, () => clozeOf(c, item)).text;
        expect(gameKeySection(c, item)!.entries, `${item} v${v}`).toEqual(text.gaps);
        if (item !== 'cloze:t') expect(gameKeySection(c, item)!.title).toContain(text.title);
      }
    expect(LIT_LEVELS.cloze).toEqual(['CP', 'I', 'II', 'II']);
    const own = { literacy: { clozeText: 'Iarna\nA nins [mult]. Ana are o [sanie] și un [fular]. Radu face un [om] de zăpadă.' } };
    const gaps = (v: number) => gameKeySection(games(['cloze:t'], { variantSeed: v, ...own }), 'cloze:t')!.entries;
    for (const v of [2, 3]) expect(gaps(v)).toEqual(gaps(1));
    expect(new Set([1, 2, 3, 4, 5].map((v) => textsOf('cloze:t', v, own))).size).toBeGreaterThan(1);
  }, 120_000);

  it('every page of every variant stays inside the A4 margins, and no text runs into another', () => {
    const items = [...readingItems(), 'cloze:1', 'cloze:2', 'cloze:3', 'cloze:4', 'cloze:t'];
    const configs: Partial<WorksheetConfig>[] = [{}, { letterMode: 'lowercase', script: 'cursive', curriculumLevel: 'I' }];
    for (const v of [2, 3, 5, 7, 10, 13])
      for (const it of items)
        for (const c of configs) {
          const p = buildWorksheetPages(games([it], { variantSeed: v, mathAnswers: true, ...c }), 'full')[0];
          const drawing = { ...p, ops: flattenOps(p.ops).filter((o) => o.t !== 'text') as PageOps['ops'] };
          expect(opsOutside(drawing, { minX: 11, minY: 11, maxX: 199, maxY: 289 }), `${it} v${v}`).toEqual([]);
          const boxes = texts(p).filter((t) => !t.rotate).map((t) => ({ t, b: realBox(t) }));
          for (const { t, b } of boxes) expect(b.minY >= 11 && b.maxY <= 289 && b.minX >= 11.5 && b.maxX <= 198.5, `${it} v${v}: ${t.text}`).toBe(true);
          if (v > 7 || c.script) continue;
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i].b, boxes[j].b), `${it} v${v}: „${boxes[i].t.text}” / „${boxes[j].t.text}”`).toBe(false);
        }
    // every kind has sets for its classes
    for (const kind of READ_KINDS) expect(setsOf(kind, READING_LEVELS[kind][0]).length).toBeGreaterThan(0);
  }, 300_000);
});
