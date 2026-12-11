'use client';

import { useId, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { PRESETS } from '@/lib/worksheet/presets';
import { track } from '@/lib/analytics';

/**
 * The ready-made starts. While the sheet is empty they are in view: one tap starts from a finished
 * sheet, so nobody faces a blank page (on phones they take the place of the big empty preview).
 * With `example` (the sheet a first visit starts with) they wait behind one quiet line, „Alte exemple”:
 * the example is already there, the other starts are for who asks.
 */
export function QuickStart({ className = '', example = false }: { className?: string; example?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const start = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    useWorksheetStore.setState({ config: p.config });
    track('quick_start', { preset: id });
  };
  const shown = !example || open;
  return (
    <div className={`rounded-2xl border border-line bg-white ${example ? 'px-3 py-1.5' : 'p-4 sm:p-5 lg:px-4 lg:py-3'} ${className}`} data-quick-start={example ? 'example' : 'empty'}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p className={`flex min-w-0 items-center gap-2 text-ink ${example ? 'text-sm font-semibold' : 'font-bold'}`}>
          <Sparkles className="h-4 w-4 shrink-0 text-pen" aria-hidden />
          {example ? 'Aceasta e o fișă de exemplu.' : 'Fișa e goală. Pornește de la una gata făcută:'}
        </p>
        {example && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((o) => !o)}
            data-quick-start-toggle
            className="-mr-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-bold text-blue-700 hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            Alte exemple
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        )}
      </div>
      <div id={id} className={shown ? `flex flex-wrap gap-2 ${example ? 'pb-1.5 pt-1' : 'mt-3'}` : 'hidden'}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => start(p.id)}
            className="h-11 shrink-0 rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink hover:bg-pencil/40 focus-visible:outline focus-visible:outline-2"
          >
            {p.title}
          </button>
        ))}
      </div>
      {!example && <p className="mt-3 text-sm text-slate-600 lg:hidden">sau alege mai sus literele, cifrele ori formele pe care le exersați.</p>}
    </div>
  );
}
