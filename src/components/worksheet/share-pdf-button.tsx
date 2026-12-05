'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Share2 } from 'lucide-react';
import { useDownload } from '@/hooks/use-download';
import { canSharePdf, sharePdfFile } from '@/lib/share-pdf';

interface SharePdfButtonProps {
  /** Makes the PDF file (the same one the download button saves). */
  makeFile: () => Promise<File>;
  /** Changes whenever the sheet changes: a file made for an older sheet is never shared. */
  fileKey: string;
  disabled?: boolean;
  className?: string;
}

/**
 * „Trimite pe WhatsApp”, next to a download button: hands the PDF to the phone's share sheet
 * (WhatsApp, e-mail, Drive…). Shown only where the browser can share a file (phones and tablets);
 * elsewhere it renders nothing. Nothing is loaded until it is pressed.
 */
export function SharePdfButton({ makeFile, fileKey, disabled, className = '' }: SharePdfButtonProps) {
  // decided after mount: the server HTML never has the button, so there is no hydration mismatch
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(canSharePdf()), []);
  const { busy, run } = useDownload<'share'>();
  /** A file made but not shared yet (the browser wanted a fresh tap). */
  const ready = useRef<{ key: string; file: File } | null>(null);
  const [needsTap, setNeedsTap] = useState(false);
  useEffect(() => {
    ready.current = null;
    setNeedsTap(false);
  }, [fileKey]);

  if (!supported) return null;

  const share = () => {
    const cached = ready.current?.key === fileKey ? ready.current.file : null;
    ready.current = null;
    setNeedsTap(false);
    // the share sheet is opened inside the tap itself (no await before it): browsers require that
    void run('share', async () => {
      const file = cached ?? (await makeFile());
      const result = await sharePdfFile(file);
      if (result === 'needs-tap') {
        ready.current = { key: fileKey, file };
        setNeedsTap(true);
        return 'Fișa e gata. Apasă din nou „Trimite” ca să o trimiți.';
      }
    });
  };

  return (
    <button
      type="button"
      onClick={share}
      disabled={disabled || busy !== null}
      data-share-pdf
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${className}`}
    >
      {busy ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> : <Share2 className="w-5 h-5" aria-hidden />}
      {busy ? 'Se pregătește…' : needsTap ? 'Trimite acum' : 'Trimite pe WhatsApp'}
    </button>
  );
}
