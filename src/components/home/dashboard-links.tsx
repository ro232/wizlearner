'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { ROLE_HOME, useRoleStore, type Role } from '@/stores/role-store';

/**
 * On the home page (by the headline on a computer, under the tiles on a phone): the two dashboards, as small links. A click remembers the role in this
 * browser (and on the profile, for a signed-in person), as the former role cards did; the one
 * chosen before carries a check mark. Plain links, so they work before the page's scripts load.
 */
const LINKS: { role: Role; text: string }[] = [
  { role: 'cadru', text: 'Panoul pentru cadre didactice' },
  { role: 'parinte', text: 'Panoul pentru părinți' },
];

export function DashboardLinks({ className = '' }: { className?: string }) {
  // null until the stored role is read, after the first render: the server HTML has no mark
  const role = useRoleStore((s) => s.role);
  return (
    <p className={`mt-5 flex flex-col gap-x-6 text-[15px] text-slate-600 sm:flex-row sm:flex-wrap sm:items-center ${className}`}>
      <span className="pt-2 sm:py-2.5">Toate uneltele pe un singur ecran:</span>
      <span className="flex flex-col gap-x-6 sm:flex-row sm:flex-wrap">
        {LINKS.map((l) => (
          <Link
            key={l.role}
            href={ROLE_HOME[l.role]}
            data-role-card={l.role}
            onClick={() => useRoleStore.getState().setRole(l.role)}
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand hover:text-brand-hover hover:underline"
          >
            {l.text}
            {role === l.role && (
              <>
                <Check className="w-4 h-4" aria-hidden />
                <span className="sr-only">Rolul ales acum</span>
              </>
            )}
          </Link>
        ))}
      </span>
    </p>
  );
}
