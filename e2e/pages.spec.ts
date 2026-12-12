import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';

const PAGES = ['/', '/evaluare-nationala-clasa-a-2-a', '/panou/cadru', '/panou/parinte', '/generator', '/caiete', '/nume', '/grupa', '/saptamana', '/cum-se-scrie', '/cum-se-scrie/a', '/book', '/fise', '/fise/litera-m', '/fise/litera-m-de-mana', '/cauta', '/capitole', '/fise-de-sezon/craciun', '/preturi', '/cont', '/auth/login', '/confidentialitate', '/termeni'];

for (const path of PAGES) {
  test(`${path} opens cleanly`, async ({ page }) => {
    const errors = watchErrors(page);
    const res = await page.goto(path, { waitUntil: 'networkidle' });
    expect(res?.status(), 'status').toBeLessThan(400);
    await expect(page.locator('h1').first()).toBeAttached();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
}

test('an unknown page answers 404', async ({ page }) => {
  const res = await page.goto('/nu-exista-asa-ceva');
  expect(res?.status()).toBe(404);
});

// The same four entries for everyone; „Pentru clasă” opens the class tools.
const TOP = ['Fișe', 'Fă o fișă', 'Jocuri'];
const CLASS_TOOLS = ['Fișe pentru grupă cu nume', 'Litera săptămânii', 'Planificare', 'Evaluarea Națională II', 'Planșe și diplome', 'Cum se scriu literele'];

test('menu reaches every tool', async ({ page }) => {
  await page.goto('/');
  const phone = (page.viewportSize()?.width ?? 1000) < 1024;
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  const link = (name: string) => nav.getByRole('link', { name: new RegExp(`^${name}$|^${name}\\s`) }).first();
  if (phone) {
    await page.getByRole('button', { name: 'Deschide meniul' }).click();
    for (const name of [...TOP, ...CLASS_TOOLS, 'Prețuri']) await expect(link(name), name).toBeVisible();
    await expect(page.locator('#mobile-menu').getByRole('heading', { name: 'Pentru clasă' })).toBeVisible();
    // „Temă pentru părinți” is switched off until it works
    await expect(nav.getByRole('link', { name: /Temă pentru părinți/ })).toHaveCount(0);
    return;
  }
  for (const name of TOP) await expect(link(name), name).toBeVisible();
  const button = nav.getByRole('button', { name: 'Pentru clasă' });
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  for (const name of CLASS_TOOLS) await expect(link(name), name).toBeVisible();
  await expect(nav.getByRole('link', { name: /Temă pentru părinți/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

test('a menu group works with the keyboard alone', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1000) < 1024, 'the groups open as buttons on a computer screen');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Pentru clasă' });
  await button.focus();
  await page.keyboard.press('ArrowDown');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('[data-nav-item]').filter({ hasText: /^Fișe pentru grupă cu nume/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-nav-item]').filter({ hasText: /^Planificare/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/planificare$/);
  await expect(page.getByRole('button', { name: 'Pentru clasă' })).toHaveAttribute('aria-expanded', 'false');
});

test('the KDP notebook is in no menu, but still opens, not indexed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Caiet KDP' })).toHaveCount(0);
  // the short footer: six pages and the two legal ones (the other catalogue pages are on the last line of „Fișe”)
  const footer = page.getByRole('navigation', { name: 'Paginile site-ului' }).getByRole('link');
  await expect(footer.filter({ hasNotText: /Scrie-ne/ })).toHaveText(['Fișe', 'Fă o fișă', 'Jocuri', 'Planificare', 'Evaluarea Națională II', 'Prețuri', 'Confidențialitate', 'Termeni']);
  await expect(page.getByRole('navigation', { name: 'Navigare principală' }).getByRole('link', { name: 'Caiet KDP' })).toHaveCount(0);
  const res = await page.goto('/book');
  expect(res?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('„Temă pentru părinți” is switched off: no section, no link page, no API', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#tema')).toHaveCount(0);
  await expect(page.getByText(/trimiți fișa ca temă/)).toHaveCount(0);
  expect((await page.goto('/tema/1.abc.def'))?.status()).toBe(404);
  expect((await page.request.post('/api/tema', { data: {} })).status()).toBe(404);
});

test('Evaluarea Națională II: three tests, each one click from the generator with its barem', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/evaluare-nationala-clasa-a-2-a', { waitUntil: 'networkidle' });
  await expect(page.locator('h1')).toContainText('Evaluarea Națională');
  const cards = page.locator('[data-en2-test]');
  await expect(cards).toHaveCount(3);
  for (const id of ['test-en2-scris', 'test-en2-citit', 'test-en2-matematica']) {
    await expect(page.locator(`[data-en2-test="${id}"]`).getByRole('link', { name: /^Descarcă testul/ })).toHaveAttribute('href', `/generator?fisa=${id}&clasa=II`);
  }
  await expect(page.getByText(/neoficiale/i).first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('the search finds the tools: „cum se scrie m” leads to the animation', async ({ page }) => {
  await page.goto('/cauta?q=cum%20se%20scrie%20m');
  await page.locator('[data-search-ready]').waitFor();
  const tool = page.locator('[data-tool-result="cum-se-scrie:m"]');
  await expect(tool).toBeVisible();
  await expect(tool).toHaveAttribute('href', '/cum-se-scrie/m');
  // clasa a III-a and a IV-a are „în lucru”: no chip
  await expect(page.getByRole('group', { name: 'Clasă' }).getByRole('button')).toHaveText(['Grădiniță', 'Pregătitoare', 'Clasa I', 'Clasa a II-a']);
});

// The search in the header on a computer: a box on a wide screen, a magnifier that opens it between 1024 and 1280 px.
test('the header search on a computer leads to the results, each opening its sheet in the generator', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1000) < 1024, 'on a phone or a tablet the magnifier links to /cauta and the menu has the box');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  const wide = (page.viewportSize()?.width ?? 0) >= 1280;
  if (!wide) {
    const button = nav.getByRole('button', { name: 'Caută în fișe' });
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
  }
  const box = nav.getByRole('searchbox', { name: 'Caută în fișe' });
  await expect(box).toBeVisible();
  if (!wide) await expect(box).toBeFocused();
  expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await box.fill('litrul');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/cauta\?q=litrul$/);
  await page.locator('[data-search-ready]').waitFor();
  // the list: „Litrul” is one row, a chip for each of its sheets; the chip turns its sheet on
  const card = page.locator('[data-row]').filter({ has: page.locator('[data-member="games:litru:1"]') });
  await expect(card).toBeVisible();
  await card.locator('[data-member="games:litru:1"]').click();
  await expect(card).toHaveAttribute('data-result', 'games:litru:1');
  await expect(card.locator('[data-action="personalizeaza"]')).toHaveAttribute('href', '/generator?item=games%3Alitru%3A1&clasa=I');
  // on /cauta itself the page's own box is the only one
  await expect(nav.getByRole('searchbox')).toHaveCount(0);
});

test('the header keeps one line from 1024 to 1440 px: every menu entry and the search fit', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc-chrome', 'one browser is enough: this checks the layout');
  for (const width of [1024, 1100, 1180, 1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navigare principală' });
    const bar = (await nav.boundingBox())!;
    expect(bar.height, `${width}px`).toBeLessThanOrEqual(70);
    const boxes = [];
    for (const name of [...TOP.map((t) => new RegExp(`^${t}$`)), /^Pentru clasă/]) {
      const item = nav.getByRole(/Pentru/.test(String(name)) ? 'button' : 'link', { name }).first();
      await expect(item, `${name} at ${width}px`).toBeVisible();
      boxes.push((await item.boundingBox())!);
    }
    boxes.push((await page.locator('[data-header-search]').boundingBox())!);
    for (const b of boxes) expect(b.y + b.height, `${width}px`).toBeLessThanOrEqual(bar.y + bar.height);
    // the row of the header does not overflow its own width (the header is at most 1120 px wide)
    expect(await nav.locator(':scope > div').evaluate((d) => d.scrollWidth - d.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
    // nothing on top of anything else
    const sorted = boxes.sort((a, b) => a.x - b.x);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].x, `${width}px`).toBeGreaterThanOrEqual(sorted[i - 1].x + sorted[i - 1].width - 1);
    await expectNoSidewaysScroll(page);
  }
});

// „Toate capitolele”: every chapter, by subject and class, with its number of sheets; a chapter opens on its sheets.
test('/capitole: the chapters by subject and class; a chapter opens on its sheets, each one in the generator', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/capitole');
  await expect(page.locator('h1')).toHaveText('Toate capitolele');
  for (const id of ['romana', 'matematica', 'mediu']) await expect(page.locator(`[data-subject="${id}"]`)).toBeAttached();
  const chapter = page.locator('#matematica-I [data-chapter="Măsurări: lungime, masă, capacitate"]');
  const n = Number(await chapter.getAttribute('data-count'));
  expect(n).toBeGreaterThanOrEqual(4);
  await chapter.locator('summary').click();
  // at most six sheets in place; a longer chapter ends with all its sheets in the library
  const links = chapter.locator('details a:not([data-chapter-all]):not([data-chapter-page])');
  await expect(chapter.locator('[data-chapter-page]')).toHaveAttribute('href', '/capitole/clasa-1/masurari-lungime-masa-capacitate');
  await expect(links).toHaveCount(Math.min(n, 6));
  if (n > 6) await expect(chapter.locator('[data-chapter-all]')).toHaveAttribute('href', '/cauta?clasa=I&materie=matematica&capitol=masurari-lungime-masa-capacitate');
  await expect(links.first()).toHaveAttribute('href', /^\/generator\?(item|fisa)=.+&clasa=I$/);
  expect((await chapter.locator('summary').boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // the planets: clasa a II-a only
  await expect(page.locator('#mediu-II details a', { hasText: 'Planetele sistemului solar' })).toHaveCount(1);
  for (const c of ['presc', 'CP', 'I']) await expect(page.locator(`#mediu-${c} details a`, { hasText: 'Planetele sistemului solar' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('/preturi tells the plans and the decided prices', async ({ page }) => {
  await page.goto('/preturi');
  await expect(page.getByText('29 lei/lună').first()).toBeVisible();
  await expect(page.getByText('129 lei/an').first()).toBeVisible();
  await expect(page.getByText(/clasa a IV-a/)).toHaveCount(0);
});

test('no page scrolls sideways at any common width', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc-chrome', 'one browser is enough: this checks the layout, not the engine');
  test.slow();
  for (const width of [320, 360, 390, 768, 810, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/evaluare-nationala-clasa-a-2-a', '/panou/cadru', '/panou/parinte', '/generator', '/caiete', '/nume', '/grupa', '/planse', '/programa', '/planificare', '/saptamana', '/cum-se-scrie', '/cum-se-scrie/a', '/book', '/fise', '/cauta', '/capitole', '/fise-de-sezon/craciun', '/preturi', '/cont']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(extra, `${path} at ${width}px scrolls sideways`).toBeLessThanOrEqual(1);
    }
  }
});
