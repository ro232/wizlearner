/**
 * „Fișă din poză” (/din-poza): a prototype. The teacher photographs a page of a textbook, the board or a notebook; a
 * vision model only RECOGNISES what the page practises and picks up to three sheets of our own catalogue; the sheet
 * itself is drawn by our generators, as always. Off unless NEXT_PUBLIC_DIN_POZA=1 (set it on Preview only while testing).
 * Light on purpose: the generator and the page read this without the catalogue.
 */

/** Written with the literal variable name, so Next inlines it in the browser and a test can change it. */
export function dinPozaEnabled(): boolean {
  // on with the flag, and on every Vercel preview (protected by Vercel login), never on production without the flag
  return process.env.NEXT_PUBLIC_DIN_POZA === '1' || process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';
}

export const DIN_POZA_PATH = '/din-poza';
export const DIN_POZA_API = '/api/din-poza';

/** The photo, after the browser has shrunk it: the longest side and the JPEG quality. */
export const MAX_SIDE = 1280;
export const JPEG_QUALITY = 0.8;
/** The most the route accepts (a 1280 px JPEG at 0.8 is ~150–400 KB). */
export const MAX_BYTES = 2 * 1024 * 1024;
/** Two or three pages of one lesson make one sheet: at most 3 photos in one request, 5 MB together. */
export const MAX_PHOTOS = 3;
export const MAX_TOTAL_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AcceptedType = (typeof ACCEPTED_TYPES)[number];

/** How long the route waits for the model. */
export const TIMEOUT_MS = 30_000;

/** A current small model that reads images; ANTHROPIC_MODEL overrides it. */
export const DEFAULT_MODEL = 'claude-haiku-5-5';

/** Per visitor (IP), per server instance: photos an hour and a day. And for the whole instance, a day (DIN_POZA_DAILY_CAP). */
export const LIMIT_HOUR = 10;
export const LIMIT_DAY = 30;
export const DEFAULT_DAILY_CAP = 300;

/** What the page says above the button. */
/** The line by the photo buttons. */
export const NAME_NOTICE = 'Acoperiți numele copilului înainte de fotografiere. Pozele nu sunt păstrate.';
export const PHOTO_NOTICE = 'Nu păstrăm poza: o folosim doar ca să alegem fișa și o ștergem imediat. Nu fotografia fețele copiilor.';
