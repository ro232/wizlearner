import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { libraryHref } from '@/lib/catalog/browse';
import type { Filters } from '@/lib/catalog/search';

/**
 * „Vezi toate fișele, cu filtre”: the way from another page that lists sheets (/fise, /fise-de-lucru, /capitole,
 * /programa, /caiete, /fise-de-sezon) to the one library („Fișe”, /cauta), with that page's own filter already on
 * (the free sheets, a class, a season). On the first screen of each of them.
 */
export function LibraryLink({ filters, className = '' }: { filters?: Partial<Filters>; className?: string }) {
  return (
    <Link
      href={libraryHref(filters)}
      prefetch={false}
      data-library-link
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-brand bg-brand-soft px-4 text-[15px] font-bold text-brand hover:bg-white ${className}`}
    >
      Vezi toate fișele, cu filtre <ArrowRight className="w-4 h-4 shrink-0" aria-hidden />
    </Link>
  );
}
