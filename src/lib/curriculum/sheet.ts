/**
 * Which curriculum competences a sheet practises, for the class the teacher picks.
 *
 * The mapping is deliberately conservative: a sheet gets a code only when the official text
 * of the competence plainly describes what the child does on it. When nothing fits (print
 * letters in clasa a II-a, numbers beyond 0–31 in clasa pregătitoare…) the sheet gets no
 * label at all rather than a loose one — a wrong code on a teacher's sheet is worse than none.
 */
import type { WorksheetConfig } from '@/types';
import { findCompetence, type CompetenceRef, type Level, type ProgrammeId } from './index';
import { readingSetLevel } from '@/lib/worksheet/reading';
import { isM34Item, m34SetLevel } from '@/lib/worksheet/m34';
import { isR34Item, r34SetLevel } from '@/lib/worksheet/r34';
import { BOOK_LEVELS, LISTEN_LEVELS, SIGN_SET_LEVELS } from '@/lib/worksheet/clr';
import { testPictureMode } from '@/lib/worksheet/letter-test';
import { litItems, litKindOf, litSetLevel, type LitKind, type LitLevel } from '@/lib/worksheet/lit-sets';
import { ortItems, ortSetLevel } from '@/lib/worksheet/orto-sets';
import { m2Items, m2SetLevel } from '@/lib/worksheet/mate2-sets';
import { litruItems } from '@/lib/worksheet/litru-sets';
import { stiItems, stiSetLevel } from '@/lib/worksheet/stiinte-sets';
import { cls1Items, cls1KindOf } from '@/lib/worksheet/cls1-sets';
import { cls1bItems, cls1bKindOf } from '@/lib/worksheet/cls1b-sets';
import { cls2Items, cls2KindOf } from '@/lib/worksheet/cls2-sets';
import { m4Items, m4SetLevel } from '@/lib/worksheet/mate4-sets';
import { m5Items, m5KindOf, m5SetLevel } from '@/lib/worksheet/mate5-sets';
import { rebusItems, rebusKindOf, rebusSetOf } from '@/lib/worksheet/rebus-sets';
import { P6_CLR, p6Items, p6KindOf, p6SetLevel } from '@/lib/worksheet/p6-sets';
import { isMixItem } from '@/lib/worksheet/mix-sets';

/** The class picked in the generator. "presc" = grădiniță. */
export type SchoolLevel = 'presc' | 'CP' | 'I' | 'II' | 'III' | 'IV';

export const SCHOOL_LEVELS: { id: SchoolLevel; label: string }[] = [
  { id: 'presc', label: 'Grădiniță' },
  { id: 'CP', label: 'Clasa pregătitoare' },
  { id: 'I', label: 'Clasa I' },
  { id: 'II', label: 'Clasa a II-a' },
  { id: 'III', label: 'Clasa a III-a' },
  { id: 'IV', label: 'Clasa a IV-a' },
];

/** Whether a value is one of the classes above (for settings that come from outside: storage, links, tokens). */
export function isSchoolLevel(v: unknown): v is SchoolLevel {
  return v === 'presc' || v === 'CP' || v === 'I' || v === 'II' || v === 'III' || v === 'IV';
}

const CLR = 'clr-p-ii' as const;
const MEM = 'mem-p-ii' as const;
const AVAP = 'avap-p-ii' as const;
const DP = 'dp-p-ii' as const;
const LM = 'lm-p-ii' as const;
const LLR = 'llr-iii-iv' as const;
const MATE = 'mate-iii-iv' as const;

function school(programme: ProgrammeId, level: Exclude<SchoolLevel, 'presc'>, code: string): CompetenceRef {
  return { programme, level, code };
}
/** A behaviour of the preschool curriculum: domains D and E, and since lot 7 A, B, C (the sheets opened to grădiniță). */
function presc(domain: 'A' | 'B' | 'C' | 'D' | 'E', code: string): CompetenceRef {
  return { programme: 'et-presc', level: '3-6', domain, code };
}

type Rule = Partial<Record<SchoolLevel, CompetenceRef | CompetenceRef[] | null>>;

/** Tracing letters, words and names. */
function lettersRule(config: WorksheetConfig, level: SchoolLevel): CompetenceRef | null {
  const cursive = config.script === 'cursive' || config.fontStyle === 'cursive';
  if (level === 'presc') return cursive ? null : presc('D', '3.4');
  // CP traces print letters („Desenarea literelor de tipar”); handwriting letters start in clasa I
  if (level === 'CP') return cursive ? null : school(CLR, 'CP', '4.1'); // „Trasarea elementelor grafice și a contururilor literelor”
  if (level === 'I') return cursive ? school(CLR, 'I', '4.1') : null; // „Scrierea literelor de mână”
  // clasa a II-a: „Scrierea unor mesaje” — a traced word or name is not a message, so no code
  return null;
}

/**
 * „Test scurt” after a letter (letter-test-pages.ts): the pictures, the reading and the writing each with their code.
 * CP: 1.3 „Identificarea sunetului inițial și/ sau final dintr-un cuvânt…” only when the pictures are of names that start
 * with the letter (a letter heard inside the word, a group, written words are not the initial sound); 3.1 „Recunoașterea
 * unor cuvinte uzuale … scrise cu litere mari și mici de tipar” (the word read aloud); 4.1 „Trasarea elementelor grafice și
 * a contururilor literelor” (the letter written alone, the syllables and the word copied). Handwriting is not in the CP
 * programme: no code. Clasa I: 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite cu claritate” (any
 * picture task but the written words); 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu litere de tipar sau de
 * mână”; 4.1 „Scrierea literelor de mână” only in handwriting. Grădiniță and clasa a II-a: as a letter sheet (lettersRule).
 */
function letterTestRule(config: WorksheetConfig, level: SchoolLevel): CompetenceRef[] | null {
  const cursive = config.script === 'cursive' || config.fontStyle === 'cursive';
  const mode = config.selectedItems[0] ? testPictureMode(config.selectedItems[0]) : null;
  if (level === 'CP') return cursive ? [] : [...(mode === 'start' ? [school(CLR, 'CP', '1.3')] : []), school(CLR, 'CP', '3.1'), school(CLR, 'CP', '4.1')];
  if (level === 'I') return [...(mode && mode !== 'words' ? [school(CLR, 'I', '1.3')] : []), school(CLR, 'I', '3.1'), ...(cursive ? [school(CLR, 'I', '4.1')] : [])];
  return null;
}

const RULES: Record<string, Rule> = {
  // digits 0–9 are below clasa a II-a („numerelor până la 1000”)
  numbers: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.1'), I: school(MEM, 'I', '1.1') },
  // E 2.2 „…informații despre mărime, formă…”; CP/I 2.2 name only pătrat, triunghi, dreptunghi, cerc (see BASIC_SHAPES)
  shapes: { presc: presc('E', '2.2'), CP: school(MEM, 'CP', '2.2'), I: school(MEM, 'I', '2.2') },
  prewrite: { presc: presc('D', '3.4'), CP: school(CLR, 'CP', '4.1') },
  // math exercises
  // the signs <, >, = belong to school (MEM I 1.6), not to preschool
  // Clasa a III-a / a IV-a (Matematică, mate-iii-iv), in 0–10 000 / 0–1 000 000 (NUMBER_LIMIT):
  // III 2.2 „Compararea numerelor naturale în concentrul 0 – 10 000, respectiv a fracțiilor…”, IV 2.2 „Compararea numerelor
  // naturale în concentrul 0 – 1000 000, respectiv a fracțiilor…”; III 2.4 „Efectuarea de adunări și scăderi de numere
  // naturale în concentrul 0 - 10 000 sau cu fracții cu același numitor”, IV 2.4 „… în concentrul 0 - 1 000 000 sau cu numere
  // fracționare” (the missing number too: contents „număr necunoscut: aflare prin diverse metode”); III 2.3 / IV 2.3
  // „Ordonarea numerelor naturale în concentrul 0 – 10 000 / 0 – 1 000 000…” for the sequences and the neighbours.
  cmp: { CP: school(MEM, 'CP', '1.2'), I: school(MEM, 'I', '1.2'), II: school(MEM, 'II', '1.2'), III: school(MATE, 'III', '2.2'), IV: school(MATE, 'IV', '2.2') },
  add: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4'), II: school(MEM, 'II', '1.4'), III: school(MATE, 'III', '2.4'), IV: school(MATE, 'IV', '2.4') },
  sub: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4'), II: school(MEM, 'II', '1.4'), III: school(MATE, 'III', '2.4'), IV: school(MATE, 'IV', '2.4') },
  mix: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4'), II: school(MEM, 'II', '1.4'), III: school(MATE, 'III', '2.4'), IV: school(MATE, 'IV', '2.4') },
  // three terms (5 + 3 − 2): the same competence as the other additions and subtractions, CP–II (drawn at most in 0–1000)
  three: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4'), II: school(MEM, 'II', '1.4') },
  addpic: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4') },
  missing: { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4'), II: school(MEM, 'II', '1.4'), III: school(MATE, 'III', '2.4'), IV: school(MATE, 'IV', '2.4') },
  seq: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.3'), I: school(MEM, 'I', '1.3'), II: school(MEM, 'II', '1.3'), III: school(MATE, 'III', '2.3'), IV: school(MATE, 'IV', '2.3') },
  nbr: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.3'), I: school(MEM, 'I', '1.3'), II: school(MEM, 'II', '1.3'), III: school(MATE, 'III', '2.3'), IV: school(MATE, 'IV', '2.3') },
  // „Bani”: count, compare, pay, exchange notes of 1, 5, 10 (and 50; 100, 200, 500 in 0–1000) lei.
  // CP 6.3 „Realizarea unor schimburi echivalente valoric folosind reprezentări neconvenționale în
  // probleme-joc simple de tip venituri-cheltuieli, cu numere din concentrul 0-31” (contents: „Leul
  // (bancnotele de 1 leu, 5 lei, 10 lei)”); I 6.3 the same „…cu numere din concentrul 0-100”.
  // II 6.3 „Realizarea unor schimburi echivalente valoric prin reprezentări convenționale standard și
  // nonstandard și prin utilizarea banilor în probleme-joc simple de tip venituri-cheltuieli, cu numere
  // din concentrul 0-1000” (contents: „Leul: bancnote de 200 de lei, 500 de lei”): only the 0–1000
  // sheet, which draws those notes (see MONEY_II); euro is not drawn.
  money: { CP: school(MEM, 'CP', '6.3'), I: school(MEM, 'I', '6.3'), II: school(MEM, 'II', '6.3') },
  // „Probleme cu imagini” (problems.ts): one operation, two from 0–100 up (a ± b ± c).
  // CP 5.2 „Rezolvarea de probleme în care intervin operații de adunare sau scădere cu 1-5 unități în
  // concentrul 0-31, cu ajutorul obiectelor” (up to 0–31 the second number is always 1–5; 0–20 and
  // 0–100 are not, see CP_OPERATIONS); I 5.2 „Rezolvarea de probleme simple în care intervin operații
  // de adunare sau scădere în concentrul 0-100, cu sprijin în obiecte, imagini sau reprezentări
  // schematice”; II 5.2 „Rezolvarea de probleme de tipul a±b=x; a±b±c=x în concentrul 0-1000; …”.
  // Preschool: no behaviour of domain E is about solving word problems (E.2.5 is sorting data): no code.
  problems: { CP: school(MEM, 'CP', '5.2'), I: school(MEM, 'I', '5.2'), II: school(MEM, 'II', '5.2') },
  // games
  // finding a letter is not phonetic (D 3.2): it is an element of writing (D 3.4)
  find: { presc: presc('D', '3.4') },
  count: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.1') },
  // the dot pictures go past 10 dots: beyond preschool counting
  dots: { CP: school(MEM, 'CP', '1.3') },
  // „Sunete și silabe” (phonology-pages.ts): the child names the picture and listens to it.
  // D 3.2 „Discriminează/diferențiează fonetic cuvinte, silabe, sunete și asociază sunete cu litere”;
  // CLR CP 1.3 „Identificarea sunetului inițial și/ sau final dintr-un cuvânt, a silabelor și a cuvintelor
  // din propoziții rostite clar și rar”; CLR I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri
  // rostite cu claritate”. Not CP 4.1: tracing a syllable is not „trasarea elementelor grafice” as such.
  sound: { presc: presc('D', '3.2'), CP: school(CLR, 'CP', '1.3'), I: school(CLR, 'I', '1.3') },
  first: { presc: presc('D', '3.2'), CP: school(CLR, 'CP', '1.3'), I: school(CLR, 'I', '1.3') },
  syl: { presc: presc('D', '3.2'), CP: school(CLR, 'CP', '1.3'), I: school(CLR, 'I', '1.3') },
  // writing the syllables is school work, not preschool
  split: { CP: school(CLR, 'CP', '1.3'), I: school(CLR, 'I', '1.3') },
  // Sorting, grouping, orientation (sorting-pages.ts).
  // E 2.4 „Efectuează operații de seriere, grupare, clasificare, măsurare a obiectelor”; MEM CP 5.1
  // „Sortarea/clasificarea unor obiecte/ materiale etc., pe baza unui criteriu dat” (the group boxes give
  // the criterion). Not I 5.1 („…pe baza a două criterii”): every sheet sorts by one criterion.
  sort: { presc: presc('E', '2.4'), CP: school(MEM, 'CP', '5.1') },
  // the odd one out is classifying (E 2.4), but the criterion is not given: not CP 5.1 „…criteriu dat”
  odd: { presc: presc('E', '2.4') },
  // counting each kind (E 2.1, CP 1.1 „Recunoașterea și scrierea numerelor în concentrul 0-31”) after
  // grouping the pictures by kind (E 2.4, CP 5.1); counts of 2–8 are below clasa I / a II-a
  group: { presc: [presc('E', '2.1'), presc('E', '2.4')], CP: [school(MEM, 'CP', '1.1'), school(MEM, 'CP', '5.1')] },
  // MEM 2.1 CP „Orientarea și mișcarea în spațiu în raport cu repere/direcții precizate, folosind sintagme de
  // tipul: în, pe, deasupra, dedesubt, lângă, în fața, în spatele, sus, jos, stânga, dreapta…”, I „…în raport
  // cu repere/direcții date…”. Not II 2.1 (coordinates in a reference system). Grădiniță (lot 7, presc-open.ts): E 3.1
  // „Evidențiează caracteristicile unor obiecte localizate în spațiul înconjurător” (where each object is: on, under, in,
  // above, left of the table). Not A 2.2 „Se orientează în spațiu pe baza simțurilor” (the senses, not a worksheet).
  // pos:7, the simpler scene of grădiniță: only there.
  pos: { presc: presc('E', '3.1'), CP: school(MEM, 'CP', '2.1'), I: school(MEM, 'I', '2.1') },
  'pos:7': { presc: presc('E', '3.1') },
  // „Citire și scriere” (reading-pages.ts): the key is "read:<kind>:<class of the set>" (see ruleKeys), so a
  // set prints a code only in the class it is written for (a clasa I text gets nothing in clasa a II-a).
  // CP 3.1 „Recunoașterea unor cuvinte uzuale, din universul apropiat, scrise cu litere mari și mici de tipar”
  // (contents: „Citirea cuvintelor pe etichete asociate unor imagini sau obiecte”); I 3.1 „Citirea unor
  // cuvinte și propoziții scurte, scrise cu litere de tipar sau de mână”.
  'read:match:CP': { CP: school(CLR, 'CP', '3.1') },
  'read:match:I': { I: school(CLR, 'I', '3.1') },
  'read:draw:CP': { CP: school(CLR, 'CP', '3.1') },
  'read:draw:I': { I: school(CLR, 'I', '3.1') },
  'read:fill:I': { I: school(CLR, 'I', '3.1') },
  // the missing letter: the child names the picture and finds the sound, as on „Primul sunet”. CP 1.3
  // „Identificarea sunetului inițial și/ sau final dintr-un cuvânt…” (the CP sets leave out only the first
  // or the last letter); I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite cu claritate”;
  // II 1.3 „Identificarea sunetelor și silabelor în cuvinte și a cuvintelor în enunțuri rostite cu claritate”.
  'read:gap:CP': { CP: school(CLR, 'CP', '1.3') },
  'read:gap:I': { I: school(CLR, 'I', '1.3') },
  'read:gap:II': { II: school(CLR, 'II', '1.3') },
  // the sentence put in order and written on the row: I 4.2 „Redactarea unor mesaje scurte, formate din
  // cuvinte scrise cu litere de mână…”; II 4.2 „Redactarea unor mesaje simple, cu respectarea convențiilor de
  // bază” (the capital at the start and the full stop the sheet asks for)
  'read:order:I': { I: school(CLR, 'I', '4.2') },
  'read:order:II': { II: school(CLR, 'II', '4.2') },
  // copying: CP 4.1 „Trasarea elementelor grafice și a contururilor literelor…” (print letters, contents
  // „Desenarea literelor de tipar”); I 4.1 „Scrierea literelor de mână” (the sentences are written in
  // handwriting on the tip I ruling); II 4.1 „Scrierea unor mesaje, în diverse contexte de comunicare”
  // (contents: „Copieri (texte de maxim 50 de cuvinte)”, „Transcrieri…”)
  'read:copy:CP': { CP: school(CLR, 'CP', '4.1') },
  'read:copy:I': { I: school(CLR, 'I', '4.1') },
  'read:copy:II': { II: school(CLR, 'II', '4.1') },
  // a short text and questions on it: I 3.2 „Identificarea mesajului unui scurt text care prezintă întâmplări,
  // fenomene, evenimente familiare”; II 3.2 „Identificarea mesajului unui text în care se relatează
  // întâmplări, fenomene din universul cunoscut”. Sentences to complete in clasa a II-a get no code: II 3.1
  // „Citirea unor mesaje scrise, întâlnite în mediul cunoscut” is about the messages around the child.
  'read:text:I': { I: school(CLR, 'I', '3.2') },
  'read:text:II': { II: school(CLR, 'II', '3.2') },
  // the word work (words-pages.ts), "kind:n" per set: each set prints its code only in the class it is written for.
  // Missing letters: in CP the word read under its picture and completed, CP 3.1 „Recunoașterea unor cuvinte uzuale,
  // din universul apropiat, scrise cu litere mari și mici de tipar” (not CP 1.3: the gaps are not only the first or
  // the last sound); I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite cu claritate”; II 1.3
  // „Identificarea sunetelor și silabelor în cuvinte…”.
  'miss:1': { CP: school(CLR, 'CP', '3.1') },
  'miss:2': { CP: school(CLR, 'CP', '3.1') },
  'miss:3': { I: school(CLR, 'I', '1.3') },
  'miss:4': { I: school(CLR, 'I', '1.3') },
  'miss:5': { I: school(CLR, 'I', '1.3') },
  'miss:6': { II: school(CLR, 'II', '1.3') },
  // the letters of a word put in order: the same — CP 3.1 (the word recognised from its letters and its picture),
  // I 1.3 and II 1.3 (the sounds of the word, in their order)
  'anag:1': { CP: school(CLR, 'CP', '3.1') },
  'anag:2': { I: school(CLR, 'I', '1.3') },
  'anag:3': { I: school(CLR, 'I', '1.3') },
  'anag:4': { II: school(CLR, 'II', '1.3') },
  // the sentence put in order and written with its capital and full stop, as „Ordonează cuvintele”: CP 4.2
  // „Redactarea unor mesaje simple, în contexte uzuale de comunicare” (in print, so not I 4.2), I 4.2 „Redactarea
  // unor mesaje scurte, formate din cuvinte scrise cu litere de mână…”, II 4.2 „…cu respectarea convențiilor de bază”
  'sent:1': { CP: school(CLR, 'CP', '4.2') },
  'sent:2': { I: school(CLR, 'I', '4.2') },
  'sent:3': { I: school(CLR, 'I', '4.2') },
  'sent:4': { II: school(CLR, 'II', '4.2') },
  // „Găsește greșeala” (more-pages.ts, spot-error.ts): the word read letter by letter, the wrong letter found, the word written
  // right on the row. CP 3.1 „Recunoașterea unor cuvinte uzuale, din universul apropiat, scrise cu litere mari și mici de tipar”;
  // I 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu litere de tipar sau de mână” and 4.1 „Scrierea literelor de mână”
  // (the word rewritten in handwriting); II 4.1 „Scrierea unor mesaje, în diverse contexte de comunicare” (contents: „Scrierea
  // corectă a cuvintelor”). „O literă” (errl) follows the sheet's class.
  'err:1': { CP: school(CLR, 'CP', '3.1') },
  'err:2': { CP: school(CLR, 'CP', '3.1') },
  'err:3': { I: [school(CLR, 'I', '3.1'), school(CLR, 'I', '4.1')] },
  'err:4': { I: [school(CLR, 'I', '3.1'), school(CLR, 'I', '4.1')] },
  'err:5': { II: school(CLR, 'II', '4.1') },
  'err:6': { II: school(CLR, 'II', '4.1') },
  errl: { CP: school(CLR, 'CP', '3.1'), I: [school(CLR, 'I', '3.1'), school(CLR, 'I', '4.1')], II: school(CLR, 'II', '4.1') },
  // „Probleme cu numele copiilor”, „Săptămâna lui…” (name-problems.ts): 5.2 in each class, as „Probleme cu imagini” —
  // CP adds or takes away 2–5 in 0–10 („…cu 1-5 unități în concentrul 0-31”), I 0–20 / 0–100, II a ± b and a · b, a : b in 0–100
  'kids:1': { CP: school(MEM, 'CP', '5.2') },
  'kids:2': { I: school(MEM, 'I', '5.2') },
  'kids:3': { I: school(MEM, 'I', '5.2') },
  'kids:4': { II: school(MEM, 'II', '5.2') },
  'kidw:1': { CP: school(MEM, 'CP', '5.2') },
  'kidw:2': { I: school(MEM, 'I', '5.2') },
  'kidw:3': { I: school(MEM, 'I', '5.2') },
  'kidw:4': { II: school(MEM, 'II', '5.2') },
  // „Pare și impare” (parity.ts): the pairs of clasa pregătitoare are counting two by two with objects, CP 1.5 „Efectuarea de adunări
  // repetate/ scăderi repetate prin numărare și reprezentări obiectuale în concentrul 0-31”; the even and odd numbers of clasa I and
  // a II-a go with the order of the numbers, I 1.3 „Ordonarea numerelor în concentrul 0-100…”, II 1.3 „…în concentrul 0-1000…”
  'par:1': { CP: school(MEM, 'CP', '1.5') },
  'par:2': { I: school(MEM, 'I', '1.3') },
  'par:3': { I: school(MEM, 'I', '1.3') },
  'par:4': { I: school(MEM, 'I', '1.3') },
  'par:5': { I: school(MEM, 'I', '1.3') },
  'par:6': { II: school(MEM, 'II', '1.3') },
  'par:7': { II: school(MEM, 'II', '1.3') },
  'par:8': { II: school(MEM, 'II', '1.3') },
  // „Compară o sumă cu un număr / două sume” (compare-sums.ts): comparing (1.2) after adding or subtracting (1.4), in the class's range
  'cmps:1': { CP: [school(MEM, 'CP', '1.2'), school(MEM, 'CP', '1.4')] },
  'cmps:2': { I: [school(MEM, 'I', '1.2'), school(MEM, 'I', '1.4')] },
  'cmps:3': { I: [school(MEM, 'I', '1.2'), school(MEM, 'I', '1.4')] },
  'cmps:4': { II: [school(MEM, 'II', '1.2'), school(MEM, 'II', '1.4')] },
  'cmps:5': { II: [school(MEM, 'II', '1.2'), school(MEM, 'II', '1.4')] },
  // two sums of clasa I (the fourth lot of mathematics)
  'cmps:6': { I: [school(MEM, 'I', '1.2'), school(MEM, 'I', '1.4')] },
  'cmps:7': { I: [school(MEM, 'I', '1.2'), school(MEM, 'I', '1.4')] },
  // ── the other math topics (multiply.ts, clock.ts, calendar-pages.ts, measure.ts, fractions.ts, figures.ts)
  // „Grupe egale”: CP 1.5 „Efectuarea de adunări repetate/ scăderi repetate prin numărare și reprezentări
  // obiectuale în concentrul 0-31”, I 1.5 the same „…în concentrul 0-100”; in 0–1000 the sheet also writes the
  // product: II 1.5 „Efectuarea de înmulțiri și împărțiri în concentrul 0-1000 prin adunări/scăderi repetate”
  // (see GROUPS_II).
  groups: { CP: school(MEM, 'CP', '1.5'), I: school(MEM, 'I', '1.5'), II: school(MEM, 'II', '1.5') },
  // the tables: II 1.5 (contents: „Înmulțirea în concentrul 0-100”, „Împărțirea cu rest 0 în concentrul 0-100”);
  // multiplication is not in CP or clasa I
  // clasa a III-a: III 2.5 „Efectuarea de înmulțiri de numere în concentrul 0 - 10 000 și de împărțiri folosind tabla
  // înmulțirii, respectiv tabla împărțirii” (contents „înmulțirea a două numere de o cifră (tabla înmulțirii)”, „împărțirea
  // numerelor de două cifre la un număr de o cifră cu rest 0 (tabla împărțirii dedusă din tabla înmulțirii)”). Not IV 2.5:
  // its contents are factors of up to three digits and division by one or two digits, not the tables (m34 sets inm:3–4).
  mul: { II: school(MEM, 'II', '1.5'), III: school(MATE, 'III', '2.5') },
  div: { II: school(MEM, 'II', '1.5'), III: school(MATE, 'III', '2.5') },
  mulmiss: { II: school(MEM, 'II', '1.5'), III: school(MATE, 'III', '2.5') },
  // „Tabla adunării / înmulțirii” (number-tables.ts), by its operation (ruleKeys): the tables of addition and
  // subtraction up to 10 + 10 under CP 1.4 „Efectuarea de adunări și scăderi în concentrul 0-31…” and I 1.4
  // „Efectuarea de adunări și scăderi în concentrul 0-100…”; multiplication and division as the other table sheets
  // (II 1.5, III 2.5)
  'tables:add': { CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4') },
  'tables:mul': { II: school(MEM, 'II', '1.5'), III: school(MATE, 'III', '2.5') },
  // the clock, under the time contents of 6.2: I „Utilizarea unor unități de măsură pentru determinarea și
  // compararea duratelor unor activități cotidiene” (contents „Ora (ora fixă, jumătatea de oră)”: only those
  // steps, see CLOCK_I); II „Utilizarea unor unități de măsură pentru determinarea, compararea și ordonarea
  // duratelor unor evenimente variate” („Ora (1 oră = 60 de minute; 5 minute; jumătatea de oră, sfertul de
  // oră)”, „Instrumente de măsură: ceasul”). No clock in the CP contents.
  // clasa a III-a: III 4.1 „Utilizarea unor instrumente și unități de măsură standardizate, în situații concrete” (contents
  // „unități de măsură: ora (citirea ceasului), ziua, săptămâna, anul”, „instrument de măsură: ceasul”). Not IV: its time
  // contents are intervals and transformations (m34 sets mas:3–4).
  clock: { I: school(MEM, 'I', '6.2'), II: school(MEM, 'II', '6.2'), III: school(MATE, 'III', '4.1') },
  clockdraw: { I: school(MEM, 'I', '6.2'), II: school(MEM, 'II', '6.2'), III: school(MATE, 'III', '4.1') },
  // the week: CP 6.2 „Utilizarea unor unități de măsură pentru determinarea/ estimarea duratelor unor
  // evenimente familiare” (contents „Ziua, săptămâna, luna: denumire, ordonare”), I 6.2, II 6.2 (as above;
  // II contents „Ziua (ieri, alaltăieri, mâine, poimâine), săptămâna, luna, anul (calendarul)”)
  week: { CP: school(MEM, 'CP', '6.2'), I: school(MEM, 'I', '6.2'), II: school(MEM, 'II', '6.2') },
  // months and seasons: the sheet asks the season of a month, „Anotimpurile: lunile corespunzătoare” is in
  // the II contents (CP has only „Anotimpurile: denumire, ordonare”): I 6.2 („…luna, anul: durată;
  // Anotimpurile: durată”) and II 6.2, not CP
  months: { I: school(MEM, 'I', '6.2'), II: school(MEM, 'II', '6.2') },
  // a month's calendar: II („…anul (calendarul)”) only
  // the month's calendar: also clasa I, I 6.2 „Utilizarea unor unități de măsură pentru determinarea și compararea duratelor
  // unor activități cotidiene” (contents „Unități de măsură pentru timp: ora, ziua, săptămâna, luna; calendarul”), added with
  // the fourth lot of mathematics
  calmonth: { I: school(MEM, 'I', '6.2'), II: school(MEM, 'II', '6.2') },
  // lengths in cubes or paper clips: CP 6.1 „Utilizarea unor măsuri neconvenționale pentru determinarea și
  // compararea lungimilor”, I 6.1 „…compararea capacităților și a lungimilor”, II 6.1 „…compararea maselor,
  // lungimilor și capacităților”; preschool E 2.2 „Demonstrează familiarizarea cu informații despre mărime,
  // formă, greutate, înălțime, lungime, volum” and E 2.4 „Efectuează operații de seriere, grupare, clasificare,
  // măsurare a obiectelor”
  length: { presc: [presc('E', '2.2'), presc('E', '2.4')], CP: school(MEM, 'CP', '6.1'), I: school(MEM, 'I', '6.1'), II: school(MEM, 'II', '6.1') },
  // heavier / lighter on a balance: masses are only in II 6.1 (CP and I have no „Masă” contents) and in
  // preschool E 2.2 („…greutate…”)
  // clasa a II-a prints the sheet with kilograms and grams on a balance (measure.ts massSheetII): II 6.4 „…unităților de
  // măsură uzuale pentru … masă (… kilogramul, gramul) și a unor instrumente adecvate”, not the unconventional measures of 6.1
  mass: { presc: presc('E', '2.2'), II: school(MEM, 'II', '6.4') },
  // centimetres on a ruler: I 6.4 „Identificarea unităților de măsură uzuale pentru lungime, capacitate
  // (centimetrul, litrul) și a unor instrumente adecvate” (contents „Instrumente de măsură: rigla”), II 6.4
  // „Identificarea și utilizarea unităților de măsură uzuale pentru lungime, capacitate, masă (metrul,
  // centimetrul, litrul, mililitrul, kilogramul, gramul) și a unor instrumente adecvate”
  ruler: { I: school(MEM, 'I', '6.4'), II: school(MEM, 'II', '6.4') },
  // m, cm, l, ml, kg, g and their instruments, 1 m = 100 cm …: II 6.4 only (clasa I has only cm and l)
  units: { II: school(MEM, 'II', '6.4') },
  // „Jumătate și sfert” (II contents „Fracții: ½ (jumătate/doime), ¼ (sfert/pătrime)”): no specific
  // competence of clasa a II-a names fractions, so no code
  frac: {},
  // shapes found in a picture: CP 2.2 „Identificarea unor forme geometrice plane (pătrat, triunghi, dreptunghi,
  // cerc)…”, I 2.2 „Recunoașterea unor figuri și corpuri geometrice în mediul apropiat și în reprezentări plane
  // accesibile (incluzând desene, reproduceri de artă, reprezentări schematice)”, preschool E 2.2 („…formă…”);
  // not II 2.2 (characteristics of the shapes, not counting them)
  figures: { presc: presc('E', '2.2'), CP: school(MEM, 'CP', '2.2'), I: school(MEM, 'I', '2.2') },
  // ── the fun preschool sheets (fun-pages.ts). „Colorează după cod”: the digits 1–5, E 2.1 „Demonstrează
  // familiarizarea cu conceptul de număr și cu numerația”, CP 1.1 „Recunoașterea și scrierea numerelor în
  // concentrul 0-31” (as „Numără și scrie”). With the exercises (result 1–5, second number 1–5): CP 1.4
  // „Efectuarea de adunări și scăderi în concentrul 0-31, prin adăugarea /extragerea a 1-5 elemente dintr-o
  // mulțime dată”; not preschool (no behaviour names operations, as for the math sheets).
  color: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.1') },
  colsum: { CP: school(MEM, 'CP', '1.4') },
  // „Calculează și colorează” of clasa I (results up to 20 and up to 100), added with the fourth lot of mathematics: I 1.4
  'colsum:7': { I: school(MEM, 'I', '1.4') },
  'colsum:8': { I: school(MEM, 'I', '1.4') },
  // the dashed lines from picture to picture are pre-writing, as the „Elemente grafice” sheets: D 3.4
  // „Asimilează unele elemente ale scrisului…”, CLR CP 4.1 „Trasarea elementelor grafice și a contururilor
  // literelor, folosind resurse variate”. The maze, the differences and the shadows: no behaviour or competence
  // names them, so no code.
  trace: { presc: presc('D', '3.4'), CP: school(CLR, 'CP', '4.1') },
  // ── „Explorarea mediului” (explore-pages.ts). Preschool E 3.2 „Identifică și valorifică unele caracteristici
  // ale lumii vii, ale Pământului și Spațiului”: the parts of a plant and of the body, the senses, where animals
  // live, how they move, their young. CP contents „Plante și animale: Părți componente”, „Corpul omenesc: Părți
  // componente și rolul lor; Simțurile”: the parts written in the boxes of the drawing are CP 4.1 „Formularea unor
  // observații asupra mediului apropiat folosind limbajul comun, reprezentări prin desene și operatorii logici
  // „și”, „nu”” (the I and II contents are other: skeleton and organs, health).
  plant: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  body: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  senses: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  // where it lives, how it moves: sorting by the criterion the choices give, as „Sortează” (CP 5.1 „Sortarea/
  // clasificarea unor obiecte/ materiale etc., pe baza unui criteriu dat”). The table of clasa a II-a (contents
  // „Medii de viață: lacul/iazul/balta, pădurea, Delta Dunării, Marea Neagră, deșertul, Polul Nord, Polul Sud”):
  // II 5.1 „Sortarea, clasificarea și înregistrarea prin desene și tabele a unor date din mediul cunoscut”.
  home: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '5.1') },
  move: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '5.1') },
  habitat: { II: school(MEM, 'II', '5.1') },
  // the names of the young (vițel, mânz, ied…) are words to learn: D 2.3 „Demonstrează extinderea progresivă a
  // vocabularului”, and E 3.2; no CP–II contents name the young
  baby: { presc: [presc('D', '2.3'), presc('E', '3.2')] },
  // the seasons: E 1.1 „Identifică elementele caracterisice ale unor fenomene/relații din mediul apropiat”; CP 3.1
  // „Descrierea unor fenomene/procese/ structuri repetitive simple din mediul apropiat, în scopul identificării
  // unor regularități” (the seasons come back every year, each with its signs)
  season: { presc: presc('E', '1.1'), CP: school(MEM, 'CP', '3.1') },
  // the weather symbols and their names (CP contents „Fenomene ale naturii: ploaie, ninsoare, vânt, fulger,
  // tunet”): E 1.1, CP 4.1 (the symbols are „reprezentări prin desene”, the names „limbajul comun”)
  weather: { presc: presc('E', '1.1'), CP: school(MEM, 'CP', '4.1') },
  // „dacă plouă, atunci iei umbrela”: CP 4.2 „Identificarea relațiilor de tipul „dacă... atunci…” între două
  // evenimente succesive”; E 1.4 „Identifică posibile răspunsuri/soluții la întrebări, situații - problemă și
  // provocări din viața proprie și a grupului de colegi”
  wear: { presc: presc('E', '1.4'), CP: school(MEM, 'CP', '4.2') },
  // water (clasa I contents „Transformări ale apei: solidificare, topire, evaporare, fierbere, condensare”):
  // solid or liquid, I 4.1 „Formularea rezultatelor unor observații, folosind câțiva termeni științifici,
  // reprezentări prin desene și operatorii logici „și”, „sau”, „nu””; what happens to it, I 4.2
  // „Identificarea unor consecințe ale unor acțiuni, fenomene, procese simple”
  water: { I: school(MEM, 'I', '4.1') },
  melt: { I: school(MEM, 'I', '4.2') },
  // ── the „Explorarea mediului” sets and kinds added later (explore.ts). A key "kind:n" is the rule of one set.
  // The organs (clasa I contents: „Scheletul și organe majore ale corpului (creier, inimă, plămâni, stomac, rinichi);
  // localizare și roluri”): written on the drawing, I 4.1 „Formularea rezultatelor unor observații, folosind câțiva
  // termeni științifici, reprezentări prin desene…”; not a CP or preschool sheet.
  'body:3': { I: school(MEM, 'I', '4.1') },
  // where there is water (CP contents: „Prezența apei în natură sub diverse forme (precipitații, râuri, lacuri, mare
  // etc.)”): sorting by the criterion given, CP 5.1; E 3.2 („…caracteristici ale lumii vii, ale Pământului…”)
  'water:2': { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '5.1') },
  // the stages of a life in order (egg, chick, hen): E 3.2; CP 3.1 „Descrierea unor fenomene/procese/ structuri
  // repetitive simple din mediul apropiat, în scopul identificării unor regularități”
  cycle: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '3.1') },
  // fur, feathers or scales; domestic or wild: E 3.2, and sorting by the criterion given, CP 5.1
  cover: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '5.1') },
  tame: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '5.1') },
  // what each animal eats (CP contents: „Plante și animale: … Hrana ca sursă de energie”): E 3.2, CP 4.1
  eat: { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  // living or not, the child among the living things: E 3.4 „Demonstrează cunoașterea poziției omului în univers, ca
  // parte a lumii vii și ca ființă socială”; CP 5.1. What a plant needs (CP contents: „Condiții de viață (apă, aer,
  // lumină, căldură)”): E 3.2, CP 4.1
  'alive:1': { presc: presc('E', '3.4'), CP: school(MEM, 'CP', '5.1') },
  'alive:2': { presc: presc('E', '3.4'), CP: school(MEM, 'CP', '5.1') },
  'alive:3': { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  // healthy food, teeth, the food groups (CP contents: „Hrana ca sursă de energie…; igiena alimentației”): sorting by
  // the criterion given, CP 5.1. Grădiniță (lot 7): A 3.1 „Exersează, cu sprijin, respectarea unor principii de bază
  // specifice unei alimentații sănătoase” (healthy or not, every day or seldom, with the adult reading).
  food: { presc: presc('A', '3.1'), CP: school(MEM, 'CP', '5.1') },
  // wood, metal, plastic, glass; the recycling containers: CP 5.1 „Sortarea/clasificarea unor obiecte/ materiale etc.,
  // pe baza unui criteriu dat”; E 2.4 „Efectuează operații de seriere, grupare, clasificare, măsurare a obiectelor”.
  // „Avem grijă de natură” (recycle:3) gets no code: 3.2 „Manifestarea grijii pentru comportarea corectă…” is an
  // attitude, which a sheet cannot show.
  mat: { presc: presc('E', '2.4'), CP: school(MEM, 'CP', '5.1') },
  'recycle:1': { presc: presc('E', '2.4'), CP: school(MEM, 'CP', '5.1') },
  'recycle:2': { presc: presc('E', '2.4'), CP: school(MEM, 'CP', '5.1') },
  'recycle:3': {},
  // day and night, the parts of the day (they come back every day): E 1.1, CP 3.1. The true / false sentences about
  // the „Ciclul zi-noapte” of clasa a II-a: no specific competence of clasa a II-a names them, so no code.
  'day:1': { presc: presc('E', '1.1'), CP: school(MEM, 'CP', '3.1') },
  'day:2': { presc: presc('E', '1.1'), CP: school(MEM, 'CP', '3.1') },
  'day:3': {},
  // the Sun, the Earth, the Moon (CP contents: „Pământul, Soarele și Luna: recunoaștere în modele simple”). The sentence
  // completed with the right word and said aloud: E 3.3 „Descrie unele caracteristici ale lumii vii, ale Pământului și
  // Spațiului”, CP 4.1; the pictures joined with their names: E 3.2, CP 4.1; whom the sentence is about (clasa I
  // contents: „Soarele, sursă de căldură și lumină”): I 4.1. The planets are contents of clasa a II-a only („Elemente
  // intuitive privind Universul: Planetele sistemului solar”), so the sheet is listed in clasa a II-a alone: the names
  // written on the drawing are scientific terms put on a representation by drawings, II 4.1 „… folosind câțiva termeni
  // științifici, reprezentări prin desene …” (as the organs of clasa I, body:3, under I 4.1).
  'space:1': { presc: presc('E', '3.3'), CP: school(MEM, 'CP', '4.1') },
  'space:2': { presc: presc('E', '3.2'), CP: school(MEM, 'CP', '4.1') },
  'space:3': { I: school(MEM, 'I', '4.1') },
  'space:4': { II: school(MEM, 'II', '4.1') },
  // the weather calendar and the plant diary: E 1.5 „Realizează, în mod dirijat, activități simple de investigare a
  // mediului, folosind instrumente și metode specifice”; CP 4.1 „Formularea unor observații asupra mediului apropiat
  // folosind limbajul comun, reprezentări prin desene…”; I 4.1 „Formularea rezultatelor unor observații, folosind câțiva
  // termeni științifici, reprezentări prin desene…”
  obs: { presc: presc('E', '1.5'), CP: school(MEM, 'CP', '4.1'), I: school(MEM, 'I', '4.1') },
  // ── Arte vizuale și abilități practice (subjects-pages.ts). „Decupează și lipește”: pieces cut along their
  // outline and glued on the picture. CP 2.3 „Realizarea de aplicații/compoziții/obiecte/ construcții simple, pe
  // baza interesului direct” (contents, Colaj: „mototolire, rupere, tăiere, decupare după contur, îndoire,
  // răsucire, lipire”); I 2.3 „Realizarea de obiecte/construcții/folosind materiale ușor de prelucrat și tehnici
  // accesibile” (Colaj: „…tăiere, decupare după contur…”). Not II: its Colaj techniques are „îndoirea, împletirea,
  // origami, tangram”, no cutting out.
  // Grădiniță (lot 7): A 1.3 „Utilizează mâinile și degetele pentru realizarea de activități variate” (cutting and gluing).
  cut: { presc: presc('A', '1.3'), CP: school(AVAP, 'CP', '2.3'), I: school(AVAP, 'I', '2.3') },
  // „Linii și puncte”: each stripe with the kind of line or point shown next to it. CP 1.2 „Identificarea liniei,
  // a punctului, a culorii și a formei în ipostaze familiare, în spațiul înconjurător”, I 1.2 „Identificarea
  // liniei, a punctului, a culorii și a formei în contexte cunoscute” (contents, Desen: „linia, punctul, forma”).
  // Not II 1.2 („…în opere de artă”).
  lines: { CP: school(AVAP, 'CP', '1.2'), I: school(AVAP, 'I', '1.2') },
  // „Simetrie” and „Desenează după model”: no AVAP competence or content names symmetry or copying a drawing
  // (the axis of symmetry is a MEM II content of plane figures, not of drawings), so no code; in grădiniță neither (C 3.2
  // „Demonstrează creativitate prin activități artistico-plastice…” is creativity, not copying a model).
  sym: {},
  model: {},
  // ── Dezvoltare personală. The faces and „Cum se simte?”: CP 2.1 „Recunoașterea emoțiilor de bază în situații
  // simple, familiare” (contents „Emoții de bază denumite prin cuvinte (bucurie, tristețe, frică, furie)…”);
  // I 2.1 „Asocierea emoțiilor de bază cu elemente simple de limbaj nonverbal și paraverbal” (contents „…elemente
  // simple de limbaj nonverbal (expresii faciale, postură)…”). Not II 2.1 („Exprimarea emoțiilor…”).
  // Grădiniță (lot 7): B 4.1 „Recunoaște și exprimă emoții de bază, produse de piese muzicale, texte literare, obiecte de
  // artă etc.” (the emotion of a face, of a situation told by the adult).
  feel: { presc: presc('B', '4.1'), CP: school(DP, 'CP', '2.1'), I: school(DP, 'I', '2.1') },
  // „Despre mine”: CP 1.1 „Identificarea unor trăsături personale elementare” (contents „Cine sunt eu? Trăsături
  // fizice”), I 1.1 „Prezentarea unor trăsături personale elementare, în contexte variate”.
  // Grădiniță (lot 7): B 3.2 „Își promovează imaginea de sine, prin manifestarea sa ca persoană unică, cu caracteristici
  // specifice”.
  me: { presc: presc('B', '3.2'), CP: school(DP, 'CP', '1.1'), I: school(DP, 'I', '1.1') },
  // the objects of hygiene: CP 1.2 „Identificarea unor obiecte și activități simple de igienă personală”
  // grădiniță (lot 7): A 3.2 „Manifestă deprinderi de păstrare a igienei personale” (the dimension „Sănătate (nutriție,
  // îngrijire, igienă personală)…”; the objects of hygiene and what each is for)
  hyg: { presc: presc('A', '3.2'), CP: school(DP, 'CP', '1.2') },
  // good and not good habits: I 1.2 „Identificarea unor reguli de igienă personală”. Not II 1.3 („Respectarea…”:
  // a sheet cannot show that a rule is kept).
  habit: { I: school(DP, 'I', '1.2') },
  // a job and its tool: I 3.3 „Explorarea unor meserii cunoscute sau preferate” (contents „Meserii cunoscute:
  // denumire, activități principale, unelte și instrumente, loc de desfășurare”)
  job: { I: school(DP, 'I', '3.3') },
  // what a job does for the others: II 3.3 „Prezentarea utilității unor meserii/profesii cunoscute” (contents „La ce
  // folosesc meseriile? Utilitatea socială a meseriilor: produse realizate, beneficii pentru sine și pentru comunitate”)
  jobuse: { II: school(DP, 'II', '3.3') },
  // the class rules: CP 2.2 „Identificarea regulilor de comunicare în activitatea școlară”
  // grădiniță (lot 7, the rules of the group): B 2.2 „Își însușește și respectă reguli; înțelege efectele acestora în
  // planul relațiilor sociale, în contexte familiare”
  rules: { presc: presc('B', '2.2'), CP: school(DP, 'CP', '2.2') },
  // ── Comunicare în limba modernă 1 (engleză): a picture and its written English word. 3.1 „Manifestarea
  // curiozității pentru decodarea unor mesaje scrise simple și scurte din universul imediat” (the same text in CP,
  // I and II; learning activities CP „reperarea etichetelor și asocierea lor cu imaginea”, I „asocierea
  // etichetelor cu imaginea”). Not 1.2 (that is listening).
  en: { CP: school(LM, 'CP', '3.1'), I: school(LM, 'I', '3.1'), II: school(LM, 'II', '3.1') },
  // ── the sheets that fill the gaps of the programme: „Comunicare” (clr-pages.ts). A key "kind:n" holds the
  // rule of one set (see ruleKeys), for the kinds whose sets are written for different classes.
  // „Povestea în imagini”: CLR CP 3.2 „Identificarea semnificației unei/ unor imagini care prezintă întâmplări,
  // fenomene, evenimente familiare” (contents: „Povestirea după imagini”, „Ordonarea propozițiilor pe baza unui
  // suport intuitiv”). Not I 3.2 or II 3.2: those are the message of a written text. Grădiniță (lot 7, without the
  // titles): no behaviour describes ordering pictures plainly (D 1.2 is an oral message): no code.
  story: { CP: school(CLR, 'CP', '3.2') },
  // „Semne și simboluri”: CP 3.3 „Identificarea semnificației unor simboluri care transmit mesaje de necesitate
  // imediată, din universul familiar” (contents: „Simboluri uzuale din universul apropiat: metrou, intrare, ieșire,
  // spital, trecere de pietoni etc.”); I 3.3 „Identificarea semnificației unor simboluri din universul familiar,
  // care transmit mesaje simple”; II 3.3 „Identificarea semnificației unor simboluri, în contexte cunoscute” (set 3:
  // each sign in a context, „La teatru vezi acest semn…”)
  'sign:1': { CP: school(CLR, 'CP', '3.3'), I: school(CLR, 'I', '3.3') },
  'sign:2': { I: school(CLR, 'I', '3.3') },
  'sign:3': { II: school(CLR, 'II', '3.3') },
  // the card to complete (felicitarea, biletul, invitația): CP 4.2 „Redactarea unor mesaje simple, în contexte
  // uzuale de comunicare” (contents: „Felicitarea”, „Biletul”); in capitals, so not I 4.2 („…cu litere de mână…”)
  note: { CP: school(CLR, 'CP', '4.2') },
  // an invitation, a poster, a note with questions: II 3.1 „Citirea unor mesaje scrise, întâlnite în mediul
  // cunoscut” (contents of clasa a II-a: „Biletul…”, „Felicitarea”, „Afișul”)
  msg: { II: school(CLR, 'II', '3.1') },
  // the cards with and without writing: D 3.3 „Identifică prezența mesajului scris, apreciază și valorifică mesajul
  // scris în activitățile curente”
  written: { presc: presc('D', '3.3') },
  // ── „Matematică și explorarea mediului” (mem-pages.ts). „Termenii operațiilor”, the set of each class:
  // CP 1.6 „Utilizarea unor denumiri și simboluri matematice (sumă, total, diferență, =, +. -) în rezolvarea și/sau
  // compunerea de probleme”; I 1.6 „…(termen, sumă, total, diferență, <, >, =, +. -)…”; II 1.6 „…(sumă, total,
  // termenii unei sume, diferență, rest, descăzut, scăzător, produs, factorii unui produs, cât, deîmpărțit,
  // împărțitor, <, >, =, +, -, ·, :)…”
  'terms:1': { CP: school(MEM, 'CP', '1.6') },
  'terms:2': { CP: school(MEM, 'CP', '1.6') },
  'terms:3': { I: school(MEM, 'I', '1.6') },
  'terms:4': { I: school(MEM, 'I', '1.6') },
  'terms:5': { II: school(MEM, 'II', '1.6') },
  'terms:6': { II: school(MEM, 'II', '1.6') },
  // hundreds, tens and units, the numbers in digits and in words: II 1.1 „Scrierea, citirea și formarea numerelor
  // până la 1000” (contents: „…recunoaștere, formare, citire, scriere, (cu cifre și litere)…”)
  place: { II: school(MEM, 'II', '1.1') },
  // (the grid A–E × 1–5 also fits III 3.1 „Localizarea unor obiecte în spațiu și în reprezentări, în situații familiare”,
  // contents „coordonate într-o reprezentare grafică sub formă de rețea”, and IV 3.1 „Localizarea unor obiecte în spațiu și
  // a unor simboluri în diverse reprezentări”, contents „coordonate într-o reprezentare grafică sub formă de rețea”)
  // the grid A–E × 1–5: II 2.1 „Localizarea unor obiecte prin stabilirea unor coordonate în raport cu un sistem de
  // referință dat, folosind sintagmele învățate”
  coord: { II: school(MEM, 'II', '2.1'), III: school(MATE, 'III', '3.1'), IV: school(MATE, 'IV', '3.1') },
  // sides, vertices, the axis of symmetry; the faces and vertices of the solids: II 2.2 „Evidențierea unor
  // caracteristici simple specifice formelor geometrice plane și corpurilor geometrice identificate în diferite
  // contexte” (contents: „Pătrat, dreptunghi, triunghi, cerc, semicerc: axa de simetrie”, „Cub, cuboid, cilindru,
  // sferă, con…”). Not I 2.2: the cone is not in the clasa I contents.
  // sides, vertices and axes of symmetry of the square, rectangle, triangle, circle: also III 3.2 „Explorarea caracteristicilor
  // simple ale figurilor și corpurilor geometrice în contexte familiare” (contents „poligoane: pătrat, dreptunghi, triunghi”,
  // „cerc”, „Axa de simetrie”). Not „solid”: its „cuboid” is named „paralelipiped” in the III contents.
  sides: { II: school(MEM, 'II', '2.2'), III: school(MATE, 'III', '3.2') },
  solid: { II: school(MEM, 'II', '2.2') },
  // the sets of clasa I added with the fourth lot of mathematics (mem.ts MEM_SETS_I): the numbers up to 100 in words and in
  // digits, I 1.1 „Scrierea, citirea și formarea numerelor până la 100”; the grid of 4 × 4, I 2.1 „Orientarea și mișcarea în
  // spațiu în raport cu repere/direcții date…”; sides and vertices of the square, rectangle, triangle, circle, I 2.2
  // „Recunoașterea unor figuri și corpuri geometrice în mediul apropiat și în reprezentări plane accesibile”
  'place:4': { I: school(MEM, 'I', '1.1') },
  'coord:4': { I: school(MEM, 'I', '2.1') },
  'sides:2': { I: school(MEM, 'I', '2.2') },
  // patterns and regularities: I 3.1 „Rezolvarea de probleme prin observarea unor regularități din mediul
  // apropiat”; II 3.1 „Rezolvarea de probleme în cadrul unor investigații, prin observarea și generalizarea unor
  // modele sau regularități din mediul apropiat” (the rule written, the figures that grow)
  'regular:1': { I: school(MEM, 'I', '3.1') },
  'regular:2': { I: school(MEM, 'I', '3.1') },
  'regular:3': { II: school(MEM, 'II', '3.1') },
  'regular:4': { II: school(MEM, 'II', '3.1') },
  // the table of two criteria: I 5.1 „Sortarea și clasificarea unor date din mediul apropiat pe baza a două
  // criterii”; II 5.1 „Sortarea, clasificarea și înregistrarea prin desene și tabele a unor date din mediul cunoscut”
  sort2: { I: school(MEM, 'I', '5.1'), II: school(MEM, 'II', '5.1') },
  // the steps of an experiment and the statements with „și”, „sau”, „nu”: II 4.1 „Descrierea unui plan de lucru
  // folosind câțiva termeni științifici, reprezentări prin desene și operatorii logici „ și”, „sau”, „nu””
  plan: { II: school(MEM, 'II', '4.1') },
  // „dacă…, atunci…” and the consequence written: II 4.2 „Formularea unor consecințe rezultate în urma observării
  // unor relații, fenomene, procese simple” (magnets, electricity, sound: clasa a II-a contents)
  cause: { II: school(MEM, 'II', '4.2') },
  // the shape of everyday objects: E 2.3 „Identifică și numește formele obiectelor din mediul înconjurător”; CP 2.2
  // „Identificarea unor forme geometrice plane (pătrat, triunghi, dreptunghi, cerc)… în obiecte manipulate de copii
  // și în mediul înconjurător”; I 2.2 „Recunoașterea unor figuri și corpuri geometrice în mediul apropiat…”
  around: { presc: presc('E', '2.3'), CP: school(MEM, 'CP', '2.2'), I: school(MEM, 'I', '2.2') },
  // count each kind, colour the pictogram, the most and the fewest: E 2.5 „Rezolvă situații-problemă, pornind de
  // la sortarea și reprezentarea unor date”
  pict: { presc: presc('E', '2.5') },
  // faster, warmer, louder, first: E 1.2 „Compară experiențe, acțiuni, evenimente, fenomene/relații din mediul
  // apropiat”. No sheet for E 3.1 („Evidențiează caracteristicile unor obiecte localizate în spațiul
  // înconjurător”): it asks for real objects observed in the room, not pictures.
  more: { presc: presc('E', '1.2') },
  // „Socotim cu imagini” (socotim.ts): a group of pictures, some taken away or some more coming. Grădiniță: the child counts
  // what is left or how many there are now, E 2.1 „Demonstrează familiarizarea cu conceptul de număr și cu numerația”; CP 1.4
  // „Efectuarea de adunări și scăderi în concentrul 0-31, prin adăugarea /extragerea a 1-5 elemente dintr-o mulțime dată”
  // (the sets of CP add or take away 1–5, up to 10); I 1.4 „Efectuarea de adunări și scăderi, mental și în scris, în
  // concentrul 0-100, recurgând frecvent la numărare” (up to 20, the child counts and writes the operation). The theme pages
  // (soct) follow the sheet's class: in clasa a II-a they stay up to 20, below its programme (0–1000): no code.
  'soc:1': { presc: presc('E', '2.1') },
  'soc:2': { presc: presc('E', '2.1') },
  'soc:3': { CP: school(MEM, 'CP', '1.4') },
  'soc:4': { CP: school(MEM, 'CP', '1.4') },
  'soc:5': { CP: school(MEM, 'CP', '1.4') },
  'soc:6': { I: school(MEM, 'I', '1.4') },
  soct: { presc: presc('E', '2.1'), CP: school(MEM, 'CP', '1.4'), I: school(MEM, 'I', '1.4') },
  // „Compară grupurile”: which group has more (grădiniță, E 2.1, the number and the numeration); how many in each and
  // <, >, = (CP 1.2 „Compararea numerelor în concentrul 0-31”, as „Compară numerele”)
  'cmpg:1': { presc: presc('E', '2.1') },
  'cmpg:2': { CP: school(MEM, 'CP', '1.2') },
  // „Careul de litere” (careu.ts): words read letter by letter and found in the grid. CP 3.1 „Recunoașterea unor cuvinte
  // uzuale, din universul apropiat, scrise cu litere mari și mici de tipar”; I 3.1 „Citirea unor cuvinte și propoziții
  // scurte, scrise cu litere de tipar sau de mână”. Clasa a II-a: II 3.1 is about the messages around the child, not words
  // in a puzzle: no code. The letter's word search (careul) follows the sheet's class.
  'careu:1': { CP: school(CLR, 'CP', '3.1') },
  'careu:2': { CP: school(CLR, 'CP', '3.1') },
  'careu:3': { I: school(CLR, 'I', '3.1') },
  'careu:4': { I: school(CLR, 'I', '3.1') },
  careul: { CP: school(CLR, 'CP', '3.1'), I: school(CLR, 'I', '3.1') },
  // „Sudoku pentru copii”: a logic puzzle; no specific competence of the programme describes it plainly (MEM 3.1 is about
  // regularities of the near environment): no code, the sets keep their class (fise2-sets.ts), the 3 × 3 ones of
  // grădiniță too
  // „Șiruri cu imagini” (siruri.ts): rows of pictures repeating a unit (AB, AAB, ABB, ABC), to continue, mend or invent.
  // CP 3.1 „Descrierea unor fenomene/procese/ structuri repetitive simple din mediul apropiat, în scopul identificării unor
  // regularități” (a repeating structure, its regularity found). Grădiniță: no behaviour of domain E names patterns or
  // rhythms (E 2.4 „seriere” is ordering by size, E 1.1 is about phenomena of the near environment): no code, the sets keep
  // their class (siruri-sets.ts).
  'sirimg:4': { CP: school(MEM, 'CP', '3.1') },
  'sirimg:5': { CP: school(MEM, 'CP', '3.1') },
  'sirimg:6': { CP: school(MEM, 'CP', '3.1') },
};

// ── The „Comunicare” sets added later (clr.ts): each set is written for one class and prints its code only there.
// „Semne și simboluri” 4–9 (the street, public places; rules, recycling; weather warnings, packages): 3.3 of the class
// of the set, as sets 1–3 above (CP „…simboluri care transmit mesaje de necesitate imediată, din universul familiar”,
// I „…simboluri din universul familiar, care transmit mesaje simple”, II „…simboluri, în contexte cunoscute”).
SIGN_SET_LEVELS.forEach((level, i) => {
  if (i >= 3) RULES[`sign:${i + 1}`] = { [level]: school(CLR, level, '3.3') };
});
// „Ascultă și răspunde”: the adult reads a short text aloud; the first question asks what it is about, the others ask
// for details. CP 1.1 „Identificarea semnificației unui mesaj scurt, pe teme familiare, rostit clar și rar”, CP 1.2
// „Identificarea unor informații variate dintr-un mesaj scurt, rostit clar și rar”; I 1.1 „Identificarea semnificației
// unui mesaj oral, pe teme accesibile, rostit cu claritate”, I 1.2 „Identificarea unor informații variate dintr-un mesaj
// rostit cu claritate”; II 1.1 „Identificarea semnificației unui mesaj oral din texte accesibile variate”, II 1.2
// „Identificarea unor informații variate dintr-un text audiat”.
LISTEN_LEVELS.forEach((level, i) => {
  RULES[`listen:${i + 1}`] = { [level]: [school(CLR, level, '1.1'), school(CLR, level, '1.2')] };
});
// grădiniță (lot 7, presc-open.ts): the sets of clasa pregătitoare (pictures to circle), D 1.1 „Exersează, cu sprijin,
// ascultarea activă a unui mesaj, în vederea înțelegerii și receptării lui” and D 1.2 „Demonstrează înțelegerea unui mesaj
// oral, ca urmare a valorificării ideilor, emoțiilor, semnificațiilor etc.”
LISTEN_LEVELS.forEach((level, i) => {
  if (level === 'CP') RULES[`listen:${i + 1}`].presc = [presc('D', '1.1'), presc('D', '1.2')];
});
// „Fișa cărții” and „Jurnalul de lectură”: CP 3.4 „Exprimarea în cuvinte proprii a mesajelor redate pe suport vizual sau
// auditiv, manifestând interes pentru lucrul cu cartea” (the child draws the cover and a character, then tells the
// story; contents „Cartea. Coperte, foaie, pagină, text, ilustrații”); I 3.4 „Exprimarea interesului pentru lectura unor
// texte simple, susținute de suport imagistic”; II 3.4 „Exprimarea interesului pentru lectura unor cărți adecvate vârstei”.
BOOK_LEVELS.forEach((level, i) => {
  RULES[`book:${i + 1}`] = { [level]: school(CLR, level, '3.4') };
});

/**
 * The literacy sheets (lit-sets.ts, lit-pages.ts): each set prints its code only in the class it is written for; the
 * teacher's text of „Completează textul” in the class chosen on the sheet.
 * - „Completează textul”: CP 3.1 „Recunoașterea unor cuvinte uzuale, din universul apropiat, scrise cu litere mari și mici
 *   de tipar” (the words of the bank read and put in the text); I 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu
 *   litere de tipar sau de mână”; II 3.2 „Identificarea mesajului unui text în care se relatează întâmplări, fenomene din
 *   universul cunoscut” (the gap is found from what the text says; II 3.1 is about the messages around the child).
 * - „Vocalele”: in CP the printed word read under its picture, CP 3.1, as „Completează literele care lipsesc” (not CP 1.3:
 *   the vowels are not only the first or the last sound); I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri
 *   rostite cu claritate” (contents „Sunetele limbii române. Articularea vocalelor și consoanelor (fără denumire)”); II 1.3
 *   „Identificarea sunetelor și silabelor în cuvinte…” (contents „Sunetele limbii române. Vocale și consoane”). Sorting
 *   single letters (CP, I) is not reading a word nor hearing a sound in one: no code; the words of clasa a II-a, II 1.3.
 * - „Cu ce sunet începe?”: CP 1.3 „Identificarea sunetului inițial și/ sau final dintr-un cuvânt…”, I 1.3, as „Primul sunet”.
 * - „Lipește silabele”: CP 1.3 („…a silabelor…”), I 1.3, as „Desparte în silabe”.
 */
const LIT_CODES: Record<LitKind, Partial<Record<LitLevel, string>>> = {
  cloze: { CP: '3.1', I: '3.1', II: '3.2' },
  vowc: { CP: '3.1', I: '1.3', II: '1.3' },
  vowm: { CP: '3.1', I: '1.3', II: '1.3' },
  vows: { II: '1.3' },
  vown: { CP: '3.1', I: '1.3', II: '1.3' },
  ini: { CP: '1.3', I: '1.3' },
  sjoin: { CP: '1.3', I: '1.3' },
  smatch: { CP: '1.3', I: '1.3' },
};
for (const item of litItems()) {
  const codes = LIT_CODES[litKindOf(item)!];
  const own = litSetLevel(item);
  const rule: Rule = {};
  for (const level of own ? [own] : (['CP', 'I', 'II'] as const)) if (codes[level]) rule[level] = school(CLR, level, codes[level]!);
  RULES[item] = rule;
}

/**
 * The spelling, punctuation and vocabulary sheets of CP–II (orto-sets.ts, orto-pages.ts): each set is written for one class and
 * prints its code only there.
 * - The capital letter and . ? — (clasa I): I 4.2 „Redactarea unor mesaje scurte, formate din cuvinte scrise cu litere de
 *   mână…” (the sentences rewritten by hand with their capitals and signs, as „Alcătuiește propoziția”; contents „Scrierea cu
 *   majusculă…”, „Punctul”, „Semnul întrebării”, „Linia de dialog”).
 * - The rules of clasa a II-a (m before b and p, într-un…, sa / s-a, sau / s-au, â and î, x; ! , :): II 4.2 „Redactarea unor
 *   mesaje simple, cu respectarea convențiilor de bază” (the spelling and the punctuation are those conventions; contents
 *   „Ortografia”, „Punctuația”).
 * - The groups of letters and the vowel groups: the word completed from its picture or its sound, as „Completează literele
 *   care lipsesc” with a group: I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite cu claritate”, II 1.3
 *   „Identificarea sunetelor și silabelor în cuvinte și a cuvintelor în enunțuri rostite cu claritate”.
 * - The line-end splits: II 1.3 (the syllables of the word; contents „Despărțirea cuvintelor în silabe la capăt de rând”).
 * - The alphabet and the vocabulary (similar, opposite, same form): no specific competence names them (contents only, „fără
 *   terminologie”), as „Sinonime, antonime, omonime” of clasa a III-a: no code.
 */
const ORT_CODES: Record<string, string> = {
  'scr:1': '4.2', 'scr:2': '4.2', 'scr:3': '4.2', 'scr:4': '4.2', 'scr:5': '4.2', 'scr:6': '4.2', 'scr:7': '4.2', 'scr:8': '4.2', 'scr:9': '4.2',
  'grl:1': '1.3', 'grl:2': '1.3', 'dif:1': '1.3', 'dif:2': '1.3', 'desp:1': '1.3',
};
for (const item of ortItems()) {
  const level = ortSetLevel(item)!;
  const code = ORT_CODES[item];
  RULES[item] = code ? { [level]: school(CLR, level, code) } : {};
}

/**
 * The second lot of mathematics sheets of CP–II (mate2-sets.ts, mate2-pages.ts): each set is written for one class and prints
 * its codes only there.
 * - Casa numerelor, the branches, trecerea peste 10, the decomposition up to 100: the decompositions are additions and
 *   subtractions („Adunarea și scăderea în concentrul 0 – 10”, „… 0 – 31 fără și cu trecere peste ordin, prin numărare / cu
 *   suport intuitiv” in CP; „… 0 – 100, fără și cu trecere peste ordin” in clasa I and a II-a): CP 1.4 „Efectuarea de adunări
 *   și scăderi în concentrul 0-31…”, I 1.4, II 1.4 „Efectuarea de adunări și scăderi, mental și în scris…”, as the other
 *   addition sheets (add, missing).
 * - 14 = 10 + 4 (desc:4) and the tens and units (zu): also the forming of numbers, I 1.1 „Scrierea, citirea și formarea
 *   numerelor până la 100” (as „Formează numărul” of clasa a II-a, II 1.1).
 * - Proba operațiilor: I contents „Proba adunării. Proba scăderii” (I 1.4); II „Proba înmulțirii. Proba împărțirii” (II 1.5
 *   „Efectuarea de înmulțiri și împărțiri…”) with the additions and subtractions (II 1.4).
 * - Date: I contents „Colectarea, citirea și înregistrarea datelor”, II „Organizarea și reprezentarea datelor (tabele,
 *   grafice cu bare)”: I 5.1, II 5.1 „Sortarea, clasificarea și înregistrarea prin desene și tabele a unor date…” (as „Sortează
 *   după două criterii”).
 */
const M2_CODES: Record<string, string[]> = {
  'casa:1': ['1.4'], 'casa:2': ['1.4'], 'casa:3': ['1.4'], 'casa:4': ['1.4'],
  'desc:1': ['1.4'], 'desc:2': ['1.4'], 'desc:3': ['1.4'], 'desc:4': ['1.1', '1.4'],
  'zu:1': ['1.1'], 'zu:2': ['1.1'],
  'p10:1': ['1.4'], 'p10:2': ['1.4'], 'p10:3': ['1.4'], 'p10:4': ['1.4'], 'p10:5': ['1.4'],
  'dc:1': ['1.4'], 'dc:2': ['1.4'], 'dc:3': ['1.4'], 'dc:4': ['1.4'],
  'proba:1': ['1.4'], 'proba:2': ['1.4', '1.5'],
  'dtab:1': ['5.1'], 'dtab:2': ['5.1'], 'dtab:3': ['5.1'],
  // cub, cuboid, sferă (CP 2.2 „Identificarea … a unor corpuri geometrice (cub, cuboid, sferă) în obiecte…”); and the
  // cylinder, the faces (I 2.2 „Recunoașterea unor figuri și corpuri geometrice în mediul apropiat…”)
  'corp:1': ['2.2'], 'corp:2': ['2.2'],
};
for (const item of m2Items()) {
  const level = m2SetLevel(item)!;
  const codes = M2_CODES[item].map((c) => school(MEM, level, c));
  RULES[item] = { [level]: codes.length === 1 ? codes[0] : codes };
}

/**
 * The litre of clasa I (litru-sets.ts, litru-pages.ts; contents „Măsurări: Capacitate: unități nonstandard; litrul”). Less or
 * more than the one-litre bottle, the vessel that holds more water, the glasses that fill a vessel: I 6.1 „Utilizarea unor
 * măsuri neconvenționale pentru determinarea și compararea capacităților și a lungimilor”; the litre itself: I 6.4
 * „Identificarea unităților de măsură uzuale pentru lungime, capacitate (centimetrul, litrul) și a unor instrumente
 * adecvate”, as the ruler sheet of clasa I (ruler). Clasa I only: the CP programme measures lengths alone, clasa a II-a has
 * litres and millilitres (units).
 */
for (const item of litruItems()) RULES[item] = { I: [school(MEM, 'I', '6.1'), school(MEM, 'I', '6.4')] };

/**
 * The science sheets of CP–II (stiinte-sets.ts, stiinte-pages.ts): each set is written for the class whose contents it covers
 * and prints its codes only there, as the „Explorarea mediului” sheets of the same class do (explore: CP 4.1, 4.2, 5.1;
 * I 4.1, 4.2; II 4.1, 5.1). 3.2 („Manifestarea grijii…”) is an attitude a sheet cannot show, so no sheet prints it.
 * - Clasa pregătitoare („Efecte observabile ale forțelor: împingere, tragere”; „Mișcarea corpurilor și schimbarea formei:
 *   deformare, rupere”; „Electricitate: aparate care utilizează electricitatea și reguli de siguranță…”; „Unde și vibrații:
 *   producerea sunetelor”; „Igiena corpului”). Pushing or pulling, with electricity or without, the sound from nature or
 *   from a thing, wash or not: sorting by the criterion given, CP 5.1; the drawing of what the child pulls, hears or has at
 *   home and the rules said with „nu”: CP 4.1 „Formularea unor observații … reprezentări prin desene și operatorii logici
 *   „și”, „nu””; what the force does (if I pull the paper hard, then it tears) and when the hands are washed (after the
 *   toilet, then): CP 4.2 „Identificarea relațiilor de tipul „dacă... atunci…” între două evenimente succesive”.
 * - Clasa I („Căderea liberă a corpurilor”; „Forme de energie (lumina, căldura electricitatea), surse de energie…”; „Unde și
 *   vibrații: producerea și propagarea sunetelor”; „Scheletul și organe majore … la animale”): the bones and the organs
 *   named on the drawing, lungs or gills, the legs counted: I 4.1 „Formularea rezultatelor unor observații, folosind câțiva
 *   termeni științifici, reprezentări prin desene…” (as the organs, body:3); what falls first, what a battery or the
 *   socket does, how far a sound carries: also I 4.2 „Identificarea unor consecințe ale unor acțiuni, fenomene, procese
 *   simple”.
 * - Clasa a II-a („Forțe exercitate de magneți”; „Electricitate: corpuri și materiale care conduc electricitatea”; „Unde și
 *   vibrații: intensitatea și tăria sunetelor”; „Forme de relief: munți, dealuri, câmpii”; „Menținerea stării de sănătate…”;
 *   „Boli provocate de virusuri - metode de prevenție și tratare”): the plan of work of the magnet and the circuit drawn with
 *   the names of its parts, the forms of relief written on the drawing: II 4.1 „Descrierea unui plan de lucru folosind
 *   câțiva termeni științifici, reprezentări prin desene…”; what the poles do, whether the bulb lights, loud sounds and the
 *   ears, how illness is prevented: II 4.2 „Formularea unor consecințe rezultate în urma observării unor relații, fenomene,
 *   procese simple”; what the magnet attracts, what conducts, healthy or not: II 5.1 „Sortarea, clasificarea și
 *   înregistrarea prin desene și tabele a unor date…” (as the table of habitats).
 */
const STI_CODES: Record<string, string[]> = {
  'forta:1': ['4.1', '5.1'], 'forta:2': ['4.2'], 'forta:3': ['4.1', '4.2'],
  'magnet:1': ['4.1', '5.1'], 'magnet:2': ['4.2'],
  'elec:1': ['4.1', '5.1'], 'elec:2': ['4.1', '4.2'], 'elec:3': ['4.1', '4.2'], 'elec:4': ['4.2', '5.1'],
  'sunet:1': ['4.1', '5.1'], 'sunet:2': ['4.1', '4.2'], 'sunet:3': ['4.2'],
  'relief:1': ['4.1'], 'relief:2': ['4.1'],
  'sanat:1': ['4.2', '5.1'], 'sanat:2': ['4.2', '5.1'], 'sanat:3': ['4.2'],
  'schelet:1': ['4.1'],
  'corpan:1': ['4.1'], 'corpan:2': ['4.1'],
};
for (const item of stiItems()) {
  const level = stiSetLevel(item)!;
  const codes = STI_CODES[item].map((c) => school(MEM, level, c));
  RULES[item] = { [level]: codes.length === 1 ? codes[0] : codes };
}
// the hands washed, the body clean (sanat:1) in grădiniță (lot 7): A 3.2 „Manifestă deprinderi de păstrare a igienei
// personale”, as „Obiectele de igienă”
RULES['sanat:1'].presc = presc('A', '3.2');

/**
 * ── Lot 4: the clasa I sheets (cls1-sets.ts, cls1-pages.ts), each printing its codes in clasa I only, as the clasa I sheets of
 * the same kind do:
 * - the place of a sound, the missing syllable, how many words a sentence has: I 1.3 „Identificarea unor sunete, silabe,
 *   cuvinte în enunțuri rostite cu claritate” (as „Primul sunet”, „Silabe”, „Ce literă lipsește?” of clasa I);
 * - the word of the picture between two look-alikes: I 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu litere de
 *   tipar sau de mână” (as „Unește cuvântul cu imaginea”);
 * - the letter in printed words and names, with two words written by hand: I 3.1 and I 4.1 „Scrierea literelor de mână”
 *   (as „Găsește greșeala: litere”);
 * - the word written under the picture (in boxes; by hand and split into syllables): I 1.3 and I 4.1;
 * - the words written together, found and written again: I 3.1 and I 4.1 (as „Copiază”);
 * - the words put in order on a scheme, a sentence of one's own: I 4.2 „Redactarea unor mesaje scurte, formate din cuvinte
 *   scrise cu litere de mână…” (as „Alcătuiește propoziția”);
 * - the note, the invitation, the greeting card: I 4.2 (the CP cards of „Scriu un mesaj” print CP 4.2);
 * - the plants, day and night (Explorarea mediului, as the science sheets of clasa I): the parts named on the drawing,
 *   I 4.1 „Formularea rezultatelor unor observații, folosind câțiva termeni științifici, reprezentări prin desene…”; what a
 *   plant needs and what follows without it, why there is day and night: also I 4.2 „Identificarea unor consecințe ale
 *   unor acțiuni, fenomene, procese simple”.
 */
const CLS1_CODES: Record<string, [typeof CLR | typeof MEM, string[]]> = {
  locsun: [CLR, ['1.3']], 'silab:1': [CLR, ['1.3']], 'silab:2': [CLR, ['1.3']], asem: [CLR, ['3.1']], litcuv: [CLR, ['3.1', '4.1']],
  'scrimg:1': [CLR, ['1.3', '4.1']], 'scrimg:2': [CLR, ['1.3', '4.1']], 'propoz:1': [CLR, ['1.3']], 'propoz:2': [CLR, ['3.1', '4.1']], 'propoz:3': [CLR, ['4.2']],
  mesaj: [CLR, ['4.2']], 'plantei:1': [MEM, ['4.1']], 'plantei:2': [MEM, ['4.1', '4.2']], 'zinoapte:1': [MEM, ['4.1', '4.2']],
};
for (const item of cls1Items()) {
  const [programme, codes] = CLS1_CODES[item] ?? CLS1_CODES[cls1KindOf(item)!];
  const refs = codes.map((c) => school(programme, 'I', c));
  RULES[item] = { I: refs.length === 1 ? refs[0] : refs };
}

/**
 * ── Lot 5: the clasa I sheets of Comunicare (cls1b-sets.ts, cls1b-pages.ts), each printing its codes in clasa I only:
 * - the reading sheet (syllables, words, sentences of the letters taught), the sentence joined with its picture, the
 *   description read: I 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu litere de tipar sau de mână”;
 * - the printed word joined with the handwritten one and copied by hand, the letter that fits (î / â, b / d …), the
 *   picture in place of a word written, the title and paragraph copied: I 3.1 and I 4.1 „Scrierea literelor de mână” (as
 *   „Găsește greșeala”, „Copiază”); the four forms of a letter: I 4.1;
 * - the dictation: I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite cu claritate” and I 4.1;
 * - the scheme of the word, the place of a syllable, the syllables of the word, the first letter or a syllable changed:
 *   I 1.3 (as „Silabe”, „Primul sunet”);
 * - a short text with written answers or questions of the pupil's own: I 3.2 „Identificarea mesajului unui scurt text care
 *   prezintă întâmplări, fenomene, evenimente familiare” (as „Citește și răspunde”) and, written, I 4.2 „Redactarea unor
 *   mesaje scurte, formate din cuvinte scrise cu litere de mână…”; the star of questions: I 3.2;
 * - sentences and a short story of one's own, the letter, the page of a diary: I 4.2 (as the note, the invitation);
 * - the dialogue: I 2.3 „Participarea cu interes la dialoguri simple, în diferite contexte de comunicare” and I 4.2;
 * - the parts of the book and the reader's card: I 3.4 „Exprimarea interesului pentru lectura unor texte simple, susținute
 *   de suport imagistic” (as „Fișa cărții”);
 * - the class investigation: I 2.2 „Transmiterea unor informații prin intermediul mesajelor simple”;
 * - the little book of animals: I 4.2 and I 4.3 „Exprimarea unor idei și sentimente prin intermediul limbajelor
 *   convenționale și neconvenționale” (the drawing);
 * - the vocabulary (one and more, the „small” word, eu / tu / el, the same form, qualities joined): no specific competence
 *   names them (contents only, „fără terminologie”), as the vocabulary sheets of orto-sets.ts: no code; the odd one out,
 *   read: I 3.1.
 */
const CLS1B_CODES: Record<string, string[]> = {
  citlit: ['3.1'], dictat: ['1.3', '4.1'], 'tipmana:1': ['3.1', '4.1'], 'tipmana:2': ['4.1'], schema: ['1.3'], silcol: ['1.3'], compl: ['3.1', '4.1'],
  transf: [], 'insus:1': [], 'insus:2': ['3.1'], omon: [], intrus: ['3.1'], joccuv: ['1.3'], 'propimg:1': ['3.1'], 'propimg:2': ['3.1', '4.1'],
  'raspuns:1': ['3.2', '4.2'], 'raspuns:2': ['3.2', '4.2'], 'raspuns:3': ['3.2'], compun: ['4.2'], alineat: ['3.1', '4.1'], dialog: ['2.3', '4.2'],
  scrisf: ['4.2'], cpart: ['3.4'], sondaj: ['2.2'], proiect: ['4.2', '4.3'],
};
for (const item of cls1bItems()) {
  const codes = CLS1B_CODES[item] ?? CLS1B_CODES[cls1bKindOf(item)!];
  const refs = codes.map((c) => school(CLR, 'I', c));
  RULES[item] = refs.length ? { I: refs.length === 1 ? refs[0] : refs } : {};
}

/**
 * ── Lot 5: the clasa a II-a sheets of Comunicare (cls2-sets.ts, cls2-pages.ts), each printing its codes in clasa a II-a only,
 * as the clasa a II-a sheets of the same kind do; conservative: a sheet with no competence that names it prints none.
 * - the text sheets (narrative, informative, poem, dialogue): II 3.2 „Identificarea mesajului unui text în care se relatează
 *   întâmplări, fenomene din universul cunoscut” (as „Citește și răspunde”, clasa a II-a);
 * - the note, the invitation, the greeting card, the postcard, the announcement, the poster: II 4.2 „Redactarea unor mesaje
 *   simple, cu respectarea convențiilor de bază” (contents „Biletul…, Felicitarea, Afișul”); the polite dialogue: II 2.3
 *   „Participarea cu interes la dialoguri, în diferite contexte de comunicare”;
 * - copying a text laid out on the page, the dictation: II 4.1 „Scrierea unor mesaje, în diverse contexte de comunicare” (as
 *   „Copiază”, clasa a II-a; contents „Transcrieri”, „Dictări”, „Așezarea textului în pagina caietului”);
 * - the stories after pictures or questions, the end of a story, the descriptions: II 4.2 (contents „Scrierea imaginativă
 *   (texte de 3-7 enunțuri), pe baza unui suport vizual … sau a unui șir de întrebări”);
 * - the syllables: II 1.3 „Identificarea sunetelor și silabelor în cuvinte…”;
 * - the kinds of sentences, the marks of a dialogue, the capital letter, s-a / s-au: II 4.2 (as „Semnul exclamării, virgula,
 *   două puncte” and the spelling sets of clasa a II-a);
 * - the table of contents: II 3.4 „Exprimarea interesului pentru lectura unor cărți adecvate vârstei” (as „Fișa cărții”;
 *   contents „Cartea. Cuprinsul unei cărți”);
 * - the word sheets (naming, traits, actions, one – many, the right form) and the dictionary print no code, as „Cuvinte cu
 *   sens asemănător” and „Alfabetul” of clasa a II-a: the programme has them only as „Acord de număr și gen, fără
 *   terminologie” under the oral competences.
 */
const CLS2_CODES: Record<string, string[]> = {
  c2txt: ['3.2'], c2scr: ['4.2'], 'c2scr:7': ['2.3'], 'c2comp:1': ['4.1'], c2comp: ['4.2'], c2desc: ['4.2'], c2sil: ['1.3'],
  'c2gram:7': ['4.2'], c2punct: ['4.2'], 'c2punct:3': ['4.1'], c2carte: ['3.4'],
};
for (const item of cls2Items()) {
  const codes = CLS2_CODES[item] ?? CLS2_CODES[cls2KindOf(item)!];
  if (!codes) continue;
  const refs = codes.map((c) => school(CLR, 'II', c));
  RULES[item] = { II: refs.length === 1 ? refs[0] : refs };
}

/**
 * The fourth lot of mathematics sheets of clasa I–II (mate4-sets.ts, mate4-pages.ts): each set is written for one class and
 * prints its codes only there, as the second lot (M2_CODES).
 * - 0–31 with two digits, the chains, the pyramids, the machine, the column: I 1.4 „Efectuarea de adunări și scăderi, mental
 *   și în scris, în concentrul 0-100…” (contents „Adunarea și scăderea în concentrul 0 – 31 / 0 – 100, fără și cu trecere peste
 *   ordin”); the column of clasa a II-a: II 1.4.
 * - The sentences in words: also I 1.6 „Utilizarea unor denumiri și simboluri matematice (termen, sumă, total, diferență…)”.
 * - „Scrie numerele care…”: I 1.1 „Scrierea, citirea și formarea numerelor până la 100” and I 1.2 „Compararea numerelor…”.
 * - The number line and the ordering: I 1.3 „Ordonarea numerelor în concentrul 0 -100, folosind poziționarea pe axa numerelor…”;
 *   the jumps on the line are additions and subtractions (1.4); ordering compares (1.2).
 */
const M4_CODES: Record<string, string[]> = {
  'o31:1': ['1.4'], 'o31:2': ['1.4'], 'o31:3': ['1.4'], 'o31:4': ['1.4'], 'o31:5': ['1.4'],
  'enunt:1': ['1.4', '1.6'], 'enunt:2': ['1.4', '1.6'],
  'scrie:1': ['1.1', '1.2'], 'scrie:2': ['1.1', '1.2'], 'scrie:3': ['1.1', '1.2'],
  'axa:1': ['1.3', '1.4'], 'axa:2': ['1.3', '1.4'],
  'ord:1': ['1.2', '1.3'], 'ord:2': ['1.2', '1.3'], 'ord:3': ['1.2', '1.3'],
  'lant:1': ['1.4'], 'lant:2': ['1.4'],
  'pir:1': ['1.4'], 'pir:2': ['1.4'],
  'masina:1': ['1.4'], 'masina:2': ['1.4'],
  'colv:1': ['1.4'], 'colv:2': ['1.4'], 'colv:3': ['1.4'],
};
for (const item of m4Items()) {
  const level = m4SetLevel(item)!;
  const codes = M4_CODES[item].map((c) => school(MEM, level, c));
  RULES[item] = { [level]: codes.length === 1 ? codes[0] : codes };
}

/**
 * The fifth lot of MEM sheets of clasa I–II (mate5-sets.ts): each set prints the codes of its class only.
 * - comparisons with a choice: I 1.2 „Compararea numerelor în concentrul 0-100” and 1.6 (<, >, =);
 * - the table of numbers and the hundred table, the nearest ten: I 1.1 „Scrierea, citirea și formarea numerelor până la 100”,
 *   1.3 „Ordonarea numerelor… folosind poziționarea pe axa numerelor, estimări, aproximări”;
 * - the family of operations, the unknown: I 1.4 „Efectuarea de adunări și scăderi, mental și în scris…” (contents „Proba
 *   adunării. Proba scăderii”) and 1.6 „Utilizarea unor denumiri și simboluri matematice (termen, sumă…)”;
 * - two-step problems: I 5.2 „Rezolvarea de probleme simple în care intervin operații de adunare sau scădere…” (contents
 *   „Probleme care se rezolvă prin două operații de adunare și/sau scădere”);
 * - lei și bani: I 6.3 / II 6.3 „Realizarea unor schimburi echivalente valoric…” (I contents „Leul (1 leu = 100 de bani);
 *   monede și bancnote”); durations: I 6.2 „Utilizarea unor unități de măsură pentru determinarea și compararea duratelor…”;
 * - orientation (the code of arrows, the lines, interior and exterior, left and right): I 2.1 „Orientarea și mișcarea în
 *   spațiu… stânga, dreapta, orizontal, vertical, oblic, interior, exterior”; figures and solids: I 2.2 „Recunoașterea unor
 *   figuri și corpuri geometrice…”;
 * - the Sun and the Earth, energy, the evaluation of the environment: I 4.1 „Formularea rezultatelor unor observații,
 *   folosind câțiva termeni științifici…” and 4.2 „Identificarea unor consecințe ale unor acțiuni, fenomene, procese simple”;
 *   saving energy also I 3.2 „Manifestarea grijii pentru comportarea corectă în relație cu mediul natural”.
 */
const M5_CODES: Record<string, string[]> = {
  cmpa: ['1.2', '1.6'], suta: ['1.1', '1.3'], famop: ['1.4', '1.6'], necun: ['1.4', '1.6'], prob2: ['5.2'], banim: ['6.3'], durata: ['6.2'],
  sageti: ['2.1'], liniio: ['2.1'], intext: ['2.1'], stdr: ['2.1'], figpct: ['2.2'], evor: ['2.1'], evfig: ['2.2'],
  evmed: ['4.1', '4.2'], terra: ['4.1', '4.2'], 'energ:1': ['4.1'], 'energ:2': ['3.2', '4.2'],
};
for (const item of m5Items()) {
  const level = m5SetLevel(item)!;
  const codes = (M5_CODES[item] ?? M5_CODES[m5KindOf(item)!]).map((c) => school(MEM, level, c));
  RULES[item] = { [level]: codes.length === 1 ? codes[0] : codes };
}

/**
 * ── Lot 6: „Rebusuri” (rebus-sets.ts), each set printing its code in its own class only; conservative:
 * - the picture crossword and the rows named after pictures (clasa I): the child names the picture and writes its sounds
 *   letter by letter, as „Scrie cuvântul sub imagine”: I 1.3 „Identificarea unor sunete, silabe, cuvinte în enunțuri rostite
 *   cu claritate” (not I 4.1: the letters are capitals of print, not handwriting);
 * - the crossword and the rows with clues to read (clasa I): I 3.1 „Citirea unor cuvinte și propoziții scurte, scrise cu
 *   litere de tipar sau de mână”;
 * - clasa pregătitoare: CP 1.3 names only the first or the last sound and the syllables, CP 3.1 words read, not written:
 *   no code; clasa a II-a: II 3.1 „Citirea unor mesaje scrise, întâlnite în mediul cunoscut” is about the messages around
 *   the child, and the vocabulary is in the contents only („Cuvântul”), as „Careul de litere” of clasa a II-a: no code.
 */
for (const item of rebusItems()) {
  const set = rebusSetOf(item)!;
  const pictures = rebusKindOf(item) === 'rebimg' || set.theme === 'imagini';
  RULES[item] = set.level === 'I' ? { I: school(CLR, 'I', pictures ? '1.3' : '3.1') } : {};
}

/**
 * The sixth lot (p6-sets.ts), the gaps of the programmes of CP–II: each set prints the codes of its class only.
 * Comunicare în limba română, clasa pregătitoare:
 * - the last sound, the first and the last sound, the words of a sentence: CP 1.3 „Identificarea sunetului inițial și/ sau
 *   final dintr-un cuvânt, a silabelor și a cuvintelor din propoziții rostite clar și rar”; the letter written in a box
 *   also CP 4.1 „Trasarea elementelor grafice și a contururilor literelor”;
 * - feelings by faces, a sign drawn for a message, a drawing that tells: CP 4.3 „Exprimarea unor idei, trăiri personale și
 *   informații prin intermediul limbajelor neconvenționale”;
 * - words of similar meaning: no code, as the other vocabulary sheets (no competence names vocabulary).
 * Comunicare în limba română, clasa a II-a: feelings and an opinion written in words: II 4.3 „Exprimarea unor idei,
 *   sentimente, păreri prin intermediul limbajelor convenționale”.
 * Matematică și explorarea mediului:
 * - the number line 0–10 / 0–31: CP 1.2 „Compararea numerelor în concentrul 0-31” (ordering), 1.3 „Ordonarea numerelor în
 *   concentrul 0-31, folosind poziționarea pe axa numerelor”, 1.4 „Efectuarea de adunări și scăderi … prin adăugarea
 *   /extragerea a 1-5 elemente” (the jumps of 2–5);
 * - repeated additions and subtractions: CP 1.5 „Efectuarea de adunări repetate/ scăderi repetate prin numărare și
 *   reprezentări obiectuale în concentrul 0-31”;
 * - what lasts longer, ieri / mâine, the parts of the day, the seasons and the months: CP 6.2 „Utilizarea unor unități de
 *   măsură pentru determinarea/ estimarea duratelor unor evenimente familiare” (contents „Ziua, săptămâna, luna: denumire,
 *   ordonare”, „Anotimpurile: denumire, ordonare”);
 * - caring for the environment: CP 3.2 „Manifestarea grijii pentru comportarea corectă în relație cu mediul familiar”, II 3.2
 *   „… în relație cu mediul natural și social”;
 * - the parts of the body of animals: CP 4.1 „Formularea unor observații asupra mediului apropiat folosind limbajul comun,
 *   reprezentări prin desene…” (contents „Plante și animale: Părți componente”);
 * - the properties of addition (the order of the terms, 0): I 1.4 „Efectuarea de adunări și scăderi, mental și în scris, în
 *   concentrul 0-100” (contents „Evidențierea proprietăților adunării (comutativitate, asociativitate, element neutru - fără
 *   precizarea terminologiei)”);
 * - the net of the cube: II 2.2 „Evidențierea unor caracteristici simple specifice formelor geometrice plane și corpurilor
 *   geometrice identificate în diferite contexte” (contents „Cub, cuboid, cilindru, sferă, con: construcție după desfășurare dată”);
 * - the numbers up to 1000: II 1.1 „Scrierea, citirea și formarea numerelor până la 1000”; comparing, ordering, the line and
 *   rounding: II 1.2 „Compararea numerelor în concentrul 0-1000”, 1.3 „Ordonarea numerelor … folosind poziționarea pe axa
 *   numerelor, estimări, aproximări”;
 * - multiplication and division: II 1.5 „Efectuarea de înmulțiri și împărțiri în concentrul 0-1000 prin adunări/scăderi
 *   repetate”, 1.6 „Utilizarea unor denumiri și simboluri matematice (… produs, factorii unui produs, cât, deîmpărțit,
 *   împărțitor…)”; their problems: II 5.2 „Rezolvarea de probleme de tipul … a·b=x; a:b=x, în concentrul 0-100…”;
 * - what living things have in common, the Earth and day and night: II 4.2 „Formularea unor consecințe rezultate în urma
 *   observării unor relații, fenomene, procese simple”, 5.1 „Sortarea, clasificarea și înregistrarea prin desene și tabele
 *   a unor date din mediul cunoscut”.
 */
const P6_CODES: Record<string, string[]> = {
  'p6fin:1': ['1.3'], 'p6fin:2': ['1.3', '4.1'], p6prop: ['1.3'], p6sin: [], p6semn: ['4.3'], p6par: ['4.3'],
  p6axa: ['1.2', '1.3', '1.4'], p6rep: ['1.5'], p6timp: ['6.2'], p6grija: ['3.2'], p6anim: ['4.1'],
  'p6mie:1': ['1.1'], 'p6mie:2': ['1.2', '1.3'], p6inm: ['1.5', '1.6'], p6prob: ['5.2'], p6vii: ['4.2', '5.1'], p6pam: ['4.2', '5.1'],
  p6adun: ['1.4'], p6desf: ['2.2'],
};
for (const item of p6Items()) {
  const level = p6SetLevel(item)!;
  const kind = p6KindOf(item)!;
  const codes = (P6_CODES[item] ?? P6_CODES[kind]).map((c) => school(P6_CLR.includes(kind) ? CLR : MEM, level, c));
  RULES[item] = { [level]: codes.length === 1 ? codes[0] : codes.length ? codes : null };
}
// grădiniță (lot 7, presc-open.ts): the last sound and its letter, the words of a sentence heard: D 3.2 „Discriminează/
// diferențiează fonetic cuvinte, silabe, sunete și asociază sunete cu litere”. Not p6fin:2 (the letters written).
for (const item of ['p6fin:1', 'p6prop:1', 'p6prop:2']) RULES[item].presc = presc('D', '3.2');

/**
 * ── Clasa a III-a și a IV-a: the Matematică sheets (m34.ts) and the Limba și literatura română sheets (r34.ts). Each set is
 * written for one class (m34SetLevel, r34SetLevel) and prints the codes of that class only; the key is the kind, and the
 * class picks the codes. Quoted: the programme text of each code (mate-iii-iv, llr-iii-iv).
 */
const SETS_34: Record<string, { programme: ProgrammeId; III?: string[]; IV?: string[] }> = {
  // „Numerele naturale”: with digits and words, place value, compare, order. 2.1 „Recunoașterea numerelor naturale din
  // concentrul 0- 10 000…” / „…0- 1 000 000…”; 2.2 „Compararea numerelor naturale…”; 2.3 „Ordonarea numerelor naturale…”
  nr: { programme: MATE, III: ['2.1', '2.2', '2.3'], IV: ['2.1', '2.2', '2.3'] },
  // the Roman numerals (contents „formarea, citirea, scrierea numerelor cu cifrele romane I, V, X”, IV „…I, V, X, L, C, D, M”):
  // reading and writing numbers, 2.1 „Recunoașterea numerelor naturale…”
  rom: { programme: MATE, III: ['2.1'], IV: ['2.1'] },
  // rounding (contents „formare, citire, scriere comparare, ordonare, rotunjire”): the nearer round number is found by
  // comparing, 2.2 „Compararea numerelor naturale…” (no specific competence names rounding: the closest one)
  rot: { programme: MATE, III: ['2.2'], IV: ['2.2'] },
  // the order of operations with brackets: additions and subtractions (2.4) with multiplications and divisions (2.5):
  // III 2.4 „Efectuarea de adunări și scăderi de numere naturale în concentrul 0 - 10 000…”, III 2.5 „Efectuarea de înmulțiri
  // de numere în concentrul 0 - 10 000 și de împărțiri folosind tabla înmulțirii…”; IV 2.4 / 2.5 the same in 0 – 1 000 000
  ops: { programme: MATE, III: ['2.4', '2.5'], IV: ['2.4', '2.5'] },
  // III 2.5 (above); IV 2.5 „Efectuarea de înmulțiri de numere în concentrul 0 - 1 000 000 când factorii au cel mult trei cifre
  // și de împărțiri la numere de o cifră sau două cifre”
  inm: { programme: MATE, III: ['2.5'], IV: ['2.5'] },
  // problems, solved and composed: 5.1 „Utilizarea terminologiei specifice și a unor simboluri matematice în rezolvarea
  // și/sau compunerea de probleme cu raționamente simple” (IV „…cu raționamente diverse”); 5.3 „Rezolvarea de probleme cu
  // operațiile aritmetice studiate, în concentrul 0 - 10 000” (IV „…0 - 1 000 000”)
  prob: { programme: MATE, III: ['5.1', '5.3'], IV: ['5.1', '5.3'] },
  // perimeter, lines, angles, polygons (contents „Perimetrul”, „unghi”, „poligoane”; IV also „Aria unei suprafețe…”, „unghiuri
  // drepte, ascuțite, obtuze”, „drepte perpendiculare, paralele”): III 3.2 „Explorarea caracteristicilor simple ale figurilor
  // și corpurilor geometrice în contexte familiare”, IV 3.2 „Explorarea caracteristicilor, relațiilor și a proprietăților
  // figurilor și corpurilor geometrice identificate în diferite contexte”
  per: { programme: MATE, III: ['3.2'], IV: ['3.2'] },
  geo: { programme: MATE, III: ['3.2'], IV: ['3.2'] },
  // tables and charts: III 5.2 „Înregistrarea în tabele a unor date observate din cotidian”; IV 5.2 „Organizarea datelor în
  // tabele și reprezentarea lor grafică”
  date: { programme: MATE, III: ['5.2'], IV: ['5.2'] },
  // patterns: III 1.1 „Observarea unor modele / regularități din cotidian, pentru crearea de raționamente proprii” (the rule
  // written, the mistake found), 1.2 „Aplicarea unei reguli pentru continuarea unor modele repetitive”; IV 1.1 „Explicarea unor
  // modele / regularități…”, 1.2 „Generarea unor modele repetitive / regularități” (a sequence made after a rule, one invented)
  sir: { programme: MATE, III: ['1.1', '1.2'], IV: ['1.1', '1.2'] },
  // ── Limba și literatura română
  // „Ascultă și răspunde” (the teacher reads, the pupils answer): III 1.1 „Extragerea unor informații de detaliu dintr-un text
  // informativ sau literar accesibil”, 1.2 „Deducerea sensului unui cuvânt prin raportare la mesajul audiat în contexte de
  // comunicare familiare”; IV 1.1 „Realizarea de deducții simple pe baza audierii unui text literar sau informativ
  // accesibil”, 1.2 „Deducerea sensului unui cuvânt prin raportare la mesajul audiat în contexte de comunicare previzibile”
  aud: { programme: LLR, III: ['1.1', '1.2'], IV: ['1.1', '1.2'] },
  // parts of speech, from a short text read (contents „intuirea claselor morfologice – substantiv, adjectiv calificativ,
  // pronume personal, verb”, „intuirea numărului, a genului”, „…a persoanei, a timpului”, „…subiectpredicat”): III 3.5
  // „Sesizarea unor regularități ale limbii pe baza textului citit”; clasa a IV-a corrects agreement mistakes in sentences
  // read: IV 3.5 „Sesizarea abaterilor din textele citite în vederea corectării acestora”
  parti: { programme: LLR, III: ['3.5'], IV: ['3.5'] },
  // spelling and punctuation applied in writing: III 4.1 „Aplicarea regulilor de despărțire în silabe la capăt de rând, de
  // ortografie și de punctuație în redactarea de text”; IV: finding and correcting the mistakes, IV 4.1 „Recunoașterea și
  // remedierea greșelilor de ortografie și de punctuație în redactarea de text”
  orto: { programme: LLR, III: ['4.1'], IV: ['4.1'] },
  punct: { programme: LLR, III: ['4.1'], IV: ['4.1'] },
  dict: { programme: LLR, III: ['4.1'], IV: ['4.1'] },
  // functional texts: III 4.2 „Redactarea unor texte funcționale simple care conțin limbaj vizual și verbal” (the invitation
  // and the poster, with their drawing); IV 4.2 „Redactarea unor texte funcționale scurte pe suport de hârtie sau digital”
  func: { programme: LLR, III: ['4.2'], IV: ['4.2'] },
  // the reading card / log: III 3.6 „Aprecierea valorii cărților”; IV 3.6 „Manifestarea interesului pentru lectura literară
  // și de informare”
  carte: { programme: LLR, III: ['3.6'], IV: ['3.6'] },
  // synonyms, antonyms, homonyms: no specific competence names them (contents: „conținuturile nu se tratează în sine”): no code
  voc: { programme: LLR },
  // ── the sets whose codes differ within a class: „lect” (the informative text of clasa a III-a has no characters to judge)
  // and „comp” (a story or a description), „fr” (what each set of fractions does)
  // III 3.1 „Extragerea unor informații de detaliu din texte informative sau literare”, 3.2 „Formularea unui răspuns emoțional
  // față de textul literar citit”, 3.3 „Formularea unei păreri despre o povestire/personajele acesteia”, 3.4 „Evaluarea
  // conținutului unui text pentru a evidenția cuvinte-cheie și alte aspecte importante ale acestuia” (the title, the key words)
  'lect:1': { programme: LLR, III: ['3.1', '3.2', '3.3', '3.4'] },
  'lect:2': { programme: LLR, III: ['3.1', '3.2', '3.3', '3.4'] },
  'lect:3': { programme: LLR, III: ['3.1', '3.4'] },
  // IV 3.1 „Formularea de concluzii simple pe baza lecturii textelor informative sau literare”, 3.2 „Asocierea elementelor
  // descoperite în textul citit cu experiențe proprii”, 3.3 „Extragerea dintr-un text a unor elemente semnificative pentru a
  // susține o opinie referitoare la mesajul citit”, 3.4 „Evaluarea elementelor textuale care conduc la înțelegerea de
  // profunzime în cadrul lecturii” (the meaning of an expression in the text)
  'lect:4': { programme: LLR, IV: ['3.1', '3.2', '3.3', '3.4'] },
  'lect:5': { programme: LLR, IV: ['3.1', '3.2', '3.3', '3.4'] },
  'lect:6': { programme: LLR, IV: ['3.1', '3.2', '3.3', '3.4'] },
  // III 4.4 „Povestirea pe scurt a unei întâmplări imaginate/ trăite”; III 4.3 „Realizarea unei scurte descrieri ale unor
  // elemente din mediul apropiat pornind de la întrebări de sprijin”; IV 4.3 „Redactarea unei descrieri tip portret pe baza
  // unui plan simplu”; IV 4.4 „Povestirea pe scurt a unei secvențe dintr-o poveste/ dintr-un film/ desen animat / a unei
  // activități/ a unei întâmplări imaginate/trăite”
  'comp:1': { programme: LLR, III: ['4.4'] },
  'comp:2': { programme: LLR, III: ['4.3'] },
  'comp:3': { programme: LLR, IV: ['4.3'] },
  'comp:4': { programme: LLR, IV: ['4.4'] },
  // fractions: III 2.1 „Recunoașterea … fracțiilor subunitare sau echiunitare, cu numitori mai mici sau egali cu 10” (shaded
  // parts, the terms); III 2.2 „Compararea … fracțiilor subunitare sau echiunitare care au același numitor…”, 2.3
  // „Ordonarea…”, 2.4 „…sau cu fracții cu același numitor”; IV 2.1 „Recunoașterea … fracțiilor cu numitori mai mici sau
  // egali cu 10, respectiv egali cu 100”, 2.2 „…fracțiilor care au același numărător sau același numitor…”, 2.4 „…sau cu numere
  // fracționare”; set 4: hundredths and 25 %, 50 %, 75 % (2.1), compared (2.2)
  'fr:1': { programme: MATE, III: ['2.1'] },
  'fr:2': { programme: MATE, III: ['2.2', '2.3', '2.4'] },
  'fr:3': { programme: MATE, IV: ['2.1', '2.2', '2.4'] },
  'fr:4': { programme: MATE, IV: ['2.1', '2.2'] },
  // units: III 4.1 „Utilizarea unor instrumente și unități de măsură standardizate, în situații concrete”, 4.2 „Operarea cu
  // unități de măsură standardizate, fără transformări”; IV 4.2 „Operarea cu unități de măsură standardizate, folosind
  // transformări”, 4.1 „…în situații concrete, inclusiv pentru validarea unor transformări” (intervals of time on the clock)
  'mas:1': { programme: MATE, III: ['4.1', '4.2'] },
  'mas:2': { programme: MATE, III: ['4.1', '4.2'] },
  'mas:3': { programme: MATE, IV: ['4.2'] },
  'mas:4': { programme: MATE, IV: ['4.1', '4.2'] },
};

/** The codes of a clasa a III-a / a IV-a sheet in a class: none outside the class its set is written for. */
function sets34(item: string, level: SchoolLevel): CompetenceRef[] {
  const setLevel = isM34Item(item) ? m34SetLevel(item) : isR34Item(item) ? r34SetLevel(item) : null;
  if (!setLevel || setLevel !== level) return [];
  const rule = SETS_34[item] ?? SETS_34[item.split(':')[0]];
  if (!rule) return [];
  return (rule[setLevel] ?? []).map((code) => school(rule.programme, setLevel, code));
}

/** Topics whose sheet does not depend on the number range (only „groups” does): the range never takes their code away. */
const RANGE_FREE = new Set(['mul', 'div', 'mulmiss', 'tables', 'tables:add', 'tables:mul', 'clock', 'clockdraw', 'week', 'months', 'calmonth', 'length', 'mass', 'ruler', 'units', 'frac', 'figures']);
/** Clasa I: „Ora (ora fixă, jumătatea de oră)”: clocks with quarters or minutes are clasa a II-a. */
const CLOCK_I = new Set(['hour', 'half']);
/** „Grupe egale” writes the multiplication only in 0–1000 (multiply.ts groupsWithProduct): II 1.5 only there. */
const GROUPS_II = 1000;

/**
 * The largest number each class works with, per the programme's contents: clasa a III-a „Numerele naturale
 * cuprinse între 0 - 10 000”, clasa a IV-a „Numerele naturale cuprinse între 0 - 1 000 000” (mate-iii-iv).
 */
export const NUMBER_LIMIT: Record<SchoolLevel, number> = { presc: 10, CP: 31, I: 100, II: 1000, III: 10000, IV: 1000000 };

function ruleKeys(config: WorksheetConfig): string[] {
  // the tables go by their operation: addition and subtraction, or multiplication and division
  if (config.category === 'math') return config.selectedItems.map((i) => (i === 'tables' ? (config.mathTables?.op === 'add' || config.mathTables?.op === 'sub' ? 'tables:add' : 'tables:mul') : i));
  // "kind:n" when one set has its own rule (sign:1, terms:3 …), else the kind
  // („Fișă recapitulativă”, mix-sets.ts, mixes topics of several programmes: no code of its own)
  if (config.category === 'games') return config.selectedItems.filter((i) => !isMixItem(i)).map((i) => (readingSetLevel(i) ? `${i.split(':').slice(0, 2).join(':')}:${readingSetLevel(i)}` : i in RULES ? i : i.split(':')[0]));
  return [config.category];
}

/**
 * The competences of this sheet for the given class: unique, all from one programme, all
 * existing in the programme data. Empty when nothing fits.
 */
/** The four plane shapes the programme names for CP and clasa I. */
const BASIC_SHAPES = new Set(['circle', 'square', 'triangle', 'rectangle']);
/** CP additions and subtractions add or take away 1–5 elements: only the 0–10 sheets fit. */
const CP_OPERATIONS = new Set(['add', 'sub', 'mix', 'addpic', 'missing', 'problems', 'three']);
/**
 * Clasa a II-a, 0–1000: „Adunarea și scăderea în concentrul 0 – 1000, fără trecere peste ordin”
 * (contents of II 1.4). These sheets carry in 0–1000 when „cu” or „amestecat” is chosen: then no
 * II code (carrying with hundreds is clasa a III-a, 0–10 000). Unset is „fără” (math.ts defaultCarry).
 */
const II_OPERATIONS = new Set(['add', 'sub', 'mix', 'missing', 'three']);
/** II 6.3 only for the money sheet of 0–1000 (the one with 200 and 500 de lei). */
const MONEY_II = 1000;

export function sheetCompetences(config: WorksheetConfig, level: SchoolLevel | undefined | null): CompetenceRef[] {
  if (!level) return [];
  // numbers beyond the class: no code, except for the topics that do not use the range
  const overRange = config.category === 'math' && (config.mathRange ?? 10) > NUMBER_LIMIT[level];
  if (overRange && !config.selectedItems.some((i) => RANGE_FREE.has(i))) return [];
  if (config.category === 'shapes' && level !== 'presc' && !config.selectedItems.every((s) => BASIC_SHAPES.has(s))) return [];
  const refs: CompetenceRef[] = [];
  if (config.category === 'letters') {
    const test = config.lesson?.test === true ? letterTestRule(config, level) : null;
    const r = test ? null : lettersRule(config, level);
    if (test) refs.push(...test);
    if (r) refs.push(r);
  } else {
    for (const item of config.category === 'games' ? config.selectedItems : []) refs.push(...sets34(item, level));
    for (const key of ruleKeys(config)) {
      // …except 0–31, where one term is always 1–5 (math.ts): CP 1.4 „Efectuarea de adunări și
      // scăderi în concentrul 0-31, prin adăugarea /extragerea a 1-5 elemente dintr-o mulțime dată”
      const cpOperations31 = level === 'CP' && config.mathRange === 31;
      if (level === 'CP' && CP_OPERATIONS.has(key) && (config.mathRange ?? 10) > 10 && !cpOperations31) continue;
      if (level === 'II' && II_OPERATIONS.has(key) && config.mathRange === 1000 && (config.mathCarry ?? 'without') !== 'without') continue;
      if (level === 'II' && key === 'money' && config.mathRange !== MONEY_II) continue;
      if (overRange && !RANGE_FREE.has(key)) continue;
      if (level === 'I' && (key === 'clock' || key === 'clockdraw') && !CLOCK_I.has(config.mathClock ?? 'half')) continue;
      if (level === 'II' && key === 'groups' && config.mathRange !== GROUPS_II) continue;
      const r = RULES[key]?.[level];
      if (r) refs.push(...(Array.isArray(r) ? r : [r]));
    }
  }
  const seen = new Set<string>();
  const unique = refs.filter((r) => {
    const k = `${r.programme}|${r.domain ?? ''}|${r.code}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return Boolean(findCompetence(r));
  });
  // one programme per label: keep the programme of the first match
  return unique.filter((r) => r.programme === unique[0]?.programme).sort((a, b) => `${a.domain ?? ''}${a.code}`.localeCompare(`${b.domain ?? ''}${b.code}`, 'ro', { numeric: true }));
}

const SUBJECT: Record<ProgrammeId, string> = {
  'et-presc': 'Curriculum pentru educație timpurie',
  'clr-p-ii': 'Comunicare în limba română',
  'mem-p-ii': 'Matematică și explorarea mediului',
  'llr-iii-iv': 'Limba și literatura română',
  'mate-iii-iv': 'Matematică',
  'avap-p-ii': 'Arte vizuale și abilități practice',
  'dp-p-ii': 'Dezvoltare personală',
  'lm-p-ii': 'Comunicare în limba modernă 1',
};
const LEVEL_NAME: Record<Level, string> = {
  '3-6': 'nivel preșcolar',
  CP: 'clasa pregătitoare',
  I: 'clasa I',
  II: 'clasa a II-a',
  III: 'clasa a III-a',
  IV: 'clasa a IV-a',
};

/**
 * The line printed on the sheet: „Competența specifică 4.1 · Comunicare în limba română, clasa pregătitoare”,
 * „Competențele specifice 1.2, 1.4 · …”, „Comportament vizat D.3.4 · Curriculum pentru educație timpurie,
 * nivel preșcolar”. Null when nothing fits.
 */
export function sheetCompetenceLabel(config: WorksheetConfig, level: SchoolLevel | undefined | null): string | null {
  const refs = sheetCompetences(config, level);
  if (!refs.length) return null;
  const first = refs[0];
  const where = `${SUBJECT[first.programme]}, ${LEVEL_NAME[first.level]}`;
  if (first.programme === 'et-presc') {
    // as teachers write it in their plans: „Comportament vizat D.3.4”
    const codes = refs.map((r) => `${r.domain}.${r.code}`).join(', ');
    return `${refs.length === 1 ? 'Comportament vizat' : 'Comportamente vizate'} ${codes} · ${where}`;
  }
  // „specifică”: never mistaken for general competence 4
  const codes = refs.map((r) => r.code).join(', ');
  return `${refs.length === 1 ? 'Competența specifică' : 'Competențele specifice'} ${codes} · ${where}`;
}
