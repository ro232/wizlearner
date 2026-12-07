/**
 * Acceptance of the Terms and the Privacy policy.
 *
 * Recorded on the Supabase auth user, in `user_metadata` (no migration needed):
 *   terms_accepted_at  – ISO timestamp of the acceptance
 *   terms_version      – TERMS_VERSION at that moment
 * Email sign-up sends it with the sign-up itself (options.data); Google and the e-mail link send
 * `?terms=<version>` through /auth/callback, which writes it right after the first sign-in.
 * Note: user_metadata can be changed by its own user, so this is a record of the click, not a
 * tamper-proof log.
 */

/** Change it whenever the Terms or the Privacy policy change in substance: everyone is asked again. */
export const TERMS_VERSION = '2026-12-07';

export type TermsMetadata = {
  terms_accepted_at: string;
  terms_version: string;
};

export function termsMetadata(now: Date = new Date()): TermsMetadata {
  return { terms_accepted_at: now.toISOString(), terms_version: TERMS_VERSION };
}

type MaybeUser = { user_metadata?: Record<string, unknown> | null } | null | undefined;

/** True when the person has accepted the current version of the Terms. */
export function hasAcceptedTerms(user: MaybeUser): boolean {
  const meta = user?.user_metadata;
  if (!meta) return false;
  return typeof meta.terms_accepted_at === 'string' && !!meta.terms_accepted_at && meta.terms_version === TERMS_VERSION;
}

/** The value sent through the sign-in link: only the current version counts as an acceptance. */
export function acceptedVersionParam(value: string | null | undefined): boolean {
  return value === TERMS_VERSION;
}

/** Key for „asked once” on /cont (per person and per version), kept in this browser. */
export function termsBannerKey(userId: string): string {
  return `liniatura:terms-banner:${TERMS_VERSION}:${userId}`;
}
