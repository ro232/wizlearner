import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';

const PAGES = ['/', '/evaluare-nationala-clasa-a-2-a', '/panou/cadru', '/panou/parinte', '/generator', '/caiete', '/nume', '/grupa', '/saptamana', '/cum-se-scrie', '/cum-se-scrie/a', '/book', '/fise', '/fise/litera-m', '/fise/litera-m-de-mana', '/cauta', '/fise-de-sezon/craciun', '/preturi', '/cont', '/auth/login', '/confidentialitate', '/termeni'];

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

// The same five entries for everyone; „Pentru clasă” opens the class tools.
const TOP = ['Fă o fișă', 'Fișe gata făcute', 'Cum se scriu literele', 'Jocuri pe ecran'];
const CLASS_TOOLS = ['Fișe pentru grupă cu nume', 'Litera săptămânii', 'Planificare', 'Evaluarea Națională II', 'Planșe și diplome'];

test('menu reaches every tool', async ({ page }) => {
  await page.goto('/');
  const phone = (page.viewportSize()?.width ?? 1000) < 1024;
  const nav = page.getByRole('navigation', { name: 'Navigare principală' });
  const link = (name: string) => nav.getByRole('link', { name: new RegExp(`^${name}`) }).first();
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
  await expect(page.getByRole('group', { name: 'Clasa' }).getByRole('button')).toHaveText(['Grădiniță', 'Pregătitoare', 'Clasa I', 'Clasa a II-a']);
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
    for (const path of ['/', '/evaluare-nationala-clasa-a-2-a', '/panou/cadru', '/panou/parinte', '/generator', '/caiete', '/nume', '/grupa', '/planse', '/programa', '/planificare', '/saptamana', '/cum-se-scrie', '/cum-se-scrie/a', '/book', '/fise', '/cauta', '/fise-de-sezon/craciun', '/preturi', '/cont']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(extra, `${path} at ${width}px scrolls sideways`).toBeLessThanOrEqual(1);
    }
  }
});
