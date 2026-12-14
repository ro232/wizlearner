import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { buildGroupPages } from '@/lib/worksheet/group';
import { buildNameBookPages } from '@/lib/worksheet/name-book';
import { nameSheetConfig } from '@/lib/name-sheet';
import { buildBookPages, DEFAULT_BOOK_CONFIG } from '@/lib/book/interior';
import { buildCoverPage } from '@/lib/book/cover';
import { pageToSvg } from '@/lib/glyphs/backends/svg';
import { NUMBER_MATH_TYPES as MATH_TYPES } from '@/lib/worksheet/math';
import { THEMES } from '@/lib/themes';
import { SHEET_PRESETS, presetConfig } from '@/lib/curriculum/presets';
import type { PageOps } from '@/lib/glyphs/types';
import { PRINTABLE_SAMPLES } from './printables-samples';
import { cleanReproTest, numberLimit } from '@/lib/worksheet/repro-test';
import { COMPER_ANSWER } from './din-poza-repro-fixture';
import { LIVE_ANSWER, LIVE_REPAIRS } from './din-poza-repro-live-fixture';
import { acceptItem, parseRepro } from '@/lib/din-poza/repro';

/**
 * Reference fingerprints of every kind of sheet. A change that alters how any sheet looks
 * (on purpose or not) fails here and names the sheet. To look at the difference:
 *   npm run sheets:preview   (draws all of them to ./sheets-preview)
 * If the change is wanted: npx vitest run -u, and commit the new snapshot.
 */
export const SAMPLES: Record<string, () => PageOps[]> = {};
const sheet = (name: string, patch: Partial<WorksheetConfig>) => {
  SAMPLES[name] = () => buildWorksheetPages({ ...DEFAULT_CONFIG, ...patch } as WorksheetConfig, 'full');
};
for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
  sheet(`litere-tipar-${level}`, { difficulty: level, letterMode: 'paired', selectedItems: ['Aa', 'Șș', 'Mm'], customWords: ['toamna'] });
  sheet(`litere-mana-${level}`, { difficulty: level, script: 'cursive', letterMode: 'paired', selectedItems: ['Aa', 'Gg'], customWords: ['Bogdan'] });
}
sheet('cifre', { category: 'numbers', selectedItems: ['0', '3', '7', '12'] });
// „Unde scrie copilul cifrele” (digit-squares.ts): on the squares of the math notebook, one square or two, and left-handed
sheet('cifre-o-patratica', { category: 'numbers', selectedItems: ['1', '2', '3', '7', '12'], backgroundPattern: 'patratele', digitSquares: 1 });
sheet('cifre-doua-patratele', { category: 'numbers', selectedItems: ['1', '2', '3', '7', '12'], backgroundPattern: 'patratele', digitSquares: 2 });
sheet('cifre-doua-patratele-stangaci', { category: 'numbers', selectedItems: ['1', '2', '3', '7', '12'], backgroundPattern: 'patratele', digitSquares: 2, leftHandedMode: true, difficulty: 'intermediate' });
sheet('forme', { category: 'shapes', selectedItems: ['circle', 'triangle', 'star', 'heart'] });
sheet('grafice', { category: 'prewrite', selectedItems: ['zigzag', 'waves', 'loops', 'castle'] });
sheet('jocuri', { category: 'games', selectedItems: ['find:Ș', 'count:10', 'dots:star'] });
sheet('sunete-silabe', { category: 'games', selectedItems: ['sound:A', 'first:1', 'syl:1', 'split:1'], curriculumLevel: 'CP' });
sheet('sortare', { category: 'games', selectedItems: ['sort:1', 'sort:3', 'sort:4', 'sort:5', 'odd:1', 'odd:4', 'group:1', 'group:4'], curriculumLevel: 'presc' });
sheet('orientare', { category: 'games', selectedItems: ['pos:1', 'pos:3', 'pos:5'], curriculumLevel: 'CP' });
// „Citire și scriere”: the sets of each class, the answers, the handwriting model
sheet('citire-cp', { category: 'games', selectedItems: ['read:match:1', 'read:gap:1', 'read:draw:1', 'read:copy:1'], curriculumLevel: 'CP' });
sheet('citire-1', { category: 'games', selectedItems: ['read:match:4', 'read:gap:3', 'read:draw:4', 'read:fill:1', 'read:order:1', 'read:copy:3', 'read:text:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('citire-2', { category: 'games', selectedItems: ['read:gap:5', 'read:fill:4', 'read:order:4', 'read:copy:5', 'read:text:4'], curriculumLevel: 'II', mathAnswers: true });
sheet('citire-mana', { category: 'games', selectedItems: ['read:copy:4', 'read:copy:6'], script: 'cursive', letterMode: 'paired' });
// fun preschool sheets and „Explorarea mediului”, with their answers (drawn mazes and scenes)
sheet('fun-coloreaza', { category: 'games', selectedItems: ['color:1', 'color:6', 'colsum:4'], curriculumLevel: 'presc', mathAnswers: true });
sheet('fun-labirint-diferente', { category: 'games', selectedItems: ['maze:1', 'maze:6', 'diff:2', 'diff:6'], mathAnswers: true });
sheet('fun-linii-umbre', { category: 'games', selectedItems: ['trace:3', 'trace:6', 'shadow:1', 'shadow:6'], curriculumLevel: 'presc' });
sheet('explorare-presc', { category: 'games', selectedItems: ['plant:1', 'body:1', 'home:1', 'move:1', 'baby:1', 'season:1', 'season:5', 'weather:1', 'wear:1'], curriculumLevel: 'presc', mathAnswers: true });
sheet('explorare-scoala', { category: 'games', selectedItems: ['senses:1', 'habitat:1', 'water:1', 'melt:1'], curriculumLevel: 'I', mathAnswers: true });
// the sets and kinds added later: reading, „Ascultă și răspunde” (with the adult's page), „Fișa cărții”, the environment
sheet('citire-noi-cp', { category: 'games', selectedItems: ['read:match:7', 'read:gap:12', 'read:draw:11', 'read:copy:9'], curriculumLevel: 'CP', mathAnswers: true });
sheet('citire-noi-1', { category: 'games', selectedItems: ['read:match:16', 'read:fill:7', 'read:order:11', 'read:copy:18', 'read:text:7', 'read:text:13'], curriculumLevel: 'I', mathAnswers: true });
// „Citire și scriere”, the word work (words-pages.ts): missing letters, letters and words to put in order, with their answers
sheet('cuvinte-litere-lipsa-cp', { category: 'games', selectedItems: ['miss:1', 'miss:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('cuvinte-litere-lipsa-1-2', { category: 'games', selectedItems: ['miss:3', 'miss:4', 'miss:5', 'miss:6'], curriculumLevel: 'I', mathAnswers: true });
sheet('cuvinte-ordoneaza-literele', { category: 'games', selectedItems: ['anag:1', 'anag:2', 'anag:3', 'anag:4'], curriculumLevel: 'I', mathAnswers: true });
sheet('cuvinte-alcatuieste-propozitia', { category: 'games', selectedItems: ['sent:1', 'sent:2', 'sent:3', 'sent:4'], curriculumLevel: 'I', mathAnswers: true });
sheet('cuvinte-cp-litere-mici', { category: 'games', selectedItems: ['miss:1', 'anag:1', 'sent:1'], curriculumLevel: 'CP', letterMode: 'lowercase', mathAnswers: true });
sheet('cuvinte-varianta-5', { category: 'games', selectedItems: ['miss:2', 'miss:5', 'anag:3', 'sent:2'], curriculumLevel: 'I', mathAnswers: true, variantSeed: 5 });
sheet('citire-noi-2', { category: 'games', selectedItems: ['read:gap:24', 'read:fill:16', 'read:order:12', 'read:text:14', 'read:text:20'], curriculumLevel: 'II', mathAnswers: true });
sheet('comunicare-noi', { category: 'games', selectedItems: ['story:5', 'story:12', 'sign:4', 'sign:7', 'sign:9', 'note:4', 'note:10', 'msg:4', 'msg:9'], curriculumLevel: 'II', mathAnswers: true });
sheet('asculta-si-raspunde', { category: 'games', selectedItems: ['listen:1', 'listen:7', 'listen:13', 'listen:18'], curriculumLevel: 'CP', mathAnswers: true });
sheet('fisa-cartii', { category: 'games', selectedItems: ['book:1', 'book:2', 'book:3', 'book:4', 'book:6'], curriculumLevel: 'I' });
sheet('explorare-noi-presc', { category: 'games', selectedItems: ['plant:2', 'body:2', 'senses:2', 'water:2', 'cycle:1', 'cycle:3', 'eat:2', 'alive:1', 'mat:3', 'day:1', 'space:1', 'space:2', 'obs:1', 'obs:3'], curriculumLevel: 'presc', mathAnswers: true });
sheet('explorare-noi-scoala', { category: 'games', selectedItems: ['body:3', 'habitat:3', 'weather:3', 'wear:3', 'water:4', 'melt:3', 'cover:2', 'tame:1', 'food:3', 'recycle:2', 'recycle:3', 'day:3', 'space:3', 'space:4', 'obs:2'], curriculumLevel: 'II', mathAnswers: true });
// Arte vizuale și abilități practice, Dezvoltare personală, limba engleză (subjects-pages.ts), with their answers
sheet('arte-vizuale', { category: 'games', selectedItems: ['sym:1', 'sym:3', 'model:3', 'cut:1', 'cut:2', 'lines:1', 'lines:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('dezvoltare-personala', { category: 'games', selectedItems: ['feel:1', 'feel:2', 'me:1', 'hyg:1', 'habit:1', 'job:1', 'jobuse:1', 'rules:1'], curriculumLevel: 'I', childName: 'Ioana', mathAnswers: true });
sheet('limba-engleza', { category: 'games', selectedItems: ['en:1', 'en:2', 'en:3'], curriculumLevel: 'II', mathAnswers: true });
// the sheets that fill the gaps of the programme (clr-pages.ts, mem-pages.ts), with their answers
sheet('comunicare-cp', { category: 'games', selectedItems: ['story:1', 'story:2', 'sign:1', 'note:1', 'note:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('comunicare-2', { category: 'games', selectedItems: ['sign:2', 'sign:3', 'msg:1', 'msg:2', 'msg:3'], curriculumLevel: 'II', mathAnswers: true });
sheet('comunicare-presc', { category: 'games', selectedItems: ['written:1', 'written:2'], curriculumLevel: 'presc', mathAnswers: true });
sheet('mate-termeni', { category: 'games', selectedItems: ['terms:1', 'terms:3', 'terms:5'], curriculumLevel: 'I', mathAnswers: true });
sheet('mate-numere-figuri-2', { category: 'games', selectedItems: ['place:1', 'coord:1', 'sides:1', 'solid:1'], curriculumLevel: 'II', mathAnswers: true });
sheet('mate-regularitati-sortare', { category: 'games', selectedItems: ['regular:1', 'regular:3', 'regular:4', 'sort2:1', 'sort2:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('mate-experimente', { category: 'games', selectedItems: ['plan:1', 'plan:2', 'cause:1', 'cause:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('mate-presc', { category: 'games', selectedItems: ['around:1', 'pict:1', 'pict:2', 'more:1'], curriculumLevel: 'presc', mathAnswers: true });
sheet('matematica-10', { category: 'math', selectedItems: MATH_TYPES.filter((t) => t !== 'money' && t !== 'problems'), mathRange: 10, mathAnswers: true });
sheet('matematica-100', { category: 'math', selectedItems: ['add', 'sub', 'seq'], mathRange: 100 });
sheet('matematica-31', { category: 'math', selectedItems: MATH_TYPES.filter((t) => t !== 'problems'), mathRange: 31, mathAnswers: true });
sheet('matematica-20-cu-trecere', { category: 'math', selectedItems: ['add', 'sub', 'mix', 'missing'], mathRange: 20, mathCarry: 'with', mathAnswers: true });
sheet('matematica-31-fara-trecere', { category: 'math', selectedItems: ['add', 'sub'], mathRange: 31, mathCarry: 'without' });
sheet('matematica-100-cu-trecere', { category: 'math', selectedItems: ['add', 'sub', 'mix', 'missing'], mathRange: 100, mathCarry: 'with', mathAnswers: true });
sheet('matematica-100-amestecat', { category: 'math', selectedItems: ['mix'], mathRange: 100, mathCarry: 'mixed' });
// 0–1000, clasa a II-a
sheet('matematica-1000', { category: 'math', selectedItems: ['cmp', 'add', 'sub', 'missing', 'seq', 'nbr'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II' });
sheet('matematica-1000-cu-trecere', { category: 'math', selectedItems: ['add', 'sub', 'mix', 'missing'], mathRange: 1000, mathCarry: 'with', mathAnswers: true });
for (const r of [5, 10, 20, 31, 100, 1000]) sheet(`bani-${r}`, { category: 'math', selectedItems: ['money'], mathRange: r, mathAnswers: true });
for (const r of [5, 10, 20, 31, 100, 1000]) sheet(`probleme-${r}`, { category: 'math', selectedItems: ['problems'], mathRange: r, mathAnswers: r === 10 || r === 100, curriculumLevel: r === 1000 ? 'II' : r === 20 || r === 100 ? 'I' : r === 5 ? 'presc' : 'CP' });
// the other topics: equal groups, the tables, the clock, the calendar, measuring, halves and quarters, shapes
sheet('matematica-grupe-10', { category: 'math', selectedItems: ['groups'], mathRange: 10, mathAnswers: true, curriculumLevel: 'CP' });
sheet('matematica-inmultire', { category: 'math', selectedItems: ['groups', 'mul', 'div', 'mulmiss'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II' });
sheet('matematica-tabla-7', { category: 'math', selectedItems: ['mul', 'div', 'mulmiss'], mathRange: 1000, mathTable: 7 });
// „Tabla adunării / înmulțirii” (number-tables.ts): complete, empty, partial with its answers
sheet('tabla-inmultirii-3-completa', { category: 'math', selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [3], version: 'full', missing: 5 }, curriculumLevel: 'II' });
sheet('tabla-adunarii-7-goala', { category: 'math', selectedItems: ['tables'], mathTables: { op: 'add', numbers: [7], version: 'empty', missing: 5 }, curriculumLevel: 'CP' });
sheet('tabla-inmultirii-4-6-partiala', { category: 'math', selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [4, 5, 6], version: 'partial', missing: 5 }, mathAnswers: true });
// „Semnul înmulțirii: ×” (mul-sign.ts): the table, and the multiplication sheets with their answers page (the curriculum line keeps its „·”)
sheet('tabla-inmultirii-3-completa-cruce', { category: 'math', selectedItems: ['tables'], mathTables: { op: 'mul', numbers: [3], version: 'full', missing: 5 }, curriculumLevel: 'II', mulSign: 'x' });
sheet('matematica-inmultire-cruce', { category: 'math', selectedItems: ['groups', 'mul', 'mulmiss'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II', mulSign: 'x' });
sheet('matematica-ceas-clasa-1', { category: 'math', selectedItems: ['clock', 'clockdraw'], mathRange: 100, mathClock: 'half', mathAnswers: true, curriculumLevel: 'I' });
sheet('matematica-ceas-minute', { category: 'math', selectedItems: ['clock', 'clockdraw'], mathRange: 1000, mathClock: 'five', mathAnswers: true, curriculumLevel: 'II' });
sheet('matematica-calendar', { category: 'math', selectedItems: ['week', 'months', 'calmonth'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II' });
sheet('matematica-masurari', { category: 'math', selectedItems: ['length', 'mass', 'ruler', 'units'], mathRange: 1000, mathAnswers: true, curriculumLevel: 'II' });
sheet('matematica-fractii-figuri', { category: 'math', selectedItems: ['frac', 'figures'], mathRange: 1000, mathAnswers: true });
// clasa a III-a și a IV-a: 0–10 000 and 0–1 000 000, and the Matematică sheets (m34.ts), with their answers
sheet('matematica-10000', { category: 'math', selectedItems: ['cmp', 'add', 'sub', 'missing', 'seq', 'nbr'], mathRange: 10000, mathAnswers: true, curriculumLevel: 'III' });
sheet('matematica-1000000', { category: 'math', selectedItems: ['cmp', 'mix', 'missing', 'seq', 'nbr'], mathRange: 1000000, mathCarry: 'with', mathAnswers: true, curriculumLevel: 'IV' });
sheet('mate-3-numere', { category: 'games', selectedItems: ['nr:1', 'nr:2', 'rom:1', 'rom:2', 'rot:1', 'rot:2'], curriculumLevel: 'III', mathAnswers: true });
sheet('mate-3-operatii', { category: 'games', selectedItems: ['ops:1', 'ops:2', 'inm:1', 'inm:2', 'prob:1', 'prob:2'], curriculumLevel: 'III', mathAnswers: true });
sheet('mate-3-fractii-geometrie', { category: 'games', selectedItems: ['fr:1', 'fr:2', 'per:1', 'geo:1', 'mas:1', 'mas:2', 'date:1', 'sir:1'], curriculumLevel: 'III', mathAnswers: true });
sheet('mate-4-numere', { category: 'games', selectedItems: ['nr:3', 'nr:4', 'rom:3', 'rom:4', 'rot:3', 'rot:4'], curriculumLevel: 'IV', mathAnswers: true });
sheet('mate-4-operatii', { category: 'games', selectedItems: ['ops:3', 'ops:4', 'inm:3', 'inm:4', 'prob:3', 'prob:4'], curriculumLevel: 'IV', mathAnswers: true });
sheet('mate-4-fractii-geometrie', { category: 'games', selectedItems: ['fr:3', 'fr:4', 'per:2', 'geo:2', 'mas:3', 'mas:4', 'date:2', 'sir:2'], curriculumLevel: 'IV', mathAnswers: true });
// Limba și literatura română, clasa a III-a și a IV-a (r34.ts), with their answers
sheet('romana-3-lectura', { category: 'games', selectedItems: ['lect:1', 'lect:2', 'lect:3', 'aud:1'], curriculumLevel: 'III', mathAnswers: true });
sheet('romana-3-limba', { category: 'games', selectedItems: ['parti:1', 'parti:2', 'orto:1', 'orto:2', 'punct:1', 'voc:1', 'dict:1'], curriculumLevel: 'III', mathAnswers: true });
sheet('romana-3-scriere', { category: 'games', selectedItems: ['comp:1', 'comp:2', 'func:1', 'func:2', 'carte:1'], curriculumLevel: 'III', childName: 'Ioana' });
sheet('romana-4-lectura', { category: 'games', selectedItems: ['lect:4', 'lect:5', 'lect:6', 'aud:2'], curriculumLevel: 'IV', mathAnswers: true });
sheet('romana-4-limba', { category: 'games', selectedItems: ['parti:3', 'parti:4', 'orto:3', 'orto:4', 'punct:2', 'voc:2', 'dict:2'], curriculumLevel: 'IV', mathAnswers: true });
sheet('romana-4-scriere', { category: 'games', selectedItems: ['comp:3', 'comp:4', 'func:3', 'func:4', 'carte:2'], curriculumLevel: 'IV' });
// „Pagină cu răspunsuri”: the games, and math with a class (no curriculum line on the answers)
sheet('jocuri-raspunsuri', { category: 'games', selectedItems: ['find:Ș', 'count:10', 'sound:A', 'first:1', 'syl:1', 'split:1', 'sort:1', 'sort:5', 'odd:4', 'group:1', 'pos:1', 'pos:3'], mathAnswers: true, curriculumLevel: 'CP' });
sheet('matematica-raspunsuri-clasa', { category: 'math', selectedItems: [...MATH_TYPES], mathRange: 10, mathAnswers: true, curriculumLevel: 'CP' });
// „Altă variantă” (variant.ts): another draw of the picture and logic sheets, with its answers, and of an evaluation
sheet('varianta-7-gradinita', { category: 'games', selectedItems: ['find:A', 'count:10', 'dots:star', 'sort:1', 'odd:4', 'group:1', 'pos:1', 'pos:3', 'color:2', 'maze:2', 'diff:1', 'trace:4', 'shadow:1', 'around:1', 'pict:1', 'more:1'], curriculumLevel: 'presc', mathAnswers: true, variantSeed: 7 });
sheet('varianta-12-scoala', { category: 'games', selectedItems: ['sound:M', 'first:2', 'syl:3', 'split:4', 'colsum:3', 'terms:5', 'place:2', 'coord:1', 'sides:1', 'solid:1', 'regular:1', 'regular:4', 'sort2:2'], curriculumLevel: 'II', mathAnswers: true, variantSeed: 12 });
sheet('varianta-3-evaluare', { category: 'games', selectedItems: ['count:10', 'sound:A', 'first:1', 'syl:1', 'sort:1', 'odd:1'], curriculumLevel: 'CP', evaluation: true, variantSeed: 3 });
// „Evaluare”: every class that has one
for (const p of SHEET_PRESETS.filter((x) => x.evaluation)) for (const level of p.levels ?? []) SAMPLES[`${p.id}-${level}`] = () => buildWorksheetPages(presetConfig(p, level), 'full');
sheet('caiet-alfabet-mana', { letterMode: 'paired', script: 'cursive', selectedItems: ['Aa', 'Bb', 'Șș'], pagePerItem: true, itemWords: true, fillPage: false });
sheet('optiuni', { letterMode: 'paired', selectedItems: ['Aa'], leftHandedMode: true, orientation: 'landscape', backgroundPattern: 'dictando', guideColor: 'blue', traceDensity: 'dense', customTitle: 'Fișă de lucru pentru grupa mare – săptămâna 12' });
// „Rânduri pentru fiecare”: items with their own number of rows (rowsByItem), pages added as needed
sheet('randuri-pe-element-litere', { letterMode: 'paired', selectedItems: ['Aa', 'Ăă', 'Șș'], customWords: ['casa'], repetitionsPerItem: 2, rowsByItem: { Ăă: 4, Șș: 1 } });
sheet('randuri-pe-element-grafice', { category: 'prewrite', selectedItems: ['zigzag', 'waves', 'loops'], rowsByItem: { waves: 3, loops: 5 }, fillPage: false });
// „Cuvinte de trasat”: an empty row after each word („Rând liber după cuvânt”), short words across the row („Umple rândul”)
sheet('cuvinte-rand-liber-umple-tipar', { selectedItems: ['Ș'], customWords: ['școală', 'mama', 'pisică', 'ELEFANT', 'Ana'], childName: 'Ana', wordCopyRow: true, wordFillRow: true });
sheet('cuvinte-rand-liber-mana', { script: 'cursive', letterMode: 'paired', customWords: ['mama', 'toamna', 'Bogdan'], wordCopyRow: true });
sheet('cuvinte-rand-liber-dictando', { letterMode: 'lowercase', backgroundPattern: 'dictando', customWords: ['măr', 'pară', 'prună'], wordCopyRow: true, wordFillRow: true, leftHandedMode: true });
// „Lecția literei”: a consonant in capitals, a vowel in handwriting, a group with the empty row after each word, on dictando
const lesson = (letter: number, syll: number, words: number, sentence: number) => ({ letter, syll, words, sentence });
sheet('lectia-M-mari', { selectedItems: ['M'], lesson: { counts: lesson(4, 1, 3, 2), words: ['măr', 'mamă', 'masă', 'melc', 'mare'], sentence: 'Mama are mere.' } });
sheet('lectia-A-mana', { script: 'cursive', letterMode: 'paired', selectedItems: ['Aa'], lesson: { counts: lesson(3, 1, 2, 2), words: ['ac', 'apă', 'avion', 'albină'], sentence: 'Ana are un ac.' } });
sheet('lectia-che-mici', { letterMode: 'lowercase', selectedItems: ['che'], wordCopyRow: true, lesson: { counts: lesson(3, 1, 2, 2), words: ['cheie', 'chec', 'ureche', 'ochelari'], sentence: 'Cheia e mică.' } });
// „Test scurt” after a letter (letter-test-pages.ts): capitals with the class codes, a group in small letters, handwriting with its answers page
const test = { counts: lesson(4, 1, 3, 2), test: true as const };
sheet('test-M-mari', { selectedItems: ['M'], curriculumLevel: 'CP', childName: 'Ana', lesson: test });
sheet('test-che-mici', { letterMode: 'lowercase', selectedItems: ['che'], lesson: test });
sheet('test-A-mana-raspunsuri', { script: 'cursive', letterMode: 'paired', selectedItems: ['Aa'], curriculumLevel: 'I', mathAnswers: true, lesson: test });
// „Test de antrenament EN II” (en2-pages.ts): the three tests with their barem, in three variants
sheet('en2-scris', { category: 'games', selectedItems: ['en2:scris'], curriculumLevel: 'II', mathAnswers: true });
sheet('en2-citit-varianta-3', { category: 'games', selectedItems: ['en2:citit'], curriculumLevel: 'II', variantSeed: 3, mathAnswers: true });
sheet('en2-mate-varianta-2', { category: 'games', selectedItems: ['en2:mate'], curriculumLevel: 'II', variantSeed: 2, childName: 'Ana Popescu', mathAnswers: true });
sheet('lectia-dictando', { letterMode: 'paired', selectedItems: ['Șș'], backgroundPattern: 'dictando', variantSeed: 2, lesson: { counts: lesson(2, 2, 2, 1), words: ['șal', 'școală', 'șarpe'], sentence: 'Am o șapcă.' } });
// the sheets of more-pages.ts, with their answers: „Găsește greșeala” (both modes, one letter), the problems with the children's names
// (typed names, „Săptămâna lui…”), „Pare și impare” (every kind of page), „Compară o sumă” (a sum and a number, two sums)
sheet('gaseste-greseala', { category: 'games', selectedItems: ['err:1', 'err:4', 'err:6', 'errl:u:M'], curriculumLevel: 'I', mathAnswers: true });
sheet('probleme-cu-numele-copiilor', { category: 'games', selectedItems: ['kids:1', 'kids:3', 'kids:4', 'kidw:2'], problemNames: ['Tudor', 'Dominic', 'Maria', 'Ana'], curriculumLevel: 'I', mathAnswers: true });
sheet('pare-si-impare', { category: 'games', selectedItems: ['par:1', 'par:2', 'par:4', 'par:5', 'par:7'], curriculumLevel: 'I', mathAnswers: true });
sheet('compara-o-suma', { category: 'games', selectedItems: ['cmps:1', 'cmps:3', 'cmps:4', 'cmps:5'], curriculumLevel: 'II', mathAnswers: true });
// the literacy sheets (lit-pages.ts), with their answers: „Completează textul” (the four ready texts and the teacher's own, with the
// first letters and the writing rows), „Vocalele” (every kind), „Cu ce sunet începe?” (both modes, all letters and a stage),
// „Lipește silabele” (pairs, four syllables, the cards in two and three columns and in halves)
sheet('completeaza-textul', { category: 'games', selectedItems: ['cloze:1', 'cloze:2', 'cloze:3', 'cloze:4', 'cloze:t'], curriculumLevel: 'II', mathAnswers: true, literacy: { clozeText: 'Iarna în parc\nA nins toată [noaptea]. Dimineața, parcul era [alb]. Ana și Radu au ieșit cu [sania].\nLa prânz, mama i-a chemat acasă. Aveau obrajii [roșii] de frig, dar erau [veseli].', clozeFirst: true, clozeLines: true } });
sheet('vocalele', { category: 'games', selectedItems: ['vowc:1', 'vowc:4', 'vowm:1', 'vowm:3', 'vows:1', 'vows:3', 'vown:1', 'vown:3'], curriculumLevel: 'I', mathAnswers: true });
sheet('cu-ce-sunet-incepe', { category: 'games', selectedItems: ['ini:c:all', 'ini:c:L', 'ini:w:all', 'ini:w:Ș'], curriculumLevel: 'CP', mathAnswers: true });
sheet('lipeste-silabele', { category: 'games', selectedItems: ['sjoin:1', 'sjoin:4', 'smatch:1', 'smatch:2', 'smatch:4'], curriculumLevel: 'CP', mathAnswers: true });
// „Grupuri de litere” chosen like letters
sheet('grupuri-de-litere', { letterMode: 'lowercase', selectedItems: ['ce', 'ci', 'ge', 'gi', 'che', 'chi', 'ghe', 'ghi'] });
// „Aranjarea paginii” (compose.ts): the teacher's instruction, two columns of mixed operations; adunări on the top half and
// compară numerele under them; missing letters on 3/4 of the page with writing lines under them
sheet('compusa-adunari-scaderi-2-coloane', { category: 'math', selectedItems: ['mix'], mathRange: 20, mathAnswers: true, pageLayout: { instruction: 'Calculează. Atenție la semn: unele sunt adunări, altele scăderi!', cols: 2 } });
sheet('compusa-adunari-jumatate-compara', { category: 'math', selectedItems: ['add'], mathRange: 10, mathAnswers: true, pageLayout: { share: '1/2', rest: 'other', second: 'cmp' } });
sheet('compusa-litere-lipsa-3-4-randuri', { category: 'games', selectedItems: ['miss:1'], curriculumLevel: 'CP', pageLayout: { instruction: 'Scrie litera care lipsește. Apoi scrie pe rânduri două cuvinte cu A.', share: '3/4', rest: 'lines' } });
// „Socotim cu imagini” (a set and a theme chosen by the teacher) and „Compară grupurile”, „Careul de litere” (a theme of each
// class, the week's letter), „Sudoku pentru copii” (pictures, 4 × 4, 6 × 6), with their answers (fise2-pages.ts)
sheet('socotim-cu-imagini', { category: 'games', selectedItems: ['soc:3', 'soct:pasari', 'cmpg:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('careul-de-litere', { category: 'games', selectedItems: ['careu:1', 'careu:5', 'careul:M'], curriculumLevel: 'I', mathAnswers: true });
sheet('sudoku-pentru-copii', { category: 'games', selectedItems: ['sudoku:1', 'sudoku:3', 'sudoku:6'], mathAnswers: true });
// … and the 3 × 3 sets with pictures, no boxes: fruits for grădiniță, animals for clasa pregătitoare, with their answers
sheet('sudoku-3x3-gradinita', { category: 'games', selectedItems: ['sudoku:7'], curriculumLevel: 'presc', mathAnswers: true });
sheet('sudoku-3x3-pregatitoare', { category: 'games', selectedItems: ['sudoku:8'], curriculumLevel: 'CP', mathAnswers: true });
// „Șiruri cu imagini” (siruri-pages.ts): the three sets of grădiniță and the three of clasa pregătitoare, with their answers
sheet('siruri-cu-imagini-gradinita', { category: 'games', selectedItems: ['sirimg:1', 'sirimg:2', 'sirimg:3'], curriculumLevel: 'presc', mathAnswers: true });
sheet('siruri-cu-imagini-pregatitoare', { category: 'games', selectedItems: ['sirimg:4', 'sirimg:5', 'sirimg:6'], curriculumLevel: 'CP', mathAnswers: true });
// spelling, punctuation, the alphabet and vocabulary of CP–II (orto-pages.ts), each class, with their answers
sheet('ortografie-clasa-1', { category: 'games', selectedItems: ['scr:1', 'scr:2'], curriculumLevel: 'I', mathAnswers: true });
sheet('ortografie-clasa-2', { category: 'games', selectedItems: ['scr:3', 'scr:4', 'scr:5', 'scr:6', 'scr:7', 'scr:8', 'scr:9'], curriculumLevel: 'II', mathAnswers: true });
sheet('grupuri-de-litere-clasa-1', { category: 'games', selectedItems: ['grl:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('grupuri-de-litere-clasa-2', { category: 'games', selectedItems: ['grl:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('grupuri-de-vocale-clasa-1', { category: 'games', selectedItems: ['dif:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('grupuri-de-vocale-clasa-2', { category: 'games', selectedItems: ['dif:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('alfabetul-clasa-1', { category: 'games', selectedItems: ['abc:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('alfabetul-clasa-2', { category: 'games', selectedItems: ['abc:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('vocabular-pregatitoare', { category: 'games', selectedItems: ['sens:1'], curriculumLevel: 'CP', mathAnswers: true });
sheet('vocabular-clasa-1', { category: 'games', selectedItems: ['sens:2', 'sens:3'], curriculumLevel: 'I', mathAnswers: true });
sheet('vocabular-clasa-2', { category: 'games', selectedItems: ['sens:4', 'sens:5', 'sens:6'], curriculumLevel: 'II', mathAnswers: true });
sheet('despartirea-la-capat-de-rand', { category: 'games', selectedItems: ['desp:1'], curriculumLevel: 'II', mathAnswers: true });
// the second lot of mathematics of CP–II (mate2-pages.ts): decompositions, tens and units, proofs, data, with their answers
sheet('casa-numerelor-pregatitoare', { category: 'games', selectedItems: ['casa:1', 'casa:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('casa-numerelor-clasa-1', { category: 'games', selectedItems: ['casa:3', 'casa:4'], curriculumLevel: 'I', mathAnswers: true });
sheet('descompunerea-numerelor-pregatitoare', { category: 'games', selectedItems: ['desc:1', 'desc:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('descompunerea-numerelor-clasa-1', { category: 'games', selectedItems: ['desc:3', 'desc:4'], curriculumLevel: 'I', mathAnswers: true });
sheet('zeci-si-unitati-clasa-1', { category: 'games', selectedItems: ['zu:1', 'zu:2'], curriculumLevel: 'I', mathAnswers: true });
sheet('trecerea-peste-10-pregatitoare', { category: 'games', selectedItems: ['p10:1', 'p10:2'], curriculumLevel: 'CP', mathAnswers: true });
sheet('trecerea-peste-10-clasa-1', { category: 'games', selectedItems: ['p10:3', 'p10:4', 'p10:5'], curriculumLevel: 'I', mathAnswers: true });
sheet('descompunere-pana-la-100-clasa-1', { category: 'games', selectedItems: ['dc:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('descompunere-pana-la-100-clasa-2', { category: 'games', selectedItems: ['dc:2', 'dc:3', 'dc:4'], curriculumLevel: 'II', mathAnswers: true });
sheet('proba-operatiilor-clasa-1', { category: 'games', selectedItems: ['proba:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('proba-operatiilor-clasa-2', { category: 'games', selectedItems: ['proba:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('date-tabele-clasa-1', { category: 'games', selectedItems: ['dtab:1'], curriculumLevel: 'I', mathAnswers: true });
sheet('date-diagrame-cu-bare-clasa-2', { category: 'games', selectedItems: ['dtab:2'], curriculumLevel: 'II', mathAnswers: true });
sheet('corpuri-in-jurul-nostru-pregatitoare', { category: 'games', selectedItems: ['corp:1'], curriculumLevel: 'CP', mathAnswers: true });
sheet('corpuri-in-jurul-nostru-clasa-1', { category: 'games', selectedItems: ['corp:2'], curriculumLevel: 'I', mathAnswers: true });
// the litre of clasa I (litru-pages.ts): less or more than a litre, the glasses a vessel fills, with the answers; two other variants
sheet('litrul-clasa-1', { category: 'games', selectedItems: ['litru:1', 'litru:2'], curriculumLevel: 'I', mathAnswers: true });
sheet('litrul-clasa-1-varianta-2', { category: 'games', selectedItems: ['litru:1', 'litru:2'], curriculumLevel: 'I', mathAnswers: true, variantSeed: 2 });
sheet('litrul-clasa-1-varianta-5', { category: 'games', selectedItems: ['litru:1', 'litru:2'], curriculumLevel: 'I', mathAnswers: true, variantSeed: 5 });
// the science sheets of CP–II (stiinte-pages.ts): forces, magnets, electricity, sounds, relief, health, the skeleton, with the
// answers; two other variants of each class
for (const [name, level, items] of [
  ['stiinte-pregatitoare', 'CP', ['forta:1', 'forta:2', 'elec:1', 'sunet:1', 'sanat:1']],
  ['stiinte-clasa-1', 'I', ['forta:3', 'elec:2', 'sunet:2', 'schelet:1', 'corpan:1', 'corpan:2']],
  ['stiinte-clasa-2', 'II', ['magnet:1', 'magnet:2', 'elec:3', 'elec:4', 'sunet:3', 'relief:1', 'relief:2', 'sanat:2', 'sanat:3']],
] as const) {
  sheet(name, { category: 'games', selectedItems: [...items], curriculumLevel: level, mathAnswers: true });
  for (const v of [2, 5]) sheet(`${name}-varianta-${v}`, { category: 'games', selectedItems: [...items], curriculumLevel: level, mathAnswers: true, variantSeed: v });
}
// „Fișă recapitulativă” (mix-pages.ts): the topics of „Fișă din poză” (numbers up to 10), up to 1000, Comunicare and the environment
const recap = (name: string, level: WorksheetConfig['curriculumLevel'], mixTopics: WorksheetConfig['mixTopics']) =>
  sheet(`recapitulare-${name}`, { category: 'games', selectedItems: ['mix:1'], curriculumLevel: level, mixTopics, mathAnswers: true });
recap('din-poza-10', 'I', [{ t: 'sir', range: 10 }, { t: 'vecini', range: 10 }, { t: 'interval', range: 10 }, { t: 'pare', range: 10 }, { t: 'axa', range: 10 }, { t: 'lipsa', range: 10 }]);
recap('pana-la-1000', 'II', [{ t: 'adunari', range: 1000 }, { t: 'scaderi', range: 1000 }, { t: 'zeciunitati', range: 1000 }, { t: 'compara', range: 1000 }, { t: 'ordoneaza', range: 1000 }, { t: 'probleme', range: 1000 }]);
recap('comunicare-mediu', 'CP', [{ t: 'sunetinitial', letter: 'M' }, { t: 'silabe' }, { t: 'litera', letter: 'M' }, { t: 'propozitie' }, { t: 'anotimpuri' }, { t: 'plante' }]);
recap('pana-la-100', 'I', [{ t: 'descompunere', range: 20 }, { t: 'zeciunitati', range: 100 }, { t: 'sir', range: 100 }, { t: 'axa', range: 100 }, { t: 'probleme', range: 100 }, { t: 'sunetfinal' }]);
sheet('recapitulare-mediu-varianta-3', { category: 'games', selectedItems: ['mix:1'], curriculumLevel: 'I', mathAnswers: true, variantSeed: 3, mixTopics: [{ t: 'animale' }, { t: 'vietuitoare' }, { t: 'sunetinitial' }, { t: 'compara', range: 20 }, { t: 'probleme', range: 20 }] });
// „Test asemănător” (test-pages.ts): the photographed contest test of clasa I (story, numbers up to 100), a test of Comunicare
// and the environment without a story, one up to 1000 and a story written for the photo (config.testText)
const grila = (name: string, patch: Partial<WorksheetConfig>) => sheet(`test-grila-${name}`, { category: 'games', selectedItems: ['mix:1'], mathAnswers: true, mixFormat: 'test', ...patch });
grila('clasa-1-100', { curriculumLevel: 'I', mixTopics: [{ t: 'lipsa', range: 100 }, { t: 'probleme', range: 100 }, { t: 'sir', range: 100 }, { t: 'compara', range: 100 }] });
grila('clasa-1-varianta-4', { curriculumLevel: 'I', variantSeed: 4, mixTopics: [{ t: 'lipsa', range: 100 }, { t: 'probleme', range: 100 }, { t: 'sir', range: 100 }, { t: 'compara', range: 100 }] });
grila('comunicare-mediu', { curriculumLevel: 'I', mixStory: false, mixTopics: [{ t: 'sunetinitial', letter: 'M' }, { t: 'silabe' }, { t: 'litera', letter: 'M' }, { t: 'propozitie' }, { t: 'anotimpuri' }, { t: 'plante' }] });
grila('opt-teme-din-doua-poze', { curriculumLevel: 'I', mixTopics: [{ t: 'interval', range: 31 }, { t: 'adunari', range: 31 }, { t: 'scaderi', range: 31 }, { t: 'compara', range: 31 }, { t: 'pare', range: 31 }, { t: 'ordoneaza', range: 31 }, { t: 'propozitie' }, { t: 'silabe' }] });
grila('pana-la-1000', { curriculumLevel: 'II', mixTopics: [{ t: 'adunari', range: 1000 }, { t: 'scaderi', range: 1000 }, { t: 'zeciunitati', range: 1000 }, { t: 'ordoneaza', range: 1000 }, { t: 'vecini', range: 1000 }, { t: 'pare', range: 1000 }] });
grila('poveste-din-poza', {
  curriculumLevel: 'I', mixTopics: [{ t: 'sir', range: 31 }, { t: 'probleme', range: 31 }, { t: 'compara', range: 31 }, { t: 'vecini', range: 31 }],
  testText: { title: 'Ariciul și merele', text: 'Ariciul Tic se plimbă prin livadă într-o dimineață de toamnă. Sub un măr găsește 12 mere roșii. Lângă gard mai găsește 7 mere galbene. Le duce pe toate acasă, în culcușul lui de frunze.', question: 'Câte mere a găsit Tic în total?', a: 12, b: 7, op: '+' },
});
// „Test reprodus” (repro-test.ts): the model's test after the ComPer test of clasa I (mocked: din-poza-repro-fixture.ts),
// checked by our code — „Matematică”, numbers up to ~31 as on the photo, Standard 5p, Excelență 10p, four answers,
// 100 points, an equality with drawings
const COMPER_TEST = cleanReproTest({ ...COMPER_ANSWER, seed: 20261214 });
grila('reprodus-comper-clasa-1', { curriculumLevel: 'I', mixTopics: [{ t: 'vecini', range: 100 }], reproTest: COMPER_TEST! });
grila('reprodus-comper-varianta-2', { curriculumLevel: 'I', mixTopics: [{ t: 'vecini', range: 100 }], reproTest: COMPER_TEST!, variantSeed: 2 });
// the live ComPer page (items 9–18) after the repair: 9 of its 10 requirements, 50 points, said under the PUNCTAJ
const LIVE = (() => {
  const p = parseRepro(JSON.stringify(LIVE_ANSWER), 'I', 20261215);
  const t = p.test!;
  const fixed = [4, 6].map((i) => acceptItem({ ...(LIVE_REPAIRS[i] as object), section: 0, points: 5 }, t, p.source, numberLimit(t))).flatMap((c, k) => ('item' in c ? [{ ...c.item, sourceIndex: [4, 6][k] }] : []));
  return { ...t, repaired: fixed.length, items: [...t.items, ...fixed].sort((a, b) => a.sourceIndex! - b.sourceIndex!) };
})();
grila('reprodus-comper-live-reparat', { curriculumLevel: 'I', mixTopics: [{ t: 'vecini', range: 31 }], reproTest: LIVE });
// „Imaginile: Contur de colorat” (hints/picture-style.ts): every picture as an outline to colour in, the credit at the foot of
// the pages; the road signs, the colours in English and the coloured beads stay in colour; the help of the sudoku, of
// „Șiruri cu imagini” and the daisy of the differences say what fits an uncoloured picture
const contur = (name: string, patch: Partial<WorksheetConfig>) => sheet(`contur-${name}`, { ...patch, pictureStyle: 'outline' });
// the pictures beside the letters are asked for here („Imagini lângă litere”): the sample is of their outline
contur('litere-cu-imagini', { letterMode: 'paired', selectedItems: ['Aa', 'Mm', 'Șș'], customWords: ['casa'], showLetterIcons: true });
contur('sunete-silabe', { category: 'games', selectedItems: ['sound:A', 'first:1', 'syl:1', 'split:1'], curriculumLevel: 'CP', mathAnswers: true });
contur('citire-cp', { category: 'games', selectedItems: ['read:match:1', 'read:gap:1', 'read:draw:1', 'read:copy:1'], curriculumLevel: 'CP', mathAnswers: true });
contur('jocuri-gradinita', { category: 'games', selectedItems: ['count:10', 'sort:1', 'odd:4', 'pos:1', 'diff:1', 'trace:3', 'shadow:1', 'maze:1'], curriculumLevel: 'presc', mathAnswers: true });
contur('siruri-cu-imagini', { category: 'games', selectedItems: ['sirimg:1', 'sirimg:2', 'sirimg:3', 'sirimg:4'], curriculumLevel: 'presc', mathAnswers: true });
contur('socotim-cu-imagini', { category: 'games', selectedItems: ['soc:3', 'soct:pasari', 'cmpg:2'], curriculumLevel: 'CP', mathAnswers: true });
contur('sudoku-3x3', { category: 'games', selectedItems: ['sudoku:7', 'sudoku:8'], curriculumLevel: 'presc', mathAnswers: true });
contur('cartonase-silabe', { category: 'games', selectedItems: ['ini:c:all', 'smatch:1', 'sjoin:1'], curriculumLevel: 'CP', mathAnswers: true });
contur('culori-semne-regularitati', { category: 'games', selectedItems: ['regular:1', 'sign:1', 'en:2'], curriculumLevel: 'I', mathAnswers: true });
contur('matematica-10', { category: 'math', selectedItems: ['addpic', 'groups', 'problems', 'money'], mathRange: 10, mathAnswers: true, curriculumLevel: 'CP' });
contur('explorare-arte', { category: 'games', selectedItems: ['plant:1', 'season:1', 'senses:1', 'feel:1', 'hyg:1'], curriculumLevel: 'presc', mathAnswers: true });
contur('evaluare', { category: 'games', selectedItems: ['count:10', 'sound:A', 'first:1', 'syl:1', 'sort:1', 'odd:1'], curriculumLevel: 'CP', evaluation: true });
// „Chenar decorativ” (page-decor.ts): every border on a reading sheet with pictures (its answers page stays plain), and a
// math sheet, a tracing sheet, a test, an outline sheet and a landscape notebook page with one border each
const CHENAR_CITIRE: Partial<WorksheetConfig> = { category: 'games', selectedItems: ['read:match:4', 'read:gap:3', 'read:draw:4'], curriculumLevel: 'I', mathAnswers: true };
for (const d of ['iarna', 'toamna', 'primavara', 'vara', 'animale', 'scoala'] as const) sheet(`chenar-${d}-citire`, { ...CHENAR_CITIRE, pageDecor: d });
sheet('chenar-iarna-matematica', { category: 'math', selectedItems: ['add', 'sub', 'cmp', 'missing'], mathRange: 20, mathAnswers: true, curriculumLevel: 'I', pageDecor: 'iarna' });
sheet('chenar-scoala-scris', { letterMode: 'paired', selectedItems: ['Aa', 'Șș', 'Mm'], customWords: ['toamna'], pageDecor: 'scoala' });
sheet('chenar-animale-test', { selectedItems: ['M'], curriculumLevel: 'CP', childName: 'Ana', lesson: test, pageDecor: 'animale' });
sheet('chenar-toamna-evaluare', { category: 'games', selectedItems: ['count:10', 'sound:A', 'first:1', 'syl:1', 'sort:1', 'odd:1'], curriculumLevel: 'CP', evaluation: true, pageDecor: 'toamna' });
sheet('chenar-primavara-contur', { category: 'games', selectedItems: ['count:10', 'sort:1', 'odd:4', 'pos:1'], curriculumLevel: 'presc', mathAnswers: true, pictureStyle: 'outline', pageDecor: 'primavara' });
sheet('chenar-vara-dictando-orizontal', { letterMode: 'paired', selectedItems: ['Aa'], orientation: 'landscape', backgroundPattern: 'dictando', pageDecor: 'vara' });
// „Colorează” (desen-pages.ts): our own drawings, one, two and four on the page; names in capitals (grădiniță, CP), in small
// letters (clasa I) or none; another variant; a border around one
sheet('colorez-1-ferma-gradinita', { category: 'games', selectedItems: ['desen1:ferma'], curriculumLevel: 'presc' });
sheet('colorez-2-fructe-legume-cp', { category: 'games', selectedItems: ['desen2:fructe_legume'], curriculumLevel: 'CP' });
sheet('colorez-4-transport-gradinita', { category: 'games', selectedItems: ['desen4:transport'], curriculumLevel: 'presc' });
sheet('colorez-4-casa-animale-clasa-1', { category: 'games', selectedItems: ['desen4:casa_animale'], curriculumLevel: 'I' });
sheet('colorez-4-haine-cp-fara-nume-varianta-3', { category: 'games', selectedItems: ['desen4:haine'], curriculumLevel: 'CP', coloringNames: false, variantSeed: 3 });
sheet('colorez-1-vreme-cp-chenar', { category: 'games', selectedItems: ['desen1:vreme', 'desen2:igiena'], curriculumLevel: 'CP', pageDecor: 'vara' });
sheet('colorez-4-meserii-gradinita', { category: 'games', selectedItems: ['desen4:meserii'], curriculumLevel: 'presc' });
sheet('colorez-4-circulatie-cp', { category: 'games', selectedItems: ['desen4:circulatie'], curriculumLevel: 'CP' });
SAMPLES['grupa'] = () => buildGroupPages({ names: ['Ana', 'Ștefan'], themeId: THEMES[0].id, letters: ['M'], letterMode: 'uppercase', difficulty: 'beginner', withFindPages: true }).pages;
SAMPLES['caiet-nume'] = () => buildNameBookPages('Ioana', 'print');
// the name sheet of /nume and of the home page's demo: the name once in the header („Nume: Maria”), then traced
SAMPLES['fisa-nume'] = () => buildWorksheetPages(nameSheetConfig({ name: 'Maria', mode: 'paired', script: 'print', withLetters: true }), 'full');
SAMPLES['caiet-kdp'] = () => buildBookPages(DEFAULT_BOOK_CONFIG).filter((_, i) => i % 7 === 0);
SAMPLES['coperta-kdp-mana'] = () => [buildCoverPage({ ...DEFAULT_BOOK_CONFIG, script: 'cursive' }, 60) as PageOps];
// „Planșe pentru clasă”: posters, cards, tokens, diplomas, the timetable and „Ziua de azi”
Object.assign(SAMPLES, PRINTABLE_SAMPLES);

const fingerprint = (p: PageOps) => createHash('sha256').update(pageToSvg(p)).digest('hex').slice(0, 16);

describe('how every kind of sheet looks', () => {
  for (const [name, build] of Object.entries(SAMPLES)) {
    it(name, () => {
      expect(build().map(fingerprint)).toMatchSnapshot();
    });
  }
});
