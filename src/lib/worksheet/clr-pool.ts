/**
 * More sheets of the „Comunicare” kinds, for „Altă variantă” (clr-variants.ts draws from them): the stories, the texts to
 * listen to and the signs added to the ones of clr.ts. Every text is original, written for these sheets; every story grows
 * or changes one way only (a cow, milk, cheese, bread with cheese); every sign has one meaning; every question one right
 * answer among three. The pictures are Twemoji of the icon set (src/lib/hints/icons.json), never one of the pictures a child
 * names otherwise (src/lib/hints/picture-words.ts).
 */
import type { ListenQuestion, ListenSet, PanelPic, SignQuestion, Story } from './clr';

const pic = (e: string, x: number, y: number, s: number): PanelPic => ({ e, x, y, s });

// ───────────────────────── Povestea în imagini: ten more stories ─────────────────────────

export const MORE_STORIES: Story[] = [
  {
    titles: ['Laptele și brânza', 'Ziua bunicii', 'La săniuș'],
    panels: [
      { pics: [pic('🐄', 66, 36, 40), pic('🧑‍🌾', 24, 37, 30), pic('🪣', 45, 50, 12)], ground: 'grass', caption: 'Fermierul mulge vaca.' },
      { pics: [pic('🧑‍🌾', 24, 37, 28), pic('🥛', 58, 41, 16), pic('🥛', 76, 41, 16)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 56 }], caption: 'Laptele proaspăt ajunge pe masă.' },
      { pics: [pic('🧑‍🌾', 24, 37, 28), pic('🧀', 60, 42, 18), pic('🧀', 78, 42, 18)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 56 }], caption: 'Din lapte, fermierul face brânză.' },
      { pics: [pic('👧', 24, 37, 28), pic('🍞', 56, 42, 16), pic('🧀', 76, 42, 16)], ground: 'floor', extras: [{ kind: 'table', x: 64, y: 50, s: 54 }], caption: 'Fetița mănâncă pâine cu brânză.' },
    ],
  },
  {
    titles: ['Fularul de lână', 'Mingea pierdută', 'Vara la mare'],
    panels: [
      { pics: [pic('👵', 24, 36, 30), pic('🧶', 58, 42, 16), pic('🧶', 78, 42, 16)], ground: 'floor', extras: [{ kind: 'table', x: 68, y: 50, s: 50 }], caption: 'Bunica are două ghemuri de lână.' },
      { pics: [pic('👵', 24, 36, 30), pic('🧶', 58, 42, 16), pic('🧣', 80, 42, 18)], ground: 'floor', extras: [{ kind: 'table', x: 68, y: 50, s: 50 }], caption: 'Bunica împletește din lână un fular.' },
      { pics: [pic('👵', 24, 36, 30), pic('🧣', 50, 42, 16), pic('👦', 76, 37, 28)], ground: 'floor', caption: 'Bunica îi dă fularul nepotului.' },
      { pics: [pic('👦', 46, 31, 30), pic('🧣', 46, 47, 15)], ground: 'snow', extras: [{ kind: 'flakes', x: 50, y: 40, s: 1 }], caption: 'Iarna, băiatul poartă fularul cel nou.' },
    ],
  },
  {
    titles: ['Băiatul s-a făcut bine', 'Excursia la munte', 'Pisica și ghemul'],
    panels: [
      { pics: [pic('🛏️', 58, 42, 44), pic('🤧', 46, 38, 17)], ground: 'floor', caption: 'Băiatul este răcit și stă în pat.' },
      { pics: [pic('🧑‍⚕️', 24, 37, 30), pic('🩺', 45, 32, 12), pic('🛏️', 72, 44, 36), pic('🤧', 62, 40, 14)], ground: 'floor', caption: 'Doctorul vine și îl consultă.' },
      { pics: [pic('👩', 24, 37, 30), pic('💊', 45, 40, 12), pic('🛏️', 72, 44, 36), pic('🙂', 62, 40, 14)], ground: 'floor', caption: 'Mama îi dă medicamentul și băiatul se simte mai bine.' },
      { pics: [pic('☀️', 86, 13, 14), pic('👦', 34, 38, 30), pic('⚽', 66, 51, 14)], ground: 'grass', caption: 'Băiatul s-a făcut bine și se joacă afară.' },
    ],
  },
  {
    titles: ['Bradul de Crăciun', 'Vara la bunici', 'Grădina cu flori'],
    panels: [
      { pics: [pic('👨', 26, 37, 30), pic('🌲', 66, 33, 42)], ground: 'snow', extras: [{ kind: 'flakes', x: 50, y: 40, s: 1 }], caption: 'Tata aduce acasă un brad.' },
      { pics: [pic('👧', 26, 37, 28), pic('🎄', 66, 32, 46)], ground: 'floor', caption: 'Fetița împodobește bradul.' },
      { pics: [pic('🎅', 28, 36, 30), pic('🎄', 70, 31, 44), pic('🎁', 62, 52, 11), pic('🎁', 80, 52, 10)], ground: 'floor', caption: 'Noaptea, Moș Crăciun lasă cadouri sub brad.' },
      { pics: [pic('🎄', 82, 33, 34), pic('👧', 24, 37, 26), pic('👦', 48, 38, 24), pic('🧸', 66, 49, 13)], ground: 'floor', caption: 'Dimineața, copiii își găsesc cadourile.' },
    ],
  },
  {
    titles: ['Excursia cu cortul', 'Prima zi de școală', 'Tortul de ciocolată'],
    panels: [
      { pics: [pic('👦', 24, 37, 28), pic('🎒', 56, 42, 22), pic('🔦', 78, 46, 12)], ground: 'floor', caption: 'Băiatul își pregătește rucsacul.' },
      { pics: [pic('☀️', 60, 12, 12), pic('🌲', 86, 38, 24), pic('🚗', 46, 44, 34)], ground: 'grass', caption: 'Familia pleacă cu mașina spre pădure.' },
      { pics: [pic('🌲', 20, 36, 28), pic('⛺', 58, 40, 34), pic('👨', 88, 40, 20)], ground: 'grass', caption: 'Tata ridică cortul în pădure.' },
      { pics: [pic('🌙', 86, 12, 12), pic('⭐', 66, 10, 6), pic('⭐', 44, 14, 5), pic('⛺', 76, 42, 28), pic('🔥', 46, 50, 14), pic('👦', 22, 40, 22)], ground: 'grass', caption: 'Seara, băiatul stă lângă foc și privește stelele.' },
    ],
  },
  {
    titles: ['Ariciul și frunzele', 'Ziua de naștere', 'Trenul de jucărie'],
    panels: [
      { pics: [pic('🍂', 74, 50, 12), pic('🍂', 88, 52, 10), pic('🍂', 64, 30, 8), pic('☁️', 82, 14, 20)], ground: 'grass', extras: [{ kind: 'tree', x: 40, y: 57, s: 50, season: 'toamna' }], caption: 'Toamna, frunzele cad din copac.' },
      { pics: [pic('🍂', 22, 54, 10), pic('🍂', 36, 56, 10), pic('🍂', 48, 53, 10), pic('🧹', 60, 44, 20), pic('👦', 80, 38, 26)], ground: 'grass', caption: 'Băiatul mătură frunzele.' },
      { pics: [pic('👦', 24, 38, 26), pic('🍂', 52, 54, 12), pic('🍂', 62, 55, 12), pic('🍂', 72, 54, 12), pic('🍂', 57, 47, 12), pic('🍂', 67, 47, 12), pic('🍂', 62, 40, 11)], ground: 'grass', caption: 'Băiatul face o grămadă mare de frunze.' },
      { pics: [pic('🌨️', 82, 14, 22), pic('🦔', 62, 48, 16), pic('🍂', 50, 55, 12), pic('🍂', 74, 55, 12), pic('🍂', 56, 41, 11), pic('🍂', 68, 41, 11)], ground: 'snow', extras: [{ kind: 'flakes', x: 50, y: 40, s: 1 }], caption: 'Iarna, un arici doarme sub grămada de frunze.' },
    ],
  },
  {
    titles: ['Omleta de dimineață', 'Plimbarea în parc', 'Casa din copac'],
    panels: [
      { pics: [pic('👩', 24, 37, 28), pic('🥚', 50, 45, 10), pic('🥚', 60, 45, 10), pic('🥣', 78, 42, 18)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 56 }], caption: 'Mama pune pe masă ouă și un castron.' },
      { pics: [pic('👩', 24, 37, 28), pic('🥣', 64, 39, 24)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 56 }], caption: 'Mama sparge ouăle în castron și le amestecă.' },
      { pics: [pic('👩', 24, 37, 28), pic('🍳', 64, 40, 26), pic('🔥', 64, 55, 12)], ground: 'floor', caption: 'Omleta se face în tigaie.' },
      { pics: [pic('👦', 24, 37, 28), pic('🍳', 58, 41, 18), pic('🍞', 78, 42, 16)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 52 }], caption: 'Băiatul mănâncă omleta cu pâine.' },
    ],
  },
  {
    titles: ['Zmeul băiatului', 'Prăjitura cu mere', 'Iarna la bunici'],
    panels: [
      { pics: [pic('👦', 24, 37, 28), pic('📄', 52, 43, 14), pic('✂️', 66, 44, 12), pic('🪁', 83, 38, 18)], ground: 'floor', extras: [{ kind: 'table', x: 66, y: 50, s: 56 }], caption: 'Băiatul face un zmeu.' },
      { pics: [pic('👦', 30, 38, 28), pic('🪁', 62, 32, 18), pic('🌬️', 84, 16, 18)], ground: 'grass', caption: 'Afară bate vântul și zmeul se ridică.' },
      { pics: [pic('☁️', 46, 16, 18), pic('☁️', 86, 28, 14), pic('🪁', 70, 13, 16), pic('👦', 24, 42, 20)], ground: 'grass', caption: 'Zmeul zboară sus, printre nori.' },
      { pics: [pic('🌳', 68, 31, 48), pic('🪁', 76, 14, 14), pic('👨', 24, 37, 28), pic('🪜', 46, 42, 22)], ground: 'grass', caption: 'Zmeul s-a agățat în copac, iar tata îl dă jos cu scara.' },
    ],
  },
  {
    titles: ['Ouăle de Paște', 'Vacanța la mare', 'Cățelul jucăuș'],
    panels: [
      { pics: [pic('🐔', 38, 37, 36), pic('🪺', 74, 47, 24)], ground: 'grass', caption: 'Găina a făcut ouă în cuib.' },
      {
        pics: [pic('👧', 24, 37, 28), pic('🥚', 50, 44, 10), pic('🥚', 60, 44, 10), pic('🖌️', 87, 41, 12)],
        ground: 'floor', extras: [{ kind: 'table', x: 68, y: 50, s: 54 }, { kind: 'egg', x: 74, y: 44, s: 10, colour: '#D32F2F' }], caption: 'Fetița vopsește ouăle.',
      },
      {
        pics: [pic('🧺', 64, 41, 26)],
        ground: 'floor',
        extras: [
          { kind: 'table', x: 64, y: 50, s: 56 }, { kind: 'egg', x: 56, y: 31, s: 9, colour: '#D32F2F' }, { kind: 'egg', x: 64, y: 30, s: 9, colour: '#1E88E5' },
          { kind: 'egg', x: 72, y: 31, s: 9, colour: '#FBC02D' },
        ],
        caption: 'Ouăle vopsite sunt puse în coș.',
      },
      {
        pics: [pic('👵', 24, 36, 28), pic('👧', 84, 37, 26)],
        ground: 'floor', extras: [{ kind: 'table', x: 54, y: 50, s: 40 }, { kind: 'egg', x: 49, y: 41, s: 11, colour: '#D32F2F' }, { kind: 'egg', x: 59, y: 41, s: 11, colour: '#D32F2F' }],
        caption: 'De Paște, bunica și fetița ciocnesc ouă roșii.',
      },
    ],
  },
  {
    titles: ['Turnul de cuburi', 'Grădina bunicului', 'O zi la mare'],
    panels: [
      { pics: [pic('👦', 24, 37, 28), pic('📦', 62, 45, 22), pic('🧱', 84, 51, 10)], ground: 'floor', caption: 'Băiatul scoate cuburile din cutie.' },
      { pics: [pic('👦', 24, 37, 28), pic('🧱', 64, 50, 12), pic('🧱', 64, 39, 12)], ground: 'floor', caption: 'Băiatul pune un cub peste altul.' },
      { pics: [pic('👦', 24, 37, 28), pic('🧱', 64, 50, 12), pic('🧱', 64, 39, 12), pic('🧱', 64, 28, 12), pic('🧱', 64, 17, 12), pic('🧱', 64, 6.5, 11)], ground: 'floor', caption: 'Turnul este tot mai înalt.' },
      { pics: [pic('🐈', 36, 42, 28), pic('🧱', 62, 52, 10), pic('🧱', 74, 50, 10), pic('🧱', 86, 53, 10), pic('🧱', 70, 41, 9), pic('🧱', 82, 43, 9)], ground: 'floor', caption: 'Pisica a dărâmat turnul.' },
    ],
  },
];

// ───────────────────────── Ascultă și răspunde: nine more texts for each class ─────────────────────────

const pq = (q: string, a: [string, string], b: [string, string], c: [string, string], answer: number): ListenQuestion => ({ q, options: [a, b, c], answer });
const wq = (q: string, options: [string, string, string], answer: number): ListenQuestion => ({ q, options, answer });

/** Clasa pregătitoare: four short sentences, four rows of three pictures. */
export const MORE_LISTEN_CP: ListenSet[] = [
  {
    title: 'Bradul de Crăciun',
    sentences: ['Ana și tata aduc acasă un brad.', 'Ana pune în vârful lui o stea.', 'Seara, sub brad apar trei cadouri.', 'Într-unul este un ursuleț de pluș.'],
    questions: [
      pq('Despre ce este povestea?', ['🏖️', 'despre o zi la mare'], ['🎂', 'despre o zi de naștere'], ['🎄', 'despre bradul de Crăciun'], 2),
      pq('Cu cine aduce Ana bradul?', ['👨', 'cu tata'], ['👵', 'cu bunica'], ['👦', 'cu fratele ei'], 0),
      pq('Ce pune Ana în vârful bradului?', ['🔔', 'un clopoțel'], ['⭐', 'o stea'], ['🎈', 'un balon'], 1),
      pq('Ce este într-un cadou?', ['⚽', 'o minge'], ['🧸', 'un ursuleț'], ['🚗', 'o mașinuță'], 1),
    ],
  },
  {
    title: 'Melcul',
    sentences: ['După ploaie, un melc iese din iarbă.', 'El urcă încet pe o frunză de salată.', 'O pasăre îl vede din copac.', 'Melcul se ascunde repede în căsuța lui.'],
    questions: [
      pq('Despre cine este povestea?', ['🐢', 'despre broasca țestoasă'], ['🐌', 'despre melc'], ['🐛', 'despre omidă'], 1),
      pq('Când iese melcul din iarbă?', ['🌧️', 'după ploaie'], ['❄️', 'când ninge'], ['🌙', 'noaptea'], 0),
      pq('Pe ce urcă melcul?', ['🍄', 'pe o ciupercă'], ['🪨', 'pe o piatră'], ['🥬', 'pe o frunză de salată'], 2),
      pq('Cine îl vede pe melc?', ['🐦', 'o pasăre'], ['🐱', 'o pisică'], ['🐸', 'o broască'], 0),
    ],
  },
  {
    title: 'La mare',
    sentences: ['Vara, Ioana merge la mare cu părinții.', 'Pe plajă, ea face un castel de nisip.', 'Apoi găsește o scoică mare.', 'Seara, mănâncă o înghețată.'],
    questions: [
      pq('Despre ce este povestea?', ['⛄', 'despre o zi de iarnă'], ['🏫', 'despre o zi de școală'], ['🏖️', 'despre o zi la mare'], 2),
      pq('Ce face Ioana pe plajă?', ['🏰', 'un castel de nisip'], ['🪁', 'un zmeu'], ['⛵', 'o bărcuță'], 0),
      pq('Ce găsește Ioana?', ['🔑', 'o cheie'], ['🐚', 'o scoică'], ['🦀', 'un crab'], 1),
      pq('Ce mănâncă Ioana seara?', ['🍉', 'pepene'], ['🍦', 'înghețată'], ['🍕', 'pizza'], 1),
    ],
  },
  {
    title: 'Ursulețul pierdut',
    sentences: ['Luca are un ursuleț de pluș.', 'Într-o zi, nu îl mai găsește.', 'Caută sub pat și pe dulap.', 'Ursulețul era în mașina tatălui.'],
    questions: [
      pq('Despre ce este povestea?', ['🚀', 'despre o rachetă'], ['🧸', 'despre un ursuleț'], ['🐶', 'despre un cățel'], 1),
      pq('Cine are un ursuleț?', ['👦', 'un băiat'], ['👧', 'o fetiță'], ['👵', 'bunica'], 0),
      pq('Unde caută Luca?', ['🌳', 'în copac'], ['🚪', 'după ușă'], ['🛏️', 'sub pat'], 2),
      pq('Unde era ursulețul?', ['🏫', 'la școală'], ['🚗', 'în mașină'], ['🛒', 'la magazin'], 1),
    ],
  },
  {
    title: 'Rața din parc',
    sentences: ['Sâmbătă, Dan merge în parc cu bicicleta.', 'Pe lac înoată o rață cu trei pui.', 'Dan se oprește și îi privește.', 'La prânz, se întoarce acasă.'],
    questions: [
      pq('Despre ce este povestea?', ['🚲', 'despre o plimbare cu bicicleta'], ['🚂', 'despre o plimbare cu trenul'], ['⛵', 'despre o plimbare cu barca'], 0),
      pq('Unde merge Dan?', ['🏫', 'la școală'], ['🏞️', 'în parc'], ['🛒', 'la magazin'], 1),
      pq('Ce vede Dan pe lac?', ['🦢', 'o lebădă'], ['🐸', 'o broască'], ['🦆', 'o rață'], 2),
      pq('Când se întoarce Dan acasă?', ['🌙', 'noaptea'], ['☀️', 'la prânz'], ['🌅', 'dimineața'], 1),
    ],
  },
  {
    title: 'Omul de zăpadă',
    sentences: ['Afară a nins mult.', 'Maria și fratele ei fac un om de zăpadă.', 'Îi pun un morcov în loc de nas.', 'Pe cap îi pun o pălărie neagră.'],
    questions: [
      pq('Despre ce este povestea?', ['🌻', 'despre o floare'], ['⛄', 'despre un om de zăpadă'], ['🚂', 'despre un tren'], 1),
      pq('Cum a fost vremea?', ['🌨️', 'a nins'], ['☀️', 'a fost soare'], ['🌧️', 'a plouat'], 0),
      pq('Ce îi pun în loc de nas?', ['🍌', 'o banană'], ['🍎', 'un măr'], ['🥕', 'un morcov'], 2),
      pq('Ce îi pun pe cap?', ['🧢', 'o șapcă'], ['🎩', 'o pălărie'], ['🪣', 'o găleată'], 1),
    ],
  },
  {
    title: 'La doctor',
    sentences: ['Pe Ilinca o doare gâtul.', 'Mama o duce la doctor.', 'Doctorul o ascultă cu stetoscopul.', 'Ilinca ia un sirop și stă două zile în pat.'],
    questions: [
      pq('Despre ce este povestea?', ['🎂', 'despre o zi de naștere'], ['🧑‍⚕️', 'despre o vizită la doctor'], ['🏖️', 'despre o zi la mare'], 1),
      pq('Cine o duce pe Ilinca la doctor?', ['👩', 'mama'], ['👨', 'tata'], ['👵', 'bunica'], 0),
      pq('Cu ce o ascultă doctorul?', ['🔦', 'cu o lanternă'], ['🔍', 'cu o lupă'], ['🩺', 'cu stetoscopul'], 2),
      pq('Unde stă Ilinca două zile?', ['🏞️', 'în parc'], ['🛏️', 'în pat'], ['🏫', 'la școală'], 1),
    ],
  },
  {
    title: 'Veverița',
    sentences: ['Toamna, veverița adună alune.', 'Ea le ascunde într-o scorbură de copac.', 'Iarna, când ninge, veverița are ce mânca.', 'Ea doarme mult, cu coada ca o pătură.'],
    questions: [
      pq('Despre ce este povestea?', ['🌰', 'despre alunele veveriței'], ['🍄', 'despre ciuperci'], ['⛄', 'despre un om de zăpadă'], 0),
      pq('Ce adună veverița?', ['🥜', 'alune'], ['🍄', 'ciuperci'], ['🍎', 'mere'], 0),
      pq('Unde ascunde veverița alunele?', ['🪨', 'sub o piatră'], ['🌳', 'într-un copac'], ['🏠', 'într-o casă'], 1),
      pq('Când are veverița ce mânca?', ['☀️', 'vara'], ['🌷', 'primăvara'], ['❄️', 'iarna'], 2),
    ],
  },
  {
    title: 'Trenul spre bunici',
    sentences: ['Andrei merge cu trenul la bunici.', 'Pe fereastră vede vaci și cai.', 'Bunicul îl așteaptă în gară.', 'Acasă, bunica a copt o plăcintă cu mere.'],
    questions: [
      pq('Despre ce este povestea?', ['✈️', 'despre o călătorie cu avionul'], ['🚂', 'despre o călătorie cu trenul'], ['🚢', 'despre o călătorie cu vaporul'], 1),
      pq('Ce vede Andrei pe fereastră?', ['🐄', 'vaci'], ['🐘', 'elefanți'], ['🐧', 'pinguini'], 0),
      pq('Cine îl așteaptă în gară?', ['👩', 'mama'], ['👧', 'o fetiță'], ['👴', 'bunicul'], 2),
      pq('Cu ce este plăcinta?', ['🍒', 'cu cireșe'], ['🍎', 'cu mere'], ['🧀', 'cu brânză'], 1),
    ],
  },
];

/** Clasa I: five sentences, four questions with the answers a, b, c. */
export const MORE_LISTEN_I: ListenSet[] = [
  {
    title: 'Bicicleta verde',
    sentences: ['De ziua lui, Mihai a primit o bicicletă verde.', 'Tata l-a învățat să meargă pe ea în parc.', 'La început, Mihai a căzut de două ori.', 'Apoi a reușit să meargă singur până la fântână.', 'Acum merge cu bicicleta în fiecare duminică.'],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o zi de școală', 'despre o bicicletă nouă', 'despre o excursie la munte'], 1),
      wq('Ce culoare are bicicleta?', ['roșie', 'albastră', 'verde'], 2),
      wq('De câte ori a căzut Mihai?', ['de două ori', 'o dată', 'de trei ori'], 0),
      wq('Când merge Mihai cu bicicleta acum?', ['doar vara', 'în fiecare duminică', 'în fiecare luni'], 1),
    ],
  },
  {
    title: 'Pisica rătăcită',
    sentences: ['Pisica Mițu a ieșit pe geam și nu s-a mai întors.', 'Ana a lipit afișe pe stâlpii din cartier.', 'A doua zi, o vecină a sunat-o.', 'Mițu dormea în garajul ei, pe un sac.', 'Ana a adus-o acasă și i-a dat lapte.'],
    questions: [
      wq('Care este titlul potrivit pentru text?', ['Pisica rătăcită', 'Ziua Anei', 'La piață'], 0),
      wq('Pe unde a ieșit Mițu?', ['pe ușă', 'pe geam', 'prin grădină'], 1),
      wq('Ce a lipit Ana pe stâlpi?', ['desene', 'bilete', 'afișe'], 2),
      wq('Unde dormea Mițu?', ['în pod', 'în garajul vecinei', 'sub o mașină'], 1),
    ],
  },
  {
    title: 'Excursia la munte',
    sentences: ['Clasa I a plecat într-o excursie la munte.', 'Copiii au urcat cu telecabina până sus.', 'Acolo au văzut o cascadă și multe flori.', 'La prânz au mâncat sandvișuri pe o pătură.', 'Seara s-au întors obosiți, dar fericiți.'],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o excursie la munte', 'despre o zi la mare', 'despre o serbare'], 0),
      wq('Cu ce au urcat copiii?', ['cu autobuzul', 'cu trenul', 'cu telecabina'], 2),
      wq('Ce au văzut copiii acolo?', ['un lac cu bărci', 'o cascadă și flori', 'un castel'], 1),
      wq('Unde au mâncat la prânz?', ['pe o pătură', 'în autocar', 'la cantina școlii'], 0),
    ],
  },
  {
    title: 'Ariciul',
    sentences: ['Ariciul este un animal mic, acoperit cu țepi.', 'Ziua doarme, iar noaptea caută hrană.', 'El mănâncă melci, râme și insecte.', 'Când se sperie, se face ghem.', 'Iarna doarme într-un culcuș de frunze.'],
    questions: [
      wq('Despre cine este vorba în text?', ['despre veveriță', 'despre arici', 'despre iepure'], 1),
      wq('Când caută ariciul hrană?', ['dimineața', 'la prânz', 'noaptea'], 2),
      wq('Ce face ariciul când se sperie?', ['se face ghem', 'urcă în copac', 'sare în apă'], 0),
      wq('Unde doarme ariciul iarna?', ['într-un cuib', 'într-un culcuș de frunze', 'într-o scorbură'], 1),
    ],
  },
  {
    title: 'Prima zi de școală',
    sentences: ['Luni dimineață, Sara a mers pentru prima dată la școală.', 'Avea un ghiozdan nou, cu fluturi.', 'Doamna învățătoare i-a dat un ecuson cu numele ei.', 'Sara s-a așezat în bancă lângă Irina.', 'La sfârșitul zilei, cele două erau deja prietene.'],
    questions: [
      wq('Care este titlul potrivit pentru text?', ['Vacanța de vară', 'Prima zi de școală', 'La bunici'], 1),
      wq('Ce era pe ghiozdanul Sarei?', ['fluturi', 'stele', 'pisici'], 0),
      wq('Ce i-a dat doamna învățătoare?', ['o carte', 'un creion', 'un ecuson cu numele ei'], 2),
      wq('Lângă cine s-a așezat Sara?', ['lângă Ana', 'lângă Irina', 'lângă un băiat'], 1),
    ],
  },
  {
    title: 'Albinele',
    sentences: ['Albinele trăiesc în stupi.', 'Ele zboară din floare în floare și adună nectar.', 'Din nectar, albinele fac miere.', 'O albină poate vizita sute de flori într-o zi.', 'Fără albine, multe plante nu ar avea fructe.'],
    questions: [
      wq('Despre cine este vorba în text?', ['despre fluturi', 'despre furnici', 'despre albine'], 2),
      wq('Unde trăiesc albinele?', ['în stupi', 'în mușuroaie', 'în cuiburi'], 0),
      wq('Ce fac albinele din nectar?', ['ceară', 'miere', 'suc'], 1),
      wq('Câte flori poate vizita o albină într-o zi?', ['două', 'zece', 'sute'], 2),
    ],
  },
  {
    title: 'Surpriza pentru mama',
    sentences: ['De 8 Martie, Vlad a vrut să-i facă mamei o surpriză.', 'A desenat o felicitare cu flori.', 'Bunica l-a ajutat să cumpere un buchet de ghiocei.', 'Dimineața, Vlad a pus cadoul lângă cana mamei.', 'Mama a zâmbit și l-a îmbrățișat.'],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o excursie', 'despre o surpriză pentru mama', 'despre un meci'], 1),
      wq('Ce a desenat Vlad pe felicitare?', ['flori', 'mașini', 'animale'], 0),
      wq('Cine l-a ajutat să cumpere ghioceii?', ['tata', 'sora lui', 'bunica'], 2),
      wq('Unde a pus Vlad cadoul?', ['sub pernă', 'lângă cana mamei', 'pe ușă'], 1),
    ],
  },
  {
    title: 'Castanele',
    sentences: ['Toamna, în parc cad castane.', 'Ioana și Radu au strâns un coș întreg.', 'Acasă, au făcut din ele omuleți și animale.', 'Le-au prins cu bețișoare de lemn.', 'A doua zi, i-au dus doamnei învățătoare un arici din castane.'],
    questions: [
      wq('Despre ce este vorba în text?', ['despre un meci de fotbal', 'despre o zi la mare', 'despre jucării din castane'], 2),
      wq('Când cad castanele?', ['toamna', 'vara', 'primăvara'], 0),
      wq('Cu ce au prins castanele?', ['cu lipici', 'cu bețișoare', 'cu sfoară'], 1),
      wq('Ce i-au dus doamnei învățătoare?', ['o veveriță', 'un iepure', 'un arici'], 2),
    ],
  },
  {
    title: 'Lecția de înot',
    sentences: ['Vara aceasta, Ilinca a învățat să înoate.', 'Antrenorul i-a dat o placă albastră.', 'La început, ea înota doar cu placa.', 'După o săptămână, a traversat singură bazinul.', 'Părinții au aplaudat-o de pe margine.'],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o lecție de înot', 'despre o excursie', 'despre o zi de iarnă'], 0),
      wq('Ce i-a dat antrenorul?', ['o minge', 'o placă albastră', 'un colac'], 1),
      wq('După cât timp a traversat Ilinca singură bazinul?', ['după o zi', 'după o lună', 'după o săptămână'], 2),
      wq('Cine a aplaudat-o pe Ilinca?', ['colegii', 'părinții', 'antrenorul'], 1),
    ],
  },
];

/** Clasa a II-a: seven sentences, stories and informative texts; five questions. */
export const MORE_LISTEN_II: ListenSet[] = [
  {
    title: 'Biblioteca clasei',
    sentences: [
      'Elevii clasei a II-a au hotărât să facă o bibliotecă în clasă.',
      'Fiecare copil a adus de acasă două cărți pe care le citise deja.',
      'Doamna învățătoare a lipit pe raft câte o etichetă pentru fiecare carte.',
      'Bianca s-a oferit să fie bibliotecara clasei.',
      'Ea notează într-un caiet cine împrumută o carte și când o aduce înapoi.',
      'O carte se poate ține acasă o săptămână.',
      'În prima lună, copiii au citit împreună peste cincizeci de cărți.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre biblioteca clasei', 'despre o excursie', 'despre un concurs de sport'], 0),
      wq('Câte cărți a adus fiecare copil?', ['o carte', 'trei cărți', 'două cărți'], 2),
      wq('Cine este bibliotecara clasei?', ['doamna învățătoare', 'Bianca', 'mama Biancăi'], 1),
      wq('Cât timp se poate ține o carte acasă?', ['o zi', 'o săptămână', 'o lună'], 1),
      wq('Câte cărți au citit copiii în prima lună?', ['peste cincizeci', 'zece', 'o sută'], 0),
    ],
  },
  {
    title: 'Pinguinii',
    sentences: [
      'Pinguinii sunt păsări care nu pot zbura.',
      'În schimb, sunt înotători foarte buni.',
      'Aripile lor arată ca niște lopeți și îi ajută să alunece prin apă.',
      'Cei mai mulți pinguini trăiesc în locuri foarte reci, lângă Polul Sud.',
      'Ei se hrănesc cu pești pe care îi prind sub apă.',
      'Ca să nu le fie frig, stau lipiți unii de alții.',
      'Puiul de pinguin este îngrijit de amândoi părinții.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre pești', 'despre pinguini', 'despre Polul Nord'], 1),
      wq('Ce nu pot face pinguinii?', ['să înoate', 'să meargă', 'să zboare'], 2),
      wq('Cu ce seamănă aripile lor?', ['cu niște lopeți', 'cu niște frunze', 'cu niște evantaie'], 0),
      wq('Cu ce se hrănesc pinguinii?', ['cu iarbă', 'cu pești', 'cu fructe'], 1),
      wq('De ce stau pinguinii lipiți unii de alții?', ['ca să se joace', 'ca să doarmă', 'ca să nu le fie frig'], 2),
    ],
  },
  {
    title: 'Cățelul vecinilor',
    sentences: [
      'În vacanță, familia Popescu a plecat la mare.',
      'Ei l-au rugat pe Tudor să aibă grijă de cățelul lor, Bobi.',
      'În fiecare dimineață, Tudor îi punea mâncare și apă proaspătă.',
      'După-amiaza îl plimba prin parc, în lesă.',
      'Într-o zi, Bobi a fugit după o pisică.',
      'Tudor l-a strigat, iar cățelul s-a întors imediat.',
      'Când vecinii s-au întors, i-au adus lui Tudor o scoică mare.',
    ],
    questions: [
      wq('Care este titlul potrivit pentru text?', ['Vacanța la munte', 'Cățelul vecinilor', 'Pisica fugară'], 1),
      wq('Unde a plecat familia Popescu?', ['la mare', 'la munte', 'la bunici'], 0),
      wq('Ce făcea Tudor după-amiaza?', ['îl spăla pe Bobi', 'se juca pe calculator', 'îl plimba pe Bobi prin parc'], 2),
      wq('După cine a fugit Bobi?', ['după o minge', 'după o pisică', 'după o bicicletă'], 1),
      wq('Ce i-au adus vecinii lui Tudor?', ['o scoică mare', 'o minge nouă', 'o carte'], 0),
    ],
  },
  {
    title: 'Drumul apei',
    sentences: [
      'Apa este foarte importantă pentru viață.',
      'Oamenii, animalele și plantele nu pot trăi fără ea.',
      'Un copil ar trebui să bea în fiecare zi cam un litru de apă.',
      'Apa din râuri și lacuri se încălzește la soare și se ridică în aer.',
      'Acolo, picăturile mici formează norii.',
      'Din nori, apa cade înapoi pe pământ ca ploaie sau ca zăpadă.',
      'Apa curată este prețioasă, așa că închidem robinetul când ne spălăm pe dinți.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre soare', 'despre vânt', 'despre apă'], 2),
      wq('Câtă apă ar trebui să bea un copil pe zi?', ['un pahar', 'cam un litru', 'cinci litri'], 1),
      wq('Ce formează picăturile mici din aer?', ['norii', 'curcubeul', 'vântul'], 0),
      wq('Cum cade apa înapoi pe pământ?', ['ca nisip', 'ca ploaie sau ca zăpadă', 'ca frunzele'], 1),
      wq('Când închidem robinetul?', ['când dormim', 'când mâncăm', 'când ne spălăm pe dinți'], 2),
    ],
  },
  {
    title: 'Serbarea de iarnă',
    sentences: [
      'Cu o săptămână înainte de Crăciun, clasa a II-a a pregătit o serbare.',
      'Copiii au învățat trei colinde și o poezie despre iarnă.',
      'Matei a fost Moș Crăciun, cu o barbă albă de vată.',
      'Ilinca și Maria au cântat la flaut.',
      'Părinții au venit în sala de festivități și au aplaudat mult.',
      'La sfârșit, Moș Crăciun le-a dat tuturor câte o carte.',
      'Seara, copiii au povestit acasă cât de emoționați au fost.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o serbare de Crăciun', 'despre o excursie', 'despre o zi de naștere'], 0),
      wq('Câte colinde au învățat copiii?', ['două', 'trei', 'cinci'], 1),
      wq('Cine a fost Moș Crăciun?', ['tatăl lui Matei', 'doamna învățătoare', 'Matei'], 2),
      wq('La ce au cântat Ilinca și Maria?', ['la chitară', 'la flaut', 'la tobă'], 1),
      wq('Ce le-a dat Moș Crăciun copiilor?', ['câte o carte', 'câte o minge', 'câte un fular'], 0),
    ],
  },
  {
    title: 'Trotineta Anei',
    sentences: [
      'Ana își dorea de mult o trotinetă.',
      'Ca să strângă bani, punea în pușculiță câte un leu în fiecare zi.',
      'De ziua ei, bunicul i-a dat și el bani.',
      'După trei luni, Ana a numărat banii împreună cu mama.',
      'Aveau destui pentru o trotinetă albastră.',
      'Acum Ana merge cu ea în parc, cu casca pe cap.',
      'La sfârșit de săptămână, o împrumută și fratelui ei mai mic.',
    ],
    questions: [
      wq('Care este titlul potrivit pentru text?', ['Ziua bunicului', 'Prima zi de școală', 'Trotineta Anei'], 2),
      wq('Câți lei punea Ana în pușculiță în fiecare zi?', ['un leu', 'doi lei', 'cinci lei'], 0),
      wq('Cine i-a dat bani de ziua ei?', ['mama', 'bunicul', 'fratele ei'], 1),
      wq('După cât timp a numărat Ana banii?', ['după o săptămână', 'după trei luni', 'după un an'], 1),
      wq('Ce culoare are trotineta?', ['roșie', 'verde', 'albastră'], 2),
    ],
  },
  {
    title: 'Stejarul din curte',
    sentences: [
      'În curtea școlii noastre crește un stejar bătrân.',
      'Bunicii noștri spun că avea ramuri groase încă de când erau ei elevi.',
      'Trunchiul lui este atât de gros, încât trei copii abia îl pot cuprinde.',
      'Vara, la umbra lui, doamna învățătoare ne citește povești.',
      'Toamna, adunăm ghindele căzute și le ducem la o rezervație, pentru mistreți.',
      'Pe o creangă și-a făcut cuib o pereche de ciocănitori.',
      'Noi am promis că vom avea mereu grijă de el.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o pădure', 'despre stejarul din curtea școlii', 'despre o excursie'], 1),
      wq('Câți copii abia pot cuprinde trunchiul?', ['trei', 'doi', 'cinci'], 0),
      wq('Ce se întâmplă vara la umbra stejarului?', ['se joacă fotbal', 'se doarme', 'se citesc povești'], 2),
      wq('Pentru cine duc copiii ghindele?', ['pentru veverițe', 'pentru mistreți', 'pentru porumbei'], 1),
      wq('Ce păsări și-au făcut cuib pe o creangă?', ['niște ciocănitori', 'niște vrăbii', 'o bufniță'], 0),
    ],
  },
  {
    title: 'La patinoar',
    sentences: [
      'Sâmbătă, Radu a mers pentru prima dată la patinoar.',
      'Tata i-a închiriat patine și o cască.',
      'La început, Radu se ținea cu ambele mâini de margine.',
      'Un instructor i-a arătat cum să-și țină brațele, ca să nu cadă.',
      'După o oră, Radu a reușit să facă un tur întreg fără să cadă.',
      'Pe drum spre casă, au băut ciocolată caldă.',
      'Radu vrea să revină și sâmbăta viitoare.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre un meci de hochei', 'despre o zi la mare', 'despre prima zi la patinoar'], 2),
      wq('Ce i-a închiriat tata lui Radu?', ['patine și o cască', 'o sanie', 'schiuri'], 0),
      wq('De ce se ținea Radu la început?', ['de tata', 'de margine', 'de instructor'], 1),
      wq('După cât timp a făcut Radu un tur întreg?', ['după zece minute', 'după o oră', 'după o zi'], 1),
      wq('Ce au băut pe drum spre casă?', ['ceai de tei', 'suc de mere', 'ciocolată caldă'], 2),
    ],
  },
  {
    title: 'Grădina de pe balcon',
    sentences: [
      'Mama Irinei a pus pe balcon trei ghivece mari.',
      'În primul ghiveci, Irina a semănat busuioc.',
      'În al doilea au pus răsaduri de roșii mici.',
      'În al treilea au plantat căpșuni.',
      'Irina udă plantele în fiecare seară, cu o stropitoare mică.',
      'În iulie, au cules primele roșii, mici și dulci.',
      'Busuiocul miroase atât de frumos, încât vin la el și albinele.',
    ],
    questions: [
      wq('Despre ce este vorba în text?', ['despre o grădină pe balcon', 'despre o livadă', 'despre o pădure'], 0),
      wq('Câte ghivece a pus mama pe balcon?', ['două', 'trei', 'patru'], 1),
      wq('Ce a semănat Irina în primul ghiveci?', ['căpșuni', 'roșii', 'busuioc'], 2),
      wq('Cu ce udă Irina plantele?', ['cu o stropitoare mică', 'cu o cană', 'cu furtunul'], 0),
      wq('Când au cules primele roșii?', ['în mai', 'în iulie', 'în septembrie'], 1),
    ],
  },
];

// ───────────────────────── Semne și simboluri: the pools each set draws its six from ─────────────────────────

/**
 * Join the sign with its meaning: for each set, the signs added to its own six (the same theme, the same class; capitals in
 * clasa pregătitoare). A sheet of another variant shows six of the set's own and these, in another order. Two signs that look
 * alike never share a pool (the green cross of the pharmacy and the white cross of first aid, the cycle lane and the bicycle
 * banned, the pedestrian crossing and the pedestrians banned).
 */
export const SIGN_MATCH_MORE: Record<number, [string, string][]> = {
  // CP, the usual signs
  1: [['pharmacy', 'FARMACIE'], ['🅿️', 'PARCARE'], ['🚦', 'SEMAFOR'], ['ℹ️', 'INFORMAȚII'], ['🛗', 'LIFT'], ['🛝', 'LOC DE JOACĂ'], ['🧯', 'STINGĂTOR'], ['🚸', 'ATENȚIE, COPII!']],
  // clasa I, the usual signs with a simple message
  2: [['♿', 'Persoane cu dizabilități'], ['🚮', 'Aruncă gunoiul la coș'], ['📵', 'Telefoanele se închid'], ['🚳', 'Fără biciclete'], ['🧯', 'Stingător de incendiu'], ['hospital', 'Spital']],
  // CP, on the street
  4: [['stop', 'OPREȘTE!'], ['🚸', 'ATENȚIE, COPII!'], ['⛔', 'ACCES INTERZIS'], ['metro', 'METROU'], ['hospital', 'SPITAL']],
  // CP, in public places
  5: [['🚾', 'TOALETĂ'], ['exit', 'IEȘIRE'], ['📵', 'FĂRĂ TELEFON'], ['🧯', 'STINGĂTOR'], ['🛝', 'LOC DE JOACĂ'], ['ban-icecream', 'FĂRĂ ÎNGHEȚATĂ'], ['🚭', 'FUMATUL INTERZIS']],
  // clasa I, rules at school and for safety
  6: [['🤫', 'Păstrează liniștea!'], ['ban-icecream', 'Nu intra cu înghețată!'], ['ban-ball', 'Nu juca mingea aici!'], ['ban-touch', 'Nu atinge!'], ['ban-flower', 'Nu rupe florile!'], ['📵', 'Închide telefonul!'], ['ban-dog', 'Câinii nu au voie.']],
  // clasa I, recycling and the pictograms on packages
  7: [['♻️', 'Se poate recicla'], ['bin-bio', 'Resturi de mâncare'], ['❄️', 'Se păstrează la rece'], ['🚮', 'Aruncă ambalajul la coș'], ['age3', 'Interzis copiilor sub 3 ani']],
};

const sq = (sign: string, q: string, options: [string, string, string], answer: number): SignQuestion => ({ sign, q, options, answer });

/**
 * A sign in a known context (clasa a II-a): for each set, the questions added to its own six. A sheet of another variant asks
 * six of them, about six different signs, the right answers moved so that they are not always in the same place.
 */
export const SIGN_CONTEXT_MORE: Record<number, SignQuestion[]> = {
  3: [
    sq('🤫', 'La bibliotecă vezi acest semn. Cum vorbești?', ['Tare, ca să mă audă toți.', 'Încet, în șoaptă.', 'Cânt în timp ce citesc.'], 1),
    sq('🚭', 'Semnul este pe ușa unei clădiri. Ce înseamnă?', ['Aici nu se fumează.', 'Aici se vând țigări.', 'Aici se poate face foc.'], 0),
    sq('🚾', 'Ești la muzeu și vezi semnul pe o ușă. Ce găsești acolo?', ['Biblioteca.', 'Toaleta.', 'Sala de mese.'], 1),
    sq('ℹ️', 'În gară vezi un ghișeu cu acest semn. Ce poți face acolo?', ['Să lași bagajele.', 'Să cumperi flori.', 'Să ceri informații.'], 2),
    sq('🛗', 'Bunica nu poate urca scările. Ce îi arată acest semn?', ['Unde este liftul.', 'Unde este ieșirea.', 'Unde este parcarea.'], 0),
    sq('exit', 'Sună alarma de incendiu la școală. Ce îți arată acest semn?', ['Unde este cancelaria.', 'Pe unde ieși din clădire.', 'Unde este sala de sport.'], 1),
    sq('🚯', 'Vezi acest semn în pădure. Ce faci cu ambalajul de la sandviș?', ['Îl las pe iarbă.', 'Îl ascund sub o piatră.', 'Îl iau cu mine până la un coș.'], 2),
    sq('🚰', 'Ți-e sete în parc. Ce îți arată semnul de lângă robinet?', ['Că apa este bună de băut.', 'Că robinetul este stricat.', 'Că nu ai voie să bei.'], 0),
    sq('firstaid', 'Un coleg s-a julit la genunchi. Ce găsești în dulapul cu acest semn?', ['Mingi de fotbal.', 'Trusa de prim ajutor.', 'Cărți de povești.'], 1),
    sq('ban-dog', 'Semnul este la intrarea în magazin. Ce faci cu cățelul?', ['Îl las să alerge prin magazin.', 'Îl ascund în ghiozdan.', 'Rămâne afară, cu un adult.'], 2),
    sq('🧯', 'Semnul este pe hol, deasupra unui tub roșu. Ce este tubul?', ['Un stingător de incendiu.', 'O sticlă cu suc.', 'O jucărie.'], 0),
    sq('ban-touch', 'La muzeu, lângă o statuie, vezi acest semn. Ce faci?', ['Mă urc pe ea.', 'O privesc fără să o ating.', 'O mângâi.'], 1),
  ],
  8: [
    sq('code-rain', 'Semnul anunță cod portocaliu de ploi. Unde nu e bine să te joci?', ['În casă.', 'În sala de sport.', 'Lângă râu.'], 2),
    sq('code-heat', 'Semnul anunță cod galben de caniculă. Ce pui pe cap când ieși?', ['O pălărie de soare.', 'O căciulă de lână.', 'Nimic.'], 0),
    sq('code-snow', 'Semnul anunță ninsori. Ce face tata înainte să plece cu mașina?', ['Spală mașina.', 'Curăță zăpada de pe geamuri.', 'Deschide toate geamurile.'], 1),
    sq('code-storm', 'Semnul anunță furtună cu fulgere. Ce faci cu geamurile casei?', ['Le deschid larg.', 'Le spăl.', 'Le închid.'], 2),
    sq('code-wind', 'Semnul anunță vânt puternic. Ce faci cu jucăriile din curte?', ['Le strâng în casă.', 'Le las afară.', 'Le arunc în aer.'], 0),
    sq('code-ice', 'Semnul anunță polei: gheață pe drum. Cum mergi pe trotuar?', ['Alerg.', 'Merg încet și cu grijă.', 'Alunec, ca pe patine.'], 1),
    sq('code-frost', 'Semnul anunță cod galben de ger. Ce porți când ieși afară?', ['Un tricou subțire.', 'Sandale.', 'Căciulă, fular și mănuși.'], 2),
  ],
  9: [
    sq('thisup', 'Semnul este pe o cutie mare. Cum o așezi?', ['Cu săgețile în sus.', 'Cu săgețile în jos.', 'Pe o parte.'], 0),
    sq('❄️', 'Semnul este pe o cutie de iaurt. Unde o păstrezi?', ['Pe calorifer.', 'În frigider.', 'La soare, pe geam.'], 1),
    sq('bin-glass', 'Pe un container vezi acest semn. Ce arunci în el?', ['Coji de banană.', 'Ziare vechi.', 'Sticle și borcane goale.'], 2),
    sq('bin-paper', 'Ai strâns cutii de carton și ziare. Unde le duci?', ['Le duc la containerul din imagine.', 'Le ard în curte.', 'Le arunc pe stradă.'], 0),
    sq('🚮', 'Semnul este pe ambalajul unei ciocolate. Ce faci cu ambalajul gol?', ['Îl arunc pe jos.', 'Îl arunc la coș.', 'Îl las în bancă.'], 1),
    sq('bin-bio', 'Pe un container maro vezi acest semn. Ce arunci în el?', ['Doze de suc.', 'Borcane goale.', 'Coji de fructe și de legume.'], 2),
  ],
};
