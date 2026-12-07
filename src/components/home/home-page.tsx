/* eslint-disable @next/next/no-img-element -- static SVGs drawn at build time by the PDF engine; width and height are set */
import Link from 'next/link';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { AdventBanner } from './advent-banner';
import { AccountDeletedNotice } from './account-deleted-notice';
import { TrustBand } from './trust-band';
import { DashboardLinks } from './dashboard-links';
import { homeWeekData } from './home-week-data';
import { HomeDemo } from './home-demo';
import { NameRow } from './name-row';
import { Launcher, type HomeVariant } from './launcher';
import { POPULAR_SHEETS, sheetPage, sheetSvg } from './home-sheets';
import { HOMEWORK_ENABLED } from '@/lib/features';

/**
 * The home page, in the two variants of the prototype (switched by the address: /?v=b is rewritten
 * to /acasa-b in next.config.mjs, so both stay static pages):
 *   a „Pătrate”         a short question, the eight square tiles, then the name demo the first tile scrolls to
 *   b „Pătrate + nume”  the same question, one slim name row, then the eight tiles; no demo further down
 * Then, in both: Advent (in season), „Cum funcționează”, „Fișe folosite des”.
 */
const wrap = 'max-w-[1120px] mx-auto px-4 sm:px-6';
const h2 = 'text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.02em] text-ink';

function Intro() {
  return (
    <>
      <h1 id="sus-titlu" className="text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px] lg:text-[44px]">Ce fișă faci azi?</h1>
      <p className="mt-1.5 text-base leading-relaxed text-slate-600 sm:mt-2 sm:text-lg">
        De la grădiniță la <span className="whitespace-nowrap">clasa a II-a.</span> Fără cont.
      </p>
    </>
  );
}

function Top({ variant }: { variant: HomeVariant }) {
  const week = homeWeekData();
  // one grid: on a computer the two dashboards sit to the right of the question; on a phone, under the tiles
  return (
    <section className={`${wrap} grid grid-cols-1 pt-5 pb-10 sm:pt-8 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-x-10 lg:pt-9`} aria-labelledby="sus-titlu">
      <div className="min-w-0">
        <Intro />
      </div>
      {variant === 'b' && (
        <div className="mt-5 sm:mt-6 lg:col-span-2">
          <NameRow />
        </div>
      )}
      <div className={`lg:col-span-2 ${variant === 'b' ? 'mt-5 sm:mt-6' : 'mt-5 sm:mt-7'}`}>
        <Launcher variant={variant} week={week} />
      </div>
      {variant === 'b' && (
        <div className="mt-6 lg:col-span-2">
          <TrustBand />
        </div>
      )}
      <DashboardLinks className="order-last lg:order-none lg:col-start-2 lg:row-start-1 lg:mt-0 lg:flex-col lg:items-end lg:gap-0 lg:text-right [&>span:first-child]:lg:py-0" />
    </section>
  );
}

/** Variant „a”: the demo of the old hero, under the tiles; the first tile scrolls here. */
function NameDemo() {
  return (
    <section id="fisa-cu-numele" className="scroll-mt-11 border-y border-line bg-white sm:scroll-mt-10" aria-labelledby="nume-titlu">
      <div className={`${wrap} py-10 sm:py-12`}>
        <HomeDemo trust={<TrustBand />} compact>
          <h2 id="nume-titlu" className={`${h2} [text-wrap:balance]`}>Fișa cu numele copilului</h2>
          <p className="mt-2 max-w-[520px] text-base leading-relaxed text-slate-600 sm:text-lg">Scrie numele și vezi fișa pe loc, gata de printat.</p>
        </HomeDemo>
      </div>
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
    <section className={`${wrap} py-12 sm:py-16`} aria-labelledby="cum-titlu">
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
    <section className={`${wrap} pb-14 sm:pb-20`} aria-labelledby="des-titlu">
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

export function HomePage({ variant }: { variant: HomeVariant }) {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <AccountDeletedNotice />
        <Top variant={variant} />
        {variant === 'a' && <NameDemo />}
        {/* SEZONIER: Calendarul de Advent, se ascunde singur din 26.12.2026; de scos după Crăciun */}
        <AdventBanner />
        <HowItWorks />
        <PopularSheets />
      </main>
      <Footer />
    </div>
  );
}
