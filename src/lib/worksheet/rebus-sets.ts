/**
 * „Rebusuri” (rebus-data.ts holds the words and the clues, rebus.ts builds the grids, rebus-pages.ts draws them), without
 * imports, so the access rules, the store, the catalogue and the curriculum labels can ask about an item without loading
 * the sheets. Three kinds, every grid built by a seeded generator, so it is always correct and „Altă variantă” gives
 * another one:
 *
 * - "rebimg:<n>"   Rebus cu imagini — a crossword whose clues are pictures (clasa pregătitoare: short words, the first
 *                  letter of each given; clasa I: the whole word);
 * - "rebdef:<n>"   Rebus cu definiții — a crossword with short clues to read (clasa I, clasa a II-a);
 * - "rebvert:<n>"  Rebus cu cuvânt ascuns — the classic rows, one word each, whose coloured column spells a hidden word
 *                  (pictures: clasa pregătitoare, clasa I; clues: clasa I, clasa a II-a).
 *
 * Each set is written for one class and a theme. The prefixes are used by no other family.
 */
export type RebusKind = 'rebimg' | 'rebdef' | 'rebvert';
export type RebusLevel = 'CP' | 'I' | 'II';

export interface RebusSet {
  level: RebusLevel;
  /** The theme of the words (rebus-data.ts): a picture theme, a clue theme, or 'toate'. */
  theme: string;
  /** How the theme is named on the sheet and in the picker. */
  title: string;
}

/** The sets of each kind, set 1 first. */
export const REBUS_SETS: Record<RebusKind, RebusSet[]> = {
  rebimg: [
    { level: 'CP', theme: 'animale', title: 'animale' },
    { level: 'CP', theme: 'acasa', title: 'acasă și la joacă' },
    { level: 'I', theme: 'animale', title: 'animale' },
    { level: 'I', theme: 'fructe', title: 'fructe și legume' },
    { level: 'I', theme: 'natura', title: 'natura și vremea' },
    { level: 'I', theme: 'obiecte', title: 'lucruri și vehicule' },
  ],
  rebdef: [
    { level: 'I', theme: 'animale', title: 'animale' },
    { level: 'I', theme: 'scoala', title: 'școala' },
    { level: 'I', theme: 'familia', title: 'familia și casa' },
    { level: 'I', theme: 'corpul', title: 'corpul omenesc' },
    { level: 'II', theme: 'animale', title: 'animale' },
    { level: 'II', theme: 'anotimpuri', title: 'anotimpuri și natură' },
    { level: 'II', theme: 'plante', title: 'plante, fructe și legume' },
    { level: 'II', theme: 'meserii', title: 'meserii' },
    { level: 'II', theme: 'toate', title: 'de toate' },
  ],
  rebvert: [
    { level: 'CP', theme: 'imagini', title: 'cu imagini' },
    { level: 'I', theme: 'imagini', title: 'cu imagini' },
    { level: 'I', theme: 'definitii', title: 'cu definiții' },
    { level: 'II', theme: 'anotimpuri', title: 'anotimpuri și natură' },
    { level: 'II', theme: 'scoala', title: 'școala și familia' },
  ],
};

export const REBUS_KINDS: RebusKind[] = ['rebimg', 'rebdef', 'rebvert'];

const ITEM = /^(rebimg|rebdef|rebvert):([1-9])$/;

export function isRebusItem(item: string): boolean {
  const m = ITEM.exec(item);
  return !!m && Number(m[2]) <= REBUS_SETS[m[1] as RebusKind].length;
}

export function rebusKindOf(item: string): RebusKind | null {
  return isRebusItem(item) ? (item.split(':')[0] as RebusKind) : null;
}

/** The set of an item (null for anything else). */
export function rebusSetOf(item: string): RebusSet | null {
  if (!isRebusItem(item)) return null;
  const [kind, n] = item.split(':');
  return REBUS_SETS[kind as RebusKind][Number(n) - 1];
}

/** The class a set is written for. */
export function rebusSetLevel(item: string): RebusLevel | null {
  return rebusSetOf(item)?.level ?? null;
}

/** The free plan, as the other lots: the first set of each class of each kind. */
export function isFreeRebusItem(item: string): boolean {
  const set = rebusSetOf(item);
  if (!set) return false;
  const [kind, n] = item.split(':');
  return REBUS_SETS[kind as RebusKind].findIndex((s) => s.level === set.level) === Number(n) - 1;
}

/** „Altă variantă”: every grid is drawn. */
export function hasRebusVariants(item: string): boolean {
  return isRebusItem(item);
}

/** Every item, in picker order. */
export function rebusItems(): string[] {
  return REBUS_KINDS.flatMap((k) => REBUS_SETS[k].map((_, i) => `${k}:${i + 1}`));
}
