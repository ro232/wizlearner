import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, watchErrors } from './helpers';

// „Fișă din poză” (/din-poza), a prototype behind NEXT_PUBLIC_DIN_POZA=1 (set for the build of the tests: ci.yml).
// The API is never called for real here: Playwright answers POST /api/din-poza with a made-up result, so no key is
// needed. The photo is a small PNG drawn on the spot; the page shrinks it and sends a JPEG.

// an 8 × 6 red PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAIAAABxZ0isAAAAEUlEQVR4nGM4ISeHFTEMpAQAaYgwwWSFouIAAAAASUVORK5CYII=', 'base64');

const RESULT = {
  ok: true,
  detected: 'Adunări și scăderi până la 20, fără trecere peste ordin; pare clasa I.',
  level: 'I',
  matches: [
    {
      entry: { id: 'math:add', title: 'Adunări', family: 'Matematică', subject: 'matematica', kind: 'fisa', levels: ['CP', 'I', 'II'], codes: { I: ['1.4'] }, free: true, answers: true, item: 'math:add', detail: { CP: '/fise-de-lucru/clasa-pregatitoare/adunari', I: '/fise-de-lucru/clasa-1/adunari', II: '/fise-de-lucru/clasa-2/adunari' } },
      reason: 'adunări în concentrul 0–20',
    },
    {
      entry: { id: 'math:mix', title: 'Adunări și scăderi', family: 'Matematică', subject: 'matematica', kind: 'fisa', levels: ['CP', 'I', 'II'], codes: { I: ['1.4'] }, free: true, answers: true, item: 'math:mix', page: 'adunari-si-scaderi' },
      reason: 'adunări și scăderi amestecate',
    },
    {
      entry: { id: 'games:ord:1', title: 'Ordonează numerele până la 20 (clasa I)', family: 'Matematică și explorarea mediului', subject: 'matematica', kind: 'fisa', levels: ['I'], codes: { I: ['1.2'] }, free: true, answers: true, item: 'games:ord:1', page: 'ordoneaza-numerele-pana-la-20-clasa-i' },
      reason: 'numere până la 20',
    },
  ],
  topics: [],
  searchHref: '/cauta?q=adun%C4%83ri+%C8%99i+sc%C4%83deri&clasa=I',
};

async function mockApi(page: Page, body: unknown, status = 200) {
  const sent: { type: string; size: number }[] = [];
  await page.route('**/api/din-poza', async (route) => {
    const req = route.request();
    const buf = req.postDataBuffer() ?? Buffer.alloc(0);
    sent.push({ type: req.headers()['content-type'] ?? '', size: buf.length });
    // the photo goes as a JPEG (re-encoded in the browser: no EXIF from the phone)
    expect(buf.includes(Buffer.from('image/jpeg'))).toBe(true);
    expect(buf.includes(Buffer.from('Exif'))).toBe(false);
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return sent;
}

test('/din-poza: the notice, a photo, „Am văzut”, three sheets with Descarcă / Personalizează and the library link', async ({ page }) => {
  const errors = watchErrors(page);
  const sent = await mockApi(page, RESULT);
  await page.goto('/din-poza');
  await expect(page.locator('h1')).toContainText('Fișă din poză');
  await expect(page.locator('[data-photo-notice]')).toContainText('Nu păstrăm poza: o folosim doar ca să alegem fișa și o ștergem imediat. Nu fotografia fețele copiilor.');
  await expect(page.locator('input[data-photo-input="camera"]')).toHaveAttribute('capture', 'environment');
  await expect(page.locator('input[data-photo-input="galerie"]')).not.toHaveAttribute('capture', /.*/);

  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'pagina.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-photo-result]')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0].type).toMatch(/^multipart\/form-data/);
  await expect(page.locator('[data-photo-detected]')).toContainText('Am văzut: Adunări și scăderi până la 20');
  const rows = page.locator('[data-photo-result] [data-row]');
  await expect(rows).toHaveCount(3);
  await expect(rows.first().locator('[data-action="descarca"]')).toHaveAttribute('href', /\/generator\?item=math%3Aadd&clasa=I&descarca=1/);
  await expect(rows.first().locator('[data-action="personalizeaza"]')).toHaveAttribute('href', '/generator?item=math%3Aadd&clasa=I');
  await expect(page.locator('[data-photo-search]')).toHaveAttribute('href', RESULT.searchHref);
  await expect(page.locator('[data-photo-search]')).toContainText('Nu e ce căutai? Caută în bibliotecă');
  await expectNoSidewaysScroll(page);

  // another photo: back to the buttons
  await page.locator('[data-photo-again]').click();
  await expect(page.locator('input[data-photo-input="camera"]')).toBeAttached();
  expect(errors).toEqual([]);
});

test('/din-poza: nothing fits → a kind word and the search; not configured → says so', async ({ page }) => {
  await mockApi(page, { ...RESULT, detected: 'Fracții zecimale', level: undefined, matches: [], searchHref: '/cauta?q=Frac%C8%9Bii+zecimale' });
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-photo-none]')).toContainText('N-am găsit');
  await expect(page.locator('[data-photo-search]')).toHaveAttribute('href', '/cauta?q=Frac%C8%9Bii+zecimale');

  await page.unrouteAll();
  await mockApi(page, { ok: false, code: 'unconfigured', error: 'Funcția „Fișă din poză” nu e configurată încă pe acest site.' }, 503);
  await page.locator('[data-photo-again]').click();
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('[data-photo-error="unconfigured"]')).toContainText('nu e configurată');
});

test('/generator step 1 has the small „Din poză (test)” link while the switch is on', async ({ page }) => {
  await page.goto('/generator');
  const link = page.locator('[data-din-poza-link]');
  await expect(link).toHaveText('Din poză (test)');
  await expect(link).toHaveAttribute('href', '/din-poza');
  // not in the main menu
  await expect(page.locator('header a[href="/din-poza"], nav a[href="/din-poza"]')).toHaveCount(0);
});

// the real example: a page of numbers up to 10 (șiruri, vecini, intervale, pare și impare pe axă, numere lipsă)
const TOPICS = [
  { t: 'sir', range: 10 }, { t: 'vecini', range: 10 }, { t: 'interval', range: 10 }, { t: 'pare', range: 10 }, { t: 'axa', range: 10 }, { t: 'lipsa', range: 10 },
];

test('/din-poza: the combined sheet — checklist, range, preview, then the PDF through the generator', async ({ page }) => {
  const errors = watchErrors(page);
  await mockApi(page, { ...RESULT, detected: 'Exersează numerele până la 10: șiruri, vecini, intervale, pare și impare, numere lipsă', topics: TOPICS, matches: RESULT.matches.slice(0, 2) });
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'pagina.png', mimeType: 'image/png', buffer: PNG });

  const mix = page.locator('[data-mix-from-photo]');
  await expect(mix).toBeVisible();
  const rows = mix.locator('[data-mix-topic]');
  await expect(rows).toHaveCount(6);
  await expect(rows.first()).toContainText('Completează șirul (până la 10)');
  await expect(mix.locator('[data-mix-topic][data-on="1"]')).toHaveCount(6);
  await expect(mix.locator('[data-mix-range]')).toHaveValue('10');
  // the preview draws the sheet
  await expect(mix.locator('[data-mix-preview] canvas')).toBeVisible();
  // the whole sheets come under it
  await expect(page.locator('[data-photo-result] h2', { hasText: 'Fișe întregi pe aceeași temă' })).toBeVisible();

  // up to 20, one topic out, the neighbours first
  await mix.locator('[data-mix-range]').selectOption('20');
  await expect(rows.first()).toContainText('(până la 20)');
  await rows.nth(5).locator('input[type="checkbox"]').uncheck();
  await expect(mix.locator('[data-mix-topic][data-on="1"]')).toHaveCount(5);
  await rows.nth(1).locator('[data-mix-up]').click();
  await expect(rows.first()).toHaveAttribute('data-mix-topic', 'vecini');
  // a related topic
  await mix.locator('[data-mix-add-type]').selectOption('adunari');
  await mix.locator('[data-mix-add]').click();
  await expect(rows.last()).toContainText('Adunări (până la 20)');

  const href = await mix.locator('[data-mix-download]').getAttribute('href');
  expect(href).toContain('item=games%3Amix%3A1');
  expect(href).toContain('clasa=I');
  expect(decodeURIComponent(href!)).toContain('mix=vecini.20,sir.20,interval.20,pare.20,axa.20,adunari.20');
  expect(href).toContain('descarca=1');
  await expect(mix.locator('[data-mix-customize]')).toHaveAttribute('href', href!.replace('&descarca=1', ''));
  await expectNoSidewaysScroll(page);
  // the narrowest phones too: the checklist stays inside the page
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 780 });
  await expectNoSidewaysScroll(page);
  await page.setViewportSize(size);

  // „Descarcă fișa”: the generator opens the sheet and downloads its PDF, the normal way
  await expectPdfDownload(page, () => mix.locator('[data-mix-download]').click());
  await expect(page).toHaveURL(/\/generator$/);
  expect(errors).toEqual([]);
});

test('/generator opens the combined sheet from an address, with its checklist in step 2', async ({ page }) => {
  await page.goto('/generator?item=games%3Amix%3A1&clasa=II&mix=adunari.1000%2Ccompara.1000%2Clitera.M');
  await expect(page).toHaveURL(/\/generator$/);
  const open = page.getByRole('button', { name: /Schimbă setările/ });
  if (await open.isVisible()) await open.click();
  const fields = page.locator('[data-mix-fields]');
  await expect(fields).toBeVisible();
  await expect(fields.locator('[data-mix-topic]')).toHaveCount(3);
  await expect(fields.locator('[data-mix-range]')).toHaveValue('1000');
  await expect(fields.locator('[data-mix-letter]')).toHaveValue('M');
});
