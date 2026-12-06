import { getGlyph } from '@/lib/glyphs/data';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { polylineD } from '@/lib/glyphs/animation';
import { isDotStroke } from '@/lib/glyphs/render';

/**
 * A small still drawing of a letter or digit from the glyph data (the same strokes as the sheets),
 * on the three school lines. Server-rendered, no script: the tiles of /cum-se-scrie.
 */
export function GlyphMini({ chars, height = 64 }: { chars: string[]; height?: number }) {
  const glyphs = chars.map((c) => getGlyph(c)).filter((g): g is NonNullable<typeof g> => !!g);
  const TOP = -44, BOTTOM = 142, GAP = 22, PAD = 12;
  let x = PAD;
  const placed = glyphs.map((g) => {
    const lo = Math.min(g.bbox.minX, 0);
    const w = Math.max(g.bbox.maxX, g.width) - lo;
    const at = x - lo;
    x += w + GAP;
    return { g, at };
  });
  const width = x - GAP + PAD;
  return (
    <svg viewBox={`0 ${TOP} ${width} ${BOTTOM - TOP}`} height={height} width={Math.round((width * height) / (BOTTOM - TOP))} aria-hidden className="block max-w-full h-auto">
      <line x1={0} x2={width} y1={0} y2={0} stroke="#C3CBDA" strokeWidth={1.5} />
      <line x1={0} x2={width} y1={50} y2={50} stroke="#D5DBE6" strokeWidth={1.5} strokeDasharray="5 5" />
      <line x1={0} x2={width} y1={100} y2={100} stroke="#AEB8CC" strokeWidth={2} />
      {placed.map(({ g, at }) => (
        <g key={g.key} transform={`translate(${at} 0)`}>
          {g.strokes.map((s, i) =>
            isDotStroke(s) ? (
              <circle key={i} cx={s.subpaths[0].start.x} cy={s.subpaths[0].start.y} r={6.8} fill="#2448E8" />
            ) : (
              s.subpaths.map((sp, k) => (
                <path key={`${i}-${k}`} d={polylineD(flattenSubpath(sp, 16))} fill="none" stroke="#2448E8" strokeWidth={11 * (s.pen ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
              ))
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
