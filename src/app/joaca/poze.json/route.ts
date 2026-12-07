import data from '@/lib/hints/icons.json';
import { PHONO_WORDS } from '@/lib/worksheet/phonology';
import { RHYME_PICTURES } from '@/lib/games/rhymes';
import { SUDOKU_PICTURES } from '@/lib/games/sudoku';

/**
 * The pictures of the games (silabe, desparte, scrie, memorie, intrusul, rime, sudoku): the Twemoji
 * shapes of the words they use, the same drawings as on the sheets (src/lib/hints/icons.json), as one static JSON built at
 * build time. A game page fetches it once when it opens, so the game runs offline afterwards and the
 * page itself carries no pictures. Format: { size, icons: { "🐝": [[fill, d], …] } }.
 */
export const dynamic = 'force-static';

/** Tenths of a unit on a 36-unit box are plenty at game size (about a fifth smaller). */
const tenths = (d: string) => d.replace(/(\d+\.\d)\d+/g, '$1');

export function GET() {
  const all = data as { size: number; icons: Record<string, { f: string; d: string }[]> };
  const icons: Record<string, [string, string][]> = {};
  for (const emoji of new Set([...PHONO_WORDS.map((w) => w.picture), ...RHYME_PICTURES, ...SUDOKU_PICTURES])) {
    const shapes = all.icons[emoji];
    if (shapes) icons[emoji] = shapes.map((s) => [s.f, tenths(s.d)]);
  }
  return new Response(JSON.stringify({ size: all.size, icons }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
