'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { rhymeKeys, rhymeRound, type RhymeCard } from '@/lib/games/rhymes';
import { Picture, usePictures } from './pictures';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Perechi care rimează”: picture cards with their names; the child taps one, then the one that rhymes
 * with it. A right pair turns green and the shared ending is coloured in both names; a wrong second
 * card nudges softly and the first stays chosen. Tapping the chosen card again lets it go. A pair is
 * done well when its first card found its partner without a wrong try.
 */

export default function RhymeGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const boards = useMemo(() => rhymeRound(level, seed, recent), [level, seed, recent]);
  useRound(boards, rhymeKeys, onRound);
  const total = boards.reduce((s, b) => s + b.length / 2, 0);
  const pictures = usePictures();
  const [board, setBoard] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [missedGroups, setMissedGroups] = useState<number[]>([]);
  const [wrongTry, setWrongTry] = useState<{ a: number; b: number; n: number } | null>(null);
  const [lastPair, setLastPair] = useState<[RhymeCard, RhymeCard] | null>(null);
  const [good, setGood] = useState(0);
  const cards = boards[board];
  const done = matched.length === cards.length;
  const byId = (id: number) => cards.find((c) => c.id === id)!;
  const pairsBefore = boards.slice(0, board).reduce((s, b) => s + b.length / 2, 0);

  const tap = (id: number) => {
    if (done || matched.includes(id)) return;
    if (chosen === null) {
      setChosen(id);
      setWrongTry(null);
      return;
    }
    if (chosen === id) {
      setChosen(null);
      return;
    }
    const a = byId(chosen);
    const b = byId(id);
    if (a.group === b.group) {
      setMatched((m) => [...m, a.id, b.id]);
      setChosen(null);
      setWrongTry(null);
      setLastPair([a, b]);
      if (!missedGroups.includes(a.group)) setGood((g) => g + 1);
    } else {
      setMissedGroups((m) => (m.includes(a.group) ? m : [...m, a.group]));
      setWrongTry((w) => ({ a: a.id, b: b.id, n: (w?.n ?? 0) + 1 }));
    }
  };

  const next = () => {
    if (board + 1 >= boards.length) {
      onFinish({ done: good, total });
      return;
    }
    setBoard(board + 1);
    setChosen(null);
    setMatched([]);
    setWrongTry(null);
    setLastPair(null);
  };

  const wrongA = wrongTry ? byId(wrongTry.a) : null;
  const wrongB = wrongTry ? byId(wrongTry.b) : null;
  const feedback = done
    ? { tone: 'ok' as const, text: board + 1 >= boards.length ? 'Toate perechile rimează!' : 'Toate perechile! Mai e un rând de cartonașe.' }
    : wrongA && wrongB && chosen !== null
      ? { tone: 'retry' as const, text: `„${wrongA.word}” și „${wrongB.word}” nu se termină la fel. Mai încearcă.` }
      : lastPair && chosen === null
        ? { tone: 'ok' as const, text: `${lastPair[0].word} – ${lastPair[1].word}: se termină la fel, cu „-${lastPair[0].rime}”.` }
        : chosen !== null
          ? { tone: 'info' as const, text: `Ce rimează cu „${byId(chosen).word}”?` }
          : { tone: 'info' as const, text: 'Spune cuvintele cu voce tare. Atinge unul, apoi perechea lui care rimează.' };

  const n = cards.length;
  const cols = n === 12 ? 'grid-cols-3 landscape:grid-cols-6' : n === 8 ? 'grid-cols-2 min-[560px]:grid-cols-4 landscape:grid-cols-4' : 'grid-cols-2 min-[560px]:grid-cols-3 landscape:grid-cols-3';
  const pic = n === 12 ? 56 : 72;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-rhyme-game data-board={board}>
      <RoundProgress index={pairsBefore + matched.length / 2} total={total} label="Perechea" />

      <div className="flex flex-1 items-center justify-center py-3">
        <div className={clsx('grid w-full gap-2.5 sm:gap-3', cols, n === 12 ? 'max-w-[760px]' : 'max-w-[640px]')} role="group" aria-label="Cartonașele" data-cards>
          {cards.map((c) => {
            const isMatched = matched.includes(c.id);
            const isChosen = chosen === c.id;
            const isWrong = wrongTry?.b === c.id && chosen !== null;
            const cut = c.word.length - c.rime.length;
            return (
              <button
                key={`${board}-${c.id}-${isWrong ? wrongTry!.n : 0}`}
                type="button"
                onClick={() => tap(c.id)}
                aria-pressed={isChosen || isMatched}
                aria-label={c.word}
                disabled={isMatched}
                data-card={c.word}
                data-group={c.group}
                className={clsx(
                  'relative flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-2xl border-2 bg-white p-2 transition-colors',
                  isMatched
                    ? clsx('border-emerald-400 bg-emerald-50', styles.pop)
                    : isChosen
                      ? 'border-brand bg-brand-soft ring-4 ring-brand/20'
                      : isWrong
                        ? clsx('border-amber-400 bg-amber-50', styles.nudge)
                        : 'border-line hover:border-brand active:bg-brand-soft',
                )}
              >
                <Picture emoji={c.picture} set={pictures} size={pic} />
                <span className={clsx('font-bold leading-tight text-ink', n === 12 ? 'text-[17px]' : 'text-xl')} aria-hidden>
                  {isMatched ? (
                    <>
                      {c.word.slice(0, cut)}
                      <span className="text-emerald-700 underline decoration-emerald-400 decoration-[3px] underline-offset-4">{c.word.slice(cut)}</span>
                    </>
                  ) : (
                    c.word
                  )}
                </span>
                {isMatched && (
                  <span className="absolute right-1.5 top-1.5">
                    <Tick size={22} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {done && (
          <div className="flex justify-center">
            <button type="button" onClick={next} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              {board + 1 >= boards.length ? 'Gata' : 'Mai departe'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
