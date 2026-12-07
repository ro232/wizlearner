/**
 * The items of four literacy sheets of „Jocuri” (lit-pages.ts draws them), without imports, so the access rules, the
 * store, the catalogue and the curriculum labels can ask about an item without loading the sheets:
 *
 * - "cloze:<1–4>", "cloze:t"   Completează textul — a short text with gaps: four ready texts (CP, I, II, II) and the
 *                              teacher's own text ("t", lit-cloze.ts), which follows the class chosen on the sheet;
 * - "vowc:<set>"               Vocalele: încercuiește vocalele din cuvinte (with pictures);
 * - "vowm:<set>"               Vocalele: completează vocalele lipsă (c_l → cal);
 * - "vows:<set>"               Vocalele: sortează literele (CP, I) or the words (II) in two boxes, vowels and consonants;
 * - "vown:<set>"               Vocalele: numără vocalele din cuvânt;
 * - "ini:<c|w>:<stage>"        Cu ce sunet începe? — c: circle the first letter among three (clasa pregătitoare),
 *                              w: write it (clasa I); the stage is the last letter taught in the textbook order of the
 *                              class (calendar.ts), or "all" for every letter;
 * - "sjoin:<set>"              Lipește silabele — ca + să = casă, pairs and triples;
 * - "smatch:<set>"             Lipește silabele — syllable cards in columns, joined with lines into words.
 */
export type LitKind = 'cloze' | 'vowc' | 'vowm' | 'vows' | 'vown' | 'ini' | 'sjoin' | 'smatch';
export type LitLevel = 'CP' | 'I' | 'II';
type SetKind = Exclude<LitKind, 'ini'>;

/** The class each numbered set is written for, set 1 first. */
export const LIT_LEVELS = {
  cloze: ['CP', 'I', 'II', 'II'],
  vowc: ['CP', 'CP', 'I', 'II'],
  vowm: ['CP', 'I', 'I', 'II'],
  vows: ['CP', 'I', 'II', 'II'],
  vown: ['CP', 'I', 'II'],
  sjoin: ['CP', 'CP', 'I', 'I'],
  smatch: ['CP', 'CP', 'I', 'I'],
} satisfies Record<SetKind, LitLevel[]>;

/** The kinds in picker order. */
export const LIT_KINDS: LitKind[] = ['cloze', 'vowc', 'vowm', 'vows', 'vown', 'ini', 'sjoin', 'smatch'];

/**
 * „Cu ce sunet începe?”: the stages of each mode, as the last letter taught. The letters are the textbook order of the
 * class (calendar.ts CP_LETTER_UNITS for clasa pregătitoare, CLASA_I_LETTER_UNITS for clasa I), from the sixth letter on
 * (enough pictures for a page), keeping only the letters that start a pictured word (phonology.ts); the last such letter
 * is left out, being the same sheet as „toate literele”. Kept here as plain lists (the store stays light); a test checks
 * them against the calendar.
 */
export const INI_ORDER = {
  c: ['A', 'M', 'U', 'N', 'I', 'E', 'R', 'C', 'O', 'L', 'Ă', 'S', 'V', 'Ș', 'T', 'P', 'D', 'Î', 'Â', 'B', 'Ț', 'G', 'H', 'F', 'J', 'Z', 'K', 'X', 'Q', 'W', 'Y'],
  w: ['A', 'M', 'U', 'N', 'O', 'R', 'I', 'E', 'C', 'Ă', 'L', 'T', 'S', 'Â', 'Î', 'J', 'V', 'G', 'D', 'P', 'Ș', 'B', 'Z', 'Ț', 'H', 'F', 'X', 'K', 'Q', 'W', 'Y'],
} as const;
export const INI_STAGES = {
  c: ['E', 'R', 'C', 'O', 'L', 'S', 'V', 'Ș', 'T', 'P', 'D', 'Î', 'B', 'G', 'H', 'F'],
  w: ['R', 'I', 'E', 'C', 'L', 'T', 'S', 'Î', 'V', 'G', 'D', 'P', 'Ș', 'B', 'Z', 'H'],
} as const;
export type IniMode = keyof typeof INI_STAGES;

const SET_ITEM = /^(cloze|vowc|vowm|vows|vown|sjoin|smatch):([1-9])$/;
const INI_ITEM = /^ini:(c|w):(.+)$/;

export function isLitItem(item: string): boolean {
  if (item === 'cloze:t') return true;
  const m = SET_ITEM.exec(item);
  if (m) return Number(m[2]) <= LIT_LEVELS[m[1] as SetKind].length;
  const i = INI_ITEM.exec(item);
  return !!i && (i[2] === 'all' || (INI_STAGES[i[1] as IniMode] as readonly string[]).includes(i[2]));
}

export function litKindOf(item: string): LitKind | null {
  return isLitItem(item) ? (item.split(':')[0] as LitKind) : null;
}

/** "vowc:3" → ['vowc', 3]; "cloze:t" → ['cloze', 0]; "ini:c:L" → ['ini', 0]. */
export function litParts(item: string): [LitKind, number] {
  const [kind, n] = item.split(':');
  return [kind as LitKind, /^\d$/.test(n) ? Number(n) : 0];
}

/** „Cu ce sunet începe?”: the mode and the stage of an item (null for the other items). */
export function iniParts(item: string): { mode: IniMode; stage: string } | null {
  const i = INI_ITEM.exec(item);
  return i && isLitItem(item) ? { mode: i[1] as IniMode, stage: i[2] } : null;
}

/** The letters taught at a stage, in textbook order ("all": the whole alphabet of the class). */
export function iniTaught(mode: IniMode, stage: string): string[] {
  const order: readonly string[] = INI_ORDER[mode];
  return stage === 'all' ? [...order] : order.slice(0, order.indexOf(stage) + 1);
}

/** The class a set is written for: „Cu ce sunet începe?” by its mode; null for the teacher's text (the sheet's class). */
export function litSetLevel(item: string): LitLevel | null {
  if (!isLitItem(item) || item === 'cloze:t') return null;
  const ini = iniParts(item);
  if (ini) return ini.mode === 'c' ? 'CP' : 'I';
  const [kind, n] = litParts(item);
  return LIT_LEVELS[kind as SetKind][n - 1];
}

/**
 * The free plan, as the word work of „Citire și scriere” (word-sets.ts): the first set of each class of each kind.
 * „Cu ce sunet începe?”: „toate literele” of each mode (its first set); the stages are on the full plan. The teacher's
 * own text is free (it is a text, not one of the sets).
 */
export function isFreeLitItem(item: string): boolean {
  if (!isLitItem(item)) return false;
  if (item === 'cloze:t') return true;
  const ini = iniParts(item);
  if (ini) return ini.stage === 'all';
  const [kind, n] = litParts(item);
  const levels: LitLevel[] = LIT_LEVELS[kind as SetKind];
  return levels.indexOf(levels[n - 1]) === n - 1;
}

/** Every item, in picker order: the teacher's text first, then set by set; the stages after „toate literele”. */
export function litItems(): string[] {
  const sets = (k: SetKind) => LIT_LEVELS[k].map((_, i) => `${k}:${i + 1}`);
  return [
    'cloze:t', ...sets('cloze'),
    ...sets('vowc'), ...sets('vowm'), ...sets('vows'), ...sets('vown'),
    ...(['c', 'w'] as const).flatMap((m) => [`ini:${m}:all`, ...INI_STAGES[m].map((s) => `ini:${m}:${s}`)]),
    ...sets('sjoin'), ...sets('smatch'),
  ];
}
