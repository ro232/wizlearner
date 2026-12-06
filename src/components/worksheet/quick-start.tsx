'use client';

import { Sparkles } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { PRESETS } from '@/lib/worksheet/presets';
import { track } from '@/lib/analytics';

/**
 * Shown while the sheet is empty: one tap starts from a ready-made sheet, so nobody faces a blank
 * page. On phones it takes the place of the big empty preview, so the choices are on the first screen.
 * With `example` it sits above the example sheet a first visit starts with, and offers the others.
 */
export function QuickStart({ className = '', example = false }: { className?: string; example?: boolean }) {
  const start = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    useWorksheetStore.setState({ config: p.config });
    track('quick_start', { preset: id });
  };
  return (
    <div className={`rounded-2xl bg-white border border-line p-4 sm:p-5 ${className}`} data-quick-start={example ? 'example' : 'empty'}>
      <p className="flex items-center gap-2 font-bold text-ink">
        <Sparkles className="w-4 h-4 shrink-0 text-pen" aria-hidden /> {example ? 'Am pus o fișă de exemplu. Schimb-o din setări sau pornește de la alta:' : 'Fișa e goală. Pornește de la una gata făcută:'}
      </p>
      {/* the example on a phone: the starts in one row that slides sideways, so the sheet is higher up */}
      <div className={`mt-3 flex gap-2 ${example ? '-mx-4 flex-nowrap overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0' : 'flex-wrap'}`}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => start(p.id)}
            className="shrink-0 h-11 px-4 rounded-xl border border-line bg-paper font-bold text-ink hover:bg-pencil/40 focus-visible:outline focus-visible:outline-2"
          >
            {p.title}
          </button>
        ))}
      </div>
      {!example && <p className="mt-3 text-sm text-slate-600">sau alege mai jos literele, cifrele ori formele pe care le exersați.</p>}
    </div>
  );
}
