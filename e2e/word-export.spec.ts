import { expect, test } from '@playwright/test';
import { expectDocxDownload, expectNoSidewaysScroll, startFrom, watchErrors } from './helpers';

/**
 * „Descarcă Word” in the generator: the same sheet as the PDF, as a .docx made in the browser. On a
 * computer and on a phone the button sits in step 3 („Descarcă”), right under „Descarcă PDF”.
 */
test('the generator downloads the sheet as Word, next to the PDF', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await startFrom(page, 'Litera săptămânii');
  await expect(page.locator('[data-chosen-letters]')).toHaveText('Aa, Ăă, Ââ');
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
