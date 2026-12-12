'use client';

import { useWorksheetStore } from '@/stores/worksheet-store';
import { iconOps } from '@/lib/hints/icons';
import { withPictureStyle, type PictureStyle } from '@/lib/hints/picture-style';
import { flattenOps } from '@/lib/glyphs/geometry';
import { subpathsToSvgD } from '@/lib/glyphs/backends/svg';
import { useWithIcons } from '@/hooks/use-icons';

const SAMPLE = '🍎';
const SIZE = 20; // mm, a picture as big as on most sheets: the line of the outline is the one it prints with

/** The apple of the sheets, drawn exactly as it prints: in colour or as the outline to colour in. */
function Sample({ style }: { style: PictureStyle }) {
  // the apple is fetched with its group when it is not here yet (hints/icons.ts)
  const paths = useWithIcons(
    () => flattenOps(withPictureStyle(style, () => iconOps(SAMPLE, SIZE / 2, SIZE / 2, SIZE))).flatMap((op) =>
      op.t === 'path' ? [{ d: subpathsToSvgD(op.subpaths, op.closed), fill: op.fill ?? 'none', stroke: op.stroke ?? 'none', strokeWidth: op.strokeWidth }] : []),
    [style],
  ).value ?? [];
  return (
    <svg viewBox={`-0.6 -0.6 ${SIZE + 1.2} ${SIZE + 1.2}`} width={34} height={34} aria-hidden className="shrink-0">
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/**
 * „Imaginile: Color / Contur de colorat” (hints/picture-style.ts): every picture of the sheet in colour (the field
 * unset, the sheet as it always was) or as a black outline the child colours in, which also saves ink.
 */
export function PictureStyleChoice() {
  const outline = useWorksheetStore((s) => s.config.pictureStyle === 'outline');
  const setPictureStyle = useWorksheetStore((s) => s.setPictureStyle);
  const btn = (on: boolean) =>
    `flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${on ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`;
  return (
    <div data-picture-style>
      <div id="picture-style-label" className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Imaginile</div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="picture-style-label">
        <button type="button" aria-pressed={!outline} onClick={() => setPictureStyle('color')} aria-label="Imaginile: color" className={btn(!outline)}>
          <Sample style="color" />
          <span className="min-w-0">
            <span className="block text-xs font-semibold">Color</span>
            <span className="block text-[11px] text-slate-500 font-normal">ca pe ecran</span>
          </span>
        </button>
        <button type="button" aria-pressed={outline} onClick={() => setPictureStyle('outline')} aria-label="Imaginile: contur de colorat, economisește tușul" className={btn(outline)}>
          <Sample style="outline" />
          <span className="min-w-0">
            <span className="block text-xs font-semibold">Contur de colorat</span>
            <span className="block text-[11px] text-slate-500 font-normal">economisește tușul</span>
          </span>
        </button>
      </div>
      {outline && <p className="mt-1 text-xs text-slate-600" data-picture-style-note>Copilul colorează imaginile. Rămân color doar semnele de circulație și culorile din exercițiile despre culori.</p>}
    </div>
  );
}
