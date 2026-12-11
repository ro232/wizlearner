/**
 * Static sheet pictures (src/app/miniaturi/[fisa]/fisa.svg): „grupa” is the home page's tile „Fișe pentru toată grupa”;
 * „evaluare” was the old „Evaluarea Națională II” tile. No imports: the home page names them without the sheet engine.
 */
export const DOOR_THUMBS = ['grupa', 'evaluare'] as const;
export type DoorThumb = (typeof DOOR_THUMBS)[number];
export const doorThumbSvg = (id: DoorThumb) => `/miniaturi/${id}/fisa.svg`;
