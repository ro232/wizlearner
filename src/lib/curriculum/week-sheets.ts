/**
 * „Litera săptămânii” (/saptamana): the ready sheets for the letters of a plan week, as generator
 * links, and the small address parameter that makes them open on that letter:
 *
 *   /generator?fisa=lectia-literei&clasa=CP&litera=M
 *   /generator?fisa=gaseste-litera&clasa=I&litera=M,U
 *
 * `litera` is read only for the presets listed in WEEK_LETTER_PRESETS and only with a letter or a
 * letter group of the plan (calendar.ts); anything else is ignored and the preset opens as it is.
 * Kept light (no glyphs, no word lists): /saptamana imports it; the words and the sentence of a
 * lesson are loaded by the generator only when such a link is opened (lessonTextFor).
 */
import type { WorksheetConfig } from '@/types';
import { LETTER_ORDER, LETTER_ORDER_CLASA_I, type LetterPlan } from '@/lib/calendar';
import { groupInMode, groupOf } from '@/lib/worksheet/letter-groups';
import { presetById, presetHref } from './presets';

/** The presets that take `litera`: the lesson and its test (one letter or group), „Găsește litera” (letters only, up to two). */
export const WEEK_LETTER_PRESETS = ['lectia-literei', 'test-litera', 'gaseste-litera'] as const;
export type WeekLetterPreset = (typeof WEEK_LETTER_PRESETS)[number];

const KNOWN = new Set<string>([...LETTER_ORDER, ...LETTER_ORDER_CLASA_I]);

/** One item of `litera` → the plan's spelling („m” → „M”, „CE” → „ce”), or null if it is not a letter or group of the plan. */
function planItem(raw: string): string | null {
  const t = raw.normalize('NFC').trim().replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');
  if (!t || t.length > 3) return null;
  const item = [...t].length === 1 ? t.toLocaleUpperCase('ro') : t.toLocaleLowerCase('ro');
  return KNOWN.has(item) ? item : null;
}

/**
 * The `litera` parameter → at most two letters or groups of the plan, in the plan's spelling.
 * Anything unknown makes the whole parameter void (null): a link never opens half of what it says.
 */
export function parseLetterParam(value: string | null | undefined): string[] | null {
  if (!value || value.length > 12) return null;
  const parts = value.split(',');
  if (parts.length > 2) return null;
  const items = parts.map(planItem);
  if (items.some((i) => i === null)) return null;
  return Array.from(new Set(items as string[]));
}

/** A plan item as a letter item of the sheet's mode: „M” → „M” / „Mm”, „ce” → „CE” / „Ce”. */
function inMode(item: string, mode: WorksheetConfig['letterMode']): string {
  const g = groupOf(item);
  if (g) return groupInMode(g, mode);
  const upper = item.toLocaleUpperCase('ro');
  const lower = item.toLocaleLowerCase('ro');
  return mode === 'paired' ? `${upper}${lower}` : mode === 'lowercase' ? lower : upper;
}

/** The words and the sentence a lesson starts with, as the lesson panel would choose them. */
export interface LessonText {
  words?: string[];
  sentence?: string;
}

/**
 * The settings of a week-letter preset for these letters (the generator then runs them through
 * sanitizeConfig). Null when the preset does not take them (a letter group on „Găsește litera”,
 * another preset): the link then opens the preset unchanged.
 */
export function withWeekLetters(config: WorksheetConfig, presetId: string, letters: string[], text?: LessonText): WorksheetConfig | null {
  if (!letters.length || !(WEEK_LETTER_PRESETS as readonly string[]).includes(presetId)) return null;
  if (presetId === 'gaseste-litera') {
    if (letters.some((l) => groupOf(l))) return null;
    return { ...config, selectedItems: letters.map((l) => `find:${l}`) };
  }
  if (config.category !== 'letters' || !config.lesson) return null;
  const item = inMode(letters[0], config.letterMode);
  const lesson: NonNullable<WorksheetConfig['lesson']> = { counts: { ...config.lesson.counts }, ...(config.lesson.test ? { test: true as const } : {}) };
  // the test takes its own words; a lesson without words gets them from the lesson panel
  if (!lesson.test && text?.words?.length) lesson.words = [...text.words];
  if (!lesson.test && text?.sentence) lesson.sentence = text.sentence;
  return { ...config, selectedItems: [item], lesson };
}

/** The first words of the ready list of a letter or group (shortest first) and its first suggested sentence. Loaded on demand. */
export async function lessonTextFor(item: string): Promise<LessonText> {
  const [{ LETTER_LISTS, GROUP_LISTS }, { LESSON_SENTENCES }, { lessonWords }] = await Promise.all([
    import('@/lib/curriculum/data/cuvinte'),
    import('@/lib/curriculum/data/propozitii'),
    import('@/lib/worksheet/lesson-text'),
  ]);
  const g = groupOf(item);
  const key = g ?? item.toLocaleUpperCase('ro');
  const list = (g ? GROUP_LISTS : LETTER_LISTS).find((l) => l.id === key);
  const sentence = LESSON_SENTENCES[key]?.[0];
  return { ...(list ? { words: lessonWords(list.words) } : {}), ...(sentence ? { sentence } : {}) };
}

export interface WeekSheetLink {
  href: string;
  title: string;
  text: string;
}

/** The address of a preset opened on letters of the week. */
export function weekLetterHref(presetId: WeekLetterPreset, plan: LetterPlan, letters: string[]): string {
  const preset = presetById(presetId)!;
  return `${presetHref(preset, plan)}&litera=${encodeURIComponent(letters.join(','))}`;
}

const shown = (item: string) => (groupOf(item) ? item : item.toLocaleUpperCase('ro'));
const joinRo = (items: string[]) => items.map(shown).join(' și ');

/**
 * 3–5 ready sheets for the letters of a week: the lesson and the short test of each letter, „Găsește
 * litera” with the week's letters (not for letter groups), and a reading sheet to fill up to three.
 * The two weeks before the letters: the pencil and the child's name.
 */
export function weekSheetLinks(letters: string[], plan: LetterPlan): WeekSheetLink[] {
  const preset = (id: string) => presetById(id)!;
  if (!letters.length) {
    return [
      { href: presetHref(preset('grafisme'), plan), title: preset('grafisme').title, text: 'Linii, zigzag, valuri: mâna se pregătește pentru litere.' },
      { href: '/nume', title: 'Fișa cu numele copilului', text: 'Numele de trasat, cu diacritice, de tipar sau de mână.' },
      { href: presetHref(preset('litere-tipar'), plan), title: preset('litere-tipar').title, text: 'Primele litere, cu ordinea liniilor.' },
    ];
  }
  const out: WeekSheetLink[] = [];
  for (const l of letters) out.push({ href: weekLetterHref('lectia-literei', plan, [l]), title: `Lecția literei ${shown(l)}`, text: 'Litera, silabele, cuvinte cu ea și o propoziție de scris.' });
  for (const l of letters) out.push({ href: weekLetterHref('test-litera', plan, [l]), title: `Test scurt: ${shown(l)}`, text: 'O pagină de verificare, cu „Acum pot” și calificativ.' });
  if (!letters.some((l) => groupOf(l))) out.push({ href: weekLetterHref('gaseste-litera', plan, letters), title: `Găsește litera ${joinRo(letters)}`, text: 'Colorează litera căutată printre celelalte.' });
  if (out.length < 4) {
    const p = preset('citire-litere-lipsa');
    out.push({ href: presetHref(p, plan), title: p.title, text: p.text });
  }
  return out.slice(0, 5);
}
