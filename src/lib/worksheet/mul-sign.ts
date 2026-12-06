import type { WorksheetConfig } from '@/types';

/**
 * „Semnul înmulțirii”: the multiplication is printed with the dot „·” (the default, as on every sheet
 * of the site so far) or with the cross „×”, as the teacher chooses (`config.mulSign === 'x'`).
 *
 * Only the operator changes: a „·” used as a separator in a title or a footer („Competența 4.1 · …”,
 * „continuare · …”) is never touched, because the sign is not a text replacement — every builder that
 * prints a multiplication asks for the sign here when it writes the operator.
 *
 * The sign reaches the builders the same way the variant does (variant.ts):
 * - the small pure builders take it as an argument, defaulting to the sign of the build in progress
 *   (`mulExercises(…, sign)`, `rowText(op, row, sign)`);
 * - `buildWorksheetPages` wraps the whole build (pages, answers, evaluation) in `withMulSign`, so a page
 *   and its answers always agree. Inside the builders the internal token of a multiplication stays „·”
 *   where a builder computes with it (mem.ts evalOp); it becomes the chosen sign where it is printed.
 *
 * Building is synchronous, so the sign of the build in progress is a plain module variable. Outside a
 * build it is „·”: every sheet without the setting stays byte for byte what it was.
 */

export const DOT = '·';
export const CROSS = '×';
export type MulSign = typeof DOT | typeof CROSS;

let current: MulSign = DOT;

/** The sign a configuration asks for: „×” only for `mulSign: 'x'`, „·” otherwise (unset, old sheets). */
export function mulSignOf(config: Pick<WorksheetConfig, 'mulSign'> | null | undefined): MulSign {
  return config?.mulSign === 'x' ? CROSS : DOT;
}

/** The multiplication sign of the sheet being built („·” outside a build). */
export function times(): MulSign {
  return current;
}

/** Run `fn` with `sign` as the multiplication sign of every builder called without one. */
export function withMulSign<T>(sign: MulSign, fn: () => T): T {
  const before = current;
  current = sign === CROSS ? CROSS : DOT;
  try {
    return fn();
  } finally {
    current = before;
  }
}

/**
 * A math text whose internal multiplication token „·” is printed with `sign`. Only for texts that are
 * nothing but math content built from that token (an operation, a rule „· 2”): never for a title,
 * a footer or any text that may hold a „·” separator.
 */
export function shownSign(text: string, sign: MulSign = current): string {
  return sign === DOT ? text : text.replace(/·/g, sign);
}
