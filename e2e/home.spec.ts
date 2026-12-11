import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';

/**
 * The home page by class: „Ce clasă ai?” opens „Fișe” with the class chosen and remembers it in this browser; the next
 * visit starts from it („Clasa ta: Clasa I”), without moving anything on the page. The search box under it opens the
 * library with the words typed.
 */
const picker = (page: Page) => page.locator('[data-class-pick]');
const classChip = (page: Page, name: string) => page.getByRole('group', { name: 'Clasă' }).getByRole('button', { name, exact: true });

test.describe('home by class', () => {
  test('Clasa I opens „Fișe” with Clasa I chosen; back home it is remembered, and „schimbă clasa” forgets it', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(picker(page).getByRole('heading', { name: 'Ce clasă ai?' })).toBeVisible();
    await expect(page.locator('[data-class][aria-current]')).toHaveCount(0);
    const before = await page.locator('[data-class="I"]').boundingBox();

    await page.locator('[data-class="I"]').click();
    await expect(page).toHaveURL(/\/cauta\?clasa=I$/);
    await page.locator('[data-search-ready]').waitFor();
    await expect(classChip(page, 'Clasa I')).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(picker(page)).toHaveAttribute('data-chosen', 'I');
    await expect(picker(page).getByRole('heading')).toHaveText('Clasa ta: Clasa I');
    const mine = page.locator('[data-class="I"]');
    await expect(mine).toHaveAttribute('aria-current', 'true');
    await expect(mine).toHaveAccessibleName(/Clasa I.*\(clasa ta\)/);
    await expect(page.locator('[data-class][aria-current]')).toHaveCount(1);
    // only colours and words changed: the button is where it was
    expect(await mine.boundingBox()).toEqual(before);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(mine).toHaveAttribute('aria-current', 'true');

    await picker(page).getByRole('button', { name: 'schimbă clasa' }).click();
    await expect(picker(page).getByRole('heading')).toHaveText('Ce clasă ai?');
    await expect(page.locator('[data-class][aria-current]')).toHaveCount(0);
    await expect(page.locator('[data-class="presc"]')).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('liniatura-clasa'))).toBeNull();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a stored value that is not a class is ignored', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('liniatura-clasa', 'IV'));
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(picker(page).getByRole('heading')).toHaveText('Ce clasă ai?');
    await expect(page.locator('[data-class][aria-current]')).toHaveCount(0);
  });

  test('the search box opens „Fișe” with the words typed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const box = page.getByRole('searchbox', { name: 'sau caută o fișă:' });
    await expect(box).toBeInViewport();
    expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await box.fill('adunări');
    await box.press('Enter');
    await expect(page).toHaveURL(/\/cauta\?q=adun%C4%83ri$/);
    await page.locator('[data-search-ready]').waitFor();
    await expect(page.locator('#biblioteca').getByRole('searchbox').first()).toHaveValue('adunări');
  });
});
