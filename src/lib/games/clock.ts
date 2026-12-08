import type { Level } from './catalog';
import { shuffle, type Rng } from './rng';
import { NO_RECENT, freshFirst, unlike, type Recent } from './recent';

/**
 * „Cât este ceasul?”: a clock with hands and three times to choose from. The times are said as on the
 * clock sheets (worksheet/clock.ts timeWords: „3 și jumătate”, „4 fără un sfert”, „3 și 20 de
 * minute”), with „ora” in front, as a child answers „Cât este ceasul?”: „ora 3 și jumătate”. The words
 * are written again here, not imported, so the game's chunk does not carry the sheet renderer; a test
 * checks that both say every time of the day the same way. Pure, no DOM.
 */

export interface ClockTime {
  /** 1–12, as on the clock face. */
  h: number;
  /** 0–55, a multiple of 5. */
  m: number;
}

const nextHour = (h: number) => (h % 12) + 1;
const minutes = (n: number) => `${n} ${n >= 20 ? 'de ' : ''}minute`;

/** As on the sheets: „ora 3”, „3 și jumătate”, „3 și un sfert”, „4 fără un sfert”, „3 și 20 de minute”, „4 fără 10 minute”. */
export function sheetWords({ h, m }: ClockTime): string {
  if (m === 0) return `ora ${h}`;
  if (m === 30) return `${h} și jumătate`;
  if (m === 15) return `${h} și un sfert`;
  if (m === 45) return `${nextHour(h)} fără un sfert`;
  return m < 30 ? `${h} și ${minutes(m)}` : `${nextHour(h)} fără ${minutes(60 - m)}`;
}

/** What the child chooses: „ora 3”, „ora 3 și jumătate”, „ora 7 fără un sfert”. */
export const clockWords = (t: ClockTime) => (t.m === 0 ? sheetWords(t) : `ora ${sheetWords(t)}`);

export const digital = ({ h, m }: ClockTime) => `${h}:${String(m).padStart(2, '0')}`;

/** Where the hands point (the hint after a wrong choice), as on the sheets' answers. */
export function handsWords({ h, m }: ClockTime): string {
  const small = m === 0 ? `acul mic la ${h}` : `acul mic între ${h} și ${nextHour(h)}`;
  return `${small}, acul mare la ${m === 0 ? 12 : m / 5}`;
}

/** Angles in degrees, clockwise from 12: the hour hand moves on between the numbers. */
export const hourAngle = ({ h, m }: ClockTime) => ((h % 12) + m / 60) * 30;
export const minuteAngle = ({ m }: ClockTime) => m * 6;

/** The minutes of each level: 1 ore fixe, 2 also half hours (clasa I), 3 quarters and every 5 minutes (clasa a II-a). */
export const CLOCK_MINUTES: Record<Level, number[]> = {
  1: [0],
  2: [0, 30],
  3: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
};

export interface ClockItem {
  time: ClockTime;
  /** Three times, the right one among them. */
  options: ClockTime[];
  answer: number;
}

export const CLOCK_ROUND = 6;

const same = (a: ClockTime, b: ClockTime) => a.h === b.h && a.m === b.m;
const wrapHour = (h: number) => ((((h - 1) % 12) + 12) % 12) + 1;

/** Mistakes a child really makes, most likely first: the next or the previous hour, the hands swapped, the half hour forgotten. */
export function likelyMistakes(t: ClockTime, level: Level): ClockTime[] {
  const { h, m } = t;
  const out: ClockTime[] = [];
  if (level === 1) out.push({ h: wrapHour(h + 1), m: 0 }, { h: wrapHour(h - 1), m: 0 }, { h: wrapHour(12 - h), m: 0 }, { h: wrapHour(h + 6), m: 0 });
  else if (level === 2) {
    if (m === 30) out.push({ h: wrapHour(h + 1), m: 30 }, { h, m: 0 }, { h: wrapHour(h + 1), m: 0 }, { h: wrapHour(h - 1), m: 30 });
    else out.push({ h, m: 30 }, { h: wrapHour(h - 1), m: 30 }, { h: wrapHour(h + 1), m: 0 }, { h: wrapHour(h + 6), m: 0 });
  } else {
    // hands swapped: the small hand read as minutes and the big one as the hour
    const swapped: ClockTime | null = m !== 0 && m % 5 === 0 ? { h: m / 5, m: (h % 12) * 5 } : null;
    if (m > 30) out.push({ h: wrapHour(h + 1), m }); // „fără” said with the hour already reached
    if (m > 0 && m < 30) out.push({ h: wrapHour(h - 1), m }, { h: wrapHour(h + 1), m });
    if (swapped && !same(swapped, t)) out.push(swapped);
    if (m !== 0 && m !== 30) out.push({ h, m: 60 - m }); // și un sfert ↔ fără un sfert
    out.push({ h: wrapHour(h + 1), m }, { h, m: (m + 30) % 60 });
  }
  return out;
}

function pickOptions(t: ClockTime, level: Level, rng: Rng): ClockTime[] {
  const mins = CLOCK_MINUTES[level];
  const ok = (c: ClockTime) => mins.includes(c.m) && c.h >= 1 && c.h <= 12 && !same(c, t);
  const wrong: ClockTime[] = [];
  const add = (c: ClockTime) => {
    if (ok(c) && !wrong.some((w) => same(w, c))) wrong.push(c);
  };
  // two of the likely mistakes, at random (always the same two would give the answer away: the middle one)
  for (const c of shuffle(likelyMistakes(t, level), rng)) if (wrong.length < 2) add(c);
  while (wrong.length < 2) add({ h: 1 + Math.floor(rng() * 12), m: mins[Math.floor(rng() * mins.length)] });
  return shuffle([t, ...wrong], rng);
}

/** A time as the memory of the last sessions keeps it (games/recent.ts): „3:30”. */
export const timeKey = digital;

/**
 * The times of a round: all different hours; level 2 has half hours too, level 3 every kind of its step.
 * Each time is one of its kind not shown in the last sessions of the level, where there is one.
 */
export function clockTimesFor(level: Level, rng: Rng, count = CLOCK_ROUND, recent: Recent = NO_RECENT, noise = 0): ClockTime[] {
  const kinds: number[][] =
    level === 1 ? [[0]] : level === 2 ? [[30], [0], [30]] : [[15], [45], [5, 10, 20, 25], [35, 40, 50, 55], [30, 15, 45], [5, 10, 20, 25, 35, 40, 50, 55]];
  const plan = shuffle(Array.from({ length: count }, (_, i) => kinds[i % kinds.length]), rng);
  const used = new Set<number>();
  return plan.map((ms) => {
    const free = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => !used.has(h) || used.size >= 12);
    const t = freshFirst(free.flatMap((h) => ms.map((m) => ({ h, m }))), timeKey, recent, rng, noise)[0];
    used.add(t.h);
    return t;
  });
}

/** The items of a session, for its memory: the times. */
export const clockKeys = (items: readonly ClockItem[]): string[] => items.map((i) => timeKey(i.time));

/** A session: times not shown in the last sessions of the level first, and none of the last sessions again. */
export function clockRound(level: Level, seed: number, recent: Recent = NO_RECENT, size = CLOCK_ROUND): ClockItem[] {
  return unlike(seed, recent, clockKeys, (rng, noise) =>
    clockTimesFor(level, rng, size, recent, noise).map((time) => {
      const options = pickOptions(time, level, rng);
      return { time, options, answer: options.findIndex((o) => same(o, time)) };
    }),
  );
}
