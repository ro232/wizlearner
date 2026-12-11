'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

export interface ConfirmAction {
  label: string;
  onClick: () => void;
  /** The main choice (filled); the others are outlined. */
  primary?: boolean;
  testId?: string;
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children?: ReactNode;
  actions: ConfirmAction[];
  /** Esc, or the close request of the browser: the safe choice. */
  onCancel: () => void;
  testId?: string;
}

/**
 * A question asked inside the page (never window.confirm/alert, which some browsers block and which
 * look like the browser's, not the site's). A native modal <dialog>: above everything, even above
 * another open dialog; Esc is the safe choice; the focus comes back where it was.
 */
export function ConfirmDialog({ open, title, children, actions, onCancel, testId }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    } else if (!open && d.open) {
      d.close();
      returnTo.current?.focus({ preventScroll: true });
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-testid={testId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/60"
    >
      {open && (
        <div className="space-y-4 p-5">
          <h2 id={titleId} className="text-lg font-bold leading-snug">
            {title}
          </h2>
          {children && <div className="space-y-2 text-sm text-slate-700">{children}</div>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.onClick}
                data-testid={a.testId}
                className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  a.primary ? 'bg-brand text-white hover:bg-brand-hover' : 'border border-line-strong bg-white text-ink hover:bg-paper'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
