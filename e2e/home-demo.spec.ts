import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, watchErrors } from './helpers';

/**
 * The home page (prototype with two variants). Variant „a” (/): eight square tiles, the first one
 * scrolls to the instant demo under them (a name typed → the real sheet next to it → the PDF).
 * Variant „b” (/?v=b): a slim name row above the tiles; the sheet appears under it once a name is
 * typed. The engine is loaded on demand; `data-ready` says it is there.
 */
const demo = (page: Page) => page.locator('[data-home-demo]');
const row = (page: Page) => page.locator('[data-name-row]');

/** Variant „a”: the first tile glides to the demo and puts the cursor in the field. */
async function toDemo(page: Page) {
  await page.locator('[data-tile="nume"]').click();
  await expect(page.getByLabel('Numele copilului', { exact: true })).toBeFocused();
}

/** The live preview's canvas, as an image (to see it change). */
const sheetPixels = (page: Page) => page.locator('[data-demo-preview] canvas').first().evaluate((c: HTMLCanvasElement) => c.toDataURL());

test.describe('home demo', () => {
  test('a name typed shows its sheet at once, and the PDF downloads', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    // one headline; the demo is never an empty box
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Maria');
    // the first tile brings the field into view, big enough to tap, with the cursor in it
    await toDemo(page);
    const field = page.getByLabel('Numele copilului', { exact: true });
    await expect(field).toBeInViewport();
    const box = await field.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByRole('heading', { level: 2, name: 'Fișa cu numele copilului' })).toBeInViewport();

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

  test('on a phone, after the first tile, the field, the sheet and the button are on one screen, and the sheet opens whole', async ({ page }) => {
    test.skip(!isPhone(page), 'the strip is the phone layout; from a tablet up the whole sheet is beside the field');
    await page.goto('/', { waitUntil: 'networkidle' });
    await toDemo(page);
    await page.waitForFunction(() => Math.abs(document.getElementById('fisa-cu-numele')!.getBoundingClientRect().top) < 120);
    const strip = page.locator('[data-demo-preview]');
    const field = page.getByLabel('Numele copilului', { exact: true });
    const button = demo(page).locator('[data-demo-download]');
    const [f, s, b] = [await field.boundingBox(), await strip.boundingBox(), await button.boundingBox()];
    expect(s!.y).toBeGreaterThanOrEqual(f!.y + f!.height);
    expect(b!.y).toBeGreaterThanOrEqual(s!.y + s!.height);
    expect(b!.y + b!.height, 'the download button is on the same screen').toBeLessThanOrEqual(page.viewportSize()!.height);
    expect(s!.height).toBeLessThanOrEqual(200);

    // the strip is the live sheet: it changes as the name is typed
    await field.click();
    await expect(demo(page)).toHaveAttribute('data-ready', '');
    const before = await sheetPixels(page);
    await field.fill('Ana');
    await expect.poll(() => sheetPixels(page), { timeout: 5_000 }).not.toBe(before);
    await expect(page.locator('[data-demo-preview] canvas')).toHaveCount(1);

    // „Vezi fișa întreagă” opens it in place; „Arată mai puțin” closes it
    await page.getByRole('button', { name: 'Vezi fișa întreagă' }).click();
    await expect(strip).toHaveAttribute('data-whole', '');
    await expect(demo(page).locator('[data-demo-caption]')).toBeVisible();
    expect((await strip.boundingBox())!.height).toBeGreaterThan(s!.height * 2);
    await page.getByRole('button', { name: 'Arată mai puțin' }).click();
    await expect(strip).not.toHaveAttribute('data-whole', '');
    await expectNoSidewaysScroll(page);
  });

  test('the facts under the button are there, and „Gratuit acum” only while everything is open', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const trust = demo(page).locator('[data-trust]');
    for (const text of ['După programa școlară', 'Fără cont', 'Numele copilului rămâne pe dispozitivul tău']) await expect(trust.getByText(text, { exact: true })).toBeVisible();
    await expect(trust.getByText(/^(Gratuit acum|Prima fișă gratuită)$/)).toHaveCount(1);
    // the name typed in the demo is not sent anywhere: no request carries it
    const sent: string[] = [];
    page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`));
    await page.getByLabel('Numele copilului', { exact: true }).fill('Zamfira');
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Pagina 1');
    await page.waitForLoadState('networkidle');
    expect(sent.filter((t) => /zamfira/i.test(t) || /zamfira/i.test(unescape(t)))).toEqual([]);
  });

  test('„Mai multe opțiuni” opens /nume with the name filled in and a clean address', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByLabel('Numele copilului', { exact: true }).fill('Ana');
    await demo(page).locator('[data-demo-more]').click();
    await expect(page).toHaveURL(/\/nume$/);
    await expect(page.locator('#name')).toHaveValue('Ana');
  });

  test('pressing „Descarcă” with nothing typed points to the field', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await demo(page).locator('[data-demo-download]').click();
    await expect(page.getByLabel('Numele copilului', { exact: true })).toBeFocused();
    await expect(page.locator('#demo-hint')).toContainText('Scrie întâi numele copilului');
  });

  test('under the tiles the demo is for one child: the group has its own tile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-demo-mode]')).toHaveCount(0);
    await expect(page.locator('[data-tile="grupa"]')).toHaveAttribute('href', '/grupa');
  });

  test('variant „b”: the name row, the sheet under it once a name is typed, and the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/?v=b', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('[data-home-demo]')).toHaveCount(0);
    const field = page.getByLabel('Scrie numele copilului');
    await expect(field).toBeInViewport();
    await expect(row(page).locator('[data-name-row-download]')).toBeInViewport();
    // nothing typed: no sheet yet, and the button points to the field
    await expect(row(page).locator('[data-name-strip]')).toHaveCount(0);
    await row(page).locator('[data-name-row-download]').click();
    await expect(field).toBeFocused();
    await expect(page.locator('#rand-nume-stare')).toContainText('Scrie întâi numele copilului');
    // a name: the top of its sheet opens under the row
    await field.fill('Ștefan');
    await expect(row(page)).toHaveAttribute('data-ready', '');
    await expect(row(page).locator('[data-name-strip] canvas')).toBeVisible();
    const download = await expectPdfDownload(page, () => row(page).locator('[data-name-row-download]').click());
    expect(download.suggestedFilename()).toMatch(/Stefan/);
    await expect(row(page).getByRole('link', { name: /^Mai multe opțiuni/ })).toHaveAttribute('href', '/nume#nume=%C8%98tefan');
    // the first and the last tile change: ready-made sheets by class, and the year's planning
    await expect(page.locator('[data-tile="clase"]')).toHaveAttribute('href', '/fise-de-lucru');
    await expect(page.locator('[data-tile="planificare"]')).toHaveAttribute('href', '/planificare');
    await expect(page.locator('[data-tile]')).toHaveCount(8);
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a name typed before the page’s scripts ran is kept', async ({ page }) => {
    await page.route('**/_next/static/chunks/**', async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    const field = page.getByLabel('Numele copilului', { exact: true });
    await field.waitFor();
    await field.pressSequentially('Luca');
    await expect(demo(page)).toHaveAttribute('data-ready', '', { timeout: 30_000 });
    await expect(field).toHaveValue('Luca');
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Pagina 1');
  });
});

/** The „Litera săptămânii” tile depends on today's date: the day is fixed, so the week is known. */
test.describe('home, this week', () => {
  test('in a week of courses: the letters of both classes and the days of the week', async ({ page }) => {
    const errors = watchErrors(page);
    // Monday 7 December 2026: week 13 of courses
    await page.clock.setFixedTime(new Date(2026, 11, 7, 10, 0, 0));
    await page.goto('/', { waitUntil: 'networkidle' });
    const tile = page.locator('[data-tile="saptamana"]');
    await expect(tile).toHaveAttribute('href', '/saptamana');
    await expect(tile.locator('[data-week-tile="13"]')).toBeVisible();
    await expect(tile.locator('[data-week-letters="CP"]')).toHaveText('Â B');
    await expect(tile.locator('[data-week-letters="I"]')).toHaveText('J V');
    await expect(tile.locator('[data-tile-sub]')).toContainText('7–11 decembrie');
    // read aloud: the letters, with their classes
    await expect(tile).toHaveAccessibleName(/Litera săptămânii\s*7–11 decembrie\s*: Â și B la clasa pregătitoare, J și V la clasa I/);
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('in a vacation: the letters of the first week after it', async ({ page }) => {
    // Monday 28 December 2026: the winter vacation; courses start again with week 16
    await page.clock.setFixedTime(new Date(2026, 11, 28, 10, 0, 0));
    await page.goto('/', { waitUntil: 'networkidle' });
    const tile = page.locator('[data-tile="saptamana"]');
    await expect(tile.locator('[data-week-tile="16"]')).toBeVisible();
    await expect(tile.locator('[data-tile-sub]')).toContainText('După vacanță');
    await expect(tile.locator('[data-week-letters="CP"]')).not.toBeEmpty();
  });
});
