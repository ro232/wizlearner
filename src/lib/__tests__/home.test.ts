import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { landingPage } from '@/lib/seo/landing';
import { POPULAR_SHEETS, sheetPage, sheetSvg } from '@/components/home/home-sheets';
import { firstShownLetter, howToHref, lessonHref, lettersText } from '@/components/home/home-week';
import { homeWeekData } from '@/components/home/home-week-data';
import { DOOR_THUMBS, doorThumbSvg } from '@/components/home/door-thumbs';
import { TILE_ART, tileArtSvg as tileArtUrl } from '@/components/home/tile-art-ids';
import { tileArtSvg, INK as TILE_INK, ACCENT as TILE_ACCENT, PAPER as TILE_PAPER } from '@/lib/tile-art';
import { ACCENT, INK, PAPER } from '@/lib/worksheet/rows';
import { itemConfig, itemHref, parseItemParam } from '@/lib/catalog/item-link';
import { isSchoolLevel, type SchoolLevel } from '@/lib/curriculum/sheet';
import { sanitizeConfig } from '@/stores/sanitize-config';
import { SCHOOL_YEAR, SCHOOL_YEAR_CLASA_I, WEEKS_IN_YEAR, weekLabel, weekOfSchoolYear } from '@/lib/calendar';
import { weekLetterHref } from '@/lib/curriculum/week-sheets';
import { howToBySlug } from '@/lib/letters/slugs';
import { NAV_ITEMS, PAGE_NAMES, navHrefs, type NamedPage } from '@/components/layout/nav-items';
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

  it('has one h1, the eight tiles first, then (variant a) the name demo, and loads no sheet engine', () => {
    expect(home()).toContain('<HomePage variant="a" />');
    expect(readFileSync('src/app/acasa-b/page.tsx', 'utf8')).toContain('<HomePage variant="b" />');
    // /?v=b is the second variant, by a rewrite: both stay static pages, the second one never indexed
    expect(readFileSync('next.config.mjs', 'utf8')).toContain("{ source: '/', has: [{ type: 'query', key: 'v', value: 'b' }], destination: '/acasa-b' }");
    expect(readFileSync('src/app/acasa-b/page.tsx', 'utf8')).toContain('robots: { index: false, follow: true }');
    const src = readFileSync('src/components/home/home-page.tsx', 'utf8');
    expect(src.match(/<h1[\s>]/g)).toHaveLength(1);
    const order = ['<Top variant={variant} />', "{variant === 'a' && <NameDemo />}", '<AdventBanner />', '<HowItWorks />', '<PopularSheets />'].map((t) => src.indexOf(t));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(src).toContain('href="/cauta"');
    // the first tile of variant „a” is an anchor to the demo's section, which puts the cursor in the field
    const launcher = readFileSync('src/components/home/launcher.tsx', 'utf8');
    expect(launcher).toContain("href: '#fisa-cu-numele', scrollTo: 'fisa-cu-numele'");
    expect(src).toContain('<section id="fisa-cu-numele"');
    expect(readFileSync('src/components/home/scroll-tile.tsx', 'utf8')).toContain('field?.focus({ preventScroll: true })');
    // the dashboards stay one click away, and a click still remembers the role
    const links = readFileSync('src/components/home/dashboard-links.tsx', 'utf8');
    expect(links).toContain('data-role-card={l.role}');
    expect(links).toContain('setRole(l.role)');
    expect(src).toContain('<DashboardLinks ');
    const light = [
      'src/app/page.tsx',
      'src/app/acasa-b/page.tsx',
      'src/components/home/home-page.tsx',
      'src/components/home/launcher.tsx',
      'src/components/home/tile-art-ids.ts',
      'src/components/home/week-tile.tsx',
      'src/components/home/scroll-tile.tsx',
      'src/components/home/name-row.tsx',
      'src/components/home/home-sheets.ts',
      'src/components/home/advent-banner.tsx',
      'src/components/home/dashboard-links.tsx',
      'src/components/home/door-thumbs.ts',
      'src/components/home/trust-band.tsx',
      'src/components/home/home-week.ts',
      'src/components/home/use-school-week.ts',
    ];
    for (const f of light) {
      const code = readFileSync(f, 'utf8').replace(/^import type .*$/gm, '');
      expect(code, f).not.toMatch(/from '@\/(lib\/(worksheet|glyphs|pdf|tile-art)|components\/worksheet)\//);
      expect(code, f).not.toMatch(/from '@\/lib\/tile-art'/);
    }
  });

  it('the tiles open pages that exist, each with a picture drawn by the sheet engine', () => {
    const launcher = readFileSync('src/components/home/launcher.tsx', 'utf8');
    const hrefs = [...launcher.matchAll(/href: '(\/[^']*)'/g)].map((m) => m[1]);
    expect(new Set(hrefs.map((h) => h.split('?')[0]))).toEqual(new Set(['/fise-de-lucru', '/cauta', '/planificare', '/grupa', '/generator', '/saptamana', '/cum-se-scrie']));
    for (const href of hrefs) expect(existsSync(`src/app${href.split('?')[0]}/page.tsx`), href).toBe(true);
    expect(launcher).toContain('href: EN2_PATH');
    // „Litere”, „Cifre și matematică”: the generator opens on a real sheet of that kind (the links of /cauta)
    const opened = hrefs.filter((h) => h.startsWith('/generator?'));
    expect(opened).toHaveLength(2);
    for (const href of opened) {
      const params = new URLSearchParams(href.split('?')[1]);
      const ref = parseItemParam(params.get('item'));
      const level = params.get('clasa');
      expect(ref, href).not.toBeNull();
      expect(isSchoolLevel(level), href).toBe(true);
      expect(itemHref(ref!, level as SchoolLevel), href).toBe(href.replace(':', '%3A'));
      expect(sanitizeConfig(itemConfig(ref!, level as SchoolLevel)).selectedItems, href).toHaveLength(1);
    }
    expect(opened.map((h) => parseItemParam(new URLSearchParams(h.split('?')[1]).get('item'))?.category)).toEqual(['letters', 'numbers']);
    // the pictures: real sheets (static SVGs) and big letters drawn by the renderer of the sheets
    expect(launcher).toContain('<Sheet src="/nume/fisa.svg" />');
    expect(launcher).toContain("<Stack src={doorThumbSvg('grupa')} />");
    expect(launcher).toContain("<Sheet src={doorThumbSvg('evaluare')} />");
    const route = readFileSync('src/app/miniaturi/[fisa]/semn.svg/route.ts', 'utf8');
    expect(route).toContain('TILE_ART.map((fisa) => ({ fisa }))');
    for (const id of TILE_ART) {
      expect(tileArtUrl(id)).toBe(`/miniaturi/${id}/semn.svg`);
      expect(launcher, id).toContain(`<Glyphs id="${id}" />`);
      const svg = tileArtSvg(id);
      expect(svg, id).toMatch(/^<svg preserveAspectRatio="xMidYMax meet" xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="/);
      expect(svg, id).toContain('<path ');
    }
    // the colours of the drawn tiles are the sheets' own
    expect([TILE_INK, TILE_ACCENT, TILE_PAPER]).toEqual([INK, ACCENT, PAPER]);
    // „Toate fișele” says the same count as every other page (rounded down, catalog/count.ts)
    expect(launcher).toContain('const all = sheetCountText();');
  });

  it('variant „b”: the name row loads the sheet engine only with a dynamic import and sends no name to analytics', () => {
    const row = readFileSync('src/components/home/name-row.tsx', 'utf8');
    expect(row).toContain("import('./demo-engine')");
    expect(row).not.toMatch(/^import .*demo-engine/m);
    for (const m of row.matchAll(/track\('demo_[a-z]+', \{([^}]*)\}/g)) expect(m[1]).toMatch(/^ mode: 'copil'(, count: 1)? $/);
    expect(row.match(/track\(/g)).toHaveLength(2);
    expect(row).toContain('useTypedBeforeHydration(fieldRef, setName)');
    // „Mai multe opțiuni” carries the name in the fragment, like the demo
    expect(row).toContain('namePrefillHref(name)');
  });

  it('the four doors open pages that exist, each with a real sheet as its picture', () => {
    const doors = readFileSync('src/components/home/task-doors.tsx', 'utf8');
    const hrefs = [...doors.matchAll(/href: (?:'([^']+)'|EN2_PATH)/g)].map((m) => m[1] ?? '/evaluare-nationala-clasa-a-2-a');
    expect(hrefs).toEqual(['/nume', '/grupa', '/saptamana', '/evaluare-nationala-clasa-a-2-a']);
    for (const href of hrefs) expect(existsSync(`src/app${href}/page.tsx`), href).toBe(true);
    expect(doors).toContain("title: 'Test pentru Evaluarea Națională, clasa a II-a'");
    // the pictures: /nume/fisa.svg (the hero's) and one static SVG per other door
    expect(existsSync('src/app/nume/fisa.svg/route.ts')).toBe(true);
    const route = readFileSync('src/app/miniaturi/[fisa]/fisa.svg/route.ts', 'utf8');
    for (const id of DOOR_THUMBS) {
      expect(doorThumbSvg(id)).toBe(`/miniaturi/${id}/fisa.svg`);
      expect(doors, id).toContain(`doorThumbSvg('${id}')`);
      expect(route, id).toMatch(new RegExp(`^  ${id}: \\(\\) =>`, 'm'));
    }
  });

  it('this week at school: the letters of both plans, with the addresses /saptamana uses', () => {
    const data = homeWeekData();
    expect(data.total).toBe(WEEKS_IN_YEAR);
    expect(data.weeks).toHaveLength(WEEKS_IN_YEAR);
    data.weeks.forEach((w, i) => {
      expect(w.label).toBe(weekLabel(i + 1));
      expect(w.first).toBe(SCHOOL_YEAR[i].first);
      expect(w.CP).toEqual(SCHOOL_YEAR[i].letters);
      expect(w.I).toEqual(SCHOOL_YEAR_CLASA_I[i].letters);
      for (const plan of ['CP', 'I'] as const) {
        for (const l of w[plan]) expect(lessonHref(data.lessonBase[plan], l), `${plan} ${l}`).toBe(weekLetterHref('lectia-literei', plan, [l]));
        // „Vezi cum se scrie”: the page of the week's first letter, or the list when the week has letter groups only
        const href = howToHref(w[plan]);
        const shown = firstShownLetter(w[plan]);
        if (shown) expect(howToBySlug(href.replace('/cum-se-scrie/', ''))?.char, href).toBe(shown);
        else expect(href).toBe('/cum-se-scrie');
      }
    });
    // 7 December 2026 is in week 13: Â and B at clasa pregătitoare, J and V at clasa I
    const week = weekOfSchoolYear(new Date(2026, 11, 7))!;
    expect(week).toBe(13);
    expect(lettersText(data.weeks[week - 1].CP)).toBe('Â și B');
    expect(lettersText(data.weeks[week - 1].I)).toBe('J și V');
    expect(howToHref(data.weeks[week - 1].CP)).toBe('/cum-se-scrie/a-circumflex');
    expect(lettersText(['T', 'ce', 'ci'])).toBe('T, ce și ci');
    expect(lettersText([])).toBe('');
  });

  it('the calendar and the letter animation are not in the page’s first load', () => {
    // the calendar: a dynamic import, after the page is up
    const hook = readFileSync('src/components/home/use-school-week.ts', 'utf8');
    expect(hook).toContain("import('@/lib/calendar')");
    for (const f of ['src/components/home/week-tile.tsx', 'src/components/home/week-now.tsx', 'src/components/home/letter-show.tsx', 'src/components/home/home-week.ts', 'src/components/home/use-school-week.ts']) {
      const code = readFileSync(f, 'utf8').replace(/^import type .*$/gm, '');
      expect(code, f).not.toMatch(/from '@\/lib\/(calendar|planning\/|curriculum\/)/);
    }
    // the animation: next/dynamic without server rendering, mounted when the section comes near the screen
    const letter = readFileSync('src/components/home/letter-show.tsx', 'utf8');
    expect(letter).toContain("dynamic(() => import('@/components/letters/letter-animation')");
    expect(letter).toContain('{ ssr: false }');
    expect(letter).not.toMatch(/^import .*letter-animation/m);
    expect(letter).toContain('IntersectionObserver');
  });

  it('the trust lines say „Gratuit acum” only while everything is open', () => {
    const trust = readFileSync('src/components/home/trust-band.tsx', 'utf8');
    expect(trust).toContain("OPEN_ACCESS ? 'Gratuit acum' : 'Prima fișă gratuită'");
    for (const text of ['După programa școlară', 'Fără cont', 'Numele copilului rămâne pe dispozitivul tău']) expect(trust, text).toContain(`text: '${text}'`);
    // „rămâne pe dispozitivul tău”: the demo sends analytics its mode and a count, never what was typed
    const engine = readFileSync('src/components/home/demo-engine.tsx', 'utf8');
    for (const m of engine.matchAll(/track\('demo_[a-z]+', \{([^}]*)\}/g)) expect(m[1]).toMatch(/^ mode: '(copil|grupa)', count(: 1)? $/);
    expect(readFileSync('src/components/home/home-demo.tsx', 'utf8')).toContain("e.track('demo_typed', { mode })");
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
    expect(demo.match(/useTypedBeforeHydration\(/g)).toHaveLength(2);
    expect(demo).toContain('data-ready=');
    // links to the heavy routes are not fetched ahead of the click
    expect(demo).toMatch(/<Link href="\/grupa" prefetch=\{false\}/);
  });
});

describe('main menu', () => {
  const exists = (href: string) => existsSync(`src/app${href.split('#')[0].replace(/\/$/, '')}/page.tsx`);

  it('has four stable entries, the same for everyone, and every link opens a page that exists', () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Fă o fișă', 'Fișe gata făcute', 'Pentru clasă', 'Cum se scriu literele']);
    for (const href of navHrefs()) expect(exists(href), href).toBe(true);
    const group = NAV_ITEMS.find((i) => i.kind === 'group');
    expect(group && group.kind === 'group' && group.links.map((l) => l.href)).toEqual(['/grupa', '/saptamana', '/planificare', '/evaluare-nationala-clasa-a-2-a', '/planse']);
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
    for (const href of navHrefs()) expect(FOOTER_LINKS as string[], href).toContain(href);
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

  it('the animations are in the menu and on the parent’s dashboard', () => {
    expect(navHrefs()).toContain('/cum-se-scrie');
    expect(readFileSync('src/app/panou/parinte/page.tsx', 'utf8')).toContain('href="/cum-se-scrie"');
  });

  it('„Temă pentru părinți” is hidden everywhere while it is switched off', () => {
    expect(HOMEWORK_ENABLED).toBe(false);
    expect(navHrefs()).not.toContain('/#tema');
    expect(readFileSync('src/components/home/home-page.tsx', 'utf8')).toMatch(/HOMEWORK_ENABLED\s*\?\s*\{ id: 'tema'/);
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
    const files = ['src/app/panou/cadru/page.tsx', 'src/app/panou/parinte/page.tsx', 'src/components/dashboard/dash-card.tsx', 'src/components/dashboard/other-role-link.tsx', 'src/lib/features.ts', 'src/lib/catalog/tools.ts', 'src/lib/en2-page.ts', 'src/components/home/task-doors.tsx', 'src/components/home/dashboard-links.tsx', 'src/components/layout/navbar.tsx', 'src/components/layout/nav-items.ts', 'src/stores/role-store.ts', 'src/lib/role-links.ts', 'src/lib/advent-season.ts'];
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/from '@\/lib\/(worksheet|glyphs|pdf)\//);
  });
});
