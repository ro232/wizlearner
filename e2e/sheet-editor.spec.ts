import { expect, test, type Download } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import { expectDocxDownload, expectNoSidewaysScroll, expectPdfDownload, watchErrors } from './helpers';

/**
 * „Editează pe fișă”: the sheet's pages large, its text changed in place, a text added, a text deleted,
 * and the PDF and the Word file made from the edited pages. A math sheet with its answers page, so the
 * warning about the answers is asked before the download.
 */

const MATH_SHEET = { state: { config: { category: 'math', selectedItems: ['add'], mathRange: 10, mathAnswers: true } }, version: 2 };

/** The text of a PDF page, where the machine has pdftotext (poppler); null elsewhere. */
async function pdfText(download: Download, pageNo: number): Promise<string | null> {
  try {
    return execFileSync('pdftotext', ['-enc', 'UTF-8', '-f', String(pageNo), '-l', String(pageNo), (await download.path())!, '-']).toString('utf8');
  } catch {
    return null;
  }
}

async function docxText(download: Download): Promise<string> {
  const files = unzipSync(new Uint8Array(await readFile((await download.path())!)));
  const xml = strFromU8(files['word/document.xml']);
  return [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('\n');
}

test('edit the sheet on the page: change a number, add a text, delete a text, download PDF and Word', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript((sheet) => {
    if (!sessionStorage.getItem('e2e-seeded')) {
      localStorage.setItem('wizlearner-last-sheet', JSON.stringify(sheet));
      sessionStorage.setItem('e2e-seeded', '1');
    }
  }, MATH_SHEET);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();

  await page.getByRole('button', { name: 'Editează pe fișă' }).locator('visible=true').click();
  const editor = page.getByTestId('sheet-editor');
  await expect(editor).toBeVisible();
  const sheet = editor.getByTestId('editor-page');
  await expect(sheet).toBeVisible();

  // change a number: a tap on it, the digits typed over it, Enter
  const number = sheet.locator('[data-text]').filter({ hasText: /^\d+$/ }).first();
  const before = (await number.textContent())!;
  await number.click();
  const box = sheet.locator('[data-editing]');
  await expect(box).toBeFocused();
  await page.keyboard.type('42');
  await page.keyboard.press('Enter');
  await expect(box).toHaveCount(0);
  await expect(sheet.locator('[data-text]').filter({ hasText: /^42$/ })).toHaveCount(1);
  expect(before).not.toBe('42');
  await expect(editor.getByTestId('editor-count')).toContainText('o modificare');

  // Esc leaves a text as it was
  const brand = sheet.locator('[data-text]').filter({ hasText: /^Liniatura$/ });
  await brand.click();
  await page.keyboard.type('Altceva');
  await page.keyboard.press('Escape');
  await expect(editor).toBeVisible();
  await expect(brand).toHaveCount(1);

  // add a text: „Adaugă text”, a tap on the page, the words
  await editor.getByTestId('editor-add').click();
  await expect(editor.getByText('Atinge pagina acolo unde vrei textul nou.')).toBeVisible();
  const area = (await sheet.boundingBox())!;
  await page.mouse.click(area.x + area.width * 0.55, area.y + area.height * 0.08);
  await expect(box).toBeFocused();
  await page.keyboard.type('Bravo, Ștefan!');
  await page.keyboard.press('Enter');
  await expect(sheet.locator('[data-text]').filter({ hasText: 'Bravo, Ștefan!' })).toHaveCount(1);

  // delete a text: chosen, then „Șterge”
  const nameLine = sheet.locator('[data-text]').filter({ hasText: /^Nume:/ });
  await nameLine.click();
  await page.keyboard.press('Escape');
  await nameLine.focus();
  await editor.getByTestId('editor-delete').click();
  await expect(nameLine).toHaveCount(0);
  await expect(editor.getByTestId('editor-count')).toContainText('3 modificări');

  // undo / redo
  await editor.getByTestId('editor-undo').click();
  await expect(nameLine).toHaveCount(1);
  await editor.getByTestId('editor-redo').click();
  await expect(nameLine).toHaveCount(0);

  // an exercise page was edited and the sheet has answers: the warning, in the editor and before the download
  await expect(editor.getByTestId('editor-answers-warning')).toContainText('Ai modificat fișa: verifică pagina cu răspunsuri');
  const pdf = await expectPdfDownload(page, async () => {
    await editor.getByTestId('editor-pdf').click();
    await expect(page.getByTestId('answers-dialog')).toBeVisible();
    await page.getByTestId('answers-keep').click();
  });
  // the exercise page has the edits; the answers page is still there (as asked), untouched
  const first = await pdfText(pdf, 1);
  if (first !== null) {
    expect(first).toContain('42');
    expect(first).toContain('Bravo, Ștefan!');
    expect(first).not.toContain('Nume:');
    const answers = (await pdfText(pdf, 2))!;
    expect(answers).toContain('Răspunsuri');
    expect(answers).not.toContain('Nume:');
  }

  const word = await expectDocxDownload(page, () => editor.getByTestId('editor-word').click());
  const docx = await docxText(word);
  expect(docx.split('\n')).toContain('42');
  expect(docx).toContain('Bravo, Ștefan!');
  // „Nume:” neither on the edited page nor on the answers page
  expect(docx).not.toContain('Nume:');

  // „Gata”: back to the generator, the edits kept and said
  await editor.getByTestId('editor-done').click();
  await expect(editor).toBeHidden();
  await expect(page.getByTestId('edits-banner')).toContainText('3 modificări');
  await expect(page.getByTestId('answers-warning')).toBeVisible();
  await expectNoSidewaysScroll(page);

  // the edits survive a reload of the page (this browser session only)
  await page.reload();
  await page.locator('[data-ready]').waitFor();
  await expect(page.getByTestId('edits-banner')).toContainText('3 modificări');

  // „Renunță la modificări”, asked in the page
  await page.getByTestId('edits-banner').getByRole('button', { name: 'Renunță la modificări' }).click();
  await page.getByTestId('discard-confirm').click();
  await expect(page.getByTestId('edits-banner')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('other settings after editing: asked in the page, back to the edited sheet or the edits dropped', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript((sheet) => {
    if (!sessionStorage.getItem('e2e-seeded')) {
      localStorage.setItem('wizlearner-last-sheet', JSON.stringify(sheet));
      sessionStorage.setItem('e2e-seeded', '1');
    }
  }, MATH_SHEET);
  await page.goto('/generator');
  await page.locator('[data-ready]').waitFor();
  await page.getByRole('button', { name: 'Editează pe fișă' }).locator('visible=true').click();
  const editor = page.getByTestId('sheet-editor');
  const brand = editor.locator('[data-text]').filter({ hasText: /^Liniatura$/ });
  await brand.click();
  await page.keyboard.type('Clasa a II-a B');
  await page.keyboard.press('Enter');
  await editor.getByTestId('editor-done').click();
  await expect(page.getByTestId('edits-banner')).toBeVisible();

  // another setting: the sheet changes, the editor's edits no longer fit
  await page.getByRole('button', { name: /Scăderi/ }).first().click();
  const stale = page.getByTestId('stale-dialog');
  await expect(stale).toBeVisible();
  await page.getByTestId('stale-back').click();
  await expect(page.getByTestId('edits-banner')).toBeVisible();

  await page.getByRole('button', { name: /Scăderi/ }).first().click();
  await expect(stale).toBeVisible();
  await page.getByTestId('stale-discard').click();
  await expect(page.getByTestId('edits-banner')).toHaveCount(0);
  expect(errors).toEqual([]);
});
