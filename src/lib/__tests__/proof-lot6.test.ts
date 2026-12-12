import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { flattenOps } from '@/lib/glyphs/geometry';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { POEMS, RHYME_PAIRS } from '@/lib/worksheet/cls2-texts';
import { ACTION_WORDS, NAMING, TRAIT_WORDS } from '@/lib/worksheet/cls2-words';
import { SYL_WORDS } from '@/lib/worksheet/cls2-data';
import { READ_WORDS } from '@/lib/worksheet/cls1b-words';
import { SPLIT_WORDS } from '@/lib/worksheet/cls1b-data';
import { PICTURED, SYLLABLED } from '@/lib/worksheet/cls1-data';
import {
  PICTURE_SENTENCES, PICTURE_WORDS, PROJECT_GROUPS, QUALITY_ROWS, QUALITY_SETS, RIDDLES, SAME_FORM, SURVEYS, THEMES,
} from '@/lib/worksheet/cls1b-content';
import { ACTIVITIES } from '@/lib/worksheet/mate5-data';
import { m5Sheet } from '@/lib/worksheet/mate5-pages';

/**
 * Lot 6, the proofreading of the clasa I / a II-a content of lots 4 and 5: the rules a reader checked by hand, kept here so
 * that a new entry cannot break them — the poems rhyme and keep their measure, every syllable split follows the DOOM 3
 * consonant rules, the sorting words are not read two ways, the pictures show the animal named, the day is on the lit
 * half of the Earth, the activities of a day at hours a child lives them.
 */

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const V10 = Array.from({ length: 10 }, (_, i) => i + 1);
const VOWELS = 'aăâeiîou';

// ───────────────────────── poems ─────────────────────────

/** Words whose vowels a run of letters does not count right (a hiatus inside a group, or one syllable more). */
const SYLLABLES_OF: Record<string, number> = { aurii: 3, copiii: 3, ziua: 2, curcubeul: 4, creioane: 3, voios: 2, fluier: 2, construim: 3, noul: 2, sufragerie: 5, ploaia: 2 };

/**
 * The syllables of a line of verse, as it is read: each run of vowels one syllable (the diphthongs and triphthongs),
 * a word ending in a consonant and „i” („verzi”, „ochi”, „parcă-mi”) without its last „i”, the words joined by a hyphen
 * read together („zărește-un”, „Marea-i”).
 */
export function verseSyllables(line: string): number {
  let n = 0;
  for (const token of line.toLocaleLowerCase('ro').replace(/[.,:;!?„”"«»]/g, ' ').split(/\s+/).filter(Boolean)) {
    const w = token.replace(/-/g, '');
    const runs = (w.match(/[aăâeiîou]+/g) ?? []).length;
    const tail = runs > 1 && w.endsWith('i') && !VOWELS.includes(w[w.length - 2]) ? 1 : 0;
    const base = token.split('-')[0];
    const own = SYLLABLES_OF[base];
    n += runs - tail + (own ? own - ((base.match(/[aăâeiîou]+/g) ?? []).length) : 0);
  }
  return n;
}

const lastWord = (line: string) => line.replace(/[.,:;!?”„]/g, '').trim().split(/\s+/).pop()!.toLocaleLowerCase('ro');
/** The rhyme heard: the word from its last vowel group on, with the consonant before it when the group ends the word. */
const rime = (w: string) => w.slice(-2);

describe('the poems of clasa a II-a', () => {
  it('the counter of syllables reads as a child reads', () => {
    expect(verseSyllables('Vine toamna pe cărare,')).toBe(8);
    expect(verseSyllables('Când zărește-un ghem de lână,')).toBe(8);
    expect(verseSyllables('Muguri verzi pe ramuri cresc,')).toBe(7);
    expect(verseSyllables('Parcă-mi spune noi povești.')).toBe(7);
    expect(verseSyllables('Iar copiii, puși pe joacă,')).toBe(8);
  });

  it.each(POEMS.map((p) => [p.title, p] as const))('„%s”: lines 2 and 4 rhyme and have the same measure; every line 7 or 8 syllables', (_t, p) => {
    p.stanzas.forEach((st) => {
      const [a, b] = [lastWord(st[1]), lastWord(st[3])];
      expect(a, p.title).not.toBe(b);
      expect(rime(a), `${p.title}: ${a} / ${b}`).toBe(rime(b));
      expect(verseSyllables(st[1]), `${p.title}: ${st[1]} / ${st[3]}`).toBe(verseSyllables(st[3]));
      for (const l of st) expect([7, 8], `${p.title}: „${l}” has ${verseSyllables(l)}`).toContain(verseSyllables(l));
    });
  });

  it('the rhyming pairs of the exercises end alike and are different words', () => {
    for (const [a, b] of RHYME_PAIRS) {
      expect(a).not.toBe(b);
      expect(rime(a), `${a} ${b}`).toBe(rime(b));
    }
  });
});

// ───────────────────────── syllables ─────────────────────────

/** ch and gh are one consonant. */
const unitsOf = (s: string) => s.replace(/ch/g, 'Ç').replace(/gh/g, 'Ğ');
const MUTE = 'bcdfgĞhptvÇ';
/** Three consonants split after the second (DOOM 3): sculp-tor, punc-tul, arc-tic… */
const TWO_ONE = ['lpt', 'mpt', 'mpț', 'nct', 'ncț', 'ncș', 'ndv', 'rct', 'rtf', 'stm'];

/** Why a split goes against the DOOM 3 rules for the consonants between two vowels (null when it follows them). */
export function splitFault(word: string, syllables: string[]): string | null {
  if (syllables.join('') !== word) return `${syllables.join('-')} is not ${word}`;
  for (let k = 0; k + 1 < syllables.length; k++) {
    const left = unitsOf(syllables[k]), right = unitsOf(syllables[k + 1]);
    if (!/[aăâeiîou]/.test(left) || !/[aăâeiîou]/.test(right)) return `${syllables.join('-')}: a syllable without a vowel`;
    const lc = /[^aăâeiîou]*$/.exec(left)![0], rc = /^[^aăâeiîou]*/.exec(right)![0];
    const cl = lc + rc;
    const want = cl.length === 0 ? 0
      : cl.length === 1 ? 0
      : cl.length === 2 ? (MUTE.includes(cl[0]) && 'lr'.includes(cl[1]) ? 0 : 1)
      : cl.length === 3 ? (TWO_ONE.includes(cl) ? 2 : 1)
      : -1;
    if (want >= 0 && lc.length !== want) return `${syllables.join('-')}: „${cl}” should split after ${want}`;
    if (want < 0 && lc.length < 1) return `${syllables.join('-')}: „${cl}” should keep its first consonant`;
  }
  return null;
}

describe('the syllables, after the DOOM 3 rules', () => {
  it('the checker knows the rules', () => {
    expect(splitFault('carte', ['car', 'te'])).toBeNull();
    expect(splitFault('capră', ['ca', 'pră'])).toBeNull();
    expect(splitFault('ghiozdan', ['ghioz', 'dan'])).toBeNull();
    expect(splitFault('fereastră', ['fe', 'reas', 'tră'])).toBeNull();
    expect(splitFault('ureche', ['u', 're', 'che'])).toBeNull();
    expect(splitFault('pește', ['pe', 'ște'])).not.toBeNull();
    expect(splitFault('casă', ['cas', 'ă'])).not.toBeNull();
  });

  const lists: [string, { word: string; syllables: string[] }[]][] = [
    ['cls1b-words.ts READ_WORDS', READ_WORDS.map((s) => ({ word: s.replace(/-/g, ''), syllables: s.split('-') }))],
    ['phonology.ts PHONO_WORDS', PHONO_WORDS.map((w) => ({ word: w.word.toLocaleLowerCase('ro'), syllables: w.syllables.map((x) => x.toLocaleLowerCase('ro')) }))],
    ['cls1b-data.ts SPLIT_WORDS', [...SPLIT_WORDS].map(([word, syllables]) => ({ word, syllables }))],
    ['cls1-data.ts SYLLABLED', SYLLABLED.map((w) => ({ word: w.word, syllables: w.syllables }))],
    ['cls2-data.ts SYL_WORDS', SYL_WORDS],
  ];
  it.each(lists)('%s: every split', (_name, words) => {
    const faults = words.map((w) => splitFault(w.word, w.syllables)).filter(Boolean);
    expect(faults).toEqual([]);
  });
});

// ───────────────────────── words read one way ─────────────────────────

describe('the sorting words of clasa a II-a', () => {
  it('no action word that is also a name or a quality when printed alone', () => {
    const others = new Set([...NAMING.fiinte, ...NAMING.lucruri, ...NAMING.fenomene, ...TRAIT_WORDS]);
    for (const w of ACTION_WORDS) {
      expect(others.has(w), w).toBe(false);
      expect(['sare', 'udă', 'bate', 'sapă', 'cântec', 'lasă'], w).not.toContain(w);
    }
  });
});

// ───────────────────────── the pictures ─────────────────────────

describe('the pictures of the animals', () => {
  // 🐿️ is drawn as a chipmunk and 🐑 as a ram with curled horns: not „veveriță” nor „oaie” for a child of clasa I
  const WRONG = ['🐿️', '🐑'];
  it('no chipmunk for „veveriță”, no ram for „oaie” where a child names or reads the picture', () => {
    const pics = [
      ...QUALITY_SETS.flat().map((x) => x[0]), ...QUALITY_ROWS.map((q) => q.pic), ...RIDDLES.flatMap((r) => [r.pic, ...r.others]),
      ...SAME_FORM.flatMap((s) => [s.a[1], s.b[1]]), ...PICTURE_SENTENCES.map((p) => p[0]), ...PICTURE_WORDS.map((p) => p[1]),
      ...THEMES.flatMap((t) => t.pics), ...SURVEYS.flatMap((s) => s.options.map((o) => o[0])), ...PROJECT_GROUPS.flatMap((g) => g.animals.map((a) => a[0])),
      ...PICTURED.values(), ...SYLLABLED.map((w) => w.pic),
    ];
    for (const w of WRONG) expect(pics, w).not.toContain(w);
  });

  it('a picture in place of a word shows that word (a snowflake is „fulg”, not „zăpadă”)', () => {
    const word = new Map(PICTURE_WORDS.map(([, pic, w]) => [pic, w]));
    if (word.has('❄️')) expect(word.get('❄️')).toBe('fulg');
  });
});

// ───────────────────────── Soarele și Pământul ─────────────────────────

describe('the Sun and the Earth (terra:1)', () => {
  it.each(V10)('variant %i: the number of „ziua” is over the lit half, the one of „noaptea” over the dark half', (v) => {
    const sheet = m5Sheet('terra:1', v);
    const sun = sheet.tasks.find((t) => t.t === 'sun') as Extract<(typeof sheet.tasks)[number], { t: 'sun' }>;
    const page = buildWorksheetPages(games(['terra:1'], { curriculumLevel: 'I', ...(v > 1 ? { variantSeed: v } : {}) }), 'full')[0];
    const flat = flattenOps(page.ops);
    const sunC = flat.find((o) => o.t === 'circle' && o.r === 11)!;
    const earth = flat.find((o) => o.t === 'circle' && o.r === 14)!;
    if (sunC.t !== 'circle' || earth.t !== 'circle') throw new Error('no Sun or Earth');
    const marks = flat.filter((o): o is Extract<typeof o, { t: 'circle' }> => o.t === 'circle' && o.r === 2.8);
    const xOf = (name: string) => marks[sun.sun.marks.indexOf(name as never)].cx;
    const towardsSun = Math.sign(sunC.cx - earth.cx);
    expect(Math.sign(xOf('ziua') - earth.cx), `variant ${v}`).toBe(towardsSun);
    expect(Math.sign(xOf('noaptea') - earth.cx), `variant ${v}`).toBe(-towardsSun);
  });
});

// ───────────────────────── Durate ─────────────────────────

describe('the hours of the day (durata:2)', () => {
  it('school in the morning, the other activities by day, never past 20', () => {
    for (const [what, first, last] of ACTIVITIES) {
      expect(first, what).toBeGreaterThanOrEqual(8);
      expect(last, what).toBeLessThanOrEqual(20);
      expect(last - first, what).toBeGreaterThanOrEqual(2);
    }
    expect(ACTIVITIES.find((a) => a[0] === 'La școală')![2]).toBeLessThanOrEqual(14);
  });

  it.each(V10)('variant %i: every row inside the hours of its activity', (v) => {
    const sheet = m5Sheet('durata:2', v);
    const sched = sheet.tasks.find((t) => t.t === 'sched') as Extract<(typeof sheet.tasks)[number], { t: 'sched' }>;
    for (const row of sched.rows) {
      const [, first, last] = ACTIVITIES.find((a) => a[0] === row.what)!;
      expect(row.from, row.what).toBeGreaterThanOrEqual(first);
      expect(row.to, row.what).toBeLessThanOrEqual(last);
      expect(row.to).toBeGreaterThan(row.from);
    }
  });
});
