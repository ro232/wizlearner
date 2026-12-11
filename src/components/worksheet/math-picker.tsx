'use client';

import { useId, useState } from 'react';
import { ChevronDown, Lock } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { FREE_MATH_RANGE, MATH_CARRY, MATH_LABELS, MATH_RANGES, MATH_THREE, PAID_MATH_TYPES, carryApplies, fmtNum, hasCarryChoice, isBigRange, isFreeThreeSheet, mathCarryOf, mathRangeOf, mathThreeOf, type MathCarry, type MathThree, type MathType } from '@/lib/worksheet/math';
import { FREE_MATH_TABLE, MATH_TABLES, MUL_TYPES, mathTableOf } from '@/lib/worksheet/multiply';
import { CLOCK_STEPS, CLOCK_STEP_LABELS, FREE_CLOCK_STEPS, clockStepOf } from '@/lib/worksheet/clock';
import { FREE_TABLE_NUMBER, TABLE_MISSING, TABLE_NUMBERS, TABLE_OPS, TABLE_OP_LABELS, TABLE_VERSIONS, TABLE_VERSION_LABELS, tablesOf } from '@/lib/worksheet/number-tables';

const CARRY_LABELS: Record<MathCarry, string> = { without: 'Fără', with: 'Cu', mixed: 'Amestecat' };
const THREE_LABELS: Record<MathThree, string> = { add: 'Doar adunări', mix: 'Adunări și scăderi' };

/** The exercise types in groups, as the programme orders its contents. */
const TYPE_GROUPS: { title: string; types: MathType[] }[] = [
  { title: 'Numere și operații', types: ['cmp', 'add', 'sub', 'mix', 'three', 'addpic', 'missing', 'seq', 'nbr', 'money', 'problems'] },
  { title: 'Înmulțire și împărțire', types: ['groups', 'mul', 'div', 'mulmiss'] },
  { title: 'Tablele 1–10', types: ['tables'] },
  { title: 'Ceasul și calendarul', types: ['clock', 'clockdraw', 'week', 'months', 'calmonth'] },
  { title: 'Măsurări', types: ['length', 'mass', 'ruler', 'units'] },
  { title: 'Fracții și figuri', types: ['frac', 'figures'] },
];

/** The kinds almost every sheet is made of: in view at once; the other twenty wait behind „Toate exercițiile”. */
const COMMON_TYPES: MathType[] = ['add', 'sub', 'mix', 'three', 'cmp'];
const ALL_TYPES = TYPE_GROUPS.flatMap((g) => g.types);

/**
 * Math sheets: which exercises (one page each), up to which number, carrying or not (the answers page:
 * AnswerOptions; a new set of numbers: „Alte exerciții”, in step 3). The kinds come first, a few of them:
 * the usual ones and the ones chosen; „Toate exercițiile” opens the whole list, in the programme's groups.
 */
export function MathPicker({ onShowPaywall }: { onShowPaywall: () => void }) {
  const config = useWorksheetStore((s) => s.config);
  const tier = useWorksheetStore((s) => s.tier);
  const { toggleItem, setMathRange, setMathCarry, setMathThree, setMathTable, setMathClock, setMathTables } = useWorksheetStore();
  const listId = useId();
  const [allOpen, setAllOpen] = useState(false);
  const range = mathRangeOf(config);
  const carry = mathCarryOf(config);
  // the free plan: no choice of carrying, except on its free three-term sheets (math.ts FREE_THREE_SHEETS)
  const carryLocked = (c: MathCarry) => tier === 'free' && !isFreeThreeSheet({ ...config, mathCarry: c });
  const operations = config.selectedItems.some(carryApplies);
  const three = config.selectedItems.includes('three');
  const threeOps = mathThreeOf(config);
  const free = tier === 'free';
  // what the sheet really gets: the free plan prints the table of 2 and the easy clocks
  const table = free ? FREE_MATH_TABLE : mathTableOf(config);
  const clock = clockStepOf(config);
  const shownClock = free && !FREE_CLOCK_STEPS.includes(clock) ? 'half' : clock;
  const tables = config.selectedItems.some((t) => (MUL_TYPES as readonly string[]).includes(t));
  const clocks = config.selectedItems.includes('clock') || config.selectedItems.includes('clockdraw');
  const numberTables = config.selectedItems.includes('tables');
  const tablesCfg = tablesOf(config);
  // what the sheet really gets: the free plan prints the table of 2
  const tableNumbers: number[] = free ? [FREE_TABLE_NUMBER] : tablesCfg.numbers;
  const allTables = tableNumbers.length === TABLE_NUMBERS.length;
  const toggleTableNumber = (n: number) => {
    if (free && n !== FREE_TABLE_NUMBER) return onShowPaywall();
    const on = tableNumbers.includes(n);
    // at least one table stays chosen
    if (on && tableNumbers.length === 1) return;
    setMathTables({ numbers: TABLE_NUMBERS.filter((x) => (x === n ? !on : tableNumbers.includes(x))) });
  };
  const pill = (on: boolean) =>
    `rounded-lg border font-bold transition-all ${on ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'}`;

  return (
    <div className="space-y-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div data-math-types>
        <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Exerciții (o pagină pentru fiecare)</div>
        <div id={listId} className="space-y-3">
          {(allOpen ? TYPE_GROUPS : [{ title: '', types: ALL_TYPES.filter((t) => COMMON_TYPES.includes(t) || config.selectedItems.includes(t)) }]).map((g) => (
            <div key={g.title} role="group" aria-label={g.title || 'Exercițiile obișnuite și cele alese'}>
              {g.title && <div className="text-xs font-bold text-slate-600 mb-1">{g.title}</div>}
              <div className="grid grid-cols-2 gap-1.5">
                {g.types.map((t) => {
                  const on = config.selectedItems.includes(t);
                  const l = MATH_LABELS[t];
                  const locked = free && PAID_MATH_TYPES.includes(t);
                  return (
                    <button key={t} type="button" aria-pressed={on} onClick={() => (locked && !on ? onShowPaywall() : toggleItem(t))}
                      aria-label={locked ? `${l.title} (varianta completă)` : undefined}
                      className={`relative min-h-11 p-2 text-left ${pill(on)} ${locked ? 'opacity-60' : ''}`}>
                      <div className="text-sm leading-tight"><span aria-hidden>{l.icon}</span> {l.short ?? l.title}</div>
                      <div className="text-xs font-medium text-slate-500">{l.text}</div>
                      {locked && <Lock className="absolute top-1 right-1 w-3 h-3 text-amber-600" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <button type="button" aria-expanded={allOpen} aria-controls={listId} onClick={() => setAllOpen((o) => !o)} data-math-all
          className="mt-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-bold text-blue-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
          {allOpen ? 'Arată mai puține exerciții' : `Toate exercițiile (${ALL_TYPES.length}): înmulțiri, ceas, măsurări, fracții…`}
          <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${allOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Numere până la</div>
        <div className="grid grid-cols-4 gap-1.5">
          {MATH_RANGES.map((r) => {
            const locked = tier === 'free' && r > FREE_MATH_RANGE && !isFreeThreeSheet({ ...config, mathRange: r });
            return (
              <button key={r} type="button" aria-pressed={range === r} onClick={() => (locked ? onShowPaywall() : setMathRange(r))}
                aria-label={`Numere până la ${fmtNum(r)}${locked ? ' (varianta completă)' : ''}`}
                className={`relative h-11 whitespace-nowrap ${r >= 1000000 ? 'text-xs' : r >= 10000 ? 'text-sm' : ''} ${pill(range === r)} ${locked ? 'opacity-60' : ''}`}>
                {fmtNum(r)}
                {locked && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-slate-600">
          {range <= 10
            ? 'Grădiniță și clasa pregătitoare.'
            : range === 20
              ? 'Clasa I, începutul anului.'
              : range === 31
                ? 'Clasa pregătitoare: numerele 0–31; adunări și scăderi cu 1–5 unități.'
                : range === 100
                  ? 'Clasa I: zeci și unități.'
                  : range === 1000
                    ? 'Clasa a II-a: sute, zeci și unități.'
                    : range === 10000
                      ? 'Clasa a III-a: mii, sute, zeci și unități. Pentru comparare, adunări, scăderi, numărul lipsă, șiruri și vecini.'
                      : 'Clasa a IV-a: numere de șase cifre, până la un milion. Pentru comparare, adunări, scăderi, numărul lipsă, șiruri și vecini.'}
        </p>
      </div>

      {hasCarryChoice(range) && (
        <div>
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Trecere peste ordin</div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Trecere peste ordin la adunări și scăderi">
            {MATH_CARRY.map((c) => {
              const locked = carryLocked(c);
              return (
                <button key={c} type="button" aria-pressed={carry === c} onClick={() => (locked ? onShowPaywall() : setMathCarry(c))}
                  aria-label={`${c === 'mixed' ? 'Și fără, și cu trecere peste ordin' : `${CARRY_LABELS[c]} trecere peste ordin`}${locked ? ' (varianta completă)' : ''}`}
                  className={`relative h-11 text-sm ${pill(carry === c)} ${locked ? 'opacity-60' : ''}`}>
                  {CARRY_LABELS[c]}
                  {locked && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {operations ? `Pentru adunări, scăderi${three ? ', exercițiile cu trei termeni (la fiecare pas)' : ''} și numărul lipsă` : 'Alege adunări sau scăderi: opțiunea se aplică doar lor'}
            {isBigRange(range)
              ? carry === 'with' ? ' (4387\u00a0+\u00a02549, 7003\u00a0−\u00a02568).' : carry === 'without' ? ' (4325\u00a0+\u00a03621, 8765\u00a0−\u00a03421).' : '.'
              : range === 1000
              ? carry === 'with' ? ' (275\u00a0+\u00a0148, 503\u00a0−\u00a0127).' : carry === 'without' ? ' (324\u00a0+\u00a0152, 768\u00a0−\u00a0435).' : '.'
              : carry === 'with' ? ' (8\u00a0+\u00a05, 23\u00a0−\u00a07).' : carry === 'without' ? ' (14\u00a0+\u00a05, 27\u00a0−\u00a04).' : '.'}
          </p>
        </div>
      )}

      {three && (
        <div data-three-options>
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Cu trei termeni</div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Exercițiile cu trei termeni">
            {MATH_THREE.map((o) => (
              <button key={o} type="button" aria-pressed={threeOps === o} onClick={() => setMathThree(o)} className={`h-11 text-sm ${pill(threeOps === o)}`}>
                {THREE_LABELS[o]}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {threeOps === 'add' ? 'De exemplu 4 + 3 + 2, 30 + 25 + 17.' : 'De exemplu 5 + 3 − 2, 12 − 4 + 6, 9 − 4 − 3.'} Se calculează pe rând, de la stânga la dreapta; niciun rezultat nu este negativ.
          </p>
        </div>
      )}

      {tables && (
        <div>
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Tabla înmulțirii</div>
          <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Tabla înmulțirii">
            {MATH_TABLES.map((t) => {
              const locked = free && t !== FREE_MATH_TABLE;
              return (
                <button key={t} type="button" aria-pressed={table === t} onClick={() => (locked ? onShowPaywall() : setMathTable(t))}
                  aria-label={`${t ? `Tabla înmulțirii cu ${t}` : 'Toate tablele, amestecate'}${locked ? ' (varianta completă)' : ''}`}
                  className={`relative h-11 text-sm ${pill(table === t)} ${locked ? 'opacity-60' : ''}`}>
                  {t || 'Toate'}
                  {locked && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-600">Clasa a II-a: înmulțiri și împărțiri exacte până la 100{table ? ` (tabla cu ${table})` : ', din toate tablele'}.</p>
        </div>
      )}

      {numberTables && (
        <div className="space-y-3" data-tables-options>
          <div>
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Tabla: operația</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label="Operația tablei">
              {TABLE_OPS.map((op) => (
                <button key={op} type="button" aria-pressed={tablesCfg.op === op} onClick={() => setMathTables({ op })} className={`h-11 text-sm ${pill(tablesCfg.op === op)}`}>
                  {TABLE_OP_LABELS[op]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Tablele cu</div>
            <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Tablele numerelor">
              {TABLE_NUMBERS.map((n) => {
                const locked = free && n !== FREE_TABLE_NUMBER;
                const on = tableNumbers.includes(n);
                return (
                  <button key={n} type="button" aria-pressed={on} onClick={() => toggleTableNumber(n)}
                    aria-label={`Tabla cu ${n}${locked ? ' (varianta completă)' : ''}`}
                    className={`relative h-11 text-sm ${pill(on)} ${locked ? 'opacity-60' : ''}`}>
                    {n}
                    {locked && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                  </button>
                );
              })}
            </div>
            <button type="button" aria-pressed={allTables} onClick={() => (free ? onShowPaywall() : setMathTables({ numbers: allTables ? [FREE_TABLE_NUMBER] : [...TABLE_NUMBERS] }))}
              aria-label={`Toate tablele, de la 1 la 10${free ? ' (varianta completă)' : ''}`}
              className={`relative mt-1.5 w-full h-11 text-sm ${pill(allTables)} ${free ? 'opacity-60' : ''}`}>
              Toate (1–10)
              {free && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
            </button>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Varianta</div>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Varianta tablei">
              {TABLE_VERSIONS.map((v) => (
                <button key={v} type="button" aria-pressed={tablesCfg.version === v} onClick={() => setMathTables({ version: v })} className={`h-11 text-sm ${pill(tablesCfg.version === v)}`}>
                  {TABLE_VERSION_LABELS[v]}
                </button>
              ))}
            </div>
          </div>
          {tablesCfg.version === 'partial' && (
            <div>
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Câte rezultate lipsesc</div>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Câte rezultate lipsesc din fiecare tablă">
                {TABLE_MISSING.map((m) => (
                  <button key={m} type="button" aria-pressed={tablesCfg.missing === m} onClick={() => setMathTables({ missing: m })} className={`h-11 text-sm ${pill(tablesCfg.missing === m)}`}>
                    {m === 5 ? 'Jumătate' : `${m} din 10`}
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-slate-600">
            {tablesCfg.version === 'full'
              ? 'Tabla întreagă, de citit și de învățat. Trei table pe pagină.'
              : tablesCfg.version === 'empty'
                ? 'Copilul scrie toate rezultatele. Răspunsurile: „Pagină cu răspunsuri”.'
                : 'Lipsesc alte rezultate la fiecare „Alte exerciții”. Răspunsurile: „Pagină cu răspunsuri”.'}
            {tablesCfg.op === 'add' || tablesCfg.op === 'sub' ? ' Clasa pregătitoare și clasa I.' : ' Clasa a II-a.'}
          </p>
        </div>
      )}

      {clocks && (
        <div>
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Ceasul</div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Ce ore arată ceasurile">
            {CLOCK_STEPS.map((c) => {
              const locked = free && !FREE_CLOCK_STEPS.includes(c);
              return (
                <button key={c} type="button" aria-pressed={shownClock === c} onClick={() => (locked ? onShowPaywall() : setMathClock(c))}
                  aria-label={`${CLOCK_STEP_LABELS[c]}${locked ? ' (varianta completă)' : ''}`}
                  className={`relative h-11 text-sm ${pill(shownClock === c)} ${locked ? 'opacity-60' : ''}`}>
                  {CLOCK_STEP_LABELS[c]}
                  {locked && <Lock className="absolute top-0.5 right-0.5 w-3 h-3 text-amber-600" aria-hidden />}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {shownClock === 'hour' || shownClock === 'half' ? 'Clasa I: ora fixă și jumătatea de oră (3:00, 3:30).' : shownClock === 'quarter' ? 'Clasa a II-a: și sferturi (3 și un sfert, 4 fără un sfert).' : 'Clasa a II-a: din 5 în 5 minute (3 și 20 de minute).'}
          </p>
        </div>
      )}

    </div>
  );
}
