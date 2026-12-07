'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { isDeleteConfirmation } from '@/lib/account/delete-account';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where the browser lands after a deletion; the home page shows the confirmation. */
export const DELETED_REDIRECT = '/?cont=sters';

/**
 * „Șterge contul”: the danger zone at the bottom of /cont and its confirmation dialog.
 * `onSignOut` clears the session in this browser once the server has deleted the account.
 */
export function DeleteAccountSection({ contactEmail, onSignOut }: { contactEmail: string | null; onSignOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="danger-title" className="rounded-2xl border border-red-200 bg-white shadow p-6 space-y-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-5 h-5 text-red-600" aria-hidden />
        <h2 id="danger-title" className="text-lg font-bold text-slate-900">Ștergerea contului</h2>
      </div>
      <p className="text-slate-700 text-sm">Ștergi contul și tot ce ai salvat în el. Nu se mai poate recupera.</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 font-semibold text-red-700 hover:bg-red-50"
      >
        <Trash2 className="w-4 h-4" aria-hidden /> Șterge contul
      </button>
      {open && createPortal(<DeleteAccountDialog contactEmail={contactEmail} onSignOut={onSignOut} onClose={() => setOpen(false)} />, document.body)}
    </section>
  );
}

function DeleteAccountDialog({ contactEmail, onSignOut, onClose }: { contactEmail: string | null; onSignOut: () => Promise<void>; onClose: () => void }) {
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ text: string; contact?: boolean } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = busy ? () => undefined : onClose;
  const ready = isDeleteConfirmation(word);

  // A real dialog: Escape closes, Tab stays inside, the page does not scroll, focus returns.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    inputRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return e.preventDefault();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ confirm: word }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; code?: string };
      if (res.ok && data.ok) {
        try {
          await onSignOut();
        } catch {
          /* the account is gone; the session cookies were cleared by the server */
        }
        window.location.assign(DELETED_REDIRECT);
        return;
      }
      if (res.status === 503) setProblem({ text: 'Ștergerea nu e disponibilă acum.', contact: true });
      else if (res.status === 401) setProblem({ text: 'Sesiunea a expirat. Intră din nou în cont și încearcă iar.' });
      else setProblem({ text: data.error ?? 'Nu am putut șterge contul. Încearcă din nou peste câteva minute.', contact: true });
    } catch {
      setProblem({ text: 'Nu am primit răspuns. Verifică legătura la internet și încearcă din nou.' });
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => closeRef.current()} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="relative w-full max-w-md max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl"
      >
        <button type="button" onClick={() => closeRef.current()} disabled={busy} aria-label="Închide" className="absolute top-2 right-2 w-11 h-11 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100">
          <X className="w-5 h-5" aria-hidden />
        </button>
        <h2 id="delete-title" className="pr-10 text-xl font-bold text-slate-900">Ștergi contul?</h2>
        <div id="delete-desc" className="mt-3 space-y-3 text-sm text-slate-700">
          <p>Se șterg definitiv:</p>
          <ul className="list-disc pl-5 space-y-0.5">
            <li>contul și adresa de e-mail;</li>
            <li>fișele și caietele salvate;</li>
            <li>copiii salvați la „Copiii mei”;</li>
            <li>istoricul descărcărilor.</li>
          </ul>
          <p>Dacă ai un abonament activ, îl anulăm înainte, ca să nu mai fii taxat. Facturile se păstrează cât cere legea.</p>
          <p className="font-semibold text-red-700">Ștergerea nu poate fi anulată.</p>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label htmlFor="delete-confirm" className="block text-sm font-medium text-slate-800">
            Scrie <b>ȘTERGE</b> ca să confirmi
          </label>
          <input
            ref={inputRef}
            id="delete-confirm"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={busy}
            className="w-full h-11 px-3 rounded-xl border border-slate-300 text-base uppercase tracking-wider"
          />
          {problem && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              {problem.text}
              {problem.contact && (contactEmail
                ? <> Scrie-ne la <a href={`mailto:${contactEmail}?subject=${encodeURIComponent('Ștergerea contului')}`} className="font-semibold underline">{contactEmail}</a> de pe adresa contului și îl ștergem noi.</>
                : <> Scrie-ne de pe adresa contului, la adresa de contact din subsolul paginii, și îl ștergem noi.</>)}
            </p>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <button type="button" onClick={() => closeRef.current()} disabled={busy} className="h-11 rounded-xl border border-slate-300 px-4 font-semibold text-slate-800 hover:bg-slate-50">
              Renunț
            </button>
            <button
              type="submit"
              disabled={!ready || busy}
              aria-describedby={ready ? undefined : 'delete-reason'}
              className="h-11 rounded-xl bg-red-600 px-4 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {busy ? 'Se șterge…' : 'Șterge definitiv contul'}
            </button>
          </div>
          {!ready && <p id="delete-reason" className="text-xs text-slate-500 sm:text-right">Butonul se activează după ce scrii ȘTERGE.</p>}
        </form>
      </div>
    </div>
  );
}
