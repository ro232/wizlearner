import { derangement, shuffle } from './page-kit';
import { range, sti, type FillItem, type M5Body, type Rand } from './mate5-data';

/**
 * The environment sheets of the fifth lot (mate5-pages.ts draws them): the Sun and the Earth (day and night by the turning of
 * the Earth, the year and the seasons by its way round the Sun), the forms and the sources of energy, and the evaluation of
 * „Explorarea mediului” of clasa I. The sentences are our own, in the words of clasa I; every true sentence was checked
 * against the programme's contents („Soarele, sursă de căldură și lumină”; „Forme de energie (lumina, căldura,
 * electricitatea), surse de energie (soarele, apa, vântul, cărbunii, petrolul) și utilizări în practică”).
 */

type Fact = [string, boolean];
const AF = ['A', 'F'];

/** True and false sentences, both kinds there (at least one of each). */
export function facts(r: Rand, pool: readonly Fact[], n: number): { text: string; options: string[]; answer: number }[] {
  const t = shuffle(pool.filter((f) => f[1]), r);
  const f = shuffle(pool.filter((x) => !x[1]), r);
  const nt = Math.max(1, Math.min(n - 1, Math.ceil(n / 2) - (r() < 0.5 ? 1 : 0)));
  return shuffle([...t.slice(0, nt), ...f.slice(0, n - nt)], r).map(([text, truth]) => ({ text, options: AF, answer: truth ? 0 : 1 }));
}

// ───────────────────────── Soarele și Pământul ─────────────────────────

/** The sentences of the text with gaps: the word to write, and the words of the bank. */
const SUN_TEXT: [string, string][] = [
  ['Soarele ne dă lumină și {_}.', 'căldură'],
  ['Pământul se învârte în jurul axei sale. O învârtire durează o {_}.', 'zi'],
  ['Partea Pământului luminată de Soare are {_}.', 'zi'],
  ['Partea Pământului care nu este luminată de Soare are {_}.', 'noapte'],
  ['Pământul se mișcă și în jurul {_}.', 'Soarelui'],
  ['Un drum întreg al Pământului în jurul Soarelui durează un {_}.', 'an'],
  ['Într-un an se succed cele patru {_}.', 'anotimpuri'],
  ['Dimineața Soarele răsare, iar seara Soarele {_}.', 'apune'],
];
const SUN_FACTS: Fact[] = [
  ['Soarele este o stea.', true], ['Fără lumina și căldura Soarelui, plantele nu ar putea crește.', true], ['Ziua și noaptea se succed pentru că Pământul se învârte.', true],
  ['Vara, Soarele încălzește mai tare decât iarna.', true], ['Un an are patru anotimpuri: primăvara, vara, toamna și iarna.', true], ['Când la noi este zi, în altă parte a Pământului este noapte.', true],
  ['Noaptea, Soarele se stinge.', false], ['Soarele se învârte în jurul Pământului într-o zi.', false], ['Pământul stă mereu pe loc.', false],
  ['Iarna, zilele sunt mai lungi decât vara.', false], ['Luna ne dă căldură.', false], ['Putem privi Soarele direct, fără să ne facem rău.', false],
];
const SEASONS = ['primăvara', 'vara', 'toamna', 'iarna'];

export function terraSheet(_n: number, r: Rand): M5Body {
  const text = shuffle(SUN_TEXT, r).slice(0, 3);
  const marks = shuffle(['Soarele', 'ziua', 'noaptea'] as const, r);
  const s = Math.floor(r() * 4);
  const next = r() < 0.5;
  const season: FillItem = next ? { text: `După ${SEASONS[s]} vine {_}.`, answers: [SEASONS[(s + 1) % 4]] } : { text: `Înainte de ${SEASONS[s]} este {_}.`, answers: [SEASONS[(s + 3) % 4]] };
  return {
    instruction: 'Soarele și Pământul: scrie, completează, alege.',
    help: 'Pământul se învârte (zi și noapte) și înconjoară Soarele într-un an.',
    note: 'Pentru adult: în camera întunecată, luminați cu o lanternă (Soarele) un glob sau o minge pe care o rotiți încet.',
    tasks: [
      { t: 'sun', heading: 'Scrie lângă fiecare număr: Soarele, ziua sau noaptea.', sun: { sunLeft: r() < 0.5, marks } },
      { t: 'fill', heading: 'Completează textul cu cuvintele din chenar.', items: [...text.map(([t, a]) => ({ text: t, answers: [a] })), season], cols: 1, bank: shuffle([...text.map(([, a]) => a), season.answers[0]], r) },
      sti({ t: 'rows', heading: 'Încercuiește A (adevărat) sau F (fals).', rows: facts(r, SUN_FACTS, 3), truth: true }),
    ],
  };
}

// ───────────────────────── Energia ─────────────────────────

/** What gives what: the sentence and the right and the wrong word (printed in either order). */
const ENERGY_USES: [string, string, string][] = [
  ['Lanterna luminează cu ajutorul …', 'bateriilor', 'vântului'],
  ['Morile de vânt de azi produc …', 'electricitate', 'apă'],
  ['Soba în care ard lemne ne dă …', 'căldură', 'electricitate'],
  ['Panourile solare transformă lumina Soarelui în …', 'electricitate', 'cărbune'],
  ['Benzina pentru mașini se face din …', 'petrol', 'apă'],
  ['Plantele cresc cu ajutorul luminii …', 'Soarelui', 'Lunii'],
  ['Apa care curge repede poate produce …', 'electricitate', 'zăpadă'],
  ['Televizorul funcționează cu …', 'electricitate', 'vânt'],
  ['Cărbunii care ard ne dau …', 'căldură', 'apă'],
  ['Vara, rufele ude se usucă repede la …', 'soare', 'frigider'],
  ['Vântul împinge pânzele unei …', 'bărci', 'mașini'],
];
/** What gives light, heat or electricity, each only one of them for a child (answer 0 lumină, 1 căldură, 2 electricitate). */
const ENERGY_FORMS: [string, string, number][] = [
  ['🔦', 'lanterna', 0], ['💡', 'becul aprins', 0],
  ['☕', 'ceaiul fierbinte', 1], ['🍲', 'ciorba fierbinte', 1],
  ['🔌', 'priza', 2], ['🔋', 'bateria', 2],
];
const ENERGY_FACTS: Fact[] = [
  ['Soarele ne dă lumină și căldură.', true], ['Electricitatea pune în funcțiune frigiderul și televizorul.', true], ['Vântul poate învârti paletele unei mori de vânt.', true],
  ['Cărbunii și petrolul se scot din pământ.', true], ['Lumina, căldura și electricitatea sunt forme de energie.', true], ['Bateria dă electricitate unei jucării.', true],
  ['Petrolul se face din vânt.', false], ['Becul luminează și fără electricitate.', false], ['Cărbunii cresc în copaci.', false],
  ['Apa nu poate produce niciodată electricitate.', false], ['Soarele ne dă doar întuneric.', false], ['Priza este o jucărie.', false],
];
/** Sources of energy: the name and whether it runs out (cărbunii, petrolul, gazele) or comes back (soarele, vântul, apa). */
const SOURCES: [string, boolean][] = [
  ['soarele', false], ['vântul', false], ['apa care curge în râuri', false], ['cărbunii', true], ['petrolul', true], ['gazele naturale', true],
];
const SAVE: Fact[] = [
  ['Sting lumina când ies din cameră.', true], ['Închid televizorul când nu mă uit la el.', true], ['Închid ușa frigiderului repede.', true],
  ['Mergem pe jos sau cu bicicleta pe drumuri scurte.', true], ['Scot încărcătorul din priză când telefonul s-a încărcat.', true],
  ['Las lumina aprinsă toată noaptea în camera goală.', false], ['Las ușa frigiderului deschisă cât mă gândesc ce iau.', false],
  ['Las televizorul pornit când plec la școală.', false], ['Deschid fereastra iarna și las caloriferul pornit toată ziua.', false],
];

export function energSheet(n: number, r: Rand): M5Body {
  if (n === 1) {
    const forms = ['LUMINĂ', 'CĂLDURĂ', 'ELECTRICITATE'];
    // one of each form and one more, in two columns (the word „ELECTRICITATE” needs the room)
    const one = range(0, 2).map((f) => shuffle(ENERGY_FORMS.filter((e) => e[2] === f), r)[0]);
    const more = shuffle(ENERGY_FORMS.filter((e) => !one.includes(e)), r)[0];
    const cells = [...one, more].map(([art, name, answer]) => ({ pic: { art, name }, answer }));
    const uses = shuffle(ENERGY_USES, r).slice(0, 4).map(([text, good, bad]) => {
      const flip = r() < 0.5;
      return { text, options: flip ? [bad, good] : [good, bad], answer: flip ? 1 : 0 };
    });
    return {
      instruction: 'Formele de energie și sursele lor: încercuiește, alege.',
      help: 'Lumina, căldura și electricitatea sunt forme de energie.',
      note: 'Pentru adult: priza este periculoasă; vorbiți despre aparatele din casă și de unde vine electricitatea lor.',
      tasks: [
        sti({ t: 'grid', heading: 'Ce ne dă fiecare: lumină, căldură sau electricitate? Încercuiește.', choices: forms, cells: shuffle(cells, r), cols: 2, size: 16 }),
        sti({ t: 'rows', heading: 'Încercuiește cuvântul potrivit.', rows: uses }),
        sti({ t: 'rows', heading: 'Încercuiește A (adevărat) sau F (fals).', rows: facts(r, ENERGY_FACTS, 3), truth: true }),
      ],
    };
  }
  const src = shuffle(SOURCES, r).slice(0, 5);
  if (src.every((s) => s[1]) || src.every((s) => !s[1])) src[0] = SOURCES.find((s) => s[1] !== src[0][1])!;
  return {
    instruction: 'Sursele de energie: care se termină și care nu se termină.',
    help: 'Soarele, vântul și apa nu se termină. Cărbunii, petrolul și gazele se termină.',
    note: 'Pentru adult: cărbunii, petrolul și gazele s-au format în pământ în foarte mult timp; de aceea avem grijă cum le folosim.',
    tasks: [
      sti({ t: 'rows', heading: 'Această sursă de energie se termină? Încercuiește.', rows: src.map(([text, ends]) => ({ text: text.charAt(0).toLocaleUpperCase('ro') + text.slice(1), options: ['SE TERMINĂ', 'NU SE TERMINĂ'], answer: ends ? 0 : 1 })) }),
      sti({ t: 'rows', heading: 'Economisim energia: este corect sau greșit?', rows: facts(r, SAVE, 4).map((x) => ({ ...x, options: ['CORECT', 'GREȘIT'] })) }),
      sti({ t: 'write', heading: 'Scrie un lucru pe care îl faci acasă ca să economisești electricitatea.', lines: 2, example: 'sting lumina când ies din cameră' }),
    ],
  };
}

// ───────────────────────── Evaluare: explorarea mediului ─────────────────────────

/** The major organs of clasa I and their role. */
export const ORGAN_ROLE: Record<string, string> = {
  creierul: 'Ne ajută să gândim și să învățăm.',
  inima: 'Pompează sângele în tot corpul.',
  plămânii: 'Ne ajută să respirăm.',
  stomacul: 'Primește hrana și o digeră.',
  rinichii: 'Curăță sângele și formează urina.',
};
/**
 * The transformations of water: the sentence and the right and the wrong answer. In clasa I the child says what the water
 * does in its own words („îngheață”, „se topește”); the term of the programme („Transformări ale apei: solidificare, topire,
 * evaporare, fierbere, condensare”) follows in brackets, to be learnt, not to be guessed.
 */
const W = {
  topire: 'se topește (topire)',
  solid: 'îngheață (solidificare)',
  evap: 'se face abur (evaporare)',
  fierb: 'fierbe (fierbere)',
  cond: 'aburul se face apă (condensare)',
} as const;
const WATER_CHANGE: [string, string, string][] = [
  ['Gheața scoasă din congelator…', W.topire, W.fierb],
  ['Apa pusă la congelator…', W.solid, W.evap],
  ['Apa din băltoacă, la soare…', W.evap, W.solid],
  ['Apa din ceainic, pusă pe foc…', W.fierb, W.topire],
  ['După un duș fierbinte, pe oglinda rece…', W.cond, W.topire],
  ['Omul de zăpadă, primăvara…', W.topire, W.cond],
  ['Apa din rufele ude, la soare…', W.evap, W.cond],
  ['Iarna, apa din lac…', W.solid, W.fierb],
];

/** The parts of the plant as on „Părțile plantei” (explore-pages.ts PLANT words). */
const PLANT_MARKS: [string, string][] = [['RĂDĂCINĂ', 'rădăcina'], ['TULPINĂ', 'tulpina'], ['FRUNZĂ', 'frunza'], ['FLOARE', 'floarea'], ['FRUCT', 'fructul']];

export function evmedSheet(_n: number, r: Rand): M5Body {
  const marks = shuffle(PLANT_MARKS, r).slice(0, 4);
  const organs = shuffle(Object.keys(ORGAN_ROLE), r).slice(0, 3);
  const perm = derangement(3, r);
  const water = shuffle(WATER_CHANGE, r).slice(0, 3).map(([text, good, bad]) => {
    const flip = r() < 0.5;
    return { text, options: flip ? [bad, good] : [good, bad], answer: flip ? 1 : 0 };
  });
  return {
    instruction: 'Evaluare: explorarea mediului. Lucrează singur.',
    note: 'Pentru adult: un punct pentru fiecare răspuns corect. Citiți enunțurile împreună dacă este nevoie; copilul răspunde singur.',
    tasks: [
      sti({ t: 'label', heading: '1. Scrie lângă fiecare număr numele părții plantei.', scene: { k: 'plant', marks: marks.map((m) => m[0]) }, bank: marks.map((m) => m[1]).sort((a, b) => a.localeCompare(b, 'ro')), answer: marks.map((m) => m[1]) }),
      sti({ t: 'match', heading: '2. Unește fiecare organ cu rolul lui.', left: organs.map((o) => ({ art: '', name: o })), right: perm.map((i) => ORGAN_ROLE[organs[i]]), answer: organs.map((_, i) => perm.indexOf(i)) }),
      sti({ t: 'rows', heading: '3. Ce se întâmplă cu apa? Încercuiește.', rows: water }),
    ],
    total: 4 + 3 + 3,
  };
}

