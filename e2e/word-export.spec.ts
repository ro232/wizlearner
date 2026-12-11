import { expect, test } from '@playwright/test';
import { expectDocxDownload, expectNoSidewaysScroll, watchErrors } from './helpers';

/**
 * „Descarcă Word” in the generator: the same sheet as the PDF, as a .docx made in the browser. On a
 * computer the button sits in the row next to „Descarcă PDF”; on phones and tablets under the sheet.
 */
test('the generator downloads the sheet as Word, next to the PDF', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await page.getByRole('button', { name: 'Litera săptămânii' }).click();
  await expect(page.getByText('Pe fișă', { exact: true })).toBeVisible();
  const word = page.getByRole('button', { name: 'Descarcă Word (text editabil)' }).locator('visible=true');
  await expect(word).toHaveCount(1);
  const download = await expectDocxDownload(page, () => word.click());
  if (process.env.SAVE_WORD_DIR) await download.saveAs(`${process.env.SAVE_WORD_DIR}/${info.project.name}.docx`);
  await expect(page.getByText(/descărcată în Word/).first()).toBeVisible();
  // the PDF stays the main button
  await expect(page.getByRole('button', { name: /^Descarcă PDF/ }).locator('visible=true')).toHaveCount(1);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
