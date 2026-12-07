'use client';

import { useEffect, useId, useState } from 'react';
import { FileText, Images, Wand2, Eraser } from 'lucide-react';
import type { LiteracyOptions } from '@/types';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { CLOZE_EXAMPLES, CLOZE_EVERY, MAX_CLOZE_TEXT, autoBracket, cleanClozeText, clozeSettings, litPictures, parseCloze, stripBrackets } from '@/lib/worksheet/lit-cloze';
import { LIT_LEVELS } from '@/lib/worksheet/lit-sets';
import { countOf } from './plural';

/**
 * The options of the literacy sheets (worksheet/lit-*.ts), in „Jocuri” under the picker, shown only when one of them is
 * chosen: for „Completează textul” the bank, the first letter and the writing rows, and — with „Textul meu” — the box
 * for the teacher's text (the words to fill in between [square brackets], „Alege automat”, four ready texts to start
 * from); for „Lipește silabele” the pictures. The text is kept with the sheet (this browser, a saved sheet); saving
 * takes the child's name out of it (saved.ts).
 */

const LEVEL_NAME = { CP: 'clasa pregătitoare', I: 'clasa I', II: 'clasa a II-a' } as const;
const cuvinte = (n: number) => countOf(n, 'cuvânt', 'cuvinte');

function patchLiteracy(patch: Partial<LiteracyOptions>) {
  useWorksheetStore.setState((s) => {
    const merged: Record<string, unknown> = { ...s.config.literacy, ...patch };
    for (const k of Object.keys(merged)) if (merged[k] === undefined || merged[k] === '') delete merged[k];
    const config = { ...s.config };
    if (Object.keys(merged).length) config.literacy = merged as LiteracyOptions;
    else delete config.literacy;
    return { config };
  });
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[2.5rem] cursor-pointer items-center gap-2 text-sm text-slate-800">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-600" />
      <span>{children}</span>
    </label>
  );
}

export function LiteracyFields() {
  const config = useWorksheetStore((s) => s.config);
  const id = useId();
  const games = config.category === 'games';
  const cloze = games && config.selectedItems.some((i) => i.startsWith('cloze:'));
  const own = games && config.selectedItems.includes('cloze:t');
  const syllables = games && config.selectedItems.some((i) => /^(sjoin|smatch):/.test(i));
  const stored = config.literacy?.clozeText ?? '';
  const [text, setText] = useState(stored);
  const [every, setEvery] = useState(CLOZE_EVERY);

  // a sheet opened from elsewhere (saved, a link) brings its own text; what is typed here is always the same text, cleaned
  useEffect(() => {
    if (cleanClozeText(text) !== stored) setText(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change of the stored text, not each keystroke
  }, [stored]);

  if (!cloze && !syllables) return null;
  const set = clozeSettings(config);
  const write = (t: string) => {
    setText(t);
    patchLiteracy({ clozeText: cleanClozeText(t) || undefined });
  };
  const parsed = text.trim() ? parseCloze(text) : null;

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3" data-literacy-fields>
      {cloze && (
        <div className="space-y-1" data-cloze-options>
          <div className="flex items-center gap-1.5 font-bold text-ink">
            <FileText className="h-4 w-4" aria-hidden /> Completează textul
          </div>
          <Check checked={set.bank} onChange={(v) => patchLiteracy({ clozeBank: v ? undefined : false })}>Cuvintele de completat, în chenar deasupra textului</Check>
          <Check checked={set.first} onChange={(v) => patchLiteracy({ clozeFirst: v || undefined })}>Prima literă a cuvântului, pe linie</Check>
          <Check checked={set.lines} onChange={(v) => patchLiteracy({ clozeLines: v || undefined })}>Rânduri sub text, pentru textul scris întreg</Check>
          {!own && <p className="text-xs text-slate-600">Vrei textul tău? Alege „Textul meu” din grupa „Completează textul”.</p>}
        </div>
      )}

      {own && (
        <div className="space-y-2 border-t border-slate-100 pt-3" data-cloze-text>
          <label htmlFor={`${id}-cloze`} className="flex items-baseline justify-between gap-2 text-sm font-semibold text-slate-800">
            Textul tău <span className="text-xs font-normal text-slate-500">{text.length}/{MAX_CLOZE_TEXT}</span>
          </label>
          <p className="text-xs text-slate-700" id={`${id}-hint`}>
            Pune între paranteze drepte cuvintele care rămân libere: <span className="font-semibold">Ana are [mere].</span> Primul rând scurt, fără punct, devine titlul.
          </p>
          <textarea id={`${id}-cloze`} value={text} rows={6} maxLength={MAX_CLOZE_TEXT} aria-describedby={`${id}-hint ${id}-status`}
            onChange={(e) => write(e.target.value.slice(0, MAX_CLOZE_TEXT))}
            placeholder={'Toamna\nAna culege [mere] din livadă. Bunicul o ajută să le pună în [coș].'}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <p id={`${id}-status`} className="text-xs text-slate-700" aria-live="polite" data-cloze-status>
            {!parsed
              ? 'Până scrii textul, fișa arată textul gata scris pentru clasa aleasă.'
              : parsed.auto
                ? `Niciun cuvânt între paranteze: fișa alege singură ${cuvinte(parsed.gaps.length)} de completat, unul din ${CLOZE_EVERY}. Le poți pune tu între paranteze sau apasă „Alege automat”.`
                : `${cuvinte(parsed.gaps.length)} de completat: ${parsed.gaps.join(', ')}.`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!text.trim()} onClick={() => write(autoBracket(text, every))} data-cloze-auto
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 hover:border-blue-300 disabled:opacity-50">
              <Wand2 className="h-4 w-4" aria-hidden /> Alege automat
            </button>
            <label className="flex items-center gap-1 text-sm text-slate-700">
              <span className="sr-only">Cât de des</span>
              <select value={every} onChange={(e) => setEvery(Number(e.target.value))} className="min-h-[2.75rem] rounded-lg border border-slate-300 bg-white px-2 text-sm">
                {[3, 4, 5, 6].map((n) => <option key={n} value={n}>un cuvânt din {n}</option>)}
              </select>
            </label>
            <button type="button" disabled={!/[[\]]/.test(text)} onClick={() => write(stripBrackets(text))}
              className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-blue-700 underline underline-offset-2 disabled:text-slate-400 disabled:no-underline">
              <Eraser className="h-4 w-4" aria-hidden /> Scoate parantezele
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-600">Pornește de la un text gata scris:</span>
            {CLOZE_EXAMPLES.map((e, i) => (
              <button key={e.title} type="button" onClick={() => write(e.text)}
                className="min-h-[2.5rem] rounded-lg border border-slate-300 bg-white px-2 text-sm font-bold text-slate-700 hover:border-blue-300">
                {e.title} <span className="font-normal text-slate-500">({LEVEL_NAME[LIT_LEVELS.cloze[i]]})</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-600">Textul rămâne cu fișa, în acest browser și în fișele salvate; numele copilului scris sus nu se salvează în text.</p>
        </div>
      )}

      {syllables && (
        <div className={cloze || own ? 'border-t border-slate-100 pt-3' : ''} data-syllable-options>
          <div className="flex items-center gap-1.5 font-bold text-ink">
            <Images className="h-4 w-4" aria-hidden /> Lipește silabele
          </div>
          <Check checked={litPictures(config)} onChange={(v) => patchLiteracy({ noPictures: v ? undefined : true })}>Imagini ajutătoare lângă cuvinte</Check>
        </div>
      )}
    </div>
  );
}
