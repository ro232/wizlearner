/* eslint-disable @next/next/no-img-element -- static SVGs drawn at build time by the PDF engine; width and height are set */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { AdventBanner } from '@/components/home/advent-banner';
import { AccountDeletedNotice } from '@/components/home/account-deleted-notice';
import { RoleCards } from '@/components/home/role-cards';
import { HomeDemo } from '@/components/home/home-demo';
import { POPULAR_SHEETS, sheetPage, sheetSvg } from '@/components/home/home-sheets';
import { routeMetadata } from '@/lib/seo/metadata';
import { sheetCountText } from '@/lib/catalog/count';
import { HOMEWORK_ENABLED } from '@/lib/features';

export const metadata: Metadata = routeMetadata('/');

const wrap = 'max-w-[1120px] mx-auto px-4 sm:px-6';
const h2 = 'text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.02em] text-ink';

/**
 * The hero shows the product working instead of explaining it: one headline, one line, and the
 * instant demo next to it (under it on a phone). The demo loads the sheet engine only when used.
 */
function Hero() {
  const count = sheetCountText();
  return (
    <section className={`${wrap} pt-8 pb-14 sm:pt-14 sm:pb-[72px]`}>
      <HomeDemo
        more={
          <p className="text-[15px] leading-relaxed text-slate-600">
            Cauți altceva?{' '}
            <Link href="/generator" prefetch={false} className="font-semibold text-brand hover:text-brand-hover hover:underline">Fă o fișă</Link>{' '}
            cu litere, cifre sau matematică, sau{' '}
            alege dintre cele{' '}
            <Link href="/cauta" className="font-semibold text-brand hover:text-brand-hover hover:underline">{count} gata făcute</Link>.
          </p>
        }
      >
        <h1 className="text-[32px] sm:text-[44px] lg:text-[48px] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
          Fișe de lucru cu numele copilului, gata în câteva secunde
        </h1>
        <p className="mt-4 max-w-[520px] text-lg leading-relaxed text-slate-600">
          Scrie numele și vezi fișa pe loc. De la grădiniță la <span className="whitespace-nowrap">clasa a II-a</span>, fără cont.
        </p>
      </HomeDemo>
    </section>
  );
}

const STEPS: { id?: string; title: string; text: string }[] = [
  { title: 'Alegi ce exersezi', text: 'Litere, cifre, grafisme, matematică sau jocuri, pe clasa copilului.' },
  { title: 'Scrii numele', text: 'Numele copilului apare pe fișă, de trasat. Pentru o grupă, lipești lista.' },
  // „Temă pentru părinți” only once it works (src/lib/features.ts); the menu then lands here (/#tema)
  HOMEWORK_ENABLED
    ? { id: 'tema', title: 'Printezi', text: 'Descarci PDF-ul sau trimiți fișa ca temă, cu link și cod QR.' }
    : { title: 'Printezi', text: 'Descarci PDF-ul și îl printezi acasă sau la școală, pe A4.' },
];

function HowItWorks() {
  return (
    <section className={`${wrap} py-14 sm:py-[72px]`} aria-labelledby="cum-titlu">
      <h2 id="cum-titlu" className={h2}>Cum funcționează</h2>
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} id={s.id} className="flex flex-col gap-2.5 border-t-2 border-ink pt-5 scroll-mt-24">
            <span className="text-sm font-semibold text-brand">Pasul {i + 1}</span>
            <h3 className="text-xl font-bold text-ink">{s.title}</h3>
            <p className="text-base leading-relaxed text-slate-600">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PopularSheets() {
  return (
    <section className={`${wrap} pb-16 sm:pb-[88px]`} aria-labelledby="des-titlu">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="des-titlu" className={h2}>Fișe folosite des</h2>
        <Link href="/cauta" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-brand hover:text-brand-hover hover:underline">Fișe gata făcute</Link>
      </div>
      <ul className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-6">
        {POPULAR_SHEETS.map((s) => (
          <li key={sheetPage(s)}>
            <Link href={sheetPage(s)} className="group flex flex-col gap-3 rounded-xl text-ink">
              <span className="block rounded-xl border border-line bg-paper p-3 sm:p-4 transition-colors group-hover:border-line-strong">
                <img src={sheetSvg(s)} alt={s.alt} width={220} height={311} loading="lazy" decoding="async" className="block w-full h-auto rounded-md bg-white" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-semibold group-hover:text-brand">{s.title}</span>
                <span className="text-sm text-slate-600">{s.level}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <AccountDeletedNotice />
        <Hero />
        {/* teacher or parent: one click to the right dashboard and menu */}
        <RoleCards />
        {/* SEZONIER: Calendarul de Advent, se ascunde singur din 26.12.2026; de scos după Crăciun */}
        <AdventBanner />
        <HowItWorks />
        <PopularSheets />
      </main>
      <Footer />
    </div>
  );
}
