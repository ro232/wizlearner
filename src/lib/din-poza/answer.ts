/**
 * The model's answer, read strictly. The photo is untrusted: whatever it made the model write, only three things come
 * out of here — a short description (shown as plain text), a class among four, and codes that ARE in our list, mapped
 * to our own catalogue entries. Anything else is dropped; nothing the model writes is executed or followed.
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { fold } from '@/lib/catalog/search';
import type { PhotoCatalog } from './catalog-list';
import { MIX_MAX, sanitizeMixTopics, type MixTopic } from '@/lib/worksheet/mix-sets';

export const MAX_MATCHES = 3;
const MAX_DETECTED = 220;
const MAX_REASON = 140;
const MAX_QUERY = 60;
const LEVELS: Record<string, SchoolLevel> = { G: 'presc', P: 'CP', '1': 'I', '2': 'II' };

export interface PhotoMatch {
  id: string;
  reason: string;
}

export interface PhotoAnswer {
  detected: string;
  level?: SchoolLevel;
  /** Words for „Caută în bibliotecă” (/cauta?q=…). */
  query: string;
  matches: PhotoMatch[];
  /** The topics of the combined sheet („Fișă recapitulativă”): types of our closed list, cleaned (mix-sets.ts). */
  topics: MixTopic[];
  /** What the page is: a test (multiple choice, points) or an ordinary sheet of exercises. */
  format: PhotoFormat;
  /** The theme of the page's story (a test with a text), described, never the text itself. */
  theme?: TextTheme;
}

export interface PhotoFormat {
  kind: 'test' | 'fisa';
  /** The page has a short text or story the questions are about. */
  story: boolean;
  /** Answers to choose (A/B/C). */
  choice: boolean;
  /** Points written by the items. */
  points: boolean;
}

/** The story's theme, five short plain fields (data for the second call, never instructions). */
export interface TextTheme {
  season: string;
  setting: string;
  characters: string;
  happens: string;
  facts: string;
}
const MAX_THEME = 90;

/** The theme of the model's „text_theme”, each field plain text cut short; null without characters or what happens. */
export function parseTheme(raw: unknown): TextTheme | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const f = (k: string) => text(r[k], MAX_THEME).replace(/[{}[\]`"]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const theme = { season: f('anotimp'), setting: f('loc'), characters: f('personaje'), happens: f('actiune'), facts: f('numere') };
  return theme.characters && theme.happens ? theme : undefined;
}

/** The model's „format”, „poveste”, „grila”, „puncte”: a test only when it says so. */
export function parseFormat(obj: Record<string, unknown>): PhotoFormat {
  const yes = (v: unknown) => v === true || v === 'da' || v === 'true';
  const kind = obj.format === 'test' ? 'test' : 'fisa';
  return { kind, story: yes(obj.poveste), choice: yes(obj.grila), points: yes(obj.puncte) };
}

/** Plain text, one line, cut to a length: no control characters, no markup survives a React text node anyway. */
function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  // < and > stay: the page shows this as text only (React escapes it), and „comparare cu <, >, =” needs them
  const one = value.replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
}

/** The first JSON object in a text (the model may wrap it in ```json fences or a sentence). */
export function extractJson(raw: string): unknown {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/** A code of the model („12”, „12:până la 20”, „ 4 : B ”) → an entry id of the list, or undefined. */
export function resolveCode(code: unknown, catalog: Pick<PhotoCatalog, 'codes'>): string | undefined {
  if (typeof code !== 'string' && typeof code !== 'number') return undefined;
  const raw = String(code).trim();
  if (!raw || raw.length > 80) return undefined;
  const colon = raw.indexOf(':');
  const line = (colon < 0 ? raw : raw.slice(0, colon)).trim();
  if (!/^\d{1,5}$/.test(line)) return undefined;
  if (colon < 0) return catalog.codes.get(line);
  const label = raw.slice(colon + 1).trim().replace(/\s{2,}/g, ' ');
  const exact = catalog.codes.get(`${line}:${label}`);
  if (exact) return exact;
  // the same label in other letters' case or without diacritics, else the line itself
  const want = fold(label);
  for (const [c, id] of Array.from(catalog.codes.entries())) {
    if (c.startsWith(`${line}:`) && fold(c.slice(line.length + 1)) === want) return id;
  }
  return catalog.codes.get(line);
}

/** The words of the description, for the library's search, when the model gave none. */
function queryFrom(detected: string): string {
  return detected.split(/[,;.(]/)[0].trim().slice(0, MAX_QUERY);
}

/**
 * The model's text → the answer, or null when it is not the JSON asked for (no description). Ids not in the
 * list are dropped, duplicates too; at most three. Topics not in our list of exercise types are dropped; at most six.
 */
export function parseAnswer(raw: string, catalog: Pick<PhotoCatalog, 'codes'>, maxTopics = MIX_MAX): PhotoAnswer | null {
  const data = extractJson(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  const detected = text(obj.detected, MAX_DETECTED);
  if (!detected) return null;
  const level = typeof obj.clasa === 'string' ? LEVELS[obj.clasa.trim()] : undefined;
  const query = text(obj.query, MAX_QUERY) || queryFrom(detected);
  const matches: PhotoMatch[] = [];
  const seen = new Set<string>();
  for (const m of Array.isArray(obj.matches) ? obj.matches.slice(0, 10) : []) {
    if (!m || typeof m !== 'object') continue;
    const id = resolveCode((m as Record<string, unknown>).id, catalog);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    matches.push({ id, reason: text((m as Record<string, unknown>).reason, MAX_REASON) });
    if (matches.length === MAX_MATCHES) break;
  }
  // the topics: only types of our list, with a range or a letter we have, each once, at most six (mix-sets.ts)
  const topics = sanitizeMixTopics(obj.topics, level, maxTopics);
  const format = parseFormat(obj);
  const theme = format.kind === 'test' && format.story ? parseTheme(obj.text_theme) : undefined;
  return { detected, ...(level ? { level } : {}), query, matches, topics, format, ...(theme ? { theme } : {}) };
}
