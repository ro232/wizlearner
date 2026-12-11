import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon } from '@/lib/hints/icons';
import { LEFT_OUT, MISREAD } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { chapterOf } from '@/lib/catalog/chapters';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM } from '@/lib/worksheet/page-kit';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { KNOWN_WORDS } from '@/lib/worksheet/words';
import { BOYS, GIRLS } from '@/lib/worksheet/orto-data';
import { isExploreItem } from '@/lib/worksheet/explore';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isMemItem } from '@/lib/worksheet/mem';
import { isClrItem } from '@/lib/worksheet/clr';
import { isPhonologyItem } from '@/lib/worksheet/phonology-pages';
import { isReadingItem } from '@/lib/worksheet/reading';
import { CLS1_LETTERS, CLS1_SETS, cls1Items, cls1KindOf, cls1Letter, isCls1Item, isFreeCls1Item } from '@/lib/worksheet/cls1-sets';
import { BANNED_WORDS, LOOK_ALIKES, MESSAGES, PICTURED, SENTENCES, cls1Sheet, locWords, oneLetterApart, pairKey, pairPicture, type Cls1Task } from '@/lib/worksheet/cls1-data';
import { DAY_FACTS, EATEN, GROW_STEPS, PART_ROLE, PLANT_FACTS, cls1Layout, cls1ShortLabel, envSheet } from '@/lib/worksheet/cls1-pages';
import type { StiTask } from '@/lib/worksheet/stiinte-pages';
import { opsOutside } from './bounds';

/**
 * Lot 4, the clasa I sheets (cls1-sets.ts, cls1-data.ts, cls1-pages.ts): the place of a sound, the missing syllable, the word
 * under the picture, the look-alike words, the letter in words, the sentence, the note / invitation / greeting card, the
 * plants, day and night. Registration everywhere, ten different sheets for every item, the answers of every variant checked
 * again here (not taken from the draws), pictures, Romanian letters, page bounds.
 */

const ITEMS = cls1Items();
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number) => buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'I', ...(v > 1 ? { variantSeed: v } : {}) }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const isMediu = (item: string) => item.startsWith('plantei:') || item.startsWith('zinoapte:');
const rom = (item: string) => !isMediu(item);
const tasksOf = (item: string, v: number): Cls1Task[] => cls1Sheet(item, v).tasks;
const key = (item: string, v: number) => gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!.entries;
const SYL = new Map(PHONO_WORDS.map((w) => [w.word, w.syllables.join('-')]));
// the three words of the games (games/words.ts), written again
SYL.set('șapcă', 'șap-că').set('meduză', 'me-du-ză').set('șopârlă', 'șo-pâr-lă');
const KNOWN = new Set([...KNOWN_WORDS, ...PHONO_WORDS.map((w) => w.word)]);
const VOW = new Set([...'aăâeiîou']);
const count = (s: string, ch: string) => [...s].filter((c) => c === ch).length;

/** Codes each kind (or set) prints in clasa I. */
const CODES: Record<string, [string, string[]]> = {
  locsun: ['clr-p-ii', ['1.3']], silab: ['clr-p-ii', ['1.3']], 'scrimg': ['clr-p-ii', ['1.3', '4.1']], asem: ['clr-p-ii', ['3.1']], litcuv: ['clr-p-ii', ['3.1', '4.1']],
  'propoz:1': ['clr-p-ii', ['1.3']], 'propoz:2': ['clr-p-ii', ['3.1', '4.1']], 'propoz:3': ['clr-p-ii', ['4.2']], mesaj: ['clr-p-ii', ['4.2']],
  'plantei:1': ['mem-p-ii', ['4.1']], 'plantei:2': ['mem-p-ii', ['4.1', '4.2']], zinoapte: ['mem-p-ii', ['4.1', '4.2']],
};
const codesOf = (item: string) => CODES[item] ?? CODES[cls1KindOf(item)!];
const CHAPTER: Record<string, string> = {
  locsun: 'Sunetul de început', silab: 'Silabe', scrimg: 'Scriere', asem: 'Citire', litcuv: 'Găsește litera', propoz: 'Scriere',
  mesaj: 'Povestea, semne și mesaje', plantei: 'Plantele și corpul omenesc', zinoapte: 'Ziua, noaptea și spațiul',
};

describe('the items', () => {
  it('keys of their own, kept by the store, drawn, labelled, with variants; the free plan', () => {
    expect(ITEMS.length).toBe(Object.values(CLS1_SETS).reduce((a, b) => a + b, 0) + CLS1_LETTERS.litcuv.length + CLS1_LETTERS.locsun.length);
    for (const item of ITEMS) {
      expect(isCls1Item(item)).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/^.+ \(clasa I\)$/);
      expect(cls1ShortLabel(item)).toMatch(cls1Letter(item) ? /^.{1}$/u : /^Clasa I: /);
      const letter = cls1Letter(item);
      const free = letter ? isItemAllowed(letter, 'letters', 'free') : item.endsWith(':1');
      expect(isItemAllowed(item, 'games', 'free'), item).toBe(free);
      expect(isFreeCls1Item(item, (l) => isItemAllowed(l, 'letters', 'free'))).toBe(free);
      expect(isItemAllowed(item, 'games', 'full'), item).toBe(true);
      for (const other of [isExploreItem, isStiItem, isOrtItem, isM2Item, isLitItem, isFise2Item, isMemItem, isClrItem, isPhonologyItem, isReadingItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['mesaj:0', 'mesaj:4', 'silab:3', 'asem:2', 'locsun:Q', 'locsun:Z', 'litcuv:W', 'litcuv:m', 'zinoapte:2', 'plantei', 'propoz:1:2']) expect(isCls1Item(bad), bad).toBe(false);
  });

  it('the codes of clasa I, in no other class', () => {
    for (const item of ITEMS) {
      const [programme, codes] = codesOf(item);
      expect(sheetCompetences(games([item]), 'I').map((r) => `${r.programme} ${r.code}`), item).toEqual(codes.map((c) => `${programme} ${c}`));
      for (const other of ['CP', 'II'] as const) expect(sheetCompetences(games([item]), other), `${item} ${other}`).toEqual([]);
    }
  });

  it('in the catalogue, in clasa I, each in its chapter', () => {
    const entries = liveCatalog().filter((e) => e.item && isCls1Item(e.item.split(':').slice(1).join(':')));
    expect(entries.length).toBe(ITEMS.length);
    for (const e of entries) {
      expect(e.levels, e.id).toEqual(['I']);
      const item = e.item!.split(':').slice(1).join(':');
      expect(chapterOf(e), e.id).toBe(CHAPTER[cls1KindOf(item)!]);
    }
  }, 120_000);
});

describe('ten different sheets, each with its answers', () => {
  it('variants 1–10 build, give 10 different first pages, variant 1 is the default; an answers page each', () => {
    for (const item of ITEMS) {
      const firsts = V10.map((v) => build(item, v));
      expect(new Set(firsts.map((p) => hash(p[0]))).size, item).toBe(10);
      const plain = buildWorksheetPages(games([item], { mathAnswers: true, curriculumLevel: 'I' }), 'full');
      expect(hash(plain[0])).toBe(hash(firsts[0][0]));
      for (const [v, pages] of firsts.entries()) {
        expect(pages.length, `${item} ${v + 1}`).toBe(2);
        expect(key(item, v + 1).length).toBeGreaterThan(0);
      }
    }
  }, 600_000);

  it('the page and the answers page agree (the key is drawn from the same sheet)', () => {
    for (const item of ITEMS.filter(rom)) for (const v of [1, 3, 7]) {
      const ans = build(item, v)[1];
      const t = texts(ans).join(' ');
      for (const task of tasksOf(item, v)) if (task.t === 'pos') for (const c of task.cards) expect(t, item).toContain(c.word);
    }
  }, 120_000);
});

describe('the answers of every variant, checked again', () => {
  const V = Array.from({ length: 20 }, (_, i) => i + 1);

  it('locsun: the sound is in the word once, at the place the answer says; a picture once', () => {
    for (const L of CLS1_LETTERS.locsun) {
      const l = L.toLocaleLowerCase('ro');
      expect(locWords(l).length, L).toBeGreaterThanOrEqual(12);
      for (const v of V) {
        const [task] = tasksOf(`locsun:${L}`, v);
        if (task.t !== 'pos') throw new Error('pos');
        expect(task.cards.length).toBe(12);
        expect(new Set(task.cards.map((c) => c.pic)).size).toBe(12);
        expect(new Set(task.cards.map((c) => c.at)).size, `${L} ${v}`).toBeGreaterThanOrEqual(2);
        for (const c of task.cards) {
          const ch = [...c.word];
          expect(count(c.word, l), c.word).toBe(1);
          const k = ch.indexOf(l);
          expect(c.at, `${L} ${c.word}`).toBe(k === 0 ? 0 : k === ch.length - 1 ? 2 : 1);
          // never in a letter group or next to another vowel (heard as itself)
          if ('ce'.includes(l) || l === 'g') expect(/^(c|g)h?[ei]/.test(ch.slice(k).join('')) && 'cg'.includes(l), c.word).toBe(false);
          if (VOW.has(l)) expect(VOW.has(ch[k - 1] ?? '') || VOW.has(ch[k + 1] ?? ''), c.word).toBe(false);
          expect(PICTURED.get(c.word)).toBe(c.pic);
        }
      }
    }
  });

  it('silab: the syllables are those of phonology.ts; three different options, one right, the wrong ones make no known word', () => {
    for (const n of [1, 2]) for (const v of V) {
      const [task] = tasksOf(`silab:${n}`, v);
      if (task.t !== 'gapsyl') throw new Error('gapsyl');
      expect(new Set(task.cards.map((c) => c.pic)).size).toBe(task.cards.length);
      for (const c of task.cards) {
        expect(c.syllables.join('-'), c.word).toBe(SYL.get(c.word));
        expect(c.syllables.length).toBeGreaterThanOrEqual(2);
        if (n === 2) expect(c.options).toBeUndefined();
        else {
          expect(new Set(c.options).size, c.word).toBe(3);
          expect(c.options!.filter((o) => o === c.syllables[c.gap]).length).toBe(1);
          for (const o of c.options!) if (o !== c.syllables[c.gap]) expect(KNOWN.has(c.syllables.map((s, i) => (i === c.gap ? o : s)).join('')), `${c.word} ${o}`).toBe(false);
        }
      }
    }
  });

  it('scrimg: the words of the pictures, their syllables those of phonology.ts', () => {
    for (const v of V) {
      const [a] = tasksOf('scrimg:1', v);
      const [b] = tasksOf('scrimg:2', v);
      if (a.t !== 'boxes' || b.t !== 'wsplit') throw new Error('scrimg');
      for (const c of a.cards) expect(PICTURED.get(c.word)).toBe(c.pic);
      for (const r of b.rows) expect(r.syllables.join('-'), r.word).toBe(SYL.get(r.word));
      expect(new Set(a.cards.map((c) => c.pic)).size).toBe(a.cards.length);
    }
  });

  it('asem: at least 40 pairs, both words real, one letter apart, the picture the right one, a word once on a page', () => {
    expect(new Set(LOOK_ALIKES.map(pairKey)).size).toBeGreaterThanOrEqual(40);
    const known = new Set([...KNOWN, 'masă', 'cască', 'val', 'lut', 'văr', 'nou', 'pai', 'parc', 'vară', 'rază', 'sac', 'tron', 'vază', 'vată', 'cot', 'loc', 'lână', 'ninge', 'punte', 'vas', 'nap', 'seară', 'far', 'car', 'braț', 'ceai', 'supă', 'curte', 'bancă', 'gem', 'sare', 'mască', 'cană', 'ars', 'dus', 'mere', 'lac', 'ou', 'pană', 'muscă', 'miere', 'rac']);
    for (const [a, b] of LOOK_ALIKES) {
      expect(oneLetterApart(a, b), `${a} ${b}`).toBe(true);
      expect(known.has(a) && known.has(b), `${a} ${b}`).toBe(true);
      const pic = pairPicture(a)!;
      expect(hasIcon(pic), a).toBe(true);
      expect(a in MISREAD, a).toBe(false);
    }
    for (const v of V) {
      const [task] = tasksOf('asem:1', v);
      if (task.t !== 'pair') throw new Error('pair');
      const words = task.rows.flatMap((r) => r.options);
      expect(new Set(words).size).toBe(words.length);
      expect(new Set(task.rows.map((r) => r.pic)).size).toBe(task.rows.length);
      for (const r of task.rows) {
        expect(r.options).toContain(r.word);
        expect(r.pic).toBe(pairPicture(r.word));
        const other = r.options.find((o) => o !== r.word)!;
        expect(LOOK_ALIKES.some(([x, y]) => x === r.word && y === other)).toBe(true);
      }
    }
  });

  it('litcuv: how many times the letter is in each word; the capitals and the small letters', () => {
    for (const L of CLS1_LETTERS.litcuv) for (const v of V.slice(0, 10)) {
      const l = L.toLocaleLowerCase('ro');
      const tasks = tasksOf(`litcuv:${L}`, v);
      const lt = tasks.find((t) => t.t === 'letters');
      const ct = tasks.find((t) => t.t === 'case');
      if (lt?.t !== 'letters' || ct?.t !== 'case') throw new Error('litcuv');
      expect(lt.words.length).toBeGreaterThanOrEqual(8);
      for (const w of lt.words) expect(w.n, w.word).toBe(count(w.word, l));
      expect(lt.words.filter((w) => w.n > 0).length).toBeGreaterThanOrEqual(6);
      expect(ct.items.length).toBe(6);
      for (const it of ct.items) {
        expect(it.caps).toBe(count(it.text, L));
        expect(it.small).toBe(count(it.text, l));
        expect(it.caps + it.small, it.text).toBeGreaterThan(0);
      }
    }
  });

  it('propoz: the number of words, the schemes, the words glued and put in order', () => {
    const words = (s: string) => s.replace(/[.?]$/, '').split(/\s+/);
    for (const v of V) {
      const [c, s] = tasksOf('propoz:1', v);
      if (c.t !== 'count' || s.t !== 'scheme') throw new Error('propoz:1');
      for (const it of c.items) expect(it.n, it.sentence).toBe(words(it.sentence).length);
      s.sentences.forEach((sent, i) => {
        const sc = s.schemes[s.answer[i]];
        expect(sc.words).toBe(words(sent).length);
        expect(sc.mark).toBe(sent.endsWith('?') ? '?' : '.');
      });
      expect(new Set(s.schemes.map((x) => `${x.words}${x.mark}`)).size).toBe(3);
      const [g] = tasksOf('propoz:2', v);
      if (g.t !== 'glued') throw new Error('propoz:2');
      for (const it of g.items) expect(it.glued).toBe(it.sentence.replace(/ /g, ''));
      const [o, f] = tasksOf('propoz:3', v);
      if (o.t !== 'order' || f.t !== 'free') throw new Error('propoz:3');
      for (const it of o.items) {
        const w = words(it.sentence).map((x, i) => (i === 0 ? x.toLocaleLowerCase('ro') : x));
        expect([...it.cards].sort()).toEqual([...w].sort());
        expect(it.cards).not.toEqual(w);
      }
      for (const sc of f.schemes) {
        expect(words(sc.example).length).toBe(sc.words);
        expect(sc.example.endsWith(sc.mark)).toBe(true);
      }
    }
    for (const s of SENTENCES) {
      expect(s, s).toMatch(/^[A-ZĂÂÎȘȚ][^-,]*[.?]$/u);
      expect(words(s).length).toBeGreaterThanOrEqual(3);
      expect(words(s).length).toBeLessThanOrEqual(6);
      for (const name of [...GIRLS, ...BOYS]) expect(words(s), s).not.toContain(name);
    }
  });

  it('mesaj: the parts in another order, the numbers put them back; the signatures are never a name', () => {
    for (const n of [1, 2, 3]) for (const v of V) {
      const [p, c] = tasksOf(`mesaj:${n}`, v);
      if (p.t !== 'parts' || c.t !== 'card') throw new Error('mesaj');
      const kind = MESSAGES[n - 1];
      expect([...p.answer].sort()).toEqual(kind.labels.map((_, i) => i + 1));
      expect(p.answer.some((a, i) => a !== i + 1)).toBe(true);
      const back = [...p.parts.keys()].sort((a, b) => p.answer[a] - p.answer[b]).map((i) => p.parts[i].text);
      expect(kind.models.some((m) => JSON.stringify(m) === JSON.stringify(back))).toBe(true);
      p.parts.forEach((part, i) => expect(part.label).toBe(kind.labels[p.answer[i] - 1]));
      expect(c.example.length).toBe(c.fields.length);
    }
    for (const m of MESSAGES) for (const t of [...m.models.flat(), ...m.situations.flatMap((s) => [...s.example, ...s.bank])]) for (const name of [...GIRLS, ...BOYS]) expect(t.split(/[\s,.!]+/), t).not.toContain(name);
  });

  it('the environment sheets: the parts of the plant, what they do, what we eat, the steps, true and false', () => {
    const truth = new Map([...PLANT_FACTS, ...DAY_FACTS]);
    const eaten = new Map(EATEN.map(([, text, right]) => [text, right]));
    const WORD: Record<string, string> = { RĂDĂCINĂ: 'rădăcina', TULPINĂ: 'tulpina', FRUNZĂ: 'frunza', FLOARE: 'floarea', FRUCT: 'fructul' };
    for (const item of ITEMS.filter(isMediu)) for (const v of V) {
      for (const t of envSheet(item, v).tasks as StiTask[]) {
        if (t.t === 'label' && t.scene.k === 'plant') t.scene.marks.forEach((m, i) => expect(t.answer[i]).toBe(WORD[m]));
        if (t.t === 'match') t.left.forEach((p, i) => expect(t.right[t.answer[i]]).toBe(PART_ROLE[p.name]));
        if (t.t === 'rows') for (const r of t.rows) {
          if (eaten.has(r.text)) expect(r.options[r.answer]).toBe(eaten.get(r.text));
          else expect(r.options[r.answer]).toBe(truth.get(r.text) ? 'A' : 'F');
        }
        if (t.t === 'rows' && t.truth) expect(new Set(t.rows.map((r) => r.answer)).size).toBe(2);
        if (t.t === 'order') {
          expect([...t.answer].sort()).toEqual([1, 2, 3, 4]);
          expect(t.answer.some((a, i) => a !== i + 1)).toBe(true);
          if (item === 'plantei:2') {
            const set = GROW_STEPS.find((s) => s.some((x) => x[1] === t.steps[0].text))!;
            t.steps.forEach((s, i) => expect(set[t.answer[i] - 1][1]).toBe(s.text));
          }
        }
        if (t.t === 'grid' && item === 'zinoapte:1') for (const c of t.cells) expect(['soarele', 'curcubeul', 'ochelarii de soare', 'umbrela de plajă', 'fluturele', 'albina'].includes(c.pic.name)).toBe(c.answer === 0);
      }
    }
  });
});

describe('what is printed', () => {
  it('pictures that exist, never a misread or second-name word, never twice on a page; ș ț with the comma; no banned words', () => {
    for (const item of ITEMS) for (const v of V10) {
      const page = build(item, v)[0];
      const all = texts(page).join(' ');
      expect(all, item).not.toMatch(/[şţŞŢ]/);
      for (const w of all.toLocaleLowerCase('ro').split(/[^a-zăâîșț]+/)) expect(BANNED_WORDS.has(w), `${item} ${w}`).toBe(false);
      if (rom(item)) {
        const pics: string[] = [];
        for (const t of tasksOf(item, v)) {
          const ps = t.t === 'pos' || t.t === 'gapsyl' || t.t === 'boxes' ? t.cards.map((c) => [c.word, c.pic]) : t.t === 'wsplit' || t.t === 'pair' ? t.rows.map((r) => [r.word, r.pic]) : [];
          for (const [word, pic] of ps) {
            expect(hasIcon(pic), `${item} ${word}`).toBe(true);
            if (t.t !== 'pair') expect(word in LEFT_OUT, `${item} ${word}`).toBe(false);
            pics.push(pic);
          }
        }
        expect(new Set(pics).size, `${item} ${v}`).toBe(pics.length);
      }
    }
  }, 300_000);

  it('every page on the paper, the tasks above the line for the adult', () => {
    for (const item of ITEMS) for (const v of V10) {
      if (rom(item)) expect(cls1Layout(cls1Sheet(item, v), 53).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
      for (const [i, p] of build(item, v).entries()) expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
    }
  }, 300_000);
});
