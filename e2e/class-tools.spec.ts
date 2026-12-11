import { expect, test, type Download, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { expectNoSidewaysScroll, expectPdfDownload, watchErrors } from './helpers';

/**
 * „Pentru clasă” in step 3 of the generator (components/clasa):
 * - „Variante pentru clasă”: N variants of the sheet in one PDF, labelled „Varianta 1…N”, then their answers (or not);
 * - „Pe tablă”: the sheet on the whole screen, page by page, with a pen, the answers on request, the drawing cleared.
 * Every test opens its own page (no history navigation: WebKit crashes after pushState + goBack).
 */

const MATH_SHEET = { state: { config: { category: 'math', selectedItems: ['add'], mathRange: 10, mathAnswers: true } }, version: 2 };

async function openSheet(page: Page) {
  await page.addInitScript((sheet) => {
    if (!sessionStorage.getItem('e2e-seeded')) {
      localStorage.setItem('wizlearner-last-sheet', JSON.stringify(sheet));
      sessionStorage.setItem('e2e-seeded', '1');
    }
  }, MATH_SHEET);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
}

/** The text of a PDF page, and its number of pages, where the machine has poppler; null elsewhere. */
async function pdfInfo(download: Download): Promise<{ pages: number; text: (n: number) => string } | null> {
  const path = (await download.path())!;
  try {
    const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [path]).toString())![1]);
    return { pages, text: (n) => execFileSync('pdftotext', ['-enc', 'UTF-8', '-f', String(n), '-l', String(n), path, '-']).toString('utf8') };
  } catch {
    return null;
  }
}

test('variants for the class: one PDF with each variant labelled, then the answers, or without them', async ({ page }) => {
  const errors = watchErrors(page);
  await openSheet(page);
  await page.locator('[data-action="class-variants"]').click();
  const dialog = page.getByTestId('class-variants');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Variante pentru clasă' })).toBeVisible();
  await expect(dialog.getByTestId('class-variants-count')).toHaveValue('4');
  // a math sheet: 1 page and 1 answers page for each of the 4 variants
  await expect(dialog.getByTestId('class-variants-summary')).toContainText('4 variante, 8 pagini');
  await expect(dialog.getByTestId('class-variants-cycle')).toHaveCount(0);
  const free = await dialog.getByTestId('class-variants-limit').isVisible();
  if (free) await expect(dialog.getByTestId('class-variants-limit')).toContainText('până la 4 variante');

  const withAnswers = await expectPdfDownload(page, () => dialog.getByTestId('class-variants-pdf').click());
  expect(withAnswers.suggestedFilename()).toMatch(/^Liniatura-4-variante-\d{4}-\d{2}-\d{2}\.pdf$/);
  const info = await pdfInfo(withAnswers);
  if (info) {
    expect(info.pages).toBe(8);
    expect(info.text(1)).toContain('Varianta 1');
    expect(info.text(4)).toContain('Varianta 4');
    expect(info.text(5)).toContain('Răspunsuri');
    expect(info.text(5)).toContain('Varianta 1');
    expect(info.text(1)).not.toBe(info.text(2).replace('Varianta 2', 'Varianta 1'));
  }

  await dialog.getByTestId('class-variants-no-answers').check();
  await expect(dialog.getByTestId('class-variants-summary')).toContainText('4 variante, 4 pagini');
  const without = await expectPdfDownload(page, () => dialog.getByTestId('class-variants-pdf').click());
  expect(without.suggestedFilename()).toContain('fara-raspunsuri');
  const info2 = await pdfInfo(without);
  if (info2) expect(info2.pages).toBe(4);

  await dialog.getByRole('button', { name: 'Închide' }).click();
  await expect(dialog).toBeHidden();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('variants for the class: the free plan stops at 4 and offers the full plan', async ({ page }) => {
  await openSheet(page);
  await page.locator('[data-action="class-variants"]').click();
  const dialog = page.getByTestId('class-variants');
  await expect(dialog.getByTestId('class-variants-summary')).toBeVisible();
  test.skip(!(await dialog.getByTestId('class-variants-limit').isVisible()), 'the site is open to everyone: no plan limit');
  await dialog.getByRole('button', { name: /^20/ }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Acest conținut este în varianta completă' })).toBeVisible();
});

/** How many pixels of the drawing layer are painted. */
const inked = (page: Page) =>
  page.getByTestId('whiteboard-ink').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });

test('the sheet on the whiteboard: large, a pen line, the answers, the drawing cleared, closed', async ({ page }) => {
  const errors = watchErrors(page);
  await openSheet(page);
  await page.locator('[data-action="whiteboard"]').click();
  const board = page.getByTestId('whiteboard');
  await expect(board).toBeVisible();
  const sheet = board.getByTestId('whiteboard-sheet');
  await expect(sheet).toBeVisible();
  await expect(board.getByTestId('whiteboard-page')).toContainText('pagina 1 din 1');
  // the page takes most of the screen (its width on a phone, its height on a large screen)
  const box = (await sheet.boundingBox())!;
  const view = page.viewportSize()!;
  expect(Math.max(box.width / view.width, box.height / view.height)).toBeGreaterThan(0.6);

  // a line with the pen
  const ink = board.getByTestId('whiteboard-ink');
  const area = (await ink.boundingBox())!;
  await page.mouse.move(area.x + area.width * 0.2, area.y + area.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * 0.7, area.y + area.height * 0.35, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => inked(page)).toBeGreaterThan(50);

  // the answers page after the pupils' page, the drawing stays with its page
  await board.getByTestId('whiteboard-answers').click();
  await expect(sheet).toHaveAttribute('data-answer', 'true');
  await expect(board.getByTestId('whiteboard-page')).toContainText('răspunsuri, pagina 1 din 1');
  await expect.poll(() => inked(page)).toBe(0);
  await board.getByTestId('whiteboard-prev').click();
  await expect(sheet).not.toHaveAttribute('data-answer', 'true');
  await expect.poll(() => inked(page)).toBeGreaterThan(50);
  await page.keyboard.press('ArrowRight');
  await expect(sheet).toHaveAttribute('data-answer', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(sheet).not.toHaveAttribute('data-answer', 'true');

  // the drawing cleared
  await board.getByTestId('whiteboard-clear').click();
  await expect.poll(() => inked(page)).toBe(0);

  await board.getByTestId('whiteboard-zoom').click();
  await expect(board.getByTestId('whiteboard-zoom')).toHaveAttribute('aria-pressed', 'true');
  await board.getByTestId('whiteboard-close').click();
  await expect(board).toBeHidden();
  await expect(page.locator('[data-action="whiteboard"]')).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
