'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Footprints, Play, RotateCcw } from 'lucide-react';
import { buildAnimationPlan, frameAt, scriptGlyph, strokeArrows, timingFor, type AnimArrow, type AnimationPlan, type AnimationScript } from '@/lib/glyphs/animation';
import { SLANT } from '@/lib/glyphs/cursive';
import { MARK_INK } from '@/lib/glyphs/render';
import { animationLabel } from '@/lib/letters/how-to-write';

/**
 * „Cum se scrie litera A”: the letter drawn stroke by stroke on the school lines, in the order and
 * direction of the sheets (the same glyph data, see glyphs/animation.ts).
 *
 *   <LetterAnimation char="A" />            one letter or digit
 *   <LetterAnimation char={['A', 'a']} />   the capital, then the small letter, side by side
 *   <LetterAnimation char={['A', 'a']} script="cursive" />   the same in handwriting („de mână”)
 *
 * Plays once when it first scrolls into view; „Arată din nou” replays it, „Încet / Normal” sets the
 * pace, „Pas cu pas” draws one stroke per tap. With reduced motion the strokes are shown still, with
 * their numbers and the arrows of the sheets, and „Pas cu pas” shows them one at a time.
 * No animation library: one requestAnimationFrame loop drives a clock; the picture is worked out
 * from it (frameAt), drawn with stroke-dashoffset on flattened paths (no getTotalLength, so Safari
 * iOS draws exactly what is computed).
 */

/*
 * Handwriting („de mână”) is drawn from glyphs/cursive.ts as the handwriting sheets draw it; the
 * owner has not reviewed these animations yet (pending his review; no notice on the page, his choice).
 */
export type { AnimationScript };

const BRAND = '#2448E8';
const FAINT = '#E3E7EF';
const RULE = '#AEB8CC';
const RULE_MID = '#C3CBDA';
const RULE_SLANT = '#DCE1EA';
const PENCIL = '#E8913A';
const PAD = 18;
const MIN_W = 92;

/** What differs between print and handwriting on screen. */
interface ScriptLook {
  /** Stroke width in glyph units, as on the sheets (print 10, handwriting 6). */
  pen: number;
  /** Top and bottom of the picture, glyph units. */
  top: number;
  bottom: number;
  /** Radius and font size of the number circles. */
  numberR: number;
  numberSize: number;
}

const LOOK: Record<AnimationScript, ScriptLook> = {
  // room for the marks of Ă, Â, Î above; the descenders (g, j, p, q, y) and the comma of Ș, Ț below
  print: { pen: 10, top: -48, bottom: 148, numberR: 7.4, numberSize: 10.5 },
  // the handwriting ruling goes from the top line (0) to the tail line (150); Ă's breve reaches −17
  cursive: { pen: timingFor('cursive').strokeWidth, top: -34, bottom: 166, numberR: 6.6, numberSize: 9.5 },
};
/** Between the capital and the small letter. */
const GAP_BETWEEN = 700;
const SLOW = 1.8;

interface Item {
  ch: string;
  plan: AnimationPlan;
  arrows: AnimArrow[][];
  offset: number;
  view: { x: number; w: number };
}

/** The width of a letter's picture: the letter, its numbers and the arrows of the sheets, with a margin. */
function viewOf(plan: AnimationPlan, arrows: AnimArrow[][]): { x: number; w: number } {
  // (the same margins for both scripts; handwriting letters start with their lead-in at x = 0)
  let lo = Math.min(plan.bbox.minX, 0) - PAD;
  let hi = Math.max(plan.bbox.maxX, plan.width) + PAD;
  const xs = [...plan.strokes.map((s) => s.numberAt.x), ...arrows.flat().flatMap((a) => a.head.map((p) => p.x))];
  for (const x of xs) {
    lo = Math.min(lo, x - 9);
    hi = Math.max(hi, x + 9);
  }
  for (const a of arrows.flat()) {
    for (const m of a.d.matchAll(/[ML](-?[\d.]+) /g)) {
      lo = Math.min(lo, Number(m[1]) - 4);
      hi = Math.max(hi, Number(m[1]) + 4);
    }
  }
  const w = hi - lo;
  if (w >= MIN_W) return { x: lo, w };
  return { x: lo - (MIN_W - w) / 2, w: MIN_W };
}

/**
 * The ruling of the handwriting sheets (worksheet/rows.ts guideOps with cursive): the body of the small
 * letters between the two strong lines (50 and 100), a light line for the tall letters (0) and one for
 * the tails (150), and light slanted lines with the slope of the letters, 34 units apart.
 */
function CursiveRuling({ x, w }: { x: number; w: number }) {
  const lean = 150 * SLANT;
  const slants: number[] = [];
  for (let px = Math.floor((x - lean) / 34) * 34; px <= x + w; px += 34) slants.push(px);
  return (
    <g aria-hidden data-ruling="cursive">
      {slants.map((px) => (
        <line key={px} x1={px} y1={150} x2={px + lean} y2={0} stroke={RULE_SLANT} strokeWidth={0.9} />
      ))}
      <line x1={x} x2={x + w} y1={0} y2={0} stroke={RULE_MID} strokeWidth={1} />
      <line x1={x} x2={x + w} y1={50} y2={50} stroke={RULE} strokeWidth={1.5} />
      <line x1={x} x2={x + w} y1={100} y2={100} stroke={RULE} strokeWidth={1.8} />
      <line x1={x} x2={x + w} y1={150} y2={150} stroke={RULE_MID} strokeWidth={1} />
    </g>
  );
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    // Safari < 14 only knows addListener
    if (mq.addEventListener) mq.addEventListener('change', update);
    else mq.addListener(update);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', update);
      else mq.removeListener(update);
    };
  }, []);
  return reduced;
}

export interface LetterAnimationProps {
  char: string | string[];
  script?: AnimationScript;
  /** Height of the lines, px (the width follows the letter). */
  height?: number;
  /** Play once on first sight (default true). */
  autoplay?: boolean;
  /** The buttons under the picture: all of them (default), or only a quiet „Arată din nou” (the home page). */
  controls?: 'all' | 'replay';
  className?: string;
}

export function LetterAnimation({ char, script = 'print', height = 220, autoplay = true, controls = 'all', className }: LetterAnimationProps) {
  const chars = useMemo(() => (Array.isArray(char) ? char : [char]), [char]);
  const charsKey = chars.join('|');
  const items = useMemo<Item[]>(() => {
    let offset = 0;
    const out: Item[] = [];
    for (const ch of chars) {
      const g = scriptGlyph(ch, script);
      if (!g) continue;
      const timing = timingFor(script);
      const plan = buildAnimationPlan(g, timing);
      const arrows = strokeArrows(g, timing.strokeWidth, timing.minDotRadius);
      out.push({ ch, plan, arrows, offset, view: viewOf(plan, arrows) });
      offset += plan.total + GAP_BETWEEN;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [charsKey, script]);
  // every stroke of every letter on one clock
  const timeline = useMemo(
    () => items.flatMap((it, i) => it.plan.strokes.map((s) => ({ item: i, start: it.offset + s.delay, end: it.offset + s.delay + s.duration }))),
    [items],
  );
  const total = timeline.length ? timeline[timeline.length - 1].end : 0;

  const reduced = usePrefersReducedMotion();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [stepMode, setStepMode] = useState(false);
  const [shownSteps, setShownSteps] = useState(0); // strokes shown in step mode
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef({ t: 0, target: 0, last: 0, raf: 0 });
  const slowRef = useRef(slow);
  slowRef.current = slow;
  const seen = useRef(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(clock.current.raf);
    clock.current.raf = 0;
    setPlaying(false);
  }, []);

  const run = useCallback(
    (from: number, to: number) => {
      cancelAnimationFrame(clock.current.raf);
      const c = clock.current;
      c.t = from;
      c.target = to;
      c.last = 0;
      setTime(from);
      setPlaying(true);
      const tick = (now: number) => {
        // a hidden tab or a slow frame never jumps the drawing ahead
        const dt = c.last ? Math.min(100, now - c.last) : 16;
        c.last = now;
        c.t = Math.min(c.target, c.t + dt / (slowRef.current ? SLOW : 1));
        setTime(c.t);
        if (c.t >= c.target) {
          c.raf = 0;
          setPlaying(false);
          return;
        }
        c.raf = requestAnimationFrame(tick);
      };
      c.raf = requestAnimationFrame(tick);
    },
    [],
  );

  useEffect(() => () => cancelAnimationFrame(clock.current.raf), []);

  // a new letter (or the other script): start again from nothing
  useEffect(() => {
    stop();
    setTime(0);
    setShownSteps(0);
    seen.current = false;
  }, [charsKey, script, stop]);

  // play once on first sight (not on every render, not when coming back into view)
  useEffect(() => {
    if (!autoplay || reduced || stepMode) return;
    const el = root.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      if (!seen.current) {
        seen.current = true;
        run(0, total);
      }
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (seen.current || !entries.some((e) => e.isIntersecting)) return;
        seen.current = true;
        io.disconnect();
        run(0, total);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoplay, reduced, stepMode, run, total, charsKey, script]);

  const replay = () => {
    seen.current = true;
    setStepMode(false);
    run(0, total);
  };

  const toggleSteps = () => {
    stop();
    seen.current = true;
    setShownSteps(0);
    setStepMode((s) => !s);
    setTime(0);
  };

  const nextStep = () => {
    if (shownSteps >= timeline.length) {
      setShownSteps(0);
      stop();
      setTime(0);
      return;
    }
    const k = shownSteps;
    setShownSteps(k + 1);
    if (reduced) {
      setTime(timeline[k].end);
      return;
    }
    run(timeline[k].start, timeline[k].end);
  };

  // what is on screen: in reduced motion everything is still (all strokes, or the steps shown so far)
  const shownTime = reduced ? (stepMode ? (shownSteps ? timeline[shownSteps - 1].end : 0) : Infinity) : time;
  const finished = shownTime >= total && total > 0;
  const showArrows = reduced || (finished && !stepMode);

  // the stroke being drawn, for the line under the picture: „Litera a: linia 1 din 2”
  let current = -1;
  for (let i = 0; i < timeline.length; i++) if (shownTime >= timeline[i].start) current = i;
  const cur = current >= 0 ? items[timeline[current].item] : null;
  const curNumber = cur ? current - timeline.findIndex((x) => x.item === timeline[current].item) + 1 : 0;
  const status = finished
    ? 'Gata!'
    : cur
      ? `${items.length > 1 ? `${/\d/.test(cur.ch) ? 'Cifra' : 'Litera'} ${cur.ch}: linia` : 'Linia'} ${curNumber} din ${cur.plan.strokes.length}`
      : stepMode
        ? 'Apasă „Linia următoare”.'
        : '\u00a0';

  if (!items.length) return null;
  const look = LOOK[script];
  const PEN = look.pen;
  const { top: TOP, bottom: BOTTOM } = look;

  return (
    <div ref={root} className={className} data-letter-animation={charsKey} data-script={script}>
      <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-8">
        {items.map((it) => {
          const f = frameAt(it.plan, shownTime - it.offset);
          const scale = height / (BOTTOM - TOP);
          const lower = chars.length > 1 && it.ch !== it.ch.toLocaleUpperCase('ro');
          return (
            <figure key={it.ch} className="m-0 flex flex-col items-center">
              <svg
                role="img"
                aria-label={animationLabel(it.ch, script)}
                viewBox={`${it.view.x} ${TOP} ${it.view.w} ${BOTTOM - TOP}`}
                width={Math.round(it.view.w * scale)}
                height={height}
                className="block max-w-full h-auto select-none"
                data-glyph={it.ch}
              >
                {script === 'cursive' ? (
                  <CursiveRuling x={it.view.x} w={it.view.w} />
                ) : (
                  <>
                    {/* the school lines: top, the middle one dashed, the baseline */}
                    <line x1={it.view.x} x2={it.view.x + it.view.w} y1={0} y2={0} stroke={RULE} strokeWidth={1.3} />
                    <line x1={it.view.x} x2={it.view.x + it.view.w} y1={50} y2={50} stroke={RULE_MID} strokeWidth={1.3} strokeDasharray="5 5" />
                    <line x1={it.view.x} x2={it.view.x + it.view.w} y1={100} y2={100} stroke={RULE} strokeWidth={2} />
                  </>
                )}
                {/* the letter, faint, underneath */}
                <g aria-hidden>
                  {it.plan.strokes.map((s) =>
                    s.dot ? (
                      <circle key={s.number} cx={s.start.x} cy={s.start.y} r={PEN * 0.62} fill={FAINT} />
                    ) : (
                      s.runs.map((r, k) => <path key={`${s.number}-${k}`} d={r.d} fill="none" stroke={FAINT} strokeWidth={PEN * s.pen} strokeLinecap="round" strokeLinejoin="round" />)
                    ),
                  )}
                </g>
                {/* the strokes drawn so far */}
                <g aria-hidden>
                  {it.plan.strokes.map((s, i) =>
                    s.dot ? (
                      <circle key={s.number} cx={s.start.x} cy={s.start.y} r={PEN * 0.62 * Math.min(1, f.drawn[i][0] / (s.runs[0].length || 1))} fill={BRAND} />
                    ) : (
                      s.runs.map((r, k) => {
                        const d = f.drawn[i][k];
                        return (
                          <path
                            key={`${s.number}-${k}`}
                            d={r.d}
                            fill="none"
                            stroke={BRAND}
                            strokeWidth={PEN * s.pen}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray={`${r.length + 1} ${r.length + 2}`}
                            strokeDashoffset={r.length + 1 - d}
                            opacity={d > 0.05 ? 1 : 0}
                          />
                        );
                      })
                    ),
                  )}
                </g>
                {/* the arrows of the sheets, on the still picture and at the end */}
                {showArrows && (
                  <g aria-hidden className="letter-anim-fade">
                    {it.arrows.map((list, i) =>
                      i < f.started
                        ? list.map((a, k) => (
                            <g key={`${i}-${k}`}>
                              <path d={a.d} fill="none" stroke={MARK_INK} strokeWidth={PEN * 0.2} strokeLinecap="round" />
                              <polygon points={a.head.map((p) => `${p.x},${p.y}`).join(' ')} fill={MARK_INK} />
                            </g>
                          ))
                        : null,
                    )}
                  </g>
                )}
                {/* each stroke's number, in a small circle beside its start, as the stroke begins */}
                <g aria-hidden>
                  {it.plan.strokes.map((s, i) =>
                    i < f.started ? (
                      <g key={s.number} className="letter-anim-pop">
                        <circle cx={s.numberAt.x} cy={s.numberAt.y} r={look.numberR} fill={BRAND} stroke="#fff" strokeWidth={1.2} />
                        <text x={s.numberAt.x} y={s.numberAt.y + 0.4} fontSize={look.numberSize} fontWeight={700} fill="#fff" textAnchor="middle" dominantBaseline="central" fontFamily="Nunito, 'Segoe UI', Arial, sans-serif">
                          {s.number}
                        </text>
                      </g>
                    ) : null,
                  )}
                </g>
                {/* the pencil tip */}
                {f.pencil && !reduced && <circle cx={f.pencil.x} cy={f.pencil.y} r={6.4} fill={PENCIL} stroke="#fff" strokeWidth={2} aria-hidden data-pencil />}
              </svg>
              {chars.length > 1 && <figcaption className="mt-1 text-sm font-semibold text-slate-600">{lower ? 'litera mică' : 'litera mare'}</figcaption>}
            </figure>
          );
        })}
      </div>

      <p className="mt-2 text-center text-base font-semibold text-ink min-h-6" data-status>
        {status}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {!reduced && (
          <button
            type="button"
            onClick={replay}
            className={`inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              controls === 'replay' ? 'border border-line-strong bg-white text-ink hover:bg-paper' : 'bg-brand text-white hover:bg-brand-hover'
            }`}
            data-replay
          >
            {playing ? <RotateCcw className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />} Arată din nou
          </button>
        )}
        {!reduced && controls === 'all' && (
          <div role="group" aria-label="Viteza" className="inline-flex rounded-xl border border-line-strong bg-white p-1">
            {[
              { v: true, label: 'Încet' },
              { v: false, label: 'Normal' },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                aria-pressed={slow === o.v}
                onClick={() => setSlow(o.v)}
                className={`min-h-10 min-w-[72px] rounded-lg px-3 text-sm font-bold ${slow === o.v ? 'bg-brand text-white' : 'text-ink hover:bg-paper'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}
        {controls === 'all' && (
        <button
          type="button"
          aria-pressed={stepMode}
          onClick={toggleSteps}
          className={`inline-flex min-h-12 items-center gap-2 rounded-xl border px-4 text-sm font-bold ${stepMode ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong bg-white text-ink hover:bg-paper'}`}
          data-steps
        >
          <Footprints className="h-4 w-4" aria-hidden /> Pas cu pas
        </button>
        )}
      </div>
      {stepMode && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={nextStep}
            disabled={playing}
            className="inline-flex min-h-12 items-center rounded-xl bg-ink px-6 text-base font-bold text-white disabled:opacity-60"
            data-next-step
          >
            {shownSteps >= timeline.length ? 'De la început' : 'Linia următoare'}
          </button>
        </div>
      )}
    </div>
  );
}
