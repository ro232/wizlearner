import { BookOpenCheck, Gift, LockKeyhole, UserRoundX, type LucideIcon } from 'lucide-react';
import { OPEN_ACCESS } from '@/lib/open-access';

/**
 * Four short facts right under the hero's button. Each one is true of the site as it is built:
 *   - „După programa școlară”: the sheets follow the school programmes (/programa lists them by competence).
 *   - „Fără cont”: the demo, /nume and the generator make and download a sheet without an account.
 *   - „Numele copilului rămâne pe dispozitivul tău”: the demo draws the sheet and builds the PDF in the
 *     browser; analytics gets „the demo was used”, never what was typed (lib/analytics.ts), and
 *     „Mai multe opțiuni” carries the name in the address fragment, which no server receives.
 *   - „Gratuit acum”: only during the open test period (lib/open-access.ts). Otherwise „Prima fișă
 *     gratuită”: the name sheet is free on every plan.
 * A server component: no script of its own.
 */
const ITEMS: { icon: LucideIcon; text: string }[] = [
  { icon: BookOpenCheck, text: 'După programa școlară' },
  { icon: UserRoundX, text: 'Fără cont' },
  { icon: LockKeyhole, text: 'Numele copilului rămâne pe dispozitivul tău' },
  { icon: Gift, text: OPEN_ACCESS ? 'Gratuit acum' : 'Prima fișă gratuită' },
];

export function TrustBand() {
  return (
    <ul className="grid gap-x-8 gap-y-2 sm:max-md:grid-cols-[auto_auto] lg:grid-cols-[auto_auto] justify-start" data-trust>
      {ITEMS.map((i) => (
        <li key={i.text} className="flex items-center gap-2.5 text-sm min-[390px]:text-[15px] leading-snug text-slate-700">
          <i.icon className="h-[18px] w-[18px] shrink-0 text-brand" strokeWidth={1.8} aria-hidden />
          {i.text}
        </li>
      ))}
    </ul>
  );
}
