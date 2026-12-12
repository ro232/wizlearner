import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import data from '@/lib/hints/icons.json';
import groups from '@/lib/hints/icon-groups.json';
import { GET } from '@/app/poze-fise/[fisier]/route';
import { registerAllIcons } from '@/lib/hints/icons-all';
import { apartFromPictures, collectIcons, ensureIcons, hasIcon, iconOps, iconsLoaded, resetIconsForTests, withIcons, type IconShape } from '@/lib/hints/icons';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages, buildWorksheetSheet, countWorksheetPages, hasContent, worksheetSummary } from '@/lib/worksheet/layout';
import { liveCatalog } from '@/lib/catalog/count';
import { entryConfig } from '@/lib/catalog/entry-config';
import { flattenOps } from '@/lib/glyphs/geometry';
import type { PageOps } from '@/lib/glyphs/types';
import { buildGroupPages } from '@/lib/worksheet/group';
import { buildNameBookPages } from '@/lib/worksheet/name-book';
import { buildBookPages, DEFAULT_BOOK_CONFIG } from '@/lib/book/interior';
import { buildCoverPage } from '@/lib/book/cover';
import { buildAdventPages } from '@/lib/worksheet/advent';
import { THEMES } from '@/lib/themes';
import { buildPackPages } from '@/lib/pack/assemble';
import { findVariantSheets } from '@/lib/clasa/class-variants';
import { PRINTABLE_SAMPLES } from './printables-samples';

/**
 * The browser does not carry the pictures in its code: it fetches the groups of icon-groups.json (/poze-fise/<file>)
 * that a sheet needs, and every page builder is reached through `withIcons` / `useWithIcons` (hints/icons.ts), which
 * fetch what a build lacks and build again. Here the pictures start empty and come from the route itself, as in the
 * browser: every sheet built that way has all its pictures, the same as the server builds them (and so the same PDF).
 */

const ICONS = (data as { size: number; icons: Record<string, IconShape[]> }).icons;

let fetched = 0;
async function fromRoute(_group: number, file: string): Promise<Record<string, IconShape[]>> {
  fetched++;
  const res = await GET(new Request(`http://x/poze-fise/${file}`), { params: Promise.resolve({ fisier: file }) });
  expect(res.status).toBe(200);
  return ((await res.json()) as { icons: Record<string, IconShape[]> }).icons;
}

const fingerprint = (pages: PageOps[]) => createHash('sha1').update(JSON.stringify(pages)).digest('hex');

/** A picture drawn as its stand-in: the emoji as text, where a picture exists. */
const standIns = (pages: PageOps[]) => pages.flatMap((p) => flattenOps(p.ops)).filter((op) => op.t === 'text' && op.emoji && hasIcon(op.text)).map((op) => (op as { text: string }).text);

/** Through the browser's path, from no pictures at all: every picture there, and the same pages built again directly. */
async function checkLazy(build: () => PageOps[]) {
  resetIconsForTests(fromRoute);
  const pages = await withIcons(build);
  expect(standIns(pages)).toEqual([]);
  // built again outside withIcons, it would throw on a picture not fetched
  expect(fingerprint(build())).toBe(fingerprint(pages));
  return pages;
}

afterAll(() => {
  resetIconsForTests();
  registerAllIcons();
});

describe('the download groups', () => {
  it('hold every picture of icons.json once, in files named by the hash of their content', async () => {
    const of = groups.of as Record<string, number>;
    expect(Object.keys(of).sort()).toEqual(Object.keys(ICONS).sort());
    for (const [n, file] of groups.files.entries()) {
      const res = await GET(new Request(`http://x/poze-fise/${file}`), { params: Promise.resolve({ fisier: file }) });
      const body = (await res.json()) as { size: number; icons: Record<string, IconShape[]> };
      expect(body.size).toBe(data.size);
      const mine = Object.keys(of).filter((k) => of[k] === n);
      expect(Object.keys(body.icons)).toEqual(mine);
      for (const k of mine) expect(body.icons[k], k).toEqual(ICONS[k]);
      const hash = createHash('sha1').update(JSON.stringify(Object.fromEntries(mine.map((k) => [k, ICONS[k]])))).digest('hex').slice(0, 10);
      expect(file, 'run node scripts/build-icon-groups.mjs').toBe(`${n}-${hash}.json`);
    }
    const res = await GET(new Request('http://x/poze-fise/nu.json'), { params: Promise.resolve({ fisier: 'nu.json' }) });
    expect(res.status).toBe(404);
  });

  it('are small enough to fetch one by one', () => {
    for (const file of groups.files) {
      const n = groups.files.indexOf(file);
      const of = groups.of as Record<string, number>;
      const size = JSON.stringify(Object.keys(of).filter((k) => of[k] === n).map((k) => ICONS[k])).length;
      expect(size, file).toBeLessThan(60_000);
    }
  });
});

describe('a picture not fetched yet', () => {
  beforeEach(() => resetIconsForTests(fromRoute));

  it('throws when drawn outside withIcons (a missing await is caught in tests and development)', () => {
    expect(() => iconOps('🍎', 10, 10, 10)).toThrow(/before it was loaded/);
    expect(() => buildWorksheetPages({ ...DEFAULT_CONFIG, category: 'games', selectedItems: ['count:5'] }, 'full')).toThrow(/before it was loaded/);
  });

  it('is noted in collect mode, and fetched with its group only', async () => {
    const { missing } = collectIcons(() => iconOps('🍎', 10, 10, 10));
    expect(missing).toEqual(['🍎']);
    await ensureIcons(missing);
    expect(iconsLoaded(['🍎'])).toBe(true);
    expect(fetched).toBeGreaterThan(0);
    const of = groups.of as Record<string, number>;
    expect(iconsLoaded(Object.keys(of).filter((k) => of[k] !== of['🍎']))).toBe(false);
    expect(iconOps('🍎', 10, 10, 10)).toEqual(iconOps('🍎', 10, 10, 10));
  });

  it('a group is fetched once, however many builds ask for it at the same time', async () => {
    const before = fetched;
    await Promise.all([ensureIcons(['🍎']), ensureIcons(['🍎']), ensureIcons(['🍎'])]);
    expect(fetched - before).toBe(1);
  });

  it('an emoji without a picture needs nothing and stays the screen-only character', async () => {
    expect(hasIcon('🫨')).toBe(false);
    expect(iconOps('🫨', 10, 10, 10)[0]).toMatchObject({ t: 'text', emoji: true });
    expect(collectIcons(() => iconOps('🫨', 10, 10, 10)).missing).toEqual([]);
  });

  it('the questions asked apart from the pictures give the answers of the full build, without fetching', () => {
    const configs: WorksheetConfig[] = [
      { ...DEFAULT_CONFIG, category: 'games', selectedItems: ['count:5', 'sort:1', 'read:match:1'], curriculumLevel: 'CP', mathAnswers: true },
      { ...DEFAULT_CONFIG, selectedItems: ['Aa', 'Mm'], showLetterIcons: true },
      { ...DEFAULT_CONFIG, category: 'games', selectedItems: ['color:1', 'shadow:1'], pictureStyle: 'outline' },
    ];
    const before = fetched;
    const asked = configs.map((c) => ({ count: countWorksheetPages(c, 'full'), summary: worksheetSummary(c, 'full'), content: hasContent(c, 'full') }));
    expect(fetched).toBe(before);
    resetIconsForTests();
    registerAllIcons();
    const full = configs.map((c) => {
      const pages = buildWorksheetPages(c, 'full');
      return { count: pages.length, summary: worksheetSummary(c, 'full'), content: hasContent(c, 'full') };
    });
    expect(asked).toEqual(full);
  });

  it('a question inside a build does not make the build fetch its pictures', () => {
    const { missing } = collectIcons(() => apartFromPictures(() => iconOps('🍎', 10, 10, 10)));
    expect(missing).toEqual([]);
  });
});

// every sheet of the library, from no pictures, as the generator and the library build them
const entries = liveCatalog();
const configs = entries.map((e) => [e.id, entryConfig(e, e.levels[0])] as const).filter((x): x is [string, WorksheetConfig] => !!x[1]);
const CHUNK = 40;
const chunks = Array.from({ length: Math.ceil(configs.length / CHUNK) }, (_, i) => i);

describe('every sheet of the library, through the browser’s path', () => {
  it('is a long list', () => expect(configs.length).toBeGreaterThan(300));
  it.each(chunks)('sheets %i', async (chunk) => {
    for (const [id, config] of configs.slice(chunk * CHUNK, (chunk + 1) * CHUNK)) {
      const variant = chunk % 3 === 0 ? config : { ...config, variantSeed: 3, mathSeed: 3, pictureStyle: chunk % 2 ? ('outline' as const) : undefined };
      await expect(checkLazy(() => buildWorksheetSheet(variant, 'full').pages), id).resolves.toBeDefined();
    }
  });
});

describe('the other page builders, through the browser’s path', () => {
  it.each(Object.keys(PRINTABLE_SAMPLES))('printable %s', async (name) => {
    await checkLazy(PRINTABLE_SAMPLES[name]);
  });

  it('group sheets, the name workbook, the KDP book and its cover, Advent, a pack', async () => {
    await checkLazy(() => buildGroupPages({ names: ['Ana', 'Ștefan'], themeId: THEMES[0].id, letters: ['M'], letterMode: 'uppercase', difficulty: 'beginner', withFindPages: true, letterPictures: true }).pages);
    await checkLazy(() => buildNameBookPages('Ana', 'print'));
    await checkLazy(() => buildBookPages(DEFAULT_BOOK_CONFIG));
    await checkLazy(() => [buildCoverPage(DEFAULT_BOOK_CONFIG, 40)]);
    await checkLazy(() => buildAdventPages('CP', 'Ana', 'full'));
    await checkLazy(() => buildPackPages([{ ...DEFAULT_CONFIG, category: 'games', selectedItems: ['count:5', 'sort:1'] }, { ...DEFAULT_CONFIG, selectedItems: ['Aa'], showLetterIcons: true }], 'full', ['Ana']).pages);
  });

  it('the class variants', async () => {
    resetIconsForTests(fromRoute);
    const config: WorksheetConfig = { ...DEFAULT_CONFIG, category: 'games', selectedItems: ['sort:1', 'count:5'], curriculumLevel: 'CP', mathAnswers: true };
    const sheets = await findVariantSheets(config, 'full', 4, { pause: async () => {} });
    expect(sheets.length).toBeGreaterThan(1);
    for (const s of sheets) expect(standIns([...s.pupil, ...s.answers])).toEqual([]);
  });
});
