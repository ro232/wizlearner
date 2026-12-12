/**
 * „Fișă recapitulativă” (mix-pages.ts draws it): ONE sheet with a short exercise for each topic a teacher chose — or that
 * „Fișă din poză” recognised on a photographed page — in our own layout and order, with our own numbers and words. The
 * sheet is one games item, "mix:1", and its topics are in `config.mixTopics`; this file has no imports of the sheets, so
 * the store, the access rules and the photo route can read and clean the topics without loading them.
 *
 * A topic is a TYPE of exercise we can make (a closed list: MIX_TYPES) and its parameters: the range of the numbers for
 * mathematics („până la 10 / 20 / 31 / 100 / 1000”, only the ones the type makes sense for), the letter for „Litera”.
 * Unknown types, ranges and letters are dropped or moved to the nearest one we have; at most MIX_MAX topics, each type
 * with the same parameters once.
 */

export type MixSubject = 'mate' | 'clr' | 'mem';

export type MixType =
  // Matematică
  | 'vecini' | 'sir' | 'lipsa' | 'pare' | 'compara' | 'ordoneaza' | 'interval' | 'adunari' | 'scaderi' | 'descompunere'
  | 'zeciunitati' | 'axa' | 'probleme'
  // Comunicare în limba română
  | 'sunetinitial' | 'sunetfinal' | 'silabe' | 'litera' | 'propozitie'
  // Explorarea mediului
  | 'anotimpuri' | 'animale' | 'plante' | 'vietuitoare';

export interface MixTopic {
  t: MixType;
  /** Mathematics: the numbers go up to this (one of the type's ranges). */
  range?: number;
  /** „Litera” (and optionally „Sunetul de la început”): one capital letter of the Romanian alphabet. */
  letter?: string;
}

export const MIX_ITEM = 'mix:1';
export const MIX_MAX = 6;
/** A test holds more: one item per topic (test-*.ts), up to ten. */
export const MIX_TEST_MAX = 10;
/** The topics the checklist may show for two or three photos (only MIX_MAX are ticked). */
export const MIX_PHOTO_MAX = 10;
export const MIX_RANGES = [10, 20, 31, 100, 1000] as const;
const ALL = MIX_RANGES;

interface TypeInfo {
  subject: MixSubject;
  /** The name in the checklist and in the model's list. */
  label: string;
  /** What the model reads: when to choose the type. */
  hint: string;
  ranges?: readonly number[];
  letter?: 'required' | 'optional';
}

export const MIX_TYPES: Record<MixType, TypeInfo> = {
  vecini: { subject: 'mate', label: 'Vecinii numerelor', hint: 'vecinul mai mic și mai mare al unui număr', ranges: ALL },
  sir: { subject: 'mate', label: 'Completează șirul', hint: 'șiruri crescătoare/descrescătoare de numere cu goluri, din 1 în 1, din 2 în 2, din 10 în 10', ranges: ALL },
  lipsa: { subject: 'mate', label: 'Numere lipsă din tabel', hint: 'tabele, tastaturi sau benzi de numere cu numere lipsă', ranges: ALL },
  pare: { subject: 'mate', label: 'Numere pare și impare', hint: 'numere pare și impare', ranges: ALL },
  compara: { subject: 'mate', label: 'Compară numerele', hint: 'compararea numerelor cu <, >, =', ranges: ALL },
  ordoneaza: { subject: 'mate', label: 'Ordonează numerele', hint: 'ordonare crescătoare/descrescătoare', ranges: ALL },
  interval: { subject: 'mate', label: 'Numerele dintr-un interval', hint: 'scrie numerele mai mari decât… și mai mici decât…, de la… până la…', ranges: ALL },
  adunari: { subject: 'mate', label: 'Adunări', hint: 'adunări (și termen necunoscut)', ranges: ALL },
  scaderi: { subject: 'mate', label: 'Scăderi', hint: 'scăderi', ranges: ALL },
  descompunere: { subject: 'mate', label: 'Descompunerea numerelor', hint: 'descompunerea unui număr în doi termeni (până la 10 sau 20)', ranges: [10, 20] },
  zeciunitati: { subject: 'mate', label: 'Zeci și unități', hint: 'zeci și unități (sute, zeci, unități)', ranges: [20, 31, 100, 1000] },
  axa: { subject: 'mate', label: 'Axa numerelor', hint: 'numere pe axa numerelor', ranges: ALL },
  probleme: { subject: 'mate', label: 'Probleme', hint: 'probleme cu text (o operație)', ranges: ALL },
  sunetinitial: { subject: 'clr', label: 'Sunetul de la început', hint: 'primul sunet al cuvântului din imagine', letter: 'optional' },
  sunetfinal: { subject: 'clr', label: 'Sunetul de la sfârșit', hint: 'ultimul sunet al cuvântului' },
  silabe: { subject: 'clr', label: 'Silabe', hint: 'despărțirea în silabe, numărul de silabe' },
  litera: { subject: 'clr', label: 'Litera', hint: 'recunoașterea unei litere (mare și mică) și a cuvintelor care încep cu ea', letter: 'required' },
  propozitie: { subject: 'clr', label: 'Cuvintele din propoziție', hint: 'câte cuvinte are propoziția' },
  anotimpuri: { subject: 'mem', label: 'Anotimpurile', hint: 'anotimpuri, lunile anului' },
  animale: { subject: 'mem', label: 'Corpul animalelor', hint: 'părțile corpului animalelor' },
  plante: { subject: 'mem', label: 'Părțile plantei', hint: 'rădăcină, tulpină, frunze, floare, fruct' },
  vietuitoare: { subject: 'mem', label: 'Viețuitoare', hint: 'viu sau neviu, ce au în comun viețuitoarele' },
};

export const MIX_TYPE_IDS = Object.keys(MIX_TYPES) as MixType[];
export const MIX_SUBJECT_LABEL: Record<MixSubject, string> = { mate: 'Matematică', clr: 'Comunicare', mem: 'Explorarea mediului' };

/** The letters of the Romanian alphabet, capitals. */
export const MIX_LETTERS = ['A', 'Ă', 'Â', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'Î', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'Ș', 'T', 'Ț', 'U', 'V', 'X', 'Z'];

export const isMixItem = (item: string) => item === MIX_ITEM;
export const isMixType = (t: unknown): t is MixType => typeof t === 'string' && Object.prototype.hasOwnProperty.call(MIX_TYPES, t);
export const isMathMix = (t: MixType) => MIX_TYPES[t].subject === 'mate';

/** A letter as we keep it: one capital, ş/ţ with a comma; anything else undefined. */
export function cleanMixLetter(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const one = value.trim().replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț').normalize('NFC');
  if ([...one].length !== 1) return undefined;
  const up = one.toLocaleUpperCase('ro');
  return MIX_LETTERS.includes(up) ? up : undefined;
}

/** The type's range nearest to `value` from above (the largest when it is beyond them all). */
export function snapRange(t: MixType, value: number): number {
  const ranges = MIX_TYPES[t].ranges ?? ALL;
  return ranges.find((r) => r >= value) ?? ranges[ranges.length - 1];
}

/** The range of the numbers for a class when none is given: CP 10, clasa I 100, clasa a II-a 1000, else 20. */
export function levelRange(level: string | undefined): number {
  return level === 'presc' || level === 'CP' ? 10 : level === 'I' ? 100 : level === 'II' || level === 'III' || level === 'IV' ? 1000 : 20;
}

const keyOf = (m: MixTopic) => `${m.t}.${m.range ?? ''}.${m.letter ?? ''}`;

/** One topic, cleaned, or null (unknown type, a „Litera” without its letter). Accepts the model's „type” too. */
export function cleanMixTopic(raw: unknown, level?: string): MixTopic | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const t = r.t ?? r.type;
  if (!isMixType(t)) return null;
  const info = MIX_TYPES[t];
  const out: MixTopic = { t };
  if (info.ranges) {
    const n = typeof r.range === 'number' ? r.range : typeof r.range === 'string' ? Number(r.range) : NaN;
    out.range = snapRange(t, Number.isFinite(n) && n > 0 ? n : levelRange(level));
  }
  if (info.letter) {
    const letter = cleanMixLetter(r.letter);
    if (letter) out.letter = letter;
    else if (info.letter === 'required') return null;
  }
  return out;
}

/** The topics, cleaned: known ones, each once, at most `max` (MIX_MAX on a sheet), in their order. */
export function sanitizeMixTopics(raw: unknown, level?: string, max = MIX_MAX): MixTopic[] {
  if (!Array.isArray(raw)) return [];
  const out: MixTopic[] = [];
  const seen = new Set<string>();
  for (const x of raw.slice(0, 40)) {
    const m = cleanMixTopic(x, level);
    if (!m || seen.has(keyOf(m))) continue;
    seen.add(keyOf(m));
    out.push(m);
    if (out.length === max) break;
  }
  return out;
}

/** The name of a topic on the checklist: „Vecinii numerelor (până la 20)”, „Litera M”. */
export function mixTopicLabel(m: MixTopic): string {
  const base = MIX_TYPES[m.t].label;
  if (m.t === 'litera') return `${base} ${m.letter}`;
  if (m.t === 'sunetinitial' && m.letter) return `${base}: ${m.letter}`;
  return m.range ? `${base} (până la ${m.range})` : base;
}

/** The topics in an address: „vecini.20,litera.M,silabe” (/generator?item=games:mix:1&mix=…). */
export function mixParam(topics: MixTopic[]): string {
  return topics.map((m) => [m.t, m.range ?? m.letter].filter((x) => x !== undefined).join('.')).join(',');
}

/** The address's topics back (cleaned like any other). */
export function parseMixParam(value: string | null | undefined, level?: string, max = MIX_MAX): MixTopic[] {
  if (!value || value.length > 400) return [];
  return sanitizeMixTopics(
    value.split(',').map((part) => {
      const [t, p] = part.trim().split('.');
      const n = Number(p);
      return Number.isFinite(n) && p !== '' && p !== undefined ? { t, range: n } : { t, letter: p };
    }),
    level,
    max,
  );
}

/** The other types of the same subjects as `topics`, to add from the checklist (the subject's list when empty). */
export function relatedMixTypes(topics: MixTopic[]): MixType[] {
  const subjects = new Set(topics.map((m) => MIX_TYPES[m.t].subject));
  const have = new Set(topics.map((m) => m.t));
  const pool = subjects.size ? MIX_TYPE_IDS.filter((t) => subjects.has(MIX_TYPES[t].subject)) : MIX_TYPE_IDS;
  return pool.filter((t) => !have.has(t) || t === 'litera');
}

/** „Altă variantă”: the sheet is drawn. */
export const hasMixVariants = isMixItem;
/** The combined sheet is free: it is the sheet of „Fișă din poză”, and every topic in it is a small sample. */
export const isFreeMixItem = isMixItem;
