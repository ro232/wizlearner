import type { DrawOp, Glyph } from '@/lib/glyphs/types';
import { getGlyph } from '@/lib/glyphs/data';
import { mixColor } from '@/lib/glyphs/geometry';
import { DEFAULT_GLYPH_STYLE, renderGlyph, type GlyphStyle } from '@/lib/glyphs/render';
import { opsToSvg } from '@/lib/glyphs/backends/svg';
import type { TileArt } from '@/components/home/tile-art-ids';

/**
 * The big letters and digits on the home page's square tiles, drawn by the very renderer of the
 * sheets (the letters of the PDF, their numbered start dots, arrows and traced copies) on the
 * ruling of a sheet. Static SVGs built once (src/app/miniaturi/[fisa]/semn.svg); the page loads
 * them as <img>, so the glyphs never reach the browser's scripts.
 *
 * Every picture is cut tight around its letters, top to bottom; the ruling runs far past both
 * sides, so in a tile wider than the picture the lines still reach the tile's edges (the outer
 * <svg> clips to its box, not to the viewBox).
 */

/** The colours of the sheets (worksheet/rows.ts: INK, ACCENT, PAPER; a test keeps them equal). */
export const INK = '#1e3a5f';
export const ACCENT = '#E8913A';
export const PAPER = '#ffffff';
/** The ruling; the tile's tint shows through (no paper rectangle behind the letters). */
const LINE = '#B9C3D6';
const LINE_SOFT = '#CDD5E3';
/** Traced copies: the ink of the sheets, faded the way a first traced copy is. */
const TRACE = mixColor(INK, PAPER, 0.36);

const model = (over: Partial<GlyphStyle> = {}): GlyphStyle => ({ ...DEFAULT_GLYPH_STYLE, color: INK, accent: ACCENT, dotText: PAPER, paper: PAPER, minDotRadius: 7.5, ...over });
const traced = (over: Partial<GlyphStyle> = {}): GlyphStyle => ({ ...model(), variant: 'dashed', color: TRACE, startDots: false, arrows: false, startRings: true, ...over });

interface Placed {
  glyph: Glyph;
  style: GlyphStyle;
  /** Room after the glyph, glyph units. */
  gap?: number;
}

/** Glyphs side by side from x = 0, each in its own box; returns the ops and the total width. */
function row(items: Placed[]): { ops: DrawOp[]; width: number } {
  const ops: DrawOp[] = [];
  let x = 0;
  items.forEach((it, i) => {
    const { minX, maxX } = it.glyph.bbox;
    ops.push({ t: 'group', tx: x - minX, ty: 0, scale: 1, ops: renderGlyph(it.glyph, it.style) });
    x += maxX - minX + (i < items.length - 1 ? (it.gap ?? 36) : 0);
  });
  return { ops, width: x };
}

/** Print ruling: cap line, dashed middle line, baseline (y = 0, 50, 100), far past both sides. */
function printLines(): DrawOp[] {
  const x1 = -2000, x2 = 2000;
  return [
    { t: 'line', x1, y1: 0, x2, y2: 0, stroke: LINE, strokeWidth: 1.6 },
    { t: 'line', x1, y1: 50, x2, y2: 50, stroke: LINE_SOFT, strokeWidth: 1.3, dash: [6, 5] },
    { t: 'line', x1, y1: 100, x2, y2: 100, stroke: LINE, strokeWidth: 1.8 },
  ];
}

function svg(ops: DrawOp[], width: number, top: number, bottom: number, side = 26): string {
  return opsToSvg(ops, { x: -side, y: top, w: width + side * 2, h: bottom - top }).replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ');
}

const g = (key: string): Glyph => {
  const glyph = getGlyph(key);
  if (!glyph) throw new Error(`no glyph for ${key}`);
  return glyph;
};

const ART: Record<TileArt, () => string> = {
  // „Litere”: the capital as the model of a sheet (numbered start dots), then the small letter, traced
  litere: () => {
    const { ops, width } = row([
      { glyph: g('A'), style: model({ arrows: false }), gap: 40 },
      { glyph: g('a'), style: traced() },
    ]);
    return svg([...printLines(), ...ops], width, -14, 116);
  },
  // „Cifre și matematică”: 7 + 5 = ☐, the digits traced, the box for the result as on the sheets
  cifre: () => {
    const seven = g('7'), five = g('5');
    const st = traced({ strokeWidth: 11 });
    const ops: DrawOp[] = [];
    let x = 0;
    ops.push({ t: 'group', tx: x - seven.bbox.minX, ty: 0, scale: 1, ops: renderGlyph(seven, st) });
    x += seven.bbox.maxX - seven.bbox.minX + 26;
    // the signs: two plain strokes in the ink of the sheet
    const sign = { stroke: INK, strokeWidth: 8 };
    ops.push({ t: 'line', x1: x, y1: 50, x2: x + 40, y2: 50, ...sign }, { t: 'line', x1: x + 20, y1: 30, x2: x + 20, y2: 70, ...sign });
    x += 40 + 26;
    ops.push({ t: 'group', tx: x - five.bbox.minX, ty: 0, scale: 1, ops: renderGlyph(five, st) });
    x += five.bbox.maxX - five.bbox.minX + 26;
    ops.push({ t: 'line', x1: x, y1: 40, x2: x + 40, y2: 40, ...sign }, { t: 'line', x1: x, y1: 62, x2: x + 40, y2: 62, ...sign });
    x += 40 + 26;
    ops.push({ t: 'rect', x, y: 2, w: 84, h: 96, rx: 12, fill: PAPER, stroke: ACCENT, strokeWidth: 4 });
    x += 84;
    return svg([...printLines(), ...ops], x, -10, 110);
  },
  // „Cum se scriu literele”: one letter with its numbered strokes and arrows, as on /cum-se-scrie
  'cum-se-scrie': () => {
    const { ops, width } = row([{ glyph: g('B'), style: model({ strokeWidth: 11, minDotRadius: 9 }) }]);
    return svg([...printLines(), ...ops], width, -26, 116, 60);
  },
};

export function tileArtSvg(id: TileArt): string {
  return ART[id]();
}

