import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { liveCatalog } from '@/lib/catalog/count';
import { chapterOf } from '@/lib/catalog/chapters';
import { LETTER_ORDER_CLASA_I } from '@/lib/calendar';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM } from '@/lib/worksheet/page-kit';
import { ALPHABETS } from '@/lib/glyphs/data';
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { cls1Sheet, BANNED_WORDS, type Cls1Task } from '@/lib/worksheet/cls1-data';
import { letterTestData } from '@/lib/worksheet/letter-test';
import { lessonSyllables } from '@/lib/worksheet/lesson-text';
import { READING_LEVELS } from '@/lib/worksheet/reading';
import { copySet, fillSentences, gapWordsOf, matchWords, orderSentences } from '@/lib/worksheet/reading-variants';
import {
  GROUP_UNITS, LETTER_ORDER_CLASA_I_EDU, LETTER_ORDER_CLASA_I_PLAN, TAUGHT_ORDERS, cleanTaughtUpTo, currentTaught, hasUnit, isTaughtText, taughtOf, taughtOk,
  taughtUnits, withTaught, wordUnits, type Taught, type TaughtOrder,
} from '@/lib/worksheet/taught';
import { honoursTaught, taughtScope } from '@/lib/worksheet/taught-scope';
import { CITLIT_UNITS, CLS1B_SETS, cls1bItems, cls1bKindOf, isCls1bItem, isFreeCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { ALL_SENTENCES, SPLIT_WORDS, citlitSyllables, citlitWords, cls1bSheet, cleanWord, schemeOfWord, type Cls1bTask } from '@/lib/worksheet/cls1b-data';
import { cls1bLayout, cls1bShortLabel } from '@/lib/worksheet/cls1b-pages';
import { READ_NAMES, READ_SENTENCES, READ_WORDS } from '@/lib/worksheet/cls1b-words';
import {
  BOOKS, DIALOGUES, DIMINUTIVES, FIRST_DROP, FIRST_SWAP, KINDS_OF_THINGS, PICK_BD, PICK_I, PICK_SS, PICK_TT, PICTURE_SENTENCES, PICTURE_WORDS, PLURALS,
  PROJECT_GROUPS, QUALITY_ROWS, QUALITY_SETS, RIDDLES, SAME_FORM, SURVEYS, SYLLABLE_ADD, THEMES, TITLED_TEXTS, VERBS, WRITINGS,
} from '@/lib/worksheet/cls1b-content';
import { opsOutside } from './bounds';

/**
 * Lot 5, clasa I, Comunicare: „doar literele învățate” (taught.ts) — the units of a word, the two orders, the setting kept
 * by the store, and, for every letter of both orders, every word, syllable and sentence the honouring sheets print made
 * only of the letters taught; the new sheets (cls1b-*): registration, codes, chapters, ten different sheets, page bounds,
 * the content lists checked again.
 */

const ITEMS = cls1bItems();
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const VOW = [...'aăâeiîou'];
const ORDERS: TaughtOrder[] = ['edu', 'plan'];
const taughtAt = (order: TaughtOrder, upTo: string): Taught => ({ order, upTo, units: taughtUnits(order, upTo)! });

// ───────────────────────── taught.ts ─────────────────────────

describe('the units of a word', () => {
  it('letters, and the groups as one unit each', () => {
    expect(wordUnits('ceapă')).toEqual(['ce', 'a', 'p', 'ă']);
    expect(wordUnits('ochi')).toEqual(['o', 'chi']);
    expect(wordUnits('Ghiocel')).toEqual(['ghi', 'o', 'ce', 'l']);
    expect(wordUnits('gheață')).toEqual(['ghe', 'a', 'ț', 'ă']);
    expect(wordUnits('cioară')).toEqual(['ci', 'o', 'a', 'r', 'ă']);
    expect(wordUnits('geantă')).toEqual(['ge', 'a', 'n', 't', 'ă']);
    expect(wordUnits('ureche')).toEqual(['u', 'r', 'e', 'che']);
    expect(wordUnits('cal, mac!')).toEqual(['c', 'a', 'l', 'm', 'a', 'c']);
    expect(wordUnits('şoş ţoţ')).toEqual(['ș', 'o', 'ș', 'ț', 'o', 'ț']);
    expect(hasUnit('cer', 'ce')).toBe(true);
    expect(hasUnit('cer', 'c')).toBe(false);
    expect(hasUnit('cer', 'e')).toBe(false);
  });

  it('a word with „ce” needs the group, not only c and e', () => {
    const l = taughtUnits('edu', 'l')!;
    expect(l.has('c') && l.has('e')).toBe(true);
    expect(isTaughtText('cer', l)).toBe(false);
    expect(isTaughtText('rac', l)).toBe(true);
    expect(isTaughtText('cer', taughtUnits('edu', 'ce')!)).toBe(true);
    expect(isTaughtText('ochi', taughtUnits('edu', 'che')!)).toBe(false);
    expect(isTaughtText('ochi', taughtUnits('edu', 'chi')!)).toBe(true);
    expect(isTaughtText('Ana are mere.', taughtUnits('edu', 'r')!)).toBe(true);
    expect(isTaughtText('Ana are mere.', taughtUnits('edu', 'e')!)).toBe(false);
  });

  it('the two orders: every letter and group once; the plan order is the calendar’s', () => {
    for (const o of ORDERS) {
      const list = TAUGHT_ORDERS[o];
      expect(new Set(list).size).toBe(list.length);
      expect(list.filter((u) => u.length === 1).sort()).toEqual(ALPHABETS.ro.map((l) => l.toLocaleLowerCase('ro')).sort());
      expect(list.filter((u) => u.length > 1).sort()).toEqual([...GROUP_UNITS].sort());
      // a group comes after the letters it is written with
      for (const g of GROUP_UNITS) for (const ch of g) expect(list.indexOf(ch), `${o} ${g}`).toBeLessThan(list.indexOf(g));
    }
    expect(LETTER_ORDER_CLASA_I_PLAN).toEqual(LETTER_ORDER_CLASA_I.map((u) => u.toLocaleLowerCase('ro')));
    expect(LETTER_ORDER_CLASA_I_EDU.slice(0, 12)).toEqual(['a', 'm', 'u', 'n', 'i', 'e', 'r', 'o', 'c', 'ă', 'l', 'ce']);
  });

  it('the setting: kept by the store only when it is a unit of its order; the build sets it', () => {
    expect(cleanTaughtUpTo('ce', undefined)).toBe('ce');
    expect(cleanTaughtUpTo('C', undefined)).toBeUndefined();
    expect(cleanTaughtUpTo('<b>', 'plan')).toBeUndefined();
    expect(sanitizeConfig(games(['read:fill:1'], { taughtUpTo: 'r' })).taughtUpTo).toBe('r');
    expect(sanitizeConfig(games(['read:fill:1'], { taughtUpTo: 'r', taughtOrder: 'plan' })).taughtOrder).toBe('plan');
    expect(sanitizeConfig({ ...games(['read:fill:1']), taughtUpTo: 42, taughtOrder: 'x' })).not.toHaveProperty('taughtUpTo');
    expect(sanitizeConfig({ ...games(['read:fill:1']), taughtOrder: 'x' })).not.toHaveProperty('taughtOrder');
    expect(sanitizeConfig(games(['read:fill:1']))).not.toHaveProperty('taughtUpTo');
    expect(taughtOf({ taughtUpTo: 'zz' })).toBeNull();
    expect(taughtOf({ taughtUpTo: 'r' })!.units.size).toBe(7);
    expect(taughtOf({ taughtUpTo: 'r', taughtOrder: 'plan' })!.units.size).toBe(6);
    expect(currentTaught()).toBeNull();
    expect(taughtOk('ceai')).toBe(true);
    withTaught(taughtAt('edu', 'l'), () => expect(taughtOk('ceai')).toBe(false));
    expect(currentTaught()).toBeNull();
  });

  it('which sheets keep to it', () => {
    expect(taughtScope({ category: 'letters', lesson: { counts: { letter: 1, syll: 1, words: 1, sentence: 1 } }, selectedItems: ['M'] })).toBe('all');
    expect(taughtScope({ category: 'letters', selectedItems: ['M'] })).toBeNull();
    expect(taughtScope({ category: 'games', selectedItems: ['read:fill:1'] })).toBe('all');
    expect(taughtScope({ category: 'games', selectedItems: ['read:fill:4'] })).toBeNull();
    expect(taughtScope({ category: 'games', selectedItems: ['read:text:1'] })).toBeNull();
    expect(taughtScope({ category: 'games', selectedItems: ['citlit:r'] })).toBe('order');
    expect(taughtScope({ category: 'games', selectedItems: ['dictat:1'] })).toBe('all');
    expect(taughtScope({ category: 'games', selectedItems: ['locsun:M'] })).toBeNull();
  });
});

// ───────────────────────── every word printed, only of the letters taught ─────────────────────────

/** The words, syllables and sentences a task prints for the child to read or write (not the headings). */
function printed(task: Cls1Task | Cls1bTask): string[] {
  switch (task.t) {
    case 'gapsyl': return task.cards.flatMap((c) => [...c.syllables, ...(c.options ?? [])]);
    case 'boxes': return task.cards.map((c) => c.word);
    case 'wsplit': return task.rows.map((r) => r.word);
    case 'pair': return task.rows.flatMap((r) => r.options);
    case 'count': return task.items.map((i) => i.sentence);
    case 'scheme': return task.sentences;
    case 'glued': return task.items.map((i) => i.sentence);
    case 'order': return task.items.flatMap((i) => [...i.cards, i.sentence]);
    case 'letters': return task.words.map((w) => w.word);
    case 'case': return task.items.map((i) => i.text);
    case 'dict': return task.text;
    case 'sylpick': return task.cards.flatMap((c) => [c.word, ...c.chips]);
    case 'piccards': return task.mode === 'pos' ? task.cards.map((c) => c.syllables[c.target!]) : [];
    case 'join': return [...task.left, ...task.right].flatMap((s) => (s.text ? [s.text] : []));
    case 'picsent': return task.items.map((i) => `${i.before} ${i.word} ${i.after}`);
    case 'chips': return task.rows.flat();
    case 'readcols': return task.items.flatMap((i) => [i.split, i.whole]);
    case 'lines': return task.lines;
    default: return [];
  }
}

const HONOURING_CLS1 = ['litcuv:M', 'litcuv:R', 'litcuv:C', 'silab:1', 'silab:2', 'scrimg:1', 'scrimg:2', 'asem:1', 'propoz:1', 'propoz:2', 'propoz:3'];
const HONOURING_CLS1B = ITEMS.filter((i) => honoursTaught({ category: 'games' }, i));
const READ_I = (kind: 'match' | 'gap' | 'fill' | 'order' | 'copy') => READING_LEVELS[kind].map((l, i) => [l, i + 1] as const).filter(([l]) => l === 'I').map(([, n]) => n);

describe('doar literele învățate: every word of every letter of both orders', () => {
  it.each(ORDERS)('%s: the sheets of the fourth and fifth lot, the reading sets of clasa I, the letter test', (order) => {
    for (const upTo of TAUGHT_ORDERS[order]) {
      const t = taughtAt(order, upTo);
      const ok = (s: string, where: string) => expect(isTaughtText(s, t.units), `${order} ${upTo} ${where}: ${s}`).toBe(true);
      withTaught(t, () => {
        for (const v of [1, 2, 5]) {
          for (const item of HONOURING_CLS1) for (const task of cls1Sheet(item, v).tasks) for (const s of printed(task)) ok(s, item);
          for (const item of HONOURING_CLS1B) for (const task of cls1bSheet(item, v).tasks) for (const s of printed(task)) ok(s, item);
          for (const n of READ_I('match')) for (const w of matchWords(n, v)) ok(w, `match:${n}`);
          for (const n of READ_I('gap')) for (const g of gapWordsOf(n, v)) [g.word, ...g.others].forEach((s) => ok(s, `gap:${n}`));
          for (const n of READ_I('fill')) for (const f of fillSentences(n, v)) [f.text.replace(/_+/g, ' '), f.answer, ...f.others].forEach((s) => ok(s, `fill:${n}`));
          for (const n of READ_I('order')) for (const s of orderSentences(n, v)) ok(s, `order:${n}`);
          for (const n of READ_I('copy')) for (const s of copySet(n, v)) ok(s, `copy:${n}`);
        }
        for (const item of ['A', 'M', 'R', 'C', 'L', 'S', 'ce', 'chi', 'ghe']) {
          for (const v of [1, 2, 3]) {
            const d = letterTestData(item, v, taughtOk);
            if (d) [...d.copySyllables, ...d.copyWords, ...d.readSyllables, ...d.readWords].forEach((s) => ok(s, `test ${item}`));
          }
          for (const s of lessonSyllables(item).filter(taughtOk)) ok(s, `lesson ${item}`);
        }
      });
    }
  }, 300_000);

  it('the sheets built with the setting: the reading sheets of clasa I have words once enough letters are taught, and are unchanged without it', () => {
    const at = (item: string, upTo?: string) => buildWorksheetPages(games([item], upTo ? { taughtUpTo: upTo } : {}), 'full');
    for (const item of ['read:fill:1', 'read:match:4', 'read:gap:3', 'read:order:1', 'read:copy:3', 'silab:1', 'asem:1', 'dictat:1', 'propimg:1']) {
      for (const upTo of ['n', 'r', 'l', 'ce', 's', 'ghi']) expect(() => at(item, upTo), `${item} ${upTo}`).not.toThrow();
      expect(hash(at(item)[0])).toBe(hash(buildWorksheetPages(games([item]), 'full')[0]));
    }
    // by the end of the year, nothing is left out
    withTaught(taughtAt('edu', 'y'), () => {
      expect(matchWords(4, 1).length).toBe(6);
      expect(fillSentences(1, 1).length).toBe(6);
    });
    // halfway, the sheets still have items
    withTaught(taughtAt('edu', 's'), () => {
      expect(gapWordsOf(3, 1).length).toBeGreaterThan(0);
      expect(cls1bSheet('dictat:1', 1).tasks.flatMap(printed).length).toBeGreaterThanOrEqual(8);
    });
  });
});

// ───────────────────────── the new sheets ─────────────────────────

const CODES: Record<string, string[]> = {
  citlit: ['3.1'], dictat: ['1.3', '4.1'], 'tipmana:1': ['3.1', '4.1'], 'tipmana:2': ['4.1'], schema: ['1.3'], silcol: ['1.3'], compl: ['3.1', '4.1'],
  transf: [], 'insus:1': [], 'insus:2': ['3.1'], omon: [], intrus: ['3.1'], joccuv: ['1.3'], 'propimg:1': ['3.1'], 'propimg:2': ['3.1', '4.1'],
  'raspuns:1': ['3.2', '4.2'], 'raspuns:2': ['3.2', '4.2'], 'raspuns:3': ['3.2'], compun: ['4.2'], alineat: ['3.1', '4.1'], dialog: ['2.3', '4.2'],
  scrisf: ['4.2'], cpart: ['3.4'], sondaj: ['2.2'], proiect: ['4.2', '4.3'],
};
const CHAPTER: Record<string, string> = {
  citlit: 'Citire', dictat: 'Scriere', tipmana: 'Litere de tipar și de mână', schema: 'Silabe', silcol: 'Silabe', compl: 'Ortografie și punctuație',
  transf: 'Vocabular', insus: 'Vocabular', omon: 'Vocabular', intrus: 'Vocabular', joccuv: 'Vocabular', propimg: 'Citire', raspuns: 'Ascultare și lectură',
  compun: 'Scriere', alineat: 'Scriere', dialog: 'Povestea, semne și mesaje', scrisf: 'Povestea, semne și mesaje', cpart: 'Ascultare și lectură',
  sondaj: 'Povestea, semne și mesaje', proiect: 'Povestea, semne și mesaje',
};

describe('the items', () => {
  it('keys of their own, kept by the store, drawn, labelled, with variants; the free plan', () => {
    expect(ITEMS.length).toBe(Object.values(CLS1B_SETS).reduce((a, b) => a + b, 0) + CITLIT_UNITS.length);
    for (const item of ITEMS) {
      expect(isCls1bItem(item)).toBe(true);
      expect(isCls1Item(item), item).toBe(false);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/^.+ \(clasa I\)$/);
      expect(cls1bShortLabel(item)).toMatch(item.startsWith('citlit:') ? /^\p{Ll}{1,3}$/u : /^Clasa I: /);
      const free = item.startsWith('citlit:') ? ['citlit:i', 'citlit:e', 'citlit:r', 'citlit:o'].includes(item) : item.endsWith(':1');
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(free);
      expect(isFreeCls1bItem(item)).toBe(free);
      expect(isItemAllowed(item, 'games', 'full'), item).toBe(true);
    }
    for (const bad of ['citlit:a', 'citlit:q', 'citlit:M', 'dictat:0', 'dictat:3', 'compl:4', 'omon:2', 'sondaj', 'transf:1:2']) expect(isCls1bItem(bad), bad).toBe(false);
  });

  it('the codes of clasa I, in no other class', () => {
    for (const item of ITEMS) {
      const codes = CODES[item] ?? CODES[cls1bKindOf(item)!];
      expect(sheetCompetences(games([item]), 'I').map((r) => `${r.programme} ${r.code}`), item).toEqual(codes.map((c) => `clr-p-ii ${c}`));
      for (const other of ['CP', 'II'] as const) expect(sheetCompetences(games([item]), other), `${item} ${other}`).toEqual([]);
    }
  });

  it('in the catalogue, in clasa I, each in its chapter', () => {
    const entries = liveCatalog().filter((e) => e.item && isCls1bItem(e.item.split(':').slice(1).join(':')));
    expect(entries.length).toBe(ITEMS.length);
    for (const e of entries) {
      expect(e.levels, e.id).toEqual(['I']);
      const item = e.item!.split(':').slice(1).join(':');
      expect(chapterOf(e), e.id).toBe(CHAPTER[cls1bKindOf(item)!]);
    }
  }, 120_000);
});

describe('ten different sheets, inside the page', () => {
  it.each(ITEMS)('%s', (item) => {
    const firsts = V10.map((v) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'I', ...(v > 1 ? { variantSeed: v } : {}) }), 'full'));
    expect(new Set(firsts.map((p) => hash(p[0]))).size, item).toBe(10);
    expect(hash(buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'I' }), 'full')[0])).toBe(hash(firsts[0][0]));
    for (const [k, pages] of firsts.entries()) {
      for (const [i, p] of pages.entries()) expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${k + 1} page ${i}`).toEqual([]);
      expect(withVariant(k + 1, () => cls1bLayout(cls1bSheet(item), 53)).bottom, `${item} ${k + 1}`).toBeLessThanOrEqual(BOTTOM);
      const key = gameKeySection(games([item], k ? { variantSeed: k + 1 } : {}), item);
      if (key) for (const e of key.entries) expect(e, item).not.toMatch(/undefined|NaN/);
    }
  }, 60_000);
});

// ───────────────────────── the content, checked again ─────────────────────────

/** The syllables of a word split after DOOM 3, checked again from the rules. */
const OPEN_ALLOWED = new Set(['a-ici', 'ploa-ie', 'oa-ie', 'che-ie', 'ro-uă', 'no-uă', 'ghi-o-cel']);
function splitOk(split: string): string | null {
  const syl = split.split('-');
  for (const s of syl) if (![...s].some((c) => VOW.includes(c))) return `no vowel in ${s}`;
  // a group (ce, chi …) is a consonant and its vowel
  const cons = (s: string) => wordUnits(s).flatMap((u) => (u.length > 1 ? ['C', 'V'] : [VOW.includes(u) ? 'V' : 'C']));
  for (let k = 0; k + 1 < syl.length; k++) {
    const a = cons(syl[k]);
    const b = cons(syl[k + 1]);
    let tail = 0;
    while (tail < a.length && a[a.length - 1 - tail] === 'C') tail++;
    let head = 0;
    while (head < b.length && b[head] === 'C') head++;
    const n = tail + head;
    const firstB = wordUnits(syl[k + 1])[0];
    const secondB = wordUnits(syl[k + 1])[1];
    if (n === 0) {
      if (!OPEN_ALLOWED.has(split)) return `hiatus ${split}`;
    } else if (n === 1) {
      if (tail !== 0) return `one consonant stays: ${split}`;
    } else if (n === 2) {
      const liquid = head === 2 && 'bcdfghptv'.includes(firstB[0]) && 'lr'.includes(secondB);
      if (!(liquid || (tail === 1 && head === 1))) return `two consonants: ${split}`;
    } else if (n === 3) {
      if (!(tail === 1 && head === 2)) return `three consonants: ${split}`;
    }
  }
  return null;
}

describe('the lists', () => {
  it('the reading words: split by the rules, no two alike, the first letters of the year well served', () => {
    expect(new Set(READ_WORDS).size).toBe(READ_WORDS.length);
    for (const s of READ_WORDS) {
      expect(s, s).toMatch(/^[a-zăâîșț]+(-[a-zăâîșț]+)*$/);
      expect(splitOk(s), s).toBeNull();
      expect(BANNED_WORDS.has(s.replace(/-/g, '')), s).toBe(false);
    }
    // every word whose syllables the sheets print, joined, is the word
    for (const [w, syl] of SPLIT_WORDS) expect(syl.join(''), w).toBe(w);
    for (const o of ORDERS) for (const u of CITLIT_UNITS) {
      const units = taughtUnits(o, u)!;
      // four at least in the order of the EDU textbook; three in the plan order, where o comes right after a m u n
      expect(citlitWords(u, units).length, `${o} ${u}`).toBeGreaterThanOrEqual(o === 'edu' ? 4 : 3);
      for (const row of citlitSyllables(u, units)) for (const s of row) expect(isTaughtText(s, units) && hasUnit(s, u), `${o} ${u} ${s}`).toBe(true);
    }
  });

  it('the sentences: a capital, a mark at the end, plain words', () => {
    for (const s of [...READ_SENTENCES, ...PICTURE_SENTENCES.map((p) => p[1])]) {
      expect(s, s).toMatch(/^\p{Lu}[\p{L} ,-]*[.?!]$/u);
      expect(s.split(' ').length, s).toBeLessThanOrEqual(8);
    }
    expect(new Set(ALL_SENTENCES).size).toBe(ALL_SENTENCES.length);
    for (const n of READ_NAMES) expect(n).toMatch(/^\p{Lu}\p{Ll}+$/u);
  });

  it('the word games and the forms: the answers follow from the words', () => {
    for (const [s, p] of PLURALS) expect(p, s).not.toBe(s);
    expect(new Set(PLURALS.map((p) => p[0])).size).toBe(PLURALS.length);
    for (const [w, d] of DIMINUTIVES) expect(d, w).not.toBe(w);
    for (const [w, l, to] of FIRST_SWAP) expect(l + [...w].slice(1).join(''), w).toBe(to);
    for (const [w, to] of FIRST_DROP) expect([...w].slice(1).join(''), w).toBe(to);
    for (const [syl, base] of SYLLABLE_ADD) expect(syl.length + base.length).toBeGreaterThan(base.length);
    for (const v of VERBS) expect(new Set([v.eu, v.el, v.noi]).size, v.inf).toBe(3);
    for (const [list, letters] of [[PICK_I, 'îâ'], [PICK_BD, 'bd'], [PICK_SS, 'sș'], [PICK_TT, 'tț']] as const) {
      for (const [text, answer] of list) {
        expect(text.split('_').length, text).toBe(2);
        expect(letters.includes(answer), text).toBe(true);
      }
    }
    // î at the start or the end of a word, â inside
    for (const [text, answer] of PICK_I) {
      const word = text.split(' ').pop()!;
      const at = word.indexOf('_');
      expect(answer === 'î', text).toBe(at === 0 || at === word.length - 1);
    }
    for (const set of QUALITY_SETS) {
      expect(new Set(set.map((x) => x[2])).size).toBe(set.length);
      expect(new Set(set.map((x) => x[0])).size).toBe(set.length);
    }
    const all = KINDS_OF_THINGS.flatMap((k) => k.words);
    expect(new Set(all).size).toBe(all.length);
  });

  it('every picture is in the icon set; no restaurant or hotel words', () => {
    const pics = [
      ...QUALITY_SETS.flat().map((x) => x[0]), ...QUALITY_ROWS.map((q) => q.pic), ...RIDDLES.flatMap((r) => [r.pic, ...r.others]),
      ...SAME_FORM.flatMap((s) => [s.a[1], s.b[1]]), ...PICTURE_SENTENCES.map((p) => p[0]), ...PICTURE_WORDS.map((p) => p[1]),
      ...THEMES.flatMap((t) => t.pics), ...DIALOGUES.flatMap((d) => d.who.map((w) => w[0])), ...BOOKS.map((b) => b[2]),
      ...SURVEYS.flatMap((s) => s.options.map((o) => o[0])), ...PROJECT_GROUPS.flatMap((g) => g.animals.map((a) => a[0])),
    ];
    for (const p of pics) expect(hasIcon(p), p).toBe(true);
    const text = JSON.stringify([THEMES, TITLED_TEXTS, DIALOGUES, WRITINGS, READ_SENTENCES]).toLocaleLowerCase('ro');
    for (const w of ['restaurant', 'hotel', 'ospătar', 'chelner', 'barman', 'cafenea', ' bere']) expect(text.includes(w), w).toBe(false);
  });

  it('the texts: a title, an author, two or three paragraphs; the dialogues have lines for the pupil', () => {
    expect(TITLED_TEXTS.length).toBeGreaterThanOrEqual(10);
    for (const t of TITLED_TEXTS) expect(t.paras.length, t.title).toBeGreaterThanOrEqual(2);
    expect(DIALOGUES.length).toBeGreaterThanOrEqual(10);
    for (const d of DIALOGUES) expect(d.lines.some((l) => l[1] === null) && d.lines.every((l) => (l[1] === null) === (l[2] !== '')), d.title).toBe(true);
    for (const w of WRITINGS) for (const m of w.models) expect(m.length, w.title).toBe(w.labels.length);
  });

  it('the schemes: words whose every letter is one sound', () => {
    for (const w of ['ochi', 'cer', 'taxi', 'pește', 'oaie', 'nori']) expect(cleanWord(w), w).toBe(w === 'pește');
    expect(schemeOfWord({ word: 'casă', pic: '🏠', syllables: ['ca', 'să'] })).toEqual([2, 2]);
  });
});
