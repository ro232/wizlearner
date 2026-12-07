import { afterEach, describe, expect, it, vi } from 'vitest';
import { TERMS_VERSION, acceptedVersionParam, hasAcceptedTerms, termsBannerKey, termsMetadata } from '@/lib/terms';

describe('terms acceptance', () => {
  it('records the time and the current version', () => {
    const meta = termsMetadata(new Date('2026-12-07T10:00:00Z'));
    expect(meta).toEqual({ terms_accepted_at: '2026-12-07T10:00:00.000Z', terms_version: TERMS_VERSION });
    expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('knows who accepted the current version', () => {
    expect(hasAcceptedTerms({ user_metadata: termsMetadata() })).toBe(true);
    expect(hasAcceptedTerms({ user_metadata: { terms_accepted_at: '2026-01-01T00:00:00Z', terms_version: '2025-01-01' } })).toBe(false);
    expect(hasAcceptedTerms({ user_metadata: { terms_version: TERMS_VERSION } })).toBe(false);
    expect(hasAcceptedTerms({ user_metadata: {} })).toBe(false);
    expect(hasAcceptedTerms({ user_metadata: null })).toBe(false);
    expect(hasAcceptedTerms(null)).toBe(false);
  });

  it('takes only the current version from the sign-in link', () => {
    expect(acceptedVersionParam(TERMS_VERSION)).toBe(true);
    expect(acceptedVersionParam('1')).toBe(false);
    expect(acceptedVersionParam(null)).toBe(false);
  });

  it('asks once per person and per version', () => {
    expect(termsBannerKey('u-1')).not.toBe(termsBannerKey('u-2'));
    expect(termsBannerKey('u-1')).toContain(TERMS_VERSION);
  });
});

// /auth/callback: Google and the e-mail link record the acceptance right after the first sign-in.
const exchange = vi.fn(async () => ({ error: null as null | { message: string } }));
const updateUser = vi.fn(async () => ({ error: null }));
let user: { id: string; user_metadata: Record<string, unknown> } | null = { id: 'u-1', user_metadata: {} };
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabase: () => ({ auth: { exchangeCodeForSession: exchange, getUser: async () => ({ data: { user } }), updateUser } }),
}));

describe('GET /auth/callback', () => {
  afterEach(() => {
    exchange.mockClear();
    updateUser.mockClear();
    user = { id: 'u-1', user_metadata: {} };
  });
  const callback = async (query: string) => (await import('@/app/auth/callback/route')).GET(new Request(`https://site.test/auth/callback?${query}`));

  it('records the acceptance for a new account and goes on to the page', async () => {
    const res = await callback(`code=abc&next=%2Fcont&terms=${TERMS_VERSION}`);
    expect(res.headers.get('location')).toBe('https://site.test/cont');
    expect(updateUser).toHaveBeenCalledTimes(1);
    expect(updateUser.mock.calls[0]).toEqual([{ data: expect.objectContaining({ terms_version: TERMS_VERSION }) }]);
  });

  it('does not overwrite an earlier acceptance of the same version', async () => {
    user = { id: 'u-1', user_metadata: { terms_accepted_at: '2026-12-07T08:00:00Z', terms_version: TERMS_VERSION } };
    await callback(`code=abc&terms=${TERMS_VERSION}`);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('records nothing without the ticked box, or for an old version', async () => {
    await callback('code=abc');
    await callback('code=abc&terms=2020-01-01');
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('never blocks the sign-in when recording fails', async () => {
    updateUser.mockRejectedValueOnce(new Error('network'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await callback(`code=abc&terms=${TERMS_VERSION}`);
    expect(res.headers.get('location')).toMatch(/^https:\/\/site\.test\/(?!auth)/);
    spy.mockRestore();
  });

  it('sends a failed code back to the sign-in page', async () => {
    exchange.mockResolvedValueOnce({ error: { message: 'bad' } });
    const res = await callback(`code=abc&terms=${TERMS_VERSION}`);
    expect(res.headers.get('location')).toContain('/auth/login?error=auth');
    expect(updateUser).not.toHaveBeenCalled();
  });
});
