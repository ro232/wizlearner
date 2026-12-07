import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, watchErrors } from './helpers';
import { TERMS_VERSION } from '../src/lib/terms';

/**
 * The legal basics of an account: the Terms checkbox on every path that creates one, the one-time
 * banner for older accounts, and „Șterge contul”. No real backend: the browser's Supabase calls go
 * to the placeholder project of a build without keys, which these tests answer themselves, and the
 * delete API is answered here too.
 */

const SUPABASE = 'https://placeholder.supabase.co';
const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'ana@exemplu.ro',
  app_metadata: { provider: 'email' },
  user_metadata: {} as Record<string, unknown>,
  created_at: '2026-01-01T00:00:00Z',
};

const b64url = (s: string) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Signs the browser in as USER against the placeholder project, with whatever metadata is given. */
async function fakeSignIn(page: Page, metadata: Record<string, unknown> = {}) {
  const user = { ...USER, user_metadata: metadata };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const jwt = `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify({ sub: user.id, exp, role: 'authenticated', aud: 'authenticated', email: user.email }))}.c2ln`;
  const session = { access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user };
  await page.context().addCookies([{ name: 'sb-placeholder-auth-token', value: `base64-${b64url(JSON.stringify(session))}`, url: 'http://localhost' }]);
  const updates: unknown[] = [];
  await page.route(`${SUPABASE}/auth/v1/**`, async (route) => {
    const req = route.request();
    if (req.url().includes('/auth/v1/user') && req.method() === 'PUT') {
      const body = req.postDataJSON() as { data?: Record<string, unknown> };
      updates.push(body);
      user.user_metadata = { ...user.user_metadata, ...(body.data ?? {}) };
    }
    if (req.url().includes('/auth/v1/logout')) return route.fulfill({ status: 204, body: '' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) });
  });
  await page.route(`${SUPABASE}/rest/v1/**`, (route) => {
    const single = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
    const profile = { id: user.id, display_name: null, tier: 'free', access_code: null, children: [], preferences: {} };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(single ? profile : route.request().url().includes('users_profile') ? [profile] : []) });
  });
  return updates;
}

/** The fake session only works against the placeholder project; a build with real keys skips. */
async function openAccount(page: Page) {
  await page.goto('/cont');
  const signedIn = page.getByRole('heading', { name: 'Contul tău' }).and(page.locator('h1'));
  await expect(signedIn).toBeVisible();
  const anon = await page.getByText('Intră în cont ca să vezi abonamentul').count();
  test.skip(anon > 0, 'this build talks to a real Supabase project');
  await expect(page.getByText(USER.email)).toBeVisible();
}

test.describe('Terms at sign-up', () => {
  test('every path that creates an account waits for the checkbox', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/auth/login');
    const box = page.getByRole('checkbox', { name: /Am citit și accept Termenii și Politica de confidențialitate/ });
    await expect(box).not.toBeChecked();
    const google = page.getByRole('button', { name: 'Continuă cu Google' });
    await expect(google).toBeDisabled();
    await expect(page.locator('#terms-reason')).toHaveText('Bifează căsuța ca să continui cu Google.');

    // both links open in a new tab
    for (const [name, href] of [['Termenii', '/termeni'], ['Politica de confidențialitate', '/confidentialitate']]) {
      const link = page.locator('label[for="terms-accept"]').getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
    }

    // signing in with a password does not need it…
    await expect(page.getByRole('button', { name: 'Intră în cont', exact: true })).toBeEnabled();
    // …creating an account does
    await page.getByRole('button', { name: 'Creează unul' }).click();
    const create = page.getByRole('button', { name: 'Creează cont' });
    await expect(create).toBeDisabled();
    await expect(page.locator('#terms-reason')).toContainText('să creezi contul');

    await box.check();
    await expect(google).toBeEnabled();
    await expect(create).toBeEnabled();
    await expect(page.locator('#terms-reason')).toHaveCount(0);

    // the e-mail link creates accounts too
    await box.uncheck();
    await page.getByRole('button', { name: 'Primește un link pe email' }).click();
    const send = page.getByRole('button', { name: 'Trimite linkul' });
    await expect(send).toBeDisabled();
    await box.check();
    await expect(send).toBeEnabled();

    await expectNoSidewaysScroll(page);
    expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
  });

  test('Google sign-up carries the acceptance to the callback', async ({ page }) => {
    await page.goto('/auth/login?next=/cont');
    await page.getByRole('checkbox', { name: /Am citit și accept/ }).check();
    const authorize = page.waitForRequest((r) => r.url().includes('/auth/v1/authorize'));
    // the placeholder project never answers: only the address the browser was sent to matters
    await page.route(`${SUPABASE}/**`, (route) => route.fulfill({ status: 200, body: 'ok' }));
    await page.getByRole('button', { name: 'Continuă cu Google' }).click();
    const url = new URL((await authorize).url());
    const back = new URL(url.searchParams.get('redirect_to') ?? '');
    expect(back.pathname).toBe('/auth/callback');
    expect(back.searchParams.get('next')).toBe('/cont');
    expect(back.searchParams.get('terms')).toBe(TERMS_VERSION);
  });
});

test.describe('Account page', () => {
  test('an older account is asked once, without blocking the page', async ({ page }) => {
    const updates = await fakeSignIn(page);
    await openAccount(page);
    const banner = page.getByTestId('terms-banner');
    await expect(banner).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Copiii mei' })).toBeVisible();
    await banner.getByRole('button', { name: 'Am citit și accept' }).click();
    await expect(banner).toHaveCount(0);
    expect(updates).toEqual([expect.objectContaining({ data: { terms_accepted_at: expect.any(String), terms_version: TERMS_VERSION } })]);
    await page.reload();
    await expect(page.getByText(USER.email)).toBeVisible();
    await expect(page.getByTestId('terms-banner')).toHaveCount(0);
  });

  test('an account that accepted sees no banner', async ({ page }) => {
    await fakeSignIn(page, { terms_accepted_at: '2026-12-07T08:00:00Z', terms_version: TERMS_VERSION });
    await openAccount(page);
    await expect(page.getByRole('button', { name: 'Șterge contul' })).toBeVisible();
    await expect(page.getByTestId('terms-banner')).toHaveCount(0);
  });

  test('deleting the account: explained, typed, confirmed', async ({ page }) => {
    const errors = watchErrors(page);
    await fakeSignIn(page, { terms_accepted_at: '2026-12-07T08:00:00Z', terms_version: TERMS_VERSION });
    let sent: unknown = null;
    await page.route('**/api/account/delete', async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await openAccount(page);

    await page.getByRole('button', { name: 'Șterge contul' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ștergi contul?' });
    await expect(dialog).toBeVisible();
    for (const text of ['contul și adresa de e-mail', 'fișele și caietele salvate', 'copiii salvați', 'istoricul descărcărilor', 'Facturile se păstrează cât cere legea', 'nu poate fi anulată']) {
      await expect(dialog).toContainText(text);
    }
    const confirm = dialog.getByRole('button', { name: 'Șterge definitiv contul' });
    await expect(confirm).toBeDisabled();
    await expectNoSidewaysScroll(page);

    // Escape closes without deleting anything
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(sent).toBeNull();

    await page.getByRole('button', { name: 'Șterge contul' }).click();
    const input = dialog.getByLabel(/Scrie ȘTERGE/);
    await input.fill('sterg');
    await expect(confirm).toBeDisabled();
    await input.fill('ȘTERGE');
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await page.waitForURL((u) => u.pathname === '/');
    await expect(page.getByRole('status').filter({ hasText: 'Contul tău a fost șters' })).toBeVisible();
    expect(sent).toEqual({ confirm: 'ȘTERGE' });
    expect(new URL(page.url()).search).toBe('');
    expect(errors.filter((e) => !/RSC payload/.test(e))).toEqual([]);
  });

  test('when deletion is not available, the dialog says how to ask for it', async ({ page }) => {
    await fakeSignIn(page, { terms_accepted_at: '2026-12-07T08:00:00Z', terms_version: TERMS_VERSION });
    await page.route('**/api/account/delete', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Ștergerea nu e disponibilă acum.","code":"unavailable"}' }),
    );
    await openAccount(page);
    await page.getByRole('button', { name: 'Șterge contul' }).click();
    const dialog = page.getByRole('dialog', { name: 'Ștergi contul?' });
    await dialog.getByLabel(/Scrie ȘTERGE/).fill('ȘTERGE');
    await dialog.getByRole('button', { name: 'Șterge definitiv contul' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Ștergerea nu e disponibilă acum');
    await expect(dialog.getByRole('alert')).toContainText('scrie-ne', { ignoreCase: true });
    await expect(page).toHaveURL(/\/cont$/);
  });
});
