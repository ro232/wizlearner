import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import type { PageOps, Subpath } from '@/lib/glyphs/types';
import { flattenOps } from '@/lib/glyphs/geometry';
import drawings from '@/lib/coloring/drawings.json';
import index from '@/lib/coloring/drawing-groups.json';
import iconGroups from '@/lib/hints/icon-groups.json';
import { DRAWING_BOX, drawingOps, drawingPlace, drawingSize, hasDrawing } from '@/lib/coloring/drawing';
import { collectIcons, ensureIcons, hasIcon, parsePath, resetIconsForTests, withIcons, type IconShape } from '@/lib/hints/icons';
import { registerAllIcons } from '@/lib/hints/icons-all';
import { GET } from '@/app/poze-fise/[fisier]/route';
import { buildWorksheetPages, buildWorksheetSheet } from '@/lib/worksheet/layout';
import { gameKeySection } from '@/lib/worksheet/game-keys';
import { hasVariants } from '@/lib/worksheet/variant';
import { isItemAllowed } from '@/lib/access';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { DESEN_THEMES, desenItems, desenLayoutOf, desenThemeOf, isDesenItem, isFreeDesenItem } from '@/lib/worksheet/desen-sets';
import { desenCells, desenLabel, desenNameCase, desenPick } from '@/lib/worksheet/desen-pages';
import { buildCatalog } from '@/lib/catalog';
import { chapterOf } from '@/lib/catalog/chapter-list';
import { libraryEntries } from '@/lib/catalog/library';
import { prepare, search } from '@/lib/catalog/search';
import { sheetRows } from '@/lib/catalog/sheet-rows';
import { opsOutside } from './bounds';

/**
 * „Colorează”: our own drawings (assets/desene → scripts/build-coloring.mjs → coloring/), downloaded like the pictures of
 * the sheets, and the sheets made of them (desen-sets.ts, desen-pages.ts): one, two or four drawings on the page, names
 * in capitals in grădiniță and CP, in small letters from clasa I, listed and found in the library.
 */

const require = createRequire(import.meta.url);
const svgpath = require('svgpath') as (d: string) => { abs(): { iterate(f: (seg: (string | number)[]) => void): void } };

const THEMES = JSON.parse(readFileSync('assets/desene/teme.json', 'utf8')) as Record<string, { titlu: string; desene: Record<string, string> }>;
const DRAWINGS = (drawings as { size: number; icons: Record<string, IconShape[]> }).icons;
const games = (items: string[], extra: Partial<WorksheetConfig> = {}): WorksheetConfig => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: items, ...extra });
const texts = (p: PageOps) => flattenOps(p.ops).flatMap((o) => (o.t === 'text' ? [o.text] : []));
const AREA = { minX: 5, minY: 5, maxX: 205, maxY: 292 };

/** Points along the sub-paths (each curve cut in 12), for the winding of a point. */
function polygons(subpaths: Subpath[]): [number, number][][] {
  return subpaths.map((sp) => {
    const pts: [number, number][] = [[sp.start.x, sp.start.y]];
    let at = sp.start;
    for (const s of sp.segs) {
      if (s.kind === 'L') pts.push([s.p.x, s.p.y]);
      else
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          const u = 1 - t;
          pts.push([u * u * u * at.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.p.x, u * u * u * at.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.p.y]);
        }
      at = s.p;
    }
    return pts;
  });
}

/** The share of a grid of points that the nonzero rule paints (the ink of a drawing). */
function inkShare(subpaths: Subpath[], [w, h]: [number, number], n = 60): number {
  const polys = polygons(subpaths);
  let ink = 0;
  for (let r = 0; r < n; r++) {
    const y = ((r + 0.5) / n) * h;
    // the crossings of this row, with their direction
    const cross: [number, number][] = [];
    for (const poly of polys)
      for (let i = 0; i < poly.length; i++) {
        const [x1, y1] = poly[i];
        const [x2, y2] = poly[(i + 1) % poly.length];
        if (y1 <= y !== y2 <= y) cross.push([x1 + ((y - y1) / (y2 - y1)) * (x2 - x1), y2 > y1 ? 1 : -1]);
      }
    cross.sort((a, b) => a[0] - b[0]);
    for (let c = 0; c < n; c++) {
      const x = ((c + 0.5) / n) * w;
      let wind = 0;
      for (const [cx, d] of cross) if (cx < x) wind += d;
      if (wind !== 0) ink++;
    }
  }
  return ink / (n * n);
}

describe('the drawings, converted', () => {
  const keys = Object.keys(DRAWINGS);

  it('are every drawing of the themes, our own SVG files, nothing else', () => {
    const named = [...new Set(Object.values(THEMES).flatMap((t) => Object.keys(t.desene)))];
    expect(keys.sort()).toEqual(named.map((k) => `desen:${k}`).sort());
    const files = readdirSync('assets/desene').filter((f) => f.endsWith('.svg')).map((f) => `desen:${f.slice(0, -4)}`);
    expect(files.sort()).toEqual(keys);
    expect(keys.length).toBe(128);
  });

  it('fit the common box, proportions kept: the longer side is the box, the drawing starts at 0 0', () => {
    expect(DRAWING_BOX).toBe(1000);
    for (const id of keys) {
      const key = id.slice(6);
      const [w, h] = drawingSize(key);
      expect(Math.max(w, h), key).toBe(1000);
      const pts = polygons(parsePath(DRAWINGS[id][0].d)).flat();
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      expect(Math.min(...xs), key).toBeGreaterThanOrEqual(-1);
      expect(Math.min(...ys), key).toBeGreaterThanOrEqual(-1);
      expect(Math.max(...xs), key).toBeLessThanOrEqual(w + 1);
      expect(Math.max(...ys), key).toBeLessThanOrEqual(h + 1);
    }
  });

  it('are small: under 30 KB a file, ~7 KB on average', () => {
    let total = 0;
    for (const id of keys) {
      const bytes = JSON.stringify({ size: 1000, icons: { [id]: DRAWINGS[id] } }).length;
      expect(bytes, id).toBeLessThan(30_000);
      total += bytes;
    }
    expect(total / keys.length).toBeLessThan(9_000);
  });

  it('keep their holes white: the nonzero rule paints the lines, not the insides', () => {
    for (const id of keys) {
      const share = inkShare(parsePath(DRAWINGS[id][0].d), drawingSize(id.slice(6)));
      // a drawing to colour is mostly paper: its holes filled, it would be black
      expect(share, id).toBeGreaterThan(0.02);
      expect(share, id).toBeLessThan(0.4);
    }
    // the middle of the apple and of the ball is white
    for (const key of ['mar', 'minge']) {
      const [w, h] = drawingSize(key);
      const polys = polygons(parsePath(DRAWINGS[`desen:${key}`][0].d));
      let wind = 0;
      const [x, y] = [w * 0.45, h * 0.62];
      for (const poly of polys)
        for (let i = 0; i < poly.length; i++) {
          const [x1, y1] = poly[i];
          const [x2, y2] = poly[(i + 1) % poly.length];
          if (y1 <= y !== y2 <= y && x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) < x) wind += y2 > y1 ? 1 : -1;
        }
      expect(wind, key).toBe(0);
    }
  });

  it('read back exactly: the relative path data is the absolute path of svgpath', () => {
    for (const id of ['desen:vaca', 'desen:balon', 'desen:rigla']) {
      const d = DRAWINGS[id][0].d;
      const ours = parsePath(d);
      const theirs: number[] = [];
      svgpath(d).abs().iterate((seg) => {
        if (seg[0] !== 'Z') theirs.push(...(seg.slice(-2) as number[]));
      });
      const mine = ours.flatMap((sp) => [sp.start.x, sp.start.y, ...sp.segs.flatMap((s) => [s.p.x, s.p.y])]);
      expect(mine, id).toEqual(theirs);
    }
  });

  it('the absolute pictures read as before', () => {
    expect(parsePath('M1 2L3 4C5 6 7 8 9 10Z')).toEqual([{ start: { x: 1, y: 2 }, segs: [{ kind: 'L', p: { x: 3, y: 4 } }, { kind: 'C', c1: { x: 5, y: 6 }, c2: { x: 7, y: 8 }, p: { x: 9, y: 10 } }] }]);
    expect(parsePath('m10 10l5 0 0 5c1 1 2 2 3 3zm5 5 1 1z')).toEqual([
      { start: { x: 10, y: 10 }, segs: [{ kind: 'L', p: { x: 15, y: 10 } }, { kind: 'L', p: { x: 15, y: 15 } }, { kind: 'C', c1: { x: 16, y: 16 }, c2: { x: 17, y: 17 }, p: { x: 18, y: 18 } }] },
      { start: { x: 15, y: 15 }, segs: [{ kind: 'L', p: { x: 16, y: 16 } }] },
    ]);
  });

  it('are placed centred in their box, proportions kept, on its bottom edge when asked', () => {
    const [w, h] = drawingSize('rigla');
    expect(w / h).toBeGreaterThan(3);
    const p = drawingPlace('rigla', 10, 20, 100, 100);
    expect(p.w).toBeCloseTo(100);
    expect(p.h / p.w).toBeCloseTo(h / w);
    expect(p.y + p.h / 2).toBeCloseTo(70);
    const b = drawingPlace('rigla', 10, 20, 100, 100, 'bottom');
    expect(b.y + b.h).toBeCloseTo(120);
    expect(hasDrawing('rigla')).toBe(true);
    expect(hasDrawing('dinozaur')).toBe(false);
  });
});

describe('the drawings, downloaded like the pictures', () => {
  const fromRoute = async (_group: number, file: string) => {
    const res = await GET(new Request(`http://x/poze-fise/${file}`), { params: Promise.resolve({ fisier: file }) });
    expect(res.status).toBe(200);
    return ((await res.json()) as { icons: Record<string, IconShape[]> }).icons;
  };

  it('one file each, after the groups of the pictures, named by the hash of its content', async () => {
    const of = index.of as Record<string, number>;
    expect(Object.keys(of).sort()).toEqual(Object.keys(DRAWINGS).sort());
    for (const [id, n] of Object.entries(of)) {
      const file = index.files[n];
      const hash = createHash('sha1').update(JSON.stringify({ [id]: DRAWINGS[id] })).digest('hex').slice(0, 10);
      expect(file, 'run node scripts/build-coloring.mjs').toBe(`desen-${n}-${hash}.json`);
      const res = await GET(new Request(`http://x/poze-fise/${file}`), { params: Promise.resolve({ fisier: file }) });
      const body = (await res.json()) as { size: number; icons: Record<string, IconShape[]> };
      expect(body.size).toBe(1000);
      expect(body.icons).toEqual({ [id]: DRAWINGS[id] });
    }
    // the files of the pictures are not touched
    expect(iconGroups.files.some((f) => f.startsWith('desen-'))).toBe(false);
  });

  it('a page waits for its drawings (collect mode), then has them all, as the server builds it', async () => {
    resetIconsForTests(fromRoute);
    try {
      expect(hasIcon('desen:vaca')).toBe(true);
      expect(() => drawingOps('vaca', 0, 0, 10, 10)).toThrow(/before it was loaded/);
      const config = games(['desen4:ferma', 'desen1:vreme'], { curriculumLevel: 'presc', variantSeed: 4 });
      const { missing } = collectIcons(() => buildWorksheetPages(config, 'full'));
      expect(missing.length).toBe(5);
      expect(missing.every((m) => m.startsWith('desen:'))).toBe(true);
      const lazy = await withIcons(() => buildWorksheetPages(config, 'full'));
      resetIconsForTests();
      registerAllIcons();
      expect(JSON.stringify(lazy)).toBe(JSON.stringify(buildWorksheetPages(config, 'full')));
      // one drawing fetches its own file only
      resetIconsForTests(fromRoute);
      await ensureIcons(['desen:vaca']);
      expect(collectIcons(() => drawingOps('vaca', 0, 0, 10, 10)).missing).toEqual([]);
      expect(collectIcons(() => drawingOps('oaie', 0, 0, 10, 10)).missing).toEqual(['desen:oaie']);
    } finally {
      resetIconsForTests();
      registerAllIcons();
    }
  });
});

describe('the sheets of „Colorează”', () => {
  it('one item per theme and layout, the themes of teme.json, with their names', () => {
    expect(desenItems().length).toBe(48);
    expect(DESEN_THEMES.map((t) => t.id)).toEqual(Object.keys(THEMES));
    for (const t of DESEN_THEMES) {
      expect(t.name).toBe(THEMES[t.id].titlu);
      expect(t.drawings).toEqual(THEMES[t.id].desene);
      expect(Object.keys(t.drawings).length).toBeGreaterThanOrEqual(4);
    }
    for (const item of desenItems()) {
      expect(isDesenItem(item)).toBe(true);
      expect(hasVariants(item)).toBe(true);
    }
    for (const item of ['desen3:ferma', 'desen1:dinozauri', 'desen:ferma', 'color:1']) expect(isDesenItem(item), item).toBe(false);
    expect(desenLabel('desen4:ferma')).toBe('Colorează animalele de la fermă (planșă de colorat, 4 desene)');
    expect(desenLabel('desen1:vreme')).toBe('Colorează vremea (planșă de colorat, 1 desen)');
  });

  it('draw the drawings of the page from the theme, never twice, others in another variant', () => {
    for (const item of desenItems()) {
      const n = desenLayoutOf(item)!;
      const theme = desenThemeOf(item)!;
      const seen = new Set<string>();
      for (let v = 1; v <= 12; v++) {
        const pick = desenPick(item, v);
        expect(pick.length, item).toBe(n);
        expect(new Set(pick).size, item).toBe(n);
        for (const k of pick) expect(theme.drawings[k], `${item} ${k}`).toBeDefined();
        expect(desenPick(item, v)).toEqual(pick);
        seen.add(pick.join());
      }
      // twelve variants: several different pages (a theme of four drawings has four on every 2 × 2 page, in another order)
      expect(seen.size, item).toBeGreaterThan(3);
    }
  });

  it('write the names in capitals in grădiniță and CP, as written from clasa I; none when asked', () => {
    expect(desenNameCase('câinele', 'presc')).toBe('CÂINELE');
    expect(desenNameCase('vaca', 'CP')).toBe('VACA');
    expect(desenNameCase('periuța și pasta de dinți', undefined)).toBe('PERIUȚA ȘI PASTA DE DINȚI');
    expect(desenNameCase('porcușorul de Guineea', 'I')).toBe('porcușorul de Guineea');
    const item = 'desen4:casa_animale';
    const names = (config: WorksheetConfig) => {
      const pick = desenPick(item, 1);
      const all = texts(buildWorksheetPages(config, 'full')[0]);
      return pick.map((k) => all.find((t) => t.toLocaleLowerCase('ro') === desenThemeOf(item)!.drawings[k].toLocaleLowerCase('ro')));
    };
    for (const level of ['presc', 'CP'] as const) for (const n of names(games([item], { curriculumLevel: level }))) expect(n).toBe(n!.toLocaleUpperCase('ro'));
    for (const n of names(games([item], { curriculumLevel: 'I' }))) expect(n).toBe(n!.toLocaleLowerCase('ro').replace('guineea', 'Guineea'));
    expect(names(games([item], { curriculumLevel: 'CP', coloringNames: false })).every((n) => n === undefined)).toBe(true);
  });

  it('a page: the title, Nume / Data, the question of the theme, the drawings in their cells, nothing outside the page', () => {
    for (const item of desenItems())
      for (const level of ['presc', 'CP', 'I'] as const) {
        const pages = buildWorksheetPages(games([item], { curriculumLevel: level, mathAnswers: true }), 'full');
        // no answers page: there is nothing to answer
        expect(pages.length, item).toBe(1);
        const t = texts(pages[0]);
        expect(t[0], item).toBe(`Colorează ${desenThemeOf(item)!.title}`);
        expect(t.some((s) => s.startsWith('Nume:'))).toBe(true);
        expect(opsOutside(pages[0], AREA), `${item} ${level}`).toEqual([]);
        const drawn = flattenOps(pages[0].ops).filter((o) => o.t === 'path' && o.fill === '#000000');
        expect(drawn.length, item).toBe(desenLayoutOf(item));
      }
    expect(gameKeySection(games(['desen4:ferma']), 'desen4:ferma')).toBeNull();
  });

  it('the cells of a layout do not overlap and stay in the activity area', () => {
    for (const layout of [1, 2, 4] as const) {
      const cells = desenCells(layout, 51);
      expect(cells.length).toBe(layout);
      for (const a of cells) {
        expect(a.x).toBeGreaterThanOrEqual(12);
        expect(a.x + a.w).toBeLessThanOrEqual(198.01);
        for (const b of cells) if (a !== b) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
      }
    }
  });

  it('with a border („Chenar decorativ”), every page keeps its drawings and gets the border', () => {
    const plain = buildWorksheetSheet(games(['desen2:igiena'], { curriculumLevel: 'CP' }), 'full').pages[0];
    const decor = buildWorksheetSheet(games(['desen2:igiena'], { curriculumLevel: 'CP', pageDecor: 'vara' }), 'full').pages[0];
    expect(decor.ops.length).toBeGreaterThan(plain.ops.length);
    expect(JSON.stringify(decor.ops)).toContain(JSON.stringify(plain.ops.slice(0, 5)).slice(1, -1));
  });

  it('the free plan prints the farm in every layout; the settings keep the items and „without the names”', () => {
    for (const item of desenItems()) expect(isItemAllowed(item, 'games', 'free'), item).toBe(isFreeDesenItem(item));
    expect(desenItems().filter(isFreeDesenItem)).toEqual(['desen1:ferma', 'desen2:ferma', 'desen4:ferma']);
    const clean = sanitizeConfig({ ...games(['desen4:haine', 'desen1:vreme']), coloringNames: false });
    expect(clean.selectedItems).toEqual(['desen4:haine', 'desen1:vreme']);
    expect(clean.coloringNames).toBe(false);
    expect(sanitizeConfig({ ...games(['desen4:haine']), coloringNames: true } as unknown as WorksheetConfig).coloringNames).toBeUndefined();
  });
});

describe('„Colorează” in the library', () => {
  const catalog = buildCatalog();
  const mine = catalog.filter((e) => e.item?.startsWith('games:desen'));

  it('one entry per theme and layout, for grădiniță, CP and clasa I, in „Planșe de colorat” of Arte vizuale, no answers', () => {
    expect(mine.length).toBe(48);
    for (const e of mine) {
      expect(e.levels).toEqual(['presc', 'CP', 'I']);
      expect(e.subject).toBe('arte');
      expect(e.family).toBe('Planșe de colorat');
      expect(chapterOf(e)).toBe('Planșe de colorat');
      expect(e.answers).toBe(false);
      expect(e.title).toMatch(/^Colorează .+ \(planșă de colorat, [124] desen(e)?\)$/);
    }
    // the library's list: one row per theme, its three layouts as chips
    const rows = sheetRows(mine);
    expect(rows.length).toBe(16);
    expect(rows.find((r) => r.title === 'Colorează animalele de la fermă')!.members.map((m) => m.label)).toEqual(['1 desen', '2 desene', '4 desene']);
  });

  it('each has its own page (/fisa/…), in the sitemap like the others', () => {
    const entries = libraryEntries().filter((e) => e.item?.startsWith('games:desen'));
    expect(entries.length).toBe(48);
    for (const e of entries) expect(e.page, e.id).toMatch(/^coloreaza-.*-plansa-de-colorat-[124]-desen/);
  });

  const prepared = prepare(libraryEntries());
  const first = (q: string) => search(prepared, { q })[0];

  it.each(['colorat', 'de colorat', 'planșă de colorat', 'planse de colorat', 'fișe de colorat', 'colorează animalele'])('„%s” finds them first', (q) => {
    expect(first(q).item, q).toMatch(/^games:desen[124]:/);
  });

  it.each([
    ['colorat fermă', 'ferma'], ['de colorat animale de la ferma', 'ferma'], ['planșe de colorat animale sălbatice', 'padure'], ['colorează fructe', 'fructe_legume'],
    ['de colorat legume', 'fructe_legume'], ['colorat haine', 'haine'], ['planșă de colorat vreme', 'vreme'], ['de colorat transport', 'transport'],
    ['colorat animale de casă', 'casa_animale'], ['colorat pădure', 'padure'], ['colorat insecte', 'pasari_insecte'], ['colorat școală', 'scoala'],
  ])('„%s” finds the theme %s first', (q, theme) => {
    expect(first(q).item, q).toMatch(new RegExp(`^games:desen[124]:${theme}$`));
  });

  it('„colorează” finds them among the sheets with the word; „animale sălbatice” finds the forest', () => {
    expect(search(prepared, { q: 'colorează' }).filter((e) => e.item?.startsWith('games:desen')).length).toBe(48);
    expect(search(prepared, { q: 'animale sălbatice' }).some((e) => e.item?.startsWith('games:desen1:padure'))).toBe(true);
  });
});
