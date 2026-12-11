import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, openMoreOptions, openSettings, watchErrors } from './helpers';

/**
 * „Aranjarea paginii” (worksheet/compose.ts) in the generator: the teacher's instruction, the columns, how much of the
 * page the exercise takes and a second exercise under it — a printable sheet in three steps (choose, arrange, download).
 */

const download = (page: Page) => page.getByRole('button', { name: /^Descarcă PDF/ }).last();
const panel = (page: Page) => page.locator('[data-page-layout]');

async function open(page: Page, item: string, level: string) {
  await page.goto(`/generator?item=${item}&clasa=${level}`);
  await page.locator('[data-ready]').waitFor();
  // a ready-made sheet opens with the sheet first; „Aranjarea paginii” is in „Mai multe opțiuni”
  await openSettings(page);
  await openMoreOptions(page, 'randuri');
  await expect(panel(page)).toBeVisible();
}

test('adunări on half the page, compară numerele under them, the teacher’s instruction, three columns: kept on reload, printed', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'math:add', 'CP');
  const p = panel(page);
  // the suggestion is the sheet's own instruction, one click away
  await p.locator('[data-use-suggestion]').click();
  await expect(p.locator('[data-instruction]')).toHaveValue('Calculează și scrie rezultatul în căsuță.');
  await p.locator('[data-instruction]').fill('Scrie rezultatul. Apoi compară numerele.');
  await p.getByRole('button', { name: '3 coloane', exact: true }).click();
  await p.getByRole('button', { name: '1/2 din pagină', exact: true }).click();
  await expect(p.locator('[data-page-rest]')).toBeVisible();
  await p.getByRole('button', { name: /Alt exercițiu/ }).click();
  const picker = p.locator('[data-second-picker]');
  await picker.getByRole('button', { name: 'Compară numerele', exact: true }).click();
  await expect(picker.getByRole('button', { name: 'Compară numerele', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(p.locator('[data-layout-problem]')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectPdfDownload(page, () => download(page).click());
  // the sheet is remembered as it was arranged
  await page.reload();
  await page.locator('[data-ready]').waitFor();
  await expect(panel(page).locator('[data-instruction]')).toHaveValue('Scrie rezultatul. Apoi compară numerele.');
  await expect(panel(page).getByRole('button', { name: '1/2 din pagină', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('too many columns for the numbers: a clear message that names how many fit', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'math:seq', 'II');
  await panel(page).getByRole('button', { name: '4 coloane', exact: true }).click();
  await expect(panel(page).locator('[data-layout-problem]')).toContainText(/nu încape pe 4 coloane/);
  await panel(page).getByRole('button', { name: '1 coloană', exact: true }).click();
  await expect(panel(page).locator('[data-layout-problem]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('letters: an instruction and free lines under the rows, no columns', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'letters:A', 'CP');
  const p = panel(page);
  await expect(p.getByRole('button', { name: '2 coloane', exact: true })).toHaveCount(0);
  await p.locator('[data-instruction]').fill('Scrie de 3 ori fiecare literă.');
  await p.getByRole('button', { name: '3/4 din pagină', exact: true }).click();
  await expect(p.getByRole('button', { name: /Alt exercițiu/ })).toHaveCount(0);
  await p.getByRole('button', { name: /Liber gol/ }).click();
  await expectPdfDownload(page, () => download(page).click());
  expect(errors).toEqual([]);
});
