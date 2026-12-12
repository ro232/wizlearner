import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, watchErrors } from './helpers';

// „Fișe” (/cauta), the one library: the chapters at rest, filters that combine and live in the address, cards by chapter
// with their real page 1, „Descarcă” and „Personalizează”, the seasonal sheets and their pages.

test('/cauta at rest: short, the chapters by subject with their counts, no cards, the other pages on its last line', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/cauta', { waitUntil: 'networkidle' });
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.locator('h1')).toHaveText('Fișe');
  await expect(page.locator('#cauta-rezultate')).toHaveAttribute('data-view', 'capitole');
  await expect(page.locator('[data-result]')).toHaveCount(0);
  for (const id of ['romana', 'matematica', 'mediu']) await expect(page.locator(`[data-chapters] [data-subject="${id}"]`)).toBeAttached();
  await expect(page.locator('[data-reset]')).toHaveCount(0);
  // the old row of buttons to the other catalogue pages is gone; they are plain links at the bottom
  await expect(page.locator('[data-catalog-pages]')).toHaveCount(0);
  const more = page.getByRole('navigation', { name: 'Alte moduri de a răsfoi' });
  for (const href of ['/fise-de-lucru', '/capitole', '/programa', '/fise', '/caiete']) await expect(more.locator(`a[href="${href}"]`)).toHaveCount(1);
  // short: at most 2.5 screens on a laptop, 4 on a phone (the footer included)
  const screens = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight);
  // 2.5 screens in Chromium; Firefox draws the same page a little taller
  expect(screens).toBeLessThanOrEqual(isPhone(page) ? 4 : 2.75);
  for (const chip of await page.locator('[data-filters] button').all()) expect((await chip.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('/cauta: class + subject show the chapters with their cards; the address keeps them; back undoes; a sheet opens in the generator', async ({ page: first, context }) => {
  let page = first;
  let errors = watchErrors(page);
  const before = errors;
  await page.goto('/cauta');
  await page.locator('[data-search-ready]').waitFor();
  await page.getByRole('group', { name: 'Clasă' }).getByRole('button', { name: 'Clasa I', exact: true }).click();
  await expect(page).toHaveURL(/\/cauta\?clasa=I$/);
  await page.getByRole('group', { name: 'Materie' }).getByRole('button', { name: 'Matematică', exact: true }).click();
  await expect(page).toHaveURL(/\/cauta\?clasa=I&materie=matematica$/);
  await expect(page.locator('#cauta-rezultate')).toHaveAttribute('data-view', 'fise');
  // grouped by chapter, in the order of the programme
  const chapters = page.locator('[data-chapter]');
  await expect(chapters.first()).toHaveAttribute('data-chapter', 'matematica-cifre-de-trasat');
  await expect(page.locator('[data-chapter="matematica-adunarea-si-scaderea"] h2')).toContainText('Adunarea și scăderea');
  await expect(page.locator('[data-chapter="matematica-masurari-lungime-masa-capacitate"]')).toBeVisible();
  // every card of clasa I; a long chapter shows its first row and „Arată toate (N)”
  for (const level of await page.locator('[data-result]').evaluateAll((els) => els.map((e) => e.getAttribute('data-level')))) expect(level).toBe('I');
  const sums = page.locator('[data-chapter="matematica-adunarea-si-scaderea"]');
  const n = Number((await sums.locator('[data-more]').innerText()).match(/\((\d+)\)/)![1]);
  expect(n).toBeGreaterThan(8);
  await sums.locator('[data-more]').click();
  // the list (the default): one row per exercise, a chip per sheet of a shared row; every sheet is there
  await expect(sums.locator('[data-row]').first()).toBeVisible();
  const sheets = (await sums.locator('[data-row]:not([data-group])').count()) + (await sums.locator('[data-member]').count());
  expect(sheets).toBe(n);
  // „Cu imagini”: the cards, every one of them
  await page.locator('[data-view-toggle] [data-view-choice="imagini"]').click();
  await expect(sums.locator('[data-result]')).toHaveCount(n);
  await page.locator('[data-view-toggle] [data-view-choice="lista"]').click();
  // „Capitol” narrows to one chapter, still in the address
  await page.getByRole('group', { name: 'Capitol' }).getByRole('button', { name: /^Măsurări/ }).click();
  await expect(page).toHaveURL(/capitol=masurari-lungime-masa-capacitate/);
  await expect(page.locator('[data-chapter]')).toHaveCount(1);
  // the back button undoes the last choice
  await page.goBack();
  await expect(page).toHaveURL(/\/cauta\?clasa=I&materie=matematica$/);
  await expect(page.locator('[data-chapter]').nth(3)).toBeVisible();
  // „Șterge filtrele” brings the page back to rest
  await page.locator('[data-reset]').click();
  await expect(page).toHaveURL(/\/cauta$/);
  await expect(page.locator('#cauta-rezultate')).toHaveAttribute('data-view', 'capitole');
  // a shared address opens on its filters; the card opens its sheet in the generator. In a new tab, as a shared link opens:
  // Playwright's WebKit on Linux crashes on any navigation that follows „back” after pushState (on every page of the site)
  await page.close();
  page = await context.newPage();
  errors = watchErrors(page);
  await page.goto('/cauta?clasa=I&materie=matematica&capitol=masurari-lungime-masa-capacitate');
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.getByRole('group', { name: 'Clasă' }).getByRole('button', { name: 'Clasa I', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const card = page.locator('[data-result="games:litru:1"]');
  await expect(card).toBeVisible();
  // a row of the list: a compact „Descarcă”, still 40 px to tap on a phone
  const box = await card.locator('[data-action="descarca"]').boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(isPhone(page) ? 40 : 32);
  await expect(card.locator('img[data-thumb]')).toHaveAttribute('alt', /^Prima pagină a fișei „.+”$/);
  await card.locator('[data-action="personalizeaza"]').click();
  await expect(page).toHaveURL(/\/generator/);
  await expectNoSidewaysScroll(page);
  expect([...before, ...errors].filter((e) => !/RSC payload/.test(e))).toEqual([]);
});

test('a chapter as a list: siblings share one row with a chip each, titles without the class, the choice of view kept', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/cauta?clasa=I&materie=matematica&capitol=numerele-numarare-comparare-siruri');
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.locator('[data-count]')).toHaveText('22 de fișe găsite, în 12 rânduri');
  const rows = page.locator('[data-row]');
  await expect(rows).toHaveCount(12);
  await expect(page.locator('#cauta-rezultate')).not.toContainText('(clasa I');
  // „Ordonează numerele”: one row, „până la” 20 / 31 / 100; a chip turns its sheet on for „Descarcă” and „Personalizează”
  const ord = rows.filter({ has: page.locator('[data-member="games:ord:1"]') });
  await expect(ord.locator('a[data-card-link]:not([tabindex])')).toHaveText('Ordonează numerele');
  await expect(ord.locator('[data-member]')).toHaveText(['20', '31', '100']);
  await expect(ord).toHaveAttribute('data-result', 'games:ord:1');
  await ord.locator('[data-member="games:ord:3"]').click();
  await expect(ord).toHaveAttribute('data-result', 'games:ord:3');
  await expect(ord.locator('[data-member="games:ord:3"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(ord.locator('[data-action="personalizeaza"]')).toHaveAttribute('href', /item=games%3Aord%3A3/);
  for (const a of await ord.locator('[data-action]').all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(isPhone(page) ? 40 : 32);
  // „Cu imagini” is remembered on the device
  await page.locator('[data-view-choice="imagini"]').click();
  await expect(page.locator('[data-row]')).toHaveCount(0);
  await expect(page.locator('[data-result]')).toHaveCount(22);
  await page.reload();
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.locator('[data-view-choice="imagini"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-result]')).toHaveCount(22);
  // the chapter's own page: the same list
  await page.locator('[data-view-choice="lista"]').click();
  await page.goto('/capitole/clasa-1/numerele-numarare-comparare-siruri');
  await expect(page.locator('[data-row]')).toHaveCount(12);
  await expect(page.locator('[data-rows-count]')).toHaveText('22 de fișe, în 12 rânduri');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('/cauta on a phone: a subject opens on its chapters, a chapter shows its cards', async ({ page }) => {
  test.skip(!isPhone(page), 'the list of chapters folds on a phone only');
  await page.goto('/cauta');
  await page.locator('[data-search-ready]').waitFor();
  const subject = page.locator('[data-chapters] [data-subject="matematica"]');
  await subject.getByRole('button').click();
  await subject.locator('[data-chapter-link="adunarea-si-scaderea"]').click();
  await expect(page).toHaveURL(/materie=matematica&capitol=adunarea-si-scaderea/);
  await expect(page.locator('[data-chapter]')).toHaveCount(1);
  await expect(page.locator('[data-result]').first()).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('/cauta: „De sezon” lists the season\'s sheets and links its page', async ({ page }) => {
  await page.goto('/cauta?sezon=craciun');
  await page.locator('[data-search-ready]').waitFor();
  await expect(page.locator('[data-result="seo:tema-craciun"]')).toBeVisible();
  await expect(page.locator('[data-result="games:shadow:6"]')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Arată' }).getByRole('button', { name: 'De sezon' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Sezon' }).getByRole('button', { name: 'Crăciun și iarnă' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#cauta-rezultate a[href="/fise-de-sezon/craciun"]')).toBeVisible();
});

test('the other catalogue pages lead back to the library, with their filter on', async ({ page }) => {
  for (const [path, href] of [['/fise', '/cauta?gratuite=1'], ['/fise-de-lucru/clasa-1', '/cauta?clasa=I'], ['/fise-de-sezon/craciun', '/cauta?sezon=craciun'], ['/capitole', '/cauta'], ['/programa', '/cauta']]) {
    await page.goto(path);
    const link = page.locator('main [data-library-link]');
    await expect(link, path).toHaveText(/Vezi toate fișele, cu filtre/);
    await expect(link, path).toHaveAttribute('href', href);
    // on the first screen
    expect((await link.boundingBox())!.y, path).toBeLessThan(page.viewportSize()!.height);
  }
});

test('„Descarcă” on a card downloads the sheet in the generator', async ({ page }) => {
  test.slow();
  await page.goto('/cauta?q=adunari%200-31');
  await page.locator('[data-search-ready]').waitFor();
  const download = page.locator('[data-result="fisa:mate-adunari-31"] [data-action="descarca"]');
  await expect(download).toHaveAttribute('href', '/generator?fisa=mate-adunari-31&clasa=CP&descarca=1&raspunsuri=1');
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
  await expect(page.locator('main [data-action="descarca"]').first()).toHaveAttribute('href', /\/generator\?fisa=.+&clasa=I&descarca=1(&raspunsuri=1)?$/);
  await expect(page.locator('main [data-action="personalizeaza"]').first()).toHaveAttribute('href', /\/generator\?fisa=.+&clasa=I$/);
  await expect(page.getByRole('heading', { name: 'Fișe asemănătoare' })).toBeVisible();
  expect(await page.locator('#asemanatoare ~ ul [data-result]').count()).toBeGreaterThanOrEqual(4);
  await expectNoSidewaysScroll(page);
});
