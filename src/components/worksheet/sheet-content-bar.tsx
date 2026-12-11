'use client';

import React from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { hintFor } from '@/lib/glyphs/data';
import { PATTERN_ICONS, PATTERN_LABELS, isPatternId } from '@/lib/glyphs/patterns';
import { activityLabel, isActivityItem } from '@/lib/worksheet/activities';
import { MATH_LABELS, isMathType } from '@/lib/worksheet/math';
import { groupOf } from '@/lib/worksheet/letter-groups';
import { GROUP_HINTS } from '@/lib/worksheet/lesson-text';
import { pagini } from './plural';

/**
 * „Pe fișă”: what is on the sheet right now, each with one-tap removal. Shown in step 2 above a picker
 * too long to show what is chosen at a glance („Jocuri”: hundreds of sets in closed groups), so a set
 * chosen earlier, or the one a ready-made sheet came with, is always in sight.
 */
export const SheetContentBar = ({ pages, className = '' }: { pages?: number; className?: string }) => {
  const config = useWorksheetStore((state) => state.config);
  const toggleItem = useWorksheetStore((state) => state.toggleItem);
  const alphabet = config.alphabet ?? 'ro';

  if (config.selectedItems.length === 0) {
    return (
      <p className={`rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 ${className}`} data-sheet-content="empty">
        Nimic pe fișă încă. Alege de mai jos.
      </p>
    );
  }

  return (
    <div className={`rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 ${className}`} data-sheet-content data-private>
      <div className="mb-1.5 flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-slate-800">Pe fișă</p>
        {!!pages && <p className="text-xs text-slate-600">{pagini(pages)}</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {config.selectedItems.map((item) => {
          const icon = isPatternId(item) ? PATTERN_ICONS[item] : isActivityItem(item) ? '🧩' : isMathType(item) ? MATH_LABELS[item].icon : groupOf(item) ? GROUP_HINTS[groupOf(item)!].emoji : hintFor(item, alphabet)?.emoji;
          const label = isPatternId(item) ? PATTERN_LABELS[alphabet][item] : isActivityItem(item) ? activityLabel(item) : isMathType(item) ? MATH_LABELS[item].title : item;
          return (
            <button key={item} type="button" onClick={() => toggleItem(item)} aria-label={`Scoate ${label}`}
              className="group inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-left text-sm font-medium text-slate-700 transition-colors hover:border-red-400 hover:bg-red-50">
              {icon && <span aria-hidden>{icon}</span>}
              <span>{label}</span>
              <span className="text-slate-400 group-hover:text-red-500" aria-hidden>×</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
