'use client';

import { useMemo, type ReactNode } from 'react';
import { getGlyph } from '@/lib/glyphs/data';
import { flattenSubpath } from '@/lib/glyphs/geometry';
import { SQUARE_MODES } from '@/lib/worksheet/digit-squares';
import { useWorksheetStore } from '@/stores/worksheet-store';

type Place = 'lines' | 1 | 2;

/** The digit 2 as the sheet draws it, `height` tall from `top`, centred on `cx`, narrowed to `condense` (picture units). */
function digitPath(cx: number, top: number, height: number, condense: number): string {
  const g = getGlyph('2');
  if (!g) return '';
  const k = height / 100;
  const mid = ((g.bbox.minX + g.bbox.maxX) / 2) * condense;
  return g.strokes
    .flatMap((s) => s.subpaths.map((sp) => flattenSubpath(sp)))
    .map((pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${(cx + (p.x * condense - mid) * k).toFixed(2)} ${(top + p.y * k).toFixed(2)}`).join(''))
    .join('');
}

const LINE = '#94a3b8';
const INK = '#1e3a5f';
const COPY = '#64748b';

/**
 * A strip of the page, 6 squares by 3: the model, a traced copy and a fainter one, on the ruling or on the squares.
 * On the squares a digit sits in its square (or on two), one empty square after it, as on the sheet.
 */
function Picture({ place }: { place: Place }) {
  const paths = useMemo(() => {
    if (place === 'lines') return [3.5, 13.5, 23.5].map((x) => digitPath(x + 2.5, 2.5, 10, 1));
    const m = SQUARE_MODES[place];
    // one square: the digit in the middle row; two squares: the strip starts half a square up, the digit on rows 1–2
    const top = place === 1 ? 5 + (5 - m.height) / 2 : 2.5;
    const height = place === 1 ? m.height : 10;
    return [7.5, 17.5, 27.5].map((cx) => digitPath(cx, top, height, m.condense));
  }, [place]);
  const pen = place === 1 ? 0.75 : 1.1;
  const lines: ReactNode[] = [];
  if (place === 'lines') {
    lines.push(<line key="t" x1={0} y1={2.5} x2={30} y2={2.5} stroke={LINE} strokeWidth={0.35} />);
    lines.push(<line key="m" x1={0} y1={7.5} x2={30} y2={7.5} stroke={LINE} strokeWidth={0.3} strokeDasharray="1.2 0.9" />);
    lines.push(<line key="b" x1={0} y1={12.5} x2={30} y2={12.5} stroke={LINE} strokeWidth={0.4} />);
  } else {
    const off = place === 2 ? 2.5 : 0;
    for (let x = 0; x <= 30; x += 5) lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={15} stroke={LINE} strokeWidth={0.22} />);
    for (let y = off; y <= 15; y += 5) lines.push(<line key={`h${y}`} x1={0} y1={y} x2={30} y2={y} stroke={LINE} strokeWidth={0.22} />);
  }
  const common = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, strokeWidth: pen };
  return (
    // as wide as the button allows, at most 93 px (three buttons side by side on a phone are about 90 px wide inside)
    <svg viewBox="-0.5 -0.5 31 16" width={93} height={48} aria-hidden className="block h-auto w-full max-w-[93px]">
      {lines}
      <path d={paths[0]} {...common} stroke={INK} />
      <path d={paths[1]} {...common} stroke={COPY} strokeDasharray={`${pen * 0.9} ${pen * 1.1}`} />
      <path d={paths[2]} {...common} stroke={COPY} strokeOpacity={0.5} strokeDasharray={`${pen * 0.9} ${pen * 1.1}`} />
    </svg>
  );
}

const OPTIONS: { place: Place; title: string; sub: string; label: string }[] = [
  { place: 'lines', title: 'Pe liniatură', sub: 'rânduri cu linii', label: 'Pe liniatură' },
  { place: 1, title: 'O pătrățică', sub: 'cifre mici', label: 'Pe pătrățele, o pătrățică' },
  { place: 2, title: 'Două pătrățele', sub: 'cifre mari', label: 'Pe pătrățele, două pătrățele' },
];

/**
 * „Unde scrie copilul cifrele” (digit-squares.ts), for the sheets of digits: on their ruling (as always), or on the
 * squares of the math notebook, one square or two for each digit. A choice of squares puts the „Pătrățele”
 * background behind the page; „Pe liniatură” gives back the background it replaced.
 */
export function DigitSquaresChoice() {
  const config = useWorksheetStore((s) => s.config);
  const setDigitSquares = useWorksheetStore((s) => s.setDigitSquares);
  const current: Place = config.backgroundPattern === 'patratele' && (config.digitSquares === 1 || config.digitSquares === 2) ? config.digitSquares : 'lines';
  const btn = (on: boolean) =>
    `flex flex-col items-center gap-1 p-2 rounded-lg border transition-all text-center ${on ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`;
  return (
    <div data-digit-squares>
      <div id="digit-squares-label" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Unde scrie copilul cifrele</div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="digit-squares-label">
        {OPTIONS.map(({ place, title, sub, label }) => (
          <button key={String(place)} type="button" aria-pressed={current === place} aria-label={label} className={`min-w-0 ${btn(current === place)}`}
            onClick={() => setDigitSquares(place === 'lines' ? null : place)}>
            <Picture place={place} />
            <span className="text-xs font-semibold leading-tight">{title}</span>
            <span className="text-[11px] leading-tight text-slate-500">{sub}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-600" aria-live="polite">
        {current === 'lines'
          ? 'Cifrele pe rânduri cu trei linii, ca literele.'
          : current === 1
            ? 'Fiecare cifră într-o pătrățică, apoi o pătrățică liberă, ca în caietul de matematică. Modelul nu are puncte cu cifre și săgeți: la mărimea asta nu s-ar citi.'
            : 'Fiecare cifră pe două pătrățele, apoi o pătrățică liberă, ca în caietul de matematică. Numerele (12) au câte o pătrățică pentru fiecare cifră.'}
      </p>
    </div>
  );
}
