'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Crown, Download, FileText, Minus, Plus, X } from 'lucide-react';
import type { Tier, WorksheetConfig } from '@/types';
import { useToast } from '@/components/ui/toast';
import { downloadErrorMessage } from '@/lib/pdf/errors';
import { track } from '@/lib/analytics';
import { countOf } from '@/components/worksheet/plural';
import {
  CLASS_VARIANTS_DEFAULT, CLASS_VARIANTS_MAX, CLASS_VARIANTS_MIN, classBundleFilename, classBundlePageCount, classBundlePages,
  classVariantLimit, cleanVariantCount, cycleNote, findVariantSheets, type VariantSheet,
} from '@/lib/clasa/class-variants';

interface ClassVariantsDialogProps {
  open: boolean;
  onClose: () => void;
  config: WorksheetConfig;
  tier: Tier;
  /** The sheet has the teacher's edits on it: they are not in the variants (each variant is a new sheet). */
  edited?: boolean;
  /** The free plan asked for more variants than it has: the plan's window (closes this dialog first). */
  onShowPaywall?: () => void;
}

const PRESETS = [4, 10, 20, 25, 30];

/**
 * „Variante pentru clasă”: how many variants (2–30), with or without the answers, then one PDF (or Word file). The
 * distinct sheets are looked for as the dialog opens (lib/clasa/class-variants.ts), so the teacher knows before the
 * download whether the variants repeat; the PDF is drawn page by page with its progress shown.
 */
export function ClassVariantsDialog({ open, onClose, config, tier, edited = false, onShowPaywall }: ClassVariantsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const countId = useId();
  const toast = useToast();
  const limit = classVariantLimit(tier);
  const [count, setCount] = useState(Math.min(CLASS_VARIANTS_DEFAULT, limit));
  const [text, setText] = useState(String(count));
  useEffect(() => setText(String(count)), [count]);
  const [noAnswers, setNoAnswers] = useState(false);
  const [sheets, setSheets] = useState<VariantSheet[] | null>(null);
  const [probe, setProbe] = useState(0);
  const [busy, setBusy] = useState<null | 'pdf' | 'word'>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef({ aborted: false });

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    } else if (!open && d.open) d.close();
  }, [open]);

  // the distinct sheets, looked for once per sheet while the dialog is open (up to the most variants a PDF can have)
  const sheetKey = useMemo(() => `${tier}:${JSON.stringify(config)}`, [config, tier]);
  useEffect(() => {
    if (!open) return;
    const signal = { aborted: false };
    stop.current = signal;
    setSheets(null);
    setProbe(0);
    setError(null);
    findVariantSheets(config, tier, CLASS_VARIANTS_MAX, { signal, onProgress: (p) => setProbe(p.done) })
      .then((found) => {
        if (!signal.aborted) setSheets(found);
      })
      .catch((err) => {
        console.error('variants failed', err);
        if (!signal.aborted) setError('Nu am putut pregăti variantele. Încearcă din nou.');
      });
    return () => {
      signal.aborted = true;
    };
    // the key stands for config and tier
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sheetKey]);

  const closed = () => {
    stop.current.aborted = true;
    setBusy(null);
    setProgress(null);
    onClose();
    returnTo.current?.focus({ preventScroll: true });
  };

  const distinct = sheets?.length ?? 0;
  const hasAnswers = !!sheets?.some((s) => s.answers.length > 0);
  const withAnswers = hasAnswers && !noAnswers;
  const note = sheets ? cycleNote(distinct, count) : null;
  const pageCount = sheets && distinct ? classBundlePageCount(sheets, count, withAnswers) : 0;
  const single = sheets !== null && distinct <= 1;

  const set = (n: number) => {
    const next = cleanVariantCount(n);
    if (next > limit) {
      setCount(limit);
      if (onShowPaywall) {
        ref.current?.close();
        onShowPaywall();
      }
      return;
    }
    setCount(next);
  };

  const download = async (format: 'pdf' | 'word') => {
    if (!sheets || !distinct || busy) return;
    const n = Math.min(count, limit);
    const pages = classBundlePages(sheets, n, withAnswers);
    // „fără răspunsuri” in the name only when the teacher left them out (a sheet without answers is not „without”)
    const filename = classBundleFilename(n, !(hasAnswers && noAnswers));
    const signal = { aborted: false };
    stop.current = signal;
    setBusy(format);
    setError(null);
    setProgress({ done: 0, total: pages.length });
    try {
      const mod = await import('@/lib/clasa/class-pdf');
      track('class_variants_download', { category: config.category, count: n, pages: pages.length, answers: withAnswers, format });
      if (format === 'word') {
        await mod.downloadClassDocx(pages, filename);
        toast(`Gata: ${countOf(n, 'variantă', 'variante')} în Word.`);
      } else {
        const done = await mod.downloadClassPdf(pages, filename, { signal, onProgress: setProgress });
        if (done) toast(`Gata: ${countOf(n, 'variantă', 'variante')}, ${countOf(pages.length, 'pagină', 'pagini')}.`);
      }
    } catch (err) {
      console.error('class variants PDF failed', err);
      const message = downloadErrorMessage(err, format === 'word' ? 'word' : 'pdf');
      setError(message);
      toast(message, { error: true });
    } finally {
      if (stop.current === signal) {
        setBusy(null);
        setProgress(null);
      }
    }
  };

  const stepButton = 'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-white text-ink hover:bg-paper disabled:opacity-40';

  return (
    <dialog
      ref={ref}
      onClose={closed}
      aria-labelledby={titleId}
      data-testid="class-variants"
      className="m-auto max-h-[calc(100dvh-1rem)] w-[min(34rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60"
    >
      {open && (
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-bold leading-snug">Variante pentru clasă</h2>
              <p className="mt-1 text-sm text-slate-700">
                Aceeași fișă, cu alte imagini, cuvinte sau numere pentru fiecare copil. Un singur PDF: variantele una după alta{hasAnswers ? ', apoi răspunsurile' : ''}.
              </p>
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Închide" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-white hover:bg-paper">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div className="space-y-2">
            <label htmlFor={countId} className="block text-sm font-bold">Câte variante?</label>
            <div className="flex items-center gap-2">
              <button type="button" className={stepButton} onClick={() => set(count - 1)} disabled={count <= CLASS_VARIANTS_MIN || busy !== null} aria-label="Mai puține variante">
                <Minus className="h-5 w-5" aria-hidden />
              </button>
              <input
                id={countId}
                type="number"
                inputMode="numeric"
                min={CLASS_VARIANTS_MIN}
                max={CLASS_VARIANTS_MAX}
                value={text}
                disabled={busy !== null}
                data-testid="class-variants-count"
                onChange={(e) => {
                  setText(e.target.value);
                  const v = Number(e.target.value);
                  if (Number.isInteger(v) && v >= CLASS_VARIANTS_MIN && v <= CLASS_VARIANTS_MAX) set(v);
                }}
                onBlur={() => setText(String(count))}
                className="h-12 w-20 rounded-xl border border-line-strong text-center text-lg font-bold tabular-nums"
              />
              <button type="button" className={stepButton} onClick={() => set(count + 1)} disabled={count >= CLASS_VARIANTS_MAX || busy !== null} aria-label="Mai multe variante">
                <Plus className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alegeri rapide">
              {PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => set(n)}
                  disabled={busy !== null}
                  aria-pressed={count === n}
                  className={`inline-flex min-h-11 items-center gap-1 rounded-full border px-3.5 text-sm font-semibold ${count === n ? 'border-brand bg-brand text-white' : 'border-line-strong bg-white text-ink hover:bg-paper'}`}
                >
                  {n}
                  {n > limit && <Crown className="h-3.5 w-3.5" aria-label="plan complet" />}
                </button>
              ))}
            </div>
            {limit < CLASS_VARIANTS_MAX && (
              <p className="text-xs text-slate-600" data-testid="class-variants-limit">
                În planul gratuit: până la {limit} variante. Pentru toată clasa (până la {CLASS_VARIANTS_MAX}): planul complet.
              </p>
            )}
          </div>

          <div aria-live="polite" className="space-y-1 text-sm" data-testid="class-variants-status">
            {!sheets && !error && <p className="text-slate-600">Caut variantele fișei… {probe > 0 && `(${probe})`}</p>}
            {single && <p className="font-semibold text-amber-800">Fișa nu are alte variante: toate copiile ar fi la fel.</p>}
            {note && !single && <p className="rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-900" data-testid="class-variants-cycle">{note}</p>}
            {sheets && !single && distinct > 0 && (
              <p className="text-slate-700" data-testid="class-variants-summary">
                PDF: {countOf(count, 'variantă', 'variante')}, {countOf(pageCount, 'pagină', 'pagini')}. Colțul de sus al fiecărei pagini scrie „Varianta 1”, „Varianta 2”…
              </p>
            )}
            {edited && <p className="text-slate-600">Modificările făcute pe fișă nu intră în variante: fiecare variantă e o fișă nouă.</p>}
          </div>

          {hasAnswers && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
              <input type="checkbox" checked={noAnswers} onChange={(e) => setNoAnswers(e.target.checked)} disabled={busy !== null} className="h-5 w-5 accent-brand" data-testid="class-variants-no-answers" />
              Fără răspunsuri
            </label>
          )}

          {progress && (
            <div className="space-y-1">
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Se pregătește PDF-ul" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
                <div className="h-full rounded-full bg-brand" style={{ width: `${progress.total ? (100 * progress.done) / progress.total : 0}%` }} />
              </div>
              <p className="text-xs text-slate-600" data-testid="class-variants-progress">
                {busy === 'word' ? 'Se pregătește fișierul Word…' : `Se pregătește pagina ${progress.done} din ${progress.total}…`}
              </p>
            </div>
          )}
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              data-btn="primary"
              onClick={() => void download('pdf')}
              disabled={!sheets || single || busy !== null}
              data-testid="class-variants-pdf"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-base disabled:opacity-50"
            >
              <Download className="h-5 w-5" aria-hidden />
              {busy === 'pdf' ? 'Se pregătește…' : 'Descarcă PDF'}
            </button>
            <button
              type="button"
              onClick={() => void download('word')}
              disabled={!sheets || single || busy !== null}
              data-testid="class-variants-word"
              title="Aceleași pagini în Word: textul se poate schimba, desenele rămân imagini"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-5 font-semibold text-ink hover:bg-paper disabled:opacity-50"
            >
              <FileText className="h-5 w-5" aria-hidden />
              {busy === 'word' ? 'Se pregătește…' : 'Word'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
