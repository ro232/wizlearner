import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon, iconOps } from '@/lib/hints/icons';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import {
  BOOK_FORMS, BOOK_LEVELS, CLR_SETS, COMPOSED_SIGNS, DRAWN_SIGNS, LISTEN_LEVELS, LISTEN_SETS, SIGN_CONTEXT_SETS, SIGN_MATCH, SIGN_SET_LEVELS, STORIES, isClrItem,
  type ClrLevel, type ListenSet,
} from '@/lib/worksheet/clr';
import {
  bookCardLayout, clrItems, clrKeySection, listenAnswer, listenPictureLayout, messageLayout, noteLayout, signContextLayout, signMatchLayout, storyLayout, writtenAnswers,
} from '@/lib/worksheet/clr-pages';
import {
  bookCardOf, bookLogOf, listenOf, listenPool, messageOf, noteOf, signContextOf, signContextPool, signMatchOf, signMatchPool, storyOf, writtenOf,
} from '@/lib/worksheet/clr-variants';
import { MORE_LISTEN_CP, MORE_LISTEN_I, MORE_LISTEN_II, MORE_STORIES, SIGN_CONTEXT_MORE, SIGN_MATCH_MORE } from '@/lib/worksheet/clr-pool';
import { MORE_PROGRAMS, MORE_RECIPES, NOTE_SITUATIONS, noteVariantCount } from '@/lib/worksheet/clr-messages';
import { textRoom } from '@/lib/worksheet/page-kit';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Altă variantă” for the „Comunicare în limba română” sheets (clr-variants.ts, clr-pool.ts, clr-messages.ts): every entry of the
 * catalogue gives at least ten different sheets in each of its classes, the first one the sheet as it always was; every variant
 * keeps the rules of its kind (one order of the story, one meaning for each sign, one right answer among three, the answers in
 * the key from the same draw), stays on the paper, uses pictures of the icon set and none a child names otherwise.
 */

const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MORE = Array.from({ length: 14 }, (_, i) => i + 1);
const FRAME = 51;
const CLR = clrItems();
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const words = (s: string) => s.toLocaleLowerCase('ro').split(/[^\p{L}-]+/u).filter(Boolean);
const n = (item: string) => Number(item.split(':')[1]);

/** The pictures a child names otherwise or that show something else (hints/picture-words.ts), found on a page by their shapes. */
const FLAGGED = ['🎹', '🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🌊', '🐋'];
const SHAPES = new Map<unknown, string>();
for (const e of FLAGGED) {
  const op = iconOps(e, 0, 0, 10)[0];
  if (op.t === 'group' && op.ops[0]?.t === 'path') SHAPES.set(op.ops[0].subpaths, e);
}
function flagged(ops: DrawOp[], out = new Set<string>()): Set<string> {
  for (const op of ops) {
    if (op.t !== 'group') continue;
    const first = op.ops[0];
    if (first?.t === 'path' && SHAPES.has(first.subpaths)) out.add(SHAPES.get(first.subpaths)!);
    flagged(op.ops, out);
  }
  return out;
}
const drawable = (s: string) => (DRAWN_SIGNS as readonly string[]).includes(s) || (s in COMPOSED_SIGNS && hasIcon(COMPOSED_SIGNS[s].e)) || hasIcon(s);

describe('the catalogue: ten different sheets in every class', () => {
  const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) })))
    .filter((x) => x.config && x.config.selectedItems.length && x.config.selectedItems.every(isClrItem));

  it('covers every „Comunicare” item', () => {
    expect(new Set(entries.flatMap((x) => x.config!.selectedItems))).toEqual(new Set(CLR));
    expect(entries.length).toBeGreaterThanOrEqual(67);
    for (const item of CLR) expect(hasVariants(item), item).toBe(true);
  }, 120_000);

  it('variants 1–10 build, give ten different first pages, variant 1 is the sheet as it always was, the answers follow the draw', () => {
    for (const { e, level, config } of entries) {
      const seen = new Set<string>();
      const plain = JSON.stringify(buildWorksheetPages(config!, 'full'));
      for (const v of VARIANTS) {
        const cfg = { ...config!, ...(v > 1 ? { variantSeed: v } : {}) };
        const pages = buildWorksheetPages(cfg, 'full');
        if (v === 1) {
          expect(JSON.stringify(buildWorksheetPages({ ...config!, variantSeed: 1 }, 'full')), e.id).toBe(plain);
          expect(JSON.stringify(pages), e.id).toBe(plain);
        }
        seen.add(hash(pages[0]));
        for (const item of config!.selectedItems) {
          const key = gameKeySection(cfg, item);
          if (item.startsWith('note:') || item.startsWith('book:')) expect(key, item).toBeNull();
          else {
            expect(key?.entries.length, `${item} ${v}`).toBeGreaterThan(0);
            const withKey = buildWorksheetPages({ ...cfg, mathAnswers: true }, 'full');
            expect(texts(withKey[withKey.length - 1]), `${item} ${v}`).toContain('Răspunsuri');
          }
        }
      }
      expect(seen.size, `${e.id} ${level}`).toBe(10);
    }
  }, 120_000);
});

describe('every variant on the paper, in good Romanian, with the pictures of the set', () => {
  it('everything on the A4 page, no texts on each other, ș ț with the comma, no picture a child names otherwise, the same sheet for the same seed', () => {
    for (const item of CLR) {
      for (const v of MORE) {
        const pages = build(item, v);
        const again = build(item, v);
        expect(JSON.stringify(again), `${item} ${v}`).toBe(JSON.stringify(pages));
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (!(p as PageOps & { answerKey?: boolean }).answerKey) expect(textOverlaps(p), `${item} ${v} page ${i}`).toEqual([]);
          for (const t of texts(p)) expect(t, t).not.toMatch(/[şţŞŢ]/);
        });
        // the activity of the pupil's page inside the margins
        expect(opsOutside(pages[0], { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
        if (v > 1) expect([...flagged(pages.flatMap((p) => p.ops))], `${item} ${v}`).toEqual([]);
      }
    }
  }, 120_000);
});

describe('Povestea în imagini', () => {
  it('ten more stories, each with its own title, four different pictures in one order', () => {
    const pool = [...STORIES, ...MORE_STORIES];
    expect(MORE_STORIES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(pool.map((s) => s.titles[0])).size).toBe(pool.length);
    for (const story of MORE_STORIES) {
      expect(story.panels).toHaveLength(4);
      expect(new Set(story.titles).size).toBe(3);
      expect(new Set(story.panels.map((p) => p.caption)).size).toBe(4);
      for (const p of story.panels) {
        expect(p.caption, p.caption).toMatch(/^\p{Lu}.*\.$/u);
        for (const x of p.pics) {
          expect(hasIcon(x.e), x.e).toBe(true);
          expect(FLAGGED.includes(x.e), x.e).toBe(false);
          // nothing under the box for the number, in the top left corner
          expect(x.x - x.s / 2 >= 17 || x.y - x.s / 2 >= 17, `${story.titles[0]} ${x.e}`).toBe(true);
          expect(x.x - x.s / 2 >= -1 && x.x + x.s / 2 <= 101 && x.y - x.s / 2 >= 0 && x.y + x.s / 2 <= 70, `${story.titles[0]} ${x.e}`).toBe(true);
        }
      }
      // the panels are different pictures
      expect(new Set(story.panels.map((p) => JSON.stringify([p.pics, p.extras, p.ground]))).size).toBe(4);
    }
  }, 120_000);

  it('variants 2–10 of every story are ten different stories (the new ones first), in another order, with the key from the same draw', () => {
    for (let s = 1; s <= CLR_SETS.story; s++) {
      const stories = VARIANTS.map((v) => storyOf(s, v));
      expect(new Set(stories).size, `story:${s}`).toBe(10);
      expect(stories[0]).toBe(STORIES[s - 1]);
      for (const story of stories.slice(1)) expect(MORE_STORIES).toContain(story);
      for (const v of MORE) {
        const story = storyOf(s, v);
        const lay = storyLayout(s, FRAME, v);
        lay.order.forEach((k, i) => expect(k, `story:${s} ${v}`).not.toBe(i));
        expect([...lay.titles].sort()).toEqual([0, 1, 2]);
        const key = clrKeySection(`story:${s}`, v)!.entries;
        lay.order.forEach((k, i) => expect(key[i]).toContain(`: ${k + 1} – ${story.panels[k].caption}`));
        expect(key[4]).toBe(`Titlul: „${story.titles[0]}”`);
        const t = texts(build(`story:${s}`, v)[0]);
        for (const title of story.titles) expect(t).toContain(title);
      }
    }
  }, 120_000);
});

describe('Semne și simboluri', () => {
  it('the pools: one meaning for each sign, the class of the set (capitals in clasa pregătitoare), every sign drawable and named in the key', () => {
    for (const s of Object.keys(SIGN_MATCH).map(Number)) {
      const pool = signMatchPool(s);
      expect(pool.length, `sign:${s}`).toBeGreaterThanOrEqual(10);
      expect(new Set(pool.map((x) => x[0])).size).toBe(pool.length);
      expect(new Set(pool.map((x) => x[1])).size).toBe(pool.length);
      for (const [sign, meaning] of pool) {
        expect(drawable(sign), sign).toBe(true);
        if (SIGN_SET_LEVELS[s - 1] === 'CP') expect(meaning, meaning).toBe(meaning.toLocaleUpperCase('ro'));
      }
    }
    for (const s of Object.keys(SIGN_CONTEXT_SETS).map(Number)) {
      const pool = signContextPool(s);
      expect(new Set(pool.map((q) => q.sign)).size, `sign:${s}`).toBeGreaterThanOrEqual(7);
      for (const q of pool) {
        expect(drawable(q.sign), q.sign).toBe(true);
        expect(q.q, q.q).toMatch(/^\p{Lu}.*\?$/u);
        expect(new Set(q.options).size).toBe(3);
        expect(q.answer >= 0 && q.answer < 3).toBe(true);
        for (const o of q.options) expect(o, o).toMatch(/^\p{Lu}.*[.!]$/u);
      }
    }
    expect(Object.keys(SIGN_MATCH_MORE).length + Object.keys(SIGN_CONTEXT_MORE).length).toBe(9);
  }, 120_000);

  it('every variant: six different signs, each meaning once and never on the row of its sign; in clasa a II-a one right answer in each place twice', () => {
    for (let s = 1; s <= CLR_SETS.sign; s++) {
      const sets: string[] = [];
      for (const v of MORE) {
        if (SIGN_MATCH[s]) {
          const set = signMatchOf(s, v);
          sets.push(JSON.stringify(set));
          expect(set).toHaveLength(6);
          expect(new Set(set.map((x) => x[0])).size).toBe(6);
          for (const x of set) expect(signMatchPool(s)).toContainEqual(x);
          // two to four signs that variant 1 does not show
          if (v > 1) expect(set.filter((x) => !SIGN_MATCH[s].includes(x)).length, `sign:${s} ${v}`).toBeGreaterThanOrEqual(2);
          const lay = signMatchLayout(s, FRAME, v);
          lay.order.forEach((k, i) => expect(k).not.toBe(i));
          for (const e of clrKeySection(`sign:${s}`, v)!.entries) expect(e, e).toMatch(/^\p{L}[\p{L} ,]* – \S/u);
          const t = texts(build(`sign:${s}`, v)[0]);
          for (const [, w] of set) expect(t.filter((x) => x === w), w).toHaveLength(1);
        } else {
          const set = signContextOf(s, v);
          sets.push(JSON.stringify(set));
          expect(set).toHaveLength(6);
          expect(new Set(set.map((q) => q.sign)).size).toBe(6);
          expect(set.map((q) => q.answer).sort()).toEqual(v === 1 ? SIGN_CONTEXT_SETS[s].map((q) => q.answer).sort() : [0, 0, 1, 1, 2, 2]);
          for (const q of set) {
            const orig = signContextPool(s).find((x) => x.q === q.q)!;
            expect(q.options[q.answer], q.q).toBe(orig.options[orig.answer]);
            expect([...q.options].sort()).toEqual([...orig.options].sort());
          }
          expect(signContextLayout(FRAME, s, v)).toHaveLength(6);
          expect(clrKeySection(`sign:${s}`, v)!.entries).toEqual(set.map((q) => `${'abc'[q.answer]}) ${q.options[q.answer]}`));
          const t = texts(build(`sign:${s}`, v)[0]);
          for (const q of set) for (const o of q.options) expect(t, o).toContain(o);
          if (v > 1) expect(set.some((q) => q.sign === 'code-fog')).toBe(false);
        }
      }
      expect(new Set(sets.slice(0, 10)).size, `sign:${s}`).toBe(10);
    }
  }, 120_000);
});

describe('Scriu un mesaj (clasa pregătitoare)', () => {
  it('ten other cards for each kind: capitals, a blank to write in, at most three words to choose from with their pictures, everything on the card', () => {
    for (let c = 1; c <= CLR_SETS.note; c++) {
      expect(noteVariantCount(c), `note:${c}`).toBeGreaterThanOrEqual(10);
      const seen = new Set<string>();
      for (const v of MORE) {
        const set = noteOf(c, v);
        seen.add(JSON.stringify(set));
        for (const line of set.lines) for (const p of line) if (typeof p === 'string') expect(p, p).toBe(p.toLocaleUpperCase('ro'));
        expect(set.lines.flat().some((p) => typeof p !== 'string')).toBe(true);
        expect(set.bank.length).toBeLessThanOrEqual(3);
        expect(new Set(set.bank.map((b) => b[1])).size, `note:${c} ${v}`).toBe(set.bank.length);
        for (const [w, e] of set.bank) {
          expect(w, w).toBe(w.toLocaleUpperCase('ro'));
          expect(hasIcon(e), e).toBe(true);
        }
        for (const e of set.pictures) expect(hasIcon(e), e).toBe(true);
        // the instruction and the words to choose from stay legible (no smaller than on the cards of variant 1)
        expect(textRoom(set.instruction, 4.6) * 1.06, set.instruction).toBeLessThan(210);
        for (const [w] of set.bank) expect(textRoom(w, 4.8), w).toBeLessThan(30.5);
        const lay = noteLayout(c, FRAME, v);
        for (const line of lay.lines) {
          const last = line.pieces[line.pieces.length - 1];
          const end = 'text' in last ? last.x + textRoom(last.text, 5.6) : last.x + last.w;
          expect(end, `note:${c} ${v}`).toBeLessThan(lay.card.x + lay.card.w - 4);
        }
        const t = texts(build(`note:${c}`, v)[0]);
        for (const line of set.lines) for (const p of line) if (typeof p === 'string') expect(t).toContain(p);
        for (const [w] of set.bank) expect(t).toContain(w);
        expect(t[0]).toBe(`Scriu un mesaj: ${noteOf(c, 1).title.toLocaleLowerCase('ro')}`);
      }
      expect(seen.size, `note:${c}`).toBe(Math.min(MORE.length, noteVariantCount(c) + 1));
      for (const s of NOTE_SITUATIONS[c]) expect(s.banks[0], s.instruction).not.toEqual(s.banks[1]);
    }
  }, 120_000);
});

describe('Citește mesajul (clasa a II-a)', () => {
  it('every variant: the same form, four questions with one answer among three in different places, the numbers asked in the message, everything printed', () => {
    for (let m = 1; m <= CLR_SETS.msg; m++) {
      const seen = new Set<string>();
      const base = messageOf(m, 1);
      for (const v of [...MORE, 25, 40, 77]) {
        const set = messageOf(m, v);
        seen.add(JSON.stringify(set));
        expect([set.kind, set.title], `msg:${m} ${v}`).toEqual([base.kind, base.title]);
        expect(hasIcon(set.picture), set.picture).toBe(true);
        expect(set.questions).toHaveLength(4);
        const message = set.lines.join(' ');
        for (const q of set.questions) {
          expect(new Set(q.options).size, q.q).toBe(3);
          expect(q.q, q.q).toMatch(/^\p{Lu}.*\?$/u);
          for (const d of q.options[q.answer].match(/\d+/g) ?? []) expect(message, `msg:${m} ${v}: ${d}`).toContain(d);
        }
        if (v > 1) expect(new Set(set.questions.map((q) => q.answer)).size, `msg:${m} ${v}`).toBe(3);
        const t = texts(build(`msg:${m}`, v)[0]);
        for (const q of set.questions) for (const o of q.options) expect(t, o).toContain(o);
        const printed = t.join(' ').replace(/\s+/g, ' ');
        for (const l of set.lines) for (const w of l.split(' ')) expect(printed, `msg:${m} ${v}: ${w}`).toContain(w);
        expect(clrKeySection(`msg:${m}`, v)!.entries).toEqual(set.questions.map((q) => `${'abc'[q.answer]}) ${q.options[q.answer]}`));
        // the questions fit under the message
        expect(messageLayout(m, FRAME, v).questionsTop + 4 * 21, `msg:${m} ${v}`).toBeLessThan(297 - 12 - 20 + 2);
      }
      // the recipes and the timetables are written whole (nine more of each), the other messages are put together
      expect(seen.size, `msg:${m}`).toBeGreaterThanOrEqual(m >= 8 ? 10 : 15);
    }
  }, 120_000);

  it('the generated messages put the right answer in the message and leave the wrong ones out', () => {
    // invitation, note, card, thank-you note, announcement: the right answer is written in the message, the two others are not
    for (const m of [1, 3, 5, 6]) {
      for (const v of Array.from({ length: 40 }, (_, i) => i + 2)) {
        const set = messageOf(m, v);
        const message = set.lines.join(' ');
        for (const q of set.questions) {
          if (/^(Cine a scris|Cui îi scrie|Ce trebuie să facă|Când (o|îl) așteaptă|Pentru ce mulțumește|Ce (cerc )?începe)/.test(q.q)) continue;
          if (!q.q.startsWith('Unde')) expect(message, `${q.q} ${q.options[q.answer]}`).toContain(q.options[q.answer]);
          q.options.forEach((o, k) => {
            if (k !== q.answer && !/^\d|^la ora/.test(o)) expect(message.includes(o), `msg:${m} ${v}: ${q.q} ${o}`).toBe(false);
          });
        }
      }
    }
    for (const r of [...MORE_RECIPES, ...MORE_PROGRAMS]) {
      expect(new Set(r.questions.map((q) => q.answer)).size, r.lines[0]).toBe(3);
      for (const q of r.questions) expect(new Set(q.options).size).toBe(3);
    }
    expect(new Set(MORE_RECIPES.map((r) => r.lines[0])).size).toBe(MORE_RECIPES.length);
    expect(new Set(MORE_PROGRAMS.map((r) => r.lines[0])).size).toBe(MORE_PROGRAMS.length);
  }, 120_000);
});

describe('Unde este ceva scris? (grădiniță)', () => {
  it('every variant: twelve different cards, five or more with writing, the others a picture; the key names them', () => {
    for (let w = 1; w <= CLR_SETS.written; w++) {
      for (const v of MORE) {
        const cards = writtenOf(w, v);
        expect(cards).toHaveLength(12);
        const yes = writtenAnswers(w, v);
        expect(yes.length).toBeGreaterThanOrEqual(5);
        expect(cards.filter((c) => !c.word).every((c) => c.picture)).toBe(true);
        const pics = cards.flatMap((c) => (c.picture ? [c.picture] : []));
        expect(new Set(pics).size, `written:${w} ${v}`).toBe(pics.length);
        for (const e of pics) expect(hasIcon(e), e).toBe(true);
        expect(clrKeySection(`written:${w}`, v)!.entries[0]).toContain(yes.join(', '));
      }
    }
  }, 120_000);
});

describe('Ascultă și răspunde', () => {
  const NEW: [ClrLevel, ListenSet[]][] = [['CP', MORE_LISTEN_CP], ['I', MORE_LISTEN_I], ['II', MORE_LISTEN_II]];

  it('nine more original texts for each class, within the length of the class; the first question asks what the text is about', () => {
    const titles = [...LISTEN_SETS, ...MORE_LISTEN_CP, ...MORE_LISTEN_I, ...MORE_LISTEN_II].map((l) => l.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const [level, sets] of NEW) {
      expect(sets.length).toBeGreaterThanOrEqual(9);
      expect(listenPool(level)).toHaveLength(6 + sets.length);
      for (const set of sets) {
        const count = set.sentences.length;
        expect(count >= { CP: 4, I: 5, II: 6 }[level] && count <= { CP: 5, I: 6, II: 8 }[level], set.title).toBe(true);
        expect(set.sentences.flatMap(words).length, set.title).toBeLessThanOrEqual({ CP: 40, I: 60, II: 110 }[level]);
        for (const s of set.sentences) expect(s, s).toMatch(/^\p{Lu}.*\.$/u);
        expect(set.questions).toHaveLength(level === 'II' ? 5 : 4);
        expect(set.questions[0].q, set.title).toMatch(/^(Despre c(e|ine) este|Care este titlul potrivit)/);
        for (const q of set.questions) {
          expect(q.q, q.q).toMatch(/^\p{Lu}.*\?$/u);
          for (const o of q.options) expect(typeof o === 'string', `${set.title}: ${q.q}`).toBe(level !== 'CP');
          expect(new Set(q.options.map((o) => (typeof o === 'string' ? o : o[0]))).size, q.q).toBe(3);
          expect(new Set(q.options.map((o) => (typeof o === 'string' ? o : o[1]))).size, q.q).toBe(3);
          for (const o of q.options) if (typeof o !== 'string') {
            expect(hasIcon(o[0]), o[0]).toBe(true);
            expect(FLAGGED.includes(o[0]), o[0]).toBe(false);
          }
        }
        expect(new Set(set.questions.map((q) => q.answer)).size, set.title).toBe(3);
        // the title is the answer of „Care este titlul potrivit”
        if (set.questions[0].q.startsWith('Care este titlul')) expect(set.questions[0].options[set.questions[0].answer]).toBe(set.title);
      }
    }
  }, 120_000);

  it('variants 2–10: nine other texts of the same class; the pupil has the pictures or the questions, the adult the text and the answers', () => {
    for (let s = 1; s <= CLR_SETS.listen; s++) {
      const item = `listen:${s}`;
      const level = LISTEN_LEVELS[s - 1];
      const sets = VARIANTS.map((v) => listenOf(s, v));
      expect(new Set(sets).size, item).toBe(10);
      for (const set of sets.slice(1)) expect(NEW.find(([l]) => l === level)![1]).toContain(set);
      for (const v of MORE) {
        const set = listenOf(s, v);
        expect(listenPool(level)).toContain(set);
        const pages = build(item, v, { mathAnswers: false });
        expect(pages).toHaveLength(2);
        const [pupil, adult] = pages.map(texts);
        if (!set.questions[0].q.startsWith('Care este titlul')) expect(pupil).not.toContain(set.title);
        for (const sentence of set.sentences) expect(pupil.join(' ')).not.toContain(sentence);
        expect(adult).toContain(set.title);
        expect(adult.join(' ').replace(/\s+/g, ' ')).toContain(set.sentences.join(' '));
        set.questions.forEach((q, k) => {
          expect(adult).toContain(`${k + 1}. ${q.q}`);
          expect(adult).toContain(`Răspuns: ${listenAnswer(q)}`);
          if (level !== 'CP') for (const o of q.options) expect(pupil).toContain(o as string);
        });
        expect(clrKeySection(item, v)!.entries).toEqual(set.questions.map(listenAnswer));
        expect(clrKeySection(item, v)!.title).toContain(`„${set.title}”`);
        if (level === 'CP') expect(listenPictureLayout(s, FRAME, v)).toHaveLength(4);
      }
    }
  }, 120_000);
});

describe('Fișa cărții, jurnalul de lectură', () => {
  it('the card: the title, two drawings of their own in every variant, a rating (five stars or three faces), a sentence in clasa a II-a', () => {
    for (let b = 1; b <= 6; b++) {
      if (BOOK_FORMS[b - 1] !== 'card') continue;
      const level = BOOK_LEVELS[b - 1];
      const pairs = VARIANTS.map((v) => bookCardOf(b, v).boxes.join(' | '));
      expect(new Set(pairs).size, `book:${b}`).toBe(10);
      for (const v of MORE) {
        const spec = bookCardOf(b, v);
        const p = build(`book:${b}`, v)[0];
        const t = texts(p);
        expect(t[0]).toBe('Fișa cărții');
        expect(t).toContain('Titlul cărții:');
        expect(t.includes('Autorul:')).toBe(level !== 'CP');
        expect(!!spec.sentence).toBe(level === 'II');
        expect(t).toContain(spec.ratingText);
        for (const box of spec.boxes) expect(t).toContain(box);
        const stars = p.ops.filter((o) => o.t === 'polygon' && o.points.length === 10).length;
        const faces = p.ops.filter((o) => o.t === 'circle' && o.stroke === '#1e3a5f' && o.fill === '#ffffff').length;
        expect([stars, faces], `book:${b} ${v}`).toEqual(spec.rating === 'stars' ? [5, 0] : [0, 3]);
        for (const box of bookCardLayout(b, FRAME, v).boxes) expect(box.h, `book:${b} ${v}`).toBeGreaterThan(60);
      }
    }
  }, 120_000);

  it('the reading log: another column to fill and another rating in every variant, three faces or three stars on every row', () => {
    for (let b = 1; b <= 6; b++) {
      if (BOOK_FORMS[b - 1] !== 'log') continue;
      const kinds = VARIANTS.map((v) => JSON.stringify([bookLogOf(b, v).columns, bookLogOf(b, v).rating]));
      expect(new Set(kinds).size, `book:${b}`).toBe(10);
      for (const v of MORE) {
        const spec = bookLogOf(b, v);
        const p = build(`book:${b}`, v)[0];
        const t = texts(p);
        expect(t[0]).toBe('Jurnalul meu de lectură');
        for (const [title] of spec.columns) expect(t).toContain(title);
        expect(spec.columns.reduce((a, c) => a + c[1], 0)).toBeCloseTo(1);
        const stars = p.ops.filter((o) => o.t === 'polygon' && o.points.length === 10).length;
        const faces = p.ops.filter((o) => o.t === 'circle' && o.stroke === '#1e3a5f' && o.fill === '#ffffff').length;
        expect([stars, faces], `book:${b} ${v}`).toEqual(spec.rating === 'stars' ? [3 * spec.rows, 0] : [0, 3 * spec.rows]);
      }
    }
  }, 120_000);
});
