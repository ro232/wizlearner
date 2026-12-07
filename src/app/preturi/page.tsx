import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { SubscribeButton } from '@/components/billing/subscribe-button';
import { CheckoutCancelTracker } from '@/components/billing/checkout-return';
import { PLANS, billingConfigured, planPriceId, warnIfBillingHalfConfigured } from '@/lib/billing/plans';
import { stripe } from '@/lib/stripe';
import { BRAND_NAME } from '@/lib/brand';
import { OPEN_ACCESS } from '@/lib/open-access';
import { CLASS_SCOPE, HOMEWORK_ENABLED, PLANNED_PRICES } from '@/lib/features';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { sheetCountText } from '@/lib/catalog/count';

export const metadata: Metadata = { title: OPEN_ACCESS ? `Prețuri: acum totul e gratuit · ${BRAND_NAME}` : `Prețuri · ${BRAND_NAME}` };
export const revalidate = 3600; // prices come from Stripe; refresh hourly

const FREE = [
  'Literele A–E (și Ă, Â), cifrele 0–5, trei forme și trei exerciții grafice',
  'Matematică până la 10: operații, probleme cu imagini, bani, ceasul la ore fixe',
  'Prima fișă din fiecare tip: sunete, silabe, citire, sortare, labirint, mediu',
  'Codul competenței din programă, tipărit pe fișă',
  'Planificarea calendaristică: o vezi toată și descarci PDF-ul pentru modulul 1',
  'Planșe și cartonașe pentru literele A–E, o diplomă',
  'Fișe pentru grupă: încearcă cu 3 copii',
  'Fișa cu numele copilului și calendarul de Advent',
];
const FULL = [
  `Toate fișele, ${CLASS_SCOPE}, cu toate variantele`,
  'Tot alfabetul, de tipar și de mână, și orice cuvânt de trasat',
  'Matematică până la 1 000 000, cu exerciții noi oricând',
  'Evaluări pe clasă, cu pagină de răspunsuri și calificative orientative',
  'Planificarea calendaristică pe tot anul, în Word și PDF',
  'Fișe pentru toată grupa, până la 40 de copii, cu numele fiecăruia',
  ...(HOMEWORK_ENABLED ? ['Tema trimisă părinților ca link sau cod QR'] : []),
  'Planșe, cartonașe, jetoane și diplome pentru toată grupa',
  'Fișele salvate în cont și caietul cu numele copilului',
];

function formatPrice(amount: number | null, currency: string): string {
  if (amount === null) return '';
  return new Intl.NumberFormat('ro-RO', { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: amount % 100 ? 2 : 0 }).format(amount / 100);
}

/**
 * Prices are shown (and the subscribe buttons with them) only when payments can be completed end
 * to end: Stripe key, a price, the webhook secret and the Supabase service role. Until then the
 * page keeps saying "Plata online vine în curând"; what is missing is written to the server log only.
 */
async function loadPrices(): Promise<Record<string, string>> {
  if (!billingConfigured()) {
    warnIfBillingHalfConfigured('/preturi');
    return {};
  }
  const out: Record<string, string> = {};
  await Promise.all(
    PLANS.filter((p) => planPriceId(p)).map(async (p) => {
      try {
        const price = await stripe().prices.retrieve(planPriceId(p)!);
        out[p.id] = formatPrice(price.unit_amount, price.currency);
      } catch {
        /* a missing price just hides that plan */
      }
    }),
  );
  return out;
}

/**
 * The test period (OPEN_ACCESS, on the live site): everything is free and nobody can pay, so the
 * page says just that: what is included, that a paid plan comes later at the prices already
 * decided, and that nobody is charged without choosing it. No plans, no limits, no payment words.
 */
function OpenAccessPricing() {
  const included = [
    `${sheetCountText().replace(/^p/, 'P')} gata făcute, ${CLASS_SCOPE}, cu toate variantele și cu răspunsuri unde au`,
    `${PAGE_NAMES['/generator']}: tot alfabetul, de tipar și de mână, cifrele, matematica, orice cuvânt de trasat`,
    'Numele copilului pe fișă și fișe pentru toată grupa, cu numele fiecărui copil',
    'Evaluări pe clasă și testele de antrenament pentru Evaluarea Națională, clasa a II-a',
    'Planificarea calendaristică pe tot anul, în Word și PDF',
    'Planșe, cartonașe și diplome, caiete întregi de printat',
  ];
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-[72px]" data-open-access>
      <h1 className="text-[34px] sm:text-5xl font-bold tracking-[-0.03em] text-ink">Acum totul e gratuit</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-700">
        {BRAND_NAME} e în perioada de început: toate fișele și toate uneltele sunt deschise pentru oricine, fără cont și fără card.
      </p>

      <section className="mt-10 rounded-2xl border border-line bg-white p-6 sm:p-8" aria-labelledby="inclus-titlu">
        <h2 id="inclus-titlu" className="text-xl font-bold text-ink">Ce poți folosi acum, gratuit</h2>
        <ul className="mt-4 space-y-2.5">
          {included.map((f) => <li key={f} className="flex gap-2 text-slate-700"><Check className="w-4 h-4 mt-1 text-brand shrink-0" aria-hidden />{f}</li>)}
        </ul>
        <Link href="/generator" prefetch={false} data-btn="primary" className="mt-6 inline-flex min-h-12 items-center justify-center px-6 text-base">{PAGE_NAMES['/generator']}</Link>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-paper p-6 sm:p-8" aria-labelledby="mai-tarziu-titlu">
        <h2 id="mai-tarziu-titlu" className="text-xl font-bold text-ink">Mai târziu: un abonament, doar dacă îl alegi</h2>
        <p className="mt-3 text-slate-700 leading-relaxed">
          Când perioada de început se încheie, va exista și un abonament pentru cine vrea tot: <strong className="text-ink">{PLANNED_PRICES.monthly}</strong> sau{' '}
          <strong className="text-ink">{PLANNED_PRICES.yearly}</strong>, {PLANNED_PRICES.vat}. Îl vom anunța pe site înainte.
        </p>
        <p className="mt-3 text-slate-700 leading-relaxed">
          Nu îți cerem niciun card acum și nu plătește nimeni nimic fără să aleagă singur abonamentul.
        </p>
      </section>
    </main>
  );
}

export default async function PricingPage() {
  if (OPEN_ACCESS) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <OpenAccessPricing />
        <Footer />
      </div>
    );
  }
  const prices = await loadPrices();
  const live = PLANS.filter((p) => prices[p.id]);
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <CheckoutCancelTracker />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-[72px]">
        <h1 className="text-[34px] sm:text-5xl font-bold tracking-[-0.03em] text-ink text-center">Prețuri</h1>
        <p className="mt-4 mx-auto max-w-2xl text-center text-lg leading-relaxed text-slate-600">Începi gratuit. Treci la varianta completă când vrei toate fișele, planificarea pe tot anul și fișele pentru toată grupa.</p>

        <div className="mt-10 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white p-6 sm:p-8 border border-line flex flex-col">
            <h2 className="text-xl font-bold text-slate-900">Gratuit</h2>
            <p className="mt-1 text-3xl font-bold text-slate-900">0 lei</p>
            <ul className="mt-5 space-y-2 flex-1">
              {FREE.map((f) => <li key={f} className="flex gap-2 text-slate-700"><Check className="w-4 h-4 mt-1 text-brand shrink-0" aria-hidden />{f}</li>)}
            </ul>
            <Link href="/generator" prefetch={false} className="mt-6 flex min-h-12 items-center justify-center rounded-xl border border-line-strong bg-white font-semibold text-ink hover:bg-paper">Începe gratuit</Link>
          </div>

          <div className="rounded-2xl bg-white p-6 sm:p-8 border border-brand flex flex-col">
            <h2 className="text-xl font-bold text-slate-900">Complet</h2>
            <ul className="mt-5 space-y-2 flex-1">
              {FULL.map((f) => <li key={f} className="flex gap-2 text-slate-700"><Check className="w-4 h-4 mt-1 text-brand shrink-0" aria-hidden />{f}</li>)}
            </ul>
            {live.length ? (
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                {live.map((p, i) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="text-sm font-semibold text-slate-600">{p.title}</div>
                    <div className="text-2xl font-bold text-slate-900">{prices[p.id]}</div>
                    <div className="text-xs text-slate-500 mb-3">{p.period}</div>
                    <SubscribeButton plan={p.id} label="Abonează-te" highlight={i === live.length - 1} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6" data-planned-prices>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="text-sm font-semibold text-slate-600">Lunar</div>
                    <div className="text-2xl font-bold text-slate-900">{PLANNED_PRICES.monthly}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <div className="text-sm font-semibold text-slate-600">Anual</div>
                    <div className="text-2xl font-bold text-slate-900">{PLANNED_PRICES.yearly}</div>
                  </div>
                </div>
                <p className="mt-3 rounded-xl bg-brand-soft p-4 text-sm text-slate-700">
                  Prețuri {PLANNED_PRICES.vat}. Plata online nu e încă deschisă. Dacă ai un cod de acces, îl activezi din <Link href="/cont" className="font-semibold underline">contul tău</Link>.
                </p>
              </div>
            )}
          </div>
        </div>
        {live.length > 0 && <p className="mt-8 text-center text-sm text-slate-500">Plata se face prin Stripe. Abonamentul se anulează oricând din cont; rămâi cu acces până la sfârșitul perioadei plătite.</p>}
      </main>
      <Footer />
    </div>
  );
}
