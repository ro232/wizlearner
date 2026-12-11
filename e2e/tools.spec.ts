import { expect, test } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, isPhone, openLetterPicker, openMoreOptions, startFrom, watchErrors } from './helpers';

const download = (page: import('@playwright/test').Page) => page.getByRole('button', { name: /^Descarcă PDF/ }).last();
/** „Aspect” (how the letters look) waits closed in „Mai multe opțiuni”: open it. */
const openAspect = (page: import('@playwright/test').Page) => openMoreOptions(page, 'aspect');
/** Another category starts with a few example items: empty it to choose from zero. */
const switchTo = async (page: import('@playwright/test').Page, category: RegExp) => {
  await page.getByRole('button', { name: category }).first().click();
  await page.getByRole('button', { name: 'Golește', exact: true }).click();
};

test.describe('generator', () => {
  test('a ready-made start, then the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await startFrom(page, 'Litera săptămânii');
    await expect(page.locator('[data-chosen-letters]')).toHaveText('Aa, Ăă, Ââ');
    await expectPdfDownload(page, () => download(page).click());
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('letters, levels and trace styles change the sheet without errors', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await openLetterPicker(page);
    await page.getByRole('button', { name: 'A', exact: true }).first().click();
    await openMoreOptions(page, 'nivel');
    for (const level of ['Mijlociu', 'Avansat', 'Început']) await page.getByRole('button', { name: new RegExp(`^${level}`) }).click();
    await openAspect(page);
    await page.getByRole('button', { name: /Literele de trasat: Puncte/ }).click();
    await page.getByRole('button', { name: 'Dese', exact: true }).click();
    await page.getByRole('button', { name: /de mână/ }).first().click();
    await expect(page.getByText(/rând|rânduri/).first()).toBeVisible();
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });

  test('rows for each letter: the first page fills up before a second one is added, then the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await openLetterPicker(page);
    await page.getByRole('button', { name: 'Golește', exact: true }).click();
    await page.getByRole('button', { name: 'A', exact: true }).first().click();
    await page.getByRole('button', { name: 'B', exact: true }).first().click();
    await openMoreOptions(page, 'randuri');
    const list = page.locator('[data-item-rows]');
    await expect(list.locator('[data-item]')).toHaveCount(2);
    await expect(list.locator('[data-page-count]')).toHaveText('Iese o pagină');
    const more = page.getByRole('button', { name: 'Mai multe rânduri pentru B' });
    // a real button, big enough to tap
    const box = (await more.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    for (let i = 0; i < 3; i++) await more.click();
    await expect(list.locator('[data-item="B"] output')).toHaveText('4');
    await expect(list.locator('[data-item="A"] output')).toHaveText('1');
    // 5 rows still fit on the first page (not only „Rânduri pe pagină”, 4)
    await expect(list.locator('[data-page-count]')).toHaveText('Iese o pagină');
    for (let i = 0; i < 4; i++) await more.click();
    await expect(list.locator('[data-item="B"] output')).toHaveText('8');
    await expect(list.locator('[data-page-count]')).toHaveText('Ies 2 pagini');
    await expect(page.getByRole('button', { name: 'Mai puține rânduri pentru A' })).toBeDisabled();
    await expectPdfDownload(page, () => download(page).click());
    // „Toate la fel” gives every letter the same count again
    await page.getByRole('button', { name: 'Mai multe rânduri pentru toate' }).click();
    await expect(list.locator('[data-item="B"] output')).toHaveText('2');
    await expect(list.locator('[data-item="A"] output')).toHaveText('2');
    await expect(list.locator('[data-page-count]')).toHaveText('Iese o pagină');
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a locked letter opens the plans, not a broken sheet', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await openLetterPicker(page);
    const locked = page.getByRole('button', { name: 'M (varianta completă)' });
    await locked.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(/varianta completă/i).first()).toBeVisible();
    // a real dialog: the close button is big enough to tap, Tab stays inside, Escape closes, focus goes back
    const close = dialog.getByRole('button', { name: 'Închide' });
    // (polled: the window grows into place for a moment)
    await expect.poll(async () => Math.min((await close.boundingBox())!.width, (await close.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(locked).toBeFocused();
    // … and a click outside closes it too
    await locked.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog).toHaveCount(0);
  });

  test('the name can be corrected after „Trasează-l” without emptying the sheet', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await page.getByLabel('Numele copilului').fill('Stefanut');
    await page.getByRole('button', { name: 'Trasează-l' }).click();
    await page.getByLabel('Numele copilului').fill('Ștefănuț');
    // the traced name is a word to trace: „Mai multe opțiuni” says so while closed, and lists it inside
    await expect(page.locator('[data-more-changed]')).toBeVisible();
    await openMoreOptions(page, 'cuvinte');
    await expect(page.getByRole('button', { name: 'Scoate Ștefănuț' }).first()).toBeVisible();
    await expect(page.getByText(/Nu apar pe fișă/)).toHaveCount(0);
    await expect(download(page)).toBeEnabled();
  });

  test('the example word in the box can be traced for free; math has no „Trasează-l”', async ({ page }) => {
    await page.goto('/generator');
    // Enter does nothing until React has taken over the page
    await page.locator('[data-ready]').waitFor();
    await openMoreOptions(page, 'cuvinte');
    const box = page.getByLabel('Cuvinte de trasat');
    const example = ((await box.getAttribute('placeholder')) ?? '').replace(/^ex\.\s*/, '').split(',')[0].trim();
    await box.fill(example);
    await box.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: `Scoate ${example}` }).first()).toBeVisible();
    await switchTo(page, /Matematică/);
    await page.getByRole('button', { name: /^Adunări 3/ }).click();
    await page.getByLabel('Numele copilului').fill('Ada');
    await expect(page.getByRole('button', { name: 'Trasează-l' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Adunări 3/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('the download button is on screen without scrolling', async ({ page }, info) => {
    test.skip(info.project.name !== 'pc-chrome', 'layout check for a laptop screen');
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    // a click that does not scroll the page to the letter
    await page.locator('[data-letter-picker-toggle]').dispatchEvent('click');
    await page.getByRole('button', { name: 'E', exact: true }).first().dispatchEvent('click');
    await expect(page.locator('[data-chosen-letters]')).toContainText('E');
    await expect.poll(async () => (await download(page).boundingBox())!.y + (await download(page).boundingBox())!.height).toBeLessThanOrEqual(768);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('on a phone, a small copy of the sheet follows the settings and opens large', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 1366) >= 1024, 'phones and tablets only');
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    const thumb = page.getByTestId('preview-thumb');
    // the big preview is on screen: no copy
    await startFrom(page, 'Litera săptămânii');
    await page.locator('section[aria-label="Previzualizare"] canvas').scrollIntoViewIfNeeded();
    await expect(page.locator('section[aria-label="Previzualizare"] canvas')).toBeVisible();
    await expect(thumb).toBeHidden();
    // further down, a change shows in the copy
    await openAspect(page);
    const dots = page.getByRole('button', { name: /Literele de trasat: Puncte/ });
    await dots.scrollIntoViewIfNeeded();
    await expect(thumb).toBeVisible();
    await dots.click();
    await expect(thumb).not.toHaveAttribute('data-updating');
    // typing (the keyboard is up): out of the way
    const name = page.getByLabel('Numele copilului');
    await name.focus();
    await expect(thumb).toBeHidden();
    await name.blur();
    await dots.scrollIntoViewIfNeeded();
    await expect(thumb).toBeVisible();
    // a tap: the sheet on the whole screen, ×2, Esc closes and focus comes back
    await thumb.click();
    const dialog = page.getByTestId('preview-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('canvas')).toBeVisible();
    await dialog.getByTestId('preview-zoom').click();
    await expect(dialog.getByTestId('preview-zoom')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(thumb).toBeFocused();
    // the close button works too
    await thumb.click();
    await dialog.getByTestId('preview-close').click();
    await expect(dialog).toBeHidden();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('the sheet opens large from the preview', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await startFrom(page, 'Litera săptămânii');
    await page.getByTestId('preview-enlarge').click();
    const dialog = page.getByTestId('preview-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('canvas')).toBeVisible();
    await dialog.getByRole('button', { name: 'Închide' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('preview-enlarge')).toBeFocused();
  });

  test('a broken value left in the browser does not break the page', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/preturi');
    await page.evaluate(() => localStorage.setItem('wizlearner-last-sheet', JSON.stringify({ state: { config: { customWords: null, selectedItems: null, childName: null } }, version: 1 })));
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await expect(page.getByRole('heading', { name: /Ce exersezi/ })).toBeVisible();
    await startFrom(page, 'Litera săptămânii');
    await expect(page.locator('[data-chosen-letters]')).toHaveText('Aa, Ăă, Ââ');
    // leaving /preturi while it still preloads its links logs cancelled requests: not errors of the page
    expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
  });

  test('without the font no broken PDF is made: a clear message instead', async ({ page }) => {
    await page.route('**/fonts/*.ttf', (r) => r.abort());
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await switchTo(page, /Matematică/);
    await page.getByRole('button', { name: /^Scăderi/ }).click();
    let downloaded = false;
    page.on('download', () => (downloaded = true));
    await download(page).click();
    await expect(page.getByRole('alert').filter({ hasText: /fontul/ }).first()).toBeVisible();
    await expect(download(page)).toBeEnabled();
    expect(downloaded).toBe(false);
  });

  test('math: every exercise type, a new set, answers, the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await switchTo(page, /Matematică/);
    await page.locator('[data-math-all]').click();
    for (const t of [/^Compară numerele/, /^Adunări 3/, /^Scăderi/, /^Completează șirul/]) await page.getByRole('button', { name: t }).click();
    await page.getByRole('button', { name: /Alte exerciții/ }).click();
    await openMoreOptions(page, 'raspunsuri');
    await page.getByLabel('Pagină cu răspunsuri').check();
    await expect(page.getByText(/pagini/).first()).toBeVisible();
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });

  test('math: „Cu trei termeni” among the usual exercises, additions only or mixed, the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await switchTo(page, /Matematică/);
    // in view without opening „Toate exercițiile”
    const three = page.getByRole('button', { name: /^Cu trei termeni/ });
    await three.click();
    await expect(three).toHaveAttribute('aria-pressed', 'true');
    const options = page.locator('[data-three-options]');
    await expect(options.getByRole('button', { name: 'Adunări și scăderi' })).toHaveAttribute('aria-pressed', 'true');
    await options.getByRole('button', { name: 'Doar adunări' }).click();
    await expect(options.getByRole('button', { name: 'Doar adunări' })).toHaveAttribute('aria-pressed', 'true');
    for (const b of await options.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expectNoSidewaysScroll(page);
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });

  test('math: the tables, partial with half the results missing, answers, the PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await switchTo(page, /Matematică/);
    await page.locator('[data-math-all]').click();
    await page.getByRole('button', { name: /^Tabla adunării \/ înmulțirii/ }).click();
    const options = page.locator('[data-tables-options]');
    await options.getByRole('button', { name: 'Înmulțire' }).click();
    // the table of 2 is chosen and free; the others belong to the full plan (unless the site is open to everyone)
    await expect(options.getByRole('button', { name: /^Tabla cu 2$/ })).toHaveAttribute('aria-pressed', 'true');
    const five = options.getByRole('button', { name: /^Tabla cu 5/ });
    const locked = /varianta completă/.test((await five.getAttribute('aria-label')) ?? '');
    if (!locked) await five.click();
    await options.getByRole('button', { name: 'Parțială' }).click();
    await options.getByRole('button', { name: 'Jumătate' }).click();
    await expect(options.getByRole('button', { name: 'Jumătate' })).toHaveAttribute('aria-pressed', 'true');
    await expect(five).toHaveAttribute('aria-pressed', locked ? 'false' : 'true');
    // every control of the tables is big enough for a finger
    for (const b of await options.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: /Alte exerciții/ }).click();
    await openMoreOptions(page, 'raspunsuri');
    await page.getByLabel('Pagină cu răspunsuri').check();
    await expectNoSidewaysScroll(page);
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });

  test('math: „Semnul înmulțirii” ×, only where there is a multiplication, then the tables PDF', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await switchTo(page, /Matematică/);
    const sign = page.locator('[data-mul-sign]');
    // additions alone: nothing to choose
    await page.getByRole('button', { name: /^Adunări 3/ }).click();
    await expect(sign).toHaveCount(0);
    await page.getByRole('button', { name: /^Adunări 3/ }).click();
    await page.locator('[data-math-all]').click();
    await page.getByRole('button', { name: /^Tabla adunării \/ înmulțirii/ }).click();
    const options = page.locator('[data-tables-options]');
    await options.getByRole('button', { name: 'Adunare' }).click();
    await expect(sign).toHaveCount(0);
    await options.getByRole('button', { name: 'Înmulțire' }).click();
    // „Semnul înmulțirii” is with the answers, in „Mai multe opțiuni”
    await openMoreOptions(page, 'raspunsuri');
    await expect(sign).toBeVisible();
    const dot = sign.getByRole('button', { name: /punct/ });
    const cross = sign.getByRole('button', { name: /cruce/ });
    await expect(dot).toHaveAttribute('aria-pressed', 'true');
    await cross.click();
    await expect(cross).toHaveAttribute('aria-pressed', 'true');
    await expect(dot).toHaveAttribute('aria-pressed', 'false');
    await expect(sign).toContainText('3 × 4 = 12');
    for (const b of [dot, cross]) {
      const box = (await b.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    // the choice stays after a reload (the sheet is kept in the browser)
    await page.reload();
    await page.locator('[data-ready]').waitFor();
    // the open groups are remembered too
    await expect(page.locator('[data-mul-sign]').getByRole('button', { name: /cruce/ })).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Pagină cu răspunsuri').check();
    await expectNoSidewaysScroll(page);
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });
});

test.describe('generator for a first-time visitor', () => {
  test('another category starts with example items, so the PDF works at once', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await page.getByRole('button', { name: /Cifre/ }).first().click();
    for (const d of ['1', '2', '3']) await expect(page.locator('#alege').getByRole('button', { name: d, exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(download(page)).toBeEnabled();
    await expect(page.locator('[data-empty-reason]')).toHaveCount(0);
    await page.getByRole('button', { name: /Matematică/ }).first().click();
    await expect(page.getByRole('button', { name: /^Adunări 3/ })).toHaveAttribute('aria-pressed', 'true');
    await expectPdfDownload(page, () => download(page).click());
    expect(errors).toEqual([]);
  });

  test('an emptied sheet says why it cannot be downloaded, and shows where to fix it', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await page.getByRole('button', { name: /Forme/ }).first().click();
    await page.getByRole('button', { name: 'Golește', exact: true }).click();
    await expect(download(page)).toBeDisabled();
    const reason = page.locator('[data-empty-reason] >> visible=true');
    await expect(reason).toContainText('Alege cel puțin o formă');
    const show = reason.getByRole('button', { name: 'Arată-mi unde' });
    expect((await show.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await show.click();
    await expect(page.locator('#alege')).toBeFocused();
    await expect(page.locator('#alege')).toBeInViewport();
    await page.getByRole('button', { name: 'cerc', exact: true }).click();
    await expect(download(page)).toBeEnabled();
    await expect(page.locator('[data-empty-reason] >> visible=true')).toHaveCount(0);
  });

  test('three steps; the child’s name in step 2; everything else waits in „Mai multe opțiuni”, remembered', async ({ page }) => {
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    for (const name of [/1\. Ce exersezi/, /2\. Alege/, /3\. Descarcă/]) await expect(page.getByRole('heading', { name })).toBeVisible();
    // the name: after the letters, before „Mai multe opțiuni”
    const name = (await page.getByLabel('Numele copilului').boundingBox())!;
    const picker = (await page.locator('#alege').boundingBox())!;
    const more = page.locator('[data-more-toggle]');
    expect(name.y).toBeGreaterThan(picker.y);
    expect(name.y).toBeLessThan((await more.boundingBox())!.y);
    // closed, with a hint of what is inside, a real button
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-more-hint]')).toContainText('cuvinte de trasat');
    expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByText('Cât de închisă e litera de trasat')).toBeHidden();
    await openMoreOptions(page, 'aspect');
    await expect(page.getByText('Cât de închisă e litera de trasat')).toBeVisible();
    // something changed inside: the group and the section say so (also once closed)
    await page.getByRole('button', { name: 'Linii verde' }).click();
    await expect(page.locator('details[data-group="aspect"] [data-group-changed]')).toHaveText('1 schimbată');
    // opened by hand: still open after a reload
    await page.reload();
    await page.locator('[data-ready]').waitFor();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('details[data-group="aspect"]')).toHaveAttribute('open', '');
    await more.click();
    await expect(page.locator('[data-more-changed]')).toHaveText('1 schimbată');
    await expect(page.locator('[data-more-hint]')).toContainText('linii colorate');
  });

  test('„Jocuri”: sections that open one at a time, a search box, no wall of buttons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/generator');
    await page.locator('[data-ready]').waitFor();
    await page.getByRole('button', { name: /Jocuri/ }).first().click();
    const picker = page.locator('[data-games-picker]');
    await expect(picker.getByPlaceholder(/Caută un joc/)).toBeVisible();
    const sections = picker.locator('[data-games-section]');
    expect(await sections.count()).toBeGreaterThanOrEqual(10);
    // closed: the games chosen are listed above them („Pe fișă”) and counted on their sections
    const open = picker.locator('[data-games-section] > button[aria-expanded="true"]');
    expect(await open.count()).toBe(0);
    await expect(picker.locator('[data-sheet-content]')).toContainText('Pe fișă');
    expect(await picker.getByRole('button').count()).toBeLessThan(150);
    const reading = picker.locator('[data-games-section="citire"] > button');
    await expect(reading).toHaveAttribute('aria-expanded', 'false');
    expect((await reading.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await reading.click();
    await expect(reading).toHaveAttribute('aria-expanded', 'true');
    await expect(picker.getByRole('button', { name: /^Citire și scriere: unește cuvântul/ }).first()).toBeVisible();
    // a search opens every section with a match, and says when nothing fits
    await picker.locator('#set-filter').fill('labirint');
    await expect(picker.getByRole('button', { name: /^Labirint/ }).first()).toBeVisible();
    await picker.locator('#set-filter').fill('zzzz');
    await expect(picker.locator('[data-no-sets]')).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
});

test('group: one sheet per child by default, the page count before the download, big arrows', async ({ page }) => {
  await page.goto('/grupa');
  await page.locator('#names').fill('Ana\nȘtefan\nMaria');
  await expect(page.locator('[data-group-page-count]')).toContainText('Ies 3 pagini');
  await expect(page.getByRole('checkbox', { name: /Pachetul săptămânii/ })).not.toBeChecked();
  for (const name of ['Săptămâna anterioară', 'Săptămâna următoare']) {
    const box = (await page.getByRole('button', { name }).boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await expectNoSidewaysScroll(page);
});

test('/planse: the multiplication poster with „×”', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/planse?p=tabla');
  const group = page.getByRole('group', { name: 'Semnul înmulțirii' });
  await group.getByRole('button', { name: /cruce/ }).click();
  await expect(group.getByRole('button', { name: /cruce/ })).toHaveAttribute('aria-pressed', 'true');
  expect((await group.getByRole('button', { name: /cruce/ }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // the addition poster has no multiplication sign to choose
  await page.getByRole('button', { name: 'adunării', exact: true }).click();
  await expect(group).toHaveCount(0);
  await page.getByRole('button', { name: 'înmulțirii', exact: true }).click();
  await expect(group.getByRole('button', { name: /cruce/ })).toHaveAttribute('aria-pressed', 'true');
  await expectNoSidewaysScroll(page);
  if (await page.locator('[data-free-note]').count()) {
    await page.getByRole('button', { name: /^Descarcă \(varianta completă\)/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  } else await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă PDF/ }).first().click());
  expect(errors).toEqual([]);
});

test('/planse: the multiplication square, the PDF', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/planse?p=tabla');
  await page.getByRole('button', { name: '10 × 10' }).click();
  await expect(page.getByRole('button', { name: '10 × 10' })).toHaveAttribute('aria-pressed', 'true');
  await expectNoSidewaysScroll(page);
  // a board of the full plan, like the timetable: on the free plan the button opens the plans (unless the site is open)
  if (await page.locator('[data-free-note]').count()) {
    await page.getByRole('button', { name: /^Descarcă \(varianta completă\)/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  } else await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă PDF/ }).first().click());
  expect(errors).toEqual([]);
});

test('ready-made workbook: handwriting, free pages download', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/caiete');
  await page.getByRole('button', { name: /Alfabetul de mână/ }).click();
  await page.getByRole('button', { name: /^Mijlociu/ }).click();
  await expect(page.getByText('Alfabetul de mână: 31 de pagini')).toBeVisible();
  await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă/ }).click());
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('name sheet', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/nume');
  await page.getByLabel(/Numele/).first().fill('Ștefan');
  await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă PDF/ }).click());
  expect(errors).toEqual([]);
});

test('name workbook on a narrow phone: nothing sticks out, the plans window can be closed', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/nume');
  await page.getByLabel(/Numele/).first().fill('Ștefănuț');
  await page.getByRole('button', { name: /Caietul cu numele/ }).click();
  await expect(page.getByRole('button', { name: /^Descarcă caietul \(\d+ (de )?pagini\)/ })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: /^Descarcă caietul/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const panel = (await dialog.boundingBox())!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(360);
  expect(panel.y + panel.height).toBeLessThanOrEqual(740);
  await expect(dialog.getByRole('button', { name: 'Închide' })).toBeInViewport();
  await dialog.getByRole('button', { name: 'Închide' }).click();
  await expect(dialog).toHaveCount(0);
  await expectNoSidewaysScroll(page);
});

test('group: the pasted list survives a look at the prices and a reload', async ({ page }) => {
  const names = Array.from({ length: 25 }, (_, i) => `Copil ${String.fromCharCode(65 + i)}`);
  await page.goto('/grupa');
  await page.getByLabel('Grupa', { exact: true }).fill('Grupa mare Fluturașii');
  await page.locator('#names').fill(names.join('\n'));
  // the free plan says what the button really downloads
  await expect(page.getByRole('button', { name: /^Descarcă fișele primilor 3 copii \(\d+ pagini\)/ })).toBeVisible();
  await expect(page.getByText(/Toată grupa \(25 de copii\) face parte din varianta completă/)).toBeVisible();
  await page.goto('/preturi');
  await page.goBack();
  await expect(page.locator('#names')).toHaveValue(names.join('\n'));
  await expect(page.getByLabel('Grupa', { exact: true })).toHaveValue('Grupa mare Fluturașii');
  await page.reload();
  await expect(page.locator('#names')).toHaveValue(names.join('\n'));
  await page.getByRole('button', { name: 'Golește lista' }).click();
  await page.reload();
  await expect(page.locator('#names')).toHaveValue('');
});

test('group: a list pasted from a spreadsheet, namesakes, the week of the plan', async ({ page }) => {
  await page.goto('/grupa');
  await page.locator('#names').fill('1\tPopescu Ana\t5 ani\n2\tIonescu Luca\t5 ani\n3\tPopescu Ana\t6 ani');
  await expect(page.getByRole('button', { name: /^Popescu Ana:/ })).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Ionescu Luca:/ })).toHaveCount(1);
  await expect(page.getByText('2 copii cu același nume: Popescu Ana')).toBeVisible();
  // weeks of courses: the October vacation does not count, and the days are Monday to Friday after the clock change too
  await expect(page.locator('select[aria-label="Alege săptămâna"] option', { hasText: 'Săpt. 9 ·' })).toHaveText('Săpt. 9 · 9–13 noiembrie');
  await expect(page.locator('select[aria-label="Alege săptămâna"] option', { hasText: 'Săpt. 15 ·' })).toHaveText('Săpt. 15 · 21–22 decembrie');
  // the letters of the week follow the textbook of the class: CP starts with A, then M
  const weekLetters = page.getByText('Plan sugerat pentru anul școlar').locator('..').locator('b').nth(1);
  await page.locator('select[aria-label="Alege săptămâna"]').selectOption('3');
  await expect(weekLetters).toHaveText('A');
  await expect(page.getByRole('button', { name: 'A', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // clasa I: its own order, with the letter groups (week 10: ce, ci)
  await page.locator('#group-curriculum').selectOption('I');
  await expect(weekLetters).toHaveText('A, M');
  await page.locator('select[aria-label="Alege săptămâna"]').selectOption('10');
  await expect(weekLetters).toHaveText('ce, ci');
  await expect(page.getByRole('button', { name: 'ce', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('the sign-in page explains itself', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/auth/login?error=auth');
  await expect(page.getByRole('alert').filter({ hasText: 'Linkul de autentificare nu mai e valabil' })).toBeVisible();
  await page.goto('/auth/login?reason=save&next=/generator');
  await expect(page.getByRole('status').filter({ hasText: 'Intră în cont ca să salvezi' })).toBeVisible();
  await expect(page.getByText(/Secure/)).toHaveCount(0);
  expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
});

test('group sheets for three children', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/grupa');
  await page.locator('textarea').first().fill('Ana\nȘtefan\nMaria-Ioana');
  await expectPdfDownload(page, () => page.getByRole('button', { name: /^Descarcă/ }).first().click());
  expect(errors).toEqual([]);
});

test('KDP book interior', async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await page.goto('/book');
  await expectPdfDownload(page, () => page.getByRole('button', { name: /PDF interior/ }).click());
  expect(errors).toEqual([]);
});

test('free sheet page download', async ({ page }) => {
  await page.goto('/fise/litera-m');
  await expectPdfDownload(page, () => page.getByRole('button', { name: /Descarcă PDF gratuit/ }).click());
});
