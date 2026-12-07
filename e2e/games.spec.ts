import { test, expect, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';
import { PHONO_WORDS } from '../src/lib/worksheet/phonology';
import { GAMES } from '../src/lib/games/catalog';

/**
 * „Jocuri pe ecran” (/joaca): each game opens, starts and one item is completed by taps and drags,
 * the way a child's finger does it.
 */

async function start(page: Page, path: string) {
  await page.goto(path);
  await page.locator('[data-start]').click();
}

test.describe('Jocuri pe ecran', () => {
  test('the hub lists every game, in three groups, and opens one', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/joaca');
    await expect(page.getByRole('heading', { level: 1, name: 'Jocuri pe ecran' })).toBeVisible();
    await expect(page.locator('[data-game]')).toHaveCount(GAMES.length);
    await expect(page.locator('[data-group]')).toHaveCount(3);
    await expect(page.getByRole('heading', { level: 2, name: 'Sunete și silabe' })).toBeVisible();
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

  test('Desparte în silabe: tapping between the right letters and „Verifică”', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/desparte');
    const game = page.locator('[data-split-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const word = (await game.getAttribute('data-word'))!;
    const syllables = PHONO_WORDS.find((w) => w.word === word)!.syllables;
    expect(syllables.length).toBe(2);
    await page.locator(`[data-gap="${[...syllables[0]].length}"]`).click();
    await expect(page.locator('[data-split]')).toHaveText(syllables.join('-'));
    await page.locator('[data-check]').click();
    await expect(page.getByRole('status').filter({ hasText: `Da! ${syllables.join('-')}` })).toBeVisible();
    await expect(page.locator('[data-next]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Desparte în silabe: a wrong break is shown, and after two checks the right split', async ({ page }) => {
    await start(page, '/joaca/desparte');
    const game = page.locator('[data-split-game]');
    const word = (await game.getAttribute('data-word'))!;
    const syllables = PHONO_WORDS.find((w) => w.word === word)!.syllables;
    const right = [...syllables[0]].length;
    const wrong = right === 1 ? 2 : 1;
    await page.locator(`[data-gap="${wrong}"]`).click();
    await page.locator('[data-check]').click();
    await expect(page.getByRole('status').filter({ hasText: 'Aici nu se desparte' })).toBeVisible();
    await page.locator('[data-check]').click();
    await expect(page.getByRole('status').filter({ hasText: `Se desparte așa: ${syllables.join('-')}` })).toBeVisible();
    await expect(page.locator(`[data-gap="${right}"]`)).toHaveAttribute('aria-pressed', 'true');
  });

  test('Scrie cuvântul: the first letter is given, tapping the others writes the word', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/scrie');
    const game = page.locator('[data-spell-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const word = (await game.getAttribute('data-word'))!;
    const letters = [...word];
    await expect(page.locator('[data-boxes]')).toHaveAttribute('aria-label', `Cuvântul: ${letters[0]}`);
    for (const l of letters.slice(1)) await page.locator(`[data-key="${l}"]`).click();
    await expect(page.getByRole('status').filter({ hasText: `Da! ${word}` })).toBeVisible();
    await expect(page.locator('[data-next]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Perechi care rimează: the pairs of the first board', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/rime');
    const game = page.locator('[data-rhyme-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const groups = await page.locator('[data-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')!));
    expect(groups).toHaveLength(6);
    for (const g of [...new Set(groups)]) {
      const pair = page.locator(`[data-card][data-group="${g}"]`);
      await pair.nth(0).click();
      await pair.nth(1).click();
      await expect(pair.nth(1)).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(page.getByRole('status').filter({ hasText: 'Toate perechile!' })).toBeVisible();
    await page.locator('[data-next]').click();
    await expect(game).toHaveAttribute('data-board', '1');
    expect(errors).toEqual([]);
  });

  test('Memorie literă–imagine: three pairs found, the tries only at the end', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/memorie');
    const game = page.locator('[data-memory-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.locator('[data-card]')).toHaveCount(6);
    // a miss first: two cards of different pairs turn back
    const a = page.locator('[data-card][data-pair="0"]').first();
    const b = page.locator('[data-card][data-pair="1"]').first();
    await a.click();
    await b.click();
    await expect(b).toHaveAttribute('data-up', '1');
    await expect(b).toHaveAttribute('data-up', '0', { timeout: 4000 });
    for (const p of [0, 1, 2]) {
      const pair = page.locator(`[data-card][data-pair="${p}"]`);
      await pair.nth(0).click();
      await pair.nth(1).click();
      await expect(pair.nth(1)).toBeDisabled();
    }
    await expect(page.getByText(/încercări/)).toHaveCount(0);
    await page.locator('[data-next]').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Gata! Ai găsit toate perechile' })).toBeVisible();
    await expect(page.getByText('Ți-au trebuit 4 încercări.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Construiește propoziția: the words in order, the full stop already there', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/propozitia');
    const game = page.locator('[data-sentence-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const sentence = (await game.getAttribute('data-sentence'))!;
    await expect(page.locator('[data-end-mark]')).toHaveText('.');
    const words = sentence.slice(0, -1).split(' ');
    expect(words).toHaveLength(3);
    for (const w of words) await page.locator(`[data-tile="${w}"]:not([disabled])`).first().click();
    await expect(page.getByRole('status').filter({ hasText: `Da! ${sentence}` })).toBeVisible();
    await expect(page.locator('[data-next]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Cât este ceasul?: the clock and the right time among three', async ({ page }) => {
    const errors = watchErrors(page);
    await start(page, '/joaca/ceasul');
    const game = page.locator('[data-clock-game]');
    await expect(game).toBeVisible();
    await expectNoSidewaysScroll(page);
    const answer = (await game.getAttribute('data-answer'))!;
    expect(answer).toMatch(/^ora (1[0-2]|[1-9])$/);
    await expect(page.locator('[data-option]')).toHaveCount(3);
    const wrong = (await page.locator('[data-option]').evaluateAll((els) => els.map((e) => e.getAttribute('data-option')!))).find((o) => o !== answer)!;
    await page.locator(`[data-option="${wrong}"]`).click();
    await expect(page.getByRole('status').filter({ hasText: /acul mic la/ })).toBeVisible();
    await page.locator(`[data-option="${answer}"]`).click();
    await expect(page.getByRole('status').filter({ hasText: `Da! Este ${answer}` })).toBeVisible();
    await expect(page.locator('[data-next]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Sudoku cu imagini: the 3 × 3 square first, then a 4 × 4 one; filling the empty cells completes each', async ({ page }) => {
    const errors = watchErrors(page);
    const play = async (size: number, holes: number) => {
      const game = page.locator('[data-sudoku-game]');
      await expect(game).toBeVisible();
      await expect(page.locator('[data-grid]')).toHaveAttribute('data-size', String(size));
      await expectNoSidewaysScroll(page);
      const solution = (await game.getAttribute('data-solution'))!.split('').map(Number);
      const empty = await page.locator('[data-cell][data-given="0"]').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-cell'))));
      expect(empty).toHaveLength(holes);
      await expect(page.locator('[data-pick]')).toHaveCount(size);
      for (const i of empty) {
        await page.locator(`[data-cell="${i}"]`).click();
        await page.locator(`[data-pick="${solution[i]}"]`).click();
      }
      await page.locator('[data-next]').click();
      await expect(page.getByRole('heading', { level: 1, name: 'Gata! Careul e complet' })).toBeVisible();
      await expect(page.getByText(`${holes} din ${holes} căsuțe la prima încercare.`)).toBeVisible();
    };
    // a new player starts at the easiest level: 3 × 3, three pictures
    await start(page, '/joaca/sudoku');
    await play(3, 4);
    await page.getByRole('button', { name: 'Alt nivel' }).click();
    await page.getByText('2. Patru imagini, 4 × 4').click();
    await page.locator('[data-start]').click();
    await play(4, 8);
    expect(errors).toEqual([]);
  });
});
