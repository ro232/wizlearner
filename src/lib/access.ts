import type { ContentCategory, Tier } from '@/types';
import { FREE_LIMITS } from '@/lib/constants';
import { baseLetter, normalizeKey } from '@/lib/glyphs/data';
import { READING_LEVELS, type ReadKind } from '@/lib/worksheet/reading';
import { isFunItem } from '@/lib/worksheet/fun';
import { isExploreItem } from '@/lib/worksheet/explore';
import { isSubjectItem } from '@/lib/worksheet/subjects';
import { isClrItem, isFreeClrItem } from '@/lib/worksheet/clr';
import { isFreeMemItem, isMemItem } from '@/lib/worksheet/mem';
import { isFreeM34Item, isM34Item } from '@/lib/worksheet/m34';
import { isFreeR34Item, isR34Item } from '@/lib/worksheet/r34';
import { isFreeWordItem, isWordItem } from '@/lib/worksheet/word-sets';
import { isEn2Item } from '@/lib/worksheet/en2';
import { isFreeMoreItem, isMoreItem } from '@/lib/worksheet/more-sets';
import { isFise2Item, isFreeFise2Item } from '@/lib/worksheet/fise2-sets';
import { isFreeSirItem, isSirItem } from '@/lib/worksheet/siruri-sets';
import { isFreeOrtItem, isOrtItem } from '@/lib/worksheet/orto-sets';
import { isFreeM2Item, isM2Item } from '@/lib/worksheet/mate2-sets';
import { isFreeLitruItem, isLitruItem } from '@/lib/worksheet/litru-sets';
import { isFreeStiItem, isStiItem } from '@/lib/worksheet/stiinte-sets';
import { isCls1Item, isFreeCls1Item } from '@/lib/worksheet/cls1-sets';
import { isCls1bItem, isFreeCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { isCls2Item, isFreeCls2Item } from '@/lib/worksheet/cls2-sets';
import { isFreeM4Item, isM4Item } from '@/lib/worksheet/mate4-sets';
import { isFreeM5Item, isM5Item } from '@/lib/worksheet/mate5-sets';
import { isFreeRebusItem, isRebusItem } from '@/lib/worksheet/rebus-sets';
import { isDesenItem, isFreeDesenItem } from '@/lib/worksheet/desen-sets';
import { isFreeP6Item, isP6Item } from '@/lib/worksheet/p6-sets';
import { isFreeMixItem, isMixItem } from '@/lib/worksheet/mix-sets';
import { isFreeLitItem, isLitItem } from '@/lib/worksheet/lit-sets';

/**
 * One place that decides whether an item is usable on a tier. The item picker,
 * the custom-word box and the page builder all ask here, so a locked letter
 * cannot reach a free PDF by another route (e.g. typing a word that contains it).
 *
 * This is a convenience gate in the browser, not a security boundary: the paid
 * tier itself is only ever set on the server (see supabase/migrations).
 */
/** On the free plan the group sheets (/grupa) can be tried with this many children. */
export const FREE_GROUP_LIMIT = 3;
/** How many children of a list (already capped at MAX_CHILDREN) get a sheet on this tier. */
export const groupSheetCount = (tier: Tier, children: number): number => (tier === 'free' ? Math.min(children, FREE_GROUP_LIMIT) : children);

/** Math sheets of the full plan only (a test checks they match math.ts PAID_MATH_TYPES). */
const PAID_MATH_ITEMS: readonly string[] = ['calmonth', 'units', 'frac'];

export function isItemAllowed(item: string, category: ContentCategory, tier: Tier): boolean {
  if (tier !== 'free') return true;
  switch (category) {
    case 'letters': {
      // "Aa", "ă", "Ș": every letter in the item must be a free one (Ă/Â count as A, Ș as S …).
      for (const ch of normalizeKey(item)) {
        if (!(FREE_LIMITS.letters as readonly string[]).includes(baseLetter(ch))) return false;
      }
      return true;
    }
    case 'numbers':
      return (FREE_LIMITS.numbers as readonly string[]).includes(item);
    case 'shapes':
      return (FREE_LIMITS.shapes as readonly string[]).includes(item);
    case 'prewrite':
      return (FREE_LIMITS.prewrite as readonly string[]).includes(item);
    case 'games': {
      // Free: find a free letter, count to 5, connect the dots of the star.
      const [kind, arg = ''] = item.split(':');
      // „Socotim cu imagini”, „Compară grupurile”, „Careul de litere”, „Sudoku” (fise2-sets.ts): the first set of each class,
      // the first theme; the letter's word search by its letter
      if (isFise2Item(item)) return isFreeFise2Item(item, (l) => isItemAllowed(l, 'letters', tier));
      // „Șiruri cu imagini” (siruri-sets.ts): the first set of each class (grădiniță, clasa pregătitoare)
      if (isSirItem(item)) return isFreeSirItem(item);
      // spelling, punctuation, vocabulary of CP–II (orto-sets.ts): the first set of each class of each kind
      if (isOrtItem(item)) return isFreeOrtItem(item);
      // the second lot of mathematics sheets of CP–II (mate2-sets.ts): the first set of each class of each kind
      if (isM2Item(item)) return isFreeM2Item(item);
      // the litre sheets of clasa I (litru-sets.ts): all free
      if (isLitruItem(item)) return isFreeLitruItem(item);
      // the science sheets of CP–II (stiinte-sets.ts): the first set of each class of each kind
      if (isStiItem(item)) return isFreeStiItem(item);
      // ── lot 4, clasa I (cls1-sets.ts): the first set of each kind; a letter sheet when its letter is free
      if (isCls1Item(item)) return isFreeCls1Item(item, (l) => isItemAllowed(l, 'letters', tier));
      // ── lot 5, clasa I, Comunicare (cls1b-sets.ts): the first set of each kind; the reading sheets of m, n, i, e
      if (isCls1bItem(item)) return isFreeCls1bItem(item);
      // ── lot 5, clasa a II-a (cls2-sets.ts): the first set of each kind
      if (isCls2Item(item)) return isFreeCls2Item(item);
      // the fourth lot of mathematics sheets of clasa I–II (mate4-sets.ts): the first set of each class of each kind
      if (isM4Item(item)) return isFreeM4Item(item);
      // the fifth lot of MEM sheets of clasa I–II (mate5-sets.ts): the first set of each class of each kind
      if (isM5Item(item)) return isFreeM5Item(item);
      // ── lot 6, „Rebusuri” (rebus-sets.ts): the first set of each class of each kind
      if (isRebusItem(item)) return isFreeRebusItem(item);
      // „Colorează” (desen-sets.ts): every layout of the first theme
      if (isDesenItem(item)) return isFreeDesenItem(item);
      // the sixth lot, the gaps of the programmes of CP–II (p6-sets.ts): the first set of each class of each kind
      if (isP6Item(item)) return isFreeP6Item(item);
      // „Fișă recapitulativă” (mix-sets.ts): free, as „Fișă din poză” that makes it
      if (isMixItem(item)) return isFreeMixItem(item);
      // „Calculează și colorează” of clasa I (fun-pages.ts colsum:7–8): the first set of the class
      if (item === 'colsum:7') return true;
      if (kind === 'find') return isItemAllowed(arg, 'letters', tier);
      // „Sunete și silabe”: the sounds A–E and set 1 of each exercise (made of A–E words)
      if (kind === 'sound') return isItemAllowed(arg, 'letters', tier);
      if (kind === 'first' || kind === 'syl' || kind === 'split') return arg === '1';
      // sorting, grouping and spatial orientation: set 1 of each
      if (kind === 'sort' || kind === 'odd' || kind === 'group' || kind === 'pos') return arg === '1';
      // the fun preschool sheets and „Explorarea mediului”: set 1 of each (fun.ts, explore.ts)
      if ((isFunItem(item) || isExploreItem(item)) && arg === '1') return true;
      // Arte vizuale, Dezvoltare personală, limba engleză: set 1 of each (subjects.ts)
      if (isSubjectItem(item) && arg === '1') return true;
      // the sheets that fill the gaps of the programme: set 1 of each kind, the first set of each class (clr.ts, mem.ts)
      if (isClrItem(item)) return isFreeClrItem(item);
      if (isMemItem(item)) return isFreeMemItem(item);
      // clasa a III-a și a IV-a (m34.ts): the first set of each class of each kind
      if (isM34Item(item)) return isFreeM34Item(item);
      if (isR34Item(item)) return isFreeR34Item(item);
      // „Test de antrenament EN II”: the three tests are free in their first variant; the other variants are on the full plan (en2-pages.ts)
      if (isEn2Item(item)) return true;
      // „Citire și scriere” ("read:<kind>:<set>"): the first set of each class (CP 1, I 1, II 1) of each kind
      // the word work of „Citire și scriere” (word-sets.ts): the first set of each class of each kind, the same rule
      if (isWordItem(item)) return isFreeWordItem(item);
      // „Găsește greșeala”, the problems with names, „Pare și impare”, „Compară o sumă” (more-sets.ts): the same rule; „o literă” by its letter
      if (isMoreItem(item)) return isFreeMoreItem(item, (l) => isItemAllowed(l, 'letters', tier));
      // „Completează textul”, „Vocalele”, „Cu ce sunet începe?”, „Lipește silabele” (lit-sets.ts): the same rule; the teacher's text is free
      if (isLitItem(item)) return isFreeLitItem(item);
      if (kind === 'read') {
        const levels = READING_LEVELS[arg as ReadKind];
        const n = Number(item.split(':')[2]);
        return !!levels && levels.indexOf(levels[n - 1]) === n - 1;
      }
      return item === 'count:5' || item === 'dots:star';
    }
    case 'math':
      // every exercise type is free; numbers above 10 are part of the full plan (see buildMathPages), and so
      // are the other tables than 2, quarters and minutes on the clock (math.ts topicOptions) and three
      // clasa a II-a topics: the month's calendar, units of measure, halves and quarters (PAID_MATH_TYPES)
      return !PAID_MATH_ITEMS.includes(item);
    default:
      return false;
  }
}
