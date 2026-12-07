'use client';

import { useState } from 'react';
import { clsx } from 'clsx';

/**
 * The options the adult sets before a round: the letters to trace, the speed of the falling letters.
 * Plain characters only (no glyph engine here), so the game pages stay light until a round starts.
 */

type Opts = Record<string, unknown>;

const UPPER = 'A Ă Â B C D E F G H I Î J K L M N O P Q R S Ș T Ț U V W X Y Z'.split(' ');
const LOWER = UPPER.map((c) => c.toLowerCase());
const DIGITS = '0 1 2 3 4 5 6 7 8 9'.split(' ');
const MAX_LETTERS = 8;

const TABS = [
  { id: 'mari', label: 'Litere mari', chars: UPPER },
  { id: 'mici', label: 'Litere mici', chars: LOWER },
  { id: 'cifre', label: 'Cifre', chars: DIGITS },
] as const;

export function TraceOptions({ options, onChange }: { options: Opts; onChange: (o: Opts) => void }) {
  const chosen = Array.isArray(options.letters) ? (options.letters as string[]) : ['A'];
  const first = chosen[0] ?? 'A';
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>(DIGITS.includes(first) ? 'cifre' : LOWER.includes(first) ? 'mici' : 'mari');
  const chars = TABS.find((t) => t.id === tab)!.chars;
  const toggle = (c: string) => {
    const has = chosen.includes(c);
    const next = has ? chosen.filter((x) => x !== c) : chosen.length >= MAX_LETTERS ? chosen : [...chosen, c];
    onChange({ ...options, letters: next.length ? next : [c] });
  };
  return (
    <fieldset className="mt-6">
      <legend className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">Ce trasăm</legend>
      <p className="mt-1 text-sm text-slate-600">
        Alege una sau mai multe (până la {MAX_LETTERS}). O rundă are 5 litere: cele alese, pe rând. Acum: <strong className="text-ink">{chosen.join(' ')}</strong>
      </p>
      <div className="mt-3 flex gap-1 rounded-2xl bg-paper p-1" role="group" aria-label="Ce fel de semne">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={clsx('min-h-11 flex-1 rounded-xl px-2 text-[15px] font-semibold', tab === t.id ? 'bg-white text-brand shadow-sm' : 'text-slate-600 hover:text-ink')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-6 gap-1.5 min-[420px]:grid-cols-8 sm:grid-cols-10" data-letter-chooser>
        {chars.map((c) => {
          const on = chosen.includes(c);
          return (
            <button
              key={c}
              type="button"
              aria-pressed={on}
              aria-label={DIGITS.includes(c) ? `cifra ${c}` : `litera ${c}`}
              onClick={() => toggle(c)}
              className={clsx(
                'flex aspect-square min-h-[44px] items-center justify-center rounded-xl border-2 text-[22px] font-bold',
                on ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-line-strong',
              )}
            >
              {c}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export const SPEEDS = [
  { value: 0.7, label: 'Foarte încet' },
  { value: 1, label: 'Încet' },
  { value: 1.35, label: 'Puțin mai repede' },
];

export function VowelOptions({ options, onChange }: { options: Opts; onChange: (o: Opts) => void }) {
  const speed = typeof options.speed === 'number' ? options.speed : 1;
  const still = options.still === true;
  return (
    <>
      <fieldset className="mt-6">
        <legend className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">Literele</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
            { v: false, label: 'Coboară încet', text: 'Le atinge în timp ce coboară' },
            { v: true, label: 'Stau pe loc', text: 'Toate deodată, fără mișcare' },
          ].map((o) => (
            <button
              key={String(o.v)}
              type="button"
              aria-pressed={still === o.v}
              onClick={() => onChange({ ...options, still: o.v })}
              className={clsx('flex min-h-[64px] flex-col justify-center rounded-2xl border-2 px-4 py-2 text-left', still === o.v ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-line-strong')}
            >
              <span className="text-[15px] font-bold text-ink">{o.label}</span>
              <span className="text-sm text-slate-600">{o.text}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {!still && (
        <fieldset className="mt-5">
          <legend className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">Viteza</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SPEEDS.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={speed === s.value}
                onClick={() => onChange({ ...options, speed: s.value })}
                className={clsx('min-h-11 rounded-xl border-2 px-4 text-[15px] font-semibold', speed === s.value ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white text-ink hover:border-line-strong')}
              >
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}

/** „Scrie cuvântul”: the word in small or capital letters (clasa pregătitoare often starts with capitals). */
export function SpellOptions({ options, onChange }: { options: Opts; onChange: (o: Opts) => void }) {
  const capitals = options.capitals === true;
  return (
    <fieldset className="mt-6">
      <legend className="text-sm font-bold uppercase tracking-[0.08em] text-slate-600">Literele</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[
          { v: false, label: 'Litere mici', sample: 'casă' },
          { v: true, label: 'Litere mari', sample: 'CASĂ' },
        ].map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={capitals === o.v}
            onClick={() => onChange({ ...options, capitals: o.v })}
            className={clsx('flex min-h-[64px] flex-col justify-center rounded-2xl border-2 px-4 py-2 text-left', capitals === o.v ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-line-strong')}
          >
            <span className="text-[15px] font-bold text-ink">{o.label}</span>
            <span className="text-sm text-slate-600">{o.sample}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
