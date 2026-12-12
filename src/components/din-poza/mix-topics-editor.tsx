'use client';

import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { MIX_LETTERS, MIX_MAX, MIX_RANGES, MIX_SUBJECT_LABEL, MIX_TYPES, isMathMix, mixTopicLabel, relatedMixTypes, type MixType } from '@/lib/worksheet/mix-sets';
import { addRow, chosenTopics, commonLetter, commonRange, moveRow, toggleRow, withLetter, withRange, type MixRow } from '@/lib/worksheet/mix-edit';

/**
 * The checklist of „Fișă recapitulativă”: one row per topic (ticked: on the sheet), ↑ ↓ to change the order, the range of
 * the numbers for every mathematics topic, the letter, and a short list of related topics to add. Used on /din-poza and in
 * the generator (mix-fields.tsx). Controlled: the rows come in and go out.
 */
export function MixTopicsEditor({ rows, onRows, level, compact = false, max = MIX_MAX }: { rows: MixRow[]; onRows: (rows: MixRow[]) => void; level?: string; compact?: boolean; max?: number }) {
  const id = useId();
  const range = commonRange(rows, level);
  const letter = commonLetter(rows);
  const math = rows.some((r) => isMathMix(r.topic.t));
  const letters = rows.some((r) => MIX_TYPES[r.topic.t].letter);
  const related = relatedMixTypes(rows.map((r) => r.topic));
  const [adding, setAdding] = useState<MixType | ''>('');
  const full = chosenTopics(rows, max).length >= max;
  const select = 'min-h-11 rounded-lg border border-line-strong bg-white px-2 text-base text-ink';

  return (
    <div className="min-w-0 space-y-3" data-mix-editor>
      {(math || letters) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {math && (
            <label className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              Numerele până la
              <select className={select} value={range} onChange={(e) => onRows(withRange(rows, Number(e.target.value)))} data-mix-range>
                {MIX_RANGES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
          )}
          {letters && (
            <label className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              Litera
              <select className={select} value={letter ?? ''} onChange={(e) => onRows(withLetter(rows, e.target.value))} data-mix-letter>
                {!letter && <option value="">—</option>}
                {MIX_LETTERS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      <ul className="divide-y divide-line rounded-xl border border-line bg-white" aria-label="Temele fișei" data-mix-topics>
        {rows.map((row, i) => (
          <li key={`${row.topic.t}.${row.topic.range ?? ''}.${row.topic.letter ?? ''}`} className="flex min-w-0 items-center gap-1 px-2 py-1.5 sm:gap-2 sm:px-3" data-mix-topic={row.topic.t} data-on={row.on ? '1' : '0'}>
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-[15px] text-ink">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-blue-600" checked={row.on} disabled={!row.on && full} onChange={() => onRows(toggleRow(rows, i))} />
              <span className={row.on ? 'font-semibold' : 'text-slate-500 line-through'}>{mixTopicLabel(row.topic)}</span>
            </label>
            <button type="button" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-paper disabled:opacity-30" disabled={i === 0} onClick={() => onRows(moveRow(rows, i, -1))} aria-label={`Mută mai sus: ${mixTopicLabel(row.topic)}`} data-mix-up>
              <ArrowUp className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-paper disabled:opacity-30" disabled={i === rows.length - 1} onClick={() => onRows(moveRow(rows, i, 1))} aria-label={`Mută mai jos: ${mixTopicLabel(row.topic)}`} data-mix-down>
              <ArrowDown className="h-5 w-5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      {related.length > 0 && (
        <div className={`flex flex-col gap-2 ${compact ? '' : 'sm:flex-row sm:items-center'}`}>
          <label htmlFor={`${id}-add`} className="whitespace-nowrap text-[15px] font-semibold text-ink">Adaugă o temă</label>
          <div className="flex min-w-0 flex-1 gap-2">
            <select id={`${id}-add`} className={`${select} min-w-0 flex-1`} value={adding} onChange={(e) => setAdding(e.target.value as MixType | '')} data-mix-add-type>
              <option value="">Alege…</option>
              {(['mate', 'clr', 'mem'] as const).map((sub) => {
                const ofSub = related.filter((t) => MIX_TYPES[t].subject === sub);
                return ofSub.length ? (
                  <optgroup key={sub} label={MIX_SUBJECT_LABEL[sub]}>
                    {ofSub.map((t) => (
                      <option key={t} value={t}>{MIX_TYPES[t].label}</option>
                    ))}
                  </optgroup>
                ) : null;
              })}
            </select>
            <button
              type="button"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-3 font-bold text-ink hover:bg-paper disabled:opacity-50"
              disabled={!adding || full}
              onClick={() => {
                if (!adding) return;
                onRows(addRow(rows, adding, range, letter));
                setAdding('');
              }}
              data-mix-add
            >
              <Plus className="h-5 w-5" aria-hidden /> Adaugă
            </button>
          </div>
        </div>
      )}
      {full && <p className="text-sm text-slate-600">{max > MIX_MAX ? 'Un test' : 'O fișă'} are cel mult {max} teme.</p>}
    </div>
  );
}
