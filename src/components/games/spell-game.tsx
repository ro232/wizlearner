'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { spellRound } from '@/lib/games/spell';
import { wordKeys } from '@/lib/games/recent';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Scrie cuvântul”: a picture, one box per letter and a keyboard of the word's letters with a few
 * others. The child taps the letters in order; a wrong one does not go in (its key nudges softly),
 * and after two wrong taps on the same box the right key glows. Levels 1 and 2 have the first letter
 * written. Done well = written without a wrong tap.
 */

export default function SpellGame({ level, seed, options, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => spellRound(level, seed, recent), [level, seed, recent]);
  useRound(items, wordKeys, onRound);
  const capitals = options.capitals === true;
  const show = (l: string) => (capitals ? l.toLocaleUpperCase('ro-RO') : l);
  const pictures = usePictures();
  const [index, setIndex] = useState(0);
  const item = items[index];
  const [written, setWritten] = useState(item.given);
  const [miss, setMiss] = useState<{ key: string; n: number; at: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [good, setGood] = useState(0);
  const complete = written === item.letters.length;
  const want = item.letters[written];
  const hint = !complete && miss !== null && miss.at === written && miss.n >= 2;

  const tap = (key: string) => {
    if (complete) return;
    if (key === want) {
      const next = written + 1;
      setWritten(next);
      setMiss(null);
      if (next === item.letters.length && mistakes === 0) setGood((g) => g + 1);
    } else {
      setMistakes((m) => m + 1);
      setMiss((p) => ({ key, n: p && p.at === written ? p.n + 1 : 1, at: written }));
    }
  };

  const next = () => {
    if (index + 1 >= items.length) {
      onFinish({ done: good, total: items.length });
      return;
    }
    setIndex(index + 1);
    setWritten(items[index + 1].given);
    setMiss(null);
    setMistakes(0);
  };

  const sofar = item.letters.slice(0, written).map(show).join('');
  const feedback = complete
    ? { tone: 'ok' as const, text: `Da! ${show(item.word)}` }
    : hint
      ? { tone: 'retry' as const, text: 'Uite litera care urmează: e luminată.' }
      : miss
        ? { tone: 'retry' as const, text: written ? `Nu încă. Ce sunet urmează după „${sofar}”?` : 'Nu încă. Cu ce sunet începe cuvântul?' }
        : { tone: 'info' as const, text: written ? 'Spune cuvântul rar. Ce literă urmează?' : 'Spune cuvântul rar. Cu ce literă începe?' };

  const n = item.letters.length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-spell-game data-word={item.word}>
      <RoundProgress index={index} total={items.length} label="Cuvântul" />

      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-3 landscape:max-lg:flex-row landscape:max-lg:gap-8">
        <div className={clsx('flex shrink-0 items-center justify-center rounded-3xl bg-brand-soft p-3', complete && styles.pop)} role="img" aria-label={`Poza: ${item.word}`}>
          <Picture emoji={item.picture} set={pictures} size={128} />
        </div>

        <div className="flex w-full max-w-[560px] flex-col items-center gap-5">
          {/* one box per letter */}
          <div className="flex w-full items-center justify-center gap-1.5" aria-label={`Cuvântul: ${sofar || 'gol'}`} role="status" data-boxes>
            {item.letters.map((l, i) => (
              <span
                key={i}
                aria-hidden
                className={clsx(
                  'flex h-[60px] min-w-0 flex-1 items-center justify-center rounded-xl border-2 font-bold',
                  i < written
                    ? i < item.given
                      ? 'border-line-strong bg-paper text-slate-600'
                      : clsx('border-emerald-400 bg-emerald-50 text-emerald-900', styles.pop)
                    : i === written
                      ? 'border-brand bg-white'
                      : 'border-dashed border-line-strong bg-white',
                )}
                style={{ maxWidth: 56, fontSize: n > 7 ? 26 : 30 }}
              >
                {i < written ? show(l) : ''}
              </span>
            ))}
            {complete && (
              <span className="ml-1 flex shrink-0 items-center">
                <Tick size={32} />
              </span>
            )}
          </div>

          {/* the keyboard: each letter once */}
          <div className="flex w-full flex-wrap justify-center gap-2 sm:gap-2.5" role="group" aria-label="Literele" data-keys>
            {item.keys.map((k) => {
              const wrongNow = !complete && miss?.key === k && miss.at === written;
              const glow = hint && k === want;
              return (
                <button
                  key={`${index}-${k}-${wrongNow ? miss!.n : 0}`}
                  type="button"
                  onClick={() => tap(k)}
                  disabled={complete}
                  aria-label={`litera ${show(k)}`}
                  data-key={k}
                  className={clsx(
                    'flex h-[60px] w-[62px] items-center justify-center rounded-2xl border-2 text-[30px] font-bold shadow-sm transition-colors sm:h-[68px] sm:w-[72px]',
                    glow
                      ? clsx('border-brand bg-brand-soft text-brand ring-4 ring-brand/25', styles.glow)
                      : wrongNow
                        ? clsx('border-amber-400 bg-amber-50 text-ink', styles.nudge)
                        : 'border-brand/25 bg-white text-ink hover:border-brand active:bg-brand-soft disabled:opacity-50',
                  )}
                >
                  {show(k)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {complete && (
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
