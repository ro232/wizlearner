'use client';

import { useMemo } from 'react';
import type { WorksheetConfig, Tier } from '@/types';
import { buildWorksheetPages, hasContent } from '@/lib/worksheet/layout';
import { apartFromPictures } from '@/lib/hints/icons';
import { useWithIcons } from '@/hooks/use-icons';
import type { PageOps } from '@/lib/glyphs/types';
import { PagesPreview } from './pages-preview';

interface WorksheetPreviewProps {
  config: WorksheetConfig;
  tier?: Tier;
  className?: string;
  /** CSS width of the page preview in pixels. */
  width?: number;
  /** Shown on the blank page while there is nothing to practise yet. */
  emptyMessage?: string;
  /** Controlled page index (optional). */
  pageIndex?: number;
  onPageChange?: (index: number) => void;
  /** Called with the canvas each time the page has been drawn. */
  onDraw?: (canvas: HTMLCanvasElement) => void;
  /** The pages to draw instead of the generated ones (the sheet with the teacher's edits on it). */
  pages?: PageOps[];
}

/**
 * Live preview. It draws the very same page description the PDF uses, so the
 * printout matches the screen.
 */
export function WorksheetPreview({ config, tier = 'free', className, width = 420, emptyMessage = 'Alege ce exersăm ca să vezi fișa', pageIndex, onPageChange, onDraw, pages: given }: WorksheetPreviewProps) {
  // built with its pictures (fetched first when they are not here yet; the previous sheet stays meanwhile)
  const built = useWithIcons(() => (given ? null : buildWorksheetPages(config, tier)), [given, config, tier]).value;
  const pages = given ?? built ?? [];
  const isEmpty = useMemo(() => apartFromPictures(() => !hasContent(config, tier)), [config, tier]);
  return (
    <PagesPreview
      pages={pages}
      width={width}
      className={className}
      pageLabel="Pagina"
      emptyMessage={isEmpty ? emptyMessage : null}
      pageIndex={pageIndex}
      onPageChange={onPageChange}
      onDraw={onDraw}
    />
  );
}
