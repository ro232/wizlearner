import type { WorksheetConfig } from '@/types';

/**
 * „Imaginile: Color / Contur de colorat”: every picture of a sheet (icons.ts `iconOps`) is printed as its colour
 * Twemoji drawing (the default, as on every sheet so far) or as a black outline the child colours in, which also
 * saves the printer's ink (`config.pictureStyle === 'outline'`).
 *
 * The style reaches `iconOps` the same way the variant and the multiplication sign do (variant.ts, mul-sign.ts):
 * `buildWorksheetPages` wraps the whole build (pages, answers, evaluation) in `withPictureStyle`, so the ~130
 * places that draw a picture never need the configuration. Building is synchronous, so the style of the build in
 * progress is a plain module variable, put back in a `finally` whatever happens; outside a build it is colour, so
 * every sheet without the setting (and the book, the printables, the games) stays byte for byte what it was.
 */

export type PictureStyle = 'color' | 'outline';

let current: PictureStyle = 'color';

/** The style a configuration asks for: the outline only for `pictureStyle: 'outline'`, colour otherwise (unset, old sheets). */
export function pictureStyleOf(config: Pick<WorksheetConfig, 'pictureStyle'> | null | undefined): PictureStyle {
  return config?.pictureStyle === 'outline' ? 'outline' : 'color';
}

/** The picture style of the sheet being built (colour outside a build). */
export function currentPictureStyle(): PictureStyle {
  return current;
}

/** Run `fn` with `style` as the style of every picture drawn in it. */
export function withPictureStyle<T>(style: PictureStyle, fn: () => T): T {
  const before = current;
  current = style === 'outline' ? 'outline' : 'color';
  try {
    return fn();
  } finally {
    current = before;
  }
}

/**
 * Pictures whose colour is what the task asks about (a red bead, a yellow card, „red” in English, a road sign):
 * drawn in colour even on an outline sheet. `fn` runs with the colour style, then the sheet's style comes back.
 */
export function inColour<T>(fn: () => T): T {
  return withPictureStyle('color', fn);
}
