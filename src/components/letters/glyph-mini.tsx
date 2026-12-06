import { flattenSubpath } from '@/lib/glyphs/geometry';
import { polylineD, scriptGlyph, type AnimationScript } from '@/lib/glyphs/animation';
import { SLANT } from '@/lib/glyphs/cursive';
import { isDotStroke } from '@/lib/glyphs/render';

/**
 * A small still drawing of a letter or digit from the glyph data (the same strokes as the sheets),
 * on the school lines: the three lines of print, or the ruling of the handwriting sheets (four lines
 * and slanted ones) for script="cursive". Server-rendered, no script: the tiles of /cum-se-scrie.
 */
export function GlyphMini({ chars, height = 64, script = 'print' }: { chars: string[]; height?: number; script?: AnimationScript }) {
  const cursive = script === 'cursive';
  const glyphs = chars.map((c) => scriptGlyph(c, script)).filter((g): g is NonNullable<typeof g> => !!g);
  // handwriting: from above Ă's breve to the tail line; the handwriting pen is thinner, but at tile size
  // a little bolder than the sheets' 6 so the loops stay visible
  const TOP = cursive ? -26 : -44, BOTTOM = cursive ? 160 : 142, GAP = cursive ? 14 : 22, PAD = 12;
  const pen = cursive ? 8 : 11;
  let x = PAD;
  const placed = glyphs.map((g) => {
    const lo = Math.min(g.bbox.minX, 0);
    const w = Math.max(g.bbox.maxX, g.width) - lo;
    const at = x - lo;
    x += w + GAP;
    return { g, at };
  });
  const width = x - GAP + PAD;
  const lean = 150 * SLANT;
  const slants: number[] = [];
  if (cursive) for (let px = -lean; px <= width; px += 34) slants.push(px);
  return (
    <svg viewBox={`0 ${TOP} ${width} ${BOTTOM - TOP}`} height={height} width={Math.round((width * height) / (BOTTOM - TOP))} aria-hidden className="block max-w-full h-auto" data-script={script}>
      {cursive ? (
        <>
          {slants.map((px) => (
            <line key={px} x1={px} y1={150} x2={px + lean} y2={0} stroke="#E3E7EF" strokeWidth={1.2} />
          ))}
          <line x1={0} x2={width} y1={0} y2={0} stroke="#D5DBE6" strokeWidth={1.3} />
          <line x1={0} x2={width} y1={50} y2={50} stroke="#C3CBDA" strokeWidth={1.6} />
          <line x1={0} x2={width} y1={100} y2={100} stroke="#AEB8CC" strokeWidth={2} />
          <line x1={0} x2={width} y1={150} y2={150} stroke="#D5DBE6" strokeWidth={1.3} />
        </>
      ) : (
        <>
          <line x1={0} x2={width} y1={0} y2={0} stroke="#C3CBDA" strokeWidth={1.5} />
          <line x1={0} x2={width} y1={50} y2={50} stroke="#D5DBE6" strokeWidth={1.5} strokeDasharray="5 5" />
          <line x1={0} x2={width} y1={100} y2={100} stroke="#AEB8CC" strokeWidth={2} />
        </>
      )}
      {placed.map(({ g, at }) => (
        <g key={g.key} transform={`translate(${at} 0)`}>
          {g.strokes.map((s, i) =>
            isDotStroke(s) ? (
              <circle key={i} cx={s.subpaths[0].start.x} cy={s.subpaths[0].start.y} r={pen * 0.62} fill="#2448E8" />
            ) : (
              s.subpaths.map((sp, k) => (
                <path key={`${i}-${k}`} d={polylineD(flattenSubpath(sp, 16))} fill="none" stroke="#2448E8" strokeWidth={pen * (s.pen ?? 1)} strokeLinecap="round" strokeLinejoin="round" />
              ))
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
