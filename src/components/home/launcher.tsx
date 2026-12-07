/* eslint-disable @next/next/no-img-element -- static SVGs drawn at build time by the PDF engine; width and height are set */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { EN2_PATH } from '@/lib/en2-page';
import { sheetCountText } from '@/lib/catalog/count';
import { doorThumbSvg } from './door-thumbs';
import { tileArtSvg, type TileArt } from './tile-art-ids';
import { POPULAR_SHEETS, sheetSvg } from './home-sheets';
import { WeekDates, WeekTile } from './week-tile';
import { ScrollTile } from './scroll-tile';
import type { HomeWeekData } from './home-week';

/**
 * The home page's first screen: eight large square tiles, the whole tile a link, each with a real
 * picture of what it opens (a sheet drawn by the PDF engine, or big letters drawn by the same
 * renderer, as static SVGs). Two columns on a phone, four from `md` up, every tile the same size.
 * The first tile scrolls to the name demo under the grid and puts the cursor in it.
 */
type Tint = 'sheet' | 'ink';

interface Tile {
  id: string;
  title: string;
  sub: ReactNode;
  tint: Tint;
  art: ReactNode;
  href: string;
  /** A heavy page: not fetched ahead of the click (lib/role-links.ts). */
  noPrefetch?: boolean;
  /** Scrolls to this id on the page (and focuses its field) instead of opening another page. */
  scrollTo?: string;
}

// ── the pictures ────────────────────────────────────────────────────────────────────────────────

const sheetImg = 'block h-auto w-full rounded-[3px] bg-white shadow-[0_1px_2px_rgba(20,33,61,0.08),0_8px_24px_-12px_rgba(20,33,61,0.28)] ring-1 ring-[#14213D]/[0.06]';
/** The sheet rises from the bottom edge of the tile: its top shows, the rest is cut by the tile. */
const lift = 'transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1.5';

function Sheet({ src, alt = '' }: { src: string; alt?: string }) {
  return (
    <span className={`absolute left-1/2 top-[9%] w-[60%] -translate-x-1/2 ${lift}`}>
      <img src={src} alt={alt} width={210} height={297} loading="lazy" decoding="async" className={sheetImg} />
    </span>
  );
}

/** One child's sheet in front, two more behind it: one sheet per child. */
function Stack({ src }: { src: string }) {
  return (
    <span className={`absolute left-[46%] top-[15%] w-[56%] -translate-x-1/2 ${lift}`}>
      <span className="absolute inset-x-0 top-0 aspect-[210/297] translate-x-[16%] -translate-y-[6%] rounded-[3px] bg-white ring-1 ring-[#14213D]/[0.08]" />
      <span className="absolute inset-x-0 top-0 aspect-[210/297] translate-x-[8%] -translate-y-[3%] rounded-[3px] bg-white shadow-sm ring-1 ring-[#14213D]/[0.08]" />
      <img src={src} alt="" width={210} height={297} loading="lazy" decoding="async" className={`relative ${sheetImg}`} />
    </span>
  );
}

/** Three different sheets fanned out like cards in a hand. */
function Fan({ srcs }: { srcs: string[] }) {
  const pose = ['-rotate-[9deg] -translate-x-[62%] translate-y-[8%]', 'rotate-0 -translate-x-1/2', 'rotate-[9deg] -translate-x-[38%] translate-y-[8%]'];
  return (
    <span className="absolute inset-0">
      {srcs.slice(0, 3).map((src, i) => (
        <span key={src} className={`absolute left-1/2 top-[10%] w-[46%] origin-bottom ${pose[i]} ${i === 1 ? 'z-10' : ''} transition-transform duration-300 ease-out ${i === 1 ? 'motion-safe:group-hover:-translate-y-1.5' : ''}`}>
          <img src={src} alt="" width={210} height={297} loading="lazy" decoding="async" className={sheetImg} />
        </span>
      ))}
    </span>
  );
}

/** Big letters or digits drawn by the sheet renderer, on the ruling of a sheet. */
function Glyphs({ id }: { id: TileArt }) {
  return <img src={tileArtSvg(id)} alt="" width={300} height={128} loading="lazy" decoding="async" className="absolute inset-x-0 bottom-[10%] block h-[74%] w-full" />;
}

// ── the tiles ───────────────────────────────────────────────────────────────────────────────────

function tilesFor(weekArt: ReactNode, weekSub: ReactNode): Tile[] {
  // „Peste … de fișe”: the count every page says, from the catalogue (catalog/count.ts)
  const all = sheetCountText();
  const fan = POPULAR_SHEETS.filter((s) => s.subiect !== 'litere-de-mana').map(sheetSvg);
  return [
    { id: 'nume', title: 'Fișă cu numele copilului', sub: 'Gata pe loc', tint: 'sheet', art: <Sheet src="/nume/fisa.svg" />, href: '#fisa-cu-numele', scrollTo: 'fisa-cu-numele' },
    { id: 'grupa', title: 'Pentru toată grupa', sub: 'Câte una de copil', tint: 'sheet', art: <Stack src={doorThumbSvg('grupa')} />, href: '/grupa', noPrefetch: true },
    { id: 'litere', title: 'Litere', sub: 'De tipar și de mână', tint: 'ink', art: <Glyphs id="litere" />, href: '/generator?item=letters%3AA&clasa=CP', noPrefetch: true },
    { id: 'cifre', title: 'Cifre și matematică', sub: 'Trasat și socotit', tint: 'ink', art: <Glyphs id="cifre" />, href: '/generator?item=numbers%3A1&clasa=presc', noPrefetch: true },
    { id: 'saptamana', title: 'Litera săptămânii', sub: weekSub, tint: 'ink', art: weekArt, href: '/saptamana' },
    { id: 'cum-se-scrie', title: 'Cum se scriu literele', sub: 'Linie cu linie', tint: 'ink', art: <Glyphs id="cum-se-scrie" />, href: '/cum-se-scrie' },
    { id: 'evaluare', title: 'Evaluarea Națională II', sub: 'Teste de antrenament', tint: 'sheet', art: <Sheet src={doorThumbSvg('evaluare')} />, href: EN2_PATH },
    { id: 'toate', title: 'Toate fișele', sub: all.charAt(0).toUpperCase() + all.slice(1), tint: 'sheet', art: <Fan srcs={fan} />, href: '/cauta' },
  ];
}

const TINT: Record<Tint, string> = {
  // the grey „desk” the sheets lie on elsewhere on the site
  sheet: 'bg-paper hover:bg-[#F1F3F7] active:bg-[#ECEFF4]',
  // the brand's lightest blue, for the tiles drawn with letters
  ink: 'bg-brand-soft hover:bg-[#E8EDFD] active:bg-[#E1E8FC]',
};

/** Below 375 px (a 320 px phone: tiles of 138 px) the text is a size smaller and the picture lower, so they do not overlap. */
const tileClass =
  'group relative flex aspect-square flex-col overflow-hidden rounded-[18px] border border-line p-3.5 text-ink outline-none transition-[background-color,border-color,transform] duration-150 hover:border-line-strong active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 max-[374px]:p-3 sm:p-5 md:p-4 lg:p-6';

function TileBody({ t }: { t: Tile }) {
  return (
    <>
      <span className="relative z-20 block text-[18px] font-bold leading-[1.15] tracking-[-0.015em] [text-wrap:balance] max-[374px]:text-[16px] sm:text-[21px] md:text-[18px] lg:text-[22px]">{t.title}</span>
      <span className="relative z-20 mt-1 block text-[13px] leading-snug text-slate-600 max-[374px]:text-[12px] sm:mt-1.5 sm:text-[15px] md:mt-1 md:text-[13px] lg:mt-1.5 lg:text-[15px]" data-tile-sub>
        {t.sub}
      </span>
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] max-[374px]:h-[40%] sm:h-[52%] md:h-[48%] lg:h-[52%]">
        {t.art}
      </span>
    </>
  );
}

export function Launcher({ week }: { week: HomeWeekData }) {
  const tiles = tilesFor(<WeekTile data={week} />, <WeekDates data={week} />);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5" aria-label="Ce fișă faci">
      {tiles.map((t) => (
        <li key={t.id} className="min-w-0">
          {t.scrollTo ? (
            <ScrollTile href={t.href} target={t.scrollTo} className={`${tileClass} ${TINT[t.tint]}`} data-tile={t.id}>
              <TileBody t={t} />
            </ScrollTile>
          ) : (
            <Link href={t.href} prefetch={t.noPrefetch ? false : undefined} className={`${tileClass} ${TINT[t.tint]}`} data-tile={t.id}>
              <TileBody t={t} />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

