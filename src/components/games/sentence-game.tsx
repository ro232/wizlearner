'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { sentenceKeys, sentenceRound, slotChars } from '@/lib/games/sentences';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Construiește propoziția”: the words of a sentence shuffled; the child taps them in order and the
 * sentence builds up in the boxes. The full stop stands in place after the last box from the start,
 * and the first word keeps its capital, as on the sheet „Ordonează cuvintele”. A wrong word stays
 * where it is with a soft nudge. All the boxes of a sentence are as wide as its longest word, so no
 * box hints at the length of the word that goes in it. Done well = built without a wrong tap.
 */

export default function SentenceGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => sentenceRound(level, seed, recent), [level, seed, recent]);
  useRound(items, sentenceKeys, onRound);
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]); // tile indexes, in order
  const [wrongTile, setWrongTile] = useState<{ tile: number; n: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [good, setGood] = useState(0);
  const item = items[index];
  const complete = placed.length === item.words.length;

  const tap = (tile: number) => {
    if (complete || placed.includes(tile)) return;
    // by the word, not the tile: two equal words may go either way
    if (item.tiles[tile] === item.words[placed.length]) {
      const next = [...placed, tile];
      setPlaced(next);
      setWrongTile(null);
      if (next.length === item.words.length && mistakes === 0) setGood((g) => g + 1);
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
    ? { tone: 'ok' as const, text: `Da! ${item.sentence}` }
    : wrongTile
      ? { tone: 'retry' as const, text: placed.length === 0 ? 'Încearcă alt cuvânt. Propoziția începe cu literă mare.' : `Încearcă alt cuvânt. Ce urmează după „${item.words.slice(0, placed.length).join(' ')}”?` }
      : { tone: 'info' as const, text: placed.length === 0 ? 'Citește cuvintele și atinge-le în ordine. Primul începe cu literă mare.' : 'Bine! Ce urmează?' };

  const long = item.words.length >= 6;
  // one width for every box: the longest word of the sentence, never wider than the screen leaves
  // for a box with the full stop beside it
  const slotWidth = `min(calc(100vw - 112px), calc(${slotChars(item.words)}ch + 1.25rem))`;
  const box = (w: string, i: number) => (
    <span
      key={i}
      aria-hidden
      className={clsx(
        'flex min-h-[56px] items-center justify-center rounded-xl border-b-4 px-2 font-bold leading-tight',
        long ? 'text-[22px] sm:text-[26px]' : 'text-[26px] sm:text-[30px]',
        i < placed.length ? clsx('border-emerald-400 bg-emerald-50 text-emerald-900', styles.pop) : 'border-line-strong bg-paper text-transparent',
      )}
      style={{ minWidth: slotWidth }}
      data-slot={i}
    >
      {i < placed.length ? w : '·'}
    </span>
  );
  const lastWord = item.words.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-sentence-game data-sentence={item.sentence}>
      <RoundProgress index={index} total={items.length} label="Propoziția" />

      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-4">
        {/* the boxes the sentence builds up in, all as wide, the full stop already there */}
        <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-3" aria-label={`Propoziția: ${item.words.slice(0, placed.length).join(' ') || 'goală'}`} role="status" data-slots>
          {item.words.slice(0, lastWord).map(box)}
          {/* the last box keeps the full stop (and the tick) on its line */}
          <span className="flex items-end gap-x-1">
            {box(item.words[lastWord], lastWord)}
            <span aria-hidden className="flex min-h-[56px] items-center text-[34px] font-bold leading-none text-ink" data-end-mark>
              {item.end}
            </span>
            {complete && (
              <span className="ml-1 flex min-h-[56px] items-center">
                <Tick size={32} />
              </span>
            )}
          </span>
        </div>

        {/* the shuffled words */}
        <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3" role="group" aria-label="Cuvintele amestecate" data-tiles>
          {item.tiles.map((w, t) => {
            const used = placed.includes(t);
            return (
              <button
                key={`${index}-${t}-${wrongTile?.tile === t ? wrongTile.n : 0}`}
                type="button"
                onClick={() => tap(t)}
                disabled={used || complete}
                aria-label={`cuvântul ${w}`}
                data-tile={w}
                className={clsx(
                  'min-h-[60px] min-w-[64px] rounded-2xl border-2 px-4 font-bold shadow-sm transition-colors',
                  long ? 'text-[22px] sm:text-[26px]' : 'text-[26px] sm:text-[30px]',
                  used ? 'border-dashed border-line bg-paper text-slate-300 shadow-none' : wrongTile?.tile === t ? clsx('border-amber-400 bg-amber-50 text-ink', styles.nudge) : 'border-brand/30 bg-white text-ink hover:border-brand active:bg-brand-soft',
                )}
              >
                {w}
              </button>
            );
          })}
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
