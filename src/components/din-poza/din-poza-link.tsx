import Link from 'next/link';
import { Camera } from 'lucide-react';
import { DIN_POZA_PATH, dinPozaEnabled } from '@/lib/din-poza/flag';

/** „Din poză (test)” under step 1 of the generator: only while NEXT_PUBLIC_DIN_POZA=1 (not in the menu yet). */
export function DinPozaLink() {
  if (!dinPozaEnabled()) return null;
  return (
    <Link href={DIN_POZA_PATH} prefetch={false} data-din-poza-link className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-brand underline-offset-2 hover:underline">
      <Camera className="h-4 w-4 shrink-0" aria-hidden /> Fă fișa dintr-o poză
    </Link>
  );
}
