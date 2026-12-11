/**
 * The science sheets of „Explorarea mediului” for clasa pregătitoare, clasa I and clasa a II-a that the programme asks for and
 * the library did not have (stiinte-pages.ts draws them, stiinte-data.ts holds their pools), without imports, so the access
 * rules, the store, the catalogue and the curriculum labels can ask about an item without loading the sheets. Each set is
 * written for the class the programme („Matematică și explorarea mediului”, OMEN 3418/2013) puts its contents in:
 *
 * - "forta:<1–3>"   Forțe și mișcare — 1 împingere sau tragere, 2 forța schimbă mișcarea și forma: pornește, se oprește,
 *                   se deformează, se rupe (clasa pregătitoare); 3 căderea corpurilor (clasa I);
 * - "magnet:<1–2>"  Magneții — 1 ce atrage magnetul, 2 polii: se atrag, se resping (clasa a II-a);
 * - "elec:<1–4>"    Electricitatea — 1 aparate care funcționează cu electricitate și reguli de siguranță (clasa pregătitoare);
 *                   2 baterie sau priză, surse de energie (clasa I); 3 circuitul simplu: închis sau deschis, 4 ce conduce
 *                   electricitatea (clasa a II-a); every sheet has its safety rules;
 * - "sunet:<1–3>"   Sunetele — 1 sursele de sunet și cum se produc (clasa pregătitoare); 2 tare sau încet, înalt sau jos,
 *                   cum se propagă (clasa I); 3 tăria sunetelor și grija pentru auz (clasa a II-a);
 * - "relief:<1–2>"  Formele de relief — 1 munte, deal, câmpie, râu, lac, mare: de scris pe desen, de unit cu ce sunt,
 *                   2 desenul de colorat după cod și adevărat sau fals (clasa a II-a);
 * - "sanat:<1–3>"   Sănătatea — 1 spălatul mâinilor și igiena corpului (clasa pregătitoare); 2 obiceiuri sănătoase,
 *                   3 microbii, virusurile și cum ne ferim de boli (clasa a II-a);
 * - "schelet:1"     Scheletul omului: oasele pe desen și rolul lor (clasa I);
 * - "corpan:<1–2>"  Corpul animalelor — 1 animale cu oase și fără oase, cu ce respiră, 2 părțile corpului, câte picioare
 *                   au, cu ce este acoperit corpul (clasa I).
 *
 * Every set is a page of two or three numbered tasks with a page of answers, drawn again by „Altă variantă” (ten different
 * sheets at least; the first variant always the same). The prefixes are used by no other family.
 */
export type StiKind = 'forta' | 'magnet' | 'elec' | 'sunet' | 'relief' | 'sanat' | 'schelet' | 'corpan';
export type StiLevel = 'CP' | 'I' | 'II';

/** The class each set is written for, set 1 first. */
export const STI_LEVELS = {
  forta: ['CP', 'CP', 'I'],
  magnet: ['II', 'II'],
  elec: ['CP', 'I', 'II', 'II'],
  sunet: ['CP', 'I', 'II'],
  relief: ['II', 'II'],
  sanat: ['CP', 'II', 'II'],
  schelet: ['I'],
  corpan: ['I', 'I'],
} satisfies Record<StiKind, StiLevel[]>;

/** The kinds in picker order (the order of the topics of the programme). */
export const STI_KINDS: StiKind[] = ['forta', 'magnet', 'elec', 'sunet', 'relief', 'sanat', 'schelet', 'corpan'];

const SET_ITEM = /^(forta|magnet|elec|sunet|relief|sanat|schelet|corpan):([1-9])$/;

export function isStiItem(item: string): boolean {
  const m = SET_ITEM.exec(item);
  return !!m && Number(m[2]) <= STI_LEVELS[m[1] as StiKind].length;
}

/** "elec:3" → ['elec', 3]; anything else → null. */
export function stiParts(item: string): [StiKind, number] | null {
  if (!isStiItem(item)) return null;
  const [k, n] = item.split(':');
  return [k as StiKind, Number(n)];
}

export function stiKindOf(item: string): StiKind | null {
  return stiParts(item)?.[0] ?? null;
}

/** The class a set is written for (null for anything else). */
export function stiSetLevel(item: string): StiLevel | null {
  const p = stiParts(item);
  return p ? (STI_LEVELS[p[0]] as StiLevel[])[p[1] - 1] : null;
}

/** The free plan, as the second lot of mathematics (mate2-sets.ts): the first set of each class of each kind. */
export function isFreeStiItem(item: string): boolean {
  const p = stiParts(item);
  if (!p) return false;
  const levels = STI_LEVELS[p[0]] as StiLevel[];
  return levels.indexOf(levels[p[1] - 1]) === p[1] - 1;
}

/** „Altă variantă”: every set is drawn. */
export function hasStiVariants(item: string): boolean {
  return isStiItem(item);
}

/** Every item, in picker order. */
export function stiItems(): string[] {
  return STI_KINDS.flatMap((k) => (STI_LEVELS[k] as StiLevel[]).map((_, i) => `${k}:${i + 1}`));
}
