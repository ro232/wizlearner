import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { buildCatalog } from '@/lib/catalog';
import { entryConfig } from '@/lib/catalog/entry-config';
import { chapterOf } from '@/lib/catalog/chapter-list';
import { findCompetence } from '@/lib/curriculum';
import { sheetCompetences, type SchoolLevel } from '@/lib/curriculum/sheet';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { isItemAllowed } from '@/lib/access';
import { isPrescOnly, isPrescOpen, prescRuleText } from '@/lib/worksheet/presc-open';
import { PRESC_COLOURS, prescPosKey, prescScene } from '@/lib/worksheet/presc-pos';
import { RULE_POOL } from '@/lib/worksheet/subjects-pools';
import { CLASS_RULES } from '@/lib/worksheet/subjects';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * Lot 7: the sheets of clasa pregătitoare opened to grădiniță (presc-open.ts) and the simpler sets written for it (pos:7,
 * sym:4, model:4): listed for Grădiniță, with a preschool behaviour quoted from the curriculum (or none), nothing for the
 * child to read, every page inside the printable area.
 */

const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const presc = (item: string, v = 1) => games([item], { curriculumLevel: 'presc', mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const hash = (p: PageOps) => createHash('sha1').update(pageToSvg(p)).digest('hex');
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };

const OPENED = [
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `pos:${n}`), 'feel:1', 'feel:2', ...Array.from({ length: 12 }, (_, i) => `story:${i + 1}`), 'hyg:1', 'sanat:1',
  'food:1', 'food:2', 'food:3', 'me:1', 'rules:1', ...[1, 2, 3, 4, 5, 6].map((n) => `listen:${n}`), ...[1, 2, 3, 4].flatMap((n) => [`model:${n}`, `sym:${n}`]),
  'cut:1', 'cut:2', 'p6fin:1', 'p6prop:1', 'p6prop:2',
];
const ONLY = ['pos:7', 'sym:4', 'model:4'];

/** The behaviour each family prints in grădiniță („A.3.2”), or none. */
const CODES: Record<string, string[]> = {
  pos: ['E.3.1'], feel: ['B.4.1'], story: [], hyg: ['A.3.2'], sanat: ['A.3.2'], food: ['A.3.1'], me: ['B.3.2'], rules: ['B.2.2'], listen: ['D.1.1', 'D.1.2'],
  model: [], sym: [], cut: ['A.1.3'], p6fin: ['D.3.2'], p6prop: ['D.3.2'],
};
const codesOf = (item: string, level: SchoolLevel) => sheetCompetences(games([item]), level).map((r) => (r.programme === 'et-presc' ? `${r.domain}.${r.code}` : r.code));

describe('the sheets opened to grădiniță', () => {
  const catalog = buildCatalog();
  const entry = (item: string) => catalog.find((e) => e.item === `games:${item}`)!;

  it('are listed for Grădiniță, in a chapter; the sets of grădiniță there alone; the others keep their classes', () => {
    for (const item of OPENED) {
      expect(isPrescOpen(item), item).toBe(true);
      const e = entry(item);
      expect(e, item).toBeDefined();
      expect(e.levels, item).toContain('presc');
      expect(chapterOf(e), item).toBeDefined();
      expect(entryConfig(e, 'presc'), item).toBeTruthy();
      if (ONLY.includes(item)) expect(e.levels, item).toEqual(['presc']);
      else expect(e.levels.length, item).toBeGreaterThan(1);
    }
    expect(ONLY.every(isPrescOnly)).toBe(true);
    // left out on purpose: a reading task, letters written from memory, the answers a / b / c to read
    for (const item of ['sign:1', 'p6fin:2', 'listen:7', 'listen:13', 'habit:1', 'job:1', 'en:1']) {
      expect(isPrescOpen(item), item).toBe(false);
      expect(entry(item).levels, item).not.toContain('presc');
    }
  });

  it('print the behaviour of the curriculum in grădiniță, quoted from its text; the codes of the school classes stay', () => {
    for (const item of OPENED) {
      expect(codesOf(item, 'presc'), item).toEqual(CODES[item.split(':')[0]]);
      for (const r of sheetCompetences(games([item]), 'presc')) {
        expect(r.programme).toBe('et-presc');
        expect(findCompetence(r), item).toBeTruthy();
      }
    }
    const text = (item: string) => sheetCompetences(games([item]), 'presc').map((r) => findCompetence(r)!.text);
    expect(text('pos:1')).toEqual(['Evidențiează caracteristicile unor obiecte localizate în spațiul înconjurător']);
    expect(text('feel:1')).toEqual(['Recunoaște și exprimă emoții de bază, produse de piese muzicale, texte literare, obiecte de artă etc.']);
    expect(text('hyg:1')).toEqual(['Manifestă deprinderi de păstrare a igienei personale']);
    expect(text('food:2')).toEqual(['Exersează, cu sprijin, respectarea unor principii de bază specifice unei alimentații sănătoase']);
    expect(text('me:1')).toEqual(['Își promovează imaginea de sine, prin manifestarea sa ca persoană unică, cu caracteristici specifice']);
    expect(text('rules:1')).toEqual(['Își însușește și respectă reguli; înțelege efectele acestora în planul relațiilor sociale, în contexte familiare']);
    expect(text('cut:1')).toEqual(['Utilizează mâinile și degetele pentru realizarea de activități variate']);
    expect(text('p6prop:1')).toEqual(['Discriminează/diferențiează fonetic cuvinte, silabe, sunete și asociază sunete cu litere']);
    expect(text('listen:3')).toEqual([
      'Exersează, cu sprijin, ascultarea activă a unui mesaj, în vederea înțelegerii și receptării lui (comunicare receptivă)',
      'Demonstrează înțelegerea unui mesaj oral, ca urmare a valorificării ideilor, emoțiilor, semnificațiilor etc. (comunicare expresivă)',
    ]);
    // the school classes as before; the sets of grădiniță print nothing there
    expect(codesOf('pos:3', 'CP')).toEqual(['2.1']);
    expect(codesOf('food:1', 'CP')).toEqual(['5.1']);
    expect(codesOf('listen:1', 'CP')).toEqual(['1.1', '1.2']);
    for (const item of ONLY) for (const level of ['CP', 'I', 'II'] as const) expect(codesOf(item, level), `${item} ${level}`).toEqual([]);
    // the free plan as before: set 1 of each kind, the sets of grădiniță paid
    expect(['pos:1', 'sym:1', 'model:1', 'feel:1'].every((i) => isItemAllowed(i, 'games', 'free'))).toBe(true);
    expect(ONLY.some((i) => isItemAllowed(i, 'games', 'free'))).toBe(false);
  });

  it('every page fits the paper, nothing overlaps, variants 1 and 2', () => {
    for (const item of OPENED) for (const v of [1, 2]) {
      const pages = buildWorksheetPages(presc(item, v), 'full');
      expect(pages.length, item).toBeGreaterThan(0);
      pages.forEach((p, i) => {
        expect(opsOutside(p, AREA), `${item} v${v} page ${i + 1}`).toEqual([]);
        expect(textOverlaps(p), `${item} v${v} page ${i + 1}`).toEqual([]);
        for (const t of texts(p)) expect(t, item).not.toMatch(/[şţŞŢ]/);
      });
    }
  }, 120_000);

  it('nothing for the child to read: no titles of the story, „ascultă” instead of „citește”, the group instead of the class', () => {
    for (let n = 1; n <= 12; n++) {
      const [page] = buildWorksheetPages(presc(`story:${n}`), 'full');
      expect(texts(page).join('\n'), `story:${n}`).not.toContain('Încercuiește titlul');
      expect(texts(page)).toContain('Ce s-a întâmplat apoi? Desenează.');
      // clasa pregătitoare as before
      expect(texts(buildWorksheetPages(games([`story:${n}`], { curriculumLevel: 'CP' }), 'full')[0])).toContain('Încercuiește titlul potrivit pentru poveste.');
    }
    const feel = texts(buildWorksheetPages(presc('feel:2'), 'full')[0]);
    expect(feel).toContain('Ascultă și încercuiește fața potrivită.');
    expect(feel.join('\n')).not.toMatch(/Citește/);
    const prop = texts(buildWorksheetPages(presc('p6prop:1'), 'full')[0]);
    expect(prop.join('\n')).not.toMatch(/Citește/);
    for (const v of [1, 2, 3]) {
      const page = buildWorksheetPages(presc('rules:1', v), 'full')[0];
      expect(texts(page)).toContain('Reguli în grupă');
      expect(texts(page).join('\n'), `rules v${v}`).not.toMatch(/clas[ăe]/);
      expect(gameKeySection(presc('rules:1', v), 'rules:1')!.title).toBe('Reguli în grupă');
    }
    for (const [, s] of [...CLASS_RULES, ...RULE_POOL]) expect(prescRuleText(s), s).not.toMatch(/clas[ăe]|orei/);
    // „Am … ani”: 3–7 in grădiniță, 5–9 at school
    const ages = (level: SchoolLevel) => texts(buildWorksheetPages(games(['me:1'], { curriculumLevel: level }), 'full')[0]).filter((t) => /^\d$/.test(t));
    expect(ages('presc')).toEqual(['3', '4', '5', '6', '7']);
    expect(ages('CP')).toEqual(['5', '6', '7', '8', '9']);
    // the page of the adult and the answers name the group
    const listen = buildWorksheetPages(presc('listen:2'), 'full').flatMap(texts);
    expect(listen.some((t) => t.includes('(grădiniță, 2)'))).toBe(true);
    expect(listen.some((t) => t.includes('clasa pregătitoare'))).toBe(false);
  });
});

describe('pos:7, the scene of grădiniță', () => {
  it('each picture is where its task says; four places asked, four colours; ten different sheets', () => {
    const seen = new Set<string>();
    for (let v = 1; v <= 10; v++) {
      const s = prescScene(51, v);
      const at = (r: string) => s.objects.find((o) => o.relation === r)!;
      const bottom = (o: { cy: number; size: number }) => o.cy + o.size / 2;
      expect(bottom(at('pe'))).toBeCloseTo(s.table.top);
      expect(at('pe').cx > s.table.x0 && at('pe').cx < s.table.x1).toBe(true);
      expect(bottom(at('sub'))).toBeGreaterThan(s.table.top + 10);
      expect(at('sub').cy - at('sub').size / 2).toBeGreaterThan(s.table.top + 4);
      expect(at('sub').cx - at('sub').size / 2 > s.table.x0 + 8 && at('sub').cx + at('sub').size / 2 < s.table.x1 - 8).toBe(true);
      expect(bottom(at('deasupra'))).toBeLessThan(at('pe').cy - at('pe').size / 2);
      expect(at('in').cx > s.box.x0 && at('in').cx < s.box.x1 && bottom(at('in')) > s.box.top).toBe(true);
      expect(at('langa').cx + at('langa').size / 2).toBeLessThan(s.table.x0);
      expect(at('langa').cx - at('langa').size / 2).toBeGreaterThan(12);
      // five different pictures, four of them asked with four different colours
      expect(new Set(s.objects.map((o) => o.object.word)).size).toBe(5);
      expect(new Set(s.tasks.map((t) => t.relation)).size).toBe(4);
      expect(s.tasks.map((t) => t.colour).sort()).toEqual(PRESC_COLOURS.map(([c]) => c).sort());
      for (const t of s.tasks) expect(t.answer).toBe(at(t.relation).object);
      expect(prescPosKey(v)).toHaveLength(4);
      const [page] = buildWorksheetPages(presc('pos:7', v), 'full');
      expect(texts(page)).toContain(`1. ${s.tasks[0].text}`);
      seen.add(hash(page));
    }
    expect(seen.size).toBe(10);
    expect(hasVariants('pos:7')).toBe(true);
  });
});
