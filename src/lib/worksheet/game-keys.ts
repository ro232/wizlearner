import type { Tier, WorksheetConfig } from '@/types';
import { getGlyph, normalizeKey } from '@/lib/glyphs/data';
import { isItemAllowed } from '@/lib/access';
import { activityLabel, countSet, findGrid, isActivityItem } from './activities';
import { caseOf, firstSet, soundSet, splitSet, sylSet } from './phonology-pages';
import { SORT_SETS, gridLayout, groupSet, oddRows, sceneLayout, sortPictures } from './sorting-pages';
import { prescPosKey } from './presc-pos';
import { CATEGORY_NAMES } from './sorting';
import { readingKeySection } from './reading-pages';
import { wordKeySection } from './words-pages';
import { answerKeyPages, type KeySection } from './answer-key';
import { funKeyExtras, funKeySection } from './fun-pages';
import { exploreKeySection } from './explore-pages';
import { subjectKeyExtras, subjectKeySection } from './subjects-pages';
import { clrKeySection } from './clr-pages';
import { memKeySection } from './mem-pages';
import { m34KeySection } from './m34-pages';
import { r34KeySection } from './r34-pages';
import { moreKeySection } from './more-pages';
import { fise2KeyExtras, fise2KeySection } from './fise2-pages';
import { sirKeyExtras, sirKeySection } from './siruri-pages';
import { ortKeySection } from './orto-pages';
import { m2KeySection } from './mate2-pages';
import { litruKeySection } from './litru-pages';
import { stiKeySection } from './stiinte-pages';
// ── lot 4, clasa I (cls1-pages.ts)
import { cls1KeySection } from './cls1-pages';
// ── lot 5, clasa I, Comunicare (cls1b-pages.ts)
import { cls1bKeySection } from './cls1b-pages';
// ── lot 5, clasa a II-a (cls2-pages.ts)
import { cls2KeySection } from './cls2-pages';
import { m4KeySection } from './mate4-pages';
import { m5KeySection } from './mate5-pages';
// ── lot 6, „Rebusuri” (rebus-pages.ts)
import { rebusKeyExtras, rebusKeySection } from './rebus-pages';
import { p6KeySection } from './p6-pages';
import { mixKeySection } from './mix-pages';
import { testKeySection } from './test-pages';
import { litKeySection } from './lit-pages';
import { variantOf, withVariant } from './variant';
import { mulSignOf, withMulSign } from './mul-sign';
import { taughtOf, taughtOrderOf, withTaught } from './taught';

/**
 * The answers of the game pages („Jocuri”) for the answers page: read from the same functions
 * that lay the pages out (findGrid, countSet, soundSet, firstSet, sylSet, splitSet, sortPictures,
 * oddRows, groupSet, sceneLayout, gridLayout), so they always match the drawing.
 *
 * „Unește punctele” and „Desenează unde ți se cere” (pos:5, pos:6) have no single answer: no section.
 * Neither do „Citește și desenează” and „Copiază” (read:draw, read:copy).
 */

const list = (xs: string[]) => xs.join(', ');

/**
 * The section of one game item, or null when the item has nothing to check: the answers of the sheet's variant
 * (variant.ts), its multiplications written with the sheet's sign (mul-sign.ts).
 */
export function gameKeySection(config: WorksheetConfig, item: string): KeySection | null {
  return withMulSign(mulSignOf(config), () => withVariant(variantOf(config), () => withTaught(taughtOf(config), () => keySection(config, item), taughtOrderOf(config))));
}

function keySection(config: WorksheetConfig, item: string): KeySection | null {
  // „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku pentru copii” (fise2-pages.ts)
  const fise2 = fise2KeySection(config, item);
  if (fise2) return fise2;
  // „Șiruri cu imagini” (siruri-pages.ts)
  const sir = sirKeySection(item);
  if (sir) return sir;
  // the spelling, punctuation and vocabulary sheets of CP–II (orto-pages.ts)
  const ort = ortKeySection(item);
  if (ort) return ort;
  // the second lot of mathematics sheets of CP–II (mate2-pages.ts)
  const m2 = m2KeySection(item);
  if (m2) return m2;
  // the litre sheets of clasa I (litru-pages.ts)
  const litru = litruKeySection(item);
  if (litru) return litru;
  // the science sheets of CP–II (stiinte-pages.ts)
  const sti = stiKeySection(item);
  if (sti) return sti;
  // ── lot 4: the clasa I sheets (cls1-pages.ts)
  const cls1 = cls1KeySection(item);
  if (cls1) return cls1;
  // ── lot 5: the clasa I sheets of Comunicare (cls1b-pages.ts)
  const cls1b = cls1bKeySection(item);
  if (cls1b) return cls1b;
  // ── lot 5: the clasa a II-a sheets (cls2-pages.ts)
  const cls2 = cls2KeySection(item);
  if (cls2) return cls2;
  // the fourth lot of mathematics sheets of clasa I–II (mate4-pages.ts)
  const m4 = m4KeySection(item);
  if (m4) return m4;
  // the fifth lot of MEM sheets of clasa I–II (mate5-pages.ts)
  const m5 = m5KeySection(item);
  if (m5) return m5;
  // ── lot 6: „Rebusuri” (rebus-pages.ts)
  const rebus = rebusKeySection(item);
  if (rebus) return rebus;
  // the sixth lot: the gaps of the programmes of CP–II (p6-pages.ts)
  const p6 = p6KeySection(item);
  if (p6) return p6;
  // „Fișă recapitulativă” (mix-pages.ts): its topics are in the config
  const mix = testKeySection(config, item) ?? mixKeySection(config, item);
  if (mix) return mix;
  const [kind, arg = ''] = item.split(':');
  const n = Number(arg);
  switch (kind) {
    case 'find': {
      const target = normalizeKey(arg);
      if (!getGlyph(target)) return null;
      const lower = config.letterMode === 'lowercase';
      const t = lower ? target.toLowerCase() : target;
      const found = findGrid(target, lower, config.curriculumLevel === 'presc').filter((l) => l === t).length;
      return { title: `Găsește litera ${t}`, entries: [`Litera ${t} apare de ${found} ori.`], perLine: 1 };
    }
    case 'count': {
      const { numbers } = countSet(n);
      return { title: `Numără și scrie (1–${n})`, entries: [`De sus în jos: ${list(numbers.map(String))}.`], perLine: 1 };
    }
    case 'sound': {
      const { words } = soundSet(arg);
      const yes = words.filter((w) => w.initial === arg).map((w) => w.word);
      const no = words.filter((w) => w.initial !== arg).map((w) => w.word);
      return {
        title: `Sunetul de la început: ${arg}`,
        entries: [`Se încercuiesc (${yes.length}): ${list(yes)}.`, `Nu se încercuiesc: ${list(no)}.`],
        perLine: 1,
      };
    }
    case 'first':
      return { title: activityLabel(item), entries: firstSet(n).map((w) => `${caseOf(config, w.word)} – ${caseOf(config, w.initial)}`), perLine: 4, numbered: true };
    case 'syl':
      return { title: activityLabel(item), entries: sylSet(n).map((w) => `${caseOf(config, w.syllables.join('-'))} (${w.syllables.length})`), perLine: 4, numbered: true };
    case 'split':
      return { title: activityLabel(item), entries: splitSet(n).map((w) => caseOf(config, w.syllables.join('-'))), perLine: 4, numbered: true };
    case 'sort': {
      const def = SORT_SETS[n - 1];
      const pics = sortPictures(n);
      // the pictures have no numbers on the page: counted from the top, as the adult reads them
      const entries = def.groups.map((g, gi) => {
        const mine = pics.map((p, i) => ({ p, at: i + 1 })).filter(({ p }) => p.group === gi);
        const what = def.by === 'shape' ? mine.map(({ at }) => String(at)) : mine.map(({ p, at }) => `${at}. ${p.word}`);
        return `${g.label.join(' ')}: ${list(what)}`;
      });
      return { title: activityLabel(item), entries: ['Imaginile, numărate de sus în jos:', ...entries], perLine: 1 };
    }
    case 'odd':
      return { title: activityLabel(item), entries: oddRows(n).map((r) => `${r.objects[r.intruder].word} (celelalte: ${CATEGORY_NAMES[r.cat]})`), perLine: 2, numbered: true };
    case 'group':
      return { title: activityLabel(item), entries: [list(groupSet(n, 0).kinds.map((k) => `${k.object.word}: ${k.count}`))], perLine: 1 };
    case 'pos': {
      if (n === 7) return { title: activityLabel(item), entries: prescPosKey(), perLine: 2, numbered: true };
      if (n > 4) return null; // drawings: nothing to check
      const questions = n <= 2 ? sceneLayout(n, 0).questions : gridLayout(n, 0).questions;
      return { title: activityLabel(item), entries: questions.map((q) => q.answer.word), perLine: 5, numbered: true };
    }
    // „Citire și scriere” (reading-pages.ts): nothing for „Citește și desenează” and „Copiază”
    case 'read':
      return readingKeySection(config, item);
    // the fun preschool sheets and „Explorarea mediului”: nothing for „Urmărește linia”
    default:
      // and the sheets that fill the gaps of the programme: nothing for the messages the child writes (note:1–3)
      // grădiniță (lot 7): the sets of clasa pregătitoare of „Ascultă și răspunde” are named for the group
      if (config.curriculumLevel === 'presc' && item.startsWith('listen:')) {
        const s = clrKeySection(item);
        return s && { ...s, title: s.title.replace('(clasa pregătitoare, ', '(grădiniță, ') };
      }
      return wordKeySection(config, item) ?? funKeySection(item) ?? exploreKeySection(item) ?? clrKeySection(item) ?? memKeySection(item) ?? subjectKeySection(item, config.curriculumLevel === 'presc') ?? m34KeySection(item) ?? r34KeySection(item) ?? moreKeySection(config, item) ?? litKeySection(config, item);
  }
}

/** The sections of the game pages of this sheet, in page order (only the items the page builder draws). */
export function gameKeySections(config: WorksheetConfig, tier: Tier): KeySection[] {
  return config.selectedItems
    .filter((item) => isActivityItem(item) && isItemAllowed(item, 'games', tier))
    .map((item) => gameKeySection(config, item))
    .filter((s): s is KeySection => !!s);
}

/** The answers pages of a games sheet (none when no page has answers). */
export function gameAnswerPages(config: WorksheetConfig, tier: Tier) {
  const sections = gameKeySections(config, tier);
  // the mazes with their path and the scenes with the differences circled, under the answers
  const drawn = config.selectedItems.filter((item) => isActivityItem(item) && isItemAllowed(item, 'games', tier));
  // … and the finished symmetric drawings (subjects-pages.ts)
  const extras = [...funKeyExtras(drawn, variantOf(config)), ...subjectKeyExtras(drawn)];
  // … the word searches with their words marked, the sudoku solved (fise2-pages.ts), in the sheet's variant
  extras.push(...withVariant(variantOf(config), () => fise2KeyExtras(config, drawn)));
  // … and the picture patterns solved (siruri-pages.ts)
  extras.push(...withVariant(variantOf(config), () => sirKeyExtras(drawn)));
  // … and the crosswords filled in (rebus-pages.ts)
  extras.push(...withVariant(variantOf(config), () => rebusKeyExtras(drawn)));
  return sections.length ? answerKeyPages(config, sections, extras) : [];
}
