import type { TestOp } from './test-text';

/**
 * „Test asemănător” (test-pages.ts): our own short stories for the top of the test and our own questions for the
 * environment. Every text here was written for this site (no textbook, no other site). A story has two numbers in it,
 * {a} and {b}, written with their nouns the way they are said („7 alune”, „23 de alune”), a problem about them and one
 * question about what happens in it, with its right answer first and two wrong ones.
 */

export type Season = 'toamna' | 'iarna' | 'primavara' | 'vara';

export interface PoolStory {
  id: string;
  season: Season;
  title: string;
  /** The text, with {a} and {b} where the counted things go. */
  text: string;
  /** The plural nouns of {a} and {b}. */
  nounA: string;
  nounB?: string;
  op: TestOp;
  /** The problem's question (no number in it). */
  q: string;
  /** About the story: the question, then the right answer and two wrong ones. */
  about: [string, string, string, string];
  /** The numbers stay under this (default 100: a hill does not hold 600 children). */
  max?: number;
}

export const POOL_STORIES: readonly PoolStory[] = [
  {
    id: 'veverita', season: 'toamna', title: 'Cămara veveriței', nounA: 'alune', op: '+', max: 1000,
    text: 'Veverița Rița se pregătește de iarnă. Dimineața strânge {a} sub un alun bătrân. După-amiază mai găsește {b} lângă pârâu. Duce toate alunele în scorbura ei. Apoi se ghemuiește și ascultă cum foșnesc frunzele.',
    q: 'Câte alune a strâns Rița în total?',
    about: ['Unde își duce Rița alunele?', 'în scorbură', 'la pârâu', 'sub alun'],
  },
  {
    id: 'randunica', season: 'primavara', title: 'Cuibul de sub streașină', nounA: 'fire de iarbă', nounB: 'bucățele de lut', op: '+',
    text: 'O rândunică s-a întors din țările calde. Sub streașina casei începe să-și facă un cuib. Aduce în cioc {a} și {b}. Lucrează de dimineața până seara. Cuibul se face tot mai mare și mai rotund.',
    q: 'Câte lucruri a adus rândunica în cioc, în total?',
    about: ['Unde își face rândunica cuibul?', 'sub streașină', 'într-un copac', 'pe gard'],
  },
  {
    id: 'sanius', season: 'iarna', title: 'La săniuș', nounA: 'copii', op: '−',
    text: 'Este iarnă și ninge liniștit. Pe dealul din spatele școlii sunt {a} cu săniuțe. Când se întunecă, {b} pleacă acasă să bea un ceai cald. Ceilalți mai coboară o dată dealul, râzând.',
    q: 'Câți copii au rămas pe deal?',
    about: ['Ce fac copiii pe deal?', 'se dau cu sania', 'fac un castel', 'patinează'],
  },
  {
    id: 'scoici', season: 'vara', title: 'Scoici pe plajă', nounA: 'scoici', op: '+', max: 1000,
    text: 'Ana și Mihai sunt la mare. Pe plajă, Ana adună {a}, iar Mihai adună {b}. Le pun pe toate într-o găletușă albastră. Apoi le spală cu grijă în apa mării.',
    q: 'Câte scoici au adunat copiii împreună?',
    about: ['În ce pun copiii scoicile?', 'într-o găletușă', 'într-o cutie', 'într-un coș'],
  },
  {
    id: 'livada', season: 'toamna', title: 'În livada bunicului', nounA: 'mere', op: '−',
    text: 'Bunicul are o livadă cu meri. Azi a cules {a} și le-a pus în lăzi. Nepoții au mâncat {b} la umbra unui copac. Seara, bunica face plăcintă din merele rămase.',
    q: 'Câte mere au rămas?',
    about: ['Ce face bunica seara?', 'plăcintă cu mere', 'compot de prune', 'dulceață'],
  },
  {
    id: 'flori', season: 'primavara', title: 'Grădina școlii', nounA: 'lalele', nounB: 'narcise', op: '+',
    text: 'În grădina școlii, elevii plantează flori. Băieții sădesc {a}, iar fetele sădesc {b}. Apoi udă toate florile cu stropitori mici și verzi. Doamna învățătoare le face o poză.',
    q: 'Câte flori au sădit elevii în total?',
    about: ['Cu ce udă elevii florile?', 'cu stropitori', 'cu furtunul', 'cu găleți'],
  },
  {
    id: 'brad', season: 'iarna', title: 'Globurile din cutie', nounA: 'globuri', op: '−',
    text: 'Se apropie Crăciunul. Maria și tata împodobesc bradul. În cutie sunt {a}. Maria agață în brad {b}. Pe celelalte le păstrează pentru bradul bunicilor.',
    q: 'Câte globuri au rămas în cutie?',
    about: ['Pentru cine păstrează Maria celelalte globuri?', 'pentru bunici', 'pentru o prietenă', 'pentru școală'],
  },
  {
    id: 'albina', season: 'vara', title: 'Albina harnică', nounA: 'flori', op: '+', max: 1000,
    text: 'O albină harnică zboară prin grădină. Dimineața vizitează {a}. După-amiază mai vizitează {b}. Din fiecare floare adună nectar. Seara se întoarce obosită la stup.',
    q: 'Câte flori a vizitat albina în total?',
    about: ['Unde se întoarce albina seara?', 'la stup', 'în grădină', 'pe o frunză'],
  },
  {
    id: 'carti', season: 'toamna', title: 'Prima zi de școală', nounA: 'cărți', op: '−',
    text: 'Este prima zi de școală. Doamna învățătoare aduce în clasă {a}. Împarte copiilor {b}, câte una fiecăruia. Restul le pune frumos în dulapul clasei.',
    q: 'Câte cărți au rămas pentru dulap?',
    about: ['Unde pune învățătoarea cărțile rămase?', 'în dulap', 'pe catedră', 'în ghiozdan'],
  },
  {
    id: 'morcovi', season: 'primavara', title: 'Grădina lui Țup', nounA: 'morcovi', op: '+',
    text: 'Iepurașul Țup are o grădină mică. Primăvara sădește {a} pe un rând și {b} pe alt rând. Le udă în fiecare dimineață. Apoi așteaptă cu nerăbdare să crească.',
    q: 'Câți morcovi a sădit Țup în total?',
    about: ['Când udă Țup morcovii?', 'dimineața', 'doar seara', 'o dată pe lună'],
  },
  {
    id: 'rate', season: 'vara', title: 'Pe lacul din parc', nounA: 'rațe', op: '−',
    text: 'Pe lacul din parc înoată {a}. Copiii le privesc de pe pod. Când vine seara, {b} zboară spre stuf. Celelalte rămân pe apă și se odihnesc.',
    q: 'Câte rațe au rămas pe apă?',
    about: ['Spre ce zboară rațele seara?', 'spre stuf', 'spre pădure', 'spre pod'],
  },
  {
    id: 'vrabii', season: 'iarna', title: 'Căsuța pentru păsări', nounA: 'vrăbii', op: '+',
    text: 'Afară e frig și zăpada acoperă totul. Radu pune semințe în căsuța pentru păsări. Dimineața vin {a}, iar la prânz mai vin {b}. Radu le privește de la fereastră.',
    q: 'Câte vrăbii au venit la căsuță în total?',
    about: ['Ce pune Radu în căsuța pentru păsări?', 'semințe', 'zăpadă', 'jucării'],
  },
  {
    id: 'frunze', season: 'toamna', title: 'Frunze colorate', nounA: 'frunze', op: '−',
    text: 'Ioana strânge frunze colorate în parc. Acasă are {a} galbene și roșii. Pune {b} în ierbarul clasei. Pe celelalte le lipește pe o felicitare pentru mama.',
    q: 'Câte frunze au rămas pentru felicitare?',
    about: ['Pentru cine face Ioana felicitarea?', 'pentru mama', 'pentru bunicul', 'pentru colegi'],
  },
  {
    id: 'capsuni', season: 'vara', title: 'Căpșuni dulci', nounA: 'căpșuni', op: '−',
    text: 'Vara, Andrei merge cu bunica în grădină. Culeg împreună {a} într-un coșuleț. Andrei mănâncă pe loc {b}, fiindcă sunt dulci și coapte. Din cele rămase, bunica face dulceață.',
    q: 'Câte căpșuni au rămas pentru dulceață?',
    about: ['Ce face bunica din căpșuni?', 'dulceață', 'compot', 'prăjitură'],
  },
];

/** A question of the environment: the question, the right answer, two wrong ones. */
export type EnvQuestion = readonly [string, string, string, string];

export const ENV_QUESTIONS: Record<'anotimpuri' | 'animale' | 'plante' | 'vietuitoare', readonly EnvQuestion[]> = {
  anotimpuri: [
    ['În ce anotimp cad frunzele din copaci?', 'toamna', 'primăvara', 'vara'],
    ['În ce anotimp ninge cel mai des?', 'iarna', 'vara', 'toamna'],
    ['Luna decembrie este în anotimpul:', 'iarna', 'primăvara', 'vara'],
    ['Luna mai este în anotimpul:', 'primăvara', 'toamna', 'iarna'],
    ['Luna iulie este în anotimpul:', 'vara', 'iarna', 'toamna'],
    ['Luna octombrie este în anotimpul:', 'toamna', 'vara', 'primăvara'],
    ['Câte anotimpuri are un an?', '4', '3', '12'],
    ['Ce anotimp vine după iarnă?', 'primăvara', 'toamna', 'vara'],
    ['Ce anotimp vine după vară?', 'toamna', 'iarna', 'primăvara'],
  ],
  animale: [
    ['Cu ce zboară pasărea?', 'cu aripile', 'cu coada', 'cu ciocul'],
    ['Ce acoperă corpul peștelui?', 'solzii', 'penele', 'blana'],
    ['Ce acoperă corpul găinii?', 'penele', 'solzii', 'blana'],
    ['Ce acoperă corpul ursului?', 'blana', 'penele', 'solzii'],
    ['Câte picioare are o pisică?', '4', '2', '6'],
    ['Câte picioare are o rață?', '2', '4', '6'],
    ['Câte picioare are o insectă?', '6', '4', '8'],
    ['Cu ce înoată peștele?', 'cu înotătoarele', 'cu aripile', 'cu picioarele'],
  ],
  plante: [
    ['Ce parte a plantei ia apa din pământ?', 'rădăcina', 'floarea', 'frunza'],
    ['Ce parte a plantei ține frunzele și florile?', 'tulpina', 'rădăcina', 'fructul'],
    ['Unde se află semințele mărului?', 'în fruct', 'în rădăcină', 'în tulpină'],
    ['Tulpina groasă a copacului se numește:', 'trunchi', 'rădăcină', 'frunză'],
    ['De ce are nevoie o plantă ca să crească?', 'de apă și lumină', 'de întuneric', 'de zahăr'],
    ['Partea morcovului pe care o mâncăm este:', 'rădăcina', 'floarea', 'frunza'],
  ],
  vietuitoare: [
    ['Care dintre acestea este o viețuitoare?', 'câinele', 'piatra', 'mingea'],
    ['Care dintre acestea NU este o viețuitoare?', 'piatra', 'copacul', 'pisica'],
    ['Care dintre acestea este un lucru neviu?', 'scaunul', 'iepurele', 'floarea'],
    ['Ce fac toate viețuitoarele?', 'cresc', 'zboară', 'înoată'],
    ['Care viețuitoare este o plantă?', 'mărul', 'vrabia', 'melcul'],
    ['Care viețuitoare este un animal?', 'melcul', 'trandafirul', 'stejarul'],
  ],
};
