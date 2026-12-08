import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { isItemAllowed } from '@/lib/access';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import { catalog } from '@/lib/catalog';
import { LETTER_ORDER, LETTER_ORDER_CLASA_I } from '@/lib/calendar';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { PageOps } from '@/lib/glyphs/types';
import { newPdfDocument } from '@/lib/pdf/generate-pdf';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants, withVariant } from '@/lib/worksheet/variant';
import { configForSaving } from '@/lib/worksheet/saved';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { KNOWN_WORDS } from '@/lib/worksheet/words';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { INI_ORDER, INI_STAGES, LIT_LEVELS, iniTaught, isFreeLitItem, isLitItem, litItems, litSetLevel } from '@/lib/worksheet/lit-sets';
import {
  CLOZE_EXAMPLES, MAX_CLOZE_GAPS, MAX_CLOZE_TEXT, autoBracket, cleanClozeText, clozeSettings, filledText, parseCloze, sanitizeLiteracy, stripBrackets,
} from '@/lib/worksheet/lit-cloze';
import {
  INI_COUNT, JOIN_POOLS, MATCH_SPECS, VOWC_POOLS, VOWM_POOLS, VOWN_POOLS, VOWEL_WORDS, iniCards, iniPool, isVowel, joinWords, matchCards, matchLayout,
  oneVowelPerSound, sortKey, sortSet, vowcWords, vowelsOf, vowmWords, vownWords,
} from '@/lib/worksheet/lit-words';
import { LIT_KIND_TITLES, buildLitPage, clozeBank, clozeOf, litLabel, litShortLabel } from '@/lib/worksheet/lit-pages';
import { opBox, opsOutside } from './bounds';
import { texts, type TextOp } from './drawn';

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const ITEMS = litItems();
const VARIANTS = Array.from({ length: 40 }, (_, i) => i + 1);
/** Diphthongs, hiatus and the letter groups that clasa pregătitoare does not read yet (as words.test.ts). */
const NOT_CP = /(ea|ia|ie|io|iu|oa|ua|uă|ai|ei|oi|ui|au|eu|ou|âi|ii|ce|ci|ge|gi|ch|gh)/;
const CEDILLA = /[ŞşŢţ]/;
const TEACHER_TEXT = 'Iarna în parc\nA nins toată [noaptea]. Dimineața, parcul era [alb]. Ana și Radu au ieșit cu [sania].\nLa prânz, mama i-a chemat acasă. Aveau obrajii [roșii] de frig, dar erau [veseli].';

// ───────────────────────── the font: which characters the embedded Nunito can print ─────────────────────────

/** The characters of a TrueType font (its cmap, formats 4 and 12). */
function fontChars(path: string): Set<number> {
  const b = readFileSync(path);
  const tables = b.readUInt16BE(4);
  let cmap = -1;
  for (let i = 0; i < tables; i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') cmap = b.readUInt32BE(12 + i * 16 + 8);
  const out = new Set<number>();
  const subtables = b.readUInt16BE(cmap + 2);
  for (let i = 0; i < subtables; i++) {
    const at = cmap + b.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = b.readUInt16BE(at);
    if (format === 4) {
      const segs = b.readUInt16BE(at + 6) / 2;
      const ends = at + 14;
      const starts = ends + segs * 2 + 2;
      const deltas = starts + segs * 2;
      const ranges = deltas + segs * 2;
      for (let s = 0; s < segs; s++) {
        const end = b.readUInt16BE(ends + s * 2);
        const start = b.readUInt16BE(starts + s * 2);
        const delta = b.readUInt16BE(deltas + s * 2);
        const range = b.readUInt16BE(ranges + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          const glyph = range === 0 ? (c + delta) & 0xffff : b.readUInt16BE(ranges + s * 2 + range + (c - start) * 2);
          if (glyph) out.add(c);
        }
      }
    } else if (format === 12) {
      const groups = b.readUInt32BE(at + 12);
      for (let g = 0; g < groups; g++) {
        const start = b.readUInt32BE(at + 16 + g * 12);
        const end = b.readUInt32BE(at + 20 + g * 12);
        for (let c = start; c <= end; c++) out.add(c);
      }
    }
  }
  return out;
}

const NUNITO = { regular: fontChars('public/fonts/Nunito-Regular.ttf'), bold: fontChars('public/fonts/Nunito-Bold.ttf') };
const fonts = { regular: readFileSync('public/fonts/Nunito-Regular.ttf').toString('base64'), bold: readFileSync('public/fonts/Nunito-Bold.ttf').toString('base64') };
const { doc } = newPdfDocument({ width: 210, height: 297, ops: [] }, fonts);
/** The box of a text as the embedded font prints it (reading.test.ts, words.test.ts). */
function realBox(t: TextOp) {
  doc.setFont('Nunito', t.weight === 'bold' ? 'bold' : 'normal');
  doc.setFontSize(t.size * (72 / 25.4));
  const w = doc.getTextWidth(t.text);
  const x0 = t.align === 'center' ? t.x - w / 2 : t.align === 'right' ? t.x - w : t.x;
  return { minX: x0, maxX: x0 + w, minY: t.y - t.size * 0.92, maxY: t.y + t.size * 0.24 };
}
/** Texts that overlap as printed (a little slack). */
function realOverlaps(p: PageOps): string[] {
  const boxes = texts(p).filter((t) => !t.emoji).map((t) => ({ t, b: realBox(t) }));
  const out: string[] = [];
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b, b = boxes[j].b;
      if (a.minX < b.maxX - 0.3 && b.minX < a.maxX - 0.3 && a.minY < b.maxY - 0.3 && b.minY < a.maxY - 0.3) out.push(`${boxes[i].t.text} / ${boxes[j].t.text}`);
    }
  return out;
}

// ───────────────────────── the items ─────────────────────────

describe('the literacy items in the generator', () => {
  it('the items: the teacher\'s text, four texts, the vowel sets, two modes of stages, the syllable sets', () => {
    expect(ITEMS.slice(0, 5)).toEqual(['cloze:t', 'cloze:1', 'cloze:2', 'cloze:3', 'cloze:4']);
    expect(ITEMS.filter((i) => i.startsWith('ini:c:'))).toEqual(['ini:c:all', ...INI_STAGES.c.map((s) => `ini:c:${s}`)]);
    expect(ITEMS.filter((i) => i.startsWith('ini:w:'))).toEqual(['ini:w:all', ...INI_STAGES.w.map((s) => `ini:w:${s}`)]);
    expect(new Set(ITEMS).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(isLitItem(i), i).toBe(true);
      expect(isActivityItem(i), i).toBe(true);
      expect(itemFitsCategory(i, 'games'), i).toBe(true);
      expect(activityLabel(i)).toBe(litLabel(i));
      // the texts with gaps too: other ready texts of the class (cloze-more.ts)
      expect(hasVariants(i), i).toBe(true);
      expect(i.length, i).toBeLessThanOrEqual(24);
    }
    for (const no of ['cloze:0', 'cloze:5', 'cloze:x', 'vowc:5', 'vown:4', 'vows:0', 'sjoin:5', 'smatch:9', 'ini:c:Z', 'ini:w:F', 'ini:c:', 'ini:x:all', 'ini:c:A', 'vowc', 'cloze']) {
      expect(isLitItem(no), no).toBe(false);
      expect(itemFitsCategory(no, 'games'), no).toBe(isActivityItem(no));
    }
    expect(litLabel('vowc:3')).toBe('Încercuiește vocalele (clasa I, grupuri de litere)');
    expect(litLabel('ini:c:L')).toBe('Cu ce sunet începe? (clasa pregătitoare, alege litera: până la L)');
    expect(litLabel('ini:w:all')).toBe('Cu ce sunet începe? (clasa I, scrie litera: toate literele)');
    expect(litLabel('cloze:t')).toBe('Completează textul (textul tău)');
    expect(litShortLabel('cloze:2')).toBe('I: În grădină');
    expect(litShortLabel('ini:c:Ș')).toBe('până la Ș');
  });

  it('a saved sheet with the items and the options keeps them; unknown options are dropped', () => {
    const c = games(['cloze:t', 'vowm:3', 'ini:w:Ș', 'smatch:4'], { literacy: { clozeText: TEACHER_TEXT, clozeBank: false, clozeFirst: true, clozeLines: true, noPictures: true } });
    const back = sanitizeConfig(c);
    expect(back.selectedItems).toEqual(c.selectedItems);
    expect(back.literacy).toEqual(c.literacy);
    expect(sanitizeConfig({ ...c, literacy: { clozeText: 7, clozeBank: 'da', noPictures: false, other: 1 } }).literacy).toBeUndefined();
    expect(sanitizeLiteracy({ clozeText: '  ' })).toBeUndefined();
    expect(sanitizeLiteracy('x')).toBeUndefined();
  });

  it('the stages follow the textbook order of the calendar, from the sixth letter, the letters that start a pictured word', () => {
    expect([...INI_ORDER.c]).toEqual(LETTER_ORDER);
    expect([...INI_ORDER.w]).toEqual(LETTER_ORDER_CLASA_I.filter((l) => /^\p{Lu}$/u.test(l)));
    const initials = new Set(PHONO_WORDS.map((w) => w.initial));
    for (const mode of ['c', 'w'] as const) {
      const pictured = INI_ORDER[mode].filter((l) => initials.has(l));
      // from the sixth pictured letter; the last pictured letter is „toate literele”
      expect([...INI_STAGES[mode]]).toEqual(pictured.slice(5, -1));
      expect(iniTaught(mode, 'all')).toEqual([...INI_ORDER[mode]]);
    }
    expect(iniTaught('c', 'E')).toEqual(['A', 'M', 'U', 'N', 'I', 'E']);
    expect(iniTaught('w', 'R')).toEqual(['A', 'M', 'U', 'N', 'O', 'R']);
  });

  it('the free plan: the first set of each class of each kind, „toate literele”, the teacher\'s text', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['cloze:t', 'cloze:1', 'cloze:2', 'cloze:3', 'vowc:1', 'vowc:3', 'vowc:4', 'vowm:1', 'vowm:2', 'vowm:4', 'vows:1', 'vows:2', 'vows:3', 'vown:1', 'vown:2', 'vown:3', 'ini:c:all', 'ini:w:all', 'sjoin:1', 'sjoin:3', 'smatch:1', 'smatch:3']);
    for (const i of ITEMS) {
      expect(isFreeLitItem(i)).toBe(free.includes(i));
      expect(isItemAllowed(i, 'games', 'full')).toBe(true);
    }
    const pages = buildWorksheetPages(games(ITEMS), 'free');
    expect(pages).toHaveLength(free.length);
  });

  it('each set prints its CLR code in its own class only; the teacher\'s text in the class of the sheet', () => {
    const code = (i: string, level: 'presc' | 'CP' | 'I' | 'II' | 'III') => sheetCompetences(games([i]), level).map((r) => `${r.programme} ${r.level} ${r.code}`);
    const expected = (i: string): Partial<Record<string, string>> => {
      const kind = i.split(':')[0];
      const own = litSetLevel(i);
      const table: Record<string, Partial<Record<string, string>>> = {
        cloze: { CP: '3.1', I: '3.1', II: '3.2' }, vowc: { CP: '3.1', I: '1.3', II: '1.3' }, vowm: { CP: '3.1', I: '1.3', II: '1.3' }, vows: { II: '1.3' },
        vown: { CP: '3.1', I: '1.3', II: '1.3' }, ini: { CP: '1.3', I: '1.3' }, sjoin: { CP: '1.3', I: '1.3' }, smatch: { CP: '1.3', I: '1.3' },
      };
      return own ? { [own]: table[kind][own] } : table[kind];
    };
    for (const i of ITEMS)
      for (const level of ['presc', 'CP', 'I', 'II', 'III'] as const) {
        const want = expected(i)[level];
        expect(code(i, level), `${i} ${level}`).toEqual(want ? [`clr-p-ii ${level} ${want}`] : []);
      }
    // sorting single letters gets no code (CP, I); the words of clasa a II-a do
    expect(code('vows:1', 'CP')).toEqual([]);
    expect(code('vows:2', 'I')).toEqual([]);
    expect(code('vows:3', 'II')).toEqual(['clr-p-ii II 1.3']);
  });

  it('in the catalogue (/cauta): the family, the class of the set, its code, free or not, with answers', () => {
    const entries = catalog();
    for (const i of ITEMS) {
      const e = entries.find((x) => x.id === `games:${i}`)!;
      expect(e, i).toBeTruthy();
      expect(e.family).toBe(i.startsWith('cloze:') ? 'Citire și scriere' : 'Sunete și silabe');
      expect(e.subject).toBe('romana');
      expect(e.title).toBe(litLabel(i));
      if (litSetLevel(i)) expect(e.levels).toEqual([litSetLevel(i)]);
      else expect(e.levels).toEqual(['CP', 'I', 'II']);
      expect(e.answers, i).toBe(true);
      expect(e.free).toBe(isItemAllowed(i, 'games', 'free'));
    }
  });

  it('the ready-made sheets open the free set of each class', () => {
    const ids = ['completeaza-textul', 'vocalele-incercuieste', 'vocalele-completeaza', 'vocale-si-consoane', 'numara-vocalele', 'cu-ce-sunet-incepe', 'lipeste-silabele', 'uneste-silabele'];
    for (const id of ids) {
      const p = SHEET_PRESETS.find((x) => x.id === id)!;
      expect(p, id).toBeTruthy();
      for (const level of p.levels!) {
        const config = presetConfig(p, level);
        expect(config.selectedItems).toHaveLength(1);
        for (const i of config.selectedItems) {
          expect(isItemAllowed(i, 'games', 'free'), `${id} ${level} ${i}`).toBe(true);
          expect(litSetLevel(i), `${id} ${level}`).toBe(level);
        }
      }
    }
  });
});

// ───────────────────────── the words ─────────────────────────

describe('the words of the sheets', () => {
  it('the vowel words: every vowel letter one sound, as many vowels as syllables, comma below', () => {
    for (const w of VOWEL_WORDS) {
      expect(oneVowelPerSound(w.word), w.word).toBe(true);
      expect(vowelsOf(w.word).length, w.word).toBe(w.syllables.length);
      expect(CEDILLA.test(w.word)).toBe(false);
    }
    for (const out of ['arici', 'avion', 'dovleac']) expect(VOWEL_WORDS.map((w) => w.word), out).not.toContain(out);
    expect(['a', 'ă', 'â', 'e', 'i', 'î', 'o', 'u', 'Ă', 'Î'].every(isVowel)).toBe(true);
    expect(['b', 'ș', 'ț', 'y', 'w'].some(isVowel)).toBe(false);
  });

  it('each set draws from its class: CP without the letter groups, the endings, the â and î, the right length', () => {
    for (const v of VARIANTS) {
      const cpWords = [...vowcWords(1, v), ...vowcWords(2, v), ...vowmWords(1, v), ...vownWords(1, v)];
      for (const w of cpWords) expect(NOT_CP.test(w.word), `${w.word} ${v}`).toBe(false);
      expect(vowcWords(3, v).filter((w) => /(ce|ci|ge|gi|che|chi|ghe|ghi)/.test(w.word)).length).toBeGreaterThanOrEqual(3);
      expect(vowcWords(4, v).filter((w) => /[âî]/.test(w.word)).length).toBeGreaterThanOrEqual(2);
      expect(vownWords(3, v).filter((w) => /[âî]/.test(w.word)).length).toBeGreaterThanOrEqual(2);
      for (let n = 1; n <= 4; n++) {
        const m = vowmWords(n, v);
        expect(m).toHaveLength(8);
        for (const w of m) expect(isVowel([...w.word].pop()!), w.word).toBe(false);
        expect(new Set(m.map((w) => w.word)).size).toBe(8);
        const c = vowcWords(n, v);
        expect(c).toHaveLength(8);
        expect(new Set(c.map((w) => w.word)).size).toBe(8);
      }
      for (let n = 1; n <= 3; n++) {
        const c = vownWords(n, v);
        expect(c).toHaveLength(8);
        expect(new Set(c.map((w) => w.word)).size).toBe(8);
        // the counting sheet mixes lengths
        expect(new Set(c.map((w) => w.syllables.length)).size).toBeGreaterThan(1);
      }
    }
    for (const pools of [VOWC_POOLS, VOWM_POOLS, VOWN_POOLS]) for (const p of pools) expect(p.words.length).toBeGreaterThanOrEqual(8);
  });

  it('the sorting sets: half vowels, letters of the alphabet, words that start or end as the box says', () => {
    for (const v of VARIANTS) {
      const a = sortSet(1, v);
      expect(a.things).toHaveLength(12);
      expect(a.things.filter(isVowel)).toHaveLength(5);
      expect(sortSet(2, v).things.filter(isVowel)).toHaveLength(6);
      for (const n of [3, 4]) {
        const s = sortSet(n, v);
        expect(s.things).toHaveLength(8);
        expect(new Set(s.things).size).toBe(8);
        expect(s.things.filter((t) => isVowel(sortKey(s, t)))).toHaveLength(4);
        for (const t of s.things) expect(VOWEL_WORDS.map((w) => w.word)).toContain(t);
      }
      for (const t of [...a.things, ...sortSet(2, v).things]) expect(t).toMatch(/^[a-zăâîșț]$/);
    }
  });

  it('„Cu ce sunet începe?”: eight different pictures, every first letter taught, three different letters to choose from', () => {
    for (const mode of ['c', 'w'] as const)
      for (const stage of ['all', ...INI_STAGES[mode]])
        for (const v of [1, 2, 7, 23]) {
          const taught = iniTaught(mode, stage);
          expect(iniPool(mode, stage).length, `${mode} ${stage}`).toBeGreaterThanOrEqual(INI_COUNT);
          const cards = iniCards(mode, stage, v);
          expect(cards).toHaveLength(INI_COUNT);
          expect(new Set(cards.map((c) => c.word.word)).size).toBe(INI_COUNT);
          for (const c of cards) {
            expect(taught).toContain(c.word.initial);
            if (mode === 'w') {
              expect(c.choices).toEqual([]);
              continue;
            }
            expect(c.choices).toHaveLength(3);
            expect(new Set(c.choices).size).toBe(3);
            expect(c.choices).toContain(c.word.initial);
            for (const l of c.choices) {
              expect(taught, `${stage} ${l}`).toContain(l);
              expect(['Ă', 'Â', 'K', 'Q', 'W', 'X', 'Y']).not.toContain(l);
            }
          }
          // the first letters are mixed, not twelve of one
          expect(new Set(cards.map((c) => c.word.initial)).size).toBeGreaterThanOrEqual(4);
        }
  });

  it('„Lipește silabele”: the syllables of the curated words, CP without the letter groups, one right way of joining the cards', () => {
    const known = new Set([...KNOWN_WORDS, ...PHONO_WORDS.map((w) => w.word)]);
    for (const pool of JOIN_POOLS) for (const w of pool) expect(w.syllables.join('')).toBe(w.word);
    for (const w of [...JOIN_POOLS[0], ...JOIN_POOLS[1], ...MATCH_SPECS[0].pool, ...MATCH_SPECS[1].pool]) expect(NOT_CP.test(w.word), w.word).toBe(false);
    for (const v of VARIANTS) {
      for (let n = 1; n <= 4; n++) {
        const j = joinWords(n, v);
        expect(j).toHaveLength(8);
        expect(new Set(j.map((w) => w.word)).size).toBe(8);
        expect(new Set(j.map((w) => w.syllables.length)).size).toBe(1);
        const lay = matchLayout(n, v);
        const spec = MATCH_SPECS[n - 1];
        expect(lay.words).toHaveLength(spec.count);
        // each word's cards are on its rows; no card twice in a column; no card in line with the first one
        lay.words.forEach((w, wi) => {
          expect(lay.rows[wi].map((r, k) => lay.columns[k][r])).toEqual(matchCards(w, spec.split));
          expect(lay.rows[wi][0]).toBe(wi);
          for (let k = 1; k < lay.columns.length; k++) expect(lay.rows[wi][k], `${n} ${v}`).not.toBe(wi);
        });
        for (const col of lay.columns) expect(new Set(col).size).toBe(col.length);
        // every other way of joining one card of each column gives no word the app knows
        const right = new Set(lay.rows.map((r) => r.join(',')));
        const paths = (k: number): number[][] => (k === lay.columns.length ? [[]] : lay.columns[k].flatMap((_, i) => paths(k + 1).map((p) => [i, ...p])));
        for (const p of paths(0)) if (!right.has(p.join(','))) expect(known.has(p.map((i, k) => lay.columns[k][i]).join('')), `${n} ${v} ${p}`).toBe(false);
      }
    }
  });
});

// ───────────────────────── „Completează textul” ─────────────────────────

describe('„Completează textul”', () => {
  it('the ready texts: their class, their gaps, Romanian with the comma below, short enough', () => {
    const counts = CLOZE_EXAMPLES.map((e) => parseCloze(e.text));
    expect(counts.map((c) => c.title)).toEqual(CLOZE_EXAMPLES.map((e) => e.title));
    expect(counts.map((c) => c.gaps.length)).toEqual([5, 7, 6, 7]);
    for (const [i, e] of CLOZE_EXAMPLES.entries()) {
      expect(CEDILLA.test(e.text)).toBe(false);
      expect(parseCloze(e.text).auto).toBe(false);
      expect(cleanClozeText(e.text)).toBe(e.text);
      const words = stripBrackets(e.text).split('\n').slice(1).join(' ').split(/\s+/).filter(Boolean);
      const level = LIT_LEVELS.cloze[i];
      expect(words.length, e.title).toBeLessThanOrEqual(level === 'CP' ? 30 : level === 'I' ? 75 : 120);
      // clasa pregătitoare: no diphthong, hiatus or letter group in any word
      if (level === 'CP') for (const w of words) expect(NOT_CP.test(w.toLocaleLowerCase('ro')), w).toBe(false);
      expect(filledText(parseCloze(e.text))).toBe(stripBrackets(e.text).split('\n').slice(1).join(' '));
    }
  });

  it('the brackets: the punctuation moves out of the gap, empty brackets and stray ones are left out, a title is found', () => {
    const c = parseCloze('Ana are [mere.] „[Bravo!]” a spus [ ] mama. [un măr] [');
    expect(c.title).toBe('');
    expect(c.gaps).toEqual(['mere', 'Bravo', 'un măr']);
    const pieces = c.paragraphs[0];
    expect(pieces.find((p) => p.word === 'mere')).toMatchObject({ gap: true, after: '.' });
    expect(pieces.find((p) => p.word === 'Bravo')).toMatchObject({ gap: true, before: '„', after: '!”' });
    expect(filledText(c)).toBe('Ana are mere. „Bravo!” a spus mama. un măr');
    const t = parseCloze('Toamna\nAna culege [mere].\n\nBunicul ajută.');
    expect(t.title).toBe('Toamna');
    expect(t.paragraphs).toHaveLength(2);
    expect(parseCloze('Ana are [mere].').title).toBe('');
  });

  it('„Alege automat”: every fourth content word, never a short word of the frame, a name, a word with a hyphen or the title', () => {
    const text = 'Vara la mare\nVara mergem la mare cu toată familia. Tata duce umbrela, iar mama duce mingea. Eu fac castele din nisip ud. Seara Ana s-a jucat într-un parc.';
    const marked = autoBracket(text);
    expect(stripBrackets(marked)).toBe(text);
    const c = parseCloze(marked);
    expect(c.title).toBe('Vara la mare');
    expect(c.gaps).toEqual(['familia', 'duce', 'nisip']);
    for (const g of c.gaps) expect(['și', 'la', 'cu', 'din', 'iar', 'Ana', 's-a', 'într-un', 'Vara']).not.toContain(g);
    expect(parseCloze(autoBracket(text, 3)).gaps.length).toBeGreaterThan(c.gaps.length);
    // a text without brackets gets the same gaps on the sheet
    expect(parseCloze(text)).toMatchObject({ auto: true, gaps: c.gaps });
    // brackets already there are replaced
    expect(autoBracket('Ana are [mere] și pere bune multe roșii.')).toBe('Ana are mere și pere bune [multe] roșii.');
  });

  it('the teacher\'s text is cleaned: the comma below, nothing the font cannot print, one empty line, at most 650 characters, at most 24 gaps', () => {
    expect(cleanClozeText('Ştefan  şi Ţuţu 🍎 → [mere]\r\n\r\n\r\n\tgata')).toBe('Ștefan și Țuțu [mere]\n\ngata');
    expect(cleanClozeText('x'.repeat(2000))).toHaveLength(MAX_CLOZE_TEXT);
    expect(cleanClozeText(null)).toBe('');
    const many = Array.from({ length: 40 }, (_, i) => `[cuvânt${'abcdefghijklmnopqrstuvwxyz'[i % 26]}]`).join(' ');
    expect(parseCloze(many).gaps).toHaveLength(MAX_CLOZE_GAPS);
    const chars = new Set([...cleanClozeText('Ăâîșț ÀÉÖÜß ĳſ ‰ ✓ „ab” – … « » ’ ( ) / & % 0-9 ; : ! ?')].map((c) => c.codePointAt(0)!));
    for (const c of chars) expect(NUNITO.regular.has(c) && NUNITO.bold.has(c), String.fromCodePoint(c)).toBe(true);
  });

  it('the options: the bank on, the first letter and the rows off, unless chosen', () => {
    expect(clozeSettings(games([]))).toEqual({ text: '', bank: true, first: false, lines: false });
    expect(clozeSettings(games([], { literacy: { clozeBank: false, clozeFirst: true, clozeLines: true, clozeText: ' x ' } }))).toEqual({ text: 'x', bank: false, first: true, lines: true });
  });

  it('the teacher\'s text: drawn when it has gaps, else the ready text of the class; the bank shuffled the same way every time', () => {
    const own = games(['cloze:t'], { literacy: { clozeText: TEACHER_TEXT } });
    expect(clozeOf(own, 'cloze:t').text.gaps).toEqual(['noaptea', 'alb', 'sania', 'roșii', 'veseli']);
    expect(clozeOf(games(['cloze:t'], { curriculumLevel: 'I' }), 'cloze:t').text.title).toBe('În grădină');
    expect(clozeOf(games(['cloze:t'], { curriculumLevel: 'CP' }), 'cloze:t').text.title).toBe('LA BUNICA');
    expect(clozeOf(games(['cloze:t'], { curriculumLevel: 'CP', letterMode: 'lowercase' }), 'cloze:t').text.title).toBe('La bunica');
    expect(clozeOf(games(['cloze:t']), 'cloze:t').text.title).toBe('Ghiocelul');
    // a CP teacher's text stays as typed (not in capitals)
    expect(clozeOf(games(['cloze:t'], { curriculumLevel: 'CP', literacy: { clozeText: TEACHER_TEXT } }), 'cloze:t').text.title).toBe('Iarna în parc');
    const c = clozeOf(own, 'cloze:t').text;
    expect(clozeBank(c, 'x')).toEqual(clozeBank(c, 'x'));
    expect([...clozeBank(c, 'x')].sort()).toEqual([...c.gaps].sort());
    expect(clozeBank(c, 'x')).not.toEqual(c.gaps);
  });

  it('saving the sheet keeps the text and takes the child\'s name out of it', () => {
    const c = games(['cloze:t'], { childName: 'Ana Popescu', literacy: { clozeText: 'Ana Popescu are [mere]. Ana și Radu merg acasă. Banana e galbenă.' } });
    const saved = configForSaving(c).literacy!.clozeText!;
    expect(saved).toBe('… are [mere]. … și Radu merg acasă. Banana e galbenă.');
    expect(configForSaving(games(['cloze:t'], { literacy: { clozeText: 'Ana are [mere].' } })).literacy).toEqual({ clozeText: 'Ana are [mere].' });
  });
});

// ───────────────────────── the pages ─────────────────────────

describe('the pages', () => {
  const CONFIGS: Partial<WorksheetConfig>[] = [
    {},
    { letterMode: 'lowercase', curriculumLevel: 'CP' },
    { letterMode: 'paired', curriculumLevel: 'I' },
    { childName: 'Ana-Maria Popescu', curriculumLevel: 'II', literacy: { clozeText: TEACHER_TEXT, clozeFirst: true, clozeLines: true, noPictures: true } },
    { variantSeed: 17, literacy: { clozeBank: false, clozeLines: true } },
    { variantSeed: 404, curriculumLevel: 'CP', literacy: { clozeText: 'Vara la mare\nVara mergem la mare cu toată familia. Tata duce umbrela, iar mama duce mingea. Eu fac castele din nisip ud.' } },
  ];

  it('one page per item, everything inside the A4 margins, no text on another, every character in the embedded font', () => {
    for (const c of CONFIGS) {
      const pages = buildWorksheetPages(games(ITEMS, c), 'full');
      expect(pages).toHaveLength(ITEMS.length);
      pages.forEach((p, k) => {
        const where = `${ITEMS[k]} ${JSON.stringify(c)}`;
        expect([p.width, p.height]).toEqual([210, 297]);
        const drawing = { ...p, ops: flattenOps(p.ops).filter((o) => o.t !== 'text') as PageOps['ops'] };
        expect(opsOutside(drawing, { minX: 11, minY: 11, maxX: 199, maxY: 289 }), where).toEqual([]);
        for (const t of texts(p)) {
          if (t.emoji) continue;
          const b = realBox(t);
          expect(b.minY >= 11 && b.maxY <= 289 && b.minX >= 11.5 && b.maxX <= 198.5, `${t.text} ${where}`).toBe(true);
          const font = t.weight === 'bold' ? NUNITO.bold : NUNITO.regular;
          for (const ch of t.text) expect(font.has(ch.codePointAt(0)!), `„${ch}” in „${t.text}” ${where}`).toBe(true);
          expect(CEDILLA.test(t.text)).toBe(false);
        }
        expect(realOverlaps(p), where).toEqual([]);
      });
    }
  }, 120_000);

  it('the activity fills the page: nothing drawn stops more than 45 mm above the note for the adult', () => {
    for (const c of CONFIGS.slice(0, 4))
      for (const p of buildWorksheetPages(games(ITEMS, c), 'full')) {
        const bottom = Math.max(...flattenOps(p.ops).filter((o) => o.t !== 'text').map((o) => opBox(o)?.maxY ?? 0));
        expect(bottom, JSON.stringify(c)).toBeGreaterThan(297 - 12 - 20 - 45);
      }
  });

  it('the letters and words printed are those of the draw, in the letter mode of clasa pregătitoare', () => {
    const printed = (i: string, c: Partial<WorksheetConfig> = {}) => texts(buildLitPage(games([i], c), i, 'full')!).map((t) => t.text);
    // the words spaced out letter by letter (two no-break spaces), in capitals in CP unless the sheet is in small letters
    const spaced = (w: string) => [...w].join('\u00A0\u00A0');
    for (const w of vowcWords(1)) expect(printed('vowc:1')).toContain(spaced(w.word.toLocaleUpperCase('ro')));
    for (const w of vowcWords(1)) expect(printed('vowc:1', { letterMode: 'lowercase' })).toContain(spaced(w.word));
    for (const w of vowcWords(3)) expect(printed('vowc:3')).toContain(spaced(w.word));
    for (const w of vownWords(2)) expect(printed('vown:2')).toContain(spaced(w.word));
    // the missing vowels are not printed, except in the example: the consonants between them are
    const m = printed('vowm:2');
    for (const w of vowmWords(2).slice(1)) for (const run of w.word.split(/[aăâeiîou]+/).filter(Boolean)) expect(m, w.word).toContain(run);
    expect(m.filter((t) => isVowel(t))).toHaveLength(vowelsOf(vowmWords(2)[0].word).length + 8);
    // the three letters of each card, in order, on one text
    const choices = printed('ini:c:L');
    for (const c of iniCards('c', 'L')) expect(choices.some((t) => new RegExp(`^${c.choices.join('\u2009+')}$`).test(t)), c.choices.join(' ')).toBe(true);
    for (const w of joinWords(1)) for (const s of w.syllables) expect(printed('sjoin:1')).toContain(s.toLocaleUpperCase('ro'));
    for (const col of matchLayout(4).columns) for (const t of col) expect(printed('smatch:4')).toContain(t);
    // the cloze: the words of the bank, the text without the answers
    const cl = printed('cloze:t', { literacy: { clozeText: TEACHER_TEXT } });
    for (const g of ['noaptea', 'alb', 'sania', 'roșii', 'veseli']) expect(cl).toContain(g);
    expect(cl.join(' ')).not.toContain('toată noaptea');
    const noBank = printed('cloze:t', { literacy: { clozeText: TEACHER_TEXT, clozeBank: false } });
    for (const g of ['noaptea', 'sania', 'veseli']) expect(noBank).not.toContain(g);
    // the first letter in the gaps
    const first = printed('cloze:t', { literacy: { clozeText: TEACHER_TEXT, clozeBank: false, clozeFirst: true } });
    for (const l of ['n', 'a', 's', 'r', 'v']) expect(first).toContain(l);
  });

  it('the answers page: every item, from the same draw as the page (and the variant)', () => {
    for (const v of [1, 6]) {
      const c = games(ITEMS, { mathAnswers: true, variantSeed: v });
      expect(buildWorksheetPages(c, 'full').length).toBeGreaterThan(ITEMS.length);
      for (const i of ITEMS.filter((x) => x !== 'cloze:t' && (!x.startsWith('cloze:') || v === 1))) expect(gameKeySection(c, i)?.title, i).toBe(litLabel(i));
      // a ready text is named by the text the variant shows
      const cloze = (i: string) => withVariant(v, () => clozeOf(c, i)).text;
      if (v > 1) expect(gameKeySection(c, 'cloze:2')?.title).toBe(`${LIT_KIND_TITLES.cloze} (clasa I, ${cloze('cloze:2').title})`);
      expect(gameKeySection(c, 'cloze:t')?.title).toBe(`${LIT_KIND_TITLES.cloze}: ${cloze('cloze:t').title}`);
      expect(gameKeySection(c, 'vowm:3')!.entries).toEqual(vowmWords(3, v).map((w) => w.word));
      expect(gameKeySection(c, 'vown:1')!.entries).toEqual(vownWords(1, v).map((w) => `${w.word.toLocaleUpperCase('ro')} – ${w.syllables.length}`));
      expect(gameKeySection(c, 'ini:w:all')!.entries).toEqual(iniCards('w', 'all', v).map((x) => `${x.word.word} – ${x.word.initial.toLocaleLowerCase('ro')}`));
      expect(gameKeySection(c, 'smatch:3')!.entries).toEqual(matchLayout(3, v).words.map((w) => w.syllables.join('-')));
      expect(gameKeySection(c, 'cloze:2')!.entries).toEqual(v === 1 ? parseCloze(CLOZE_EXAMPLES[1].text).gaps : cloze('cloze:2').gaps);
      const sort = sortSet(4, v);
      expect(gameKeySection(c, 'vows:4')!.entries[0]).toBe(`Se termină cu o vocală: ${sort.things.filter((t) => isVowel(sortKey(sort, t))).join(', ')}`);
    }
    const own = games(['cloze:t'], { mathAnswers: true, literacy: { clozeText: TEACHER_TEXT } });
    expect(gameKeySection(own, 'cloze:t')).toEqual({ title: `${LIT_KIND_TITLES.cloze}: Iarna în parc`, entries: ['noaptea', 'alb', 'sania', 'roșii', 'veseli'], perLine: 4, numbered: true });
  });

  it('the same pages every time (preview = PDF), another sheet for „Altă variantă”', () => {
    const a = JSON.stringify(buildWorksheetPages(games(ITEMS, { mathAnswers: true }), 'full'));
    expect(JSON.stringify(buildWorksheetPages(games(ITEMS, { mathAnswers: true }), 'full'))).toBe(a);
    for (const i of ITEMS) {
      const one = JSON.stringify(buildWorksheetPages(games([i]), 'full'));
      const two = JSON.stringify(buildWorksheetPages(games([i], { variantSeed: 2 }), 'full'));
      expect(two, i).not.toBe(one);
    }
  });

  it('„Aranjarea paginii”: the teacher\'s instruction takes the place of the sheet\'s own', () => {
    const instruction = 'Lucrează singur, apoi verifică cu colegul de bancă.';
    for (const i of ['cloze:1', 'vowc:1', 'vows:3', 'ini:w:all', 'sjoin:2', 'smatch:3']) {
      const [page] = buildWorksheetPages(games([i], { pageLayout: { instruction } }), 'full');
      const printed = texts(page).map((t) => t.text);
      expect(printed, i).toContain(instruction);
    }
  });
});
