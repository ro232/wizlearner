import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { GROUP_LISTS, LETTER_LISTS, THEME_LISTS } from '@/lib/curriculum/data/cuvinte';
import { hasIcon } from '@/lib/hints/icons';
import { isItemAllowed } from '@/lib/access';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import { catalog } from '@/lib/catalog';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { PageOps } from '@/lib/glyphs/types';
import { newPdfDocument } from '@/lib/pdf/generate-pdf';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { READ_PICTURES } from '@/lib/worksheet/reading';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import {
  ANAG_COUNT, ANAG_SPECS, CP_WORDS, GROUP_WORDS, II_WORDS, I_WORDS, KNOWN_WORDS, LETTER_GROUPS, MISS_COUNT, MISS_SPECS, SENT_COUNTS, SENT_SETS, SENT_WORDS,
  WORD_LEVELS, anagLayout, groupAt, isWordItem, missAnswers, missBank, missLayout, missPattern, sentLayout, sentenceWords, wordSetLevel,
} from '@/lib/worksheet/words';
import { WORD_KIND_TITLES, buildWordPage, wordItems, wordLabel, wordShortLabel } from '@/lib/worksheet/words-pages';
import { opsOutside } from './bounds';
import { texts, textOverlaps, type TextOp } from './drawn';

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const ITEMS = wordItems();
const VARIANTS = Array.from({ length: 40 }, (_, i) => i + 1);
const sets = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const sorted = (xs: string[]) => [...xs].sort().join('|');
const LISTED = new Set([...LETTER_LISTS, ...GROUP_LISTS, ...THEME_LISTS].flatMap((l) => l.words));
/** Diphthongs, hiatus and the letter groups that clasa pregătitoare does not read yet. */
const NOT_CP = /(ea|ia|ie|io|iu|oa|ua|uă|ai|ei|oi|ui|au|eu|ou|âi|ii|ce|ci|ge|gi|ch|gh)/;
/** ş ţ with the cedilla (U+015F, U+0163 and capitals): the app writes the comma below. */
const CEDILLA = /[ŞşŢţ]/;

describe('the words of the word work', () => {
  const pictured = [...CP_WORDS, ...I_WORDS, ...II_WORDS, ...GROUP_WORDS.map(([w]) => w)];

  it('every word is in the word lists and has its curated picture', () => {
    for (const w of pictured) {
      expect(LISTED.has(w), `${w}: not in curriculum/data/cuvinte.ts`).toBe(true);
      expect(READ_PICTURES[w], `${w}: no picture`).toBeTruthy();
      expect(hasIcon(READ_PICTURES[w]), w).toBe(true);
    }
  });

  it('the pictures with another usual name are left out', () => {
    for (const w of ['mână', 'vapor', 'pălărie', 'vânătă', 'lapte']) expect(pictured, w).not.toContain(w);
  });

  it('no word twice in a list, small letters, comma below', () => {
    for (const list of [CP_WORDS, I_WORDS, II_WORDS]) {
      expect(new Set(list).size).toBe(list.length);
      for (const w of list) {
        expect(w).toBe(w.toLocaleLowerCase('ro'));
        expect(CEDILLA.test(w), w).toBe(false);
      }
    }
  });

  it('clasa pregătitoare: one or two syllables, no diphthong, hiatus or letter group', () => {
    for (const w of CP_WORDS) expect(NOT_CP.test(w), w).toBe(false);
  });

  it('clasa a II-a: long words', () => {
    for (const w of II_WORDS) expect([...w].length, w).toBeGreaterThanOrEqual(7);
  });

  it('each group word has its group where it says, and every group is there', () => {
    const groups = new Set<string>();
    for (const [w, at] of GROUP_WORDS) {
      const g = groupAt(w, at);
      expect(g, w).not.toBeNull();
      expect(LETTER_GROUPS as readonly string[]).toContain(g);
      // the group is followed by a letter of the word (a group is never the whole word)
      expect([...w].length, w).toBeGreaterThan(at + [...g!].length - 1);
      groups.add(g!);
    }
    expect([...groups].sort()).toEqual([...LETTER_GROUPS].sort());
    // „che” is read as che, not as ce + h
    expect(groupAt('ureche', 3)).toBe('che');
    expect(groupAt('ceas', 0)).toBe('ce');
  });
});

describe('„Alcătuiește propoziția”: the sentence bank', () => {
  const all = SENT_SETS.flat();

  it('forty sentences, ten per set, none twice', () => {
    expect(SENT_SETS.map((s) => s.length)).toEqual([10, 10, 10, 10]);
    expect(new Set(all).size).toBe(40);
  });

  it('a capital at the start, one full stop at the end, no other punctuation, no names', () => {
    for (const s of all) {
      expect(s, s).toMatch(/^[A-ZĂÂÎȘȚ][a-zăâîșț]*( [a-zăâîșț]+)*\.$/);
      expect(CEDILLA.test(s), s).toBe(false);
    }
  });

  it('the number of words of each set: 3, 4, 5, 6', () => {
    SENT_SETS.forEach((set, i) => {
      for (const s of set) expect(s.replace(/\.$/, '').split(' ').length, s).toBe(SENT_WORDS[i]);
    });
  });

  it('clasa pregătitoare: no diphthong, hiatus or letter group', () => {
    for (const s of SENT_SETS[0]) expect(NOT_CP.test(s.toLocaleLowerCase('ro')), s).toBe(false);
  });

  it('the cards: the words in small letters, without the full stop; with a capital and a full stop they are the sentence', () => {
    for (const s of all) {
      const words = sentenceWords(s);
      for (const w of words) expect(w).toBe(w.toLocaleLowerCase('ro'));
      const back = words.join(' ');
      expect(back.charAt(0).toLocaleUpperCase('ro') + back.slice(1) + '.').toBe(s);
    }
  });
});

describe('„Completează literele care lipsesc”', () => {
  it('eight words a page, each once, with their gaps; the gaps put back give the word', () => {
    for (const n of sets(MISS_SPECS.length))
      for (const v of VARIANTS) {
        const spec = MISS_SPECS[n - 1];
        const items = missLayout(n, v);
        expect(items, `miss:${n} ~${v}`).toHaveLength(MISS_COUNT);
        expect(new Set(items.map((i) => i.word)).size).toBe(MISS_COUNT);
        for (const it of items) {
          expect(spec.pool).toContain(it.word);
          expect(it.gaps).toHaveLength(spec.gaps);
          const pattern = [...missPattern(it)];
          const answers = missAnswers(it);
          // the pattern with the answers in its gaps is the word again
          let k = 0;
          const filled: string[] = [];
          for (let i = 0; i < pattern.length; i++) {
            const g = it.gaps.find((x) => x.at === i);
            if (g) {
              filled.push(answers[k++]);
              i += g.len - 1;
            } else filled.push(pattern[i]);
          }
          expect(filled.join(''), `${it.word} ${missPattern(it)}`).toBe(it.word);
          expect(pattern.filter((c) => c === '_')).toHaveLength(answers.join('').length);
          // never two gaps side by side, never â or î, never a final ă or i
          for (let a = 1; a < it.gaps.length; a++) expect(it.gaps[a].at - (it.gaps[a - 1].at + it.gaps[a - 1].len), it.word).toBeGreaterThanOrEqual(1);
          const letters = [...it.word];
          for (const g of it.gaps) {
            if (spec.mode === 'group') continue;
            expect(['â', 'î']).not.toContain(letters[g.at]);
            if (g.at === letters.length - 1) expect(['ă', 'i']).not.toContain(letters[g.at]);
          }
          if (spec.mode === 'vowel') for (const a of answers) expect('aeiouă').toContain(a);
          if (spec.mode === 'group') for (const a of answers) expect(LETTER_GROUPS as readonly string[]).toContain(a);
        }
      }
  });

  it('the bank of the easier sets: the missing letters of every word but the example, no more, no fewer', () => {
    for (const n of sets(MISS_SPECS.length))
      for (const v of VARIANTS.slice(0, 10)) {
        const bank = missBank(n, v);
        if (!MISS_SPECS[n - 1].bank) {
          expect(bank).toEqual([]);
          continue;
        }
        expect(sorted(bank)).toBe(sorted(missLayout(n, v).slice(1).flatMap(missAnswers)));
      }
    expect(MISS_SPECS.map((s) => s.bank)).toEqual([true, true, false, false, false, false]);
  });

  it('the same draw for the same variant; another one for another variant', () => {
    for (const n of sets(MISS_SPECS.length)) {
      expect(JSON.stringify(missLayout(n, 3))).toBe(JSON.stringify(missLayout(n, 3)));
      expect(JSON.stringify(missLayout(n, 1))).not.toBe(JSON.stringify(missLayout(n, 2)));
    }
  });
});

describe('„Ordonează literele”', () => {
  it('six words a page: the same letters, never in the word’s order, never another known word', () => {
    for (const n of sets(ANAG_SPECS.length))
      for (const v of VARIANTS) {
        const spec = ANAG_SPECS[n - 1];
        const items = anagLayout(n, v);
        expect(items).toHaveLength(ANAG_COUNT);
        expect(new Set(items.map((i) => i.word)).size).toBe(ANAG_COUNT);
        for (const it of items) {
          const letters = [...it.word];
          expect(letters.length).toBeGreaterThanOrEqual(spec.min);
          expect(letters.length).toBeLessThanOrEqual(spec.max);
          expect(sorted(it.letters), it.word).toBe(sorted(letters));
          expect(it.letters.join(''), it.word).not.toBe(it.word);
          expect(KNOWN_WORDS.has(it.letters.join('')), `${it.word}: ${it.letters.join('')}`).toBe(false);
          expect(READ_PICTURES[it.word]).toBeTruthy();
          // few letters in their place: none in a word of three or four letters
          expect(it.letters.filter((c, i) => c === letters[i]).length, `${it.word}: ${it.letters.join('')}`).toBeLessThanOrEqual(Math.floor((letters.length - 1) / 3));
        }
      }
  });

  it('the shuffled words of the lists are known: „lac” is never the shuffled „cal”', () => {
    expect(KNOWN_WORDS.has('lac')).toBe(true);
    for (const v of VARIANTS) for (const it of anagLayout(1, v)) if (it.word === 'cal') expect(it.letters.join('')).not.toBe('lac');
  });

  it('the same draw for the same variant; another one for another variant', () => {
    for (const n of sets(ANAG_SPECS.length)) {
      expect(JSON.stringify(anagLayout(n, 5))).toBe(JSON.stringify(anagLayout(n, 5)));
      expect(JSON.stringify(anagLayout(n, 1))).not.toBe(JSON.stringify(anagLayout(n, 2)));
    }
  });
});

describe('„Alcătuiește propoziția”: the sheet', () => {
  it('the cards are the words of the sentence, in another order', () => {
    for (const n of sets(SENT_SETS.length))
      for (const v of VARIANTS) {
        const items = sentLayout(n, v);
        expect(items).toHaveLength(SENT_COUNTS[n - 1]);
        expect(new Set(items.map((i) => i.sentence)).size).toBe(items.length);
        for (const it of items) {
          expect(SENT_SETS[n - 1]).toContain(it.sentence);
          const words = sentenceWords(it.sentence);
          expect(sorted(it.cards)).toBe(sorted(words));
          expect(it.cards.join(' ')).not.toBe(words.join(' '));
          // no card in its own place: the first card is never the first word
          expect(it.cards.some((c, i) => c === words[i] && words.indexOf(c) === i)).toBe(false);
        }
      }
  });

  it('the same draw for the same variant; another one for another variant', () => {
    for (const n of sets(SENT_SETS.length)) {
      expect(JSON.stringify(sentLayout(n, 9))).toBe(JSON.stringify(sentLayout(n, 9)));
      expect(JSON.stringify(sentLayout(n, 1))).not.toBe(JSON.stringify(sentLayout(n, 2)));
    }
  });
});

describe('the word work in the generator', () => {
  it('the items: six, four and four sets, each for one class', () => {
    expect(ITEMS).toEqual(['miss:1', 'miss:2', 'miss:3', 'miss:4', 'miss:5', 'miss:6', 'anag:1', 'anag:2', 'anag:3', 'anag:4', 'sent:1', 'sent:2', 'sent:3', 'sent:4']);
    for (const i of ITEMS) {
      expect(isWordItem(i)).toBe(true);
      expect(isActivityItem(i)).toBe(true);
      expect(itemFitsCategory(i, 'games'), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
      expect(activityLabel(i)).toBe(wordLabel(i));
    }
    for (const no of ['miss:0', 'miss:7', 'anag:5', 'sent:5', 'sent:01', 'miss', 'miss:1:2', 'word:miss:1']) {
      expect(isWordItem(no), no).toBe(false);
      expect(itemFitsCategory(no, 'games'), no).toBe(isActivityItem(no));
    }
    expect(WORD_LEVELS).toEqual({ miss: ['CP', 'CP', 'I', 'I', 'I', 'II'], anag: ['CP', 'I', 'I', 'II'], sent: ['CP', 'I', 'I', 'II'] });
    expect(wordShortLabel('miss:5')).toBe('I: grupuri de litere');
    expect(wordLabel('anag:2')).toBe('Ordonează literele (clasa I, 4–5 litere)');
    expect(wordLabel('sent:4')).toBe('Alcătuiește propoziția (clasa a II-a, 6 cuvinte)');
  });

  it('a saved sheet with the new items keeps them', () => {
    const c = games(['miss:5', 'anag:4', 'sent:3']);
    expect(sanitizeConfig(c).selectedItems).toEqual(['miss:5', 'anag:4', 'sent:3']);
  });

  it('the free plan: the first set of each class of each kind (no new rule)', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['miss:1', 'miss:3', 'miss:6', 'anag:1', 'anag:2', 'anag:4', 'sent:1', 'sent:2', 'sent:4']);
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('each set prints its CLR code in its own class only', () => {
    const code = (i: string, level: 'CP' | 'I' | 'II') => sheetCompetences(games([i]), level).map((r) => `${r.programme} ${r.level} ${r.code}`);
    const expected: Record<string, string> = {
      'miss:1': 'CP 3.1', 'miss:2': 'CP 3.1', 'miss:3': 'I 1.3', 'miss:4': 'I 1.3', 'miss:5': 'I 1.3', 'miss:6': 'II 1.3',
      'anag:1': 'CP 3.1', 'anag:2': 'I 1.3', 'anag:3': 'I 1.3', 'anag:4': 'II 1.3',
      'sent:1': 'CP 4.2', 'sent:2': 'I 4.2', 'sent:3': 'I 4.2', 'sent:4': 'II 4.2',
    };
    for (const i of ITEMS)
      for (const level of ['CP', 'I', 'II'] as const) {
        const own = wordSetLevel(i) === level;
        expect(code(i, level), `${i} ${level}`).toEqual(own ? [`clr-p-ii ${expected[i]}`] : []);
      }
  });

  it('in the catalogue (/cauta): „Citire și scriere”, the class of the set, its code, free or not, with answers', () => {
    const entries = catalog();
    for (const i of ITEMS) {
      const e = entries.find((x) => x.id === `games:${i}`)!;
      expect(e, i).toBeTruthy();
      expect(e.family).toBe('Citire și scriere');
      expect(e.subject).toBe('romana');
      expect(e.title).toBe(wordLabel(i));
      expect(e.levels).toEqual([wordSetLevel(i)]);
      expect(e.answers, i).toBe(true);
      expect(e.free).toBe(isItemAllowed(i, 'games', 'free'));
    }
  });

  it('the ready-made sheets open the free set of each class', () => {
    for (const id of ['citire-litere-lipsa', 'citire-ordoneaza-literele', 'citire-alcatuieste-propozitia']) {
      const p = SHEET_PRESETS.find((x) => x.id === id)!;
      expect(p.title).toBe(WORD_KIND_TITLES[p.config.selectedItems![0].split(':')[0] as keyof typeof WORD_KIND_TITLES]);
      for (const level of p.levels!) {
        const config = presetConfig(p, level);
        for (const i of config.selectedItems) {
          expect(isItemAllowed(i, 'games', 'free'), `${id} ${level} ${i}`).toBe(true);
          expect(wordSetLevel(i)).toBe(level);
        }
        expect(sheetCompetences(config, level)).toHaveLength(1);
      }
    }
  });
});

describe('the pages', () => {
  const fonts = { regular: readFileSync('public/fonts/Nunito-Regular.ttf').toString('base64'), bold: readFileSync('public/fonts/Nunito-Bold.ttf').toString('base64') };
  const { doc } = newPdfDocument({ width: 210, height: 297, ops: [] }, fonts);
  // the text box as the embedded font prints it (reading.test.ts)
  const realBox = (t: TextOp) => {
    doc.setFont('Nunito', t.weight === 'bold' ? 'bold' : 'normal');
    doc.setFontSize(t.size * (72 / 25.4));
    const w = doc.getTextWidth(t.text);
    const x0 = t.align === 'center' ? t.x - w / 2 : t.align === 'right' ? t.x - w : t.x;
    return { minX: x0, maxX: x0 + w, minY: t.y - t.size * 0.92, maxY: t.y + t.size * 0.24 };
  };
  const CONFIGS: Partial<WorksheetConfig>[] = [{}, { letterMode: 'lowercase' }, { letterMode: 'paired' }, { childName: 'Ana-Maria Popescu' }, { variantSeed: 17 }, { variantSeed: 404 }];

  it('one page per item, everything inside the A4 margins, in every setting', () => {
    for (const c of CONFIGS) {
      const pages = buildWorksheetPages(games(ITEMS, c), 'full');
      expect(pages).toHaveLength(ITEMS.length);
      for (const p of pages) {
        expect([p.width, p.height]).toEqual([210, 297]);
        const drawing = { ...p, ops: flattenOps(p.ops).filter((o) => o.t !== 'text') as PageOps['ops'] };
        expect(opsOutside(drawing, { minX: 11, minY: 11, maxX: 199, maxY: 289 }), JSON.stringify(c)).toEqual([]);
        for (const t of texts(p)) {
          const b = realBox(t);
          expect(b.minY >= 11 && b.maxY <= 289 && b.minX >= 11.5 && b.maxX <= 198.5, `${t.text} ${JSON.stringify(c)}`).toBe(true);
        }
        // no text on another (a letter on its neighbour, a card on the „exemplu” tag)
        expect(textOverlaps(p), JSON.stringify(c)).toEqual([]);
      }
    }
  });

  it('the letters on the tiles and in the boxes are those of the draw, in the letter mode of clasa pregătitoare', () => {
    const page = (i: string, c: Partial<WorksheetConfig> = {}) => buildWordPage(games([i], c), i, 'full')!;
    const printed = (p: PageOps) => texts(p).map((t) => t.text);
    // CP in capitals (the default letter mode), in small letters when asked
    for (const it of anagLayout(1)) for (const ch of it.letters) expect(printed(page('anag:1'))).toContain(ch.toLocaleUpperCase('ro'));
    for (const it of anagLayout(1)) for (const ch of it.letters) expect(printed(page('anag:1', { letterMode: 'lowercase' }))).toContain(ch);
    // clasa I: small letters whatever the letter mode
    for (const it of anagLayout(2)) for (const ch of it.letters) expect(printed(page('anag:2'))).toContain(ch);
    // the cards of the sentences, in small letters, no full stop on any card
    const cards = printed(page('sent:2'));
    for (const it of sentLayout(2)) for (const c of it.cards) expect(cards).toContain(c);
    expect(cards.filter((t) => t.endsWith('.') && !t.includes(' '))).toEqual([]);
  });

  it('the answers page: every item, from the same draw as the page (and the variant)', () => {
    for (const v of [1, 6]) {
      const c = games(ITEMS, { mathAnswers: true, variantSeed: v });
      expect(buildWorksheetPages(c, 'full').length).toBeGreaterThan(ITEMS.length);
      const miss = gameKeySection(c, 'miss:4')!;
      expect(miss.entries).toEqual(missLayout(4, v).map((it) => `${it.word} (${missAnswers(it).join(', ')})`));
      const anag = gameKeySection(c, 'anag:1')!;
      expect(anag.entries).toEqual(anagLayout(1, v).map((it) => it.word.toLocaleUpperCase('ro')));
      const sent = gameKeySection(c, 'sent:3')!;
      expect(sent.entries).toEqual(sentLayout(3, v).map((it) => it.sentence));
      for (const i of ITEMS) expect(gameKeySection(c, i)?.title).toBe(wordLabel(i));
    }
    // clasa pregătitoare in small letters: the sentence keeps its capital
    expect(gameKeySection(games(['sent:1'], { letterMode: 'lowercase' }), 'sent:1')!.entries).toEqual(sentLayout(1, 1).map((it) => it.sentence));
  });

  it('the same pages every time (preview = PDF), another sheet for „Altă variantă”', () => {
    const a = JSON.stringify(buildWorksheetPages(games(ITEMS, { mathAnswers: true }), 'full'));
    expect(JSON.stringify(buildWorksheetPages(games(ITEMS, { mathAnswers: true }), 'full'))).toBe(a);
    for (const i of ITEMS) {
      const one = JSON.stringify(buildWorksheetPages(games([i]), 'full'));
      expect(JSON.stringify(buildWorksheetPages(games([i], { variantSeed: 2 }), 'full')), i).not.toBe(one);
    }
  });

  it('the free plan prints the free sets and leaves out the others', () => {
    const pages = buildWorksheetPages(games(ITEMS), 'free');
    expect(pages).toHaveLength(ITEMS.filter((i) => isItemAllowed(i, 'games', 'free')).length);
  });
});
