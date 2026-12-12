'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Download, PencilLine, UserRound } from 'lucide-react';
import { useDownload } from '@/hooks/use-download';
import { DownloadError } from '@/components/worksheet/download-error';
import type { SeoSheet } from '@/lib/seo/catalog';
import { downloadPagesPdf } from '@/lib/pdf/actions';

/**
 * The page's own sheet is given away as it is (one page). Changing it — the child's name,
 * more letters, more pages — opens the generator, where the usual plan limits apply.
 * From a card of „Fișe gata făcute” (/cauta, /fise-de-sezon) the address says which: ?descarca=1
 * downloads the sheet as the page opens, ?editeaza=1 goes on to the generator.
 *
 * Light on purpose (the page is a landing page, often opened on a phone): the sheet comes from the page, and the
 * sheet engine, its pictures and the generator's store are fetched only when a button is pressed.
 */
export function SheetActions({ sheet }: { sheet: Pick<SeoSheet, 'slug' | 'label' | 'kind' | 'config'> }) {
  const router = useRouter();
  const { busy: busyWith, error, run } = useDownload();
  const busy = busyWith !== null;
  const asked = useRef(false);

  const download = () =>
    run('download', async () => {
      // the sheet engine and its pictures come with the click: the page itself shows a picture of the sheet (fisa.svg)
      const [{ buildWorksheetPages }, { withIcons }] = await Promise.all([import('@/lib/worksheet/layout'), import('@/lib/hints/icons')]);
      const pages = await withIcons(() => buildWorksheetPages(sheet.config, 'full').slice(0, 1));
      await downloadPagesPdf(pages, `fisa-${sheet.slug}.pdf`);
      return `„${sheet.label}” e descărcată. Spor la scris!`;
    });

  const edit = async () => {
    const { useWorksheetStore } = await import('@/stores/worksheet-store');
    useWorksheetStore.setState({ config: sheet.config });
    router.push('/generator');
  };

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('editeaza') === '1') return void edit();
    if (params.get('descarca') === '1') {
      window.history.replaceState(null, '', window.location.pathname);
      download();
    }
    // once, as the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
      <DownloadError message={error} className="sm:basis-full" />
      <button type="button" onClick={download} disabled={busy} data-btn="primary" className="inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-12 px-7 rounded-xl text-base disabled:opacity-60">
        <Download className="w-5 h-5" aria-hidden /> {busy ? 'Se pregătește…' : 'Descarcă PDF gratuit'}
      </button>
      <button type="button" onClick={() => void edit()} className="inline-flex items-center justify-center gap-2 whitespace-nowrap h-14 px-6 rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper">
        <PencilLine className="w-5 h-5" aria-hidden /> Personalizează
      </button>
      {sheet.kind === 'litere' && (
        <a href="/nume" className="inline-flex items-center justify-center gap-2 whitespace-nowrap h-14 px-4 font-bold text-brand underline decoration-brand/30 underline-offset-4 hover:text-brand">
          <UserRound className="w-5 h-5" aria-hidden /> Cu numele copilului
        </a>
      )}
    </div>
  );
}
