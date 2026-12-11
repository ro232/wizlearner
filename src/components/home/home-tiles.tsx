/* eslint-disable @next/next/no-img-element -- static SVGs drawn at build time by the PDF engine; width and height are set */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { GameThumb } from '@/components/games/thumbs';
import { doorThumbSvg } from './door-thumbs';
import { POPULAR_SHEETS, sheetSvg } from './home-sheets';

/**
 * Under „Ce clasă ai?”: the three other ways in, as big tiles, the whole tile a link, each with a real picture of what it
 * opens (sheets drawn by the PDF engine as static SVGs, the games' own drawing). On a phone a row each (the picture on the
 * right), from `md` up three side by side (the picture rising from the bottom edge).
 */
interface Tile {
  id: string;
  title: string;
  sub: string;
  art: ReactNode;
  href: string;
  /** A heavy page: not fetched ahead of the click (lib/role-links.ts). */
  noPrefetch?: boolean;
}

const sheetImg = 'block h-auto w-full rounded-[3px] bg-white shadow-[0_1px_2px_rgba(20,33,61,0.08),0_8px_24px_-12px_rgba(20,33,61,0.28)] ring-1 ring-[#14213D]/[0.06]';
const lift = 'transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1.5';

/** One child's sheet in front, two more behind it: one sheet per child. */
function Stack({ src }: { src: string }) {
  return (
    <span className={`absolute left-[46%] top-[16%] w-[54%] -translate-x-1/2 md:w-[40%] ${lift}`}>
      <span className="absolute inset-x-0 top-0 aspect-[210/297] translate-x-[16%] -translate-y-[6%] rounded-[3px] bg-white ring-1 ring-[#14213D]/[0.08]" />
      <span className="absolute inset-x-0 top-0 aspect-[210/297] translate-x-[8%] -translate-y-[3%] rounded-[3px] bg-white shadow-sm ring-1 ring-[#14213D]/[0.08]" />
      <img src={src} alt="" width={210} height={297} loading="lazy" decoding="async" className={`relative ${sheetImg}`} />
    </span>
  );
}

/** Three different sheets fanned out like cards in a hand: any sheet. */
function Fan({ srcs }: { srcs: string[] }) {
  const pose = ['-rotate-[9deg] -translate-x-[62%] translate-y-[8%]', 'rotate-0 -translate-x-1/2', 'rotate-[9deg] -translate-x-[38%] translate-y-[8%]'];
  return (
    <span className="absolute inset-0">
      {srcs.slice(0, 3).map((src, i) => (
        <span key={src} className={`absolute left-1/2 top-[12%] w-[44%] origin-bottom md:w-[34%] ${pose[i]} ${i === 1 ? 'z-10 motion-safe:group-hover:-translate-y-1.5' : ''} transition-transform duration-300 ease-out`}>
          <img src={src} alt="" width={210} height={297} loading="lazy" decoding="async" className={sheetImg} />
        </span>
      ))}
    </span>
  );
}

/** A tablet with one of the games on it. */
function Screen() {
  return (
    <span className={`absolute left-1/2 top-[16%] w-[78%] -translate-x-1/2 rounded-[14px] bg-ink p-[5px] shadow-[0_8px_24px_-12px_rgba(20,33,61,0.45)] md:w-[58%] ${lift}`}>
      <span className="block rounded-[10px] bg-white p-1.5">
        <GameThumb slug="silabe" />
      </span>
    </span>
  );
}

function tiles(): Tile[] {
  const fan = POPULAR_SHEETS.filter((s) => s.subiect !== 'litere-de-mana').map(sheetSvg);
  return [
    { id: 'generator', title: 'Fă o fișă', sub: 'Alegi ce exersează copilul, o descarci', art: <Fan srcs={fan} />, href: '/generator', noPrefetch: true },
    { id: 'grupa', title: 'Fișe pentru toată grupa', sub: 'Câte una cu numele fiecărui copil', art: <Stack src={doorThumbSvg('grupa')} />, href: '/grupa', noPrefetch: true },
    { id: 'joaca', title: 'Jocuri pe ecran', sub: 'Pe telefon sau tabletă, fără cont', art: <Screen />, href: '/joaca' },
  ];
}

const tileClass =
  'group relative flex min-h-[112px] overflow-hidden rounded-[18px] border border-line bg-paper p-4 text-ink outline-none transition-[background-color,border-color,transform] duration-150 hover:border-line-strong hover:bg-[#F1F3F7] active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 sm:min-h-[128px] sm:p-5 md:aspect-[4/3] md:flex-col lg:aspect-[16/10] lg:p-6';

export function HomeTiles() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3 lg:gap-5" aria-label="Alte căi">
      {tiles().map((t) => (
        <li key={t.id} className="min-w-0">
          <Link href={t.href} prefetch={t.noPrefetch ? false : undefined} className={tileClass} data-tile={t.id}>
            <span className="relative z-20 block max-w-[56%] md:max-w-none">
              <span className="block text-[19px] font-bold leading-[1.15] tracking-[-0.015em] [text-wrap:balance] sm:text-[21px] lg:text-[22px]">{t.title}</span>
              <span className="mt-1 block text-[14px] leading-snug text-slate-600 sm:text-[15px]" data-tile-sub>
                {t.sub}
              </span>
            </span>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-[42%] md:inset-x-0 md:top-auto md:h-[54%] md:w-auto">
              {t.art}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
