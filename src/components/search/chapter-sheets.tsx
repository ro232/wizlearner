'use client';

import { useMemo } from 'react';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import type { CatalogEntry } from '@/lib/catalog/search';
import { sheetRows } from '@/lib/catalog/sheet-rows';
import { fise, randuri } from '@/components/worksheet/plural';
import { CardGrid, LibraryCard } from './library-card';
import { SheetList, ViewToggle, useSheetView } from './sheet-list';

/**
 * The sheets of a chapter page (/capitole/<clasa>/<capitol>): one row per exercise by default, the cards with their
 * page 1 at „Cu imagini” (the choice is kept on the device, like in the library).
 */
export function ChapterSheets({ entries, level }: { entries: CatalogEntry[]; level: SchoolLevel }) {
  const [view, setView] = useSheetView();
  const rows = useMemo(() => sheetRows(entries, { level }), [entries, level]);
  return (
    <div data-sheets-view={view}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-slate-600" data-rows-count={rows.length}>
          {view === 'lista' && rows.length < entries.length ? `${fise(entries.length)}, în ${randuri(rows.length)}` : fise(entries.length)}
        </p>
        <ViewToggle view={view} onChange={setView} />
      </div>
      {view === 'lista' ? (
        <SheetList rows={rows} level={level} />
      ) : (
        <CardGrid>
          {entries.map((e) => <LibraryCard key={e.id} entry={e} level={level} />)}
        </CardGrid>
      )}
    </div>
  );
}
