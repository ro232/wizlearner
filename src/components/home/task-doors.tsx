/* eslint-disable @next/next/no-img-element -- static SVGs drawn at build time by the PDF engine; width and height are set */
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { EN2_PATH } from '@/lib/en2-page';
import { doorThumbSvg } from './door-thumbs';
import { DashboardLinks } from './dashboard-links';

/**
 * „Ce vrei să faci?”: four doors, by task, each with the top of a real sheet of that kind (static
 * SVGs made at build time; no sheet engine here). They replace the two role cards; the dashboards
 * stay one click away, as small links under the doors.
 */
interface Door {
  id: string;
  href: string;
  title: string;
  text: string;
  img: string;
  /** A second and third sheet peeking out behind the first: one sheet per child. */
  stack?: boolean;
  /** A heavy page: not fetched ahead of the click (lib/role-links.ts). */
  noPrefetch?: boolean;
}

const DOORS: Door[] = [
  { id: 'copil', href: '/nume', title: 'O fișă pentru copilul meu', text: 'Numele lui, de trasat, pe o pagină A4.', img: '/nume/fisa.svg' },
  { id: 'grupa', href: '/grupa', title: 'Fișe pentru toată grupa', text: 'Lipești lista și fiecare copil primește fișa cu numele lui.', img: doorThumbSvg('grupa'), stack: true, noPrefetch: true },
  { id: 'litera', href: '/saptamana', title: 'Litera săptămânii', text: 'Literele din abecedar, săptămână cu săptămână, cu fișele lor.', img: doorThumbSvg('litera') },
  { id: 'evaluare', href: EN2_PATH, title: 'Test pentru Evaluarea Națională, clasa a II-a', text: 'Trei teste de antrenament, cu barem.', img: doorThumbSvg('evaluare') },
];

/** A sheet on the card's „desk”: centred, its top showing (the stacked ones behind it are plain white). */
const sheet = 'absolute left-3 top-3 block aspect-[210/297] w-[80px] max-w-none rounded-[2px] bg-white shadow-md lg:left-[15%] lg:top-5 lg:w-[70%]';

export function TaskDoors() {
  return (
    <section className="border-y border-line bg-paper" aria-labelledby="usi-titlu">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-14 sm:py-[72px]">
        <h2 id="usi-titlu" className="text-[26px] sm:text-[32px] font-bold leading-tight tracking-[-0.02em] text-ink">Ce vrei să faci?</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {DOORS.map((d) => (
            <li key={d.id}>
              <Link
                href={d.href}
                prefetch={d.noPrefetch ? false : undefined}
                data-door={d.id}
                className="group flex h-full items-stretch overflow-hidden rounded-2xl border border-line bg-white text-ink transition-colors hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:flex-col"
              >
                {/* the top of the sheet, on the grey „desk” */}
                <span className="relative block w-[104px] shrink-0 overflow-hidden border-r border-line bg-paper lg:h-[156px] lg:w-auto lg:border-b lg:border-r-0" aria-hidden>
                  {d.stack && (
                    <>
                      <span className={`${sheet} translate-x-[10px] translate-y-[8px] lg:translate-x-[16px] lg:translate-y-[14px]`} />
                      <span className={`${sheet} translate-x-[5px] translate-y-[4px] lg:translate-x-[8px] lg:translate-y-[7px]`} />
                    </>
                  )}
                  <img src={d.img} alt="" width={210} height={297} loading="lazy" decoding="async" className={`${sheet} h-auto`} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5 p-4 lg:p-5">
                  <span className="text-[17px] font-bold leading-snug [text-wrap:balance] group-hover:text-brand">{d.title}</span>
                  <span className="text-[15px] leading-snug text-slate-600">{d.text}</span>
                  <ArrowRight className="mt-auto hidden h-4 w-4 text-brand transition-transform group-hover:translate-x-0.5 lg:block" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <DashboardLinks />
      </div>
    </section>
  );
}
