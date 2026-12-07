/**
 * The static sheet pictures of the home page's square tiles „Pentru toată grupa” and „Evaluarea
 * Națională II” (src/app/miniaturi/[fisa]/fisa.svg). No imports: the home page names them without
 * the sheet engine.
 */
export const DOOR_THUMBS = ['grupa', 'evaluare'] as const;
export type DoorThumb = (typeof DOOR_THUMBS)[number];
export const doorThumbSvg = (id: DoorThumb) => `/miniaturi/${id}/fisa.svg`;
