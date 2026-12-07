'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

/**
 * After „Șterge contul” the browser lands on /?cont=sters: one line confirming it. The address is
 * cleaned right away, so a reload or a shared link does not show it again.
 */
export function AccountDeletedNotice() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('cont') !== 'sters') return;
    setVisible(true);
    url.searchParams.delete('cont');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);
  if (!visible) return null;
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-4">
      <div role="status" className="relative flex items-start gap-2 rounded-2xl border border-green-200 bg-green-50 p-4 pr-12 text-green-900">
        <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />
        <p>Contul tău a fost șters, împreună cu tot ce era salvat în el. Fișele gratuite merg în continuare și fără cont.</p>
        <button type="button" onClick={() => setVisible(false)} aria-label="Închide" className="absolute top-1.5 right-1.5 w-10 h-10 rounded-full flex items-center justify-center hover:bg-green-100">
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
