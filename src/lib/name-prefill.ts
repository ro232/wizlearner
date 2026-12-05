/**
 * Handing a child's name from the home page's demo to /nume („Mai multe opțiuni →”).
 *
 * The name travels in the address FRAGMENT (/nume#nume=Maria), not in the query: a fragment is never
 * sent to the server, so it is not in any request or access log. /nume reads it once, puts it in the
 * field and removes it from the address straight away (before analytics starts, so no page view
 * carries it). Nothing is stored anywhere.
 */

/** Same cap as the name field on /nume. */
export const PREFILL_MAX = 28;

/**
 * A name as it may be put in the field: letters (any alphabet, with diacritics), spaces, hyphens,
 * apostrophes and dots; at most PREFILL_MAX characters; anything else dropped.
 */
export function sanitizePrefillName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\s'’.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PREFILL_MAX)
    .trim();
}

/** The link to /nume with the name in the fragment (plain /nume when there is no usable name). */
export function namePrefillHref(name: string): string {
  const clean = sanitizePrefillName(name);
  return clean ? `/nume#nume=${encodeURIComponent(clean)}` : '/nume';
}

/** The name in a fragment like "#nume=Maria" (also accepts "?nume=" style text), or '' when there is none. */
export function readNamePrefill(fragment: string): string {
  const text = fragment.replace(/^[#?]/, '');
  if (!text) return '';
  let value: string | null;
  try {
    value = new URLSearchParams(text).get('nume');
  } catch {
    return '';
  }
  return sanitizePrefillName(value ?? '');
}
