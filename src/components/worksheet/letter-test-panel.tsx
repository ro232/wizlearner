'use client';

import React from 'react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { useRoleStore } from '@/stores/role-store';
import { letterTestOutline } from '@/lib/worksheet/letter-test-pages';
import { pagini } from './plural';

/**
 * „Test scurt”, under the picker (in place of the lesson's parts): what the page asks, task by task, as printed, and
 * „Pagină cu răspunsuri la final” (the same setting as on the other sheets, config.mathAnswers). „Altă variantă”
 * (other letters around, pictures, syllables, words) is the button over the preview.
 */
export function LetterTestPanel({ pages }: { pages?: number }) {
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  const toggleMathAnswers = useWorksheetStore((s) => s.toggleMathAnswers);
  const parent = useRoleStore((s) => s.role) === 'parinte';
  const outline = config.selectedItems[0] ? letterTestOutline(config, tier) : [];
  const total = outline.reduce((n, t) => n + t.score, 0);
  const level = config.curriculumLevel;

  return (
    <div data-letter-test-panel className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Pe test</span>
        {!!pages && (
          <span data-page-count aria-live="polite" className="text-xs font-semibold text-slate-600">
            {pages === 1 ? 'Iese o pagină' : `Ies ${pagini(pages)}`}
          </span>
        )}
      </div>
      {outline.length ? (
        <>
          <ol className="space-y-1 text-sm text-slate-800" aria-label="Sarcinile testului">
            {outline.map((t) => (
              <li key={t.prompt} data-test-task className="flex items-baseline justify-between gap-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                <span className="min-w-0">{t.prompt}</span>
                {level !== 'presc' && <span className="shrink-0 text-xs font-semibold text-slate-500">{t.score} p.</span>}
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-slate-600">
            {level === 'presc'
              ? 'La grădiniță nu se acordă calificative: rămâne autoevaluarea „Acum pot”.'
              : `Jos: „Total: __ / ${total}”, calificativul (FB, B, S, I) și autoevaluarea „Acum pot” cu trei fețe de colorat.`}
            {!level && !parent && ' Alege clasa la „Competența din programă” (Mai multe opțiuni), ca să apară și codurile.'}
          </p>
        </>
      ) : (
        <p className="text-[11px] text-slate-600" data-test-empty>
          {config.selectedItems[0] ? `${config.selectedItems[0]} este în varianta completă: alege mai sus o literă de pe planul tău.` : 'Alege mai sus o literă sau un grup de litere.'}
        </p>
      )}
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={!!config.mathAnswers} onChange={toggleMathAnswers} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600" aria-describedby="test-answers-help" data-test-answers />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-slate-800">Pagină cu răspunsuri la final</span>
          <span id="test-answers-help" className="block text-xs text-slate-600">
            {parent ? 'Literele și imaginile corecte, încercuite.' : 'Literele și imaginile corecte, încercuite, și calificativele orientative. Debifează când tipărești testul pentru toată clasa.'}
          </span>
        </span>
      </label>
    </div>
  );
}
