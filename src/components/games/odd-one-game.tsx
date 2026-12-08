'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { oddKeys, oddRound } from '@/lib/games/rounds';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Intrusul”: four pictures, three start with the same sound; the child taps the one that does not.
 * A wrong tap shows that picture's word with its first letter (so the child hears why) and lets the
 * child try again; the right one shows all four words. Done well = found at the first tap.
 */

export default function OddOneGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => oddRound(level, seed, recent), [level, seed, recent]);
  useRound(items, oddKeys, onRound);
  const pictures = usePictures();
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [found, setFound] = useState(false);
  const [good, setGood] = useState(0);
  const item = items[index];

  const tap = (i: number) => {
    if (found || tried.includes(i)) return;
    if (i === item.odd) {
      setFound(true);
      if (tried.length === 0) setGood((g) => g + 1);
    } else setTried([...tried, i]);
  };

  const next = () => {
    if (index + 1 >= items.length) {
      onFinish({ done: good, total: items.length });
      return;
    }
    setIndex(index + 1);
    setTried([]);
    setFound(false);
  };

  const odd = item.options[item.odd];
  const lastWrong = tried.length ? item.options[tried[tried.length - 1]] : null;
  const feedback = found
    ? { tone: 'ok' as const, text: `Da! „${odd.word}” începe cu ${odd.initial}, celelalte cu ${item.initial}.` }
    : lastWrong
      ? { tone: 'retry' as const, text: `„${lastWrong.word}” începe cu ${lastWrong.initial}. Mai caută o dată.` }
      : { tone: 'info' as const, text: level === 1 ? `Trei poze încep cu ${item.initial}. Care nu?` : 'Trei poze încep cu același sunet. Care începe altfel?' };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-odd-game data-odd={odd.word}>
      <RoundProgress index={index} total={items.length} label="Rândul" />

      {level === 1 && (
        <p className="mt-3 flex items-center justify-center gap-3 text-lg font-semibold text-slate-700">
          Trei încep cu
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-[34px] font-bold text-brand" aria-label={`litera ${item.initial}`}>
            {item.initial}
          </span>
        </p>
      )}

      <div className="flex flex-1 items-center justify-center py-4">
        <div className="grid w-full max-w-[520px] grid-cols-2 gap-3 sm:gap-4 landscape:max-lg:max-w-[640px] landscape:max-lg:grid-cols-4" role="group" aria-label="Pozele">
          {item.options.map((o, i) => {
            const wrong = tried.includes(i);
            const right = found && i === item.odd;
            const showWord = wrong || found;
            return (
              <button
                key={`${index}-${i}`}
                type="button"
                onClick={() => tap(i)}
                aria-label={o.word}
                aria-pressed={right || wrong}
                data-option={o.word}
                className={clsx(
                  'relative flex aspect-square min-h-[120px] flex-col items-center justify-center gap-1 rounded-3xl border-2 bg-white p-2 transition-colors',
                  right ? clsx('border-emerald-400 bg-emerald-50', styles.pop) : wrong ? clsx('border-amber-300 bg-amber-50/60', styles.nudge) : 'border-line hover:border-brand active:bg-brand-soft',
                  found && !right && 'opacity-60',
                )}
              >
                <span className="flex flex-1 items-center justify-center">
                  <Picture emoji={o.picture} set={pictures} size={104} />
                </span>
                <span className={clsx('h-7 text-xl font-bold', showWord ? 'text-ink' : 'invisible')} aria-hidden>
                  <span className={right ? 'text-emerald-700' : 'text-brand'}>{o.word.slice(0, 1)}</span>
                  {o.word.slice(1)}
                </span>
                {right && (
                  <span className="absolute right-2 top-2">
                    <Tick size={30} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {found && (
          <div className="flex justify-center">
            <button type="button" onClick={next} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              {index + 1 >= items.length ? 'Gata' : 'Mai departe'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
