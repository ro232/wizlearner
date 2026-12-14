/**
 * „Colorează” (desen-pages.ts draws the pages, coloring/drawing.ts the drawings): sheets to colour, made of our own
 * drawings (assets/desene, scripts/build-coloring.mjs), without imports, so the access rules, the store, the catalogue
 * and the curriculum can ask about an item without loading the sheets.
 *
 * One item per theme and layout: "desen<n>:<theme>", n = 1 (one large drawing on the page), 2 (two, one above the other)
 * or 4 (a 2 × 2 grid). The drawings of a page are drawn from its theme with the seed of the sheet, never twice on a page;
 * „Altă variantă” gives others. The themes and the names follow assets/desene/teme.json (a test checks they agree).
 * The prefixes are used by no other family.
 */
export type DesenLayout = 1 | 2 | 4;

export interface DesenTheme {
  id: string;
  /** The name of the theme (teme.json „titlu”): „Animale de la fermă”, on its button in the picker. */
  name: string;
  /** The title of the page after „Colorează”: „animalele de la fermă”. */
  title: string;
  /** What the adult asks while the child colours, with several drawings on the page. */
  ask: string;
  /** The same with one drawing. */
  askOne: string;
  /** The drawings (file name in assets/desene, without .svg) and their names, with the article. */
  drawings: Record<string, string>;
}

export const DESEN_THEMES: readonly DesenTheme[] = [
  {
    id: 'ferma', name: 'Animale de la fermă', title: 'animalele de la fermă',
    ask: 'Spune cum se numește fiecare animal și ce sunet face.', askOne: 'Spune cum se numește animalul și ce sunet face.',
    drawings: { vaca: 'vaca', vitel: 'vițelul', oaie: 'oaia', capra: 'capra', cal: 'calul', magar: 'măgarul', gaina: 'găina', cocos: 'cocoșul', pui: 'puiul', rata: 'rața', gasca: 'gâsca', curcan: 'curcanul', iepure: 'iepurele' },
  },
  {
    id: 'casa_animale', name: 'Animale de casă', title: 'animalele de casă',
    ask: 'Spune cum se numește fiecare animal și cum avem grijă de el.', askOne: 'Spune cum se numește animalul și cum avem grijă de el.',
    drawings: { pisica: 'pisica', caine: 'câinele', hamster: 'hamsterul', porcusor: 'porcușorul de Guineea', perus: 'perușul', peste: 'peștișorul' },
  },
  {
    id: 'padure', name: 'Animale din pădure', title: 'animalele din pădure',
    ask: 'Spune cum se numește fiecare animal și ce mănâncă.', askOne: 'Spune cum se numește animalul și ce mănâncă.',
    drawings: { urs: 'ursul', vulpe: 'vulpea', arici: 'ariciul', veverita: 'veverița', cerb: 'cerbul', iepure_camp: 'iepurele de câmp', bufnita: 'bufnița', lup: 'lupul' },
  },
  {
    id: 'exotice', name: 'Animale din țările calde și reci', title: 'animalele din țările calde și reci',
    ask: 'Spune cum se numește fiecare animal. Trăiește unde e cald sau unde e frig?', askOne: 'Spune cum se numește animalul. Trăiește unde e cald sau unde e frig?',
    drawings: { leu: 'leul', elefant: 'elefantul', girafa: 'girafa', maimuta: 'maimuța', zebra: 'zebra', crocodil: 'crocodilul', pinguin: 'pinguinul' },
  },
  {
    id: 'pasari_insecte', name: 'Păsări și insecte', title: 'păsările și gâzele',
    ask: 'Spune cum se numește fiecare vietate. Care dintre ele zboară?', askOne: 'Spune cum se numește vietatea. Zboară sau nu?',
    drawings: { randunica: 'rândunica', barza: 'barza', vrabie: 'vrabia', buburuza: 'buburuza', fluture: 'fluturele', albina: 'albina', furnica: 'furnica', melc: 'melcul', rama: 'râma', libelula: 'libelula' },
  },
  {
    id: 'fructe_legume', name: 'Fructe și legume', title: 'fructele și legumele',
    ask: 'Care sunt fructe și care sunt legume?', askOne: 'Este fruct sau legumă? Ce culoare are?',
    drawings: { mar: 'mărul', para: 'para', struguri: 'strugurii', capsuna: 'căpșuna', cirese: 'cireșele', morcov: 'morcovul', rosie: 'roșia', castravete: 'castravetele', ardei: 'ardeiul', ceapa: 'ceapa' },
  },
  {
    id: 'scoala', name: 'La grădiniță și la școală', title: 'lucrurile de la grădiniță și de la școală',
    ask: 'Spune cum se numește fiecare lucru și la ce îl folosim.', askOne: 'Spune cum se numește lucrul și la ce îl folosim.',
    drawings: { ghiozdan: 'ghiozdanul', creion: 'creionul', carte: 'cartea', foarfeca: 'foarfeca', lipici: 'lipiciul', rigla: 'rigla', creioane: 'creioanele colorate', minge: 'mingea', cuburi: 'cuburile', ursulet: 'ursulețul' },
  },
  {
    id: 'transport', name: 'Mijloace de transport', title: 'mijloacele de transport',
    ask: 'Care merg pe uscat, care pe apă și care prin aer?', askOne: 'Merge pe uscat, pe apă sau prin aer?',
    drawings: { autobuz: 'autobuzul', tren: 'trenul', avion: 'avionul', bicicleta: 'bicicleta', motocicleta: 'motocicleta', tractor: 'tractorul', barca: 'barca', submarin: 'submarinul', balon: 'balonul', racheta: 'racheta' },
  },
  {
    id: 'casa', name: 'Casa mea', title: 'casa și lucrurile din ea',
    ask: 'Spune cum se numește fiecare lucru și în ce cameră îl găsim.', askOne: 'Spune cum se numește și unde îl găsim în casă.',
    drawings: { casa: 'casa', pat: 'patul', masa: 'masa', dulap: 'dulapul', veioza: 'veioza', farfurie: 'farfuria', cana: 'cana', oala: 'oala', pahar: 'paharul' },
  },
  {
    id: 'igiena', name: 'Curat și sănătos', title: 'lucrurile care ne țin curați',
    ask: 'Spune la ce folosește fiecare lucru și când îl folosim.', askOne: 'Spune la ce folosește și când îl folosim.',
    drawings: { periuta: 'periuța și pasta de dinți', sapun: 'săpunul', prosop: 'prosopul', pieptene: 'pieptenele', spalat_maini: 'spălatul pe mâini', cada: 'cada', sampon: 'șamponul', perie: 'peria de păr', servetele: 'șervețelele' },
  },
  {
    id: 'haine', name: 'Hainele', title: 'hainele',
    ask: 'Spune cum se numește fiecare haină și când o purtăm.', askOne: 'Spune cum se numește și când o purtăm.',
    drawings: { tricou: 'tricoul', pantaloni: 'pantalonii', rochie: 'rochia', geaca: 'geaca', cizme: 'cizmele', sandale: 'sandalele', palarie: 'pălăria' },
  },
  {
    id: 'vreme', name: 'Vremea', title: 'vremea',
    ask: 'Spune ce arată fiecare imagine. Cum este vremea azi?', askOne: 'Spune ce arată imaginea. Cum este vremea azi?',
    drawings: { soare: 'soarele', nor_ploaie: 'norul cu ploaie', umbrela: 'umbrela', curcubeu: 'curcubeul', fulger: 'fulgerul' },
  },
  {
    id: 'meserii', name: 'Meserii', title: 'oamenii și meseriile lor',
    ask: 'Spune ce meserie are fiecare om și cu ce ne ajută.', askOne: 'Spune ce meserie are omul și cu ce ne ajută.',
    drawings: { pompier: 'pompierul', medic: 'medicul', politist: 'polițistul', invatatoare: 'învățătoarea', constructor: 'constructorul', fermier: 'fermierul', brutar: 'brutarul', postas: 'poștașul', pilot: 'pilotul', coafeza: 'coafeza' },
  },
  {
    id: 'circulatie', name: 'Pe stradă', title: 'ce vedem pe stradă',
    ask: 'Spune ce arată fiecare imagine și cum traversăm strada în siguranță.', askOne: 'Spune ce arată imaginea și cum ne ajută pe stradă.',
    drawings: { semafor: 'semaforul', semafor_pietoni: 'semaforul pentru pietoni', trecere: 'trecerea de pietoni', semn_rotund: 'indicatorul rotund', semn_triunghi: 'indicatorul triunghiular', autobuz: 'autobuzul', bicicleta: 'bicicleta' },
  },
  {
    id: 'plante', name: 'Flori și plante', title: 'florile și plantele',
    ask: 'Spune cum se numește fiecare floare. De ce are nevoie o plantă ca să crească?', askOne: 'Spune ce arată imaginea. De ce are nevoie o plantă ca să crească?',
    drawings: { lalea: 'laleaua', floarea_soarelui: 'floarea-soarelui', trandafir: 'trandafirul', samanta: 'sămânța care încolțește', ghiveci: 'floarea din ghiveci' },
  },
  {
    id: 'muzica_joaca', name: 'Muzică și joacă', title: 'instrumentele și jucăriile',
    ask: 'Care sunt instrumente muzicale și care sunt jucării? Cum sună fiecare instrument?', askOne: 'Este instrument muzical sau jucărie?',
    drawings: { toba: 'toba', chitara: 'chitara', xilofon: 'xilofonul', zmeu: 'zmeul', minge: 'mingea', ursulet: 'ursulețul', cuburi: 'cuburile' },
  },
];

export const DESEN_LAYOUTS: readonly DesenLayout[] = [1, 2, 4];

const BY_ID = new Map(DESEN_THEMES.map((t) => [t.id, t]));
const ITEM = /^desen([124]):([a-z_]+)$/;

export function isDesenItem(item: string): boolean {
  const m = ITEM.exec(item);
  return !!m && BY_ID.has(m[2]);
}

/** The theme of an item (null for anything else). */
export function desenThemeOf(item: string): DesenTheme | null {
  const m = ITEM.exec(item);
  return (m && BY_ID.get(m[2])) ?? null;
}

/** How many drawings a page of the item has. */
export function desenLayoutOf(item: string): DesenLayout | null {
  const m = ITEM.exec(item);
  return m && BY_ID.has(m[2]) ? (Number(m[1]) as DesenLayout) : null;
}

/** The item of a theme and a layout. */
export function desenItem(theme: string, layout: DesenLayout): string {
  return `desen${layout}:${theme}`;
}

/** Every item, in picker order: theme by theme, 1, 2 and 4 on the page. */
export function desenItems(): string[] {
  return DESEN_THEMES.flatMap((t) => DESEN_LAYOUTS.map((n) => desenItem(t.id, n)));
}

/** The free plan: every layout of the first theme (the animals of the farm). */
export function isFreeDesenItem(item: string): boolean {
  return isDesenItem(item) && desenThemeOf(item)!.id === DESEN_THEMES[0].id;
}

/** „Altă variantă”: the drawings of every page are drawn from the theme. */
export function hasDesenVariants(item: string): boolean {
  return isDesenItem(item);
}
