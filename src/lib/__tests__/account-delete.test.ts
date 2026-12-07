import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  USER_TABLES,
  createRateLimiter,
  deleteAccount,
  isDeleteConfirmation,
  isSameOrigin,
  type AdminDb,
  type StripeLike,
} from '@/lib/account/delete-account';

/** A stand-in for the service-role client that writes down every call. */
function fakeAdmin(opts: { profile?: Record<string, unknown> | null; failOn?: string; missing?: string[]; authError?: string } = {}) {
  const calls: string[] = [];
  const result = (table: string) => {
    if (opts.missing?.includes(table)) return { error: { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` } };
    if (opts.failOn === table) return { error: { code: '500', message: 'boom' } };
    return { error: null };
  };
  const admin: AdminDb = {
    from: (table: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: opts.profile === undefined ? { stripe_customer_id: null } : opts.profile, error: null }) }) }),
      delete: () => ({ eq: async (col: string) => { calls.push(`delete ${table}.${col}`); return result(table); } }),
      update: (values: Record<string, unknown>) => ({ eq: async (col: string) => { calls.push(`update ${table}.${col} ${JSON.stringify(values)}`); return result(table); } }),
    }),
    auth: { admin: { deleteUser: async (id: string) => { calls.push(`deleteUser ${id}`); return { error: opts.authError ? { message: opts.authError } : null }; } } },
  };
  return { admin, calls };
}

function fakeStripe(subs: Array<{ id: string; status: string }>, fail = false) {
  const cancel = vi.fn(async () => {
    if (fail) throw new Error('stripe down');
    return {};
  });
  const stripe: StripeLike = { subscriptions: { list: vi.fn(async () => ({ data: subs })), cancel } };
  return { stripe, cancel };
}

describe('deleteAccount', () => {
  it('deletes every table keyed by the user, then the profile, then the auth user', async () => {
    const { admin, calls } = fakeAdmin();
    const res = await deleteAccount('u-1', admin, null);
    expect(res).toEqual({ ok: true, cancelledSubscriptions: [], stripeSkipped: false });
    for (const { table, column } of USER_TABLES) expect(calls).toContain(`delete ${table}.${column}`);
    expect(calls).toContain('update access_codes.used_by {"used_by":null}');
    expect(calls.indexOf('delete users_profile.id')).toBeGreaterThan(calls.indexOf('update access_codes.used_by {"used_by":null}'));
    expect(calls.at(-1)).toBe('deleteUser u-1');
  });

  it('keeps the invoices', async () => {
    const { admin, calls } = fakeAdmin();
    await deleteAccount('u-1', admin, null);
    expect(calls.some((c) => c.includes('fiscal_invoices'))).toBe(false);
    expect(USER_TABLES.map((t) => t.table)).toEqual(expect.arrayContaining(['child_profiles', 'saved_worksheets', 'download_history']));
  });

  it('cancels only the live subscriptions, before deleting anything', async () => {
    const { admin, calls } = fakeAdmin({ profile: { stripe_customer_id: 'cus_1' } });
    const { stripe, cancel } = fakeStripe([
      { id: 'sub_live', status: 'active' },
      { id: 'sub_late', status: 'past_due' },
      { id: 'sub_old', status: 'canceled' },
    ]);
    const res = await deleteAccount('u-1', admin, stripe);
    expect(res).toMatchObject({ ok: true, cancelledSubscriptions: ['sub_live', 'sub_late'] });
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(calls.at(-1)).toBe('deleteUser u-1');
  });

  it('deletes nothing when Stripe refuses the cancellation', async () => {
    const { admin, calls } = fakeAdmin({ profile: { stripe_customer_id: 'cus_1' } });
    const { stripe } = fakeStripe([{ id: 'sub_live', status: 'active' }], true);
    const res = await deleteAccount('u-1', admin, stripe);
    expect(res).toMatchObject({ ok: false, step: 'stripe' });
    expect(calls).toEqual([]);
  });

  it('skips Stripe gracefully when it is not configured', async () => {
    const { admin, calls } = fakeAdmin({ profile: { stripe_customer_id: 'cus_1' } });
    const res = await deleteAccount('u-1', admin, null);
    expect(res).toMatchObject({ ok: true, stripeSkipped: true });
    expect(calls.at(-1)).toBe('deleteUser u-1');
  });

  it('tolerates tables an older database does not have', async () => {
    const { admin } = fakeAdmin({ missing: ['children_progress', 'template_ratings', 'community_templates', 'access_code_attempts'] });
    expect((await deleteAccount('u-1', admin, null)).ok).toBe(true);
  });

  it('stops before the auth user when a delete fails', async () => {
    const { admin, calls } = fakeAdmin({ failOn: 'saved_worksheets' });
    const res = await deleteAccount('u-1', admin, null);
    expect(res).toMatchObject({ ok: false, step: 'rows' });
    expect(calls.some((c) => c.startsWith('deleteUser'))).toBe(false);
  });

  it('reports a failed auth deletion', async () => {
    const { admin } = fakeAdmin({ authError: 'nope' });
    expect(await deleteAccount('u-1', admin, null)).toMatchObject({ ok: false, step: 'auth' });
  });
});

describe('guards', () => {
  it('wants the word ȘTERGE', () => {
    for (const ok of ['ȘTERGE', 'șterge', ' ȘTERGE ', 'ŞTERGE', 'STERGE']) expect(isDeleteConfirmation(ok), ok).toBe(true);
    for (const no of ['', 'sterg', 'DELETE', 'ȘTERGE CONTUL', null, 1]) expect(isDeleteConfirmation(no), String(no)).toBe(false);
  });

  it('accepts only same-origin requests', () => {
    const req = (headers: Record<string, string>) => new Request('https://site.test/api/account/delete', { method: 'POST', headers });
    const allowed = ['https://site.test'];
    expect(isSameOrigin(req({ origin: 'https://site.test', 'sec-fetch-site': 'same-origin' }), allowed)).toBe(true);
    expect(isSameOrigin(req({ origin: 'https://site.test' }), allowed)).toBe(true);
    expect(isSameOrigin(req({ origin: 'https://evil.test' }), allowed)).toBe(false);
    expect(isSameOrigin(req({ origin: 'https://site.test', 'sec-fetch-site': 'cross-site' }), allowed)).toBe(false);
    expect(isSameOrigin(req({}), allowed)).toBe(false);
  });

  it('limits the attempts per person', () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow('a', 0)).toBe(true);
    expect(allow('a', 10)).toBe(true);
    expect(allow('a', 20)).toBe(false);
    expect(allow('b', 20)).toBe(true);
    expect(allow('a', 1500)).toBe(true);
  });
});

// ---- the route, with Supabase and Stripe mocked ----
let user: { id: string } | null = { id: 'u-1' };
const signOut = vi.fn(async () => ({ error: null }));
vi.mock('@/lib/supabase/server', () => ({ createServerSupabase: () => ({ auth: { getUser: async () => ({ data: { user } }), signOut } }) }));
let adminFake = fakeAdmin();
vi.mock('@/lib/supabase/admin', () => ({ createAdminSupabase: () => adminFake.admin }));
let stripeFake = fakeStripe([]);
vi.mock('@/lib/stripe', () => ({ stripe: () => stripeFake.stripe }));

describe('POST /api/account/delete', () => {
  let n = 0;
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://x.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role');
    vi.stubEnv('STRIPE_SECRET_KEY', '');
    // a new person per test, so the per-person limiter does not carry over
    user = { id: `u-${++n}` };
    adminFake = fakeAdmin();
    stripeFake = fakeStripe([]);
    signOut.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const post = async (body: unknown = { confirm: 'ȘTERGE' }, origin: string | null = 'https://site.test') => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (origin) headers.origin = origin;
    const { POST } = await import('@/app/api/account/delete/route');
    return POST(new Request('https://site.test/api/account/delete', { method: 'POST', headers, body: JSON.stringify(body) }));
  };

  it('deletes the account and signs out', async () => {
    const res = await post();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(adminFake.calls.at(-1)).toBe(`deleteUser ${user!.id}`);
    expect(signOut).toHaveBeenCalled();
  });

  it('cancels the subscription when Stripe is configured', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    adminFake = fakeAdmin({ profile: { stripe_customer_id: 'cus_1' } });
    stripeFake = fakeStripe([{ id: 'sub_1', status: 'active' }]);
    expect((await post()).status).toBe(200);
    expect(stripeFake.cancel).toHaveBeenCalledWith('sub_1');
  });

  it('answers 502 and deletes nothing when the subscription cannot be cancelled', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    adminFake = fakeAdmin({ profile: { stripe_customer_id: 'cus_1' } });
    stripeFake = fakeStripe([{ id: 'sub_1', status: 'active' }], true);
    const res = await post();
    expect(res.status).toBe(502);
    expect(adminFake.calls).toEqual([]);
  });

  it('refuses another site, a missing confirmation and a signed-out visitor', async () => {
    expect((await post(undefined, 'https://evil.test')).status).toBe(403);
    expect((await post(undefined, null)).status).toBe(403);
    expect((await post({ confirm: 'da' })).status).toBe(400);
    user = null;
    expect((await post()).status).toBe(401);
    expect(adminFake.calls).toEqual([]);
  });

  it('answers 503 without the service role key, never naming it to the browser', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    const res = await post();
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ error: 'Ștergerea nu e disponibilă acum.', code: 'unavailable' });
    expect(text).not.toMatch(/SUPABASE|KEY/);
  });

  it('limits repeated attempts', async () => {
    adminFake = fakeAdmin({ failOn: 'saved_worksheets' });
    expect((await post()).status).toBe(500);
    expect((await post()).status).toBe(500);
    expect((await post()).status).toBe(500);
    expect((await post()).status).toBe(429);
  });
});
