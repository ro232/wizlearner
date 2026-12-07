import { test, expect, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';
import { PHONO_WORDS } from '../src/lib/worksheet/phonology';

/**
 * „Jocuri pe ecran” (/joaca): each game opens, starts and one item is completed by taps and drags,
 * the way a child's finger does it.
 */

async function start(page: Page, path: string) {
  await page.goto(path);
  await page.locator('[data-start]').click();
}

test.describe('Jocuri pe ecran', () => {
  test('the hub lists the four games and opens one', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/joaca');
    await expect(page.getByRole('heading', { level: 1, name: 'Jocuri pe ecran' })).toBeVisible();
    await expect(page.locator('[data-game]')).toHaveCount(4);
    await expect(page.getByText('Pentru adulți')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.locator('[data-game="silabe"]').click();
    await expect(page).toHaveURL(/\/joaca\/silabe$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Pune silabele în ordine' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Trasează litera: dragging along the strokes of A scores at least 80%', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/traseaza');
    const board = page.locator('[data-trace-board]');
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute('data-char', 'A');
    await expectNoSidewaysScroll(page);
    const count = await board.evaluate((el) => (JSON.parse(el.getAttribute('data-targets')!) as unknown[]).length);
    expect(count).toBe(3);
    for (let i = 0; i < count; i++) {
      await expect(board).toHaveAttribute('data-target', String(i));
      // the stroke's centre line, glyph units → screen pixels through the board's own matrix
      const pts = await board.evaluate((el, k) => {
        const svg = el as unknown as SVGSVGElement;
        const m = svg.getScreenCTM()!;
        const line = (JSON.parse(svg.getAttribute('data-targets')!) as [number, number][][])[k];
        return line.map(([x, y]) => {
          const p = new DOMPoint(x, y).matrixTransform(m);
          return { x: p.x, y: p.y };
        });
      }, i);
      await page.mouse.move(pts[0].x, pts[0].y);
      await page.mouse.down();
      for (let j = 1; j < pts.length; j++) await page.mouse.move(pts[j].x, pts[j].y, { steps: 6 });
      await page.mouse.up();
    }
    await expect(page.locator('[data-next]')).toBeVisible();
    const text = (await page.locator('[data-precision]').innerText()).replace(/\s+/g, ' ');
    const precision = Number(/Precizie: (\d+)%/.exec(text)?.[1]);
    expect(precision, text).toBeGreaterThanOrEqual(80);
    expect(errors).toEqual([]);
  });

  test('Trasează litera: a stroke drawn backwards is not accepted', async ({ page }) => {
    await start(page, '/joaca/traseaza');
    const board = page.locator('[data-trace-board]');
    const pts = await board.evaluate((el) => {
      const svg = el as unknown as SVGSVGElement;
      const m = svg.getScreenCTM()!;
      const line = (JSON.parse(svg.getAttribute('data-targets')!) as [number, number][][])[0];
      return line.map(([x, y]) => new DOMPoint(x, y).matrixTransform(m)).map((p) => ({ x: p.x, y: p.y })).reverse();
    });
    await page.mouse.move(pts[0].x, pts[0].y);
    await page.mouse.down();
    for (let j = 1; j < pts.length; j++) await page.mouse.move(pts[j].x, pts[j].y, { steps: 6 });
    await page.mouse.up();
    await expect(board).toHaveAttribute('data-target', '0');
    await expect(page.getByRole('status').filter({ hasText: /Pornește de la punctul|direcția săgeții/ })).toBeVisible();
  });

  test('Pune silabele în ordine: tapping the syllables in order builds the word', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/silabe');
    const game = page.locator('[data-syllable-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const word = (await game.getAttribute('data-word'))!;
    const syllables = PHONO_WORDS.find((w) => w.word === word)!.syllables;
    expect(syllables.length).toBe(2);
    for (const s of syllables) await page.locator(`[data-tile="${s}"]:not([disabled])`).first().click();
    await expect(page.locator('[data-slots]')).toContainText(syllables.join(''));
    await expect(page.getByRole('status').filter({ hasText: syllables.join('-') })).toBeVisible();
    await expect(page.locator('[data-next]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Prinde vocalele: tapping a falling vowel catches it', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/vocale');
    await expect(page.locator('[data-vowel-game]')).toBeVisible();
    const vowel = page.locator('[data-vowel="1"]').first();
    await vowel.waitFor();
    await page.waitForTimeout(1500); // let it come into view
    await vowel.click({ force: true });
    await expect(page.locator('[data-caught="1"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Prinde vocalele, letters standing still: tap all the vowels', async ({ page }) => {
    await page.goto('/joaca/vocale');
    await page.getByRole('button', { name: /Stau pe loc/ }).click();
    await page.locator('[data-start]').click();
    await page.locator('[data-vowel-grid]').waitFor();
    const vowels = page.locator('[data-vowel-grid] [data-vowel="1"]');
    const n = await vowels.count();
    expect(n).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < n; i++) await vowels.nth(i).click();
    await page.getByRole('button', { name: 'Gata' }).click();
    await expect(page.getByRole('heading', { level: 1, name: `Gata! Ai reușit ${n} din ${n}` })).toBeVisible();
  });

  test('Intrusul: the odd picture out, a whole round, and the end screen', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/intrusul');
    const game = page.locator('[data-odd-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    for (let i = 0; i < 6; i++) {
      const odd = (await game.getAttribute('data-odd'))!;
      await page.locator(`[data-option="${odd}"]`).click();
      await page.locator('[data-next]').click();
    }
    await expect(page.locator('[data-end]')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Gata! Ai reușit 6 din 6' })).toBeVisible();
    await page.locator('[data-again]').click();
    await expect(game).toBeVisible();
    expect(errors).toEqual([]);
  });
});
