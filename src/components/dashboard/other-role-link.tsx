'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ROLE_HOME, useRoleStore, type Role } from '@/stores/role-store';
import { PAGE_NAMES } from '@/components/layout/nav-items';

const ASK: Record<Role, string> = { cadru: 'Ești educatoare sau învățătoare?', parinte: 'Ești părinte?' };

/**
 * „Ești părinte? Panoul pentru părinți”: the role is changed here, on the dashboards, never in the
 * menu (which is the same for everyone). The link remembers the other role and opens its dashboard.
 */
export function OtherRoleLink({ to }: { to: Role }) {
  const href = ROLE_HOME[to];
  return (
    <p className="mt-4 text-[15px] text-slate-700" data-other-role={to}>
      {ASK[to]}{' '}
      <Link href={href} onClick={() => useRoleStore.getState().setRole(to)} className="inline-flex items-center gap-1 font-bold text-brand underline decoration-brand/30 underline-offset-2 hover:text-brand-hover">
        {PAGE_NAMES[href as '/panou/cadru' | '/panou/parinte']} <ArrowRight className="w-4 h-4" aria-hidden />
      </Link>
    </p>
  );
}
