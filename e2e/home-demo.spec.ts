import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, watchErrors } from './helpers';

/**
 * The home page's instant demo: a name typed → the real sheet next to it → the PDF. Then the same
 * for a whole group. The demo's engine is loaded on demand; `data-ready` says it is there.
 */
const demo = (page: Page) => page.locator('[data-home-demo]');

/** The live preview's canvas, as an image (to see it change). */
const sheetPixels = (page: Page) => page.locator('[data-demo-preview] canvas').first().evaluate((c: HTMLCanvasElement) => c.toDataURL());

test.describe('home demo', () => {
  test('a name typed shows its sheet at once, and the PDF downloads', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    // one headline, and the demo right after it: never an empty box
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Maria');
    const field = page.getByLabel('Numele copilului');
    await expect(field).toBeVisible();
    // on a phone the field is on the first screen and big enough to tap
    const box = await field.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);

    await field.click();
    await expect(demo(page)).toHaveAttribute('data-ready', '');
    await expect(page.locator('[data-demo-preview] canvas').first()).toBeVisible();
    const before = await sheetPixels(page);
    await field.fill('Ștefan');
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Pagina 1');
    await expect.poll(() => sheetPixels(page), { timeout: 5_000 }).not.toBe(before);

    const download = await expectPdfDownload(page, () => demo(page).locator('[data-demo-download]').click());
    expect(download.suggestedFilename()).toMatch(/Stefan/);
    // „Mai multe opțiuni →” carries the name to /nume, in the fragment only
    await expect(demo(page).locator('[data-demo-more]')).toHaveAttribute('href', '/nume#nume=%C8%98tefan');
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('„Mai multe opțiuni” opens /nume with the name filled in and a clean address', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByLabel('Numele copilului').fill('Ana');
    await demo(page).locator('[data-demo-more]').click();
    await expect(page).toHaveURL(/\/nume$/);
    await expect(page.locator('#name')).toHaveValue('Ana');
  });

  test('pressing „Descarcă” with nothing typed points to the field', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await demo(page).locator('[data-demo-download]').click();
    await expect(page.getByLabel('Numele copilului')).toBeFocused();
    await expect(page.locator('#demo-hint')).toContainText('Scrie întâi numele copilului');
  });

  test('for a whole group: three names, three sheets in the preview, one PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('[data-demo-mode="grupa"]').click();
    await expect(page.locator('[data-demo-mode="grupa"]')).toHaveAttribute('aria-pressed', 'true');
    const list = page.getByLabel('Numele copiilor, câte unul pe rând');
    await expect(list).toBeVisible();
    await expect(list).toHaveValue('');
    await expect(demo(page)).toHaveAttribute('data-ready', '');
    // the sample stack (placeholder names) before anything is typed
    await expect(page.locator('[data-group-stack="3"]')).toBeVisible();

    await list.fill('Ana Popescu\nȘtefan\nMaria-Ioana');
    const button = demo(page).locator('[data-demo-download]');
    await expect(button).toContainText('Descarcă fișele (3 copii)');
    await expect(page.locator('[data-group-stack="3"] canvas')).toHaveCount(3);
    await expectPdfDownload(page, () => button.click());
    await expect(demo(page).locator('[data-demo-more]')).toHaveAttribute('href', '/grupa');
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);

    // „Mai multe opțiuni →” opens /grupa with the same list (the page's draft in this browser, not the address)
    await demo(page).locator('[data-demo-more]').click();
    await expect(page).toHaveURL(/\/grupa$/);
    await expect(page.locator('#names')).toHaveValue('Ana Popescu\nȘtefan\nMaria-Ioana');
  });

  test('a name typed before the page’s scripts ran is kept', async ({ page }) => {
    await page.route('**/_next/static/chunks/**', async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    const field = page.getByLabel('Numele copilului');
    await field.waitFor();
    await field.pressSequentially('Luca');
    await expect(demo(page)).toHaveAttribute('data-ready', '', { timeout: 30_000 });
    await expect(field).toHaveValue('Luca');
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Pagina 1');
  });
});
