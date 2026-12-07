/**
 * The on-screen games („Jocuri pe ecran”, /joaca): names, levels and the line for the adult.
 * Small and data-only: the hub, the game pages and the game shell read it, the engines do not.
 */

export const GAMES_ROOT = '/joaca';

export type GameSlug = 'traseaza' | 'silabe' | 'vocale' | 'intrusul';

export type Level = 1 | 2 | 3;

export interface LevelInfo {
  label: string;
  text: string;
}

export interface GameInfo {
  slug: GameSlug;
  title: string;
  /** One line on the hub card. */
  text: string;
  /** What the child does, said to the adult on the game page. */
  howTo: string;
  /** Page title and description for search engines. */
  metaTitle: string;
  metaDescription: string;
  levels: Record<Level, LevelInfo>;
}

export const GAMES: readonly GameInfo[] = [
  {
    slug: 'traseaza',
    title: 'Trasează litera',
    text: 'Copilul trasează cu degetul litera pe liniatură, linie cu linie, în ordinea de pe fișe.',
    howTo: 'Copilul pune degetul pe punctul cu număr și merge pe linie până la capăt. Liniile se trasează în ordine, pe direcția bună. În dreapta vede cât de precis a fost.',
    metaTitle: 'Trasează litera cu degetul — joc pe ecran',
    metaDescription: 'Copilul trasează litera cu degetul pe telefon sau tabletă, în ordinea liniilor de pe fișe, și vede precizia. Fără cont, fără reclame.',
    levels: {
      1: { label: 'Literă mare, cu ghid', text: 'Linia groasă și săgeți pe direcție' },
      2: { label: 'Literă normală', text: 'Linia mai subțire, fără săgeți' },
      3: { label: 'Literă mică', text: 'Doar conturul subțire și punctul de start' },
    },
  },
  {
    slug: 'silabe',
    title: 'Pune silabele în ordine',
    text: 'O poză și silabele amestecate: copilul le atinge în ordine și face cuvântul.',
    howTo: 'Copilul se uită la poză, spune cuvântul în gând și atinge silabele în ordine. Dacă alege greșit, silaba rămâne la loc și mai încearcă.',
    metaTitle: 'Pune silabele în ordine — joc pentru copii',
    metaDescription: 'Copilul vede o poză și atinge silabele în ordine ca să formeze cuvântul. Despărțire corectă în silabe, trei niveluri, fără cont și fără reclame.',
    levels: {
      1: { label: 'Două silabe scurte', text: 'ca-să, lu-nă, to-bă' },
      2: { label: 'Două silabe mai lungi', text: 'del-fin, car-te, ba-lon' },
      3: { label: 'Trei sau patru silabe', text: 'pi-si-că, ba-na-nă, te-le-vi-zor' },
    },
  },
  {
    slug: 'vocale',
    title: 'Prinde vocalele',
    text: 'Literele coboară încet; copilul atinge doar vocalele. Nu se pierde nimic.',
    howTo: 'Literele coboară încet. Copilul atinge doar vocalele: a, ă, â, e, i, î, o, u. Literele scăpate trec mai departe, fără vieți pierdute.',
    metaTitle: 'Prinde vocalele — joc calm pentru copii',
    metaDescription: 'Literele coboară încet pe ecran, iar copilul atinge doar vocalele. Fără grabă și fără vieți pierdute, cu viteză reglabilă. Fără cont, fără reclame.',
    levels: {
      1: { label: 'Puține litere, încet', text: 'Litere mici, câte două pe ecran' },
      2: { label: 'Mai multe litere', text: 'Litere mici, câte trei pe ecran' },
      3: { label: 'Și litere mari', text: 'Litere mari și mici amestecate' },
    },
  },
  {
    slug: 'intrusul',
    title: 'Intrusul',
    text: 'Patru poze: trei încep cu același sunet. Copilul o găsește pe cea diferită.',
    howTo: 'Copilul spune în gând numele fiecărei poze. Trei încep cu același sunet; o atinge pe cea care începe altfel.',
    metaTitle: 'Intrusul: care poză nu începe la fel? — joc',
    metaDescription: 'Patru poze, trei încep cu același sunet. Copilul o găsește pe cea care începe altfel. Joc de auz fonematic, fără cont și fără reclame.',
    levels: {
      1: { label: 'Cu litera arătată', text: 'Vede litera cu care încep trei poze' },
      2: { label: 'Fără literă', text: 'Ghicește singur sunetul comun' },
      3: { label: 'Sunete apropiate', text: 'B și P, T și D, F și V…' },
    },
  },
];

export function gameBySlug(slug: string): GameInfo | undefined {
  return GAMES.find((g) => g.slug === slug);
}

export const gamePath = (slug: GameSlug) => `${GAMES_ROOT}/${slug}`;

/** What a finished round reports: X done well out of Y, and for tracing the mean precision. */
export interface RoundResult {
  done: number;
  total: number;
  /** Mean precision of the round, 0–100 (tracing only). */
  precision?: number;
}
