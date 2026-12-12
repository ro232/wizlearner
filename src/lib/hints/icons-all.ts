import data from './icons.json';
import groups from './icon-groups.json';
import { registerIcons, type IconShape } from './icons';

/**
 * Every picture of the sheets at once, for the server (the thumbnails, the sheet pictures of the pages, the
 * download groups) and the tests: importing this module registers them all, so building a sheet there stays
 * synchronous. Never imported by code that runs in the browser: there the pictures come in groups (icons.ts).
 */
const ICONS = (data as { size: number; icons: Record<string, IconShape[]> }).icons;
registerIcons(ICONS);

export const ICON_BOX = (data as { size: number }).size;

/** Register every picture again (after a test emptied them). */
export function registerAllIcons(): void {
  registerIcons(ICONS);
}

/** The pictures of download group `n`, in the order of icon-groups.json. */
export function iconGroup(n: number): Record<string, IconShape[]> {
  const of = groups.of as Record<string, number>;
  return Object.fromEntries(Object.keys(of).filter((k) => of[k] === n).map((k) => [k, ICONS[k]]));
}
