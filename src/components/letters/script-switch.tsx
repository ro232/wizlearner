'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { AnimationScript } from '@/lib/glyphs/animation';

/**
 * „De tipar” / „De mână”: which letters /cum-se-scrie and the letter panel of /saptamana show.
 * Handwriting comes from the handwriting data of the sheets (glyphs/cursive.ts); its animations are
 * pending the owner's review (no notice on the page, his decision).
 */

/** In the address: /cum-se-scrie?scris=mana (print is the default and needs nothing). */
export const SCRIS_PARAM = 'scris';
const STORAGE_KEY = 'liniatura-cum-se-scrie-scris';

const OPTIONS: { v: AnimationScript; label: string }[] = [
  { v: 'print', label: 'De tipar' },
  { v: 'cursive', label: 'De mână' },
];

export function ScriptToggle({ value, onChange, className = '' }: { value: AnimationScript; onChange: (v: AnimationScript) => void; className?: string }) {
  return (
    <div role="group" aria-label="Literele" className={`inline-flex rounded-xl border border-line-strong bg-white p-1 ${className}`} data-script-toggle>
      {OPTIONS.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={`min-h-11 min-w-[104px] rounded-lg px-4 text-base font-bold ${o.v === 'cursive' ? 'italic' : ''} ${value === o.v ? 'bg-brand text-white' : 'text-ink hover:bg-paper'}`}
          data-script-option={o.v}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function fromParam(v: string | null): AnimationScript | null {
  return v === 'mana' ? 'cursive' : v === 'tipar' ? 'print' : null;
}

function readSaved(): AnimationScript | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === 'cursive' || v === 'print' ? v : null;
  } catch {
    return null;
  }
}

function writeSaved(v: AnimationScript) {
  try {
    window.localStorage.setItem(STORAGE_KEY, v);
  } catch {
    // a private window: the choice simply is not remembered
  }
}

/**
 * The letters of /cum-se-scrie in one script or the other. Both grids come rendered from the server
 * (the page stays static and both are in its HTML); this only shows one of them. The choice is in the
 * address (?scris=mana, so it can be shared) and remembered on this device; the address wins.
 */
export function ScriptChoice({ print, cursive, intro }: { print: ReactNode; cursive: ReactNode; intro?: ReactNode }) {
  const [script, setScript] = useState<AnimationScript>('print');

  useEffect(() => {
    let fromUrl: AnimationScript | null = null;
    try {
      fromUrl = fromParam(new URLSearchParams(window.location.search).get(SCRIS_PARAM));
    } catch {
      fromUrl = null;
    }
    const v = fromUrl ?? readSaved();
    if (v) setScript(v);
  }, []);

  const choose = (v: AnimationScript) => {
    setScript(v);
    writeSaved(v);
    try {
      const url = new URL(window.location.href);
      if (v === 'cursive') url.searchParams.set(SCRIS_PARAM, 'mana');
      else url.searchParams.delete(SCRIS_PARAM);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch {
      // no history API: the switch still works on the page
    }
  };

  return (
    <div data-script-choice={script}>
      <div className="flex flex-wrap items-center gap-3">
        <ScriptToggle value={script} onChange={choose} />
        {intro}
      </div>
      <div hidden={script !== 'print'} data-script-panel="print">
        {print}
      </div>
      <div hidden={script !== 'cursive'} data-script-panel="cursive">
        {cursive}
      </div>
    </div>
  );
}
