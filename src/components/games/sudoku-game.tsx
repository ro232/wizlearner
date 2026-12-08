'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import type { GameLevel } from '@/lib/games/catalog';
import { clashes, peersOf, sudokuKeys, sudokuPuzzle } from '@/lib/games/sudoku';
import { Picture, usePictures } from './pictures';
import { Feedback, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Sudoku cu imagini”: a square with pictures, 3 × 3 with three pictures (level 0) or 4 × 4 with four.
 * The child taps an empty cell (the first one is chosen already), then one of the pictures below.
 * Every picture is checked as it is placed: a wrong one does not stay, and if the same picture is
 * already in that row, column or box, those cells are ringed in soft yellow. After two wrong tries on
 * a cell the right picture glows. Done well = a cell filled at the first try.
 */

export default function SudokuGame({ level, seed, recent, onRound, onFinish }: GameProps<GameLevel>) {
  const square = useMemo(() => sudokuPuzzle(level, seed, recent), [level, seed, recent]);
  useRound(square, sudokuKeys, onRound);
  const { size, puzzle, solution, pictures: set } = square;
  // 4 × 4 has 2 × 2 boxes too; 3 × 3 only rows and columns
  const boxes = size === 4;
  const pictures = usePictures();
  const [grid, setGrid] = useState<number[]>(puzzle);
  const [selected, setSelected] = useState<number | null>(() => puzzle.indexOf(-1));
  const [wrong, setWrong] = useState<{ cell: number; value: number; n: number; clash: number[]; where: string | null } | null>(null);
  const [misses, setMisses] = useState<Record<number, number>>({});
  const [lastFilled, setLastFilled] = useState<number | null>(null);
  const holes = puzzle.filter((v) => v < 0).length;
  const complete = grid.every((v) => v >= 0);

  const choose = (i: number) => {
    if (complete || puzzle[i] >= 0 || grid[i] >= 0) return;
    setSelected(i);
    setWrong(null);
  };

  const place = (v: number) => {
    if (complete || selected === null || grid[selected] >= 0) return;
    const i = selected;
    if (solution[i] === v) {
      const next = [...grid];
      next[i] = v;
      setGrid(next);
      setWrong(null);
      setLastFilled(i);
      // on to the next empty cell, in reading order
      const after = Array.from({ length: next.length }, (_, k) => (i + 1 + k) % next.length).find((k) => next[k] < 0);
      setSelected(after ?? null);
    } else {
      const c = clashes(grid, i, v);
      setMisses((m) => ({ ...m, [i]: (m[i] ?? 0) + 1 }));
      setWrong((w) => ({ cell: i, value: v, n: (w?.n ?? 0) + 1, clash: c.cells, where: c.where }));
    }
  };

  const done = () => {
    const firstTry = puzzle.map((p, i) => (p < 0 && !misses[i] ? 1 : 0)).reduce<number>((a, b) => a + b, 0);
    onFinish({ done: firstTry, total: holes });
  };

  const name = (v: number) => set[v][1];
  const hint = selected !== null && (misses[selected] ?? 0) >= 2 ? solution[selected] : null;
  const filledCount = grid.filter((v, i) => v >= 0 && puzzle[i] < 0).length;
  const feedback = complete
    ? { tone: 'ok' as const, text: boxes ? 'Careul e complet: pe fiecare rând, coloană și pătrat, fiecare poză o dată!' : 'Careul e complet: pe fiecare rând și pe fiecare coloană, fiecare poză o dată!' }
    : wrong
      ? {
          tone: 'retry' as const,
          text: wrong.where
            ? `${wrong.where === 'rând' ? 'Pe acest rând' : wrong.where === 'coloană' ? 'Pe această coloană' : 'În acest pătrat'} există deja ${set[wrong.value][2]}.`
            : hint !== null
              ? 'Uite poza potrivită: e luminată.'
              : boxes
                ? 'Aici nu se potrivește. Ce lipsește din rând, din coloană și din pătrat?'
                : 'Aici nu se potrivește. Ce lipsește din rând și din coloană?',
        }
      : lastFilled !== null && filledCount > 0
        ? { tone: 'ok' as const, text: 'Bine! Acum căsuța următoare.' }
        : { tone: 'info' as const, text: boxes ? 'Ce poză lipsește din căsuța aleasă? Fiecare poză o dată pe rând, pe coloană și în pătrat.' : 'Ce poză lipsește din căsuța aleasă? Fiecare poză o dată pe rând și pe coloană.' };

  const peers = selected !== null ? new Set(peersOf(size)[selected]) : new Set<number>();
  const rowOf = (i: number) => Math.floor(i / size);
  const colOf = (i: number) => i % size;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-sudoku-game data-solution={solution.join('')}>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-2 landscape:flex-row landscape:gap-10">
        {/* the square: 4 × 4 with thick lines between the 2 × 2 boxes, 3 × 3 without boxes */}
        <div className={clsx('relative grid overflow-hidden rounded-2xl border-[3px] border-ink', boxes ? 'grid-cols-4 gap-px bg-slate-300' : 'grid-cols-3 gap-[2px] bg-slate-400')} style={{ width: 'min(340px, calc(100vw - 32px))' }} role="grid" aria-label={`Careul de ${size} × ${size}`} data-grid data-size={size}>
          {grid.map((v, i) => {
            const given = puzzle[i] >= 0;
            const isSel = selected === i;
            const isWrong = wrong?.cell === i;
            const clash = wrong?.clash.includes(i);
            return (
              <button
                key={`${i}-${isWrong ? wrong!.n : 0}`}
                type="button"
                role="gridcell"
                onClick={() => choose(i)}
                aria-label={`rândul ${rowOf(i) + 1}, coloana ${colOf(i) + 1}: ${v >= 0 ? name(v) : 'goală'}`}
                aria-selected={isSel}
                data-cell={i}
                data-given={given ? '1' : '0'}
                className={clsx(
                  'relative flex aspect-square items-center justify-center',
                  given ? 'bg-slate-100' : isSel ? 'bg-brand-soft' : peers.has(i) ? 'bg-[#F4F6FD]' : 'bg-white',
                  isSel && 'z-10 outline outline-[3px] -outline-offset-[3px] outline-brand',
                  clash && 'z-10 outline outline-[3px] -outline-offset-[3px] outline-amber-400',
                  isWrong && styles.nudge,
                )}
              >
                {v >= 0 ? (
                  <span className={clsx('[&>svg]:h-auto [&>svg]:w-full', given ? 'w-[66%] opacity-90' : clsx('w-[70%]', lastFilled === i && styles.pop))}>
                    <Picture emoji={set[v][0]} set={pictures} size={64} />
                  </span>
                ) : isWrong ? (
                  <span className="w-[62%] opacity-40 [&>svg]:h-auto [&>svg]:w-full">
                    <Picture emoji={set[wrong!.value][0]} set={pictures} size={64} />
                  </span>
                ) : null}
              </button>
            );
          })}
          {/* the thick lines between the 2 × 2 boxes */}
          {boxes && (
            <>
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[3px] -translate-x-1/2 bg-ink" />
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[3px] -translate-y-1/2 bg-ink" />
            </>
          )}
        </div>

        {/* the pictures to choose from: four, or three for 3 × 3 */}
        <div className="flex w-full max-w-[340px] flex-col items-center gap-3 landscape:w-auto">
          <div className={clsx('grid w-full gap-2.5 landscape:gap-3', boxes ? 'grid-cols-4 landscape:grid-cols-2' : 'grid-cols-3 landscape:grid-cols-1')} role="group" aria-label="Pozele" data-pictures>
            {set.map(([emoji, label], v) => (
              <button
                key={v}
                type="button"
                onClick={() => place(v)}
                disabled={complete || selected === null}
                aria-label={label}
                data-pick={v}
                className={clsx(
                  'flex aspect-square min-h-[64px] items-center justify-center rounded-2xl border-2 bg-white p-2 shadow-sm transition-colors disabled:opacity-40 landscape:w-[96px]',
                  hint === v ? clsx('border-brand bg-brand-soft ring-4 ring-brand/25', styles.glow) : 'border-brand/25 hover:border-brand active:bg-brand-soft',
                )}
              >
                <span className="w-[82%] [&>svg]:h-auto [&>svg]:w-full">
                  <Picture emoji={emoji} set={pictures} size={64} />
                </span>
              </button>
            ))}
          </div>
          {complete && (
            <span className="flex items-center gap-2 text-lg font-bold text-emerald-700">
              <Tick size={28} /> Complet
            </span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {complete && (
          <div className="flex justify-center">
            <button type="button" onClick={done} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              Gata
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
