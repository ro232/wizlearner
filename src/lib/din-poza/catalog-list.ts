/**
 * The catalogue as the model reads it: short, grouped by subject and chapter, one line per exercise (the sheets that are
 * the same exercise at another range or letter share a line, as in the library's list: sheet-rows.ts), each line with
 * a short code („12”) instead of the long ids, and a sheet of a shared line named by its label („12:până la 20”, „4:B”).
 * The server maps the codes back; a code that is not here is dropped.
 * Built once per server instance, the same text every time, so the API can cache it (prompt caching).
 */
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { CHAPTERS, chapterTitle } from '@/lib/catalog/chapter-list';
import { SUBJECTS, type CatalogEntry } from '@/lib/catalog/search';
import { sheetRows } from '@/lib/catalog/sheet-rows';
import { isDesenItem } from '@/lib/worksheet/desen-sets';

/** The classes, one character each: the legend says what they mean. */
export const LEVEL_CODE: Record<SchoolLevel, string> = { presc: 'G', CP: 'P', I: '1', II: '2', III: '3', IV: '4' };
export const LEVEL_LEGEND = 'Clase: G=grădiniță, P=clasa pregătitoare, 1=clasa I, 2=clasa a II-a.';

export interface PhotoCatalog {
  /** The text the model reads. */
  text: string;
  /** Code („12”, „12:până la 20”) → the entry's id. A line of several sheets: its bare code means its first sheet. */
  codes: Map<string, string>;
  /** Id → the entry. */
  byId: Map<string, CatalogEntry>;
}

const classes = (levels: SchoolLevel[]) => levels.map((l) => LEVEL_CODE[l]).join('');
/** One line, without the characters the format uses. */
const clean = (s: string) => s.replace(/[\n|:]/g, ' ').replace(/\s{2,}/g, ' ').trim();
/** The code of a sheet of a shared line. */
export const memberCode = (code: string, label: string) => `${code}:${clean(label)}`;

/**
 * Whether the model is shown a sheet: not the colouring pages of „Colorează” (desen-sets.ts), which a photo of a worksheet
 * never asks for (a drawing to colour is not an exercise to make again), and which would cost ~400 tokens on every call.
 */
export function inPhotoCatalog(entry: CatalogEntry): boolean {
  return !(entry.item?.startsWith('games:') && isDesenItem(entry.item.slice(6)));
}

/** The catalogue (libraryEntries) as the model's list. */
export function buildPhotoCatalog(all: CatalogEntry[]): PhotoCatalog {
  const entries = all.filter(inPhotoCatalog);
  const codes = new Map<string, string>();
  const byId = new Map(entries.map((e) => [e.id, e]));
  const lines: string[] = [];
  let n = 0;
  for (const subject of SUBJECTS) {
    const ofSubject = entries.filter((e) => e.subject === subject.id);
    if (!ofSubject.length) continue;
    // the chapters in the programme's order, then any group of the generator that is in no chapter
    const known = CHAPTERS[subject.id];
    const titles = Array.from(new Set(ofSubject.map(chapterTitle))).sort((a, b) => {
      const ia = known.indexOf(a);
      const ib = known.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || a.localeCompare(b, 'ro');
    });
    for (const title of titles) {
      lines.push(`# ${subject.label} › ${title}`);
      for (const row of sheetRows(ofSubject.filter((e) => chapterTitle(e) === title))) {
        const code = String(++n);
        const first = row.members[0].entry;
        const cls = classes(first.levels);
        if (row.members.length === 1) {
          codes.set(code, first.id);
          lines.push(`${code} ${clean(row.title)} (${cls})`);
          continue;
        }
        codes.set(code, first.id);
        const labels: string[] = [];
        for (const m of row.members) {
          const c = memberCode(code, m.label);
          if (codes.has(c)) continue; // two sheets with one label: the first one
          codes.set(c, m.entry.id);
          labels.push(clean(m.label));
        }
        lines.push(`${code} ${clean(row.title)} (${cls})${row.lead ? ` ${clean(row.lead)}` : ''}: ${labels.join(' | ')}`);
      }
    }
  }
  return { text: `${LEVEL_LEGEND}\n${lines.join('\n')}`, codes, byId };
}

/**
 * A rough count of the tokens of a text, on the side of too many: ~3 characters a token for Romanian with diacritics
 * and short codes (English prose is ~4). Only to keep the list small and to estimate the cost; the API's own `usage`
 * is the truth, and the route logs it.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

/** The tokens of a photo of w × h pixels: one per 28 × 28 patch (the API's vision docs). */
export function imageTokens(width: number, height: number): number {
  return Math.ceil(width / 28) * Math.ceil(height / 28);
}
