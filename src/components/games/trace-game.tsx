'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clsx } from 'clsx';
import type { Pt } from '@/lib/glyphs/types';
import { polylineD } from '@/lib/glyphs/animation';
import { traceKeys, traceRound } from '@/lib/games/rounds';
import { traceLetter } from '@/lib/games/trace-targets';
import { LETTER_GOOD, pathLength, retryHint, scoreStroke, strokeAccepted, weightedPrecision, type TraceTolerance } from '@/lib/games/trace-score';
import { Feedback, RoundProgress, Tick, prefersReducedMotion, primaryButton, secondaryButton, useRound, type GameProps } from './ui';
import styles from './games.module.css';

/**
 * „Trasează litera”: the child traces a print letter with a finger on the three school lines, stroke by
 * stroke, in the order and direction of the sheets. The stroke to draw shows its start dot and number;
 * when the finger lifts, the stroke is scored (lib/games/trace-score.ts) and either turns green and the
 * next one is shown, or a gentle hint asks for another try. The precision is shown on the right.
 *
 * The board is one SVG in glyph units (the finger's position is mapped through its screen matrix), with
 * touch-action: none on it alone, so tracing never scrolls the page while the rest of it still can.
 */

const INK = '#2448E8';
const GOOD_INK = '#10B981';

/** Finger tolerances in screen pixels per level, turned into glyph units at the board's scale. */
const TOL_PX: Record<1 | 2 | 3, TraceTolerance> = { 1: { good: 14, bad: 46 }, 2: { good: 12, bad: 40 }, 3: { good: 10, bad: 34 } };
const HEIGHT: Record<1 | 2 | 3, string> = { 1: 'min(60dvh, 560px)', 2: 'min(46dvh, 420px)', 3: 'min(30dvh, 280px)' };

interface Done {
  points: Pt[];
  precision: number;
}

interface LetterResult {
  char: string;
  precision: number;
  skipped: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A small arrowhead at the end of a stroke, pointing the way the stroke goes. */
function arrowHead(pts: Pt[]): string | null {
  const end = pts[pts.length - 1];
  let k = pts.length - 2;
  while (k > 0 && Math.hypot(end.x - pts[k].x, end.y - pts[k].y) < 6) k--;
  const from = pts[Math.max(0, k)];
  const len = Math.hypot(end.x - from.x, end.y - from.y);
  if (len < 1) return null;
  const ux = (end.x - from.x) / len, uy = (end.y - from.y) / len;
  const tip = { x: end.x + ux * 4, y: end.y + uy * 4 };
  const back = { x: tip.x - ux * 9, y: tip.y - uy * 9 };
  const w = 5;
  return [tip, { x: back.x - uy * w, y: back.y + ux * w }, { x: back.x + uy * w, y: back.y - ux * w }].map((p) => `${p.x},${p.y}`).join(' ');
}

export default function TraceGame({ level, seed, options, recent, onRound, onFinish }: GameProps) {
  const chosen = useMemo(() => (Array.isArray(options.letters) ? (options.letters as string[]) : ['A']), [options.letters]);
  const letters = useMemo(() => traceRound(chosen, seed, recent), [chosen, seed, recent]);
  useRound(letters, traceKeys, onRound);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<LetterResult[]>([]);
  const char = letters[index];
  const letter = useMemo(() => traceLetter(char)!, [char]);
  const [done, setDone] = useState<Done[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [missed, setMissed] = useState<Pt[] | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'retry' | 'info'; text: string }>({ tone: 'info', text: 'Pune degetul pe punctul cu numărul 1.' });
  const [finished, setFinished] = useState<number | null>(null);
  const [demo, setDemo] = useState<Pt | null>(null);
  const [reduced] = useState(prefersReducedMotion);

  const svgRef = useRef<SVGSVGElement>(null);
  const liveRef = useRef<SVGPathElement>(null);
  const drawing = useRef<{ id: number; points: Pt[] } | null>(null);

  const current = finished === null ? letter.targets[done.length] : undefined;
  const v = letter.view;

  const toGlyph = (clientX: number, clientY: number): Pt | null => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const tolerance = (): TraceTolerance => {
    const scale = svgRef.current?.getScreenCTM()?.a || 2;
    const px = TOL_PX[level];
    return { good: clamp(px.good / scale, 4, 9), bad: clamp(px.bad / scale, 14, 28) };
  };

  const setLive = (pts: Pt[]) => {
    liveRef.current?.setAttribute('d', pts.length ? polylineD(pts.length === 1 ? [pts[0], { x: pts[0].x + 0.01, y: pts[0].y }] : pts) : '');
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!current || drawing.current) return;
    const p = toGlyph(e.clientX, e.clientY);
    if (!p) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = { id: e.pointerId, points: [p] };
    setMissed(null);
    setDemo(null);
    setLive([p]);
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drawing.current;
    if (!d || d.id !== e.pointerId) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = toGlyph(ev.clientX, ev.clientY);
      const last = d.points[d.points.length - 1];
      if (p && Math.hypot(p.x - last.x, p.y - last.y) >= 0.6) d.points.push(p);
    }
    setLive(d.points);
  };

  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drawing.current;
    if (!d || d.id !== e.pointerId || !current) return;
    drawing.current = null;
    setLive([]);
    const s = scoreStroke(current.points, d.points, tolerance());
    if (strokeAccepted(s, level)) {
      const next = [...done, { points: d.points, precision: s.precision }];
      setDone(next);
      setAttempts(0);
      if (next.length === letter.targets.length) {
        const precision = weightedPrecision(letter.targets.map((t) => t.points), next.map((x) => x.precision));
        setFinished(precision);
        setFeedback({ tone: 'ok', text: precision >= LETTER_GOOD ? `Bravo! Ai scris ${char}.` : `Ai scris ${char}. Data viitoare, mai încet pe linie.` });
      } else {
        setFeedback({ tone: 'ok', text: `Linia ${current.number}: ${s.precision}%. Acum linia ${letter.targets[next.length].number}.` });
      }
    } else {
      setMissed(d.points);
      setAttempts((a) => a + 1);
      setFeedback({ tone: 'retry', text: retryHint(s) });
    }
  };

  // after two tries, the stroke shows itself: a dot runs along it from the start (not with reduced motion)
  const showDemo = attempts >= 2 && !reduced && !!current;
  useEffect(() => {
    if (!showDemo || !current || current.dot) return;
    const pts = current.points;
    const total = pathLength(pts);
    const duration = clamp(total * 14, 700, 2200);
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = (now - t0) % (duration + 700);
      if (t > duration) setDemo(null);
      else {
        let want = (t / duration) * total;
        let i = 1;
        while (i < pts.length - 1 && want > Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)) {
          want -= Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          i++;
        }
        const a = pts[i - 1], b = pts[i];
        const seg = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const f = Math.min(1, want / seg);
        setDemo({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setDemo(null);
    };
  }, [showDemo, current]);

  const nextLetter = (skipped: boolean, precision: number) => {
    const all = [...results, { char, precision, skipped }];
    if (index + 1 >= letters.length) {
      const good = all.filter((r) => !r.skipped && r.precision >= LETTER_GOOD).length;
      const mean = Math.round(all.reduce((a, r) => a + r.precision, 0) / all.length);
      onFinish({ done: good, total: letters.length, precision: mean });
      return;
    }
    setResults(all);
    setIndex(index + 1);
    setDone([]);
    setAttempts(0);
    setMissed(null);
    setFinished(null);
    setFeedback({ tone: 'info', text: 'Pune degetul pe punctul cu numărul 1.' });
  };

  const skip = () => {
    const precision = weightedPrecision(letter.targets.map((t) => t.points), done.map((x) => x.precision));
    nextLetter(true, precision);
  };

  const running = done.length ? weightedPrecision(letter.targets.slice(0, done.length).map((t) => t.points), done.map((x) => x.precision)) : null;
  const shownPrecision = finished ?? running;
  const trackW = level === 1 ? 20 : level === 2 ? 14 : 7;
  const trackColor = level === 1 ? '#E3E9FB' : level === 2 ? '#E9ECF2' : '#DDE2EA';
  const head = current && !current.dot && level < 3 ? arrowHead(current.points) : null;
  const dotR = level === 3 ? 9 : 6.5;
  const arrowsFor = current && (level === 1 || attempts >= 2) ? letter.arrows[current.stroke] ?? [] : [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-3 pb-4 pt-3 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <RoundProgress index={index} total={letters.length} label="Litera" />
        <div className="text-right" data-precision>
          <p className="text-[22px] font-bold leading-none text-ink tabular-nums sm:text-[28px]" aria-live="polite">
            Precizie: {shownPrecision === null ? '–' : `${shownPrecision}%`}
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {letter.targets.map((t, i) => (
              <span key={i} className={clsx('ml-2 inline-block', i < done.length ? 'text-emerald-700' : 'text-slate-400')}>
                {t.number}: {i < done.length ? `${done[i].precision}%` : '…'}
              </span>
            ))}
          </p>
        </div>
      </div>

      <div className="mt-2 flex flex-1 items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}
          role="img"
          aria-label={`Litera ${char} de trasat. ${current ? `Linia ${current.number} din ${letter.targets[letter.targets.length - 1].number}.` : 'Gata.'}`}
          className="block w-full select-none rounded-3xl bg-white"
          style={{ height: HEIGHT[level], touchAction: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          data-trace-board
          data-char={char}
          data-target={finished === null ? done.length : -1}
          data-targets={JSON.stringify(letter.targets.map((t) => t.points.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10])))}
        >
          {/* the three school lines */}
          <line x1={v.x} x2={v.x + v.w} y1={0} y2={0} stroke="#C3CBDA" strokeWidth={1.2} />
          <line x1={v.x} x2={v.x + v.w} y1={50} y2={50} stroke="#D5DBE6" strokeWidth={1.2} strokeDasharray="4 4" />
          <line x1={v.x} x2={v.x + v.w} y1={100} y2={100} stroke="#AEB8CC" strokeWidth={1.6} />

          {/* the letter as a light track */}
          {letter.targets.map((t, i) =>
            t.dot ? (
              <circle key={i} cx={t.points[0].x} cy={t.points[0].y} r={trackW * 0.6} fill={trackColor} />
            ) : (
              <path key={i} d={polylineD(t.points)} fill="none" stroke={trackColor} strokeWidth={trackW * t.pen} strokeLinecap="round" strokeLinejoin="round" />
            ),
          )}

          {/* the stroke to draw: a dashed centre line (levels 1 and 2) and the sheets' arrows (level 1, or after two tries) */}
          {current && !current.dot && level < 3 && (
            <path d={polylineD(current.points)} fill="none" stroke="#8CA3F2" strokeWidth={1.6} strokeDasharray="3 4" strokeLinecap="round" />
          )}
          {head && <polygon points={head} fill="#8CA3F2" aria-hidden />}
          {arrowsFor.map((a, i) => (
            <g key={i} aria-hidden>
              <path d={a.d} fill="none" stroke="#5A78EC" strokeWidth={1.8} strokeLinecap="round" />
              <polygon points={a.head.map((p) => `${p.x},${p.y}`).join(' ')} fill="#5A78EC" />
            </g>
          ))}

          {/* what was traced well */}
          {done.map((d, i) => (
            <path key={i} d={polylineD(d.points.length > 1 ? d.points : [d.points[0], { x: d.points[0].x + 0.01, y: d.points[0].y }])} fill="none" stroke={GOOD_INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {/* the last try that did not count, faint */}
          {missed && missed.length > 0 && (
            <path d={polylineD(missed.length > 1 ? missed : [missed[0], { x: missed[0].x + 0.01, y: missed[0].y }])} fill="none" stroke="#F59E0B" strokeOpacity={0.45} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          )}

          {/* start dot and number of the stroke to draw */}
          {current && (
            <g aria-hidden>
              <circle cx={current.points[0].x} cy={current.points[0].y} r={dotR * 1.8} fill={INK} className={styles.breathe} />
              <circle cx={current.points[0].x} cy={current.points[0].y} r={dotR} fill={INK} />
              <text
                x={current.numberAt.x}
                y={current.numberAt.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={level === 3 ? 17 : 13}
                fontWeight={700}
                fill={INK}
                stroke="#fff"
                strokeWidth={3}
                paintOrder="stroke"
                style={{ fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif' }}
              >
                {current.number}
              </text>
            </g>
          )}
          {demo && <circle cx={demo.x} cy={demo.y} r={6} fill="#F59E0B" aria-hidden />}

          {/* the finger's line while it draws */}
          <path ref={liveRef} d="" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="mt-3 space-y-3">
        <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
        {finished !== null ? (
          <div className={clsx('flex flex-col items-center gap-3', styles.fadeIn)}>
            <p className="flex items-center gap-2 text-xl font-bold text-ink">
              <Tick /> Litera {char}: {finished}%
            </p>
            <button type="button" onClick={() => nextLetter(false, finished)} className={clsx(primaryButton, 'w-full sm:w-auto sm:min-w-[260px]')} data-next>
              {index + 1 >= letters.length ? 'Gata' : 'Următoarea literă'}
            </button>
          </div>
        ) : (
          attempts >= 3 && (
            <div className="flex justify-center">
              <button type="button" onClick={skip} className={secondaryButton}>
                Sari peste litera aceasta
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
