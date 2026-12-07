import { tileArtSvg } from '@/lib/tile-art';
import { TILE_ART, type TileArt } from '@/components/home/tile-art-ids';

/**
 * The big letters and digits of the home page's square tiles (src/lib/tile-art.ts): drawn by the
 * sheet renderer once, at build time, and loaded by the page as <img>.
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

/** The segment is named [fisa] because /miniaturi/[fisa] (the cards of /cauta) shares it; here it is a TileArt id. */
export function generateStaticParams() {
  return TILE_ART.map((fisa) => ({ fisa }));
}

/** Tenths of a glyph unit are plenty at this size. */
const roundNumbers = (svg: string) => svg.replace(/(\d+\.\d)\d+/g, '$1');

export async function GET(_req: Request, props: { params: Promise<{ fisa: string }> }) {
  const { fisa: id } = await props.params;
  if (!(TILE_ART as readonly string[]).includes(id)) return new Response('Not found', { status: 404 });
  return new Response(roundNumbers(tileArtSvg(id as TileArt)), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  });
}
