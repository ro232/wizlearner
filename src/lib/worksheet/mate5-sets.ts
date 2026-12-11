/**
 * The fifth lot of „Matematică și explorarea mediului” sheets (mate5-pages.ts draws them), without imports, so the access
 * rules, the store, the catalogue and the curriculum labels can ask about an item without loading the sheets. The lessons of
 * a clasa I workbook the library still did not cover; each set is written for one class (M5_LEVELS) and is a page of two to
 * four numbered tasks, drawn by „Altă variantă” (the first variant always the same):
 *
 * - "cmpa:<1–2>"   Comparări cu alegere — adevărat/fals, alege semnul, taie numerele, scrie un număr potrivit, cifra lipsă
 *                  (1 up to 20, 2 up to 100);
 * - "suta:<1–2>"   Tabelul numerelor — 1 the numbers 1–30 with gaps and their neighbours; 2 the hundred table, its pieces and
 *                  „mai aproape de…” (the nearest ten);
 * - "famop:<1–2>"  Familia de operații — three numbers, two additions and two subtractions; the table with two entries; the
 *                  magic square (1 up to 20, 2 up to 100);
 * - "necun:<1–2>"  Numărul necunoscut — a letter for the number, the inverse operation, the check; the pictures that hide a
 *                  number (1 up to 20, 2 up to 100);
 * - "prob2:<1–2>"  Probleme în doi pași, with a), b), c) (1 up to 20, 2 up to 100);
 * - "banim:<1–3>"  Lei și bani — 1 the coins of 1, 5, 10, 50 de bani; 2 lei și bani, the change (clasa I); 3 the same with
 *                  bigger sums (clasa a II-a);
 * - "durata:<1–2>" Durate — 1 days, weeks, months, the date in two ways, „peste n zile”; 2 the hours of a day, 13–24,
 *                  „peste n ore”, how long it lasts;
 * - "sageti:<1–2>" Desen pe caroiaj după cod de săgeți — 1 draw by the code; 2 write the code, continue the row of signs;
 * - "liniio:1"     Linii verticale, orizontale, oblice;
 * - "intext:1"     Interior și exterior — overlapping figures with numbers;
 * - "stdr:1"       Stânga și dreapta;
 * - "figpct:1"     Figuri cu rigla — join the points, colour squares to make a figure;
 * - "evor:1", "evfig:1", "evmed:1"  Evaluări: orientare spațială, figuri geometrice, explorarea mediului;
 * - "terra:1"      Soarele și Pământul — day and night, the year and the seasons by the movements of the Earth;
 * - "energ:<1–2>"  Energia — 1 forms of energy and their sources; 2 sources that run out and sources that do not.
 *
 * The prefixes are used by no other family.
 */
export type M5Kind =
  | 'cmpa' | 'suta' | 'famop' | 'necun' | 'prob2' | 'banim' | 'durata'
  | 'sageti' | 'liniio' | 'intext' | 'stdr' | 'figpct'
  | 'evor' | 'evfig' | 'evmed' | 'terra' | 'energ';
export type M5Level = 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const M5_LEVELS = {
  cmpa: ['I', 'I'],
  suta: ['I', 'I'],
  famop: ['I', 'I'],
  necun: ['I', 'I'],
  prob2: ['I', 'I'],
  banim: ['I', 'I', 'II'],
  durata: ['I', 'I'],
  sageti: ['I', 'I'],
  liniio: ['I'],
  intext: ['I'],
  stdr: ['I'],
  figpct: ['I'],
  evor: ['I'],
  evfig: ['I'],
  evmed: ['I'],
  terra: ['I'],
  energ: ['I', 'I'],
} satisfies Record<M5Kind, M5Level[]>;

/** The kinds in picker order. */
export const M5_KINDS: M5Kind[] = ['cmpa', 'suta', 'famop', 'necun', 'prob2', 'banim', 'durata', 'sageti', 'liniio', 'intext', 'stdr', 'figpct', 'evor', 'evfig', 'terra', 'energ', 'evmed'];

/** The kinds of „Explorarea mediului” (the others are mathematics). */
export const M5_MEDIU: M5Kind[] = ['terra', 'energ', 'evmed'];

const SET_ITEM = /^(cmpa|suta|famop|necun|prob2|banim|durata|sageti|liniio|intext|stdr|figpct|evor|evfig|evmed|terra|energ):([1-9])$/;

export function isM5Item(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= M5_LEVELS[m[1] as M5Kind].length;
}

/** "suta:2" → ['suta', 2]; anything else → null. */
export function m5Parts(item: string): [M5Kind, number] | null {
  if (!isM5Item(item)) return null;
  const [k, n] = item.split(':');
  return [k as M5Kind, Number(n)];
}

export function m5KindOf(item: string): M5Kind | null {
  return m5Parts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function m5SetLevel(item: string): M5Level | null {
  const p = m5Parts(item);
  return p ? (M5_LEVELS[p[0]] as M5Level[])[p[1] - 1] : null;
}

/** The free plan, as the fourth lot (mate4-sets.ts): the first set of each class of each kind. */
export function isFreeM5Item(item: string): boolean {
  const p = m5Parts(item);
  if (!p) return false;
  const levels = M5_LEVELS[p[0]] as M5Level[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn. */
export function hasM5Variants(item: string): boolean {
  return isM5Item(item);
}

/** Every item, in picker order. */
export function m5Items(): string[] {
  return M5_KINDS.flatMap((k) => (M5_LEVELS[k] as M5Level[]).map((_, i) => `${k}:${i + 1}`));
}
