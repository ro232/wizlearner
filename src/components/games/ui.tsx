'use client';

import { useEffect, type ReactNode } from 'react';
import type { GameLevel, Level, RoundResult } from '@/lib/games/catalog';
import type { Recent } from '@/lib/games/recent';
import { clsx as cn } from 'clsx';

/** What every game receives from the shell; a game with the easier level 0 (sudoku) takes GameProps<GameLevel>. */
export interface GameProps<L extends GameLevel = Level> {
  level: L;
  seed: number;
  options: Record<string, unknown>;
  /** What the last sessions of this level showed on this device (games/recent.ts), read when the session started. */
  recent: Recent;
  /** Tells the shell what this session shows, so the next one brings something else. */
  onRound: (keys: readonly string[]) => void;
  onFinish: (result: RoundResult) => void;
}

/** Tells the shell, when a session starts, what it shows (its words, pictures, times…). */
export function useRound<R>(round: R, keysOf: (round: R) => readonly string[], onRound: (keys: readonly string[]) => void) {
  useEffect(() => onRound(keysOf(round)), [round, keysOf, onRound]);
}

/** „2 din 6” with a row of dots: the done ones filled. */
export function RoundProgress({ index, total, label = 'Pasul' }: { index: number; total: number; label?: string }) {
  return (
    <div className="flex items-center gap-3" aria-label={`${label} ${Math.min(index + 1, total)} din ${total}`} role="status">
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-2.5 w-2.5 rounded-full', i < index ? 'bg-emerald-500' : i === index ? 'bg-brand' : 'bg-slate-200')} />
        ))}
      </div>
      <span className="text-sm font-semibold text-slate-600 tabular-nums" aria-hidden>
        {Math.min(index + 1, total)} din {total}
      </span>
    </div>
  );
}

/** The line under the game: a gentle hint or a well done, read out politely by screen readers. */
export function Feedback({ tone, children }: { tone: 'ok' | 'retry' | 'info'; children: ReactNode }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        'min-h-[3rem] rounded-2xl px-4 py-2.5 text-center text-lg font-semibold leading-snug',
        tone === 'ok' && 'bg-emerald-50 text-emerald-800',
        tone === 'retry' && 'bg-amber-50 text-amber-900',
        tone === 'info' && 'text-slate-600',
      )}
    >
      {children}
    </p>
  );
}

export const bigButton =
  'inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl px-6 text-lg font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const primaryButton = `${bigButton} bg-brand text-white hover:bg-brand-hover`;
export const secondaryButton = `${bigButton} border border-line-strong bg-white text-ink hover:bg-paper`;

/** A check mark in a soft green circle. */
export function Tick({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#10B981" />
      <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Whether the visitor asked the system for less motion (read once, on the device). */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
