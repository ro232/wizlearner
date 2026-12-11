import type { ReactNode } from 'react';

/**
 * The heading of one of the generator's three steps („1. Ce exersezi”, „2. Alege”, „3. Descarcă”):
 * the number in a disc, the name beside it, and room on the right for something small (a count, a reset).
 */
export function StageHeading({ n, children, right, className = '' }: { n: 1 | 2 | 3; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={`flex min-h-9 items-center justify-between gap-3 ${className}`} data-stage={n}>
      <h2 className="flex min-w-0 items-center gap-2.5 text-lg font-bold leading-tight text-ink">
        <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
          {n}
        </span>
        <span className="min-w-0">
          <span className="sr-only">{n}. </span>
          {children}
        </span>
      </h2>
      {right}
    </div>
  );
}
