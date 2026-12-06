/**
 * „Cum se scrie” (/cum-se-scrie): the letters of the Romanian alphabet (print, and handwriting where
 * the handwriting data has the letter) and the digits, their addresses and the one sentence each page
 * says about them. Everything about a letter's strokes comes from the glyph data (glyphs/data.ts for
 * print, glyphs/cursive.ts for handwriting, the same as the sheets), nothing is written per letter by
 * hand. The addresses are in slugs.ts (re-exported here).
 */
import { scriptGlyph, type AnimationScript } from '@/lib/glyphs/animation';
import { hasCursive } from '@/lib/glyphs/cursive';
import { nameOf, type HowToItem } from './slugs';

export * from './slugs';

/** „o linie”, „3 linii”, „20 de linii”. */
export function liniiText(n: number): string {
  if (n === 1) return 'o linie';
  const r = n % 100;
  return n >= 20 && (r === 0 || r >= 20) ? `${n} de linii` : `${n} linii`;
}

/** „dintr-o linie”, „din 3 linii”. */
export const dinLinii = (n: number) => (n === 1 ? 'dintr-o linie' : `din ${liniiText(n)}`);

/** The strokes of a character, in the numbers of the glyph data: how many, and how many of them are marks. */
export function strokeCounts(ch: string, script: AnimationScript = 'print'): { strokes: number; marks: number; markBelow: boolean } {
  const g = scriptGlyph(ch, script);
  if (!g) return { strokes: 0, marks: 0, markBelow: false };
  const marks = g.strokes.filter((s) => s.mark);
  const below = marks.some((m) => m.subpaths[0].start.y > 100);
  return { strokes: g.strokes.length, marks: marks.length, markBelow: below };
}

/** A letter whose capital and small letter both have a handwriting form (the digits have none: the sheets write them in print). */
export function hasHandwriting(item: HowToItem): boolean {
  return item.kind === 'letter' && item.chars.every(hasCursive);
}

/**
 * „Litera mare A se scrie din 3 linii, litera mică a din 2 linii.” — only what the stroke data says.
 * In handwriting: „Litera mare de mână A se scrie din 2 linii, litera mică a dintr-o linie, …”.
 */
export function howToSentence(item: HowToItem, script: AnimationScript = 'print'): string {
  if (item.kind === 'digit') {
    return `Cifra ${item.char} se scrie ${dinLinii(strokeCounts(item.char).strokes)}, în ordinea numerelor.`;
  }
  const [upper, lower] = item.chars;
  const u = strokeCounts(upper, script), l = strokeCounts(lower, script);
  const base = `Litera mare ${script === 'cursive' ? 'de mână ' : ''}${upper} se scrie ${dinLinii(u.strokes)}, litera mică ${lower} ${dinLinii(l.strokes)}`;
  if (!u.marks) return `${base}, în ordinea numerelor.`;
  return `${base}; ${u.markBelow ? 'virgula de dedesubt se scrie ultima' : 'semnul de deasupra se scrie ultimul'}.`;
}

/** Title and description of a letter's page (at most 60 and 155 characters). */
export function howToMeta(item: HowToItem): { title: string; description: string } {
  const sentence = howToSentence(item);
  const shown = item.kind === 'digit' ? `Cifra ${item.char}` : `Litera de tipar ${item.chars.join(' și ')}`;
  const full = `${shown}, desenată linie cu linie, în ordinea de pe fișe. ${sentence}`;
  return { title: `Cum se scrie ${nameOf(item)} — animație pentru copii`, description: full.length <= 155 ? full : sentence };
}

/** The accessible name of an animation: „Cum se scrie litera A: 3 linii”. */
export function animationLabel(ch: string, script: AnimationScript = 'print'): string {
  const what = /\d/.test(ch) ? 'cifra' : script === 'cursive' ? 'de mână litera' : 'litera';
  return `Cum se scrie ${what} ${ch}: ${liniiText(strokeCounts(ch, script).strokes)}`;
}
