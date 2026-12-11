import { expect, type Download, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

/** Collect page errors and console errors (fonts, analytics and the like excluded). */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => {
    // WebKit reports the Next.js prefetches (?_rsc=…) it cancels when the page is left as
    // „… due to access control checks.”: an aborted request of the browser, not an error of the page.
    if (/_rsc=.*access control checks/.test(e.message)) return;
    errors.push(`pageerror: ${e.message}`);
  });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/favicon|fonts\.g|posthog|Failed to load resource|supabase/i.test(t)) return;
    errors.push(`console: ${t}`);
  });
  return errors;
}

/** Nothing on the page sticks out to the side (no sideways scrolling on a phone). */
export async function expectNoSidewaysScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

/** Click and wait for the download; check it is a real, non-empty PDF. */
export async function expectPdfDownload(page: Page, click: () => Promise<unknown>): Promise<Download> {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 45_000 }), click()]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  const path = await download.path();
  const bytes = await readFile(path!);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length, 'PDF too small to hold a page').toBeGreaterThan(3_000);
  return download;
}

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1000) < 700;

/** Click and wait for the download; check it is a real Word file (a zip with the document in it). */
export async function expectDocxDownload(page: Page, click: () => Promise<unknown>): Promise<Download> {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 45_000 }), click()]);
  expect(download.suggestedFilename()).toMatch(/\.docx$/);
  const path = await download.path();
  const bytes = await readFile(path!);
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.includes(Buffer.from('word/document.xml')), 'no document in the .docx').toBe(true);
  expect(bytes.length, 'Word file too small to hold a page picture').toBeGreaterThan(20_000);
  return download;
}

/** The groups inside „Mai multe opțiuni” on /generator. */
export type MoreGroup = 'randuri' | 'cuvinte' | 'raspunsuri' | 'nivel' | 'aspect' | 'avansat';

/**
 * The generator in steps: everything past the few choices of step 2 waits closed in „Mai multe opțiuni”.
 * Opens it (if closed) and, when given, one of its groups (if closed). Both are remembered in the browser.
 */
export async function openMoreOptions(page: Page, group?: MoreGroup) {
  const toggle = page.locator('[data-more-toggle]');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  if (!group) return;
  const details = page.locator(`details[data-group="${group}"]`);
  if ((await details.getAttribute('open')) === null) await details.locator('summary').click();
  await expect(details).toHaveAttribute('open', '');
}

/** „Alege literele”: the grid of letters waits closed behind the letters already on the sheet; opens it. */
export async function openLetterPicker(page: Page) {
  const toggle = page.locator('[data-letter-picker-toggle]');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/** A sheet opened from the library shows the sheet first: „Schimbă setările” brings back steps 1 and 2. */
export async function openSettings(page: Page) {
  const toggle = page.locator('[data-change-settings]');
  if ((await toggle.count()) && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

/** „Mai multe” in step 3 (save, pack, homework, share): opens the small menu. */
export async function openMoreActions(page: Page) {
  const toggle = page.locator('[data-more-actions]');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

/** A ready-made start („Litera săptămânii”…): above the example sheet they wait behind „Alte exemple”. */
export async function startFrom(page: Page, title: string) {
  const toggle = page.locator('[data-quick-start-toggle]');
  if ((await toggle.count()) && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await page.getByRole('button', { name: title, exact: true }).click();
}
