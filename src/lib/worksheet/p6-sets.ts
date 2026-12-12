/**
 * The sixth lot of sheets („acoperim programa”, p6-pages.ts draws them), without imports, so the access rules, the store,
 * the catalogue and the curriculum labels can ask about an item without loading the sheets. Each set closes a gap left by
 * the comparison of the catalogue with the official programmes of CP–II (Comunicare în limba română, Matematică și
 * explorarea mediului): it is written for one class (P6_LEVELS) and is a page of two to four numbered tasks, drawn by
 * „Altă variantă” (the first variant always the same):
 *
 * Comunicare în limba română, clasa pregătitoare
 * - "p6fin:<1–2>"  Ultimul sunet — 1 circle the letter of the last sound; 2 write the first and the last sound;
 * - "p6prop:<1–2>" Propoziția și cuvintele — 1 how many words has the sentence (colour a square for each); 2 the adult
 *                  says a sentence, the child draws a line for each word; a sentence of the child's own about a picture;
 * - "p6sin:1"      Cuvinte cu sens asemănător (pictures and words, without terminology);
 * - "p6semn:1"     Spun prin desene și semne — feelings shown by faces, a sign drawn for a message, a drawing that tells;
 * Comunicare în limba română, clasa a II-a
 * - "p6par:1"      Spun ce simt și ce cred — feelings named in words, an opinion with „pentru că”;
 * Matematică și explorarea mediului, clasa pregătitoare
 * - "p6axa:<1–2>"  Axa numerelor — 1 from 0 to 10; 2 up to 31 (the missing numbers, the letters, the jumps, ordering);
 * - "p6rep:1"      Adunări și scăderi repetate — groups of pictures added and taken away;
 * - "p6timp:<1–2>" Timpul — 1 what lasts longer, ieri / azi / mâine, the parts of the day; 2 the seasons and the months;
 * - "p6grija:1"    Avem grijă de mediu — right or wrong, a drawing of what you do;
 * - "p6anim:1"     Părțile corpului la animale;
 * Matematică și explorarea mediului, clasa I
 * - "p6adun:1"     Proprietățile adunării (without terminology): the order of the terms, adding 0, the terms that make 10 first;
 * Matematică și explorarea mediului, clasa a II-a
 * - "p6desf:1"     Desfășurarea cubului — which nets fold into a cube, a big net to cut out and fold, faces, edges, vertices;
 * - "p6grija:2"    Grija pentru natură și pentru ceilalți;
 * - "p6mie:<1–2>"  Numerele până la 1000 — 1 hundreds, tens, units, digits and words; 2 compare, order, the number line,
 *                  the nearest ten and hundred;
 * - "p6inm:<1–2>"  1 Înmulțirea: repeated addition, the order of the factors, 1 and 0, three factors, the terms;
 *                  2 Împărțirea: the check by multiplication, the terms, half and quarter, „de n ori mai puțin”;
 * - "p6prob:1"     Probleme cu înmulțire și împărțire (one and two steps);
 * - "p6vii:1"      Ce au în comun viețuitoarele (living or not, true or false, what happens if…);
 * - "p6pam:1"      Pământul: uscat, apă și aer; ziua și noaptea.
 *
 * The prefixes are used by no other family.
 */
export type P6Kind =
  | 'p6fin' | 'p6prop' | 'p6sin' | 'p6semn' | 'p6par'
  | 'p6axa' | 'p6rep' | 'p6timp' | 'p6grija' | 'p6anim'
  | 'p6mie' | 'p6inm' | 'p6prob' | 'p6vii' | 'p6pam' | 'p6adun' | 'p6desf';
export type P6Level = 'CP' | 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const P6_LEVELS = {
  p6fin: ['CP', 'CP'],
  p6prop: ['CP', 'CP'],
  p6sin: ['CP'],
  p6semn: ['CP'],
  p6par: ['II'],
  p6axa: ['CP', 'CP'],
  p6rep: ['CP'],
  p6timp: ['CP', 'CP'],
  p6grija: ['CP', 'II'],
  p6anim: ['CP'],
  p6mie: ['II', 'II'],
  p6inm: ['II', 'II'],
  p6prob: ['II'],
  p6vii: ['II'],
  p6pam: ['II'],
  p6adun: ['I'],
  p6desf: ['II'],
} satisfies Record<P6Kind, P6Level[]>;

/** The kinds in picker order. */
export const P6_KINDS: P6Kind[] = ['p6fin', 'p6prop', 'p6sin', 'p6semn', 'p6par', 'p6axa', 'p6rep', 'p6timp', 'p6adun', 'p6mie', 'p6inm', 'p6prob', 'p6desf', 'p6grija', 'p6anim', 'p6vii', 'p6pam'];

/** The kinds of Comunicare în limba română. */
export const P6_CLR: P6Kind[] = ['p6fin', 'p6prop', 'p6sin', 'p6semn', 'p6par'];
/** The kinds of „Explorarea mediului” (the others are mathematics). */
export const P6_MEDIU: P6Kind[] = ['p6grija', 'p6anim', 'p6vii', 'p6pam'];

const SET_ITEM = /^(p6fin|p6prop|p6sin|p6semn|p6par|p6axa|p6rep|p6timp|p6grija|p6anim|p6mie|p6inm|p6prob|p6vii|p6pam|p6adun|p6desf):([1-9])$/;

export function isP6Item(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= P6_LEVELS[m[1] as P6Kind].length;
}

/** "p6mie:2" → ['p6mie', 2]; anything else → null. */
export function p6Parts(item: string): [P6Kind, number] | null {
  if (!isP6Item(item)) return null;
  const [k, n] = item.split(':');
  return [k as P6Kind, Number(n)];
}

export function p6KindOf(item: string): P6Kind | null {
  return p6Parts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function p6SetLevel(item: string): P6Level | null {
  const p = p6Parts(item);
  return p ? (P6_LEVELS[p[0]] as P6Level[])[p[1] - 1] : null;
}

/** The free plan, as the earlier lots: the first set of each class of each kind. */
export function isFreeP6Item(item: string): boolean {
  const p = p6Parts(item);
  if (!p) return false;
  const levels = P6_LEVELS[p[0]] as P6Level[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn. */
export function hasP6Variants(item: string): boolean {
  return isP6Item(item);
}

/** Every item, in picker order. */
export function p6Items(): string[] {
  return P6_KINDS.flatMap((k) => (P6_LEVELS[k] as P6Level[]).map((_, i) => `${k}:${i + 1}`));
}
