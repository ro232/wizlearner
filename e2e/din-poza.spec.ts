import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectPdfDownload, watchErrors } from './helpers';
import { COMPER_ANSWER, COMPER_ITEMS } from '../src/lib/__tests__/din-poza-repro-fixture';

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
  await expect(page.locator('[data-name-notice]')).toHaveText('Acoperiți numele copilului înainte de fotografiere. Pozele nu sunt păstrate.');
  await expect(page.locator('input[data-photo-input="camera"]')).toHaveAttribute('capture', 'environment');
  await expect(page.locator('input[data-photo-input="galerie"]')).not.toHaveAttribute('capture', /.*/);

  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'pagina.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();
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
  await page.locator('[data-photo-go]').click();
  await expect(page.locator('[data-photo-none]')).toContainText('N-am găsit');
  await expect(page.locator('[data-photo-search]')).toHaveAttribute('href', '/cauta?q=Frac%C8%9Bii+zecimale');

  await page.unrouteAll();
  await mockApi(page, { ok: false, code: 'unconfigured', error: 'Funcția „Fișă din poză” nu e configurată încă pe acest site.' }, 503);
  await page.locator('[data-photo-again]').click();
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();
  await expect(page.locator('[data-photo-error="unconfigured"]')).toContainText('nu e configurată');
});

test('/generator step 1 has the small „Fă fișa dintr-o poză” link while the switch is on', async ({ page }) => {
  await page.goto('/generator');
  const link = page.locator('[data-din-poza-link]');
  await expect(link).toHaveText('Fă fișa dintr-o poză');
  await expect(link).toHaveAttribute('href', '/din-poza');
  // and in the main menu while it is switched on
  await expect(page.locator('header a[href="/din-poza"], nav a[href="/din-poza"]').first()).toBeAttached();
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
  await page.locator('[data-photo-go]').click();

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

// „Test asemănător”: the photographed contest test of clasa I (a story, items A/B/C with points), with the new story the
// second call wrote; the page opens as a test, the teacher can switch, the generator downloads it
const STORY = {
  title: 'Ariciul și merele',
  text: 'Ariciul Tic se plimbă prin livadă într-o dimineață de toamnă. Sub un măr găsește 12 mere roșii. Lângă gard mai găsește 7 mere galbene. Le duce pe toate acasă.',
  question: 'Câte mere a găsit Tic în total?',
  a: 12, b: 7, op: '+',
};
const TEST_RESULT = {
  ...RESULT,
  detected: 'Test de matematică, clasa I: numărare, o problemă, numere lipsă, comparare',
  topics: [{ t: 'lipsa', range: 100 }, { t: 'probleme', range: 100 }, { t: 'sir', range: 100 }, { t: 'compara', range: 100 }],
  matches: RESULT.matches.slice(0, 1),
  format: 'test',
  story: true,
  testText: STORY,
};

test('/din-poza: a photographed test → „Test grilă (ca în poză)” with the new story, then the PDF through the generator', async ({ page }) => {
  const errors = watchErrors(page);
  await mockApi(page, TEST_RESULT);
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();

  const mix = page.locator('[data-mix-from-photo]');
  await expect(mix).toBeVisible();
  await expect(mix.locator('h2')).toContainText('Test asemănător');
  await expect(mix.locator('[data-format-option="test"]')).toBeChecked();
  await expect(mix.locator('label', { hasText: 'Test grilă (ca în poză)' })).toBeVisible();
  await expect(mix.locator('[data-test-story]')).toHaveValue('photo');
  await expect(mix.locator('[data-test-story-text]')).toHaveValue(STORY.text);
  await expect(mix.locator('[data-mix-preview] canvas')).toBeVisible();

  // an edit that loses a number is not taken; a good one is
  await mix.locator('[data-test-story-text]').fill(STORY.text.replace('12 mere', 'multe mere'));
  await expect(mix.locator('[data-test-story-problem]')).toContainText('12 și 7');
  await mix.locator('[data-test-story-text]').fill(STORY.text.replace('livadă', 'grădină'));
  await expect(mix.locator('[data-test-story-problem]')).toHaveCount(0);

  const href = decodeURIComponent((await mix.locator('[data-mix-download]').getAttribute('href'))!);
  expect(href).toContain('format=test');
  expect(href).toContain('grădină');
  await expect(mix.locator('[data-mix-download]')).toContainText('Descarcă testul');

  // the ordinary sheet is one click away, and back
  await mix.locator('[data-format-option="fisa"]').check();
  await expect(mix.locator('h2')).toContainText('Fișă recapitulativă');
  expect(await mix.locator('[data-mix-download]').getAttribute('href')).not.toContain('format');
  await mix.locator('[data-format-option="test"]').check();
  await expectNoSidewaysScroll(page);

  await expectPdfDownload(page, () => mix.locator('[data-mix-download]').click());
  await expect(page).toHaveURL(/\/generator$/);
  expect(errors).toEqual([]);
});

test('/generator opens the test from an address, with the format in step 2', async ({ page }) => {
  await page.goto('/generator?item=games%3Amix%3A1&clasa=I&mix=compara.31%2Cvecini.31&format=test&poveste=0');
  await expect(page).toHaveURL(/\/generator$/);
  const open = page.getByRole('button', { name: /Schimbă setările/ });
  if (await open.isVisible()) await open.click();
  const fields = page.locator('[data-mix-fields]');
  await expect(fields.locator('[data-format-option="test"]')).toBeChecked();
  await expect(fields.locator('[data-test-story]')).toHaveValue('none');
  await fields.locator('[data-format-option="fisa"]').check();
  await expect(fields.locator('[data-test-story]')).toHaveCount(0);
});

test('/din-poza: two photos of one lesson → one call with both → one checklist → one sheet', async ({ page }) => {
  const errors = watchErrors(page);
  const parts: number[] = [];
  await page.route('**/api/din-poza', async (route) => {
    const buf = route.request().postDataBuffer() ?? Buffer.alloc(0);
    const count = buf.toString('latin1').split('name="poza"').length - 1;
    parts.push(count);
    const topics = count > 1
      ? [{ t: 'vecini', range: 20 }, { t: 'sir', range: 20 }, { t: 'compara', range: 20 }, { t: 'adunari', range: 20 }, { t: 'scaderi', range: 20 }, { t: 'pare', range: 20 }, { t: 'silabe' }]
      : [{ t: 'vecini', range: 20 }, { t: 'sir', range: 20 }];
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...RESULT, matches: [], topics, format: 'fisa', story: false }) });
  });
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'p1.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();
  const mix = page.locator('[data-mix-from-photo]');
  await expect(mix.locator('[data-mix-topic]')).toHaveCount(2);

  await page.locator('input[data-photo-input="adauga"]').setInputFiles({ name: 'p2.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();
  await expect(page.locator('[data-photo-thumb]')).toHaveCount(2);
  await expect(mix.locator('[data-mix-topic]')).toHaveCount(7);
  expect(parts).toEqual([1, 2]);
  // more than six topics: the first six ticked, the seventh waits
  await expect(mix.locator('[data-mix-topic][data-on="1"]')).toHaveCount(6);
  await expect(mix.locator('[data-mix-range]')).toHaveValue('20');
  await expect(mix.locator('[data-mix-preview] canvas')).toBeVisible();
  await expectNoSidewaysScroll(page);

  // ✕ on the second photo: the first one alone, sent again with „Fă fișa”
  await page.locator('[data-photo-remove]').nth(1).click();
  await expect(page.locator('[data-photo-thumb]')).toHaveCount(1);
  await page.locator('[data-photo-go]').click();
  await expect(mix.locator('[data-mix-topic]')).toHaveCount(2);
  expect(parts).toEqual([1, 2, 1]);

  await expectPdfDownload(page, () => mix.locator('[data-mix-download]').click());
  expect(errors).toEqual([]);
});

// „Test reprodus”: the photographed contest test written new by the model and checked by our code (the API is mocked
// with the result the route gives for the ComPer test of clasa I); the page shows it, the generator downloads it
const REPRO = {
  v: 1, seed: 4242, subject: COMPER_ANSWER.subject, level: 'I', sections: COMPER_ANSWER.sections, optionsCount: 4, letterStyle: 'upper', oficiu: 0,
  items: COMPER_ITEMS.map((it) => ({ ...it, check: 'math' in it ? 'code' : 'model' })),
};

test('/din-poza: a photographed test reproduced → „Test nou, ca în poză”, then the PDF through the generator', async ({ page }) => {
  const errors = watchErrors(page);
  await mockApi(page, { ...TEST_RESULT, testText: undefined, story: false, repro: REPRO, variant: 777 });
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();

  const mix = page.locator('[data-mix-from-photo]');
  await expect(mix.locator('h2')).toContainText('Test nou, ca cel din poză');
  await expect(mix).toContainText('15 itemi, 4 variante');
  await expect(mix.locator('[data-repro-option="repro"]')).toBeChecked();
  await expect(mix.locator('[data-mix-topic]')).toHaveCount(0);
  await expect(mix.locator('[data-test-story]')).toHaveCount(0);
  await expect(mix.locator('[data-mix-preview] canvas')).toBeVisible();
  const href = (await mix.locator('[data-mix-download]').getAttribute('href'))!;
  expect(href).toContain('repro=1');
  expect(href).toContain('v=777');
  await expectNoSidewaysScroll(page);

  // the test from our topics instead, and back
  await mix.locator('[data-repro-option="teme"]').check();
  await expect(mix.locator('h2')).toContainText('Test asemănător');
  await expect(mix.locator('[data-mix-topic]')).toHaveCount(4);
  expect(await mix.locator('[data-mix-download]').getAttribute('href')).not.toContain('repro=1');
  await mix.locator('[data-repro-option="repro"]').check();

  await expectPdfDownload(page, () => mix.locator('[data-mix-download]').click());
  await expect(page).toHaveURL(/\/generator$/);
  const open = page.getByRole('button', { name: /Schimbă setările/ });
  if (await open.isVisible()) await open.click();
  await expect(page.locator('[data-repro-fields]')).toContainText('15 itemi');
  expect(errors).toEqual([]);
});

test('/din-poza: a test the model could not reproduce → the test from our topics, said discreetly', async ({ page }) => {
  await mockApi(page, { ...TEST_RESULT, reproFallback: true, variant: 5 });
  await page.goto('/din-poza');
  await page.locator('input[data-photo-input="galerie"]').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: PNG });
  await page.locator('[data-photo-go]').click();
  const mix = page.locator('[data-mix-from-photo]');
  await expect(mix.locator('[data-repro-fallback]')).toContainText('din temele noastre');
  await expect(mix.locator('h2')).toContainText('Test asemănător');
  await expect(mix.locator('[data-repro-choice]')).toHaveCount(0);
});
