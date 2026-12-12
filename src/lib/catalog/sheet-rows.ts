/**
 * The library as a list („una sub alta”): one row per kind of exercise. Sheets that are the same exercise at another
 * range, level or letter („Ordonează numerele până la 20 / 31 / 100”, „Pare și impare (pare 1–10)”, „Litera A … Z”)
 * share one row: the common title and a small chip for each sheet („până la 20”, „pare 1–10”, „A”). Everything here is
 * derived from the titles of the catalogue, never written by hand, so a new sheet finds its row by itself. Pure and
 * light: it runs in the browser on every tap and on the static pages.
 */
import type { CatalogEntry } from './search';

const CLASS = String.raw`(?:clasa (?:pregătitoare|I|a II-a|a III-a|a IV-a)|grădiniță)`;
const CLASS_ALONE = new RegExp(String.raw`\s*\(${CLASS}\)`, 'g');
const CLASS_FIRST = new RegExp(String.raw`\(${CLASS},\s*`, 'g');
const CLASS_LAST = new RegExp(String.raw`,\s*${CLASS}\)`, 'g');
const CLASS_AFTER_COLON = new RegExp(String.raw`:\s*${CLASS},\s*`, 'g');

/**
 * The title as the list and the cards show it: without the class („(clasa I)”, „(clasa a II-a, 2–4 silabe)” → „(2–4
 * silabe)”), which they show anyway, as a badge or as the chosen filter. The catalogue keeps its titles (the sheet's own
 * page, its <title> and its addresses need the class to tell two sheets apart).
 */
export function displayTitle(title: string): string {
  return title
    .replace(CLASS_ALONE, '')
    .replace(CLASS_FIRST, '(')
    .replace(CLASS_LAST, ')')
    .replace(CLASS_AFTER_COLON, ': ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * A title cut into the exercise and what this sheet of it is: „Ordonează numerele până la 31” → „Ordonează numerele” +
 * „până la 31”. The first rule that fits wins: a last parenthesis, a short quoted letter, a colon, a range at the end,
 * a letter or a number at the end. A title that fits none is its own exercise.
 */
export function splitTitle(title: string): { base: string; label: string } | null {
  const t = displayTitle(title);
  const paren = t.match(/^(.*[^\s(])\s*\(([^()]+)\)$/);
  if (paren) return { base: paren[1].trim(), label: paren[2].trim() };
  const quoted = t.match(/„([^”\s]{1,3})”/);
  if (quoted) return { base: t.replace(quoted[0], '').replace(/\s{2,}/g, ' ').trim(), label: quoted[1] };
  const colon = t.match(/^(.+?):\s+(.+)$/);
  if (colon) return { base: colon[1].trim(), label: colon[2].trim() };
  const range = t.match(/^(.+?)\s+(până la \d+|de la \d+ la \d+|\d+[–-]\d+)$/);
  if (range) return { base: range[1], label: range[2] };
  const last = t.match(/^(.{3,}?)\s+([A-ZĂÂÎȘȚ]|\d{1,3})$/);
  if (last) return { base: last[1], label: last[2] };
  return null;
}

/** The biggest number a math sheet goes to, from its title („până la 20”, „1–10”, „de la 1 la 30”, „tabla sutei”). */
export function rangeOf(title: string): number | undefined {
  const t = displayTitle(title);
  const found: number[] = [];
  for (const m of t.matchAll(/până la (\d+)/g)) found.push(Number(m[1]));
  for (const m of t.matchAll(/\b\d+\s*[–-]\s*(\d+)\b/g)) found.push(Number(m[1]));
  for (const m of t.matchAll(/de la \d+ la (\d+)/g)) found.push(Number(m[1]));
  if (/(^|[^\p{L}])sut(ei|ă)(?!\p{L})/iu.test(t)) found.push(100);
  return found.length ? Math.min(...found) : undefined;
}

export interface RowMember {
  entry: CatalogEntry;
  /** What this sheet is inside its row: „până la 20”, „pare 1–10”, „A”; without the row's `lead`. */
  label: string;
}

export interface SheetRow {
  /** Unique in a list: the first sheet's id. */
  key: string;
  /** The title shown: the exercise („Ordonează numerele”), or the whole title of a sheet alone. */
  title: string;
  /** The words every chip shared, said once before the chips: „până la” (chips „20”, „31”, „100”). */
  lead?: string;
  /** One sheet alone: no chips. Several: one chip each, in their order. */
  members: RowMember[];
  /** Math: the smallest range of its sheets, for the order of the rows. */
  range?: number;
}

/**
 * The words all the labels start with, to a whole word, while every label keeps something of its own: „până la” for
 * „până la 20”, „până la 31”. Too short to say anything („o”, „cu”) is no lead.
 */
function commonLead(labels: string[]): string {
  if (labels.length < 2) return '';
  let lead = labels[0];
  for (const l of labels) while (lead && !l.startsWith(lead)) lead = lead.slice(0, -1);
  const cut = lead.lastIndexOf(' ');
  lead = cut < 0 ? '' : lead.slice(0, cut + 1);
  if (leadText(lead).length < 4) return '';
  return labels.every((l) => l.length > lead.length) ? lead : '';
}

/** The lead as shown, without the comma or colon it ended on: „scrie litera:” → „scrie litera”. */
const leadText = (lead: string) => lead.trim().replace(/[,:;–-]$/, '').trim();

const ro = (a: string, b: string) => a.localeCompare(b, 'ro', { sensitivity: 'base', numeric: true });
const NUMBER = /^\d+$/;

export interface RowOptions {
  /** `programme` (the default): the teaching order; `found`: the order the sheets came in (a search). */
  order?: 'programme' | 'found';
  /** The class the list is for: sheets of one exercise share a row whatever other classes they also suit. */
  level?: string;
}

/**
 * The sheets as rows. Sheets go in one row when they are the same exercise (the same `splitTitle` base), of the same
 * group of the generator and, with no class chosen, for the same classes; a row needs two sheets and chips that tell
 * them apart, else each sheet is its own row with its whole title. A sheet whose whole title is the exercise of a
 * numbered row („Ce se întâmplă cu apa?” next to „… (2)”, „… (3)”) is its first chip, „1”.
 *
 * `programme`: the teaching order, the easy ranges first (math: the smallest range, a row without a range before the
 * ranges), then by title; the chips of a row by range too. `found`: each row where its first sheet was.
 */
export function sheetRows(entries: CatalogEntry[], { order = 'programme', level }: RowOptions = {}): SheetRow[] {
  const keyOf = (entry: CatalogEntry, base: string) => `${entry.family}\u0000${level ? '' : entry.levels.join(',')}\u0000${base.toLocaleLowerCase('ro')}`;
  const splits = entries.map((entry) => splitTitle(entry.title));
  // the exercises of the numbered rows: a sheet titled just so joins them as „1”
  const numbered = new Map<string, number>();
  splits.forEach((s, i) => {
    if (s?.base && NUMBER.test(s.label)) numbered.set(keyOf(entries[i], s.base), (numbered.get(keyOf(entries[i], s.base)) ?? 0) + 1);
  });

  const buckets = new Map<string, { base: string; members: (RowMember & { at: number })[]; at: number }>();
  const singles: { entry: CatalogEntry; at: number }[] = [];
  entries.forEach((entry, at) => {
    const whole = displayTitle(entry.title);
    let split = splits[at];
    if (numbered.has(keyOf(entry, whole))) split = { base: whole, label: '1' };
    if (!split || !split.base) return singles.push({ entry, at });
    const key = keyOf(entry, split.base);
    const bucket = buckets.get(key);
    if (bucket) bucket.members.push({ entry, label: split.label, at });
    else buckets.set(key, { base: split.base, members: [{ entry, label: split.label, at }], at });
  });

  const math = (e: CatalogEntry) => e.subject === 'matematica';
  const single = (entry: CatalogEntry, at: number) => ({ key: entry.id, title: displayTitle(entry.title), members: [{ entry, label: '' }], range: math(entry) ? rangeOf(entry.title) : undefined, at });
  const rows: (SheetRow & { at: number })[] = singles.map(({ entry, at }) => single(entry, at));
  for (const b of buckets.values()) {
    const labels = b.members.map((m) => m.label.toLocaleLowerCase('ro'));
    if (b.members.length < 2 || new Set(labels).size < labels.length) {
      rows.push(...b.members.map((m) => single(m.entry, m.at)));
      continue;
    }
    let members = b.members;
    if (members.every((m) => NUMBER.test(m.label))) members = [...members].sort((x, y) => Number(x.label) - Number(y.label) || x.at - y.at);
    else if (order === 'programme' && members.every((m) => math(m.entry) && rangeOf(m.entry.title) !== undefined)) {
      members = members.map((m) => ({ m, r: rangeOf(m.entry.title)! })).sort((x, y) => x.r - y.r || x.m.at - y.m.at).map((x) => x.m);
    }
    const lead = commonLead(members.map((m) => m.label));
    const ranges = members.map((m) => (math(m.entry) ? rangeOf(m.entry.title) : undefined)).filter((r): r is number => r !== undefined);
    rows.push({
      key: members[0].entry.id,
      title: b.base,
      lead: lead ? leadText(lead) : undefined,
      members: members.map((m) => ({ entry: m.entry, label: m.label.slice(lead.length) })),
      range: ranges.length ? Math.min(...ranges) : undefined,
      at: Math.min(...members.map((m) => m.at)),
    });
  }
  if (order === 'found') rows.sort((a, b) => a.at - b.at);
  else rows.sort((a, b) => (a.range ?? 0) - (b.range ?? 0) || ro(a.title, b.title) || a.at - b.at);
  return rows.map((row) => ({ key: row.key, title: row.title, lead: row.lead, members: row.members, range: row.range }));
}

/** How many sheets the rows hold. */
export const sheetsIn = (rows: SheetRow[]) => rows.reduce((n, r) => n + r.members.length, 0);
