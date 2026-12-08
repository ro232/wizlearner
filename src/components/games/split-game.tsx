'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { SPLIT_LINE_END, SPLIT_TAP, checkSplit, splitLayout, splitRound, withBreaks } from '@/lib/games/split';
import { wordKeys } from '@/lib/games/recent';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, secondaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Desparte în silabe”: a picture and its word; the child taps between two letters to put a break
 * there (tap again to take it away), then „Verifică”. A break in the wrong place turns soft yellow and
 * the child hears how many syllables the word has; after two checks the right split is shown. Each
 * tap area runs from the middle of one letter to the middle of the next, so the whole word is a
 * target, and a letter box is never narrower than 44 px. A long word that does not fit on the
 * phone goes on two lines, broken only where it splits, and that break is shown already placed
 * (splitLayout). The letters may reach 6 px into the page's side padding, so every two-syllable word
 * stays on one line from 320 px up. Done well = right at the first check.
 */

/** The width the letters have, before it is measured: the screen less the page's side padding, plus the 12 px they reach into it. */
const guessWidth = () => (typeof window === 'undefined' ? 308 : Math.min(window.innerWidth, 768) - (window.innerWidth >= 640 ? 40 : 24) + 12);

const syllablesWord = (n: number) => `${n} silabe`;

export default function SplitGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => splitRound(level, seed, recent), [level, seed, recent]);
  useRound(items, wordKeys, onRound);
  const pictures = usePictures();
  const lettersRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(guessWidth);
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [state, setState] = useState<'play' | 'empty' | 'retry' | 'solved' | 'shown'>('play');
  const [good, setGood] = useState(0);
  const item = items[index];
  const n = item.letters.length;
  const over = state === 'solved' || state === 'shown';
  const layout = splitLayout(n, width, item.breaks);
  // the break at the end of a first line is placed already; the child's own taps are `placed`
  const all = [...new Set([...placed, ...layout.given])];
  const last = checkSplit(item, all);

  // the letters follow the width they have (a phone turned, a window resized)
  useEffect(() => {
    const el = lettersRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggle = (k: number) => {
    if (over || layout.given.includes(k)) return;
    setPlaced((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k].sort((a, b) => a - b)));
    setWrong((w) => w.filter((x) => x !== k));
    if (state === 'empty') setState('play');
  };

  const check = () => {
    if (!placed.length) {
      setState('empty');
      return;
    }
    const c = checkSplit(item, all);
    if (c.ok) {
      setState('solved');
      setWrong([]);
      if (checks === 0) setGood((g) => g + 1);
      return;
    }
    if (checks >= 1) {
      // second miss: show the right split
      setPlaced([...item.breaks]);
      setWrong([]);
      setState('shown');
    } else {
      setWrong(c.wrong);
      setState('retry');
    }
    setChecks((x) => x + 1);
  };

  const next = () => {
    if (index + 1 >= items.length) {
      onFinish({ done: good, total: items.length });
      return;
    }
    setIndex(index + 1);
    setPlaced([]);
    setChecks(0);
    setWrong([]);
    setState('play');
  };

  const split = item.syllables.join('-');
  const feedback =
    state === 'solved'
      ? { tone: 'ok' as const, text: `Da! ${split}` }
      : state === 'shown'
        ? { tone: 'ok' as const, text: `Se desparte așa: ${split}. Spune-l rar, bătând din palme.` }
        : state === 'empty'
          ? { tone: 'retry' as const, text: 'Atinge între litere, acolo unde se desparte cuvântul.' }
          : state === 'retry'
            ? { tone: 'retry' as const, text: retryText(wrong.length, last.missing, item.syllables.length) }
            : {
                tone: 'info' as const,
                text: placed.length
                  ? 'Bate din palme la fiecare silabă. Apoi apasă „Verifică”.'
                  : layout.given.length
                    ? 'Spune cuvântul rar. La capăt de rând e despărțit deja; atinge între litere unde se mai desparte.'
                    : 'Spune cuvântul rar și atinge între litere unde se desparte.',
              };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-split-game data-word={item.word}>
      <RoundProgress index={index} total={items.length} label="Cuvântul" />

      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-4 landscape:max-sm:flex-row landscape:max-sm:gap-8">
        <div className={clsx('flex items-center justify-center rounded-3xl bg-brand-soft p-4', over && styles.pop)} role="img" aria-label={`Poza: ${item.word}`}>
          <Picture emoji={item.picture} set={pictures} size={140} />
        </div>

        <div className="flex w-full flex-col items-center gap-3">
          {/* the letters, reaching 6 px into the side padding on each side */}
          <div ref={lettersRef} className="flex select-none flex-col items-center" style={{ width: 'calc(100% + 12px)' }}>
            <div className="flex flex-col items-start gap-5" data-letters data-rows={layout.rows.length}>
              {layout.rows.map((count, r) => {
                const from = layout.rows.slice(0, r).reduce((a, b) => a + b, 0);
                // a line that goes on ends where the word splits: that break is shown, already placed
                const goesOn = r < layout.rows.length - 1;
                const gaps = Array.from({ length: count - 1 }, (_, j) => from + j + 1);
                return (
                  <div key={r} className="relative grid" style={{ gridTemplateColumns: `repeat(${count}, ${layout.cell}px)`, paddingRight: goesOn ? SPLIT_LINE_END : 0 }}>
                    {item.letters.slice(from, from + count).map((l, i) => (
                      <span
                        key={i}
                        aria-hidden
                        className={clsx('flex items-center justify-center font-bold leading-none text-ink', layout.rows.length > 1 ? 'h-[76px]' : 'h-[88px]')}
                        style={{ fontSize: Math.min(46, Math.round(layout.cell * 0.8)) }}
                      >
                        {l}
                      </span>
                    ))}
                    {gaps.map((k) => {
                      const on = placed.includes(k);
                      const bad = wrong.includes(k);
                      return (
                        <button
                          key={`${index}-${k}-${bad ? checks : 0}`}
                          type="button"
                          onClick={() => toggle(k)}
                          disabled={over}
                          aria-pressed={on}
                          aria-label={`Desparte între ${item.letters[k - 1]} și ${item.letters[k]}`}
                          data-gap={k}
                          className="group absolute inset-y-[-10px] z-10 flex -translate-x-1/2 items-center justify-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                          style={{ left: (k - from) * layout.cell, width: Math.max(layout.cell, SPLIT_TAP) }}
                        >
                          <span
                            aria-hidden
                            className={clsx(
                              'block rounded-full transition-all',
                              on
                                ? clsx(layout.rows.length > 1 ? 'h-[60px] w-[5px]' : 'h-[72px] w-[5px]', bad ? clsx('bg-amber-400', styles.nudge) : over ? 'bg-emerald-500' : 'bg-brand')
                                : 'h-8 w-[3px] bg-slate-200 group-hover:bg-brand/40 group-active:bg-brand/50',
                            )}
                          />
                        </button>
                      );
                    })}
                    {goesOn && (
                      <span aria-hidden className="absolute inset-y-0 right-0 flex w-[14px] items-center justify-center" data-given={from + count}>
                        <span className={clsx('block w-[5px] rounded-full', layout.rows.length > 1 ? 'h-[60px]' : 'h-[72px]', over ? 'bg-emerald-500' : 'bg-slate-400')} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <p className={clsx('h-9 text-2xl font-bold tracking-wide', over ? 'text-emerald-700' : 'text-slate-500')} aria-hidden data-split>
            {placed.length ? withBreaks(item.letters, all) : ''}
            {over && (
              <span className="ml-2 inline-block align-middle">
                <Tick size={28} />
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        <div className="flex justify-center">
          {over ? (
            <button type="button" onClick={next} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              {index + 1 >= items.length ? 'Gata' : 'Mai departe'}
            </button>
          ) : (
            <button type="button" onClick={check} className={clsx(placed.length ? primaryButton : secondaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-check>
              Verifică
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function retryText(wrong: number, missing: number, syllables: number): string {
  const count = `Cuvântul are ${syllablesWord(syllables)}.`;
  if (wrong && missing) return `Aici nu se desparte (linia galbenă). ${count}`;
  if (wrong) return wrong === 1 ? 'Aici nu se desparte: atinge linia galbenă ca s-o scoți.' : 'Aici nu se desparte: atinge liniile galbene ca să le scoți.';
  return `${missing === 1 ? 'Mai lipsește o despărțire.' : `Mai lipsesc ${missing} despărțiri.`} ${count}`;
}
