import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, Clock, ListOrdered, RefreshCw, ClipboardCheck } from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { PAGE_NAMES } from '@/components/layout/nav-items';
import { pageMetadata } from '@/lib/seo/metadata';
import { EN2_PATH, EN2_TESTS, en2Href } from '@/lib/en2-page';
import { OPEN_ACCESS } from '@/lib/open-access';

export const metadata: Metadata = pageMetadata({
  title: 'Evaluarea Națională clasa a II-a: teste de antrenament PDF',
  absoluteTitle: true,
  description: 'Trei teste de antrenament pentru EN II: scris, citit, matematică și explorarea mediului. 45 de minute, 100 de puncte, barem pentru adult. PDF.',
  path: EN2_PATH,
});

const FACTS = [
  { icon: ListOrdered, title: '3 probe', text: 'Scris, Citit, Matematică și explorarea mediului, fiecare în ziua ei.' },
  { icon: Clock, title: '45 de minute, 100 de puncte', text: 'Fiecare item cu punctajul lui, ca pe testul adevărat.' },
  { icon: ClipboardCheck, title: 'Barem pentru adult', text: 'După test: răspunsurile, punctajul pe item și calificativul.' },
  { icon: RefreshCw, title: '„Altă variantă”', text: 'În generator, un clic face un test nou, cu alt text și alte numere.' },
];

/**
 * The three practice tests of the national evaluation at the end of clasa a II-a, each one click from its PDF:
 * the card opens the ready-made sheet in the generator (clasa a II-a, with the barem), where „Descarcă PDF” saves it.
 */
export default function En2Page() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <section className="bg-white border-b border-line">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-9 pb-8 sm:pt-12">
            <p className="text-sm font-semibold text-brand">Pentru clasa a II-a</p>
            <h1 className="mt-1 text-[34px] sm:text-5xl font-bold leading-[1.05] text-ink">Evaluarea Națională, clasa a II-a: teste de antrenament</h1>
            <p className="mt-4 max-w-2xl text-lg text-slate-700">
              Trei teste făcute după structura modelelor oficiale publicate pentru 2026: același număr de itemi, aceleași tipuri de cerințe,
              aceleași punctaje. Textele și exercițiile sunt originale, scrise pentru aceste fișe.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FACTS.map((f) => (
                <li key={f.title} className="flex gap-3">
                  <f.icon className="w-5 h-5 mt-0.5 shrink-0 text-brand" aria-hidden />
                  <span>
                    <span className="block font-bold text-ink">{f.title}</span>
                    <span className="block text-sm leading-snug text-slate-600">{f.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10" aria-labelledby="probe-titlu">
          <h2 id="probe-titlu" className="text-2xl sm:text-[28px] font-bold text-ink">Alege proba</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {EN2_TESTS.map((t) => (
              <li key={t.preset} className="flex flex-col rounded-2xl border border-line bg-white p-5 sm:p-6" data-en2-test={t.preset}>
                <h3 className="text-xl font-bold leading-snug text-ink">{t.title}</h3>
                <p className="mt-1 text-sm font-semibold text-slate-600">{t.items} itemi · 45 de minute · 100 de puncte</p>
                <p className="mt-3 flex-1 text-slate-700 leading-relaxed">{t.text}</p>
                <Link href={en2Href(t)} prefetch={false} data-btn="primary" className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 px-5 text-base" aria-label={`Descarcă testul: ${t.title}`}>
                  <Download className="w-4 h-4" aria-hidden /> Descarcă testul
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-slate-600">
            Butonul deschide testul în generator („{PAGE_NAMES['/generator']}”), cu baremul inclus; de acolo îl descarci ca PDF și îl printezi pe A4.
            {OPEN_ACCESS ? ' „Altă variantă” face oricâte teste noi.' : ' Prima variantă a fiecărui test e gratuită; „Altă variantă” face parte din varianta completă.'}
          </p>
        </section>

        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-14" aria-labelledby="atentie-titlu">
          <div className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
            <h2 id="atentie-titlu" className="text-lg font-bold text-ink">Teste neoficiale</h2>
            <p className="mt-2 text-slate-700 leading-relaxed">
              Nu sunt testele Ministerului Educației și nici subiecte date la evaluare. Sunt teste de antrenament, ca elevul să cunoască
              forma testului înainte de ziua lui. Punctajele parțiale ale itemilor cu mai mulți pași sunt propunerea noastră, în spiritul
              baremului oficial, și scrie asta pe barem.
            </p>
            <p className="mt-3 text-slate-700">
              Alte fișe pentru clasa a II-a: <Link href="/fise-de-lucru/clasa-2" className="font-bold text-brand underline decoration-brand/30 underline-offset-2">fișe pe teme</Link>,{' '}
              <Link href="/cauta?clasa=II" className="font-bold text-brand underline decoration-brand/30 underline-offset-2">{PAGE_NAMES['/cauta'].toLocaleLowerCase('ro')}</Link>.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
