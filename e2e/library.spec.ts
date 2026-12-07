import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, watchErrors } from './helpers';

// „Fișe gata făcute” (/cauta) as a library: a section per class, cards with their real page 1,
// „Descarcă” and „Personalizează” on every card, the seasonal sheets and their pages.

test('/cauta: a section per class, each card with its picture and its two actions', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/cauta', { waitUntil: 'networkidle' });
  await page.locator('[data-search-ready]').waitFor();
  for (const id of ['presc', 'cp', 'i', 'ii']) await expect(page.locator(`[data-section="${id}"]`)).toBeVisible();
  // a phone shows four cards per section, a laptop eight
  const cards = page.locator('[data-section="i"] [data-result]');
  await expect(cards).toHaveCount(8);
  const visible = await cards.evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).length);
  expect(visible).toBe(isPhone(page) ? 4 : 8);
  const card = cards.first();
  const img = card.locator('img[data-thumb]');
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute('alt', /^Prima pagină a fișei „.+”$/);
  await expect(img).toHaveAttribute('loading', 'lazy');
  await expect.poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(card.locator('[data-action="descarca"]')).toHaveAttribute('href', /descarca=1/);
  await expect(card.locator('[data-action="personalizeaza"]')).toHaveAttribute('href', /^\/(generator|fise)\b/);
  // every button is big enough for a finger
  for (const action of ['descarca', 'personalizeaza']) {
    const box = await card.locator(`[data-action="${action}"]`).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('/cauta: a class chip shows that class by subject; the address keeps it', async ({ page }) => {
  await page.goto('/cauta');
  await page.locator('[data-search-ready]').waitFor();
  await page.getByRole('group', { name: 'Clasa' }).getByRole('button', { name: 'Clasa I', exact: true }).click();
  await expect(page.locator('[data-section="matematica"]')).toBeVisible();
  await expect(page.locator('[data-section="presc"]')).toHaveCount(0);
  await expect(page).toHaveURL(/clasa=I\b/);
  await expect(page.getByRole('group', { name: 'Materia' }).getByRole('button')).toHaveText(['Limba română / Comunicare', 'Matematică', 'Explorarea mediului', 'Grafisme', 'Jocuri', 'Evaluări', 'Alte materii']);
  // a word typed: the best results, every card of clasa I
  await page.getByRole('searchbox', { name: 'Ce fișă cauți?' }).fill('adunări');
  await expect(page.locator('#cauta-rezultate [data-result]').first()).toHaveAttribute('data-level', 'I');
  await expectNoSidewaysScroll(page);
});

test('/cauta: a season chip lists its sheets and links its page', async ({ page }) => {
  await page.goto('/cauta?sezon=craciun');
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.locator('[data-result="seo:tema-craciun"]')).toBeVisible();
  await expect(page.locator('[data-result="games:shadow:6"]')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Sezon' }).getByRole('button', { name: 'Crăciun și iarnă' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#cauta-rezultate a[href="/fise-de-sezon/craciun"]')).toBeVisible();
});

test('„Descarcă” on a card downloads the sheet in the generator', async ({ page }) => {
  test.slow();
  await page.goto('/cauta?q=adunari%200-31');
  await page.locator('[data-search-ready]').waitFor();
  const download = page.locator('[data-result="fisa:mate-adunari-31"] [data-action="descarca"]');
  await expect(download).toHaveAttribute('href', '/generator?fisa=mate-adunari-31&clasa=CP&descarca=1');
  await expectPdfDownload(page, () => download.click());
  // the generator is left with the sheet open, the address clean
  await expect(page).toHaveURL(/\/generator$/);
});

test('/fise-de-sezon/craciun: the seasonal sheets, with their pictures', async ({ page }) => {
  const errors = watchErrors(page);
  const res = await page.goto('/fise-de-sezon/craciun', { waitUntil: 'networkidle' });
  expect(res?.status()).toBe(200);
  await expect(page.locator('h1')).toHaveText('Fișe de Crăciun și de iarnă');
  expect(await page.locator('[data-result]').count()).toBeGreaterThanOrEqual(10);
  await expect(page.locator('[data-result="seo:tema-craciun"] [data-action="descarca"]')).toHaveAttribute('href', '/fise/tema-craciun?descarca=1');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a free sheet page downloads straight away from a card (?descarca=1)', async ({ page }) => {
  test.slow();
  await expectPdfDownload(page, () => page.goto('/fise/tema-craciun?descarca=1'));
  await expect(page.getByRole('button', { name: /Personalizează/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fișe asemănătoare' })).toBeVisible();
});

test('a „Fișe de lucru” page: „Descarcă”, „Personalizează” and „Fișe asemănătoare”', async ({ page }) => {
  await page.goto('/fise-de-lucru/clasa-1/adunari');
  await expect(page.locator('main [data-action="descarca"]').first()).toHaveAttribute('href', /\/generator\?fisa=.+&clasa=I&descarca=1$/);
  await expect(page.locator('main [data-action="personalizeaza"]').first()).toHaveAttribute('href', /\/generator\?fisa=.+&clasa=I$/);
  await expect(page.getByRole('heading', { name: 'Fișe asemănătoare' })).toBeVisible();
  expect(await page.locator('#asemanatoare ~ ul [data-result]').count()).toBeGreaterThanOrEqual(4);
  await expectNoSidewaysScroll(page);
});
