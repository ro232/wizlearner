'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileCheck2, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { hasAcceptedTerms, termsBannerKey } from '@/lib/terms';

/**
 * „Am citit și accept Termenii și Politica de confidențialitate”, unticked by default. The links
 * open in a new tab, so whatever was typed in the form stays. `reason` is the short line that says
 * why a button is grey; it is linked to those buttons with aria-describedby="terms-reason".
 */
export function TermsCheckbox({ checked, onChange, reason, disabled }: { checked: boolean; onChange: (v: boolean) => void; reason?: string; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="terms-accept" className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
        <input
          id="terms-accept"
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-blue-600"
        />
        <span>
          Am citit și accept{' '}
          <Link href="/termeni" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">Termenii</Link>
          {' '}și{' '}
          <Link href="/confidentialitate" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">Politica de confidențialitate</Link>
        </span>
      </label>
      {!checked && reason && (
        <p id="terms-reason" className="pl-[30px] text-xs text-amber-800">{reason}</p>
      )}
    </div>
  );
}

function bannerDismissed(userId: string): boolean {
  try {
    return window.localStorage.getItem(termsBannerKey(userId)) === '1';
  } catch {
    return false;
  }
}

function dismissBanner(userId: string) {
  try {
    window.localStorage.setItem(termsBannerKey(userId), '1');
  } catch {
    /* private window: the banner may come back next time, which is harmless */
  }
}

/**
 * For accounts made before the checkbox existed: one small banner on /cont, asked once (closing it
 * is remembered in this browser). It never blocks the page.
 */
export function TermsBanner({ user, onAccept }: { user: User; onAccept: () => Promise<boolean> }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setVisible(!hasAcceptedTerms(user) && !bannerDismissed(user.id));
  }, [user]);

  if (!visible) return null;

  const accept = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onAccept();
    setBusy(false);
    if (ok) {
      dismissBanner(user.id);
      setVisible(false);
    } else setFailed(true);
  };

  const close = () => {
    dismissBanner(user.id);
    setVisible(false);
  };

  return (
    <section role="region" aria-label="Acceptarea termenilor" data-testid="terms-banner" className="relative rounded-2xl border border-blue-200 bg-blue-50 p-4 pr-12 text-sm text-slate-800">
      <button type="button" onClick={close} aria-label="Închide" className="absolute top-1.5 right-1.5 w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-blue-100">
        <X className="w-4 h-4" aria-hidden />
      </button>
      <div className="flex items-start gap-2">
        <FileCheck2 className="w-5 h-5 mt-0.5 shrink-0 text-blue-700" aria-hidden />
        <div className="space-y-2">
          <p>
            Contul tău a fost creat înainte să cerem acordul explicit. Te rugăm să citești{' '}
            <Link href="/termeni" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">Termenii</Link> și{' '}
            <Link href="/confidentialitate" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">Politica de confidențialitate</Link> și să ni-l dai.
          </p>
          <button type="button" onClick={accept} disabled={busy} className="inline-flex h-10 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
            {busy ? 'Se salvează…' : 'Am citit și accept'}
          </button>
          {failed && <p role="alert" className="text-red-700">Nu am putut salva acordul. Încearcă din nou peste câteva minute.</p>}
        </div>
      </div>
    </section>
  );
}
