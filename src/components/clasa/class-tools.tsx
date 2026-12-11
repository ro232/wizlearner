'use client';

import { useState } from 'react';
import { Presentation, Users } from 'lucide-react';
import type { Tier, WorksheetConfig } from '@/types';
import type { PageOps } from '@/lib/glyphs/types';
import { useVariant } from '@/components/worksheet/variant-button';
import dynamic from 'next/dynamic';

// opened with a click: their code (and the PDF of the variants) is fetched after the page is ready, not before
const ClassVariantsDialog = dynamic(() => import('./class-variants-dialog').then((m) => m.ClassVariantsDialog), { ssr: false });
const Whiteboard = dynamic(() => import('./whiteboard').then((m) => m.Whiteboard), { ssr: false });

interface ClassToolsProps {
  config: WorksheetConfig;
  tier: Tier;
  /** Nothing on the sheet yet: the buttons wait. */
  empty?: boolean;
  /** The pages with the teacher's edits on them (the board shows them; the variants are new sheets). */
  editedPages?: PageOps[];
  onShowPaywall?: () => void;
  className?: string;
}

/**
 * „Pentru clasă”, under the sheet's download buttons: „Variante pentru clasă” (a different sheet for every pupil, one
 * PDF) and „Pe tablă” (the sheet on the interactive whiteboard). The variants are offered only when the sheet has some
 * (the same rule as „Altă variantă” / „Alte exerciții”).
 */
export function ClassTools({ config, tier, empty = false, editedPages, onShowPaywall, className = '' }: ClassToolsProps) {
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const variant = useVariant();
  const varies = !empty && (config.category === 'math' || variant !== null);
  if (empty) return null;
  const small = 'inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-white px-2.5 text-center text-sm font-semibold leading-tight text-ink hover:bg-paper';
  return (
    <div className={`flex items-center gap-2 ${className}`} data-class-tools role="group" aria-label="Pentru clasă">
      <p className="hidden shrink-0 text-xs font-bold uppercase tracking-wider text-slate-600 sm:block" aria-hidden>Pentru clasă</p>
      <div className="flex min-w-0 flex-1 gap-2">
        {varies && (
          <button type="button" onClick={() => setVariantsOpen(true)} data-action="class-variants" title="Câte o variantă diferită pentru fiecare copil, într-un singur PDF" className={small}>
            <Users className="h-5 w-5 shrink-0" aria-hidden />
            Variante pentru clasă
          </button>
        )}
        <button type="button" onClick={() => setBoardOpen(true)} data-action="whiteboard" title="Fișa mare, pe tot ecranul, cu pix și marker" className={small}>
          <Presentation className="h-5 w-5 shrink-0" aria-hidden />
          Pe tablă
        </button>
      </div>
      {varies && (
        <ClassVariantsDialog
          open={variantsOpen}
          onClose={() => setVariantsOpen(false)}
          config={config}
          tier={tier}
          edited={!!editedPages}
          onShowPaywall={onShowPaywall ? () => {
            setVariantsOpen(false);
            onShowPaywall();
          } : undefined}
        />
      )}
      <Whiteboard open={boardOpen} onClose={() => setBoardOpen(false)} config={config} tier={tier} pages={editedPages} />
    </div>
  );
}
