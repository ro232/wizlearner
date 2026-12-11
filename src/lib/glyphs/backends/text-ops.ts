import type { DrawOp, PageOps } from '../types';
import { flattenOps, type FlatOp } from '../geometry';

/**
 * The text ops of a page, as the Word export (docx.ts) and the editor on the sheet (editor/sheet-edits.ts) see them.
 * Apart from docx.ts so that the editor does not carry the Word library: it is loaded only for a download in Word.
 */

export type TextOp = Extract<FlatOp, { t: 'text' }>;

/** Text the docx can carry as editable text (emoji are dropped, rotated text goes into the picture). */
export const isEditableText = (op: TextOp) => !op.emoji && !op.rotate;

/** The page's ops split into the picture (everything but its text) and the text ops. */
export function splitPage(page: PageOps): { picture: PageOps; texts: TextOp[] } {
  const picture: DrawOp[] = [];
  const texts: TextOp[] = [];
  for (const op of flattenOps(page.ops)) {
    if (op.t !== 'text') picture.push(op);
    else if (isEditableText(op)) texts.push(op);
    else if (!op.emoji) picture.push(op);
  }
  return { picture: { width: page.width, height: page.height, ops: picture }, texts };
}

/** Where jsPDF puts the baseline of a text op (its default line height factor is 1.15). */
export function baselineOf(op: TextOp): number {
  if (op.baseline === 'middle') return op.y + op.size * 0.35;
  if (op.baseline === 'top') return op.y + op.size * 0.85;
  return op.y;
}
