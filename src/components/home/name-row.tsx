'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Download, Loader2 } from 'lucide-react';
import { useTypedBeforeHydration } from '@/hooks/use-typed-before-hydration';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { namePrefillHref, PREFILL_MAX } from '@/lib/name-prefill';
import { SAMPLE_NAME } from './demo-samples';

/**
 * Variant „b” of the home page: one slim row above the tiles, the name and the download button,
 * on one line from `sm` up. The sheet itself is not shown until a name is typed; then a strip with
 * its top (the title and the first rows, the very canvas of the demo) opens under the row.
 *
 * Light like the demo: the sheet engine, the PDF code and analytics are in ./demo-engine, loaded
 * only when the row is touched or once the page is idle with the row on screen.
 * `data-ready` is set once the engine is there.
 */
type Engine = typeof import('./demo-engine');

const DEBOUNCE_MS = 250;
/** Drawing width of the strip's sheet (CSS px); the canvas then fills the strip's width. */
const STRIP_W = 520;

export function NameRow() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  useTypedBeforeHydration(fieldRef, setName);
  const shown = useDebouncedValue(name.trim(), DEBOUNCE_MS);
  const [nudge, setNudge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const [engine, setEngine] = useState<Engine | null>(null);
  const loading = useRef<Promise<Engine> | null>(null);
  const load = useCallback((): Promise<Engine> => {
    loading.current ??= import('./demo-engine').then(
      (m) => {
        setEngine(m);
        return m;
      },
      (err) => {
        loading.current = null;
        throw err;
      },
    );
    return loading.current;
  }, []);
  const warmUp = useCallback(() => void load().catch(() => undefined), [load]);
  // a name typed before the page's scripts ran: load it now
  useEffect(() => {
    if (fieldRef.current?.value) warmUp();
  }, [warmUp]);

  // on screen and the page idle: load it, so the strip is drawn as soon as a letter is typed
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return warmUp();
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(warmUp, { timeout: 3000 });
      else timer = setTimeout(warmUp, 1500);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [warmUp]);

  const typedOnce = useRef(false);
  const onType = (value: string) => {
    setName(value);
    setNudge(false);
    setDone(null);
    if (!value.trim() || typedOnce.current) return;
    typedOnce.current = true;
    void load().then((e) => e.track('demo_typed', { mode: 'copil' }), () => undefined);
  };

  const download = async (ev?: FormEvent) => {
    ev?.preventDefault();
    const n = name.trim();
    if (!n) {
      setNudge(true);
      fieldRef.current?.focus();
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const e = await load();
      await e.downloadName(n);
      e.track('demo_download', { mode: 'copil', count: 1 });
      setDone(`Fișa cu numele ${n} e descărcată.`);
    } catch {
      setError('Nu s-a putut pregăti fișa. Verifică internetul și încearcă din nou.');
    } finally {
      setBusy(false);
    }
  };

  const NamePreview = engine?.NamePreview;
  const open = !!shown;

  return (
    <div ref={rootRef} data-name-row data-ready={engine ? '' : undefined} onFocusCapture={warmUp} onPointerEnter={warmUp} onPointerDown={warmUp}>
      <form onSubmit={download} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 gap-y-2 sm:flex sm:items-center sm:gap-3 sm:rounded-[18px] sm:border sm:border-line sm:bg-paper sm:p-2 sm:pl-5">
        <label htmlFor="rand-nume" className="col-span-2 text-[15px] font-semibold text-ink sm:shrink-0 sm:text-base">
          Scrie numele copilului
        </label>
        <input
          ref={fieldRef}
          id="rand-nume"
          value={name}
          onChange={(e) => onType(e.target.value)}
          placeholder={`ex. ${SAMPLE_NAME}`}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={PREFILL_MAX}
          aria-describedby="rand-nume-stare"
          className="h-12 w-full min-w-0 rounded-xl border border-line-strong bg-white px-4 text-lg text-ink placeholder:text-slate-400 focus:outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand sm:flex-1 lg:w-[340px] lg:flex-none"
        />
        <button
          type="submit"
          disabled={busy}
          data-name-row-download
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-brand px-4 text-base font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 sm:px-6"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />}
          {busy ? 'Se pregătește…' : 'Descarcă fișa'}
        </button>
        <p aria-hidden className="hidden min-w-0 flex-1 pr-4 text-right text-[15px] leading-snug text-slate-600 lg:block">Fișa apare pe loc, pe măsură ce scrii.</p>
      </form>
      <p id="rand-nume-stare" aria-live="polite" className={`text-sm ${nudge || error ? 'mt-2 font-semibold text-red-700' : done ? 'mt-2 text-slate-600' : 'sr-only'}`}>
        {nudge ? 'Scrie întâi numele copilului.' : error ?? done ?? 'Fișa apare pe loc, pe măsură ce scrii.'}
      </p>

      {open && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-5" data-name-strip>
          <div className="desk relative h-[132px] overflow-hidden rounded-[14px] border border-line px-3 pt-3 sm:h-[150px] sm:w-[440px] sm:shrink-0 sm:px-5 sm:pt-4">
            <div role="img" aria-label={`Fișa cu numele ${shown}, de trasat`} className="mx-auto w-full max-w-[400px] overflow-hidden rounded-t-[3px] bg-white shadow-lg">
              {NamePreview ? <NamePreview name={shown} width={STRIP_W} /> : <div className="aspect-[210/297]" />}
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-paper to-paper/0" />
          </div>
          <div className="flex flex-col gap-0.5 pb-1">
            <p className="hidden text-sm text-slate-600 sm:block">Pagina 1, așa cum iese la imprimantă.</p>
            <Link href={namePrefillHref(name)} prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 self-start text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline">
              Mai multe opțiuni <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
