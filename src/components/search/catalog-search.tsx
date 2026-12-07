'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Search, Wrench, X } from 'lucide-react';
import { track } from '@/lib/analytics';
import type { SchoolLevel } from '@/lib/curriculum/sheet';
import { CLASSES, SHELVES, filtersFromQuery, filtersToQuery, onShelf, openLevel, prepare, resultBand, search, type CatalogEntry, type Filters, type ShelfId } from '@/lib/catalog/search';
import { SEASON_ROOT, currentSeasons, seasonsInOrder, type Season, type SeasonId } from '@/lib/catalog/seasons';
import { fise } from '@/components/worksheet/plural';
import { OPEN_ACCESS } from '@/lib/open-access';
import { isLiveLevel } from '@/lib/features';
import { searchTools, type ToolResult } from '@/lib/catalog/tools';
import { CardGrid, LibraryCard } from './library-card';

/** Cards per page of results, and per section of the library (half of them on a phone). */
const PAGE = 24;
const SECTION = 8;
const PHONE_SECTION = 4;
const EMPTY: Filters = { q: '' };
const SUGGESTIONS = ['adunări', 'silabe', 'citire', 'tabla înmulțirii', 'ceasul', 'anotimpuri', 'labirint', 'ortograme'];

/** The classes on offer (features.ts): clasa a III-a and a IV-a are „în lucru”, so they have no chip. */
const LIVE_CLASSES = CLASSES.filter((c) => isLiveLevel(c.id));
const CLASS_AT: Record<string, string> = { presc: 'grădiniță', CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' };

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-bold whitespace-nowrap transition-colors ${active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand'}`}
    >
      {active && <Check className="w-3.5 h-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
      <span className="sm:w-20 sm:pt-3 shrink-0 text-xs font-bold uppercase tracking-wide text-slate-600">{label}</span>
      {/* phones: one line that scrolls sideways inside itself, so the cards stay close to the box */}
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

/** A shelf of the library: a title, the first cards and the way to all of them. */
function Section({ id, title, note, list, level, classes, more, moreLabel }: { id: string; title: string; note?: React.ReactNode; list: CatalogEntry[]; level?: SchoolLevel; classes?: boolean; more?: () => void; moreLabel?: string }) {
  if (!list.length) return null;
  return (
    <section aria-labelledby={`raft-${id}`} className="mt-10 first:mt-6" data-section={id}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
        <h2 id={`raft-${id}`} className="text-2xl sm:text-3xl font-bold text-ink">
          {title} <span className="text-base sm:text-lg font-semibold text-slate-500">· {fise(list.length)}</span>
        </h2>
        {note}
      </div>
      <CardGrid className="mt-4">
        {list.slice(0, SECTION).map((e, i) => <LibraryCard key={e.id} entry={e} level={level} classes={classes} hideOnPhone={i >= PHONE_SECTION} />)}
      </CardGrid>
      {more && list.length > PHONE_SECTION && (
        <button type="button" onClick={more} className={`mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-white px-4 text-sm font-bold text-ink hover:bg-paper ${list.length <= SECTION ? 'sm:hidden' : ''}`}>
          {moreLabel ?? 'Toate'} ({list.length}) <ArrowRight className="w-4 h-4" aria-hidden />
        </button>
      )}
    </section>
  );
}

/**
 * The order inside a shelf: the ready-made sheets, then the ones with a page of their own, then the
 * catalogue's order; and one sheet of each group of the generator in turn, so that the first cards
 * are not three letters in a row.
 */
function rank(list: CatalogEntry[], level?: SchoolLevel): CatalogEntry[] {
  const score = (e: CatalogEntry) => (e.id.startsWith('fisa:') ? 0 : e.seo || (level && e.detail?.[level]) ? 1 : 2);
  const sorted = list.map((e, i) => ({ e, i })).sort((a, b) => score(a.e) - score(b.e) || a.i - b.i).map((x) => x.e);
  const groups = new Map<string, CatalogEntry[]>();
  for (const e of sorted) {
    // a ready-made sheet is its own group: they all go first
    const key = e.id.startsWith('fisa:') ? e.id : e.family;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const lists = Array.from(groups.values());
  const out: CatalogEntry[] = [];
  for (let i = 0; out.length < sorted.length; i++) for (const g of lists) if (g[i]) out.push(g[i]);
  return out;
}

/** The first cards of a class: one from each shelf in turn, so the section shows the whole range. */
function sampler(list: CatalogEntry[], level: SchoolLevel): CatalogEntry[] {
  const used = new Set<string>();
  const shelves = SHELVES.map((s) => rank(list.filter((e) => onShelf(e, s.id)), level));
  const out: CatalogEntry[] = [];
  for (let round = 0; out.length < list.length && round < list.length; round++) {
    let added = false;
    for (const shelf of shelves) {
      const next = shelf.find((e) => !used.has(e.id));
      if (!next) continue;
      used.add(next.id);
      out.push(next);
      added = true;
    }
    if (!added) break;
  }
  return [...out, ...list.filter((e) => !used.has(e.id))];
}

/** The sheets of a season, in the season's own order. */
function seasonList(list: CatalogEntry[], season: Season): CatalogEntry[] {
  const order = new Map(season.items.map((id, i) => [id, i]));
  return list.filter((e) => order.has(e.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}

/**
 * „Fișe gata făcute” (/cauta): the library. Without a search, a section per class (and „De sezon”
 * first, a few weeks before Christmas, Mărțișor, Easter …); a class or a shelf chosen, a section per
 * shelf or per class; a search, the best results first. Every card has its real page 1, „Descarcă”
 * and „Personalizează”. Everything is answered in the browser, without a server call.
 */
export function CatalogSearch({ entries, totalText, built }: { entries: CatalogEntry[]; totalText: string; built: string }) {
  const prepared = useMemo(() => prepare(entries), [entries]);
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [shown, setShown] = useState(PAGE);
  // the address is read after the page has loaded (the page itself is static): `ready` says it was
  const [ready, setReady] = useState(false);
  // the seasons: by the day of the build in the static page, by the day of the visit once it runs
  const [today, setToday] = useState(() => new Date(built));
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const read = () => setFilters(filtersFromQuery(new URLSearchParams(window.location.search)));
    read();
    setToday(new Date());
    setReady(true);
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const seasons = useMemo(() => seasonsInOrder(today), [today]);
  const now = useMemo(() => currentSeasons(today)[0], [today]);
  const results = useMemo(() => search(prepared, filters), [prepared, filters]);
  const tools = useMemo(() => searchTools(filters.q), [filters.q]);
  const typed = !!filters.q.trim();
  const active = !!(typed || filters.level || filters.subject || filters.kind || filters.free || filters.answers || filters.shelf || filters.season);
  // the library's sections while nothing is searched and at most one of class / shelf is chosen
  const browsing = !typed && !filters.subject && !filters.kind && !filters.season && !(filters.level && filters.shelf);

  const change = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setShown(PAGE);
  };
  const toggle = <K extends keyof Filters>(key: K, value: Filters[K]) => change({ [key]: filters[key] === value ? undefined : value } as Partial<Filters>);
  const choose = (next: Partial<Filters>) => {
    change(next);
    document.getElementById('cauta-rezultate')?.scrollIntoView({ block: 'start' });
  };

  // The search lives in the address, so it can be sent to a colleague: ?q=silabe&clasa=I.
  // A little after the last keystroke, not on each one (browsers limit how often the address may change).
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const query = filtersToQuery(filters);
      const url = query ? `/cauta?${query}` : '/cauta';
      if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', url);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters, ready]);

  // Analytics: how much was found and which filters were on. Never the words typed.
  const count = results.length;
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
  const opened = (ev: React.MouseEvent) => {
    const link = (ev.target as HTMLElement).closest('a');
    const card = link?.closest<HTMLElement>('[data-result]');
    const entry = card ? byId.get(card.dataset.result ?? '') : undefined;
    if (!link || !card || !entry) return;
    const how = link.dataset.action ?? link.dataset.cardLink ?? 'generator';
    track('search_open', { kind: entry.kind, source: how, level: (card.dataset.level ?? '').toLowerCase(), subject: entry.subject, free: entry.free });
  };

  const reset = () => {
    setFilters(EMPTY);
    setShown(PAGE);
    input.current?.focus();
  };

  const sections = () => {
    if (filters.level) {
      const level = filters.level;
      return SHELVES.map((s) => (
        <Section key={s.id} id={s.id} title={s.label} list={rank(results.filter((e) => onShelf(e, s.id)), level)} level={level} more={() => choose({ shelf: s.id })} moreLabel={`Toate: ${s.label.toLocaleLowerCase('ro')}`} />
      ));
    }
    const shelf: ShelfId | undefined = filters.shelf;
    const seasonCards = now && !shelf ? seasonList(results, now) : [];
    return (
      <>
        {now && seasonCards.length > 0 && (
          <Section
            id="sezon"
            title={`De sezon: ${now.title}`}
            list={seasonCards}
            classes
            note={
              <Link href={`${SEASON_ROOT}/${now.id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4">
                Toate fișele de sezon <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
            }
            more={() => choose({ season: now.id })}
            moreLabel={`Toate: ${now.title.toLocaleLowerCase('ro')}`}
          />
        )}
        {LIVE_CLASSES.map((c) => {
          const here = results.filter((e) => e.levels.includes(c.id));
          return (
            <Section
              key={c.id}
              id={c.id.toLowerCase()}
              title={c.label}
              list={shelf ? rank(here, c.id) : sampler(here, c.id)}
              level={c.id}
              more={() => choose({ level: c.id })}
              moreLabel={`Toate pentru ${CLASS_AT[c.id] ?? c.label.toLocaleLowerCase('ro')}`}
            />
          );
        })}
      </>
    );
  };

  return (
    <div data-search-ready={ready || undefined}>
      <form role="search" aria-label="Caută în fișe gata făcute" onSubmit={(e) => { e.preventDefault(); input.current?.blur(); }} className="relative max-w-2xl">
        <label htmlFor="cauta-q" className="sr-only">Ce fișă cauți?</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" aria-hidden />
        <input
          ref={input}
          id="cauta-q"
          type="search"
          name="q"
          value={filters.q}
          onChange={(e) => change({ q: e.target.value.slice(0, 80) })}
          placeholder="adunări, silabe, iarna, 1.4…"
          autoComplete="off"
          enterKeyHint="search"
          aria-controls="cauta-rezultate"
          className="h-14 w-full rounded-xl border border-line-strong bg-white pl-12 pr-12 text-lg font-semibold text-ink placeholder:font-normal placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden"
        />
        {filters.q && (
          <button type="button" onClick={() => { change({ q: '' }); input.current?.focus(); }} aria-label="Șterge textul" className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-ink hover:bg-paper">
            <X className="w-5 h-5" aria-hidden />
          </button>
        )}
      </form>

      <div className="mt-5 sm:mt-6 space-y-2.5 sm:space-y-3">
        <ChipRow label="Clasa">
          {LIVE_CLASSES.map((c) => <Chip key={c.id} active={filters.level === c.id} onClick={() => toggle('level', c.id)}>{c.short}</Chip>)}
        </ChipRow>
        <ChipRow label="Materia">
          {SHELVES.map((s) => <Chip key={s.id} active={filters.shelf === s.id} onClick={() => toggle('shelf', s.id)}>{s.label}</Chip>)}
        </ChipRow>
        <ChipRow label="Sezon">
          {seasons.map((s) => <Chip key={s.id} active={filters.season === s.id} onClick={() => toggle('season', s.id as SeasonId)}>{s.title}</Chip>)}
        </ChipRow>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line pb-2">
        <p role="status" aria-live="polite" className="text-base sm:text-lg font-bold text-ink" data-count={count}>
          {count === 0 ? (tools.length ? `Nicio fișă, dar ${tools.length === 1 ? 'o unealtă potrivită' : `${tools.length} unelte potrivite`}` : 'Nicio fișă găsită') : active ? `${fise(count)} ${count === 1 ? 'găsită' : 'găsite'}` : `${totalText.charAt(0).toLocaleUpperCase('ro')}${totalText.slice(1)}`}
        </p>
        <div role="group" aria-label="Arată" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {!OPEN_ACCESS && <Chip active={!!filters.free} onClick={() => toggle('free', true)}>Doar gratuite</Chip>}
          <Chip active={!!filters.answers} onClick={() => toggle('answers', true)}>Cu răspunsuri</Chip>
          {active && (
            <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
              Șterge căutarea și filtrele
            </button>
          )}
        </div>
      </div>

      <div id="cauta-rezultate" className="scroll-mt-20" onClick={opened}>
        {tools.length > 0 && (
          <section aria-labelledby="cauta-unelte" className="mt-5" data-tools>
            <h2 id="cauta-unelte" className="text-sm font-bold uppercase tracking-wide text-slate-600">Unelte</h2>
            <ul className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {tools.map((t) => <ToolCard key={t.id} tool={t} />)}
            </ul>
          </section>
        )}
        {count === 0 && tools.length > 0 ? null : count === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-white p-6 sm:p-8">
            <p className="text-lg font-bold text-ink">Nu am găsit nimic pentru căutarea ta.</p>
            <ul className="mt-2 list-disc pl-5 text-slate-700 space-y-1">
              <li>Încearcă un cuvânt mai scurt sau mai general („adunări” în loc de „adunări cu trecere peste ordin”).</li>
              {(filters.level || filters.subject || filters.kind || filters.free || filters.answers || filters.shelf || filters.season) && <li>Scoate un filtru: poate fișa există la altă clasă, la altă materie sau în varianta completă.</li>}
              <li>Diacriticele nu contează: „scadere” găsește „Scăderi”.</li>
            </ul>
            <p className="mt-4 text-sm font-bold uppercase tracking-wide text-slate-600">Căutări des folosite</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => <Chip key={s} active={false} onClick={() => { setFilters({ q: s }); setShown(PAGE); }}>{s}</Chip>)}
            </div>
            <p className="mt-5 text-slate-700">
              Sau pornește de la programă: <Link href="/programa" className="font-bold text-brand underline decoration-brand/30 underline-offset-2">fișe pe competențe</Link>,{' '}
              <Link href="/fise-de-lucru" className="font-bold text-brand underline decoration-brand/30 underline-offset-2">fișe de lucru pe clase</Link>.
            </p>
          </div>
        ) : browsing ? (
          sections()
        ) : (
          <>
            {filters.season && !typed && (
              <p className="mt-4 text-slate-700">
                Pagina lor, de trimis colegelor:{' '}
                <Link href={`${SEASON_ROOT}/${filters.season}`} className="font-bold text-brand underline decoration-brand/30 underline-offset-2">fișe de sezon: {seasons.find((s) => s.id === filters.season)?.title.toLocaleLowerCase('ro')}</Link>.
              </p>
            )}
            <CardGrid className="mt-5">
              {results.slice(0, shown).map((e) => <LibraryCard key={e.id} entry={e} level={filters.level ? openLevel(e, filters.level) : undefined} classes={!filters.level} />)}
            </CardGrid>
            {count > shown && (
              <div className="mt-8 flex flex-col items-center gap-2">
                <button type="button" onClick={() => setShown((n) => n + PAGE)} className="inline-flex items-center justify-center h-12 px-6 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper">
                  Arată încă {Math.min(PAGE, count - shown)}
                </button>
                <p className="text-sm text-slate-600">{shown} din {count}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
