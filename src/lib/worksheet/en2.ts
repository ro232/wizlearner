import { rng, seedOf, shuffle } from './page-kit';
import { currentVariant, vkey } from './variant';

/**
 * „Test de antrenament pentru Evaluarea Națională, clasa a II-a” (EN II): three practice tests built like the national tests
 * of 2026, a new variant at every „Altă variantă”, each with its answer key (barem) and the result scale.
 *
 * What the structure follows (read from the official 2026 models published by the Ministry / CNPEE on 17.04.2026, the tests
 * given in May 2026 and the 2025 „Caietul cadrului didactic”; notes and links in the research file of the task):
 * - every test: 45 minutes, 100 points; every item numbered, its instruction in a box with its points „(8p.)”, under it the
 *   small table „Punctaj / Cod” the pupil does not fill in; „Punctaj total obținut” on the last page;
 * - Scris: 12 items — the transcription of a short text (31p.), then words with the same or the opposite meaning, the correct
 *   form of a word (m before p and b, the hyphen, the groups of letters, s-au / sau …), the punctuation signs, the syllables;
 * - Citit: a text of about 100 words and 15 items: the title and the author, options to circle, boxes, gaps, Da / Nu,
 *   an opinion with its explanation, a personal answer;
 * - Matematică și explorarea mediului: a short story with a table of four numbers and 18 items, as in the test of 2026:
 *   comparing, the sum, neighbours, the check of an operation by the inverse one, repeated addition and subtraction, a
 *   price, shapes, position, a pattern, the clock, units of measure, a money problem, two environment questions.
 * - Scoring: points per item; each score has a code (the points), X0 for a wrong or crossed-out answer, N0 for a blank;
 *   0–40 Insuficient, 41–60 Suficient, 61–80 Bine, 81–100 Foarte bine (only on a written request).
 *
 * Every text and every item is original, written for these sheets: none is copied from the official tests. The partial
 * scores of the multi-step items are our proposal, in the spirit of the official key, and say so on the barem.
 */

export type En2Kind = 'scris' | 'citit' | 'mate';
export const EN2_KINDS: En2Kind[] = ['scris', 'citit', 'mate'];
export const EN2_ITEMS = EN2_KINDS.map((k) => `en2:${k}`);

export function isEn2Item(item: string): boolean {
  return /^en2:(scris|citit|mate)$/.test(item);
}
export const en2KindOf = (item: string): En2Kind => item.split(':')[1] as En2Kind;

/** The name of each test, as on the official cover. */
export const EN2_SUBJECTS: Record<En2Kind, string> = {
  scris: 'Limbă și comunicare – Scris',
  citit: 'Limbă și comunicare – Citit',
  mate: 'Matematică și explorarea mediului',
};
/** The short name of the sheet in the generator and in „Caută fișe”. */
export const EN2_LABELS: Record<En2Kind, string> = {
  scris: 'Test EN II: Limbă și comunicare – Scris',
  citit: 'Test EN II: Limbă și comunicare – Citit',
  mate: 'Test EN II: Matematică și explorarea mediului',
};
export const EN2_SHORT: Record<En2Kind, string> = { scris: 'Scris', citit: 'Citit', mate: 'Matematică' };

/** The points of the items, in order (the official structure of 2026; each list adds up to 100). */
export const EN2_POINTS: Record<En2Kind, number[]> = {
  scris: [31, 4, 8, 4, 9, 8, 4, 8, 6, 8, 4, 6],
  citit: [8, 6, 11, 6, 6, 6, 6, 9, 8, 6, 6, 6, 6, 5, 5],
  mate: [5, 5, 8, 5, 5, 6, 7, 5, 7, 5, 5, 5, 5, 6, 5, 3, 5, 8],
};

/** The result scale of the official key (points → calificativ). */
export const EN2_SCALE: [string, string][] = [
  ['0 – 40 de puncte', 'Insuficient'],
  ['41 – 60 de puncte', 'Suficient'],
  ['61 – 80 de puncte', 'Bine'],
  ['81 – 100 de puncte', 'Foarte bine'],
];
export const EN2_TIME = 45;

// ───────────────────────── the items ─────────────────────────

export type ShapeId = 'circle' | 'square' | 'triangle' | 'rect';
export const SHAPE_NAME: Record<ShapeId, string> = { circle: 'cerc', square: 'pătrat', triangle: 'triunghi', rect: 'dreptunghi' };

/**
 * What an item shows under its instruction. Texts may mark a word to underline (and print in bold) as „_word_”; „[]” is a
 * box for a punctuation sign, „{_}” a line to write on.
 */
export type En2Body =
  | { t: 'passage'; title?: string; author?: string; paragraphs: string[]; frame?: boolean }
  | { t: 'rows'; rows: number; frame?: boolean }
  | { t: 'checklist'; lines: string[] }
  | { t: 'sentence'; text: string }
  | { t: 'line' }
  | { t: 'punct'; lines: string[] }
  | { t: 'twolines' }
  | { t: 'mc'; options: string[] }
  | { t: 'table'; head: string[]; cells: string[] }
  | { t: 'boxes'; n: number }
  | { t: 'gaps'; text: string }
  | { t: 'yesno'; questions: string[] }
  | { t: 'ab' }
  | { t: 'because' }
  | { t: 'starter'; text: string; rows: number }
  | { t: 'grid'; rows: number }
  | { t: 'compare'; a: number; b: number }
  | { t: 'groups'; icon: string; k: number; g: number }
  | { t: 'pattern'; seq: string[]; options: string[][] }
  | { t: 'position'; icons: string[] }
  | { t: 'cards'; cards: { shape: ShapeId; icon: string }[] }
  | { t: 'clock'; h: number; m: number }
  | { t: 'icon'; icon: string }
  | { t: 'datatable'; head: { label: string; icon: string }[]; values: string[] }
  | { t: 'prices'; rows: [string, string][] };

export interface En2Item {
  n: number;
  points: number;
  /** A sentence of the story before the task (normal weight). */
  context?: string;
  /** The task itself, in bold, one or two lines („Încercuiește litera corespunzătoare răspunsului corect.”). */
  task: string[];
  /** The question under the task (Citit, as in the official test: the instruction first, then the question). */
  after?: string;
  body: En2Body[];
  /** The correct answer, for the barem. */
  answer: string;
  /** How the points are given. */
  scoring: string;
}

export interface En2Test {
  kind: En2Kind;
  variant: number;
  /** What comes before item 1: the text to read (Citit), the story and its table (Matematică). */
  intro: En2Body[];
  /** Citit: the text on a page of its own, as in the official test. */
  introOwnPage?: boolean;
  items: En2Item[];
  /** A line of the barem about the set the variant was drawn from. */
  source: string;
}

const MC_TASK = 'Încercuiește litera corespunzătoare răspunsului corect.';
export const LETTERS = ['A', 'B', 'C', 'D'];
const ONE_ANSWER = (p: number) => `${p}p. pentru răspunsul corect; 0p. altfel (X0 / N0).`;

/** „120 de lei”, „15 lei”, „101 lei”: „de” after 20–99 and after the round hundreds, as Romanian has it. */
export function nde(n: number, noun: string): string {
  const r = n % 100;
  return r === 0 && n > 0 ? `${n} de ${noun}` : r >= 20 ? `${n} de ${noun}` : `${n} ${noun}`;
}

/** Options shuffled, the right one tracked: the letters to print and the letter of the answer. */
function mc(right: string, wrong: string[], rand: () => number, keepOrder = false): { options: string[]; letter: string; text: string } {
  const all = [right, ...wrong];
  const order = keepOrder ? all : shuffle(all, rand);
  const at = order.indexOf(right);
  return { options: order, letter: LETTERS[at], text: right };
}

/** An exercise kept on one line: its spaces are non-breaking (en2-pages.ts prints them as spaces). */
const eq = (s: string) => s.replace(/ /g, '\u00a0');
const pick = <T,>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];
const plain = (s: string) => s.replace(/_/g, '');

// ───────────────────────── Scris ─────────────────────────

interface WordTask { s: string; answers: string }
interface ScrisSet {
  paragraphs: string[];
  syn: WordTask[];
  ant: WordTask[];
  /** The dialogue for the punctuation boxes: two lines with „[]”, and the three signs. */
  dialog: { lines: string[]; signs: string[] };
  syll: { s: string; answer: string };
  /** A sentence with an enumeration: „[]” for the comma and the full stop. */
  enumeration: string;
}

/**
 * The texts to transcribe (about 40–50 words, with a line of dialogue) and, from the same story, the sentences of the
 * other items. Each underlined word has the answers a teacher accepts.
 */
export const SCRIS_SETS: ScrisSet[] = [
  {
    paragraphs: [
      'Sâmbătă, Ioana a mers cu bunicul în livadă. Merele roșii atârnau pe ramuri. Fetița a umplut repede un coș.',
      '– Ce mere frumoase! a exclamat ea.',
      'Bunicul a zâmbit și i-a dat cel mai mare măr.',
    ],
    syn: [
      { s: 'Ioana a umplut _repede_ un coș.', answers: 'iute, rapid, grabnic' },
      { s: 'Bunicul a _zâmbit_ fericit.', answers: 'surâs' },
      { s: 'Ce mere _frumoase_!', answers: 'minunate, drăguțe, superbe' },
    ],
    ant: [
      { s: 'Merele atârnau _sus_, pe ramuri.', answers: 'jos' },
      { s: 'Bunicul i-a dat cel mai _mare_ măr.', answers: 'mic' },
      { s: 'Coșul Ioanei era _plin_.', answers: 'gol' },
    ],
    dialog: { lines: ['Ioana a întrebat[]', '[] Pot să mai culeg un măr[]'], signs: [':', '–', '?'] },
    syll: { s: 'Bunicul a cules _merele_ din _livadă_.', answer: 'me-re-le, li-va-dă' },
    enumeration: 'În coș erau mere[] pere și prune[]',
  },
  {
    paragraphs: [
      'Dimineață, Matei a privit pe fereastră. Totul era alb. Fulgi mari cădeau încet peste curte.',
      '– Mamă, a nins! a strigat băiatul.',
      'Apoi și-a luat sania și a ieșit afară cu sora lui.',
    ],
    syn: [
      { s: 'Fulgii cădeau _încet_ peste curte.', answers: 'domol, lin, ușor' },
      { s: 'Băiatul a _strigat_ de bucurie.', answers: 'țipat, chiuit' },
      { s: 'Pe drum era multă _zăpadă_.', answers: 'nea, omăt' },
    ],
    ant: [
      { s: 'Fulgii erau _mari_.', answers: 'mici' },
      { s: 'Matei a ieșit _afară_.', answers: 'înăuntru' },
      { s: 'Zăpada era _rece_.', answers: 'caldă' },
    ],
    dialog: { lines: ['Sora lui a întrebat[]', '[] Mergem la săniuș[]'], signs: [':', '–', '?'] },
    syll: { s: 'Matei și-a luat _sania_ și _mănușile_.', answer: 'sa-ni-a, mă-nu-și-le' },
    enumeration: 'Copiii au făcut un om de zăpadă[] un fort și o pârtie[]',
  },
  {
    paragraphs: [
      'Ana și tata au plantat flori în grădină. Fetița a săpat gropi mici, iar tata a pus răsadurile. La sfârșit, Ana le-a udat cu grijă.',
      '– Când vor înflori? a întrebat ea.',
      '– Foarte curând, i-a răspuns tata.',
    ],
    syn: [
      { s: 'Ana a udat florile cu _grijă_.', answers: 'atenție' },
      { s: 'Ana și tata au _plantat_ flori.', answers: 'sădit' },
      { s: 'Florile vor înflori _curând_.', answers: 'repede, degrabă' },
    ],
    ant: [
      { s: 'Tata a _pus_ răsadurile în pământ.', answers: 'scos' },
      { s: 'La _sfârșit_, Ana a udat florile.', answers: 'început' },
      { s: 'Grădina lor era _frumoasă_.', answers: 'urâtă' },
    ],
    dialog: { lines: ['Ana a spus[]', '[] Ce flori frumoase[]'], signs: [':', '–', '!'] },
    syll: { s: 'Ana a plantat _lalele_ și _zambile_.', answer: 'la-le-le, zam-bi-le' },
    enumeration: 'Tata a adus o lopată[] o greblă și o stropitoare[]',
  },
  {
    paragraphs: [
      'Luni, Radu a intrat în clasa nouă. Pe bănci erau cărți și caiete noi. Doamna învățătoare i-a întâmpinat pe copii cu un zâmbet.',
      '– Bine ați venit! le-a spus ea.',
      'Radu s-a așezat lângă prietenul lui, Vlad.',
    ],
    syn: [
      { s: 'Radu s-a așezat lângă _prietenul_ lui.', answers: 'amicul' },
      { s: 'Radu era _bucuros_ că își revede colegii.', answers: 'vesel, fericit' },
      { s: 'Radu a _alergat_ spre școală.', answers: 'fugit' },
    ],
    ant: [
      { s: 'Pe bănci erau caiete _noi_.', answers: 'vechi' },
      { s: 'Radu a _intrat_ în clasă.', answers: 'ieșit' },
      { s: 'Radu a venit _devreme_ la școală.', answers: 'târziu' },
    ],
    dialog: { lines: ['Vlad l-a întrebat[]', '[] Stăm împreună în bancă[]'], signs: [':', '–', '?'] },
    syll: { s: 'Doamna _învățătoare_ a adus _creioane_.', answer: 'în-vă-ță-toa-re, cre-ioa-ne' },
    enumeration: 'În ghiozdan, Radu avea un penar[] două caiete și o carte[]',
  },
  {
    paragraphs: [
      'Bianca a găsit în parc un cățel mic și ud. Animalul tremura de frig. Fetița l-a învelit în fularul ei și l-a dus acasă.',
      '– Îl putem păstra? a întrebat ea.',
      'Mama a fost de acord, iar cățelul a primit numele Pufi.',
    ],
    syn: [
      { s: 'Cățelul _tremura_ de frig.', answers: 'dârdâia' },
      { s: 'Bianca a _găsit_ un cățel.', answers: 'descoperit' },
      { s: 'Pufi era un cățel _vesel_.', answers: 'bucuros, voios' },
    ],
    ant: [
      { s: 'Bianca a găsit un cățel _mic_.', answers: 'mare' },
      { s: 'Blana cățelului era _udă_.', answers: 'uscată' },
      { s: 'Pufi a devenit un cățel _fericit_.', answers: 'nefericit, trist' },
    ],
    dialog: { lines: ['Bianca a strigat[]', '[] Vino, Pufi[]'], signs: [':', '–', '!'] },
    syll: { s: 'Cățelul a primit o _zgardă_ și un _culcuș_.', answer: 'zgar-dă, cul-cuș' },
    enumeration: 'Pufi are o minge[] un os de jucărie și un castron[]',
  },
  {
    paragraphs: [
      'În vacanță, Sorin a urcat pe munte cu părinții. Drumul era lung și greu. De pe vârf, băiatul a privit valea verde.',
      '– Ce priveliște minunată! a exclamat el.',
      'Seara, obosit și fericit, a adormit imediat.',
    ],
    syn: [
      { s: 'Sorin a adormit _imediat_.', answers: 'repede, îndată' },
      { s: 'Ce priveliște _minunată_!', answers: 'frumoasă, superbă' },
      { s: 'Seara, băiatul era _obosit_.', answers: 'ostenit' },
    ],
    ant: [
      { s: 'Sorin a _urcat_ pe munte.', answers: 'coborât' },
      { s: 'Drumul era _lung_.', answers: 'scurt' },
      { s: 'Băiatul era _fericit_.', answers: 'trist, nefericit' },
    ],
    dialog: { lines: ['Mama l-a întrebat[]', '[] Ești obosit[]'], signs: [':', '–', '?'] },
    syll: { s: 'Pe _munte_ am văzut o _veveriță_.', answer: 'mun-te, ve-ve-ri-ță' },
    enumeration: 'În rucsac aveam apă[] fructe și o hartă[]',
  },
  {
    paragraphs: [
      'Miercuri, elevii clasei a II-a au vizitat biblioteca orașului. Rafturile erau pline de cărți colorate. Bibliotecara le-a citit o poveste despre un arici curajos.',
      '– Putem împrumuta cărți? a întrebat Maria.',
      'Fiecare copil a plecat acasă cu o carte.',
    ],
    syn: [
      { s: 'Ariciul din poveste era _curajos_.', answers: 'viteaz, îndrăzneț' },
      { s: 'Maria a ales o carte _frumoasă_.', answers: 'minunată, drăguță' },
      { s: 'Copiii erau _bucuroși_.', answers: 'veseli, fericiți' },
    ],
    ant: [
      { s: 'Rafturile erau _pline_ de cărți.', answers: 'goale' },
      { s: 'Maria a primit o carte _nouă_.', answers: 'veche' },
      { s: 'Copiii au _plecat_ acasă.', answers: 'venit, sosit' },
    ],
    dialog: { lines: ['Bibliotecara a spus[]', '[] Aveți grijă de cărți[]'], signs: [':', '–', '!'] },
    syll: { s: 'Maria a ales o _carte_ cu _poezii_.', answer: 'car-te, po-e-zii' },
    enumeration: 'Pe raft erau povești[] poezii și ghicitori[]',
  },
  {
    paragraphs: [
      'Duminică era ziua mamei. Alex și sora lui, Irina, au pregătit în secret o surpriză. Băiatul a desenat o inimă, iar Irina a scris o felicitare.',
      '– La mulți ani, mamă! au strigat copiii.',
      'Mama i-a îmbrățișat cu drag.',
    ],
    syn: [
      { s: 'Mama i-a îmbrățișat cu _drag_.', answers: 'dragoste, iubire' },
      { s: 'Copiii au _strigat_ de bucurie.', answers: 'țipat, chiuit' },
      { s: 'Irina a scris o felicitare _frumoasă_.', answers: 'minunată, drăguță' },
    ],
    ant: [
      { s: 'Mama era _veselă_.', answers: 'tristă' },
      { s: 'Alex a desenat o inimă _mare_.', answers: 'mică' },
      { s: 'Irina a _intrat_ în bucătărie.', answers: 'ieșit' },
    ],
    dialog: { lines: ['Mama a întrebat[]', '[] Cine a făcut desenul[]'], signs: [':', '–', '?'] },
    syll: { s: 'Irina a scris o _felicitare_ cu _lalele_.', answer: 'fe-li-ci-ta-re, la-le-le' },
    enumeration: 'Pe felicitare erau flori[] inimioare și stele[]',
  },
  {
    paragraphs: [
      'După-amiază, cerul s-a întunecat. A început o ploaie puternică. Elena și fratele ei priveau picăturile de la fereastră.',
      '– Uite, curcubeul! a strigat Elena.',
      'După ploaie, copiii au ieșit să sară prin bălți.',
    ],
    syn: [
      { s: 'A început o ploaie _puternică_.', answers: 'tare, mare' },
      { s: 'Elena era _veselă_.', answers: 'bucuroasă, voioasă' },
      { s: 'Copiii au _sărit_ prin bălți.', answers: 'țopăit' },
    ],
    ant: [
      { s: 'Cerul s-a _întunecat_.', answers: 'luminat' },
      { s: 'Copiii au _ieșit_ din casă.', answers: 'intrat' },
      { s: 'Picăturile de ploaie erau _mari_.', answers: 'mici' },
    ],
    dialog: { lines: ['Fratele ei a întrebat[]', '[] Putem ieși afară[]'], signs: [':', '–', '?'] },
    syll: { s: 'Pe cer a apărut un _curcubeu_ _colorat_.', answer: 'cur-cu-beu, co-lo-rat' },
    enumeration: 'Curcubeul avea roșu[] galben și albastru[]',
  },
  {
    paragraphs: [
      'În pădure, un arici aduna frunze uscate pentru culcușul lui. O veveriță l-a văzut și a coborât din copac.',
      '– Te ajut eu! i-a spus ea.',
      'Împreună, au terminat repede treaba, înainte de prima ninsoare.',
    ],
    syn: [
      { s: 'Veverița l-a _ajutat_ pe arici.', answers: 'sprijinit' },
      { s: 'Au terminat _repede_ treaba.', answers: 'iute, rapid' },
      { s: 'Ariciul era _harnic_.', answers: 'muncitor, silitor' },
    ],
    ant: [
      { s: 'Veverița a _coborât_ din copac.', answers: 'urcat' },
      { s: 'Ariciul aduna frunze _uscate_.', answers: 'ude' },
      { s: 'Au terminat _înainte_ de ninsoare.', answers: 'după' },
    ],
    dialog: { lines: ['Ariciul a spus[]', '[] Mulțumesc, veveriță[]'], signs: [':', '–', '!'] },
    syll: { s: 'Ariciul aduna _frunze_ și _ghinde_.', answer: 'frun-ze, ghin-de' },
    enumeration: 'În pădure trăiesc arici[] veverițe și vulpi[]',
  },
];

/** The correct form of a word: the sentence with „{}” for the two forms, the right one first. */
interface FormTask { s: string; right: string; wrong: string }
/** m before p and b. */
export const FORMS_MB: FormTask[] = [
  { s: 'Ne jucăm {} în curtea școlii.', right: 'împreună', wrong: 'înpreună' },
  { s: 'Bunica {} un fular de lână.', right: 'împletește', wrong: 'înpletește' },
  { s: 'Am primit o {} de ciocolată.', right: 'bomboană', wrong: 'bonboană' },
  { s: 'Vântul a întors {} lui Matei.', right: 'umbrela', wrong: 'unbrela' },
  { s: 'Duminică mergem la {} în parc.', right: 'plimbare', wrong: 'plinbare' },
  { s: 'Elevii scriu o {} despre toamnă.', right: 'compunere', wrong: 'conpunere' },
  { s: 'Pe {} au înflorit macii.', right: 'câmp', wrong: 'cânp' },
  { s: 'Mama a aprins {} de pe birou.', right: 'lampa', wrong: 'lanpa' },
  { s: 'Copilul își {} sticla cu apă.', right: 'umple', wrong: 'unple' },
  { s: 'Copiii {} merele în mod egal.', right: 'împart', wrong: 'înpart' },
];
/** The hyphen. */
export const FORMS_HYPHEN: FormTask[] = [
  { s: 'Pisica a sărit {} copac.', right: 'într-un', wrong: 'întrun' },
  { s: 'Am pus florile {} vază.', right: 'într-o', wrong: 'întro' },
  { s: 'Un fluture a zburat {} floare în alta.', right: 'dintr-o', wrong: 'dintro' },
  { s: 'Copiii s-au jucat {} v-ați ascunselea.', right: 'de-a', wrong: 'dea' },
  { s: 'Băiatul a scos o carte {} ghiozdan.', right: 'dintr-un', wrong: 'dintrun' },
  { s: 'Ursul doarme iarna {} bârlog.', right: 'într-un', wrong: 'întrun' },
  { s: 'Veverița a ieșit {} scorbură.', right: 'dintr-o', wrong: 'dintro' },
  { s: 'Am citit povestea {} suflare.', right: 'într-o', wrong: 'întro' },
];
/** The groups of letters ce, ci, ge, gi, che, chi, ghe, ghi. */
export const FORMS_GROUPS: FormTask[] = [
  { s: 'Bunicul a deschis ușa cu {}.', right: 'cheia', wrong: 'ceia' },
  { s: 'Iarna, pe lac se face {}.', right: 'gheață', wrong: 'geață' },
  { s: 'Ana are {} albaștri.', right: 'ochi', wrong: 'oci' },
  { s: 'Băiatul a lovit {} cu piciorul.', right: 'mingea', wrong: 'minghea' },
  { s: 'Mihai și-a pus {} de soare.', right: 'ochelarii', wrong: 'ocelarii' },
  { s: 'Pe perete este o {} cu munții.', right: 'imagine', wrong: 'imaghine' },
  { s: 'Mi-am pregătit {} pentru școală.', right: 'ghiozdanul', wrong: 'giozdanul' },
  { s: 'Toamna, în pădure cresc {}.', right: 'ciuperci', wrong: 'chiuperci' },
  { s: 'Pisica are {} ascuțite.', right: 'ghearele', wrong: 'gearele' },
];
/** s-au / sau, s-a / sa, i-a / ia. */
export const FORMS_ORTO: FormTask[] = [
  { s: 'Copiii {} jucat în parc.', right: 's-au', wrong: 'sau' },
  { s: 'Vrei mere {} pere?', right: 'sau', wrong: 's-au' },
  { s: 'Fetița {} trezit devreme.', right: 's-a', wrong: 'sa' },
  { s: 'Mihai a venit cu sora {}.', right: 'sa', wrong: 's-a' },
  { s: 'Tata {} dat o carte lui Ionuț.', right: 'i-a', wrong: 'ia' },
  { s: 'Bunica {} coșul și pleacă la piață.', right: 'ia', wrong: 'i-a' },
  { s: 'Elevii {} adunat în curte.', right: 's-au', wrong: 'sau' },
  { s: 'Mergem la munte {} la mare?', right: 'sau', wrong: 's-au' },
];

function formItem(n: number, f: FormTask, rand: () => number): En2Item {
  const pair = rand() < 0.5 ? [f.right, f.wrong] : [f.wrong, f.right];
  const sentence = f.s.replace('{}', `_${pair[0]}_ / _${pair[1]}_`);
  return {
    n, points: 8,
    task: ['Alege forma corectă a cuvântului subliniat!', 'Transcrie propoziția corectă pe spațiul dat!'],
    body: [{ t: 'sentence', text: sentence }, { t: 'rows', rows: 2 }],
    answer: f.s.replace('{}', f.right),
    scoring: '4p. alegerea formei corecte; 4p. transcrierea corectă a propoziției (literă mare, cuvinte scrise corect, semnul de la sfârșit). Orientativ.',
  };
}

function wordItem(n: number, w: WordTask, same: boolean): En2Item {
  return {
    n, points: 4,
    task: [`Înlocuiește cuvântul subliniat cu altul, cu sens ${same ? 'asemănător' : 'opus'}!`, 'Scrie cuvântul pe spațiul dat!'],
    body: [{ t: 'sentence', text: w.s }, { t: 'line' }],
    answer: `„${plain(w.s.match(/_([^_]+)_/)?.[1] ?? '')}” – se acceptă: ${w.answers}`,
    scoring: `4p. pentru un cuvânt cu sens ${same ? 'asemănător' : 'opus'}, scris corect; 0p. (X0 / N0) altfel.`,
  };
}

function punctAnswer(lines: string[], signs: string[]): string {
  let k = 0;
  return lines.map((l) => l.replace(/\[\]/g, () => signs[k++] ?? '')).join(' / ').replace(/\s+/g, ' ');
}

export function scrisTest(variant = currentVariant()): En2Test {
  const rand = rng(seedOf(vkey('en2:scris', variant)));
  const index = (variant - 1) % SCRIS_SETS.length;
  const set = SCRIS_SETS[index];
  const syn = shuffle(set.syn, rand).slice(0, 2);
  const ant = shuffle(set.ant, rand).slice(0, 2);
  const enumSigns = [',', '.'];
  const P = EN2_POINTS.scris;
  const items: En2Item[] = [
    {
      n: 1, points: P[0],
      task: ['Transcrie, pe spațiul de mai jos, următorul text.'],
      body: [
        { t: 'passage', paragraphs: set.paragraphs },
        { t: 'rows', rows: 9, frame: true },
        { t: 'checklist', lines: ['ai scris corect toate cuvintele;', 'ai scris toate semnele de punctuație;', 'ai așezat corect textul în pagină.'] },
      ],
      answer: 'Textul transcris complet, cu aceleași cuvinte și semne de punctuație; alineat la început, fiecare replică pe rând nou, cu linia de dialog.',
      scoring: 'Transcrierea textului 10p. (fără cuvinte omise sau adăugate); Scrierea corectă a cuvintelor 9p. (0–2 greșeli: 9p.; 3–5: 6p.; peste 5: 3p.); Semnele de punctuație 8p. (0–2 greșeli: 8p.; 3–5: 5p.; peste 5: 2p.); Așezarea în pagină 4p. (alineatele, linia de dialog). Propunere orientativă.',
    },
    wordItem(2, syn[0], true),
    formItem(3, pick(FORMS_MB, rand), rand),
    wordItem(4, ant[0], false),
    {
      n: 5, points: P[4],
      task: ['Scrie semnele de punctuație potrivite în spațiile date!'],
      body: [{ t: 'punct', lines: set.dialog.lines }],
      answer: punctAnswer(set.dialog.lines, set.dialog.signs),
      scoring: '3p. pentru fiecare semn corect (două puncte, linia de dialog, semnul de la sfârșit).',
    },
    formItem(6, pick(FORMS_HYPHEN, rand), rand),
    wordItem(7, ant[1], false),
    formItem(8, pick(FORMS_GROUPS, rand), rand),
    {
      n: 9, points: P[8],
      task: ['Desparte în silabe cuvintele subliniate în propoziția de mai jos!', 'Scrie cuvintele despărțite pe spațiile date!'],
      body: [{ t: 'sentence', text: set.syll.s }, { t: 'twolines' }],
      answer: set.syll.answer,
      scoring: '3p. pentru fiecare cuvânt despărțit corect în silabe.',
    },
    formItem(10, pick(FORMS_ORTO, rand), rand),
    wordItem(11, syn[1], true),
    {
      n: 12, points: P[11],
      task: ['Scrie semnele de punctuație potrivite în spațiile date!'],
      body: [{ t: 'punct', lines: [set.enumeration] }],
      answer: punctAnswer([set.enumeration], enumSigns),
      scoring: '3p. pentru virgula din enumerare; 3p. pentru punctul de la sfârșit.',
    },
  ];
  return { kind: 'scris', variant, intro: [], items, source: `Textul ${index + 1} din ${SCRIS_SETS.length}.` };
}

// ───────────────────────── Citit ─────────────────────────

interface MCQ { q: string; right: string; wrong: string[] }
interface CititSet {
  title: string;
  /** An invented name: the texts are written for these sheets. */
  author: string;
  paragraphs: string[];
  q2: MCQ;
  q3: { q: string; task: string; answers: string };
  q4: { text: string; answers: string };
  q5: MCQ;
  q6: MCQ;
  q7: { q: string; answer: string };
  q8: { q: string; yes: boolean }[];
  q9: { task: string; q: string; answers: string };
  q10: MCQ;
  q11: { text: string; answers: string };
  q12: { q: string; answer: string };
  q13: MCQ;
  q14: { q: string; answer: string };
  q15: { q: string[]; starter: string };
}

/** The texts to read (about 100 words: stories with dialogue and informative texts) and their 15 questions. */
export const CITIT_SETS: CititSet[] = [
  {
    title: 'Ghinda cea curajoasă', author: 'Ilinca Mureșan',
    paragraphs: [
      'Într-o pădure de stejari trăia o ghindă mică. Toate surorile ei căzuseră pe pământ, dar ea se ținea strâns de ramură.',
      '– Mi-e frică să cad, îi spunea ea vântului.',
      'Într-o dimineață de toamnă, o veveriță a venit pe creangă.',
      '– Nu-ți fie teamă! Din pământ vei crește un stejar mare, i-a zis veverița.',
      'Ghinda a privit în jos. Acolo, frunzele ruginii făceau un covor moale. Și-a luat inima în dinți și a sărit.',
      'Peste iarnă, zăpada a acoperit-o ca o plapumă. Primăvara, din ghindă a ieșit un firicel verde. Veverița l-a văzut și a zâmbit.',
    ],
    q2: { q: 'De ce se ținea ghinda strâns de ramură?', right: 'pentru că îi era frică să cadă', wrong: ['pentru că voia să vorbească cu vântul', 'pentru că era iarnă', 'pentru că o chema veverița'] },
    q3: { q: 'Ce anotimpuri sunt amintite în text?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'toamna, iarna, primăvara' },
    q4: { text: 'Frunzele {_} făceau un covor {_}.', answers: 'ruginii; moale' },
    q5: { q: 'Cine a venit pe creangă?', right: 'o veveriță', wrong: ['vântul', 'un stejar', 'o vrabie'] },
    q6: { q: 'Ce i-a spus veverița ghindei?', right: 'că din pământ va crește un stejar mare', wrong: ['că vine iarna', 'că frunzele sunt ruginii', 'că vântul este rece'] },
    q7: { q: 'Ce a ieșit din ghindă primăvara?', answer: 'un firicel verde' },
    q8: [{ q: 'Ghinda trăia într-o pădure de stejari?', yes: true }, { q: 'Ghinda a sărit în timpul verii?', yes: false }, { q: 'Veverița a zâmbit la sfârșitul textului?', yes: true }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două lucruri pe care le-a făcut veverița.', q: 'Ce a făcut veverița în text?', answers: 'a venit pe creangă; a vorbit cu ghinda / a încurajat-o; a zâmbit (oricare două)' },
    q10: { q: 'Când a venit veverița pe creangă?', right: 'într-o dimineață de toamnă', wrong: ['într-o seară de iarnă', 'într-o zi de primăvară', 'într-o noapte de vară'] },
    q11: { text: 'Peste iarnă, {_} a acoperit-o ca o {_}.', answers: 'zăpada; plapumă' },
    q12: { q: 'Crezi că ghinda a făcut bine că a sărit? De ce?', answer: 'Răspuns personal argumentat, de exemplu: Da, pentru că așa a putut să crească un stejar / și-a învins frica.' },
    q13: { q: 'Ce va deveni firicelul verde peste mulți ani?', right: 'un stejar', wrong: ['o floare', 'un brad', 'o veveriță'] },
    q14: { q: 'De ce crezi că a zâmbit veverița la sfârșitul textului?', answer: 'De exemplu: pentru că ghinda a încolțit / sfatul ei a fost bun / se bucura pentru ghindă.' },
    q15: { q: ['Când ai fost tu curajos sau curajoasă?', 'Ce ai făcut atunci?'], starter: 'Am fost curajos / curajoasă când' },
  },
  {
    title: 'Ariciul', author: 'Dan Teodorescu',
    paragraphs: [
      'Ariciul este un animal mic, care trăiește în păduri, în parcuri și în grădini. Corpul lui este acoperit cu țepi ascuțiți. Când simte pericolul, ariciul se strânge ghem. Astfel, dușmanii nu îl pot prinde.',
      'Ziua, ariciul doarme într-un culcuș de frunze. Noaptea iese după hrană. El mănâncă melci, râme, gândaci și fructe căzute.',
      'Toamna, ariciul își face o vizuină caldă. Acolo doarme toată iarna. Spunem că ariciul hibernează. Se trezește primăvara, când vremea se încălzește.',
      'Ariciul este un prieten al grădinarului, pentru că mănâncă insectele care strică plantele.',
    ],
    q2: { q: 'Cu ce este acoperit corpul ariciului?', right: 'cu țepi ascuțiți', wrong: ['cu pene', 'cu solzi', 'cu blană moale'] },
    q3: { q: 'Unde trăiește ariciul?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'în păduri, în parcuri, în grădini' },
    q4: { text: 'Ziua, ariciul doarme într-un culcuș de {_}. Noaptea iese după {_}.', answers: 'frunze; hrană' },
    q5: { q: 'Ce face ariciul când simte pericolul?', right: 'se strânge ghem', wrong: ['fuge repede', 'se ascunde în apă', 'se urcă în copac'] },
    q6: { q: 'Când iese ariciul după hrană?', right: 'noaptea', wrong: ['dimineața', 'la prânz', 'numai iarna'] },
    q7: { q: 'Ce face ariciul toată iarna?', answer: 'doarme în vizuină (hibernează)' },
    q8: [{ q: 'Ariciul mănâncă melci?', yes: true }, { q: 'Ariciul doarme noaptea?', yes: false }, { q: 'Ariciul se trezește primăvara?', yes: true }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două lucruri pe care le mănâncă ariciul.', q: 'Ce mănâncă ariciul?', answers: 'melci, râme, gândaci, fructe căzute (oricare două)' },
    q10: { q: 'Când își face ariciul o vizuină caldă?', right: 'toamna', wrong: ['primăvara', 'vara', 'iarna'] },
    q11: { text: 'Toamna, ariciul își face o {_} caldă. Acolo doarme toată {_}.', answers: 'vizuină; iarna' },
    q12: { q: 'Crezi că este bine să avem arici în grădină? De ce?', answer: 'De exemplu: Da, pentru că mănâncă insectele care strică plantele.' },
    q13: { q: 'Ce este bine să facem dacă vedem un arici în grădină?', right: 'să-l lăsăm în pace', wrong: ['să-l închidem într-o cutie', 'să-l trezim din somn', 'să-l alungăm cu mătura'] },
    q14: { q: 'De ce crezi că dușmanii nu pot prinde ariciul strâns ghem?', answer: 'Pentru că țepii lui ascuțiți îi înțeapă.' },
    q15: { q: ['Care este animalul tău preferat?', 'Unde trăiește el?'], starter: 'Animalul meu preferat este' },
  },
  {
    title: 'Bicicleta albastră', author: 'Mara Iliescu',
    paragraphs: [
      'Tudor primise de ziua lui o bicicletă albastră. Era foarte bucuros, dar nu știa să meargă pe ea.',
      'În prima zi, a căzut de trei ori. S-a ridicat supărat și a vrut să renunțe.',
      '– Toți am căzut la început, i-a spus sora lui, Carla. Hai să încercăm din nou!',
      'Carla a ținut de șa, iar Tudor a pedalat încet pe aleea din parc. A doua zi, a mers singur până la fântână. La sfârșitul săptămânii, se plimba cu bicicleta împreună cu prietenii lui.',
      '– Mulțumesc, Carla! Fără tine n-aș fi reușit, i-a spus Tudor.',
    ],
    q2: { q: 'Ce primise Tudor de ziua lui?', right: 'o bicicletă albastră', wrong: ['o minge', 'o trotinetă', 'o carte'] },
    q3: { q: 'Ce personaje apar în text?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'Tudor, Carla (sora lui), prietenii lui Tudor' },
    q4: { text: 'Carla a ținut de {_}, iar Tudor a pedalat încet pe {_} din parc.', answers: 'șa; aleea' },
    q5: { q: 'De câte ori a căzut Tudor în prima zi?', right: 'de trei ori', wrong: ['o dată', 'de două ori', 'niciodată'] },
    q6: { q: 'Cine l-a ajutat pe Tudor?', right: 'sora lui, Carla', wrong: ['tatăl lui', 'un prieten', 'bunicul'] },
    q7: { q: 'Până unde a mers Tudor singur a doua zi?', answer: 'până la fântână' },
    q8: [{ q: 'Tudor știa de la început să meargă pe bicicletă?', yes: false }, { q: 'Tudor a vrut să renunțe?', yes: true }, { q: 'Tudor a mers singur a doua zi?', yes: true }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două cuvinte din text care arată cum s-a simțit Tudor.', q: 'Cum s-a simțit Tudor?', answers: 'bucuros; supărat' },
    q10: { q: 'Unde a învățat Tudor să meargă pe bicicletă?', right: 'pe aleea din parc', wrong: ['în curtea școlii', 'pe stradă', 'în sufragerie'] },
    q11: { text: 'La sfârșitul {_}, se plimba cu bicicleta împreună cu {_} lui.', answers: 'săptămânii; prietenii' },
    q12: { q: 'Crezi că este bine să nu renunți când ceva nu îți iese? De ce?', answer: 'De exemplu: Da, pentru că dacă încerci din nou, reușești, ca Tudor.' },
    q13: { q: 'Ce cuvânt se potrivește pentru Carla?', right: 'săritoare', wrong: ['leneșă', 'supărată', 'fricoasă'] },
    q14: { q: 'De ce crezi că i-a mulțumit Tudor surorii lui?', answer: 'Pentru că l-a ajutat și l-a încurajat să nu renunțe.' },
    q15: { q: ['Ce ai învățat tu să faci cu ajutorul cuiva?', 'Cine te-a ajutat?'], starter: 'Am învățat să' },
  },
  {
    title: 'Apa', author: 'Andrei Nistor',
    paragraphs: [
      'Toate ființele au nevoie de apă. Oamenii, animalele și plantele nu pot trăi fără ea.',
      'Apa se găsește în râuri, în lacuri, în mări și în oceane. Ea se află și sub pământ, de unde ajunge în fântâni și în izvoare.',
      'Apa își poate schimba forma. Iarna, când este foarte frig, apa îngheață și devine gheață. Când o încălzim, gheața se topește. Dacă fierbem apa, ea se transformă în abur.',
      'Apa curată este prețioasă. De aceea, trebuie să închidem robinetul când ne spălăm pe dinți și să nu aruncăm gunoaie în râuri.',
    ],
    q2: { q: 'Cine are nevoie de apă?', right: 'toate ființele', wrong: ['doar oamenii', 'doar plantele', 'doar animalele'] },
    q3: { q: 'Unde se găsește apa? Scrie trei locuri.', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'râuri, lacuri, mări, oceane, sub pământ (oricare trei)' },
    q4: { text: 'Iarna, când este foarte {_}, apa îngheață și devine {_}.', answers: 'frig; gheață' },
    q5: { q: 'Ce se întâmplă cu gheața când o încălzim?', right: 'se topește', wrong: ['îngheață mai tare', 'se face nisip', 'nu se schimbă'] },
    q6: { q: 'În ce se transformă apa când o fierbem?', right: 'în abur', wrong: ['în gheață', 'în zăpadă', 'în piatră'] },
    q7: { q: 'De unde ajunge apa în fântâni și în izvoare?', answer: 'de sub pământ' },
    q8: [{ q: 'Plantele pot trăi fără apă?', yes: false }, { q: 'Apa poate deveni gheață?', yes: true }, { q: 'Este bine să aruncăm gunoaie în râuri?', yes: false }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două lucruri pe care trebuie să le facem.', q: 'Cum avem grijă de apă?', answers: 'închidem robinetul când ne spălăm pe dinți; nu aruncăm gunoaie în râuri' },
    q10: { q: 'Când îngheață apa?', right: 'când este foarte frig', wrong: ['când este foarte cald', 'când o fierbem', 'când bate vântul'] },
    q11: { text: 'Apa curată este {_}. De aceea, trebuie să închidem {_} când ne spălăm pe dinți.', answers: 'prețioasă; robinetul' },
    q12: { q: 'Crezi că este important să închidem robinetul? De ce?', answer: 'De exemplu: Da, pentru că apa curată este prețioasă și nu trebuie risipită.' },
    q13: { q: 'Ce se întâmplă cu un om de zăpadă într-o zi caldă de primăvară?', right: 'se topește', wrong: ['crește', 'îngheață', 'fierbe'] },
    q14: { q: 'De ce crezi că apa curată este prețioasă?', answer: 'De exemplu: pentru că fără ea nu putem trăi / nu există multă apă curată.' },
    q15: { q: ['Cum folosești tu apa în fiecare zi?', 'Scrie două lucruri.'], starter: 'Eu folosesc apa când' },
  },
  {
    title: 'Căsuța pentru păsări', author: 'Sorina Albu',
    paragraphs: [
      'Era o iarnă geroasă. Pe pervazul ferestrei, o vrăbiuță ciripea încet. Era flămândă și obosită.',
      'Lucia a văzut-o din camera ei.',
      '– Mamă, vrăbiuța nu găsește nimic de mâncare! a spus fetița îngrijorată.',
      'Împreună, au construit o căsuță din lemn pentru păsări. Lucia a pus în ea semințe de floarea-soarelui, firimituri de pâine și boabe de grâu. Au agățat căsuța în nucul din curte.',
      'A doua zi, vrăbiuța s-a întors cu alte trei prietene. Păsările ciuguleau vesele, iar Lucia le privea fericită de la fereastră.',
    ],
    q2: { q: 'Cum era vrăbiuța?', right: 'flămândă și obosită', wrong: ['veselă și sătulă', 'mare și puternică', 'udă și bolnavă'] },
    q3: { q: 'Ce a pus Lucia în căsuța pentru păsări?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'semințe de floarea-soarelui, firimituri de pâine, boabe de grâu' },
    q4: { text: 'Au agățat căsuța în {_} din {_}.', answers: 'nucul; curte' },
    q5: { q: 'În ce anotimp se petrece întâmplarea?', right: 'iarna', wrong: ['primăvara', 'vara', 'toamna'] },
    q6: { q: 'Din ce au construit căsuța pentru păsări?', right: 'din lemn', wrong: ['din carton', 'din plastic', 'din sticlă'] },
    q7: { q: 'Cu cine a construit Lucia căsuța?', answer: 'cu mama ei' },
    q8: [{ q: 'Vrăbiuța stătea pe pervazul ferestrei?', yes: true }, { q: 'Lucia a construit căsuța singură?', yes: false }, { q: 'A doua zi, vrăbiuța a venit cu alte păsări?', yes: true }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două cuvinte din text care arată cum s-a simțit Lucia.', q: 'Cum s-a simțit Lucia?', answers: 'îngrijorată; fericită' },
    q10: { q: 'Cu câte prietene s-a întors vrăbiuța?', right: 'cu trei prietene', wrong: ['cu o prietenă', 'cu două prietene', 'cu patru prietene'] },
    q11: { text: 'Păsările ciuguleau {_}, iar Lucia le privea {_} de la fereastră.', answers: 'vesele; fericită' },
    q12: { q: 'Crezi că Lucia a făcut o faptă bună? De ce?', answer: 'De exemplu: Da, pentru că a ajutat păsările flămânde în timpul iernii.' },
    q13: { q: 'Ce alt titlu s-ar potrivi pentru acest text?', right: 'O faptă bună', wrong: ['Vara la bunici', 'Vrăbiuța supărată', 'Nucul cel bătrân'] },
    q14: { q: 'De ce crezi că vrăbiuța s-a întors cu alte păsări?', answer: 'De exemplu: pentru că a găsit hrană și le-a chemat și pe prietenele ei.' },
    q15: { q: ['Cum poți ajuta tu păsările iarna?'], starter: 'Eu pot ajuta păsările' },
  },
  {
    title: 'Ursul brun', author: 'Victor Lungu',
    paragraphs: [
      'Ursul brun trăiește în pădurile de la munte. Este cel mai mare animal sălbatic din pădurile țării noastre. Are blana groasă, de culoare maro, și gheare puternice.',
      'Ursul mănâncă aproape orice: fructe de pădure, miere, rădăcini, ciuperci, insecte și pești. Îi place foarte mult mierea!',
      'Toamna, ursul mănâncă mult și se îngrașă. Iarna se retrage într-un bârlog și doarme. În bârlog, ursoaica naște puii. Ei ies afară primăvara, împreună cu mama lor.',
      'Ursul nu este un animal de joacă. Dacă îl întâlnim, nu ne apropiem de el și nu îi dăm de mâncare.',
    ],
    q2: { q: 'Unde trăiește ursul brun?', right: 'în pădurile de la munte', wrong: ['în deșert', 'la Polul Nord', 'în mare'] },
    q3: { q: 'Ce mănâncă ursul? Scrie trei lucruri.', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'fructe de pădure, miere, rădăcini, ciuperci, insecte, pești (oricare trei)' },
    q4: { text: 'Are blana {_}, de culoare {_}.', answers: 'groasă; maro' },
    q5: { q: 'Ce îi place ursului foarte mult?', right: 'mierea', wrong: ['iarba', 'zăpada', 'frunzele'] },
    q6: { q: 'Ce face ursul toamna?', right: 'mănâncă mult și se îngrașă', wrong: ['doarme în bârlog', 'pleacă în țările calde', 'își schimbă blana în albă'] },
    q7: { q: 'Unde doarme ursul iarna?', answer: 'în bârlog' },
    q8: [{ q: 'Ursul brun este un animal sălbatic?', yes: true }, { q: 'Puii ursului se nasc vara?', yes: false }, { q: 'Este bine să îi dăm de mâncare unui urs?', yes: false }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două lucruri despre cum arată ursul brun.', q: 'Cum arată ursul brun?', answers: 'blana groasă; de culoare maro; gheare puternice; este mare (oricare două)' },
    q10: { q: 'Când ies puii din bârlog?', right: 'primăvara', wrong: ['toamna', 'iarna', 'vara'] },
    q11: { text: 'În {_}, ursoaica naște {_}.', answers: 'bârlog; puii' },
    q12: { q: 'Crezi că este bine să ne apropiem de un urs? De ce?', answer: 'De exemplu: Nu, pentru că ursul este un animal sălbatic, puternic și poate fi periculos.' },
    q13: { q: 'Ce alt animal doarme iarna, ca ursul?', right: 'ariciul', wrong: ['vrabia', 'calul', 'câinele'] },
    q14: { q: 'De ce crezi că ursul mănâncă mult toamna?', answer: 'Ca să aibă putere peste iarnă, când doarme și nu mănâncă.' },
    q15: { q: ['Ce animal sălbatic ai vrea să vezi?', 'De ce?'], starter: 'Aș vrea să văd' },
  },
  {
    title: 'Serbarea', author: 'Elena Cârstea',
    paragraphs: [
      'Elevii clasei a II-a pregăteau o serbare de primăvară pentru părinți. Sala era împodobită cu flori. Fiecare copil avea de spus o poezie. Andrei învățase versurile, dar îi tremurau genunchii.',
      '– Dacă uit poezia? a șoptit el.',
      '– Privește-o pe mama ta și gândește-te la ceva frumos, l-a sfătuit doamna învățătoare.',
      'Când i-a venit rândul, Andrei a urcat pe scenă. A văzut-o pe mama lui în primul rând. Ea îi zâmbea. Băiatul a respirat adânc și a recitat poezia fără nicio greșeală. Toată sala l-a aplaudat.',
    ],
    q2: { q: 'Pentru cine pregăteau elevii serbarea?', right: 'pentru părinți', wrong: ['pentru bunici', 'pentru alți elevi', 'pentru doamna directoare'] },
    q3: { q: 'Ce personaje apar în text?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'Andrei, doamna învățătoare, mama lui Andrei' },
    q4: { text: 'Fiecare copil avea de spus o {_}. Andrei învățase {_}.', answers: 'poezie; versurile' },
    q5: { q: 'Cum se simțea Andrei înainte să urce pe scenă?', right: 'emoționat', wrong: ['supărat pe colegi', 'obosit', 'plictisit'] },
    q6: { q: 'Ce l-a sfătuit doamna învățătoare?', right: 'să o privească pe mama lui', wrong: ['să nu urce pe scenă', 'să citească poezia de pe foaie', 'să plece acasă'] },
    q7: { q: 'Unde stătea mama lui Andrei?', answer: 'în primul rând' },
    q8: [{ q: 'Andrei învățase poezia?', yes: true }, { q: 'Mama lui Andrei era supărată?', yes: false }, { q: 'Andrei a greșit poezia?', yes: false }],
    q9: { task: 'Scrie, pe spațiile de mai jos, două lucruri pe care le-a făcut Andrei pe scenă.', q: 'Ce a făcut Andrei pe scenă?', answers: 'a văzut-o pe mama lui; a respirat adânc; a recitat poezia (oricare două)' },
    q10: { q: 'Ce a făcut sala la sfârșit?', right: 'l-a aplaudat', wrong: ['a râs', 'a plecat', 'a cântat'] },
    q11: { text: 'Băiatul a respirat {_} și a recitat poezia fără nicio {_}.', answers: 'adânc; greșeală' },
    q12: { q: 'Crezi că sfatul doamnei învățătoare a fost bun? De ce?', answer: 'De exemplu: Da, pentru că Andrei s-a liniștit și a spus poezia fără greșeală.' },
    q13: { q: 'Cum s-a simțit Andrei când l-a aplaudat sala?', right: 'mândru', wrong: ['trist', 'speriat', 'furios'] },
    q14: { q: 'De ce crezi că îi tremurau genunchii lui Andrei?', answer: 'Pentru că avea emoții / îi era teamă să nu uite poezia.' },
    q15: { q: ['Ce poezie îți place?', 'Despre ce este?'], starter: 'Îmi place poezia' },
  },
  {
    title: 'Melcul și iepurele', author: 'Radu Câmpeanu',
    paragraphs: [
      'Un melc pornise spre grădina cu salată de lângă pârâu. Mergea încet, cu căsuța în spinare.',
      'Un iepure a trecut în fugă pe lângă el și a râs:',
      '– Până ajungi tu, se termină vara!',
      'Melcul nu s-a supărat. Și-a văzut de drum, pas cu pas, ziua și noaptea.',
      'Iepurele s-a oprit des. Ba a ronțăit un morcov, ba a dormit la umbră, ba s-a jucat cu fluturii. Când a ajuns, în sfârșit, la grădină, melcul era deja acolo și mânca o frunză fragedă.',
      '– Încet, dar sigur! a spus melcul zâmbind.',
    ],
    q2: { q: 'Unde mergea melcul?', right: 'spre grădina cu salată', wrong: ['la pârâu, să bea apă', 'acasă, la căsuța lui', 'la iepure, în vizită'] },
    q3: { q: 'Ce a făcut iepurele pe drum?', task: 'Scrie, în fiecare casetă dată, răspunsul tău.', answers: 'a ronțăit un morcov, a dormit la umbră, s-a jucat cu fluturii' },
    q4: { text: 'Mergea {_}, cu căsuța în {_}.', answers: 'încet; spinare' },
    q5: { q: 'Ce a făcut iepurele când a trecut pe lângă melc?', right: 'a râs de el', wrong: ['l-a ajutat', 'l-a luat în spinare', 's-a oprit să-l aștepte'] },
    q6: { q: 'Cum s-a purtat melcul?', right: 'nu s-a supărat și și-a văzut de drum', wrong: ['s-a supărat și a plâns', 's-a întors acasă', 'a fugit după iepure'] },
    q7: { q: 'Ce mânca melcul când a ajuns iepurele?', answer: 'o frunză fragedă (de salată)' },
    q8: [{ q: 'Melcul a mers și noaptea?', yes: true }, { q: 'Iepurele a ajuns primul la grădină?', yes: false }, { q: 'Melcul s-a supărat pe iepure?', yes: false }],
    q9: { task: 'Scrie, pe spațiile de mai jos, numele a două viețuitoare din text, în afară de melc.', q: 'Ce alte viețuitoare apar în text?', answers: 'iepurele; fluturii' },
    q10: { q: 'Cine a ajuns primul la grădină?', right: 'melcul', wrong: ['iepurele', 'fluturii', 'amândoi deodată'] },
    q11: { text: '– Încet, dar {_}! a spus melcul {_}.', answers: 'sigur; zâmbind' },
    q12: { q: 'Crezi că iepurele a făcut bine când a râs de melc? De ce?', answer: 'De exemplu: Nu, pentru că nu este frumos să râzi de alții.' },
    q13: { q: 'Ce înțelegi din această poveste?', right: 'Cine lucrează cu răbdare reușește.', wrong: ['Cine se grăbește ajunge mereu primul.', 'Melcii sunt mai rapizi decât iepurii.', 'Nu e bine să mănânci salată.'] },
    q14: { q: 'De ce crezi că melcul a zâmbit la sfârșit?', answer: 'Pentru că a ajuns primul, deși mergea încet / i-a arătat iepurelui că nu avea dreptate.' },
    q15: { q: ['Ce lucru faci tu cu răbdare?'], starter: 'Eu fac cu răbdare' },
  },
];

function mcItem(n: number, q: MCQ, rand: () => number, points: number): En2Item {
  const m = mc(q.right, q.wrong, rand);
  return { n, points, task: [MC_TASK], after: q.q, body: [{ t: 'mc', options: m.options }], answer: `${m.letter}. ${m.text}`, scoring: ONE_ANSWER(points) };
}

export function cititTest(variant = currentVariant()): En2Test {
  const rand = rng(seedOf(vkey('en2:citit', variant)));
  const index = (variant - 1) % CITIT_SETS.length;
  const s = CITIT_SETS[index];
  const P = EN2_POINTS.citit;
  const yn = s.q8.map((x) => (x.yes ? 'Da' : 'Nu')).join(', ');
  const items: En2Item[] = [
    {
      n: 1, points: P[0], task: ['Completează tabelul de mai jos cu informațiile potrivite.'],
      body: [{ t: 'table', head: ['Titlul textului', 'Autorul textului'], cells: ['', ''] }],
      answer: `${s.title} | ${s.author}`, scoring: '4p. titlul scris corect; 4p. autorul scris corect.',
    },
    mcItem(2, s.q2, rand, P[1]),
    {
      n: 3, points: P[2], task: [s.q3.task], after: s.q3.q, body: [{ t: 'boxes', n: 3 }],
      answer: s.q3.answers, scoring: 'Un răspuns corect: 4p.; două răspunsuri corecte: 8p.; trei răspunsuri corecte: 11p.',
    },
    { n: 4, points: P[3], task: ['Completează spațiile libere cu informațiile care lipsesc!'], body: [{ t: 'gaps', text: s.q4.text }], answer: s.q4.answers, scoring: '3p. pentru fiecare spațiu completat corect.' },
    mcItem(5, s.q5, rand, P[4]),
    mcItem(6, s.q6, rand, P[5]),
    { n: 7, points: P[6], task: ['Scrie răspunsul la întrebare pe spațiul de mai jos.'], after: s.q7.q, body: [{ t: 'rows', rows: 2 }], answer: s.q7.answer, scoring: '6p. răspuns corect, scris în propoziție sau prin cuvintele din text; 3p. răspuns parțial.' },
    {
      n: 8, points: P[7], task: ['Răspunde scurt la întrebările de mai jos!', 'Scrie Da pentru răspuns afirmativ sau Nu pentru răspuns negativ.'],
      body: [{ t: 'yesno', questions: s.q8.map((x) => x.q) }], answer: yn, scoring: '3p. pentru fiecare răspuns corect.',
    },
    { n: 9, points: P[8], task: [s.q9.task], after: s.q9.q, body: [{ t: 'ab' }], answer: s.q9.answers, scoring: '4p. pentru fiecare răspuns corect.' },
    mcItem(10, s.q10, rand, P[9]),
    { n: 11, points: P[10], task: ['Completează fiecare spațiu liber cu informațiile care lipsesc!'], body: [{ t: 'gaps', text: s.q11.text }], answer: s.q11.answers, scoring: '3p. pentru fiecare spațiu completat corect.' },
    {
      n: 12, points: P[11], task: ['Scrie răspunsul la întrebare pe spațiul de mai jos. Explică răspunsul tău.'], after: s.q12.q, body: [{ t: 'rows', rows: 3 }],
      answer: s.q12.answer, scoring: '2p. răspunsul (Da / Nu); 4p. explicația potrivită cu textul.',
    },
    mcItem(13, s.q13, rand, P[12]),
    { n: 14, points: P[13], task: ['Scrie răspunsul la întrebare pe spațiul de mai jos.'], after: s.q14.q, body: [{ t: 'rows', rows: 2 }], answer: s.q14.answer, scoring: '5p. răspuns logic, legat de text; 2p. răspuns parțial.' },
    {
      n: 15, points: P[14], task: ['Scrie răspunsurile la întrebări pe spațiile de mai jos.'], after: s.q15.q.join(' '), body: [{ t: 'starter', text: s.q15.starter, rows: 2 }],
      answer: 'Răspuns personal, în propoziții.', scoring: '5p. răspuns complet, în propoziții corecte; 2p. răspuns parțial.',
    },
  ];
  return {
    kind: 'citit', variant, introOwnPage: true,
    intro: [{ t: 'passage', title: s.title, author: s.author, paragraphs: s.paragraphs, frame: true }],
    items, source: `Textul ${index + 1} din ${CITIT_SETS.length}: „${s.title}” (text scris pentru acest test; autorul este un nume inventat).`,
  };
}

// ───────────────────────── Matematică și explorarea mediului ─────────────────────────

/** label: in the table; noun: in sentences („184 de mere”); of: „numărul merelor”; pic: what its picture shows („un măr”). */
interface Cat { label: string; noun: string; of: string; icon: string; pic: string }
interface ShopItem { name: string; one: string; two: string; price: [number, number] }
interface Theme {
  title: string;
  names: [string, string, string, string];
  intro: (n: string[]) => string[];
  cats: [Cat, Cat, Cat, Cat];
  /** „Echipa a cules 184 de mere.” */
  have: (n: number, c: Cat) => string;
  total: string;
  add: { icon: string; text: (name: string, k: number, g: number) => string; what: string };
  sub: (total: number, k: number) => string;
  subWhat: string;
  price: (p: number, q: number) => string;
  team: (n: number, k: number) => string;
  teamWhat: string;
  shop: ShopItem[];
}

const pair = (a: string, b: string) => `${a} și ${b}`;

/** The stories of the math test: four children, four numbers in a table, the problems in the same world. */
export const MATE_THEMES: Theme[] = [
  {
    title: 'ÎN LIVADĂ', names: ['Ana', 'Mihai', 'Ioana', 'Vlad'],
    intro: (n) => [`Toamna, ${n[0]}, ${n[1]}, ${pair(n[2], n[3])}, elevi în clasa a II-a, și-au ajutat bunicii să culeagă fructele din livadă.`, 'Ei au notat în tabelul de mai jos câte fructe din fiecare fel au cules.'],
    cats: [
      { label: 'mere', noun: 'mere', of: 'merelor', icon: '🍎', pic: 'un măr' }, { label: 'pere', noun: 'pere', of: 'perelor', icon: '🍐', pic: 'o pară' },
      { label: 'piersici', noun: 'piersici', of: 'piersicilor', icon: '🍑', pic: 'o piersică' }, { label: 'nuci', noun: 'nuci', of: 'nucilor', icon: '🌰', pic: 'o nucă' },
    ],
    have: (n, c) => `Copiii au cules ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte fructe au cules cei patru copii, în total.',
    add: { icon: '🍎', what: 'mere', text: (name, k, g) => `${name} a pus câte ${k} mere în fiecare dintre cele ${g} coșulețe de pe masă. Câte mere a pus ${name} în total?` },
    sub: (t, k) => `Bunicul a așezat ${nde(t, 'pere')} în lădițe, câte ${k} pere în fiecare lădiță. Câte lădițe a folosit bunicul?`, subWhat: 'lădițe',
    price: (p, q) => `La piață, un kilogram de nuci costă ${p} lei. Câți lei costă ${q} kilograme de nuci?`,
    team: (n, k) => `La culesul fructelor au participat ${nde(n, 'copii')}. Ei au lucrat în grupe de câte ${k} copii. Câte grupe s-au format?`, teamWhat: 'grupe',
    shop: [
      { name: 'coș', one: 'un coș', two: 'două coșuri', price: [10, 18] },
      { name: 'mănuși (pereche)', one: 'o pereche de mănuși', two: 'două perechi de mănuși', price: [6, 12] },
      { name: 'găletușă', one: 'o găletușă', two: 'două găletușe', price: [5, 10] },
      { name: 'cutie de carton', one: 'o cutie de carton', two: 'două cutii de carton', price: [3, 8] },
    ],
  },
  {
    title: 'BIBLIOTECA CLASEI', names: ['Maria', 'Andrei', 'Sara', 'Tudor'],
    intro: (n) => [`${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au hotărât să facă o bibliotecă în clasa lor.`, 'Copiii au strâns cărți și reviste de la colegi și au notat în tabelul de mai jos câte au adunat din fiecare fel.'],
    cats: [
      { label: 'povești', noun: 'cărți de povești', of: 'cărților de povești', icon: '📕', pic: 'o carte închisă' }, { label: 'poezii', noun: 'cărți de poezii', of: 'cărților de poezii', icon: '📖', pic: 'o carte deschisă' },
      { label: 'enciclopedii', noun: 'enciclopedii', of: 'enciclopediilor', icon: '📚', pic: 'un teanc de cărți' }, { label: 'reviste', noun: 'reviste', of: 'revistelor', icon: '📰', pic: 'o revistă' },
    ],
    have: (n, c) => `Copiii au adunat ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte cărți și reviste au adunat cei patru copii, în total.',
    add: { icon: '📕', what: 'cărți', text: (name, k, g) => `${name} a așezat câte ${k} cărți pe fiecare dintre cele ${g} rafturi. Câte cărți a așezat ${name} în total?` },
    sub: (t, k) => `${nde(t, 'reviste')} au fost puse în cutii, câte ${k} reviste în fiecare cutie. Câte cutii s-au folosit?`, subWhat: 'cutii',
    price: (p, q) => `O carte de colorat costă ${p} lei. Câți lei costă ${q} cărți de colorat?`,
    team: (n, k) => `La ora de lectură, ${nde(n, 'elevi')} au fost împărțiți în grupe de câte ${k} elevi. Câte grupe s-au format?`, teamWhat: 'grupe',
    shop: [
      { name: 'semn de carte', one: 'un semn de carte', two: 'două semne de carte', price: [2, 6] },
      { name: 'cutie pentru cărți', one: 'o cutie pentru cărți', two: 'două cutii pentru cărți', price: [10, 18] },
      { name: 'set de etichete', one: 'un set de etichete', two: 'două seturi de etichete', price: [4, 9] },
      { name: 'carte de povești', one: 'o carte de povești', two: 'două cărți de povești', price: [15, 25] },
    ],
  },
  {
    title: 'CAMPANIA DE RECICLARE', names: ['Elena', 'Radu', 'Bianca', 'Matei'],
    intro: (n) => [`Școala a organizat o campanie de reciclare. ${n[0]}, ${n[1]}, ${pair(n[2], n[3])}, elevi în clasa a II-a, au adus de acasă ambalaje curate și hârtie.`, 'În tabelul de mai jos este notat câte obiecte din fiecare fel au strâns copiii.'],
    cats: [
      { label: 'sticle de plastic', noun: 'sticle de plastic', of: 'sticlelor de plastic', icon: '🧴', pic: 'o sticlă' }, { label: 'doze', noun: 'doze', of: 'dozelor', icon: '🥫', pic: 'o doză' },
      { label: 'cutii de carton', noun: 'cutii de carton', of: 'cutiilor de carton', icon: '📦', pic: 'o cutie' }, { label: 'ziare', noun: 'ziare', of: 'ziarelor', icon: '📰', pic: 'un ziar' },
    ],
    have: (n, c) => `Copiii au strâns ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte obiecte au strâns cei patru copii, în total.',
    add: { icon: '📰', what: 'ziare', text: (name, k, g) => `${name} a pus câte ${k} ziare în fiecare dintre cei ${g} saci. Câte ziare a pus ${name} în total?` },
    sub: (t, k) => `${nde(t, 'doze')} au fost strânse în pungi, câte ${k} doze în fiecare pungă. Câte pungi s-au folosit?`, subWhat: 'pungi',
    price: (p, q) => `Un caiet din hârtie reciclată costă ${p} lei. Câți lei costă ${q} caiete?`,
    team: (n, k) => `La curățenia din parc au participat ${nde(n, 'elevi')}. Ei au fost grupați în echipe de câte ${k} elevi. Câte echipe s-au format?`, teamWhat: 'echipe',
    shop: [
      { name: 'coș pentru hârtie', one: 'un coș pentru hârtie', two: 'două coșuri pentru hârtie', price: [12, 20] },
      { name: 'mănuși (pereche)', one: 'o pereche de mănuși', two: 'două perechi de mănuși', price: [4, 9] },
      { name: 'sac', one: 'un sac', two: 'doi saci', price: [2, 6] },
      { name: 'afiș', one: 'un afiș', two: 'două afișe', price: [5, 12] },
    ],
  },
  {
    title: 'GRĂDINA ȘCOLII', names: ['Irina', 'Vlad', 'Daria', 'Sorin'],
    intro: (n) => ['Primăvara, elevii clasei a II-a au făcut o grădină de legume în curtea școlii.', `${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au plantat răsaduri și au notat în tabelul de mai jos câte au plantat din fiecare fel.`],
    cats: [
      { label: 'roșii', noun: 'răsaduri de roșii', of: 'răsadurilor de roșii', icon: '🍅', pic: 'o roșie' }, { label: 'ardei', noun: 'răsaduri de ardei', of: 'răsadurilor de ardei', icon: '🫑', pic: 'un ardei' },
      { label: 'castraveți', noun: 'răsaduri de castraveți', of: 'răsadurilor de castraveți', icon: '🥒', pic: 'un castravete' }, { label: 'vinete', noun: 'răsaduri de vinete', of: 'răsadurilor de vinete', icon: '🍆', pic: 'o vânătă' },
    ],
    have: (n, c) => `Copiii au plantat ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte răsaduri au plantat cei patru copii, în total.',
    add: { icon: '🌱', what: 'semințe', text: (name, k, g) => `${name} a semănat câte ${k} semințe de dovleac în fiecare dintre cele ${g} ghivece. Câte semințe a semănat ${name} în total?` },
    sub: (t, k) => `${nde(t, 'răsaduri')} au fost aduse în tăvițe, câte ${k} răsaduri în fiecare tăviță. Câte tăvițe s-au folosit?`, subWhat: 'tăvițe',
    price: (p, q) => `O pungă cu semințe de flori costă ${p} lei. Câți lei costă ${q} pungi cu semințe?`,
    team: (n, k) => `La plantare au participat ${nde(n, 'elevi')}, împărțiți în echipe de câte ${k} elevi. Câte echipe s-au format?`, teamWhat: 'echipe',
    shop: [
      { name: 'stropitoare', one: 'o stropitoare', two: 'două stropitori', price: [12, 20] },
      { name: 'lopățică', one: 'o lopățică', two: 'două lopățele', price: [6, 12] },
      { name: 'sac cu pământ', one: 'un sac cu pământ', two: 'doi saci cu pământ', price: [5, 10] },
      { name: 'ghiveci', one: 'un ghiveci', two: 'două ghivece', price: [3, 8] },
    ],
  },
  {
    title: 'O ZI LA FERMĂ', names: ['Luca', 'Alesia', 'Cosmin', 'Teodora'],
    intro: (n) => [`Elevii clasei a II-a au vizitat o fermă de lângă oraș. ${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au aflat câte animale din fiecare fel trăiesc acolo.`, 'Ei au notat numerele în tabelul de mai jos.'],
    cats: [
      { label: 'găini', noun: 'găini', of: 'găinilor', icon: '🐔', pic: 'o găină' }, { label: 'rațe', noun: 'rațe', of: 'rațelor', icon: '🦆', pic: 'o rață' },
      { label: 'capre', noun: 'capre', of: 'caprelor', icon: '🐐', pic: 'o capră' }, { label: 'iepuri', noun: 'iepuri', of: 'iepurilor', icon: '🐇', pic: 'un iepure' },
    ],
    have: (n, c) => `La fermă trăiesc ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte animale trăiesc la fermă, în total.',
    add: { icon: '🥚', what: 'ouă', text: (name, k, g) => `${name} a pus câte ${k} ouă în fiecare dintre cele ${g} cofraje. Câte ouă a pus ${name} în total?` },
    sub: (t, k) => `Fermierul are ${nde(t, 'iepuri')} mici. El îi mută în cuști, câte ${k} iepuri în fiecare cușcă. De câte cuști are nevoie?`, subWhat: 'cuști',
    price: (p, q) => `Un borcan cu miere costă ${p} lei. Câți lei costă ${q} borcane cu miere?`,
    team: (n, k) => `La fermă au venit ${nde(n, 'copii')}. Fermierul i-a împărțit în grupe de câte ${k} copii. Câte grupe s-au format?`, teamWhat: 'grupe',
    shop: [
      { name: 'borcan cu miere', one: 'un borcan cu miere', two: 'două borcane cu miere', price: [10, 18] },
      { name: 'cutie cu ouă', one: 'o cutie cu ouă', two: 'două cutii cu ouă', price: [8, 14] },
      { name: 'sticlă cu lapte', one: 'o sticlă cu lapte', two: 'două sticle cu lapte', price: [5, 10] },
      { name: 'bucată de brânză', one: 'o bucată de brânză', two: 'două bucăți de brânză', price: [12, 20] },
    ],
  },
  {
    title: 'CONCURSUL DE DESENE', names: ['Ilinca', 'Bogdan', 'Carla', 'Ștefan'],
    intro: (n) => [`Școala a organizat un concurs de desene. ${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au ajutat la numărarea desenelor primite.`, 'Ei au notat în tabelul de mai jos câte desene au fost din fiecare fel.'],
    cats: [
      { label: 'flori', noun: 'desene cu flori', of: 'desenelor cu flori', icon: '🌷', pic: 'o lalea' }, { label: 'animale', noun: 'desene cu animale', of: 'desenelor cu animale', icon: '🐶', pic: 'un cățel' },
      { label: 'mașini', noun: 'desene cu mașini', of: 'desenelor cu mașini', icon: '🚗', pic: 'o mașină' }, { label: 'munți', noun: 'desene cu munți', of: 'desenelor cu munți', icon: '⛰️', pic: 'un munte' },
    ],
    have: (n, c) => `Copiii au primit ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câte desene au fost primite, în total.',
    add: { icon: '🖌️', what: 'pensule', text: (name, k, g) => `${name} a pus câte ${k} pensule în fiecare dintre cele ${g} borcane. Câte pensule a pus ${name} în total?` },
    sub: (t, k) => `${nde(t, 'desene')} au fost lipite pe panouri, câte ${k} desene pe fiecare panou. Câte panouri s-au folosit?`, subWhat: 'panouri',
    price: (p, q) => `O cutie cu creioane colorate costă ${p} lei. Câți lei costă ${q} cutii cu creioane colorate?`,
    team: (n, k) => `La concurs au participat ${nde(n, 'elevi')}, grupați în echipe de câte ${k} elevi. Câte echipe s-au format?`, teamWhat: 'echipe',
    shop: [
      { name: 'bloc de desen', one: 'un bloc de desen', two: 'două blocuri de desen', price: [6, 12] },
      { name: 'cutie cu acuarele', one: 'o cutie cu acuarele', two: 'două cutii cu acuarele', price: [10, 18] },
      { name: 'pensulă', one: 'o pensulă', two: 'două pensule', price: [3, 7] },
      { name: 'set de carioci', one: 'un set de carioci', two: 'două seturi de carioci', price: [12, 20] },
    ],
  },
  {
    title: 'ZIUA PLANTĂRII', names: ['Sofia', 'David', 'Anastasia', 'Paul'],
    intro: (n) => ['De Ziua Pădurii, elevii clasei a II-a au plantat puieți la marginea satului, împreună cu pădurarul.', `${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au notat în tabelul de mai jos câți puieți din fiecare fel s-au plantat.`],
    cats: [
      { label: 'brazi', noun: 'brazi', of: 'brazilor', icon: '🌲', pic: 'un brad' }, { label: 'stejari', noun: 'stejari', of: 'stejarilor', icon: '🌳', pic: 'un stejar' },
      { label: 'arțari', noun: 'arțari', of: 'arțarilor', icon: '🍁', pic: 'o frunză de arțar' }, { label: 'castani', noun: 'castani', of: 'castanilor', icon: '🌰', pic: 'o castană' },
    ],
    have: (n, c) => `S-au plantat ${nde(n, c.noun)}.`, total: 'Colegii lor au vrut să afle câți puieți s-au plantat, în total.',
    add: { icon: '🪣', what: 'găleți', text: (name, k, g) => `${name} a turnat câte ${k} găleți cu apă la fiecare dintre cei ${g} brazi. Câte găleți cu apă a turnat ${name} în total?` },
    sub: (t, k) => `${nde(t, 'puieți')} au fost aduși în lăzi, câte ${k} puieți în fiecare ladă. Câte lăzi s-au folosit?`, subWhat: 'lăzi',
    price: (p, q) => `Un puiet de brad costă ${p} lei. Câți lei costă ${q} puieți de brad?`,
    team: (n, k) => `La plantare au venit ${nde(n, 'copii')}, grupați în echipe de câte ${k} copii. Câte echipe s-au format?`, teamWhat: 'echipe',
    shop: [
      { name: 'cazma', one: 'o cazma', two: 'două cazmale', price: [15, 25] },
      { name: 'găleată', one: 'o găleată', two: 'două găleți', price: [5, 12] },
      { name: 'mănuși (pereche)', one: 'o pereche de mănuși', two: 'două perechi de mănuși', price: [4, 9] },
      { name: 'stropitoare', one: 'o stropitoare', two: 'două stropitori', price: [10, 18] },
    ],
  },
  {
    title: 'ZIUA SPORTULUI', names: ['Rareș', 'Ana-Maria', 'Victor', 'Natalia'],
    intro: (n) => [`La Ziua Sportului, elevii clasei a II-a s-au întrecut în patru echipe. ${n[0]}, ${n[1]}, ${pair(n[2], n[3])} au notat punctele fiecărei echipe.`, 'Rezultatele sunt scrise în tabelul de mai jos.'],
    cats: [
      { label: 'echipa Soarelui', noun: 'puncte', of: 'punctelor echipei Soarelui', icon: '☀️', pic: 'soarele' }, { label: 'echipa Lunii', noun: 'puncte', of: 'punctelor echipei Lunii', icon: '🌙', pic: 'luna' },
      { label: 'echipa Stelelor', noun: 'puncte', of: 'punctelor echipei Stelelor', icon: '⭐', pic: 'o stea' }, { label: 'echipa Norilor', noun: 'puncte', of: 'punctelor echipei Norilor', icon: '☁️', pic: 'un nor' },
    ],
    have: (n, c) => `${c.label.charAt(0).toLocaleUpperCase('ro')}${c.label.slice(1)} a obținut ${nde(n, 'puncte')}.`, total: 'Colegii lor au vrut să afle câte puncte au obținut cele patru echipe, în total.',
    add: { icon: '⚽', what: 'mingi', text: (name, k, g) => `${name} a pus câte ${k} mingi în fiecare dintre cele ${g} coșuri. Câte mingi a pus ${name} în total?` },
    sub: (t, k) => `${nde(t, 'jaloane')} au fost puse în saci, câte ${k} jaloane în fiecare sac. Câți saci s-au folosit?`, subWhat: 'saci',
    price: (p, q) => `O sticlă cu apă costă ${p} lei. Câți lei costă ${q} sticle cu apă?`,
    team: (n, k) => `La întreceri au participat ${nde(n, 'elevi')}, împărțiți în echipe de câte ${k} elevi. Câte echipe s-au format?`, teamWhat: 'echipe',
    shop: [
      { name: 'minge', one: 'o minge', two: 'două mingi', price: [15, 25] },
      { name: 'coardă', one: 'o coardă', two: 'două corzi', price: [6, 12] },
      { name: 'fluier', one: 'un fluier', two: 'două fluiere', price: [4, 9] },
      { name: 'medalie', one: 'o medalie', two: 'două medalii', price: [3, 8] },
    ],
  },
];

/** Environment questions (Explorarea mediului), each with one right answer. */
export const ENV_QUESTIONS: MCQ[] = [
  { q: 'Care dintre aceste animale se înmulțește prin ouă?', right: 'găina', wrong: ['vaca', 'câinele', 'oaia'] },
  { q: 'Care dintre aceste animale depune ouă?', right: 'broasca', wrong: ['iepurele', 'porcul', 'vulpea'] },
  { q: 'Care dintre aceste animale își hrănește puii cu lapte?', right: 'capra', wrong: ['rața', 'găina', 'broasca'] },
  { q: 'Ce anotimp urmează după toamnă?', right: 'iarna', wrong: ['primăvara', 'vara', 'tot toamna'] },
  { q: 'Ce anotimp urmează după iarnă?', right: 'primăvara', wrong: ['vara', 'toamna', 'tot iarna'] },
  { q: 'Ce parte a plantei absoarbe apa din pământ?', right: 'rădăcina', wrong: ['floarea', 'frunza', 'fructul'] },
  { q: 'Ce se întâmplă cu apa când este foarte frig?', right: 'îngheață', wrong: ['fierbe', 'se încălzește', 'se transformă în abur'] },
  { q: 'Care dintre aceste animale doarme toată iarna?', right: 'ursul', wrong: ['vrabia', 'calul', 'câinele'] },
  { q: 'De ce au nevoie plantele ca să crească?', right: 'de apă, aer, lumină și hrană din sol', wrong: ['doar de întuneric', 'doar de zăpadă', 'doar de nisip'] },
  { q: 'Care sunt nevoile de bază ale animalelor?', right: 'apă, aer și hrană', wrong: ['jucării, apă și aer', 'doar hrană', 'nisip, apă și lumină'] },
  { q: 'Cu ce organ de simț auzim?', right: 'cu urechea', wrong: ['cu ochiul', 'cu nasul', 'cu limba'] },
  { q: 'Care dintre acestea este o sursă de lumină naturală?', right: 'Soarele', wrong: ['becul', 'lanterna', 'lumânarea'] },
  { q: 'Care dintre aceste animale trăiește în apă?', right: 'peștele', wrong: ['vulpea', 'veverița', 'iepurele'] },
  { q: 'Ce pasăre pleacă toamna în țările calde?', right: 'barza', wrong: ['vrabia', 'porumbelul', 'cioara'] },
  { q: 'Ce copac crește dintr-o ghindă?', right: 'stejarul', wrong: ['bradul', 'mărul', 'teiul'] },
];

/** Things whose shape is one of the four figures (item 10). */
export const SHAPE_OBJECTS: { text: string; icon?: string; shape: ShapeId }[] = [
  { text: 'un ceas de perete', icon: '🕒', shape: 'circle' },
  { text: 'o ușă', icon: '🚪', shape: 'rect' },
  { text: 'un plic', icon: '✉️', shape: 'rect' },
  { text: 'o monedă', icon: '🪙', shape: 'circle' },
  { text: 'roata unei biciclete', icon: '🚲', shape: 'circle' },
  { text: 'o batistă pătrată', shape: 'square' },
  { text: 'o tablă de șah', shape: 'square' },
  { text: 'un semn „Cedează trecerea”', shape: 'triangle' },
  { text: 'o felie de pizza', icon: '🍕', shape: 'triangle' },
  { text: 'coperta unei cărți', icon: '📕', shape: 'rect' },
];

/** What is measured with which unit (item 17); the options are always these four. */
export const UNIT_OPTIONS = ['centimetrul', 'kilogramul', 'litrul', 'metrul'];
export const UNIT_QUESTIONS: { q: string; unit: string }[] = [
  { q: 'Cu ce unitate de măsură măsurăm lungimea unui creion?', unit: 'centimetrul' },
  { q: 'Cu ce unitate de măsură măsurăm lungimea curții școlii?', unit: 'metrul' },
  { q: 'Cu ce unitate de măsură măsurăm apa dintr-o găleată?', unit: 'litrul' },
  { q: 'Cu ce unitate de măsură măsurăm cât cântărește un sac cu cartofi?', unit: 'kilogramul' },
  { q: 'Cu ce unitate de măsură măsurăm laptele dintr-o sticlă?', unit: 'litrul' },
  { q: 'Cu ce unitate de măsură măsurăm cât cântărește un pepene?', unit: 'kilogramul' },
  { q: 'Cu ce unitate de măsură măsurăm lungimea unei radiere?', unit: 'centimetrul' },
  { q: 'Cu ce unitate de măsură măsurăm lungimea unui coridor?', unit: 'metrul' },
];

export const POSITIONS = ['în dreapta jos', 'în dreapta sus', 'în stânga jos', 'în stânga sus'];
/** The order of the pictures in the 2 × 2 frame: top left, top right, bottom left, bottom right → their option. */
const POSITION_OF = ['în stânga sus', 'în dreapta sus', 'în stânga jos', 'în dreapta jos'];

const time = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
function durationWords(d: number): string {
  const h = Math.floor(d / 60);
  const half = d % 60 === 30;
  const hours = h === 1 ? 'o oră' : `${h} ore`;
  return h === 0 ? 'o jumătate de oră' : half ? `${hours} și jumătate` : hours;
}

/** Four different numbers for the table (each 60–399, the sum at most 950): two with the same hundreds, one of two digits. */
function tableNumbers(rand: () => number): number[] {
  for (;;) {
    const hundred = 1 + Math.floor(rand() * 2);
    const a = hundred * 100 + 10 + Math.floor(rand() * 85);
    let b = hundred * 100 + 10 + Math.floor(rand() * 85);
    if (b === a) b = a + 7 > hundred * 100 + 98 ? a - 7 : a + 7;
    const c = 61 + Math.floor(rand() * 38);
    const d = 100 + Math.floor(rand() * 250);
    const xs = [a, b, c, d];
    if (new Set(xs).size === 4 && xs.reduce((s, x) => s + x, 0) <= 950 && xs.every((x) => x % 10 !== 0)) return shuffle(xs, rand);
  }
}

/** A sequence of pictures by a rule (AB, ABC, AAB, ABB), what comes next, and four options of two pictures. */
function patternOf(icons: string[], rand: () => number): { seq: string[]; next: string[]; options: string[][]; letter: string } {
  const [A, B, C] = icons;
  const rules = [[A, B], [A, B, C], [A, A, B], [A, B, B]];
  const unit = pick(rules, rand);
  const shown = unit.length === 2 ? 6 : unit.length * 2;
  const seq = Array.from({ length: shown }, (_, i) => unit[i % unit.length]);
  const next = [unit[shown % unit.length], unit[(shown + 1) % unit.length]];
  const key = (p: string[]) => p.join('|');
  const pool = [[A, B], [B, A], [A, A], [B, B], [A, C], [C, A], [B, C], [C, B]].filter((p) => key(p) !== key(next));
  const wrong = shuffle(pool, rand).slice(0, 3);
  const options = shuffle([next, ...wrong], rand);
  return { seq, next, options, letter: LETTERS[options.findIndex((o) => key(o) === key(next))] };
}

export function mateTest(variant = currentVariant()): En2Test {
  const rand = rng(seedOf(vkey('en2:mate', variant)));
  const index = (variant - 1) % MATE_THEMES.length;
  const T = MATE_THEMES[index];
  const N = T.names;
  const P = EN2_POINTS.mate;
  const values = tableNumbers(rand);
  const cats = T.cats;
  const items: En2Item[] = [];
  const add = (it: Omit<En2Item, 'n' | 'points'>) => items.push({ n: items.length + 1, points: P[items.length], ...it });

  // 1, 5: two different environment questions
  const env = shuffle(ENV_QUESTIONS, rand).slice(0, 2);
  const envItem = (q: MCQ) => {
    const m = mc(q.right, q.wrong, rand);
    return { context: q.q, task: [MC_TASK], body: [{ t: 'mc', options: m.options }] as En2Body[], answer: `${m.letter}. ${m.text}`, scoring: ONE_ANSWER(5) };
  };
  add(envItem(env[0]));

  // 2: compare the two numbers with the same hundreds
  const pairs: [number, number][] = [];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (Math.floor(values[i] / 100) === Math.floor(values[j] / 100)) pairs.push(rand() < 0.5 ? [i, j] : [j, i]);
  const [ci, cj] = pick(pairs, rand);
  const [a2, b2] = [values[ci], values[cj]];
  add({
    context: `${N[0]} a comparat numărul ${cats[ci].of} cu numărul ${cats[cj].of}.`,
    task: ['Compară-le și tu!', 'Scrie, în caseta de mai jos, unul dintre semnele <, >, = pentru ca relația să fie corectă.'],
    body: [{ t: 'compare', a: a2, b: b2 }],
    answer: `${a2} ${a2 < b2 ? '<' : '>'} ${b2}`, scoring: ONE_ANSWER(5),
  });

  // 3: the sum of the four numbers
  const sum = values.reduce((s, x) => s + x, 0);
  add({
    context: T.total, task: ['Scrie, pe spațiul dat, rezolvarea problemei.'], body: [{ t: 'grid', rows: 7 }],
    answer: `${values.join(' + ')} = ${sum}`,
    scoring: '3p. scrierea exercițiului (adunarea celor patru numere); 5p. calculul corect (câte 2p. pentru fiecare adunare parțială corectă, până la 5p.). Orientativ.',
  });

  // 4: the neighbours of a number of the table
  const ni = [0, 1, 2, 3].find((i) => values[i] % 10 !== 9 && values[i] % 10 !== 0 && i !== ci) ?? 3;
  const v = values[ni];
  const nb = mc(`${v - 1} și ${v + 1}`, [`${v - 2} și ${v + 1}`, `${v - 1} și ${v + 2}`, `${v} și ${v + 1}`], rand, true);
  const nbOrder = [...nb.options].sort((x, y) => parseInt(x) - parseInt(y) || parseInt(x.split(' și ')[1]) - parseInt(y.split(' și ')[1]));
  add({
    context: `${T.have(v, cats[ni])} Care sunt vecinii acestui număr?`, task: [MC_TASK],
    body: [{ t: 'mc', options: nbOrder }], answer: `${LETTERS[nbOrder.indexOf(nb.text)]}. ${nb.text}`, scoring: ONE_ANSWER(5),
  });

  // 5: the second environment question
  add(envItem(env[1]));

  // 6: check an addition by the inverse operation (the result shown is right or off by ten)
  const [i6, j6] = shuffle([0, 1, 2, 3], rand).slice(0, 2);
  const [x6, y6] = [values[i6], values[j6]];
  const s6 = x6 + y6;
  const shown6 = rand() < 0.5 ? s6 : s6 + (rand() < 0.5 ? 10 : -10);
  add({
    context: `${N[1]} a adunat numărul ${cats[i6].of} cu numărul ${cats[j6].of} și a scris exercițiul: ${eq(`${x6} + ${y6} = ${shown6}`)}.`,
    task: ['Verifică tu, prin operația inversă, dacă a calculat corect.', 'Scrie, pe spațiul dat, verificarea exercițiului.'],
    body: [{ t: 'grid', rows: 4 }],
    answer: `${shown6} − ${y6} = ${shown6 - y6}${shown6 === s6 ? `, adică primul termen: a calculat corect.` : `, nu ${x6}: a greșit (rezultatul corect este ${s6}).`}`,
    scoring: '3p. scrierea scăderii (suma minus un termen); 3p. calculul și concluzia (corect / greșit). Orientativ.',
  });

  // 7: repeated addition with a picture
  const k7 = 2 + Math.floor(rand() * 4);
  let g7 = 3 + Math.floor(rand() * 3);
  if (g7 === k7) g7 += 1;
  add({
    context: T.add.text(N[2], k7, g7), task: ['Află rezultatul prin adunare repetată de termeni egali.', 'Scrie, pe spațiul dat, rezolvarea problemei.'],
    body: [{ t: 'groups', icon: T.add.icon, k: k7, g: g7 }, { t: 'grid', rows: 3 }],
    answer: `${Array(g7).fill(k7).join(' + ')} = ${k7 * g7} (${T.add.what})`,
    scoring: '4p. scrierea adunării repetate de termeni egali; 3p. rezultatul corect. Orientativ.',
  });

  // 8: a price (multiplication), options to circle
  const p8 = 3 + Math.floor(rand() * 7);
  let q8 = 2 + Math.floor(rand() * 7);
  if (q8 === p8) q8 = p8 === 9 ? 4 : p8 + 1;
  const m8 = mc(`${p8 * q8} lei`, [`${p8 + q8} lei`, `${p8} lei`, `${q8} lei`], rand, true);
  const o8 = [...m8.options].sort((x, y) => parseInt(x) - parseInt(y));
  add({ context: T.price(p8, q8), task: [MC_TASK], body: [{ t: 'mc', options: o8 }], answer: `${LETTERS[o8.indexOf(m8.text)]}. ${m8.text}`, scoring: ONE_ANSWER(5) });

  // 9: repeated subtraction of the same number
  const k9 = 3 + Math.floor(rand() * 6);
  let g9 = 3 + Math.floor(rand() * 4);
  if (g9 === k9) g9 += 1;
  const t9 = k9 * g9;
  const steps: string[] = [];
  for (let r = t9; r > 0; r -= k9) steps.push(`${r} − ${k9} = ${r - k9}`);
  add({
    context: T.sub(t9, k9), task: ['Află rezultatul prin scădere repetată a aceluiași număr.', 'Scrie, pe spațiul dat, rezolvarea problemei.'],
    body: [{ t: 'grid', rows: 6 }],
    answer: `${steps.join('; ')}. Am scăzut de ${g9} ori: ${g9} ${T.subWhat}.`,
    scoring: '4p. scăderile repetate scrise corect; 3p. numărul de scăderi = răspunsul problemei. Orientativ.',
  });

  // 10: which figure an object looks like
  const obj = pick(SHAPE_OBJECTS, rand);
  const shapeOpts = ['cerc', 'dreptunghi', 'pătrat', 'triunghi'];
  add({
    context: `${N[3]} le-a arătat colegilor ${obj.text}. Cu ce figură geometrică se aseamănă?`, task: [MC_TASK],
    body: [{ t: 'mc', options: shapeOpts }, ...(obj.icon ? [{ t: 'icon', icon: obj.icon } as En2Body] : [])],
    answer: `${LETTERS[shapeOpts.indexOf(SHAPE_NAME[obj.shape])]}. ${SHAPE_NAME[obj.shape]}`, scoring: ONE_ANSWER(5),
  });

  // 11: position in a picture
  const placed = shuffle(cats.map((c) => c.icon), rand);
  const wantAt = Math.floor(rand() * 4);
  const want = cats.find((c) => c.icon === placed[wantAt])!;
  add({
    context: `${N[0]} a lipit patru imagini pe un carton, ca în desenul de mai jos. În ce parte a cartonului se află imaginea cu ${want.pic}?`,
    task: [MC_TASK], body: [{ t: 'mc', options: POSITIONS }, { t: 'position', icons: placed }],
    answer: `${LETTERS[POSITIONS.indexOf(POSITION_OF[wantAt])]}. ${POSITION_OF[wantAt]}`, scoring: ONE_ANSWER(5),
  });

  // 12: a pattern
  const pat = patternOf(shuffle(cats.map((c) => c.icon), rand), rand);
  const picOf = (icon: string) => cats.find((c) => c.icon === icon)?.pic ?? icon;
  add({
    context: `${N[1]} a așezat imagini într-un șir, după o regulă. Observă regula. Ce imagini urmează în șir?`, task: [MC_TASK],
    body: [{ t: 'pattern', seq: pat.seq, options: pat.options }],
    answer: `${pat.letter}. ${pat.next.map(picOf).join(', ')}`, scoring: ONE_ANSWER(5),
  });

  // 13: equal groups (division), options
  const k13 = 2 + Math.floor(rand() * 4);
  const g13 = 4 + Math.floor(rand() * 6);
  const n13 = k13 * g13;
  const wrong13 = Array.from(new Set([k13, n13 - k13, n13 + k13, g13 + 1, g13 - 1])).filter((x) => x !== g13 && x > 0).slice(0, 3);
  const m13 = mc(String(g13), wrong13.map(String), rand, true);
  const o13 = [...m13.options].sort((x, y) => Number(x) - Number(y)).map((x) => `${x} ${T.teamWhat}`);
  add({ context: T.team(n13, k13), task: [MC_TASK], body: [{ t: 'mc', options: o13 }], answer: `${LETTERS[o13.indexOf(`${g13} ${T.teamWhat}`)]}. ${g13} ${T.teamWhat}`, scoring: ONE_ANSWER(5) });

  // 14: check a subtraction by the inverse operation
  const sorted = [...values].sort((a, b) => b - a);
  const [big, small] = [sorted[0], sorted[2]];
  const d14 = big - small;
  const shown14 = rand() < 0.5 ? d14 : d14 + (rand() < 0.5 ? 10 : -10);
  add({
    context: `${N[2]} a vrut să afle cu cât este mai mare numărul ${cats[values.indexOf(big)].of} decât numărul ${cats[values.indexOf(small)].of}. A scris exercițiul: ${eq(`${big} − ${small} = ${shown14}`)}.`,
    task: ['Verifică tu, prin operația inversă, dacă a calculat corect.', 'Scrie, pe spațiul dat, verificarea exercițiului.'],
    body: [{ t: 'grid', rows: 4 }],
    answer: `${shown14} + ${small} = ${shown14 + small}${shown14 === d14 ? ': a calculat corect.' : `, nu ${big}: a greșit (diferența corectă este ${d14}).`}`,
    scoring: '3p. scrierea adunării (diferența plus scăzătorul); 3p. calculul și concluzia (corect / greșit). Orientativ.',
  });

  // 15: the clock: when an activity ends
  const h15 = 8 + Math.floor(rand() * 4);
  const m15 = rand() < 0.5 ? 0 : 30;
  const dur = 60 * (1 + Math.floor(rand() * 3)) + (rand() < 0.5 ? 30 : 0);
  const end = h15 * 60 + m15 + dur;
  const opts15 = [end - 60, end - 30, end, end + 30].map((t) => `ora ${time(Math.floor(t / 60), t % 60)}`);
  const right15 = `ora ${time(Math.floor(end / 60), end % 60)}`;
  add({
    context: `Activitatea copiilor a început la ora ${time(h15, m15)}, ca pe ceasul de mai jos, și a durat ${durationWords(dur)}. La ce oră s-a terminat activitatea?`,
    task: [MC_TASK], body: [{ t: 'mc', options: opts15 }, { t: 'clock', h: h15, m: m15 }],
    answer: `${LETTERS[opts15.indexOf(right15)]}. ${right15}`, scoring: ONE_ANSWER(5),
  });

  // 16: the shape of a card
  const shapes = shuffle<ShapeId>(['circle', 'square', 'triangle', 'rect'], rand);
  const cardIcons = shuffle(cats.map((c) => c.icon), rand);
  const ask = Math.floor(rand() * 4);
  const askCat = cats.find((c) => c.icon === cardIcons[ask])!;
  add({
    context: `Fiecare copil a lipit o imagine pe un cartonaș de altă formă.`,
    task: [`Scrie, în spațiul dat, numele formei geometrice a cartonașului pe care este lipită imaginea cu ${askCat.pic}.`],
    body: [{ t: 'cards', cards: shapes.map((shape, i) => ({ shape, icon: cardIcons[i] })) }, { t: 'starter', text: `Cartonașul cu ${askCat.pic} are formă de`, rows: 0 }],
    answer: SHAPE_NAME[shapes[ask]], scoring: '3p. pentru numele corect al figurii.',
  });

  // 17: the unit of measure
  const u = pick(UNIT_QUESTIONS, rand);
  add({ context: u.q, task: [MC_TASK], body: [{ t: 'mc', options: UNIT_OPTIONS }], answer: `${LETTERS[UNIT_OPTIONS.indexOf(u.unit)]}. ${u.unit}`, scoring: ONE_ANSWER(5) });

  // 18: is the money enough?
  const prices = T.shop.map((s) => s.price[0] + Math.floor(rand() * (s.price[1] - s.price[0] + 1)));
  const chosen = shuffle([0, 1, 2, 3], rand).slice(0, 3);
  const qty = [1, 2, 1];
  const cost = chosen.reduce((s, i, k) => s + prices[i] * qty[k], 0);
  const enough = rand() < 0.5;
  const money = enough ? Math.ceil((cost + 1) / 10) * 10 : Math.floor((cost - 1) / 10) * 10;
  const basket = chosen.map((i, k) => (qty[k] === 2 ? T.shop[i].two : T.shop[i].one));
  const calc = chosen.map((i, k) => (qty[k] === 2 ? `${prices[i]} + ${prices[i]}` : `${prices[i]}`)).join(' + ');
  add({
    context: `${N[3]} vrea să cumpere ${basket[0]}, ${basket[1]} și ${basket[2]}. Prețurile sunt scrise în tabelul de mai jos. ${N[3]} are ${nde(money, 'lei')}. Crezi că îi ajung banii?`,
    task: ['Explică, în spațiul dat, răspunsul tău.'],
    body: [{ t: 'prices', rows: T.shop.map((s, i) => [s.name, nde(prices[i], 'lei')]) }, { t: 'because' }, { t: 'grid', rows: 3 }],
    answer: `${enough ? 'Da' : 'Nu'}: ${calc} = ${cost} lei; ${cost} ${enough ? '<' : '>'} ${money}.`,
    scoring: '2p. răspunsul Da / Nu corect; 4p. calculul costului (2p. scrierea, 2p. rezultatul); 2p. compararea cu suma avută. Orientativ.',
  });

  const intro: En2Body[] = [
    { t: 'passage', title: T.title, paragraphs: T.intro(N) },
    { t: 'datatable', head: cats.map((c) => ({ label: c.label, icon: c.icon })), values: values.map(String) },
  ];
  return { kind: 'mate', variant, intro, items, source: `Povestea ${index + 1} din ${MATE_THEMES.length}: „${T.title.charAt(0)}${T.title.slice(1).toLocaleLowerCase('ro')}”.` };
}

export function en2Test(kind: En2Kind, variant = currentVariant()): En2Test {
  return kind === 'scris' ? scrisTest(variant) : kind === 'citit' ? cititTest(variant) : mateTest(variant);
}
