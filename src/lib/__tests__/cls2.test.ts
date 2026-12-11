import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { liveCatalog } from '@/lib/catalog/count';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM, M } from '@/lib/worksheet/page-kit';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { isR34Item } from '@/lib/worksheet/r34';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { isReadingItem } from '@/lib/worksheet/reading';
import { isClrItem } from '@/lib/worksheet/clr';
import { CLS2_SETS, cls2Items, cls2KindOf, isCls2Item, isFreeCls2Item } from '@/lib/worksheet/cls2-sets';
import { cls2Sheet, SYL_WORDS, WRITING_STORIES, type Cls2Block } from '@/lib/worksheet/cls2-data';
import { MIN_FILL_ROWS, cls2BlockHeight, cls2Pages, cls2ShortLabel, isTask } from '@/lib/worksheet/cls2-pages';
import { DIALOGUES, INFOS, LITERARY, NARRATIVES, NONLITERARY, POEMS, RHYME_PAIRS, lineMarks, plainLine } from '@/lib/worksheet/cls2-texts';
import {
  ACTIONS, AGREEMENT, BOOKS, CAPITALS, COMPARISONS, DESC_ANIMALS, DESC_OBJECTS, DESC_PEOPLE, DESC_SEASONS, DIALOGUE_FRAMES, DICTIONARY, MESSAGES2,
  ORDER_WORDS, PLURALS, PLURAL_SENTENCES, POLITE, QUESTION_THEMES, SAME_FIRST, SE_VERBS, SENTENCE_KINDS, SHORT_TEXTS, STORY_STARTS, TRAITS, roCompare,
} from '@/lib/worksheet/cls2-words';
import { opsOutside } from './bounds';

/**
 * Lot 5, the clasa a II-a sheets of „Comunicare în limba română” (cls2-sets.ts, cls2-texts.ts, cls2-words.ts, cls2-data.ts,
 * cls2-pages.ts): registration everywhere, ten different sheets for every item with their answers, the pages on the paper
 * with room to write, and the pools checked one by one (the texts, the poems, the dialogues, the word lists).
 */

const ITEMS = cls2Items();
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'II', ...(v > 1 ? { variantSeed: v } : {}) }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const key = (item: string, v: number) => gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item);
const words = (s: string) => s.split(/\s+/).filter((w) => /[a-zăâîșțA-ZĂÂÎȘȚ0-9]/.test(w)).length;
/** The sheets with nothing to check (a composition, a description, a copy): no answers page. */
const NO_KEY = new Set(['c2comp:1', 'c2comp:4', 'c2comp:5', 'c2desc:1', 'c2desc:2', 'c2desc:3', 'c2desc:4']);

const CODES: Record<string, string[]> = {
  c2txt: ['3.2'], c2scr: ['4.2'], 'c2scr:7': ['2.3'], 'c2comp:1': ['4.1'], c2comp: ['4.2'], c2desc: ['4.2'], c2sil: ['1.3'],
  'c2gram:7': ['4.2'], c2gram: [], c2dic: [], c2punct: ['4.2'], 'c2punct:3': ['4.1'], c2carte: ['3.4'],
};
const CHAPTER: Record<string, string> = {
  c2txt: 'Citire', c2scr: 'Povestea, semne și mesaje', c2comp: 'Scriere', c2desc: 'Scriere', c2gram: 'Vocabular', c2sil: 'Silabe',
  c2dic: 'Vocabular', c2carte: 'Ascultare și lectură', c2punct: 'Ortografie și punctuație',
};

describe('the items', () => {
  it('keys of their own, kept by the store, drawn, labelled, with variants; the free plan: the first set of each kind', () => {
    expect(ITEMS.length).toBe(Object.values(CLS2_SETS).reduce((a, b) => a + b, 0));
    for (const item of ITEMS) {
      expect(isCls2Item(item)).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/^.+ \(clasa a II-a\)$/);
      expect(cls2ShortLabel(item)).toMatch(/^II: /);
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(item.endsWith(':1'));
      expect(isFreeCls2Item(item)).toBe(item.endsWith(':1'));
      expect(isItemAllowed(item, 'games', 'full'), item).toBe(true);
      for (const other of [isCls1Item, isR34Item, isOrtItem, isReadingItem, isClrItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['c2txt:0', 'c2txt:8', 'c2carte:2', 'c2sil:3', 'c2txt', 'c2txt:1:2', 'txt:1']) expect(isCls2Item(bad), bad).toBe(false);
  });

  it('the codes of clasa a II-a, in no other class', () => {
    for (const item of ITEMS) {
      const codes = CODES[item] ?? CODES[cls2KindOf(item)!];
      expect(sheetCompetences(games([item]), 'II').map((r) => `${r.programme} ${r.code}`), item).toEqual(codes.map((c) => `clr-p-ii ${c}`));
      for (const other of ['CP', 'I'] as const) expect(sheetCompetences(games([item]), other), `${item} ${other}`).toEqual([]);
    }
  });

  it('in the catalogue, in clasa a II-a, each in its chapter', () => {
    const entries = liveCatalog().filter((e) => e.item && isCls2Item(e.item.split(':').slice(1).join(':')));
    expect(entries.length).toBe(ITEMS.length);
    for (const e of entries) {
      expect(e.levels, e.id).toEqual(['II']);
      expect(chapterOf(e), e.id).toBe(CHAPTER[cls2KindOf(e.item!.split(':').slice(1).join(':'))!]);
    }
  }, 120_000);
});

describe('ten different sheets, each with its answers', () => {
  it.each(ITEMS)('%s: variants 1–10 give 10 different first pages, variant 1 is the default, answers each time', (item) => {
    const firsts = V10.map((v) => build(item, v));
    expect(new Set(firsts.map((p) => hash(p[0]))).size).toBe(10);
    const plain = buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'II' }), 'full');
    expect(hash(plain[0])).toBe(hash(firsts[0][0]));
    for (const v of V10) {
      const k = key(item, v);
      if (NO_KEY.has(item)) expect(k).toBeNull();
      else expect(k!.entries.length, `${item} ${v}`).toBeGreaterThan(0);
    }
  });
});

describe('what is printed', () => {
  it.each(ITEMS)('%s: on the paper, every page fits, room to write, ș ț with the comma, no restaurant themes', (item) => {
    for (const v of V10) {
      const pages = withVariant(v, () => cls2Pages(item));
      // at most three pages for the pupil (the dictation adds the teacher's)
      expect(pages.filter((p) => !p.teacher).length, `${item} ${v}`).toBeLessThanOrEqual(2);
      for (const p of pages) {
        const top = (p.help ? M + 39 : M + 34) + 1;
        const used = p.blocks.reduce((s, b) => s + cls2BlockHeight(b, 186), 0) + 5 * (p.blocks.length - 1);
        expect(used, `${item} ${v} ${p.title}`).toBeLessThanOrEqual(BOTTOM - top);
        for (const b of p.blocks) if (b.t === 'write' && b.rows === 'fill') expect(MIN_FILL_ROWS).toBeGreaterThanOrEqual(5);
      }
      for (const [i, page] of build(item, v).entries()) {
        expect(opsOutside(page, { minX: 5, minY: 5, maxX: page.width - 5, maxY: page.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
        const all = texts(page).join(' ');
        expect(all).not.toMatch(/[şţŞŢ]/);
        expect(all.toLocaleLowerCase('ro')).not.toMatch(/restaurant|hotel|ospătar|chelner|bucătar|meniu|\biteme\b/);
      }
    }
  });

  it('the tasks are numbered 1, 2, 3 … across the pages of a sheet', () => {
    for (const item of ITEMS) {
      const nums = cls2Pages(item).filter((p) => !p.teacher).flatMap((p) => p.blocks.filter(isTask).map((b) => Number((b as { heading: string }).heading.split('.')[0])));
      expect(nums, item).toEqual(nums.map((_, i) => i + 1));
    }
  });
});

describe('the answers of every variant, checked again', () => {
  const blocksOf = (item: string, v: number): Cls2Block[] => cls2Sheet(item, v).pages.flatMap((p) => p.blocks);

  it('the order tasks: the numbers put the shown words in alphabetical order', () => {
    for (const v of V10) for (const b of blocksOf('c2dic:1', v)) {
      if (b.t !== 'order') continue;
      const back = b.items.map((w, i) => [b.answer[i], w] as const).sort((x, y) => x[0] - y[0]).map(([, w]) => w);
      expect(back).toEqual([...b.items].sort(roCompare));
    }
  });

  it('the syllables: split and counted as written by hand in phonology.ts', () => {
    const SYL = new Map(PHONO_WORDS.map((w) => [w.word, w.syllables]));
    for (const w of SYL_WORDS) expect(w.syllables.join('')).toBe(w.word);
    for (const v of V10) for (const b of blocksOf('c2sil:1', v)) {
      if (b.t !== 'fill') continue;
      for (const f of b.items) {
        const word = f.text.split(':')[0];
        expect(f.answers).toEqual([SYL.get(word)!.join('-'), String(SYL.get(word)!.length)]);
      }
    }
    for (const v of V10) for (const b of blocksOf('c2sil:2', v)) {
      if (b.t === 'table') b.answers.forEach((col, k) => col.forEach((w) => expect(SYL.get(w)!.length, w).toBe(k + 1)));
      if (b.t === 'choice') for (const c of b.items) {
        const counts = c.options.map((o) => SYL.get(o)!.length);
        const odd = counts.filter((n) => counts.filter((x) => x === n).length === 1);
        expect(odd.length).toBe(1);
        expect(counts[c.answer]).toBe(odd[0]);
      }
    }
  });

  it('the dialogue marks: the boxes and their marks are those of the dialogue', () => {
    for (const v of V10) {
      const fill = blocksOf('c2punct:1', v).find((b) => b.t === 'fill') as Extract<Cls2Block, { t: 'fill' }>;
      const d = DIALOGUES.find((x) => x.lines.length === fill.items.length && x.lines.every((l, i) => l.t.replace(/\[[^\]]+\]/g, '{}') === fill.items[i].text))!;
      expect(d).toBeDefined();
      fill.items.forEach((f, i) => expect(f.answers).toEqual(lineMarks(d.lines[i].t)));
    }
  });

  it('the table of contents: pages that grow, the answers read from the table', () => {
    for (const v of V10) {
      const bs = blocksOf('c2carte:1', v);
      const toc = bs.find((b) => b.t === 'toc') as Extract<Cls2Block, { t: 'toc' }>;
      const pages = toc.lines.map(([, p]) => p);
      expect(pages).toEqual([...pages].sort((a, b) => a - b));
      const fill = bs.find((b) => b.t === 'fill') as Extract<Cls2Block, { t: 'fill' }>;
      const answers = fill.items.map((f) => f.answers[0]);
      expect(answers[0]).toBe(String(toc.lines.length));
      expect(answers[4]).toBe(String(pages[1] - pages[0]));
      expect(answers[2]).not.toBe(answers[3]);
    }
  });

  it('the dictionary: the next word, the place of a new word', () => {
    for (const v of V10) {
      const bs = blocksOf('c2dic:2', v);
      const page = (bs.find((b) => b.t === 'dict') as Extract<Cls2Block, { t: 'dict' }>).entries.map(([w]) => w);
      for (const b of bs) if (b.t === 'fill' && b.items[0].answers.length === 2) {
        const [after, before] = b.items[0].answers;
        expect(page.indexOf(before)).toBe(page.indexOf(after) + 1);
      }
    }
  });
});

describe('the pools', () => {
  const NAMES_RX = /^[A-ZĂÂÎȘȚ]/;
  it('narrative texts: 12, 80–125 words, three fragments, dialogue, every answer from the text', () => {
    expect(NARRATIVES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(NARRATIVES.map((t) => t.title)).size).toBe(NARRATIVES.length);
    for (const t of NARRATIVES) {
      const all = t.paragraphs.join(' ');
      expect(words(all), t.title).toBeGreaterThanOrEqual(80);
      expect(words(all), t.title).toBeLessThanOrEqual(125);
      expect(t.frags[0]).toBe(0);
      expect(t.frags[1]).toBeGreaterThan(t.frags[0]);
      expect(t.frags[2]).toBeGreaterThan(t.frags[1]);
      expect(t.frags[2]).toBeLessThan(t.paragraphs.length);
      expect(t.paragraphs.filter((p) => p.startsWith('— ')).length, t.title).toBeGreaterThanOrEqual(2);
      expect(all).toContain(t.find.a);
      t.kinds.forEach((s, i) => {
        expect(all, s).toContain(s);
        expect(s.endsWith(['.', '?', '!'][i]), s).toBe(true);
      });
      for (const l of t.lines) expect(all).toContain(l.line);
      for (const [w] of [...t.syn, ...t.ant]) expect(all.toLocaleLowerCase('ro'), `${t.title}: ${w}`).toContain(w.toLocaleLowerCase('ro'));
      expect(all.toLocaleLowerCase('ro'), t.meaning.word).toContain(t.meaning.word.slice(0, -1));
      expect(t.tf.filter(([, a]) => a).length).toBe(2);
      expect(t.tf.length).toBe(4);
      expect(new Set(t.titles).size).toBe(3);
      for (const c of t.chars) expect(c.trait).not.toBe(c.not);
    }
  });

  it('informative texts, literary and non-literary fragments', () => {
    expect(INFOS.length).toBeGreaterThanOrEqual(10);
    for (const t of INFOS) {
      const all = t.paragraphs.join(' ');
      expect(words(all), t.title).toBeGreaterThanOrEqual(50);
      expect(words(all), t.title).toBeLessThanOrEqual(110);
      expect(all).toContain(t.find.a);
      for (const [g, w] of t.gaps) {
        expect(g).toContain('{_}');
        expect(all, g).toContain(w);
      }
      expect(t.tf.filter(([, a]) => a).length).toBe(2);
    }
    expect(LITERARY.length).toBeGreaterThanOrEqual(10);
    expect(NONLITERARY.length).toBeGreaterThanOrEqual(10);
  });

  it('poems: ten, two stanzas of four lines, the rhymes at the end of lines 2 and 4', () => {
    expect(POEMS.length).toBeGreaterThanOrEqual(10);
    const last = (line: string) => line.replace(/[.,:;!?”„]/g, '').trim().split(/\s+/).pop()!;
    for (const p of POEMS) {
      expect(p.stanzas.length).toBe(2);
      p.stanzas.forEach((st, k) => {
        expect(st.length).toBe(4);
        expect([last(st[1]), last(st[3])], p.title).toEqual(p.rhymes[k]);
        expect(st.every((l) => NAMES_RX.test(l) || l.startsWith('„')), p.title).toBe(true);
      });
      const all = p.stanzas.flat().join(' ').toLocaleLowerCase('ro');
      for (const [w, t] of p.traits) {
        expect(all, w).toContain(w.toLocaleLowerCase('ro'));
        expect(all, t).toContain(t);
      }
    }
    for (const [a, b] of RHYME_PAIRS) expect(a.slice(-2), `${a} ${b}`).toBe(b.slice(-2));
  });

  it('dialogues: ten, brackets closed, every line of a speaker starts with the dash', () => {
    expect(DIALOGUES.length).toBeGreaterThanOrEqual(10);
    for (const d of DIALOGUES) {
      for (const l of d.lines) {
        expect(plainLine(l.t)).not.toMatch(/[[\]]/);
        expect(lineMarks(l.t).every((m) => ['.', '?', '!', ',', ':', '—'].includes(m)), l.t).toBe(true);
        if (l.s) {
          expect(l.t.startsWith('[—] '), l.t).toBe(true);
          expect(d.speakers).toContain(l.s);
        } else expect(l.t.endsWith('[:]'), l.t).toBe(true);
      }
    }
    expect(DIALOGUE_FRAMES.length).toBeGreaterThanOrEqual(10);
    for (const f of DIALOGUE_FRAMES) expect(f.lines.filter(([, l]) => l === null).length).toBe(f.examples.length);
    expect(POLITE.length).toBeGreaterThanOrEqual(10);
  });

  it('messages, themes, stories, short texts: enough for ten variants', () => {
    for (const m of MESSAGES2) {
      expect(m.models.length * m.situations.length, m.title).toBeGreaterThanOrEqual(25);
      for (const md of m.models) expect(md.length, m.title).toBe(m.parts.length);
      for (const s of m.situations) expect(s.example.length, m.title).toBe(m.fields.length > m.parts.length ? m.parts.length : s.example.length);
    }
    for (const pool of [QUESTION_THEMES, STORY_STARTS, DESC_OBJECTS, DESC_ANIMALS, DESC_SEASONS, DESC_PEOPLE, SHORT_TEXTS, WRITING_STORIES]) expect(pool.length).toBeGreaterThanOrEqual(10);
    // dictations of clasa a II-a: at most 40 words (the programme)
    for (const t of SHORT_TEXTS) expect(words(t.text), t.title).toBeLessThanOrEqual(40);
    for (const s of WRITING_STORIES) expect(s.panels.length).toBe(4);
    expect(BOOKS.every((b) => b.stories.length >= 6)).toBe(true);
  });

  it('word lists: one – many, the right forms, comparisons, the kinds of sentences, s-a / s-au', () => {
    expect(new Set(PLURALS.map(([a]) => a)).size).toBe(PLURALS.length);
    for (const [a, b] of PLURALS) {
      expect(a).toMatch(/^(un|o) /);
      expect(b).toMatch(/^(doi|două) /);
    }
    for (const [a, b] of PLURAL_SENTENCES) expect(a.split(' ').length).toBe(b.split(' ').length);
    for (const [t, good, bad] of AGREEMENT) {
      expect(t).toContain('{}');
      expect(good).not.toBe(bad);
    }
    for (const t of TRAITS) expect(t.good).not.toContain(t.bad);
    expect(new Set(COMPARISONS.map(([, b]) => b)).size).toBe(COMPARISONS.length);
    for (const [t, a] of ACTIONS) expect(t, a).toContain('{_}');
    for (const m of ['.', '?', '!'] as const) for (const s of SENTENCE_KINDS[m]) expect(s, s).not.toMatch(/[.?!]$/);
    for (const s of SENTENCE_KINDS['?']) expect(s).toMatch(/^(Unde|Cine|Când|Câte|De ce|Ce|Cum)\b/);
    for (const v of SE_VERBS) {
      expect(v[2]).toMatch(/^se /);
      expect(v[3]).toMatch(/^se /);
    }
    for (const s of CAPITALS) expect(s).toMatch(/^[A-ZĂÂÎȘȚ].*[.?!]$/);
  });

  it('alphabetical order: the dictionary sorted, the groups of one first letter with different second letters', () => {
    expect(DICTIONARY.map(([w]) => w)).toEqual([...DICTIONARY.map(([w]) => w)].sort(roCompare));
    for (const g of SAME_FIRST) {
      expect(new Set(g.map((w) => w[0])).size, g.join()).toBe(1);
      expect(new Set(g.map((w) => [...w][1])).size, g.join()).toBe(g.length);
    }
    expect(new Set(ORDER_WORDS.map((w) => [...w][0])).size).toBe(ORDER_WORDS.length);
    expect(roCompare('țară', 'uliță')).toBeLessThan(0);
    expect(roCompare('șopron', 'stup')).toBeGreaterThan(0);
    expect(roCompare('ăla', 'ac')).toBeGreaterThan(0);
  });
});
