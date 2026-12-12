'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Download, ImagePlus, Loader2, RotateCcw, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { MIX_ITEM, mixParam } from '@/lib/worksheet/mix-sets';
import { chosenTopics, oneRange, rowsOf, type MixRow } from '@/lib/worksheet/mix-edit';
import { MixTopicsEditor } from './mix-topics-editor';
import { SheetRowItem } from '@/components/search/sheet-list';
import { displayTitle, type SheetRow } from '@/lib/catalog/sheet-rows';
import { DIN_POZA_API, PHOTO_NOTICE } from '@/lib/din-poza/flag';
import { shrinkPhoto } from '@/lib/din-poza/shrink';
import type { PhotoError, PhotoResult } from '@/lib/din-poza/handler';

type State =
  | { kind: 'idle' }
  | { kind: 'busy'; step: 'shrink' | 'send' }
  | { kind: 'done'; result: PhotoResult }
  | { kind: 'error'; code: PhotoError['code'] | 'open' | 'network'; message: string };

const OPEN_ERROR = 'Nu am putut deschide poza. Încearcă o poză JPG sau fă una cu camera.';
const NETWORK_ERROR = 'Nu am putut trimite poza. Verifică internetul și mai încearcă o dată.';

/** One sheet as a row of the library's list (the same „Descarcă” / „Personalizează”). */
const rowOf = (entry: PhotoResult['matches'][number]['entry']): SheetRow => ({ key: entry.id, title: displayTitle(entry.title), members: [{ entry, label: '' }] });

const CLASSES = [
  { id: 'presc', label: 'Grădiniță' },
  { id: 'CP', label: 'Clasa pregătitoare' },
  { id: 'I', label: 'Clasa I' },
  { id: 'II', label: 'Clasa a II-a' },
] as const;
type ClassId = (typeof CLASSES)[number]['id'];

/** The generator's address of the combined sheet (the normal path: Descarcă, Word, Variante pentru clasă, the editor). */
export function mixHref(level: ClassId, rows: MixRow[], download: boolean): string {
  const params = new URLSearchParams({ item: `games:${MIX_ITEM}`, clasa: level, mix: mixParam(chosenTopics(rows)) });
  if (download) params.set('descarca', '1');
  return `/generator?${params}`;
}

/**
 * „Fișă recapitulativă” from the photo: the topics found, as a checklist the teacher changes (untick, order, range, letter,
 * class, add a related topic), the sheet drawn live, and the generator's address to download or personalise it.
 */
function MixFromPhoto({ result }: { result: PhotoResult }) {
  const [rows, setRows] = useState<MixRow[]>(() => oneRange(rowsOf(result.topics ?? []), result.level));
  const [level, setLevel] = useState<ClassId>(() => (CLASSES.some((c) => c.id === result.level) ? (result.level as ClassId) : 'I'));
  const topics = chosenTopics(rows);
  const config = useMemo<WorksheetConfig>(() => ({ ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: level, mixTopics: chosenTopics(rows) }), [level, rows]);
  if (!rows.length) return null;
  return (
    <section className="mt-6 rounded-2xl border border-line bg-paper/60 p-4 sm:p-5" aria-labelledby="mix-title" data-mix-from-photo>
      <h2 id="mix-title" className="text-lg font-bold text-ink">Fișă recapitulativă: tot ce exersează pagina</h2>
      <p className="mt-1 text-[15px] text-slate-700">Câte un exercițiu scurt din fiecare temă, cu numerele și cuvintele noastre. Debifează, mută sau adaugă teme.</p>
      <div className="mt-4 grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-3">
          <label className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            Clasa
            <select className="min-h-11 rounded-lg border border-line-strong bg-white px-2 text-base text-ink" value={level} onChange={(e) => setLevel(e.target.value as ClassId)} data-mix-class>
              {CLASSES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <MixTopicsEditor rows={rows} onRows={setRows} level={level} />
        </div>
        <div className="mx-auto w-full max-w-[260px]" data-mix-preview>
          {topics.length ? <WorksheetPreview config={config} width={260} /> : <p className="rounded-xl bg-white px-3 py-6 text-center text-sm text-slate-600">Bifează cel puțin o temă.</p>}
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href={topics.length ? mixHref(level, rows, true) : '#'}
          prefetch={false}
          aria-disabled={!topics.length || undefined}
          data-btn="primary"
          className={`inline-flex min-h-12 items-center justify-center gap-2 px-5 text-base font-bold ${topics.length ? '' : 'pointer-events-none opacity-60'}`}
          data-mix-download
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden /> Descarcă fișa
        </Link>
        <Link
          href={topics.length ? mixHref(level, rows, false) : '#'}
          prefetch={false}
          aria-disabled={!topics.length || undefined}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-5 text-base font-bold text-ink hover:bg-paper ${topics.length ? '' : 'pointer-events-none opacity-60'}`}
          data-mix-customize
        >
          <SlidersHorizontal className="h-5 w-5 shrink-0" aria-hidden /> Personalizează
        </Link>
      </div>
    </section>
  );
}

/**
 * „Fișă din poză”: the teacher photographs a page, the photo is made small in the browser (shrink.ts), sent once, and
 * the answer lists up to three of our sheets. The photo is kept only in this page's memory, for the small preview.
 */
export function DinPozaApp() {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [preview, setPreview] = useState<string | null>(null);
  const status = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (state.kind === 'done' || state.kind === 'error') status.current?.focus();
  }, [state.kind]);

  async function choose(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setState({ kind: 'busy', step: 'shrink' });
    let small: Blob;
    try {
      small = await shrinkPhoto(file);
    } catch {
      setState({ kind: 'error', code: 'open', message: OPEN_ERROR });
      return;
    }
    setPreview(URL.createObjectURL(small));
    setState({ kind: 'busy', step: 'send' });
    const form = new FormData();
    form.append('poza', small, 'poza.jpg');
    try {
      const res = await fetch(DIN_POZA_API, { method: 'POST', body: form });
      const data = (await res.json().catch(() => null)) as PhotoResult | PhotoError | null;
      if (data?.ok) setState({ kind: 'done', result: data });
      else setState({ kind: 'error', code: data?.code ?? 'upstream', message: data?.error ?? NETWORK_ERROR });
    } catch {
      setState({ kind: 'error', code: 'network', message: NETWORK_ERROR });
    }
  }

  function reset() {
    setPreview(null);
    setState({ kind: 'idle' });
  }

  const busy = state.kind === 'busy';
  const picker = (capture: boolean, label: string, Icon: typeof Camera, primary: boolean) => (
    <label
      data-btn={primary ? 'primary' : undefined}
      aria-disabled={busy || undefined}
      className={`relative inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 px-5 text-base font-bold ${primary ? '' : 'rounded-xl border border-line-strong bg-white text-ink hover:bg-paper'} ${busy ? 'pointer-events-none opacity-60' : ''}`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden /> {label}
      <input
        type="file"
        accept="image/*"
        {...(capture ? { capture: 'environment' as const } : {})}
        disabled={busy}
        data-photo-input={capture ? 'camera' : 'galerie'}
        className="sr-only"
        onChange={(ev) => {
          void choose(ev.currentTarget.files);
          ev.currentTarget.value = '';
        }}
      />
    </label>
  );

  return (
    <div data-din-poza={state.kind}>
      <p role="note" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] leading-snug text-emerald-950" data-photo-notice>
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden />
        <span>{PHOTO_NOTICE}</span>
      </p>

      {state.kind !== 'done' && (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          {picker(true, 'Fă o poză', Camera, true)}
          {picker(false, 'Alege o poză', ImagePlus, false)}
        </div>
      )}

      {preview && (
        <figure className="mt-5" data-photo-preview>
          {/* eslint-disable-next-line @next/next/no-img-element -- the teacher's own photo, in this page's memory only */}
          <img src={preview} alt="Poza ta, micșorată" className="max-h-72 w-auto max-w-full rounded-lg border border-line object-contain" />
          <figcaption className="mt-1 text-sm text-slate-600">Poza ta (rămâne doar pe acest ecran)</figcaption>
        </figure>
      )}

      <div ref={status} tabIndex={-1} aria-live="polite" className="mt-6 outline-none">
        {state.kind === 'busy' && (
          <p className="flex items-center gap-2.5 text-base font-semibold text-ink" data-photo-busy>
            <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden />
            {state.step === 'shrink' ? 'Pregătesc poza…' : 'Mă uit la poză…'}
          </p>
        )}

        {state.kind === 'error' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-950" data-photo-error={state.code}>
            <p className="font-semibold">{state.message}</p>
            {state.code !== 'unconfigured' && state.code !== 'off' && <p className="mt-1">Sau caută fișa în <Link href="/cauta" className="font-bold underline underline-offset-2">bibliotecă</Link>.</p>}
            {preview && (
              <button type="button" onClick={reset} className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-brand" data-photo-again>
                <RotateCcw className="h-5 w-5 shrink-0" aria-hidden /> Încearcă altă poză
              </button>
            )}
          </div>
        )}

        {state.kind === 'done' && (
          <section aria-label="Ce am găsit" data-photo-result>
            <div className="flex items-start gap-3">
              <p className="text-base leading-snug text-ink" data-photo-detected>
                <span className="font-bold">Am văzut:</span> {state.result.detected}
              </p>
            </div>

            <MixFromPhoto result={state.result} />

            {state.result.matches.length ? (
              <>
                <h2 className="mt-6 mb-2 text-lg font-bold text-ink">{(state.result.topics ?? []).length ? 'Fișe întregi pe aceeași temă' : state.result.matches.length === 1 ? 'Fișa potrivită' : 'Fișe potrivite'}</h2>
                <ul className="border-t border-line" data-list>
                  {state.result.matches.map((m) => (
                    <SheetRowItem key={m.entry.id} row={rowOf(m.entry)} level={state.result.level} classes={!state.result.level} />
                  ))}
                </ul>
                {state.result.matches.some((m) => m.reason) && (
                  <ul className="mt-2 space-y-0.5 text-sm text-slate-600" aria-label="De ce le-am ales">
                    {state.result.matches.filter((m) => m.reason).map((m) => (
                      <li key={m.entry.id}><span className="font-semibold">{displayTitle(m.entry.title)}:</span> {m.reason}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="mt-5 rounded-xl bg-paper px-4 py-3 text-[15px] text-ink" data-photo-none>
                N-am găsit în bibliotecă o fișă care să exerseze exact asta. Poate o găsești căutând după temă.
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link href={state.result.searchHref} prefetch={false} data-photo-search className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-5 text-base font-bold text-ink hover:bg-paper">
                <Search className="h-5 w-5 shrink-0" aria-hidden /> Nu e ce căutai? Caută în bibliotecă
              </Link>
              <button type="button" onClick={reset} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold text-brand hover:bg-paper" data-photo-again>
                <RotateCcw className="h-5 w-5 shrink-0" aria-hidden /> Încearcă altă poză
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
