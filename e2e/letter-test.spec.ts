import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, openLetterPicker, openSettings, watchErrors } from './helpers';

/**
 * „Test scurt” after a letter (letter-test-panel.tsx, letter-test-pages.ts): the third kind of letter sheet. On the free
 * plan (a build without NEXT_PUBLIC_OPEN_ACCESS) the preset's M is locked: the test takes B, a free letter.
 */

const download = (page: Page) => page.getByRole('button', { name: /^Descarcă PDF/ }).last();
const pageCount = async (page: Page) => {
  const text = (await page.locator('[data-letter-test-panel] [data-page-count]').textContent()) ?? '';
  return text === 'Iese o pagină' ? 1 : Number(/Ies (\d+)/.exec(text)?.[1]);
};
const letter = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const kind = (page: Page, name: RegExp) => page.locator('[data-sheet-kind]').getByRole('button', { name });

test.describe('test scurt după literă', () => {
  test('the ready-made test: another letter, another variant, without the answers page, the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator?fisa=test-litera&clasa=CP');
    await page.locator('[data-ready]').waitFor();
    await openSettings(page);
    await openLetterPicker(page);
    const panel = page.locator('[data-letter-test-panel]');
    await expect(panel).toBeVisible();
    await expect(kind(page, /Test scurt/)).toHaveAttribute('aria-pressed', 'true');
    await expect(kind(page, /Lecția literei/)).toHaveAttribute('aria-pressed', 'false');
    const tasks = panel.locator('[data-test-task]');
    const free = (await page.getByRole('button', { name: 'M (varianta completă)', exact: true }).count()) > 0;
    if (free) await expect(panel.locator('[data-test-empty]')).toContainText('varianta completă');
    else await expect(tasks).toHaveCount(5);

    // another letter: the tasks name it
    await letter(page, 'B').click();
    await expect(tasks).toHaveCount(5);
    await expect(letter(page, 'B')).toHaveAttribute('aria-pressed', 'true');
    await expect(tasks.first()).toContainText('1. Încercuiește litera B.');
    await expect(tasks.nth(1)).toContainText('începe cu B');

    // „Altă variantă”: the same letter, other letters around it and other pictures
    const variant = page.locator('[data-variant-button]').first();
    await variant.click();
    await expect(page.locator('[data-variant-note]').first()).toContainText('Varianta 2: aceeași literă');

    // the preset prints the answers page; the class set is printed without it
    await expect.poll(() => pageCount(page)).toBe(2);
    const answers = panel.locator('[data-test-answers]');
    await expect(answers).toBeChecked();
    await answers.uncheck();
    await expect.poll(() => pageCount(page)).toBe(1);
    await expect(download(page)).toBeVisible();
    await expectPdfDownload(page, () => download(page).click());
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('the three kinds of letter sheet: from the lesson to the test of its letter and back; big enough to tap', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator?fisa=lectia-literei&clasa=CP');
    await page.locator('[data-ready]').waitFor();
    await openSettings(page);
    await openLetterPicker(page);
    const free = (await page.getByRole('button', { name: 'M (varianta completă)', exact: true }).count()) > 0;
    if (free) await letter(page, 'C').click();
    await expect(page.locator('[data-lesson-panel]')).toBeVisible();
    for (const name of [/Litere la alegere/, /Lecția literei/, /Test scurt/]) {
      const box = await kind(page, name).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      // three side by side, on a phone too
      if (isPhone(page)) expect(box!.width).toBeGreaterThan(90);
    }
    await kind(page, /Test scurt/).click();
    await expect(page.locator('[data-letter-test-panel]')).toBeVisible();
    await expect(page.locator('[data-lesson-panel]')).toHaveCount(0);
    // the letter stays
    await expect(letter(page, free ? 'C' : 'M')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-test-task]').first()).toContainText(`litera ${free ? 'C' : 'M'}`);
    await kind(page, /Lecția literei/).click();
    await expect(page.locator('[data-lesson-panel]')).toBeVisible();
    await expect(letter(page, free ? 'C' : 'M')).toHaveAttribute('aria-pressed', 'true');
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
});
