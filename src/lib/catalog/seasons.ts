/**
 * „De sezon”: the sheets that fit a time of the year, picked by hand from sheets that exist (the
 * catalogue's ids, ./index.ts; „seo:<slug>” for a free sheet with its own page, seo/catalog.ts).
 * Nothing is drawn for a season here: where a season has no sheet of its own, it simply has fewer.
 *
 * A season shows on „Fișe gata făcute” (/cauta) from a few weeks before its day until a little after
 * it, and always on its own page (/fise-de-sezon/<id>), for the people who look for it on Google
 * ahead of time. Light on purpose: the search page reads it in the browser, with the date of the visit.
 */

export type SeasonId = 'craciun' | 'martisor' | 'paste' | '1-iunie' | 'scoala' | 'toamna';

export interface Season {
  id: SeasonId;
  /** The chip and the heading of the section: „Crăciun și iarnă”. */
  title: string;
  /** The page's <h1>, <title> (at most 60 characters) and meta description (at most 155). */
  h1: string;
  pageTitle: string;
  description: string;
  /** Two sentences for the page. */
  intro: string;
  /** When, in words: „decembrie”. */
  when: string;
  /** The day it is about, in a year (month 1–12). */
  day: (year: number) => { month: number; day: number };
  /** Shown that many days before the day … */
  before: number;
  /** … and that many after it. */
  after: number;
  /** The sheets, best first. */
  items: string[];
}

/** Orthodox Easter (the Julian computus, Meeus), in the Gregorian calendar: 2026-04-12, 2027-05-02. */
export function orthodoxEaster(year: number): { month: number; day: number } {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const julianMonth = Math.floor((d + e + 114) / 31);
  const julianDay = ((d + e + 114) % 31) + 1;
  // Julian → Gregorian: 13 days later (1900–2099)
  const date = new Date(Date.UTC(year, julianMonth - 1, julianDay + 13));
  return { month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** The school year starts on the second Monday of September (2024-09-09, 2025-09-08). */
function secondMondayOfSeptember(year: number): { month: number; day: number } {
  const first = new Date(Date.UTC(year, 8, 1)).getUTCDay();
  const firstMonday = 1 + ((8 - first) % 7);
  return { month: 9, day: firstMonday + 7 };
}

export const SEASONS: Season[] = [
  {
    id: 'craciun',
    title: 'Crăciun și iarnă',
    h1: 'Fișe de Crăciun și de iarnă',
    pageTitle: 'Fișe de Crăciun și de iarnă pentru grădiniță și școală',
    description: 'Fișe de printat pentru Moș Nicolae, Crăciun și iarnă: cuvinte de trasat, labirint, umbre, colorat după cod, diferențe. Grădiniță, pregătitoare, clasa I.',
    intro: 'Pentru săptămânile dinaintea vacanței: Moș Nicolae, bradul, Moș Crăciun și zăpada, pe fișe gata de printat. Fiecare se descarcă așa cum e sau se schimbă în generator.',
    when: 'de la Moș Nicolae până după Anul Nou',
    day: () => ({ month: 12, day: 25 }),
    before: 35,
    after: 20,
    items: ['seo:tema-craciun', 'seo:tema-mos-nicolae', 'seo:tema-iarna', 'games:shadow:6', 'games:maze:4', 'games:color:6', 'games:colsum:6', 'games:diff:6', 'games:trace:6', 'games:season:5', 'games:dots:tree', 'games:lines:2', 'games:lines:1', 'games:water:1', 'games:soct:iarna'],
  },
  {
    id: 'martisor',
    title: 'Mărțișor și primăvară',
    h1: 'Fișe de primăvară, pentru 1 și 8 Martie',
    pageTitle: 'Fișe de primăvară pentru Mărțișor – grădiniță și școală',
    description: 'Fișe de printat pentru începutul primăverii: cuvinte de trasat, floarea și fluturele colorate după cod, părțile plantei, simetrie. Grădiniță și școală.',
    intro: 'Pentru săptămâna Mărțișorului și a zilei de 8 Martie: flori, fluturi și semnele primăverii. Fiecare fișă se descarcă așa cum e sau se schimbă în generator.',
    when: 'sfârșitul lui februarie și începutul lui martie',
    day: () => ({ month: 3, day: 1 }),
    before: 28,
    after: 8,
    items: ['seo:tema-primavara', 'games:season:2', 'games:color:4', 'games:colsum:4', 'games:plant:1', 'games:color:3', 'games:sym:3', 'games:soct:primavara'],
  },
  {
    id: 'paste',
    title: 'Paște',
    h1: 'Fișe de primăvară pentru Paște',
    pageTitle: 'Fișe de Paște și de primăvară pentru grădiniță',
    description: 'Fișe de printat pentru săptămânile dinaintea Paștelui: labirintul iepurașului, puii animalelor, primăvara, cuvinte de trasat. Grădiniță și pregătitoare.',
    intro: 'Pentru săptămânile dinaintea vacanței de Paște: iepurașul, puii animalelor și primăvara. Fiecare fișă se descarcă așa cum e sau se schimbă în generator.',
    when: 'cu patru săptămâni înainte de Paștele ortodox',
    day: orthodoxEaster,
    before: 28,
    after: 1,
    items: ['games:maze:1', 'games:baby:1', 'games:baby:2', 'games:baby:3', 'games:season:2', 'seo:tema-primavara'],
  },
  {
    id: '1-iunie',
    title: '1 Iunie și vara',
    h1: 'Fișe distractive pentru 1 Iunie',
    pageTitle: 'Fișe pentru 1 Iunie, Ziua Copilului, și pentru vară',
    description: 'Fișe distractive de printat pentru 1 Iunie și ultimele zile de școală: vara, diferențe, labirint, colorat după cod, unește punctele, emoțiile.',
    intro: 'Pentru Ziua Copilului și ultimele zile dinaintea vacanței de vară: jocuri pe hârtie și vara. Fiecare fișă se descarcă așa cum e sau se schimbă în generator.',
    when: 'mai și începutul lui iunie',
    day: () => ({ month: 6, day: 1 }),
    before: 28,
    after: 1,
    items: ['games:season:3', 'games:diff:2', 'games:diff:3', 'games:color:5', 'games:dots:boat', 'games:maze:2', 'games:feel:1'],
  },
  {
    id: 'scoala',
    title: 'Început de an școlar',
    h1: 'Fișe pentru începutul anului școlar',
    pageTitle: 'Fișe pentru începutul anului școlar și evaluarea inițială',
    description: 'Fișe de printat pentru primele săptămâni de școală și grădiniță: regulile clasei, emoțiile, grafisme, litere și cifre, evaluări inițiale cu barem.',
    intro: 'Pentru primele săptămâni: regulile clasei, emoțiile, mâna care se pregătește de scris și evaluarea inițială. Fiecare fișă se descarcă așa cum e sau se schimbă în generator.',
    when: 'sfârșitul lui august și septembrie',
    day: secondMondayOfSeptember,
    before: 28,
    after: 14,
    items: ['games:rules:1', 'games:feel:1', 'fisa:grafisme', 'games:trace:1', 'fisa:litere-tipar', 'fisa:cifre', 'fisa:evaluare-gradinita', 'fisa:evaluare-clr', 'fisa:evaluare-mate', 'fisa:evaluare-citire'],
  },
  {
    id: 'toamna',
    title: 'Toamna',
    h1: 'Fișe de toamnă',
    pageTitle: 'Fișe de toamnă pentru grădiniță și clasa pregătitoare',
    description: 'Fișe de printat pentru toamnă: cuvinte de trasat, fructe și legume de sortat și numărat, umbre, ce se întâmplă toamna. Grădiniță și clasa pregătitoare.',
    intro: 'Pentru temele de toamnă: frunze, fructe și legume, recolta. Fiecare fișă se descarcă așa cum e sau se schimbă în generator.',
    when: 'septembrie, octombrie și noiembrie',
    day: () => ({ month: 10, day: 1 }),
    before: 21,
    after: 45,
    items: ['seo:tema-toamna', 'seo:tema-fructe-legume', 'games:season:4', 'games:sort:1', 'games:group:1', 'games:group:4', 'games:shadow:2', 'games:soct:toamna'],
  },
];

export const SEASON_ROOT = '/fise-de-sezon';

export function isSeasonId(id: string | null | undefined): id is SeasonId {
  return !!id && SEASONS.some((s) => s.id === id);
}

export function seasonById(id: string | null | undefined): Season | undefined {
  return SEASONS.find((s) => s.id === id);
}

/** The ids of the sheets of each season, for the filter. */
export const SEASON_ITEMS = Object.fromEntries(SEASONS.map((s) => [s.id, new Set(s.items)])) as Record<SeasonId, Set<string>>;

const DAY = 86_400_000;
const dayNumber = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / DAY);

/**
 * How many days until a season is shown (0 while it is shown): the visit's own calendar day, the
 * window around the day of this year, of the last one (Christmas in January) and of the next one.
 */
export function daysUntil(season: Season, now: Date): number {
  const today = dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
  let best = Infinity;
  for (const year of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const { month, day } = season.day(year);
    const at = dayNumber(year, month, day);
    const from = at - season.before;
    const to = at + season.after;
    if (today >= from && today <= to) return 0;
    if (from > today) best = Math.min(best, from - today);
  }
  return best;
}

/** The seasons shown now (the nearest day first). */
export function currentSeasons(now: Date): Season[] {
  return seasonsInOrder(now).filter((s) => daysUntil(s, now) === 0);
}

/** Every season, the one shown now first, then the next ones in the order they come. */
export function seasonsInOrder(now: Date): Season[] {
  const today = dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const distance = (s: Season) => {
    const wait = daysUntil(s, now);
    if (wait > 0) return wait * 10;
    // shown now: the nearer its day, the earlier
    const near = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => {
      const { month, day } = s.day(y);
      return Math.abs(dayNumber(y, month, day) - today);
    });
    return -1000 + Math.min(...near) / 100;
  };
  return [...SEASONS].sort((a, b) => distance(a) - distance(b));
}
