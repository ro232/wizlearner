'use client';

import { useEffect, useState } from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { PAGE_DECORS, seasonalDecor, type PageDecor } from '@/lib/worksheet/page-decor';

/**
 * „Chenar: Fără · Iarnă · Toamnă · …” (worksheet/page-decor.ts): a border of small pictures around the pupils' pages, in
 * step 3 („Descarcă”), right above the buttons the teacher presses next. One compact row of small buttons; „Fără” (the field
 * unset) leaves the sheet as it always was. The border of the season is marked as a suggestion and never chosen by itself.
 */
export function PageDecorChoice() {
  const decor = useWorksheetStore((s) => s.config.pageDecor ?? null);
  const setPageDecor = useWorksheetStore((s) => s.setPageDecor);
  // the season from this device's date, after the first render (the server's HTML has no suggestion)
  const [season, setSeason] = useState<PageDecor | null>(null);
  useEffect(() => setSeason(seasonalDecor(new Date())), []);
  const chip = (on: boolean) =>
    `relative inline-flex min-h-9 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
      on ? 'border-blue-500 bg-blue-50 text-blue-800' : 'border-line-strong bg-white text-slate-700 hover:border-slate-400'
    }`;
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-labelledby="page-decor-label" data-page-decor>
      <span id="page-decor-label" className="mr-0.5 text-xs font-semibold text-slate-700">
        Chenar:
      </span>
      <button type="button" aria-pressed={!decor} onClick={() => setPageDecor(null)} className={chip(!decor)} data-page-decor-option="none">
        Fără
      </button>
      {PAGE_DECORS.map((d) => {
        const suggested = season === d.id && decor !== d.id;
        return (
          <button
            key={d.id}
            type="button"
            aria-pressed={decor === d.id}
            onClick={() => setPageDecor(d.id)}
            title={`Chenar ${d.label.toLowerCase()} pe marginea paginilor elevului (nu și pe pagina cu răspunsuri)${suggested ? ' · potrivit acum' : ''}`}
            className={chip(decor === d.id)}
            data-page-decor-option={d.id}
          >
            <span aria-hidden className="text-sm leading-none">{d.icons[0]}</span>
            {d.label}
            {suggested && (
              <>
                <span aria-hidden className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500" data-page-decor-season />
                <span className="sr-only"> (potrivit acum)</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
