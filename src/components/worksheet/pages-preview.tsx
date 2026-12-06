'use client';

import { useRef, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PageOps } from '@/lib/glyphs/types';
import { drawPageToCanvas } from '@/lib/glyphs/backends/canvas';

interface PagesPreviewProps {
  pages: PageOps[];
  /** CSS width of the page preview in pixels. */
  width?: number;
  className?: string;
  /** Label before the page counter ("Pagina" / "Page"). */
  pageLabel?: string;
  /** Shown over the page when there is nothing to draw yet. */
  emptyMessage?: string | null;
  /** Controlled page index (optional). */
  pageIndex?: number;
  onPageChange?: (index: number) => void;
  /** Called with the canvas each time the page has been drawn (e.g. to copy it into a thumbnail). */
  onDraw?: (canvas: HTMLCanvasElement) => void;
  /** Leaves out the previous/next buttons (a page that shows its own). */
  hideNav?: boolean;
}

/**
 * Draws page descriptions (the same ones the PDF uses) on a canvas, with
 * previous/next navigation. Used by the worksheet generator and the book composer.
 */
export function PagesPreview({ pages, width = 420, className, pageLabel = 'Pagina', emptyMessage = null, pageIndex, onPageChange, onDraw, hideNav = false }: PagesPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDrawRef = useRef(onDraw);
  onDrawRef.current = onDraw;
  const [internalIndex, setInternalIndex] = useState(0);
  const index = pageIndex ?? internalIndex;
  const setIndex = (i: number) => {
    setInternalIndex(i);
    onPageChange?.(i);
  };
  const safeIndex = Math.max(0, Math.min(index, pages.length - 1));
  const page = pages[safeIndex];
  const ratio = page && page.height ? (page.width / page.height).toFixed(4) : '0.7071';

  useEffect(() => {
    if (index !== safeIndex) setIndex(safeIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, safeIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !page) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cssScale = width / page.width; // css px per mm
    canvas.width = Math.round(page.width * cssScale * dpr);
    canvas.height = Math.round(page.height * cssScale * dpr);
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = () => {
      drawPageToCanvas(ctx, page, cssScale * dpr);
      onDrawRef.current?.(canvas);
    };
    draw();
    // Redraw once the worksheet font is available so text matches the PDF.
    if (typeof document !== 'undefined' && 'fonts' in document) {
      Promise.all([document.fonts.load('700 16px Nunito'), document.fonts.load('400 16px Nunito')])
        .then(() => draw())
        .catch(() => undefined);
    }
  }, [page, width]);

  return (
    // A page that sets --sheet-fit (the height left for the sheet) gets a preview that fits it.
    <div className={`relative group w-full mx-auto ${className || ''}`} style={{ maxWidth: `min(${width}px, calc(var(--sheet-fit, 100000px) * ${ratio}))` }}>

      <div key={`${safeIndex}-${pages.length}`} data-sheet className="sheet-in relative rounded-[3px] overflow-hidden bg-white w-full shadow-xl">
        <canvas ref={canvasRef} className="block w-full h-auto" style={{ background: '#fff' }} />
        {emptyMessage && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="px-4 py-2 rounded-full bg-paper text-sm font-bold text-ink shadow-md">{emptyMessage}</span>
          </div>
        )}
      </div>
      {pages.length > 1 && !hideNav && (
        <div className="relative mt-3 flex items-center justify-center gap-3 text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => setIndex(Math.max(0, safeIndex - 1))}
            disabled={safeIndex === 0}
            className="w-11 h-11 rounded-full bg-white border border-line-strong flex items-center justify-center disabled:opacity-40"
            aria-label="Pagina anterioară"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span>
            {pageLabel} {safeIndex + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={() => setIndex(Math.min(pages.length - 1, safeIndex + 1))}
            disabled={safeIndex >= pages.length - 1}
            className="w-11 h-11 rounded-full bg-white border border-line-strong flex items-center justify-center disabled:opacity-40"
            aria-label="Pagina următoare"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
