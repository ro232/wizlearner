'use client';

import { useMemo } from 'react';
import { Shuffle } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { hasVariants, variantOf } from '@/lib/worksheet/variant';
import { traceVariantNote } from '@/lib/worksheet/trace-variant-items';
import { traceSheetVaries } from '@/lib/worksheet/trace-variant-check';

/**
 * „Altă variantă”: the games on the sheet drawn again from their pools (other pictures, numbers, another
 * maze …), as „Alte exerciții” does for math. Offered only when the sheet has other variants: the button
 * sits in step 3 („Descarcă”), with the other things done to the finished sheet, and its note under them.
 */
export function useVariant(): { variant: number; note: string } | null {
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  // „Lecția literei”: another variant traces the next words of the lesson's list
  const lessonWords = config.category === 'letters' && config.lesson ? config.lesson.words?.length ?? 0 : 0;
  const lesson = lessonWords > 0 && !!config.lesson && config.lesson.counts.words > 0 && lessonWords > config.lesson.counts.words;
  // „Test scurt”: other letters around, other pictures, syllables and words
  const test = config.category === 'letters' && config.lesson?.test === true && config.selectedItems.length > 0;
  // the tracing sheets: other words and rows of the same letters, digits, shapes, elements (trace-variants.ts). Only when
  // the sheet as it is set has another variant: letters with one row each and no picture beside them have none
  const traced = useMemo(() => traceSheetVaries(config, tier), [config, tier]);
  if (config.category !== 'games' && !lesson && !test && !traced) return null;
  const varying = lesson || test || traced ? 1 : config.selectedItems.filter(hasVariants).length;
  if (!varying) return null;
  const variant = variantOf(config);
  const all = varying === config.selectedItems.length;
  // „Test de antrenament EN II”: the free plan prints the first variant of each test (en2-pages.ts en2VariantFor)
  const en2 = config.category === 'games' && config.selectedItems.some((i) => i.startsWith('en2:'));
  const en2Free = en2 && tier === 'free';
  const note = traced
    ? traceVariantNote(config)
    : en2Free
      ? 'testele EN II rămân la varianta 1 în planul gratuit; alte variante sunt în planul complet.'
      : en2 && all
        ? 'aceleași tipuri de itemi, alt text, alte numere și alt barem.'
        : test
          ? 'aceeași literă, alte litere în grilă, alte imagini, silabe și cuvinte.'
          : lesson
            ? 'aceeași lecție, alte cuvinte din listă.'
            : all
              ? 'aceleași jocuri, alte imagini și numere.'
              : 'se schimbă jocurile cu mai multe variante; textele rămân.';
  return { variant, note };
}

/** The button alone (nothing when the sheet has one variant only). */
export function VariantButton({ className = '' }: { className?: string }) {
  const info = useVariant();
  const newVariant = useWorksheetStore((s) => s.newVariant);
  if (!info) return null;
  return (
    <button type="button" onClick={() => newVariant()} data-variant-button
      aria-label={`Altă variantă a fișei (acum: varianta ${info.variant})`}
      title="Aceeași fișă, cu alte imagini, cuvinte sau numere"
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${className}`}>
      <Shuffle className="h-5 w-5 shrink-0" aria-hidden /> Altă variantă
    </button>
  );
}

/** Which variant the sheet is at and what another one changes; „Prima variantă” goes back. */
export function VariantNote({ className = '' }: { className?: string }) {
  const info = useVariant();
  const newVariant = useWorksheetStore((s) => s.newVariant);
  if (!info) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs text-slate-600 ${className}`} data-variant>
      <span aria-live="polite" data-variant-note>
        Varianta {info.variant}: {info.note}
      </span>
      {info.variant > 1 && (
        <button type="button" onClick={() => newVariant(true)} className="-my-2 min-h-11 px-1 font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900">
          Prima variantă
        </button>
      )}
    </p>
  );
}
