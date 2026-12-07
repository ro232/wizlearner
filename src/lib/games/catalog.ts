/**
 * The on-screen games („Jocuri pe ecran”, /joaca): names, levels and the line for the adult.
 * Small and data-only: the hub, the game pages and the game shell read it, the engines do not.
 */

export const GAMES_ROOT = '/joaca';

export type GameSlug = 'traseaza' | 'silabe' | 'vocale' | 'intrusul' | 'desparte' | 'scrie' | 'rime' | 'memorie' | 'propozitia' | 'ceasul' | 'sudoku';

/** The groups of the hub, in the order shown. */
export type GameGroup = 'litere' | 'sunete' | 'logica';

export const GAME_GROUPS: readonly { id: GameGroup; title: string; text: string }[] = [
  { id: 'litere', title: 'Litere', text: 'Trasează, recunoaște și scrie literele.' },
  { id: 'sunete', title: 'Sunete și silabe', text: 'Cuvântul spus în gând: cu ce începe, cum se desparte, cum se termină.' },
  { id: 'logica', title: 'Propoziții, ceas și logică', text: 'Pentru cei mai mari: citește o propoziție, spune ora, completează un careu.' },
];

export type Level = 1 | 2 | 3;

/**
 * A game can have one more level, easier than 1 (sudoku: the 3 × 3 square). It is 0, not a renumbering, so the level
 * saved on a device (1–3) keeps meaning the same thing; the picker numbers the levels by their place, from 1.
 */
export type GameLevel = 0 | Level;

export interface LevelInfo {
  label: string;
  text: string;
}

export interface GameInfo {
  slug: GameSlug;
  group: GameGroup;
  title: string;
  /** One line on the hub card. */
  text: string;
  /** What the child does, said to the adult on the game page. */
  howTo: string;
  /** Page title and description for search engines. */
  metaTitle: string;
  metaDescription: string;
  levels: Record<Level, LevelInfo> & { 0?: LevelInfo };
  /** The game shows pictures (from /joaca/poze.json, fetched ahead when the page opens). */
  pictures?: boolean;
}

export const GAMES: readonly GameInfo[] = [
  {
    slug: 'traseaza',
    group: 'litere',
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
    slug: 'vocale',
    group: 'litere',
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
    slug: 'memorie',
    group: 'litere',
    pictures: true,
    title: 'Memorie literă–imagine',
    text: 'Cartonașe întoarse: copilul găsește perechile, o literă și o poză care începe cu ea.',
    howTo: 'Copilul întoarce câte două cartonașe. O pereche e o literă și o poză care începe cu ea (M și măr). Dacă nu se potrivesc, se întorc la loc. Fără limită de mutări.',
    metaTitle: 'Memorie cu litere și imagini — joc pentru copii',
    metaDescription: 'Joc de memorie: copilul găsește perechi dintre o literă și o poză care începe cu ea. 6, 8 sau 12 cartonașe, fără grabă, fără cont și fără reclame.',
    levels: {
      1: { label: '6 cartonașe', text: 'Trei perechi' },
      2: { label: '8 cartonașe', text: 'Patru perechi' },
      3: { label: '12 cartonașe', text: 'Șase perechi' },
    },
  },
  {
    slug: 'scrie',
    group: 'litere',
    pictures: true,
    title: 'Scrie cuvântul',
    text: 'O poză și câte o căsuță pentru fiecare literă: copilul alege literele pe rând și scrie cuvântul.',
    howTo: 'Copilul se uită la poză, spune cuvântul rar și atinge literele în ordine. O literă greșită nu intră în căsuță; după două încercări, litera bună se luminează.',
    metaTitle: 'Scrie cuvântul după poză — joc pentru copii',
    metaDescription: 'Copilul vede o poză și scrie cuvântul alegând literele pe rând, cu ă, â, î, ș, ț. Trei niveluri, fără cont, fără reclame și fără sunet.',
    levels: {
      1: { label: 'Cuvinte scurte', text: 'cal, urs, lună; prima literă e scrisă' },
      2: { label: 'Cuvinte mai lungi', text: 'balon, pisică; prima literă e scrisă' },
      3: { label: 'Fără ajutor', text: 'Cuvinte lungi, litere asemănătoare: a ă â, s ș' },
    },
  },
  {
    slug: 'silabe',
    group: 'sunete',
    pictures: true,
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
    slug: 'desparte',
    group: 'sunete',
    pictures: true,
    title: 'Desparte în silabe',
    text: 'O poză și cuvântul ei: copilul atinge între litere acolo unde se desparte cuvântul.',
    howTo: 'Copilul spune cuvântul rar, bătând din palme, și atinge între litere unde se desparte. Apoi apasă „Verifică”. O despărțire greșită se colorează blând; după două încercări vede despărțirea bună.',
    metaTitle: 'Desparte cuvântul în silabe — joc pentru copii',
    metaDescription: 'Copilul atinge între litere ca să despartă cuvântul în silabe, apoi verifică. Despărțire după DOOM 3, trei niveluri, fără cont și fără reclame.',
    levels: {
      1: { label: 'Două silabe', text: 'ca-să, del-fin, ri-glă' },
      2: { label: 'Trei silabe', text: 'pi-si-că, ba-na-nă' },
      3: { label: 'Patru silabe', text: 'te-le-vi-zor, ve-ve-ri-ță' },
    },
  },
  {
    slug: 'intrusul',
    group: 'sunete',
    pictures: true,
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
  {
    slug: 'rime',
    group: 'sunete',
    pictures: true,
    title: 'Perechi care rimează',
    text: 'Cuvinte cu poze: copilul unește perechile care se termină la fel, ca pisică și furnică.',
    howTo: 'Copilul spune cuvintele cu voce tare și ascultă cum se termină. Atinge un cuvânt, apoi perechea lui care rimează. Dacă nu rimează, încearcă alt cuvânt.',
    metaTitle: 'Perechi care rimează — joc pentru copii',
    metaDescription: 'Copilul unește cuvintele care rimează: pisică și furnică, tort și cort. Cartonașe cu poze și cuvinte, trei niveluri, fără cont și fără reclame.',
    levels: {
      1: { label: 'Trei perechi', text: 'De două ori câte 6 cartonașe' },
      2: { label: 'Patru perechi', text: 'De două ori câte 8 cartonașe' },
      3: { label: 'Șase perechi', text: '12 cartonașe deodată' },
    },
  },
  {
    slug: 'propozitia',
    group: 'logica',
    title: 'Construiește propoziția',
    text: 'Cuvinte amestecate: copilul le atinge în ordine și face propoziția.',
    howTo: 'Copilul citește cuvintele și le atinge în ordinea bună. Propoziția începe cu litera mare, iar punctul de la sfârșit e deja pus. Un cuvânt greșit rămâne la locul lui.',
    metaTitle: 'Construiește propoziția — joc de citire',
    metaDescription: 'Copilul atinge cuvintele în ordine și formează propoziția, cu literă mare la început și punct la sfârșit. Clasa I și a II-a, fără cont și fără reclame.',
    levels: {
      1: { label: 'Trei cuvinte', text: 'Pisica bea lapte.' },
      2: { label: 'Patru sau cinci cuvinte', text: 'Mama citește o carte.' },
      3: { label: 'Propoziții mai lungi', text: 'Cinci–șapte cuvinte, clasa a II-a' },
    },
  },
  {
    slug: 'ceasul',
    group: 'logica',
    title: 'Cât este ceasul?',
    text: 'Un ceas cu ace: copilul alege ora potrivită dintre trei variante.',
    howTo: 'Copilul se uită la ceas: acul mic arată ora, acul mare arată minutele. Alege dintre trei variante pe cea potrivită; dacă greșește, vede unde sunt acele și mai încearcă.',
    metaTitle: 'Cât este ceasul? Joc cu ceasul cu ace',
    metaDescription: 'Copilul citește ora pe un ceas cu ace și alege varianta potrivită: ore fixe, jumătăți, sferturi și din 5 în 5 minute. Fără cont și fără reclame.',
    levels: {
      1: { label: 'Ore fixe', text: 'ora 3, ora 8' },
      2: { label: 'Și jumătăți', text: 'ora 3 și jumătate' },
      3: { label: 'Sferturi și minute', text: 'ora 7 fără un sfert, ora 4 și 20 de minute' },
    },
  },
  {
    slug: 'sudoku',
    group: 'logica',
    pictures: true,
    title: 'Sudoku cu imagini',
    text: 'Un careu cu poze, de 3 × 3 sau de 4 × 4: pe fiecare rând și pe fiecare coloană, fiecare poză o singură dată.',
    howTo: 'Copilul atinge o căsuță goală, apoi alege poza care lipsește. Pe fiecare rând și pe fiecare coloană, fiecare poză apare o singură dată; în careul de 4 × 4, și în fiecare pătrat de 2 × 2.',
    metaTitle: 'Sudoku cu imagini 3 × 3 și 4 × 4 pentru copii',
    metaDescription: 'Sudoku cu poze în loc de cifre, de 3 × 3 și de 4 × 4: copilul completează căsuțele goale. O singură soluție, fără cont și fără reclame.',
    levels: {
      0: { label: 'Trei imagini, 3 × 3', text: '4 căsuțe de completat' },
      1: { label: 'Patru imagini, 4 × 4', text: 'Două goluri pe rând: 8 căsuțe' },
      2: { label: '4 × 4, mai multe goluri', text: '10 căsuțe de completat' },
      3: { label: '4 × 4, puține indicii', text: '12 căsuțe, doar 4 poze date' },
    },
  },
];

/** The levels of a game in the picker's order: the easier level 0 first, where the game has one. */
export function levelsOf(game: Pick<GameInfo, 'levels'>): GameLevel[] {
  return game.levels[0] ? [0, 1, 2, 3] : [1, 2, 3];
}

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
  /** Pairs of cards turned (memory only; shown at the end, never during the game). */
  moves?: number;
}

/** The games of a group of the hub, in the catalogue's order. */
export const gamesOf = (group: GameGroup) => GAMES.filter((g) => g.group === group);
