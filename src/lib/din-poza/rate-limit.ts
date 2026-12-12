/**
 * How often one visitor may send a photo: LIMIT_HOUR an hour and LIMIT_DAY a day, per IP, plus a cap for the whole
 * server instance a day (the cost stays bounded even if many addresses try). In memory: each serverless instance counts
 * on its own and forgets on a cold start, so the real limit can be a few times higher. Enough for a prototype; a
 * shared store (Supabase, Upstash) is the next step if the feature goes public.
 */
const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

export interface PhotoLimiter {
  /** Counts one photo for the key, or says why not (`hour`, `day`, `cap`). */
  take(key: string, now?: number): { ok: true } | { ok: false; reason: 'hour' | 'day' | 'cap'; retryAfterSec: number };
}

export function createPhotoLimiter(perHour: number, perDay: number, dailyCap: number): PhotoLimiter {
  const hits = new Map<string, number[]>();
  let all: number[] = [];
  return {
    take(key, now = Date.now()) {
      all = all.filter((t) => now - t < DAY);
      const mine = (hits.get(key) ?? []).filter((t) => now - t < DAY);
      hits.set(key, mine);
      // forget visitors who are quiet for a day (the map does not grow for ever)
      if (hits.size > 5000) for (const [k, v] of Array.from(hits.entries())) if (!v.length) hits.delete(k);
      const lastHour = mine.filter((t) => now - t < HOUR);
      if (all.length >= dailyCap) return { ok: false, reason: 'cap', retryAfterSec: Math.ceil((all[0] + DAY - now) / 1000) };
      if (mine.length >= perDay) return { ok: false, reason: 'day', retryAfterSec: Math.ceil((mine[0] + DAY - now) / 1000) };
      if (lastHour.length >= perHour) return { ok: false, reason: 'hour', retryAfterSec: Math.ceil((lastHour[0] + HOUR - now) / 1000) };
      mine.push(now);
      all.push(now);
      return { ok: true };
    },
  };
}

/** The visitor's address as Vercel passes it (the first of x-forwarded-for), else „necunoscut”. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'necunoscut';
}
