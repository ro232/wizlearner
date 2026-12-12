'use client';

import { useEffect, useState } from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { MIX_ITEM, sanitizeMixTopics } from '@/lib/worksheet/mix-sets';
import { chosenTopics, rowsOf, type MixRow } from '@/lib/worksheet/mix-edit';
import { MixTopicsEditor } from '@/components/din-poza/mix-topics-editor';

/**
 * „Fișă recapitulativă” in the generator (under the picker of „Jocuri”, only when the sheet is chosen): the same checklist
 * as on /din-poza. The ticked topics are the sheet's `mixTopics`; an unticked one stays in the list (this page only) so it
 * can be ticked again.
 */
export function MixFields() {
  const config = useWorksheetStore((s) => s.config);
  const on = config.category === 'games' && config.selectedItems.includes(MIX_ITEM);
  const stored = sanitizeMixTopics(config.mixTopics, config.curriculumLevel);
  const key = JSON.stringify(stored);
  const [rows, setRows] = useState<MixRow[]>(() => rowsOf(stored));

  // a sheet opened from elsewhere (/din-poza, a saved sheet) brings its own topics
  useEffect(() => {
    if (JSON.stringify(chosenTopics(rows)) !== key) setRows(rowsOf(JSON.parse(key)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of the stored topics
  }, [key]);

  if (!on) return null;
  const change = (next: MixRow[]) => {
    setRows(next);
    useWorksheetStore.setState((s) => ({ config: { ...s.config, mixTopics: chosenTopics(next) } }));
  };
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3" data-mix-fields>
      <p className="mb-2 text-sm font-bold text-slate-800">Fișă recapitulativă: temele fișei</p>
      <MixTopicsEditor rows={rows} onRows={change} level={config.curriculumLevel} compact />
    </div>
  );
}
