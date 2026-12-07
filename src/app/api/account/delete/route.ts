import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { stripe } from '@/lib/stripe';
import { createRateLimiter, deleteAccount, isDeleteConfirmation, isSameOrigin, type AdminDb } from '@/lib/account/delete-account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// three tries in ten minutes per person (per server instance): a double click, a retry after an error
const allow = createRateLimiter(3, 10 * 60_000);

function allowedOrigins(request: Request): string[] {
  const list = [new URL(request.url).origin];
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) {
    try {
      list.push(new URL(site).origin);
    } catch {
      /* not a URL: ignored */
    }
  }
  return list;
}

/**
 * Deletes the signed-in person's account: cancels the subscription, deletes their rows and the
 * auth user. Invoices are kept for accounting (see src/lib/account/delete-account.ts).
 * Answers JSON; the browser never learns which variable or step failed, the server log does.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request, allowedOrigins(request))) {
    return NextResponse.json({ error: 'Cerere refuzată.' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { confirm?: unknown };
  if (!isDeleteConfirmation(body.confirm)) {
    return NextResponse.json({ error: 'Scrie ȘTERGE ca să confirmi.' }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Intră în cont.' }, { status: 401 });

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('account delete: SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_URL) is not set; self-service deletion is off');
    return NextResponse.json({ error: 'Ștergerea nu e disponibilă acum.', code: 'unavailable' }, { status: 503 });
  }

  if (!allow(user.id)) {
    return NextResponse.json({ error: 'Prea multe încercări. Încearcă din nou peste câteva minute.' }, { status: 429 });
  }

  const result = await deleteAccount(
    user.id,
    createAdminSupabase() as unknown as AdminDb,
    process.env.STRIPE_SECRET_KEY ? stripe() : null,
  );

  if (!result.ok) {
    console.error(`account delete: ${user.id} stopped at step "${result.step}": ${result.detail}`);
    const error = result.step === 'stripe'
      ? 'Nu am putut anula abonamentul, așa că nu am șters nimic. Încearcă din nou peste câteva minute.'
      : 'Nu am putut șterge contul. Încearcă din nou peste câteva minute.';
    return NextResponse.json({ error, code: result.step }, { status: result.step === 'stripe' ? 502 : 500 });
  }
  if (result.stripeSkipped) {
    console.error(`account delete: ${user.id} had a Stripe customer but STRIPE_SECRET_KEY is not set; check for a live subscription by hand`);
  }

  // the session belongs to a user that no longer exists: clear its cookies too
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    /* the browser signs out as well */
  }
  return NextResponse.json({ ok: true });
}
