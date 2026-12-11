import { Search } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { AdventBanner } from './advent-banner';
import { AccountDeletedNotice } from './account-deleted-notice';
import { TrustBand } from './trust-band';
import { DashboardLinks } from './dashboard-links';
import { HomeDemo } from './home-demo';
import { ClassPicker } from './class-picker';
import { HomeTiles } from './home-tiles';
import { HOMEWORK_ENABLED } from '@/lib/features';

/**
 * The home page, by class: a short headline and one question, „Ce clasă ai?” (four buttons, each opening „Fișe” with that
 * class chosen, the class remembered in this browser), a search box under them; then three tiles (Fă o fișă, Fișe pentru
 * toată grupa, Jocuri pe ecran), Advent (in season) and the name demo. The rest of the site is in the menu („Pentru clasă”)
 * and the footer.
 */
const wrap = 'max-w-[1120px] mx-auto px-4 sm:px-6';

/** „sau caută o fișă”: a plain form (GET /cauta?q=…), so it works before the page's scripts load. */
function HomeSearch() {
  return (
    <form action="/cauta" method="get" role="search" aria-label="Caută o fișă" className="mt-4 flex flex-col gap-1.5 sm:mt-5 sm:flex-row sm:items-center sm:gap-3" data-home-search>
      <label htmlFor="cauta-acasa" className="shrink-0 text-[15px] text-slate-600 sm:text-base">
        sau caută o fișă:
      </label>
      <span className="flex min-w-0 flex-1 gap-2 sm:max-w-[560px]">
        <input
          id="cauta-acasa"
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="ex. litera M, adunări"
          className="h-12 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-slate-400 focus:outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand"
        />
        <button type="submit" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-ink px-4 text-base font-semibold text-white hover:bg-[#1F2F52] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <Search className="h-[18px] w-[18px]" aria-hidden />
          Caută
        </button>
      </span>
    </form>
  );
}

function Top() {
  return (
    <section className={`${wrap} pt-5 pb-8 sm:pt-8 sm:pb-10 lg:pt-10`} aria-labelledby="sus-titlu">
      <div className="min-w-0">
        <h1 id="sus-titlu" className="text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px] lg:text-[44px]">Ce fișă faci azi?</h1>
        <p className="mt-1.5 text-base leading-relaxed text-slate-600 sm:mt-2 sm:text-lg">
          Fișe de printat, de la grădiniță la <span className="whitespace-nowrap">clasa a II-a.</span> Fără cont.
        </p>
      </div>
      <div className="mt-5 sm:mt-7">
        <ClassPicker />
        <HomeSearch />
      </div>
    </section>
  );
}

function Tiles() {
  return (
    <section className={`${wrap} pb-10 sm:pb-12`} aria-label="Fă o fișă, fișe pentru grupă, jocuri">
      <HomeTiles />
      {/* the two dashboards, one small line under the tiles */}
      <DashboardLinks />
    </section>
  );
}

/** The name demo: what the site does, in a few seconds. */
function NameDemo() {
  return (
    <section id="fisa-cu-numele" className="scroll-mt-11 border-y border-line bg-white sm:scroll-mt-10" aria-labelledby="nume-titlu">
      <div className={`${wrap} py-10 sm:py-12`}>
        <HomeDemo trust={<TrustBand />}>
          <h2 id="nume-titlu" className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink [text-wrap:balance] sm:text-[32px]">Fișa cu numele copilului</h2>
          <p className="mt-2 max-w-[520px] text-base leading-relaxed text-slate-600 sm:text-lg">Scrie numele și vezi fișa pe loc, gata de printat.</p>
        </HomeDemo>
      </div>
    </section>
  );
}

/** „Temă pentru părinți”, only once it works (src/lib/features.ts): the menu then lands here (/#tema). */
const HOMEWORK = HOMEWORK_ENABLED ? { id: 'tema', title: 'Temă pentru părinți', text: 'Descarci PDF-ul sau trimiți fișa ca temă, cu link și cod QR.' } : null;

function Homework() {
  if (!HOMEWORK) return null;
  return (
    <section id={HOMEWORK.id} className={`${wrap} scroll-mt-24 py-10`} aria-labelledby="tema-titlu">
      <h2 id="tema-titlu" className="text-2xl font-bold text-ink">{HOMEWORK.title}</h2>
      <p className="mt-2 text-base text-slate-600">{HOMEWORK.text}</p>
    </section>
  );
}

export function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <AccountDeletedNotice />
        <Top />
        <Tiles />
        {/* SEZONIER: Calendarul de Advent, se ascunde singur din 26.12.2026; de scos după Crăciun */}
        <AdventBanner />
        <NameDemo />
        <Homework />
      </main>
      <Footer />
    </div>
  );
}
