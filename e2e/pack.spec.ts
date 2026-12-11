import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expectNoSidewaysScroll, expectPdfDownload, openLetterPicker, openMoreActions, watchErrors } from './helpers';

/** „Pachetul meu”: several sheets of the generator in one PDF, for one child or the whole group. */

/** „Adaugă în pachet” is in the „Mai multe” menu of step 3. */
const addToPack = async (page: Page) => {
  await openMoreActions(page);
  await page.locator('[data-pack-add] >> visible=true').click();
};
const packCount = async (page: Page) => {
  await openMoreActions(page);
  return page.locator('[data-pack-count] >> visible=true');
};

/** Pages in a downloaded PDF (jsPDF writes one /Type /Page object per page). */
async function pdfPages(download: import('@playwright/test').Download): Promise<number> {
  const text = (await readFile((await download.path())!)).toString('latin1');
  return (text.match(/\/Type \/Page\b(?!s)/g) ?? []).length;
}

const pagesIn = (label: string) => Number(/\((\d+)(?: de)? pagin/.exec(label)?.[1] ?? NaN);

test('a letters sheet and a math sheet in one pack: reorder, a name, one PDF; then for a group', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await openLetterPicker(page);
  await page.getByRole('button', { name: 'Golește', exact: true }).click();
  await page.getByRole('button', { name: 'A', exact: true }).first().click();
  await page.getByRole('button', { name: 'B', exact: true }).first().click();
  await addToPack(page);
  await expect(await packCount(page)).toHaveText('1');
  // the same sheet twice is refused
  await addToPack(page);
  await expect(page.getByText('Fișa aceasta e deja în pachet.')).toBeVisible();

  await page.getByRole('button', { name: /Matematică/ }).first().click();
  // a category starts with a few example exercises: from zero, then only additions
  await page.getByRole('button', { name: 'Golește', exact: true }).click();
  await page.getByRole('button', { name: /^Adunări 3/ }).click();
  await addToPack(page);
  await expect(await packCount(page)).toHaveText('2');

  // the menu shows the pack too, and opens it
  const badge = page.locator('[data-pack-badge]');
  await expect(badge).toHaveAccessibleName('Pachetul meu: 2 fișe');
  await badge.click();
  const panel = page.getByRole('dialog', { name: /Pachetul meu/ });
  await expect(panel).toBeVisible();
  const titles = panel.locator('[data-pack-title]');
  await expect(titles).toHaveCount(2);
  await expect(titles.nth(0)).toHaveText('Litere: A, B — tipar');
  await expect(titles.nth(1)).toHaveText(/^Matematică: Adunări/);

  // ↑ / ↓ are real buttons, big enough to tap
  const up = panel.getByRole('button', { name: /^Mută mai sus: Matematică/ });
  const box = (await up.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await up.click();
  await expect(titles.nth(0)).toHaveText(/^Matematică: Adunări/);
  await expect(panel.getByRole('button', { name: /^Mută mai sus: Matematică/ })).toBeDisabled();

  await panel.getByLabel('Numele copilului').fill('Ana Maria');
  const download = panel.getByRole('button', { name: /^Descarcă (pachetul|pentru)/ });
  const total = pagesIn((await download.textContent()) ?? '');
  expect(total).toBeGreaterThanOrEqual(2);
  const one = await expectPdfDownload(page, () => download.click());
  expect(await pdfPages(one)).toBe(total);
  expect(one.suggestedFilename()).toMatch(/pachet-Ana-Maria/);
  await expectNoSidewaysScroll(page);

  // the whole group: the pack once per child
  await panel.getByRole('radio', { name: 'Pentru toată grupa' }).click();
  await panel.getByLabel('Numele copiilor').fill('Ana\nMihai\nIoana');
  await expect(panel.locator('[data-pack-group-count]')).toContainText('3 copii');
  const forGroup = panel.getByRole('button', { name: /^Descarcă pentru 3 copii/ });
  expect(pagesIn((await forGroup.textContent()) ?? '')).toBe(3 * total);
  const all = await expectPdfDownload(page, () => forGroup.click());
  expect(await pdfPages(all)).toBe(3 * total);

  // „Deschide în generator” brings a sheet back; Escape closes the panel
  await panel.getByRole('button', { name: /^Deschide în generator: Litere/ }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator('[data-chosen-letters]')).toHaveText('A, B');

  // the pack stays after a reload, and can be emptied
  await page.reload();
  await page.locator('[data-ready]').waitFor();
  await page.locator('[data-pack-badge]').click();
  await expect(panel.locator('[data-pack-title]')).toHaveCount(2);
  await panel.getByRole('button', { name: 'Golește pachetul' }).click();
  await panel.getByRole('button', { name: 'Da, golește' }).click();
  await expect(panel.getByText('Pachetul e gol.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(page.locator('[data-pack-badge]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a broken pack left in the browser does not break the page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/preturi');
  await page.evaluate(() => localStorage.setItem('wizlearner-pack', JSON.stringify({ version: 1, state: { items: [null, { config: { selectedItems: null } }, { title: 'Bună', config: { category: 'math', selectedItems: ['add'] } }] } })));
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await page.locator('[data-pack-badge]').click();
  const panel = page.getByRole('dialog', { name: /Pachetul meu/ });
  await expect(panel.locator('[data-pack-title]')).toHaveText(['Bună']);
  expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
});
