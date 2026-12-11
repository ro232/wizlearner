/**
 * The items of the second lot of mathematics sheets of clasa pregătitoare, clasa I and clasa a II-a (mate2-pages.ts draws
 * them, mate2-data.ts draws their numbers), without imports, so the access rules, the store, the catalogue and the
 * curriculum labels can ask about an item without loading the sheets. Each set is written for one class (M2_LEVELS); every
 * set is a page of one to three numbered tasks, drawn by „Altă variantă” (the first variant always the same):
 *
 * - "casa:<1–4>"  Casa numerelor — 1 up to 6, 2 up to 10 (clasa pregătitoare); 3 up to 10 with 0, 4 up to 20 (clasa I);
 * - "desc:<1–4>"  Descompunerea numerelor with branches — 1 with pictures, 2 up to 10 (clasa pregătitoare); 3 up to 10, in
 *                 several ways, 4 up to 20: 14 = 10 + 4 (clasa I);
 * - "zu:<1–2>"    Zeci și unități până la 100 — 1 bundles of ten sticks, 2 the number from its tens and units (clasa I);
 * - "p10:<1–5>"   Trecerea peste 10 prin descompunere: 4 + 8 = 4 + 6 + 2 = 10 + 2 = 12, 14 − 7 = 14 − 4 − 3 = 10 − 3 = 7 —
 *                 1 addition, 2 subtraction with ten-frames (clasa pregătitoare); 3 addition, 4 subtraction, 5 both
 *                 (clasa I);
 * - "dc:<1–4>"    Adunarea și scăderea prin descompunere până la 100 — 1 a number of one digit, to the next ten
 *                 (clasa I); 2 addition, 3 subtraction, 4 both, by tens and units: 36 + 27 = 36 + 20 + 7 (clasa a II-a);
 * - "proba:<1–2>" Proba operațiilor — 1 addition and subtraction (clasa I); 2 also multiplication and division (a II-a);
 * - "dtab:<1–3>"  Date: 1 count and record in a table (clasa I); 2 a table and a bar chart (clasa a II-a); 3 the bar chart
 *                 of clasa I (up to 8, the bars coloured after the table, the chart read) — added with the fourth lot;
 * - "corp:<1–2>"  Corpuri geometrice în jurul nostru: 1 cub, cuboid, sferă (clasa pregătitoare); 2 also the cylinder and
 *                 the faces (clasa I). Clasa a II-a has its own sheet with the cone (mem.ts solid:1).
 *
 * The prefixes are used by no other family.
 */
export type M2Kind = 'casa' | 'desc' | 'zu' | 'p10' | 'dc' | 'proba' | 'dtab' | 'corp';
export type M2Level = 'CP' | 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const M2_LEVELS = {
  casa: ['CP', 'CP', 'I', 'I'],
  desc: ['CP', 'CP', 'I', 'I'],
  zu: ['I', 'I'],
  p10: ['CP', 'CP', 'I', 'I', 'I'],
  dc: ['I', 'II', 'II', 'II'],
  proba: ['I', 'II'],
  dtab: ['I', 'II', 'I'],
  corp: ['CP', 'I'],
} satisfies Record<M2Kind, M2Level[]>;

/** The kinds in picker order. */
export const M2_KINDS: M2Kind[] = ['casa', 'desc', 'zu', 'p10', 'dc', 'proba', 'dtab', 'corp'];

const SET_ITEM = /^(casa|desc|zu|p10|dc|proba|dtab|corp):([1-9])$/;

export function isM2Item(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= M2_LEVELS[m[1] as M2Kind].length;
}

/** "p10:3" → ['p10', 3]; anything else → null. */
export function m2Parts(item: string): [M2Kind, number] | null {
  if (!isM2Item(item)) return null;
  const [k, n] = item.split(':');
  return [k as M2Kind, Number(n)];
}

export function m2KindOf(item: string): M2Kind | null {
  return m2Parts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function m2SetLevel(item: string): M2Level | null {
  const p = m2Parts(item);
  return p ? (M2_LEVELS[p[0]] as M2Level[])[p[1] - 1] : null;
}

/** The free plan, as the spelling sheets (orto-sets.ts): the first set of each class of each kind. */
export function isFreeM2Item(item: string): boolean {
  const p = m2Parts(item);
  if (!p) return false;
  const levels = M2_LEVELS[p[0]] as M2Level[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn. */
export function hasM2Variants(item: string): boolean {
  return isM2Item(item);
}

/** Every item, in picker order. */
export function m2Items(): string[] {
  return M2_KINDS.flatMap((k) => (M2_LEVELS[k] as M2Level[]).map((_, i) => `${k}:${i + 1}`));
}
