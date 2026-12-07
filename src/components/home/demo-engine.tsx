'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { WorksheetPreview } from '@/components/worksheet/worksheet-preview';
import { generateWorksheetPDF } from '@/lib/pdf/actions';
import { worksheetPdfFile } from '@/lib/share-pdf';
import { demoNameSheet } from '@/lib/name-sheet';
import { useDownload } from '@/hooks/use-download';
import { DownloadError } from '@/components/worksheet/download-error';
import { SharePdfButton } from '@/components/worksheet/share-pdf-button';
import { track } from '@/lib/analytics';
import { DEMO_DOWNLOAD_BTN } from './demo-samples';

// analytics is loaded with the engine too (the home page's first load stays as it was)
export { track };

/**
 * The heavy half of the home page's demo: the sheet engine, the canvas preview and the PDF code.
 * The home page loads this module only with a dynamic import (when the demo is used, or once the
 * page is idle), never in its first load. The sheet is the very one /nume makes, with its defaults.
 */

/** The same tier /nume uses for the name sheet (it is free on purpose). */
const NAME_TIER = 'full' as const;

export function NamePreview({ name, width }: { name: string; width: number }) {
  const config = useMemo(() => demoNameSheet(name), [name]);
  return <WorksheetPreview config={config} tier={NAME_TIER} width={width} />;
}

async function downloadName(name: string): Promise<void> {
  await generateWorksheetPDF(demoNameSheet(name), NAME_TIER);
}

const nameFile = (name: string): Promise<File> => worksheetPdfFile(demoNameSheet(name), NAME_TIER);

// ── the buttons: download and „Trimite fișa” (the phone's share menu) ────────────────────────────

interface DemoActionsProps {
  name: string;
  /** Nothing typed yet: the button points to the field instead of downloading. */
  empty: boolean;
  onEmpty: () => void;
  /** A download asked for before this module was here (or with Enter in the field): run it now. */
  autoStart: boolean;
  onStarted: () => void;
}

export function DemoActions({ name, empty, onEmpty, autoStart, onStarted }: DemoActionsProps) {
  const { busy, error, run } = useDownload();

  const download = useCallback(() => {
    if (empty) return onEmpty();
    void run('download', async () => {
      const n = name.trim();
      await downloadName(n);
      // that a sheet was downloaded, never the name
      track('demo_download', { mode: 'copil', count: 1 });
      return `Fișa cu numele ${n} e descărcată.`;
    });
  }, [empty, onEmpty, run, name]);

  useEffect(() => {
    if (!autoStart) return;
    onStarted();
    download();
  }, [autoStart, onStarted, download]);

  return (
    <>
      <DownloadError message={error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={download} disabled={busy !== null} data-demo-download data-btn="primary" className={DEMO_DOWNLOAD_BTN}>
          {busy ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> : <Download className="w-5 h-5" aria-hidden />}
          {busy ? 'Se pregătește…' : 'Descarcă PDF'}
        </button>
        <SharePdfButton makeFile={() => nameFile(name.trim())} fileKey={`c:${name.trim()}`} disabled={empty} className="flex-1 basis-48" />
      </div>
    </>
  );
}
