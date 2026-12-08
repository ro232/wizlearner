import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import icons from '@/lib/hints/icons.json';
import { iconOps } from '@/lib/hints/icons';
import { LEFT_OUT, namedAlone, pictureFits } from '@/lib/hints/picture-words';
import { isItemAllowed } from '@/lib/access';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { isM34Item } from '@/lib/worksheet/m34';
import { SIR_LEVELS, isFreeSirItem, isSirItem, sirItems, sirSetLevel, sirSetOf } from '@/lib/worksheet/siruri-sets';
import {
  SIR_PICTURES, SIR_SPECS, SIR_THEMES, TRIANGLES, UNIT_PLACES, distinctPictures, mistakeFixes, repeatsWith, rowAnswer, sirName, sirPicture, sirSheet, type SirRow,
} from '@/lib/worksheet/siruri';
import { sirLabel, sirShortLabel } from '@/lib/worksheet/siruri-pages';
import { parseItemParam } from '@/lib/catalog/item-link';
import { itemFitsCategory, sanitizeConfig } from '@/stores/sanitize-config';
import { sheetCompetences } from '@/lib/curriculum/sheet';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import { catalog } from '@/lib/catalog';
import { opsOutside } from './bounds';
import { textOverlaps } from './drawn';

/**
 * „Șiruri cu imagini” (siruri-sets.ts, siruri.ts, siruri-pages.ts): the rules of every row over the variants 1…40 (checked
 * again here, not read from the generator), the pictures (icons.json only, none of hints/picture-words.ts, distinct in a
 * row), the pages on the paper with what the generator drew, the answers from the same draw, the free plan, the codes.
 */

const VARIANTS = Array.from({ length: 40 }, (_, i) => i + 1);
const SETS = SIR_SPECS.map((_, i) => i + 1);
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };
const ICONS = (icons as { icons: Record<string, unknown> }).icons;
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' && !o.emoji ? [o.text] : []));
/** What the embedded Nunito prints: Latin letters with the Romanian ones, digits, the punctuation of the sheets. */
const PRINTABLE = /^[A-Za-zĂÂÎȘȚăâîșț0-9 _.,:;!?()„”"'’\-–…−+=<>×·/%]*$/;
/** The pictures the shared list leaves out (sheet-pictures.test.ts), and the whale given up for 🐳. */
const LEFT_OUT_PICTURES = ['🎹', '🐓', '🌫️', '🎭', '🧭', '🛁', '🐞', '🏝️', '🪞', '✉️', '🍊', '🌊', '🐋'];

const pics = (row: SirRow) => Array.from(new Set(row.unit));
const level = (n: number) => SIR_LEVELS[n - 1];

describe('the items', () => {
  it('six sets, three for grădiniță and three for clasa pregătitoare, each a game of its own', () => {
    const items = sirItems();
    expect(items).toEqual(['sirimg:1', 'sirimg:2', 'sirimg:3', 'sirimg:4', 'sirimg:5', 'sirimg:6']);
    expect(items.map(sirSetLevel)).toEqual(['presc', 'presc', 'presc', 'CP', 'CP', 'CP']);
    for (const i of items) {
      expect(isSirItem(i), i).toBe(true);
      expect(isActivityItem(i), i).toBe(true);
      expect(hasVariants(i), i).toBe(true);
      expect(itemFitsCategory(i, 'games'), i).toBe(true);
      expect(itemFitsCategory(i, 'math'), i).toBe(false);
      expect(sanitizeConfig(games([i])).selectedItems, i).toEqual([i]);
      expect(parseItemParam(`games:${i}`), i).toEqual({ category: 'games', item: i });
      expect(activityLabel(i), i).toBe(sirLabel(i));
    }
    for (const bad of ['sirimg:0', 'sirimg:7', 'sirimg:x', 'sirimg:', 'sirimg:1:2', 'sir:1', 'sirimg:01']) {
      expect(isSirItem(bad), bad).toBe(false);
      expect(sirSetOf(bad), bad).toBe(0);
    }
    expect(sanitizeConfig(games(['sirimg:9', 'sirimg:2'])).selectedItems).toEqual(['sirimg:2']);
    // "sir:1–2" stays „Modele și regularități” of clasa a III-a and a IV-a
    expect([isM34Item('sir:1'), isM34Item('sirimg:1'), isSirItem('sir:1')]).toEqual([true, false, false]);
  });

  it('the names of the sets, on the button and on the sheet', () => {
    expect(sirItems().map(sirShortLabel)).toEqual([
      'Grădiniță: AB, încercuiește', 'Grădiniță: AB, desenează', 'Grădiniță: AAB și ABB', 'CP: continuă șirul', 'CP: găsește greșeala', 'CP: ce lipsește',
    ]);
    expect(sirLabel('sirimg:1')).toBe('Șiruri cu imagini: AB, încercuiește ce urmează (grădiniță)');
    expect(sirLabel('sirimg:6')).toBe('Șiruri cu imagini: ce lipsește din mijloc (clasa pregătitoare)');
  });

  it('free: the first set of each class', () => {
    expect(sirItems().filter(isFreeSirItem)).toEqual(['sirimg:1', 'sirimg:4']);
    expect(sirItems().filter((i) => isItemAllowed(i, 'games', 'free'))).toEqual(['sirimg:1', 'sirimg:4']);
    expect(sirItems().every((i) => isItemAllowed(i, 'games', 'full'))).toBe(true);
  });
});

describe('the pictures', () => {
  it('only pictures of icons.json (and the drawn triangles), none the shared list leaves out', () => {
    expect(new Set(SIR_PICTURES.map((p) => p.pic)).size).toBe(SIR_PICTURES.length);
    for (const p of SIR_PICTURES) {
      expect(p.pic in TRIANGLES || p.pic in ICONS, p.pic).toBe(true);
      expect(LEFT_OUT_PICTURES, p.pic).not.toContain(p.pic);
      expect(p.name in LEFT_OUT, p.name).toBe(false);
      expect(namedAlone(p.name), p.name).toBe(true);
      expect(pictureFits(p.name, p.pic), p.name).toBe(true);
      expect(p.name, p.pic).toMatch(PRINTABLE);
      expect(p.themes.length, p.pic).toBeGreaterThan(0);
    }
  });

  it('two pictures share a row only with another colour (not a close one) and another outline', () => {
    const d = (a: string, b: string) => distinctPictures(a, b);
    // no apple with a cherry-red strawberry or a round pear, no two animal faces, no star with a yellow square
    expect([d('🍎', '🍓'), d('🍎', '🍐'), d('🐷', '🐸'), d('⭐', '🟨'), d('⭐', '🟧'), d('🟦', '🟪'), d('🍌', '🥕')]).toEqual([false, false, false, false, false, false, false]);
    expect([d('🍎', '🍌'), d('🔴', '🟦'), d('🐟', '🐥'), d('tri:verde', '🟥'), d('⭐', '💧')]).toEqual([true, true, true, true, true]);
    for (const a of SIR_PICTURES) for (const b of SIR_PICTURES) expect(d(a.pic, b.pic), `${a.pic} ${b.pic}`).toBe(d(b.pic, a.pic));
  });

  it('every theme has pictures enough for a page, also the simple ones for the drawing sets', () => {
    for (const t of SIR_THEMES) {
      expect(SIR_PICTURES.filter((p) => p.themes.includes(t)).length, t).toBeGreaterThanOrEqual(8);
      expect(SIR_PICTURES.filter((p) => p.themes.includes(t) && p.easy).length, t).toBeGreaterThanOrEqual(3);
    }
  });
});

/** The picture a row's prefix asks for after it, by every unit of 1–4 pictures it shows at least twice (null: no unit). */
function predictions(prefix: string[]): Set<string> {
  const out = new Set<string>();
  for (let per = 1; per <= 4; per++) if (prefix.length >= 2 * per && repeatsWith(prefix, per)) out.add(prefix[prefix.length % per]);
  return out;
}

describe('the rows', () => {
  it('every row repeats its unit, with two whole units before the first box; the pictures distinct, of the row’s theme', () => {
    for (const n of SETS) for (const v of VARIANTS) {
      const sheet = sirSheet(n, v);
      const spec = SIR_SPECS[n - 1];
      expect(sheet.level).toBe(level(n));
      expect(sheet.rows).toHaveLength(spec.kinds.length);
      sheet.rows.forEach((row, r) => {
        const what = `sirimg:${n}~${v} row ${r}`;
        const L = row.unit.length;
        expect(row.task, what).toBe(spec.task);
        expect(row.example, what).toBe(r === 0);
        // the unit: its kind's places, its pictures all different and distinct from each other
        expect(row.unit.map((p) => row.unit.indexOf(p)).map((i) => new Set(row.unit.slice(0, i + 1)).size - 1), what).toEqual(UNIT_PLACES[row.kind]);
        const ps = pics(row);
        for (const a of ps) for (const b of ps) if (a !== b) expect(distinctPictures(a, b), `${what}: ${a} ${b}`).toBe(true);
        for (const p of ps) expect(sirPicture(p).themes, `${what}: ${p}`).toContain(row.theme);
        if (spec.easy) for (const p of ps) expect(sirPicture(p).easy, `${what}: ${p}`).toBe(true);
        // the row is the unit repeated from its first cell
        row.seq.forEach((c, i) => expect(c, what).toBe(row.unit[i % L]));
        expect(row.seq.length, what).toBeLessThanOrEqual(spec.cells);
        expect(row.shown.length, what).toBe(row.seq.length);
        // what is printed: the rule's picture, a box (null) at the gaps, the wrong picture at the mistake
        row.shown.forEach((c, i) => {
          if (row.gaps.includes(i)) expect(c, what).toBeNull();
          else if (i !== row.wrong) expect(c, what).toBe(row.seq[i]);
        });
        if (spec.task !== 'mistake') {
          expect(row.gaps.length, what).toBe(spec.task === 'cont' ? 2 : 1);
          expect(row.gaps[0], what).toBeGreaterThanOrEqual(2 * L);
          expect(row.gaps, what).toEqual(Array.from({ length: row.gaps.length }, (_, k) => row.gaps[0] + k));
          expect(rowAnswer(row), what).toEqual(row.gaps.map((g) => row.seq[g]));
        }
        if (spec.task === 'circle' || spec.task === 'draw' || spec.task === 'cont') expect(row.gaps[row.gaps.length - 1], what).toBe(row.seq.length - 1);
        if (spec.task === 'middle') expect(row.gaps[0], what).toBeLessThan(row.seq.length - 1);
      });
    }
  });

  it('the picture to circle: two choices, the pictures of the row, exactly one of them right', () => {
    for (const n of SETS.filter((k) => SIR_SPECS[k - 1].task === 'circle')) for (const v of VARIANTS) {
      for (const row of sirSheet(n, v).rows) {
        expect(row.options).toHaveLength(2);
        expect(new Set(row.options).size).toBe(2);
        expect([...row.options!].sort()).toEqual([...pics(row)].sort());
        expect(row.options!.filter((o) => o === rowAnswer(row)[0])).toHaveLength(1);
      }
    }
  });

  it('the rule is never in doubt: every unit the row shows twice asks for the same picture, and one picture fills the gap', () => {
    for (const n of SETS) for (const v of VARIANTS) for (const row of sirSheet(n, v).rows) {
      const what = `sirimg:${n}~${v} ${row.shown.join('')}`;
      if (row.task === 'circle' || row.task === 'draw' || row.task === 'cont') {
        const prefix = row.seq.slice(0, row.gaps[0]);
        expect([...predictions(prefix)], what).toEqual([rowAnswer(row)[0]]);
        if (row.task === 'cont') expect([...predictions(row.seq.slice(0, row.gaps[1]))], what).toEqual([rowAnswer(row)[1]]);
      }
      if (row.task === 'middle') {
        const fits = pics(row).filter((p) => {
          const full = row.shown.map((c) => c ?? p);
          return [1, 2, 3, 4].some((per) => full.length >= 2 * per && repeatsWith(full, per));
        });
        expect(fits, what).toEqual([rowAnswer(row)[0]]);
      }
    }
  });

  it('a mistake row: exactly one wrong picture (one of the row’s), after the first unit, the only cell that mends the row', () => {
    for (const n of SETS.filter((k) => SIR_SPECS[k - 1].task === 'mistake')) for (const v of VARIANTS) for (const row of sirSheet(n, v).rows) {
      const what = `sirimg:${n}~${v} ${row.shown.join('')}`;
      const L = row.unit.length;
      const wrong = row.shown.map((c, i) => (c !== row.seq[i] ? i : -1)).filter((i) => i >= 0);
      expect(wrong, what).toEqual([row.wrong]);
      expect(row.gaps, what).toEqual([]);
      expect(row.wrong!, what).toBeGreaterThanOrEqual(L);
      expect(pics(row), what).toContain(row.shown[row.wrong!]);
      // two whole units untouched
      const units = Array.from({ length: Math.floor(row.seq.length / L) }, (_, u) => u).filter((u) => row.wrong! < u * L || row.wrong! >= (u + 1) * L);
      expect(units.length, what).toBeGreaterThanOrEqual(2);
      // the printed row repeats nothing; one picture changed in one cell only (this one) makes it repeat
      for (const per of [1, 2, 3, 4]) if (row.shown.length >= 2 * per) expect(repeatsWith(row.shown as string[], per), what).toBe(false);
      expect(mistakeFixes(row.shown as string[]), what).toEqual([row.wrong]);
    }
  });

  it('the answer is not always in the same place of the unit', () => {
    for (const n of SETS) for (const v of VARIANTS) {
      const rows = sirSheet(n, v).rows;
      const places = rows.map((r) => (r.wrong ?? r.gaps[0]) % r.unit.length);
      expect(new Set(places).size, `sirimg:${n}~${v}`).toBeGreaterThan(1);
      if (SIR_SPECS[n - 1].task === 'mistake') expect(new Set(rows.map((r) => r.wrong)).size, `sirimg:${n}~${v}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('a picture once on a page, two rows in a row never of the same theme', () => {
    for (const n of SETS) for (const v of VARIANTS) {
      const rows = sirSheet(n, v).rows;
      const all = rows.flatMap(pics);
      expect(new Set(all).size, `sirimg:${n}~${v}`).toBe(all.length);
      rows.forEach((r, i) => i && expect(r.theme, `sirimg:${n}~${v} row ${i}`).not.toBe(rows[i - 1].theme));
    }
  });

  it('variant 1 is the same sheet every time; „Altă variantă” draws other rows', () => {
    for (const n of SETS) {
      expect(JSON.stringify(sirSheet(n))).toBe(JSON.stringify(sirSheet(n, 1)));
      expect(JSON.stringify(sirSheet(n, 1))).toBe(JSON.stringify(sirSheet(n, 1)));
      const drawn = VARIANTS.slice(0, 10).map((v) => JSON.stringify(sirSheet(n, v).rows));
      expect(new Set(drawn).size, `sirimg:${n}`).toBe(drawn.length);
    }
  });
});

// ───────────────────────── the pages ─────────────────────────

/** The icons drawn at the top level of a page, by the shapes iconOps caches for each picture. */
const SHAPES = new Map<unknown, string>();
for (const p of SIR_PICTURES) {
  const op = iconOps(p.pic, 0, 0, 10)[0];
  if (op.t === 'group' && op.ops[0]?.t === 'path') SHAPES.set(op.ops[0].subpaths, p.pic);
}
function drawnPictures(ops: DrawOp[]): { pic: string; cx: number; cy: number }[] {
  const out: { pic: string; cx: number; cy: number }[] = [];
  for (const op of ops) {
    if (op.t === 'group' && op.ops[0]?.t === 'path' && SHAPES.has(op.ops[0].subpaths)) out.push({ pic: SHAPES.get(op.ops[0].subpaths)!, cx: op.tx, cy: op.ty });
    if (op.t === 'polygon') out.push({ pic: Object.keys(TRIANGLES).find((k) => TRIANGLES[k].fill === op.fill)!, cx: op.points[2].x, cy: op.points[0].y });
  }
  return out;
}

function checkPage(p: PageOps, what: string): void {
  expect([p.width, p.height]).toEqual([210, 297]);
  expect(opsOutside(p, AREA), what).toEqual([]);
  expect(textOverlaps(p), what).toEqual([]);
  for (const t of texts(p)) expect(t, what).toMatch(PRINTABLE);
}

describe('the pages', () => {
  it('one page a set and its answers, on the paper, the header, the example, the numbers, one line for the adult', () => {
    for (const n of SETS) for (const v of [1, 2, 7]) {
      const config = games([`sirimg:${n}`], { curriculumLevel: level(n), mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
      const pages = buildWorksheetPages(config, 'full');
      const what = `sirimg:${n}~${v}`;
      expect(pages.length, what).toBe(2);
      pages.forEach((p, i) => checkPage(p, `${what} page ${i + 1}`));
      const t = texts(pages[0]);
      expect(t[0], what).toBe('Șiruri cu imagini');
      expect(t.filter((x) => x === 'exemplu'), what).toHaveLength(1);
      const rows = SIR_SPECS[n - 1].kinds.length - 1 + (SIR_SPECS[n - 1].invent ? 1 : 0);
      expect(t.filter((x) => /^\d\.$/.test(x)), what).toEqual(Array.from({ length: rows }, (_, k) => `${k + 1}.`));
      expect(t.filter((x) => x.startsWith('Pentru adult:')), what).toHaveLength(1);
      expect(t.includes('Inventează tu un șir și spune regula.'), what).toBe(SIR_SPECS[n - 1].invent);
    }
  });

  it('the page draws the rows the generator made, row by row, left to right (the options after each row)', () => {
    for (const n of SETS) for (const v of [1, 3]) {
      const sheet = sirSheet(n, v);
      const page = buildWorksheetPages(games([`sirimg:${n}`], { curriculumLevel: level(n), variantSeed: v }), 'full')[0];
      const drawn = drawnPictures(page.ops).map((d) => d.pic);
      // the example's answers are drawn in its boxes (circled among the options where the child circles), the others' boxes are empty
      const expected = sheet.rows.flatMap((r) => [...r.shown.map((c, i) => c ?? (r.example && r.task !== 'circle' ? r.seq[i] : null)).filter((c): c is string => !!c), ...(r.options ?? [])]);
      expect(drawn, `sirimg:${n}~${v}`).toEqual(expected);
    }
  });

  it('the answers: the pictures of each row by name, from the same draw, the row to invent explained', () => {
    for (const n of SETS) for (const v of [1, 4]) {
      const config = games([`sirimg:${n}`], { curriculumLevel: level(n), mathAnswers: true, ...(v > 1 ? { variantSeed: v } : {}) });
      const key = gameKeySection(config, `sirimg:${n}`)!;
      const rows = sirSheet(n, v).rows.filter((r) => !r.example);
      expect(key.title).toBe(sirLabel(`sirimg:${n}`));
      expect(key.numbered).toBe(true);
      expect(key.entries).toHaveLength(rows.length + (SIR_SPECS[n - 1].invent ? 1 : 0));
      rows.forEach((r, i) => {
        const e = key.entries[i];
        for (const a of rowAnswer(r)) expect(e, `sirimg:${n}~${v} ${i + 1}`).toContain(sirName(a));
        if (r.wrong !== undefined) expect(e).toMatch(new RegExp(`^imaginea ${r.wrong + 1}: `));
        if (r.task === 'middle') expect(e).toMatch(new RegExp(`^imaginea ${r.gaps[0] + 1}: `));
      });
      if (SIR_SPECS[n - 1].invent) expect(key.entries[key.entries.length - 1]).toMatch(/^Inventează tu un șir/);
      // the answers page names them and draws the rows solved
      const answers = buildWorksheetPages(config, 'full').slice(1);
      const t = answers.flatMap(texts);
      expect(t).toContain(`${sirLabel(`sirimg:${n}`)}: rândurile rezolvate`);
    }
  });

  it('the free plan prints the free sets, the others not', () => {
    expect(buildWorksheetPages(games(['sirimg:1'], { curriculumLevel: 'presc' }), 'free')).toHaveLength(1);
    expect(buildWorksheetPages(games(['sirimg:4'], { curriculumLevel: 'CP' }), 'free')).toHaveLength(1);
    expect(buildWorksheetPages(games(['sirimg:1', 'sirimg:2', 'sirimg:5'], { curriculumLevel: 'CP' }), 'free')).toHaveLength(1);
  });

  it('the teacher’s instruction takes the place of the sheet’s own', () => {
    const t = texts(buildWorksheetPages(games(['sirimg:4'], { curriculumLevel: 'CP', pageLayout: { instruction: 'Desenează cu creioane colorate.' } }), 'full')[0]);
    expect(t).toContain('Desenează cu creioane colorate.');
    expect(t).not.toContain('Continuă șirul: desenează în căsuțe următoarele două imagini.');
  });
});

// ───────────────────────── the codes, the preset, the catalogue ─────────────────────────

describe('codes, preset, catalogue', () => {
  const codes = (item: string, l: 'presc' | 'CP' | 'I') => sheetCompetences(games([item]), l).map((r) => (r.programme === 'et-presc' ? `${r.domain}.${r.code}` : `${r.programme} ${r.code}`));
  it('clasa pregătitoare: MEM 3.1 in its class only; grădiniță: none (no behaviour of domain E names patterns)', () => {
    for (const n of [4, 5, 6]) expect([codes(`sirimg:${n}`, 'CP'), codes(`sirimg:${n}`, 'I'), codes(`sirimg:${n}`, 'presc')]).toEqual([['mem-p-ii 3.1'], [], []]);
    for (const n of [1, 2, 3]) expect([codes(`sirimg:${n}`, 'presc'), codes(`sirimg:${n}`, 'CP')]).toEqual([[], []]);
  });

  it('the ready-made sheet uses the free set of each class', () => {
    const p = SHEET_PRESETS.find((x) => x.id === 'siruri-cu-imagini')!;
    expect(p.levels).toEqual(['presc', 'CP']);
    expect([presetConfig(p, 'presc').selectedItems, presetConfig(p, 'CP').selectedItems]).toEqual([['sirimg:1'], ['sirimg:4']]);
    for (const l of p.levels!) expect(buildWorksheetPages(presetConfig(p, l), 'free').length, l).toBeGreaterThan(0);
  });

  it('every set is in the catalogue, in its class, with answers; the free ones free', () => {
    const entries = new Map(catalog().map((e) => [e.item, e]));
    for (const i of sirItems()) {
      const e = entries.get(`games:${i}`)!;
      expect(e, i).toBeTruthy();
      expect(e.levels, i).toEqual([sirSetLevel(i)]);
      expect(e.title, i).toBe(sirLabel(i));
      expect(e.family, i).toBe('Matematică și explorarea mediului');
      expect(e.answers, i).toBe(true);
      expect(e.free, i).toBe(isFreeSirItem(i));
    }
    expect(entries.get('games:sirimg:4')!.codes).toEqual({ CP: ['3.1'] });
    expect(entries.get('games:sirimg:1')!.presets).toEqual(['siruri-cu-imagini']);
  });
});
