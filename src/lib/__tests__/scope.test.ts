import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { catalog } from '@/lib/catalog';
import { liveCatalog, roundedSheetCount, sheetCount, sheetCountText } from '@/lib/catalog/count';
import { searchTools } from '@/lib/catalog/tools';
import { CLASS_SCOPE, LIVE_LEVELS, PLANNED_PRICES } from '@/lib/features';
import { EN2_PATH, EN2_TESTS, en2Href } from '@/lib/en2-page';
import { presetById, presetConfig } from '@/lib/curriculum/presets';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, OG_IMAGE } from '@/lib/seo/metadata';
import { LANDING_INDEX } from '@/lib/seo/landing';
import { navHrefs } from '@/components/layout/nav-items';
import { FOOTER_LINKS } from '@/components/layout/footer';
import sitemap from '@/app/sitemap';

const read = (f: string) => readFileSync(f, 'utf8');

describe('one class scope everywhere: grădiniță to clasa a II-a', () => {
  it('the titles and descriptions say it, never „a IV-a”', () => {
    expect(LIVE_LEVELS).toEqual(['presc', 'CP', 'I', 'II']);
    for (const text of [DEFAULT_TITLE, DEFAULT_DESCRIPTION, OG_IMAGE.alt, LANDING_INDEX.title, LANDING_INDEX.description]) {
      expect(text).toContain(CLASS_SCOPE);
      expect(text).not.toMatch(/IV|III/);
    }
    for (const f of ['src/app/manifest.ts', 'src/app/opengraph-image.tsx', 'src/app/cauta/page.tsx', 'src/app/programa/page.tsx', 'src/app/preturi/page.tsx', 'src/app/layout.tsx', 'src/app/page.tsx', 'src/components/home/home-page.tsx', 'src/components/home/home-tiles.tsx', 'src/lib/home-class.ts']) {
      expect(read(f), f).not.toMatch(/clasa a IV-a|clasele I–IV|III–IV/);
    }
  });

  it('the search shows only the classes on offer', () => {
    for (const e of liveCatalog()) for (const l of e.levels) expect(LIVE_LEVELS, e.id).toContain(l);
    expect(read('src/components/search/catalog-search.tsx')).toContain('LIVE_CLASSES.map(');
  });
});

describe('one sheet count everywhere', () => {
  it('is computed from the catalogue and rounded down to the hundred', () => {
    const n = sheetCount();
    expect(n).toBe(liveCatalog().length);
    expect(n).toBeLessThanOrEqual(catalog().length);
    expect(roundedSheetCount()).toBe(Math.floor(n / 100) * 100);
    expect(roundedSheetCount()).toBeLessThanOrEqual(n);
    expect(sheetCountText()).toBe(`peste ${roundedSheetCount()} de fișe`);
  });

  it('the library and the prices say it the same way, never a number written by hand', () => {
    for (const f of ['src/app/cauta/page.tsx', 'src/app/preturi/page.tsx']) {
      expect(read(f), f).toContain('sheetCountText(');
      expect(read(f), f).not.toMatch(/(peste|printre|cele) \d+ de fișe/);
    }
    for (const f of ['src/components/home/home-page.tsx', 'src/components/home/home-tiles.tsx']) expect(read(f), f).not.toMatch(/\d+ de fișe/);
  });
});

describe('Evaluarea Națională II page', () => {
  it('exists, is in the menu, the footer and the sitemap', () => {
    expect(existsSync(`src/app${EN2_PATH}/page.tsx`)).toBe(true);
    expect(navHrefs()).toContain(EN2_PATH);
    expect(FOOTER_LINKS as string[]).toContain(EN2_PATH);
    expect(sitemap().some((e) => e.url.endsWith(EN2_PATH))).toBe(true);
  });

  it('each card opens the ready-made test in clasa a II-a, with the barem', () => {
    expect(EN2_TESTS.map((t) => t.preset)).toEqual(['test-en2-scris', 'test-en2-citit', 'test-en2-matematica']);
    for (const t of EN2_TESTS) {
      const preset = presetById(t.preset);
      expect(preset, t.preset).toBeDefined();
      expect(preset!.levels).toEqual(['II']);
      expect(presetConfig(preset!, 'II').mathAnswers, t.preset).toBe(true);
      expect(en2Href(t)).toBe(`/generator?fisa=${t.preset}&clasa=II`);
    }
    const page = read(`src/app${EN2_PATH}/page.tsx`);
    expect(page).toContain('Descarcă testul');
    expect(page).toMatch(/neoficial/i);
  });
});

describe('the search finds the tools too', () => {
  const hrefs = (q: string) => searchTools(q).map((t) => t.href);

  it('„cum se scrie m” opens the animation of the letter', () => {
    expect(hrefs('cum se scrie m')[0]).toBe('/cum-se-scrie/m');
    expect(hrefs('cum se scrie litera ș')[0]).toBe('/cum-se-scrie/s-virgula');
    expect(hrefs('animatie cifra 7')[0]).toBe('/cum-se-scrie/cifra-7');
    expect(hrefs('cum se scrie')).toContain('/cum-se-scrie');
    expect(hrefs('animație')).toContain('/cum-se-scrie');
  });

  it('finds the class tools by their words', () => {
    expect(hrefs('grupa')).toContain('/grupa');
    expect(hrefs('nume')).toEqual(expect.arrayContaining(['/grupa', '/nume']));
    expect(hrefs('planificare')).toContain('/planificare');
    expect(hrefs('evaluare')).toContain(EN2_PATH);
    expect(hrefs('test')).toContain(EN2_PATH);
    expect(hrefs('litera saptamanii')).toContain('/saptamana');
  });

  it('stays quiet for an empty search and for sheet words', () => {
    expect(searchTools('')).toEqual([]);
    expect(searchTools('adunări')).toEqual([]);
    expect(searchTools('silabe')).toEqual([]);
  });
});

describe('/preturi', () => {
  it('in the test period: everything free, the decided prices, no limits, no payment words', () => {
    const page = read('src/app/preturi/page.tsx');
    const open = page.slice(page.indexOf('function OpenAccessPricing'), page.indexOf('export default'));
    expect(open).toContain('Acum totul e gratuit');
    expect(open).toContain('PLANNED_PRICES.monthly');
    expect(open).toContain('PLANNED_PRICES.yearly');
    expect(open).not.toMatch(/Stripe|în curând|FREE\b|A–E|0–5/);
    expect(PLANNED_PRICES).toMatchObject({ monthly: '29 lei/lună', yearly: '129 lei/an' });
    // with the test period over, the usual page, with those prices while Stripe has none
    expect(page).toContain('data-planned-prices');
  });
});
