'use client';

import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { Tier, WorksheetConfig } from '@/types';
import { buildWorksheetPages } from '@/lib/worksheet/layout';
import { useWithIcons } from '@/hooks/use-icons';
import type { PageOps } from '@/lib/glyphs/types';
import { PagesPreview } from './pages-preview';

interface PreviewDialogProps {
  open: boolean;
  onClose: () => void;
  config: WorksheetConfig;
  tier: Tier;
  /** The page on screen, shared with the preview of the generator. */
  pageIndex: number;
  onPageChange: (index: number) => void;
  /** The pages to show instead of the generated ones (the sheet with the teacher's edits on it). */
  pages?: PageOps[];
}

/**
 * The sheet on the whole screen, to read it: the page as large as the window allows, ×2 to look
 * closer (a button, or a double tap on the page), the pages one after another. A native <dialog>:
 * Esc closes it, focus stays inside and goes back where it was. The page is drawn only while open.
 */
export function PreviewDialog({ open, onClose, config, tier, pageIndex, onPageChange, pages: given }: PreviewDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // where a double tap asked to look closer (fractions of the page), to keep that spot in view
  const anchor = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setZoom(1);
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      // the page behind does not scroll under the fingers (iOS scrolls it even under a modal dialog)
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && d.open) d.close();
  }, [open]);

  const closed = () => {
    document.documentElement.style.removeProperty('overflow');
    onClose();
    returnTo.current?.focus({ preventScroll: true });
  };
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('overflow');
    },
    [],
  );

  // the room for the page: measured while open (rotating the phone changes it)
  useEffect(() => {
    const area = areaRef.current;
    if (!open || !area) return;
    const measure = () => setBox({ w: area.clientWidth, h: area.clientHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    return () => observer.disconnect();
  }, [open]);

  const pages = useWithIcons(() => (!open ? [] : given ?? buildWorksheetPages(config, tier)), [open, given, config, tier]).value ?? [];
  const count = pages.length;
  const index = Math.max(0, Math.min(pageIndex, count - 1));
  const page = pages[index];
  const ratio = page && page.height ? page.width / page.height : 210 / 297;
  const pad = 24;
  const fit = box.w && box.h ? Math.max(120, Math.floor(Math.min(box.w - pad, (box.h - pad) * ratio))) : 0;
  const width = fit * zoom;

  useLayoutEffect(() => {
    const area = areaRef.current;
    const a = anchor.current;
    if (!area) return;
    anchor.current = null;
    if (zoom === 1) return;
    const sheetW = width;
    const sheetH = width / ratio;
    const at = a ?? { x: 0.5, y: 0 };
    area.scrollLeft = Math.max(0, pad / 2 + at.x * sheetW - area.clientWidth / 2);
    area.scrollTop = Math.max(0, pad / 2 + at.y * sheetH - area.clientHeight / 2);
  }, [zoom, width, ratio]);

  const toggleZoom = () => setZoom((z) => (z === 1 ? 2 : 1));
  const onDoubleClick = (e: React.MouseEvent) => {
    const sheet = (e.target as HTMLElement).closest('[data-sheet]');
    if (!sheet) return;
    const r = sheet.getBoundingClientRect();
    anchor.current = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    toggleZoom();
  };

  const navButton = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white disabled:opacity-40';

  return (
    <dialog
      ref={ref}
      onClose={closed}
      aria-labelledby="previzualizare-titlu"
      data-testid="preview-dialog"
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-paper p-0 text-ink backdrop:bg-ink/60"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div
            className="flex items-center gap-2 border-b border-line bg-white px-3 py-2"
            style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))', paddingLeft: 'max(0.75rem, env(safe-area-inset-left))', paddingRight: 'max(0.75rem, env(safe-area-inset-right))' }}
          >
            <h2 id="previzualizare-titlu" className="min-w-0 flex-1 truncate font-bold">
              Fișa ta{count > 1 ? <span className="font-semibold text-slate-600"> · pagina {index + 1} din {count}</span> : null}
            </h2>
            <button
              type="button"
              onClick={toggleZoom}
              aria-pressed={zoom === 2}
              data-testid="preview-zoom"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-line-strong bg-white px-3 text-sm font-semibold hover:bg-paper"
            >
              {zoom === 1 ? <ZoomIn className="h-5 w-5" aria-hidden /> : <ZoomOut className="h-5 w-5" aria-hidden />}
              {zoom === 1 ? 'Mărește ×2' : 'Micșorează'}
            </button>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Închide"
              data-testid="preview-close"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line-strong bg-white hover:bg-paper"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {/* scrolls both ways at ×2; fingers can still pinch to zoom */}
          <div ref={areaRef} className="desk min-h-0 flex-1 overflow-auto overscroll-contain" style={{ touchAction: 'pan-x pan-y pinch-zoom' }}>
            <div className="flex min-h-full w-max min-w-full" style={{ padding: pad / 2 }}>
              {fit > 0 && (
                <div className={`m-auto ${zoom === 1 ? 'cursor-zoom-in' : 'cursor-zoom-out'}`} style={{ width }} onDoubleClick={onDoubleClick}>
                  <PagesPreview pages={pages} width={width} pageIndex={index} onPageChange={onPageChange} hideNav />
                </div>
              )}
            </div>
          </div>

          {count > 1 && (
            <div
              className="flex items-center justify-center gap-4 border-t border-line bg-white px-3 py-2 text-sm font-semibold text-slate-700"
              style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
            >
              <button type="button" onClick={() => onPageChange(Math.max(0, index - 1))} disabled={index === 0} className={navButton} aria-label="Pagina anterioară">
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <span aria-live="polite">
                Pagina {index + 1} / {count}
              </span>
              <button type="button" onClick={() => onPageChange(Math.min(count - 1, index + 1))} disabled={index >= count - 1} className={navButton} aria-label="Pagina următoare">
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

interface PreviewThumbProps {
  /** In view: the main preview is off screen and nothing is being typed. */
  shown: boolean;
  /** The sheet changed and its copy is being redrawn. */
  updating: boolean;
  /** Changed since the big preview was last seen (a small dot, and a word for screen readers). */
  changed: boolean;
  onOpen: () => void;
}

/**
 * Phones and tablets: a small copy of the sheet in the bar at the bottom, beside „Descarcă PDF”, while the
 * settings scroll: every change is seen at once and nothing on the page is covered. A tap opens the sheet on the whole screen. The canvas is filled by
 * the generator from the big preview (one drawing of the sheet, copied), not drawn a second time.
 */
export const PreviewThumb = forwardRef<HTMLCanvasElement, PreviewThumbProps>(function PreviewThumb({ shown, updating, changed, onOpen }, canvasRef) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Mărește previzualizarea"
      aria-hidden={!shown || undefined}
      tabIndex={shown ? 0 : -1}
      data-testid="preview-thumb"
      data-updating={updating || undefined}
      className={`relative w-[54px] shrink-0 rounded-md bg-white p-0.5 shadow-md ring-1 transition-shadow duration-200 motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        updating ? 'ring-2 ring-brand' : changed ? 'ring-2 ring-pencil' : 'ring-line-strong'
      } ${shown ? '' : 'hidden'}`}
    >
      <canvas ref={canvasRef} width={100} height={141} className={`block h-auto w-full rounded-[2px] bg-white transition-opacity duration-150 ${updating ? 'opacity-60' : 'opacity-100'}`} />
      {updating && (
        <span aria-hidden className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-[3px] border-brand/30 border-t-brand motion-reduce:animate-none" />
      )}
      {changed && !updating && <span aria-hidden className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-pen" />}
      <span className="sr-only" aria-live="polite">
        {shown && changed ? 'Fișa s-a schimbat' : ''}
      </span>
    </button>
  );
});
