'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { howToPath, howToSlugFor } from '@/lib/letters/slugs';
import type { AnimationScript } from '@/lib/glyphs/animation';
import { ScriptToggle } from './script-switch';

// the glyphs and the animation load only when a letter is opened
const LetterAnimation = dynamic(() => import('./letter-animation').then((m) => m.LetterAnimation), {
  ssr: false,
  loading: () => <div className="h-[244px]" aria-hidden />,
});

/**
 * A small panel with the animation of a letter (capital and small letter): /saptamana opens it from
 * the big letter cards. A native <dialog> (focus, Esc and the backdrop come with it); a tap outside
 * the panel closes it too. „De tipar / De mână” switches the script (print by default for every class;
 * handwriting from the handwriting data of the sheets, pending the owner's review).
 */
export function LetterDialog({ letter, onClose }: { letter: string | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [script, setScript] = useState<AnimationScript>('print');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (letter && !d.open) {
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    } else if (!letter && d.open) d.close();
  }, [letter]);

  const upper = letter ? letter.toLocaleUpperCase('ro') : '';
  const lower = letter ? letter.toLocaleLowerCase('ro') : '';
  const slug = letter ? howToSlugFor(letter) : undefined;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-labelledby="litera-dialog-titlu"
      className="w-[calc(100%-32px)] max-w-[560px] rounded-2xl border border-line bg-white p-0 text-ink shadow-xl backdrop:bg-ink/40"
      data-letter-dialog
    >
      {letter && (
        <div className="p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="litera-dialog-titlu" className="text-xl sm:text-2xl font-bold">
              Cum se scrie litera {upper}
            </h2>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong hover:bg-paper"
              aria-label="Închide"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <ScriptToggle value={script} onChange={setScript} className="mt-3" />
          <div className="mt-3 rounded-xl bg-paper px-2 py-4">
            <LetterAnimation key={script} char={[upper, lower]} script={script} height={200} />
          </div>
          {slug && (
            <Link href={script === 'cursive' ? `${howToPath(slug)}#de-mana` : howToPath(slug)} prefetch={false} className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-brand hover:underline">
              Pagina literei {upper}, cu fișa ei <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </dialog>
  );
}
