/**
 * The fourth lot of mathematics sheets (mate4-pages.ts draws them, mate4-data.ts draws their numbers), without imports, so the
 * access rules, the store, the catalogue and the curriculum labels can ask about an item without loading the sheets. The
 * kinds of exercise a clasa I workbook repeats on many pages and the library did not have; each set is written for one class
 * (M4_LEVELS) and is a page of one to three numbered tasks, drawn by „Altă variantă” (the first variant always the same):
 *
 * - "o31:<1–5>"    Adunări și scăderi 0–31 cu numere de două cifre — 1 addition, 2 subtraction without crossing the ten;
 *                  3 addition, 4 subtraction with crossing; 5 both (clasa I: 12 + 15, 31 − 17; not the CP rule of 1–5);
 * - "enunt:<1–2>"  Enunțuri matematice — „Află suma numerelor 12 și 5”, „Cu cât este mai mare 15 decât 9?”: the child
 *                  writes the operation and its result; 1 up to 20, 2 up to 100;
 * - "scrie:<1–3>"  Scrie numerele care… — from–to, between, even or odd, a condition on the digits; 1 up to 20, 2 up to
 *                  31, 3 up to 100;
 * - "axa:<1–2>"    Axa numerelor — missing numbers, jumps (+n, −n arcs), the numbers of marked points, numbers to mark;
 *                  1 up to 20, 2 up to 100;
 * - "ord:<1–3>"    Ordonează numerele — crescător and descrescător, with < and >; 1 up to 20, 2 up to 31, 3 up to 100;
 * - "lant:<1–2>"   Lanțul operațiilor — a start number and the boxes of a path of +a, −b…; 1 up to 20, 2 up to 100;
 * - "pir:<1–2>"    Piramida numerelor — each brick the sum of the two under it; 1 up to 20, 2 up to 100;
 * - "masina:<1–2>" Mașina de adunat și de scăzut — the rule +n or −n, the numbers in and out of a table; 1 up to 20,
 *                  2 up to 100;
 * - "colv:<1–3>"   Adunări și scăderi în coloană, pe pătrățele — 1 without, 2 with crossing the ten (clasa I); 3 both,
 *                  with a missing digit (clasa a II-a), all up to 100.
 *
 * The prefixes are used by no other family.
 */
export type M4Kind = 'o31' | 'enunt' | 'scrie' | 'axa' | 'ord' | 'lant' | 'pir' | 'masina' | 'colv';
export type M4Level = 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const M4_LEVELS = {
  o31: ['I', 'I', 'I', 'I', 'I'],
  enunt: ['I', 'I'],
  scrie: ['I', 'I', 'I'],
  axa: ['I', 'I'],
  ord: ['I', 'I', 'I'],
  lant: ['I', 'I'],
  pir: ['I', 'I'],
  masina: ['I', 'I'],
  colv: ['I', 'I', 'II'],
} satisfies Record<M4Kind, M4Level[]>;

/** The kinds in picker order. */
export const M4_KINDS: M4Kind[] = ['o31', 'enunt', 'scrie', 'axa', 'ord', 'lant', 'pir', 'masina', 'colv'];

const SET_ITEM = /^(o31|enunt|scrie|axa|ord|lant|pir|masina|colv):([1-9])$/;

export function isM4Item(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= M4_LEVELS[m[1] as M4Kind].length;
}

/** "pir:2" → ['pir', 2]; anything else → null. */
export function m4Parts(item: string): [M4Kind, number] | null {
  if (!isM4Item(item)) return null;
  const [k, n] = item.split(':');
  return [k as M4Kind, Number(n)];
}

export function m4KindOf(item: string): M4Kind | null {
  return m4Parts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function m4SetLevel(item: string): M4Level | null {
  const p = m4Parts(item);
  return p ? (M4_LEVELS[p[0]] as M4Level[])[p[1] - 1] : null;
}

/** The free plan, as the second lot (mate2-sets.ts): the first set of each class of each kind. */
export function isFreeM4Item(item: string): boolean {
  const p = m4Parts(item);
  if (!p) return false;
  const levels = M4_LEVELS[p[0]] as M4Level[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn. */
export function hasM4Variants(item: string): boolean {
  return isM4Item(item);
}

/** Every item, in picker order. */
export function m4Items(): string[] {
  return M4_KINDS.flatMap((k) => (M4_LEVELS[k] as M4Level[]).map((_, i) => `${k}:${i + 1}`));
}
