'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { VOWEL_LEVELS, vowelGrid, vowelKeys, vowelRound, type FallingLetter } from '@/lib/games/rounds';
import { Feedback, Tick, primaryButton, secondaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Prinde vocalele”: letters come down slowly; the child taps only the vowels. Not a reflex test: a
 * letter that reaches the bottom simply goes, nothing is lost, and there is a pause button. The clock
 * stops when the page is hidden. With „Stau pe loc” (the default under prefers-reduced-motion) the
 * letters stand in a grid instead: „atinge vocalele”.
 */

const SIZE = 76;
/** Seconds a letter takes from top to bottom at speed 1. */
const FALL_S: Record<1 | 2 | 3, number> = { 1: 10, 2: 8.5, 3: 8.5 };

const VOWEL_LINE = 'a ă â e i î o u';

export default function VowelGame(props: GameProps) {
  return props.options.still === true ? <VowelGrid {...props} /> : <FallingVowels {...props} />;
}

interface Live extends FallingLetter {
  born: number;
  caught: boolean;
  nudge: number;
}

function FallingVowels({ level, seed, options, recent, onRound, onFinish }: GameProps) {
  const letters = useMemo(() => vowelRound(level, seed, recent), [level, seed, recent]);
  useRound(letters, vowelKeys, onRound);
  const total = letters.filter((l) => l.vowel).length;
  const speed = typeof options.speed === 'number' ? options.speed : 1;
  const fallMs = (FALL_S[level] / speed) * 1000;
  const together = VOWEL_LEVELS[level].together;

  const [live, setLive] = useState<Live[]>([]);
  const [caught, setCaught] = useState(0);
  const [paused, setPaused] = useState(false);
  const [note, setNote] = useState<{ tone: 'ok' | 'retry' | 'info'; text: string }>({ tone: 'info', text: 'Atinge doar vocalele.' });
  const areaRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<number, HTMLButtonElement>());
  const state = useRef({ clock: 0, next: 0, lastSpawn: -Infinity, live: [] as Live[], caught: 0, ended: false });
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const sync = useCallback((list: Live[]) => {
    state.current.live = list;
    setLive(list);
  }, []);

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    const s = state.current;
    const frame = (now: number) => {
      const dt = Math.min(100, now - prev); // a long gap (another tab) does not move the letters on
      prev = now;
      if (!pausedRef.current && !document.hidden) s.clock += dt;
      const area = areaRef.current;
      const H = area?.clientHeight ?? 500;
      const W = area?.clientWidth ?? 360;
      // a new letter when there is room and some time has passed since the last one
      const falling = s.live.filter((l) => !l.caught).length;
      const gap = (fallMs / together) * 0.85;
      if (s.next < letters.length && falling < together && s.clock - s.lastSpawn >= gap && s.clock > 500) {
        const l = letters[s.next++];
        s.lastSpawn = s.clock;
        sync([...s.live, { ...l, born: s.clock, caught: false, nudge: 0 }]);
      }
      // move them; the ones past the bottom go
      let gone = false;
      for (const l of s.live) {
        const y = ((s.clock - l.born) / fallMs) * (H + SIZE) - SIZE;
        const el = els.current.get(l.id);
        if (el) el.style.transform = `translate(${Math.round(l.x * (W - SIZE))}px, ${Math.round(y)}px)`;
        if (y > H && !l.caught) gone = true;
      }
      if (gone) sync(s.live.filter((l) => l.caught || ((s.clock - l.born) / fallMs) * (H + SIZE) - SIZE <= H));
      if (!s.ended && s.next >= letters.length && s.live.length === 0) {
        s.ended = true;
        onFinish({ done: s.caught, total });
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [letters, fallMs, together, total, onFinish, sync]);

  const tap = (l: Live) => {
    if (l.caught || pausedRef.current) return;
    const s = state.current;
    if (l.vowel) {
      s.caught += 1;
      setCaught(s.caught);
      setNote({ tone: 'ok', text: `Da! „${l.ch}” e vocală.` });
      sync(s.live.map((x) => (x.id === l.id ? { ...x, caught: true } : x)));
      window.setTimeout(() => sync(state.current.live.filter((x) => x.id !== l.id)), 450);
    } else {
      setNote({ tone: 'retry', text: `„${l.ch}” e consoană. Caută vocalele.` });
      sync(s.live.map((x) => (x.id === l.id ? { ...x, nudge: x.nudge + 1 } : x)));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 pb-4 pt-3 sm:px-5" data-vowel-game>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] text-slate-600">
          Vocalele: <strong className="text-lg tracking-wide text-ink">{VOWEL_LINE}</strong>
        </p>
        <p className="text-lg font-bold text-ink tabular-nums" role="status" aria-live="polite" data-caught={caught}>
          Prinse: {caught} din {total}
        </p>
      </div>

      <div
        ref={areaRef}
        className="relative mt-2 flex-1 overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-brand-soft/60 to-white"
        style={{ minHeight: 'min(56dvh, 520px)' }}
        aria-label="Literele care coboară"
        role="group"
      >
        {live.map((l) => (
          <button
            key={l.id}
            ref={(el) => {
              if (el) els.current.set(l.id, el);
              else els.current.delete(l.id);
            }}
            type="button"
            onClick={() => tap(l)}
            aria-label={`litera ${l.ch}`}
            data-letter={l.ch}
            data-vowel={l.vowel ? '1' : '0'}
            className="absolute left-0 top-0 will-change-transform"
            style={{ width: SIZE, height: SIZE, transform: `translate(0, -${SIZE}px)` }}
          >
            <span
              key={l.nudge}
              className={clsx(
                'flex h-full w-full items-center justify-center rounded-full border-2 text-[40px] font-bold leading-none shadow-sm',
                l.caught ? clsx('border-emerald-400 bg-emerald-50 text-emerald-800', styles.pop) : 'border-brand/25 bg-white text-ink',
                l.nudge > 0 && !l.caught && clsx('border-amber-300 bg-amber-50', styles.nudge),
              )}
            >
              {l.caught ? <Tick size={40} /> : l.ch}
            </span>
          </button>
        ))}
        {paused && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <p className="text-2xl font-bold text-ink">Pauză</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Feedback tone={note.tone}>{note.text}</Feedback>
        </div>
        <button type="button" onClick={() => setPaused((p) => !p)} className={clsx(secondaryButton, 'sm:min-w-[160px]')} aria-pressed={paused}>
          {paused ? 'Continuă' : 'Pauză'}
        </button>
      </div>
    </div>
  );
}

function VowelGrid({ level, seed, recent, onRound, onFinish }: GameProps) {
  const cells = useMemo(() => vowelGrid(level, seed, recent), [level, seed, recent]);
  useRound(cells, vowelKeys, onRound);
  const total = cells.filter((c) => c.vowel).length;
  const [found, setFound] = useState<number[]>([]);
  const [nudged, setNudged] = useState<{ i: number; n: number } | null>(null);
  const [note, setNote] = useState<{ tone: 'ok' | 'retry' | 'info'; text: string }>({ tone: 'info', text: 'Atinge toate vocalele.' });
  const all = found.length === total;

  const tap = (i: number) => {
    const c = cells[i];
    if (found.includes(i)) return;
    if (c.vowel) {
      const next = [...found, i];
      setFound(next);
      setNote(next.length === total ? { tone: 'ok', text: 'Le-ai găsit pe toate!' } : { tone: 'ok', text: `Da! „${c.ch}” e vocală.` });
    } else {
      setNudged((n) => ({ i, n: (n?.n ?? 0) + 1 }));
      setNote({ tone: 'retry', text: `„${c.ch}” e consoană. Caută vocalele.` });
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-vowel-grid>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] text-slate-600">
          Vocalele: <strong className="text-lg tracking-wide text-ink">{VOWEL_LINE}</strong>
        </p>
        <p className="text-lg font-bold text-ink tabular-nums" role="status" aria-live="polite">
          Găsite: {found.length} din {total}
        </p>
      </div>
      <div className="flex flex-1 items-center justify-center py-4">
        <div className={clsx('grid w-full gap-3', cells.length > 12 ? 'max-w-[480px] grid-cols-4' : cells.length > 9 ? 'max-w-[480px] grid-cols-4' : 'max-w-[360px] grid-cols-3')} role="group" aria-label="Literele">
          {cells.map((c, i) => {
            const ok = found.includes(i);
            return (
              <button
                key={`${i}-${nudged?.i === i ? nudged.n : 0}`}
                type="button"
                onClick={() => tap(i)}
                aria-label={`litera ${c.ch}`}
                aria-pressed={ok}
                data-letter={c.ch}
                data-vowel={c.vowel ? '1' : '0'}
                className={clsx(
                  'flex aspect-square min-h-[64px] items-center justify-center rounded-2xl border-2 text-[40px] font-bold leading-none',
                  ok ? clsx('border-emerald-400 bg-emerald-50 text-emerald-800', styles.pop) : 'border-line bg-white text-ink hover:border-brand',
                  nudged?.i === i && !ok && clsx('border-amber-300 bg-amber-50', styles.nudge),
                )}
              >
                {c.ch}
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-3">
        <Feedback tone={note.tone}>{note.text}</Feedback>
        <div className="flex justify-center">
          <button type="button" onClick={() => onFinish({ done: found.length, total })} className={clsx(all ? primaryButton : secondaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
            {all ? 'Gata' : 'Am terminat'}
          </button>
        </div>
      </div>
    </div>
  );
}
