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
  // Large screens: one compact line above the preview (a short label, the starts in a row that slides
  // sideways), so the sheet keeps its height. Phones: the example's starts slide sideways too.
  const row = example ? '-mx-4 flex-nowrap overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0' : 'flex-wrap';
  return (
    <div className={`rounded-2xl bg-white border border-line p-4 sm:p-5 lg:flex lg:items-center lg:gap-3 lg:px-3 lg:py-2.5 ${className}`} data-quick-start={example ? 'example' : 'empty'}>
      <p className="flex items-center gap-2 font-bold text-ink lg:shrink-0 lg:text-sm">
        <Sparkles className="w-4 h-4 shrink-0 text-pen" aria-hidden />
        <span className="lg:sr-only">{example ? 'Am pus o fișă de exemplu. Schimb-o din setări sau pornește de la alta:' : 'Fișa e goală. Pornește de la una gata făcută:'}</span>
        <span className="hidden lg:inline" aria-hidden>{example ? 'Exemplu. Sau pornește de la:' : 'Pornește de la:'}</span>
      </p>
      <div className={`mt-3 flex gap-2 lg:mt-0 lg:min-w-0 lg:flex-1 lg:flex-nowrap lg:overflow-x-auto lg:mx-0 lg:px-0 lg:py-0.5 ${row}`}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => start(p.id)}
            className="shrink-0 h-11 lg:h-9 px-4 lg:px-3 rounded-xl border border-line bg-paper font-bold text-ink lg:text-sm hover:bg-pencil/40 focus-visible:outline focus-visible:outline-2"
          >
            {p.title}
          </button>
        ))}
      </div>
      {!example && <p className="mt-3 text-sm text-slate-600 lg:hidden">sau alege mai jos literele, cifrele ori formele pe care le exersați.</p>}
    </div>
  );
}
