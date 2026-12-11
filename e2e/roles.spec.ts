import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, openMoreOptions, watchErrors } from './helpers';

/**
 * Two journeys on the same site: a teacher („cadru”) and a parent („părinte”). The role is chosen
 * on the home page (the two dashboard links by the headline, or under the tiles on a phone), kept in this browser and picks
 * the dashboard; the menu is the same for everyone.
 */
const teacherLink = (page: Page) => page.getByRole('main').getByRole('link', { name: /^Panoul pentru cadre didactice/ });
const parentLink = (page: Page) => page.getByRole('main').getByRole('link', { name: /^Panoul pentru părinți/ });
const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Navigare principală' });
/** The menu is a row of links on a computer and opens from a button below 1024 px. */
const narrow = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;

async function openMenu(page: Page) {
  if (narrow(page)) await page.getByRole('button', { name: 'Deschide meniul' }).click();
}
async function closeMenu(page: Page) {
  if (narrow(page)) await page.getByRole('button', { name: 'Închide meniul' }).click();
}
const navLink = (page: Page, name: string) => mainNav(page).getByRole('link', { name: new RegExp(`^${name}$|^${name}\\s`) }).first();

/** The one menu: the same entries with or without a role, and nothing of the old role menus. */
const MENU = ['Fișe', 'Fă o fișă', 'Jocuri'];
const OLD = ['Panou', 'Grupa mea', 'Fișă cu nume', 'Pe programă', 'Toate uneltele'];

async function expectSameMenu(page: Page) {
  await openMenu(page);
  for (const name of MENU) await expect(navLink(page, name), name).toBeVisible();
  for (const name of OLD) await expect(mainNav(page).getByRole('link', { name: new RegExp(`^${name}$`) }), name).toHaveCount(0);
  await expect(mainNav(page).getByRole('button', { name: 'Toate uneltele' })).toHaveCount(0);
  await expect(page.locator('[data-role-switch], [data-role-switch-mobile]')).toHaveCount(0);
  await closeMenu(page);
}

test.describe('role', () => {
  test('the home page asks for the class, then offers three tiles and the two dashboards; the menu is the usual one', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1, name: 'Ce fișă faci azi?' })).toBeVisible();
    const classes = page.getByRole('group', { name: 'Ce clasă ai?' }).getByRole('link');
    await expect(classes).toHaveCount(4);
    for (const [id, name] of [['presc', 'Grădiniță'], ['CP', 'Pregătitoare'], ['I', 'Clasa I'], ['II', 'Clasa a II-a']]) {
      const link = page.locator(`[data-class="${id}"]`);
      await expect(link, name).toContainText(name);
      await expect(link, name).toHaveAttribute('href', `/cauta?clasa=${id}`);
      // on the first screen, big enough to hit
      await expect(link, name).toBeInViewport();
      expect((await link.boundingBox())!.height, name).toBeGreaterThanOrEqual(44);
    }
    await expect(page.getByRole('searchbox', { name: 'sau caută o fișă:' })).toBeInViewport();
    await expect(page.locator('[data-tile]')).toHaveCount(3);
    for (const [id, name, href] of [
      ['generator', 'Fă o fișă', '/generator'],
      ['grupa', 'Fișe pentru toată grupa', '/grupa'],
      ['joaca', 'Jocuri pe ecran', '/joaca'],
    ]) {
      const tile = page.locator(`[data-tile="${id}"]`);
      await expect(tile, name).toContainText(name);
      await expect(tile, name).toHaveAttribute('href', href);
      expect((await tile.boundingBox())!.height, name).toBeGreaterThanOrEqual(100);
    }
    // the sheets of the first two tiles are pictures drawn by the sheet engine
    for (const id of ['generator', 'grupa']) {
      const tile = page.locator(`[data-tile="${id}"]`);
      await tile.scrollIntoViewIfNeeded();
      await expect.poll(() => tile.locator('img').first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { message: id }).toBe(true);
    }
    await expect(teacherLink(page)).toHaveAttribute('href', '/panou/cadru');
    await expect(parentLink(page)).toHaveAttribute('href', '/panou/parinte');
    await expectSameMenu(page);
    await expect(page.locator('h1')).toHaveCount(1);
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('„Panoul pentru cadre didactice” opens the teacher’s dashboard; the menu stays the same', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await teacherLink(page).click();
    await expect(page).toHaveURL(/\/panou\/cadru$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Panoul cadrului didactic' })).toBeVisible();
    await expectSameMenu(page);

    const main = page.getByRole('main');
    for (const [name, href] of [['Fișe pentru grupă cu nume', '/grupa'], ['Fă o fișă', '/generator'], ['Fișe', '/cauta'], ['Fișe pe programă', '/programa'], ['Planificare', '/planificare'], ['Evaluarea Națională II', '/evaluare-nationala-clasa-a-2-a'], ['Caiete de lucru', '/caiete'], ['Planșe și diplome', '/planse'], ['Litera săptămânii', '/saptamana'], ['Cum se scriu literele', '/cum-se-scrie']]) {
      // „Fișe” alone: its card reads „Fișe Toate fișele…”, not „Fișe pentru grupă…”
      const exact = name === 'Fișe' ? /^Fișe\s+Toate/ : new RegExp(`^${name}`);
      await expect(main.getByRole('link', { name: exact }).first(), name).toHaveAttribute('href', href);
    }
    // „Temă pentru părinți” is switched off: no card about it
    await expect(page.locator('[data-soon-card]').filter({ hasText: 'Teme trimise părinților' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Grupele mele' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Fișe recente' })).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    await expectNoSidewaysScroll(page);

    // the role is remembered, and still does not change the menu
    await page.goto('/', { waitUntil: 'networkidle' });
    await expectSameMenu(page);
    expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
  });

  test('„Panoul pentru părinți” opens the parent’s dashboard, without school paperwork', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await parentLink(page).click();
    await expect(page).toHaveURL(/\/panou\/parinte$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Fișe pentru copilul tău' })).toBeVisible();
    await expectSameMenu(page);

    // first the age or the class; clasa a III-a and a IV-a are only announced
    for (const name of ['Grupa mică', 'Grupa mijlocie', 'Grupa mare', 'Clasa pregătitoare', 'Clasa I', 'Clasa a II-a']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByText('Clasele a III-a și a IV-a: în lucru')).toBeVisible();
    await expect(page.locator('[data-dash-card]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Clasa I', exact: true }).click();
    await expect(page.getByRole('main').getByRole('link', { name: /^Fișa cu numele copilului/ })).toHaveAttribute('href', '/nume');
    await expect(page.getByRole('main').getByRole('link', { name: /^Caiete de lucru/ })).toHaveAttribute('href', '/caiete');
    await expect(page.getByRole('link', { name: /^Fișe pe teme/ })).toHaveAttribute('href', '/fise-de-lucru/clasa-1');
    // the animations are one click away
    await expect(page.getByRole('main').getByRole('link', { name: /^Cum se scriu literele/ })).toHaveAttribute('href', '/cum-se-scrie');

    // no „competențe”, „planificare”, „programă” in the parent's page
    const school = /competen|planific|program/i;
    expect(await page.getByRole('main').innerText()).not.toMatch(school);

    // the choice is remembered and can be changed
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-chosen-stage]')).toHaveText('Clasa I');
    await page.getByRole('button', { name: 'Schimbă vârsta' }).click();
    await page.getByRole('button', { name: 'Grupa mare', exact: true }).click();
    await expect(page.getByRole('link', { name: /^Fișe pe teme/ })).toHaveAttribute('href', '/fise-de-lucru/gradinita');
    await expect(page.locator('h1')).toHaveCount(1);
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('the role is changed on the dashboards, not in the menu', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await teacherLink(page).click();
    await expect(page).toHaveURL(/\/panou\/cadru$/);
    await page.locator('[data-other-role="parinte"]').getByRole('link').click();
    await expect(page).toHaveURL(/\/panou\/parinte$/);
    await expectSameMenu(page);
    await page.locator('[data-other-role="cadru"]').getByRole('link').click();
    await expect(page).toHaveURL(/\/panou\/cadru$/);
    // remembered: the home page link carries the mark of the chosen role
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-role-card="cadru"]')).toContainText('Rolul ales acum');
  });

  test('a parent downloads a name sheet in at most three clicks', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await parentLink(page).click();
    await expect(page).toHaveURL(/\/panou\/parinte$/);

    // from the dashboard: the age, the card, the download (typing the name is not a click)
    let clicks = 0;
    await page.getByRole('button', { name: 'Grupa mare', exact: true }).click();
    clicks++;
    await page.getByRole('main').getByRole('link', { name: /^Fișa cu numele copilului/ }).click();
    clicks++;
    await expect(page).toHaveURL(/\/nume$/);
    await page.getByLabel(/Numele/).first().fill('Ștefan');
    const download = await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă PDF/ }).click());
    clicks++;
    expect(clicks).toBeLessThanOrEqual(3);
    expect(download.suggestedFilename()).toMatch(/^Liniatura/);
    expect(errors).toEqual([]);
  });

  // The pages search engines send people to: never hidden, never redirected, whoever is looking.
  const SEO_PAGES = ['/fise-de-lucru', '/fise-de-lucru/gradinita', '/fise-de-lucru/clasa-1/litere-de-mana', '/fise', '/fise/litera-m', '/programa', '/programa/clasa-pregatitoare'];

  test('the pages from search engines open normally with no role', async ({ page }) => {
    for (const path of SEO_PAGES) {
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status(), path).toBe(200);
      expect(new URL(page.url()).pathname, path).toBe(path);
      await expect(page.locator('h1').first(), path).toBeVisible();
      await expect(page.getByRole('main'), path).toBeVisible();
      await expect(page.locator('[data-role-switch], [data-role-switch-mobile]'), path).toHaveCount(0);
    }
    await expectSameMenu(page);
  });

  test('… and with a role too: a parent still opens the programme pages', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await parentLink(page).click();
    await expect(page).toHaveURL(/\/panou\/parinte$/);
    for (const path of SEO_PAGES) {
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status(), path).toBe(200);
      expect(new URL(page.url()).pathname, path).toBe(path);
      await expect(page.locator('h1').first(), path).toBeVisible();
    }
  });

  test('a dashboard opened directly works without a role and does not choose one', async ({ page }) => {
    for (const path of ['/panou/cadru', '/panou/parinte']) {
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status(), path).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('[data-role-switch], [data-role-switch-mobile]')).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    }
  });

  test('an unknown role left in the browser is ignored', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/preturi');
    await page.evaluate(() => localStorage.setItem('wizlearner-role', JSON.stringify({ state: { role: 'director', childStage: 'clasa-9' }, version: 1 })));
    await page.goto('/panou/parinte', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-role-switch], [data-role-switch-mobile]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Grupa mare', exact: true })).toBeVisible();
    expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
  });
});

test.describe('generator by role', () => {
  const group = (page: Page, id: string) => page.locator(`details[data-group="${id}"]`);

  test('a first visit starts with a filled example sheet, ready to download', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await expect(page.locator('[data-quick-start="example"]')).toBeVisible();
    await expect(page.getByText('Fișa e goală')).toHaveCount(0);
    await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă PDF/ }).last().click());
    // the generator in steps: everything past step 2 waits closed in „Mai multe opțiuni”, and so do its groups
    await expect(page.locator('[data-more-toggle]')).toHaveAttribute('aria-expanded', 'false');
    await openMoreOptions(page);
    for (const id of ['randuri', 'nivel', 'aspect', 'avansat']) await expect(group(page, id)).not.toHaveAttribute('open', '');
    await group(page, 'avansat').locator('summary').click();
    await expect(page.getByLabel('Pentru stângaci')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('the example never replaces a sheet kept in the browser, not even an emptied one', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await expect(page.locator('[data-quick-start="example"]')).toBeVisible();
    await page.getByRole('button', { name: 'De la zero' }).click();
    await expect(page.locator('[data-quick-start="empty"]')).toBeVisible();
    await page.reload();
    await page.locator('[data-ready]').waitFor();
    await expect(page.locator('[data-quick-start="empty"]')).toBeVisible();
    // a sheet of the visitor's own stays as it was
    await page.getByRole('button', { name: 'Cifrele 1–5' }).click();
    const three = page.locator('#alege').getByRole('button', { name: '3', exact: true });
    await expect(three).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await page.locator('[data-ready]').waitFor();
    await expect(three).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-quick-start]')).toHaveCount(0);
  });

  test('a sheet asked for in the address wins over the example', async ({ page }) => {
    await page.goto('/generator?item=math:add&clasa=CP');
    await page.locator('[data-ready]').waitFor();
    // the sheet first, with what it is in one line, and the download beside it
    await expect(page.locator('[data-opened-summary]')).toContainText('Adunări');
    await expect(page.getByRole('button', { name: /^Descarcă PDF/ }).locator('visible=true')).toBeInViewport();
    await expect(page.locator('[data-quick-start]')).toHaveCount(0);
    await expect(page.locator('[data-chosen-letters]')).toHaveCount(0);
    // its settings on request
    await expect(page.locator('#alege')).toBeHidden();
    await page.locator('[data-change-settings]').click();
    await expect(page.getByRole('button', { name: /^Adunări 3/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('for a parent „Nivel și clasă” names the class, not the programme', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await parentLink(page).click();
    await expect(page).toHaveURL(/\/panou\/parinte$/);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await openMoreOptions(page);
    await expect(group(page, 'nivel')).not.toHaveAttribute('open', '');
    await expect(group(page, 'nivel')).toContainText('clasa lui');
    await group(page, 'nivel').locator('summary').click();
    await expect(group(page, 'nivel')).toHaveAttribute('open', '');
    await expect(group(page, 'nivel').getByText('Clasa copilului')).toBeVisible();
    await expect(group(page, 'nivel').getByText(/programă|competenț/i)).toHaveCount(0);
  });
});
