'use client';

import { useMemo } from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { hasMultiplication } from '@/lib/worksheet/mul-sign-items';

/**
 * „Semnul înmulțirii: · / ×”: two buttons, shown only when the sheet prints a multiplication (mul-sign-items.ts).
 * The dot is the default (the field unset); the cross is `config.mulSign = 'x'`, on every multiplication of the
 * sheet, its answers page and its evaluation.
 */
export function MulSignChoice() {
  const config = useWorksheetStore((s) => s.config);
  const setMulCross = useWorksheetStore((s) => s.setMulCross);
  // the math rules are a few comparisons; a game item is built once and remembered (mul-sign-items.ts)
  const shown = useMemo(() => hasMultiplication(config), [config]);
  if (!shown) return null;
  const cross = config.mulSign === 'x';
  const pill = (on: boolean) =>
    `h-11 min-w-[44px] rounded-lg border text-sm font-bold transition-all ${on ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'}`;
  return (
    <div data-mul-sign>
      <div id="mul-sign-label" className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Semnul înmulțirii</div>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-labelledby="mul-sign-label">
        <button type="button" aria-pressed={!cross} onClick={() => setMulCross(false)} aria-label="Semnul înmulțirii: punct (3 · 4)" className={pill(!cross)}>
          <span className="text-lg leading-none" aria-hidden>·</span> <span className="font-semibold">punct</span>
        </button>
        <button type="button" aria-pressed={cross} onClick={() => setMulCross(true)} aria-label="Semnul înmulțirii: cruce (3 × 4)" className={pill(cross)}>
          <span className="text-lg leading-none" aria-hidden>×</span> <span className="font-semibold">cruce</span>
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-600">Pe toată fișa, la răspunsuri și la evaluare: {cross ? '3 × 4 = 12' : '3 · 4 = 12'}.</p>
    </div>
  );
}
