import { createServerSupabase } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { safeNextPath } from '@/lib/safe-redirect';
import { acceptedVersionParam, hasAcceptedTerms, termsMetadata } from '@/lib/terms';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next'));

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Google and the e-mail link: the Terms were ticked on the sign-in page before leaving it.
      // Recorded once, for an account that does not have the current acceptance yet (a new one).
      if (acceptedVersionParam(searchParams.get('terms'))) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          if (user && !hasAcceptedTerms(user)) await supabase.auth.updateUser({ data: termsMetadata() });
        } catch (err) {
          // never block the sign-in for it: /cont asks again when the acceptance is missing
          console.error('auth callback: could not record the acceptance of the Terms', err);
        }
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Back to the sign-in page, which explains what happened (and keeps where the person was going).
  return NextResponse.redirect(`${origin}/auth/login?error=auth&next=${encodeURIComponent(next)}`);
}
