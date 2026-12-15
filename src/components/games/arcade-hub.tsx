"use client";

import Link from 'next/link';
import { GameThumb } from './thumbs';

const featured = [
  { slug: 'memorie', title: 'Vânătoarea de perechi', subject: 'Memorie și litere', description: 'Întoarce cartonașele și găsește perechile literă–imagine.', tone: 'mint', icon: '🧠', tag: 'Antrenează memoria', age: '4–7 ani' },
  { slug: 'silabe', title: 'Atelierul silabelor', subject: 'Citire și vocabular', description: 'Așază silabele în ordinea potrivită și descoperă cuvinte.', tone: 'peach', icon: '🔤', tag: 'Construiește cuvinte', age: '5–8 ani' },
  { slug: 'vocale', title: 'Prinde vocalele', subject: 'Atenție și litere', description: 'Urmărește literele și atinge doar vocalele care apar.', tone: 'blue', icon: '✨', tag: 'Joacă de atenție', age: '4–7 ani' },
  { slug: 'intrusul', title: 'Detectivul sunetelor', subject: 'Auz fonematic', description: 'Privește imaginile și găsește elementul care nu se potrivește.', tone: 'lavender', icon: '🔎', tag: 'Misiune de detectiv', age: '5–8 ani' },
  { slug: 'sudoku', title: 'Micul maestru al logicii', subject: 'Logică și observație', description: 'Completează careul cu imagini. Fiecare simbol are locul lui.', tone: 'yellow', icon: '🧩', tag: 'Provocare logică', age: '5–8 ani' },
] as const;

const extra = [
  { slug: 'traseaza', title: 'Trasează litera', text: 'Exersează literele cu degetul.' },
  { slug: 'scrie', title: 'Scrie cuvântul', text: 'Formează cuvinte pornind de la imagini.' },
  { slug: 'rime', title: 'Perechi care rimează', text: 'Descoperă cuvintele care se aud la fel.' },
  { slug: 'desparte', title: 'Desparte în silabe', text: 'Atinge locul unde se desparte cuvântul.' },
  { slug: 'propozitia', title: 'Construiește propoziția', text: 'Pune cuvintele în ordinea potrivită.' },
  { slug: 'ceasul', title: 'Cât este ceasul?', text: 'Citește ora pe cadranul cu ace.' },
] as const;

export function ArcadeHub() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8ff] text-[#182343]">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#182d69] via-[#294caa] to-[#7666d8] text-white">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-36 left-[30%] h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-[1180px] items-center gap-8 px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14 md:grid-cols-[1.2fr_.8fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-wide text-blue-50">
              <span>✦</span> LUMEA WIZLEARNER
            </div>
            <h1 className="mt-5 max-w-xl text-4xl font-black leading-[1.04] tracking-tight sm:text-6xl">Joaca devine<br /><span className="text-[#ffe38a]">o superputere.</span></h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-blue-100 sm:text-lg">Aventuri scurte care antrenează mintea, cuvintele și curiozitatea. Alege o misiune și pornește la joacă!</p>
            <a href="#aventuri" className="mt-7 inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#ffcf5a] px-6 text-sm font-extrabold text-[#49320a] shadow-[0_5px_0_#d99d2f] transition hover:-translate-y-0.5 hover:shadow-[0_7px_0_#d99d2f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Alege o aventură <span className="ml-2">→</span></a>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-blue-100"><span>✓ Fără reclame</span><span>✓ Fără grabă</span><span>✓ Potrivite pentru cei mici</span></div>
          </div>
          <div className="relative mx-auto w-full max-w-[390px]">
            <div className="relative rounded-[2rem] border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-sm">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-[#fff4d2] to-[#ffd98b] p-5 text-center text-[#47356d]">
                <div className="text-7xl drop-shadow-md" aria-hidden>🦉</div>
                <div className="mt-2 text-xl font-black">Salut, exploratorule!</div>
                <p className="mt-1 text-sm font-medium text-[#69557d]">Ești gata pentru o nouă descoperire?</p>
                <div className="mt-4 flex justify-center gap-2"><span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold">⭐ Curaj</span><span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold">💡 Idei</span><span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold">🎯 Joacă</span></div>
              </div>
              <div className="absolute -left-5 top-8 grid h-14 w-14 place-items-center rounded-2xl bg-[#ff8c70] text-3xl shadow-lg -rotate-12">🧩</div>
              <div className="absolute -right-4 bottom-8 grid h-14 w-14 place-items-center rounded-2xl bg-[#8be0c1] text-3xl shadow-lg rotate-12">⭐</div>
            </div>
          </div>
        </div>
      </section>

      <section id="aventuri" className="mx-auto max-w-[1180px] px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#7167c9]">Alege-ți misiunea</p><h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Aventuri pentru minți curioase</h2><p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">Fiecare joc are o provocare diferită. Încearcă-le pe toate!</p></div>
          <span className="rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-600 shadow-sm ring-1 ring-slate-200">5 aventuri recomandate</span>
        </div>
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((game, i) => (
            <Link key={game.slug} href={`/joaca/${game.slug}`} className={`group relative flex min-h-[330px] flex-col overflow-hidden rounded-[1.7rem] border border-white bg-white p-5 shadow-[0_8px_28px_rgba(39,53,102,.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(39,53,102,.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6559c8]`}>
              <div className={`relative flex h-40 items-center justify-center overflow-hidden rounded-[1.25rem] bg-gradient-to-br ${game.tone === 'mint' ? 'from-emerald-50 to-teal-100' : game.tone === 'peach' ? 'from-orange-50 to-amber-100' : game.tone === 'blue' ? 'from-sky-50 to-blue-100' : game.tone === 'lavender' ? 'from-violet-50 to-fuchsia-100' : 'from-amber-50 to-yellow-100'}`}>
                <div className="absolute -right-6 -top-9 h-32 w-32 rounded-full bg-white/50" />
                <div className="relative w-[76%] max-w-[230px] transition duration-300 group-hover:scale-105"><GameThumb slug={game.slug} /></div>
                <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-600">{game.tag}</span>
                <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-xl bg-white text-xl shadow-sm">{game.icon}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2"><span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7468c8]">{game.subject}</span><span className="text-[11px] font-semibold text-slate-400">{game.age}</span></div>
              <h3 className="mt-2 text-xl font-black leading-tight text-[#1d2b50]">{game.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{game.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-extrabold text-[#5b50bd]"><span>Începe aventura</span><span className="grid h-9 w-9 place-items-center rounded-full bg-[#f0efff] transition group-hover:bg-[#5b50bd] group-hover:text-white">→</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-[#e7e9f4] bg-white">
        <div className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 sm:py-12">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#7167c9]">Mai ai multe de descoperit</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Alte jocuri din colecție</h2></div><span className="text-sm font-semibold text-slate-500">Explorează în ritmul tău</span></div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {extra.map((game, i) => (
              <Link key={game.slug} href={`/joaca/${game.slug}`} className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-[#fbfbff] p-4 transition hover:border-[#b8b2f0] hover:bg-[#f5f3ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6559c8]">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white p-1 shadow-sm"><GameThumb slug={game.slug} /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold text-[#1d2b50]">{game.title}</span><span className="mt-0.5 block text-xs text-slate-500">{game.text}</span></span><span className="text-lg font-bold text-[#7167c9] transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8">
        <div className="grid gap-4 rounded-[1.7rem] bg-gradient-to-r from-[#e9f3ff] via-[#f2efff] to-[#fff2e7] p-6 sm:grid-cols-3 sm:p-8">
          <div><div className="text-2xl">🌱</div><h3 className="mt-2 font-extrabold">Fără presiune</h3><p className="mt-1 text-sm text-slate-600">Copilul exersează în ritmul lui, fără cronometru care să-l grăbească.</p></div>
          <div><div className="text-2xl">📚</div><h3 className="mt-2 font-extrabold">Învățare cu sens</h3><p className="mt-1 text-sm text-slate-600">Jocurile exersează litere, sunete, cuvinte, memorie și logică.</p></div>
          <div><div className="text-2xl">🛡️</div><h3 className="mt-2 font-extrabold">Un spațiu liniștit</h3><p className="mt-1 text-sm text-slate-600">Fără reclame și fără cont. Joaca rămâne simplă și prietenoasă.</p></div>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">WizLearner · Învățarea prinde viață prin joacă.</footer>
    </main>
  );
}
