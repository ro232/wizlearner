'use client';

import { useEffect, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { loadGroups } from '@/lib/saved-groups';
import { parseNameList } from '@/lib/worksheet/group';
import { cleanProblemNames, parseProblemNames } from '@/lib/worksheet/more-sets';

/**
 * „Numele copiilor din probleme”: shown in „Jocuri” when a sheet of „Probleme cu numele copiilor” or „Săptămâna lui…”
 * (worksheet/name-problems.ts) is chosen. The teacher types the names (or takes a group saved on „Pentru grupă”); they
 * stay in this browser only — the sheet is drawn here, and saving or sharing it leaves them out (saved.ts).
 */
export function ProblemNamesField() {
  const config = useWorksheetStore((s) => s.config);
  const chosen = config.category === 'games' && config.selectedItems.some((i) => /^kid[sw]:/.test(i));
  const week = config.selectedItems.some((i) => i.startsWith('kidw:'));
  const stored = config.problemNames ?? [];
  const [text, setText] = useState(() => stored.join(', '));
  const [groups, setGroups] = useState<{ id: string; name: string; namesText: string }[]>([]);

  // the groups saved on „Pentru grupă” (this browser only)
  useEffect(() => {
    if (chosen) setGroups(loadGroups());
  }, [chosen]);

  if (!chosen) return null;

  const save = (names: string[]) => {
    const clean = cleanProblemNames(names);
    useWorksheetStore.setState((s) => {
      const next = { ...s.config };
      if (clean.length) next.problemNames = clean;
      else delete next.problemNames;
      return { config: next };
    });
  };

  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3" data-problem-names>
      <label htmlFor="problem-names" className="flex items-center gap-1.5 font-bold text-ink">
        <UsersRound className="h-4 w-4" aria-hidden /> Numele copiilor din probleme
      </label>
      <p className="mt-0.5 text-xs text-slate-600">
        Scrie numele despărțite prin virgulă sau câte unul pe rând.{week ? ' La „Săptămâna lui…” apar primele unul sau două nume.' : ''} Fără nume, fișa folosește nume obișnuite (Ana, Tudor, Maria…). Numele rămân doar în acest browser: nu se trimit și nu se salvează în cont.
      </p>
      <textarea
        id="problem-names"
        value={text}
        rows={2}
        maxLength={1200}
        onChange={(e) => {
          setText(e.target.value);
          save(parseProblemNames(e.target.value));
        }}
        placeholder="Tudor, Dominic, Maria, Ana"
        className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-800 placeholder:text-slate-500 focus:border-blue-500"
      />
      {groups.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-600">Din grupele salvate:</span>
          {groups.map((g) => (
            <button key={g.id} type="button"
              onClick={() => {
                const names = parseNameList(g.namesText).names;
                setText(names.join(', '));
                save(names);
              }}
              className="min-h-[2.5rem] rounded-lg border border-slate-300 bg-white px-2 text-sm font-bold text-slate-700 hover:border-blue-300">
              {g.name || 'Grupa fără nume'}
            </button>
          ))}
        </div>
      )}
      <p className="mt-1 text-xs text-slate-600" aria-live="polite">{stored.length ? `${stored.length === 1 ? '1 nume' : `${stored.length} nume`} pe fișă.` : 'Niciun nume scris încă.'}</p>
    </div>
  );
}
