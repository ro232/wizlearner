'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, LayoutGrid, List, Lock, PencilLine } from 'lucide-react';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { cardHref, downloadHref, entryHref, openLevel, thumbSrc, type CatalogEntry } from '@/lib/catalog/search';
import { displayTitle, type SheetRow } from '@/lib/catalog/sheet-rows';
import { OPEN_ACCESS } from '@/lib/open-access';
import { classLine } from './library-card';

/** How the library shows its sheets: one row under another („Listă”, the default) or the cards with their page 1. */
export type SheetView = 'lista' | 'imagini';
const VIEW_KEY = 'liniatura:fise-vedere';

/** The view as last chosen on this device (kept in the browser; the list when nothing was chosen or storage is off). */
export function useSheetView(): [SheetView, (v: SheetView) => void] {
  const [view, setView] = useState<SheetView>('lista');
  useEffect(() => {
    try {
      if (window.localStorage.getItem(VIEW_KEY) === 'imagini') setView('imagini');
    } catch {
      /* storage off: the list */
    }
  }, []);
  const choose = (v: SheetView) => {
    setView(v);
    try {
      window.localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* storage off: for this page only */
    }
  };
  return [view, choose];
}

/** „Listă / Cu imagini”: two buttons, one pressed. */
export function ViewToggle({ view, onChange }: { view: SheetView; onChange: (v: SheetView) => void }) {
  const button = (v: SheetView, label: string, Icon: typeof List) => (
    <button
      type="button"
      aria-pressed={view === v}
      onClick={() => onChange(v)}
      data-view-choice={v}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-bold ${view === v ? 'bg-white text-ink shadow-sm ring-1 ring-line-strong' : 'text-slate-600 hover:text-ink'}`}
    >
      <Icon className="w-4 h-4" aria-hidden /> {label}
    </button>
  );
  return (
    <div role="group" aria-label="Cum arată fișele" className="inline-flex shrink-0 gap-0.5 rounded-xl bg-paper p-1" data-view-toggle>
      {button('lista', 'Listă', List)}
      {button('imagini', 'Cu imagini', LayoutGrid)}
    </div>
  );
}

const CHIP = 'inline-flex min-h-10 sm:min-h-8 min-w-10 sm:min-w-8 items-center justify-center rounded-full border px-2.5 text-[13px] font-bold leading-tight';

/**
 * One row of the list: a tiny page 1, the exercise, a chip for each of its sheets (the range, the level, the letter) and
 * „Descarcă” / „Personalizează” for the sheet whose chip is on (the first one at the start). A chip is a real link to
 * its sheet (a new tab, a search engine); a plain click only turns it on. `data-result` is the sheet the row offers now.
 */
export function SheetRowItem({ row, level, classes = false }: { row: SheetRow; level?: SchoolLevel; classes?: boolean }) {
  const [current, setCurrent] = useState(0);
  const group = row.members.length > 1;
  const entry: CatalogEntry = row.members[Math.min(current, row.members.length - 1)].entry;
  const at = openLevel(entry, level);
  const own = cardHref(entry, level);
  const name = group ? `${row.title}, ${[row.lead, row.members[current]?.label].filter(Boolean).join(' ')}` : row.title;
  const badge = classes ? classLine(entry.levels) : '';
  return (
    <li
      data-row
      data-result={entry.id}
      data-level={at}
      data-group={group ? row.members.length : undefined}
      className="grid grid-cols-[36px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 border-b border-line py-3 sm:grid-cols-[36px_minmax(0,1fr)_auto] sm:items-center"
    >
      <Link href={own} prefetch={false} tabIndex={-1} data-card-link={own.startsWith('/generator') ? 'generator' : 'pagina'} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG built with the site: no optimiser needed */}
        <img src={thumbSrc(entry, at)} alt={`Prima pagină a fișei „${displayTitle(entry.title)}”`} width={36} height={51} loading="lazy" decoding="async" data-thumb className="block h-auto w-9 rounded-[2px] border border-line bg-white shadow-sm" />
      </Link>
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <Link href={own} prefetch={false} data-card-link={own.startsWith('/generator') ? 'generator' : 'pagina'} className="text-[15px] sm:text-base font-bold leading-snug text-ink hover:underline decoration-brand/40 underline-offset-2">
            {row.title}
          </Link>
          {badge && <span className="rounded-md border border-line bg-paper px-1.5 py-px text-[11px] font-bold text-ink">{badge}</span>}
          {entry.kind === 'evaluare' && <span className="rounded-md bg-brand px-1.5 py-px text-[11px] font-bold text-white">Evaluare</span>}
          {OPEN_ACCESS ? null : entry.free ? (
            <span className="rounded-md bg-emerald-100 px-1.5 py-px text-[11px] font-bold text-emerald-900">Gratuit</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-px text-[11px] font-bold text-amber-900"><Lock className="w-3 h-3" aria-hidden /> Completă</span>
          )}
        </p>
        {group && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={`Fișele „${row.title}”`} data-chips>
            {row.lead && <span className="text-[13px] font-semibold text-slate-600">{row.lead}</span>}
            {row.members.map((m, i) => (
              <a
                key={m.entry.id}
                href={cardHref(m.entry, level)}
                data-member={m.entry.id}
                data-level={openLevel(m.entry, level)}
                aria-pressed={i === current}
                role="button"
                onClick={(ev) => {
                  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
                  ev.preventDefault();
                  setCurrent(i);
                }}
                className={`${CHIP} ${i === current ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong bg-white text-ink hover:border-brand'}`}
              >
                {m.label}
              </a>
            ))}
          </div>
        )}
      </div>
      {/* compact, so the page reads as a list: a small „Descarcă”, „Personalizează” as a plain link (≥ 40 px to tap on a phone) */}
      <div className="col-start-2 -ml-1 flex flex-wrap items-center gap-1 sm:col-start-3 sm:ml-0">
        <Link href={downloadHref(entry, level)} prefetch={false} data-action="descarca" data-btn="primary" className="!min-h-10 sm:!min-h-9 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-sm">
          <Download className="w-4 h-4 shrink-0" aria-hidden /> Descarcă<span className="sr-only"> „{name}”</span>
        </Link>
        <Link href={entryHref(entry, level)} prefetch={false} data-action="personalizeaza" className="inline-flex min-h-10 sm:min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-bold text-brand hover:bg-paper hover:underline underline-offset-2">
          <PencilLine className="w-4 h-4 shrink-0" aria-hidden /> Personalizează<span className="sr-only"> „{name}”</span>
        </Link>
      </div>
    </li>
  );
}

/** The rows, one under another. */
export function SheetList({ rows, level, classes = false, className = '' }: { rows: SheetRow[]; level?: SchoolLevel; classes?: boolean; className?: string }) {
  return (
    <ul className={`border-t border-line ${className}`} data-list>
      {rows.map((r) => <SheetRowItem key={r.key} row={r} level={level} classes={classes} />)}
    </ul>
  );
}
