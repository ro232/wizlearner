/**
 * „Test reprodus” from /din-poza to the generator: the test is too long for an address, so the page leaves it in this
 * browser (localStorage, a few minutes) when the teacher opens „Descarcă testul” / „Personalizează”, and the generator
 * takes it once (&repro=1), checks it again (cleanReproTest) and forgets it. Nothing leaves the browser; when the
 * storage is blocked the generator opens the test from our topics instead.
 */
import { cleanReproTest, type ReproTest } from '@/lib/worksheet/repro-test';

const KEY = 'wizlearner:din-poza-repro';
const TTL_MS = 30 * 60_000;

export function saveRepro(test: ReproTest, now = Date.now()): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ at: now, test }));
    return true;
  } catch {
    return false;
  }
}

/** The test left by /din-poza (once: it is removed), checked again; null when absent, old or wrong. */
export function takeRepro(level?: string, now = Date.now()): ReproTest | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    window.localStorage.removeItem(KEY);
    if (!raw || raw.length > 60_000) return null;
    const data = JSON.parse(raw) as { at?: unknown; test?: unknown };
    if (typeof data.at !== 'number' || now - data.at > TTL_MS || now < data.at - 60_000) return null;
    return cleanReproTest(data.test, level);
  } catch {
    return null;
  }
}
