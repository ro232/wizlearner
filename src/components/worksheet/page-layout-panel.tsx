'use client';

import { useId, useMemo } from 'react';
import { Lock } from 'lucide-react';
import type { PageRest, PageShare, WorksheetConfig } from '@/types';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { isItemAllowed } from '@/lib/access';
import { GRID_MATH_TYPES, MAX_INSTRUCTION, instructionSuggestion, isComposableItem, layoutOptions } from '@/lib/worksheet/compose';
import { INSTRUCTIONS, MATH_LABELS, grid, isMathType, mathRangeOf, typeRange } from '@/lib/worksheet/math';
import { missAutoCols, missInstruction, wordItems, wordShortLabel } from '@/lib/worksheet/words-pages';
import { pageLayoutProblem } from '@/lib/worksheet/layout';
import { fise2Items, isPicMathItem } from '@/lib/worksheet/fise2-sets';
import { picMathInstruction, picMathShortLabel } from '@/lib/worksheet/socotim-pages';
import { isLitItem } from '@/lib/worksheet/lit-sets';
import { litInstruction } from '@/lib/worksheet/lit-pages';
import { isOrtItem } from '@/lib/worksheet/orto-sets';
import { ortInstruction } from '@/lib/worksheet/orto-pages';
import { isM2Item } from '@/lib/worksheet/mate2-sets';
import { m2Instruction } from '@/lib/worksheet/mate2-pages';
import { isLitruItem } from '@/lib/worksheet/litru-sets';
import { litruInstruction } from '@/lib/worksheet/litru-pages';
import { isStiItem } from '@/lib/worksheet/stiinte-sets';
import { stiInstruction } from '@/lib/worksheet/stiinte-pages';
import { isCls1Item } from '@/lib/worksheet/cls1-sets';
import { cls1Instruction } from '@/lib/worksheet/cls1-pages';
import { isCls1bItem } from '@/lib/worksheet/cls1b-sets';
import { cls1bInstruction } from '@/lib/worksheet/cls1b-pages';
import { isCls2Item } from '@/lib/worksheet/cls2-sets';
import { cls2Instruction } from '@/lib/worksheet/cls2-pages';
import { isM4Item } from '@/lib/worksheet/mate4-sets';
import { m4Instruction } from '@/lib/worksheet/mate4-pages';
import { isM5Item } from '@/lib/worksheet/mate5-sets';
import { m5Instruction } from '@/lib/worksheet/mate5-pages';
import { isRebusItem } from '@/lib/worksheet/rebus-sets';
import { rebusInstruction } from '@/lib/worksheet/rebus-pages';
import { isDesenItem } from '@/lib/worksheet/desen-sets';
import { desenInstruction } from '@/lib/worksheet/desen-pages';
import { isP6Item } from '@/lib/worksheet/p6-sets';
import { p6Instruction } from '@/lib/worksheet/p6-pages';

/**
 * „Aranjarea paginii” (worksheet/compose.ts), in the generator under the chosen exercises: the teacher's instruction,
 * the columns of the exercises, how much of the page they take and what fills the rest. One compact box, so a sheet
 * stays three steps away: choose the exercise, arrange the page, download. Untouched, every sheet is as it always was.
 */

const SHARES: { id: PageShare; label: string }[] = [
  { id: 'full', label: 'Toată' },
  { id: '3/4', label: '3/4' },
  { id: '1/2', label: '1/2' },
];
const RESTS: { id: PageRest; label: string; sub: string }[] = [
  { id: 'lines', label: 'Liber cu rânduri', sub: 'pentru scris' },
  { id: 'blank', label: 'Liber gol', sub: 'desen, lipit' },
  { id: 'other', label: 'Alt exercițiu', sub: 'din aceeași listă' },
];

const missN = (item: string) => Number(item.slice(5));

/** The columns a sheet has when none are chosen (its first exercise that takes columns). */
function defaultColsOf(config: WorksheetConfig) {
  return (item: string) => {
    if (config.category === 'math' && isMathType(item)) return grid(item, typeRange(item, mathRangeOf(config))).cols;
    if (config.category === 'games' && /^miss:/.test(item)) return missAutoCols(missN(item));
    // the scenes of „Socotim cu imagini” and the rows of „Compară grupurile”: one column
    return 1;
  };
}

/** The sheet's own instruction of an item, as the suggestion for the teacher's. */
function ownInstruction(config: WorksheetConfig) {
  return (item: string): string | undefined => {
    if (config.category === 'math' && isMathType(item)) return INSTRUCTIONS[item];
    if (config.category === 'games' && /^miss:[1-6]$/.test(item)) return missInstruction(missN(item));
    if (config.category === 'games' && isPicMathItem(item)) return picMathInstruction(config, item);
    if (config.category === 'games' && isLitItem(item)) return litInstruction(config, item);
    if (config.category === 'games' && isOrtItem(item)) return ortInstruction(item);
    if (config.category === 'games' && isM2Item(item)) return m2Instruction(item);
    if (config.category === 'games' && isLitruItem(item)) return litruInstruction(item);
    if (config.category === 'games' && isStiItem(item)) return stiInstruction(item);
    if (config.category === 'games' && isCls1Item(item)) return cls1Instruction(item);
    if (config.category === 'games' && isCls1bItem(item)) return cls1bInstruction(item);
    if (config.category === 'games' && isCls2Item(item)) return cls2Instruction(item);
    if (config.category === 'games' && isM4Item(item)) return m4Instruction(item);
    if (config.category === 'games' && isM5Item(item)) return m5Instruction(item);
    if (config.category === 'games' && isRebusItem(item)) return rebusInstruction(item);
    if (config.category === 'games' && isDesenItem(item)) return desenInstruction(item);
    if (config.category === 'games' && isP6Item(item)) return p6Instruction(item);
    return undefined;
  };
}

/** The exercises that can fill the rest of the page, with their names: the math grids, or the sets of missing letters. */
function secondChoices(config: WorksheetConfig): { item: string; label: string }[] {
  if (config.category === 'math') return GRID_MATH_TYPES.filter(isMathType).map((t) => ({ item: t, label: MATH_LABELS[t].title }));
  // scenes under scenes („Socotim cu imagini”, „Compară grupurile”), missing letters under missing letters
  const first = config.selectedItems.find((i) => isComposableItem(config.category, i));
  if (config.category === 'games' && first && isPicMathItem(first)) return fise2Items().filter(isPicMathItem).map((i) => ({ item: i, label: picMathShortLabel(i) }));
  if (config.category === 'games') return wordItems().filter((i) => isComposableItem('games', i)).map((i) => ({ item: i, label: wordShortLabel(i) }));
  return [];
}

function Segment({ active, disabled, onClick, children, label }: { active: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active} aria-label={label}
      className={`min-h-11 flex-1 rounded-lg border px-2 text-sm font-bold transition-colors ${
        active ? 'border-blue-500 bg-blue-50 text-blue-700' : disabled ? 'border-slate-200 bg-slate-50 text-slate-400' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'
      }`}>
      {children}
    </button>
  );
}

/** Whether „Aranjarea paginii” has anything to offer for this sheet (the panel renders nothing otherwise). */
export function hasPageLayout(config: WorksheetConfig): boolean {
  const options = layoutOptions(config, defaultColsOf(config));
  return !!(options.instruction || options.cols || options.share);
}

export function PageLayoutPanel({ onShowPaywall }: { onShowPaywall: () => void }) {
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  const setPageLayout = useWorksheetStore((s) => s.setPageLayout);
  const id = useId();
  const options = useMemo(() => layoutOptions(config, defaultColsOf(config)), [config]);
  const problem = useMemo(() => pageLayoutProblem(config, tier), [config, tier]);
  if (!options.instruction && !options.cols && !options.share) return null;

  const layout = config.pageLayout ?? {};
  const instruction = layout.instruction ?? '';
  const suggestion = instructionSuggestion(config, ownInstruction(config));
  const cols = layout.cols ?? options.defaultCols;
  const share: PageShare = layout.share ?? 'full';
  const rest: PageRest = layout.rest ?? 'lines';
  const choices = options.second ? secondChoices(config) : [];
  const restKinds = RESTS.filter((r) => r.id !== 'other' || options.second);

  const chooseRest = (r: PageRest) => {
    if (r !== 'other') return setPageLayout({ rest: r === 'lines' ? undefined : r, second: undefined });
    // „Alt exercițiu”: a second exercise ready at once, another than the first (compară numerele under adunări)
    const first = config.selectedItems.find((i) => isComposableItem(config.category, i));
    const pick = layout.second ?? choices.find((c) => c.item !== first && isItemAllowed(c.item, config.category, tier))?.item;
    setPageLayout({ rest: 'other', second: pick });
  };
  const chooseSecond = (item: string) => {
    if (!isItemAllowed(item, config.category, tier)) return onShowPaywall();
    setPageLayout({ second: item });
  };

  return (
    <div className="rounded-xl border border-line bg-paper p-4 space-y-4" data-page-layout>
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Aranjarea paginii</h3>
        <p className="text-xs text-slate-600">Neatins, fișa rămâne cum o vezi. Previzualizarea se schimbă pe loc.</p>
      </div>

      {options.instruction && (
        <div>
          <label htmlFor={`${id}-instr`} className="mb-1 flex items-baseline justify-between text-sm font-semibold text-slate-800">
            Instrucțiune <span className="text-xs font-normal text-slate-500">{instruction.length}/{MAX_INSTRUCTION}</span>
          </label>
          <textarea id={`${id}-instr`} value={instruction} rows={2} maxLength={MAX_INSTRUCTION} placeholder={suggestion}
            onChange={(e) => setPageLayout({ instruction: e.target.value.slice(0, MAX_INSTRUCTION) })}
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-instruction />
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            {instruction.trim() !== suggestion && (
              <button type="button" onClick={() => setPageLayout({ instruction: suggestion })} className="min-h-11 text-left font-bold text-blue-700 underline underline-offset-2" data-use-suggestion>
                Folosește „{suggestion.length > 48 ? `${suggestion.slice(0, 46)}…` : suggestion}”
              </button>
            )}
            {instruction && (
              <button type="button" onClick={() => setPageLayout({ instruction: undefined })} className="min-h-11 font-bold text-slate-600 underline underline-offset-2">
                Șterge
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">Apare sub antet, pe fiecare pagină cu exerciții (cel mult 3 rânduri). Gol: instrucțiunea fișei.</p>
        </div>
      )}

      {options.cols && (
        <div role="group" aria-labelledby={`${id}-cols`}>
          <div id={`${id}-cols`} className="mb-1 text-sm font-semibold text-slate-800">Coloane</div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <Segment key={n} active={cols === n} disabled={n > options.maxCols} label={`${n} ${n === 1 ? 'coloană' : 'coloane'}`}
                onClick={() => setPageLayout({ cols: n === options.defaultCols ? undefined : n })}>
                {n}
              </Segment>
            ))}
          </div>
        </div>
      )}

      {options.share && (
        <div role="group" aria-labelledby={`${id}-share`}>
          <div id={`${id}-share`} className="mb-1 text-sm font-semibold text-slate-800">Exercițiul ocupă</div>
          <div className="flex gap-1.5">
            {SHARES.map((s) => (
              <Segment key={s.id} active={share === s.id} label={s.id === 'full' ? 'Toată pagina' : `${s.label} din pagină`}
                onClick={() => setPageLayout({ share: s.id === 'full' ? undefined : (s.id as '3/4' | '1/2') })}>
                {s.label}
              </Segment>
            ))}
          </div>
        </div>
      )}

      {options.share && share !== 'full' && (
        <div role="group" aria-labelledby={`${id}-rest`} data-page-rest>
          <div id={`${id}-rest`} className="mb-1 text-sm font-semibold text-slate-800">Restul paginii</div>
          <div className={`grid gap-1.5 ${restKinds.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {restKinds.map((r) => (
              <button key={r.id} type="button" onClick={() => chooseRest(r.id)} aria-pressed={rest === r.id}
                className={`min-h-12 rounded-lg border px-1.5 py-1 text-center transition-colors ${rest === r.id ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'}`}>
                <span className="block text-sm font-bold leading-tight">{r.label}</span>
                <span className="block text-[11px] text-slate-500">{r.sub}</span>
              </button>
            ))}
          </div>
          {rest === 'other' && choices.length > 0 && (
            <div className="mt-2" data-second-picker>
              <div className="mb-1 text-xs font-semibold text-slate-700">Exercițiul de jos</div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {choices.map((c) => {
                  const free = isItemAllowed(c.item, config.category, tier);
                  const active = layout.second === c.item;
                  return (
                    <button key={c.item} type="button" onClick={() => chooseSecond(c.item)} aria-pressed={active}
                      aria-label={`${c.label}${free ? '' : ' (varianta completă)'}`}
                      className={`relative min-h-10 rounded-lg border px-1.5 text-xs font-bold ${active ? 'border-blue-500 bg-blue-50 text-blue-700' : free ? 'border-slate-300 bg-white text-slate-700 hover:border-blue-300' : 'border-slate-200 bg-slate-100 text-slate-400'}`}>
                      {c.label}
                      {!free && <Lock className="absolute right-0.5 top-0.5 h-3 w-3 text-amber-600" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {problem && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800" data-layout-problem>
          {problem}
        </p>
      )}
    </div>
  );
}
