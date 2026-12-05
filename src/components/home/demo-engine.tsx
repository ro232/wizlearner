'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Download, Loader2 } from 'lucide-react';
import type { PageOps } from '@/lib/glyphs/types';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { PagesPreview } from '@/components/worksheet/pages-preview';
import { buildGroupPages, parseNameList } from '@/lib/worksheet/group';
import { generateWorksheetPDF, downloadPagesPdf } from '@/lib/pdf/actions';
import { pagesPdfFile, worksheetPdfFile } from '@/lib/share-pdf';
import { useWorksheetStore } from '@/stores/worksheet-store';
import { FREE_GROUP_LIMIT, groupSheetCount } from '@/lib/access';
import { THEMES } from '@/lib/themes';
import { SCHOOL_YEAR, weekOfSchoolYear } from '@/lib/calendar';
import { demoNameSheet } from '@/lib/name-sheet';
import type { Difficulty, LetterMode, Script } from '@/types';
import { useDownload } from '@/hooks/use-download';
import { DownloadError } from '@/components/worksheet/download-error';
import { SharePdfButton } from '@/components/worksheet/share-pdf-button';
import { copii, fise } from '@/components/worksheet/plural';
import { track } from '@/lib/analytics';
import { DEMO_DOWNLOAD_BTN, type DemoMode } from './demo-samples';

// analytics is loaded with the engine too (the home page's first load stays as it was)
export { track };
// the demo's list handed to /grupa as its draft (lib/saved-groups, this browser only)
export { handNamesToGroupPage } from '@/lib/saved-groups';

/**
 * The heavy half of the home page's demo: the sheet engine, the canvas preview and the PDF code.
 * The home page loads this module only with a dynamic import (when the demo is used, or once the
 * page is idle), never in its first load. The sheets are the very ones /nume and /grupa make.
 */

// ── „Pentru copilul meu”: the name sheet of /nume, with its defaults ─────────────────────────────

/** The same tier /nume uses for the name sheet (it is free on purpose). */
const NAME_TIER = 'full' as const;

export function NamePreview({ name, width }: { name: string; width: number }) {
  const config = useMemo(() => demoNameSheet(name), [name]);
  return <WorksheetPreview config={config} tier={NAME_TIER} width={width} />;
}

export async function downloadName(name: string): Promise<void> {
  await generateWorksheetPDF(demoNameSheet(name), NAME_TIER);
}

export const nameFile = (name: string): Promise<File> => worksheetPdfFile(demoNameSheet(name), NAME_TIER);

// ── „Pentru toată grupa”: the sheets of /grupa ───────────────────────────────────────────────────

/**
 * The settings of /grupa on a first visit (no saved list): this week's theme and letters of the
 * school year's plan, capital print letters, the first level. One sheet per child (without the
 * „Găsește litera” pages), so N children make N pages.
 */
function groupSettings(): { themeId?: string; letters: string[]; letterMode: LetterMode; script: Script; difficulty: Difficulty } {
  const week = weekOfSchoolYear(new Date());
  const plan = week ? SCHOOL_YEAR[week - 1] : undefined;
  return { themeId: plan?.themeId ?? THEMES[0].id, letters: plan?.letters ?? [], letterMode: 'uppercase', script: 'print', difficulty: 'beginner' };
}

export interface GroupPlan {
  /** The children who get a sheet (the free plan: the first ones only, as on /grupa). */
  names: string[];
  keys: string[];
  /** How many children the list has. */
  total: number;
  /** The free plan leaves some children out. */
  overFree: boolean;
}

/** A pasted list → who gets a sheet on the current plan (the limits of /grupa, from lib/access). */
export function planGroup(text: string): GroupPlan {
  const tier = useWorksheetStore.getState().tier;
  const list = parseNameList(text);
  const count = groupSheetCount(tier, list.names.length);
  return { names: list.names.slice(0, count), keys: list.keys.slice(0, count), total: list.names.length, overFree: tier === 'free' && list.names.length > FREE_GROUP_LIMIT };
}

export { FREE_GROUP_LIMIT };

const groupPages = (names: string[], keys?: string[]) => buildGroupPages({ names, keys, ...groupSettings(), withFindPages: false });

const STACK_STEP = 14;

/** The first page of each of the first three children, for the small stack of sheets. */
export function GroupPreview({ names, width }: { names: string[]; width: number }) {
  const firsts = useMemo(() => {
    const { pages, perChild } = groupPages(names.slice(0, 3));
    const out: PageOps[] = [];
    let at = 0;
    for (const n of perChild) {
      out.push(pages[at]);
      at += n;
    }
    return out;
  }, [names]);
  // the first child's sheet on top, the next ones peeking out behind it (drawn first, so underneath)
  const pad = (firsts.length - 1) * STACK_STEP;
  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: width + pad, paddingRight: pad, paddingBottom: pad }} data-group-stack={firsts.length}>
      {firsts.map((_, j) => firsts.length - 1 - j).filter((i) => i > 0).map((i) => {
        return (
          <div key={i} aria-hidden className="absolute top-0 left-0" style={{ width: `calc(100% - ${pad}px)`, transform: `translate(${i * STACK_STEP}px, ${i * STACK_STEP}px)` }}>
            <PagesPreview pages={[firsts[i]]} width={width} />
          </div>
        );
      })}
      <div className="relative">
        <PagesPreview pages={[firsts[0]]} width={width} />
      </div>
    </div>
  );
}

const groupFilename = () => `fise-grupa-${groupSettings().themeId ?? 'litere'}.pdf`;

export async function downloadGroup(plan: GroupPlan): Promise<void> {
  await downloadPagesPdf(groupPages(plan.names, plan.keys).pages, groupFilename());
}

export const groupFile = (plan: GroupPlan): Promise<File> => pagesPdfFile(groupPages(plan.names, plan.keys).pages, groupFilename());

// ── the buttons: download and „Trimite fișa” (the phone's share menu) ────────────────────────────

interface DemoActionsProps {
  mode: DemoMode;
  name: string;
  namesText: string;
  /** Nothing typed yet: the button points to the field instead of downloading. */
  empty: boolean;
  onEmpty: () => void;
  /** A download asked for before this module was here (or with Enter in the field): run it now. */
  autoStart: boolean;
  onStarted: () => void;
}

export function DemoActions({ mode, name, namesText, empty, onEmpty, autoStart, onStarted }: DemoActionsProps) {
  const { busy, error, run } = useDownload();
  const livePlan = useMemo(() => (mode === 'grupa' && namesText.trim() ? planGroup(namesText) : null), [mode, namesText]);

  const download = useCallback(() => {
    if (empty) return onEmpty();
    void run('download', async () => {
      if (mode === 'copil') {
        const n = name.trim();
        await downloadName(n);
        track('demo_download', { mode: 'copil', count: 1 });
        return `Fișa cu numele ${n} e descărcată.`;
      }
      const plan = planGroup(namesText);
      if (!plan.names.length) {
        onEmpty();
        return;
      }
      await downloadGroup(plan);
      const count = plan.names.length;
      // how many sheets, never the names
      track('demo_download', { mode: 'grupa', count });
      return plan.overFree ? `Gata: fișele primilor ${count} copii.` : count === 1 ? 'Gata: fișa copilului.' : `Gata: ${fise(count)}, câte una pentru fiecare copil.`;
    });
  }, [empty, onEmpty, run, mode, name, namesText]);

  useEffect(() => {
    if (!autoStart) return;
    onStarted();
    download();
  }, [autoStart, onStarted, download]);

  const count = livePlan?.names.length ?? 0;
  const label = busy
    ? 'Se pregătește…'
    : mode === 'copil'
      ? 'Descarcă PDF'
      : !count
        ? 'Descarcă fișele'
        : livePlan?.overFree
          ? `Descarcă fișele primilor ${count} copii`
          : `Descarcă fișele (${copii(count)})`;

  const makeFile = () => (mode === 'copil' ? nameFile(name.trim()) : groupFile(planGroup(namesText)));

  return (
    <>
      <DownloadError message={error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={download} disabled={busy !== null} data-demo-download data-btn="primary" className={DEMO_DOWNLOAD_BTN}>
          {busy ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> : <Download className="w-5 h-5" aria-hidden />}
          {label}
        </button>
        <SharePdfButton makeFile={makeFile} fileKey={mode === 'copil' ? `c:${name.trim()}` : `g:${namesText}`} disabled={empty} className="flex-1 basis-48" />
      </div>
    </>
  );
}
