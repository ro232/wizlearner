import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, watchErrors } from './helpers';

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

  test('on a phone the sheet is on the first screen, between the field and the button, and opens whole', async ({ page }) => {
    test.skip(!isPhone(page), 'the strip is the phone layout; from a tablet up the whole sheet is beside the field');
    await page.goto('/', { waitUntil: 'networkidle' });
    const strip = page.locator('[data-demo-preview]');
    const field = page.getByLabel('Numele copilului');
    const button = demo(page).locator('[data-demo-download]');
    const [f, s, b] = [await field.boundingBox(), await strip.boundingBox(), await button.boundingBox()];
    expect(s!.y).toBeGreaterThanOrEqual(f!.y + f!.height);
    expect(b!.y).toBeGreaterThanOrEqual(s!.y + s!.height);
    expect(b!.y + b!.height, 'the download button is on the first screen').toBeLessThanOrEqual(page.viewportSize()!.height);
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
    await page.getByLabel('Numele copilului').fill('Zamfira');
    await expect(demo(page).locator('[data-demo-caption]')).toContainText('Pagina 1');
    await page.waitForLoadState('networkidle');
    expect(sent.filter((t) => /zamfira/i.test(t) || /zamfira/i.test(unescape(t)))).toEqual([]);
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

/** The blocks under the hero that depend on today's date: the day is fixed, so the week is known. */
test.describe('home, this week', () => {
  test('in a week of courses: the letters of both classes, their sheet and their animation', async ({ page }) => {
    const errors = watchErrors(page);
    // Monday 7 December 2026: week 13 of courses
    await page.clock.setFixedTime(new Date(2026, 11, 7, 10, 0, 0));
    await page.goto('/', { waitUntil: 'networkidle' });
    const block = page.locator('[data-week-now="13"]');
    await expect(block.getByRole('heading', { level: 2, name: 'Săptămâna asta la școală' })).toBeVisible();
    const cp = block.locator('[data-week-class="CP"]');
    await expect(cp).toContainText('Clasa pregătitoare');
    await expect(cp.locator('[data-week-letters]')).toContainText('Â și B');
    await expect(cp.locator('[data-week-dates]')).toHaveText('7–11 decembrie');
    await expect(cp.locator('[data-week-sheet]')).toHaveText('Fișa literei Â');
    await expect(cp.locator('[data-week-sheet]')).toHaveAttribute('href', '/generator?fisa=lectia-literei&clasa=CP&litera=%C3%82');
    await expect(cp.locator('[data-week-how]')).toHaveAttribute('href', '/cum-se-scrie/a-circumflex');
    const first = block.locator('[data-week-class="I"]');
    await expect(first.locator('[data-week-letters]')).toContainText('J și V');
    await expect(first.locator('[data-week-sheet]')).toHaveAttribute('href', '/generator?fisa=lectia-literei&clasa=I&litera=J');
    await expect(first.locator('[data-week-how]')).toHaveAttribute('href', '/cum-se-scrie/j');
    await expect(block.getByRole('link', { name: 'Tot planul pe săptămâni' })).toHaveAttribute('href', '/saptamana');

    // the letter that writes itself is the first letter of the week, and loads when it is reached
    const letter = page.locator('[data-letter-show="Â"]');
    await letter.scrollIntoViewIfNeeded();
    await expect(letter.getByRole('heading', { level: 2, name: 'Vezi cum se scrie fiecare literă' })).toBeVisible();
    await expect(letter.locator('[data-letter-animation]')).toBeVisible();
    await expect(letter.locator('svg[data-glyph]')).toHaveCount(2);
    await letter.locator('[data-script-option="cursive"]').click();
    await expect(letter.locator('[data-letter-animation]')).toHaveAttribute('data-script', 'cursive');
    await expect(letter.getByRole('link', { name: /^Toate literele/ })).toHaveAttribute('href', '/cum-se-scrie');
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('in a vacation: when school starts again and the letters of that week', async ({ page }) => {
    // Monday 28 December 2026: the winter vacation; courses start again with week 16
    await page.clock.setFixedTime(new Date(2026, 11, 28, 10, 0, 0));
    await page.goto('/', { waitUntil: 'networkidle' });
    const block = page.locator('[data-week-now]');
    await expect(block.locator('[data-week-intro]')).toContainText(/^Vacanța de iarnă — școala reîncepe \S+, \d+ ianuarie\./);
    await expect(block.locator('[data-week-class="CP"] [data-week-letters]')).not.toBeEmpty();
    await expect(block.locator('[data-week-class="CP"] [data-week-sheet]')).toHaveAttribute('href', /^\/generator\?fisa=lectia-literei&clasa=CP&litera=/);
  });
});
