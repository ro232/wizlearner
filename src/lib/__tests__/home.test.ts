import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { landingPage } from '@/lib/seo/landing';
import { POPULAR_SHEETS, sheetPage, sheetSvg } from '@/components/home/home-sheets';
import { CLASS_STORAGE_KEY, HOME_CLASSES, cleanHomeClass, readHomeClass, saveHomeClass } from '@/lib/home-class';
import { libraryHref } from '@/lib/catalog/browse';
import { CLASSES, filtersFromQuery } from '@/lib/catalog/search';
import { LIVE_LEVELS } from '@/lib/features';
import { EN2_PATH } from '@/lib/en2-page';
import { DOOR_THUMBS, doorThumbSvg } from '@/components/home/door-thumbs';
import { TILE_ART, tileArtSvg as tileArtUrl } from '@/components/home/tile-art-ids';
import { tileArtSvg, INK as TILE_INK, ACCENT as TILE_ACCENT, PAPER as TILE_PAPER } from '@/lib/tile-art';
import { ACCENT, INK, PAPER } from '@/lib/worksheet/rows';
import { LIBRARY_MORE, NAV_ITEMS, PAGE_NAMES, navHrefs, type NamedPage } from '@/components/layout/nav-items';
import { FOOTER_LINKS } from '@/components/layout/footer';
import { TOOLS } from '@/lib/catalog/tools';
import { HOMEWORK_ENABLED } from '@/lib/features';
import sitemap from '@/app/sitemap';
import { CHILD_STAGES } from '@/stores/role-store';
import { HEAVY_ROUTES, NO_PREFETCH_ROUTES, STAGE_TOPICS, linkPrefetch } from '@/lib/role-links';
import { LANDING_CLASSES } from '@/lib/seo/landing';
import { ROUTE_META } from '@/lib/seo/metadata';

describe('home page', () => {
  const home = () => readFileSync('src/app/page.tsx', 'utf8');

  it('the sheets it shows are real: each one has its page and its static SVG', () => {
    expect(POPULAR_SHEETS).toHaveLength(4);
    expect(new Set(POPULAR_SHEETS.map(sheetPage)).size).toBe(POPULAR_SHEETS.length);
    for (const s of POPULAR_SHEETS) {
      expect(landingPage(s.clasa, s.subiect), sheetPage(s)).toBeDefined();
      expect(sheetSvg(s)).toBe(`${sheetPage(s)}/fisa.svg`);
      expect(s.alt.length, sheetPage(s)).toBeGreaterThan(20);
    }
  });

  it('has one h1, „Ce clasă ai?” and the search first, then the three tiles, Advent and the name demo; loads no sheet engine', () => {
    expect(home()).toContain('<HomePage />');
    const src = readFileSync('src/components/home/home-page.tsx', 'utf8');
    expect(src.match(/<h1[\s>]/g)).toHaveLength(1);
    const order = ['<Top />', '<Tiles />', '<AdventBanner />', '<NameDemo />'].map((t) => src.indexOf(t));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // inside the top: the question, then the search, a plain GET form to the library
    expect(src.indexOf('<ClassPicker />')).toBeLessThan(src.indexOf('<HomeSearch />'));
    expect(src).toContain('<form action="/cauta" method="get" role="search"');
    expect(src).toContain('name="q"');
    expect(src).toContain('<section id="fisa-cu-numele"');
    // what the menu and the library already carry is not repeated here
    for (const gone of ['<HowItWorks />', '<PopularSheets />', 'Launcher', 'homeWeekData']) expect(src, gone).not.toContain(gone);
    // the dashboards stay one click away, and a click still remembers the role
    const links = readFileSync('src/components/home/dashboard-links.tsx', 'utf8');
    expect(links).toContain('data-role-card={l.role}');
    expect(links).toContain('setRole(l.role)');
    expect(src).toContain('<DashboardLinks />');
    const light = [
      'src/app/page.tsx',
      'src/components/home/home-page.tsx',
      'src/components/home/home-tiles.tsx',
      'src/components/home/class-picker.tsx',
      'src/lib/home-class.ts',
      'src/components/games/thumbs.tsx',
      'src/components/home/home-sheets.ts',
      'src/components/home/advent-banner.tsx',
      'src/components/home/dashboard-links.tsx',
      'src/components/home/door-thumbs.ts',
      'src/components/home/trust-band.tsx',
    ];
    for (const f of light) {
      const code = readFileSync(f, 'utf8').replace(/^import type .*$/gm, '');
      expect(code, f).not.toMatch(/from '@\/(lib\/(worksheet|glyphs|pdf|tile-art|catalog|calendar)|components\/worksheet)\//);
      expect(code, f).not.toMatch(/from '@\/lib\/(tile-art|catalog\/[a-z-]+)'/);
    }
  });

  it('„Ce clasă ai?”: the four classes of the library, each opening „Fișe” with its class chosen', () => {
    expect(HOME_CLASSES.map((c) => c.id)).toEqual(LIVE_LEVELS);
    for (const c of HOME_CLASSES) {
      expect(c.href, c.id).toBe(libraryHref({ level: c.id }));
      expect(filtersFromQuery(new URLSearchParams(c.href.split('?')[1])).level, c.id).toBe(c.id);
      // the same short names as the chips of the library
      expect(c.label, c.id).toBe(CLASSES.find((k) => k.id === c.id)!.short);
    }
    const picker = readFileSync('src/components/home/class-picker.tsx', 'utf8');
    // plain links (they work before the scripts load); the library's catalogue is not fetched ahead
    expect(picker).toContain('<Link href={c.href} prefetch={false} onClick={() => choose(c.id)}');
    // read after hydration: the server snapshot is „no class”
    expect(picker).toContain('useSyncExternalStore(subscribe, readHomeClass, () => null)');
    expect(picker).toContain('Ce clasă ai?');
    expect(picker).toContain('Clasa ta: ');
    expect(picker).toContain('schimbă clasa');
  });

  it('the class is remembered in this browser only, and a broken storage is no class', () => {
    expect(cleanHomeClass('I')).toBe('I');
    for (const bad of ['i', 'III', '', null, undefined, 3]) expect(cleanHomeClass(bad)).toBeNull();
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    vi.stubGlobal('window', { localStorage: ls });
    try {
      expect(readHomeClass()).toBeNull();
      saveHomeClass('CP');
      expect(store.get(CLASS_STORAGE_KEY)).toBe('CP');
      expect(readHomeClass()).toBe('CP');
      store.set(CLASS_STORAGE_KEY, 'tampered');
      expect(readHomeClass()).toBeNull();
      saveHomeClass(null);
      expect(store.has(CLASS_STORAGE_KEY)).toBe(false);
      // a private window or blocked site data: nothing throws
      vi.stubGlobal('window', { get localStorage(): Storage { throw new Error('blocked'); } });
      expect(readHomeClass()).toBeNull();
      expect(() => saveHomeClass('I')).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
    // never sent to a server: no cookie, no fetch
    const code = readFileSync('src/lib/home-class.ts', 'utf8') + readFileSync('src/components/home/class-picker.tsx', 'utf8');
    expect(code).not.toMatch(/cookie|fetch\(|track\(/);
  });

  it('three tiles: Fă o fișă, Fișe pentru toată grupa, Jocuri pe ecran, to pages that exist, each with its picture', () => {
    const tiles = readFileSync('src/components/home/home-tiles.tsx', 'utf8');
    const hrefs = [...tiles.matchAll(/href: '(\/[^']*)'/g)].map((m) => m[1]);
    expect(hrefs).toEqual(['/generator', '/grupa', '/joaca']);
    for (const href of hrefs) expect(existsSync(`src/app${href}/page.tsx`), href).toBe(true);
    for (const title of ["title: 'Fă o fișă'", "title: 'Fișe pentru toată grupa'", "title: 'Jocuri pe ecran'"]) expect(tiles).toContain(title);
    // the heavy pages are not fetched ahead of the click
    for (const href of ['/generator', '/grupa']) expect(tiles).toMatch(new RegExp(`href: '${href}', noPrefetch: true`));
    expect(tiles).toContain("<Stack src={doorThumbSvg('grupa')} />");
    expect(tiles).toContain('<Fan srcs={fan} />');
    expect(tiles).toContain('<GameThumb slug="silabe" />');
  });

  it('what the old tiles opened is still one step away: the menu „Pentru clasă” and the footer', () => {
    const reachable = new Set<string>([...navHrefs(), ...FOOTER_LINKS]);
    for (const href of ['/saptamana', '/cum-se-scrie', EN2_PATH, '/grupa', '/generator', '/cauta']) expect(reachable.has(href), href).toBe(true);
  });

  it('the sheet pictures are static SVGs: /miniaturi/<id>/fisa.svg and semn.svg', () => {
    const route = readFileSync('src/app/miniaturi/[fisa]/fisa.svg/route.ts', 'utf8');
    expect(route).toContain('DOOR_THUMBS.map((fisa) => ({ fisa }))');
    for (const id of DOOR_THUMBS) {
      expect(doorThumbSvg(id)).toBe(`/miniaturi/${id}/fisa.svg`);
      expect(route, id).toMatch(new RegExp(`^  ${id}: \\(\\) =>`, 'm'));
    }
    const semn = readFileSync('src/app/miniaturi/[fisa]/semn.svg/route.ts', 'utf8');
    expect(semn).toContain('TILE_ART.map((fisa) => ({ fisa }))');
    for (const id of TILE_ART) {
      expect(tileArtUrl(id)).toBe(`/miniaturi/${id}/semn.svg`);
      const svg = tileArtSvg(id);
      expect(svg, id).toMatch(/^<svg preserveAspectRatio="xMidYMax meet" xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="/);
      expect(svg, id).toContain('<path ');
    }
    // the colours of the drawn pictures are the sheets' own
    expect([TILE_INK, TILE_ACCENT, TILE_PAPER]).toEqual([INK, ACCENT, PAPER]);
    // one name for the dynamic segment of /miniaturi: the cards of /cauta ([fisa]/route.ts) and the tiles share it
    expect(readdirSync('src/app/miniaturi')).toEqual(['[fisa]']);
  });

  it('the trust lines say „Gratuit acum” only while everything is open', () => {
    const trust = readFileSync('src/components/home/trust-band.tsx', 'utf8');
    expect(trust).toContain("OPEN_ACCESS ? 'Gratuit acum' : 'Prima fișă gratuită'");
    for (const text of ['După programa școlară', 'Fără cont', 'Numele copilului rămâne pe dispozitivul tău']) expect(trust, text).toContain(`text: '${text}'`);
    // „rămâne pe dispozitivul tău”: the demo sends analytics its mode and a count, never what was typed
    const engine = readFileSync('src/components/home/demo-engine.tsx', 'utf8');
    const sent = [...engine.matchAll(/track\('demo_[a-z]+', \{([^}]*)\}/g)].map((m) => m[1]);
    expect(sent).toEqual([" mode: 'copil', count: 1 "]);
    expect(readFileSync('src/components/home/home-demo.tsx', 'utf8')).toContain("e.track('demo_typed', { mode: 'copil' })");
  });

  it('the demo loads its engine only with a dynamic import, never in the page’s first load', () => {
    const demo = readFileSync('src/components/home/home-demo.tsx', 'utf8');
    expect(demo).toContain("import('./demo-engine')");
    // every static import of the demo (and of what it imports from this repo) stays light
    const HEAVY = /from '(@\/lib\/(worksheet|glyphs)\/|@\/lib\/pdf\/(generate|actions)|@\/stores\/worksheet-store|@\/lib\/access|@\/lib\/name-sheet|@\/components\/worksheet\/(worksheet-preview|pages-preview)|\.\/demo-engine)/;
    const files = ['src/components/home/home-demo.tsx', 'src/components/home/demo-samples.ts', 'src/components/worksheet/share-pdf-button.tsx', 'src/lib/share-pdf.ts', 'src/lib/name-prefill.ts', 'src/hooks/use-debounced-value.ts', 'src/lib/debounce.ts'];
    for (const f of files) {
      const code = readFileSync(f, 'utf8').replace(/^import type .*$/gm, '');
      expect(code, f).not.toMatch(HEAVY);
    }
    // analytics, the download hook and the share button come with the engine, not in the first load
    expect(demo).not.toMatch(/from '@\/(lib\/analytics|hooks\/use-download|components\/worksheet\/share-pdf-button|lib\/saved-groups)'/);
    // the PDF code of the share button is itself a dynamic import
    expect(readFileSync('src/lib/share-pdf.ts', 'utf8')).toContain("import('@/lib/pdf/generate-pdf')");
    // the input fields survive typing before hydration; the browser tests wait for data-ready
    expect(demo.match(/useTypedBeforeHydration\(/g)).toHaveLength(1);
    expect(demo).toContain('data-ready=');
  });
});

describe('main menu', () => {
  const exists = (href: string) => existsSync(`src/app${href.split('#')[0].replace(/\/$/, '')}/page.tsx`);

  it('has four stable entries, the same for everyone, and every link opens a page that exists', () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Fișe', 'Fă o fișă', 'Pentru clasă', 'Jocuri']);
    expect(NAV_ITEMS.map((i) => (i.kind === 'link' ? i.href : i.id))).toEqual(['/cauta', '/generator', 'clasa', '/joaca']);
    for (const href of navHrefs()) expect(exists(href), href).toBe(true);
    const group = NAV_ITEMS.find((i) => i.kind === 'group');
    expect(group && group.kind === 'group' && group.links.map((l) => l.href)).toEqual(['/grupa', '/saptamana', '/planificare', '/evaluare-nationala-clasa-a-2-a', '/planse', '/cum-se-scrie']);
    // no menu by role any more: the navbar reads no role
    const navbar = readFileSync('src/components/layout/navbar.tsx', 'utf8');
    expect(navbar).not.toMatch(/useRoleStore|navItemsFor|role-store/);
  });

  it('one name per page: the menu, the footer and the dashboards use PAGE_NAMES', () => {
    for (const item of NAV_ITEMS) {
      const links = item.kind === 'link' ? [item] : item.links;
      for (const l of links) if (l.href in PAGE_NAMES) expect(l.label, l.href).toBe(PAGE_NAMES[l.href as NamedPage]);
    }
    for (const href of FOOTER_LINKS) expect(exists(href), href).toBe(true);
    expect(new Set(FOOTER_LINKS).size).toBe(FOOTER_LINKS.length);
    // the dashboards name their cards with PAGE_NAMES, never with a title of their own
    for (const page of ['src/app/panou/cadru/page.tsx', 'src/app/panou/parinte/page.tsx']) {
      const src = readFileSync(page, 'utf8');
      for (const m of src.matchAll(/<DashCard[^>]*href="([^"]+)"[^>]*title=(\{[^}]+\}|"[^"]*")/g)) {
        if (m[1] in PAGE_NAMES) expect(m[2], `${page} ${m[1]}`).toBe(`{N['${m[1]}']}`);
      }
    }
    // the search tools carry the same names
    for (const t of TOOLS) if (t.href in PAGE_NAMES) expect(t.title, t.href).toBe(PAGE_NAMES[t.href as NamedPage]);
  });

  it('one library: the footer is short, the other pages that list sheets are in no menu and one step from „Fișe”', () => {
    // six pages by name, then „Confidențialitate” and „Termeni”: eight links
    expect(FOOTER_LINKS).toEqual(['/cauta', '/generator', '/joaca', '/planificare', '/evaluare-nationala-clasa-a-2-a', '/preturi']);
    const footer = readFileSync('src/components/layout/footer.tsx', 'utf8');
    expect(footer.match(/<Link\b/g)).toHaveLength(3);
    // the other catalogue pages: not in the menu, not in the footer, on the last line of the library and in the sitemap
    const listings = ['/fise-de-lucru', '/capitole', '/programa', '/fise', '/caiete'];
    for (const href of listings) {
      expect(navHrefs(), href).not.toContain(href);
      expect(FOOTER_LINKS as string[], href).not.toContain(href);
      expect(LIBRARY_MORE as string[], href).toContain(href);
      expect(sitemap().some((e) => e.url.endsWith(href)), href).toBe(true);
    }
    for (const href of LIBRARY_MORE) expect(exists(href), href).toBe(true);
    const library = readFileSync('src/app/cauta/page.tsx', 'utf8');
    expect(library).toContain('LIBRARY_MORE.map(');
    expect(library).toContain('Alte moduri de a răsfoi');
    expect(library).toContain('`${SEASON_ROOT}/${season.id}`');
    // no page of the site is left without a way to it: the menu, the footer, the library's last line (the dashboards open from the home page)
    const reachable = new Set<string>([...navHrefs(), ...FOOTER_LINKS, ...LIBRARY_MORE]);
    // /din-poza is in the menu only while it is switched on (NEXT_PUBLIC_DIN_POZA), off in these tests
    const elsewhere = ['/panou/cadru', '/panou/parinte', '/advent', '/din-poza'];
    for (const href of Object.keys(PAGE_NAMES)) if (!elsewhere.includes(href)) expect(reachable.has(href), href).toBe(true);
    // each of them shows the way back on its first screen, with its own filter on
    const back: [string, string][] = [
      ['src/app/fise/page.tsx', '<LibraryLink filters={{ free: true }}'],
      ['src/app/fise-de-lucru/page.tsx', '<LibraryLink '],
      ['src/app/fise-de-lucru/[clasa]/page.tsx', '{ level: c.cls.level }'],
      ['src/app/capitole/page.tsx', '<LibraryLink '],
      ['src/app/programa/page.tsx', '<LibraryLink '],
      ['src/app/programa/[clasa]/page.tsx', '{ level: c.level }'],
      ['src/app/caiete/page.tsx', '<LibraryLink '],
      ['src/app/fise-de-sezon/[sezon]/page.tsx', '<LibraryLink filters={{ season: season.id }}'],
    ];
    for (const [file, text] of back) expect(readFileSync(file, 'utf8'), file).toContain(text);
    expect(readFileSync('src/components/search/library-link.tsx', 'utf8')).toContain('Vezi toate fișele, cu filtre');
  });

  it('the animations are in the menu and on the parent’s dashboard', () => {
    expect(navHrefs()).toContain('/cum-se-scrie');
    expect(readFileSync('src/app/panou/parinte/page.tsx', 'utf8')).toContain('href="/cum-se-scrie"');
  });

  it('„Temă pentru părinți” is hidden everywhere while it is switched off', () => {
    expect(HOMEWORK_ENABLED).toBe(false);
    expect(navHrefs()).not.toContain('/#tema');
    expect(readFileSync('src/components/home/home-page.tsx', 'utf8')).toMatch(/HOMEWORK_ENABLED \? \{ id: 'tema'/);
    expect(readFileSync('src/components/homework/homework-dialog.tsx', 'utf8')).toMatch(/if \(!HOMEWORK_ENABLED\) return null;/);
    expect(readFileSync('src/app/tema/[token]/page.tsx', 'utf8')).toMatch(/if \(!homeworkEnabled\(\)\) notFound\(\);/);
  });

  it('keeps the owner’s KDP tool out of the menu, the footer and the sitemap, and not indexed', () => {
    expect(navHrefs()).not.toContain('/book');
    expect(FOOTER_LINKS as string[]).not.toContain('/book');
    expect(readFileSync('src/components/layout/footer.tsx', 'utf8')).not.toContain('href="/book"');
    expect(sitemap().some((e) => e.url.endsWith('/book'))).toBe(false);
    expect(ROUTE_META['/book'].noindex).toBe(true);
  });
});

describe('dashboards', () => {
  const exists = (href: string) => existsSync(`src/app${href.split('#')[0].replace(/\/$/, '')}/page.tsx`);

  it('a parent’s dashboard never names the school paperwork', () => {
    const SCHOOL_WORDS = /competen|planific|program/i;
    for (const page of ['src/app/panou/parinte/page.tsx', 'src/app/panou/parinte/layout.tsx']) {
      // (the text shown to the visitor: comments left out)
      const text = readFileSync(page, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      expect(text, page).not.toMatch(SCHOOL_WORDS);
    }
    expect(`${ROUTE_META['/panou/parinte'].title} ${ROUTE_META['/panou/parinte'].description}`).not.toMatch(SCHOOL_WORDS);
  });

  it('each dashboard offers the other role (the menu does not change by role)', () => {
    expect(readFileSync('src/app/panou/cadru/page.tsx', 'utf8')).toContain('<OtherRoleLink to="parinte" />');
    expect(readFileSync('src/app/panou/parinte/page.tsx', 'utf8')).toContain('<OtherRoleLink to="cadru" />');
  });

  it('the dashboards exist, are not indexed and have their own titles', () => {
    for (const path of ['/panou/cadru', '/panou/parinte'] as const) {
      expect(exists(path), path).toBe(true);
      expect(ROUTE_META[path].noindex).toBe(true);
    }
    expect(readFileSync('src/app/sitemap.ts', 'utf8')).not.toContain('/panou');
  });

  it('the class a parent chooses leads to a page of sheets that exists', () => {
    const paths = LANDING_CLASSES.map((c) => c.path);
    for (const s of CHILD_STAGES) expect(paths, s.id).toContain(STAGE_TOPICS[s.level].href);
  });

  it('links to the heavy routes are not fetched ahead of the click', () => {
    expect([...HEAVY_ROUTES].sort()).toEqual(['/advent', '/book', '/generator', '/grupa']);
    for (const href of HEAVY_ROUTES) expect(linkPrefetch(href)).toBe(false);
    expect(linkPrefetch('/generator?fisa=x')).toBe(false);
    expect(linkPrefetch('/nume')).toBeUndefined();
    // the dashboards and the home page cards go through linkPrefetch or say prefetch={false} themselves
    const teacher = readFileSync('src/app/panou/cadru/page.tsx', 'utf8');
    for (const m of teacher.matchAll(/<Link href="(\/(?:generator|grupa|book|advent))"([^>]*)>/g)) expect(m[2], m[1]).toContain('prefetch={false}');
  });

  it('links to /preturi (revalidated hourly) are not fetched ahead of the click', () => {
    expect([...NO_PREFETCH_ROUTES]).toEqual(['/preturi']);
    expect(linkPrefetch('/preturi')).toBe(false);
    expect(linkPrefetch('/preturi?plata=anulata')).toBe(false);
    for (const file of ['src/components/planning/planning-tool.tsx', 'src/components/worksheet/paywall-modal.tsx', 'src/components/worksheet/locked-notice.tsx', 'src/components/layout/navbar.tsx', 'src/app/panou/cadru/page.tsx', 'src/app/cont/page.tsx']) {
      for (const m of readFileSync(file, 'utf8').matchAll(/<Link href="\/preturi"([^>]*)>/g)) expect(m[1], file).toContain('prefetch={false}');
    }
  });

  it('the dashboards, the menu and the home page cards do not import the sheet engine', () => {
    const files = ['src/app/panou/cadru/page.tsx', 'src/app/panou/parinte/page.tsx', 'src/components/dashboard/dash-card.tsx', 'src/components/dashboard/other-role-link.tsx', 'src/lib/features.ts', 'src/lib/catalog/tools.ts', 'src/lib/en2-page.ts', 'src/components/home/home-tiles.tsx', 'src/components/home/class-picker.tsx', 'src/lib/home-class.ts', 'src/components/home/dashboard-links.tsx', 'src/components/layout/navbar.tsx', 'src/components/layout/nav-items.ts', 'src/stores/role-store.ts', 'src/lib/role-links.ts', 'src/lib/advent-season.ts'];
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/from '@\/lib\/(worksheet|glyphs|pdf)\//);
  });
});
