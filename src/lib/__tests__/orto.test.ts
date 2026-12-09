import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { hasIcon, iconOps } from '@/lib/hints/icons';
import { namedAlone } from '@/lib/hints/picture-words';
import { liveCatalog } from '@/lib/catalog/count';
import { catalog } from '@/lib/catalog/index';
import { entryConfig } from '@/lib/catalog/entry-config';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { isItemAllowed } from '@/lib/access';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { BOTTOM, M, W, fitSize } from '@/lib/worksheet/page-kit';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { isSirItem } from '@/lib/worksheet/siruri-sets';
import { isR34Item } from '@/lib/worksheet/r34';
import { isClrItem } from '@/lib/worksheet/clr';
import { isWordItem } from '@/lib/worksheet/word-sets';
import { isMoreItem } from '@/lib/worksheet/more-sets';
import { isFise2Item } from '@/lib/worksheet/fise2-sets';
import { isReadingItem } from '@/lib/worksheet/reading';
import { ORT_LEVELS, isFreeOrtItem, isOrtItem, ortItems, ortSetLevel, type OrtLevel } from '@/lib/worksheet/orto-sets';
import { ortLayout, ortShortLabel } from '@/lib/worksheet/orto-pages';
import {
  ABC_WORDS, AI_SENTENCES, AI_WORDS, ALPHABET, ANTONYMS, BOYS, CATS, COLONS, COMMAS, DIALOGUES, DOGS, EXCLAMATIONS, GIRLS, GROUPS, GROUP_PHRASES, GROUP_PICTURES,
  GROUP_WORDS_BY, HOMONYMS, HOMONYM_PICTURES, INTR, MBP_SENTENCES, M_WORDS, N_WORDS, OPPOSITE_PICTURES, ORT_SETS, OWNED, PARTICIPLES, PLAIN_WORDS, QUESTIONS,
  QUESTION_WORDS, RELATED, RIVERS, SA, SAU, SPLIT_WORDS, STATEMENTS, SYNONYMS, SYN_SENTENCES, TOWNS, TO_QUESTION, VGROUPS, VGROUP_FILL, VGROUP_PICTURES,
  VGROUP_SPELL, VGROUP_WORDS, X_FILL, X_SENTENCES, X_WORDS, aiParts, aiRule, aiSentence, alphaCompare, filledGaps, fitsRow, groupIndex, intrForm, letters, lineSplits,
  nasalAt, ortSheet, wrongNasal, wrongSplits, type OrtTask,
} from '@/lib/worksheet/orto-data';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * The spelling, punctuation, alphabet and vocabulary sheets of clasa pregătitoare – clasa a II-a (orto-sets.ts, orto-data.ts,
 * orto-pages.ts): the items and their registration, ten different sheets in every class through „Altă variantă”, every page
 * on the paper, and every pool checked against the rule the pupil applies, so that each item has one right answer.
 */

const ITEMS = ortItems();
const VARIANTS = Array.from({ length: 10 }, (_, i) => i + 1);
const MORE = Array.from({ length: 14 }, (_, i) => i + 1);
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const build = (item: string, v: number, extra: Partial<WorksheetConfig> = {}) => buildWorksheetPages(games([item], { mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}), ...extra }), 'full');
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const VOWELS = 'aeiouăâî';
const tasksOf = <T extends OrtTask['t']>(item: string, t: T, v: number) => ortSheet(item, v).tasks.filter((x): x is Extract<OrtTask, { t: T }> => x.t === t);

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

describe('the items', () => {
  it('22 sets, each for one class, keys of their own (no other family reads them), parsed, kept by the store, drawn, labelled', () => {
    expect(ITEMS).toHaveLength(22);
    expect(ITEMS.filter((i) => ortSetLevel(i) === 'CP')).toEqual(['sens:1']);
    for (const item of ITEMS) {
      expect(isOrtItem(item), item).toBe(true);
      expect(itemFitsCategory(item, 'games'), item).toBe(true);
      expect(sanitizeConfig(games([item])).selectedItems, item).toEqual([item]);
      expect(isActivityItem(item), item).toBe(true);
      expect(hasVariants(item), item).toBe(true);
      expect(activityLabel(item), item).toMatch(/\((clasa pregătitoare|clasa I|clasa a II-a)\)$/);
      expect(ortShortLabel(item), item).toMatch(/^(CP|Clasa I|Clasa a II-a): /);
      for (const other of [isLitItem, isSirItem, isR34Item, isClrItem, isWordItem, isMoreItem, isFise2Item, isReadingItem]) expect(other(item), item).toBe(false);
    }
    for (const bad of ['scr:0', 'scr:10', 'grl:3', 'sens:7', 'desp:2', 'abc', 'orto:1x', 'scr:1:2']) expect(isOrtItem(bad), bad).toBe(false);
    expect(sanitizeConfig(games(['scr:10', 'scr:2'])).selectedItems).toEqual(['scr:2']);
  });

  it('the free plan: the first set of each class of each kind', () => {
    const free = ITEMS.filter((i) => isItemAllowed(i, 'games', 'free'));
    expect(free).toEqual(['scr:1', 'scr:3', 'grl:1', 'grl:2', 'dif:1', 'dif:2', 'abc:1', 'abc:2', 'sens:1', 'sens:2', 'sens:4', 'desp:1']);
    for (const i of ITEMS) expect(isFreeOrtItem(i)).toBe(free.includes(i));
    for (const i of ITEMS) expect(isItemAllowed(i, 'games', 'full')).toBe(true);
  });

  it('the codes of the programme, only in the class of the set', () => {
    const codes = (item: string, level: OrtLevel) => sheetCompetences(games([item]), level).map((r) => `${r.programme} ${r.code}`);
    const want: Record<string, string> = {
      'scr:1': '4.2', 'scr:2': '4.2', 'scr:3': '4.2', 'scr:4': '4.2', 'scr:5': '4.2', 'scr:6': '4.2', 'scr:7': '4.2', 'scr:8': '4.2', 'scr:9': '4.2',
      'grl:1': '1.3', 'grl:2': '1.3', 'dif:1': '1.3', 'dif:2': '1.3', 'desp:1': '1.3',
    };
    for (const item of ITEMS) {
      const own = ortSetLevel(item)!;
      expect(codes(item, own), item).toEqual(want[item] ? [`clr-p-ii ${want[item]}`] : []);
      for (const l of (['CP', 'I', 'II'] as const).filter((x) => x !== own)) expect(codes(item, l), `${item} ${l}`).toEqual([]);
    }
  });

  it('in the catalogue, in the class of the set, with answers', () => {
    const entries = catalog().filter((e) => e.item && isOrtItem(e.item.replace(/^games:/, '')));
    expect(entries).toHaveLength(22);
    for (const e of entries) {
      const item = e.item!.replace(/^games:/, '');
      expect(e.levels, item).toEqual([ortSetLevel(item)]);
      expect(e.answers, item).toBe(true);
      expect(e.family).toBe(item.startsWith('sens:') ? 'Vocabular' : 'Ortografie și punctuație');
      expect(e.free).toBe(isFreeOrtItem(item));
    }
  }, 120_000);
});

describe('„Altă variantă”: ten different sheets in every class', () => {
  it('variants 1–10 build, give ten different first pages, variant 1 is the default sheet, the answers follow the draw', () => {
    const entries = liveCatalog().flatMap((e) => e.levels.map((level) => ({ e, level, config: entryConfig(e, level) })))
      .filter((x) => x.config && x.config.selectedItems.length && x.config.selectedItems.every(isOrtItem));
    expect(new Set(entries.flatMap((x) => x.config!.selectedItems))).toEqual(new Set(ITEMS));
    for (const { e, level, config } of entries) {
      const seen = new Set<string>();
      const plain = JSON.stringify(buildWorksheetPages(config!, 'full'));
      for (const v of VARIANTS) {
        const cfg = { ...config!, ...(v > 1 ? { variantSeed: v } : {}) };
        const pages = buildWorksheetPages(cfg, 'full');
        if (v === 1) expect(JSON.stringify(buildWorksheetPages({ ...config!, variantSeed: 1 }, 'full')), e.id).toBe(plain);
        seen.add(hash(pages[0]));
        for (const item of config!.selectedItems) {
          const key = gameKeySection(cfg, item);
          expect(key?.entries.length, `${item} ${v}`).toBeGreaterThan(0);
          const withKey = buildWorksheetPages({ ...cfg, mathAnswers: true }, 'full');
          expect(texts(withKey[withKey.length - 1]), `${item} ${v}`).toContain('Răspunsuri');
        }
      }
      expect(seen.size, `${e.id} ${level}`).toBe(10);
    }
  }, 240_000);

  it('the same sheet for the same seed; the answers of the key are the answers of the draw', () => {
    for (const item of ITEMS)
      for (const v of [1, 2, 7]) {
        expect(JSON.stringify(ortSheet(item, v))).toBe(JSON.stringify(ortSheet(item, v)));
        const key = gameKeySection(games([item], v > 1 ? { variantSeed: v } : {}), item)!;
        const sheet = ortSheet(item, v);
        expect(key.entries.filter((x) => x.startsWith(`${sheet.tasks.length}.`)).length, `${item} ${v}`).toBeGreaterThan(0);
      }
  });
});

describe('every variant on the paper', () => {
  it('the tasks end above the line for the adult; everything on the A4 page; no texts on each other; ș ț with the comma; no picture a child names otherwise', () => {
    for (const item of ITEMS) {
      for (const v of MORE) {
        const sheet = ortSheet(item, v);
        expect(ortLayout(sheet, sheet.help ? 53 : 48).bottom, `${item} ${v}`).toBeLessThanOrEqual(BOTTOM);
        const pages = build(item, v);
        pages.forEach((p, i) => {
          expect(opsOutside(p, { minX: 5, minY: 5, maxX: p.width - 5, maxY: p.height - 5 }), `${item} ${v} page ${i}`).toEqual([]);
          if (i === 0) expect(textOverlaps(p), `${item} ${v}`).toEqual([]);
          for (const t of texts(p)) expect(t, t).not.toMatch(/[şţŞŢ]/);
        });
        expect(opsOutside(pages[0], { minX: 11.5, minY: 11.5, maxX: 210 - 11.5, maxY: 297 - 12 }), `${item} ${v}`).toEqual([]);
        expect([...flagged(pages.flatMap((p) => p.ops))], `${item} ${v}`).toEqual([]);
        // and in the class of the set, with its competence line at the foot
        const own = buildWorksheetPages(games([item], { curriculumLevel: ortSetLevel(item)!, ...(v > 1 ? { variantSeed: v } : {}) }), 'full')[0];
        expect(opsOutside(own, { minX: 5, minY: 5, maxX: 205, maxY: 292 }), `${item} ${v}`).toEqual([]);
      }
    }
  }, 240_000);

  it('the help line of every set is readable (not shrunk below 2.9 mm)', () => {
    for (const sets of Object.values(ORT_SETS)) for (const s of sets) if (s.help) expect(fitSize(s.help, 3.6, W - 2 * M), s.help).toBeGreaterThanOrEqual(2.9);
  });

  it('a sentence the pupil rewrites in clasa I fits one writing row', () => {
    for (const item of ['scr:1', 'scr:2'])
      for (const v of MORE) for (const t of tasksOf(item, 'rewrite', v)) for (const it of t.items) expect(fitsRow(it.answer, 'I'), `${item} ${v}: ${it.answer}`).toBe(true);
    for (const v of MORE) expect(tasksOf('scr:1', 'rewrite', v)[0].items, `scr:1 ${v}`).toHaveLength(2);
  });
});

describe('the pools: one right answer, by the rule', () => {
  const NAMES = new Set([...GIRLS, ...BOYS, ...TOWNS, ...RIVERS, ...DOGS, ...CATS]);

  it('the capital: the first word of each sentence and the names, nothing else', () => {
    for (const v of MORE) {
      const [circle] = tasksOf('scr:1', 'circle', v);
      expect(circle.lines).toHaveLength(3);
      circle.lines.forEach((line, k) => {
        const want = line.words.flatMap((w, i) => {
          const bare = w.replace(/[.,?!]/g, '');
          const first = i === 0 || /[.?!]$/.test(line.words[i - 1]);
          return first || [...NAMES].some((n) => n.toLocaleLowerCase('ro') === bare) ? [i] : [];
        });
        expect(line.marks, `${v} ${line.words.join(' ')}`).toEqual(want);
        for (const w of line.words) expect(w, w).toBe(w.toLocaleLowerCase('ro'));
        expect(circle.answers[k].split(', ')).toHaveLength(want.length);
      });
      const [rewrite] = tasksOf('scr:1', 'rewrite', v);
      for (const it of rewrite.items) expect(it.shown).toBe(it.answer.toLocaleLowerCase('ro'));
      const [sort] = tasksOf('scr:1', 'sort', v);
      expect(sort.answers[0].every((w) => NAMES.has(w))).toBe(true);
      expect(sort.answers[1].every((w) => !NAMES.has(cap(w)) && w === w.toLocaleLowerCase('ro'))).toBe(true);
      expect([...sort.bank].sort()).toEqual([...sort.answers[0].map((w) => w.toLocaleLowerCase('ro')), ...sort.answers[1]].sort());
    }
  });

  it('the end of a sentence: a question starts with a question word; the statements and the exclamations never do', () => {
    const qStart = (s: string) => QUESTION_WORDS.some((q) => s === q || s.startsWith(`${q} `));
    for (const q of QUESTIONS) expect(qStart(q), q).toBe(true);
    for (const s of [...STATEMENTS, ...EXCLAMATIONS]) expect(s, s).not.toMatch(/[.?!]$/);
    for (const s of STATEMENTS) expect(qStart(s), s).toBe(false);
    // an exclamation: an interjection and its comma, or „Ce” before a word that says how (never a question: „Ce faci?”)
    for (const e of EXCLAMATIONS) expect(/^(Ura,|Vai,|Bravo,|Ce (frumos|tort|bine|flori|repede) )/.test(e), e).toBe(true);
    for (const [s, w, q] of TO_QUESTION) {
      expect(s, s).toMatch(/^\p{Lu}[^?]*\.$/u);
      expect(q.startsWith(`${w} `) && q.endsWith('?'), q).toBe(true);
      expect(QUESTION_WORDS).toContain(w);
    }
    for (const d of DIALOGUES) {
      expect(d.length).toBeGreaterThanOrEqual(4);
      expect(d[0], d[0]).toMatch(/\.$/);
      for (const l of d) expect(l, l).toMatch(/^\p{Lu}.*[.?]$/u);
    }
    // no exclamation mark in clasa I: not yet in its programme
    for (const v of MORE) for (const t of ortSheet('scr:2', v).tasks) expect(JSON.stringify(t)).not.toContain('!');
  });

  it('m before b and p, n before the other consonants', () => {
    for (const w of [...M_WORDS, ...N_WORDS]) {
      const at = nasalAt(w);
      expect(at, w).toBeGreaterThanOrEqual(0);
      const l = letters(w);
      expect(l[at], w).toBe('bp'.includes(l[at + 1]) ? 'm' : 'n');
      expect(M_WORDS.includes(w), w).toBe('bp'.includes(l[at + 1]));
      expect(/n[bp]/.test(w), w).toBe(false);
    }
    for (const [s, w] of MBP_SENTENCES) {
      expect(s.includes(w), s).toBe(true);
      expect(/n[bp]/.test(s), s).toBe(false);
      expect(wrongNasal(s, w).match(/n[bp]/g), s).toHaveLength(1);
    }
  });

  it('într- in, dintr- out of; un before a masculine or neuter noun, o before a feminine one; with the hyphen', () => {
    const IN = /(?<!\p{L})(doarme|pus|înoată|Locuim|stă|Mergem|păstrează|ascunde|scris|este|ascuns)(?!\p{L})/u;
    const OUT = /(?<!\p{L})(bea|ieșit|scos|zboară|sărit|adus|gustat|venit)(?!\p{L})/u;
    for (const [s, d, g] of INTR) {
      expect(s.match(/___/g), s).toHaveLength(1);
      expect(IN.test(s) && d === 'in' || OUT.test(s) && d === 'din', s).toBe(true);
      expect(/^(într|dintr)-(un|o)$/.test(intrForm(d, g))).toBe(true);
      // the noun after the gap: its gender as tagged
      const noun = s.split('___ ')[1].split(/[ .]/)[0];
      expect(FEMININE.has(noun) ? 'f' : 'm', `${s} ${noun}`).toBe(g);
    }
  });

  it('s-a / s-au before a past participle, sa after a feminine noun it belongs to, sau between two things', () => {
    const rule = (s: string, k: number, plural: boolean) => {
      const parts = s.split('___');
      const before = parts[k].trim().split(' ').pop()!.replace(/[^\p{L}-]/gu, '');
      const after = parts[k + 1].trim().split(' ')[0].replace(/[^\p{L}-]/gu, '');
      if (PARTICIPLES.has(after)) return plural ? 's-au' : 's-a';
      if (!plural && OWNED.has(before)) return 'sa';
      return plural ? 'sau' : null;
    };
    for (const [s, ans] of SA) ans.forEach((a, k) => expect(rule(s, k, false), `${s} ${k}`).toBe(a));
    for (const [s, ans] of SAU) ans.forEach((a, k) => expect(rule(s, k, true), `${s} ${k}`).toBe(a));
    for (const [s, ans] of [...SA, ...SAU]) {
      expect(s.match(/___/g)!.length, s).toBe(ans.length);
      expect(filledGaps(s, ans), s).not.toContain('___');
    }
    // every page: both forms in the fill task
    for (const item of ['scr:5', 'scr:6'])
      for (const v of MORE) {
        const [fill] = tasksOf(item, 'fill', v);
        expect(new Set(fill.items.flatMap((x) => x.answers)).size, `${item} ${v}`).toBe(2);
      }
  });

  it('î at the start, at the end and after a prefix; â inside', () => {
    for (const e of AI_WORDS) {
      const p = aiParts(e);
      expect(letters(p.word)[p.at], e).toBe(aiRule(p.word, p.at, p.prefix));
    }
    for (const e of AI_SENTENCES) {
      const right = aiSentence(e, false);
      const wrong = aiSentence(e, true);
      expect(right).not.toBe(wrong);
      // every â / î of the right sentence follows the rule („+” marks the end of a prefix)
      for (const word of e.replace(/[[\]]/g, '').split(/[ .,]/).filter(Boolean)) {
        const plain = word.replace('+', '');
        letters(plain.toLocaleLowerCase('ro')).forEach((ch, i, l) => {
          if (ch !== 'â' && ch !== 'î') return;
          const afterPrefix = word.includes('+') && i === word.indexOf('+');
          expect(ch, `${e}: ${word}`).toBe(i === 0 || i === l.length - 1 || afterPrefix ? 'î' : 'â');
        });
      }
      expect(right.replace('+', '')).toBe(right);
    }
  });

  it('x: the right form has x, the wrong one writes the sound', () => {
    for (const [w, bad] of X_WORDS) {
      expect(w, w).toContain('x');
      expect(bad, bad).not.toContain('x');
      expect(/cs|gz/.test(bad), bad).toBe(true);
    }
    for (const [s, w] of X_FILL) {
      expect(s.match(/___/g), s).toHaveLength(1);
      expect(X_WORDS.map(([x]) => x)).toContain(w);
    }
    for (const [s, w, bad] of X_SENTENCES) {
      expect(s.includes(w) && !s.replace(w, bad).includes('x')).toBe(true);
    }
  });

  it('! , : — the commas of an enumeration (none before „și”) and of a name called; the boxes and their signs', () => {
    for (const s of COMMAS) {
      expect(s, s).toContain(',');
      expect(s, s).not.toMatch(/, și/);
      expect(s, s).toMatch(/^\p{Lu}.*[.?!]$/u);
    }
    for (const [s, a] of COLONS) {
      expect(s.match(/\{\}/g)!.length, s).toBe(a.length);
      expect(a[0], s).toBe(':');
      for (const x of a) expect([':', ','], s).toContain(x);
    }
  });

  it('the groups of letters: one group in each word, the pictures drawn and named alone', () => {
    for (const [w, g, pic] of GROUP_PICTURES) {
      expect(groupIndex(w, g), w).toBeGreaterThanOrEqual(0);
      expect(hasIcon(pic), pic).toBe(true);
      expect(namedAlone(w), w).toBe(true);
      expect(FLAGGED).not.toContain(pic);
    }
    for (const g of GROUPS)
      for (const w of GROUP_WORDS_BY[g]) {
        expect(w.includes(g), `${g} ${w}`).toBe(true);
        for (const o of GROUPS) if (o !== g && !g.includes(o)) expect(w.includes(o), `${w}: ${o}`).toBe(false);
      }
    for (const [p, g] of GROUP_PHRASES) {
      const word = p.replace('{}', g).split(' ').pop()!;
      expect(word.includes(g), p).toBe(true);
      expect(p.match(/\{\}/g), p).toHaveLength(1);
    }
  });

  it('the vowel groups: tagged as written, never after c or g, every picture drawn and named alone', () => {
    const afterCG = /[cg]h?[ei][aeiouă]/;
    for (const [w, tags] of VGROUP_WORDS) {
      expect(afterCG.test(w), w).toBe(false);
      for (const g of VGROUPS) expect(w.includes(g), `${w} ${g}`).toBe(tags.includes(g));
    }
    for (const w of PLAIN_WORDS) for (const g of VGROUPS) expect(w.includes(g), w).toBe(false);
    for (const [w, g, pic] of VGROUP_PICTURES) {
      expect(w.includes(g) && !afterCG.test(w), w).toBe(true);
      expect(hasIcon(pic), pic).toBe(true);
      expect(namedAlone(w), w).toBe(true);
    }
    const known = new Set([...VGROUP_WORDS.map(([w]) => w), ...VGROUP_PICTURES.map(([w]) => w), ...VGROUP_SPELL.map(([w]) => w)]);
    for (const [s, g] of VGROUP_FILL) {
      expect(known.has(s.replace('{}', g)), s).toBe(true);
      for (const o of VGROUPS) if (o !== g) expect(known.has(s.replace('{}', o)), `${s} ${o}`).toBe(false);
    }
    for (const [w, bad] of VGROUP_SPELL) expect(VGROUPS.some((g) => w.includes(g)) && w !== bad, w).toBe(true);
  });

  it('the alphabet: 31 letters in order; every order task sorted by it', () => {
    expect(ALPHABET.join(' ')).toBe('a ă â b c d e f g h i î j k l m n o p q r s ș t ț u v w x y z');
    expect(['măr', 'masă', 'melc'].sort(alphaCompare)).toEqual(['masă', 'măr', 'melc']);
    expect(['șarpe', 'tren', 'sanie'].sort(alphaCompare)).toEqual(['sanie', 'șarpe', 'tren']);
    for (const [k, ws] of Object.entries(ABC_WORDS)) for (const w of ws) expect(w.startsWith(k), w).toBe(true);
    for (const item of ['abc:1', 'abc:2'])
      for (const v of MORE) {
        const sheet = ortSheet(item, v);
        const [alpha] = tasksOf(item, 'alpha', v);
        expect(alpha.letters).toHaveLength(31);
        alpha.letters.forEach((l, i) => l && expect(l).toBe(ALPHABET[i]));
        expect(alpha.letters.filter((l) => !l)).toHaveLength(item === 'abc:1' ? 9 : 14);
        const orders = sheet.tasks.filter((t): t is Extract<OrtTask, { t: 'order' }> => t.t === 'order');
        orders.forEach((t, ti) => t.groups.forEach((g) => {
          expect(g.answer).toEqual([...g.words].sort(alphaCompare));
          const firsts = g.words.map((w) => letters(w)[0]);
          const seconds = g.words.map((w) => letters(w)[1]);
          if (item === 'abc:2' && ti === 1) {
            expect(new Set(firsts).size, g.words.join()).toBe(1);
            expect(new Set(seconds).size, g.words.join()).toBe(g.words.length);
          } else expect(new Set(firsts).size, g.words.join()).toBe(g.words.length);
        }));
      }
  });

  it('vocabulary: pairs once, every choice with one right word, the opposites in pictures drawn', () => {
    for (const pool of [SYNONYMS, ANTONYMS]) {
      const all = pool.flatMap(([a, b]) => [a, b]);
      expect(new Set(pool.map(([a, b]) => `${a}|${b}`)).size).toBe(pool.length);
      expect(new Set(all).size, 'a word in two pairs').toBe(all.length);
    }
    for (const [, a, , b] of OPPOSITE_PICTURES) expect(hasIcon(a) && hasIcon(b), `${a} ${b}`).toBe(true);
    const partner = (pool: [string, string, string][], w: string) => pool.find(([a, b]) => a === w || b === w);
    for (const [item, pool] of [['sens:2', SYNONYMS], ['sens:3', ANTONYMS], ['sens:4', SYNONYMS], ['sens:5', ANTONYMS]] as const)
      for (const v of MORE) {
        const [choice] = tasksOf(item, 'choice', v);
        for (const it of choice.items) {
          const word = it.text.split(':')[0];
          const p = partner(pool as [string, string, string][], word)!;
          const right = p[0] === word ? p[1] : p[0];
          expect(it.options.filter((o) => o === right), `${item} ${v} ${word}`).toHaveLength(1);
          expect(it.options[it.answer]).toBe(right);
          for (const o of it.options) if (o !== right) expect(RELATED.some((g) => g.includes(o) && g.includes(word)), `${word} ${o}`).toBe(false);
        }
        const [m] = tasksOf(item, 'match', v);
        m.left.forEach((s, i) => {
          const p = partner(pool as [string, string, string][], s.text!)!;
          expect(m.right[m.answer[i]].text).toBe(p[0] === s.text ? p[1] : p[0]);
          expect(m.answer[i], 'never straight across').not.toBe(i);
        });
        const [fill] = tasksOf(item, 'fill', v);
        if (fill) expect([...fill.bank!].sort()).toEqual(fill.items.map((x) => x.answers[0]).sort());
        // no two words close in meaning on the two sides of one task (mare – mic beside înalt – scund)
        const sides = [m.left.map((x) => x.text!), ...(fill ? [fill.bank!] : [])];
        for (const ws of sides) for (const a of ws) for (const b of ws) if (a !== b) expect(RELATED.some((g) => g.includes(a) && g.includes(b)), `${item} ${v}: ${a} ${b}`).toBe(false);
      }
    for (const [s, w, r] of SYN_SENTENCES) expect(s.includes(w) && s.replace(w, r) !== s, s).toBe(true);
    for (const h of HOMONYM_PICTURES) {
      for (const p of h.pics) expect(hasIcon(p), p).toBe(true);
      for (const [s] of h.sentences) expect(s.toLocaleLowerCase('ro'), s).toContain(h.word.slice(0, 3));
    }
    for (const h of HOMONYMS) for (const [s] of h.sentences) expect(s.toLocaleLowerCase('ro'), s).toMatch(new RegExp(h.word.slice(0, 2)));
    // clasa pregătitoare: pictures only
    for (const v of MORE) for (const t of ortSheet('sens:1', v).tasks) expect(['match', 'pick']).toContain(t.t);
  });

  it('the syllables of the line-end words follow the DOOM 3 consonant rules; two letters at least on each side of the hyphen', () => {
    const obstruent = 'bcdfghptv';
    for (const syl of SPLIT_WORDS) {
      const word = syl.join('');
      expect(/[aeiouăâî]{2}/.test(word), word).toBe(false);
      for (const s of syl) expect([...s].some((c) => VOWELS.includes(c)), `${word}: ${s}`).toBe(true);
      for (let k = 0; k + 1 < syl.length; k++) {
        const a = syl[k];
        const b = syl[k + 1];
        const coda = a.slice(a.search(/[aeiouăâî][^aeiouăâî]*$/) + 1);
        const onset = b.slice(0, b.search(/[aeiouăâî]/)).replace(/([cg])h/g, '$1');
        const n = coda.length + onset.length;
        const why = syl.join('-');
        if (n <= 1) expect(coda, why).toBe('');
        else if (n === 2) expect(coda.length, why).toBe(obstruent.includes((coda + onset)[0]) && 'lr'.includes((coda + onset)[1]) ? 0 : 1);
        else expect(coda.length, why).toBe(1);
      }
      for (const s of lineSplits(syl)) {
        const [l, r] = s.split('-');
        expect(letters(l).length >= 2 && letters(r).length >= 2, s).toBe(true);
        expect(l + r).toBe(word);
      }
      for (const s of wrongSplits(syl)) expect(lineSplits(syl)).not.toContain(s);
    }
    expect(lineSplits(['a', 'rici'])).toEqual([]);
    expect(lineSplits(['al', 'bi', 'nă'])).toEqual(['al-bină', 'albi-nă']);
    for (const v of MORE) {
      const [choice] = tasksOf('desp:1', 'choice', v);
      for (const it of choice.items) {
        const word = it.options[0].replace('-', '');
        const syl = SPLIT_WORDS.find((s) => s.join('') === word)!;
        expect(it.options.filter((o) => lineSplits(syl).includes(o)), word).toEqual([it.options[it.answer]]);
      }
      const [split] = tasksOf('desp:1', 'split', v);
      for (const it of split.items) expect(it.answers).toEqual(lineSplits(SPLIT_WORDS.find((s) => s.join('') === it.word)!));
    }
  });
});

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('ro') + s.slice(1);
/** The feminine nouns after the gaps of INTR. */
const FEMININE = new Set(['vază', 'excursie', 'cutie', 'scorbură', 'cană', 'floare', 'fântână', 'vizuină', 'prăjitură', 'altă']);
void ORT_LEVELS;
