import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, openMoreActions, openMoreOptions, openSettings, watchErrors } from './helpers';

/**
 * „Citire și scriere”, the word work (words-pages.ts): „Completează literele care lipsesc”, „Ordonează literele”,
 * „Alcătuiește propoziția” — found in the picker of „Jocuri”, another variant, the answers page, the PDF, the pack.
 */

const download = (page: Page) => page.getByRole('button', { name: /^Descarcă PDF/ }).last();

const KINDS = [
  { title: 'completează literele care lipsesc', free: 'CP: o vocală', search: 'literele care lipsesc' },
  { title: 'ordonează literele', free: 'CP: 3–4 litere', search: 'ordonează literele' },
  { title: 'alcătuiește propoziția', free: 'CP: 3 cuvinte', search: 'alcatuieste' },
];

async function openGames(page: Page) {
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await page.getByRole('button', { name: /Jocuri/ }).first().click();
  await expect(page.locator('#set-filter')).toBeVisible();
}

for (const kind of KINDS) {
  test(`${kind.title}: found by name, another variant, answers, the PDF`, async ({ page }) => {
    const errors = watchErrors(page);
    await openGames(page);
    // typed without diacritics too, as people type on a phone
    await page.locator('#set-filter').fill(kind.search);
    const button = page.getByRole('button', { name: `Citire și scriere: ${kind.title}: ${kind.free}`, exact: true });
    await expect(button).toBeVisible();
    // the other kinds of sets are filtered out
    for (const other of KINDS.filter((k) => k !== kind)) await expect(page.getByRole('button', { name: new RegExp(`^Citire și scriere: ${other.title}:`) })).toHaveCount(0);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    // „Altă variantă”: another draw of the same set
    await page.locator('[data-variant-button]').first().click();
    await expect(page.locator('[data-variant-note]').first()).toContainText('Varianta 2');
    await openMoreOptions(page, 'raspunsuri');
    await page.getByLabel('Pagină cu răspunsuri la final').check();
    await expectNoSidewaysScroll(page);
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });
}

test('the three kinds in the picker on a narrow phone: every set a button big enough to tap, nothing sticks out', async ({ page }) => {
  test.skip(!isPhone(page), 'the phone layout');
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await openGames(page);
  await page.locator('#set-filter').fill('citire și scriere');
  for (const kind of KINDS) {
    const sets = page.getByRole('button', { name: new RegExp(`^Citire și scriere: ${kind.title}: `) });
    expect(await sets.count(), kind.title).toBeGreaterThanOrEqual(4);
    for (const b of await sets.all()) {
      await b.scrollIntoViewIfNeeded();
      const box = (await b.boundingBox())!;
      expect(box.height, (await b.textContent()) ?? '').toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      // the whole label is on the button, not cut
      expect(await b.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
  }
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a link to one set opens it in its class; it goes into the pack', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/generator?item=games%3Asent%3A1&clasa=CP');
  await page.locator('[data-ready]').waitFor();
  // the sheet first, named in one line; in its settings, the set is on the sheet
  await expect(page.locator('[data-opened-summary]')).toContainText(/alcătuiește propoziția/i);
  await openSettings(page);
  await expect(page.locator('[data-sheet-content]')).toContainText(/alcătuiește propoziția/i);
  await openMoreActions(page);
  await page.locator('[data-pack-add] >> visible=true').click();
  await openMoreActions(page);
  await expect(page.locator('[data-pack-count] >> visible=true')).toHaveText('1');
  await page.locator('[data-pack-badge]').click();
  const panel = page.getByRole('dialog', { name: /Pachetul meu/ });
  await expect(panel.locator('[data-pack-title]')).toHaveText(/^Joc: Alcătuiește propoziția/);
  await expectPdfDownload(page, () => panel.getByRole('button', { name: /^Descarcă (pachetul|pentru)/ }).click());
  expect(errors).toEqual([]);
});
