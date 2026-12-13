import data from './icons.json';
import groups from './icon-groups.json';
import drawings from '@/lib/coloring/drawings.json';
import drawingGroups from '@/lib/coloring/drawing-groups.json';
import { registerIcons, type IconShape } from './icons';

/**
 * Every picture of the sheets at once, for the server (the thumbnails, the sheet pictures of the pages, the
 * download groups) and the tests: importing this module registers them all, so building a sheet there stays
 * synchronous. Never imported by code that runs in the browser: there the pictures come in groups (icons.ts).
 */
const ICONS = (data as { size: number; icons: Record<string, IconShape[]> }).icons;
/** The drawings of „Colorează” (coloring/, scripts/build-coloring.mjs), in the same registry: "desen:<key>". */
const DRAWINGS = (drawings as { size: number; icons: Record<string, IconShape[]> }).icons;
registerIcons(ICONS);
registerIcons(DRAWINGS);

export const ICON_BOX = (data as { size: number }).size;

/** Register every picture again (after a test emptied them). */
export function registerAllIcons(): void {
  registerIcons(ICONS);
  registerIcons(DRAWINGS);
}

/** The size of the box of download group `n`: 36 for the pictures, the box of the drawings after them. */
export function groupBox(n: number): number {
  return n < groups.files.length ? data.size : drawingGroups.size;
}

/**
 * The pictures of download group `n`, in the order of icon-groups.json; after its groups, one drawing of „Colorează” per
 * group, in the order of coloring/drawing-groups.json (hints/icons.ts numbers them the same way).
 */
export function iconGroup(n: number): Record<string, IconShape[]> {
  if (n >= groups.files.length) {
    const of = drawingGroups.of as Record<string, number>;
    return Object.fromEntries(Object.keys(of).filter((k) => of[k] === n - groups.files.length).map((k) => [k, DRAWINGS[k]]));
  }
  const of = groups.of as Record<string, number>;
  return Object.fromEntries(Object.keys(of).filter((k) => of[k] === n).map((k) => [k, ICONS[k]]));
}
