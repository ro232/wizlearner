'use client';

import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { clockKeys, clockRound, clockWords, digital, handsWords, hourAngle, minuteAngle, type ClockTime } from '@/lib/games/clock';
import { Feedback, RoundProgress, Tick, primaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Cât este ceasul?”: a clock drawn like the one on the sheets (60 ticks, the numbers 1–12, a short
 * thick hour hand and a long thin minute hand, here in blue so the two are told apart) and three
 * times to choose from. A wrong choice says where the hands point and lets the child try again.
 * Done well = right at the first tap.
 */

const INK = '#14213D';
const BLUE = '#2448E8';
const R = 92;

const at = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: r * Math.sin(a), y: -r * Math.cos(a) };
};

/** The hands as parts of the radius, as on the sheets (worksheet/clock.ts): the minute hand ends before the numbers. */
const HOUR = { length: 0.36, width: 8.7 };
const MINUTE = { length: 0.58, width: 4 };

export function ClockFace({ time, className }: { time: ClockTime; className?: string }) {
  const hour = at(R * HOUR.length, hourAngle(time));
  const minute = at(R * MINUTE.length, minuteAngle(time));
  return (
    <svg viewBox="-100 -100 200 200" role="img" aria-label="Ceasul" className={clsx('block', className)} data-clock={digital(time)}>
      <circle r={R} fill="#fff" stroke={INK} strokeWidth={4.5} />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const a = at(R * 0.93, i * 6);
        const b = at(R * (big ? 0.82 : 0.88), i * 6);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={big ? INK : '#9AA4B8'} strokeWidth={big ? 2.4 : 1.1} strokeLinecap="round" />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const p = at(R * 0.71, (i + 1) * 30);
        return (
          <text key={i} x={p.x} y={p.y + 6.6} textAnchor="middle" fontSize={18.4} fontWeight={700} fill={INK} style={{ fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}>
            {i + 1}
          </text>
        );
      })}
      <line x1={0} y1={0} x2={hour.x} y2={hour.y} stroke={INK} strokeWidth={HOUR.width} strokeLinecap="round" />
      <line x1={0} y1={0} x2={minute.x} y2={minute.y} stroke={BLUE} strokeWidth={MINUTE.width} strokeLinecap="round" />
      <circle r={5.5} fill={INK} />
    </svg>
  );
}

export default function ClockGame({ level, seed, recent, onRound, onFinish }: GameProps) {
  const items = useMemo(() => clockRound(level, seed, recent), [level, seed, recent]);
  useRound(items, clockKeys, onRound);
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [found, setFound] = useState(false);
  const [good, setGood] = useState(0);
  const item = items[index];

  const tap = (i: number) => {
    if (found || tried.includes(i)) return;
    if (i === item.answer) {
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

  const hands = handsWords(item.time);
  const feedback = found
    ? { tone: 'ok' as const, text: `Da! Este ${clockWords(item.time)} (${digital(item.time)}).` }
    : tried.length
      ? { tone: 'retry' as const, text: `Uită-te bine: ${hands}. Mai încearcă.` }
      : { tone: 'info' as const, text: level === 1 ? 'Acul mic (negru) arată ora. Cât este ceasul?' : 'Acul mic (negru) arată ora, acul mare (albastru) minutele.' };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-5 pt-3 sm:px-5" data-clock-game data-time={digital(item.time)} data-answer={clockWords(item.time)}>
      <RoundProgress index={index} total={items.length} label="Ceasul" />

      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-3 landscape:flex-row landscape:gap-10">
        <div className={clsx('shrink-0 rounded-full bg-brand-soft p-3', found && styles.pop)}>
          <ClockFace time={item.time} className="h-[236px] w-[236px] landscape:max-lg:h-[190px] landscape:max-lg:w-[190px] lg:h-[300px] lg:w-[300px] [@media(max-height:720px)_and_(orientation:portrait)]:h-[196px] [@media(max-height:720px)_and_(orientation:portrait)]:w-[196px]" />
        </div>

        <div className="flex w-full max-w-[420px] flex-col gap-2.5" role="group" aria-label="Variantele" data-options>
          {item.options.map((o, i) => {
            const wrong = tried.includes(i);
            const right = found && i === item.answer;
            return (
              <button
                key={`${index}-${i}`}
                type="button"
                onClick={() => tap(i)}
                aria-pressed={right || wrong}
                data-option={clockWords(o)}
                className={clsx(
                  'relative flex min-h-[56px] items-center justify-center rounded-2xl border-2 px-4 text-[22px] font-bold transition-colors',
                  right ? clsx('border-emerald-400 bg-emerald-50 text-emerald-900', styles.pop) : wrong ? clsx('border-amber-300 bg-amber-50/70 text-slate-500', styles.nudge) : 'border-line bg-white text-ink hover:border-brand active:bg-brand-soft',
                  found && !right && 'opacity-50',
                )}
              >
                {clockWords(o)}
                {right && (
                  <span className="absolute right-3">
                    <Tick size={28} />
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
