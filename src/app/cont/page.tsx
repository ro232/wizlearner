'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Crown, KeyRound, LogOut, CreditCard, Receipt, Users, FolderOpen, History } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useWorksheets } from '@/hooks/use-worksheets';
import { ProjectsPanel } from '@/components/account/projects-panel';
import { HistoryPanel } from '@/components/account/history-panel';
import { ChildrenPanel } from '@/components/account/children-panel';
import { TermsBanner } from '@/components/account/terms-consent';
import { DeleteAccountSection } from '@/components/account/delete-account';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { PORTAL_BUTTON, subscriptionSummary } from '@/lib/billing/summary';
import { OPERATOR } from '@/lib/legal';
import { track } from '@/lib/analytics';
import { isReload } from '@/components/billing/checkout-return';
import { OPEN_ACCESS } from '@/lib/open-access';

interface FiscalInvoice {
  stripe_invoice_id: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  status: string;
  oblio_series: string | null;
  oblio_number: string | null;
  oblio_link: string | null;
  storno_link: string | null;
}

const TIER = { free: 'Gratuit', starter: 'Starter', full: 'Complet' } as const;
/** The contact address, once the operator has filled it in (legal.ts returns null until then). */
const CONTACT_EMAIL = OPERATOR.email?.includes('@') ? OPERATOR.email : null;

export default function AccountPage() {
  const { user, profile, loading, signOut, redeemAccessCode, acceptTerms } = useAuth();
  const { worksheets, fetchWorksheets, updateWorksheet, deleteWorksheet } = useWorksheets(user?.id);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState(false);
  const [paidNotice, setPaidNotice] = useState(false);
  const [invoices, setInvoices] = useState<FiscalInvoice[]>([]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured()) return;
    createClient()
      .from('fiscal_invoices')
      .select('stripe_invoice_id, amount, currency, paid_at, status, oblio_series, oblio_number, oblio_link, storno_link')
      .in('status', ['issued', 'refunded', 'refund_partial'])
      .order('paid_at', { ascending: false })
      .then(({ data }) => setInvoices((data as FiscalInvoice[] | null) ?? []));
  }, [user]);

  useEffect(() => {
    if (user) fetchWorksheets();
  }, [user, fetchWorksheets]);

  useEffect(() => {
    const paid = new URLSearchParams(window.location.search).get('plata') === 'ok';
    setPaidNotice(paid);
    // Back from Stripe Checkout after paying. Not counted again when the page is merely reloaded.
    if (paid && !isReload()) track('checkout_return', { result: 'success' });
  }, []);

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /></div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="max-w-md mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Contul tău</h1>
          <p className="mt-2 text-slate-600">Intră în cont ca să vezi abonamentul și fișele salvate.</p>
          <Link href="/auth/login?next=/cont" className="inline-block mt-6"><Button className="h-12 px-6 rounded-xl">Intră în cont</Button></Link>
        </main>
      </div>
    );
  }

  const tier = profile?.tier ?? 'free';
  const summary = subscriptionSummary(profile?.subscription_status, profile?.subscription_period_end, tier);

  const openPortal = async () => {
    setPortalBusy(true);
    setPortalError(false);
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) window.location.href = data.url;
      else setPortalError(true);
    } catch {
      // no answer, or an answer that is not JSON (a server error): never leave the button silent
      setPortalError(true);
    } finally {
      setPortalBusy(false);
    }
  };

  const redeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await redeemAccessCode(code);
    setMsg(res.success ? { ok: true, text: 'Codul a fost activat.' } : { ok: false, text: res.error ?? 'Codul nu a putut fi activat.' });
    if (res.success) setCode('');
  };


  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Contul tău</h1>
            <p className="text-slate-600">{user.email}</p>
          </div>
          <Button variant="outline" onClick={signOut} className="gap-1.5"><LogOut className="w-4 h-4" aria-hidden /> Ieși</Button>
        </div>

        <TermsBanner user={user} onAccept={acceptTerms} />

        {paidNotice && (
          <div className="rounded-2xl bg-green-50 border border-green-200 p-4 text-green-800">
            Mulțumim! Plata a fost primită. Dacă varianta completă nu apare încă, reîncarcă pagina peste câteva secunde.
          </div>
        )}

        <section className="rounded-2xl bg-white shadow p-6 space-y-4">
          <div className="flex items-center gap-2"><Crown className="w-5 h-5 text-brand" aria-hidden /><h2 className="text-lg font-bold text-slate-900">{OPEN_ACCESS && !profile?.stripe_customer_id ? 'Acum totul e gratuit' : `Varianta ta: ${TIER[tier]}`}</h2></div>
          {/* the test period (OPEN_ACCESS): everything is open, so no offer is shown */}
          {OPEN_ACCESS && !profile?.stripe_customer_id ? (
            <p className="text-slate-700">Toate fișele și uneltele sunt deschise, fără plată. <Link href="/preturi" prefetch={false} className="font-semibold text-blue-700 underline">Ce urmează</Link></p>
          ) : summary ? (
            <p className="text-slate-700">
              {summary.text}
              {summary.offerPlans && <> <Link href="/preturi" prefetch={false} onClick={() => track('pricing_click', { source: 'account' })} className="font-semibold text-blue-700 underline">Vezi varianta completă</Link></>}
            </p>
          ) : (
            tier === 'free' && <p className="text-slate-600">Ai varianta gratuită. <Link href="/preturi" prefetch={false} onClick={() => track('pricing_click', { source: 'account' })} className="font-semibold text-blue-700 underline">Vezi varianta completă</Link></p>
          )}
          {profile?.stripe_customer_id && (
            <Button variant="outline" onClick={openPortal} disabled={portalBusy} className="gap-1.5">
              <CreditCard className="w-4 h-4" aria-hidden /> {portalBusy ? 'Se deschide…' : PORTAL_BUTTON}
            </Button>
          )}
          {portalError && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              Pagina de abonament nu s-a putut deschide, iar abonamentul tău a rămas neschimbat. Încearcă din nou peste câteva minute.
              {CONTACT_EMAIL && (
                <> Dacă tot nu merge și vrei să anulezi abonamentul, să schimbi cardul sau să primești o factură, scrie-ne la <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold underline">{CONTACT_EMAIL}</a> de pe adresa contului și rezolvăm noi.</>
              )}
            </p>
          )}
          <form onSubmit={redeem} className="pt-4 border-t border-slate-100">
            <label htmlFor="code" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Cod de acces</label>
            <div className="flex gap-2">
              <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="WIZ-XXXX-XXXX-XXXX" autoComplete="off"
                className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-slate-300 font-mono uppercase text-sm" />
              <Button type="submit" disabled={!code.trim()} className="h-11 gap-1.5"><KeyRound className="w-4 h-4" aria-hidden /> Activează</Button>
            </div>
            {msg && <p className={`mt-2 text-sm ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>{msg.text}</p>}
          </form>
        </section>

        {invoices.length > 0 && (
          <section className="rounded-2xl bg-white shadow p-6">
            <div className="flex items-center gap-2 mb-3"><Receipt className="w-5 h-5 text-slate-500" aria-hidden /><h2 className="text-lg font-bold text-slate-900">Facturi</h2></div>
            <ul className="divide-y divide-slate-100">
              {invoices.map((f) => (
                <li key={f.stripe_invoice_id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-slate-800">
                  <span>
                    <span className="font-medium">{f.oblio_series} {f.oblio_number}</span>
                    {f.paid_at && <span className="text-slate-500"> · {new Date(f.paid_at).toLocaleDateString('ro-RO')}</span>}
                    <span className="text-slate-500"> · {Number(f.amount).toFixed(2)} {f.currency === 'RON' ? 'lei' : f.currency}</span>
                    {f.status === 'refunded' && <span className="text-slate-500"> · rambursată</span>}
                  </span>
                  <span className="flex gap-3 text-sm">
                    {f.oblio_link && <a href={f.oblio_link} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-700 underline">Descarcă factura</a>}
                    {f.storno_link && <a href={f.storno_link} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">Storno</a>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-2xl bg-white shadow p-6">
          <div className="flex items-center gap-2 mb-3"><Users className="w-5 h-5 text-pen" aria-hidden /><h2 className="text-lg font-bold text-slate-900">Copiii mei</h2></div>
          <ChildrenPanel userId={user.id} />
        </section>

        <section className="rounded-2xl bg-white shadow p-6">
          <div className="flex items-center gap-2 mb-3"><FolderOpen className="w-5 h-5 text-pen" aria-hidden /><h2 className="text-lg font-bold text-slate-900">Proiectele mele</h2></div>
          <ProjectsPanel projects={worksheets} onUpdate={(id, patch) => void updateWorksheet(id, patch)} onDelete={(id) => void deleteWorksheet(id)} />
        </section>

        <section className="rounded-2xl bg-white shadow p-6">
          <div className="flex items-center gap-2 mb-3"><History className="w-5 h-5 text-pen" aria-hidden /><h2 className="text-lg font-bold text-slate-900">Descărcate recent</h2></div>
          <HistoryPanel userId={user.id} />
        </section>

        <DeleteAccountSection contactEmail={CONTACT_EMAIL} onSignOut={signOut} />
      </main>
      <Footer />
    </div>
  );
}
