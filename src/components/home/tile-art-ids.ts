/**
 * The big letters and digits of the home page's square tiles, as static SVGs drawn by the sheet
 * renderer (src/app/miniaturi/[fisa]/semn.svg, built from src/lib/tile-art.ts). No imports: the
 * home page names them without loading any glyph.
 */
export const TILE_ART = ['litere', 'cifre', 'cum-se-scrie'] as const;
export type TileArt = (typeof TILE_ART)[number];
export const tileArtSvg = (id: TileArt) => `/miniaturi/${id}/semn.svg`;
