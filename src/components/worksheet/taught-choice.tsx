'use client';

import { useId } from 'react';
import { BookOpenCheck } from 'lucide-react';
import type { WorksheetConfig } from '@/types';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { TAUGHT_ORDERS, TAUGHT_ORDER_NAMES, taughtOrderOf, type TaughtOrder } from '@/lib/worksheet/taught';
import { taughtScope } from '@/lib/worksheet/taught-scope';

/**
 * „Doar literele învățate” (worksheet/taught.ts), clasa I: the order of the textbook (EDU, or the plan „Litera
 * săptămânii”) and the last letter or group taught. Shown only on the sheets that keep to it (taught-scope.ts): „Lecția
 * literei” and „Test scurt”, the reading and word sheets of clasa I; „Fișă de citit” takes only the order (its letter is
 * the last one taught).
 */
function patch(next: Partial<Pick<WorksheetConfig, 'taughtUpTo' | 'taughtOrder'>>) {
  useWorksheetStore.setState((s) => {
    const config = { ...s.config, ...next };
    if (!config.taughtUpTo) delete config.taughtUpTo;
    if (config.taughtOrder !== 'plan') delete config.taughtOrder;
    // a letter of the other order that is not in this one is dropped (every unit is in both lists today)
    if (config.taughtUpTo && !TAUGHT_ORDERS[taughtOrderOf(config)].includes(config.taughtUpTo)) delete config.taughtUpTo;
    return { config };
  });
}

export function TaughtChoice() {
  const config = useWorksheetStore((s) => s.config);
  const id = useId();
  const scope = taughtScope(config);
  if (!scope) return null;
  const order = taughtOrderOf(config);
  const list = TAUGHT_ORDERS[order];
  const upTo = config.taughtUpTo ?? '';
  const at = upTo ? list.indexOf(upTo) : -1;
  return (
    <div className="mt-3 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3" data-taught-choice>
      <div className="flex items-center gap-1.5 font-bold text-ink">
        <BookOpenCheck className="h-4 w-4" aria-hidden /> Doar literele învățate (clasa I)
      </div>
      <label htmlFor={`${id}-order`} className="block text-xs font-semibold text-slate-700">Ordinea literelor</label>
      <select id={`${id}-order`} value={order} onChange={(e) => patch({ taughtOrder: e.target.value === 'plan' ? 'plan' : undefined })} data-taught-order
        className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        {(Object.keys(TAUGHT_ORDERS) as TaughtOrder[]).map((o) => <option key={o} value={o}>După {TAUGHT_ORDER_NAMES[o]}</option>)}
      </select>
      {scope === 'all' && (
        <>
          <label htmlFor={`${id}-upto`} className="block text-xs font-semibold text-slate-700">Ultima literă învățată</label>
          <select id={`${id}-upto`} value={upTo} onChange={(e) => patch({ taughtUpTo: e.target.value || undefined })} data-taught-up-to
            className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Toate literele (fără filtru)</option>
            {list.map((u, i) => <option key={u} value={u}>{`${i + 1}. ${u.length > 1 ? `grupul ${u}` : `litera ${u}`}`}</option>)}
          </select>
          <p className="text-xs text-slate-600" aria-live="polite" data-taught-help>
            {at >= 0
              ? `Fișa folosește doar cuvinte scrise cu literele învățate: ${list.slice(0, at + 1).join(' ')}. La primele litere sunt puține cuvinte, așa că fișa poate avea mai puțini itemi.`
              : 'Alege ultima literă predată: fișa păstrează doar cuvintele, silabele și propozițiile scrise cu literele de până la ea (un cuvânt cu „ce” cere grupul „ce” învățat).'}
          </p>
        </>
      )}
      {scope === 'order' && <p className="text-xs text-slate-600">Fișa de citit folosește literele învățate până la litera ei, în ordinea aleasă.</p>}
    </div>
  );
}
