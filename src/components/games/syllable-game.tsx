'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { syllableRound } from '@/lib/games/rounds';
import { wordKeys } from '@/lib/games/recent';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Pune silabele în ordine”: a picture and its syllables shuffled; the child taps them in order and the
 * word builds up in the boxes. A wrong syllable stays where it is with a soft nudge. The words and their
 * split are the site's own (worksheet/phonology.ts, after DOOM 3). An item counts as done well when it
 * was built without a wrong tap.
 */

export default function SyllableGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => syllableRound(level, seed, recent), [level, seed, recent]);
  useRound(items, wordKeys, onRound);
  const pictures = usePictures();
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]); // tile indexes, in order
  const [wrongTile, setWrongTile] = useState<{ tile: number; n: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [good, setGood] = useState(0);
  const item = items[index];
  const complete = placed.length === item.syllables.length;

  const tap = (tile: number) => {
    if (complete || placed.includes(tile)) return;
    const want = item.syllables[placed.length];
    if (item.tiles[tile] === want) {
      const next = [...placed, tile];
      setPlaced(next);
      setWrongTile(null);
      if (next.length === item.syllables.length && mistakes === 0) setGood((g) => g + 1);
    } else {
      setMistakes((m) => m + 1);
      setWrongTile((w) => ({ tile, n: (w?.n ?? 0) + 1 }));
    }
  };

  const next = () => {
    if (index + 1 >= items.length) {
      onFinish({ done: good, total: items.length });
      return;
    }
    setIndex(index + 1);
    setPlaced([]);
    setMistakes(0);
    setWrongTile(null);
  };

  const feedback = complete
    ? { tone: 'ok' as const, text: `${item.syllables.join('-')} — ${item.word}` }
    : wrongTile
      ? { tone: 'retry' as const, text: placed.length === 0 ? 'Încearcă altă silabă. Cu ce începe cuvântul?' : `Încearcă altă silabă. Ce urmează după „${item.syllables.slice(0, placed.length).join('-')}”?` }
      : { tone: 'info' as const, text: placed.length === 0 ? 'Ce e în poză? Atinge silabele în ordine.' : 'Bine! Ce urmează?' };

  const big = item.syllables.length >= 4;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-syllable-game data-word={item.word}>
      <RoundProgress index={index} total={items.length} label="Cuvântul" />

      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-4 landscape:max-sm:flex-row landscape:max-sm:gap-8">
        <div className={clsx('flex items-center justify-center rounded-3xl bg-brand-soft p-4', complete && styles.pop)} role="img" aria-label={`Poza: ${item.word}`}>
          <Picture emoji={item.picture} set={pictures} size={160} />
        </div>

        <div className="flex flex-col items-center gap-5">
          {/* the boxes the word builds up in */}
          <div className="flex flex-wrap justify-center gap-2" aria-label="Cuvântul" data-slots>
            {item.syllables.map((s, i) => (
              <span
                key={i}
                className={clsx(
                  'flex min-h-[64px] min-w-[72px] items-center justify-center rounded-2xl border-2 px-3 font-bold',
                  big ? 'text-[24px]' : 'text-[28px]',
                  i < placed.length ? clsx('border-emerald-400 bg-emerald-50 text-emerald-900', styles.pop) : 'border-dashed border-line-strong bg-white text-transparent',
                )}
              >
                {i < placed.length ? s : '·'}
              </span>
            ))}
            {complete && (
              <span className="flex items-center">
                <Tick size={36} />
              </span>
            )}
          </div>

          {/* the shuffled syllables */}
          <div className="flex flex-wrap justify-center gap-3" role="group" aria-label="Silabele amestecate" data-tiles>
            {item.tiles.map((s, t) => {
              const used = placed.includes(t);
              return (
                <button
                  key={`${index}-${t}-${wrongTile?.tile === t ? wrongTile.n : 0}`}
                  type="button"
                  onClick={() => tap(t)}
                  disabled={used || complete}
                  aria-label={`silaba ${s}`}
                  data-tile={s}
                  className={clsx(
                    'min-h-[72px] min-w-[88px] rounded-2xl border-2 px-4 font-bold shadow-sm transition-colors',
                    big ? 'text-[26px]' : 'text-[30px]',
                    used ? 'invisible' : wrongTile?.tile === t ? clsx('border-amber-400 bg-amber-50 text-ink', styles.nudge) : 'border-brand/30 bg-white text-ink hover:border-brand active:bg-brand-soft',
                  )}
                >
                  {s}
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
