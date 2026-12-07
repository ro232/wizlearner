import type { DrawOp, PageOps } from '@/lib/glyphs/types';
import type { Tier, WorksheetConfig } from '@/types';
import { isItemAllowed } from '@/lib/access';
import { buildActivityPages } from './activities';
import { adultNote, footer, frame, H, W, M } from './page-kit';
import { WORD_KIND_TITLES, missBlock, missHelp, missInstruction, missWords, MISS_BOTTOM, MISS_TOP } from './words-pages';
import { composeOf, dividerOp, freeAreaOps, hasBlockLayout, isComposableItem, secondHeadingOps, splitRoom, type ComposeSettings } from './compose';
import { isPicMathItem } from './fise2-sets';
import { composedPicPage, isComposedPic } from './socotim-pages';

/**
 * „Aranjarea paginii” on the game pages (compose.ts): „Completează literele care lipsesc” (miss:1–6) in one or two
 * columns, in 3/4 or 1/2 of the page, with free space or a second set under it. The other games keep their page.
 */

const missN = (item: string): number | null => (/^miss:[1-6]$/.test(item) ? Number(item.slice(5)) : null);

/** The second set of a page, when it is one this tier draws. */
function secondMiss(c: ComposeSettings, tier: Tier): number | null {
  const n = c.second ? missN(c.second) : null;
  return n && isItemAllowed(c.second!, 'games', tier) ? n : null;
}

/** A page of missing letters laid out as the teacher asked; `fits` is false when a block is under its smallest size. */
function composedMissPage(config: WorksheetConfig, tier: Tier, n: number, c: ComposeSettings): { page: PageOps; fits: boolean } {
  const ops: DrawOp[] = [];
  const top = frame(ops, config, WORD_KIND_TITLES.miss, missInstruction(n), missHelp(n));
  const cols = c.cols === 1 || c.cols === 2 ? c.cols : undefined;
  const split = c.share < 1 ? splitRoom(top, MISS_BOTTOM, c.share) : null;
  let fits = missBlock(ops, config, n, top, split ? split.first[1] : MISS_BOTTOM, cols);
  const words = [missWords(n).join(', ')];
  if (split) {
    ops.push(dividerOp(M, W - M, split.line));
    const [t2, b2] = split.rest;
    const m = secondMiss(c, tier);
    if (m) {
      const heading = secondHeadingOps(missInstruction(m), M, t2, W - 2 * M);
      ops.push(...heading.ops);
      fits = missBlock(ops, config, m, t2 + heading.height, b2, cols) && fits;
      words.push(missWords(m).join(', '));
    } else ops.push(...freeAreaOps(c.rest, M, W - M, t2, b2));
  }
  adultNote(ops, words.length > 1 ? `Imaginile, în ordine — sus: ${words[0]}; jos: ${words[1]}.` : `Imaginile, în ordine: ${words[0]}.`);
  footer(ops, tier);
  return { page: { width: W, height: H, ops }, fits };
}

/** The pupils' pages of a game sheet, laid out as the teacher asked: the composable sets composed, the others as always. */
export function composedGamePages(config: WorksheetConfig, tier: Tier): PageOps[] {
  const c = composeOf(config);
  const allowed = (item: string) => isItemAllowed(item, 'games', tier);
  if (!hasBlockLayout(c)) return buildActivityPages(config, tier, allowed);
  const pages: PageOps[] = [];
  for (const item of config.selectedItems) {
    const n = missN(item);
    if (n && allowed(item) && isComposableItem('games', item)) pages.push(composedMissPage(config, tier, n, c).page);
    // the scenes of „Socotim cu imagini”, the rows of „Compară grupurile” (socotim-pages.ts)
    else if (isPicMathItem(item) && allowed(item) && isComposedPic(c)) pages.push(composedPicPage(config, tier, item, allowed).page);
    else pages.push(...buildActivityPages({ ...config, selectedItems: [item] }, tier, allowed));
  }
  return pages;
}

/** The items whose answers the answers page lists: the chosen ones, and the second set of the composed pages. */
export function gameAnswerItems(config: WorksheetConfig, tier: Tier): string[] {
  const c = composeOf(config);
  const m = secondMiss(c, tier);
  const composes = config.selectedItems.some((i) => missN(i) !== null);
  return m && composes && !config.selectedItems.includes(c.second!) ? [...config.selectedItems, c.second!] : config.selectedItems;
}

/** What goes wrong with the layout asked for, in words for the controls (null: it fits). */
export function gamesLayoutProblem(config: WorksheetConfig, tier: Tier): string | null {
  const c = composeOf(config);
  if (!hasBlockLayout(c)) return null;
  for (const item of config.selectedItems) {
    if (isPicMathItem(item) && isComposedPic(c) && !composedPicPage(config, tier, item, (i) => isItemAllowed(i, 'games', tier)).fits) {
      return c.cols === 2 ? 'Imaginile nu încap destul de mari pe două coloane (până la 20 sunt prea multe). Alege o coloană; până atunci, fișa are o coloană.' : 'Imaginile nu încap destul de mari în această parte a paginii. Alege „Toată” sau „3/4”.';
    }
    const n = missN(item);
    if (!n) continue;
    if (!composedMissPage(config, tier, n, c).fits) {
      return c.cols === 2
        ? 'Cuvintele lungi nu încap mari pe două coloane. Alege o coloană sau o parte mai mare din pagină.'
        : 'Cartonașele nu încap mari în această parte a paginii. Alege „Toată” sau „3/4”, ori două coloane.';
    }
  }
  return null;
}

/** The top of the cards on a page of missing letters (for the tests). */
export const MISS_AREA = { top: MISS_TOP, bottom: MISS_BOTTOM };
