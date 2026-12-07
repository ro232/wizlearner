'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { checkSplit, splitRound, withBreaks } from '@/lib/games/split';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, secondaryButton, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Desparte în silabe”: a picture and its word; the child taps between two letters to put a break
 * there (tap again to take it away), then „Verifică”. A break in the wrong place turns soft yellow and
 * the child hears how many syllables the word has; after two checks the right split is shown. Each
 * tap area runs from the middle of one letter to the middle of the next, so the whole word is a
 * target. Done well = right at the first check.
 */

const syllablesWord = (n: number) => `${n} silabe`;

export default function SplitGame({ level, seed, onFinish }: GameProps) {
  const items = useMemo(() => splitRound(level, seed), [level, seed]);
  const pictures = usePictures();
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);
  const [state, setState] = useState<'play' | 'empty' | 'retry' | 'solved' | 'shown'>('play');
  const [good, setGood] = useState(0);
  const item = items[index];
  const n = item.letters.length;
  const over = state === 'solved' || state === 'shown';
  const last = checkSplit(item, placed);

  const toggle = (k: number) => {
    if (over) return;
    setPlaced((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k].sort((a, b) => a - b)));
    setWrong((w) => w.filter((x) => x !== k));
    if (state === 'empty') setState('play');
  };

  const check = () => {
    if (!placed.length) {
      setState('empty');
      return;
    }
    const c = checkSplit(item, placed);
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
            : { tone: 'info' as const, text: placed.length ? 'Bate din palme la fiecare silabă. Apoi apasă „Verifică”.' : 'Spune cuvântul rar și atinge între litere unde se desparte.' };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-split-game data-word={item.word}>
      <RoundProgress index={index} total={items.length} label="Cuvântul" />

      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-4 landscape:max-sm:flex-row landscape:max-sm:gap-8">
        <div className={clsx('flex items-center justify-center rounded-3xl bg-brand-soft p-4', over && styles.pop)} role="img" aria-label={`Poza: ${item.word}`}>
          <Picture emoji={item.picture} set={pictures} size={140} />
        </div>

        <div className="flex w-full flex-col items-center gap-3">
          <div className="relative grid w-full select-none" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, maxWidth: n * 64 }} data-letters>
            {item.letters.map((l, i) => (
              <span
                key={i}
                aria-hidden
                className="flex h-[88px] items-center justify-center font-bold leading-none text-ink"
                style={{ fontSize: `min(46px, calc((100vw - 40px) / ${n} * 0.8))` }}
              >
                {l}
              </span>
            ))}
            {item.letters.slice(1).map((_, j) => {
              const k = j + 1;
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
                  style={{ left: `${(k / n) * 100}%`, width: `${100 / n}%` }}
                >
                  <span
                    aria-hidden
                    className={clsx(
                      'block rounded-full transition-all',
                      on
                        ? clsx('h-[72px] w-[5px]', bad ? clsx('bg-amber-400', styles.nudge) : over ? 'bg-emerald-500' : 'bg-brand')
                        : 'h-8 w-[3px] bg-slate-200 group-hover:bg-brand/40 group-active:bg-brand/50',
                    )}
                  />
                </button>
              );
            })}
          </div>
          <p className={clsx('h-9 text-2xl font-bold tracking-wide', over ? 'text-emerald-700' : 'text-slate-500')} aria-hidden data-split>
            {placed.length ? withBreaks(item.letters, placed) : ''}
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
