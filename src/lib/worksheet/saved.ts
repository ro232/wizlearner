import type { WorksheetConfig } from '@/types';
import { normalizeKey } from '@/lib/glyphs/data';
import { PATTERN_IDS, PATTERN_LABELS, isPatternId } from '@/lib/glyphs/patterns';
import { SHAPES, SHAPE_LABELS } from '@/lib/constants';
import { MATH_LABELS, isMathType } from './math';
import { activityLabel, isActivityItem } from './activities';
import { clozeTextWithoutName } from './lit-cloze';

/**
 * The owner's rule, promised in the privacy policy: a child's name is never stored on our
 * servers. Everything that leaves the browser for the account (a saved sheet, its title, a
 * row of the download history) goes through the two functions below.
 */

/** One form to compare names in: ş → ș, single spaces, small letters ("ŞTEFAN " = "Ștefan"). */
function nameKey(text: string): string {
  return normalizeKey(text ?? '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('ro');
}

/** The name and each of its parts ("Maria Popescu" → maria popescu, maria, popescu). */
function nameKeys(childName: string): Set<string> {
  const whole = nameKey(childName);
  const keys = new Set<string>();
  if (!whole) return keys;
  keys.add(whole);
  // single letters are not a name ("A. Popescu" must not remove the letter A from a title)
  for (const part of whole.split(/[\s-]+/)) if ([...part].length > 1) keys.add(part);
  return keys;
}

/** Whether a typed word is the child's name, or one of its parts, in any spelling of case and ş/ș. */
export function isChildName(word: string, childName: string): boolean {
  const key = nameKey(word);
  return !!key && nameKeys(childName).has(key);
}

/** Whether a text mentions the child's name (whole, or one of its parts as a whole word). */
function mentionsName(text: string, childName: string): boolean {
  const hay = nameKey(text);
  if (!hay) return false;
  const whole = nameKey(childName);
  if (whole && hay.includes(whole)) return true;
  const words = new Set(hay.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  for (const key of nameKeys(childName)) if (words.has(key)) return true;
  return false;
}

/**
 * What goes into the account when a sheet is saved: every setting, but not the child's
 * name — not in the header, not as a traced row, not in a title that quotes it.
 */
export function configForSaving(config: WorksheetConfig): WorksheetConfig {
  const name = config.childName ?? '';
  const customWords = (config.customWords ?? []).filter((w) => !isChildName(w, name));
  const out: WorksheetConfig = {
    ...config,
    childName: '',
    customWords,
    customTitle: mentionsName(config.customTitle ?? '', name) ? '' : config.customTitle ?? '',
  };
  // the children's names of the problems (name-problems.ts) stay in this browser
  delete out.problemNames;
  if (config.wordPictures) {
    out.wordPictures = Object.fromEntries(Object.entries(config.wordPictures).filter(([w]) => !isChildName(w, name)));
  }
  if (config.pageLayout?.instruction && mentionsName(config.pageLayout.instruction, name)) {
    // „Aranjarea paginii”: an instruction that names the child („Ana, scrie…”) is not stored; the rest of the layout is
    const { instruction: _named, ...layout } = config.pageLayout;
    void _named;
    if (Object.keys(layout).length) out.pageLayout = layout;
    else delete out.pageLayout;
  }
  if (config.literacy?.clozeText && name.trim()) {
    // „Completează textul”: the teacher's text is kept, the child's name taken out of it („Ana are [mere].” → „… are [mere].”)
    out.literacy = { ...config.literacy, clozeText: clozeTextWithoutName(config.literacy.clozeText, (w) => isChildName(w, name), name) };
  }
  if (config.lesson) {
    // „Lecția literei”: neither a word nor the sentence may carry the name („Ana are mere.”)
    const { sentence, words, ...lesson } = config.lesson;
    out.lesson = {
      ...lesson,
      ...(words ? { words: words.filter((w) => !isChildName(w, name)) } : {}),
      ...(sentence && !mentionsName(sentence, name) ? { sentence } : {}),
    };
  }
  return out;
}

const KIND: Partial<Record<WorksheetConfig['category'], string>> = {
  letters: 'Litere',
  numbers: 'Cifre',
  shapes: 'Forme',
  prewrite: 'Exerciții',
  math: 'Matematică',
  games: 'Jocuri',
};

/**
 * A short default name for a saved sheet ("Litere: A, Ă, B" / "Litere: MAMA").
 * It is built from what `configForSaving` keeps, so it can be given the sheet exactly as it is
 * on screen: the child's name never gets into the title.
 */
export function defaultSheetName(config: WorksheetConfig): string {
  const safe = configForSaving(config);
  const lesson = safe.category === 'letters' && !!safe.lesson;
  const kind = lesson && safe.lesson?.test ? 'Test scurt' : lesson ? 'Lecția literei' : safe.evaluation && (safe.category === 'math' || safe.category === 'games') ? 'Evaluare' : KIND[safe.category] ?? 'Fișă';
  // a lesson prints its own words, not the words to trace
  const words = safe.category === 'letters' && !lesson ? safe.customWords : [];
  // what the person chose, in words: "Adunări", not the internal "add"
  const label = (i: string) =>
    safe.category === 'math' && isMathType(i) ? MATH_LABELS[i].title
    : safe.category === 'games' && isActivityItem(i) ? activityLabel(i)
    : safe.category === 'prewrite' && isPatternId(i) ? PATTERN_LABELS.ro[i]
    : safe.category === 'shapes' ? SHAPE_LABELS[i] ?? i
    : i;
  const items = summarizeItems([...naturalOrder(safe.selectedItems ?? [], safe.category).map(label), ...words], safe.category);
  return items ? `${kind}: ${items}` : kind;
}

const collator = new Intl.Collator('ro', { numeric: true, sensitivity: 'base' });

/**
 * The chosen items in the order a teacher reads them, not in the order they were clicked:
 * letters as in the Romanian alphabet (A, Ă, Â, B … I, Î … S, Ș, T, Ț), digits by value
 * (2 before 10), shapes and patterns as the picker shows them. Math and game items keep the
 * order they were chosen in (that is the order of their pages).
 */
export function naturalOrder(items: readonly string[], category: WorksheetConfig['category']): string[] {
  if (category === 'numbers') return [...items].sort((a, b) => Number(a) - Number(b) || collator.compare(a, b));
  if (category === 'letters') return [...items].sort((a, b) => collator.compare(normalizeKey(a), normalizeKey(b)) || a.localeCompare(b));
  if (category === 'shapes') return [...items].sort((a, b) => SHAPES.indexOf(a) - SHAPES.indexOf(b));
  if (category === 'prewrite') return [...items].sort((a, b) => (PATTERN_IDS as readonly string[]).indexOf(a) - (PATTERN_IDS as readonly string[]).indexOf(b));
  return [...items];
}

/**
 * A short list for a title: all of them up to five („A, B, C, D, E”), a run of numbers as a range
 * („1–7”), otherwise the first three and how many there are („A, B, C … (7)”), never cut silently.
 */
export function summarizeItems(items: readonly string[], category?: WorksheetConfig['category']): string {
  if (category === 'numbers' && items.length >= 3 && items.every((i) => /^\d+$/.test(i))) {
    const n = items.map(Number);
    if (n.every((v, i) => i === 0 || v === n[i - 1] + 1)) return `${n[0]}–${n[n.length - 1]}`;
  }
  if (items.length <= 5) return items.join(', ');
  return `${items.slice(0, 3).join(', ')} … (${items.length})`;
}
