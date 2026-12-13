'use client';

import { useWorksheetStore } from '@/stores/worksheet-store';
import { isDesenItem } from '@/lib/worksheet/desen-sets';

/**
 * „Colorează” in the generator (under the picker of „Jocuri”, only when such a sheet is chosen): whether the names are
 * printed under the drawings (desen-pages.ts; unset: printed, capitals in grădiniță and CP, small letters from clasa I).
 */
export function ColoringFields() {
  const config = useWorksheetStore((s) => s.config);
  if (config.category !== 'games' || !config.selectedItems.some(isDesenItem)) return null;
  const names = config.coloringNames !== false;
  const toggle = () =>
    useWorksheetStore.setState((s) => {
      const next = { ...s.config };
      if (names) next.coloringNames = false;
      else delete next.coloringNames;
      return { config: next };
    });
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50" data-coloring-fields>
      <input type="checkbox" checked={names} onChange={toggle} data-coloring-names className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300" />
      <span className="min-w-0 leading-tight">
        <span className="block text-sm font-semibold text-slate-800">Numele sub desene</span>
        <span className="block text-[11px] text-slate-500">cu majuscule la grădiniță și la clasa pregătitoare, cu litere mici din clasa I</span>
      </span>
    </label>
  );
}
