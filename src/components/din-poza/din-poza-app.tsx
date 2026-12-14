'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Download, ImagePlus, Loader2, RotateCcw, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { DEFAULT_CONFIG, type WorksheetConfig } from '@/types';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { MIX_ITEM, mixParam } from '@/lib/worksheet/mix-sets';
import { chosenTopics, mixMaxOf, oneRange, rowsOf, type MixRow } from '@/lib/worksheet/mix-edit';
import { MixTopicsEditor } from './mix-topics-editor';
import { PageDecorChoice } from '@/components/worksheet/page-decor-choice';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { TestFormatFields, type StoryMode } from './test-format';
import { testTextParam, type TestText } from '@/lib/worksheet/test-text';
import { SheetRowItem } from '@/components/search/sheet-list';
import { displayTitle, type SheetRow } from '@/lib/catalog/sheet-rows';
import { DIN_POZA_API, MAX_PHOTOS, NAME_NOTICE, PHOTO_NOTICE } from '@/lib/din-poza/flag';
import { saveRepro } from '@/lib/din-poza/handoff';
import { reproMissing, type ReproTest } from '@/lib/worksheet/repro-test';
import { shrinkPhoto } from '@/lib/din-poza/shrink';
import type { PhotoError, PhotoResult } from '@/lib/din-poza/handler';

type State =
  | { kind: 'idle' }
  | { kind: 'busy'; step: 'shrink' | 'send' }
  // photos taken, not sent yet: the teacher adds the other pages, then „Fă fișa”
  | { kind: 'ready' }
  | { kind: 'done'; result: PhotoResult }
  | { kind: 'error'; code: PhotoError['code'] | 'open' | 'network'; message: string };

interface Photo {
  blob: Blob;
  url: string;
}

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
export function mixHref(level: ClassId, rows: MixRow[], download: boolean, test?: { story: StoryMode; text?: TestText | null; repro?: boolean }, variant?: number): string {
  const params = new URLSearchParams({ item: `games:${MIX_ITEM}`, clasa: level, mix: mixParam(chosenTopics(rows, mixMaxOf(test ? 'test' : undefined))) });
  // „Test asemănător”: &format=test, &poveste=0 without a story, &text=… the story written for the photo
  if (test) {
    params.set('format', 'test');
    if (test.story === 'none') params.set('poveste', '0');
    if (test.story === 'photo' && test.text) params.set('text', testTextParam(test.text));
    // „Test reprodus”: too long for the address; left in this browser for the generator (handoff.ts)
    if (test.repro) params.set('repro', '1');
  }
  // the photo's own seed: another test from our topics for every photo
  if (variant && variant > 1) params.set('v', String(variant));
  if (download) params.set('descarca', '1');
  return `/generator?${params}`;
}

/**
 * „Fișă recapitulativă” from the photo: the topics found, as a checklist the teacher changes (untick, order, range, letter,
 * class, add a related topic), the sheet drawn live, and the generator's address to download or personalise it.
 */
function MixFromPhoto({ result }: { result: PhotoResult }) {
  const [rows, setRows] = useState<MixRow[]>(() => oneRange(rowsOf(result.topics ?? [], mixMaxOf(result.format)), result.level));
  const [level, setLevel] = useState<ClassId>(() => (CLASSES.some((c) => c.id === result.level) ? (result.level as ClassId) : 'I'));
  // „Test asemănător”: a photographed test opens as a test (the teacher can switch), with the story written for it
  const [format, setFormat] = useState<'test' | 'fisa'>(result.format === 'test' ? 'test' : 'fisa');
  const [photoText, setPhotoText] = useState<TestText | null>(result.testText ?? null);
  const [story, setStory] = useState<StoryMode>(result.testText ? 'photo' : result.format === 'test' && !result.story ? 'none' : 'pool');
  // „Test reprodus”: the photographed test written new and checked; the teacher can take the one from our topics instead
  const repro: ReproTest | null = result.repro ?? null;
  const [useRepro, setUseRepro] = useState(!!repro);
  const reproOn = format === 'test' && useRepro && !!repro;
  const variant = result.variant;
  const max = mixMaxOf(format);
  // the decorative border chosen here or in the generator (kept in the store, so the generator's download has it too)
  const pageDecor = useWorksheetStore((s) => s.config.pageDecor);
  const topics = chosenTopics(rows, max);
  const test = format === 'test' ? { story, text: photoText, repro: reproOn } : undefined;
  const config = useMemo<WorksheetConfig>(() => ({
    ...DEFAULT_CONFIG, category: 'games', selectedItems: [MIX_ITEM], curriculumLevel: level, mixTopics: chosenTopics(rows, max), ...(pageDecor ? { pageDecor } : {}),
    ...(variant > 1 ? { variantSeed: variant } : {}),
    ...(format === 'test' ? { mixFormat: 'test' as const, ...(story === 'none' ? { mixStory: false as const } : {}), ...(story === 'photo' && photoText ? { testText: photoText } : {}), ...(reproOn ? { reproTest: repro! } : {}) } : {}),
  }), [level, rows, format, story, photoText, max, pageDecor, variant, reproOn, repro]);
  if (!rows.length && !reproOn) return null;
  const ready = topics.length > 0 || reproOn;
  // the reproduced test goes to the generator through this browser (too long for an address)
  const handOff = () => {
    if (reproOn) saveRepro(repro!);
  };
  return (
    <section className="mt-6 rounded-2xl border border-line bg-paper/60 p-4 sm:p-5" aria-labelledby="mix-title" data-mix-from-photo>
      <h2 id="mix-title" className="text-lg font-bold text-ink">{reproOn ? 'Test nou, ca cel din poză' : format === 'test' ? 'Test asemănător: aceleași teme, în formatul din poză' : 'Fișă recapitulativă: tot ce exersează pagina'}</h2>
      <p className="mt-1 text-[15px] text-slate-700">
        {reproOn
          ? `Același nivel și aceleași tipuri de cerințe, cu alte numere și situații: ${repro!.items.length} itemi${reproMissing(repro!) ? ` din ${repro!.sourceCount} ai probei (ceilalți nu au ieșit corecți nici refăcuți)` : ''}, ${repro!.optionsCount} variante de răspuns. Calculele le-am verificat; răspunsurile le găsești pe pagina de răspunsuri.`
          : format === 'test' ? 'Întrebări cu răspunsuri A, B, C de încercuit, punctaj și barem, cu numerele și cuvintele noastre.' : 'Câte un exercițiu scurt din fiecare temă, cu numerele și cuvintele noastre. Debifează, mută sau adaugă teme.'}
      </p>
      {format === 'test' && result.reproFallback && (
        <p className="mt-2 text-sm text-slate-600" data-repro-fallback>Nu am reușit să refacem testul din poză, așa că l-am făcut din temele noastre.</p>
      )}
      <div className="mt-4 grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0 space-y-3">
          <TestFormatFields format={format} onFormat={setFormat} story={story} onStory={setStory} photoText={photoText} onPhotoText={setPhotoText} hideStory={reproOn} />
          {format === 'test' && repro && (
            <fieldset className="flex flex-col gap-2 sm:flex-row" data-repro-choice>
              <legend className="mb-1.5 text-[15px] font-bold text-ink">Întrebările</legend>
              {([[true, 'Test nou, ca în poză'], [false, 'Din temele noastre']] as const).map(([on, label]) => (
                <label key={label} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[15px] font-semibold ${useRepro === on ? 'border-brand bg-brand/5 text-ink' : 'border-line-strong bg-white text-slate-700'}`}>
                  <input type="radio" name="repro-choice" className="h-5 w-5 accent-blue-600" checked={useRepro === on} onChange={() => setUseRepro(on)} data-repro-option={on ? 'repro' : 'teme'} />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          <label className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            Clasa
            <select className="min-h-11 rounded-lg border border-line-strong bg-white px-2 text-base text-ink" value={level} onChange={(e) => setLevel(e.target.value as ClassId)} data-mix-class>
              {CLASSES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          {!reproOn && rows.length > 0 && <MixTopicsEditor rows={rows} onRows={setRows} level={level} max={max} />}
          <PageDecorChoice />
        </div>
        <div className="mx-auto w-full max-w-[260px]" data-mix-preview>
          {ready ? <WorksheetPreview config={config} width={260} /> : <p className="rounded-xl bg-white px-3 py-6 text-center text-sm text-slate-600">Bifează cel puțin o temă.</p>}
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href={ready ? mixHref(level, rows, true, test, variant) : '#'}
          prefetch={false}
          onClick={handOff}
          aria-disabled={!ready || undefined}
          data-btn="primary"
          className={`inline-flex min-h-12 items-center justify-center gap-2 px-5 text-base font-bold ${ready ? '' : 'pointer-events-none opacity-60'}`}
          data-mix-download
        >
          <Download className="h-5 w-5 shrink-0" aria-hidden /> {format === 'test' ? 'Descarcă testul' : 'Descarcă fișa'}
        </Link>
        <Link
          href={ready ? mixHref(level, rows, false, test, variant) : '#'}
          prefetch={false}
          onClick={handOff}
          aria-disabled={!ready || undefined}
          className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-5 text-base font-bold text-ink hover:bg-paper ${ready ? '' : 'pointer-events-none opacity-60'}`}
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
  // one to three photos (pages of one lesson → one sheet), shrunk, only in this page's memory
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [round, setRound] = useState(0);
  const status = useRef<HTMLDivElement>(null);
  const kept = useRef<Photo[]>([]);
  kept.current = photos;

  useEffect(() => () => kept.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  useEffect(() => {
    if (state.kind === 'done' || state.kind === 'error') status.current?.focus();
  }, [state.kind]);

  /** All the photos in one request (one model call, one sheet). */
  async function send(list: Photo[]) {
    setState({ kind: 'busy', step: 'send' });
    const form = new FormData();
    list.forEach((p, i) => form.append('poza', p.blob, `poza-${i + 1}.jpg`));
    try {
      const res = await fetch(DIN_POZA_API, { method: 'POST', body: form });
      const data = (await res.json().catch(() => null)) as PhotoResult | PhotoError | null;
      if (data?.ok) {
        setRound((r) => r + 1);
        setState({ kind: 'done', result: data });
      } else setState({ kind: 'error', code: data?.code ?? 'upstream', message: data?.error ?? NETWORK_ERROR });
    } catch {
      setState({ kind: 'error', code: 'network', message: NETWORK_ERROR });
    }
  }

  /** One photo from the camera, or one to three from the gallery: added to the pages, nothing sent until „Fă fișa”. */
  async function choose(files: FileList | null) {
    const picked = Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length);
    if (!picked.length) return;
    setState({ kind: 'busy', step: 'shrink' });
    const added: Photo[] = [];
    for (const file of picked) {
      try {
        const small = await shrinkPhoto(file);
        added.push({ blob: small, url: URL.createObjectURL(small) });
      } catch {
        setState({ kind: 'error', code: 'open', message: OPEN_ERROR });
        added.forEach((p) => URL.revokeObjectURL(p.url));
        return;
      }
    }
    setPhotos([...photos, ...added]);
    setState({ kind: 'ready' });
  }

  /** ✕ on a photo: back to the pages left (none left: back to the start); nothing is sent. */
  function remove(i: number) {
    const gone = photos[i];
    const list = photos.filter((_, k) => k !== i);
    if (gone) URL.revokeObjectURL(gone.url);
    setPhotos(list);
    setState(list.length ? { kind: 'ready' } : { kind: 'idle' });
  }

  function reset() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setState({ kind: 'idle' });
  }

  const busy = state.kind === 'busy';
  const picker = (capture: boolean, label: string, Icon: typeof Camera, primary: boolean, id?: string, many = false) => (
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
        multiple={many && !capture}
        disabled={busy}
        data-photo-input={id ?? (capture ? 'camera' : 'galerie')}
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

      {photos.length === 0 && (
        <>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            {picker(true, 'Fă o poză', Camera, true)}
            {picker(false, 'Alege din galerie', ImagePlus, false, undefined, true)}
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-700" data-name-notice>{NAME_NOTICE}</p>
        </>
      )}

      {photos.length > 0 && (
        <div className="mt-5" data-photo-preview>
          <ul className="flex flex-wrap gap-3" aria-label="Pozele tale">
            {photos.map((p, i) => (
              <li key={p.url} className="relative" data-photo-thumb>
                {/* eslint-disable-next-line @next/next/no-img-element -- the teacher's own photo, in this page's memory only */}
                <img src={p.url} alt={`Poza ${i + 1}, micșorată`} className={`${photos.length > 1 ? 'h-32' : 'max-h-72'} w-auto max-w-full rounded-lg border border-line object-contain`} />
                <button
                  type="button"
                  onClick={() => remove(i)}
                  disabled={busy}
                  className="absolute -right-2 -top-2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-white text-ink shadow-sm hover:bg-paper disabled:opacity-50"
                  aria-label={`Scoate poza ${i + 1}`}
                  data-photo-remove
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-sm text-slate-600">{photos.length > 1 ? `${photos.length} poze: o singură fișă din toate` : 'Poza ta'} (rămân doar pe acest ecran)</p>
          {state.kind !== 'busy' && (
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {state.kind !== 'done' && (
                <button type="button" data-btn="primary" onClick={() => void send(photos)} className="inline-flex min-h-12 items-center justify-center gap-2 px-5 text-base font-bold" data-photo-go>
                  <Search className="h-5 w-5 shrink-0" aria-hidden /> {photos.length > 1 ? `Fă fișa din ${photos.length} poze` : 'Fă fișa'}
                </button>
              )}
              {photos.length < MAX_PHOTOS && picker(true, 'Fă încă o poză', Camera, false, 'camera-inca')}
              {photos.length < MAX_PHOTOS && picker(false, 'Adaugă din galerie', ImagePlus, false, 'adauga', true)}
            </div>
          )}
          {state.kind !== 'busy' && state.kind !== 'done' && photos.length < MAX_PHOTOS && <p className="mt-2 text-sm font-semibold text-slate-700" data-name-notice>{NAME_NOTICE}</p>}
          {state.kind === 'ready' && photos.length < MAX_PHOTOS && (
            <p className="mt-2 text-sm text-slate-600" data-photo-hint>Lecția are mai multe pagini? Fă poze la toate (cel mult {MAX_PHOTOS}), apoi apasă „Fă fișa”.</p>
          )}
        </div>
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
            {photos.length > 0 && (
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

            <MixFromPhoto key={round} result={state.result} />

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
