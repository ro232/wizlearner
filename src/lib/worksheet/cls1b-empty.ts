import type { DrawOp } from '@/lib/glyphs/types';
import { INK } from './rows';
import { M, W, fitSize } from './page-kit';
import { currentTaught } from './taught';

/**
 * „Doar literele învățate” (taught.ts) on the clasa I sheets of the fourth and fifth lot: with the first letters taught a
 * task may keep no word at all. Such a task is left off the page, and a page left with no task says why (the sheets are
 * never changed with the setting off: no task is ever empty then).
 */
export function isEmptyTask(task: { t: string } & Record<string, unknown>): boolean {
  const list = (k: string) => (Array.isArray(task[k]) ? (task[k] as unknown[]).length : -1);
  for (const k of ['cards', 'rows', 'items', 'words', 'sentences', 'lines', 'left', 'text']) {
    if (k === 'rows' && typeof task.rows === 'number') continue;
    if (k === 'text' && task.t !== 'dict') continue;
    if (list(k) === 0) return true;
  }
  return false;
}

/** The lines of a page whose every task was left empty by the letters taught. */
export function tooFewOps(ops: DrawOp[], top: number): void {
  const t = currentTaught();
  const lines = [
    'Încă nu sunt destule cuvinte doar cu literele învățate.',
    t ? `Literele învățate până acum: ${[...t.units].join(' ')}.` : '',
    'Alege o literă mai târzie la „Doar literele învățate” sau o fișă de citit.',
  ].filter(Boolean);
  lines.forEach((l, i) => ops.push({ t: 'text', x: W / 2, y: top + 30 + i * 9, text: l, size: fitSize(l, 4.8, W - 2 * M), fill: INK, weight: i ? undefined : 'bold', align: 'center' }));
}
