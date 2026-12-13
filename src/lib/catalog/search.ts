/**
 * „Fișe” (/cauta): the shape of one catalogue entry and the search itself. Nothing heavy is
 * imported here: the page sends the catalogue (built once, at build time, by ./index.ts) to the
 * browser, and every keystroke is answered there, without a server call.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { CHAPTER_SLUGS, chapterSlug, chapterTitle } from './chapter-list';
import { SEASON_ITEMS, isSeasonId, type SeasonId } from './seasons';

export const SUBJECTS = [
  { id: 'romana', label: 'Limba română' },
  { id: 'matematica', label: 'Matematică' },
  { id: 'mediu', label: 'Explorarea mediului' },
  { id: 'arte', label: 'Arte vizuale' },
  { id: 'dezvoltare', label: 'Dezvoltare personală' },
  { id: 'engleza', label: 'Limba engleză' },
  { id: 'jocuri', label: 'Jocuri' },
] as const;
export type SubjectId = (typeof SUBJECTS)[number]['id'];

/**
 * The shelves of the library („Materia” on /cauta): how a teacher looks for a sheet, a little wider
 * than the subjects of the programme (an evaluation sits in „Evaluări” and in its subject; the
 * graphic exercises have a shelf of their own; arts, personal development and English share one).
 */
export const SHELVES = [
  { id: 'romana', label: 'Limba română / Comunicare' },
  { id: 'matematica', label: 'Matematică' },
  { id: 'mediu', label: 'Explorarea mediului' },
  { id: 'grafisme', label: 'Grafisme' },
  { id: 'jocuri', label: 'Jocuri' },
  { id: 'evaluari', label: 'Evaluări' },
  { id: 'alte', label: 'Alte materii' },
] as const;
export type ShelfId = (typeof SHELVES)[number]['id'];

const GRAPHIC = 'Exerciții grafice';

/** Whether a sheet is on a shelf. */
export function onShelf(entry: Pick<CatalogEntry, 'id' | 'family' | 'subject' | 'kind'>, shelf: ShelfId): boolean {
  const graphic = entry.family === GRAPHIC || entry.id.startsWith('games:trace:');
  switch (shelf) {
    case 'romana':
      return entry.subject === 'romana' && !graphic;
    case 'grafisme':
      return graphic;
    case 'jocuri':
      return entry.subject === 'jocuri' && !graphic;
    case 'evaluari':
      return entry.kind === 'evaluare';
    case 'alte':
      return entry.subject === 'arte' || entry.subject === 'dezvoltare' || entry.subject === 'engleza';
    default:
      return entry.subject === shelf;
  }
}

export const KINDS = [
  { id: 'fisa', label: 'Fișă' },
  { id: 'evaluare', label: 'Evaluare' },
] as const;
export type KindId = (typeof KINDS)[number]['id'];

/** The classes, as the chips and the badges name them; `words` are what people type for them. */
export const CLASSES: { id: SchoolLevel; label: string; short: string; words: string }[] = [
  { id: 'presc', label: 'Grădiniță', short: 'Grădiniță', words: 'gradinita prescolar prescolari' },
  { id: 'CP', label: 'Clasa pregătitoare', short: 'Pregătitoare', words: 'clasa pregatitoare cp' },
  { id: 'I', label: 'Clasa I', short: 'Clasa I', words: 'clasa i 1 intai' },
  { id: 'II', label: 'Clasa a II-a', short: 'Clasa a II-a', words: 'clasa ii 2 doua' },
  { id: 'III', label: 'Clasa a III-a', short: 'Clasa a III-a', words: 'clasa iii 3 treia' },
  { id: 'IV', label: 'Clasa a IV-a', short: 'Clasa a IV-a', words: 'clasa iv 4 patra' },
];

export interface CatalogEntry {
  /** Unique: "fisa:<preset>" for a ready-made sheet, "<category>:<item>" for one item of the generator. */
  id: string;
  title: string;
  /** One line about what the child does on it, where the code has one. */
  text?: string;
  /** The group it belongs to in the generator: „Citire și scriere”, „Explorarea mediului”. */
  family: string;
  subject: SubjectId;
  kind: KindId;
  /** The classes it suits, in school order (never empty). */
  levels: SchoolLevel[];
  /** The competence codes the sheet prints in each class („1.4”, „D.3.2”); a class without a code is left out. */
  codes: Partial<Record<SchoolLevel, string[]>>;
  /** Printable on the free plan (the same rule as the generator: access.ts). */
  free: boolean;
  /** Has a page with answers. */
  answers: boolean;
  /** Opens with /generator?fisa=<preset>. */
  preset?: string;
  /** Opens with /generator?item=<category>:<item>. */
  item?: string;
  /** Ready-made sheets (curriculum/presets.ts) that open exactly this item. */
  presets?: string[];
  /** Classes in which the item opens through its ready-made sheet, tuned for that class (the clock: half hours in clasa I, minutes in clasa a II-a). */
  via?: Partial<Record<SchoolLevel, string>>;
  /** More words to find it by (other names, words printed on the sheet), already folded. */
  words?: string;
  /** A free sheet with its own page (/fise/<seo>, seo/catalog.ts): opened, downloaded and changed from there. */
  seo?: string;
  /** Its page on the site, per class, where it has one (/fise-de-lucru/…, /fise/…): the card links there. */
  detail?: Partial<Record<SchoolLevel, string>>;
  /** Its own page (/fisa/<page>, catalog/sheet-page.ts), for the classes without a `detail`. */
  page?: string;
}

export interface Filters {
  q: string;
  level?: SchoolLevel;
  subject?: SubjectId;
  kind?: KindId;
  free?: boolean;
  answers?: boolean;
  /** A shelf of the old library (?raft=…): not a chip any more, still read from an address. */
  shelf?: ShelfId;
  /** A season („De sezon”, seasons.ts). */
  season?: SeasonId;
  /** A chapter (chapter-list.ts), by its slug: „adunarea-si-scaderea”. */
  chapter?: string;
}

/** Lowercase, without diacritics: „Școală”, „şcoală” and „scoala” are the same word. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** The words of a text, folded; a competence code („1.4”, „d.3.2”) stays one word. */
export function words(text: string): string[] {
  return fold(text)
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean);
}

/** Words that say nothing about which sheet is meant („fișe de adunare” is a search for „adunare”). */
const FILLER = new Set(['fisa', 'fise', 'fisele', 'fisa.', 'de', 'la', 'cu', 'pentru', 'si', 'in', 'a', 'al', 'ale', 'lucru', 'pdf', 'copii', 'copiii']);
const CODE = /^([a-z]\.)?\d+\.\d+(\.\d+)?$/;

/**
 * The words teachers search with that the titles do not use (folded): each one also finds the sheets of the words it
 * stands for, a little below a sheet that has the word itself. „grafisme” finds „Exerciții grafice”, „diftongi”
 * „Grupurile de vocale”, „sunetul inițial” „Sunetul de la început”, „corpul omenesc” „Părțile corpului”.
 */
export const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  grafism: ['grafice', 'grafica', 'urmareste'],
  grafisme: ['grafice', 'grafica', 'urmareste'],
  grafomotricitate: ['grafice', 'urmareste'],
  motricitate: ['grafice', 'urmareste'],
  diftong: ['vocale'],
  diftongi: ['vocale'],
  triftong: ['vocale'],
  triftongi: ['vocale'],
  initial: ['inceput', 'primul'],
  initiala: ['inceput', 'primul'],
  omenesc: ['corpului', 'omului'],
  uman: ['corpului', 'omului'],
  umane: ['corpului', 'omului'],
  corp: ['omului'],
  corpul: ['omului'],
  sinonime: ['asemanator'],
  antonime: ['opus'],
  omonime: ['inteles', 'forma'],
  substantiv: ['denumesc'],
  substantive: ['denumesc'],
  verb: ['actiuni'],
  verbe: ['actiuni'],
  adjectiv: ['insusiri'],
  adjective: ['insusiri'],
  despartire: ['desparte', 'silabe'],
  despartirea: ['desparte', 'silabe'],
  compunere: ['povestea', 'descrierea', 'intamplare'],
  compuneri: ['compunere', 'povestea', 'descrierea', 'intamplare'],
  ortograme: ['sa', 'sau'],
  punctuatie: ['punctul', 'semnul', 'semnele'],
  punctuatia: ['punctul', 'semnul', 'semnele'],
  lectura: ['citeste', 'citire'],
  ciclul: ['circuitul'],
  alimentatie: ['mananc'],
  alimentatia: ['mananc'],
  vietuitoare: ['animale', 'viu'],
  clasificare: ['sorteaza', 'grupeaza'],
  sortare: ['sorteaza'],
  greutate: ['greu'],
  masa: ['greu'],
  capacitate: ['litrul'],
  masurare: ['masoara', 'unitati'],
  masuratori: ['masoara', 'unitati'],
  predecesor: ['vecinii'],
  succesor: ['vecinii'],
  fractii: ['jumatate', 'sfert'],
  ecuatii: ['necunoscut'],
  ecuatie: ['necunoscut'],
  emotii: ['simte'],
  sentimente: ['simte'],
  politete: ['politicos'],
  ecologie: ['reciclam', 'natura'],
  ora: ['ceasul', 'orele'],
  orologiu: ['ceasul'],
  pozitii: ['orientare'],
  spatiala: ['orientare'],
  forme: ['figuri'],
  // „Colorează” (desen-sets.ts): the wild animals are those of the forest and of the warm and cold lands
  salbatic: ['padure', 'calde'],
  salbatice: ['padure', 'calde'],
  // the birds and the „gâze” of „Colorează”: the bee, the ladybird, the butterfly … (and the snail and the worm)
  insecte: ['gazele'],
  insectele: ['gazele'],
};

/** The words of a search that count. */
export function queryTokens(q: string): string[] {
  return words(q).filter((w) => !FILLER.has(w));
}

export interface Prepared {
  entry: CatalogEntry;
  title: string;
  /** The words of the title before its brackets: what the sheet is („Biletul”); `paren`, the ones in them: which variant („clasa a II-a, 2”). */
  titleWords: string[];
  parenWords: string[];
  restWords: string[];
  moreWords: string[];
  /** Codes per class, folded; `all` is every class together. */
  codes: Record<string, string[]>;
}

/** Done once when the page loads: everything folded and split, so a keystroke only compares strings. */
export function prepare(entries: CatalogEntry[]): Prepared[] {
  const subject = Object.fromEntries(SUBJECTS.map((s) => [s.id, s.label])) as Record<string, string>;
  const kind = Object.fromEntries(KINDS.map((k) => [k.id, k.label])) as Record<string, string>;
  return entries.map((entry) => {
    const codes: Record<string, string[]> = { all: [] };
    for (const [level, list] of Object.entries(entry.codes)) {
      codes[level] = (list ?? []).map(fold);
      codes.all.push(...codes[level]);
    }
    const classWords = CLASSES.filter((c) => entry.levels.includes(c.id)).map((c) => c.words).join(' ');
    return {
      entry,
      title: fold(entry.title),
      titleWords: words(entry.title.replace(/\(.*$/, '')),
      parenWords: words(entry.title.match(/\(.*$/)?.[0] ?? ''),
      restWords: words(`${entry.family} ${chapterTitle(entry)} ${entry.text ?? ''} ${subject[entry.subject]} ${kind[entry.kind]} ${classWords}`),
      moreWords: entry.words ? entry.words.split(' ') : [],
      codes,
    };
  });
}

/**
 * How well one word of the search fits one list of words: the whole word, its beginning, or the
 * beginning without the last letter or two, so that „adunare” finds „Adunări” and „silabe” finds
 * „silabă”. One- and two-letter words („i”, „2”) must be the whole word.
 */
function fit(token: string, list: string[], stems = true): number {
  let best = 0;
  const stem1 = stems && token.length >= 5 ? token.slice(0, -1) : null;
  const stem2 = stems && token.length >= 7 ? token.slice(0, -2) : null;
  for (const w of list) {
    if (w === token) return 1;
    if (token.length < 3) continue;
    if (w.startsWith(token)) best = Math.max(best, 0.9);
    else if (stem1 && w.startsWith(stem1)) best = Math.max(best, 0.6);
    else if (stem2 && w.startsWith(stem2)) best = Math.max(best, 0.5);
  }
  return best;
}

/** The score of one word of the search for one sheet; 0 when the sheet has nothing to do with it. */
function tokenScore(token: string, p: Prepared, level?: SchoolLevel): number {
  if (CODE.test(token)) {
    const codes = (level && p.codes[level]) || p.codes.all;
    // „1.4” also finds preschool's „D.1.4”? No: codes are compared whole, as teachers write them.
    if (codes.includes(token)) return 80;
  }
  // a word is found at the start of a word, never inside one: „compunere” is not in „Descompunerea”
  const inTitle = fit(token, p.titleWords);
  if (inTitle) return 100 * inTitle;
  // in the brackets of the title, a little lower: „grupuri de litere” finds „Grupurile de litere” before
  // „Încercuiește vocalele (clasa I, grupuri de litere)”
  const inParen = fit(token, p.parenWords);
  if (inParen) return 85 * inParen;
  const inRest = fit(token, p.restWords);
  if (inRest) return 40 * inRest;
  // the words printed on the sheet are many: only the word itself or its beginning („compune” does not find „compunere”)
  const inMore = fit(token, p.moreWords, false);
  return inMore ? 15 * inMore : 0;
}

export function matchesFilters(entry: CatalogEntry, f: Omit<Filters, 'q'>): boolean {
  if (f.level && !entry.levels.includes(f.level)) return false;
  if (f.subject && entry.subject !== f.subject) return false;
  if (f.kind && entry.kind !== f.kind) return false;
  if (f.free && !entry.free) return false;
  if (f.answers && !entry.answers) return false;
  if (f.shelf && !onShelf(entry, f.shelf)) return false;
  if (f.season && !SEASON_ITEMS[f.season].has(entry.id)) return false;
  if (f.chapter && chapterSlug(chapterTitle(entry)) !== f.chapter) return false;
  return true;
}

/**
 * The sheets that fit: every word of the search must be found (in the title, the description, the
 * family, the class, the codes or the words on the sheet) and every chosen filter must hold.
 * Best fit first; without words, the catalogue's own order.
 */
export function search(prepared: Prepared[], filters: Filters): CatalogEntry[] {
  const tokens = queryTokens(filters.q);
  const hits: { entry: CatalogEntry; score: number; size: number; at: number }[] = [];
  prepared.forEach((p, at) => {
    if (!matchesFilters(p.entry, filters)) return;
    let score = 0;
    for (const t of tokens) {
      // the words a teacher's word stands for, the closest first: 0.9 of its score, then 0.85, 0.8 …
      const s = Math.max(tokenScore(t, p, filters.level), ...(SYNONYMS[t] ?? []).map((alt, i) => Math.max(0.6, 0.9 - 0.05 * i) * tokenScore(alt, p, filters.level)));
      if (!s) return;
      score += s;
    }
    hits.push({ entry: p.entry, score, size: tokens.length ? p.titleWords.length + p.parenWords.length / 10 : 0, at });
  });
  // equally good: the shorter title first („Adunări” before „Adunări 0–31”), then the catalogue's order
  return hits.sort((a, b) => b.score - a.score || a.size - b.size || a.at - b.at).map((h) => h.entry);
}

/** The class a result opens in: the chosen one when the sheet suits it, else the first class of the sheet. */
export function openLevel(entry: CatalogEntry, level?: SchoolLevel): SchoolLevel {
  return level && entry.levels.includes(level) ? level : entry.levels[0];
}

/** The generator link of a result (the same addresses as presetHref and itemHref): „Personalizează”. */
export function entryHref(entry: CatalogEntry, level?: SchoolLevel): string {
  if (entry.seo) return `/fise/${entry.seo}?editeaza=1`;
  const clasa = openLevel(entry, level);
  const preset = entry.preset ?? entry.via?.[clasa];
  return preset ? `/generator?fisa=${encodeURIComponent(preset)}&clasa=${clasa}` : `/generator?item=${encodeURIComponent(entry.item ?? '')}&clasa=${clasa}`;
}

/**
 * „Descarcă”: the same sheet, downloaded as it opens (the generator's &descarca=1, with the plan's
 * usual rules; a free sheet with its own page downloads there). A sheet listed „cu răspunsuri” downloads with its
 * answers page (&raspunsuri=1: the generator turns „Pagină cu răspunsuri” on), as /preturi promises.
 */
export function downloadHref(entry: CatalogEntry, level?: SchoolLevel): string {
  return entry.seo ? `/fise/${entry.seo}?descarca=1` : `${entryHref(entry, level)}&descarca=1${entry.answers ? '&raspunsuri=1' : ''}`;
}

/** Where the card itself leads: the sheet's own page when it has one, else the generator. */
export function cardHref(entry: CatalogEntry, level?: SchoolLevel): string {
  if (entry.seo) return `/fise/${entry.seo}`;
  return entry.detail?.[openLevel(entry, level)] ?? (entry.page ? `/fisa/${entry.page}` : entryHref(entry, level));
}

/**
 * The file name of the small picture of a sheet in a class (/miniaturi/<name>, built with the site:
 * app/miniaturi). „games:read:copy:13” in clasa I → „games.read.copy.13.I.svg”; any other character
 * than a letter, a digit or „-” is written as „_” and its code („letters:Ș” → „letters._218.CP.svg”).
 */
export function thumbName(id: string, level: SchoolLevel): string {
  const safe = Array.from(id)
    .map((ch) => (ch === ':' ? '.' : /[A-Za-z0-9-]/.test(ch) ? ch : `_${ch.codePointAt(0)!.toString(16)}`))
    .join('');
  return `${safe}.${level}.svg`;
}

/** The small picture of a card; a free sheet with its own page has one picture, under its first class. */
export function thumbSrc(entry: Pick<CatalogEntry, 'id' | 'seo' | 'levels'>, level: SchoolLevel): string {
  return `/miniaturi/${thumbName(entry.id, entry.seo ? entry.levels[0] : level)}`;
}

// ───────────────────────── the address of a search ─────────────────────────

const has = <T extends { id: string }>(list: readonly T[], id: string | null): boolean => !!id && list.some((x) => x.id === id);

/**
 * /cauta?q=silabe&clasa=I&materie=matematica&capitol=adunarea-si-scaderea&sezon=craciun&gratuite=1&raspunsuri=1 → filters (unknown
 * values are ignored). „tip” (sheet or evaluation) and „raft” (a shelf of the old library) have no chip, but still work in links.
 */
export function filtersFromQuery(params: URLSearchParams): Filters {
  const clasa = params.get('clasa');
  const level = CLASSES.find((c) => c.id.toLowerCase() === clasa?.toLowerCase())?.id;
  const materie = params.get('materie');
  const tip = params.get('tip');
  return {
    q: (params.get('q') ?? '').slice(0, 80),
    ...(level ? { level } : {}),
    ...(has(SUBJECTS, materie) ? { subject: materie as SubjectId } : {}),
    ...(has(KINDS, tip) ? { kind: tip as KindId } : {}),
    ...(params.get('gratuite') === '1' || params.get('gratuit') === '1' ? { free: true } : {}),
    ...(params.get('raspunsuri') === '1' ? { answers: true } : {}),
    ...(has(SHELVES, params.get('raft')) ? { shelf: params.get('raft') as ShelfId } : {}),
    ...(isSeasonId(params.get('sezon')) ? { season: params.get('sezon') as SeasonId } : {}),
    ...(CHAPTER_SLUGS.has(params.get('capitol') ?? '') ? { chapter: params.get('capitol')! } : {}),
  };
}

export function filtersToQuery(f: Filters): string {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set('q', f.q.trim());
  if (f.level) params.set('clasa', f.level);
  if (f.subject) params.set('materie', f.subject);
  if (f.kind) params.set('tip', f.kind);
  if (f.free) params.set('gratuite', '1');
  if (f.answers) params.set('raspunsuri', '1');
  if (f.shelf) params.set('raft', f.shelf);
  if (f.season) params.set('sezon', f.season);
  if (f.chapter) params.set('capitol', f.chapter);
  return params.toString();
}

/** For analytics: how many results, as a band (never the words typed). */
export function resultBand(n: number): string {
  return n === 0 ? '0' : n <= 5 ? '1-5' : n <= 20 ? '6-20' : n <= 100 ? '21-100' : '100plus';
}
