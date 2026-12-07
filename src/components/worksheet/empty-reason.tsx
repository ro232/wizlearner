'use client';

import type { WorksheetConfig } from '@/types';

/**
 * Why „Descarcă PDF” is grey, in plain words, right next to it: what is missing on the sheet.
 * Before, the button only turned grey and a first-time visitor did not know why.
 */
export function emptyReason(config: WorksheetConfig): string {
  const picked = config.selectedItems.length > 0;
  switch (config.category) {
    case 'letters':
      if (config.lesson?.test) return 'Alege litera testului';
      if (config.lesson) return 'Alege litera lecției';
      return 'Alege cel puțin o literă';
    case 'numbers':
      return 'Alege cel puțin o cifră';
    case 'shapes':
      return 'Alege cel puțin o formă';
    case 'prewrite':
      return 'Alege un exercițiu grafic';
    case 'math':
      return 'Alege un exercițiu de matematică';
    case 'games':
      // chosen, but none of them can be printed on this plan
      return picked ? 'Alege un joc fără lacăt' : 'Alege un joc';
    default:
      return 'Alege ce exersăm';
  }
}

/** Opens the settings where the items are chosen (the group may be closed) and moves there. */
export function showPicker() {
  const target = document.getElementById('alege');
  if (!target) return;
  const group = target.closest('details');
  if (group && !group.open) group.open = true;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
}

export function EmptyReason({ config, className = '' }: { config: WorksheetConfig; className?: string }) {
  return (
    <p data-empty-reason role="status" className={`flex flex-wrap items-center justify-center gap-x-2 text-sm font-semibold text-amber-900 ${className}`}>
      <span>{emptyReason(config)} ca să descarci fișa.</span>
      <button type="button" onClick={showPicker} className="min-h-11 px-2 font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900">
        Arată-mi unde
      </button>
    </p>
  );
}
