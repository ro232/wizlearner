'use client';

import { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { memoryKeys, memoryRound } from '@/lib/games/memory';
import { Picture, usePictures } from './pictures';
import { Feedback, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Memorie literă–imagine”: face-down cards; the child turns two at a time. A pair is a letter and a
 * picture that starts with it. Two that do not go together turn back by themselves after a moment, or
 * at once when the child taps the next card. No move limit and no count on the screen: the number of
 * tries is shown only at the end.
 */

const BACK_AFTER = 1300;

export default function MemoryGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const cards = useMemo(() => memoryRound(level, seed, recent), [level, seed, recent]);
  useRound(cards, memoryKeys, onRound);
  const pictures = usePictures();
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [last, setLast] = useState<'match' | 'miss' | null>(null);
  const pairs = cards.length / 2;
  const done = matched.length === cards.length;
  const byId = (id: number) => cards.find((c) => c.id === id)!;
  const miss = open.length === 2 && byId(open[0]).pair !== byId(open[1]).pair;

  // two that do not go together turn back after a moment
  useEffect(() => {
    if (!miss) return;
    const t = window.setTimeout(() => setOpen([]), BACK_AFTER);
    return () => window.clearTimeout(t);
  }, [miss]);

  const tap = (id: number) => {
    if (done || matched.includes(id) || open.includes(id)) return;
    if (open.length === 2) {
      // the two shown did not match: they turn back now and this one turns over
      setOpen([id]);
      setLast(null);
      return;
    }
    if (open.length === 0) {
      setOpen([id]);
      setLast(null);
      return;
    }
    const first = byId(open[0]);
    setMoves((m) => m + 1);
    if (first.pair === byId(id).pair) {
      setMatched((m) => [...m, first.id, id]);
      setOpen([]);
      setLast('match');
    } else {
      setOpen([open[0], id]);
      setLast('miss');
    }
  };

  const lastPair = last === 'match' ? cards.filter((c) => c.pair === byId(matched[matched.length - 1]).pair) : null;
  const lastWord = lastPair?.find((c) => c.kind === 'picture');
  const lastLetter = lastPair?.find((c) => c.kind === 'letter');
  const feedback = done
    ? { tone: 'ok' as const, text: 'Toate perechile!' }
    : lastWord
      ? { tone: 'ok' as const, text: `Da! ${lastWord.text} începe cu ${lastLetter?.text}.` }
      : last === 'miss'
        ? { tone: 'info' as const, text: 'Nu sunt pereche. Ține minte unde sunt!' }
        : { tone: 'info' as const, text: open.length === 1 ? 'Acum încă un cartonaș.' : 'Întoarce două cartonașe: o literă și poza care începe cu ea.' };

  const n = cards.length;
  // portrait: 6 and 8 cards in two wide columns (bigger for small hands), 12 in three; landscape: one or two rows
  const grid =
    n === 6
      ? 'grid-cols-2 max-w-[320px] landscape:grid-cols-3 landscape:max-w-[520px]'
      : n === 8
        ? 'grid-cols-2 max-w-[300px] landscape:grid-cols-4 landscape:max-w-[640px]'
        : 'grid-cols-3 max-w-[460px] landscape:grid-cols-6 landscape:max-w-[860px]';
  const shape = n === 12 ? 'aspect-square' : 'aspect-[5/4] landscape:aspect-square';

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-memory-game data-pairs={pairs}>
      <div className="flex flex-1 items-center justify-center py-2">
        <div className={clsx('grid w-full gap-2.5 sm:gap-3', grid)} role="group" aria-label="Cartonașele" data-cards>
          {cards.map((c, i) => {
            const up = open.includes(c.id) || matched.includes(c.id);
            const isMatched = matched.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => tap(c.id)}
                disabled={isMatched}
                aria-label={up ? (c.kind === 'letter' ? `litera ${c.text}` : `poza: ${c.text}`) : `cartonașul ${i + 1}, întors`}
                data-card={c.id}
                data-pair={c.pair}
                data-up={up ? '1' : '0'}
                className={clsx(shape, 'min-h-[64px] rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand', styles.flipCard, up && styles.flipped)}
              >
                <span className={styles.flipInner}>
                  <span className={clsx(styles.face, styles.back, 'rounded-2xl shadow-sm')} aria-hidden />
                  <span
                    aria-hidden
                    className={clsx(
                      styles.face,
                      styles.front,
                      'flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 p-1',
                      isMatched ? 'border-emerald-400 bg-emerald-50' : 'border-brand/40 bg-white',
                    )}
                  >
                    {c.kind === 'letter' ? (
                      <span className="font-bold leading-none text-ink" style={{ fontSize: n === 8 ? 'min(44px, 9vw)' : 'min(52px, 11vw)' }}>
                        {c.text}
                        <span className="ml-1 text-[0.7em] text-slate-500">{c.text.toLocaleLowerCase('ro-RO')}</span>
                      </span>
                    ) : (
                      <>
                        <span className="flex w-[70%] max-w-[96px] items-center justify-center [&>svg]:h-auto [&>svg]:w-full">
                          <Picture emoji={c.picture!} set={pictures} size={96} />
                        </span>
                        {isMatched && <span className="text-[15px] font-bold leading-tight text-emerald-800">{c.text}</span>}
                      </>
                    )}
                    {isMatched && (
                      <span className="absolute right-1 top-1">
                        <Tick size={18} />
                      </span>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {done && (
          <div className="flex justify-center">
            <button type="button" onClick={() => onFinish({ done: pairs, total: pairs, moves })} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              Gata
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
