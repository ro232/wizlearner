/**
 * Self-service account deletion (/cont → „Șterge contul” → POST /api/account/delete).
 *
 * Order matters: the subscription is cancelled first, so nobody is charged for an account that no
 * longer exists; when Stripe refuses, nothing is deleted. Then every row keyed by the user is
 * deleted, then the auth user (whose deletion would also cascade to most of them).
 *
 * Kept on purpose:
 *  - fiscal_invoices: accounting records the law requires us to keep. Their user_id becomes NULL
 *    (ON DELETE SET NULL) when the profile goes.
 *  - access_codes: a redeemed code stays used (it must not become valid again); only the link to
 *    the person (used_by) is removed. That link also has no ON DELETE rule and would otherwise
 *    block deleting the profile.
 *  - the Stripe customer and its payment history, kept by Stripe for the same accounting reason.
 */

/** Tables whose rows belong to one person, with the column that names them. */
export const USER_TABLES: ReadonlyArray<{ table: string; column: string }> = [
  { table: 'download_history', column: 'user_id' },
  { table: 'child_profiles', column: 'user_id' },
  { table: 'saved_worksheets', column: 'user_id' },
  { table: 'children_progress', column: 'user_id' },
  { table: 'template_ratings', column: 'user_id' },
  { table: 'community_templates', column: 'creator_id' },
  { table: 'access_code_attempts', column: 'user_id' },
];

/** Kept for accounting; never deleted here. */
export const KEPT_TABLES = ['fiscal_invoices'] as const;

/** Subscription states that can still charge the card. */
const LIVE_SUBSCRIPTION = new Set(['active', 'trialing', 'past_due', 'unpaid', 'incomplete', 'paused']);

type DbError = { code?: string; message?: string } | null;
type DbResult = PromiseLike<{ error: DbError; data?: unknown }>;

/** The few calls of the service-role Supabase client that deletion needs (easy to stand in for in tests). */
export interface AdminDb {
  from(table: string): {
    select(columns: string): { eq(column: string, value: string): { maybeSingle(): DbResult } };
    delete(): { eq(column: string, value: string): DbResult };
    update(values: Record<string, unknown>): { eq(column: string, value: string): DbResult };
  };
  auth: { admin: { deleteUser(id: string): PromiseLike<{ error: DbError }> } };
}

export interface StripeLike {
  subscriptions: {
    list(params: { customer: string; status: 'all'; limit: number }): Promise<{ data: Array<{ id: string; status: string }> }>;
    cancel(id: string): Promise<unknown>;
  };
}

export type DeleteResult =
  | { ok: true; cancelledSubscriptions: string[]; stripeSkipped: boolean }
  | { ok: false; step: 'profile' | 'stripe' | 'rows' | 'auth'; detail: string };

/** A table (or column) that this database does not have: an older install, nothing to delete there. */
export function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || error.code === '42703' || /does not exist|could not find the table/i.test(error.message ?? '');
}

export async function deleteAccount(userId: string, admin: AdminDb, stripe: StripeLike | null): Promise<DeleteResult> {
  // 1. The subscription, if there is one.
  const { data: profile, error: profileError } = (await admin.from('users_profile').select('stripe_customer_id').eq('id', userId).maybeSingle()) as {
    data: { stripe_customer_id?: string | null } | null;
    error: DbError;
  };
  if (profileError && !isMissingTable(profileError)) return { ok: false, step: 'profile', detail: profileError.message ?? 'profile read failed' };

  const customer = profile?.stripe_customer_id ?? null;
  const cancelled: string[] = [];
  let stripeSkipped = false;
  if (customer) {
    if (!stripe) {
      // Stripe is not configured here: nothing can be cancelled from this server. Logged for the operator.
      stripeSkipped = true;
    } else {
      try {
        const subs = await stripe.subscriptions.list({ customer, status: 'all', limit: 100 });
        for (const sub of subs.data) {
          if (!LIVE_SUBSCRIPTION.has(sub.status)) continue;
          await stripe.subscriptions.cancel(sub.id);
          cancelled.push(sub.id);
        }
      } catch (err) {
        return { ok: false, step: 'stripe', detail: err instanceof Error ? err.message : String(err) };
      }
    }
  }

  // 2. The person's rows.
  for (const { table, column } of USER_TABLES) {
    const { error } = await admin.from(table).delete().eq(column, userId);
    if (error && !isMissingTable(error)) return { ok: false, step: 'rows', detail: `${table}: ${error.message ?? error.code}` };
  }
  const { error: codeError } = await admin.from('access_codes').update({ used_by: null }).eq('used_by', userId);
  if (codeError && !isMissingTable(codeError)) return { ok: false, step: 'rows', detail: `access_codes: ${codeError.message ?? codeError.code}` };

  const { error: profileDelete } = await admin.from('users_profile').delete().eq('id', userId);
  if (profileDelete && !isMissingTable(profileDelete)) return { ok: false, step: 'rows', detail: `users_profile: ${profileDelete.message ?? profileDelete.code}` };

  // 3. The account itself (e-mail, password, Google link).
  const { error: authError } = await admin.auth.admin.deleteUser(userId);
  if (authError) return { ok: false, step: 'auth', detail: authError.message ?? 'deleteUser failed' };

  return { ok: true, cancelledSubscriptions: cancelled, stripeSkipped };
}

/** What the person must type in the dialog. */
export const DELETE_CONFIRM_WORD = 'ȘTERGE';

/**
 * Accepts „ȘTERGE” in any case, ignoring spaces around, also written with the old cedilla or
 * without the diacritic („STERGE”, for a keyboard without Romanian letters).
 */
export function isDeleteConfirmation(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  // „Ș” (comma below), the old „Ş” (cedilla) and a plain „S” all count
  const word = value.trim().normalize('NFC').toLocaleUpperCase('ro-RO').replace(/[ŞȘ]/g, 'S');
  return word === 'STERGE';
}

/**
 * Same-origin check for a state-changing request: the browser sends Origin on every POST from a
 * page, and Sec-Fetch-Site on modern browsers. A request from another site (or with no Origin at
 * all) is refused.
 */
export function isSameOrigin(request: Request, allowed: string[]): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  return allowed.includes(origin);
}

/** A tiny per-instance limiter: enough to stop a loop of clicks; the confirmation word does the rest. */
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now: number = Date.now()): boolean => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
