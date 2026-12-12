import { MIX_MAX, MIX_TEST_MAX, MIX_TYPES, cleanMixLetter, isMathMix, levelRange, snapRange, type MixTopic, type MixType } from './mix-sets';

/**
 * The checklist of „Fișă recapitulativă” (on /din-poza and in the generator): the topics as rows that can be unticked,
 * moved up or down, added; one range for all the mathematics topics and one letter for the letter topics. Plain functions,
 * so the page and the tests agree.
 */

export interface MixRow {
  topic: MixTopic;
  on: boolean;
}

/** The rows of the topics, the first MIX_MAX ticked (two or three photos may bring more: the rest wait unticked). */
export const rowsOf = (topics: MixTopic[], max = MIX_MAX): MixRow[] => topics.map((topic, i) => ({ topic, on: i < max }));

/** The topics that go on the sheet: the ticked rows, at most MIX_MAX. */
export const chosenTopics = (rows: MixRow[], max = MIX_MAX): MixTopic[] => rows.filter((r) => r.on).map((r) => r.topic).slice(0, max);

/** How many topics a format holds: a sheet MIX_MAX, a test (one item per topic) MIX_TEST_MAX. */
export const mixMaxOf = (format?: string) => (format === 'test' ? MIX_TEST_MAX : MIX_MAX);

/**
 * The range shown in the chooser: the one most of the mathematics topics have (a tie: the smaller, so a page of numbers up
 * to 25 with one comparison the model read as „up to 100” stays up to 31), or the class's.
 */
export function commonRange(rows: MixRow[], level?: string): number {
  const ranges = rows.filter((r) => isMathMix(r.topic.t) && r.topic.range).map((r) => r.topic.range!);
  if (!ranges.length) return levelRange(level);
  const count = new Map<number, number>();
  for (const x of ranges) count.set(x, (count.get(x) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
}

/** The rows of a photo, every mathematics topic at the one range of the chooser (the sheet never mixes ranges). */
export function oneRange(rows: MixRow[], level?: string): MixRow[] {
  return withRange(rows, commonRange(rows, level));
}

/** The letter shown in the chooser: the first letter of a topic, else none. */
export function commonLetter(rows: MixRow[]): string | undefined {
  return rows.find((r) => r.topic.letter)?.topic.letter;
}

/** Every mathematics topic up to `range` (each to the nearest range it has). */
export function withRange(rows: MixRow[], range: number): MixRow[] {
  return rows.map((r) => (isMathMix(r.topic.t) ? { ...r, topic: { ...r.topic, range: snapRange(r.topic.t, range) } } : r));
}

/** Every letter topic on `letter` (a letter we do not have changes nothing). */
export function withLetter(rows: MixRow[], letter: string): MixRow[] {
  const l = cleanMixLetter(letter);
  if (!l) return rows;
  return rows.map((r) => (MIX_TYPES[r.topic.t].letter ? { ...r, topic: { ...r.topic, letter: l } } : r));
}

/** The row `i` one place up (-1) or down (+1). */
export function moveRow(rows: MixRow[], i: number, by: -1 | 1): MixRow[] {
  const j = i + by;
  if (i < 0 || j < 0 || i >= rows.length || j >= rows.length) return rows;
  const out = [...rows];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

export const toggleRow = (rows: MixRow[], i: number): MixRow[] => rows.map((r, k) => (k === i ? { ...r, on: !r.on } : r));

/** A topic of `t` added at the end, ticked, with the chooser's range and letter (a letter topic needs one: A). */
export function addRow(rows: MixRow[], t: MixType, range: number, letter?: string): MixRow[] {
  const info = MIX_TYPES[t];
  const topic: MixTopic = { t };
  if (info.ranges) topic.range = snapRange(t, range);
  if (info.letter === 'required') topic.letter = letter ?? 'A';
  else if (info.letter === 'optional' && letter) topic.letter = letter;
  if (rows.some((r) => JSON.stringify(r.topic) === JSON.stringify(topic))) return rows.map((r) => (JSON.stringify(r.topic) === JSON.stringify(topic) ? { ...r, on: true } : r));
  return [...rows, { topic, on: true }];
}
