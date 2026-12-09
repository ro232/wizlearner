/**
 * The items of the spelling, punctuation and vocabulary sheets of clasa pregătitoare, clasa I and clasa a II-a (orto-pages.ts
 * draws them, orto-data.ts holds their pools), without imports, so the access rules, the store, the catalogue and the
 * curriculum labels can ask about an item without loading the sheets. Each set is written for one class (ORT_LEVELS); every
 * set is a page of two or three numbered tasks, drawn from its pools by „Altă variantă” (the first variant always the same):
 *
 * - "scr:<1–9>"  Ortografie și punctuație — 1 the capital letter (clasa I), 2 the full stop, the question mark and the
 *                dialogue dash (clasa I); 3 m before b and p, 4 într-un / într-o / dintr-un / dintr-o, 5 sa / s-a,
 *                6 sau / s-au, 7 â and î, 8 x, 9 the exclamation mark, the comma and the colon (clasa a II-a);
 * - "grl:<1–2>"  Grupurile de litere ce, ci, ge, gi, che, chi, ghe, ghi (clasa I, clasa a II-a);
 * - "dif:<1–2>"  Grupurile de vocale oa, ea, ia, ie, ua, uă — the diphthongs, never named so on the sheet (clasa I, a II-a);
 * - "abc:<1–2>"  Alfabetul: the missing letters, the alphabetical order by the first letter (clasa I) and by the first two
 *                letters (clasa a II-a);
 * - "sens:<1–6>" Vocabular, without terminology — 1 words of opposite meaning in pictures (clasa pregătitoare); 2 words of
 *                similar meaning, 3 of opposite meaning (clasa I); 4 similar, 5 opposite, 6 the same form with another
 *                meaning (clasa a II-a);
 * - "desp:1"     Despărțirea cuvintelor în silabe la capăt de rând (clasa a II-a).
 *
 * The prefixes are not used by any other family ("orto:" and "punct:" are the sheets of clasa a III-a and a IV-a, r34.ts).
 */
export type OrtKind = 'scr' | 'grl' | 'dif' | 'abc' | 'sens' | 'desp';
export type OrtLevel = 'CP' | 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const ORT_LEVELS = {
  scr: ['I', 'I', 'II', 'II', 'II', 'II', 'II', 'II', 'II'],
  grl: ['I', 'II'],
  dif: ['I', 'II'],
  abc: ['I', 'II'],
  sens: ['CP', 'I', 'I', 'II', 'II', 'II'],
  desp: ['II'],
} satisfies Record<OrtKind, OrtLevel[]>;

/** The kinds in picker order. */
export const ORT_KINDS: OrtKind[] = ['scr', 'grl', 'dif', 'abc', 'sens', 'desp'];

const SET_ITEM = /^(scr|grl|dif|abc|sens|desp):([1-9])$/;

export function isOrtItem(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= ORT_LEVELS[m[1] as OrtKind].length;
}

/** "scr:5" → ['scr', 5]; anything else → null. */
export function ortParts(item: string): [OrtKind, number] | null {
  if (!isOrtItem(item)) return null;
  const [k, n] = item.split(':');
  return [k as OrtKind, Number(n)];
}

export function ortKindOf(item: string): OrtKind | null {
  return ortParts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function ortSetLevel(item: string): OrtLevel | null {
  const p = ortParts(item);
  return p ? (ORT_LEVELS[p[0]] as OrtLevel[])[p[1] - 1] : null;
}

/** The free plan, as the other sheets of „Jocuri” (lit-sets.ts, siruri-sets.ts): the first set of each class of each kind. */
export function isFreeOrtItem(item: string): boolean {
  const p = ortParts(item);
  if (!p) return false;
  const levels = ORT_LEVELS[p[0]] as OrtLevel[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn from its pools. */
export function hasOrtVariants(item: string): boolean {
  return isOrtItem(item);
}

/** Every item, in picker order. */
export function ortItems(): string[] {
  return ORT_KINDS.flatMap((k) => (ORT_LEVELS[k] as OrtLevel[]).map((_, i) => `${k}:${i + 1}`));
}
