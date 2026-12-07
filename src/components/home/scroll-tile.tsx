'use client';

import type { MouseEvent, ReactNode } from 'react';

/**
 * A tile that leads to a part of the same page: a plain anchor (#id), so it works before the
 * page's scripts have loaded; with them, the page glides there and the cursor is put in the first
 * field of that part (on a phone the keyboard opens, ready for the name).
 */
export function ScrollTile({ href, target, className, children, ...rest }: { href: string; target: string; className: string; children: ReactNode; 'data-tile'?: string }) {
  const go = (ev: MouseEvent<HTMLAnchorElement>) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    const section = document.getElementById(target);
    if (!section) return;
    ev.preventDefault();
    const field = section.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]), textarea');
    // focused inside the tap itself (a phone opens the keyboard only then), without its own jump
    field?.focus({ preventScroll: true });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <a href={href} onClick={go} className={className} {...rest}>
      {children}
    </a>
  );
}
