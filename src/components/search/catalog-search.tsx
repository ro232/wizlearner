'use client';

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Check, ChevronDown, Search, Wrench, X } from 'lucide-react';
import { track } from '@/lib/analytics';
import { CLASSES, KINDS, SHELVES, filtersFromQuery, filtersToQuery, openLevel, prepare, resultBand, search, type CatalogEntry, type Filters, type SubjectId } from '@/lib/catalog/search';
import { SUBJECT_CHIPS, SUBJECT_NAMES, chapterOrder, chaptersBySubject, groupByChapter, hasFilters, libraryHref, showsCards, withFilters, type ChapterGroup, type SubjectChapters } from '@/lib/catalog/browse';
import { SEASON_ROOT, currentSeasons, seasonsInOrder, type Season } from '@/lib/catalog/seasons';
import { countOf, fise, randuri } from '@/components/worksheet/plural';
import { OPEN_ACCESS } from '@/lib/open-access';
import { isLiveLevel } from '@/lib/features';
import { searchTools, type ToolResult } from '@/lib/catalog/tools';
import { CardGrid, LibraryCard } from './library-card';
import { SheetList, ViewToggle, useSheetView, type SheetView } from './sheet-list';
import { sheetRows, type SheetRow } from '@/lib/catalog/sheet-rows';

/** Cards per page when one chapter (or one list) is shown. */
const PAGE = 24;
const EMPTY: Filters = { q: '' };
const SUGGESTIONS = ['adunări', 'silabe', 'citire', 'tabla înmulțirii', 'ceasul', 'anotimpuri', 'labirint', 'ortograme'];

/** The classes on offer (features.ts): clasa a III-a and a IV-a are „în lucru”, so they have no chip. */
const LIVE_CLASSES = CLASSES.filter((c) => isLiveLevel(c.id));
const capitole = (n: number) => countOf(n, 'capitol', 'capitole');
const canon = (f: Filters) => filtersToQuery(f);

/**
 * The first row of a chapter: two cards on a phone, four from 640 px (two rows of two), three between 768 and 1024 px
 * (one row of three), four on a laptop. `more` is where „Arată toate” is needed for a chapter of three or four sheets.
 */
const ROW = 4;
const ROW_DISPLAY = ['flex', 'flex', 'hidden sm:flex', 'hidden sm:flex md:hidden lg:flex'];
/** Rows of a chapter shown before „Arată toate”, in the list. */
const LIST_ROWS = 8;
const moreDisplay = (n: number) => (n <= 2 ? 'hidden' : n === 3 ? 'inline-flex sm:hidden' : n === 4 ? 'inline-flex sm:hidden md:inline-flex lg:hidden' : 'inline-flex');

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-bold whitespace-nowrap transition-colors ${active ? 'border-brand bg-brand text-white' : 'border-line-strong bg-white text-ink hover:border-brand'}`}
    >
      {active && <Check className="w-3.5 h-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
      <span className="sm:w-20 sm:pt-3 shrink-0 text-xs font-bold uppercase tracking-wide text-slate-600">{label}</span>
      {/* phones: one line that scrolls sideways inside itself, so the results stay close to the box */}
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">{children}</div>
    </div>
  );
}

/** A tool of the site that fits the search („cum se scrie m”, „planificare”): a plain link to its page. */
function ToolCard({ tool }: { tool: ToolResult }) {
  return (
    <li>
      <Link
        href={tool.href}
        prefetch={false}
        data-tool-result={tool.id}
        onClick={() => track('search_open', { kind: 'unealta' })}
        className="group flex h-full items-start gap-3 rounded-2xl border border-brand/40 bg-brand-soft/40 p-4 hover:bg-brand-soft"
      >
        <span className="shrink-0 w-10 h-10 rounded-xl bg-white text-brand flex items-center justify-center" aria-hidden>
          <Wrench className="w-5 h-5" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1 text-[17px] font-bold leading-snug text-ink group-hover:underline decoration-brand/40 underline-offset-2">
            {tool.title} <ArrowRight className="w-4 h-4 shrink-0" aria-hidden />
          </span>
          <span className="mt-0.5 block text-sm leading-snug text-slate-700">{tool.text}</span>
        </span>
      </Link>
    </li>
  );
}

/**
 * The address as the site's own links change it (the menu's „Fișe” while a filter is on): reported to the library.
 * Alone inside its <Suspense>, so the rest of the page is still written on the server.
 */
function AddressWatcher({ onChange }: { onChange: (query: string) => void }) {
  const query = useSearchParams().toString();
  useEffect(() => onChange(query), [query, onChange]);
  return null;
}

/** The sheets of a season, in the season's own order. */
function seasonList(list: CatalogEntry[], season: Season): CatalogEntry[] {
  const order = new Map(season.items.map((id, i) => [id, i]));
  return list.filter((e) => order.has(e.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}

const pill = 'inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg border border-line-strong bg-white px-3 py-1.5 text-sm font-semibold leading-snug text-ink hover:border-brand hover:bg-paper';

/**
 * The chapters, by subject, each with its number of sheets: what the page shows before a subject is chosen. On a
 * computer every chapter is in sight; on a phone a subject is one line that opens on its chapters.
 */
function ChapterList({ subjects, hrefOf, onPick }: { subjects: SubjectChapters[]; hrefOf: (subject: SubjectId, chapter?: string) => string; onPick: (ev: React.MouseEvent, subject: SubjectId, chapter?: string) => void }) {
  const [open, setOpen] = useState<SubjectId | null>(null);
  return (
    <div className="mt-3 border-b border-line" data-chapters>
      {subjects.map((s) => (
        <section key={s.id} aria-labelledby={`materie-${s.id}`} data-subject={s.id} className="border-t border-line sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-5 sm:py-3.5">
          <h3 id={`materie-${s.id}`} className="text-base font-bold leading-snug text-ink sm:pt-2">
            <button
              type="button"
              aria-expanded={open === s.id}
              aria-controls={`capitole-${s.id}`}
              onClick={() => setOpen(open === s.id ? null : s.id)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left sm:hidden"
            >
              <span className="min-w-0">
                <span className="block">{s.label}</span>
                <span className="block text-sm font-normal text-slate-600">{capitole(s.chapters.length)} · {fise(s.count)}</span>
              </span>
              <ChevronDown className={`w-5 h-5 shrink-0 text-slate-500 transition-transform ${open === s.id ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            <span className="hidden sm:block">
              {s.label}
              <span className="block text-sm font-normal text-slate-600">{fise(s.count)}</span>
            </span>
          </h3>
          <ul id={`capitole-${s.id}`} className={`${open === s.id ? 'flex' : 'hidden'} flex-wrap gap-1.5 pb-4 sm:flex sm:pb-0`}>
            <li className="sm:hidden">
              <a href={hrefOf(s.id)} onClick={(ev) => onPick(ev, s.id)} className={`${pill} border-brand text-brand`}>
                Toate <span className="font-normal">{s.count}</span>
              </a>
            </li>
            {s.chapters.map((c) => (
              <li key={c.slug}>
                <a href={hrefOf(s.id, c.slug)} onClick={(ev) => onPick(ev, s.id, c.slug)} data-chapter-link={c.slug} className={pill}>
                  {c.title} <span className="font-normal text-slate-600">{c.count}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * A chapter with its sheets. As cards: the first row, the rest behind „Arată toate (N)”; `whole` shows every card, a
 * page at a time. As a list (`rows`): one row per exercise, the first eight, the rest behind „Arată toate (N)” (N sheets).
 */
function ChapterCards({ id, title, eyebrow, note, list, rows, level, whole, open, onToggle, shown, onMore }: {
  id: string;
  title: string;
  eyebrow?: string;
  note?: React.ReactNode;
  list: CatalogEntry[];
  /** The list view: the rows of `list`. */
  rows?: SheetRow[];
  level?: Filters['level'];
  whole: boolean;
  open: boolean;
  onToggle: () => void;
  shown: number;
  onMore: () => void;
}) {
  const all = whole || open;
  const cards = whole ? list.slice(0, shown) : open ? list : list.slice(0, ROW);
  return (
    <section aria-labelledby={`capitol-${id}`} className="mt-8 first:mt-5" data-chapter={id}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
        <div className="min-w-0">
          {eyebrow && <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{eyebrow}</p>}
          <h2 id={`capitol-${id}`} className="text-xl sm:text-2xl font-bold leading-snug text-ink">
            {title} <span className="text-base font-semibold text-slate-500 whitespace-nowrap">· {fise(list.length)}</span>
          </h2>
        </div>
        {note}
      </div>
      {rows ? (
        <SheetList className="mt-3" rows={all ? rows : rows.slice(0, LIST_ROWS)} level={level} classes={!level} />
      ) : (
        <CardGrid className="mt-4">
          {cards.map((e, i) => <LibraryCard key={e.id} entry={e} level={level ? openLevel(e, level) : undefined} classes={!level} display={all ? 'flex' : ROW_DISPLAY[i]} />)}
        </CardGrid>
      )}
      {rows ? (
        !whole && rows.length > LIST_ROWS && (
          <button type="button" onClick={onToggle} aria-expanded={open} data-more className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-white px-4 text-sm font-bold text-ink hover:bg-paper">
            {open ? 'Arată mai puține' : `Arată toate (${list.length})`}
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        )
      ) : whole ? (
        list.length > shown && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button type="button" onClick={onMore} className="inline-flex items-center justify-center h-12 px-6 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper">
              Arată încă {Math.min(PAGE, list.length - shown)}
            </button>
            <p className="text-sm text-slate-600">{shown} din {list.length}</p>
          </div>
        )
      ) : (
        <button type="button" onClick={onToggle} aria-expanded={open} data-more className={`${open ? 'inline-flex' : moreDisplay(list.length)} mt-4 min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-white px-4 text-sm font-bold text-ink hover:bg-paper`}>
          {open ? 'Arată mai puține' : `Arată toate (${list.length})`}
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      )}
    </section>
  );
}

/**
 * „Fișe” (/cauta): the one library of the site. A search box and the filters („Clasă”, „Materie”, „Arată”; „Capitol”
 * once a subject is chosen), all kept in the address, so a choice can be sent to a colleague and the back button undoes
 * it. With nothing chosen (or only a class) the page lists the chapters with their number of sheets; a subject, a chapter,
 * a season or a word shows the cards by chapter, each with its real page 1, „Descarcă” and „Personalizează”.
 * Everything is answered in the browser, without a server call (lib/catalog/browse.ts has the rules).
 */
export function CatalogSearch({ entries, totalText, built }: { entries: CatalogEntry[]; totalText: string; built: string }) {
  const prepared = useMemo(() => prepare(entries), [entries]);
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  // what was opened by hand: the chapters shown whole, and how many cards of a single list
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [shown, setShown] = useState(PAGE);
  // the address is read once the page runs (the page itself is static): `ready` says it was
  const [ready, setReady] = useState(false);
  // the seasons: by the day of the build in the static page, by the day of the visit once it runs
  const [today, setToday] = useState(() => new Date(built));
  // one row per exercise („Listă”, the default) or the cards („Cu imagini”), as last chosen on this device
  const [view, setView] = useSheetView();
  const input = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);
  // the filters as last set, for the handlers; and the pause after a keystroke before the address follows
  const current = useRef<Filters>(EMPTY);
  const typing = useRef<number | undefined>(undefined);

  const show = useCallback((next: Filters) => {
    current.current = next;
    setFilters(next);
    setOpened(new Set());
    setShown(PAGE);
  }, []);

  /** The address says something else than the page shows (back, forward, a link of the site): the page follows it. */
  const follow = useCallback((query: string) => {
    const next = filtersFromQuery(new URLSearchParams(query));
    if (canon(next) !== canon(current.current)) show(next);
  }, [show]);

  // before the first paint in the browser: a link with filters (/cauta?clasa=I) opens on them
  useLayoutEffect(() => {
    follow(window.location.search);
    setToday(new Date());
    setReady(true);
    const back = () => {
      window.clearTimeout(typing.current);
      typing.current = undefined;
      follow(window.location.search);
    };
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('popstate', back);
      window.clearTimeout(typing.current);
    };
  }, [follow]);

  /** From the site's own router: only when it is the address of now and nothing typed waits to be written in it. */
  const routed = useCallback((query: string) => {
    if (typing.current !== undefined) return;
    if (query !== new URLSearchParams(window.location.search).toString()) return;
    follow(query);
  }, [follow]);

  const write = (f: Filters, how: 'push' | 'replace') => {
    const url = libraryHref(f);
    if (url === window.location.pathname + window.location.search) return;
    if (how === 'push') window.history.pushState(null, '', url);
    else window.history.replaceState(window.history.state, '', url);
  };

  /** A chip, a chapter, „Șterge filtrele”: a step in the history, so the back button undoes it. */
  const choose = (patch: Partial<Filters>, scroll = false) => {
    window.clearTimeout(typing.current);
    typing.current = undefined;
    const next = withFilters(current.current, patch);
    show(next);
    write(next, 'push');
    // a chapter picked far down the list: its cards start at the top of the results
    if (scroll) requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }));
  };
  const toggle = <K extends keyof Filters>(key: K, value: Filters[K]) => choose({ [key]: current.current[key] === value ? undefined : value } as Partial<Filters>);

  /** A keystroke: the address follows a little later, in place (browsers limit how often it may change). */
  const type = (q: string) => {
    show({ ...current.current, q: q.slice(0, 80) });
    window.clearTimeout(typing.current);
    typing.current = window.setTimeout(() => {
      typing.current = undefined;
      write(current.current, 'replace');
    }, 300);
  };

  const seasons = useMemo(() => seasonsInOrder(today), [today]);
  const now = useMemo(() => currentSeasons(today)[0] ?? seasonsInOrder(today)[0], [today]);
  const season = seasons.find((s) => s.id === filters.season);
  // every chapter that fits the other filters (the chips of „Capitol”), then the chosen one
  const wide = useMemo(() => search(prepared, { ...filters, chapter: undefined }), [prepared, filters]);
  const results = useMemo(() => (filters.chapter ? search(prepared, filters) : wide), [prepared, filters, wide]);
  const tools = useMemo(() => searchTools(filters.q), [filters.q]);
  // the subjects with sheets in the chosen class (Grădiniță has no Arte, no Engleză): the others have no chip
  const levelSubjects = useMemo(() => new Set(entries.filter((e) => !filters.level || e.levels.includes(filters.level)).map((e) => e.subject)), [entries, filters.level]);
  const subjectChips = SUBJECT_CHIPS.filter((s) => levelSubjects.has(s.id) || filters.subject === s.id);
  // ?clasa=III, ?clasa=IV: the classes „în lucru” (features.ts) have no sheets in the library yet
  const soonLevel = filters.level && !isLiveLevel(filters.level) ? CLASSES.find((c) => c.id === filters.level) : undefined;
  const typed = !!filters.q.trim();
  const active = hasFilters(filters);
  const count = results.length;
  const cards = showsCards(filters, count);
  const choices = useMemo(() => (cards && !filters.season ? groupByChapter(wide) : []), [cards, filters.season, wide]);
  const groups = useMemo<ChapterGroup[]>(() => (cards && !filters.season ? groupByChapter(results, typed ? 'found' : 'programme') : []), [cards, filters.season, results, typed]);
  const subjects = useMemo(() => (cards ? [] : chaptersBySubject(results)), [cards, results]);
  // the list view: each chapter's sheets as rows (not the seasonal sheets: they stay cards, they are chosen by picture)
  const listed: SheetView = filters.season ? 'imagini' : view;
  const rowsOf = useMemo(() => {
    const map = new Map<string, SheetRow[]>();
    if (listed === 'lista') for (const g of groups) map.set(g.key, sheetRows(g.entries, { order: typed ? 'found' : 'programme', level: filters.level }));
    return map;
  }, [listed, groups, typed, filters.level]);
  const rowCount = Array.from(rowsOf.values()).reduce((n, r) => n + r.length, 0);
  const chapterCount = subjects.reduce((n, s) => n + s.chapters.length, 0);

  // From the header's search button on a phone (/cauta#cauta-q): the box ready to type in, the address left clean
  useEffect(() => {
    if (window.location.hash !== '#cauta-q') return;
    input.current?.focus();
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, []);

  // Analytics: how much was found and which filters were on. Never the words typed.
  useEffect(() => {
    if (!ready || !active) return;
    const timer = window.setTimeout(() => {
      track('search', {
        results: resultBand(count),
        typed: !!filters.q.trim(),
        ...(filters.level ? { level: filters.level.toLowerCase() } : {}),
        ...(filters.subject ? { subject: filters.subject } : {}),
        ...(filters.kind ? { kind: filters.kind } : {}),
        ...(filters.free ? { free: true } : {}),
        ...(filters.answers ? { answers: true } : {}),
        ...(filters.shelf ? { group: filters.shelf } : {}),
        ...(filters.season ? { theme: filters.season } : {}),
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [filters, count, ready, active]);

  /** Which card was opened, and how: its page, „Descarcă” or „Personalizează” (one listener for all the cards). */
  const cardOpened = (ev: React.MouseEvent) => {
    const link = (ev.target as HTMLElement).closest('a');
    const card = link?.closest<HTMLElement>('[data-result]');
    const entry = card ? byId.get(card.dataset.result ?? '') : undefined;
    // a chip of a row only turns its sheet on
    if (!link || !card || !entry || (link.hasAttribute('data-member') && !(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey))) return;
    const how = link.dataset.action ?? link.dataset.cardLink ?? 'generator';
    track('search_open', { kind: entry.kind, source: how, level: (card.dataset.level ?? '').toLowerCase(), subject: entry.subject, free: entry.free });
  };

  const reset = () => {
    window.clearTimeout(typing.current);
    typing.current = undefined;
    show(EMPTY);
    write(EMPTY, 'push');
    input.current?.focus();
  };

  /** A chapter of the list: a real link (it opens in a new tab too), answered on the page. */
  const pick = (ev: React.MouseEvent, subject: SubjectId, chapter?: string) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
    ev.preventDefault();
    choose({ subject, chapter }, true);
  };

  const status =
    count === 0
      ? tools.length ? `Nicio fișă, dar ${tools.length === 1 ? 'o unealtă potrivită' : `${tools.length} unelte potrivite`}` : 'Nicio fișă găsită'
      : !active
        ? `${totalText.charAt(0).toLocaleUpperCase('ro')}${totalText.slice(1)}, pe capitole`
        : cards
          ? `${fise(count)} ${count === 1 ? 'găsită' : 'găsite'}`
          : `${fise(count)}, în ${capitole(chapterCount)}`;

  return (
    <div id="biblioteca" data-search-ready={ready || undefined}>
      <Suspense fallback={null}>
        <AddressWatcher onChange={routed} />
      </Suspense>
      <form role="search" aria-label="Caută în fișe" onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }} className="relative max-w-3xl">
        <label htmlFor="cauta-q" className="sr-only">Ce fișă cauți?</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" aria-hidden />
        <input
          ref={input}
          id="cauta-q"
          type="search"
          name="q"
          value={filters.q}
          onChange={(e) => type(e.target.value)}
          placeholder="Caută: adunări, silabe, magneți…"
          autoComplete="off"
          enterKeyHint="search"
          aria-controls="cauta-rezultate"
          className={`h-14 w-full rounded-xl border border-line-strong bg-white pl-12 ${filters.q ? 'pr-12' : 'pr-3'} text-base sm:text-lg font-semibold text-ink placeholder:font-normal placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden`}
        />
        {filters.q && (
          <button type="button" onClick={() => { type(''); input.current?.focus(); }} aria-label="Șterge textul" className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-ink hover:bg-paper">
            <X className="w-5 h-5" aria-hidden />
          </button>
        )}
      </form>

      <div className="mt-4 sm:mt-5 space-y-2 sm:space-y-2.5" data-filters>
        <ChipRow label="Clasă">
          {LIVE_CLASSES.map((c) => <Chip key={c.id} active={filters.level === c.id} onClick={() => toggle('level', c.id)}>{c.short}</Chip>)}
        </ChipRow>
        {subjectChips.length > 0 && (
          <ChipRow label="Materie">
            {subjectChips.map((s) => <Chip key={s.id} active={filters.subject === s.id} onClick={() => toggle('subject', s.id)}>{s.label}</Chip>)}
          </ChipRow>
        )}
        {(choices.length > 1 || (filters.chapter && choices.length > 0)) && (
          <ChipRow label="Capitol">
            {choices.map((g) => (
              <Chip key={g.key} active={filters.chapter === g.slug} onClick={() => toggle('chapter', g.slug)}>
                {g.title} <span className="font-normal opacity-80">{g.entries.length}</span>
              </Chip>
            ))}
          </ChipRow>
        )}
        <ChipRow label="Arată">
          {/* while everything is open (OPEN_ACCESS) the chip only shows when a link turned it on, so it can be taken off */}
          {(!OPEN_ACCESS || filters.free) && <Chip active={!!filters.free} onClick={() => toggle('free', true)}>Doar gratuite</Chip>}
          {now && <Chip active={!!filters.season} onClick={() => choose({ season: filters.season ? undefined : now.id })}>De sezon</Chip>}
          <Chip active={!!filters.answers} onClick={() => toggle('answers', true)}>Cu răspunsuri</Chip>
          {/* from a link only (?tip=…, ?raft=…): shown while on, so it can be taken off */}
          {filters.kind && <Chip active onClick={() => choose({ kind: undefined })}>{filters.kind === 'evaluare' ? 'Doar evaluări' : `Doar ${KINDS.find((k) => k.id === filters.kind)?.label.toLocaleLowerCase('ro')}`}</Chip>}
          {filters.shelf && <Chip active onClick={() => choose({ shelf: undefined })}>{SHELVES.find((s) => s.id === filters.shelf)?.label}</Chip>}
        </ChipRow>
        {filters.season && (
          <ChipRow label="Sezon">
            {seasons.map((s) => <Chip key={s.id} active={filters.season === s.id} onClick={() => toggle('season', s.id)}>{s.title}</Chip>)}
          </ChipRow>
        )}
      </div>

      <div ref={top} className="mt-6 flex scroll-mt-20 flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:mt-7">
        <p role="status" aria-live="polite" className="text-lg sm:text-xl font-bold text-ink" data-count={count}>
          {status}
          {cards && rowCount > 0 && rowCount < count && <span className="font-semibold text-base text-slate-600" data-rows-count={rowCount}>, în {randuri(rowCount)}</span>}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {cards && count > 0 && !filters.season && <ViewToggle view={view} onChange={setView} />}
          {active && (
            <button type="button" onClick={reset} data-reset className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4">
              <X className="w-4 h-4" aria-hidden /> Șterge filtrele
            </button>
          )}
        </div>
      </div>

      <div id="cauta-rezultate" data-view={count === 0 ? 'nimic' : cards ? 'fise' : 'capitole'} onClick={cardOpened}>
        {tools.length > 0 && (
          <section aria-labelledby="cauta-unelte" className="mt-4" data-tools>
            <h2 id="cauta-unelte" className="text-sm font-bold uppercase tracking-wide text-slate-600">Unelte</h2>
            <ul className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {tools.map((t) => <ToolCard key={t.id} tool={t} />)}
            </ul>
          </section>
        )}
        {soonLevel ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-white p-6 sm:p-8" data-soon-level>
            <p className="text-lg font-bold text-ink">{soonLevel.label}: fișele sunt în lucru.</p>
            <p className="mt-2 text-slate-700">Pentru clasele a III-a și a IV-a nu avem încă fișe în bibliotecă. Până atunci, fișele de clasa a II-a sunt bune pentru recapitulare.</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Chip active={false} onClick={() => choose({ level: 'II' })}>Vezi fișele de clasa a II-a</Chip>
              <Chip active={false} onClick={() => choose({ level: undefined })}>Toate clasele</Chip>
            </div>
          </div>
        ) : count === 0 && tools.length > 0 ? null : count === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-white p-6 sm:p-8">
            <p className="text-lg font-bold text-ink">Nu am găsit nimic pentru alegerea ta.</p>
            <ul className="mt-2 list-disc pl-5 text-slate-700 space-y-1">
              {typed && <li>Încearcă un cuvânt mai scurt sau mai general („adunări” în loc de „adunări cu trecere peste ordin”).</li>}
              {(filters.level || filters.subject || filters.kind || filters.free || filters.answers || filters.shelf || filters.season || filters.chapter) && <li>Scoate un filtru: poate fișa există la altă clasă sau la altă materie.</li>}
              {typed && <li>Diacriticele nu contează: „scadere” găsește „Scăderi”.</li>}
            </ul>
            <p className="mt-4 text-sm font-bold uppercase tracking-wide text-slate-600">Căutări des folosite</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => <Chip key={s} active={false} onClick={() => { show({ q: s }); write({ q: s }, 'push'); }}>{s}</Chip>)}
            </div>
          </div>
        ) : !cards ? (
          <>
            {active && <p className="mt-1 text-slate-700">Alege materia sau un capitol ca să vezi fișele.</p>}
            <ChapterList
              // the list starts closed again on a phone when the choice changes
              key={canon(filters)}
              subjects={subjects}
              hrefOf={(subject, chapter) => libraryHref(withFilters(filters, { subject, chapter }))}
              onPick={pick}
            />
          </>
        ) : season ? (
          <ChapterCards
            id="sezon"
            title={`De sezon: ${season.title}`}
            note={
              !typed && (
                <Link href={`${SEASON_ROOT}/${season.id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4">
                  Pagina lor, de trimis colegelor <ArrowRight className="w-4 h-4" aria-hidden />
                </Link>
              )
            }
            list={typed ? results : seasonList(results, season)}
            level={filters.level}
            whole
            open
            onToggle={() => {}}
            shown={shown}
            onMore={() => setShown((n) => n + PAGE)}
          />
        ) : (
          groups.map((g) => {
            const id = g.key.replace(':', '-');
            return (
              <ChapterCards
                key={g.key}
                id={id}
                title={g.title}
                eyebrow={filters.subject ? undefined : SUBJECT_NAMES[g.subject]}
                list={typed ? g.entries : chapterOrder(g.entries, filters.level)}
                rows={rowsOf.get(g.key)}
                level={filters.level}
                whole={groups.length === 1}
                open={opened.has(g.key)}
                onToggle={() => setOpened((set) => {
                  const next = new Set(set);
                  if (!next.delete(g.key)) next.add(g.key);
                  return next;
                })}
                shown={shown}
                onMore={() => setShown((n) => n + PAGE)}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
