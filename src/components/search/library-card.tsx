import Link from 'next/link';
import { Download, Lock, PencilLine } from 'lucide-react';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { CLASSES, cardHref, downloadHref, entryHref, openLevel, thumbSrc, type CatalogEntry } from '@/lib/catalog/search';
import { OPEN_ACCESS } from '@/lib/open-access';
import { displayTitle } from '@/lib/catalog/sheet-rows';

const NUMBERED: Partial<Record<SchoolLevel, string>> = { I: 'I', II: 'a II-a', III: 'a III-a', IV: 'a IV-a' };

/** „Grădiniță · pregătitoare”, „Pregătitoare · clasele I – a II-a”: the classes of a sheet, short, in one line. */
export function classLine(levels: SchoolLevel[]): string {
  const numbered = levels.filter((l) => NUMBERED[l]);
  const order = CLASSES.map((c) => c.id);
  const inRow = numbered.length >= 3 && order.indexOf(numbered[numbered.length - 1]) - order.indexOf(numbered[0]) === numbered.length - 1;
  const classes = !numbered.length ? '' : numbered.length === 1 ? `clasa ${NUMBERED[numbered[0]]}` : inRow ? `clasele ${NUMBERED[numbered[0]]} – ${NUMBERED[numbered[numbered.length - 1]]}` : `clasele ${numbered.map((l) => NUMBERED[l]).join(', ')}`;
  const parts = [...(levels.includes('presc') ? ['grădiniță'] : []), ...(levels.includes('CP') ? ['pregătitoare'] : []), ...(classes ? [classes] : [])];
  const line = parts.join(' · ');
  return line.charAt(0).toLocaleUpperCase('ro') + line.slice(1);
}

/**
 * One sheet of the library: its real page 1 (a small static picture, app/miniaturi, loaded when it
 * comes near the screen), the title, the class, and two actions: „Descarcă” (the sheet as it is) and
 * „Personalizează” (the generator, with this sheet open). The picture and the title lead to the
 * sheet's own page where it has one. No state and no handlers: the same card in the library
 * (in the browser) and on the static pages (/fise-de-sezon, „Fișe asemănătoare”).
 *
 * `level` is the class it opens in (a chosen class); `classes` shows all its classes instead of
 * that one (no class chosen, the seasonal page). `display` replaces „flex” where a card of a first
 * row is hidden on a narrow screen („hidden sm:flex”).
 */
export function LibraryCard({ entry, level, classes = false, hideOnPhone = false, display }: { entry: CatalogEntry; level?: SchoolLevel; classes?: boolean; hideOnPhone?: boolean; display?: string }) {
  const at = openLevel(entry, level);
  const badge = classes ? classLine(entry.levels) : CLASSES.find((c) => c.id === at)?.label ?? '';
  const own = cardHref(entry, level);
  const generator = !own.startsWith('/generator');
  // the class is on the badge: the title goes without it („Tabla sutei”, not „Tabla sutei (clasa I)”)
  const title = displayTitle(entry.title);
  return (
    <li data-result={entry.id} data-level={at} className={`${display ?? (hideOnPhone ? 'hidden sm:flex' : 'flex')} min-w-0 flex-col rounded-2xl border border-line bg-white`}>
      <Link href={own} prefetch={false} data-card-link={generator ? 'pagina' : 'generator'} className="group block rounded-t-2xl px-2.5 pt-2.5 sm:px-3 sm:pt-3">
        <span className="block rounded-lg bg-paper p-2 sm:p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG built with the site: no optimiser needed */}
          <img
            src={thumbSrc(entry, at)}
            alt={`Prima pagină a fișei „${title}”`}
            width={210}
            height={297}
            loading="lazy"
            decoding="async"
            data-thumb
            className="block h-auto w-full rounded-[3px] border border-line bg-white shadow-sm transition-transform group-hover:-translate-y-0.5"
          />
        </span>
        <span className="mt-2.5 block text-[15px] sm:text-base font-bold leading-snug text-ink line-clamp-3 group-hover:underline decoration-brand/40 underline-offset-2">{title}</span>
      </Link>
      <div className="mt-1.5 flex flex-wrap gap-1 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold">
        <span className="rounded-md border border-line bg-paper px-1.5 py-0.5 text-ink">{badge}</span>
        {entry.kind === 'evaluare' && <span className="rounded-md bg-brand px-1.5 py-0.5 text-white">Evaluare</span>}
        {OPEN_ACCESS ? null : entry.free ? (
          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-emerald-900">Gratuit</span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-900"><Lock className="w-3 h-3" aria-hidden /> Completă</span>
        )}
      </div>
      {/* the narrowest phones (320 px): no icons, so „Personalizează” fits a card of half the screen */}
      <div className="mt-auto grid grid-cols-[minmax(0,1fr)] gap-1.5 p-2.5 sm:p-3 pt-3 sm:pt-3">
        <Link
          href={downloadHref(entry, level)}
          prefetch={false}
          data-action="descarca"
          data-btn="primary"
          className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 min-[380px]:px-2 text-[13px] min-[380px]:text-sm"
        >
          <Download className="hidden min-[380px]:block w-4 h-4 shrink-0" aria-hidden /> Descarcă<span className="sr-only"> „{title}”</span>
        </Link>
        <Link
          href={entryHref(entry, level)}
          prefetch={false}
          data-action="personalizeaza"
          className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-white px-1 min-[380px]:px-2 text-[13px] min-[380px]:text-sm font-bold text-ink hover:bg-paper"
        >
          <PencilLine className="hidden min-[380px]:block w-4 h-4 shrink-0" aria-hidden /> Personalizează<span className="sr-only"> „{title}”</span>
        </Link>
      </div>
    </li>
  );
}

/** The grid of cards: two columns on a phone, three on a tablet, four on a laptop. */
export function CardGrid({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <ul className={`grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 ${className}`}>{children}</ul>;
}
