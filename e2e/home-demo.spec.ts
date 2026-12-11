import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, watchErrors } from './helpers';

/**
 * The home page's instant demo, under the class question and the tiles (a name typed → the real
 * sheet next to it → the PDF). The engine is loaded on demand; `data-ready` says it is there.
 */
const demo = (page: Page) => page.locator('[data-home-demo]');

/** Scrolled down to the demo, the cursor in its field (as a tap on it does). */
async function toDemo(page: Page) {
  await page.locator('#fisa-cu-numele').evaluate((s) => s.scrollIntoView({ block: 'start' }));
  const field = page.getByLabel('Numele copilului', { exact: true });
  await field.focus();
  await expect(field).toBeFocused();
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
    // down at the demo: the field is in view, big enough to tap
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

  test('on a phone, at the demo, the field, the sheet and the button are on one screen, and the sheet opens whole', async ({ page }) => {
    test.skip(!isPhone(page), 'the strip is the phone layout; from a tablet up the whole sheet is beside the field');
    await page.goto('/', { waitUntil: 'networkidle' });
    await toDemo(page);
    await page.waitForFunction(() => Math.abs(document.getElementById('fisa-cu-numele')!.getBoundingClientRect().top) < 120);
    const strip = page.locator('[data-demo-preview]');
    const field = page.getByLabel('Numele copilului', { exact: true });
    // measure only once the page has stopped moving, and all three boxes in the same frame
    const [f, s, b] = await page.evaluate(
      () =>
        new Promise<{ y: number; height: number }[]>((done) => {
          let last = window.scrollY;
          let still = 0;
          const tick = () => {
            if (window.scrollY === last) still++;
            else {
              still = 0;
              last = window.scrollY;
            }
            if (still < 6) return requestAnimationFrame(tick);
            const box = (el: Element | null) => {
              const r = el!.getBoundingClientRect();
              return { y: r.top, height: r.height };
            };
            const home = document.querySelector('[data-home-demo]');
            done([box(document.getElementById('demo-nume')), box(document.querySelector('[data-demo-preview]')), box(home!.querySelector('[data-demo-download]'))]);
          };
          requestAnimationFrame(tick);
        }),
    );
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

  test('the demo is for one child: the group has its own tile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-demo-mode]')).toHaveCount(0);
    await expect(page.locator('[data-tile="grupa"]')).toHaveAttribute('href', '/grupa');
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
